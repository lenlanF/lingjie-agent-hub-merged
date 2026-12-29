# 从 LingJie 发行版 EXE 尾部解出内嵌载荷 zip（ACHUB002 = LZMA FORMAT_ALONE，5..12 字节被替换为原始长度）
import lzma, struct, sys

src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
idx = data.rfind(b'ACHUB002')
if idx < 0:
    raise SystemExit('未找到 ACHUB002 载荷标记')
n = struct.unpack('<q', data[idx + 8:idx + 16])[0]
payload = data[idx - n:idx]
fixed = payload[:5] + b'\xff' * 8 + payload[13:]
raw = lzma.decompress(fixed, format=lzma.FORMAT_ALONE)
open(dst, 'wb').write(raw)
print('[extract] 载荷解出:', len(raw), 'bytes ->', dst)
