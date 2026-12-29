// 把 .cache/payload/ 打成 zip 并追加到编译好的 EXE 尾部（魔数 ACHUB001 + 8 字节长度）
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const ROOT = path.resolve(import.meta.dirname, '..')
const PAYLOAD = path.join(ROOT, '.cache', 'payload')
const ZIP = path.join(ROOT, '.cache', 'payload.new.zip')
const BASE_EXE = process.env.BASE_EXE || path.join(ROOT, 'dist', 'base', 'AgentCompatHub.exe')
const OUT_EXE = path.join(ROOT, 'dist', 'LingJie-Merged-v1.2.0.exe')
const MAGIC = 'ACHUB001'
const FIXED_TIME = new Date('2026-12-11T10:00:00Z')

function walk(dir, prefix, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    const rel = prefix + ent.name
    if (ent.isDirectory()) walk(full, rel + '/', out)
    else if (ent.isFile()) out.push({ full, rel })
  }
}

const entries = []
walk(PAYLOAD, '', entries)
entries.sort((a, b) => a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0)
console.log('[pack] 文件数', entries.length)

const { time, date } = (() => {
  const d = FIXED_TIME
  return { time: (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1), date: ((d.getUTCFullYear() - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate() }
})()

const fd = fs.openSync(ZIP, 'w')
const central = []
let offset = 0
let n = 0
for (const e of entries) {
  const raw = fs.readFileSync(e.full)
  const comp = zlib.deflateRawSync(raw, { level: 6 })
  const name = Buffer.from(e.rel, 'utf8')
  const crc = zlib.crc32(raw) >>> 0
  const loc = Buffer.alloc(30)
  loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(0x0800, 6)
  loc.writeUInt16LE(8, 8); loc.writeUInt16LE(time, 10); loc.writeUInt16LE(date, 12)
  loc.writeUInt32LE(crc, 14); loc.writeUInt32LE(comp.length, 18); loc.writeUInt32LE(raw.length, 22)
  loc.writeUInt16LE(name.length, 26); loc.writeUInt16LE(0, 28)
  fs.writeSync(fd, loc); fs.writeSync(fd, name); fs.writeSync(fd, comp)
  central.push({ name, crc, csize: comp.length, usize: raw.length, offset })
  offset += 30 + name.length + comp.length
  if (++n % 2000 === 0) console.log('[pack] 进度', n + '/' + entries.length)
}
const centralStart = offset
for (const c of central) {
  const rec = Buffer.alloc(46)
  rec.writeUInt32LE(0x02014b50, 0); rec.writeUInt16LE(20, 4); rec.writeUInt16LE(20, 6); rec.writeUInt16LE(0x0800, 8)
  rec.writeUInt16LE(8, 10); rec.writeUInt16LE(time, 12); rec.writeUInt16LE(date, 14)
  rec.writeUInt32LE(c.crc, 16); rec.writeUInt32LE(c.csize, 20); rec.writeUInt32LE(c.usize, 24)
  rec.writeUInt16LE(c.name.length, 28); rec.writeUInt16LE(0, 30); rec.writeUInt16LE(0, 32); rec.writeUInt16LE(0, 34); rec.writeUInt16LE(0, 36); rec.writeUInt32LE(0, 38)
  rec.writeUInt32LE(c.offset, 42)
  fs.writeSync(fd, rec); fs.writeSync(fd, c.name)
  offset += 46 + c.name.length
}
const eocd = Buffer.alloc(22)
eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6)
eocd.writeUInt16LE(central.length & 0xffff, 8); eocd.writeUInt16LE(central.length & 0xffff, 10)
eocd.writeUInt32LE(offset - centralStart, 12); eocd.writeUInt32LE(centralStart, 16); eocd.writeUInt16LE(0, 20)
fs.writeSync(fd, eocd)
fs.closeSync(fd)
const zipSize = fs.statSync(ZIP).size
console.log('[pack] payload zip', (zipSize / 1048576).toFixed(2), 'MB')

if (!fs.existsSync(BASE_EXE)) throw new Error('缺少基础 EXE，请先 dotnet publish: ' + BASE_EXE)
fs.mkdirSync(path.dirname(OUT_EXE), { recursive: true })
const base = fs.readFileSync(BASE_EXE)
const zipBuf = fs.readFileSync(ZIP)
const trailer = Buffer.alloc(16)
trailer.write(MAGIC, 0, 8, 'ascii')
trailer.writeBigInt64LE(BigInt(zipBuf.length), 8)
fs.writeFileSync(OUT_EXE, Buffer.concat([base, zipBuf, trailer]))
console.log('[pack] 成品:', OUT_EXE, ((base.length + zipBuf.length + 16) / 1048576).toFixed(2), 'MB')
