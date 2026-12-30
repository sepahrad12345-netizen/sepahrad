# اطلس کهنگی: شانه‌ی خاکی جاده، برگ و خاک کنار جدول، لک پای دیوار، رد آب، رد چرخ، و هشت لکه‌ی تکی
# عکس‌ها از Poly Haven (CC0). اجرا: python3 -I tools/build_grime.py <پوشه‌ی عکس‌ها> <خروجی>
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; S, PM = 2048, 256; rs = np.random.default_rng(21)
SIZE = dict(leaves_forest_ground=1.26, brown_mud_dry=1.3, sandy_gravel=2.1, damaged_plaster=1.85, cracked_concrete_wall=1.0, worn_mossy_plasterwall=1.8, clay_block_wall=2.0)
def pic(n, m, w, h, k=1.0, off=(0, 0)):  # کاشی تکرارشونده در مقیاس PM پیکسل بر متر
    im = Image.open(f'{SRC}/{n}_{m}_2k.jpg'); im = im.convert('L' if m == 'disp' else 'RGB'); s = max(8, round(SIZE[n] * PM * k))
    if w == S: s = round(S / max(1, round(S / s)))
    a = np.asarray(im.resize((s, s), Image.LANCZOS)).astype(np.float32) / 255; y = (np.arange(h) + off[1]) % s; x = (np.arange(w) + off[0]) % s; return a[y][:, x]
def pn(h, w, lo, beta=1.6, sy=1.0, sx=1.0):  # نویز دوره‌ای
    fy = np.fft.fftfreq(h)[:, None] * w * sy; fx = np.fft.rfftfreq(w)[None] * w * sx; f = np.sqrt(fy ** 2 + fx ** 2); f[0, 0] = 1; g = np.where(f < lo, 0, f ** -beta); g[0, 0] = 0
    n = np.fft.irfft2(g * np.exp(2j * np.pi * rs.random(g.shape)), s=(h, w)); return (n - n.mean()) / (n.std() + 1e-9)
def norm(a): lo, hi = np.percentile(a, 1), np.percentile(a, 99); return np.clip((a - lo) / (hi - lo), 0, 1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
A = np.zeros((S, S, 4), np.float32)
def put(x, y, rgb, a): h, w = a.shape; A[y:y + h, x:x + w, :3] = np.clip(rgb, 0, 1); A[y:y + h, x:x + w, 3] = np.clip(a, 0, 1)
def pad(a, t=5, b=5): a = a.copy(); a[:t] = 0; a[a.shape[0] - b:] = 0; return a
# ۱ شانه: بالا سمت آسفالت، پایین سمت خاک
H = 256; v = np.linspace(0, 1, H)[:, None]; g, gh = pic('sandy_gravel', 'diff', S, H), norm(pic('sandy_gravel', 'disp', S, H)); m, mh = pic('brown_mud_dry', 'diff', S, H), norm(pic('brown_mud_dry', 'disp', S, H)); k = ss(-.3, .8, pn(H, S, 5))[..., None]; rgb = g * .92 * (1 - k * .6) + m * 1.5 * k * .6; ht = gh * (1 - k[..., 0]) + mh * k[..., 0]; gy_ = rgb.mean(2, keepdims=True); rgb = (gy_ + (rgb - gy_) * .62) * np.array([1.03, 1.0, .95]) * 1.06
d = v * 1.5 - .62 + pn(H, S, 4, 1.7) * .19 + pn(H, S, 40, 1.3) * .08; a = ss(-.02, .16, d + (ht - .55) * .62); a = np.maximum(a, ss(.80, .9, ht) * ss(-.62, .05, d) * .95); dust = ss(-.5, .4, d) * .42; rgb = rgb * a[..., None] + (g.mean((0, 1)) * .95) * (1 - a[..., None]); put(0, 0, rgb, pad(np.maximum(a, dust), 6, 0))
# ۲ کنار جدول: پایین چسبیده به جدول
l, lh = pic('leaves_forest_ground', 'diff', S, H, 1.15), norm(pic('leaves_forest_ground', 'disp', S, H, 1.15)); cl = pn(H, S, 3, 1.7); d = v ** 1.7 * 1.25 - .92 + cl * .25 + pn(H, S, 60, 1.1) * .1; a = ss(.0, .07, d + (lh - .5) * .55); du = ss(-.75, .25, v * 1.5 - 1.25 + pn(H, S, 5) * .22 + pn(H, S, 80, 1) * .07) * .62; soil = m * 1.15; rgb = l * 1.02 * a[..., None] + soil * (1 - a[..., None]); put(0, 256, rgb, pad(np.maximum(a, du), 6, 0))
# کاغذ و ته‌سیگار
im = Image.fromarray((A[256:512] * 255).astype(np.uint8), 'RGBA'); dr = ImageDraw.Draw(im)
for i in range(30):
    x, y = rs.uniform(20, S - 20), 256 * (1 - rs.power(1.0) ** 1.6 * .8) - 12; t = rs.uniform(0, 6.28); q = rs.random(); w, h, c = (rs.uniform(9, 21), rs.uniform(6, 15), [(226, 222, 210), (205, 206, 204), (222, 208, 168), (150, 72, 58), (96, 118, 138), (214, 212, 206), (186, 178, 160), (232, 230, 222)][rs.integers(8)]) if q < .62 else (rs.uniform(5, 7), 1.6, (226, 196, 150)); P = [(x + np.cos(t) * a * w / 2 - np.sin(t) * b * h / 2, y + np.sin(t) * a * w / 2 + np.cos(t) * b * h / 2) for a, b in [(-1 + rs.uniform(0, .3), -1), (rs.uniform(-.4, .4), -1 + rs.uniform(0, .5)), (1, -.8 + rs.uniform(-.2, .5)), (.9 - rs.uniform(0, .4), 1), (rs.uniform(-.3, .3), .7), (-1, .9 - rs.uniform(0, .5))]]; dr.polygon([(a + 1.5, b + 2) for a, b in P], fill=(20, 18, 16, 120)); dr.polygon(P, fill=c + (255,)); dr.line([P[0], P[3]], fill=tuple(int(e * .82) for e in c) + (255,))
A[256:512] = np.asarray(im).astype(np.float32) / 255; A[256:262, :, 3] = 0
# ۳ پای دیوار: لک گِل و خزه، پایین تیره‌تر
H = 192; v = np.linspace(1, 0, H)[:, None]; w = pic('worn_mossy_plasterwall', 'diff', S, H); lum = 1 - norm(w.mean(2)); grn = np.clip((w[..., 1] - (w[..., 0] + w[..., 2]) / 2) * 7, 0, 1); d = 1 - v * 1.05 + pn(H, S, 4, 1.7) * .15 + pn(H, S, 50, 1.2) * .07; a = ss(.12, 1.02, d) * (.55 + .5 * lum); a = np.maximum(a, ss(.62, .95, lum) * ss(.0, .6, d) * .75); base = np.array([.23, .19, .155]); rgb = base * (.75 + .5 * rs.random((H, S, 1)) * .4) * (1 - grn[..., None] * .7) + np.array([.19, .23, .10]) * grn[..., None] * .7; put(0, 512, rgb, pad(a * .82, 5, 0))
# ۴ رد آب از لبه‌ی بام و کولر
n = pn(H, S, 8, .9, sy=14); n2 = pn(H, S, 90, .5, sy=30); ln = ss(-1.2, 2.2, pn(1, S, 6, 1.1)[0]) * 1.05 + .12; y = np.linspace(0, 1, H)[:, None]; env = np.clip(1 - y / ln[None], 0, 1) ** .75; a = env * (ss(-.4, 1.6, n) * .75 + ss(.1, 2.2, n2) * .45); rgb = np.ones((H, S, 3)) * np.array([.15, .135, .12]); put(0, 704, rgb, pad(a * .85, 0, 6))
# ۵ رد چرخ روی خاک
H = 128; v = np.linspace(-1, 1, H)[:, None]; x = np.arange(S)[None]; tr = .5 + .5 * np.sign(np.sin((x + np.abs(v) * 34) * 2 * np.pi / 32)); d = 1 - np.abs(v) * 1.25 + pn(H, S, 8, 1.6) * .17; a = ss(.0, .75, d) * (.10 + .30 * ss(-.6, 1.2, pn(H, S, 10, 1.5))) + ss(.05, .6, d) * .06 * tr * ss(.2, 1.4, pn(H, S, 6, 1.6)); put(0, 896, np.ones((H, S, 3)) * np.array([.30, .225, .15]) * (.85 + .3 * norm(mh[:H])[..., None]), pad(a, 5, 5))
# ───── لکه‌های تکی ۵۱۲ ─────
N = 512; yy, xx = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]; R = np.sqrt(xx ** 2 + yy ** 2)
def blob(lo=2, am=.2, r=.72, f=.05): return r - R + (pn(N, N, lo, 1.7) * am + pn(N, N, 18, 1.2) * f) * ss(1.0, .55, R)
def cell(i, rgb, a): put(i % 4 * N, 1024 + i // 4 * N, rgb, a * ss(.0, .06, 1 - np.maximum(np.abs(xx), np.abs(yy))))
l, lh = pic('leaves_forest_ground', 'diff', N, N, 1.2, (90, 40)), norm(pic('leaves_forest_ground', 'disp', N, N, 1.2, (90, 40))); d = blob(1.5, .16, .60) * 1.6; a = ss(0, .07, d + (lh - .56) * .9); cell(0, l * a[..., None] + np.array([.16, .12, .08]) * (1 - a[..., None]), np.maximum(a, ss(-.1, .7, d) * .5))
m, mh = pic('brown_mud_dry', 'diff', N, N, 1.1, (20, 70)), norm(pic('brown_mud_dry', 'disp', N, N, 1.1, (20, 70))); d = blob(2, .18, .66) * 1.5; a = ss(-.02, .2, d + (mh - .55) * .7); gm = m.mean(2, keepdims=True); m = (gm + (m - gm) * .5) * np.array([1.05, 1.0, .92]) * 1.22; cell(1, m, np.maximum(a * .97, ss(-.3, .8, d) * .45))
def hole(i, n, k, off, r, am, dark, light, br=1.0):  # گچ ریخته: لبه‌ی بالا سایه، لبه‌ی پایین روشن
    d = blob(2.2, am, r, .045); a = ss(.0, .014, d); e = np.clip(1 - d / .05, 0, 1) * a; up = np.clip(-yy * 1.3 + .25, 0, 1); t = pic(n, 'diff', N, N, k, off) * br; rgb = t * (1 - e[..., None] * (dark * up + .12)[..., None]) + light * (e * np.clip(yy, 0, 1))[..., None]; cell(i, rgb, np.maximum(a, ss(-.07, .0, d) * .22))
hole(2, 'damaged_plaster', .95, (60, 200), .60, .20, .75, .10); hole(3, 'cracked_concrete_wall', 1.25, (30, 90), .64, .24, .45, .06, .96); hole(7, 'clay_block_wall', .85, (100, 10), .60, .22, .7, .08, 1.12)
n = pn(N, N, 3, .8, sy=14); n2 = pn(N, N, 40, .5, sy=26); cx = np.exp(-(xx * 1.9) ** 2); y = (yy + 1) / 2; ln = np.clip(.45 + .5 * pn(1, N, 4, 1)[0] * .35 + .3 * cx[0], .15, 1); env = np.clip(1 - y / ln[None], 0, 1) ** .6 * cx; cell(4, np.ones((N, N, 3)) * np.array([.13, .12, .105]), env * (ss(-.6, 1.4, n) * .8 + ss(0, 2, n2) * .4) * .92)
cx = np.exp(-(xx * 3.6) ** 2); env = np.clip(1 - y / np.clip(.55 + .3 * pn(1, N, 5, 1)[0] * .4 + .35 * cx[0], .1, 1)[None], 0, 1) ** .6 * cx; cell(5, np.ones((N, N, 3)) * np.array([.40, .19, .075]) * (.8 + .4 * norm(n)[..., None]), env * (ss(-.8, 1.2, n) * .85 + ss(0, 2, n2) * .4) * .9)
im = Image.new('L', (N * 2, N * 2), 0); dr = ImageDraw.Draw(im)
def crack(x, y, t, w, L):
    T0 = t
    while L > 0 and w > .7:
        s = rs.uniform(8, 20); t += rs.normal(0, .5) - .12 * np.sin(t - T0); X, Y = x + np.cos(t) * s, y + np.sin(t) * s; dr.line([(x, y), (X, Y)], fill=255, width=max(1, round(w))); x, y = X, Y; L -= s; w *= .985
        if rs.random() < .045: crack(x, y, t + rs.choice([-1, 1]) * rs.uniform(.6, 1.3), w * .7, L * rs.uniform(.3, .6))
crack(N * .9, N * .1, 1.45, 6.5, 1900); crack(N * .95, N * .9, .25, 5.5, 900); crack(N * .95, N * 1.05, 2.9, 5, 900); c = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(np.float32) / 255; hl = np.asarray(im.filter(ImageFilter.GaussianBlur(9)).resize((N, N))).astype(np.float32) / 255; cell(6, np.ones((N, N, 3)) * np.array([.07, .06, .055]), np.maximum(c * .92, np.clip(hl * 1.1, 0, .32)))
# رنگ زیر پیکسل‌های شفاف پخش می‌شود تا لبه‌ها سفید نشوند
im = Image.fromarray((A * 255 + .5).astype(np.uint8), 'RGBA'); al = np.asarray(im)[..., 3]; rgb = np.asarray(im.convert('RGB')).astype(np.float32); w0 = (al > 6).astype(np.float32); blur = lambda a, r: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32); num = np.dstack([blur(rgb[..., i] * w0, 14) for i in range(3)]); den = blur(w0 * 255, 14) / 255; f = num / np.maximum(den, .02)[..., None]; rgb = np.where((al > 6)[..., None], rgb, np.clip(f, 0, 255)); im = Image.fromarray(np.dstack([rgb.astype(np.uint8), al]), 'RGBA')
im.save(f'{OUT}/grime.webp', quality=80, alpha_quality=82, method=6); im.resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/grime_s.webp', quality=78, alpha_quality=80, method=6); bg = Image.new('RGB', (S, S), (128, 126, 122)); bg.paste(im, mask=im.split()[-1]); bg.resize((1400, 1400), Image.LANCZOS).save('/tmp/claude-0/s/006054024486/scratchpad/cc0/grime.jpg', quality=88)
