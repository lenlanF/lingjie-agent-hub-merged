// 一键构建：拉取上游 -> 解出基座载荷 -> 叠加整合 -> 编译外壳 -> 打载荷 -> 生成单文件 EXE
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const CACHE = path.join(ROOT, '.cache')
const run = (cmd, args, opts = {}) => { console.log('>', cmd, args.join(' ')); execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opts }) }

run(process.execPath, ['tools/fetch.mjs'])

const payloadZip = path.join(CACHE, 'payload.zip')
const payloadDir = path.join(CACHE, 'payload')
if (!fs.existsSync(path.join(payloadDir, 'meta.json'))) {
  run('python', ['tools/extract_payload.py', path.join(CACHE, 'LingJie-v1.0.9.exe'), payloadZip])
  fs.rmSync(payloadDir, { recursive: true, force: true })
  fs.mkdirSync(payloadDir, { recursive: true })
  run('tar', ['-xf', payloadZip, '-C', payloadDir])
} else console.log('[build] 复用已解开的载荷目录', payloadDir)

run(process.execPath, ['tools/integrate.mjs'])

const DOTNET = process.env.DOTNET || (fs.existsSync(path.join(ROOT, '.cache', 'dotnet', 'dotnet.exe')) ? path.join(ROOT, '.cache', 'dotnet', 'dotnet.exe') : 'dotnet')
run(DOTNET, ['publish', path.join('src', 'AgentCompatHub', 'AgentCompatHub.csproj'), '-c', 'Release', '-o', path.join('dist', 'base'), '--nologo'])

run(process.execPath, ['tools/pack.mjs'])
console.log('[build] 完成')
