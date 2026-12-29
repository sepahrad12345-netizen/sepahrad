// دعوا با ضربه‌های ضبط‌شده‌ی آدم واقعی: زنجیره‌ی ضربه، رسیدن مشت به صورت طرف و تکان خوردن بدنی که می‌خورد
import * as T from 'three';
import { spin } from './gait.js';
import { clamp, smooth } from './util.js';
import { v3, UP, wp, limb, curl } from './limbs.js';
// k شدت: ۰ سبک، ۱ متوسط، ۲ پرتابی با قدم، ۳ لگد؛ r سرعت پخش
export const HITS = [['A1', 1, 1.2], ['A2', 0, 1.2], ['A3', 2, 1.12], ['A4', 3, 1.15], ['B1', 0, 1.2], ['B2', 1, 1.2], ['B3', 2, 1.12], ['B4', 1, 1.15]];
const CHAIN = [[0, 1, 2, 3], [4, 5, 2, 3], [4, 0, 6, 3], [1, 0, 2, 3]], up = n => /Spine|Neck|Head|Clavicle|Arm|Forearm|Hand|Finger/.test(n), q = new T.Quaternion();
export class Combo {
  constructor() { this.i = -1; this.at = -9; this.set = CHAIN[0]; }
  // شماره‌ی ضربه‌ی بعدی؛ اگر دیر زده شود زنجیره از اول
  next(t) { if (t - this.at > .85) { this.i = -1; this.set = CHAIN[Math.random() * CHAIN.length | 0]; } this.i = (this.i + 1) % 4; return this.set[this.i]; }
}
// یک ضربه روی بدن. gap فاصله‌ی دو نفر؛ قدمِ ضربه بلند یا کوتاه می‌شود تا مشت درست به هدف برسد
export class Strike {
  constructor(rig, n, gap = null, chain = 0) {
    const [name, k, r] = HITS[n]; this.n = n; this.k = k; this.name = name; const I = this.I = rig.A.info[name]; this.hf = I.hit; this.s = I.s; this.f = 0; this.r = r; this.slow = 0; this.ex = gap == null ? 0 : clamp(gap - (I.rc + .07) - I.z[I.hit], -.32, .95); this.reach = I.rc + I.z[I.hit]; this.rig = rig; this.L = rig.act(rig.A[name], { in: chain ? .075 : .1, out: .3, r }); this.done = 0; this.hitDone = 0;
  }
  get u() { return this.f / this.I.n; }
  // جابه‌جایی بدن از خود حرکت: خروجی [چپ، جلو]
  step(dt) {
    const I = this.I; if (this.slow > 0) { this.slow -= dt; this.L.r = this.r * .12; } else this.L.r = this.r; const f0 = this.f, f1 = this.f = Math.min(I.n, f0 + dt * 30 * this.L.r), at = (A, f) => { const i = Math.floor(f), j = Math.min(I.n, i + 1); return A[i] + (A[j] - A[i]) * (f - i); }, e = f => smooth(0, this.hf, f) * this.ex; if (f1 >= I.n - .5) this.done = 1; return [at(I.x, f1) - at(I.x, f0), at(I.z, f1) - at(I.z, f0) + e(f1) - e(f0)];
  }
  // همین فریم لحظه‌ی برخورد است؟
  get lands() { if (this.hitDone || this.f < this.hf - .3) return false; this.hitDone = 1; return true; }
  stop(out = .25) { this.L.out = out; this.L.end = 1; this.done = 1; }
}
// مشت بسته، و کشیده شدن دستِ ضربه تا خود هدف (to نقطه‌ی هدف یا null)
export function strikePose(S, rider, to) {
  const B = rider.B, I = S.I, w = Math.min(1, S.L.w * 1.4); for (const c of ['L', 'R']) { for (const f of rider.fingers()[c]) rider.saved.push([f, f.quaternion.clone()]); curl(rider, c, .98 * w, .8); }
  if (!to || I.foot && !B.LFoot) return; const e = smooth(S.hf - 5, S.hf - .5, S.f) * (1 - smooth(S.hf + 1.5, S.hf + 7, S.f)); if (e < .02) return; const c = I.s > 0 ? 'L' : 'R', b = (I.foot ? ['Thigh', 'Calf', 'Foot'] : ['UpperArm', 'Forearm', 'Hand']).map(n => B[c + n]), p = wp(b[2]), d = to.clone().sub(p); if (d.length() > .42) d.setLength(.42); for (const k of b) rider.saved.push([k, k.quaternion.clone()]); const Q = b[2].getWorldQuaternion(new T.Quaternion()), el = wp(b[1]).sub(wp(b[0]).lerp(p, .5)); limb(...b, p.addScaledVector(d, e), el.lengthSq() < 1e-4 ? UP.clone().negate() : el); b[2].quaternion.copy(b[2].parent.getWorldQuaternion(q).invert().multiply(Q)); b[2].updateWorldMatrix(false, true);
}
// گارد: ایستاده همه‌ی بدن، در حال راه رفتن فقط بالاتنه
export function guardTick(o, rig, on, block, mv, dt) {
  if (!rig.A) return; const n = block ? 'Blk' : 'Grd'; let L = o.gl; if (on && (!L || L.end || L.k !== n)) { if (L) L.end = 1; const st = { m: 0 }; L = o.gl = rig.act(rig.A[n], { in: .14, out: .32, loop: 1, r: block ? .6 : 1, k: n, st, mask: b => up(b) ? 1 : 1 - st.m }); } else if (!on && L) { L.end = 1; o.gl = null; } if (L) L.st.m += ((mv > .15 ? 1 : 0) - L.st.m) * (1 - Math.exp(-12 * dt));
}
export const fistPose = (rider, w) => { if (w < .02) return; for (const c of ['L', 'R']) { for (const f of rider.fingers()[c]) rider.saved.push([f, f.quaternion.clone()]); curl(rider, c, .95 * w, .75); } };
// ───── تکان خوردن بدن: فنرهای سر، سینه، لگن و دست‌ها؛ ضربه به هر فنر سرعت می‌دهد و خودش آرام می‌گیرد ─────
const SPR = { head: [15, .42], chest: [10.5, .46], hip: [8.5, .55], arm: [7.5, .36] };
export class Jolt {
  constructor() { this.x = {}; this.v = {}; this.z = {}; for (const k in SPR) { this.x[k] = [0, 0, 0]; this.v[k] = [0, 0, 0]; this.z[k] = [0, 0, 0]; } this.on = 0; this.gut = 0; this.sd = 1; }
  // h جهت پرت شدن در دنیا، yaw جهت بدن، k شدت، part: head، body، leg؛ s سمت پیچش
  hit(h, yaw, k, part = 'head', s = 1) {
    const a = h - yaw, fx = Math.sin(a), fz = Math.cos(a), P = [[8.5, 2.6, .9, 2.6], [12, 4, 1.4, 4], [17, 6.6, 2.4, 6.5], [6, -6.5, 3, 5]][k] || [9, 3, 1, 3], add = (n, m, yw = 0) => { const v = this.v[n]; v[0] += fz * m; v[2] -= fx * m; v[1] += yw; }; this.sd = s; this.on = 1.6;
    if (part === 'head') { add('head', P[0], s * P[0] * (k === 1 ? .75 : .35)); add('chest', P[1], s * P[1] * .5); add('hip', P[2]); add('arm', -P[3]); } else if (part === 'body') { add('head', P[0] * -.35); add('chest', k === 3 ? P[1] : P[1] * 1.5, s * 1.4); add('hip', P[2] * 1.4); add('arm', -P[3]); if (k === 3) this.gut = 1; } else { add('hip', P[2] * 1.6, s * 2); add('chest', -P[1] * .8); add('arm', -P[3] * .8); }
  }
  step(dt) { if (this.on <= 0) return; this.on -= dt; this.gut = Math.max(0, this.gut - dt / .95); const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (const k in SPR) { const [w, z] = SPR[k], x = this.x[k], v = this.v[k]; for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) { v[i] += (-w * w * x[i] - 2 * z * w * v[i]) * h; x[i] += v[i] * h; } } }
  pose(g, rider) {
    if (this.on <= 0) return; const B = rider.B; if (!B.Neck) return; g.updateWorldMatrix(true, false); const e = g.matrixWorld.elements, lf = v3(e[0], e[1], e[2]).normalize(), fw = v3(e[8], e[9], e[10]).normalize(), f = Math.min(1, this.on / .3), S = (b, x, m = 1) => { if (!b) return; rider.saved.push([b, b.quaternion.clone()]); const c = i => clamp(x[i], -1.1, 1.1) * m * f; spin(b, q.setFromAxisAngle(UP, c(1))); spin(b, q.setFromAxisAngle(lf, c(0))); spin(b, q.setFromAxisAngle(fw, c(2))); }, X = this.x, G = smooth(0, .3, this.gut) * .55;
    S(B.Spine, X.hip, .7); S(B.Spine, [G * .6, 0, 0]); S(B.Spine1, X.chest, .55); S(B.Spine1, [G * .6, 0, 0]); S(B.Spine2 || B.Spine1, X.chest, .45); S(B.Neck, X.head, .5); S(B.Head, X.head, .5); for (const [c, s] of [['L', 1], ['R', -1]]) { S(B[c + 'UpperArm'], [X.arm[0] - Math.abs(X.chest[0]) * .25 - G * .5, 0, X.arm[2] + s * (Math.abs(X.arm[0]) * .5 - G * .3)]); S(B[c + 'Forearm'], [-Math.abs(X.arm[0]) * .7 - G * 1.3, 0, 0]); }
  }
}
