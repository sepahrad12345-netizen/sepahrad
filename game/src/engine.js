// صدای موتور از روی خود موتور: ترتیب انفجار سیلندرها، برگشت موج در لوله‌ی اگزوز، خفه‌کن و صدای مکانیکی.
// برای هر موتور چند حلقه در دورهای مختلف ساخته می‌شود و موقع راندن نرم در هم می‌روند.
import { clamp, damp } from './util.js';
import { LOOPS } from './foley.js';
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
  i4s: { f: ev(4), tb: .7, g: [1, .55, .9, .5], idle: 850, red: 6900, L: 2.4, fb: .46, w: 3.8, fm: [[84, 1, 10], [210, 1.2, 8], [600, 1.4, 5]], lp: 1600, no: .14, me: .05, tr: 1, sub: .32, dr: 2.1, pop: 1 },
  i6: { f: ev(6), g: [1, .74, .95, .7, .98, .76], idle: 760, red: 7000, L: 2.6, fb: .46, w: 3.6, fm: [[84, 1, 11], [200, 1.2, 8], [560, 1.4, 5], [1500, 1.5, 2]], lp: 1900, no: .12, me: .03, tr: 1.05, sub: .42, dr: 2.4, pop: 1 },
  v6: { f: [0, 126, 240, 366, 480, 606], idle: 720, red: 6600, g: [1, .6, .92, .62, .96, .55], L: 2.6, fb: .44, w: 3.8, fm: [[78, 1, 10], [190, 1.2, 7], [520, 1.4, 4]], lp: 1500, no: .11, me: .04, tr: 1, sub: .34, dr: 2 },
  v8: { f: [0, 90, 180, 270, 360, 450, 540, 630], g: [1, .5, .92, .56, 1, .48, .95, .55], idle: 680, red: 6600, L: 2.6, fb: .52, w: 4.2, fm: [[62, 1, 12], [130, 1.1, 9], [300, 1.3, 5], [900, 1.4, 1]], lp: 1500, no: .13, me: .03, tr: 1.15, sub: .5, dr: 2.6, pop: 1 },
  v8r: { f: ev(8), g: [1, .62, .97, .66, 1, .6, .98, .68], idle: 850, red: 8200, L: 2.1, fb: .5, w: 2.9, fm: [[95, 1, 11], [230, 1.2, 8], [620, 1.4, 5], [1700, 1.5, 2]], lp: 2500, no: .14, me: .03, tr: 1.1, sub: .42, dr: 2.8, pop: 1 },
  v12: { f: ev(12), g: [1, .52, .94, .58, 1, .5, .97, .6, .93, .54, 1, .57], idle: 820, red: 8300, L: 2.4, fb: .54, w: 3.1, fm: [[78, .9, 13], [165, 1, 11], [390, 1.2, 8], [980, 1.4, 5], [2300, 1.6, 2]], lp: 2700, no: .15, me: .02, tr: 1.25, sub: .62, dr: 3.4, pop: 1 },
  // نسخه‌های توربو: سوت توربو با گاز بالا می‌آید و با ول کردن گاز «پیس» خالی می‌کند
  dsl: { f: ev(4), tb: .55, idle: 700, red: 4200, L: 2.4, fb: .3, w: 4.2, fm: [[70, 1.3, 7], [160, 1.5, 5], [1150, 1.4, 2]], lp: 1100, no: .2, me: .34, tr: 1.05, sub: .4, dr: 1.8 }
};
PR.i6t = { ...PR.i6, tb: 1.15, lp: 2150, tr: 1.08 }; PR.v6t = { ...PR.v6, tb: 1, red: 7100, lp: 2000, tr: 1.08, pop: 1 }; PR.v8t = { ...PR.v8, tb: .75, lp: 1700 };
const CAR = { pride: 'i4', lada: 'i4', cielo: 'i4', picanto: 'i4', peugeot405: 'i4', peugeot206: 'i4', peugeot207: 'i4', pars: 'i4', l90: 'i4', peykan: 'i4', r5: 'i4', zamyad: 'i4', xantia: 'i4', saina: 'i4', samand: 'i4', megane: 'i4', prius: 'i4', duster: 'i4', golf: 'i4s', e30: 'i4s', benz190: 'i4s', camry: 'v6', lexus: 'v6', a6: 'v6', tucson: 'i4', sportage: 'i4', q7: 'v6', x3: 'i4s', x5: 'v8t', gclass: 'v8', cullinan: 'v12', e34: 'i6', e90: 'i4s', eclass: 'v6', gullwing: 'i6', challenger: 'v8', mustang: 'v8', supra: 'i6t', r34: 'i6t', amggt: 'v8t', porsche911: 'i6t', aventador: 'v12', cls500: 'v8', s500: 'v8', m3e92: 'v8r', p3008: 'i4s', elantra: 'i4s', azera: 'v6', xtrail: 'i4s', carnival: 'v6', frontier: 'dsl', e39: 'v8r', cruiser: 'v8', rrsport: 'v8', cayenne: 'v8t', panamera: 'v8t', g63: 'v8t', maybach: 'v8', m4: 'i6t', gtr: 'v6t', gt3: 'i6', f8: 'v8r', chiron: 'v12', hilux: 'dsl', titan: 'dsl', sprinter: 'dsl', bus: 'dsl', truck: 'dsl', garbage: 'dsl', firetruck: 'dsl', ambulance: 'dsl' };
export const profOf = c => c.moto ? c.mk?.snd || 's125' : CAR[c.id] || (c.group === 'work' ? 'dsl' : c.group === 'sport' ? 'v8' : 'i4');
// هر مدل اگزوز همان موتور است با لوله، خفه‌کن و نفیر دیگر
const EX = [null,
  { L: .9, lp: 1.7, fb: .06, no: 1.1, me: .8, tr: 1.15, dr: 1.7, sub: .12, f: 1.04, q: 1.2, pop: 1 },
  { L: .6, lp: 2.1, fb: .03, no: 1.5, me: .7, tr: 1.25, dr: 2, sub: .1, f: 1.22, q: 1.1, pop: 1 },
  { L: 1.2, lp: 1.25, fb: .07, no: 1, me: .7, tr: 1.15, dr: 1.9, sub: .3, f: .84, q: 1.3 },
  { L: 1.45, lp: 1.1, fb: .09, no: 1.15, me: .6, tr: 1.25, dr: 2.5, sub: .44, f: .7, q: 1.45, w: 1.25 },
  { L: .42, lp: 2.6, fb: -.1, no: 1.9, me: .6, tr: 1.4, dr: 2.9, sub: .2, f: .95, q: .9, pop: 1 },
  { L: 1.6, lp: 1.5, fb: .08, no: 1.25, me: .6, tr: 1.3, dr: 2.7, sub: .5, f: .74, q: 1.4, w: 1.2, pop: 1 }];
// اگزوز ماشین‌ها: روی همان ضبط واقعی موتور؛ lp باز بودن صدا، lo بم، bd بدنه، gr خش، dd فشار، rt گام، tr بلندی
const CX = [null,
  { lp: 1.5, lo: 2, bd: 3, gr: 3, dd: 1.35, rt: 1, tr: 1.06, pop: 1 },
  { lp: .8, lo: 8, bd: 6, gr: -2, dd: 1.5, rt: .86, tr: .96 },
  { lp: 2.3, lo: 4, bd: 5, gr: 8, dd: 2.5, rt: .96, tr: .98, pop: 2 },
  { lp: 2.6, lo: -1, bd: 1, gr: 6, dd: 1.7, rt: 1.14, tr: 1.02, pop: 1 },
  { lp: 1.7, lo: 5, bd: 7, gr: 5, dd: 2, rt: .92, tr: .94, pop: 3 },
  { lp: 1.35, lo: 9, bd: 8, gr: 3, dd: 2.3, rt: .84, tr: 1.04, pop: 1 }];
export const CEXH = ['Fabric', 'Sport', 'Bam', 'Loole Khali', 'Mosabeghei', 'Tir Zan', 'Baluchi'];
const get = id => { if (PR[id]) return PR[id]; const [b, i] = id.split('#'), p = PR[b] || PR.s125, x = i?.[0] === 'x' && CX[+i[1]]; if (x) return PR[id] = { ...p, lp: p.lp * x.lp, tr: p.tr * x.tr, pop: x.pop ? Math.max(x.pop, p.pop || 0) : 0, x }; const e = EX[+i]; if (!e) return p; return PR[id] = { ...p, L: p.L * e.L, lp: p.lp * e.lp, fb: Math.min(.66, p.fb + e.fb), no: p.no * e.no, me: p.me * e.me, tr: p.tr * e.tr, dr: e.dr, sub: e.sub, w: p.w * (e.w || 1), pop: e.pop, fm: p.fm.map(([f, Q, g]) => [f * e.f, Q, g * e.q]) }; };
export const redOf = p => get(p).red, idleOf = p => get(p).idle;
// ضبط واقعی هر موتور: [حلقه، ضریب]؛ دور معادل = دور ضبط × سیلندر ÷ سیلندر این موتور × ضریب
const REC = { i4: [['i4a', 1], ['i4b', 1], ['i4c', 1]], i4s: [['i4a', 1], ['i4d', 1], ['i4e', 1]], i6: [['i6a', 1], ['i6b', 1]], v6: [['v6a', 1], ['v6b', 1]], v8: [['v8a', 1], ['v8b', 1], ['v8d', 1]], v8r: [['f8a', 1], ['f8b', 1], ['f8c', 1]], v12: [['laa', .8], ['v12b', 1], ['v12c', 1]], dsl: [['da', 1], ['db', 1]],
  s125: [['ma', .84], ['mc', .86], ['md', .86], ['me', .86]], s200: [['ma', .9], ['mc', .95], ['md', .95], ['me', .95]], s250: [['mb', 1.08], ['mc', 1.08], ['md', 1.08], ['me', 1.12]], s450: [['mb', 1.1], ['mc', 1.12], ['md', 1.14], ['me', 1.16]], t250: [['ma', 1], ['mc', .8], ['md', .8], ['me', .8]], sc: [['ma', .95], ['mc', .9], ['md', .9]],
  cb: [['va', .62], ['vb', 1], ['i4e', 1]], bk: [['va', .66], ['vb', 1.05], ['i4e', 1.05]], nj: [['va', .72], ['vb', 1.08], ['i4e', 1.1]] }, BRIGHT = { i4: 2100, i4s: 2700, i6: 3000, v6: 2500, v8: 2600, v8r: 3600, v12: 3900, dsl: 2300, s125: 3600, s200: 3400, s250: 4600, s450: 4200, t250: 5000, sc: 2600, cb: 3600, bk: 4300, nj: 5400 };
const CURVE = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2) / Math.tanh(2));
for (const [a, b] of [['i6t', 'i6'], ['v6t', 'v6'], ['v8t', 'v8']]) { REC[a] = REC[b]; BRIGHT[a] = BRIGHT[b] * 1.08; }
export function makeEngine(ac, out, loop, shot) {
  const bank = new Map(), bufs = id => { let b = bank.get(id); if (b) return b; const p0 = get(id), base = id.split('#')[0], L = REC[base] || REC.s125, n = p0.f.length * (p0.cy === 360 ? 2 : 1), p = { ...p0, lp: BRIGHT[base] * p0.lp / (PR[base] || PR.s125).lp }; b = { p, rpm: L.map(([k, m]) => LOOPS[k][2] / n * m / (p0.x?.rt || 1)), buf: [], at: L.map(([k]) => LOOPS[k]), on: new Set() }; bank.set(id, b); L.forEach((_, i) => loop().then(q => { b.buf[i] = q; b.on.forEach(f => f(i)); }).catch(() => { })); return b; };
  class Voice {
    constructor() { this.g = ac.createGain(); this.g.gain.value = 0; this.f = ac.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 900; this.pan = ac.createStereoPanner?.() || ac.createGain(); this.sh = ac.createBiquadFilter(); this.sh.type = 'lowshelf'; this.sh.frequency.value = 170; this.dv = ac.createGain(); this.dv.gain.value = 1; this.ws = ac.createWaveShaper(); this.ws.curve = CURVE; this.mk = ac.createGain(); this.bd = ac.createBiquadFilter(); this.bd.type = 'peaking'; this.bd.frequency.value = 250; this.bd.Q.value = .8; this.gr = ac.createBiquadFilter(); this.gr.type = 'peaking'; this.gr.frequency.value = 620; this.gr.Q.value = .9; this.f.connect(this.sh).connect(this.dv).connect(this.ws).connect(this.bd).connect(this.gr).connect(this.mk).connect(this.g).connect(this.pan).connect(out); this.ld = 0; this.s = []; this.id = null; this.rpm = 900; this.load = 0; }
    set(id) { if (this.id === id) return; this.off?.(); for (const q of this.s) if (q) { q.o.stop(); q.o.disconnect(); q.v.disconnect(); } this.s = []; this.id = id; if (!id) return; const b = this.b = bufs(id), X = b.p.x; this.bd.gain.setTargetAtTime(X ? X.bd : 0, ac.currentTime, .05); this.gr.gain.setTargetAtTime(X ? X.gr : 0, ac.currentTime, .05); const add = i => { const o = ac.createBufferSource(), v = ac.createGain(); o.buffer = b.buf[i]; o.loop = true; const [a, d] = b.at[i]; o.loopStart = a; o.loopEnd = a + d; v.gain.value = 0; o.connect(v).connect(this.f); o.start(0, a + Math.random() * d); this.s[i] = { o, v }; }; b.buf.forEach((q, i) => q && add(i)); b.on.add(add); this.off = () => b.on.delete(add); }
    // rpm دور، load فشار گاز صفر تا یک، vol بلندی، pan چپ و راست
    run(dt, id, rpm, load, vol, pan = 0) {
      const t = ac.currentTime; if (vol < .001) { this.g.gain.setTargetAtTime(0, t, .06); this.q = (this.q || 0) + dt; if (this.q > 4 && this.id) this.set(null); return; } this.q = 0; this.set(id); const b = this.b, p = b.p; this.load = damp(this.load, load, 9, dt); const N = this.rpm = rpm, L = this.load;
      let i = 0; while (i < b.rpm.length - 2 && N > b.rpm[i + 1]) i++; const k = clamp(Math.log(N / b.rpm[i]) / Math.log(b.rpm[i + 1] / b.rpm[i]), 0, 1); this.s.forEach((q, j) => { if (!q) return; const w = j === i ? Math.cos(k * Math.PI / 2) : j === i + 1 ? Math.sin(k * Math.PI / 2) : 0; q.v.gain.setTargetAtTime(this.s[i + 1] || j !== i ? w : 1, t, .02); q.o.playbackRate.setTargetAtTime(clamp(N / b.rpm[j], .35, 3), t, .02); });
      const h = clamp((N - p.idle) / (p.red - p.idle), 0, 1);
      // با گاز بیشتر پُرتر و کمی گرفته، بی‌گاز خفه‌تر؛ خود صدا ضبط واقعی است
      const D = (1 + .55 * L * (p.dr ? 1 : .5)) * (p.x?.dd || 1); this.sh.gain.setTargetAtTime((p.dr ? 2 + 3 * L : 1) + (p.x?.lo || 0), t, .08); this.dv.gain.setTargetAtTime(D, t, .05); this.mk.gain.setTargetAtTime(1.5 / Math.sqrt(D), t, .05);
      if (p.pop && this.ld > .6 && load < .2 && h > (p.pop > 1 ? .28 : .45) && vol > .2) { const n = (p.pop > 2 ? 4 : p.pop) + Math.random() * 3 | 0; for (let q = 0; q < n; q++) shot('pop', vol * (.3 + Math.random() * .35), .06 + q * (.09 + Math.random() * .12)); } 
      if (p.tb) { // توربو
        if (!this.tw) { const A = this.tw = {}, n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.o = ac.createOscillator(); A.o.type = 'triangle'; A.o.frequency.value = 2500; A.n = ac.createBufferSource(); A.n.buffer = n; A.n.loop = true; A.b = ac.createBiquadFilter(); A.b.type = 'bandpass'; A.b.Q.value = 3.5; A.g = ac.createGain(); A.g.gain.value = 0; A.h = ac.createGain(); A.h.gain.value = 0; A.o.connect(A.g).connect(this.g); A.n.connect(A.b).connect(A.h).connect(this.g); A.o.start(); A.n.start(); A.sp = 0; }
        const A = this.tw, w = clamp(L * (.25 + 1.1 * h), 0, 1); A.sp = damp(A.sp, w, w > A.sp ? 2.6 : 3.4, dt); A.o.frequency.setTargetAtTime(2100 + 6200 * A.sp, t, .05); A.g.gain.setTargetAtTime(.02 * p.tb * A.sp * A.sp, t, .06); if (load < .2 && A.sp > .45 && !A.cd) { A.cd = .6; const q = .34 * p.tb * A.sp; A.b.frequency.cancelScheduledValues(t); A.b.frequency.setValueAtTime(3600, t); A.b.frequency.exponentialRampToValueAtTime(1300, t + .32); A.h.gain.cancelScheduledValues(t); A.h.gain.setValueAtTime(q, t); A.h.gain.exponentialRampToValueAtTime(.0008, t + .36); A.sp *= .25; } else if (!A.cd) A.h.gain.setTargetAtTime(.03 * p.tb * A.sp, t, .1), A.b.frequency.setTargetAtTime(2400 + 2600 * A.sp, t, .1); A.cd = Math.max(0, (A.cd || 0) - dt);
      } else if (this.tw) { this.tw.g.gain.setTargetAtTime(0, t, .05); this.tw.h.gain.setTargetAtTime(0, t, .05); }
      this.ld = load > .6 ? load : damp(this.ld, load, 7, dt); this.f.frequency.setTargetAtTime(clamp(p.lp * (.45 + .65 * L + .8 * h) + 350, 300, 9000), t, .05); this.g.gain.setTargetAtTime(vol * p.tr * (p.dr ? .4 + .62 * L + .2 * h : .42 + .4 * L + .26 * h), t, .04); this.pan.pan?.setTargetAtTime(clamp(pan, -.8, .8), t, .08);
    }
  }
  return { voice: () => new Voice(), warm: id => bufs(id) };
}
