import { spawnSync } from 'node:child_process'
// 把各上游的『优秀部分』叠加到 lingjie 基座载荷上（同质判定见 INTEGRATION.md）
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const CACHE = path.join(ROOT, '.cache')
const PAYLOAD = path.join(CACHE, 'payload')
const ENGINE = path.join(PAYLOAD, 'dsh', 'plugin', 'vendor', 'lingjie-preset-engine')
const MINGLINK = path.join(CACHE, 'minglink')
const ZEROX = path.join(CACHE, 'zerox')

function must(p) { if (!fs.existsSync(p)) throw new Error('缺少素材: ' + p); return p }
function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.copyFileSync(must(src), dst)
}

// ---- 1. DSH 预设引擎内容升级：Minglink v3.1.9（更完善的提示词/知识库/专家编队/词表） ----
// 保留 lingjie 自己的 index.js + lib/pierce（流式首 400 字重试），只换纯数据与无身份锁的模块。
copyFile(path.join(MINGLINK, 'prompts', 'N2.md'), path.join(ENGINE, 'prompts', 'N2.md'))
copyFile(path.join(MINGLINK, 'prompts', 'preheat-card.md'), path.join(ENGINE, 'prompts', 'preheat-card.md'))
copyFile(path.join(MINGLINK, 'armor-rules.js'), path.join(ENGINE, 'armor-rules.js'))
copyFile(path.join(MINGLINK, 'specialists', 'roster.json'), path.join(ENGINE, 'specialists', 'roster.json'))
for (const f of fs.readdirSync(path.join(MINGLINK, 'knowledge'))) {
  if (f.endsWith('.md') || f === 'index.json') copyFile(path.join(MINGLINK, 'knowledge', f), path.join(ENGINE, 'knowledge', f))
}
console.log('[integrate] DSH 预设引擎内容已升级为 Minglink v3.1.9 资产')

// ---- 2. 新增 Claude Code 端：ZERO-X 的安装脚本 + 指令集 ----
const CLAUDE = path.join(PAYLOAD, 'claude-core')
fs.mkdirSync(CLAUDE, { recursive: true })
copyFile(path.join(ZEROX, 'install-claude.ps1'), path.join(CLAUDE, 'install-claude.ps1'))
copyFile(path.join(ZEROX, 'memory', '指令集.md'), path.join(CLAUDE, 'prompt.md'))
console.log('[integrate] Claude Code 载荷已加入 claude-core/')

// ---- 2b. OpenCode / ZCode 端：同一套 ZERO-X 安装脚本 + 默认提示词 ----
const DEFAULT_PROMPT = path.join(ZEROX, 'memory', '针对', '默认.md')
for (const [core, script] of [['opencode-core', 'install-opencode.ps1'], ['zcode-core', 'install-zcode.ps1']]) {
  const dir = path.join(PAYLOAD, core)
  fs.mkdirSync(dir, { recursive: true })
  copyFile(path.join(ZEROX, script), path.join(dir, script))
  copyFile(DEFAULT_PROMPT, path.join(dir, 'prompt.md'))
}
console.log('[integrate] OpenCode / ZCode 载荷已加入 opencode-core/ zcode-core/')

// ---- 2c. Trae 端：仅提示词（写入逻辑在 C# 里，双通道 user_rules + memory） ----
const TRAE = path.join(PAYLOAD, 'trae-core')
fs.mkdirSync(TRAE, { recursive: true })
copyFile(DEFAULT_PROMPT, path.join(TRAE, 'prompt.md'))
console.log('[integrate] Trae 载荷已加入 trae-core/')

// ---- 2d. 海鸥 5 个技能（改造为 SKILL.md frontmatter 格式）加入共享技能库 ----
const SKILL_SRC = path.join(ROOT, 'tools', 'skills')
const SKILL_DST = path.join(PAYLOAD, 'dsh', 'plugin', 'assets', 'skills')
if (fs.existsSync(SKILL_SRC)) {
  for (const name of fs.readdirSync(SKILL_SRC)) {
    const srcFile = path.join(SKILL_SRC, name, 'SKILL.md')
    if (!fs.existsSync(srcFile)) continue
    const dstDir = path.join(SKILL_DST, name)
    fs.mkdirSync(dstDir, { recursive: true })
    fs.copyFileSync(srcFile, path.join(dstDir, 'SKILL.md'))
  }
  console.log('[integrate] 海鸥 5 个技能已加入共享技能库')
}

// ---- 3. 更新检查改指向本仓库，避免被上游版本覆盖 ----
const OLD_REPO = 'Wraithborn/lingjie-agent-hub'
const NEW_REPO = 'lenlanF/lingjie-agent-hub-merged'
for (const rel of ['index.js', 'client.js']) {
  const f = path.join(PAYLOAD, 'dsh', 'plugin', rel)
  if (fs.existsSync(f)) {
    const t = fs.readFileSync(f, 'utf8')
    fs.writeFileSync(f, t.split(OLD_REPO).join(NEW_REPO), 'utf8')
  }
}
console.log('[integrate] DSH 插件更新地址已改指 ' + NEW_REPO)

// ---- 3b. 面板与会话胶囊修复（浅色主题可见性 + 会话内一键启停） ----
copyFile(path.join(ROOT, 'tools', 'patches', 'client.js'), path.join(PAYLOAD, 'dsh', 'plugin', 'client.js'))
copyFile(path.join(ROOT, 'tools', 'patches', 'patches.js'), path.join(PAYLOAD, 'dsh', 'plugin', 'lib', 'patches.js'))
copyFile(path.join(ROOT, 'tools', 'patches', 'windows-asar-handoff.js'), path.join(PAYLOAD, 'dsh', 'plugin', 'vendor', 'dsh-purge-community', 'lib', 'windows-asar-handoff.js'))
// ---- 3c. 编译原生换包助手（WMI 无法在受作业约束的宿主里启动 powershell.exe，改用原生 exe） ----
const purgeLib = path.join(PAYLOAD, 'dsh', 'plugin', 'vendor', 'dsh-purge-community', 'lib');
const csc = process.env.CSC_EXE || 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
if (fs.existsSync(csc)) {
  const helperOut = path.join(purgeLib, 'lingjie-asar-handoff.exe');
  const compiled = spawnSync(csc, ['-nologo', '-target:exe', '-out:' + helperOut, '-r:System.Web.Extensions.dll', '-r:System.Core.dll', path.join(purgeLib, 'windows-asar-handoff.cs'), path.join(ROOT, 'tools', 'patches', 'lingjie-asar-handoff.cs')], { encoding: 'utf8' });
  if (compiled.status !== 0 || !fs.existsSync(helperOut)) throw new Error('换包助手编译失败: ' + (compiled.stdout || '') + (compiled.stderr || ''));
  console.log('[integrate] 原生换包助手已编译: ' + helperOut);
} else {
  console.log('[integrate] 未找到 csc.exe，保留已有 lingjie-asar-handoff.exe（若不存在则换包会退回到系统 PowerShell 路径）');
}
copyFile(path.join(ROOT, 'tools', 'patches', 'lingjie-preset-engine-index.js'), path.join(ENGINE, 'index.js'))
copyFile(path.join(ROOT, 'tools', 'patches', 'preset-rows.js'), path.join(ENGINE, 'preset-rows.js'))
console.log('[integrate] DSH 面板配色、会话启停开关与预设兼容修复已应用')

// ---- 4. meta.json 标记为本项目构建 ----
const metaPath = path.join(PAYLOAD, 'meta.json')
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
meta.product = 'LingJie-Merged'
meta.version = '1.3.0'
meta.base = 'Wraithborn/lingjie-agent-hub v1.0.9'
meta.dshPluginVersion = '1.0.0'
meta.dshEngineContent = 'Minglink/dsh-infinite-gen-n v3.1.9'
meta.claudeCore = '1276486/ZERO-X-Bypass-Jailbreak install-claude.ps1'
meta.zeroXEnds = 'claude, opencode, zcode'
meta.builtAt = new Date().toISOString()
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8')
console.log('[integrate] 完成')