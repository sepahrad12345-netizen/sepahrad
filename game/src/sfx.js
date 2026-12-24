// صداهای ساخته‌شده در خود بازی: در، قدم، زنگ، تصادف، شیشه، لاستیک و صدای شهر (بدون فایل)
export function makeSfx(getAc, on) {
  let N, brown, out, amb; const ac = () => { const a = on() && getAc(); return a && a.state === 'running' ? a : null; };
  const bus = a => { if (out?.context === a) return out; const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out = a.createGain(); out.gain.value = .9; out.connect(c).connect(a.destination); const n = a.sampleRate * 2; N = a.createBuffer(1, n, a.sampleRate); const d = N.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; brown = a.createBuffer(1, n * 2, a.sampleRate); const b = brown.getChannelData(0); let l = 0; for (let i = 0; i < n * 2; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.5; } for (let i = 0; i < 4000; i++) { const k = i / 4000; b[i] = b[i] * k + b[n * 2 - 4000 + i] * (1 - k); } return out; };
  // تکه‌ی نویز: فیلتر، بسامد، زمان، بلندی
  const nz = (a, t, type, f, q, len, vol, f1, at = .003, to = null) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(); s.buffer = N; s.loop = true; s.loopStart = 0; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (f1) k.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(k).connect(g).connect(to || bus(a)); s.start(t, Math.random() * 1.9); s.stop(t + len + .02); };
  const tn = (a, t, w, f, len, vol, f1, at = .003, to = null) => { const o = a.createOscillator(), g = a.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(to || bus(a)); o.start(t); o.stop(t + len + .02); };
  const P = {
    open(a, t, v) { nz(a, t, 'bandpass', 2600, 3, .035, .5 * v); tn(a, t, 'square', 180, .04, .06 * v, 120); nz(a, t + .06, 'bandpass', 900, 2, .06, .3 * v); nz(a, t + .1, 'lowpass', 500, .7, .4, .05 * v, 300, .1); },
    close(a, t, v) { nz(a, t, 'lowpass', 300, .8, .2, 1.1 * v, 90); tn(a, t, 'sine', 92, .2, .55 * v, 45); nz(a, t + .012, 'bandpass', 1900, 2, .05, .32 * v); nz(a, t + .05, 'bandpass', 3200, 4, .03, .12 * v); },
    house(a, t, v) { nz(a, t, 'bandpass', 1500, 4, .05, .4 * v); tn(a, t + .1, 'sawtooth', 210, .5, .012 * v, 330, .15); nz(a, t + .1, 'lowpass', 700, .6, .5, .05 * v, 400, .2); },
    gate(a, t, v) { nz(a, t, 'bandpass', 1300, 6, .12, .5 * v); tn(a, t, 'triangle', 620, .28, .12 * v, 540); tn(a, t, 'triangle', 1130, .2, .06 * v, 1010); nz(a, t, 'lowpass', 260, .7, .25, .7 * v, 90); },
    bell(a, t, v) { for (const [f, d] of [[784, 0], [622, .42]]) { tn(a, t + d, 'sine', f, 1, .2 * v, 0, .006); tn(a, t + d, 'sine', f * 2.01, .5, .05 * v); } },
    buzz(a, t, v) { for (let i = 0; i < 2; i++) { tn(a, t, i ? 'square' : 'sawtooth', 118 + i * 3, .65, .05 * v, 0, .01); } },
    paper(a, t, v) { for (let i = 0; i < 4; i++) nz(a, t + i * .05 + Math.random() * .02, 'highpass', 2400, .6, .07, .1 * v); },
    put(a, t, v) { nz(a, t, 'lowpass', 520, .8, .1, .45 * v, 150); P.paper(a, t + .02, v * .6); },
    whoosh(a, t, v) { nz(a, t, 'bandpass', 500, 1.2, .2, .22 * v, 1500, .08); },
    punch(a, t, v) { nz(a, t, 'lowpass', 900, .8, .1, .9 * v, 180); tn(a, t, 'sine', 130, .11, .6 * v, 55); nz(a, t, 'bandpass', 2200, 1.2, .03, .3 * v); },
    block(a, t, v) { nz(a, t, 'lowpass', 600, .8, .08, .5 * v, 160); tn(a, t, 'sine', 170, .07, .25 * v, 90); },
    fall(a, t, v) { nz(a, t, 'lowpass', 380, .7, .26, .8 * v, 90); tn(a, t, 'sine', 75, .2, .5 * v, 40); nz(a, t + .13, 'lowpass', 500, .7, .16, .35 * v, 140); },
    glass(a, t, v) { nz(a, t, 'highpass', 3200, .6, .16, .5 * v); for (let i = 0; i < 13; i++) { const d = Math.random() ** 1.6 * .65; tn(a, t + d, 'sine', 2600 + Math.random() * 5200, .05 + Math.random() * .1, .06 * v * (1 - d)); } },
    metal(a, t, v) { nz(a, t, 'lowpass', 1300, .7, .34, 1.2 * v, 160); tn(a, t, 'sine', 84, .26, .7 * v, 38); for (const f of [231, 377, 541, 823, 1290]) tn(a, t + Math.random() * .02, 'triangle', f * (.92 + Math.random() * .16), .16 + Math.random() * .3, .07 * v); nz(a, t + .04, 'bandpass', 2300, 1.5, .24, .22 * v, 900); },
    clank(a, t, v) { for (const d of [0, .13, .22]) { nz(a, t + d, 'bandpass', 1700, 2, .07, .3 * v * (1 - d * 2)); tn(a, t + d, 'triangle', 480 + Math.random() * 300, .13, .09 * v * (1 - d * 2)); } },
    scrape(a, t, v) { nz(a, t, 'bandpass', 2700, 3, .22, .16 * v, 1900, .04); },
    shot(a, t, v) { nz(a, t, 'highpass', 1400, .5, .035, 1.5 * v, 0, .0006); nz(a, t, 'lowpass', 2600, .7, .16, 2.1 * v, 170, .0008); tn(a, t, 'sine', 165, .13, 1.2 * v, 42, .001); nz(a, t + .035, 'bandpass', 900, .6, .5, .34 * v, 240, .01); nz(a, t + .14, 'lowpass', 520, .6, .9, .16 * v, 120, .05); nz(a, t + .05, 'bandpass', 3400, 5, .02, .12 * v); },
    tone(a, t, v) { tn(a, t, 'sine', 425, 1, .05 * v, 0, .02); },
    ring(a, t, v) { [[880, 0], [1175, .13], [1319, .26], [1760, .39], [1319, .62], [1175, .75], [1760, .88]].forEach(([f, d]) => { tn(a, t + d, 'triangle', f, .2, .13 * v, 0, .004); tn(a, t + d, 'sine', f * 2, .12, .035 * v, 0, .004); }); },
    kick(a, t, v) { nz(a, t, 'lowpass', 700, .8, .07, .35 * v, 200); nz(a, t + .05, 'bandpass', 2600, 3, .03, .14 * v); }
  };
  const api = {
    play(n, vol = 1, delay = 0) { const a = ac(); if (!a || vol < .02) return; bus(a); P[n](a, a.currentTime + delay, vol); },
    at(n, d, vol = 1) { api.play(n, vol / (1 + d * d * .02)); },
    // قدم: جنس زمین ۰ آسفالت، ۱ پیاده‌رو، ۲ چمن و خاک، ۳ داخل
    step(run, kind = 0, vol = 1) { const a = ac(); if (!a) return; bus(a); const t = a.currentTime, v = vol * (run ? .3 : .15) * (.85 + Math.random() * .3), r = .9 + Math.random() * .2; if (kind === 2) { nz(a, t, 'bandpass', 700 * r, .7, .13, v * .9, 380, .02); nz(a, t + .03, 'highpass', 2600, .5, .08, v * .25); return; } nz(a, t, 'lowpass', (kind === 1 ? 900 : kind === 3 ? 620 : 760) * r, .8, .07, v * 1.5, 200); nz(a, t + .004, 'bandpass', (kind === 1 ? 2900 : 2100) * r, 1.4, .03, v * .5); nz(a, t + (run ? .05 : .09), 'bandpass', 1300 * r, .8, .06, v * .4, 700, .015); },
    // صدای همیشگی شهر: همهمه‌ی خیابان، باد، پرنده، جیرجیرک، بازار، دریا
    city(o) {
      const a = ac(); if (!a) return; const b = bus(a), t = a.currentTime; if (!amb || amb.a !== a) { const mk = (type, f, q, rate = 1) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(); s.buffer = brown; s.loop = true; s.playbackRate.value = rate; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(b); s.start(0, Math.random() * 3); return { g: g.gain, f: k.frequency, s }; }; amb = { a, road: mk('lowpass', 240, .4), hiss: mk('bandpass', 900, .5, 1.4), wind: mk('bandpass', 420, .8, .8), crowd: mk('bandpass', 640, 1.1, 1.7), sea: mk('lowpass', 620, .4, .7), tyre: mk('bandpass', 1050, .6, 1.8), bird: 0, bug: 0, horn: 0, shout: 0 }; }
      const S = (p, x, k = .5) => p.setTargetAtTime(x, t, k), M = amb; S(M.road.g, (.05 + .16 * o.town) * (o.night ? .5 : 1) * (o.inside ? .3 : 1)); S(M.hiss.g, .035 * o.town * (o.inside ? .2 : 1)); S(M.wind.g, (.05 + .05 * (1 - o.town) + Math.min(.4, o.speed * .011)) * (o.closed ? .35 : 1), .25); S(M.wind.f, 330 + 130 * Math.sin(t * .4) + o.speed * 14, .3); S(M.crowd.g, (o.bazaar || 0) * (o.night ? .03 : .14)); S(M.sea.g, (o.sea || 0) * (.13 + .08 * Math.sin(t * .75))); S(M.tyre.g, o.drive ? Math.min(.17, o.speed * .0052) * (o.dirt ? 1.4 : 1) : 0, .12); S(M.tyre.f, o.dirt ? 420 : 900 + o.speed * 9, .2);
      if (t > M.bird && !o.inside) { M.bird = t + (o.green ? .7 : 3.2) + Math.random() * 5; if (!o.night) { const g = a.createGain(), p = a.createStereoPanner(); p.pan.value = Math.random() * 1.8 - .9; g.gain.value = .3 + .6 * (o.green || 0); g.connect(p).connect(b); const k = 2 + Math.random() * 4 | 0, f = 2500 + Math.random() * 2100; for (let i = 0; i < k; i++) tn(a, t + i * (.09 + Math.random() * .06), 'sine', f * (.9 + Math.random() * .25), .08, .035, f * (.8 + Math.random() * .55), .015, g); setTimeout(() => g.disconnect(), 2500); } else for (let i = 0; i < 6; i++) tn(a, t + i * .07, 'sine', 4300, .035, .012 * (o.green ? 1.6 : .7), 4200, .008); }
      if (t > M.horn && o.town > .5 && !o.inside) { M.horn = t + 9 + Math.random() * 22; if (!o.night || Math.random() < .3) { const f = 330 + Math.random() * 120, l = .12 + Math.random() * .3, n = Math.random() < .4 ? 2 : 1, k = a.createBiquadFilter(), p = a.createStereoPanner(); k.type = 'lowpass'; k.frequency.value = 900; p.pan.value = Math.random() * 1.6 - .8; k.connect(p).connect(b); for (let i = 0; i < n; i++) for (const m of [1, 1.26]) tn(a, t + i * (l + .1), 'square', f * m, l, .008, 0, .01, k); setTimeout(() => k.disconnect(), 2500); } }
    },
    // لاستیک: جیغ ترمز و سُر خوردن
    // جیغ واقعی یک نت بلند و لرزان است، نه خش‌خش؛ برای همین تقریباً همه‌اش نوسان‌ساز است و نویز فقط ته‌صدا
    skid(x, v) {
      const a = ac(); if (!a) return; const b = bus(a), t = a.currentTime; let k = api.sk;
      if (!k || k.a !== a) {
        const g = a.createGain(), hp = a.createBiquadFilter(), p1 = a.createBiquadFilter(), p2 = a.createBiquadFilter(), sh = a.createWaveShaper(), jit = a.createBufferSource(), jf = a.createBiquadFilter(), n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
        g.gain.value = 0; hp.type = 'highpass'; hp.frequency.value = 620; p1.type = 'peaking'; p1.frequency.value = 1150; p1.Q.value = 3; p1.gain.value = 9; p2.type = 'peaking'; p2.frequency.value = 2700; p2.Q.value = 2; p2.gain.value = 7;
        const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.2); sh.curve = cv;
        jit.buffer = N; jit.loop = true; jf.type = 'lowpass'; jf.frequency.value = 13; jit.connect(jf); // لرزش نامنظم زیر و بمی
        const os = [[1, .42, 'sawtooth'], [1.017, .34, 'sawtooth'], [1.262, .2, 'triangle'], [2.01, .16, 'sine']].map(([m, w, ty]) => { const o = a.createOscillator(), e = a.createGain(), j = a.createGain(); o.type = ty; o.m = m; o.frequency.value = 1000 * m; e.gain.value = w; j.gain.value = 900 * m; jf.connect(j).connect(o.frequency); o.connect(e).connect(sh); o.start(); return o; });
        n.buffer = N; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 2300; nf.Q.value = 1.5; ng.gain.value = .05; n.connect(nf).connect(ng).connect(g);
        sh.connect(hp).connect(p1).connect(p2).connect(g); g.connect(b); jit.start(); n.start(); k = api.sk = { a, g, os };
      }
      k.g.gain.setTargetAtTime(x > .02 ? .035 + x * .085 : 0, t, x > .02 ? .025 : .05); const f = 820 + Math.min(40, v) * 9 + x * 130; for (const o of k.os) o.frequency.setTargetAtTime(f * o.m, t, .09);
    }
  };
  return api;
}
