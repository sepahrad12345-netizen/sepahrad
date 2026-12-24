# بافت‌های موتور سبک گوشی: برجستگی و سایه‌ی ریز داخل رنگ پخته می‌شود؛ خروجی خام برای tools/encode_fast.mjs
import sys, os, json, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex'); O = sys.argv[1]
FAC = 'f_brick f_bronze f_concrete f_cream f_glass f_plaster f_stone f_stucco'.split()
GR = 'g_asphalt g_floor g_grass g_inwall g_marble g_metal g_parquet g_paver g_roof g_tile g_walk g_wood g_yard w_brick w_conc w_tile w_walnut w_white g_palm g_dirt g_dry g_rock g_sand t_bark'.split()
CITY = ['white', 'wear', 'g_road_macro'] + FAC + GR + ['detail', 'water_n']
STRIP = 'f_shop0 f_shop1 f_shop2 f_doors'.split(); PROPS = ['props_A', 'props_B']
def im(n, size, mode='RGB'):
    f = f'{R}/{n}.webp'
    return np.asarray(Image.open(f).convert(mode).resize(size, Image.LANCZOS), np.float32) / 255 if os.path.exists(f) else None
def relief(n, size, k):
    a = im(n + '_nor', size)
    if a is None: return 1
    v = a * 2 - 1; l = np.array([-.42, .5, .76]); d = (v[..., 0] * l[0] * k + v[..., 1] * l[1] * k + v[..., 2] * l[2]) / l[2]
    return np.clip(d, .45, 1.45)[..., None]
def one(a):
    g, i, n, size = a; w, h = size
    if n == 'white': c = np.ones((h, w, 3)); al = np.zeros((h, w))
    elif n == 'wear':
        r = np.random.default_rng(12); s = np.zeros((h, w))
        for q, k in ((8, .5), (32, .3), (128, .2)): t = r.random((q, q)); t = np.tile(t, (3, 3)); s += k * np.asarray(Image.fromarray((t * 255).astype('uint8')).resize((w * 3, h * 3), Image.BICUBIC), np.float32)[h:2 * h, w:2 * w] / 255
        f = np.asarray(Image.fromarray((r.random((256, 256)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), np.float32) / 255
        v = np.clip(.84 + (s - .5) * .5 + (f - .5) * .2 - (s > .6) * .22 * f, 0, 1); c = np.repeat(v[..., None], 3, 2); al = np.zeros((h, w))
    elif n in ('detail', 'water_n'):
        r = np.random.default_rng(77); f = lambda q: (lambda t: np.asarray(Image.fromarray(np.tile(t, (3, 3)).astype('float32')).resize((w * 3, h * 3), Image.BICUBIC))[h:2 * h, w:2 * w])(r.random((q, q)))
        if n == 'detail': v = np.clip((150 + (f(8) - .5) * 90 + (f(40) - .5) * 70 + (f(512) - .5) * 50) / 255, 0, 1); c = np.repeat(v[..., None], 3, 2)
        else:
            H = f(6) * .45 + f(14) * .33 + f(34) * .22; k = 5 * w / 512; dx = (np.roll(H, 1, 1) - np.roll(H, -1, 1)) * k; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * k; l = 1 / np.sqrt(dx * dx + dy * dy + 1); c = np.dstack([dx * l * .5 + .5, dy * l * .5 + .5, l * .5 + .5])
        c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); al = np.zeros((h, w))
    else:
        c = im(n, size); o = im(n + '_orm', size)
        c = c if n == 'g_road_macro' else np.clip(c * relief(n, size, 1.5 if n in ('g_asphalt', 'w_brick', 'f_brick') else 1.0) ** .8, 0, 1)
        if n == 'g_road_macro': c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
        lit = im(n + '_lit', size)
        if lit is not None: al = np.clip(lit.max(2) ** .8, 0, 1)
        elif o is not None: al = np.clip((1 - o[..., 1]) * 1.1, 0, 1)
        else: al = np.zeros((h, w))
        if g == 'props': al = np.clip((1 - o[..., 1]) * .7 + o[..., 2] * .5, 0, 1)
    A = np.dstack([c, al]); A = A[::-1] if g != 'props' else A
    Image.fromarray((A * 255 + .5).astype('uint8'), 'RGBA').save(f'{O}/{g}_{i:02d}.png', compress_level=1); return n
if __name__ == '__main__':
    J = [('city', i, n, (1024, 1024)) for i, n in enumerate(CITY)] + [('strip', i, n, (4096, 512)) for i, n in enumerate(STRIP)] + [('props', i, n, (2048, 2048)) for i, n in enumerate(PROPS)]
    with ProcessPoolExecutor(4) as p: list(p.map(one, J))
    for n, s in (('t_leaf', (1024, 1024)), ('t_palm', (512, 1024)), ('road_decal', (2048, 1024))): Image.open(f'{R}/{n}.webp').convert('RGBA').resize(s, Image.LANCZOS).save(f'{O}/{n}.png', compress_level=1)
    json.dump({'city': CITY, 'strip': STRIP, 'props': PROPS}, open(f'{O}/index.json', 'w'))
