# دستور ساخت فایل نصبی برای سرور: python3 android/recipe.py file.apk
import sys, os, json, struct, hashlib, zipfile
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '../game'); D = os.path.join(H, '../server/apk'); os.makedirs(D, exist_ok=True)
b = open(sys.argv[1], 'rb').read(); parts = []; rest = bytearray(); p = 0
def lit(e):
    global p
    if e > p: rest.extend(b[p:e]); parts.append(e - p)
for i in sorted(zipfile.ZipFile(sys.argv[1]).infolist(), key=lambda i: i.header_offset):
    n, x = struct.unpack('<HH', b[i.header_offset + 26:i.header_offset + 30]); s = i.header_offset + 30 + n + x; e = s + i.compress_size; f = i.filename.removeprefix('assets/www/')
    if i.compress_type or f == i.filename or i.file_size < 4096: continue
    if open(os.path.join(G, f), 'rb').read() != b[s:e]: sys.exit('differs: ' + f)
    lit(s); parts.append(f); p = e
lit(len(b)); open(D + '/rest.bin', 'wb').write(rest); json.dump({'sha': hashlib.sha256(b).hexdigest(), 'size': len(b), 'parts': parts}, open(D + '/recipe.json', 'w'), separators=(',', ':'))
print('apk', len(b) / 1e6, 'rest', len(rest) / 1e6, 'files', sum(isinstance(q, str) for q in parts))
