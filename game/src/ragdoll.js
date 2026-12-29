// افتادن واقعی: بدن هفده نقطه‌ی سنگین دارد که با استخوان‌ها به هم بسته‌اند؛ به زمین و دیوار می‌خورد، سُر می‌خورد و می‌ایستد.
// بعد آدم خودش بلند می‌شود: اگر به پشت افتاده اول می‌نشیند، اگر به شکم افتاده با دست خودش را بالا می‌کشد.
import * as T from 'three';
import { clamp, lerp, smooth } from './util.js';
import { v3, UP, wp, wq, put, limb } from './limbs.js';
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
  constructor(X, v, w = v3(), limp = 0) {
    Object.assign(this, X); const B = this.B = X.rider.B; this.t = 0; this.still = 0; this.acc = 0; this.hits = []; X.g.updateWorldMatrix(true, true); const p = this.p = {}, at = n => wp(B[n]); if (!B.LFoot || !B.LHand || !B.Neck || !B.Pelvis) { this.bad = 1; return; }
    p.HL = at('LThigh'); p.HR = at('RThigh'); p.P = p.HL.clone().add(p.HR).multiplyScalar(.5).addScaledVector(UP, .04); p.N = at('Neck'); p.SL = at('LUpperArm'); p.SR = at('RUpperArm'); p.C = p.SL.clone().add(p.SR).multiplyScalar(.5).lerp(p.P, .28); { const h = B.Head ? at('Head') : p.N.clone().addScaledVector(UP, .1), d = h.clone().sub(p.N).normalize(); p.T = h.addScaledVector(d, .1); } for (const c of ['L', 'R']) { p['E' + c] = at(c + 'Forearm'); p['W' + c] = at(c + 'Hand'); p['K' + c] = at(c + 'Calf'); p['F' + c] = at(c + 'Foot'); }
    const d = (a, b) => p[a].distanceTo(p[b]); this.R = RIGID.map(([a, b]) => [a, b, d(a, b)]); const tall = d('P', 'N'); this.S = SOFT.map(([a, b, k]) => [a, b, d(a, b), k]); this.k = tall / .5;
    // جهت اولیه‌ی لگن، سینه و سر نسبت به نقطه‌ها؛ بعد با همان نسبت برمی‌گردد
    const q0 = (n, b) => b.clone().invert().multiply(wq(B[n])); this.Q = { Pelvis: q0('Pelvis', this.hipB()), Head: B.Head && q0('Head', this.headB()) }; for (const n of ['Spine', 'Spine1', 'Spine2', 'Neck']) if (B[n]) this.Q[n] = q0(n, this.mid(n)); this.hq = {}; for (const c of ['L', 'R']) for (const n of ['Hand', 'Foot']) this.hq[c + n] = B[c + n].quaternion.clone(); this.sc = X.g.scale.x;
    const com = p.P.clone().lerp(p.C, .5); this.q = {}; for (const k of K) { const e = v.clone().add(v3().crossVectors(w, p[k].clone().sub(com))); this.q[k] = p[k].clone().addScaledVector(e, -H); }
    // شُل شدن بدن: زانوها خالی می‌کنند، لگن پایین می‌آید، دست‌ها و سر جا می‌مانند؛ پس مثل تخته نمی‌افتد
    if (limp) { const f = v3(0, 0, 1).applyQuaternion(this.hipB()), r = v3(1, 0, 0).applyQuaternion(this.hipB()), add = (k, x, y, z) => this.q[k].addScaledVector(r, -x * H * limp).addScaledVector(UP, -y * H * limp).addScaledVector(f, -z * H * limp), n = () => (Math.random() - .5); add('KL', .3 + n() * .8, -.3, 2.1 + n()); add('KR', -.3 + n() * .8, -.3, 1.7 + n()); for (const k of ['P', 'HL', 'HR']) add(k, 0, -1.7, -.5); const b = -Math.sign(v.dot(f) || 1); add('T', n(), .1, b * 1.5); add('N', 0, 0, b * .6); for (const c of ['L', 'R']) { const x = c === 'L' ? 1 : -1; add('W' + c, x * (1.4 + n()), .9 + n(), b * (1.7 + n())); add('E' + c, x * .9, .4, b * .8); } this.limp = limp; }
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
      for (const [c, x] of [['L', 1], ['R', -1]]) if (p['W' + c].y > p['S' + c].y + .2 && p.C.y < p.P.y + .32) { const r = v3(x, 0, 0).applyQuaternion(this.chestB()); p['W' + c].addScaledVector(r, 9 * H * H); p['E' + c].addScaledVector(r, 5 * H * H); } // دست رو به هوا نمی‌ماند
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
// ───── بلند شدن: حرکت ضبط‌شده‌ی آدم واقعی، از همان حالتی که افتاده ─────
export class GetUp {
  // X: { g, rider, rig, acts, floor }
  constructor(X, rag) {
    Object.assign(this, X); const e = rag.rest(), A = X.acts, n = (e.up ? ['UpB', 'UpB2'] : ['UpF', 'UpF2'])[Math.random() < .62 ? 0 : 1]; this.n = n; this.I = A.info[n]; this.clip = A[n]; this.S = X.rig.tracks(this.clip); this.up = e.up; this.yaw = e.yaw - this.I.a; this.at = e.at; this.t = 0; this.r = 1.12; this.L = this.clip.duration; this.snap = rag; this.y = X.floor(e.at.x, e.at.z, e.at.y); const k = this.I.n; this.end = this.root(k); this.S0 = null;
  }
  root(f) { const I = this.I, i = clamp(Math.floor(f), 0, I.n), j = Math.min(I.n, i + 1), u = clamp(f - i, 0, 1), x = lerp(I.x[i], I.x[j], u), z = lerp(I.z[i], I.z[j], u), s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.at.x + c * x + s * z, this.at.z - s * x + c * z]; }
  update(dt) {
    const g = this.g, rd = this.rider, rig = this.rig, sv = rd.saved, first = !this.S0; this.t = Math.min(this.L, this.t + dt * this.r); const t = this.t, w0 = 1 - smooth(0, .55, t);
    if (first) { this.snap.pose(); this.S0 = { pp: rig.bones.P.position.clone(), p: g.position.clone(), q: g.quaternion.clone(), b: new Map(sv.map(([b]) => [b, b.quaternion.clone()])) }; rd.undo(); }
    const [x, z] = this.root(t * 30); g.scale.setScalar(lerp(this.snap.sc || 1, 1, smooth(.2, 1.4, t))); g.quaternion.copy(g.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(r.setFromAxisAngle(UP, this.yaw)); g.position.copy(g.parent.worldToLocal(v3(x, this.floor(x, z, this.y + .5), z)));
    const u = Math.min(t, this.L - 1e-3); for (const { b, p, i } of this.S) { const v = i.evaluate(u); if (p === 'position') { rig.pel ||= b.position.clone(); b.position.fromArray(v); } else { sv.push([b, b.quaternion.clone()]); b.quaternion.fromArray(v); } }
    if (w0 > 0) { const S0 = this.S0; g.position.lerp(S0.p, w0); g.quaternion.slerp(S0.q, w0); for (const { b, p } of this.S) { if (p === 'position') { b.position.lerp(S0.pp, w0); continue; } const q = S0.b.get(b); if (q) b.quaternion.slerp(q, w0); } } g.updateWorldMatrix(true, true);
    if (t >= this.L) { rig.grab(); rig.ease(.5); return true; } return false;
  }
}
