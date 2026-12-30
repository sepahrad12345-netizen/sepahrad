# بافت کاهگل واقعی از روی عکس دیوار گلی (Poly Haven، CC0): رنگ + نرمال. هر تکرار ۳ متر
# اجرا: python3 -I tools/build_kahgel.py <پوشه‌ی عکس‌ها> <خروجی>
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; N = 2048; rs = np.random.default_rng(8)
def pn(lo, beta=1.6, sy=1.0):
    fy = np.fft.fftfreq(N)[:, None] * N * sy; fx = np.fft.rfftfreq(N)[None] * N; f = np.sqrt(fy ** 2 + fx ** 2); f[0, 0] = 1; g = np.where(f < lo, 0, f ** -beta); g[0, 0] = 0; n = np.fft.irfft2(g * np.exp(2j * np.pi * rs.random(g.shape)), s=(N, N)); return (n - n.mean()) / n.std()
def load(n, m, rep):  # rep بار در ۳ متر، بدون درز
    im = Image.open(f'{SRC}/{n}_{m}_2k.jpg').convert('L' if m == 'disp' else 'RGB'); s = N // rep; a = np.asarray(im.resize((s, s), Image.LANCZOS)).astype(np.float32) / 255; return np.tile(a, (rep, rep) + (1,) * (a.ndim - 2))[:N, :N]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
norm = lambda a: np.clip((a - np.percentile(a, 1)) / (np.percentile(a, 99) - np.percentile(a, 1)), 0, 1)
# دو نمونه‌ی جابه‌جا از دیوار خشتی تا تکرار پیدا نباشد
A, Ah = load('clay_block_wall', 'diff', 1), norm(load('clay_block_wall', 'disp', 1)); B, Bh = np.roll(A[:, ::-1], (700, 420), (0, 1)), np.roll(Ah[:, ::-1], (700, 420), (0, 1)); m = ss(-.25, .25, pn(2, 1.8))[..., None]; C, H = A * m + B * (1 - m), Ah * m[..., 0] + Bh * (1 - m[..., 0]); M, Mh = load('brown_mud_dry', 'diff', 2), norm(load('brown_mud_dry', 'disp', 2))
lum = lambda a: a @ np.array([.3, .59, .11], np.float32); blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
cr = lum(C) / np.maximum(blur(np.pad(lum(C), 0), 40), .05); gr = lum(M) / np.maximum(blur(lum(M), 24), .05)
age = ss(-.1, 1.3, pn(1.5, 1.8)); k = .30 + .62 * age  # جای ترک‌خورده‌تر
base = np.array([.735, .625, .478]); big = pn(1.5, 1.9) * .034 + pn(6, 1.7) * .026 + pn(3, 1.2, 9) * .016
L = 1 + (np.clip(cr, .35, 1.5) - 1) * k + (np.clip(gr, .5, 1.6) - 1) * .16 + big + (rs.random((N, N)) - .5) * .035
hue = pn(2, 1.8)[..., None]; col = base * L[..., None] * (1 + hue * np.array([.012, -.002, -.03])) ; col = col * (1 - .10 * ss(.4, 2.2, pn(2, 1.9))[..., None])
# کاه: رشته‌های کوتاه، بعضی روشن بعضی فقط جای خالی‌شان
st = Image.new('L', (N, N), 0); sd = Image.new('L', (N, N), 0); d1, d2 = ImageDraw.Draw(st), ImageDraw.Draw(sd); den = norm(pn(2, 1.6))
for i in range(9500):
    x, y = rs.uniform(0, N, 2); 
    if rs.random() > .25 + .75 * den[int(y) % N, int(x) % N]: continue
    t = rs.uniform(0, 3.1416); l = rs.uniform(5, 21); b = rs.normal(0, .25); P = [(x - np.cos(t) * l, y - np.sin(t) * l), (x, y), (x + np.cos(t + b) * l, y + np.sin(t + b) * l)]; w = 1 if rs.random() < .7 else 2; (d1 if rs.random() < .62 else d2).line(P, fill=int(rs.uniform(110, 235)), width=w)
s1, s2 = [np.asarray(i.filter(ImageFilter.GaussianBlur(.6))).astype(np.float32) / 255 for i in (st, sd)]; col = col * (1 - s2[..., None] * .20) + np.array([.86, .77, .60]) * s1[..., None] * .30 * (1 - 0) - col * s1[..., None] * .30 + 0
col = np.clip(col, 0, 1); im = Image.fromarray((col * 255 + .5).astype(np.uint8)); im.save(f'{OUT}/w_kahgel.webp', quality=80, method=6); im.resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/w_kahgel_s.webp', quality=76, method=6)
h = H * (.5 + .9 * k) * 1.25 + Mh * .22 + norm(pn(5, 1.8)) * 1.1 + s1 * .12 - s2 * .1; h = blur(h / h.max(), .7) * 1.0; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 11; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 11; n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/w_kahgel_nor.webp', quality=82, method=6)
