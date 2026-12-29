// افتادن واقعی: بدن هفده نقطه‌ی سنگین دارد که با استخوان‌ها به هم بسته‌اند؛ به زمین و دیوار می‌خورد، سُر می‌خورد و می‌ایستد.
// بعد آدم خودش بلند می‌شود: اگر به پشت افتاده اول می‌نشیند، اگر به شکم افتاده با دست خودش را بالا می‌کشد.
import * as T from 'three';
import { spin } from './gait.js';
import { clamp, lerp, smooth } from './util.js';
import { v3, UP, wp, wq, put, boneQ, limb, key } from './limbs.js';
const H = 1 / 100, r = new T.Quaternion(), m4 = new T.Matrix4();
// شعاع هر نقطه و سهمش از سنگینی
const PT = { P: [.115, 5], HL: [.1, 3], HR: [.1, 3], C: [.12, 5], N: [.07, 2], T: [.1, 2.4], SL: [.075, 2.2], SR: [.075, 2.2], EL: [.05, 1], ER: [.05, 1], WL: [.045, .8], WR: [.045, .8], KL: [.065, 1.6], KR: [.065, 1.6], FL: [.075, 1.2], FR: [.075, 1.2] }, K = Object.keys(PT);
const RIGID = [['P', 'HL'], ['P', 'HR'], ['HL', 'HR'], ['P', 'C'], ['C', 'N'], ['C', 'SL'], ['C', 'SR'], ['SL', 'SR'], ['N', 'SL'], ['N', 'SR'], ['N', 'T'], ['HL', 'KL'], ['HR', 'KR'], ['KL', 'FL'], ['KR', 'FR'], ['SL', 'EL'], ['SR', 'ER'], ['EL', 'WL'], ['ER', 'WR']];
const SOFT = [['HL', 'SL', .25], ['HR', 'SR', .25], ['HL', 'SR', .25], ['HR', 'SL', .25], ['HL', 'C', .3], ['HR', 'C', .3], ['T', 'C', .2], ['T', 'SL', .12], ['T', 'SR', .12]];
// حداقل فاصله: زانو و آرنج تا آخر جمع نمی‌شوند، سر توی سینه نمی‌رود، پاها از هم رد نمی‌شوند
const MIN = [['HL', 'FL', .3], ['HR', 'FR', .3], ['SL', 'WL', .2], ['SR', 'WR', .2], ['KL', 'KR', .16], ['FL', 'FR', .13], ['T', 'KL', .46], ['T', 'KR', .46], ['C', 'KL', .36], ['C', 'KR', .36], ['P', 'T', .42], ['WL', 'P', .17], ['WR', 'P', .17], ['WL', 'C', .16], ['WR', 'C', .16]];
const basis = (rt, up) => { const Y = up.clone().normalize(), X = rt.clone().addScaledVector(Y, -rt.dot(Y)).normalize(); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(X, Y, v3().crossVectors(X, Y))); };
export class Ragdoll {
  // X: { g, rider, floor(x,z,y), push(x,z,r,y) }؛ v سرعت پرت شدن، w چرخش اولیه (بردار)
  constructor(X, v, w = v3()) {
    Object.assign(this, X); const B = this.B = X.rider.B; this.t = 0; this.still = 0; this.acc = 0; this.hits = []; X.g.updateWorldMatrix(true, true); const p = this.p = {}, at = n => wp(B[n]); if (!B.LFoot || !B.LHand || !B.Neck || !B.Pelvis) { this.bad = 1; return; }
    p.HL = at('LThigh'); p.HR = at('RThigh'); p.P = p.HL.clone().add(p.HR).multiplyScalar(.5).addScaledVector(UP, .04); p.N = at('Neck'); p.SL = at('LUpperArm'); p.SR = at('RUpperArm'); p.C = p.SL.clone().add(p.SR).multiplyScalar(.5).lerp(p.P, .28); { const h = B.Head ? at('Head') : p.N.clone().addScaledVector(UP, .1), d = h.clone().sub(p.N).normalize(); p.T = h.addScaledVector(d, .1); } for (const c of ['L', 'R']) { p['E' + c] = at(c + 'Forearm'); p['W' + c] = at(c + 'Hand'); p['K' + c] = at(c + 'Calf'); p['F' + c] = at(c + 'Foot'); }
    const d = (a, b) => p[a].distanceTo(p[b]); this.R = RIGID.map(([a, b]) => [a, b, d(a, b)]); const tall = d('P', 'N'); this.S = SOFT.map(([a, b, k]) => [a, b, d(a, b), k]); this.k = tall / .5;
    // جهت اولیه‌ی لگن، سینه و سر نسبت به نقطه‌ها؛ بعد با همان نسبت برمی‌گردد
    const q0 = (n, b) => b.clone().invert().multiply(wq(B[n])); this.Q = { Pelvis: q0('Pelvis', this.hipB()), Head: B.Head && q0('Head', this.headB()) }; for (const n of ['Spine', 'Spine1', 'Spine2', 'Neck']) if (B[n]) this.Q[n] = q0(n, this.mid(n)); this.hq = {}; for (const c of ['L', 'R']) for (const n of ['Hand', 'Foot']) this.hq[c + n] = B[c + n].quaternion.clone(); this.sc = X.g.scale.x;
    const com = p.P.clone().lerp(p.C, .5); this.q = {}; for (const k of K) { const e = v.clone().add(v3().crossVectors(w, p[k].clone().sub(com))); this.q[k] = p[k].clone().addScaledVector(e, -H); }
  }
  hipB() { const p = this.p; return basis(p.HL.clone().sub(p.HR), p.C.clone().sub(p.P)); }
  chestB() { const p = this.p; return basis(p.SL.clone().sub(p.SR), p.N.clone().sub(p.P)); }
  headB() { const p = this.p; return basis(p.SL.clone().sub(p.SR), p.T.clone().sub(p.N)); }
  mid(n) { return this.hipB().slerp(this.chestB(), { Spine: .35, Spine1: .7, Spine2: 1, Neck: 1 }[n]); }
  step(dt) {
    if (this.bad) return true; this.t += dt; this.acc = Math.min(.05, this.acc + dt); const p = this.p, q = this.q; this.hits.length = 0; let fast = 0;
    while (this.acc >= H) {
      this.acc -= H; for (const k of K) { const a = p[k], b = q[k], x = a.x, y = a.y, z = a.z, D = .9985; a.x += (a.x - b.x) * D; a.y += (a.y - b.y) * D - 9.8 * H * H; a.z += (a.z - b.z) * D; b.set(x, y, z); }
      const pull = (a, b, L, s, only) => { const A = p[a], C = p[b], dx = C.x - A.x, dy = C.y - A.y, dz = C.z - A.z, d = Math.hypot(dx, dy, dz) || 1e-6; if (only && d >= L) return; const ma = PT[a][1], mb = PT[b][1], e = (d - L) / d * s / (ma + mb); A.x += dx * e * mb; A.y += dy * e * mb; A.z += dz * e * mb; C.x -= dx * e * ma; C.y -= dy * e * ma; C.z -= dz * e * ma; };
      const f = v3(0, 0, 1).applyQuaternion(this.hipB()), cf = v3(0, 0, 1).applyQuaternion(this.chestB());
      const on = new Set(); for (let i = 0; i < 7; i++) {
        for (const [a, b, L] of this.R) pull(a, b, L, 1); for (const [a, b, L, s] of this.S) pull(a, b, L, s); for (const [a, b, L] of MIN) pull(a, b, L * this.k, .6, 1);
        // زانو فقط رو به جلو و آرنج فقط رو به عقب خم می‌شود
        for (const c of ['L', 'R']) for (const [a, b, e, d, s] of [['H', 'K', 'F', f, 1], ['S', 'E', 'W', cf, -1]]) { const A = p[a + c], M = p[b + c], E = p[e + c], L = E.clone().sub(A), u = clamp(M.clone().sub(A).dot(L) / (L.lengthSq() || 1), 0, 1), o = M.clone().sub(A).addScaledVector(L, -u), k = o.dot(d) * s; if (k < .012) { const z = (.012 - k) * .5 * s; M.addScaledVector(d, z); A.addScaledVector(d, -z * .3); E.addScaledVector(d, -z * .5); } }
        // زمین: توی خاک فرو نمی‌رود و اصطکاک سرعتش را می‌گیرد
        for (const k of K) { const a = p[k], b = q[k], R = PT[k][0], G = this.floor(a.x, a.z, a.y) + R; if (a.y < G) { const vy = (b.y - a.y) / H; if (!i && vy > 1.6) this.hits.push([k, vy, a.x, a.y, a.z]); a.y = G; on.add(k); if (b.y < a.y) b.y = a.y; else b.y = a.y + (b.y - a.y) * .12; } }
      }
      // اصطکاک آسفالت: سُر می‌خورد و کم‌کم می‌ایستد، نه یک‌دفعه
      if (on.size) { const dv = 8.8 * H * H * Math.min(3.2, 16 / on.size); for (const k of on) { const a = p[k], b = q[k], x = a.x - b.x, z = a.z - b.z, l = Math.hypot(x, z); if (l < 1e-7) continue; const m = Math.min(1, dv / l + .004); b.x += x * m; b.z += z * m; } }
      for (const k of ['P', 'C', 'T', 'KL', 'KR', 'WL', 'WR']) { const a = p[k], b = q[k], w = this.push(a.x, a.z, PT[k][0], a.y - .1); if (w) { const l = Math.hypot(w[0], w[1]); if (l > 1e-4) { const nx = w[0] / l, nz = w[1] / l, vx = (a.x - b.x) / H, vz = (a.z - b.z) / H, vn = vx * nx + vz * nz, m = Math.min(l, .03); a.x += nx * m; a.z += nz * m; b.x += nx * m; b.z += nz * m; if (vn < 0) { if (vn < -2.4) this.hits.push([k, -vn, a.x, a.y, a.z]); b.x = a.x - (vx - nx * vn * 1.18) * .82 * H; b.z = a.z - (vz - nz * vn * 1.18) * .82 * H; } } } }
    }
    for (const k of ['P', 'C', 'T', 'KL', 'KR']) fast = Math.max(fast, p[k].distanceTo(q[k]) / H); this.v = fast; this.still = fast < .55 ? this.still + dt : 0; return this.t > .7 && this.still > .45 || this.t > 5.5;
  }
  // حالت نقطه‌ها روی استخوان‌ها
  pose() {
    const B = this.B, p = this.p, g = this.g, sv = this.rider.saved; if (this.bad) return; for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) if (B[n]) sv.push([B[n], B[n].quaternion.clone()]); for (const c of ['L', 'R']) for (const n of ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot']) sv.push([B[c + n], B[c + n].quaternion.clone()]);
    g.scale.setScalar(this.sc); const hb = this.hipB(); g.updateWorldMatrix(true, true); put(B.Pelvis, hb.clone().multiply(this.Q.Pelvis)); for (const n of ['Spine', 'Spine1', 'Spine2', 'Neck']) if (B[n]) put(B[n], this.mid(n).multiply(this.Q[n])); if (B.Head) put(B.Head, this.headB().multiply(this.Q.Head));
    { const a = wp(B.LThigh).add(wp(B.RThigh)).multiplyScalar(.5), to = p.HL.clone().add(p.HR).multiplyScalar(.5); g.position.add(g.parent.worldToLocal(to).sub(g.parent.worldToLocal(a))); g.updateWorldMatrix(true, true); }
    const f = v3(0, 0, 1).applyQuaternion(hb), cf = v3(0, 0, 1).applyQuaternion(this.chestB()); for (const c of ['L', 'R']) for (const [a, b, e, A, M, E, d] of [['Thigh', 'Calf', 'Foot', 'H', 'K', 'F', f], ['UpperArm', 'Forearm', 'Hand', 'S', 'E', 'W', cf.clone().negate()]]) { const o = p[A + c], z = p[E + c], md = o.clone().lerp(z, .5), pole = p[M + c].clone().sub(md).addScaledVector(d, .03); limb(B[c + a], B[c + b], B[c + e], z, pole); B[c + e].quaternion.copy(this.hq[c + e]); B[c + e].updateWorldMatrix(false, true); }
  }
  // جهت بدن وقتی آرام گرفت: رو به بالا یا پایین، و زاویه‌ی سر به پا
  rest() { const p = this.p, up = v3(0, 0, 1).applyQuaternion(this.chestB()).y > -.05, d = up ? p.P.clone().sub(p.N) : p.N.clone().sub(p.P); return { up, yaw: Math.atan2(d.x, d.z), at: p.P.clone() }; }
}
// ───── بلند شدن ─────
const UPK = { L: 2.35, hip: [[0, [0, .13, 0]], [.55, [0, .125, .03]], [.95, [0, .2, .14]], [1.25, [0, .4, .33]], [1.5, [0, .52, .4]], [2.1, [0, .9, .42]], [2.35, [0, .93, .42]]], pit: [[0, -1.5], [.3, -1.15], [.62, -.35], [.95, .25], [1.25, .62], [1.55, .62], [2.05, .1], [2.3, 0]], sp: [[0, 0], [.35, .28], [.8, .3], [1.3, .28], [2.2, 0]], end: .42,
  L_: [[0, [.12, .09, .72]], [.45, [.15, .09, .42]]], R_: [[0, [-.12, .09, .78]], [.55, [-.15, .09, .44]]], hL: [[0, [.36, .06, -.2]], [.35, [.34, .045, -.3]], [.85, [.3, .05, -.16]], [1.2, [.25, .48, .56]], [1.75, [.21, .62, .5]], [2.2, [.27, .82, .44]]], hR: [[0, [-.38, .06, -.12]], [.35, [-.33, .045, -.28]], [.8, [-.3, .05, -.18]], [1.25, [-.25, .48, .58]], [1.7, [-.21, .6, .5]], [2.2, [-.27, .82, .44]]] };
const PRK = { L: 2.45, hip: [[0, [0, .13, 0]], [.4, [0, .2, -.05]], [.8, [0, .42, -.12]], [1.15, [0, .5, -.02]], [1.5, [0, .55, .08]], [2.1, [0, .9, .16]], [2.45, [0, .93, .17]]], pit: [[0, 1.5], [.4, 1.2], [.8, .95], [1.15, .72], [1.5, .5], [2.05, .1], [2.35, 0]], sp: [[0, -.1], [.45, -.35], [.85, .05], [1.3, .2], [2.2, 0]], end: .17,
  L_: [[0, [.13, .08, -.76]], [.45, [.13, .08, -.68]], [.85, [.13, .08, -.52]], [1.55, [.13, .09, -.44]], [1.95, [.13, .11, .1]], [2.1, [.13, .1, .15]]], R_: [[0, [-.13, .08, -.74]], [.7, [-.13, .08, -.55]], [.95, [-.14, .2, -.1]], [1.15, [-.14, .1, .24]]], hL: [[0, [.3, .05, .42]], [.3, [.27, .045, .4]], [1.05, [.25, .05, .42]], [1.4, [.2, .42, .4]], [1.85, [.24, .68, .34]], [2.3, [.27, .82, .2]]], hR: [[0, [-.3, .05, .44]], [.3, [-.27, .045, .4]], [.95, [-.25, .05, .4]], [1.25, [-.17, .52, .36]], [1.7, [-.19, .62, .36]], [2.3, [-.27, .82, .2]]] };
export class GetUp {
  constructor(X, rag) { Object.assign(this, X); const e = rag.rest(); this.k = e.up ? UPK : PRK; this.up = e.up; this.yaw = e.yaw; this.at = e.at; this.t = 0; this.L = this.k.L; const s = Math.sin(e.yaw), c = Math.cos(e.yaw); this.end = [e.at.x + s * this.k.end, e.at.z + c * this.k.end]; this.snap = rag; this.y = X.floor(e.at.x, e.at.z, e.at.y); }
  update(dt) {
    this.t = Math.min(this.L, this.t + dt); const t = this.t, K = this.k, g = this.g, rd = this.rider, B = rd.B, sv = rd.saved, w0 = 1 - smooth(0, .5, t); let S0 = null;
    if (w0 > 0) { this.snap.pose(); S0 = { p: g.position.clone(), q: g.quaternion.clone(), b: new Map(sv.map(([b]) => [b, b.quaternion.clone()])) }; rd.undo(); }
    for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) if (B[n]) sv.push([B[n], B[n].quaternion.clone()]); for (const c of ['L', 'R']) for (const n of ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot']) sv.push([B[c + n], B[c + n].quaternion.clone()]);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), W = ([x, y, z]) => { const X = this.at.x + c * x + s * z, Z = this.at.z - s * x + c * z; return v3(X, lerp(this.y, this.floor(X, Z, this.y + .4), .9) + y, Z); }, fw = v3(s, 0, c), lf = v3(c, 0, -s), hp = key(K.hip, t), pit = key(K.pit, t), sp = key(K.sp, t), out = smooth(this.L - .55, this.L, t);
    g.scale.setScalar(lerp(this.snap.sc || 1, 1, smooth(.2, 1.6, t))); g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(r.setFromAxisAngle(UP, this.yaw)); g.position.copy(g.parent.worldToLocal(W([hp[0], 0, hp[2]]))); g.updateWorldMatrix(true, true); const Sp = (n, a) => { if (B[n] && a) spin(B[n], r.setFromAxisAngle(lf, a)); };
    Sp('Pelvis', pit); Sp('Spine', sp * .4); Sp('Spine1', sp * .4); Sp('Spine2', sp * .2); Sp('Neck', clamp(-pit * .3 - sp * .3 + .12 * Math.sin(Math.PI * clamp(t / this.L, 0, 1)), -.5, .5));
    { const a = wp(B.LThigh).add(wp(B.RThigh)).multiplyScalar(.5); g.position.add(g.parent.worldToLocal(W(hp)).sub(g.parent.worldToLocal(a))); g.updateWorldMatrix(true, true); }
    for (const [q, T0, x] of [['L', K.L_, 1], ['R', K.R_, -1]]) { const P0 = key(T0, t), kneel = !this.up && P0[2] < -.2 ? 1 : 0, to = W(P0), a0 = B[q + 'Foot']; limb(B[q + 'Thigh'], B[q + 'Calf'], a0, to, this.up ? v3(0, 1, 0).addScaledVector(fw, .55).addScaledVector(lf, x * .22) : fw.clone().addScaledVector(UP, kneel ? -.25 : .35).addScaledVector(lf, x * .16)); const a = kneel ? 1.05 : 0, f = fw.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP, -Math.sin(a)), d = UP.clone().multiplyScalar(-Math.cos(a)).addScaledVector(fw, -Math.sin(a)); put(a0, boneQ(d, v3().crossVectors(d, f))); }
    for (const [q, T0, x] of [['L', K.hL, 1], ['R', K.hR, -1]]) { const b = ['UpperArm', 'Forearm', 'Hand'].map(n => B[q + n]), q0 = b.map(e => e.quaternion.clone()), P0 = key(T0, t), low = P0[1] < .12; limb(...b, W([P0[0], P0[1] + (low ? .04 : 0), P0[2]]), fw.clone().multiplyScalar(-.7).addScaledVector(lf, x * .8)); if (low) { const d = fw.clone().addScaledVector(lf, x * .5).addScaledVector(UP, -.25).normalize(), pn = UP.clone().negate(); const h = this.palm?.(rd, q, d, pn); if (h) put(b[2], h); } if (out > 0) b.forEach((e, i) => e.quaternion.slerp(q0[i], out)); b[0].updateWorldMatrix(false, true); }
    if (S0) { g.position.lerp(S0.p, w0); g.quaternion.slerp(S0.q, w0); for (const [b] of sv) { const q = S0.b.get(b); if (q) b.quaternion.slerp(q, w0); } g.updateWorldMatrix(true, true); }
    return t >= this.L;
  }
}
