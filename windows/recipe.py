# صفحه‌ی دانلود ویندوز: python3 windows/recipe.py setup.exe
# فایل نصب از فایل‌های خود بازی (در همین کامیت) و باقی‌مانده‌ی چندتکه در dl/ دوباره در مرورگر ساخته می‌شود
import sys, os, json, hashlib, subprocess, glob
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '../game'); D = os.path.join(H, 'dl'); os.makedirs(D, exist_ok=True); N = 16 << 20
b = open(sys.argv[1], 'rb').read(); hx = lambda x: hashlib.sha256(x).hexdigest()[:24]; at = []; parts = []
C = subprocess.check_output(['git', '-C', H, 'rev-parse', 'HEAD'], text=True).strip()
for f in json.load(open(G + '/app/files.json')):
    q = os.path.join(G, f)
    if os.path.getsize(q) < 60000: continue
    x = open(q, 'rb').read(); i = b.find(x)
    if i < 0: continue
    if subprocess.run(['git', '-C', H, 'diff', '--quiet', 'HEAD', '--', q]).returncode: sys.exit('not committed: ' + f)
    at.append((i, len(x), f, hx(x)))
at.sort(); p = 0; k = 0
for q in glob.glob(D + '/*.bin'): os.remove(q)
rest = bytearray(); lits = []
for i, n, f, h in at + [(len(b), 0, None, None)]:
    if i < p: continue
    if i > p: lits.append([len(parts), len(rest), i - p]); rest += b[p:i]; parts.append([None, len(rest) - (i - p), i - p])
    if f: parts.append([f, n, h])
    p = i + n
ch = []
for o in range(0, len(rest), N): c = bytes(rest[o:o + N]); open(f'{D}/{o // N}.bin', 'wb').write(c); ch.append([len(c), hx(c)])
json.dump({'size': len(b), 'sha': hashlib.sha256(b).hexdigest(), 'commit': C, 'chunk': N, 'chunks': ch, 'parts': parts}, open(D + '/recipe.json', 'w'), separators=(',', ':'))
print('size', len(b) / 1e6, 'rest', len(rest) / 1e6, 'files', len(at), 'chunks', len(ch))
