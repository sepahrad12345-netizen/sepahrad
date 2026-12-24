// حرکت بدن: راه رفتن، نرم‌دو و دویدنِ هم‌گام، با شروع، توقف و چرخشِ ضبط‌شده از آدم واقعی.
// هر کلیپِ شروع و توقف با «مسافت» جلو می‌رود نه با زمان؛ برای همین پا روی زمین سُر نمی‌خورد.
import * as T from 'three';
import { clamp, damp, smooth } from './util.js';
import { get } from './load.js';
const CLIP = {}, LOOP = ['Walk', 'Jog', 'Run'], isLoop = n => n === 'Walk' || n === 'Jog' || n === 'Run';
export const PACE = { walk: 1.6, run: 5 };
export const loadGait = s => CLIP[s] ||= get(`./assets/models/skins/gait_${s}.bin`).then(b => {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D = new Int16Array(b, 4 + n), A = {}, I = {}, K = 1 / 32767, node = x => T.PropertyBinding.sanitizeNodeName(h.names[x]);
  for (const [k, c] of Object.entries(h.C)) { const t = Float32Array.from(c.f, f => f / 30), tr = c.q.map(([i, o, l]) => new T.QuaternionKeyframeTrack(node(i) + '.quaternion', l === 1 ? [0] : t, Float32Array.from(D.subarray(o, o + l * 4), v => v * K))); tr.push(new T.VectorKeyframeTrack('Bip01_Pelvis.position', t, Float32Array.from(D.subarray(c.t[0], c.t[0] + c.f.length * 3), v => v * K * c.t[1]))); A[k] = new T.AnimationClip(k, c.n / 30, tr); I[k] = { v: c.v, n: c.n, s: c.s, p: c.p, y: c.y, end: c.s?.[c.n] }; }
  A.info = I; return A;
}).catch(e => { delete CLIP[s]; throw e; });
const arcP = (a, b) => { const d = Math.abs(a - b) % 1; return d > .5 ? 1 - d : d; }, qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
export class Rig {
  constructor(root, clips, gait) { this.mx = new T.AnimationMixer(root); this.root = root; this.I = gait.info; this.nat = LOOP.map(n => this.I[n].v); this.cyc = LOOP.map(n => this.I[n].n / 30); this.acts = {}; for (const c of clips) if (!gait[c.name]) this.acts[c.name] = this.mx.clipAction(c); for (const k in gait) if (k !== 'info') this.acts[k] = this.mx.clipAction(gait[k]); this.w = {}; this.to = {}; this.ph = 0; this.k = 12; this.one = null; this.ft = 1; this.v = 0; this.pv = 0; this.ac = this.sw = this.lk = 0; this.sav = []; root.traverse(o => { const k = /Bip01[_ ]?(Spine1|Spine2|Neck|Head)$/.exec(o.name); if (k) (this.B ||= {})[k[1]] = o; }); }
  // هدف وزن‌ها؛ fade صفر یعنی فوری
  aim(to, fade) { this.to = to; this.k = fade > 0 ? 3 / fade : 1e4; }
  play(n, fade = .22, clip) { this.one = null; this.v = 0; this.still(n, fade, clip); }
  still(n, fade, clip) { if (!this.acts[n] && clip) this.acts[n] = this.mx.clipAction(clip, this.root); if (!this.acts[n]) return; if (this.to[n] !== 1 || Object.keys(this.to).length > 1) { if (!this.w[n]) this.acts[n].time = 0; this.aim({ [n]: 1 }, fade); } if (!fade) { for (const k in this.w) if (k !== n) this.acts[k].stop(); this.w = { [n]: 1 }; } } // حرکت قبلی باید خاموش شود، وگرنه نصفش روی بدن می‌ماند
  loop(v, dt, fade = .2) { // سه حرکتِ هم‌گام؛ طول گام از سرعت می‌آید
    const [a, b, c] = this.nat, r = v < b ? smooth(1.9, 2.7, v) : 1 + smooth(3.3, 4.6, v), i = Math.min(1, Math.floor(r)), u = r - i, sp = [a, b, c], hz = v / ((sp[i] * this.cyc[i]) * (1 - u) + sp[i + 1] * this.cyc[i + 1] * u);
    this.ph = (this.ph + (this.dir || 1) * dt * hz + 1) % 1; const m = smooth(.05, .5, v), to = { [LOOP[i]]: m * (1 - u), [LOOP[i + 1]]: m * u }; if (m < 1) to.Idle = 1 - m; this.aim(to, fade);
  }
  // شروع: از ایستاده، با پای چپ و راست نوبتی
  begin(run) { const n = (run ? 'GoR' : 'GoW') + (this.ft > 0 ? '' : '2'), I = this.I[n]; this.ft = -this.ft; let f = 0; while (I.s[f + 1] < .022) f++; this.one = { k: 'go', n, I, s: I.s[f], f, f0: f }; this.aim({ [n]: 1 }, .16); }
  // توقف: از بین چهار کلیپ، جایی که پای فعلی و مسافتِ ماندن جور درمی‌آید
  halt(v) {
    const run = v > 2.3, want = run ? 1.05 : .42; let best = 9, B = null; for (const n of run ? ['EndR', 'EndR2'] : ['EndW', 'EndW2']) { const I = this.I[n]; for (let f = 0; f < I.n * .75; f++) { const left = I.end - I.s[f]; if (left < want * .5 || left > want * 2.6) continue; const e = arcP(I.p[f], this.ph) * 5 + Math.abs(left - want) * .55 / want + (f > 0 ? 0 : .02); if (e < best) { best = e; B = { k: 'end', n, I, f }; } } }
    if (!B) return false; const c = this.slope(B.I, B.f); B.r = clamp(v / Math.max(.4, c), .8, 2); this.one = B; this.aim({ [B.n]: 1 }, .14); return true;
  }
  slope(I, f) { const a = clamp(Math.floor(f) - 1, 0, I.n), b = Math.min(I.n, a + 3); return (I.s[b] - I.s[a]) / ((b - a) / 30); }
  at(I, k, f) { const i = clamp(Math.floor(f), 0, I.n), j = Math.min(I.n, i + 1); return I[k][i] + (I[k][j] - I[k][i]) * (f - i); }
  get stopping() { return this.one?.k === 'end' ? this.one : null; }
  // سرعتِ بدن در توقف از خودِ حرکت می‌آید
  brake(dt) { const o = this.one, s0 = this.at(o.I, 's', o.f); o.r = damp(o.r, 1.25, 5, dt); o.f = Math.min(o.I.n, o.f + dt * 30 * o.r); const d = Math.max(0, this.at(o.I, 's', o.f) - s0); if (o.I.end - this.at(o.I, 's', o.f) < .02 && o.f > o.I.n * .45) this.one = null; return dt > 0 ? d / dt : 0; }
  // چرخش درجا: قدم‌ها با زاویه‌ی چرخیده جلو می‌روند
  twist(dy) { const n = dy > 0 ? 'TurnL' : 'TurnR', I = this.I[n]; if (this.one?.n !== n) { this.one = { k: 'turn', n, I, f: 10, q: 0 }; this.aim({ [n]: 1 }, .14); } const o = this.one; o.q = .16; o.f += Math.abs(dy) / 1.5 * (I.n - 26); if (o.f > I.n - 14) o.f = 12; }
  // یک قدم حرکت؛ own یعنی توقف را بازی خودش با halt و brake می‌راند
  move(v, dt, own) {
    v = Math.abs(v); const p = this.v, o = this.one; this.v = v; if (this.dir === -1) { this.one = null; return this.loop(v, dt); }
    if (!own && !o && v < p - dt * 1.6 && p > .9 && v < (p > 2.6 ? 3.4 : 1.35)) { if (this.halt(v)) this.one.far = 1; }
    const q = this.one; if (q?.k === 'end') { if (!q.far) return; const c = this.slope(q.I, q.f); q.f = Math.min(q.I.n, q.f + dt * 30 * clamp(v / Math.max(.25, c), .9, 1.9)); if (v > p + dt * 1.2 && v > .7) { this.ph = q.I.p[Math.floor(q.f)]; this.one = null; } else { if (q.f >= q.I.n - 1) this.one = null; return; } }
    if (!this.one || this.one.k === 'turn') { if (v < .12 && !own) return this.rest(dt); if (p < .3 && !(this.w.Walk > .5 || this.w.Jog > .5 || this.w.Run > .5)) this.begin(this.fast ?? v > 2.2); else this.one = null; }
    const g = this.one; if (g?.k === 'go') { g.s += v * dt; while (g.f < g.I.n - 1 && g.I.s[Math.floor(g.f) + 1] <= g.s) g.f++; const i = Math.floor(g.f), a = g.I.s[i], b = g.I.s[i + 1]; g.f = Math.min(g.I.n, i + clamp((g.s - a) / Math.max(1e-3, b - a), 0, .999)); if (g.f >= g.I.n - 3 || g.s >= g.I.end) { this.ph = g.I.p[g.I.n]; this.one = null; this.loop(v, 0, .24); } return; }
    this.loop(v, dt);
  }
  // ایستاده
  rest(dt) { const o = this.one; this.v = 0; if (o?.k === 'end') { if (!o.far) return; o.f = Math.min(o.I.n, o.f + dt * 36); if (o.f < o.I.n - 2 && o.I.end - this.at(o.I, 's', o.f) > .01) return; } if (o?.k === 'turn' && (o.q -= dt) > 0) return; const s = this.one ? .3 : .34; this.one = null; if (this.to.Idle !== 1 || Object.keys(this.to).length > 1) this.still('Idle', this.acts.Idle && this.w.Idle ? .2 : s); }
  update(dt) {
    for (const [b, r] of this.sav) b.quaternion.copy(r); this.sav.length = 0;
    const e = 1 - Math.exp(-this.k * dt), W = this.w, O = this.one; for (const n in this.to) W[n] ??= 0;
    for (const n in W) { const t = this.to[n] || 0, a = this.acts[n]; W[n] += (t - W[n]) * e; if (Math.abs(t - W[n]) < .004) W[n] = t; if (!W[n] && !t) { a.stop(); delete W[n]; continue; } if (!a.isRunning()) { a.enabled = true; a.paused = false; a.play(); } a.setEffectiveWeight(W[n]); if (isLoop(n)) { a.timeScale = 0; a.time = this.ph * a.getClip().duration; } else if (this.I[n]) { a.timeScale = 0; if (O?.n === n) a.time = Math.min(O.f / 30, a.getClip().duration - 1e-4); } }
    this.mx.update(dt); if (this.lean) this.tilt();
  }
  // تنه با شتاب و پیچ خم می‌شود، سر زودتر از بدن به سمت مسیر نگاه می‌کند
  body(v, yr, dt, look = 0) { if (dt <= 0) return; const a = clamp((v - this.pv) / dt, -9, 9); this.pv = v; this.ac = damp(this.ac, a, 7, dt); this.sw = damp(this.sw, clamp(v * yr, -9, 9), 7, dt); this.lk = damp(this.lk, clamp(look, -1, 1), 8, dt); const p = clamp(this.ac * .017, -.1, .15) + smooth(3.4, 5, v) * .035, r = clamp(this.sw * -.024, -.2, .2); this.lean = [p, r, this.lk]; this.root.rotation.set(p, 0, r); }
  flat() { if (!this.lean) return; this.lean = null; this.ac = this.sw = this.lk = this.pv = 0; this.root.rotation.set(0, 0, 0); }
  tilt() { const [p, r, l] = this.lean, B = this.B; if (!B || Math.abs(p) + Math.abs(r) + Math.abs(l) < .01) return; const tw = (b, x, y, z) => { if (!b) return; this.sav.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); this.root.parent.getWorldQuaternion(qb); qc.setFromEuler(E0.set(x, y, z, 'YXZ')); qb.multiply(qc).multiply(this.root.parent.getWorldQuaternion(qd).invert()); b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa)); }; tw(B.Spine2, 0, l * .16, r * -.25); tw(B.Neck, -p * .7, l * .3, -r * .45); tw(B.Head, 0, l * .26, -r * .2); }
  stop() { this.mx.stopAllAction(); this.w = {}; this.to = {}; this.one = null; this.flat(); }
}
const E0 = new T.Euler(), qd = new T.Quaternion();
