// صدای موتور از روی خود موتور: ترتیب انفجار سیلندرها، برگشت موج در لوله‌ی اگزوز، خفه‌کن و صدای مکانیکی.
// برای هر موتور چند حلقه در دورهای مختلف ساخته می‌شود و موقع راندن نرم در هم می‌روند.
import { clamp, damp } from './util.js';
// n: سیلندر، cy: طول چرخه به درجه، f: زاویه‌ی انفجارها، idle/red دور، L: طول اگزوز، fb: برگشت، w: پهنای ضربه (ms)، fm: طنین‌ها، lp: خفه‌کن، no: نفیر، me: مکانیکی، tr: تریم بلندی
const ev = (n, c = 720) => Array.from({ length: n }, (_, i) => i * c / n);
const PR = {
  s125: { f: [0], idle: 1400, red: 9200, L: .95, fb: .42, w: 2.6, fm: [[165, 1.6, 7], [430, 2, 5], [1250, 2, 3]], lp: 2300, no: .16, me: .16, tr: .9 },
  s200: { f: [0], idle: 1350, red: 9000, L: 1.05, fb: .45, w: 3, fm: [[125, 1.4, 8], [360, 1.8, 6], [1050, 2, 3]], lp: 2100, no: .16, me: .15, tr: 1 },
  s250: { f: [0], idle: 1700, red: 13000, L: .8, fb: .5, w: 2.4, fm: [[190, 1.3, 7], [620, 1.6, 6], [1900, 1.6, 5]], lp: 4200, no: .26, me: .12, tr: 1.05 },
  s450: { f: [0], idle: 1650, red: 11400, L: .95, fb: .52, w: 3.1, fm: [[115, 1.2, 9], [420, 1.4, 7], [1500, 1.5, 5]], lp: 3600, no: .28, me: .1, tr: 1.15 },
  t250: { f: [0], cy: 360, idle: 1900, red: 9400, L: .62, fb: .62, w: 1.7, fm: [[340, 1.8, 7], [780, 2.2, 8], [2300, 2, 6]], lp: 5200, no: .2, me: .2, tr: .95, j: .16 },
  cb: { f: ev(4), idle: 1050, red: 9000, L: 1.1, fb: .4, w: 2.1, fm: [[150, 1.2, 6], [480, 1.5, 4], [1400, 1.6, 3]], lp: 2900, no: .15, me: .09, tr: 1 },
  bk: { f: ev(4), idle: 1150, red: 10800, L: .95, fb: .46, w: 1.9, fm: [[180, 1.2, 6], [620, 1.4, 5], [1900, 1.5, 4]], lp: 3900, no: .17, me: .08, tr: 1.08 },
  nj: { f: ev(4), idle: 1250, red: 13800, L: .8, fb: .5, w: 1.6, fm: [[230, 1.2, 5], [850, 1.4, 6], [2600, 1.5, 6]], lp: 5600, no: .18, me: .08, tr: 1.05 },
  sc: { f: [0], idle: 1650, red: 8800, L: .7, fb: .34, w: 2.5, fm: [[150, 1.6, 6], [380, 2, 4]], lp: 1500, no: .12, me: .13, tr: .75, cvt: 1 },
  i4: { f: ev(4), g: [1, .62, .9, .58], idle: 820, red: 6300, L: 2.7, fb: .4, w: 4.4, fm: [[74, 1, 9], [165, 1.2, 7], [430, 1.4, 4]], lp: 1150, no: .12, me: .07, tr: .92, sub: .26, dr: 1.7 },
  i4s: { f: ev(4), g: [1, .55, .9, .5], idle: 850, red: 6900, L: 2.4, fb: .46, w: 3.8, fm: [[84, 1, 10], [210, 1.2, 8], [600, 1.4, 5]], lp: 1600, no: .14, me: .05, tr: 1, sub: .32, dr: 2.1, pop: 1 },
  i6: { f: ev(6), g: [1, .74, .95, .7, .98, .76], idle: 760, red: 7000, L: 2.6, fb: .46, w: 3.6, fm: [[84, 1, 11], [200, 1.2, 8], [560, 1.4, 5], [1500, 1.5, 2]], lp: 1900, no: .12, me: .03, tr: 1.05, sub: .42, dr: 2.4, pop: 1 },
  v6: { f: [0, 126, 240, 366, 480, 606], idle: 720, red: 6600, g: [1, .6, .92, .62, .96, .55], L: 2.6, fb: .44, w: 3.8, fm: [[78, 1, 10], [190, 1.2, 7], [520, 1.4, 4]], lp: 1500, no: .11, me: .04, tr: 1, sub: .34, dr: 2 },
  v8: { f: [0, 90, 180, 270, 360, 450, 540, 630], g: [1, .5, .92, .56, 1, .48, .95, .55], idle: 680, red: 6600, L: 2.6, fb: .52, w: 4.2, fm: [[62, 1, 12], [130, 1.1, 9], [300, 1.3, 5], [900, 1.4, 1]], lp: 1500, no: .13, me: .03, tr: 1.15, sub: .5, dr: 2.6, pop: 1 },
  v8r: { f: ev(8), g: [1, .62, .97, .66, 1, .6, .98, .68], idle: 850, red: 8200, L: 2.1, fb: .5, w: 2.9, fm: [[95, 1, 11], [230, 1.2, 8], [620, 1.4, 5], [1700, 1.5, 2]], lp: 2500, no: .14, me: .03, tr: 1.1, sub: .42, dr: 2.8, pop: 1 },
  v12: { f: ev(12), g: [1, .52, .94, .58, 1, .5, .97, .6, .93, .54, 1, .57], idle: 820, red: 8300, L: 2.4, fb: .54, w: 3.1, fm: [[78, .9, 13], [165, 1, 11], [390, 1.2, 8], [980, 1.4, 5], [2300, 1.6, 2]], lp: 2700, no: .15, me: .02, tr: 1.25, sub: .62, dr: 3.4, pop: 1 },
  dsl: { f: ev(4), idle: 700, red: 4200, L: 2.4, fb: .3, w: 4.2, fm: [[70, 1.3, 7], [160, 1.5, 5], [1150, 1.4, 2]], lp: 1100, no: .2, me: .34, tr: 1.05, sub: .4, dr: 1.8 }
};
const CAR = { pride: 'i4', lada: 'i4', cielo: 'i4', picanto: 'i4', peugeot405: 'i4', peugeot206: 'i4', peugeot207: 'i4', pars: 'i4', l90: 'i4', samand: 'i4', megane: 'i4', prius: 'i4', duster: 'i4', golf: 'i4s', e30: 'i4s', benz190: 'i4s', camry: 'v6', lexus: 'v6', a6: 'v6', tucson: 'i4', sportage: 'i4', q7: 'v6', x3: 'i4s', x5: 'v8', gclass: 'v8', cullinan: 'v12', e34: 'i6', e90: 'i4s', eclass: 'v6', gullwing: 'i6', challenger: 'v8', mustang: 'v8', supra: 'i6', r34: 'i6', amggt: 'v8', porsche911: 'i6', aventador: 'v12', cls500: 'v8', s500: 'v8', m3e92: 'v8r', hilux: 'dsl', titan: 'dsl', sprinter: 'dsl', bus: 'dsl', truck: 'dsl', garbage: 'dsl', firetruck: 'dsl', ambulance: 'dsl' };
export const profOf = c => c.moto ? c.mk?.snd || 's125' : CAR[c.id] || (c.group === 'work' ? 'dsl' : c.group === 'sport' ? 'v8' : 'i4');
// هر مدل اگزوز همان موتور است با لوله، خفه‌کن و نفیر دیگر
const EX = [null,
  { L: .9, lp: 1.7, fb: .06, no: 1.1, me: .8, tr: 1.15, dr: 1.7, sub: .12, f: 1.04, q: 1.2, pop: 1 },
  { L: .6, lp: 2.1, fb: .03, no: 1.5, me: .7, tr: 1.25, dr: 2, sub: .1, f: 1.22, q: 1.1, pop: 1 },
  { L: 1.2, lp: 1.25, fb: .07, no: 1, me: .7, tr: 1.15, dr: 1.9, sub: .3, f: .84, q: 1.3 },
  { L: 1.45, lp: 1.1, fb: .09, no: 1.15, me: .6, tr: 1.25, dr: 2.5, sub: .44, f: .7, q: 1.45, w: 1.25 },
  { L: .42, lp: 2.6, fb: -.1, no: 1.9, me: .6, tr: 1.4, dr: 2.9, sub: .2, f: .95, q: .9, pop: 1 }];
const get = id => { if (PR[id]) return PR[id]; const [b, i] = id.split('#'), p = PR[b] || PR.s125, e = EX[+i]; if (!e) return p; return PR[id] = { ...p, L: p.L * e.L, lp: p.lp * e.lp, fb: Math.min(.66, p.fb + e.fb), no: p.no * e.no, me: p.me * e.me, tr: p.tr * e.tr, dr: e.dr, sub: e.sub, w: p.w * (e.w || 1), pop: e.pop, fm: p.fm.map(([f, Q, g]) => [f * e.f, Q, g * e.q]) }; };
export const redOf = p => get(p).red, idleOf = p => get(p).idle;
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
// یک حلقه در دور مشخص؛ همه‌ی فیلترها دایره‌ای‌اند تا سر و ته حلقه بی‌صدا به هم برسد
function render(p, rpm, SR, seed) {
  const cyc = p.cy || 720, per = cyc / 6 / rpm * SR, M = Math.max(4, Math.round(.62 * SR / per)), n = Math.round(per * M), x = new Float32Array(n), R = rnd(seed), hi = (rpm - p.idle) / (p.red - p.idle), jit = (p.j || .08) * (1 - .65 * hi);
  const wid = Math.max(.35, p.w * (1 - .55 * hi)) * SR / 1000, len = Math.min(per * .9, wid * 7) | 0;
  for (let m = 0; m < M; m++) p.f.forEach((a, k) => { const t0 = (m + a / cyc) * per + (R() - .5) * per * .012 * (1 - hi), A = (p.g?.[k] || 1) * (1 + (R() - .5) * 2 * jit), at = wid * .16; for (let i = 0; i < len; i++) { const e = i < at ? i / at : Math.exp(-(i - at) / wid), neg = i > at ? .42 * Math.exp(-(i - at) / wid / 2.4) * Math.sin(Math.min(Math.PI, (i - at) / wid / 1.6)) : 0; x[((t0 | 0) + i) % n] += A * (e * (1 + (R() * 2 - 1) * p.no * 1.6) - neg - .1 * Math.exp(-i / wid / 3)); } });
  let mean = 0; for (const v of x) mean += v; mean /= n; for (let i = 0; i < n; i++) x[i] -= mean;
  // موج برگشتی لوله‌ی اگزوز
  const D = Math.max(2, Math.round(2 * p.L / 470 * SR)), y = new Float32Array(n); let l = 0; for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) { l += .5 * (y[(i - D % n + n) % n] - l); y[i] = x[i] - p.fb * l; }
  const bq = (type, f, Q, g) => { const w = 2 * Math.PI * Math.min(f, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / 2 / Q, A = 10 ** (g / 40); let b0, b1, b2, a0, a1, a2; if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } else { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let q = 0; q < 2; q++) { const src = q ? null : y.slice(); for (let i = 0; i < n; i++) { const v = (src || bq.s)[i], o = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = o; if (q) y[i] = o; } if (!q) bq.s = src; } };
  for (const [f, Q, g] of p.fm) bq('pk', f, Q, g); bq('lp', p.lp * (1 + .7 * hi), .75, 0);
  // تق‌تق سوپاپ و زنجیر، و نفیر گاز خروجی
  let r = 0; for (const v of y) r += v * v; r = Math.sqrt(r / n) || 1; let h = 0, l2 = 0; const tk = p.f.length * 2; for (let i = 0; i < n; i++) { const w = R() * 2 - 1, ph = (i / per * tk) % 1, tick = Math.exp(-ph * per / tk / (SR * .0011)); h = w - l2; l2 += .35 * (w - l2); y[i] = Math.tanh(y[i] / r * .62) + h * p.me * (.16 + tick * .75) * (1 - .4 * hi); }
  let e = 0; for (const v of y) e += v * v; e = .22 / Math.sqrt(e / n); for (let i = 0; i < n; i++) y[i] = clamp(y[i] * e, -1, 1); return y;
}
const CURVE = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2) / Math.tanh(2));
export function makeEngine(ac, out) {
  const bank = new Map(), bufs = id => { let b = bank.get(id); if (b) return b; const p = get(id), K = 6, r = i => p.idle * (p.red / p.idle) ** (i / (K - 1)); b = { p, rpm: Array.from({ length: K }, (_, i) => r(i)), buf: [] }; bank.set(id, b); if (bank.size > 7) bank.delete(bank.keys().next().value); const go = i => { if (i >= K) return; const d = render(p, b.rpm[i], 32000, 7 + i * 131), q = ac.createBuffer(1, d.length, 32000); q.copyToChannel(d, 0); b.buf[i] = q; b.on?.forEach(f => f(i)); setTimeout(() => go(i + 1), 12); }; b.on = new Set(); go(0); return b; };
  class Voice {
    constructor() { this.g = ac.createGain(); this.g.gain.value = 0; this.f = ac.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 900; this.pan = ac.createStereoPanner?.() || ac.createGain(); this.sh = ac.createBiquadFilter(); this.sh.type = 'lowshelf'; this.sh.frequency.value = 170; this.dv = ac.createGain(); this.dv.gain.value = 1; this.ws = ac.createWaveShaper(); this.ws.curve = CURVE; this.mk = ac.createGain(); this.bd = ac.createBiquadFilter(); this.bd.type = 'peaking'; this.bd.frequency.value = 250; this.bd.Q.value = .8; this.gr = ac.createBiquadFilter(); this.gr.type = 'peaking'; this.gr.frequency.value = 620; this.gr.Q.value = .9; this.f.connect(this.sh).connect(this.dv).connect(this.ws).connect(this.bd).connect(this.gr).connect(this.mk).connect(this.g).connect(this.pan).connect(out); this.so = null; this.ld = 0; this.s = []; this.id = null; this.rpm = 900; this.load = 0; }
    set(id) { if (this.id === id) return; this.off?.(); for (const q of this.s) if (q) { q.o.stop(); q.o.disconnect(); q.v.disconnect(); } this.s = []; this.id = id; if (!id) return; const b = this.b = bufs(id), add = i => { const o = ac.createBufferSource(), v = ac.createGain(); o.buffer = b.buf[i]; o.loop = true; v.gain.value = 0; o.connect(v).connect(this.f); o.start(0, Math.random() * o.buffer.duration); this.s[i] = { o, v }; }; b.buf.forEach((q, i) => q && add(i)); b.on.add(add); this.off = () => b.on.delete(add); }
    // rpm دور، load فشار گاز صفر تا یک، vol بلندی، pan چپ و راست
    run(dt, id, rpm, load, vol, pan = 0) {
      const t = ac.currentTime; if (vol < .001) { this.g.gain.setTargetAtTime(0, t, .06); this.q = (this.q || 0) + dt; if (this.q > 4 && this.id) this.set(null); return; } this.q = 0; this.set(id); const b = this.b, p = b.p; this.load = damp(this.load, load, 9, dt); const N = this.rpm = rpm, L = this.load;
      let i = 0; while (i < b.rpm.length - 2 && N > b.rpm[i + 1]) i++; const k = clamp(Math.log(N / b.rpm[i]) / Math.log(b.rpm[i + 1] / b.rpm[i]), 0, 1); this.s.forEach((q, j) => { if (!q) return; const w = j === i ? Math.cos(k * Math.PI / 2) : j === i + 1 ? Math.sin(k * Math.PI / 2) : 0; q.v.gain.setTargetAtTime(this.s[i + 1] || j !== i ? w : 1, t, .02); q.o.playbackRate.setTargetAtTime(clamp(N / b.rpm[j], .4, 2.4), t, .02); });
      const h = clamp((N - p.idle) / (p.red - p.idle), 0, 1);
      // ته‌صدای بم و خفگیِ پرفشار اگزوز؛ با گاز بیشتر، پُرتر و خشن‌تر
      if (p.sub && !this.so) { this.sg = ac.createGain(); this.sg.gain.value = 0; this.sg.connect(this.dv); this.so = [.5, 1].map((k, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; g.gain.value = i ? .62 : .5; o.connect(g).connect(this.sg); o.start(); o.k = k; return o; }); }
      if (this.so) { let F = N / 60 * (p.f.length / 2) / ((p.cy || 720) / 720); while (F > 115) F /= 2; for (const o of this.so) o.frequency.setTargetAtTime(F * o.k * (1 + .006 * Math.sin(t * 9)), t, .03); this.sg.gain.setTargetAtTime((p.sub || 0) * (.2 + .62 * L + .5 * L * h), t, .06); }
      const D = 1 + ((p.dr || 1) - 1) * (.35 + .65 * L); this.sh.gain.setTargetAtTime(p.sub ? 3 + 3 * L : 0, t, .08); this.bd.gain.setTargetAtTime(p.sub ? 4 + 4 * L : 0, t, .08); this.gr.gain.setTargetAtTime(p.sub ? 1 + 5 * L * (p.dr > 2 ? 1 : .6) : 0, t, .08); this.dv.gain.setTargetAtTime(p.dr ? D : .5, t, .05); this.mk.gain.setTargetAtTime(p.dr ? 1.5 / Math.sqrt(D) * .62 : 2.02, t, .05);
      if (p.pop && this.ld > .6 && load < .2 && h > .45 && vol > .2) { const n = 2 + Math.random() * 4 | 0; for (let q = 0; q < n; q++) puff(t + .07 + q * (.06 + Math.random() * .07), 520 + Math.random() * 500, .07 + Math.random() * .05, vol * (.55 + Math.random() * .5)); } this.ld = load > .6 ? load : damp(this.ld, load, 7, dt); this.f.frequency.setTargetAtTime(clamp(p.lp * (.45 + .65 * L + .8 * h) + 350, 300, 9000), t, .05); this.g.gain.setTargetAtTime(vol * p.tr * (p.dr ? .4 + .62 * L + .2 * h : .42 + .4 * L + .26 * h), t, .04); this.pan.pan?.setTargetAtTime(clamp(pan, -.8, .8), t, .08);
    }
  }
  // استارت برقی و هندل
  const nb = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(), puff = (t, f, len, v) => { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; k.type = 'lowpass'; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f * .35, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(k).connect(g).connect(out); s.start(t, Math.random() * .6); s.stop(t + len + .02); };
  return {
    voice: () => new Voice(), warm: id => bufs(id),
    crank(len = .7, vol = .1) { const t = ac.currentTime, g = ac.createGain(), k = ac.createBiquadFilter(), am = ac.createOscillator(), ag = ac.createGain(); k.type = 'bandpass'; k.frequency.value = 780; k.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + len - .04); g.gain.linearRampToValueAtTime(0, t + len); am.frequency.value = 11; ag.gain.value = vol * .45; am.connect(ag).connect(g.gain); for (const [f, w, v] of [[196, 'sawtooth', .5], [588, 'sawtooth', .28], [1370, 'square', .08]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f, t + .1); e.gain.value = v; o.connect(e).connect(k); am.connect((() => { const q = ac.createGain(); q.gain.value = f * .035; q.connect(o.frequency); return q; })()); o.start(t); o.stop(t + len + .02); } k.connect(g).connect(out); am.start(t); am.stop(t + len + .02); for (let i = 0; i < len * 11; i++) puff(t + i / 11, 420, .06, vol * .7); },
    chuff(v = .22) { const t = ac.currentTime; puff(t, 900, .1, v); puff(t + .09, 520, .13, v * .8); puff(t + .2, 380, .1, v * .4); }
  };
}
