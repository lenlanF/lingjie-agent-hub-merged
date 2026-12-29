// 拉取构建所需的上游素材到 .cache/（首次构建需要网络；之后复用本地缓存）
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = path.resolve(import.meta.dirname, '..')
const CACHE = path.join(ROOT, '.cache')
fs.mkdirSync(CACHE, { recursive: true })

const LINGJIE_EXE = path.join(CACHE, 'LingJie-v1.0.9.exe')
const LINGJIE_URL = process.env.LINGJIE_EXE_URL || 'https://github.com/Wraithborn/lingjie-agent-hub/releases/download/v1.0.9/LingJie-v1.0.9.exe'

const REPOS = {
  minglink: ['Minglink/dsh-infinite-gen-n', 'main'],
  zerox: ['1276486/ZERO-X-Bypass-Jailbreak', 'main'],
}

function download(url, dst) {
  if (fs.existsSync(dst) && fs.statSync(dst).size > 1024) { console.log('[fetch] 已存在，跳过', path.basename(dst)); return }
  console.log('[fetch] 下载', url)
  execFileSync('curl', ['-sL', '--retry', '3', '-o', dst, url], { stdio: 'inherit' })
  if (!fs.existsSync(dst) || fs.statSync(dst).size < 1024) throw new Error('下载失败: ' + url)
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
console.log('[fetch] 完成')
