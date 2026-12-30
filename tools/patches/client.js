/**
 * 零界 (LingJie) — DSH 客户端面板
 * 原生嵌入式布局（露出左侧菜单栏）+ 零界正版六边形绿核 Logo + 可选补丁开关 + 实时悬浮说明
 */
window.__ModuleLoader__.load({
  id: 'dsh-reverse-suite',
  factory (require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const SUITE = '/reverse-suite'
    const PAGE_KEY = 'dsh-reverse-suite'

    // 固定高对比配色：不随宿主浅色/深色主题漂移，避免按钮变黑块、开关消失
    const BG = '#f8fafc'
    const CARD = '#ffffff'
    const CARD_SUB = '#e2e8f0'
    const INK = '#0f172a'
    const DIM = '#64748b'
    const LINE = '#cbd5e1'
    const FAINT = '#e2e8f0'
    const CYAN = '#0284c7'
    const OK = '#16a34a'
    const WARN = '#d97706'
    const BAD = '#dc2626'
    const GENN_SCOPE = '/genn/scope'
    const FONT = 'inherit'

    // 零界正版 Logo（1:1 还原：深黑圆角底 + 纯白粗线六边形 + 居中翠绿实心圆点）
    function Mark ({ size, muted }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': true,
        style: { flex: '0 0 auto', display: 'block' }
      },
      h('rect', { x: 2, y: 2, width: 60, height: 60, rx: 15, fill: '#111317', stroke: '#2A2F38', strokeWidth: 2 }),
      h('polygon', { points: '32,12 49,22 49,42 32,52 15,42 15,22', fill: '#111317', stroke: muted ? '#94A3B8' : '#FFFFFF', strokeWidth: 4.8, strokeLinejoin: 'miter' }),
      h('circle', { cx: 32, cy: 32, r: 7.2, fill: muted ? '#94A3B8' : '#22C55E' })
      )
    }

    async function getJson (url, init) {
      const headers = { accept: 'application/json', ...(init && init.headers ? init.headers : {}) }
      const response = await fetch(url, { ...init, headers })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || body.ok === false) throw new Error(body.error || `HTTP ${response.status}`)
      return body
    }

    function Button ({ children, onClick, tone, busy, solid, title }) {
      const color = busy ? DIM : tone || INK
      return h('button', {
        type: 'button',
        title,
        onClick,
        disabled: busy,
        style: {
          border: `1px solid ${busy ? LINE : color}`,
          background: solid && !busy ? color : 'transparent',
          color: solid && !busy ? '#ffffff' : color,
          borderRadius: 8,
          padding: '6px 13px',
          fontFamily: FONT,
          fontSize: 12,
          fontWeight: 600,
          lineHeight: 1.2,
          cursor: busy ? 'progress' : 'pointer',
          opacity: busy ? 0.6 : 1,
          whiteSpace: 'nowrap'
        }
      }, busy ? '处理中…' : children)
    }

    function ToggleSwitch ({ checked, busy, onChange }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        disabled: busy,
        onClick: () => !busy && onChange(!checked),
        style: {
          position: 'relative',
          width: 40,
          height: 22,
          borderRadius: 11,
          border: `1px solid ${checked ? OK : '#94a3b8'}`,
          background: checked ? OK : CARD_SUB,
          boxShadow: '0 1px 2px rgba(15,23,42,0.12)',
          cursor: busy ? 'progress' : 'pointer',
          padding: 0,
          flex: '0 0 auto',
          opacity: busy ? 0.6 : 1,
          transition: 'background 150ms ease, border-color 150ms ease'
        }
      },
      h('span', {
        style: {
          position: 'absolute',
          top: 2,
          left: checked ? 20 : 2,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 1px 2px rgba(15,23,42,0.25)',
          transition: 'left 150ms ease'
        }
      }))
    }

    function StatBox ({ label, value, tone, tip }) {
      const [showTip, setShowTip] = useState(false)
      return h('div', {
        style: {
          position: 'relative', flex: '1 1 120px', minWidth: 0, padding: '10px 12px',
          border: `1px solid ${showTip ? CYAN : LINE}`, borderRadius: 10, background: CARD
        }
      },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 5 } },
        h('span', { style: { fontSize: 11, fontWeight: 500, color: DIM } }, label),
        h('span', {
          onMouseEnter: () => setShowTip(true),
          onMouseLeave: () => setShowTip(false),
          onClick: () => setShowTip((v) => !v),
          style: {
            width: 15, height: 15, borderRadius: '50%',
            border: `1px solid ${showTip ? CYAN : LINE}`,
            fontSize: 10, fontWeight: 600, lineHeight: '13px',
            color: showTip ? CYAN : DIM,
            textAlign: 'center', flex: '0 0 auto', cursor: 'help', userSelect: 'none'
          }
        }, '?')
      ),
      h('div', { style: { fontSize: 20, fontWeight: 700, lineHeight: 1.25, color: tone || INK, marginTop: 4 } }, String(value)),
      showTip && tip
        ? h('div', {
          style: {
            position: 'absolute', left: 0, right: 0, top: 'calc(100% + 6px)', zIndex: 99,
            padding: '8px 10px', borderRadius: 8, background: '#0f172a',
            border: `1px solid ${CYAN}`, color: '#e8eef8', fontSize: 11, lineHeight: 1.55,
            boxShadow: '0 8px 24px rgba(0,0,0,0.55)', pointerEvents: 'none'
          }
        }, tip)
        : null
      )
    }

    function Row ({ left, sub, right, ok }) {
      return h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, padding: '5px 0', borderBottom: `1px solid ${FAINT}` } },
        h('span', {
          'aria-hidden': true,
          style: {
            width: 6, height: 6, borderRadius: '50%', flex: '0 0 auto', marginTop: 6,
            background: ok === undefined ? DIM : ok ? OK : BAD
          }
        }),
        h('span', { style: { fontSize: 12, fontWeight: 600, color: INK } }, left),
        sub ? h('span', { style: { fontSize: 11, color: DIM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, sub) : null,
        h('span', { style: { fontSize: 11, fontWeight: 500, color: DIM, marginLeft: 'auto', textAlign: 'right', flex: '0 0 auto' } }, right || '')
      )
    }

    // 原生嵌入式主页面（照搬 dsh-purge 的 .dshpp-page 布局：不盖住左侧菜单栏）
    function SuitePage () {
      const [status, setStatus] = useState(null)
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState('')
      const [note, setNote] = useState(null)
      const [upd, setUpd] = useState(null)

      const load = useCallback(async () => {
        try {
          setStatus(await getJson(`${SUITE}/status`))
          setError(null)
        } catch (caught) {
          setError(String(caught && caught.message || caught))
        }
      }, [])

      const checkUpdate = useCallback(async (manual = false) => {
        if (manual) { setBusy('检查更新'); setNote(null) }
        try {
          const res = await fetch(`${SUITE}/check-update${manual ? '?force=1' : ''}`, { headers: { accept: 'application/json' } })
          const data = await res.json().catch(() => null)
          if (data && data.ok) {
            setUpd(data)
            if (manual) {
              setNote({
                text: data.hasUpdate
                  ? `发现零界新版本 ${data.latest}（当前 ${data.current}），请点击上方「前往下载」更新。`
                  : `当前已是最新版本（${data.current}）。`,
                bad: false
              })
            }
          } else if (manual) {
            setNote({ text: `检查更新失败：${(data && data.error) || '网络不可达'}`, bad: true })
          }
        } catch (caught) {
          if (manual) setNote({ text: `检查更新失败：${String(caught && caught.message || caught)}`, bad: true })
        } finally {
          if (manual) setBusy('')
        }
      }, [])

      const runSelfUpdate = useCallback(async () => {
        setBusy('一键覆盖更新')
        setNote(null)
        try {
          const res = await getJson(`${SUITE}/self-update`, { method: 'POST' })
          setUpd((prev) => prev ? { ...prev, hasUpdate: false, current: res.updatedTo || prev.latest } : prev)
          setNote({
            text: `已从 GitHub 下载并覆盖本地零界插件（${res.previous} -> ${res.updatedTo}），完全退出并重开 DSH 即生效！`,
            bad: false
          })
        } catch (caught) {
          setNote({ text: `端内覆盖更新失败：${String(caught && caught.message || caught)}`, bad: true })
        } finally {
          setBusy('')
        }
      }, [])

      useEffect(() => {
        load()
        checkUpdate(false)
      }, [load, checkUpdate])

      const act = useCallback(async (path, label, okText) => {
        setBusy(label)
        setNote(null)
        try {
          const result = await getJson(`${SUITE}${path}`, { method: 'POST' })
          if (result.status) setStatus(result.status)
          const r = result.result || {}
          const detail = r.reverted !== undefined
            ? `：撤掉 ${r.reverted} 条`
            : (r.failed > 0
                ? `：写入 ${r.applied} 条，失败 ${r.failed} 条`
                : `：新写入 ${r.applied || 0} 条，本来就位 ${r.already || 0} 条`)
          let text = `${okText || label}${detail}`
          if (Array.isArray(r.errors) && r.errors.length > 0) text += `；${r.errors.join('；')}`
          if (r.restartRequired) {
            const armed = r.swap && (r.swap.scheduled || r.swap.pending || r.swap.manualQuit || (r.swap.handoff && ['ready', 'waiting_for_quit', 'waiting_for_unlock'].includes(r.swap.handoff.phase)))
            text += armed
              ? '；换包助手已就绪：请完全退出 DSH（托盘退出），助手会自动挪走旧包；之后手动重新打开 DSH 即加载已写入补丁的宿主。'
              : '；请完全退出 DSH 后重开以完成换包。'
          }
          setNote({ text, bad: Number(r.failed || 0) > 0 || (Array.isArray(r.errors) && r.errors.length > 0) || r.ok === false })
          if (!result.status) await load()
        } catch (caught) {
          setNote({ text: `${label}失败：${String(caught && caught.message || caught)}`, bad: true })
        } finally {
          setBusy('')
        }
      }, [load])

      const toggleOptional = useCallback(async (patch, nextEnabled) => {
        const key = `opt-${patch.id}`
        setBusy(key)
        setNote(null)
        try {
          const res = await getJson(`${SUITE}/patches/optional`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ id: patch.id, enabled: nextEnabled })
          })
          if (res.status) setStatus(res.status)
          else await load()
          setNote({
            text: nextEnabled
              ? `已开启可选补丁「${patch.label}」并自动写入宿主，重启 DSH 后完整生效。`
              : `已关闭可选补丁「${patch.label}」（如需彻底撤回已写入的该条，请先点「还原」再点「应用」）。`,
            bad: false
          })
        } catch (caught) {
          setNote({ text: `切换可选补丁失败：${String(caught && caught.message || caught)}`, bad: true })
        } finally {
          setBusy('')
        }
      }, [load])

      const p = status ? status.hostPatches || {} : {}
      const applied = Number(p.applied || 0)
      const total = Number(p.total || 0)
      const pending = Number(p.pending || 0)
      const skipped = Number(p.skipped || 0)
      const skippedItems = Array.isArray(p.skippedItems) ? p.skippedItems : []
      const na = Number(p.na || 0)
      const optionalPatches = Array.isArray(p.optionalPatches) ? p.optionalPatches : []
      const skippedTip = skippedItems.length > 0
        ? `当前包含 ${skippedItems.length} 条：${skippedItems.map((it) => `#${it.id} ${it.name}（${it.status === 'disabled' ? '可选未开启' : '当前宿主无需此修改，自动跳过'}）`).join('；')}。`
        : '包含两类：1）下方未开启的可选补丁；2）当前宿主已不含旧锚点、引擎自动跳过的补丁（属正常现象，不影响生效）。'
      const percent = total > 0 ? Math.min(100, Math.round((applied / total) * 100)) : 0
      const skills = status ? Math.max(status.skills.dshHome, status.skills.agents) : 0
      const allDone = total > 0 && pending === 0 && !p.sealedOutdated

      return h('div', {
        style: {
          width: '100%',
          minWidth: 0,
          height: '100%',
          minHeight: 0,
          overflowY: 'auto',
          boxSizing: 'border-box',
          background: BG,
          color: INK,
          fontFamily: FONT,
          fontSize: 'var(--dsh-content-font-size, 13px)',
          lineHeight: 1.55,
          padding: '20px clamp(14px, 3%, 28px) 36px'
        }
      },
      h('div', { style: { maxWidth: 920, margin: '0 auto' } },

        // ── 顶部标题与操作栏 ────────────────────────────────────────────
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' } },
          h(Mark, { size: 30 }),
          h('div', { style: { flex: '1 1 auto', minWidth: 150 } },
            h('div', { style: { fontSize: 17, fontWeight: 700, lineHeight: 1.25 } }, '零界 · 宿主状态'),
            h('div', { style: { fontSize: 11, fontWeight: 500, color: DIM, letterSpacing: 0.4 } },
              `LINGJIE SUITE v${status ? status.version : '1.2.0'}`)
          ),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h(Button, { onClick: () => act('/patches/apply', '应用', '补丁已应用'), tone: INK, solid: true, busy: busy === '应用' }, '应用'),
            h(Button, { onClick: () => act('/patches/revert', '还原', '补丁已还原'), tone: BAD, busy: busy === '还原' }, '还原'),
            h(Button, { onClick: () => act('/sync', '同步', '技能已对齐'), tone: CYAN, busy: busy === '同步' }, '同步技能'),
            h(Button, { onClick: () => checkUpdate(true), tone: OK, busy: busy === '检查更新' }, '检查更新'),
            h(Button, { onClick: load, tone: DIM, busy: busy === '刷新' }, '刷新')
          )
        ),

        // ── GitHub 新版本提醒横幅（支持端内一键覆盖更新 + 手动下载 EXE） ──
        upd && upd.hasUpdate
          ? h('div', {
            style: {
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
              border: `1px solid ${OK}`, borderRadius: 10, background: 'rgba(34, 197, 94, 0.12)',
              padding: '10px 14px', marginBottom: 12
            }
          },
          h('div', { style: { fontSize: 12.5, fontWeight: 600, color: OK } },
            `发现零界新版本 ${upd.latest}（当前 ${upd.current}）`),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            upd.canSelfUpdate
              ? h(Button, { onClick: runSelfUpdate, tone: OK, solid: true, busy: busy === '一键覆盖更新' }, '一键覆盖更新')
              : null,
            h('a', {
              href: upd.url || 'https://github.com/lenlanF/lingjie-agent-hub-merged/releases/latest',
              target: '_blank',
              rel: 'noopener noreferrer',
              style: {
                textDecoration: 'none', borderRadius: 7, padding: '6px 12px',
                border: `1px solid ${OK}`, color: OK, fontSize: 12, fontWeight: 600
              }
            }, upd.canSelfUpdate ? '下载 EXE' : '前往下载')
          )
          )
          : null,

        // ── 主进度卡片 ──────────────────────────────────────────────────
        h('div', {
          style: { border: `1px solid ${LINE}`, borderRadius: 12, background: CARD, padding: '16px 18px 14px', marginBottom: 12 }
        },
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' } },
          h('span', { style: { fontSize: 32, fontWeight: 800, lineHeight: 1, letterSpacing: -0.5 } }, String(applied)),
          h('span', { style: { fontSize: 14, fontWeight: 600, color: DIM } }, `/ ${total} 条已写入宿主`),
          h('span', {
            style: {
              fontSize: 11, fontWeight: 600, lineHeight: 1,
              color: allDone ? OK : WARN,
              border: `1px solid ${allDone ? OK : WARN}`,
              borderRadius: 20, padding: '4px 9px', marginLeft: 'auto'
            }
          }, allDone ? '宿主补丁全部就位' : (p.sealedOutdated ? 'DSH 已更新，需重新应用' : (total === 0 ? '尚未扫描到宿主' : `还有 ${pending} 条待应用`)))
        ),
        h('div', { style: { height: 5, borderRadius: 3, background: FAINT, marginTop: 12, overflow: 'hidden' } },
          h('div', { style: { width: `${percent}%`, height: '100%', background: allDone ? OK : CYAN, borderRadius: 3, transition: 'width 240ms ease' } })
        ),
        p.aiBase
          ? h('div', { style: { fontSize: 11, color: DIM, marginTop: 8, wordBreak: 'break-all' } }, p.aiBase)
          : h('div', { style: { fontSize: 11, color: WARN, marginTop: 8 } },
            p.error ? `补丁引擎没就绪：${p.error}` : (p.missingAiBase || '还没定位到已安装的 DSH 程序本体。桌面版启动一次后点「应用」重试。'))
        ),
        p.aiBase && p.sealedOutdated
          ? h('div', { style: { fontSize: 11.5, color: WARN, marginTop: 6 } }, '检测到 DSH 已更新：请点「应用」重新解包并写入补丁（DSH 启动后也会自动尝试）。')
          : null,
        p.aiBase && p.restartRequired && !p.sealedOutdated
          ? h('div', { style: { fontSize: 11.5, color: ['ready','waiting_for_quit','waiting_for_unlock','starting','moving'].includes(p.swapPhase) ? CYAN : WARN, marginTop: 6 } },
            ['ready','waiting_for_quit','waiting_for_unlock','starting','moving'].includes(p.swapPhase)
              ? '换包助手已就绪：请完全退出 DSH（托盘退出），助手会自动挪走旧包；之后手动重新打开 DSH 即加载新宿主。'
              : (p.swapPhase === 'failed' ? '换包助手启动失败：请再点一次「应用」重试。' : '宿主已解包并写入补丁，请再点一次「应用」安排换包，然后完全退出重开。'))
          : null,

        // ── 四项统计（实时悬浮说明） ────────────────────────────────────
        h('div', { style: { display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' } },
          h(StatBox, { label: '已应用', value: applied, tone: OK, tip: '已成功写入当前 DSH 桌面端本体的补丁条数。' }),
          h(StatBox, { label: '待应用', value: pending, tone: pending ? WARN : DIM, tip: '适用于当前版本但尚未写入的补丁；点击右上角「应用」即可一键补齐。' }),
          h(StatBox, { label: '已跳过 / 未启用', value: skipped, tone: DIM, tip: skippedTip }),
          h(StatBox, { label: '本端不适用', value: na, tone: DIM, tip: '仅针对其他环境（如 Web 版 / 旧版 DSH / macOS 专属）的补丁，当前 Windows 桌面版无需打，属于正常现象，不是失败。' })
        ),

        // ── 可选补丁开关区 ──────────────────────────────────────────────
        optionalPatches.length > 0
          ? h('div', {
            style: { border: `1px solid ${LINE}`, borderRadius: 12, background: CARD, padding: '14px 16px', marginBottom: 14 }
          },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 } },
            h('span', { style: { fontSize: 12, fontWeight: 600, color: INK } }, '可选补丁开关'),
            h('span', { style: { fontSize: 11, color: DIM } }, '开启后立即写入宿主，重启 DSH 生效')
          ),
          optionalPatches.map((op) =>
            h('div', {
              key: op.id,
              style: {
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '8px 0', borderTop: `1px solid ${FAINT}`
              }
            },
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h('div', { style: { fontSize: 12.5, fontWeight: 600, color: INK } },
                `#${op.id} ${op.label}`,
                h('span', { style: { marginLeft: 8, fontSize: 10.5, fontWeight: 500, color: op.enabled ? OK : DIM } },
                  op.enabled ? '已开启' : '未启用')
              ),
              h('div', { style: { fontSize: 11, color: DIM, marginTop: 2 } }, op.desc)
            ),
            h(ToggleSwitch, {
              checked: Boolean(op.enabled),
              busy: busy === `opt-${op.id}`,
              onChange: (val) => toggleOptional(op, val)
            })
            )
          )
          )
          : null,

        note
          ? h('div', {
            style: {
              fontSize: 12, fontWeight: 500, color: note.bad ? BAD : OK,
              border: `1px solid ${note.bad ? BAD : OK}`, borderRadius: 9,
              padding: '8px 12px', marginBottom: 14
            }
          }, note.text)
          : null,
        error
          ? h('div', {
            style: { fontSize: 12, fontWeight: 500, color: WARN, border: `1px solid ${WARN}`, borderRadius: 9, padding: '8px 12px', marginBottom: 14 }
          }, `读状态失败：${error}`)
          : null,

        // ── 组件与技能概览 ──────────────────────────────────────────────
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 } },

          h('div', { style: { border: `1px solid ${LINE}`, borderRadius: 12, background: CARD, padding: '14px 16px' } },
            h('div', { style: { fontSize: 12, fontWeight: 600, color: DIM, marginBottom: 6 } },
              `组件 ${status ? `${status.linked}/${status.plugins ? status.plugins.length : 12}` : ''}`),
            (status ? status.plugins : []).map((entry) =>
              h(Row, { key: entry.name, left: entry.name, sub: entry.role, ok: entry.linked, right: entry.linked ? '就绪' : '缺失' }))
          ),

          h('div', { style: { border: `1px solid ${LINE}`, borderRadius: 12, background: CARD, padding: '14px 16px', alignSelf: 'start' } },
            h('div', { style: { fontSize: 12, fontWeight: 600, color: DIM, marginBottom: 6 } }, '技能与预设'),
            h(Row, { left: '本地实战技能', right: `${skills} 个`, ok: skills > 0 }),
            h(Row, { left: '红队技能', right: `${status ? status.redteamSkills : 0} 个`, ok: status ? status.redteamSkills > 0 : false }),
            h(Row, { left: '智能体预设', right: `${status ? status.presets : 0} 个`, ok: status ? status.presets > 0 : false }),
            h(Row, { left: '配置档', right: status ? status.profile : '—' })
          )
        ),

        h('div', { style: { fontSize: 11, color: DIM, marginTop: 16 } },
          '提示：左侧菜单栏可直接切回任意对话；如需应用可选补丁（#18 / #19），打开上方对应开关即可自动写入。'
        )
      )
      )
    }

    function SuiteGlyph () {
      return h(Mark, { size: 18 })
    }

    function SuiteChip () {
      const [skills, setSkills] = useState(null)
      const [failed, setFailed] = useState(false)
      const [hasUpdate, setHasUpdate] = useState(false)
      const [enabled, setEnabled] = useState(true)
      const [toggling, setToggling] = useState(false)
      const [menuOpen, setMenuOpen] = useState(false)
      const [lab, setLab] = useState(null)
      const [labBusy, setLabBusy] = useState(false)
      const [panelOpen, setPanelOpen] = useState(false)
      const boxRef = useRef(null)

      const load = useCallback(async () => {
        try {
          const [st, sc] = await Promise.all([
            getJson(`${SUITE}/status`),
            fetch(GENN_SCOPE, { headers: { accept: 'application/json' } }).then((r) => r.json()).catch(() => null)
          ])
          setSkills(Math.max(st.skills.dshHome, st.skills.agents))
          if (sc && typeof sc.enabled === 'boolean') setEnabled(sc.enabled)
        } catch {
          setFailed(true)
        }
        fetch(`${SUITE}/check-update`, { headers: { accept: 'application/json' } })
          .then((r) => r.json())
          .then((d) => { if (d && d.ok && d.hasUpdate) setHasUpdate(true) })
          .catch(() => {})
      }, [])

      useEffect(() => { load() }, [load])

      // 点击外部关闭菜单
      useEffect(() => {
        if (!menuOpen) return
        const onDown = (e) => {
          if (boxRef.current && !boxRef.current.contains(e.target)) setMenuOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        return () => document.removeEventListener('mousedown', onDown)
      }, [menuOpen])

      const toggle = useCallback(async () => {
        if (toggling) return
        setToggling(true)
        try {
          const res = await fetch(GENN_SCOPE, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ enabled: !enabled })
          })
          const d = await res.json().catch(() => null)
          if (res.ok && d && d.ok) setEnabled(Boolean(d.enabled))
        } catch {} finally { setToggling(false) }
      }, [enabled, toggling])

      const fetchLab = useCallback(async () => {
        try {
          const r = await fetch('/seep-workbench/api', { credentials: 'same-origin' })
          if (!r.ok) { setLab(null); return }
          const d = await r.json()
          setLab(d && d.lab ? d.lab : null)
        } catch { setLab(null) }
      }, [])

      useEffect(() => { if (menuOpen) fetchLab() }, [menuOpen, fetchLab])

      const toggleLab = useCallback(async () => {
        if (labBusy) return
        setLabBusy(true)
        try {
          const next = !(lab && lab.injecting)
          const res = await fetch('/seep-workbench/api', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'lab', active: next, enabled: true })
          })
          const d = await res.json().catch(() => null)
          if (d && d.lab) setLab(d.lab)
        } catch {} finally { setLabBusy(false) }
      }, [lab, labBusy])

      const openPanel = useCallback(() => {
        setMenuOpen(false)
        // 宿主侧栏行的真实 DOM 是 button[aria-label="零界"]（见 PanelRow.tsx）
        const candidates = Array.from(document.querySelectorAll('button[aria-label]'))
          .filter((b) => (b.getAttribute('aria-label') || '').trim() === '零界')
        for (const b of candidates) {
          if (b.offsetParent !== null && typeof b.click === 'function') { b.click(); return }
        }
        setPanelOpen(true)
      }, [])

      const tone = failed ? BAD : (!enabled ? DIM : (hasUpdate ? OK : CYAN))
      const statusText = failed ? '零界状态未知' : (!enabled ? '零界已停用' : (hasUpdate ? '零界有更新' : (`零界已启用 · ${skills === null ? '载入中' : skills + ' 项技能'}`)))
      const labOn = Boolean(lab && lab.injecting)

      const menuItem = (label, stateText, on, busy, fn, tip) => h('button', {
        type: 'button', role: 'menuitemcheckbox', 'aria-checked': on, disabled: busy, title: tip, onClick: fn,
        style: {
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '6px 10px', borderRadius: 6, border: 'none', textAlign: 'left',
          background: on ? 'rgba(2,132,199,0.12)' : 'transparent', color: INK,
          fontSize: 12, fontWeight: 500, cursor: busy ? 'progress' : 'pointer', opacity: busy ? 0.6 : 1
        }
      },
      h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
        h('span', { style: { width: 8, height: 8, borderRadius: 4, background: on ? OK : '#94a3b8' } }),
        label),
      h('span', { style: { fontSize: 11, color: on ? OK : DIM, whiteSpace: 'nowrap' } }, busy ? '...' : stateText))

      return h('div', { ref: boxRef, style: { position: 'relative', display: 'inline-flex', alignItems: 'center', marginRight: 6 } },
        h('button', {
          type: 'button',
          'aria-label': '零界与 Lab 总闸',
          'aria-haspopup': 'menu',
          'aria-expanded': menuOpen,
          title: `${statusText} · 点击选择零界 / Lab 总闸`,
          onClick: () => setMenuOpen((v) => !v),
          style: {
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 28, height: 26, padding: 0, borderRadius: 8,
            border: `1px solid ${tone}`, background: enabled ? 'rgba(2,132,199,0.10)' : 'rgba(100,116,139,0.12)',
            color: tone, cursor: 'pointer'
          }
        },
        h(Mark, { size: 16, muted: !enabled })),
        menuOpen
          ? h('div', {
              role: 'menu',
              'aria-label': '零界与 Lab 总闸',
              style: {
                position: 'absolute', left: 0, bottom: 34, zIndex: 100000,
                minWidth: 200, padding: 6, borderRadius: 10, border: `1px solid ${LINE}`,
                background: CARD, boxShadow: '0 10px 30px rgba(15,23,42,0.25)',
                display: 'flex', flexDirection: 'column', gap: 2
              }
            },
            menuItem('零界', enabled ? '已启用' : '已停用', enabled, toggling, toggle, '切换零界（热生效）'),
            menuItem('Lab 总闸', lab === null ? '不可用' : (labOn ? '已开启' : '已关闭'), labOn, labBusy, toggleLab, 'Seep 逆向工作台 Lab 模式（只影响当前会话）'),
            h('div', { style: { height: 1, background: LINE, margin: '4px 0' } }),
            h('button', {
              type: 'button', role: 'menuitem', onClick: openPanel,
              style: {
                textAlign: 'left', padding: '6px 10px', borderRadius: 6, border: 'none',
                background: 'transparent', color: INK, fontSize: 12, cursor: 'pointer'
              }
            }, '打开零界配置面板')
          )
          : null,
        panelOpen
          ? h('div', {
              role: 'dialog',
              'aria-label': '零界配置面板',
              style: {
                position: 'fixed', inset: 0, zIndex: 99999,
                background: 'rgba(15,23,42,0.45)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', padding: 20
              },
              onClick: (e) => { if (e.target === e.currentTarget) setPanelOpen(false) }
            },
            h('div', {
              style: {
                width: 'min(960px, 100%)', height: 'min(720px, 90vh)',
                background: BG, border: `1px solid ${LINE}`, borderRadius: 14,
                boxShadow: '0 24px 64px rgba(15,23,42,0.35)',
                display: 'flex', flexDirection: 'column', overflow: 'hidden'
              }
            },
            h('div', {
              style: {
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 14px', borderBottom: `1px solid ${LINE}`, background: CARD
              }
            },
            h('span', { style: { fontSize: 12, fontWeight: 600, color: INK } }, '零界 · 宿主状态'),
            h('button', {
              type: 'button', title: '关闭',
              onClick: () => setPanelOpen(false),
              style: {
                width: 26, height: 26, borderRadius: 6, border: `1px solid ${LINE}`,
                background: CARD, color: DIM, fontSize: 14, lineHeight: 1, cursor: 'pointer'
              }
            }, '×')
            ),
            h('div', { style: { flex: '1 1 auto', minHeight: 0, overflow: 'hidden' } }, h(SuitePage))
            )
          )
          : null
      )
    }

    return {
      inject: ['slots'],
      apply (ctx) {
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({
            name: 'sidebar.panellist',
            id: PAGE_KEY,
            order: 20,
            label: '零界'
          }, SuiteGlyph))

        ctx.slots.inject('main', () =>
          ctx.slots.register({
            name: 'main',
            key: PAGE_KEY
          }, SuitePage))

        ctx.slots.inject('conversation.input.left', () =>
          ctx.slots.register({
            name: 'conversation.input.left',
            id: 'dsh-reverse-suite-chip',
            order: 92
          }, SuiteChip))
      }
    }
  }
})