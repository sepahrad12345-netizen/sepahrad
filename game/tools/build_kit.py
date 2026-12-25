# بافت وسایل خیابان: فلز رنگ‌خورده، کرکره، پنکه، تخته، پارچه، پوست میوه‌ی اسکن‌شده، و اطلس گیاه‌ها (چمن، گل، بوته)
# Usage: python -I build_kit.py <zuujis-cc0> <assets/tex> <raw-fast-dir>
import sys, glob, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
Z, OUT, RAW = sys.argv[1:4]; R = np.random.default_rng(5); S = 2048
C = np.zeros((S, S, 3), np.float32); G = np.full((S, S), .6, np.float32); M = np.zeros((S, S), np.float32)
def tx(n, r='*', k='diff'): f = [p for p in glob.glob(f'{Z}/polyhaven-textures-*/{n}/*/*') if f'_{k}' in p or (k == 'diff' and '_col' in p)]; return Image.open(sorted(f)[0]).convert('RGB')
def fit(im, w, h, crop=None):
    if crop: W, H = im.size; im = im.crop([int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H)])
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
def noise(w, h, *o):
    s = 0
    for q, k in o: a = R.random((max(2, h * q // max(w, h)) + 3, max(2, w * q // max(w, h)) + 3)).astype('float32'); s = s + k * np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC))
    return s / sum(k for _, k in o)
def put(x, y, c, g=.6, m=0.):
    h, w = c.shape[:2]; C[y:y + h, x:x + w] = np.clip(c if c.ndim == 3 else c[..., None], 0, 1); G[y:y + h, x:x + w] = g; M[y:y + h, x:x + w] = m
FN = OUT + '/../../../fonts/vazirmatn/Vazirmatn-Variable.woff2'
def font(z, w=800):
    f = ImageFont.truetype(FN, z)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
def yx(w, h): return np.mgrid[0:h, 0:w].astype('float32')
def edge(w, h, r): y, x = yx(w, h); return np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / r
def wear(w, h, base=.86, amt=1.):  # رنگ کارخانه با لک باران، خراش و لبه‌ی پریده
    n = noise(w, h, (4, .5), (14, .3), (60, .2)); st = gf(noise(w, 8, (w // 3, 1)).repeat(h // 8 + 1, 0)[:h], (0, 1.2)); y, x = yx(w, h)
    v = base * (1 + (n - .5) * .16 * amt) * (1 - (st - .5) * .10 * amt) * (.9 + .1 * np.clip(edge(w, h, 26), 0, 1)) + (R.random((h, w)) - .5) * .018
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for _ in range(int(26 * amt)): a, b = R.random(2) * (w, h); t = R.random() * 6.3; l = R.random() * w * .11; d.line([a, b, a + math.cos(t) * l, b + math.sin(t) * l], fill=int(60 + R.random() * 90))
    return v + np.asarray(im, np.float32) / 255 * .16
g3 = lambda v: np.repeat(v[..., None], 3, 2)
def chip(c, k=.66, s=40):  # زنگ و پریدگی رنگ
    h, w = c.shape[:2]; n = noise(w, h, (s, .6), (s * 4, .4)) + .17 * np.clip(1 - edge(w, h, 14), 0, 1); m = np.clip((n - k) * 16, 0, 1)[..., None]; r = np.array([.30, .17, .10]) * (.7 + .6 * noise(w, h, (90, 1)))[..., None]; return c * (1 - m) + r * m
# ردیف ۱
paint = g3(wear(512, 512)); put(0, 0, chip(paint, .83), .42, .1)
def louver(w, h, n, fr=26):
    y, x = yx(w, h); p = ((y - fr) / ((h - 2 * fr) / n)) % 1; v = np.where(p < .62, .62 + .34 * (1 - p / .62), .10 + .1 * (p - .62)); v = v * (.93 + .12 * noise(w, h, (10, 1)))
    i = (x > fr) & (x < w - fr) & (y > fr) & (y < h - fr); s = np.clip(np.minimum(x - fr, y - fr) / 14, .35, 1); o = wear(w, h, .88); o = np.where(i, v * s, o); b = (np.abs(edge(w, h, 1) - fr) < 2); return np.where(b, .45, o)
put(512, 0, chip(g3(louver(512, 512, 15)), .85), .45, .1)
y, x = yx(512, 512); rr = np.hypot(x - 256, y - 256); th = np.arctan2(y - 256, x - 256); v = wear(512, 512, .84); hole = rr < 226
bl = np.clip(np.cos(th * 5 + rr * .012) * 1.6 + .2, 0, 1) * (rr < 208); inn = .035 + .17 * bl * (.6 + .4 * np.cos(th * 5 + rr * .012 + 1)); inn[rr < 40] = .3
gr = np.clip(1.6 - np.abs((rr % 15) - 7.5) * .8, 0, 1) * .42; sp = np.clip(2.2 - np.abs(((th + math.pi) / (math.pi / 4)) % 1 - .5) * rr * math.pi / 4 * .9, 0, 1) * .5; inn = np.maximum(inn, np.maximum(gr, sp)); v = np.where(hole, inn, v); v = np.where(np.abs(rr - 230) < 6, .62, v); put(1024, 0, g3(v), .5, .2)
w = fit(tx('brown_planks_03'), 512, 512); put(1536, 0, w * 1.15, .75)
# صندوق پست
def text(im, xy, t, z, c, an='mm', w=800): ImageDraw.Draw(im).text(xy, t, font=font(z, w), fill=c, anchor=an)
def to(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
fr = lambda im: np.asarray(im.convert('RGB'), np.float32) / 255
RED = np.array([.63, .075, .055]); k = wear(256, 512, 1., 1.); a = chip(k[..., None] * RED, .86); im = to(a); d = ImageDraw.Draw(im)
d.rectangle([18, 150, 238, 494], outline=(92, 12, 10), width=4); d.line([20, 154, 236, 154], fill=(206, 70, 58), width=2); d.rounded_rectangle([34, 52, 222, 104], 8, fill=(120, 18, 14)); d.rectangle([46, 66, 210, 84], fill=(10, 8, 8)); d.polygon([(40, 56), (216, 56), (208, 70), (48, 70)], fill=(196, 40, 32)); d.line([42, 57, 214, 57], fill=(236, 120, 106), width=2)
d.rounded_rectangle([54, 190, 202, 300], 6, fill=(236, 230, 214), outline=(70, 60, 50), width=3); text(im, (128, 222), 'POST', 46, (30, 34, 40)); text(im, (128, 256), 'Bardasht: 9 / 16', 17, (60, 60, 62), w=600); text(im, (128, 280), 'Negin Shahr', 15, (120, 30, 26), w=600); d.ellipse([112, 340, 144, 372], fill=(150, 146, 136), outline=(50, 46, 40), width=2); d.rectangle([125, 350, 131, 364], fill=(20, 20, 20))
for yy in (180, 300, 420): d.rectangle([232, yy, 246, yy + 34], fill=(118, 16, 12), outline=(70, 8, 6))
put(0, 512, fr(im), .35, .1); a = chip(wear(256, 512, 1.)[..., None] * RED, .84); put(256, 512, a, .38, .1)
# دکه‌ی روزنامه
YL = np.array([.80, .50, .045]); im = to(chip(wear(512, 512, 1.)[..., None] * YL, .86)); d = ImageDraw.Draw(im); d.rectangle([8, 8, 503, 503], outline=(120, 74, 10), width=4)
def paper(w, h, t, sd):
    q = Image.new('RGB', (w, h), (222, 217, 203)); e = ImageDraw.Draw(q); text(q, (w // 2, 22), t, 28, (24, 24, 26)); e.line([8, 42, w - 8, 42], fill=(60, 60, 60), width=2); rr = np.random.default_rng(sd); e.rectangle([10, 52, w * .58, 128], fill=tuple(int(v) for v in rr.integers(60, 140, 3))); e.polygon([(10, 128), (w * .2, 84), (w * .36, 112), (w * .48, 92), (w * .58, 128)], fill=(52, 58, 62))
    for yy in range(56, 128, 7): e.line([w * .62, yy, w - 10 - rr.integers(0, 18), yy], fill=(110, 108, 102), width=2)
    for yy in range(138, h, 7):
        for c in range(3): e.line([10 + c * (w - 14) / 3, yy, (c + 1) * (w - 14) / 3 - rr.integers(0, 14), yy], fill=(120, 118, 112), width=2)
    return q
for i, (t, X) in enumerate((('Shahr-e Ma', 34), ('Negin Rooz', 268))):
    d.rectangle([X - 6, 36, X + 216, 300], fill=(26, 28, 30)); im.paste(paper(196, 216, t, i + 3), (X + 7, 62)); o = Image.new('L', im.size); e = ImageDraw.Draw(o); e.polygon([(X, 40), (X + 90, 40), (X + 10, 296), (X, 296)], fill=34); e.polygon([(X + 130, 40), (X + 160, 40), (X + 80, 296), (X + 50, 296)], fill=22); im.paste((255, 255, 255), (0, 0), o); d.rectangle([X - 6, 36, X + 216, 300], outline=(70, 72, 74), width=6)
    d.rounded_rectangle([X + 50, 316, X + 160, 338], 8, fill=(176, 178, 178), outline=(60, 60, 60), width=2); d.rounded_rectangle([X + 20, 362, X + 190, 462], 6, fill=(238, 234, 222), outline=(80, 70, 40), width=2); text(im, (X + 105, 392), t, 26, (30, 34, 40)); text(im, (X + 105, 432), '5,000 T', 24, (164, 34, 26))
put(512, 512, fr(im), .35, .1)
# تخته‌ی منو با قاب چوبی
wd = fit(tx('dark_paneled_wood') if glob.glob(f'{Z}/polyhaven-textures-*/dark_paneled_wood/*/*') else tx('plywood'), 384, 512, (0, 0, .5, .66)); im = to(np.clip(wd * 1.2, 0, 1)); n = noise(328, 456, (5, .5), (24, .3), (90, .2)); bd = to(g3(.075 + (n - .5) * .07) * np.array([1, 1.05, 1.03])); im.paste(bd, (28, 28)); d = ImageDraw.Draw(im); d.rectangle([27, 27, 356, 484], outline=(18, 12, 8), width=3)
W, YE, GN = (232, 230, 220), (238, 200, 96), (150, 206, 160); text(im, (192, 76), 'Menu Emrooz', 42, YE); d.line([64, 106, 320, 108], fill=W, width=3)
for i, (a, b) in enumerate((('Kabab koobideh', '180'), ('Joojeh kabab', '210'), ('Zereshk polo', '165'), ('Pizza makhsoos', '240'), ('Salad fasl', '60'), ('Chai o nabat', '35'))): text(im, (50, 144 + i * 44), a, 25, W, 'lm', 600); text(im, (334, 144 + i * 44), b, 25, GN, 'rm', 700)
text(im, (192, 432), 'Befarmaeed!', 34, (240, 150, 120)); a = fr(im); nn = noise(384, 512, (170, 1)); a = np.where((a.max(2) > .45)[..., None] & (nn > .60)[..., None], a * .72, a); put(1024, 512, a, .85)
# صفحه‌ی پارکومتر و عدسی چراغ
im = to(chip(wear(256, 256, 1.)[..., None] * np.array([.10, .15, .22]), .85)); d = ImageDraw.Draw(im); d.rounded_rectangle([44, 24, 212, 108], 10, fill=(16, 22, 20), outline=(140, 146, 150), width=4); d.rectangle([58, 38, 198, 94], fill=(120, 150, 118)); text(im, (128, 66), '01:30', 40, (20, 32, 22)); text(im, (128, 130), 'PARK', 24, (240, 240, 236)); d.rounded_rectangle([60, 152, 196, 184], 6, fill=(170, 172, 172)); d.rectangle([122, 156, 134, 180], fill=(14, 14, 14))
for i, c in enumerate(((190, 40, 30), (230, 180, 40), (50, 150, 80))): d.ellipse([70 + i * 44, 200, 98 + i * 44, 228], fill=c, outline=(20, 20, 20), width=2)
put(1408, 512, fr(im), .35, .2)
y, x = yx(256, 256); rr = np.hypot(x - 128, y - 128); q = .5 + .5 * np.cos(x * .5) * np.cos(y * .5); put(1408, 768, g3(np.where(rr < 124, (.62 + .3 * q) * np.clip(1.25 - rr / 260, 0, 1), .05)), .25)
cn = sorted(glob.glob(f'{Z}/polyhaven-textures-concrete*/*/')); cn = [c for c in cn if 'previews' not in c][0].rstrip('/').split('/')[-1]; a = fit(tx(cn), 384, 512, (0, 0, .5, .66)); a = a.mean(2, keepdims=True) * .6 + a * .4; put(1664, 512, a / a.mean() * .62, .85)
# پارچه: سایبان با چین، حوله، جین، پیراهن
def cloth(n, w, h, z=.35): a = fit(tx(n), w, h, (0, 0, z * w / max(w, h), z * h / max(w, h))).mean(2); return a / a.mean()
t = cloth('caban', 512, 512); y, x = yx(512, 512); f = 1 + .07 * np.sin(x / 512 * math.pi * 2 * 3) * (y / 512) + .05 * gf(noise(512, 512, (7, 1)) - .5, 6) * 3; b = np.clip(np.minimum(x, 511 - x) / 9, 0, 1); put(0, 1024, g3(.80 * (t * .35 + .65) * f * (.72 + .28 * b) * np.where((y > 470) & (y < 476), .7, 1)), .9)
def folds(w, h, k, a): y, x = yx(w, h); p = x + 18 * np.sin(y / h * 4 + 1) + 40 * (noise(w, h, (3, 1)) - .5); return 1 + a * np.sin(p / w * math.pi * 2 * k) + a * .6 * np.sin(p / w * math.pi * 2 * k * 2.3 + 1)
t = cloth('knitted_fleece', 256, 512); y, x = yx(256, 512); s = np.where(((y > 60) & (y < 92)) | ((y > 104) & (y < 112)) | ((y > 410) & (y < 442)), .55, 1); put(512, 1024, g3(.82 * (t * .5 + .5) * folds(256, 512, 2.2, .10) * s * np.where(y > 496, .6 + .5 * (np.floor(x / 5) % 2), 1)), .95)
a = fit(tx('denim_fabric'), 256, 512, (0, 0, .35, .7)); a = a / a.mean() * .28; a = a * folds(256, 512, 1.6, .16)[..., None]; y, x = yx(256, 512); fd = np.exp(-((x - 64) ** 2 / 700 + (y - 230) ** 2 / 9000)) + np.exp(-((x - 192) ** 2 / 700 + (y - 230) ** 2 / 9000)); a = a * (1 + .35 * fd[..., None]); im = to(a); d = ImageDraw.Draw(im); s = (196, 138, 66)
for q in ((0, 34, 256, 34), (0, 6, 256, 6), (128, 34, 128, 140), (120, 34, 112, 118)): d.line(q, fill=s, width=2)
d.arc([-40, 10, 54, 104], 0, 90, fill=s, width=2); d.arc([202, 10, 296, 104], 90, 180, fill=s, width=2); d.ellipse([121, 13, 135, 27], fill=(190, 150, 90))
put(768, 1024, fr(im), .9)
t = cloth('cotton_jersey', 512, 512); v = .80 * (t * .3 + .7) * folds(512, 512, 2.6, .09); im = to(g3(v)); d = ImageDraw.Draw(im); dk = (118, 118, 122)
d.line([256, 40, 256, 511], fill=dk, width=2); d.line([244, 44, 244, 511], fill=(165, 165, 168), width=1); d.polygon([(196, 0), (316, 0), (256, 64)], fill=(70, 70, 74)); d.polygon([(168, 0), (200, 0), (256, 62), (226, 92)], fill=(214, 214, 216), outline=dk); d.polygon([(344, 0), (312, 0), (256, 62), (286, 92)], fill=(214, 214, 216), outline=dk)
for yy in range(96, 500, 66): d.ellipse([260, yy, 270, yy + 10], fill=(240, 238, 230), outline=(90, 90, 90))
d.rectangle([318, 150, 398, 236], outline=dk, width=2); d.line([318, 170, 398, 170], fill=dk, width=1); d.line([0, 500, 511, 500], fill=dk, width=2); put(1024, 1024, fr(im), .9)
# پای درخت: قاب چدنی و خاک با برگ خشک؛ خاک باغچه
so = fit(tx('dirt'), 512, 512); so = so / so.mean() * .17; sh = noise(512, 512, (9, .6), (40, .4)); so = so * (.7 + .6 * sh)[..., None]
def leaves(a, n):
    im = to(a); d = ImageDraw.Draw(im)
    for _ in range(n): X, Y = R.random(2) * a.shape[0]; t = R.random() * 6.3; l = 5 + R.random() * 8; c = [(124, 84, 38), (96, 62, 30), (140, 108, 46), (84, 78, 36)][R.integers(4)]; p = [(X + math.cos(t + q) * l * k, Y + math.sin(t + q) * l * k) for q, k in ((0, 1), (.9, .55), (2.2, .5), (3.14, .9), (4.1, .5), (5.4, .55))]; d.polygon([(u + 2, w + 2) for u, w in p], fill=(20, 14, 10)); d.polygon(p, fill=c); d.line([p[0], p[3]], fill=tuple(int(v * .6) for v in c))
    return fr(im)
sol = leaves(so, 26); put(1536, 1536, leaves(so * 1.1, 14), .95); y, x = yx(512, 512); cx, cy = x - 256, y - 256; q = np.maximum(np.abs(cx), np.abs(cy)); r = np.hypot(cx, cy); ir = .13 * (.8 + .5 * noise(512, 512, (60, .5), (200, .5))); ang = np.abs(cx) > np.abs(cy); al = np.where(ang, cx, cy); ac = np.where(ang, cy, cx)
bar = (np.abs(((q - 118) % 34) - 17) < 9) | (np.abs(np.abs(cx) - np.abs(cy)) < 9) | (np.abs((ac % 64) - 32) < 6) | (q > 236); on = (q > 112) & bar; lit = np.clip(np.gradient(gf(on.astype('float32'), 1.2), axis=0) * -1.6 + 1, .5, 2.1); a = np.where(on[..., None], (ir * lit)[..., None] * np.array([1.12, 1, .92]), sol * (np.where(q > 112, .3, 1) * np.clip(.35 + gf((~on).astype('float32'), 6), 0, 1))[..., None]); put(1536, 1024, a, np.where(on, .5, .95), np.where(on, .4, 0))
# پوست میوه از اسکن واقعی: هر جهت، نزدیک‌ترین نقطه‌ی سطح
def skin(n, w, h):
    d = f'{Z}/polyhaven-models-food-and-kitchen/{n}/1k'; g = json.load(open(glob.glob(d + '/*.gltf')[0])); B = [open(d + '/' + b['uri'], 'rb').read() for b in g['buffers']]; P, U, I = [], [], []
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5125: 'u4', 5123: 'u2'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(B[v['buffer']], t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    p = g['meshes'][0]['primitives'][0]; P = acc(p['attributes']['POSITION']); U = acc(p['attributes']['TEXCOORD_0']); T = acc(p['indices']).reshape(-1, 3); ce = (P.min(0) + P.max(0)) / 2; e = np.maximum((P.max(0) - P.min(0)) / 2, 1e-6)
    if len(T) > 60000: T = T[R.choice(len(T), 60000, False)]
    k = max(3, 400000 // len(T)); b = R.dirichlet((1, 1, 1), (len(T), k)); q = np.einsum('tkc,tcv->tkv', b, (P[T] - ce) / e).reshape(-1, 3); u = np.einsum('tkc,tcv->tkv', b, U[T]).reshape(-1, 2); q /= np.linalg.norm(q, axis=1, keepdims=True)
    y, x = yx(w, h); t = x / w * 2 * math.pi; f = (y + .5) / h * math.pi; dr = np.stack([np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)], -1).reshape(-1, 3); _, i = cKDTree(q).query(dr); uv = u[i] % 1
    im = np.asarray(Image.open(glob.glob(d + '/textures/*diff*')[0]).convert('RGB'), np.float32) / 255; H, W = im.shape[:2]; o = im[(uv[:, 1] * (H - 1)).astype(int), (uv[:, 0] * (W - 1)).astype(int)].reshape(h, w, 3); return gf(o, (.6, .6, 0))
ap = skin('food_apple_01', 256, 128); li = skin('food_lime_01', 256, 128); po = skin('food_pomegranate_01', 256, 128); le = skin('lemon', 256, 128); lu = le.mean(2, keepdims=True); og = lu / lu.mean() * np.array([.80, .30, .035]) * (.94 + .1 * R.random((128, 256)))[..., None]
for (X, Y), a in zip(((0, 1536), (0, 1664), (0, 1792), (0, 1920), (256, 1536)), (ap, og, li, po, le)): put(X, Y, a, .4)
a = fit(tx('plywood'), 256, 384, (0, 0, .6, .9)); a = a / a.mean() * .42 * np.array([1.12, 1, .82]); y, x = yx(256, 384); p = (y % 96); a = a * np.where(p < 5, .12, np.clip(.75 + p / 60, 0, 1))[..., None] * (.85 + .3 * noise(256, 384, (6, 1)))[..., None]; im = to(a); d = ImageDraw.Draw(im)
for yy in range(0, 384, 96):
    for X in (16, 238): d.ellipse([X, yy + 46, X + 5, yy + 51], fill=(50, 40, 34))
put(256, 1664, fr(im), .8)
y, x = yx(512, 512); rr = np.hypot(x - 256, y - 256) / 256; th = np.arctan2(y - 256, x - 256); v = wear(512, 512, .74, 1.4); v = v * np.where(np.abs((th / (math.pi / 6)) % 1 - .5) > .5 - .012 / np.maximum(rr, .05), .72, 1) * np.where(np.abs(rr - .62) < .006, .75, 1) * np.where(rr > .955, .8, 1); put(512, 1536, chip(g3(v), .84), .5, .2)
a = fit(tx('metal_plate'), 256, 512, (0, 0, .5, 1)); a = a.mean(2, keepdims=True); put(1024, 1536, chip(g3((a / a.mean() * .55)[..., 0]), .78), .6, .4)
a = fit(tx('box_profile_metal_sheet'), 256, 256); a = a.mean(2); put(1280, 1536, chip(g3(a / a.mean() * .6), .84), .4, .6)
im = Image.new('RGB', (256, 128), (238, 226, 186)); d = ImageDraw.Draw(im); d.rectangle([5, 5, 250, 122], outline=(150, 40, 30), width=4); text(im, (128, 44), 'Kilooyi', 32, (40, 36, 30)); text(im, (128, 88), '45,000', 44, (164, 30, 22)); put(1280, 1792, fr(im), .8)
y, x = yx(128, 128); put(1280, 1920, g3(np.clip(.62 + .5 * np.cos(x * .39) * np.cos(y * .39), .4, 1)), .2)
rg = (wear(128, 128, .06, .5)); put(1408, 1920, g3(np.where((yx(128, 128)[0] % 16) < 3, .025, rg)), .7)
Image.fromarray((C * 255 + .5).astype('uint8')).save(OUT + '/kit.webp', quality=90, method=5); o = np.dstack([np.ones_like(G), G, M]); Image.fromarray((o * 255).astype('uint8')).resize((1024, 1024), Image.LANCZOS).save(OUT + '/kit_orm.webp', quality=80)
al = np.clip((1 - G) * .7 + M * .5, 0, 1); Image.fromarray((np.dstack([C, al]) * 255 + .5).astype('uint8'), 'RGBA').save(RAW + '/props_02.png', compress_level=1)
# ───── گیاه‌ها (چهار برابر بزرگ‌تر کشیده و کوچک می‌شود) ─────
K = 3; A = Image.new('RGBA', (1024, 1024))
def bez(a, b, c, n=12): t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t * t * np.array(c)
def blade(d, x, y, l, lean, w, c0, c1):
    p = bez((x, y), (x + lean * .25, y - l * .62), (x + lean, y - l * (1 - abs(lean) / l * .35))); n = len(p)
    for i in range(n - 1):
        t = i / (n - 1); v = p[i + 1] - p[i]; m = np.array([-v[1], v[0]]) / (np.hypot(*v) + 1e-6); a, b = w * (1 - t ** 1.7), w * (1 - ((i + 1) / (n - 1)) ** 1.7); c = [int(c0[k] + (c1[k] - c0[k]) * t) for k in range(3)]; dk = [int(k * .72) for k in c]
        d.polygon([tuple(p[i] - m * a), tuple(p[i]), tuple(p[i + 1]), tuple(p[i + 1] - m * b)], fill=(*dk, 255)); d.polygon([tuple(p[i]), tuple(p[i] + m * a), tuple(p[i + 1] + m * b), tuple(p[i + 1])], fill=(*c, 255))
def grass(sd, n, dry):
    r = np.random.default_rng(sd); W = 512 * K; im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im)
    for i in range(n): t = i / n; x = W / 2 + np.clip(r.normal() * .13, -.25, .25) * W; l = (.34 + .56 * r.random() ** .8) * W * (1 - .25 * t); lean = (x - W / 2) * .9 + r.normal() * .13 * W; q = r.random(); k = .55 + .45 * t + .15 * (r.random() - .5); c0 = np.array([44, 62, 24]) * k; c1 = (np.array([136, 158, 70]) if q > dry else np.array([182, 166, 96])) * k; blade(d, x, W - 2, l, np.clip(lean, -W * .47 - (x - W / 2), W * .47 - (x - W / 2)), (3 + 3.2 * r.random()) * K, c0, c1)
    return im.resize((512, 512), Image.LANCZOS)
A.paste(grass(1, 74, .08), (0, 0)); A.paste(grass(2, 62, .22), (512, 0))
def leaf(im, x, y, l, a, w, c, tooth=0):  # برگ با رگبرگ و دو نیمه‌ی روشن و تیره
    d = ImageDraw.Draw(im); t = np.linspace(0, 1, 15); wd = w * np.sin(math.pi * t ** .75) * (1 + tooth * (np.arange(15) % 2 - .5)); ca, sa = math.cos(a), math.sin(a); q = lambda u, s: (x + ca * u * l - sa * s, y + sa * u * l + ca * s); up = [q(u, s) for u, s in zip(t, wd)]; dn = [q(u, -s) for u, s in zip(t, wd)]; md = [q(u, 0) for u in t]; dk = tuple(int(v * .74) for v in c)
    d.polygon(up + md[::-1], fill=(*c, 255)); d.polygon(dn + md[::-1], fill=(*dk, 255)); d.line(md, fill=(*[min(255, int(v * 1.35)) for v in c], 255), width=max(1, K))
    for i in range(3, 13, 3): d.line([md[i - 1], up[i]], fill=(*dk, 255), width=1); d.line([md[i - 1], dn[i]], fill=(*[int(v * .6) for v in c], 255), width=1)
W = 512 * K; r = np.random.default_rng(9); im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im); fr_ = []
for s in range(7):
    X = W / 2 + r.normal() * 20 * K; ex = W * (.14 + .72 * (s + .5) / 7 + r.normal() * .02); ey = W * (.10 + .34 * r.random() + .3 * abs(s - 3) / 3); p = bez((X, W), ((X + ex) / 2 + r.normal() * 30, (W + ey) / 2 - 60 * K), (ex, ey), 16); d.line([tuple(q) for q in p], fill=(70, 92, 44, 255), width=5 * K)
    for i in range(3, 16):
        for e in (-1, 1): k = .6 + .45 * r.random(); v = p[i] - p[i - 1]; a = math.atan2(v[1], v[0]) + e * (.8 + .5 * r.random()); leaf(im, *p[i], (44 + 34 * r.random()) * K, a, (12 + 5 * r.random()) * K, tuple(int(q * k) for q in (92, 128, 52)), .22)
        if i in (6, 9, 12) and r.random() < .8: fr_.append((p[i] + r.normal(size=2) * 14 * K + (0, 16 * K), r.random()))
for (X, Y), q in fr_:
    c = np.array([206, 44, 26]) if q > .25 else np.array([170, 160, 60]); rad = (15 + 6 * q) * K
    for t in np.linspace(1, .1, 9): k = .5 + .62 * (1 - t); d.ellipse([X - rad * t - rad * .22 * (1 - t), Y - rad * t - rad * .28 * (1 - t), X + rad * t - rad * .22 * (1 - t), Y + rad * t - rad * .28 * (1 - t)], fill=(*[min(255, int(v * k)) for v in c], 255))
    d.ellipse([X - rad * .45, Y - rad * .55, X - rad * .2, Y - rad * .33], fill=(255, 226, 210, 255))
    for a in range(5): leaf(im, X, Y - rad * .9, rad * .8, a * 1.257 + .3, 2.6 * K, (84, 118, 50))
A.paste(im.resize((512, 512), Image.LANCZOS), (0, 512))
def bloom(kind, col, sd):
    r = np.random.default_rng(sd); W = 256 * 5; k0 = 5; im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im); H = []
    for i in range(9): X = W / 2 + r.normal() * .07 * W; ex = W * (.12 + .76 * (i + .5) / 9); ey = W * (.13 + .30 * r.random()); p = bez((X, W), (ex, W * .7), (ex, ey), 12); d.line([tuple(q) for q in p], fill=(74, 100, 50, 255), width=8); H.append((ex, ey, p))
    for ex, ey, p in H:
        for i in range(2, 9): k = .55 + .5 * r.random(); leaf(im, *p[i], (24 + 22 * r.random()) * k0, -math.pi / 2 + r.normal() * .95, (6 + 3 * r.random()) * k0, tuple(int(q * k) for q in (84, 124, 56)), .25)
    H.sort(key=lambda h: h[1])
    for ex, ey, _ in H:
        R0 = (17 + 5 * r.random()) * k0; sq = .82
        def petal(a, l, w, c): t = np.linspace(0, 1, 14); wd = w * np.sin(math.pi * np.clip(t * .82 + .06, 0, 1)) ** .7; q = [(ex + (math.cos(a) * u * l - math.sin(a) * s), ey + (math.sin(a) * u * l + math.cos(a) * s) * sq) for u, s in list(zip(t, wd)) + list(zip(t[::-1], -wd[::-1]))]; d.polygon(q, fill=(*[int(min(255, v)) for v in c], 255), outline=(*[int(v * .62) for v in np.minimum(c, 255)], 255))
        c = np.array(col, float)
        if kind == 'daisy':
            for j in range(16): petal(j * .3927 + r.random() * .1, R0 * (1 + .1 * r.random()), R0 * .17, c * (.84 + .2 * r.random()))
            for t in np.linspace(1, .2, 6): d.ellipse([ex - R0 * .32 * t, ey - R0 * .28 * t, ex + R0 * .32 * t, ey + R0 * .28 * t], fill=(int(200 + 40 * (1 - t)), int(130 + 60 * (1 - t)), 24, 255))
        else:  # گلبرگ‌های روی هم، از بیرون به مرکز تیره‌تر
            for ring, (n, l, w) in enumerate(((6, 1.05, .52), (6, .84, .44), (5, .62, .36), (4, .42, .26), (3, .26, .17))):
                for j in range(n): petal(j * 6.2832 / n + ring * .7 + r.random() * .2, R0 * l, R0 * w, c * (1.12 - ring * .13) * (.88 + .2 * r.random()))
    return im.resize((256, 256), Image.LANCZOS)
for i, (k, c) in enumerate((('rose', (196, 26, 40)), ('rose', (232, 172, 34)), ('daisy', (240, 238, 228)), ('rose', (176, 74, 170)))): A.paste(bloom(k, c, 20 + i), (512 + i % 2 * 256, 512 + i // 2 * 256))
a = np.asarray(A, np.float32) / 255; al = a[..., 3]; c = a[..., :3]; q, w = c * al[..., None], al.copy()
for s in (1, 3, 8, 24): m = al < .5; f = gf(al, s) + 1e-5; c = np.where((w < .5)[..., None], np.dstack([gf(c[..., i] * al, s) / f for i in range(3)]), c); w = np.where(gf(al, s) > .02, 1, w)
P = Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255 + .5).astype('uint8'), 'RGBA'); P.save(OUT + '/plants.webp', quality=88, method=5, exact=True); P.save(RAW + '/t_plant.png', compress_level=1); print('ok')
