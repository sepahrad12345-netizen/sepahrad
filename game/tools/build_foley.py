#!/usr/bin/env python3
"""Packs recorded CC0 sounds into one sprite (assets/sfx/foley.mp3) and writes src/foley.js with the cut points.
Usage: python3 build_foley.py <open-game-sfx-index/audio> <outatime-88/src/sfx/audio> <out.mp3> <out.js>"""
import json, subprocess, sys
import numpy as np
A, B, OUT, JS = sys.argv[1:5]; SR = 44100
F, V, I, K, W = 'oga-rubberduck-100-foley/', 'oga-rubberduck-foley-100-v2/sfx100v2_', 'impact-sounds/', 'rpg-audio/', 'oga-rubberduck-metal-wood-100/'
# name: [variants]; variant = layers (file, gain, rate, start s, lowpass Hz)
S = {
 'boxput': [[(F+'paper_02', .5, .8, 0, 3200), (K+'bookPlace1', 1, .72, .06, 2600)], [(F+'paper_01', .4, .75, 0, 3000), (K+'bookPlace3', 1, .7, .05, 2400)]],
 'boxpick': [[(F+'paper_01', .7, .82, 0, 4200), (K+'cloth2', .6, 1, .1, 0)], [(F+'paper_02', .8, .9, 0, 4200), (K+'cloth4', .5, 1, .12, 0)]],
 'carton': [[(K+'dropLeather', 1, .85, 0, 0), (I+'impactSoft_medium_001', .8, .9, .1, 0)], [(K+'dropLeather', .9, .78, 0, 0), (I+'impactSoft_medium_003', .9, .85, .1, 0)]],
 'bag': [[(K+'cloth3', 1, .9, 0, 0), (F+'paper_03', .18, .8, .05, 5000)], [(K+'cloth1', 1, .95, 0, 0), (F+'paper_04', .16, .8, .08, 5000)]],
 'doc': [[(K+'bookFlip2', .8, .95, 0, 7000)], [(K+'bookFlip3', .8, .9, 0, 7000)], [(F+'paper_02', .8, 1.1, 0, 5200)]],
 'docput': [[(K+'bookFlip3', .4, 1, 0, 6500), (K+'bookPlace2', 1, 1, .12, 0)]],
 'kit': [[(K+'handleSmallLeather', 1, .9, 0, 0), (K+'metalLatch', .3, 1, .1, 0)], [(K+'cloth4', 1, 1, 0, 0), (K+'handleSmallLeather2', .6, 1, .12, 0)]],
 'open': [[(K+'metalLatch', .6, .75, 0, 6000), (F+'slam_04', .35, .9, .03, 0), (K+'doorOpen_2', .22, 1.1, .08, 1800)]],
 'close': [[(V+'door_03', 1, .92, 0, 0), (F+'slam_06', .6, .9, .005, 0), (K+'metalLatch', .16, .8, .02, 5000)]],
 'house': [[(K+'doorOpen_1', 1, 1, 0, 0)], [(K+'doorOpen_2', 1, 1, 0, 0)]], 'housec': [[(K+'doorClose_4', 1, 1, 0, 0)]],
 'gate': [[(K+'doorClose_3', 1, .85, 0, 0), (I+'impactMetal_medium_001', .5, .8, .04, 0)]],
 'clank': [[(F+'tools_02', .9, 1, 0, 0)], [(F+'tools_04', .9, .9, 0, 0)], [(F+'tools_01', .9, .9, 0, 0)]],
 'pickhit': [[(I+'impactMining_000', 1, 1, 0, 0)], [(I+'impactMining_002', 1, 1, 0, 0)], [(I+'impactMining_004', 1, 1, 0, 0)]],
 'wood': [[(I+'impactPlank_medium_000', 1, 1, 0, 0)], [(I+'impactPlank_medium_002', 1, 1, 0, 0)], [(W+'wood_hit_02', 1, 1, 0, 0)]],
 'punch': [[(I+'impactPunch_medium_000', 1, 1, 0, 0)], [(I+'impactPunch_medium_002', 1, 1, 0, 0)], [(I+'impactPunch_heavy_001', 1, 1, 0, 0)]],
 'block': [[(I+'impactSoft_heavy_000', 1, 1.1, 0, 0)]], 'fall': [[(I+'impactSoft_heavy_002', 1, .8, 0, 0), (K+'cloth1', .6, .9, .05, 0)]],
 'glass': [[(I+'impactGlass_heavy_000', 1, 1, 0, 0), (F+'glass_05', .5, 1, .03, 0)], [(I+'impactGlass_heavy_003', 1, 1, 0, 0), (F+'glass_03', .5, 1, .04, 0)]],
 'metal': [[(I+'impactMetal_heavy_000', 1, .75, 0, 0), (I+'impactPlate_heavy_001', .8, .8, .01, 0), (I+'impactTin_medium_001', .3, .9, .05, 0)], [(I+'impactMetal_heavy_003', 1, .72, 0, 0), (I+'impactPlate_heavy_003', .8, .8, .01, 0)]],
 'scrape': [[(F+'metal_05', .8, .8, 0, 5000)]], 'stand': [[(K+'metalLatch', .7, .7, 0, 0), (F+'spring_01', .1, 1, .02, 3000), (K+'metalClick', .3, .8, .05, 0)]],
 'lever': [[(F+'spring_03', .12, .8, 0, 2600), (K+'metalClick', .5, .6, .02, 4000), (I+'impactMetal_light_001', .22, .7, .2, 3500)]],
 'gear': [[(I+'impactMetal_light_000', .8, .75, 0, 3800), (F+'switch_02', .6, .8, 0, 0)]], 'key': [[(F+'key_open_01', .8, 1, 0, 0)]],
 'coins': [[(K+'handleCoins2', 1, 1, 0, 0)]], 'cloth': [[(K+'cloth2', 1, 1, 0, 0)]],
 'carstart': [[('@start.mp3', 1, 1, 0, 0)]], 'horn': [[('@horn.mp3', 1, 1, 0, 0)]],
 'st0': [[(I+f'footstep_concrete_00{i}', 1, .95, 0, 0)] for i in range(5)], 'st2': [[(I+f'footstep_grass_00{i}', 1, 1, 0, 0)] for i in range(5)], 'st3': [[(I+f'footstep_wood_00{i}', 1, .95, 0, 5000)] for i in range(5)],
}
def load(f):
    p = B + '/' + f[1:] if f[0] == '@' else A + '/' + f + '.ogg'
    d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
    e = np.abs(d); a = np.where(e > e.max() * .03)[0]; return d[max(0, a[0] - 60):a[-1] + 400] / e.max()
def lp(x, f):
    X = np.fft.rfft(x, len(x) + 512); q = np.fft.rfftfreq(len(x) + 512, 1 / SR) / f; return np.fft.irfft(X / np.sqrt(1 + q ** 6), len(x) + 512)[:len(x)]
out, T, pos = [np.zeros(2205)], {}, 2205
for n, vs in S.items():
    T[n] = []
    for L in vs:
        m = np.zeros(SR * 4); end = 0
        for f, g, r, at, cut in L:
            x = load(f); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x); x = lp(x, cut) if cut else x; x = x / np.abs(x).max() * g; a = int(at * SR); m[a:a + len(x)] += x; end = max(end, a + len(x))
        m = m[:end]; m = m / np.abs(m).max() * .89; k = min(600, end // 4); m[-k:] *= np.linspace(1, 0, k); T[n].append([round(pos / SR, 4), round(end / SR, 3)]); out += [m, np.zeros(2646)]; pos += end + 2646
raw = np.concatenate(out).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', OUT], input=raw, check=True)
open(JS, 'w').write('// ساخته‌ی tools/build_foley.py: جای هر صدای ضبط‌شده در assets/sfx/foley.mp3 (شروع، طول به ثانیه)\nexport const FOLEY = ' + json.dumps(T, separators=(',', ':')) + ';\n'); print(pos / SR, 's', len(T))
