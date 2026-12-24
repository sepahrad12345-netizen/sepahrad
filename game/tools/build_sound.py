#!/usr/bin/env python3
"""Packs recorded engine loops (assets/sfx/engine.mp3) and city beds (assets/sfx/city.mp3), adds recorded one-shots to fx.mp3
and writes src/foley.js. Sources and licences: assets/sfx/CREDITS.md.
Usage: python3 -I build_sound.py <folder with eng/ amb/ fx/> <game folder>"""
import json, os, re, subprocess, sys
import numpy as np
B, GAME = sys.argv[1:3]; SR = 44100
def load(f):
    d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', B + '/' + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); assert len(d) > 2000, f; return d
def hp(x, f): X = np.fft.rfft(x, len(x) + 2048); q = np.fft.rfftfreq(len(x) + 2048, 1 / SR) / f; return np.fft.irfft(X * q ** 2 / np.sqrt(1 + q ** 4), len(x) + 2048)[:len(x)]
def lp(x, f): X = np.fft.rfft(x, len(x) + 2048); q = np.fft.rfftfreq(len(x) + 2048, 1 / SR) / f; return np.fft.irfft(X / np.sqrt(1 + q ** 6), len(x) + 2048)[:len(x)]
def save(path, parts, sr, br):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(sr), '-c:a', 'libmp3lame', '-b:a', br, path], input=np.concatenate(parts).astype(np.float32).tobytes(), check=True); print(path, os.path.getsize(path) // 1024, 'KB', round(sum(map(len, parts)) / SR, 1), 's')
PAD = int(.06 * SR); GAP = np.zeros(int(.03 * SR))
def pack(L):  # each loop carries a wrap of itself on both ends, so a decoder's offset never opens the seam
    out, T, pos = [GAP], {}, len(GAP)
    for n, x in L: out += [np.concatenate([x[-PAD:], x, x[:PAD]]), GAP]; T[n] = [round((pos + PAD) / SR, 5), round(len(x) / SR, 5)]; pos += len(x) + 2 * PAD + len(GAP)
    return out, T
# engine loop: whole number of periods (best match of the two ends), short crossfade, level, no clipping
def eng(f, dur, F=0, fade=.03):
    x = hp(load(f), 28); x = steady(x, F) if F else x; a = int(.05 * SR); x = x[a:-a]; xf = int(fade * SR); W = int(.05 * SR); want = min(int(dur * SR), len(x) - W - xf - 10); lo = max(int(want * .72), W); ref = x[:W]; rn = np.sqrt((ref ** 2).sum()); best = (-2, lo)
    S = np.arange(lo, want); c = np.correlate(x[lo:want + W - 1], ref, 'valid')[:len(S)]; e = np.sqrt(np.convolve(x[lo:want + W - 1] ** 2, np.ones(W), 'valid')[:len(S)]) + 1e-9; r = c / e / rn; k = int(np.argmax(r)); n = lo + k; y = x[:n].copy(); w = np.linspace(0, 1, xf); y[:xf] = x[:xf] * w + x[n:n + xf] * (1 - w); y /= np.sqrt((y ** 2).mean()); y = np.tanh(y * .2 / .9) * .9; return y, r[k]
# some recordings drift in speed: slide each moment's harmonics (log frequency) over a running average, then stretch time to undo it
def steady(x, F):
    for turn in range(3):
        W = int(max(.13, 5.5 / F) * SR); W = min(W, len(x) // 2); H = W // 10; nf = 1 << 17; lf = np.exp(np.arange(np.log(F * 2.5), np.log(min(F * 24, 4000)), .0008)); C = []
        for a in range(0, len(x) - W, H): X = np.abs(np.fft.rfft(x[a:a + W] * np.hanning(W), nf)); s = np.interp(lf * nf / SR, np.arange(len(X)), X) ** .5; s = s - np.convolve(s, np.ones(121) / 121, 'same'); C.append(s / np.linalg.norm(s))
        sh, ref, R = 0, C[0], [0]
        for c in C[1:]: L = range(sh - 14, sh + 15); v = [ref[60:-60] @ np.roll(c, -k)[60:-60] for k in L]; sh = L[int(np.argmax(v))]; R.append(sh); ref = ref * .85 + np.roll(c, -sh) * .15
        R = np.exp(np.array(R) * .0008); r = np.interp(np.arange(len(x)), np.arange(len(R)) * H + W // 2, R); r = np.convolve(np.pad(r, H, mode='edge'), np.ones(2 * H + 1) / (2 * H + 1), 'valid'); r /= r.mean(); p = np.cumsum(r); x = np.interp(np.linspace(p[0], p[-1], len(x)), p, x); print(f'   drift {r.min():.3f}..{r.max():.3f}', end='')
    print(); return x
FADE = {'me': .3, 'md': .22, 'mc': .3, 'mb': .2, 'f8c': .1}
WARP = {'mb', 'mc', 'md', 'me', 'vb', 'f8b', 'v12b'}
ENG = { # clip: file, engine speed of the recording, cylinders, seconds
 'i4a': ('eng/i4s_idle.mp3', 877, 4, 2.6), 'i4b': ('eng/i4_rev.mp3', 2274, 4, 2), 'i4c': ('eng/f4_rev.mp3', 5472, 4, 2), 'i4d': ('eng/i4b_rev.mp3', 2529, 4, 2), 'i4e': ('eng/i4hi_hi.mp3', 7317, 4, 1.7),
 'i6a': ('eng/i6_idle.mp3', 757, 6, 2.5), 'i6b': ('eng/i6t_rev.mp3', 3530, 6, 2.2), 'v6a': ('eng/v6_idle.mp3', 651, 6, 2.6), 'v6b': ('eng/v6_rev.mp3', 4111, 6, 1.5),
 'v8a': ('eng/v8x57_idle.mp3', 805, 8, 2.8), 'v8b': ('eng/v8x57_rev.mp3', 1444, 8, 2.2), 'v8d': ('eng/v8xsc_hi.mp3', 6478, 8, 1.7),
 'f8a': ('eng/v8f_idle.mp3', 1087, 8, 2.6), 'f8b': ('eng/v8f_rev.mp3', 1657, 8, 2), 'f8c': ('eng/f1_v8_a.mp3', 7140.9, 8, 1.5), 'laa': ('eng/v10a_idle.mp3', 1602, 10, 2.6), 'v12b': ('eng/v12f_mid.mp3', 2062, 12, 2.4), 'v12c': ('eng/v12f_hi.mp3', 4120, 12, 2),
 'da': ('eng/d4b_idle.mp3', 649, 4, 2.8), 'db': ('eng/d4s_rev.mp3', 2191, 4, 2), 'dc': ('eng/d6_idle.mp3', 752, 6, 2.6), 'dd': ('eng/d6big_rev.mp3', 1752, 6, 2),
 'ma': ('eng/i1_idle.mp3', 1692, 1, 2.6), 'mb': ('eng/crf_idle.wav', 1520, 1, 2.2), 'mc': ('eng/crf_low.wav', 2280, 1, 2.4), 'md': ('eng/crf_mid.wav', 3680, 1, .78), 'me': ('eng/crf_high.wav', 5500, 1, .95),
 'va': ('eng/v4_idle.mp3', 1973, 4, 2.4), 'vb': ('eng/cp3_mid.wav', 5400, 3, 1) }
E, info = [], {}
for n, (f, rpm, cyl, d) in ENG.items():
    y, r = eng(f, d, rpm * cyl / 120 if n in WARP else 0, FADE.get(n, .03)); E.append((n, y)); X = np.abs(np.fft.rfft(y * np.hanning(len(y)))); q = np.fft.rfftfreq(len(y), 1 / SR); F = rpm * cyl / 120; m = (q > F * .9) & (q < F * 1.1); pk = q[m][np.argmax(X[m])]; print(f'{n:5}{f:24} {len(y) / SR:.2f}s seam {r:.2f} firing {F:.1f} Hz, peak near it {pk:.1f} Hz, x{X[m].max() / np.median(X[(q > F * .5) & (q < F * 2)]):.0f}'); info[n] = rpm * cyl
parts, TE = pack(E); save(GAME + '/assets/sfx/engine.mp3', parts, 44100, '96k')
# city beds: long equal-power crossfade, even level
def bed(f, a, d, rms, cut=0, low=40, xf=1.2, flat=0):
    x = load(f); a = int(a * SR); n = int(d * SR); k = int(xf * SR); x = x[a:a + n + k]; x = hp(x, low); x = lp(x, cut) if cut else x
    if flat: e = np.sqrt(np.convolve(x ** 2, np.ones(SR) / SR, 'same')) + 1e-6; x = x * (e.mean() / e) ** flat
    w = np.linspace(0, np.pi / 2, k); y = x[:n].copy(); y[:k] = x[:k] * np.sin(w) + x[n:n + k] * np.cos(w); y *= rms / np.sqrt((y ** 2).mean()); return np.tanh(y / .95) * .95
BED = [('city', bed('amb/highway.mp3', 100, 20, .16, flat=.5)), ('wind', bed('amb/wind.mp3', 24, 14, .16, flat=.5, low=60)), ('leaf', bed('amb/wind-in-trees.mp3', 40, 11, .12)), ('sea', bed('amb/waves.mp3', 26, 26, .13, xf=2)), ('fall', bed('amb/waterfall.mp3', 4, 8, .15)),
 ('rain', bed('amb/light-rain.mp3', 100, 10, .13)), ('pour', bed('amb/heavy-rain.mp3', 3, 11, .15)), ('roof', bed('amb/rain-on-car-roof.mp3', .2, 8.4, .15)), ('room', bed('amb/ceiling-fan.mp3', 2.5, 8, .12)), ('chain', bed('fx/bk_chain.wav', .02, 2.9, .13, xf=.3, low=120))]
parts, TB = pack(BED); save(GAME + '/assets/sfx/city.mp3', parts, 32000, '64k')
# one-shots
S = json.loads(re.search(r'FOLEY = (\{.*\});', open(GAME + '/src/foley.js').read())[1])
def cut(f, a=0, d=9, rate=1, low=30, peak=.89, end=.004):
    x = load(f)[int(a * SR):int((a + d) * SR)]; x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x) if rate != 1 else x; x = hp(x, low); e = np.abs(x); m = e.max(); i = np.where(e > m * .03)[0][0]; i = max(0, i - 60); j = np.where(e > m * end)[0][-1]; x = x[i:j + 200] / m * peak; k = min(int(.05 * SR), len(x) // 4); x[-k:] *= np.linspace(1, 0, k); return x
ONE = { 'open': [cut('fx/hw_door_open.ogg')], 'close': [cut('fx/hw_door_close.ogg')], 'metal': [cut('fx/hw_crash_metal.ogg', i * 1.6, 1.55) for i in (0, 2, 4, 5, 7)], 'hit': [cut('fx/hw_hit_metal.ogg', i, .95) for i in (1, 2, 4, 8)], 'crashbig': [cut('fx/gs_car_crash-1.mp3'), cut('fx/gs_car_crash-2.mp3')],
 'glass': [cut('fx/hw_glass.ogg', i * 1.4, 1.35) for i in (0, 1, 2, 4)], 'scrape': [cut('fx/hw_scrape.ogg', a, 1) for a in (.07, 1.4, 3.2)], 'carstart': [cut('fx/hw_starter.ogg', 0, 1.6), cut('fx/hw_starter.ogg', 1.9, 1.85)], 'crank': [cut('fx/hw_starter.ogg', 0, 1.05, 1.32), cut('fx/hw_starter.ogg', 1.9, 1.05, 1.32)],
 'shot': [cut('fx/gg_pistol.ogg'), cut('fx/gg_pistol-2.ogg'), cut('fx/gg_pistol-3.ogg')], 'dry': [cut('fx/gg_dry.ogg')], 'mag': [cut('fx/gg_reload.ogg')], 'thunder': [cut('amb/thunder.mp3', .9, 8.5, end=.012), cut('amb/thunder.mp3', 21.2, 7.5, end=.012), cut('amb/thunder.mp3', 47.2, 8, end=.012)],
 'splash': [cut('fx/hw_splash.ogg', 0, 1.2), cut('fx/hw_splash.ogg', 2.6, 1.2)], 'whoosh': [cut('fx/gg_knife.ogg'), cut('fx/gg_knife-2.ogg')], 'pop': [cut(f'eng/bf{i}.mp3') for i in (1, 2, 3, 4)], 'hiss': [cut('fx/n2o1.mp3'), cut('fx/n2o2.mp3')], 'bell': [cut('fx/gs_doorbell-1.mp3')], 'ring': [cut('fx/gs_phone_ring-1.mp3', 0, 1.25)], 'tone': [cut('fx/gs_phone_ring-2.mp3', 0, 2)], 'shutter': [cut('fx/ui_switch_002.mp3', rate=1.3)], 'radio': [cut('amb/tuning-radio.mp3', a, .38, low=300) for a in (6, 21, 40)],
 'ding': [cut('fx/gs_bicycle_bell-1.mp3')], 'ok': [cut('fx/ui_confirmation_001.mp3')], 'no': [cut('fx/ui_error_004.mp3')],
 'st0': [cut('fx/hw_step_concrete.ogg', i * .4, .38) for i in range(6)], 'st2': [cut('fx/hw_step_grass.ogg', i * .5, .32) for i in range(6)], 'st3': [cut('fx/hw_step_wood.ogg', i * .4, .38) for i in range(8)] }
# the horn: its attack, then a steady part whose two ends match, repeated by the player
def horn(a=.059, n=.083):
    x = hp(load('raw_horn.mp3'), 120); x = x[np.where(np.abs(x) > .02)[0][0]:]; W = int(.022 * SR); c = lambda s, k: np.dot(x[s:s + W], x[s + k:s + k + W]) / np.linalg.norm(x[s:s + W]) / np.linalg.norm(x[s + k:s + k + W]); r, s, k = max((c(s, k), s, k) for s in range(int(.045 * SR), int(.09 * SR), 220) for k in range(int(.07 * SR), int(.1 * SR), 2)); w = np.linspace(0, 1, W); y = x[:s + k + W].copy(); y[s + k:] = x[s + k:s + k + W] * (1 - w) + x[s:s + W] * w; print('horn seam', round(r, 2)); y = np.concatenate([y, y[s + W:s + W + PAD]]); return y / np.abs(y).max() * .8, (s + W) / SR, k / SR
old = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', B + '/foley0.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); S0 = json.load(open(B + '/foley0.json'))
out, T, pos = [GAP], {}, len(GAP)
for n in dict.fromkeys(list(S0) + list(ONE)):
    T[n] = []
    for x in ONE[n] if n in ONE else [old[int(a * SR):int((a + d) * SR)] for a, d in S0[n]]: T[n].append([round(pos / SR, 4), round(len(x) / SR, 3)]); out += [x, np.zeros(2646)]; pos += len(x) + 2646
h, s, k = horn(); out += [h, GAP]; T['horn'] = [[round(pos / SR, 5), round(s, 5), round(k, 5)]]
save(GAME + '/assets/sfx/fx.mp3', out, 44100, '64k')
j = lambda o: json.dumps(o, separators=(',', ':'))
open(GAME + '/src/foley.js', 'w').write('// ساخته‌ی tools/build_sound.py: جای هر صدای ضبط‌شده (شروع، طول به ثانیه)؛ منبع‌ها در assets/sfx/CREDITS.md\nexport const FOLEY = ' + j(T) + ';\n// حلقه‌ی موتورها در engine.mp3: شروع، طول، دور ضبط × سیلندر\nexport const LOOPS = ' + j({n: TE[n] + [info[n]] for n in TE}) + ';\n// صداهای پیوسته‌ی شهر در city.mp3\nexport const BEDS = ' + j(TB) + ';\n')
