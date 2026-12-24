# پوست شخصیت اصلی را روشن می‌کند (مو، ابرو و دهان دست نمی‌خورد) و بافت‌هایش را به اندازه‌ی گوشی می‌رساند
# python tools/tone_hero.py <hero.glb اصلی> <خروجی>
import sys, io, json, struct, numpy as np
from PIL import Image, ImageFilter
T = np.array([.64, .462, .355]); src, dst = sys.argv[1:3]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def blur(x, s): # سه بار میانگین جعبه‌ای روی یک‌چهارم اندازه
    h, W, c = x.shape; q = x[:h // 4 * 4, :W // 4 * 4].reshape(h // 4, 4, W // 4, 4, c).mean((1, 3)); r = max(1, round(s / 4))
    for _ in range(3):
        for ax in (0, 1): p = np.pad(q, [(r + 1, r) if i == ax else (0, 0) for i in range(3)], 'edge').cumsum(ax); n = q.shape[ax]; q = (np.take(p, range(2 * r + 1, n + 2 * r + 1), ax) - np.take(p, range(n), ax)) / (2 * r + 1)
    return np.stack([np.asarray(Image.fromarray(q[..., i].astype(np.float32)).resize((W, h), Image.BICUBIC)) for i in range(c)], 2)
def tone(im, mean, body): # نور کلی پوست روشن می‌شود ولی منافذ، ابرو، سایه و ته‌ریش با همان نسبت خودشان می‌مانند
    a = np.asarray(im.convert('RGB'), np.float32) / 255; h, W = a.shape[:2]; lum = np.array([.3, .59, .11]); r = (a @ lum) / (mean @ lum); s = blur(r[..., None], W / 170)[..., 0]
    sat = blur(((a.max(2) - a.min(2)) / np.maximum(a.max(2), 1e-3))[..., None], W / 170)[..., 0]; w = sm(.12, .30, s) if body else sm(.42, .80, s) * sm(.26, .42, sat)
    if not body: y, x = np.mgrid[0:h, 0:W]; x = x / W; y = y / h; eye = sm(.0, .008, np.where(y > .60, (.60 - y) * .62 + x - .135, 1)); w = w * eye; w = np.maximum(w, sm(1.15, .8, ((x - .5) / .17) ** 2 + ((y - .36) / .155) ** 2)) # چشم و دهان دست نمی‌خورد
    w = blur(w[..., None], W / 260); lo = np.maximum(blur(a * w, W / 26) / np.maximum(blur(w, W / 26), .02), .02); d = np.clip(a / lo, 0, 2.4); d = d ** (.8 if body else .84); base = T * (lo / np.maximum(mean, .01)) ** (.5 if body else .3); o = base * d;
    if not body: k = blur((sm(.200, .215, x) * sm(.385, .37, x) * sm(.585, .60, y) * sm(.685, .67, y))[..., None], W / 160); o = o * (1 - k) + np.median(o[int(h * .56):int(h * .585), int(W * .24):int(W * .36)].reshape(-1, 3), 0) * k; w = np.maximum(w, k); # تکه‌ی تیره‌ی کنار گردن
    g = o @ lum
    return Image.fromarray((np.clip(a * (1 - w) + o * w, 0, 1) * 255 + .5).astype('uint8'))
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; V = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
for i in j['images']:
    im = Image.open(io.BytesIO(V[i['bufferView']])); k = i['name']
    if k in ('head_c', 'body_c'): a = np.asarray(im.convert('RGB'), np.float32) / 255; m = np.median(a[int(a.shape[0] * (.2 if k == 'head_c' else .2)):int(a.shape[0] * (.36 if k == 'head_c' else .45)), int(a.shape[1] * .4):int(a.shape[1] * .6)].reshape(-1, 3), 0); im = tone(im, m, k == 'body_c')
    if k == 'head_c': # لب: تیره‌ی قهوه‌ای → رنگ طبیعی
        a = np.asarray(im, np.float32) / 255; h, W = a.shape[:2]; y, x = np.mgrid[0:h, 0:W]; e = ((x / W - .5) / .056) ** 2 + ((y / h - .4035) / .0165) ** 2; m = (1 - sm(.55, 1.1, e))[..., None]; L = a.mean(2, keepdims=True); q = np.clip(L / max(L[e < 1].mean(), .01), 0, 2.2) ** .75; im = Image.fromarray((np.clip(a * (1 - m) + np.array([.66, .435, .385]) * q * m, 0, 1) * 255).astype('uint8'))
    w = {'n': 1024, 'r': 512}.get(k[-1], 2048 if k == 'head_c' else 1024); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((w, w), Image.LANCZOS); o = io.BytesIO(); im.save(o, 'WEBP', quality={'n': 72, 'r': 60}.get(k[-1], 84), method=6); V[i['bufferView']] = o.getvalue(); im.save(f'/tmp/tone_{k}.png') if len(sys.argv) > 3 else 0
o = 0; out = b''
for v, d in zip(j['bufferViews'], V): v['byteOffset'] = o; v['byteLength'] = len(d); d += b'\0' * (-len(d) % 4); out += d; o += len(d)
j['buffers'][0]['byteLength'] = o; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + o) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', o, 0x4E4942) + out); print(28 + len(h) + o)
