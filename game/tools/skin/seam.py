#!/usr/bin/env python3
"""درزهای بافت سر شخصیت‌ها: لبه‌ی تیره‌ی تکه‌ها با رنگ داخلشان پر می‌شود و رنگ دو طرف هر درز یکی می‌شود.
Usage: python3 seam.py <skin.glb> <hq_head_c.webp> <out_hq.webp> <out.glb> [material]"""
import io, json, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
F, HQ, OUTQ, OUTG = sys.argv[1:5]; MN = sys.argv[5] if len(sys.argv) > 5 else 'head'
b = open(F, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; T = {5126: 'f4', 5123: 'u2', 5125: 'u4', 5121: 'u1', 5122: 'i2', 5120: 'i1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; s = v.get('byteStride') or np.dtype(T).itemsize * k; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    d = np.lib.stride_tricks.as_strided(np.frombuffer(B, 'u1')[o:], (a['count'], s), (s, 1)) if s else 0; d = np.ascontiguousarray(d[:, :np.dtype(T).itemsize * k]).view(T).reshape(a['count'], k).astype('f8' if T == 'f4' or a.get('normalized') else 'i8')
    return d / {'u2': 65535, 'i2': 32767, 'u1': 255, 'i1': 127}[T] if a.get('normalized') else d
p = next(p for m in j['meshes'] for p in m['primitives'] if j['materials'][p['material']]['name'] == MN); P = acc(p['attributes']['POSITION']); U = acc(p['attributes']['TEXCOORD_0']); I = acc(p['indices']).reshape(-1, 3); mat = j['materials'][p['material']]
def fix(im):
    S = im.size[0]; A = np.asarray(im.convert('RGB')).astype('f4'); uv = U * S - .5; ID = np.zeros((S, S), 'i4'); K = S / 2048
    # تکه‌های بافت: مثلث‌هایی که نقطه‌ی مشترک دارند
    par = np.arange(len(P)); 
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, c, d in I:
        ra, rc, rd = find(a), find(c), find(d); par[rc] = ra; par[find(rd)] = ra
    root = np.array([find(a) for a in range(len(P))]); _, ch = np.unique(root, return_inverse=True)
    for t in I:
        q = uv[t]; x0, y0 = np.floor(q.min(0)).astype(int); x1, y1 = np.ceil(q.max(0)).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(S - 1, x1), min(S - 1, y1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); (ax, ay), (bx, by), (cx, cy) = q; de = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(de) < 1e-9: continue
        l1 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / de; l2 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / de; e = 1e-3; m = (l1 >= -e) & (l2 >= -e) & (l1 + l2 <= 1 + e); ID[y0:y1 + 1, x0:x1 + 1][m] = ch[t[0]] + 1
    # یکی دو پیکسلِ کنار مرز هر تکه از داخل همان تکه پر می‌شود؛ ابرو، مو و سوراخ بینی (تیره و پهن) دست نمی‌خورند
    cov = ID > 0; edge = np.zeros_like(cov)
    for ax in (0, 1):
        for sh in (1, -1): edge |= np.roll(ID, sh, ax) != ID
    D = nd.distance_transform_edt(~edge) * cov; big = np.asarray(nd.maximum(D, ID, np.arange(ID.max() + 1))); w = np.minimum(1.3 * K, big[ID] * .45); core = cov & (D >= w); ix = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); same = ID[ix[0], ix[1]] == ID
    lum = A @ np.array([.3, .59, .11], 'f4'); med = nd.median_filter(lum[::4, ::4], size=9).repeat(4, 0).repeat(4, 1)[:S, :S]; thick = nd.binary_opening(lum < np.minimum(med * .72, 105), structure=np.ones((3, 3)), iterations=max(1, int(round(K)))); safe = nd.binary_dilation(thick, iterations=int(round(3 * K))); A = np.where((cov & ~core & same & ~safe)[..., None], A[ix[0], ix[1]], A)
    # درزها: دو مثلث که یک یال سه‌بعدی مشترک دارند ولی جای بافتشان فرق دارد
    _, wd = np.unique(np.round(P * 2e4).astype('i8'), axis=0, return_inverse=True); wd = wd.ravel(); E = {}
    for ti, t in enumerate(I):
        for k in range(3):
            a, c, o = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; q = (min(wd[a], wd[c]), max(wd[a], wd[c])); E.setdefault(q, []).append((a, c, o) if wd[a] < wd[c] else (c, a, o))
    dl = np.zeros((S, S, 3), 'f4'); wt = np.zeros((S, S), 'f4'); ns = 0
    def samp(x, y): 
        x = np.clip(x, 0, S - 1.001); y = np.clip(y, 0, S - 1.001); i, k = x.astype(int), y.astype(int); fx, fy = (x - i)[:, None], (y - k)[:, None]; return (A[k, i] * (1 - fx) + A[k, i + 1] * fx) * (1 - fy) + (A[k + 1, i] * (1 - fx) + A[k + 1, i + 1] * fx) * fy
    for q, L in E.items():
        if len(L) != 2 or q[0] == q[1]: continue
        (a, c, o), (d, e, r) = L
        if np.abs(uv[a] - uv[d]).max() < .3 and np.abs(uv[c] - uv[e]).max() < .3: continue
        ns += 1; m = int(np.ceil(max(np.linalg.norm(uv[a] - uv[c]), np.linalg.norm(uv[d] - uv[e])) * 1.5)) + 1; t = np.linspace(0, 1, m)[:, None]; R = []
        for s, f, g in ((a, c, o), (d, e, r)):
            v = uv[f] - uv[s]; nn = np.array([-v[1], v[0]]); l = np.linalg.norm(nn) or 1; nn = nn / l; nn = nn if (uv[g] - uv[s]) @ nn > 0 else -nn; h = abs((uv[g] - uv[s]) @ nn); pt = uv[s] + v * t; R.append((pt, nn, h, samp(*(pt + nn * min(1.2 * K, h * .4)).T)))
        mean = (R[0][3] + R[1][3]) / 2
        for pt, nn, h, col in R:
            for z in (0, .7, 1.4): 
                w2 = pt + nn * min(z, h * .5); X = np.clip(np.round(w2[:, 0]).astype(int), 0, S - 1); Y = np.clip(np.round(w2[:, 1]).astype(int), 0, S - 1); np.add.at(dl, (Y, X), mean - col); np.add.at(wt, (Y, X), 1)
    fx = wt > 0; d0 = np.clip(np.where(fx[..., None], dl / np.maximum(wt, 1)[..., None], 0), -26, 26).astype('f4'); d = d0.copy(); nb = [(np.roll(ID, s, ax) == ID) & cov for ax in (0, 1) for s in (1, -1)]; cn = np.maximum(sum(x.astype('f4') for x in nb), 1)[..., None]
    for _ in range(int(16 * K) + 6):
        s = np.zeros_like(d); z = 0
        for ax in (0, 1):
            for sh in (1, -1): s += np.roll(d, sh, ax) * nb[z][..., None]; z += 1
        d = np.where(fx[..., None], d0, s / cn * .88)
    A = np.clip(A + d * (cov & ~safe)[..., None], 0, 255); dt, ix = nd.distance_transform_edt(~cov, return_indices=True); A = np.where((~cov & (dt <= 3 * K + 1) & ~safe)[..., None], A[ix[0], ix[1]], A) # حاشیه‌ی بیرون هر تکه همان رنگ لبه‌ی خودش
    print(F.split('/')[-1], S, 'تکه', ID.max(), 'درز', ns); return Image.fromarray(A.astype('u1'))
O = fix(Image.open(HQ)); O.save(OUTQ, quality=90, method=5)
ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']; tx = j['textures'][ti]; ii = tx.get('extensions', {}).get('EXT_texture_webp', tx).get('source', tx.get('source')); im = j['images'][ii]; V = j['bufferViews'][im['bufferView']]; old = B[V.get('byteOffset', 0):V.get('byteOffset', 0) + V['byteLength']]; sz = Image.open(io.BytesIO(old)).size
q = io.BytesIO(); O.resize(sz, Image.LANCZOS).save(q, 'webp', quality=90, method=5); q = q.getvalue()
# بافر تازه با بافت عوض‌شده
nb = bytearray(); 
for i, v in enumerate(j['bufferViews']):
    dta = q if i == im['bufferView'] else B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(nb) % 4: nb.append(0)
    v['byteOffset'] = len(nb); v['byteLength'] = len(dta); nb += dta
while len(nb) % 4: nb.append(0)
j['buffers'][0]['byteLength'] = len(nb); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(OUTG, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(nb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(nb), 0x004E4942) + bytes(nb)); print('گلب', len(b), '→', 28 + len(js) + len(nb), sz)
