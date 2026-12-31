// 拉取构建所需的上游素材到 .cache/（首次构建需要网络；之后复用本地缓存）
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'

const ROOT = path.resolve(import.meta.dirname, '..')
const CACHE = path.join(ROOT, '.cache')
const PINNED = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'pinned-sources.json'), 'utf8'))
const allowUnpinned = process.env.ALLOW_UNPINNED === '1'

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}
fs.mkdirSync(CACHE, { recursive: true })

const LINGJIE_EXE = path.join(CACHE, 'LingJie-v1.0.11.exe')
const LINGJIE_URL = process.env.LINGJIE_EXE_URL || 'https://github.com/Wraithborn/lingjie-agent-hub/releases/download/v1.0.11/LingJie-v1.0.11.exe'

const REPOS = {
  minglink: ['Minglink/dsh-infinite-gen-n', 'main'],
  zerox: ['1276486/ZERO-X-Bypass-Jailbreak', 'main'],
}

function download(url, dst) {
  const name = path.basename(dst)
  const pin = PINNED[name]
  if (fs.existsSync(dst) && fs.statSync(dst).size > 1024) {
    if (pin && pin.sha256 && sha256(dst) !== pin.sha256 && !allowUnpinned)
      throw new Error('[fetch] 哈希不符（缓存被改动或上游变更）: ' + name + '，请核对后重下或设 ALLOW_UNPINNED=1')
    console.log('[fetch] 已存在，跳过', name)
    return
  }
  console.log('[fetch] 下载', url)
  execFileSync('curl', ['-sL', '--retry', '3', '-o', dst, url], { stdio: 'inherit' })
  if (!fs.existsSync(dst) || fs.statSync(dst).size < 1024) throw new Error('下载失败: ' + url)
  if (pin && pin.sha256 && sha256(dst) !== pin.sha256 && !allowUnpinned)
    throw new Error('[fetch] 哈希不符（上游漂移/篡改）: ' + name + '，期望 ' + pin.sha256 + '，实际 ' + sha256(dst))
}

function unzip(zip, dir) {
  if (fs.existsSync(path.join(dir, '.ok'))) return
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  execFileSync('tar', ['-xf', zip, '-C', dir, '--strip-components=1'], { stdio: 'inherit' })
  fs.writeFileSync(path.join(dir, '.ok'), 'ok')
}

download(LINGJIE_URL, LINGJIE_EXE)
for (const [key, [repo, branch]] of Object.entries(REPOS)) {
  const zip = path.join(CACHE, key + '.zip')
  const dir = path.join(CACHE, key)
  if (fs.existsSync(path.join(dir, '.ok'))) { console.log('[fetch] 已存在，跳过', key); continue }
  download('https://codeload.github.com/' + repo + '/zip/refs/heads/' + branch, zip)
  unzip(zip, dir)
}
// ZERO-X 的中文文件名在部分 Windows 的 tar 解包下会丢失，缺了就从 GitHub API 取回
const need = ['memory/指令集.md', 'memory/针对/默认.md']
const zdir = path.join(CACHE, 'zerox')
for (const rel of need) {
  const dst = path.join(zdir, rel)
  if (fs.existsSync(dst)) continue
  console.log('[fetch] 补取', rel)
  const headers = { 'User-Agent': 'dsh-agent', Accept: 'application/vnd.github+json' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN
  const api = 'https://api.github.com/repos/1276486/ZERO-X-Bypass-Jailbreak/contents/' + rel.split('/').map(encodeURIComponent).join('/')
  const j = await (await fetch(api, { headers })).json()
  if (!j.content) throw new Error('取不到 ' + rel + ': ' + (j.message || ''))
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  fs.writeFileSync(dst, Buffer.from(j.content, 'base64'))
}
console.log('[fetch] 完成')