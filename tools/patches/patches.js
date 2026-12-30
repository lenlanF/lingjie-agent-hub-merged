/**
 * 零界 (LingJie) — DSH 宿主补丁控制与可选补丁开关引擎
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let cached = null

async function engine () {
  if (cached) return cached
  const root = path.resolve(__dirname, '../vendor/dsh-purge-community')
  const load = (relative) => import(pathToFileURL(path.join(root, relative)).href)
  cached = {
    root,
    core: await load('lib/core.js'),
    patches: await load('lib/patches/index.mjs'),
    asar: await load('lib/extract-asar.js')
  }
  return cached
}

function stampPath (dshHome) {
  return path.join(dshHome, 'dsh-purge', 'applied.json')
}

function tuningPath (dshHome) {
  return path.join(dshHome, 'dsh-purge', 'tuning.json')
}

export function readStamp (dshHome) {
  try {
    return JSON.parse(fs.readFileSync(stampPath(dshHome), 'utf8'))
  } catch {
    return null
  }
}

function readTuning (dshHome) {
  try {
    const raw = JSON.parse(fs.readFileSync(tuningPath(dshHome), 'utf8'))
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

function writeTuning (dshHome, tuning) {
  const file = tuningPath(dshHome)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(tuning, null, 2) + '\n', 'utf8')
}

const OPTIONAL_META = {
  18: {
    label: '禁用重复调用守卫',
    desc: '关闭模型连续调用同一工具时的强制拦截提醒（默认关闭；开启后连续排查不中断，补丁 +1）。'
  },
  19: {
    label: '禁用工具结果修剪',
    desc: '保留完整的工具长输出内容不被宿主自动截断（默认关闭；开启后长日志/反编译输出更完整，补丁 +1）。'
  }
}

// dsh-purge 内部有多处直接用 findDshHome()（快照、审计、解包标记），并不读取我们传入的 dshHome。
// 这里把实际数据目录同步到进程环境，避免它回落到不存在的 C:\\Users\\<用户>\\.dsh。
function bindEngineHome (dshHome) {
  if (dshHome && String(dshHome).trim()) process.env.DSH_HOME = path.resolve(String(dshHome).trim())
}
/** Live state: how many host patches are written, pending, skipped, n/a, plus optional toggles. */
export async function patchSummary (dshHome) {
  bindEngineHome(dshHome)
  const { asar: asarApi } = await engine()
  const stamp = readStamp(dshHome)
  const base = {
    stampVersion: stamp ? String(stamp.version || '') : null,
    stampAt: stamp ? String(stamp.at || '') : null
  }
  try {
    const { core, patches } = await engine()
    const allList = Array.isArray(patches.ALL_PATCHES)
      ? patches.ALL_PATCHES
      : (Array.isArray(core.ALL_PATCHES) ? core.ALL_PATCHES : [])
    const state = await core.gatherState({ dshHome })
    const tuning = readTuning(dshHome)
    const extraSet = new Set((Array.isArray(tuning.extraPatches) ? tuning.extraPatches : []).map(Number).filter(Number.isFinite))
    const ctxOn = tuning.contextManagement === true

    const optionalPatches = allList
      .filter((p) => p && (p.optIn || p.disabledByDefault))
      .map((p) => {
        const id = Number(p.id)
        const meta = OPTIONAL_META[id] || {}
        const enabled = p.optIn ? (ctxOn || extraSet.has(id)) : extraSet.has(id)
        return {
          id,
          name: String(p.name || `#${id}`),
          label: meta.label || String(p.name || `可选补丁 #${id}`),
          desc: meta.desc || String(p.desc || ''),
          enabled
        }
      })

    const appliedCount = Number(state.patches_applied || 0)
    const pendingCount = Number(state.patches_pending || 0)
    const patchStatusMap = (state && state.patch_status && typeof state.patch_status === 'object') ? state.patch_status : {}
    const skippedItems = allList
      .filter((p) => {
        const st = patchStatusMap[p.id] ?? patchStatusMap[String(p.id)]
        return st === 'skipped' || st === 'disabled'
      })
      .map((p) => ({
        id: Number(p.id),
        name: String(p.name || `#${p.id}`),
        status: String(patchStatusMap[p.id] ?? patchStatusMap[String(p.id)])
      }))

    let restartRequired = false
    let swapPhase = ''
    let sealedOutdated = false
    try {
      const handoff = state.ai_base && state.desktop_exe && typeof core.sealedAsarHandoff === 'function'
        ? core.sealedAsarHandoff({ execPath: state.desktop_exe })
        : null
      if (handoff && handoff.asar && fs.existsSync(handoff.asar)) {
        restartRequired = true
        try {
          const hs = JSON.parse(fs.readFileSync(handoff.asar + '.purge-handoff.json', 'utf8'))
          swapPhase = String((hs && hs.phase) || '')
        } catch { /* 还没安排换包 */ }
        // DSH 自更新后会用新的 app.asar 盖掉旧包，而 resources/app 里还是上一版解包结果。
        // 此时不能把旧解包目录的补丁计数当成当前宿主已就绪，必须重新解包+打补丁+换包。
        const st = typeof core.readUnpackedAsarStamp === 'function' ? core.readUnpackedAsarStamp() : null
        // 必须用引擎的 asar 磁盘读取器：Electron 运行时给 app.asar 路径的普通 fs.stat 会返回虚拟值。
        const info = asarApi && typeof asarApi.asarFileIdentity === 'function' ? asarApi.asarFileIdentity(handoff.asar) : null
        const samePath = st && st.file && String(st.file).replace(/\\/g, '/').toLowerCase() === String(handoff.asar).replace(/\\/g, '/').toLowerCase()
        if (!st || !info || Number(st.size) !== Number(info.size) || Number(st.mtimeMs) !== Number(info.mtimeMs) || (st.file && !samePath)) sealedOutdated = true
      }
    } catch { /* 只作提示，不影响补丁统计 */ }

    return {
      ok: true,
      engineAvailable: true,
      restartRequired,
      swapPhase,
      sealedOutdated,
      aiBase: state.ai_base || '',
      missingAiBase: state.ai_base ? '' : String(core.missingAiBaseMessage ? core.missingAiBaseMessage() : ''),
      applied: appliedCount,
      pending: pendingCount,
      skipped: Number(state.patches_skipped || 0),
      skippedItems,
      na: Number(state.patches_na || 0),
      total: appliedCount + pendingCount,
      totalAll: allList.length,
      ready: pendingCount === 0 && appliedCount > 0 && !sealedOutdated,
      optionalPatches,
      ...base
    }
  } catch (error) {
    return {
      ok: false,
      engineAvailable: false,
      aiBase: '',
      missingAiBase: '',
      restartRequired: false,
      swapPhase: '',
      sealedOutdated: false,
      applied: 0,
      pending: 0,
      skipped: 0,
      na: 0,
      total: 0,
      totalAll: 0,
      ready: false,
      optionalPatches: [],
      error: String((error && error.message) || error),
      ...base
    }
  }
}

export async function setOptionalPatch (dshHome, patchId, enabled) {
  const { core, patches } = await engine()
  const allList = Array.isArray(patches.ALL_PATCHES) ? patches.ALL_PATCHES : core.ALL_PATCHES
  const optIds = allList.filter((p) => p && (p.optIn || p.disabledByDefault)).map((p) => Number(p.id))
  const id = Number(patchId)
  if (!Number.isFinite(id) || !optIds.includes(id)) {
    throw new Error(`未知的可选补丁 ID: ${patchId}`)
  }

  const tuning = readTuning(dshHome)
  const set = new Set((Array.isArray(tuning.extraPatches) ? tuning.extraPatches : []).map(Number).filter(Number.isFinite))
  // 如果之前通过 contextManagement 整体开启过，先展开到独立集合再按单条切换
  if (tuning.contextManagement === true) {
    for (const oid of optIds) set.add(oid)
  }
  if (enabled) set.add(id)
  else set.delete(id)

  tuning.extraPatches = Array.from(set).sort((a, b) => a - b)
  tuning.contextManagement = optIds.length > 0 && optIds.every((oid) => set.has(oid))
  writeTuning(dshHome, tuning)

  // 开启时立即增量应用；关闭时保持配置落盘（用户可按需点还原再重新应用来撤回单条）
  let applyResult = null
  if (enabled) {
    applyResult = await applyPatches(dshHome)
  }
  return {
    ok: true,
    id,
    enabled: Boolean(enabled),
    extraPatches: tuning.extraPatches,
    applyResult
  }
}

export async function applyPatches (dshHome) {
  bindEngineHome(dshHome)
  const { core, patches, root } = await engine()
  const list = Array.isArray(patches.ALL_PATCHES) ? patches.ALL_PATCHES : core.ALL_PATCHES
  const opts = dshHome ? { dshHome } : {}
  const state = await core.gatherState(opts)
  // DSH 新版把宿主收进了 resources/app.asar：旧目录不存在了。
  // 按 dsh-purge 官方「应用」流程，先用 forApply 把密封归档解开到 resources/app，再写入补丁，
  // 成功后安排换包助手（等用户完全退出 DSH 再挪走 app.asar 并重启，之后才会加载打补丁的宿主）。
  let located = { aiBase: state.ai_base || null, handoff: null }
  if (typeof core.resolveOfficialAiBase === 'function') {
    located = await core.resolveOfficialAiBase(state.ai_base || null, {
      ...opts, forApply: true, exe: state.desktop_exe || ''
    })
  }
  const aiBase = located && located.aiBase
  if (!aiBase) {
    throw new Error(core.missingAiBaseMessage ? core.missingAiBaseMessage() : '未定位到 DSH 宿主目录')
  }
  const multi = await core.applyPatchesAllHosts(list, {
    ...opts, resolvedAiBase: aiBase, forApply: true, preserveClientBundles: false
  })
  const result = summarize(multi)
  const hosts = Array.isArray(multi && multi.hosts) ? multi.hosts : []
  const hostWritten = typeof core.allPatchHostsWritten === 'function' ? core.allPatchHostsWritten(hosts) : hosts.length > 0
  result.errors = Array.isArray(result.errors) ? result.errors : []
  if (!hosts.length) result.errors.push('没有找到可写入的宿主')
  if (!hostWritten) result.errors.push('宿主文件未确认完整写入')
  if (result.failed > 0 || !hosts.length || !hostWritten) {
    result.ok = false
    return result
  }
  const handoff = located && located.handoff
  if (handoff && handoff.asar && fs.existsSync(handoff.asar)) {
    result.restartRequired = true
    try {
      if (typeof core.writeUnpackedAsarStamp === 'function' && handoff.archive) core.writeUnpackedAsarStamp(handoff.archive)
    } catch { /* 仅用于跳过重复解包，失败不影响使用 */ }
    try {
      if (typeof core.scheduleSealedDesktopRestart === 'function') {
        let swap = core.scheduleSealedDesktopRestart(handoff)
        if (process.platform === 'win32' && swap) {
          const mod = await import(pathToFileURL(path.join(root, 'lib', 'windows-asar-handoff.js')).href)
          if (mod && typeof mod.confirmWindowsAsarHandoff === 'function') {
            swap = await mod.confirmWindowsAsarHandoff(handoff, swap)
          }
        }
        result.swap = swap || null
      }
    } catch (error) {
      result.ok = false
      result.errors.push('宿主已写入，但换包调度失败：' + String((error && error.message) || error))
      return result
    }
  }
  result.ok = result.errors.length === 0 && result.failed === 0
  return result
}

export async function revertPatches () {
  const { core } = await engine()
  const report = await core.revertAllHosts({})
  return {
    ok: true,
    reverted: Array.isArray(report && report.reverted) ? report.reverted.length : 0,
    errors: Array.isArray(report && report.errors)
      ? report.errors.map((entry) => (Array.isArray(entry) ? entry.map(String).join(': ') : String(entry)))
      : []
  }
}

function countOf (value) {
  if (Array.isArray(value)) return value.length
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function summarize (report) {
  const hosts = Array.isArray(report && report.hosts) ? report.hosts : []
  let applied = 0
  let already = 0
  let failed = 0
  const failedIds = []
  if (hosts.length > 0) {
    for (const host of hosts) {
      const sum = host && host.summary
      if (sum && typeof sum === 'object' && !Array.isArray(sum)) {
        applied += countOf(sum.applied)
        already += countOf(sum.already)
        failed += countOf(sum.failed)
        if (Array.isArray(sum.failed)) {
          for (const row of sum.failed) {
            const id = row && (row.patch_id ?? row.id)
            if (id !== undefined && id !== null) failedIds.push(Number(id))
          }
        }
      } else {
        const rows = Array.isArray(host && host.report) ? host.report : []
        for (const row of rows) {
          if (row.status === 'applied') applied++
          else if (row.status === 'already') already++
          else if (!['na', 'skipped', 'not_needed'].includes(row.status)) {
            failed++
            if (row.patch_id !== undefined && row.patch_id !== null) failedIds.push(Number(row.patch_id))
          }
        }
      }
    }
  } else if (report && report.report && !Array.isArray(report.report)) {
    applied = countOf(report.report.applied)
    already = countOf(report.report.already)
    failed = countOf(report.report.failed)
  }
  return {
    ok: failed === 0,
    applied,
    already,
    failed,
    failedIds,
    hooksRestoreFailed: Array.isArray(report && report.hookDenyRestoreFailed) ? report.hookDenyRestoreFailed.length : 0,
    hosts: hosts.length || 1
  }
}