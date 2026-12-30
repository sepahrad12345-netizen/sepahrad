// سوار و پیاده شدن از موتور و دوچرخه، قدم‌به‌قدم مثل آدم واقعی: دست روی فرمان، وزن روی یک پا، پا از پشت زین رد می‌شود،
// نشستن با سنگینی، راست کردن موتور و بالا زدن جک با پا. پیاده شدن هم همین‌ها برعکس.
import * as T from 'three';
import { spin } from './gait.js';
import { clamp, lerp, smooth, angDiff } from './util.js';
import { v3, UP, wp, wq, put, boneQ, limb, key, shotIn, stance, Lie } from './limbs.js';
import { land } from './getin.js';
const r = new T.Quaternion(), M4 = new T.Matrix4(), E = new T.Euler();
// اندازه‌های هر وسیله در فضای زمینِ خودش: x به چپ، y بالا، z جلو
const sizeOf = o => {
  if (o.bike.sz) return o.bike.sz; const K = o.bike, m = K.m, S = K.seat.position, b = K.body && K.seat.parent === K.body ? K.body.position : v3(), Y = S.y + b.y, Z = S.z + b.z, G = K.grip.L.getWorldPosition(v3()); o.root.worldToLocal(G);
  const back = m ? { moto: .9, honda200: .9, klick200: .86, cb1300: .99, ninja: 1.0, gsx750: 1.02, bking: 1.08 }[o.c.id] || Y + .04 : Y; return K.sz = { y: Y + .088, z: Z + .035, top: Math.max(back, Y), g: [Math.abs(G.x), G.y, G.z], through: o.c.id === 'klick200' };
};
// کف پا روی زمین: td جهت نوک پا، a زاویه‌ی پنجه (مثبت یعنی پاشنه بالا)
const footQ = (td, a = 0) => { const f = td.clone().normalize(), s = v3().crossVectors(UP, f), d = v3(0, -1, 0).multiplyScalar(Math.cos(a)).addScaledVector(f, -Math.sin(a)); f.multiplyScalar(Math.cos(a)).addScaledVector(UP, -Math.sin(a)); void s; return boneQ(d, v3().crossVectors(d, f)); };
const ARM = ['UpperArm', 'Forearm', 'Hand'], LEG = ['Thigh', 'Calf', 'Foot'];
export class Mount {
  constructor(X, o, seat, dir, a) {
    Object.assign(this, X); this.o = o; this.seat = seat; this.dir = dir; this.a = a; this.t = 0; this.done = false; const S = sizeOf(o), moto = !!o.c.moto, K = o.bike; this.S = S; this.moto = moto; this.drv = !seat; this.ks = moto && this.drv && !!K.ks;
    this.L = dir === 'in' ? this.ks ? 3.15 : 2.15 : this.ks ? 3 : 2.3; this.off = dir === 'out' && this.ks ? .85 : 0; this.rider.memo = null; o.cab.add(this.g); this.g.rotation.set(0, 0, 0); this.rig.play('Idle', dir === 'in' ? .15 : 0); if (this.ks) K.man = { lean: dir === 'in' ? .16 + (K.stand ? 0 : 0) : K.m.sl * (K.stand || 1), pk: dir === 'in' ? 1 : 0, ks: dir === 'in' ? 0 : 1, st: dir === 'in' ? 0 : 1 };
    const s = a.s, y = S.y, zs = (seat && K.seat2 ? K.seat2.position.z : 0) + (seat ? 0 : S.z), z = seat && K.seat2 ? K.seat2.position.z + .02 : S.z, yh = seat && K.seat2 ? K.seat2.position.y + .088 : y, top = Math.max(S.top, yh - .06) + .17, zb = seat ? -.3 : -.34; void zs; this.z = z; this.yh = yh;
    // مسیرها برای سوار شدن؛ پیاده شدن همان مسیر را از آخر به اول می‌رود
    const A = [a.x, 0, a.z], up = Math.max(.97, yh + .05); this.A = A;
    if (S.through && !seat) this.P = {
      hip: [[0, [A[0] * s, .93, A[2]]], [.42, [.44, .92, z + .12]], [.85, [.34, .93, z + .1]], [1.2, [.16, .92, z + .06]], [1.5, [.02, yh + .03, z + .01]], [1.72, [0, yh - .012, z]], [1.9, [0, yh, z]]],
      R: [[.5, [.58, .1, z + .18, 0]], [.78, [.5, .3, z + .36, .5]], [1.0, [.2, .47, z + .5, .3]], [1.25, [-.06, .46, z + .48, .1]], [1.5, [-.1, .385, z + .36, 0]]],
      yaw: [[0, -.95], [.42, -.55], [1, -.3], [1.55, 0]], pit: [[0, 0], [.45, .16], [1, .2], [1.5, .1], [1.8, 0]], roll: [[.5, 0], [1, .14], [1.5, 0]], knee: [[.5, 0], [1, .3], [1.4, 0]], L: [.36, z + .14] };
    else this.P = {
      hip: [[0, [A[0] * s, .93, A[2]]], [.45, [.46, .915, z + .17]], [.8, [.37, .93, z + .1]], [1.08, [.24, up - .02, z + .05]], [1.32, [.1, up, z + .02]], [1.56, [.01, yh + .045, z + .005]], [1.74, [0, yh - .014, z]], [1.9, [0, yh, z]]],
      R: [[.62, [.58, .1, z + .02, 0]], [.86, [.55, .34, z - .26, .7]], [1.08, [.36, top - .06, z + zb - .06, 1.05]], [1.28, [.04, top + .02, z + zb - .04, 1.0]], [1.46, [-.24, top - .12, z + zb + .14, .6]], [1.66, [-.31, .52, z + .1, .2]], [1.86, seat ? [-.24, .42, z + .1, 0] : [-.215, .4, z + .16, 0]]],
      yaw: [[0, -.95], [.45, -.5], [.85, -.34], [1.25, -.12], [1.6, 0]], pit: [[0, 0], [.45, .24], [.9, .42], [1.22, .46], [1.5, .3], [1.8, .08]], roll: [[.6, 0], [1.05, .26], [1.28, .32], [1.5, .1], [1.7, 0]], knee: [[.62, 0], [.95, 1], [1.4, 1], [1.8, 0]], L: [.38, z + .24] };
  }
  ease() { return this.dir === 'in' ? smooth(.4, 1.7, this.t) : 1 - smooth(this.off + .2, this.off + 1.4, this.t); }
  frame() { // قاب زمین زیر وسیله، بدون خوابیدنِ خود موتور
    const o = this.o; E.set(o.gp || 0, o.h, o.gr || 0, 'YXZ'); M4.makeRotationFromEuler(E).setPosition(o.x, o.y, o.z); return M4; }
  update(dt) {
    if (this.done) return true; const o = this.o, g = this.g, B = this.rider.B, K = o.bike, s = this.a.s, p = this.t, T1 = 1.9, at = k => p < k && t >= k; this.t = Math.min(this.L, p + dt); const t = this.t, inn = this.dir === 'in'; if (g.parent !== o.cab) o.cab.add(g); if (!B.LFoot || !B.LHand || !B.Pelvis) return this.end();
    // u: زمان روی مسیر سوار شدن؛ برای پیاده شدن برعکس می‌شود
    const u = inn ? t : T1 - clamp((t - this.off) * 1.02, 0, T1 + .001), c = inn ? smooth(1.66, 1.92, u) : smooth(1.6, 1.88, u), MN = K.man;
    if (MN) { if (inn) { MN.lean = lerp(.16 + .012 * Math.sin(Math.PI * smooth(1.5, 1.95, t)), K.m.sl, smooth(2.0, 2.75, t)) - .07 * Math.sin(Math.PI * smooth(2.0, 2.75, t)); MN.pk = 1 - smooth(1.95, 2.35, t); MN.ks = smooth(2.5, 2.74, t); MN.st = smooth(1.7, 1.9, t); if (at(2.72)) this.snd?.('open'); } else { MN.ks = 1 - smooth(.28, .56, t); MN.lean = lerp(K.m.sl, .16, smooth(.5, .85, t)) + .014 * Math.sin(Math.PI * smooth(.82, 1.1, t)); MN.pk = smooth(.55, 1, t); MN.st = 1; if (at(.55)) this.snd?.('open'); } }
    if (inn ? at(1.72) : at(this.off + .3)) this.snd?.('close');
    g.scale.setScalar(lerp(1, .94, smooth(.5, 1.5, u))); if (o.sync0) o.sync0();
    if (c >= 1) { this.seated(t); if (t >= this.L) return this.end(); return false; }
    this.walkin(u, t); if (c > 0) { const q0 = this.snap(); this.rider.undo(); this.seated(t); const q1 = this.snap(); g.position.lerpVectors(q0.p, q1.p, c); g.quaternion.slerpQuaternions(q0.q, q1.q, c); for (const [b, q] of q0.b) { const w = q1.b.get(b); b.quaternion.slerpQuaternions(q, w || b.quaternion.clone(), c); } g.updateWorldMatrix(true, true); }
    if (t >= this.L) return this.end(); return false;
  }
  snap() { const b = new Map(); for (const [x] of this.rider.saved) b.set(x, x.quaternion.clone()); return { p: this.g.position.clone(), q: this.g.quaternion.clone(), b }; }
  // نشسته روی زین: دست روی فرمان، و پای چپ که جک را می‌زند
  seated(t) {
    const o = this.o, g = this.g, K = o.bike; this.sit(g, o, this.seat); g.scale.setScalar(.94); g.updateWorldMatrix(true, true); if (this.ks) { const inn = this.dir === 'in', w = inn ? smooth(2.3, 2.5, t) * (1 - smooth(2.8, 3.02, t)) : smooth(.06, .26, t) * (1 - smooth(.6, .8, t)); K.toe = w > .001 ? w : 0; K.toeF = inn ? .035 : -.075; } this.rider.pose(g, o, this.seat); K.toe = 0;
  }
  walkin(u, t) {
    const o = this.o, g = this.g, rd = this.rider, B = rd.B, K = o.bike, s = this.a.s, P = this.P, sv = rd.saved, F = this.frame().clone(), W = (x, y, z) => v3(x * s, y, z).applyMatrix4(F), D = (x, y, z) => v3(x * s, y, z).transformDirection(F), inn = this.dir === 'in', hp = key(P.hip, u).slice();
    for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) if (B[n]) sv.push([B[n], B[n].quaternion.clone()]); for (const c of ['L', 'R']) for (const n of [...ARM, ...LEG]) sv.push([B[c + n], B[c + n].quaternion.clone()]); for (const f of rd.fingers().all) sv.push([f, f.quaternion.clone()]);
    const sh = inn && u < .62 ? this.from : null, e0 = sh ? smooth(0, .36, u) : 1, S0 = sh && (this.s0 ||= shotIn(sh, F, s)), yaw1 = key(P.yaw, u) * s, yaw = sh ? S0.yaw + angDiff(S0.yaw, yaw1) * e0 : yaw1; const dtw = Math.max(0, Math.abs(t - (this.tw ?? t))), lie = this.lie ||= new Lie(this.floor); this.tw = t; hp[1] += lie.at('h', W(hp[0], 0, hp[2]), smooth(.15, .42, hp[0]), dtw); if (sh) for (let i = 0; i < 3; i++) hp[i] = lerp(S0.hip[i], hp[i], e0); const up = D(0, 1, 0), pit = key(P.pit, u), rol = key(P.roll, u) * s, cabI = o.cab.getWorldQuaternion(new T.Quaternion()).invert(), Qf = new T.Quaternion().setFromRotationMatrix(F);
    // بدن راست روی زمین، رو به yaw؛ بعد لگن سر جایش می‌آید
    g.quaternion.copy(cabI).multiply(Qf).multiply(r.setFromAxisAngle(UP, yaw)); g.position.copy(o.cab.worldToLocal(W(hp[0], 0, hp[2]))); g.updateWorldMatrix(true, true);
    if (!inn && !this.std) { const Z = stance(g, B), y = P.yaw[0][1] * s, c = Math.cos(y), n = Math.sin(y), H = P.hip[0][1], q = k => { const [a, b, d] = Z[k]; return [H[0] + (a * c + d * n) * s, b, H[2] - a * n + d * c]; }; H[1] = Z.y; this.std = { L: q('L'), R: q('R') }; }
    const fw = v3(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(F), rt = v3().crossVectors(up, fw).normalize(), bow = Math.sin(Math.PI * clamp(u / .5, 0, 1)) * .05; // rt: چپِ بدن
    const S = (n, ax, a) => { if (B[n] && a) spin(B[n], r.setFromAxisAngle(ax, a)); };
    S('Pelvis', rt, pit * .55); S('Pelvis', fw, rol * -.8); S('Spine', rt, pit * .3 + bow); S('Spine1', rt, pit * .3); S('Spine2', rt, pit * .15); S('Spine', fw, rol * .35); S('Spine1', fw, rol * .25); S('Neck', rt, -pit * .45); S('Head', rt, -pit * .2 + .18 * smooth(.1, .4, u) * (1 - smooth(1.2, 1.6, u)));
    { const a = wp(B.LThigh).add(wp(B.RThigh)).multiplyScalar(.5), to = W(hp[0], hp[1], hp[2]); g.position.add(g.parent.worldToLocal(to).sub(g.parent.worldToLocal(a))); g.updateWorldMatrix(true, true); }
    const N = s > 0 ? 'L' : 'R', O = s > 0 ? 'R' : 'L', toe = a => D(Math.sin(a), 0, Math.cos(a)), A = this.A;
    // پای تکیه: یک قدم به موتور نزدیک می‌شود و محکم می‌ماند
    const foot = (c, pos, dir, lift, pole, kq = 1) => { const p = W(...pos), fq = footQ(dir, lift); p.y += lie.at(c, W(pos[0], 0, pos[2]), smooth(.12, .3, pos[0]), dtw); limb(B[c + 'Thigh'], B[c + 'Calf'], B[c + 'Foot'], p, pole); put(B[c + 'Foot'], sh && kq < 1 ? sh[c][1].clone().slerp(fq, kq) : fq); };
    { const a = sh ? S0[N].slice() : this.std ? this.std[N].slice() : [A[0] * s - .02, .1, A[2] + .1], b = [P.L[0], .1, P.L[1]], k = smooth(.06, .4, u), h = Math.sin(Math.PI * k) * .09, e = smooth(.95, 1.25, u) * (1 - smooth(1.5, 1.72, u)); let q = a.map((x, i) => lerp(x, b[i], k)); q[1] += h + e * .045; q = [lerp(q[0], .21, smooth(1.62, 1.9, u)), q[1], q[2]]; foot(N, q, toe(-lerp(.8, .25, k)), h * 2.4 + e * .5, D(.12, .15, 1), k); }
    // پای دیگر: اول کنار هم، بعد از پشت زین یک کمان می‌زند
    { const R0 = P.R[0][1], a = sh ? S0[O].slice() : this.std ? this.std[O].slice() : [A[0] * s + .04, .1, A[2] - .1], k = smooth(.24, .54, u), q = u < P.R[0][0] ? [lerp(a[0], R0[0], k), lerp(a[1], .1, k) + Math.sin(Math.PI * k) * .07, lerp(a[2], R0[2], k), Math.sin(Math.PI * k) * .25] : key(P.R, u), kn = key(P.knee, u), dir = toe(lerp(-.7, 0, smooth(.6, 1.5, u))); foot(O, q, dir.addScaledVector(D(-1, 0, 0), .5 * kn), q[3], D(lerp(-.05, -.95, kn), lerp(.2, .28, kn), lerp(1, .35, kn)), k); }
    // دست‌ها: دستِ نزدیک اول، دست دور بعد؛ ترک‌نشین شانه‌ی راننده را می‌گیرد
    const e = K.body ? K.body.matrixWorld.elements : o.root.matrixWorld.elements, br = v3(e[0], e[1], e[2]).normalize(), bu = v3(e[4], e[5], e[6]).normalize(), bf = v3(e[8], e[9], e[10]).normalize(), wn = inn ? smooth(.1, .42, u) : smooth(.18, .5, u), wo = inn ? smooth(.26, .62, u) : smooth(.45, .8, u);
    for (const [c, w] of [[N, wn], [O, wo]]) { if (w < .005) continue; const b = [...ARM.map(n => B[c + n]), ...rd.fingers()[c]], q0 = b.map(x => x.quaternion.clone()); if (this.drv) rd.barHand(c, K, br, bu, bf, 0); else { const x = c === 'L' ? 1 : -1, to = K.seat.getWorldPosition(v3()).addScaledVector(bu, .5).addScaledVector(br, x * .17).addScaledVector(bf, -.04); limb(B[c + 'UpperArm'], B[c + 'Forearm'], B[c + 'Hand'], to, v3(0, -1, 0).addScaledVector(br, x * .7)); rd.grab(c, B[c + 'Hand'], bf.clone().addScaledVector(bu, -.25).normalize(), br.clone().multiplyScalar(x), br, .45); } b.forEach((x, i) => x.quaternion.slerpQuaternions(q0[i], x.quaternion.clone(), w)); B[c + 'UpperArm'].updateWorldMatrix(false, true); }
  }
  end() { this.done = true; this.rider.memo = null; if (this.dir === 'out' && this.g.parent === this.o.cab) this.last = land(this.g, this.rig); const K = this.o.bike; if (K) { if (K.man) { if (this.dir === 'in') { K.stand = 1; K.pk = 0; K.kk = 1; } else { K.stand = 0; K.pk = 1; K.kk = 0; } K.man = null; } K.toe = 0; } return true; }
  stop() { if (!this.done) this.end(); }
}
// ───── بلند کردن موتوری که روی زمین افتاده: چمباتمه، یک دست به فرمان و یکی ته زین، هل دادن تا راست بایستد و تکیه به جک
export class Lift {
  constructor(X, o, a) { Object.assign(this, X); this.o = o; this.a = a; this.dir = 'up'; this.t = 0; this.L = 2.6; this.done = false; this.a0 = o.dn.a; this.rider.memo = null; o.cab.add(this.g); this.rig.play('Idle', .15); this.o.bike.man = { lean: this.a0, pk: o.bike.pk || .6, ks: 1, st: 0 }; }
  update(dt) {
    if (this.done) return true; const o = this.o, g = this.g, rd = this.rider, B = rd.B, K = o.bike, s = this.a.s, p = this.t, sv = rd.saved; this.t = Math.min(this.L, p + dt); const t = this.t, at = k => p < k && t >= k, M = K.man; if (g.parent !== o.cab) o.cab.add(g); if (!B.LFoot || !B.Pelvis) return this.end();
    const k = smooth(.7, 1.85, t), e = k * k * (3 - 2 * k) * .35 + k * .65; M.lean = lerp(this.a0, .16, e) + (s < 0 ? 0 : -.09 * Math.sin(Math.PI * smooth(1.55, 2.1, t))); M.ks = 1 - smooth(1.62, 1.82, t); M.pk = lerp(.6, 1, e); if (at(.62)) this.snd?.('cloth'); if (at(1.8)) this.snd?.('open'); if (o.dn) o.dn.a = M.lean; o.root.rotation.z = -M.lean; o.root.position.y = o.y + liftOf(o, M.lean); K.body && 0; o.root.updateWorldMatrix(true, true);
    E.set(o.gp || 0, o.h, o.gr || 0, 'YXZ'); const F = M4.makeRotationFromEuler(E).setPosition(o.x, o.y, o.z).clone(), W = (x, y, z) => v3(x * s, y, z).applyMatrix4(F), D = (x, y, z) => v3(x * s, y, z).transformDirection(F), zc = this.a.z;
    for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) if (B[n]) sv.push([B[n], B[n].quaternion.clone()]); for (const c of ['L', 'R']) for (const n of [...ARM, ...LEG]) sv.push([B[c + n], B[c + n].quaternion.clone()]); for (const f of rd.fingers().all) sv.push([f, f.quaternion.clone()]);
    const x0 = Math.abs(this.a.x), hp = key([[0, [x0, .93, zc]], [.55, [x0 - .06, .55, zc]], [.8, [x0 - .1, .54, zc]], [1.3, [.86, .74, zc]], [1.85, [.68, (this.std?.y ?? .93) - .01, zc]], [2.6, [.64, this.std?.y ?? .93, zc]]], t).slice(), pit = key([[0, 0], [.5, .78], [.85, .8], [1.4, .55], [1.9, .22], [2.4, 0]], t), sh = t < .4 ? this.from : null, e0 = sh ? smooth(0, .34, t) : 1, S0 = sh && (this.s0 ||= shotIn(sh, F, s)), yaw = sh ? S0.yaw + angDiff(S0.yaw, -s * 1.5) * e0 : -s * 1.5, up = D(0, 1, 0), fw = D(-1, 0, 0), lf = v3().crossVectors(up, fw).normalize();
    hp[1] += (this.lie ||= new Lie(this.floor)).at('h', W(hp[0], 0, hp[2]), 1, dt); if (sh) hp.forEach((x, i) => { hp[i] = lerp(S0.hip[i], x, e0); }); g.scale.setScalar(1); g.quaternion.copy(o.cab.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromRotationMatrix(F)).multiply(r.setFromAxisAngle(UP, yaw)); g.position.copy(o.cab.worldToLocal(W(hp[0], 0, hp[2]))); g.updateWorldMatrix(true, true); if (t > 1) this.std ||= stance(g, B); const S = (n, a) => { if (B[n] && a) spin(B[n], r.setFromAxisAngle(lf, a)); };
    S('Pelvis', pit * .5); S('Spine', pit * .28); S('Spine1', pit * .25); S('Spine2', pit * .12); S('Neck', -pit * .5); { const a = wp(B.LThigh).add(wp(B.RThigh)).multiplyScalar(.5); g.position.add(g.parent.worldToLocal(W(...hp)).sub(g.parent.worldToLocal(a))); g.updateWorldMatrix(true, true); }
    // پاها: باز می‌ایستد، بعد یکی‌یکی نزدیک می‌آیند
    const n = s > 0 ? 'L' : 'R', f = s > 0 ? 'R' : 'L'; for (const [c, z, a, b] of [[n, .2, .95, 1.3], [f, -.2, 1.3, 1.65]]) { const q = smooth(a, b, t), x = lerp(x0 + (c === n ? -.06 : .06), .64 + (c === n ? -.04 : .06), q); const to = W(x, .1 + .07 * Math.sin(Math.PI * q), zc + z * lerp(1, .62, q)); to.y += (this.lie ||= new Lie(this.floor)).at(c, W(x, 0, zc + z), 1, dt); const kf = sh ? c === n ? smooth(0, .2, t) : smooth(.17, .38, t) : 1; if (sh) to.lerpVectors(sh[c][0], to.clone(), kf).addScaledVector(up, Math.sin(Math.PI * kf) * .04); limb(B[c + 'Thigh'], B[c + 'Calf'], B[c + 'Foot'], to, fw.clone().addScaledVector(D(0, 0, z > 0 ? 1 : -1), .45).addScaledVector(up, .25)); { const fq = footQ(D(-1, 0, z * 1.2), 0); put(B[c + 'Foot'], sh ? sh[c][1].clone().slerp(fq, kf) : fq); } }
    const w = smooth(.2, .56, t) * (1 - smooth(2.05, 2.45, t)); if (w > .005) { const m = (K.body || o.root).matrixWorld.elements, br = v3(m[0], m[1], m[2]).normalize(), bu = v3(m[4], m[5], m[6]).normalize(), bf = v3(m[8], m[9], m[10]).normalize(), G = K.grip[n].getWorldPosition(v3()), R = K.seat.getWorldPosition(v3()).addScaledVector(bf, -.36).addScaledVector(br, s * .13).addScaledVector(bu, .02);
      for (const [c, to, ax] of [[n, G, br.clone().multiplyScalar(s)], [f, R, bf.clone().negate()]]) { const b = [...ARM.map(x => B[c + x]), ...rd.fingers()[c]], q0 = b.map(x => x.quaternion.clone()), H = B[c + 'Hand'], dr = to.clone().sub(wp(B[c + 'UpperArm'])).normalize(); limb(B[c + 'UpperArm'], B[c + 'Forearm'], H, to.clone().addScaledVector(dr, -.085).addScaledVector(up, .015), v3(0, -1, 0).addScaledVector(D(0, 0, c === n ? 1 : -1), .6)); rd.grab(c, H, dr.clone().addScaledVector(up, -.15).normalize(), D(0, 0, c === n ? 1 : -1), D(0, 0, c === 'L' ? 1 : -1).multiplyScalar(s), .9); void ax; b.forEach((x, i) => x.quaternion.slerpQuaternions(q0[i], x.quaternion.clone(), w)); B[c + 'UpperArm'].updateWorldMatrix(false, true); } }
    return t >= this.L ? this.end() : false;
  }
  end() { this.done = true; if (this.g.parent === this.o.cab) this.last = land(this.g, this.rig); const o = this.o, K = o.bike; o.dn = null; if (K) { K.man = null; K.pk = 1; K.kk = 0; K.stand = 0; } return true; }
  stop() { if (this.done) return; this.done = true; if (this.o.bike) this.o.bike.man = null; }
}
// خوابیدنِ کامل روی زمین: سر فرمان، بدنه‌ی موتور و بغل لاستیک به زمین می‌رسند (جاپا تا می‌شود)
export const liftOf = (o, a) => { const m = o.bike?.m; if (!m) return 0; const t = Math.abs(a), s = Math.sin(t), c = Math.cos(t); return Math.max(0, (m.grip[0] + .03) * s - m.grip[1] * c, .15 * s - .3 * c, .24 * s - m.seat[1] * .78 * c, .045 * s); };
export const lieOf = m => Math.min(1.27, Math.atan2(m.grip[1], m.grip[0] + .03) + .02);
