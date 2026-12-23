# نسخه‌ی گوشی بافت‌ها: assets/tex → assets/texm (دانلود و حافظه‌ی کمتر، همان اندازه‌ای که روی گوشی دیده می‌شود)
import glob, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
os.makedirs(R + '/texm', exist_ok=True)
def one(f):
    n = os.path.basename(f)[:-5]; im = Image.open(f); data = n.endswith(('_nor', '_orm')); w = 512 if data else 1024
    if n.startswith(('f_shop', 'f_doors')): w = 1024 if data else 3072
    if n.endswith('_lit'): w = 2048 if 'shop' in n else 512
    if n.startswith('props_'): w = 1024 if data else 2048
    if n in ('sky', 'road_decal'): w = 2048
    if n == 'g_road_macro': w = 1536
    w = min(w, im.width); h = max(1, round(im.height * w / im.width))
    if (w, h) != im.size: im = im.resize((w, h), Image.LANCZOS)
    im.save(f'{R}/texm/{n}.webp', quality=88 if data else 84, method=4, exact=True)
with ThreadPoolExecutor(4) as p: list(p.map(one, glob.glob(R + '/tex/*.webp')))
# فقط فایل‌هایی می‌ماند که واقعاً سبک‌تر شده‌اند؛ فهرستشان در src/small.js
import json
keep = []
for f in sorted(os.listdir(R + '/texm')):
    if os.path.getsize(f'{R}/tex/{f}') - os.path.getsize(f'{R}/texm/{f}') > 40000: keep.append(f[:-5])
    else: os.remove(f'{R}/texm/{f}')
open(R + '/../src/small.js', 'w').write('// بافت‌هایی که نسخه‌ی گوشی دارند؛ با tools/pack_mobile.py ساخته شده‌اند\nexport const SMALL = new Set(' + json.dumps(' '.join(keep)) + ".split(' '));\n")
