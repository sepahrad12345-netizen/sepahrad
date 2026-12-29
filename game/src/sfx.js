import { FOLEY, BEDS } from './foley.js'; import { FOLEY2 } from './foley2.js'; import { FOLEY3 } from './foley3.js';
// صداهای بازی: همه ضبط واقعی‌اند (assets/sfx، منبع‌ها در CREDITS.md)؛ fx تک‌صداها، city صداهای پیوسته‌ی شهر، engine حلقه‌ی موتورها
export function makeSfx(getAc, on) {
  let out, amb, hn, fl; const ac = () => { const a = on() && getAc(); return a && a.state === 'running' ? a : null; };
  const bus = a => { if (out?.context === a) return out; const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out = a.createGain(); out.gain.value = .68; out.connect(c).connect(a.destination); return out; };
  // هر فایل یک بار خوانده می‌شود؛ اگر نت قطع بود چند ثانیه بعد دوباره
  const F = {}, bank = n => { const a = getAc(); if (!a) return Promise.reject(0); const q = F[n] ||= {}; return q.p ||= fetch(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => a.decodeAudioData(b)).then(b => q.b = b).catch(e => { setTimeout(() => { q.p = null; }, 6000); throw e; }); }, have = n => { if (F[n]?.b) return F[n].b; bank(n).catch(() => { }); return null; };
  // تا بسته‌ی دعوا برسد، صدای نزدیکش از بسته‌ی اصلی
  const OLD = { pz: 'punch', px: 'punch', kk: 'punch', bk: 'block', bf: 'fall', sw: 'whoosh', g1: 'shot', g2: 'shot', gd: 'dry' };
  const V = { gu: .5, ah: .42, sl: .55, cw: .45, bi: .6, br: .5, cn: .8, cp: .5, cg: .45, sh: .9, wr: .5, tr: .6, pp: .4, hc: .8, si: .5, sy: .45, vb: .5, pa: .4, pf: .34, co: .5, pz: .8, px: 1.05, kk: 1.05, bk: .8, bf: .9, uh: .5, ef: .34, uf: .42, sw: .4, g1: 1.6, g2: .8, gr: .6, go: .6, gi: .7, gl: .7, gs: .45, gc: .45, gd: .6, cs: .3, is: .7, im: .8, id: .7, ib: .9, st0: .42, st2: .4, st3: .42, metal: .95, crashbig: 1.1, glass: .7, open: .55, close: .65, carstart: .6, crank: .6, shot: 1.5, thunder: .9, splash: .7, whoosh: .5, pop: .8, bell: .5, ring: .55, tone: .3, dry: .6 }, was = {};
  const api = {
    duck(v) { if (out && out.dk !== v) { out.dk = v; out.gain.setTargetAtTime(.68 * v, out.context.currentTime, .12); } },
    bank, warm() { if (ac()) { have('fx'); have('city'); if (F.city?.b) have('fight'); if (F.fight?.b) have('daily'); } },
    play(n, vol = 1, delay = 0) {
      const a = ac(), L = FOLEY2[n] || FOLEY3[n] || FOLEY[n]; if (!a || !L || vol < .02) return; bus(a); const wav = have(FOLEY2[n] ? 'fight' : FOLEY3[n] ? 'daily' : 'fx'); if (!wav) return OLD[n] ? api.play(OLD[n], vol, delay) : undefined; let i = Math.random() * L.length | 0; if (L.length > 1 && i === was[n]) i = (i + 1) % L.length; was[n] = i;
      const [t0, len] = L[i], s = a.createBufferSource(), g = a.createGain(), t = a.currentTime + delay, r = /^(ring|tone|bell|ok|no|g1|g2)$/.test(n) ? 1 : .94 + Math.random() * .12; s.buffer = wav; s.playbackRate.value = r; g.gain.setValueAtTime(vol * (V[n] || .75), t); g.gain.setTargetAtTime(0, t + len / r * .96, .012); s.connect(g).connect(out); s.start(t, t0, len + .04); return { stop: (f = .05) => { try { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, f); s.stop(n + f * 6); } catch { /* تمام شده بود */ } } };
    },
    at(n, d, vol = 1) { api.play(n, vol / (1 + d * d * (n === 'g1' || n === 'g2' ? .0035 : .02))); },
    // قدم: جنس زمین ۰ آسفالت، ۱ پیاده‌رو، ۲ چمن و خاک، ۳ داخل
    step(run, kind = 0, vol = 1) { api.play(kind === 2 ? 'st2' : kind === 3 ? 'st3' : 'st0', vol * (run ? 1 : .55) * (.85 + Math.random() * .3)); },
    // بوق ضبط‌شده تا وقتی دست روی دکمه است می‌ماند؛ بوق‌های دیگر همان ضبط با زیر و بمی و چیدمان دیگر
    horn(k) {
      if (!k) { if (hn) { const t = hn.a.currentTime; hn.g.gain.cancelScheduledValues(t); hn.g.gain.setTargetAtTime(0, t, .018); hn.L.forEach(s => s.stop(t + .15)); hn = null; } return; } const a = ac(); if (!a || hn) return; if (k === 'bell') { api.play('ding', .8); return; } bus(a); const wav = have('fx'); if (!wav) return;
      const [t0, l0, l1] = FOLEY.horn[0], g = a.createGain(), t = a.currentTime, L = [], one = (r, vol = 1, d = 0, len = 0) => { const s = a.createBufferSource(), e = a.createGain(); s.buffer = wav; s.loop = true; s.loopStart = t0 + l0; s.loopEnd = t0 + l0 + l1; s.playbackRate.value = r; e.gain.setValueAtTime(vol, t + d); if (len) e.gain.setTargetAtTime(0, t + d + len, .012); s.connect(e).connect(g); s.start(t + d, t0); L.push(s); return s; }; g.gain.value = .3; g.connect(out);
      if (k === 1) [1, 1.26, 1.5].forEach(r => one(r, .6)); else if (k === 2) [.42, .53].forEach(r => one(r, 1)); else if (k === 3) [[1, 0, .13], [1.26, .17, .13], [1.5, .34, .13], [2, .51, .4]].forEach(([r, d, l]) => one(r, .8, d, l)); else if (k === 4) { const s = one(1.7, .8), o = a.createOscillator(), m = a.createGain(); o.frequency.value = 7; m.gain.value = .3; o.connect(m).connect(s.playbackRate); o.start(); L.push(o); } else one(k === 'moto' ? 1.22 : k === 'truck' ? .72 : 1, k === 'moto' ? .8 : 1); hn = { a, g, L };
    },
    horning: () => !!hn,
    // صدای پیوسته‌ی شهر: خیابان، باد، برگ، دریا، فواره، باران، صدای لاستیک
    city(o) {
      const a = ac(); if (!a) return; const b = bus(a), t = a.currentTime; if (!amb || amb.a !== a) { const wav = have('city'); if (!wav) return; const mk = (n, rate = 1, cut = 14000) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(), [t0, d] = BEDS[n]; s.buffer = wav; s.loop = true; s.loopStart = t0; s.loopEnd = t0 + d; s.playbackRate.value = rate; k.type = 'lowpass'; k.frequency.value = cut; g.gain.value = 0; s.connect(k).connect(g).connect(b); s.start(0, t0 + Math.random() * d); return { g: g.gain, f: k.frequency, r: s.playbackRate }; }; amb = { a, city: mk('city'), wind: mk('wind'), leaf: mk('leaf'), sea: mk('sea'), fall: mk('fall'), rain: mk('rain'), pour: mk('pour'), roof: mk('roof'), room: mk('room'), tyre: mk('city', 1.3, 900), chain: mk('chain') }; }
      const S = (p, x, k = .5) => p.setTargetAtTime(x, t, k), M = amb, w = o.rain || 0, shut = o.inside || o.closed, m = o.inside ? .22 : o.closed ? .4 : 1;
      S(M.city.g, (.07 + .5 * o.town) * (o.night ? .5 : 1) * m); S(M.city.f, shut ? 900 : 14000, .3); S(M.wind.g, (.08 + .12 * (1 - o.town) + Math.min(1.1, o.speed * .032)) * (o.inside ? 0 : o.closed ? .28 : 1), .25); S(M.wind.f, o.closed ? 700 : 14000, .3); S(M.leaf.g, shut ? 0 : Math.min(1, (o.tree || 0) / 6) * (.2 + .12 * Math.sin(t * .53) * Math.sin(t * .21 + 1)));
      S(M.sea.g, (o.sea || 0) * .9 * m); S(M.fall.g, 1.1 * Math.max(0, 1 - (o.fountain ?? 99) / 46) ** 2 * m, .4); S(M.room.g, o.inside ? .3 : 0); S(M.rain.g, Math.min(1, w * 2.2) * .5 * m * (1 - w * .6)); S(M.pour.g, w * w * .85 * m); S(M.rain.f, shut ? 1100 : 14000, .3); S(M.pour.f, shut ? 800 : 14000, .3); S(M.roof.g, o.closed ? w * .8 : 0, .3);
      S(M.tyre.g, o.drive && !o.pedal ? Math.min(.75, o.speed * .022) * (o.closed ? .8 : .5) : 0, .12); S(M.tyre.f, o.dirt ? 480 : 520 + o.speed * 16 + w * 1500, .2); S(M.tyre.r, 1.05 + Math.min(.6, o.speed * .014), .2); S(M.chain.g, o.pedal > .6 ? Math.min(.5, .12 + o.pedal * .05) : 0, .15); S(M.chain.r, .75 + Math.min(.7, (o.pedal || 0) * .07), .2);
    },
    // جریان بنزین: موتور پمپ و صدای مایع
    flow(k) { if (!k) { if (fl) { const t = fl.a.currentTime; fl.g.gain.setTargetAtTime(0, t, .06); fl.L.forEach(s => s.stop(t + .4)); fl = null; } return; } const a = ac(); if (!a || fl) return; const b = bus(a), t = a.currentTime, wav = have('city'), g = a.createGain(), L = []; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, .12); g.connect(b); if (wav) { const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(), [t0, d] = BEDS.pour || BEDS.rain; s.buffer = wav; s.loop = true; s.loopStart = t0; s.loopEnd = t0 + d; s.playbackRate.value = .62; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .8; v.gain.value = .5; s.connect(f).connect(v).connect(g); s.start(t, t0); L.push(s); } for (const [q, v0] of [[49, .05], [98, .035], [147, .012]]) { const o = a.createOscillator(), v = a.createGain(); o.type = 'triangle'; o.frequency.value = q; v.gain.value = v0; o.connect(v).connect(g); o.start(t); L.push(o); } fl = { a, g, L }; },
    // ترمز و سُر خوردن عمداً بی‌صداست
    skid() {}
  };
  return api;
}
