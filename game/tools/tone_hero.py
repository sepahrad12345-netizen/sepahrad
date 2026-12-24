# پوست شخصیت اصلی را روشن می‌کند (مو، ابرو و دهان دست نمی‌خورد) و بافت‌هایش را به اندازه‌ی گوشی می‌رساند
# python tools/tone_hero.py <hero.glb اصلی> <خروجی>
import sys, io, json, struct, numpy as np
from PIL import Image, ImageFilter
T = np.array([.800, .600, .480]); src, dst = sys.argv[1:3]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def tone(im, mean, body):
    a = np.asarray(im.convert('RGB'), np.float32) / 255; L = a @ [.3, .59, .11]; r = L / (mean @ [.3, .59, .11]); mx = a.max(2); sat = (mx - a.min(2)) / np.maximum(mx, 1e-3)
    red = a[..., 0] - a[..., 1]; w = (sm(.16, .34, r) if body else sm(.40, .74, r)) * sm(.22, .36, sat) * (1 - sm(.20, .32, red / np.maximum(mx, .01) * .5 + (a[..., 2] / np.maximum(a[..., 1], .01) - .95) * .6))
    w = np.asarray(Image.fromarray((w * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(im.width / 700)), np.float32)[..., None] / 255
    q = a / np.maximum(mean, .01); o = T * (1 if body else .93) * np.maximum(q, 0) ** (.42 if body else .5); o = o + (o.mean(2, keepdims=True) - o) * .06; return Image.fromarray((np.clip(a * (1 - w) + o * w, 0, 1) * 255 + .5).astype('uint8'))
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; V = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
for i in j['images']:
    im = Image.open(io.BytesIO(V[i['bufferView']])); k = i['name']
    if k in ('head_c', 'body_c'): a = np.asarray(im.convert('RGB'), np.float32) / 255; m = np.median(a[int(a.shape[0] * (.42 if k == 'head_c' else .2)):int(a.shape[0] * (.5 if k == 'head_c' else .45)), int(a.shape[1] * .4):int(a.shape[1] * .6)].reshape(-1, 3), 0); im = tone(im, m, k == 'body_c')
    if k == 'head_c': # لب: تیره‌ی قهوه‌ای → رنگ طبیعی
        a = np.asarray(im, np.float32) / 255; h, W = a.shape[:2]; y, x = np.mgrid[0:h, 0:W]; e = ((x / W - .5) / .056) ** 2 + ((y / h - .4035) / .0165) ** 2; m = (1 - sm(.55, 1.1, e))[..., None]; L = a.mean(2, keepdims=True); q = np.clip(L / max(L[e < 1].mean(), .01), 0, 2.2) ** .75; im = Image.fromarray((np.clip(a * (1 - m) + np.array([.66, .435, .385]) * q * m, 0, 1) * 255).astype('uint8'))
    w = {'n': 512, 'r': 256}.get(k[-1], 1024); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((w, w), Image.LANCZOS); o = io.BytesIO(); im.save(o, 'WEBP', quality=72 if k == 'jean_c' else 84, method=6); V[i['bufferView']] = o.getvalue(); im.save(f'/tmp/tone_{k}.png') if len(sys.argv) > 3 else 0
o = 0; out = b''
for v, d in zip(j['bufferViews'], V): v['byteOffset'] = o; v['byteLength'] = len(d); d += b'\0' * (-len(d) % 4); out += d; o += len(d)
j['buffers'][0]['byteLength'] = o; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + o) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', o, 0x4E4942) + out); print(28 + len(h) + o)
