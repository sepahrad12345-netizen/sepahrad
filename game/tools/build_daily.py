#!/usr/bin/env python3
"""Everyday-life recordings (CC0) in one sprite: assets/sfx/daily.mp3 and src/foley3.js.
Usage: python3 build_daily.py <ESC-50/audio (CC0 clips only)> <open-game-sfx-index/audio> <out.mp3> <out.js>"""
import json, subprocess, sys
import numpy as np
E, A, OUT, JS = sys.argv[1:5]; SR = 44100
F, V, B, W, K = 'oga-rubberduck-100-foley/', 'oga-rubberduck-foley-100-v2/sfx100v2_', 'oga-rubberduck-breaking-75/', 'oga-rubberduck-metal-wood-100/', 'rpg-audio/'
c = lambda n, t0, t1, g=1, r=1, at=0, lo=0, hi=60: ('@' + n + '.wav', g, r, at, lo, hi, t0, t1)
clk = lambda k, g, r, at: c('3-155556-A-31', *[(.04, .13), (.17, .37)][k], g, r, at, 0, 250)
S = {
 # قورت دادن، نفس بعد از نوشیدن، هورت کشیدن چای، جویدن، گاز زدن
 'gu': [[c('3-145387-A-29', 1.64, 1.93)], [c('3-145387-A-29', 2.98, 3.22)], [c('3-145387-A-29', 4.34, 4.56)], [c('1-87565-A-29', 1.34, 1.72)], [c('1-87565-A-29', 2.74, 3.08)], [c('5-243635-A-29', 1.38, 1.7)]],
 'ah': [[c('4-194808-A-29', .5, 1.62, 1, 1, 0, 6500)], [c('1-37226-A-29', 1.5, 2.42, 1, .92, 0, 6500)]],
 'sl': [[c('4-204202-A-29', .1, .56)], [c('5-207836-B-29', 1.15, 2.0, 1, 1, 0, 0, 250)]],
 'cw': [[c('3-169907-A-29', .05, 1.15, 1, 1, 0, 0, 160)], [c('3-169907-A-29', 3.52, 4.6, 1, 1, 0, 0, 160)], [c('5-207836-A-29', 1.26, 2.3, 1, 1, 0, 0, 260)], [c('5-204114-A-29', 1.8, 2.8, 1, 1, 0, 0, 260)]],
 'bi': [[(B + 'bfh1_wood_breaking_01.ogg', .45, 1.5, 0, 0, 900), c('5-207836-C-29', 4.18, 4.46, .8, 1, .02, 0, 250)], [(B + 'bfh1_wood_breaking_02.ogg', .4, 1.6, 0, 0, 900), c('5-207836-A-29', 1.27, 1.7, .8, 1, .02, 0, 250)]],
 'br': [[c('5-207836-C-29', 4.18, 4.5, 1, .95, 0, 0, 250)], [c('5-207836-A-29', 2.98, 3.35, 1, 1, 0, 0, 260)], [c('5-204114-A-29', 1.88, 2.3, 1, 1, 0, 0, 250)]],
 # باز کردن قوطی، در بطری، استکان روی نعلبکی
 'cn': [[c('2-144031-A-34', .2, .78, 1, 1, 0, 0, 200)], [c('4-179836-A-34', 1.27, 1.75, 1, 1, 0, 0, 200)]],
 'cp': [[clk(0, .7, 1.35, 0), clk(0, .5, 1.5, .045), clk(0, .8, 1.25, .1), clk(0, .5, 1.6, .15), (F + 'paper_04.ogg', .3, 1.7, .02, 0, 2200)]],
 'cg': [[(F + 'dishes_02.ogg', 1, 1.1, 0, 0, 500)], [(F + 'dishes_03.ogg', 1, 1.1, 0, 0, 500)]],
 # شاتر گوشی، نوشتن با خودکار، کندن برگه، گرفتن کاغذ
 'sh': [[clk(0, 1, 1.15, 0), clk(1, .9, 1.25, .085), (F + 'switch_01.ogg', .35, 1.5, .03, 0, 900)]],
 'wr': [[(F + 'paper_01.ogg', 1, 1.15, 0, 0, 2600, 0.08, 0.2), (F + 'paper_01.ogg', 0.8, 1.3, 0.15, 0, 2600, 0.2, 0.33), (F + 'paper_01.ogg', 0.9, 1.2, 0.3, 0, 2600, 0.32, 0.47), (F + 'paper_01.ogg', 0.7, 1.35, 0.46, 0, 2600, 0.1, 0.24), (F + 'paper_01.ogg', 1, 1.1, 0.62, 0, 2600, 0.3, 0.45), (F + 'paper_01.ogg', 0.8, 1.3, 0.8, 0, 2600, 0.18, 0.3)], [(F + 'paper_01.ogg', 1, 1.25, 0, 0, 2600, 0.28, 0.42), (F + 'paper_01.ogg', 0.8, 1.15, 0.14, 0, 2600, 0.08, 0.2), (F + 'paper_01.ogg', 0.9, 1.3, 0.28, 0, 2600, 0.19, 0.33), (F + 'paper_01.ogg', 1, 1.1, 0.45, 0, 2600, 0.33, 0.47), (F + 'paper_01.ogg', 0.7, 1.3, 0.63, 0, 2600, 0.1, 0.22), (F + 'paper_01.ogg', 0.9, 1.2, 0.76, 0, 2600, 0.24, 0.4)]],
 'tr': [[(F + 'paper_03.ogg', 1, 1.15, 0, 0, 900)]], 'pp': [[(F + 'paper_02.ogg', 1, 1.1, 0, 0, 300)], [(F + 'paper_04.ogg', 1, 1, 0, 0, 300)]],
 # دستبند: تق‌تق دندانه و قفل
 'hc': [[*[clk(0, .55, 1.5, .034 * i) for i in range(9)], (W + 'lock_open_01.ogg', .8, 1.25, .31, 0, 500)], [*[clk(0, .55, 1.6, .03 * i) for i in range(7)], (W + 'lock_open_01.ogg', .8, 1.35, .22, 0, 500)]],
 # آژیر آمبولانس (کشیده و تند)، بند برانکارد، چرخ برانکارد
 'si': [[c('2-70936-A-42', .02, 4.98, 1, 1, 0, 0, 200)]], 'sy': [[c('2-70939-A-42', .34, 2.72, 1, 1, 0, 0, 200)]],
 'vb': [[(F + 'paper_04.ogg', 1, 1.6, 0, 0, 1500)]],
 # نفس‌نفس بعد از دویدن، نفس درد، سرفه
 'pa': [[c('1-30709-A-23', .02, 1.35, 1, 1, 0, 6000)], [c('1-30709-A-23', 1.78, 3.1, 1, 1, 0, 6000)], [c('1-30709-A-23', 3.36, 4.7, 1, 1, 0, 6000)]],
 'pf': [[c('3-108160-A-23', 1.02, 1.62, 1, 1, 0, 0, 250)], [c('3-108160-A-23', 2.2, 2.98, 1, 1, 0, 0, 250)], [c('3-108160-A-23', 3.5, 4.0, 1, 1, 0, 0, 250)]],
 'co': [[c('4-155650-A-24', .18, .78)], [c('4-155650-A-24', .84, 1.3)]],
 # درها: زبانه، جیرجیر، بسته شدن چوبی و شیشه‌ای، زنگوله‌ی در مغازه، کشویی، آسانسور
 'dl': [[(W + 'door_open_01.ogg', 1, 1.05, 0, 0, 0)], [(F + 'door_open.ogg', .8, .9, 0, 0, 0)]], 'dk': [[c('1-51805-A-33', .92, 1.95, 1, .9, 0, 5200, 140)], [c('1-51805-B-33', .42, 1.4, 1, .85, 0, 5200, 140)], [c('1-51805-D-33', .06, 1.12, 1, .88, 0, 5200, 140)]],
 'dt': [[c('2-118625-A-30', .0, .74), (F + 'door_close_03.ogg', .55, 1, .02, 0, 0)], [(F + 'door_close_04.ogg', 1, .95, 0, 0, 0), (W + 'lock_open_01.ogg', .4, .9, .05, 0, 300)]], 'dg': [[(F + 'door_close_01.ogg', 1, 1, 0, 0, 0)], [(F + 'door_close_02.ogg', 1, 1.05, 0, 0, 0)]], 'do': [[(F + 'door_open.ogg', 1, 1.15, 0, 0, 0)]],
 'db': [[(F + 'bell_03.ogg', .9, 1, 0, 0, 900)], [(F + 'bell_03.ogg', .9, 1.1, 0, 0, 900)]], 'ds': [[(F + 'door_02.ogg', 1, 1.9, 0, 2600, 120)]], 'ed': [[(F + 'bell_01.ogg', 1, .62, 0, 6000, 300)]], 'eb': [[(F + 'switch_01.ogg', 1, 1.1, 0, 0, 200)]],
 'kn': [[c('4-155650-A-24', .18, .2, .01)]],
}
del S['kn']
def load(L):
    f = L[0]; t0, t1 = L[6:8] if len(L) > 7 else (0, 0); p = E + '/' + f[1:] if f[0] == '@' else A + '/' + f
    d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
    if t1: d = d[int(t0 * SR):int(t1 * SR)]; k = min(len(d) // 4, int(.09 * SR)); d[-k:] *= np.linspace(1, 0, k) ** 2; d[:200] *= np.linspace(0, 1, 200); return d / np.abs(d).max()
    e = np.abs(d); a = np.where(e > e.max() * .04)[0]; return d[max(0, a[0] - 60):a[-1] + 400] / e.max()
def filt(x, lo, hi):
    if not lo and not hi: return x
    n = len(x) + 1024; X = np.fft.rfft(x, n); q = np.fft.rfftfreq(n, 1 / SR); g = np.ones_like(q)
    if lo: g /= np.sqrt(1 + (q / lo) ** 6)
    if hi: g *= 1 / np.sqrt(1 + (hi / np.maximum(q, 1)) ** 6)
    return np.fft.irfft(X * g, n)[:len(x)]
out, T, pos = [np.zeros(2205)], {}, 2205
for n, vs in S.items():
    T[n] = []
    for Ls in vs:
        m = np.zeros(SR * 7); end = 0
        for L in Ls:
            f, g, r, at, lo, hi = L[:6]; x = load(L); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x); x = filt(x, lo, hi); x = x / np.abs(x).max() * g; a = int(at * SR); m[a:a + len(x)] += x; end = max(end, a + len(x))
        m = m[:end]; m = np.tanh(m / np.abs(m).max() * 1.15); m = m / np.abs(m).max() * .9; k = min(700, end // 4); m[-k:] *= np.linspace(1, 0, k); T[n].append([round(pos / SR, 4), round(end / SR, 3)]); out += [m, np.zeros(2646)]; pos += end + 2646
raw = np.concatenate(out).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', OUT], input=raw, check=True)
open(JS, 'w').write('// زندگی روزمره: جای هر صدا در assets/sfx/daily.mp3 (ساخت: tools/build_daily.py)\nexport const FOLEY3 = ' + json.dumps(T, separators=(',', ':')) + ';\n'); print(round(pos / SR, 1), 's')
