// بالا و پایین رفتن از لبه‌های کوتاه (سکو، ایوان، نیمکت، لبه‌ی جکوزی) مثل آدم واقعی: حرکت ضبط‌شده است (CMU 15_02)،
// پا دقیق روی لبه می‌نشیند، پای دیگر سر جایش می‌ماند تا وزن منتقل شود، و لگن همراهش بالا یا پایین می‌رود
import * as T from 'three';
import { clamp, lerp, smooth, angDiff } from './util.js';
import { spin } from './gait.js';
import { v3, UP, wp, wq, put, limb, palm, hand } from './limbs.js';
export const LOW = .235, HIGH = .64, DROP = .78;
const at = (A, f) => { const i = clamp(Math.floor(f), 0, A.length - 1), j = Math.min(A.length - 1, i + 1); return A[i] + (A[j] - A[i]) * (f - i); }, q = new T.Quaternion();
// قاب‌های کلیپ: پای اول کنده می‌شود ۴، روی لبه می‌نشیند ۲۲، پای دوم کنده می‌شود ۲۸، از کنارش رد می‌شود ۴۱، آن طرف زمین می‌نشیند ۵۷، پای اول از لبه کنده می‌شود ۶۵، تمام ۷۵
const F1 = 22, F2 = 28, TOP = 41, F3 = 57, F4 = 65, END = 75, SW = [[-.36, -.355, -.35, -.28, -.18, -.06, .05, .16, .25, .32, .36], [-.5, -.49, -.45, -.36, -.23, -.06, .1, .27, .41, .5, .55]], /* فاصله‌ی پای آزاد از پای روی زمین در نیم‌چرخه‌ی راه رفتن و دویدن */ other = c => c === 'L' ? 'R' : 'L';
// یک قدم روی لبه. st: { k: 'u' بالا | 'd' پایین، s: پایی که قدم برمی‌دارد، x, z: جای نشستن پا در دنیا، y: بلندی تازه، y0: بلندی الان، e: [فاصله تا لبه، نرمال در عرض، نرمال در طول] }
export class Ledge {
  constructor(rig, g, from, h, st, r = 1.3) {
    const u = st.k === 'u', lead = u ? st.s : other(st.s); this.rig = rig; this.st = st; this.h = h; this.u = u; this.r = r; this.o = [from.x, from.y, from.z]; this.pos = [from.x, from.y, from.z]; this.sn = Math.sin(h); this.cs = Math.cos(h); this.sw = st.s; this.up = other(st.s); this.n = lead === 'L' ? 'Stp' : 'Stp2'; const C = rig.A?.[this.n], I = this.I = rig.A?.info[this.n]; this.done = !C; if (!C) return;
    const B = this.B = rig.bones || rig.find(); g.updateWorldMatrix(true, true); this.A = { L: this.loc(wp(B.LToe0)), R: this.loc(wp(B.RToe0)) }; if (st.ew) { const [x, z, a] = st.ew, X = Math.sin(a), Z = Math.cos(a); st.e = [(x - from.x) * X + (z - from.z) * Z, X * this.cs - Z * this.sn, X * this.sn + Z * this.cs]; } this.S = st.sp ? [(st.sp[0] - from.x) * this.cs - (st.sp[1] - from.z) * this.sn, (st.sp[0] - from.x) * this.sn + (st.sp[1] - from.z) * this.cs] : null; this.ry = {}; this.sl = rig.soles?.(); for (const c of ['L', 'R']) this.ry[c] = clamp(rig.L?.ft?.[c]?.h ?? .03, .005, .06);
    this.Zl = (st.x - from.x) * this.sn + (st.z - from.z) * this.cs; this.Xl = (st.x - from.x) * this.cs - (st.z - from.z) * this.sn; const dz = this.A[this.sw][2] - this.A[this.up][2], air = this.A[this.sw][1] - st.y0 - this.ry[this.sw] > .045, a = I[this.sw][2], b = I[this.up][2]; let f0 = u ? 4 : 40, e = 9; if (air || !u) for (let f = u ? 3 : 35; f <= (u ? 14 : 46); f++) { const w = Math.abs(a[f] - b[f] - dz); if (w < e) { e = w; f0 = f; } } else if (dz > -.25) f0 = 5; if (!u && !air) f0 = Math.min(f0, 41);
    this.f = this.f0 = f0; this.t = 0; this.fe = u ? TOP : st.run ? F3 + 9 : END; this.v = 0; this.dip = 0; this.L = rig.act(C, { in: .15, out: .2, hold: 1, r: 0, from: f0 / 30 }); this.H = Math.abs(st.y - st.y0); this.f4 = st.run ? 56 : lerp(F4, 57, smooth(.36, .58, this.H)); this.put();
  }
  loc(p) { const x = p.x - this.o[0], z = p.z - this.o[2]; return [x * this.cs - z * this.sn, p.y, x * this.sn + z * this.cs]; }
  world(x, y, z) { return v3(this.o[0] + this.cs * x + this.sn * z, y, this.o[2] - this.sn * x + this.cs * z); }
  // فاصله‌ی نقطه تا لبه در راستای راه؛ مثبت یعنی هنوز نرسیده
  edge(x) { const e = this.st.e; return e ? (e[0] - x * e[1]) / e[2] : 9; }
  // زمینِ زیر یک نقطه‌ی راه: پیش از لبه یا بعد از آن
  floorAt(x, z) { const s = this.st; return s.e ? z < this.edge(x) ? s.y0 : s.y : Math.min(s.y, s.y0); }
  // جای نوک هر پا در قاب f
  toe(c, f) {
    const { I, st, u, H, f0, Zl } = this, k0 = this.S && c === this.up ? smooth(0, .22, this.t) : 0, A0 = this.A[c], A = k0 ? [lerp(A0[0], this.S[0], k0), A0[1], lerp(A0[2], this.S[1], k0)] : A0, h = I.h, sw = c === this.sw, tz = I[c][2], ty = I[c][1], ry = this.ry[c], y0 = st.y0, y1 = st.y, sg = u ? 1 : -1; let x = A[0], y, z, ed;
    if (sw) { const fl = u ? F1 : F3, k = clamp((at(tz, f) - at(tz, f0)) / (at(tz, fl) - at(tz, f0)), 0, 1), g = u ? smooth(f0, lerp(f0, fl, .5), f) : smooth(47, fl, f), cl = u ? h * g : h * (1 - g), e = at(ty, f) - cl - .015, e0 = at(ty, f0) - (u ? 0 : h) - .015; x = lerp(A[0], this.Xl, smooth(0, 1, k)); z = lerp(A[2], Zl, k); y = y0 + sg * H * g + ry + e + (A[1] - y0 - ry - e0) * (1 - smooth(f0, f0 + 7, f)); if (f > fl) y = y1 + ry + Math.max(0, e); }
    else if (u && st.run) { const k = smooth(16, 43, f); x = lerp(A[0], this.Xl * -1, k); z = lerp(A[2], Zl, k); y = lerp(lerp(A[1], y0 + ry, smooth(f0, f0 + 6, f)), y1 + ry, smooth(16, 31, f)) + .2 * Math.sin(Math.PI * clamp((f - 16) / 29, 0, 1)); } // دویدن: پای عقب زودتر کنده می‌شود
    else if (st.run) { const k = smooth(50, F3 + 9, f); x = lerp(A[0], this.Xl * -1, k); z = lerp(A[2], Zl - .04, k); y = lerp(lerp(A[1], y0 + ry, smooth(f0, f0 + 6, f)), y1 + ry + .2, smooth(F3, F3 + 12, f)) + .12 * Math.sin(Math.PI * clamp((f - 50) / 18, 0, 1)); }
    else { const f1 = u ? F2 : this.f4, zl = at(I[this.sw][2], u ? F1 + 4 : F3 + 4), p0 = at(tz, f1), k = clamp((at(tz, f) - p0) / (zl - p0), 0, 1.6), g = u ? smooth(F2, 36, f) : smooth(f1 + 3, END + 3, f), cl = u ? h * g : h * (1 - g); z = A[2]; y = A[1]; if (f <= f1) y = lerp(A[1], y0 + ry, smooth(f0, f0 + 6, f)); else { z = A[2] + (Zl - A[2]) * k; x = lerp(A[0], this.Xl * -1, smooth(0, 1, k)); y = y0 + sg * H * g + ry + Math.max(0, at(ty, f) - cl - .03 * (1 - smooth(f1, f1 + 4, f)) - .015); } }
    // نوک پا تا از لبه بالاتر نرفته از آن رد نمی‌شود؛ پاشنه هم تا از لبه رد نشده پایین نمی‌رود
    if (st.e) ed = this.edge(x); if (!st.e) return [x, y, z]; if (u) z = Math.min(z, ed - (this.sl ? this.sl[c].toe.l + .018 : .1) + 2 * smooth(y1 + ry - .03, y1 + ry + .05, y)); else if (sw || f > this.f4) y = Math.max(y, y0 + ry + .055 * (sw ? smooth(f0, f0 + 5, f) : smooth(this.f4, this.f4 + 4, f)) - 2 * smooth(ed + .16, ed + .27, z));
    return [x, y, z];
  }
  put() {
    const { I, st, u, f, f0, Zl } = this, rz = I.z, S = f => u || f > TOP ? at(I.b, f) : 1, s = S(f), zt = at(I[this.sw][2], u ? F1 + 4 : F3 + 4); let z; if (u) { const z1 = Zl + rz[TOP] - zt; z = z1 * clamp((at(rz, f) - at(rz, f0)) / (rz[TOP] - at(rz, f0)), 0, 1); } else { const a = Zl + rz[F3] - zt, b = st.run ? Zl + .24 : Zl + rz[END] - zt, e = st.run ? F3 + 9 : END, m = clamp(this.A[this.up][2] - .02, 0, a * .7), q = Math.max(f0, TOP); z = f < q ? m * (at(rz, f) - at(rz, f0)) / (rz[q] - at(rz, f0)) : f < F3 ? lerp(f0 < TOP ? m : 0, a, (at(rz, f) - at(rz, q)) / (rz[F3] - at(rz, q))) : st.run ? lerp(a, b, (f - F3) / (e - F3)) : lerp(a, b, (at(rz, f) - rz[F3]) / (rz[END] - rz[F3])); }
    const y = u ? lerp(st.y0, st.y, s) : lerp(st.y, st.y0, s), k = 1 - smooth(f0, f0 + 8, f), yb = u ? lerp(st.y0, st.y, S(f0)) : lerp(st.y, st.y0, S(f0)), w = this.world(this.Xl * .25 * smooth(f0, this.fe, f), 0, z); this.pos = [w.x, y + (this.o[1] - yb) * k, w.z]; this.z = z;
  }
  // خروجی: صدای نشستن پا یا 'end'
  step(dt) {
    if (this.done) return 'end'; this.t += dt; const f = this.f, z0 = this.z, r = this.r * (this.u ? 1 : f > F3 + 2 ? 1.45 : 1); this.f = Math.min(this.fe, f + dt * 30 * r); this.L.t = this.f / 30; this.put(); if (dt > 0) this.v = (this.z - z0) / dt; const hit = this.u ? F1 : F3, s = f < hit && this.f >= hit ? 1 : 0; if (this.f >= this.fe) { this.done = true; return 'end'; } return s;
  }
  // پایان: بدن از همان جای قدم به راه رفتن می‌رسد، پای روی زمین همان‌جا می‌ماند
  finish(v, g) {
    const R = this.rig, B = this.B; this.L.end = 1; this.L.out = v > .1 ? .2 : .32; R.in = null; if (v > .1) { const a = this.loc(wp(B[this.sw + 'Toe0'])), b = this.loc(wp(B[this.up + 'Toe0'])), T0 = SW[v > 2.6 ? 1 : 0], d = clamp(b[2] - a[2], T0[1], T0[10]); let i = 1; while (i < 9 && T0[i + 1] < d) i++; R.one = null; R.ph = ((this.sw === 'L' ? 0 : .5) + (i + (d - T0[i]) / (T0[i + 1] - T0[i])) * .05) % 1; R.v = R.pk = v; R.k = 1e4; R.loop(v, 0, 0); } else { R.k = 12; R.still('Idle', .24); }
    if (!R.L || !g) return; R.L.dip = -this.dip; const S = R.L.ft ||= { L: { d: 0, x: 0, z: 0, n: 0, h: 9 }, R: { d: 0, x: 0, z: 0, n: 0, h: 9 } }; for (const c of ['L', 'R']) { const o = S[c], t = wp(B[c + 'Toe0']); o.x = o.z = o.d = o.n = 0; o.px = t.x; o.pz = t.z; o.sp = c === this.sw ? 0 : 2; o.lk = c === this.sw ? [t.x, t.z] : null; }
  }
  cut() { if (this.L) { this.L.end = 1; this.L.out = .15; } this.done = true; }
  // بعد از rig.update: پاها روی جای خودشان، زانو و لگن همراهشان
  pose(rd, g) {
    const B = this.B; if (!B?.LFoot || !this.L || this.L.w <= 0) return; g.updateWorldMatrix(true, true); const f = this.f, sv = rd.saved, D = {}, fw = v3(this.sn, 0, this.cs), lf = v3(this.cs, 0, -this.sn), keep = b => b && sv.push([b, b.quaternion.clone()]); let low = 0;
    // لبه‌ی بلند: تنه کمی جلو می‌آید و دست روی زانو می‌نشیند
    const big = this.u ? smooth(.42, .58, this.H) : 0, pu = big * smooth(8, 19, f) * (1 - smooth(29, 38, f)); if (pu > .01) for (const [n, a] of [['Spine', .16], ['Spine1', .14], ['Neck', -.12]]) if (B[n]) { keep(B[n]); spin(B[n], q.setFromAxisAngle(lf, a * pu)); }
    for (const c of ['L', 'R']) { const F = B[c + 'Foot'], t = wp(B[c + 'Toe0']), a = wp(F), up_ = a.clone().sub(t), ang = Math.atan2(up_.y, -up_.dot(fw)), rot = Math.max(0, ang - 1.2), d = this.toe(c, f), hl = Math.max(0, -Math.sin(Math.atan2(a.y - t.y, Math.hypot(a.x - t.x, a.z - t.z)) - (this.sl?.[c].ha ?? .623)) * (this.sl ? this.sl[c].d + this.sl[c].b : .2)), gy = this.floorAt(d[0], d[2]); d[1] = Math.max(d[1], gy + this.ry[c] + hl); if (rot > 0) { up_.applyAxisAngle(lf, -rot); a.copy(t).add(up_); } /* پا بیشتر از ۷۰ درجه روی پنجه بلند نمی‌شود */ const G = this.world(...d).sub(t).add(a), hp = wp(B[c + 'Thigh']), k = wp(B[c + 'Calf']), l = (hp.distanceTo(k) + k.distanceTo(a)) * .997, w = Math.hypot(G.x - hp.x, G.z - hp.z), v = hp.y - G.y; D[c] = [wp(F), G, k, hp, rot]; low = Math.max(low, Math.min(.22, v - Math.sqrt(Math.max(.05, l * l - w * w)))); }
    this.dip += (low - this.dip) * .5; if (this.dip > .002) { const P = B.P; this.rig.pel ||= P.position.clone(); P.parent.updateWorldMatrix(true, false); const w = wp(P); w.y -= this.dip; P.position.copy(P.parent.worldToLocal(w)); P.updateWorldMatrix(false, true); }
    // پایی که هنوز روی سطح بالاست با همان سطح سنجیده می‌شود، نه با گودی جلوی پنجه
    const gf = c => { const b = this.toe(c, f), lb = this.floorAt(b[0], b[2]); return (x, z) => { const d = this.loc(v3(x, 0, z)), l = this.floorAt(d[0], d[2]); return b[1] > l + .12 && b[1] < lb + .12 ? Math.max(l, lb) : b[1] < l - .02 ? lb : l; }; };
    for (const c of ['L', 'R']) { const th = B[c + 'Thigh'], cf = B[c + 'Calf'], F = B[c + 'Foot'], [a, G, k, hp, rot] = D[c], r = wq(F); if (rot > 0) r.premultiply(q.setFromAxisAngle(lf, -rot)); for (const b of [th, cf, F]) keep(b); limb(th, cf, F, G, k.clone().addScaledVector(hp, -.5).addScaledVector(a, -.5).multiplyScalar(4).addScaledVector(fw, .3)); put(F, r); const un = this.rig.under(c, wp(F), r, gf(c)); if (un > .001) { limb(th, cf, F, G.setY(G.y + un), wp(cf).addScaledVector(hp, -.5).addScaledVector(a, -.5).multiplyScalar(4).addScaledVector(fw, .3)); put(F, r); } }
    { const q0 = { L: gf('L'), R: gf('R') }; this.rig.toes((x, z, c) => q0[c](x, z), sv); }
    if (pu > .01 && rd.B.LHand) { const c = this.sw, H = ['UpperArm', 'Forearm', 'Hand'].map(n => rd.B[c + n]), q0 = H.map(b => b.quaternion.clone()), kn = wp(B[c + 'Calf']), hp = wp(B[c + 'Thigh']), d = kn.clone().sub(hp).normalize(), nr = UP.clone().addScaledVector(d, -d.y).normalize(), x = c === 'L' ? 1 : -1; H.forEach(keep); limb(...H, kn.clone().addScaledVector(d, -.15).addScaledVector(nr, .1), v3(0, .1, 0).addScaledVector(lf, x).addScaledVector(fw, -.5)); const h = palm(rd, c, d.clone().addScaledVector(lf, -x * .25).normalize(), nr.clone().negate()); if (h) hand(rd.B, c, h, .5); H.forEach((b, i) => b.quaternion.slerpQuaternions(q0[i], b.quaternion.clone(), pu)); H[0].updateWorldMatrix(false, true); }
  }
}
// ───── لبه‌ی جلوی پای بازیکن ─────
export function makeLedges({ P, W, cars, MV, rig, rider, hero, snd }) {
  let L = null, last = null, lt = 9, sent = null, wall = null;
  const inside = (c, x, z) => c.r ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && (!c.o || W.inBox(c, x, z, 0));
  // بلندترین سطحی که با یک قدم بلند می‌شود رویش ایستاد
  const lvl = (x, z, y) => { let g = MV.floor(x, z, y, 0); for (const c of W.nearColliders(x, z)) { if (c.off || !c.s || c.car) continue; const t = c.y + c.h; if (t > g && t <= y + HIGH + .03 && inside(c, x, z)) g = t; } return g; };
  // اولین لبه در راستای h تا فاصله‌ی max: { d فاصله، dy بلندی، y سطح تازه، n نرمال رو به بالا }
  const scan = (x, z, y, h, max) => {
    const s = Math.sin(h), c = Math.cos(h), at = d => lvl(x + s * d, z + c * d, y); let p = at(0), d0 = 0; for (let d = .1; d <= max; d += .1) { const g = at(d); if (Math.abs(g - p) > .17) { let a = d0, b = d, ga = p, gb = g; for (let i = 0; i < 5; i++) { const m = (a + b) / 2, gm = at(m); if (Math.abs(gm - ga) > Math.abs(gb - gm)) { b = m; gb = gm; } else { a = m; ga = gm; } } if (Math.abs(gb - ga) >= LOW) { const e = (a + b) / 2, X = x + s * e, Z = z + c * e, m = (ga + gb) / 2; let nx = 0, nz = 0; for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, k = lvl(X + Math.sin(t) * .09, Z + Math.cos(t) * .09, y) > m ? 1 : -1; nx += Math.sin(t) * k; nz += Math.cos(t) * k; } const l = Math.hypot(nx, nz) || 1; return { d: e, dy: gb - ga, y0: ga, y: gb, n: [nx / l, nz / l] }; } } p = g; d0 = d; } return null;
  };
  const free = (x, z, r, y) => { const p = W.push(x, z, r, y + .1, 1); return !(p && Math.hypot(p[0], p[1]) > .03) && !cars.some(o => Math.abs(o.y - y) < 1.8 && Math.hypot(o.x - x, o.z - z) < o.L / 2 + 1 && o.gap(x, z).d < r); };
  // آیا همین حالا باید قدم بلند برداشت؟ v سرعت، len طول قدم عادی
  function tryAt(h, v, r = 1.35, lim = 99) {
    const R = rig(); if (L || !R.A?.Stp || P.air || P.swim) return 0; const run = v > 2.6, len = clamp(v * .5, .42, run ? 1.15 : .8), E = scan(P.x, P.z, P.y, h, len + .62); if (!E || E.d > lim || Math.abs(lvl(P.x, P.z, P.y) - P.y) > .3) return 0; const up = E.dy > 0, H = Math.abs(E.dy); 
    let sg = up ? 1 : -1, ca = (Math.sin(h) * E.n[0] + Math.cos(h) * E.n[1]) * sg; const p = E.d * ca, stop = () => { if (!up) return 0; wall = { n: E.n, p, x: P.x, z: P.z }; return ca > .8 && p < .62 ? 'shut' : 'wall'; }; if (up ? E.y - P.y > HIGH + .02 : H > DROP || H < .25) return stop(); if (ca < .3) return stop(); const hn = Math.atan2(E.n[0] * sg, E.n[1] * sg), off = clamp(angDiff(hn, h), -.6, .6); h = hn + off; const s = Math.sin(h), c = Math.cos(h), nz = (s * E.n[0] + c * E.n[1]) * sg, nx = (c * E.n[0] - s * E.n[1]) * sg, B = R.bones || R.find(), ft = R.L?.ft, tz = {}, tx = {}, pl = {};
    for (const k of ['L', 'R']) { const t = wp(B[k + 'Toe0']); tz[k] = (t.x - P.x) * s + (t.z - P.z) * c; tx[k] = (t.x - P.x) * c - (t.z - P.z) * s; pl[k] = ft?.[k] ? !!ft[k].lk : t.y - P.y < .07; }
    let sw = lt < .12 && last ? other(last) : pl.L && !pl.R ? 'R' : pl.R && !pl.L ? 'L' : tz.L < tz.R ? 'L' : 'R', st = other(sw); const zE = x => (p - x * nx) / nz, rel = tz[sw] - tz[st], still = v < .35, root = p / nz, tl = R.soles?.()?.[sw].toe.l ?? .085, late = up ? root < .36 || tz[sw] + tl + .06 > zE(tx[sw]) : root < .1; if (!late && !still && rel > .12) return 0; if (still ? root > (up ? .6 : .34) : tz[st] + len + (up ? .12 : .02) < zE(tx[st]) && !late) return 0;
    // جای نشستن پا روی سطح تازه: زیر پا صاف باشد و برای کل بدن جا باشد
    const land = (S, X) => { const ed = zE(X), a = S + (up ? .26 : .34); for (const g of up ? [.21, .17, .28, .13] : [.26, .34, .23]) { const z = clamp(a, ed + g, Math.max(ed + g, S + (run ? 1.15 : .95))), x = P.x + s * z + c * X, y = P.z + c * z - s * X; const g0 = lvl(x, y, Math.max(E.y, up ? P.y : E.y)), q = g0 - E.y; /* زیر سکو گاهی یک لبه‌ی باریک هست؛ پا روی زمینِ بعد از آن می‌نشیند */ if ((up ? Math.abs(q) < .13 : q < .13 && P.y - g0 < DROP) && free(x, y, .13, g0) && free(P.x + s * z, P.z + c * z, .27, g0)) return z; } return 0; };
    const Xl = sw === 'L' ? .085 : -.085, gap = zE(tx[st]) - tz[st], y0 = lvl(P.x + s * tz[st] + c * tx[st], P.z + c * tz[st] - s * tx[st], P.y), at = (z, X) => [P.x + s * z + c * X, P.z + c * z - s * X];
    // قدم کوتاهِ تنظیم: پا اول نزدیک لبه گذاشته می‌شود، بعد قدم بلند
    if (!run && gap > (up ? .5 : .36)) { const z = zE(Xl) - (up ? .13 : .07), [X, Y] = at(z, Xl); if (!land(z, -Xl)) return stop(); if (free(X, Y, .1, y0)) return go(h, { k: 'u', s: sw, x: X, z: Y, y: lvl(X, Y, P.y), y0, e: null }, r * 1.25); }
    const Z = land(tz[st], Xl); if (!Z) return stop(); const [X, Y] = at(Z, Xl); return go(h, { k: up ? 'u' : 'd', s: sw, x: X, z: Y, y: lvl(X, Y, Math.max(E.y, up ? P.y : E.y)), y0, e: [p, nx, nz], run }, run ? r * 1.45 : r);
  }
  function go(h, st, r) { const l = new Ledge(rig(), hero, P, h, st, r); if (l.done) return 0; L = l; L.h0 = P.h; const e = st.e, N = e && [Math.sin(h) * e[2] + Math.cos(h) * e[1], Math.cos(h) * e[2] - Math.sin(h) * e[1]], A = l.A[l.up], s = l.world(A[0], 0, A[2]); sent = [h, st.k === 'u' ? 1 : 0, st.s === 'L' ? 1 : 0, st.x, st.z, st.y, st.y0, r, e ? P.x + N[0] * e[0] : 0, e ? P.z + N[1] * e[0] : 0, e ? Math.atan2(N[0], N[1]) : 99, s.x, s.z].map(a => Math.round(a * 1000) / 1000); MV.mark(sent); return 1; }
  const api = {
    get on() { return !!L; }, get cur() { return L; }, lvl, scan, go, free, tryAt,
    // خروجی: null یعنی دست این حرکت نیست؛ 'end' پایان
    step(dt) { lt += dt; if (!L) return null; const e = L.step(dt); [P.x, P.y, P.z] = L.pos; P.h = L.h0 + angDiff(L.h0, L.h) * smooth(0, .3, L.t); if (e === 1) snd?.(L.u ? 1 : 1.25); return e; },
    finish(v) { if (!L) return; last = L.sw; lt = 0; L.finish(v, hero); L = null; },
    stop() { L?.cut(); L = null; },
    pose() { L?.pose(rider(), hero); },
    // بدون قدم بلند، کسی از لبه بالا کشیده نمی‌شود: مثل دیوار جلویش را می‌گیرد
    block(x0, z0) { if (wall) { const w = wall; wall = null; const d = w.p - (P.x - w.x) * w.n[0] - (P.z - w.z) * w.n[1], m = Math.min(.4 - d, .1); if (m > 0) { P.x -= w.n[0] * m; P.z -= w.n[1] * m; } } // بدن از لبه‌های بلند به اندازه‌ی شانه فاصله می‌گیرد تا پا داخلشان نرود
      { let a = 0, b = 0; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, u = Math.sin(t), v = Math.cos(t); if (MV.floor(P.x + u * .32, P.z + v * .32, P.y, 0) - P.y > .34) { a += u; b += v; } } const l = Math.hypot(a, b); if (l > .3 && MV.floor(P.x - a / l * .06, P.z - b / l * .06, P.y, 0) - P.y > -.3) { P.x -= a / l * .06; P.z -= b / l * .06; } }
      const g = MV.floor(P.x, P.z, P.y); if (g - P.y < .34) return false; const ok = (x, z) => MV.floor(x, z, P.y) - P.y < .34; if (ok(P.x, z0)) P.z = z0; else if (ok(x0, P.z)) P.x = x0; else { P.x = x0; P.z = z0; } return true; }
  }; MV.off = () => api.stop(); MV.wall = h => { const E = scan(P.x, P.z, P.y, h, 1.2); return E && E.dy > 0 ? { d: E.d, dy: E.y - P.y, y: E.y } : null; }; return api;
}
