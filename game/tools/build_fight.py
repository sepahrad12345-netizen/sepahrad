#!/usr/bin/env python3
"""Fight and gun recordings (CC0) in one sprite: assets/sfx/fight.mp3 and src/foley2.js.
Usage: python3 build_fight.py <open-game-sfx-index/audio> <FreeFirearmsSFXLibrary/Master Tracks> <out.mp3> <out.js>"""
import json, subprocess, sys
import numpy as np
A, G, OUT, JS = sys.argv[1:5]; SR = 44100
H, I, F, V, W, B, C, C2, K = 'oga-hits-punches/hits/hit%02d.mp3.flac', 'impact-sounds/', 'oga-rubberduck-100-foley/', 'oga-rubberduck-foley-100-v2/sfx100v2_', 'oga-rubberduck-metal-wood-100/', 'oga-rubberduck-breaking-75/bfh1_', 'oga-rubberduck-creatures-80/', 'oga-rubberduck-creatures-80-v2/', 'rpg-audio/'
h = lambda n, g=1, r=1, at=0, lo=0, hi=0: (H % n, g, r, at, lo, hi)
thud = lambda n, g=.6, r=1, at=0: (I + f'impactPunch_heavy_00{n}.ogg', g, r, at, 0, 0)
gun = lambda n, t0, t1, g=1: (f'@1911/A_{n}.wav', g, 1, 0, 0, 45, t0, t1)
S = {
 # مشت سبک روی صورت: صدای تیز پوست و ضربه‌ی کوتاه
 'pz': [[h(12, 1, 1), thud(1, .35, 1.25, .004)], [h(14, 1, 1.02), thud(3, .35, 1.2, .004)], [h(17, 1, 1), thud(0, .35, 1.3, .003)], [h(13, 1, .98), thud(2, .35, 1.2, .004)], [h(23, 1, 1.05), thud(4, .3, 1.2, .003)], [h(32, 1, 1.05), thud(1, .3, 1.3, .003)]],
 # مشت سنگین: ضربه‌ی بم و پُر
 'px': [[h(1, 1, .92), thud(0, .7, .95, .003), h(16, .35, .9, .002)], [h(5, 1, .95), thud(2, .7, .9, .003), h(18, .3, .9, .002)], [h(25, 1, .92), thud(4, .7, .9, .003), h(12, .3, .85, .002)], [h(24, 1, .95), thud(3, .7, .92, .003), h(13, .3, .85, .002)], [h(20, 1, .95), thud(1, .7, .9, .003), h(11, .35, .9, .002)]],
 # لگد
 'kk': [[h(8, 1, .85), thud(2, .8, .8, .004), (K + 'cloth3.ogg', .3, 1.1, 0, 0, 200)], [h(35, 1, .85), thud(0, .8, .82, .004), (K + 'cloth1.ogg', .3, 1.1, 0, 0, 200)], [h(21, 1, .88), thud(4, .8, .8, .004)]],
 # گرفتن مشت با ساعد
 'bk': [[h(26, .8, 1.1, 0, 2600), (K + 'cloth2.ogg', .5, 1.2, 0, 0, 200)], [h(28, .8, 1.1, 0, 2600), (K + 'cloth4.ogg', .5, 1.2, 0, 0, 200)]],
 # افتادن بدن روی زمین: چند ضربه پشت هم با خش لباس
 'bf': [[h(33, 1, .7), (K + 'cloth1.ogg', .6, .85, .02, 0, 150), h(29, .6, .8, .13), (I + 'impactSoft_heavy_002.ogg', .5, .8, .24, 0, 0)], [h(34, 1, .72), (K + 'cloth3.ogg', .6, .9, .03, 0, 150), h(27, .5, .85, .17)], [h(22, 1, .7), (K + 'cloth4.ogg', .6, .85, .01, 0, 150), h(36, .5, .8, .15), (I + 'impactSoft_heavy_003.ogg', .4, .8, .3, 0, 0)]],
 # ناله و زور زدن مرد
 'uh': [[(C + 'hurt_05.ogg', 1, .9, 0, 0, 70)], [(C + 'hurt_04.ogg', 1, .72, 0, 0, 70)], [(C + 'hurt_01.ogg', 1, .8, 0, 0, 70)], [(C2 + 'grunt_08.ogg', 1, .95, 0, 0, 60)], [(C2 + 'grunt_07.ogg', 1, .85, 0, 0, 60, 0, .5)]],
 'ef': [[(C + 'grunt_02.ogg', 1, .72, 0, 0, 60, 0, .34)], [(C2 + 'grunt_08.ogg', .9, 1.05, 0, 0, 60, 0, .3)], [(C + 'hurt_05.ogg', .8, 1, 0, 3500, 70, 0, .28)]],
 'uf': [[(C + 'hurt_02.ogg', 1, .95, 0, 0, 120)], [(C + 'hurt_04.ogg', 1, 1.12, 0, 0, 120)], [(C + 'hurt_03.ogg', 1, 1, 0, 0, 120, 0, .3)]],
 # دست که هوا را می‌شکافد
 'sw': [[(K + 'cloth1.ogg', 1, 1.5, 0, 0, 300, .02, .4)], [(K + 'cloth3.ogg', 1, 1.6, 0, 0, 300, .02, .4)], [(K + 'cloth2.ogg', 1, 1.5, 0, 0, 300, .01, .3)]],
 # کلت ۱۹۱۱ واقعی: شلیک نزدیک، شلیک دور، گلنگدن، خشاب، ضامن
 'g1': [[gun(42, .93, 2.5), gun(37, 1.31, 2.1, .5)], [gun(42, 4.99, 6.55), gun(38, 1.19, 2.0, .5)], [gun(41, 1.13, 2.7), gun(37, 5.22, 6.0, .5)]],
 'g2': [[gun(39, 1.03, 3.0)], [gun(40, .97, 2.9)]],
 'gr': [[(f'@1911/A_24.wav', 1, 1, 0, 0, 80, .2, .78)], [(f'@1911/A_26.wav', 1, 1, 0, 0, 80, .18, .76)]], 'go': [[(f'@1911/A_5.wav', 1, 1, 0, 0, 80, .12, .8)]], 'gi': [[(f'@1911/A_4.wav', 1, 1, 0, 0, 80, .85, 1.5)]], 'gl': [[(f'@1911/A_9.wav', 1, 1, 0, 0, 80, .55, 1.0)]], 'gs': [[(f'@1911/A_31.wav', 1, 1, 0, 0, 100, 1.1, 1.45)]], 'gc': [[(f'@1911/A_28.wav', 1, 1, 0, 0, 100, .56, .95)]], 'gd': [[(f'@1911/A_19.wav', 1, 1, 0, 0, 80, .62, 1.0)]],
 # افتادن پوکه روی زمین
 'cs': [[(W + 'metal_falling_02.ogg', 1, .92, 0, 0, 900)], [(W + 'metal_hit_02.ogg', 1, .95, 0, 0, 900), (W + 'metal_hit_02.ogg', .55, 1, .17, 0, 900), (W + 'metal_hit_02.ogg', .32, 1.04, .27, 0, 900), (W + 'metal_hit_02.ogg', .18, 1.08, .33, 0, 900)], [(V + 'metal_06.ogg', 1, 1, 0, 0, 900), (V + 'metal_06.ogg', .5, 1.05, .15, 0, 900), (V + 'metal_06.ogg', .28, 1.08, .24, 0, 900)]],
 # خوردن گلوله: سنگ و آسفالت، فلز، خاک، بدن
 'is': [[(B + 'rock_hit_01.ogg', 1, .9, 0, 0, 150), h(18, .5, 1.3, 0), (B + 'rock_falling_05.ogg', .4, 1, .04, 0, 400)], [(B + 'rock_falling_04.ogg', 1, .9, 0, 0, 150), h(11, .5, 1.3, 0)], [(B + 'rock_falling_06.ogg', .8, 1, .01, 0, 300), h(12, .6, 1.3, 0)]],
 'im': [[(W + 'metal_hit_01.ogg', 1, .9, 0, 0, 100), (B + 'metal_hit_03.ogg', .5, 1, 0, 0, 0)], [(W + 'metal_hit_03.ogg', 1, 1, 0, 0, 0), (W + 'metal_hit_05.ogg', .4, .8, 0, 0, 0)], [(B + 'metal_hit_06.ogg', 1, .9, 0, 0, 0), (B + 'metal_hit_04.ogg', .5, 1, 0, 0, 0)]],
 'id': [[h(2, 1, 1.2, 0, 1800), (B + 'rock_falling_03.ogg', .2, .9, .03, 3000, 0)], [h(7, 1, 1.2, 0, 1800), (B + 'rock_falling_08.ogg', .2, .8, .02, 3000, 0)]],
 'ib': [[h(10, 1, .95), thud(3, .6, 1.1, .002)], [h(15, 1, .95), thud(1, .6, 1.1, .002)], [h(31, 1, 1), thud(0, .5, 1.1, .002)]],
}
def load(L):
    f, t0, t1 = L[0], *(L[6:8] if len(L) > 7 else (0, 0)); p = G + '/' + f[1:] if f[0] == '@' else A + '/' + f
    d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
    if t1: d = d[int(t0 * SR):int(t1 * SR)]; k = min(len(d) // 3, int(.12 * SR)); d[-k:] *= np.linspace(1, 0, k) ** 2; d[:60] *= np.linspace(0, 1, 60); return d / np.abs(d).max()
    e = np.abs(d); a = np.where(e > e.max() * .04)[0]; return d[max(0, a[0] - 60):a[-1] + 400] / e.max()
def filt(x, lo, hi):
    if not lo and not hi: return x
    X = np.fft.rfft(x, len(x) + 1024); q = np.fft.rfftfreq(len(x) + 1024, 1 / SR); g = np.ones_like(q)
    if lo: g /= np.sqrt(1 + (q / lo) ** 6)
    if hi: g *= 1 / np.sqrt(1 + (hi / np.maximum(q, 1)) ** 6)
    return np.fft.irfft(X * g, len(x) + 1024)[:len(x)]
out, T, pos = [np.zeros(2205)], {}, 2205
for n, vs in S.items():
    T[n] = []
    for Ls in vs:
        m = np.zeros(SR * 4); end = 0
        for L in Ls:
            f, g, r, at, lo, hi = L[:6]; x = load(L); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x); x = filt(x, lo, hi); x = x / np.abs(x).max() * g; a = int(at * SR); m[a:a + len(x)] += x; end = max(end, a + len(x))
        m = m[:end]; m = np.tanh(m / np.abs(m).max() * (1.6 if n in ('px', 'kk', 'g1', 'bf', 'ib') else 1.15)); m = m / np.abs(m).max() * .92; k = min(700, end // 4); m[-k:] *= np.linspace(1, 0, k); T[n].append([round(pos / SR, 4), round(end / SR, 3)]); out += [m, np.zeros(2646)]; pos += end + 2646
raw = np.concatenate(out).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', OUT], input=raw, check=True)
open(JS, 'w').write('// دعوا و تفنگ: جای هر صدا در assets/sfx/fight.mp3 (ساخت: tools/build_fight.py)\nexport const FOLEY2 = ' + json.dumps(T, separators=(',', ':')) + ';\n'); print(round(pos / SR, 1), 's', {k: [round(v[1], 2) for v in x] for k, x in T.items()})
