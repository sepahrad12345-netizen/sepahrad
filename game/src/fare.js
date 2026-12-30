// آدم‌های کار: مسافر تاکسی و مشتری. خودشان راه می‌روند، سوار می‌شوند، حرف می‌زنند و پول می‌دهند؛ فقط تا وقتی همان کار در جریان است هستند.
import * as T from 'three';
import { clamp, damp, smooth, angDiff, dampAng } from './util.js';
import { glb } from './load.js';
import { Rider, spin } from './gait.js';
import { Rig, loadGait, loadActs } from './rig.js';
import { Face } from './face.js';
import { Board, stand, toWorld } from './board.js';
import { SEATS } from './seats.js';
import { cabin, unbelt } from './cabin.js';
import { armTo } from './armto.js';
import { doorsOf } from './doors.js';
import { TX, linesOf, talkPack } from './staff.js';
import { suitcase, suitCol } from './carry.js';
const UP = new T.Vector3(0, 1, 0), q = new T.Quaternion(), v = new T.Vector3(), pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
const MEN = [['m07', 'pa'], ['bm7', 'pb'], ['m05', 'pc'], ['m13', 'pd'], ['m03', 'pb'], ['bm3', 'pa'], ['m02', 'pc'], ['bm1', 'pd'], ['m08', 'pa'], ['bm6', 'pc']], CASES = [0x23303f, 0x7a1f28, 0x2f4a3c, 0x3a3d42, 0x8a6a3a];
const bill = () => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0x86b38a, roughness: .85, side: T.DoubleSide }); for (let i = 0; i < 4; i++) { const o = new T.Mesh(new T.BoxGeometry(.066, .0012, .142), m); o.position.set(i * .004, i * .0018, i * .003); o.rotation.y = i * .06; g.add(o); } return g; };
// کف صندوق در فضای ماشین
export const trunkOf = o => { const r = doorsOf(o)?.lid('t'); if (!r) return null; const L = r.L; return r.gate ? { y: L[4] + .0, z: L[5] + .42, r } : { y: L[4] - .12, z: (L[0] + .22 + L[5] + .05) / 2, r }; };

export class Guest {
  constructor(X, o) { Object.assign(this, { X, t: 0, v: 0, st: 'stand', q: [], gap: 0, seat: 3, d: 99, npc: 1, n: '', hy: 0, hp: 0, lk: 0, y: X.W.ground(o.x, o.z, 1.2), wv: 0, gl: 0 }, o); }
  async load() {
    const sk = this.X.SKINS.find(s => s.id === this.skin), sx = sk.f ? 'f' : 'm', my = this.tok = {}; try {
      const [a, gt, ac, tk] = await Promise.all([glb(sk.src), loadGait(sx), loadActs(sx), talkPack(sx)]); if (this.tok !== my) return this.free(a.scene); this.X.prep(a.scene, sk.id); const w = new T.Group(); w.add(a.scene); w.position.set(this.x, this.y, this.z); w.rotation.y = this.h; w.visible = false; this.X.sc.add(w); this.body = a.scene; this.rig = new Rig(a.scene, a.animations, gt, sk.f, sk.st); this.rig.A = ac; this.K = tk; this.rider = new Rider(a.scene); this.face = new Face(a.scene); await this.X.warmed(w).catch(() => { }); if (this.tok !== my) { w.removeFromParent(); return this.free(a.scene); }
      this.g = w; this.rig.play('Idle', 0); this.rig.update(0); w.visible = true; this.X.voice(this.voice); if (!this.car) this.solid(1);
    } catch (e) { if (this.tok === my) { this.tok = null; setTimeout(() => { if (!this.dead) this.load(); }, 4000); } }
  }
  free(b) { b?.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.geometry.dispose(); for (const t of Object.values(o.material)) if (t?.isTexture) t.dispose(); o.material.dispose(); } }); }
  drop() { this.dead = 1; this.tok = null; this.solid(0); this.hush(); this.bd?.stop?.(); if (this.g) { unbelt(this.rider); this.g.removeFromParent(); this.rig.stop?.(); this.free(this.body); } this.g = null; this.bag?.removeFromParent(); this.cash?.removeFromParent(); }
  // وقتی ایستاده، تنه‌اش سفت است
  solid(on) { const W = this.X.W; if (this.col) { W.rmCol(this.col); this.col = null; } if (on && !this.dead) this.col = W.addCol({ x: this.x, z: this.z, r: .24, y: this.y, h: 1.8, npc: 1 }); }
  // ───── حرف زدن ─────
  say(...K) { for (const k of K) if (k) this.q.push(k); } hush() { this.q = []; this.sp?.stop?.(.04); this.sp = this.env = null; } get talking() { return !!this.env || this.q.length > 0; }
  can(k) { return !!linesOf(this.voice)?.[k]; }
  first(...K) { return K.find(k => this.can(k)); }
  speak(k) { const L = linesOf(this.voice)?.[k]; if (!L?.length) return; const [t0, len, env, vi] = pick(L), s = this.X.speak(this.voice, t0, len, this), tx = TX[k], w = (Array.isArray(tx) ? tx[vi || 0] || tx[0] : tx || '').split('|'); this.X.sub(w, len + .7, this); if (!s) { this.gap = .8; return; } this.sp = s; this.env = env; this.et = -s.lag || 0; this.elen = len; if (this.st === 'stand' && len > .8 && this.K) this.rig.act(this.K[pick(['T1', 'T2', 'T3', 'T4', 'T5', 'T6'])], { in: .3, out: .4, mask: n => /Thigh|Calf|Foot|Toe|Pelvis/.test(n) ? 0 : 1 }); }
  // ───── راه رفتن روی مسیر؛ o: مسیر نسبت به ماشین ─────
  walk(pts, o, spd, done) { this.solid(0); this.path = { pts: pts.map(p => ({ ...p })), o, spd: spd || 1.5, done, t: 0, bt: 0 }; this.st = 'walk'; }
  step(dt) {
    if (!this.g) return; const g = this.g, R = this.rig, { P, W } = this.X; this.t += dt; const V = this.car; if (V && (this.st === 'in' || this.st === 'ride' || this.st === 'out')) { this.x = V.x; this.z = V.z; this.y = V.y; } this.d = hyp(this.x - P.x, this.z - P.z); this.rider.undo();
    if (this.st === 'in' || this.st === 'out') { g.visible = true; R.update(dt); if (this.bd.update(dt)) { this.bd = null; if (this.st === 'in') { this.rider.undo(); R.play('Sit', 0); R.update(0); this.st = 'ride'; this.sit(0); } else { const p = g.getWorldPosition(new T.Vector3()), f = g.getWorldDirection(new T.Vector3()); this.X.sc.add(g); g.scale.setScalar(1); unbelt(this.rider); this.x = p.x; this.z = p.z; this.y = W.ground(p.x, p.z, p.y + .5); this.h = Math.atan2(f.x, f.z); this.car = null; this.st = 'stand'; g.position.set(this.x, this.y, this.z); g.rotation.set(0, this.h, 0); R.play('Idle', .25); } const f = this.after; this.after = null; f?.(); } this.mouth(dt, null); return; }
    if (this.st === 'ride') { R.update(dt); this.sit(dt); this.look(dt, .8); this.payArm(dt); if (this.win) this.X.winArm(this, dt); this.mouth(dt, this.eye); return; }
    const h0 = this.h; if (this.st === 'walk') this.go(dt); else { this.v = damp(this.v, 0, 8, dt); if (this.to !== undefined) { const a = angDiff(this.h, this.to); this.h += clamp(a * 3, -2.4, 2.4) * dt; } }
    const gd = this.fl || ((x, z) => W.ground(x, z, this.y + .4)); this.y = damp(this.y, gd(this.x, this.z), this.fl ? 9 : 12, dt); g.position.set(this.x, this.y, this.z); g.rotation.set(0, this.h, 0); const dh = angDiff(h0, this.h); if (this.v < .3 && Math.abs(dh) > dt * .9) R.twist(dh); else R.move(this.v, dt); if (this.d < 60) R.body(this.v, dt > 0 ? clamp(dh / dt, -8, 8) : 0, dt); R.near = this.d < 15; R.quiet = false; R.gnd = this.d < 25 ? gd : null; R.update(dt); this.look(dt, this.st === 'walk' ? .35 : 1); this.arms(dt); this.mouth(dt, this.eye);
  }
  // جلو بسته است؟ از کنار مانع می‌گذرد؛ همان طرفی که شروع کرده را تا رد شدن نگه می‌دارد
  steer(want, d, dt, door) {
    if ((this.sT = (this.sT || 0) - dt) > 0 && this.sa !== undefined) return want + this.sa; this.sT = .12; const { W, P } = this.X, free = (a, r) => { const x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r; return !W.push(x, z, .27, this.y + .1, 1) && (P.car || P.ride || hyp(P.x - x, P.z - z) > .5) && !this.X.cars.some(o => Math.abs(o.y - this.y) < 2 && hyp(o.x - x, o.z - z) < o.L / 2 + 1.4 && o.gap(x, z).d < .24); };
    if (d < .5 || door) { this.sa = 0; return want; } if (free(want, .35) && free(want, Math.min(d, .8))) { this.sa = Math.abs(this.sa || 0) > .5 && this.sk > 0 ? this.sa * .55 : 0; this.sk = (this.sk || 0) - 1; return want + this.sa; }
    const s = this.sd || 1; for (const a of [.45, -.45, .85, -.85, 1.25, -1.25, 1.65, -1.65, 2.1, -2.1]) { const b = a * s; if (free(want + b, .35) && free(want + b, .75)) { this.sa = b; this.sd = Math.sign(b); this.sk = 3; return want + b; } } this.sd = -s; this.sa = 0; return want;
  }
  go(dt) {
    const A = this.path, { P, W } = this.X, q = A.pts[0]; A.t += dt; const [x, z] = A.o ? toWorld(A.o, q) : [q.x, q.z], dx = x - this.x, dz = z - this.z, d = hyp(dx, dz), last = A.pts.length === 1; if (d < (last ? .1 : .32)) { A.pts.shift(); A.bt = 0; if (!A.pts.length) { this.st = 'stand'; this.path = null; this.solid(1); A.done?.(); } return; }
    const want = A.free ? Math.atan2(dx, dz) : this.steer(Math.atan2(dx, dz), d, dt, last && A.o); this.h = dampAng(this.h, want, 6.5, dt); const f = Math.max(0, Math.cos(angDiff(this.h, want))), ph = hyp(P.x - this.x, P.z - this.z), inWay = !P.car && !P.ride && ph < .56 && Math.abs(angDiff(want, Math.atan2(P.x - this.x, P.z - this.z))) < .9; this.v = damp(this.v, inWay ? 0 : Math.min(A.spd, last ? Math.max(.45, d * 2) : 9) * f * f, 5, dt); const m = Math.min(d, this.v * dt); let nx = this.x + Math.sin(want) * m, nz = this.z + Math.cos(want) * m; const p = A.free ? null : W.push(nx, nz, .24, this.y + .1, 1); if (p) { nx += p[0]; nz += p[1]; } if (!A.free) for (const o of this.X.cars) if (Math.abs(o.y - this.y) < 2 && hyp(o.x - nx, o.z - nz) < o.L / 2 + 1.4) { const G = o.gap(nx, nz), k = (o === A.o && last ? .12 : .26) - G.d; if (k > 0) { nx += G.x * k; nz += G.z * k; } } const mv = hyp(nx - this.x, nz - this.z); this.x = nx; this.z = nz; A.bt = mv < m * .25 && this.v > .4 ? A.bt + dt : Math.max(0, A.bt - dt); if (A.bt > (A.tol || 3.5) || inWay && (A.w = (A.w || 0) + dt) > 5) { A.bt = 0; A.w = 0; if (!last) A.pts.shift(); else if (d < 1.2) { A.pts.length = 0; this.st = 'stand'; this.path = null; this.solid(1); A.done?.(); } }
  }
  bill() { return bill(); }
  bx() { return { g: this.g, rider: this.rider, rig: this.rig, sit: this.X.sit, snd: n => this.X.snd(n, this.d), room: this.X.room }; }
  sit(dt) { const V = this.car, g = this.g; if (g.parent !== V.cab) V.cab.add(g); this.X.sit(g, V, this.seat); this.rider.drive(g, V, SEATS[V.c.id], this.seat); cabin(this.rider, g, V, this.seat, dt); }
  // سوار شدن: تا در عقب راه می‌رود، در را باز می‌کند، می‌نشیند
  board(o, done, seats = [3, 2, 1], direct = 0) { const A = this.X.pathTo(o, this.x, this.z, seats) || (direct ? (a => ({ a, pts: [a], seat: seats[0] }))(stand(o, seats[0], 0)) : null); if (!A) return false; this.seat = A.seat; this.walk(A.pts, o, this.rush ? 2.6 : 1.6, () => { this.solid(0); this.car = o; o.cab.add(this.g); this.rig.play('Idle', .1); this.bd = new Board(this.bx(), o, this.seat, 'in', A.a.s); this.st = 'in'; this.after = done; }); if (direct) this.path.tol = .8; return true; }
  leave(done) { const o = this.car, L = [this.seat === 2 ? 1 : -1, this.seat === 2 ? -1 : 1], s = L.find(s => { const a = stand(o, this.seat, s), [x, z] = toWorld(o, a); return a.s === s && !this.X.W.push(x, z, .24, o.y + .1, 1); }) ?? L[0]; this.bd = new Board(this.bx(), o, this.seat, 'out', s); this.st = 'out'; this.after = done; }
  // نگاه به راننده یا بیرون
  look(dt, k0) {
    const g = this.g, B = this.rider.B; if (!B.Head) return; g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, l = hyp(e[8], e[10]) || 1, yaw = Math.atan2(e[8] / l, e[10] / l), rt = new T.Vector3(-e[0], -e[1], -e[2]).normalize(), hd = B.Head.getWorldPosition(v), eye = this.eye ||= new T.Vector3(), H = this.X.head(); let y = 0, p = 0, on = 0; const talk = this.env || this.t < (this.see || 0); if (H && (this.st !== 'ride' ? this.d < 9 : talk)) { eye.copy(H); on = 1; } else { if ((this.gt = (this.gt ?? 0) - dt) < 0) { this.gt = rnd(1.6, 5); this.gy = Math.random() < .35 ? 0 : rnd(-1, 1) * (this.st === 'ride' ? 1 : .6); this.gp = rnd(-.05, .16); } const a = yaw + (this.gy || 0); eye.set(hd.x + Math.sin(a) * 6, hd.y - (this.gp || 0) * 6, hd.z + Math.cos(a) * 6); on = .8; }
    y = clamp(angDiff(yaw, Math.atan2(eye.x - hd.x, eye.z - hd.z)), -1.15, 1.15); p = clamp(Math.atan2(hd.y - eye.y, Math.max(.5, hyp(eye.x - hd.x, eye.z - hd.z))), -.35, .4); this.hy = damp(this.hy, y, 4.5, dt); this.hp = damp(this.hp, p, 4.5, dt); this.lk = damp(this.lk, on * k0, 4, dt); for (const [n, a, b] of [['Spine2', .14, .08], ['Neck', .36, .35], ['Head', .46, .5]]) if (B[n]) { this.rider.saved.push([B[n], B[n].quaternion.clone()]); spin(B[n], q.setFromAxisAngle(UP, this.hy * a * this.lk)); spin(B[n], q.setFromAxisAngle(rt, -this.hp * b * this.lk)); }
  }
  mouth(dt, eye) { let amp = 0; if (this.env) { this.et += dt; const i = this.et * 25; if (this.et > this.elen) { this.env = this.sp = null; this.gap = .22; } else if (i >= 0) { const c = i | 0, f = i - c, A = +(this.env[c] || 0), Z = +(this.env[c + 1] || 0); amp = clamp((A + (Z - A) * f) / 8, 0, 1) ** .8 * .62; } } else if ((this.gap -= dt) <= 0 && this.q.length) this.speak(this.q.shift()); if (this.X.close(this)) this.face.step(dt, { amp, smile: this.t < (this.smile || 0) ? .7 : 0, look: eye }); else this.face.off(); }
  // دست تکان دادن برای تاکسی؛ گرفتن دسته‌ی چمدان
  arms(dt) {
    const g = this.g, B = this.rider.B, e = g.matrixWorld.elements, rt = new T.Vector3(-e[0], 0, -e[2]).normalize(), fw = new T.Vector3(e[8], 0, e[10]).normalize(); if (this.wv > 0) { this.wv -= dt; const T0 = this.wvT, t = T0 - this.wv, w = smooth(0, .45, t) * (1 - smooth(T0 - .5, T0, t)), S = B.RUpperArm.getWorldPosition(new T.Vector3()), s = Math.sin(t * 7.5) * .1; armTo(this.rider, g, 'R', S.addScaledVector(UP, .52).addScaledVector(rt, .16 + s).addScaledVector(fw, .24), w, { palm: fw, dir: UP.clone().addScaledVector(rt, s * 1.6), out: .8 }); }
    if (this.H || this.pull || this.wr) this.X.meetArms(this, dt, rt, fw); this.giveArm(dt, rt, fw); const b = this.bag; if (!b || !b.visible || !b.own) return; const mv = this.st === 'walk' && this.v > .2; b.tl = damp(b.tl || 0, mv ? .42 : 0, 6, dt); const bx = this.x + rt.x * .34 - fw.x * (.1 + b.tl * .55), bz = this.z + rt.z * .34 - fw.z * (.1 + b.tl * .55); b.position.set(bx, this.y + .002, bz); b.rotation.set(b.tl, this.h, 0, 'YXZ'); b.updateMatrixWorld(true); armTo(this.rider, g, 'R', b.localToWorld(new T.Vector3(0, 1.02, -.075)), 1, { curl: .95, dir: UP.clone().negate().addScaledVector(fw, mv ? -.35 : .25), palm: rt.clone().negate() });
  }
  // ایستاده پول را دست تعمیرکار می‌دهد
  hand2(y = 1.14, f = .5, l = .06) { this.gm = { t: 0, y, f, l }; }
  giveArm(dt, rt, fw) { const Y = this.gm; if (!Y) return; Y.t += dt; const w = smooth(.1, .6, Y.t) * (1 - smooth(1.35, 1.9, Y.t)), at = new T.Vector3(this.x, this.y + Y.y, this.z).addScaledVector(fw, Y.f).addScaledVector(rt, .08), r = armTo(this.rider, this.g, 'R', at, w, { curl: .45, dir: fw, palm: UP, lean: Y.l }), c = this.cash ||= bill(); if (c.parent !== this.X.sc) this.X.sc.add(c); c.visible = Y.t > .25 && Y.t < 1.12; if (r) { c.position.copy(r.palm).addScaledVector(fw, .05).addScaledVector(UP, .02); c.rotation.y = this.h; } if (Y.t > 2) { c.removeFromParent(); this.gm = null; } }
  wave(sec = 2.6) { if (this.wv > 0) return; this.wv = this.wvT = sec; }
  // از صندلی عقب پول را جلو می‌آورد؛ راننده می‌گیرد
  payArm(dt) { const Y = this.pay; if (!Y) return; Y.t += dt; const V = this.car, S = SEATS[V.c.id], w = smooth(.15, .85, Y.t) * (1 - smooth(1.75, 2.3, Y.t)), rear = this.seat > 1, at = Y.at = V.cab.localToWorld(new T.Vector3(rear ? (this.seat === 3 ? -.06 : .06) : .02, S[1] + (rear ? .44 : .36), rear ? S[2] - .42 : S[2] + .12)), n = this.seat === 2 ? 'R' : 'L', fw = new T.Vector3(0, 0, 1).transformDirection(V.cab.matrixWorld); const r = armTo(this.rider, this.g, n, at, w, { curl: .45, dir: fw, lean: rear ? .3 : .06, palm: new T.Vector3(0, 1, 0), out: .5 }); const c = this.cash ||= bill(); if (c.parent !== this.X.sc) this.X.sc.add(c); c.visible = Y.t > .3 && Y.t < 2.1; if (Y.t < 1.42 && r) { c.position.copy(r.palm).addScaledVector(fw, .06).addScaledVector(UP, .02); c.rotation.y = Math.atan2(fw.x, fw.z); } if (Y.t > 2.5) { c.removeFromParent(); this.pay = null; Y.done?.(); } }
  // دست راننده تا پول
  take(rd, g) { const Y = this.pay; if (!Y?.at || !this.car) return; const w = smooth(.75, 1.35, Y.t) * (1 - smooth(1.7, 2.3, Y.t)); if (w < .01) return; const fw = new T.Vector3(0, 0, 1).transformDirection(this.car.cab.matrixWorld), rt = new T.Vector3(-1, 0, 0).transformDirection(this.car.cab.matrixWorld), r = armTo(rd, g, 'R', Y.at.clone().addScaledVector(fw, .12), w, { curl: Y.t > 1.35 ? .7 : .2, dir: rt.clone().multiplyScalar(.7).addScaledVector(fw, -.75), palm: new T.Vector3(0, 1, 0), lean: 0 }); if (r && Y.t >= 1.42) { this.cash.position.copy(r.palm).addScaledVector(UP, .02); if (!Y.snd) { Y.snd = 1; this.X.snd('pp', 0); } } }
}

// ───── گرداننده‌ی آدم‌های کار ─────
const LAY = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), UP)); // چمدان خوابیده در صندوق
export function makeFares(X) {
  const { P, W } = X, L = new Set(); let cur = null, lastM = '';
  const spawn = (x, z, h, o = {}) => { const M = MEN.filter(m => m[0] !== X.skin() && m[0] !== lastM && ![...L].some(g => g.skin === m[0])), [skin, voice] = pick(M); lastM = skin; const g = new Guest(X, { x, z, h, to: h, skin, voice, ...o }); L.add(g); g.load(); return g; }, lose = g => { g.drop(); L.delete(g); };
  // راه تا در باز است؟ دیوار حیاط یعنی نه؛ درخت و نیمکت را خودش دور می‌زند
  const open1 = (w, s) => { const x1 = s[0], z1 = s[2], L = hyp(x1 - w[0], z1 - w[1]), n = Math.ceil(L / .25); let b = 0; for (let i = 0; i <= n; i++) { const x = w[0] + (x1 - w[0]) * i / n, z = w[1] + (z1 - w[1]) * i / n; const y = W.ground(x, z); if (W.push(x, z, .24, y + .1, 1)) { if (++b > 5 || i > n - 2) return false; for (const c of W.nearColliders(x, z)) if (!c.r && !c.off && !c.car && c.y + c.h > y + .4 && c.y < y + 1.6 && (c.o ? Math.max(c.o[4], c.o[5]) : Math.max(c.x1 - c.x0, c.z1 - c.z0) / 2) > .75 && x > c.x0 - .25 && x < c.x1 + .25 && z > c.z0 - .25 && z < c.z1 + .25 && (!c.o || W.inBox(c, x, z, .25))) return false; } else b = 0; } return true; };
  // نشانی: جای توقف کنار خیابان، جای ایستادن در پیاده‌رو و در خانه
  function place(x, z, min, max) {
    for (let k = 0; k < 40; k++) { const h = W.house(x, z, min, max); if (!h) break; const dx = h.x - h.car[0], dz = h.z - h.car[1], D = hyp(dx, dz); if (D < 2.5) continue; let w = null; for (let s = .6; s < D - 1; s += .25) { const a = h.car[0] + dx / D * s, b = h.car[1] + dz / D * s; if (!W.onRoad(a, b)) { const p = h.car[0] + dx / D * (s + .75), q = h.car[1] + dz / D * (s + .75); if (!W.push(p, q, .4, W.ground(p, q) + .1, 1)) w = [p, q]; break; } } if (!w || !open1(w, h.stand)) continue; const no = h.home ? h.home.h.name : `${W.district(h.x, h.z)}, Pelak ${h.no}`; return { h, car: h.car, wait: w, face: Math.atan2(-dx, -dz), door: h.stand ? [h.stand[0], h.stand[2]] : w, in: Math.atan2(dx, dz), name: no }; }
    const s = W.spot(x, z, min, max); return { car: s.car, wait: s.foot, face: Math.atan2(s.car[0] - s.foot[0], s.car[1] - s.foot[1]), door: s.foot, in: 0, name: W.district(...s.foot) };
  }
  const hold = o => { if (Math.hypot(o.vx, o.vz) > .05) { o.vx *= .6; o.vz *= .6; } }, tail = (c, k) => [c.x - Math.sin(c.h) * (c.L / 2 + k), c.z - Math.cos(c.h) * (c.L / 2 + k)], side = (c, s, z) => toWorld(c, { x: s, z });
  const until = (text, tick, at, show = 0) => ({ by: 'hunt', text, at, r: 5, tick, quiet: !show }), run = (text, act, at, go) => ({ by: 'run', text, act, at, r: 1.35, go });
  // حرف‌های وسط راه: سرعت، ترمز، تصادف، گپ
  const night = () => { const h = X.hour(); return h >= 19 || h < 5.5; }, chat = T => { const w = X.wx(), o = ['tfc', 'tired', 'crowd', 'jam', 'nfar', 'nosig', 'joke']; if (w.rn > .4) o.push('rain', 'rain'); else if (w.sn > .4) o.push('cold'); else if (!night()) o.push('sun', 'bright', 'warm'); else o.push('busy'); if (P.z > 640) o.push('sea', 'sea', 'view'); else if (P.z < -420) o.push('view', 'view'); return T.g.first(...o.filter(k => !T.said.has(k)).sort(() => Math.random() - .5)); };
  function ride(T, dt) {
    const g = T.g, c = T.car, s = Math.hypot(c.vx, c.vz), D = hyp(c.x - T.b.car[0], c.z - T.b.car[1]); T.km += s * dt; T.clk -= dt; const tell = (cd, ...K) => { const k = g.first(...K.filter(k => !T.said.has(k))) || g.first(...K); if (!k || g.talking) return; T.said.add(k); g.say(k); T.clk = cd; };
    if (c.hp < T.hp - .012) { const big = T.hp - c.hp > .05; T.hp = c.hp; T.mood -= big ? .3 : .15; T.hits++; T.shake = 1; if (!g.talking) tell(7, ...(T.mood < .2 ? ['letout', 'dizzy', 'care'] : pick([['care', 'dizzy'], ['knee', 'care'], ['dizzy', 'calm']]))); }
    if (T.mood < .05 && s < 2.5) { T.bail = 1; return; }
    if (T.hot = s > (T.kind === 'rush' ? 34 : T.kind === 'calm' ? 21 : 27)) { T.fast += dt; if (T.fast > 2.2 && T.clk < 0) { T.fast = 0; if (T.kind !== 'rush') { T.mood -= .06; tell(13, ...pick([['fast', 'care'], ['drive', 'fast'], ['easy', 'care', 'drive']])); } else tell(16, 'top', 'nice'); } } else T.fast = Math.max(0, T.fast - dt);
    if (s < 5 && D > 60) { T.slow += dt; if (T.slow > 11 && T.clk < 0 && T.kind === 'rush') { T.slow = 0; T.mood -= .05; tell(15, ...pick([['slowd', 'hurry'], ['hurry', 'late'], ['late', 'slowd']])); } } else T.slow = 0;
    if (D < T.near) { if (T.near > 400) { T.near = 215; if (D > 300) tell(6, 'm500'); } else if (T.near > 100) { T.near = 30; if (D > 110) tell(5, 'm200'); } else { T.near = -1; g.hush(); g.say('here'); T.clk = 9; } }
    if (T.clk < 0 && !g.talking && (T.kind === 'chat' ? 1 : T.gab-- > 0)) { const k = chat(T); if (k) { T.said.add(k); g.say(k); g.see = g.t + 3.5; } T.clk = T.kind === 'chat' ? rnd(12, 20) : rnd(20, 34); }
  }
  function* taxi(c, H) {
    let last = ''; for (;;) {
      const kind = last = pick(['rush', 'calm', 'chat', 'lug'].filter(k => k !== last)), a = place(P.x, P.z, 90, 420), b = place(...a.car, 380, 1150), g = spawn(...a.wait, a.face, { rush: kind === 'rush' }), d = hyp(a.car[0] - b.car[0], a.car[1] - b.car[1]), o = c.car, T = cur = { kind, a, b, g, car: o, km: 0, clk: 6, mood: .8, hits: 0, fast: 0, slow: 0, gab: 2, near: d > 720 ? 520 : 215, said: new Set(), st: 'wait' }; let bag = null, tk = null;
      if (kind === 'lug') { const col = pick(CASES); bag = suitcase(col); suitCol(col); bag.own = 1; g.bag = bag; X.sc.add(bag); }
      try {
        yield H.drive(`Mosafer montazere: ${a.name}`, a.car, .3, { r: 7.5 }); T.st = 'met'; const t0 = T.tw || 0; g.say('hi');
        if (bag) {
          tk = trunkOf(o); yield run('Piade sho va sandogh ro baraye chamedoon baz kon', 'Sandogh ro baz kon', () => tail(o, .55), f => X.lid(o, 't', 'open', f));
          yield H.hand('Chamedoon-e mosafer ro bardar', () => [bag.position.x, bag.position.z], 'Chamedoon ro bardar', 'pick', { r: 1.3, it: 'suit', goal: () => [bag.position.x, bag.position.y + .1, bag.position.z], start: () => { bag.own = 0; bag.visible = false; g.say(g.first('thx', 'nice')); }, end: () => { bag.visible = false; } });
          const spot = () => { const p = o.cab.localToWorld(new T3(0, tk.y + .02, tk.z)); return [p.x, p.y, p.z]; }; yield H.hand('Bezaresh tooye sandogh', () => tail(o, .5), 'Bezar tooye sandogh', 'put', { r: 1.3, goal: spot, snd: 'kit', hit: () => { bag.removeFromParent(); o.cab.add(bag); bag.position.set(-.35, tk.y + .15, tk.z + .02); bag.quaternion.copy(LAY); bag.tele.forEach(m => { m.visible = false; }); bag.visible = true; } });
          yield run('Sandogh ro beband', 'Sandogh ro beband', () => tail(o, .55), f => X.lid(o, 't', 'shut', f));
        }
        T.tb = 0; yield until('Mosafer dare savar mishe...', dt => { hold(o); if (T.in) return true; if (g.g && !T.go && (T.tb -= dt) < 0) { T.tb = .6; T.go = g.board(o, () => { T.in = 1; }); if (!T.go && (T.no = (T.no || 0) + 1) === 3) X.say('Dar-e mashin ja nadare; ye kam jelotar vaysa'); } return false; }, () => [o.x, o.z]);
        T.st = 'ride'; T.hp = o.hp; T.clk = 11; if (bag) bag.visible = false; g.say(...(kind === 'rush' ? [g.first(...pick([['late', 'rush'], ['rush', 'hurry'], ['hurry', 'late']]))] : kind === 'calm' ? [g.first(...pick([['drive', 'easy'], ['easy', 'noprob']]))] : kind === 'chat' ? [g.first('tfc', 'jam')] : [g.first('tired', 'nfar')])); T.said.add('tfc'); g.see = g.t + 5; X.snd('ding');
        const base = 28e3 + d * 42, meter = () => Math.round((9e3 + Math.min(1.35, T.km / Math.max(1, d)) * (base - 9e3)) / 500) * 500, go = H.drive('', b.car, .3, { r: 7.5, limit: (kind === 'rush' ? 26 + d / 11 : 60 + d / 6), over: () => T.bail }); Object.defineProperty(go, 'text', { get: () => `${b.name}; Taximetr ${X.tm(meter())}` }); yield go;
        const left = c.left; if (T.bail) { X.say('Mosafer narazi piade shod'); yield until('Mosafer piade mishe', dt => { hold(o); if (!T.out) { T.out = 1; g.leave(() => { T.off = 1; }); } return T.off; }, () => [o.x, o.z]); away(g, [b.wait, b.door], b, o); if (bag) { bag.removeFromParent(); } cur = null; H.pay(0, 'Bedoone keraye'); continue; }
        T.st = 'pay'; const late = kind === 'rush' && left < 0, tip = late ? 0 : Math.max(0, T.mood - .35) * base * .34 + (kind === 'rush' ? Math.max(0, left) * 260 : 0), sum = meter() * (late ? .85 : 1) + tip; if (!late && kind === 'rush') T.mood = Math.max(T.mood, .7);
        yield until('Dare keraye mide...', dt => { hold(o); if (!T.pay) { T.pay = 1; g.hush(); g.see = g.t + 6; g.smile = T.mood > .6 ? g.t + 5 : 0; g.say(...(late ? ['slow'] : T.mood < .45 ? [g.first('unfair', 'much')] : [g.first(...pick([['thx2', 'thx'], ['thx'], ['vthx', 'thx']])), tip > base * .12 ? g.first('keep') : null])); g.pay = { t: 0, done: () => { T.paid = 1; } }; } return T.paid; }, () => [o.x, o.z]);
        yield until('Mosafer dare piade mishe...', dt => { hold(o); if (!T.out) { T.out = 1; g.leave(() => { T.off = 1; }); } return T.off; }, () => [o.x, o.z]);
        if (bag) {
          bag.visible = true; const s = g.seat === 2 ? 1 : -1, by = [1, -1].map(k => side(o, s * k * (o.W / 2 + .75), -o.L / 2 - .1)).find(([x, z]) => !W.push(x, z, .3, o.y + .1, 1)) || side(o, s * (o.W / 2 + .75), -o.L / 2 - .1); g.walk([{ x: s * (o.W / 2 + .7), z: -o.L / 2 + .3 }, { x: s * (o.W / 2 + .75), z: -o.L / 2 - .1 }], o, 1.4, () => { g.to = o.h + s * -1.2; }); yield run('Sandogh ro baz kon va chamedoon ro bede', 'Sandogh ro baz kon', () => tail(o, .55), f => X.lid(o, 't', 'open', f));
          yield H.hand('Chamedoon ro az sandogh bardar', () => tail(o, .5), 'Chamedoon ro bardar', 'pick', { r: 1.3, it: 'suit', goal: () => { const p = o.cab.localToWorld(new T3(0, tk.y + .02, tk.z)); return [p.x, p.y, p.z]; }, start: () => { bag.visible = false; } });
          const put = () => { const f = g.h, x = g.x + Math.sin(f) * .1 - Math.cos(f) * .5, z = g.z + Math.cos(f) * .1 + Math.sin(f) * .5; return [x, W.ground(x, z, o.y + .4), z]; }; yield H.hand('Bezaresh kenar-e mosafer', () => [g.x, g.z], 'Bezar zamin', 'put', { r: 1.7, goal: put, hit: () => { bag.removeFromParent(); X.sc.add(bag); bag.rotation.set(0, g.h, 0); bag.tele.forEach(m => { m.visible = true; }); bag.own = 1; bag.visible = true; g.say(g.first(...pick([['thx2', 'thx'], ['vthx', 'thx']]))); } });
        }
        T.st = 'done'; g.say(g.first(...pick([['bye'], ['day', 'bye'], ['glad', 'bye'], ['wkend', 'bye'], ['luck', 'bye']]))); away(g, [b.wait, b.door], b, o); cur = null; H.pay(sum, late ? 'Dir resid; keraye kam shod' : tip > base * .1 ? 'Keraye ba anaam!' : 'Keraye', d);
        if (bag) yield run('Sandogh ro beband', 'Sandogh ro beband', () => tail(o, .55), f => X.lid(o, 't', 'shut', f));
      } finally { if (cur === T) { cur = null; lose(g); bag?.removeFromParent(); } }
    }
  }
  const T3 = T.Vector3;
  // دور زدن ماشین: اگر راه مستقیم از روی ماشین می‌گذرد، از جلو یا عقبش
  function detour(o, x, z, tx, tz) {
    const s = Math.sin(o.h), c = Math.cos(o.h), loc = (X, Z) => { const dx = X - o.x, dz = Z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }, A = loc(x, z), B = loc(tx, tz), w = o.W / 2 + .5, l = o.L / 2 + .6, hit = (a, b) => { for (let i = 1; i < 24; i++) { const u = i / 24, X = a[0] + (b[0] - a[0]) * u, Z = a[1] + (b[1] - a[1]) * u; if (Math.abs(X) < w - .22 && Math.abs(Z) < l - .3) return true; } return false; }; if (!hit(A, B)) return [];
    let best = null; for (const e of [1, -1]) for (const k of [0, 1, 2]) { const L = k === 0 ? [[Math.sign(A[0]) * w, e * l]] : k === 1 ? [[Math.sign(B[0]) * w, e * l]] : [[Math.sign(A[0]) * w, e * l], [-Math.sign(A[0]) * w, e * l]], Q = [A, ...L, B]; let d = 0, bad = 0; for (let i = 1; i < Q.length; i++) { d += hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (hit(Q[i - 1], Q[i])) bad = 1; } for (const q of L) { const [X1, Z1] = toWorld(o, { x: q[0], z: q[1] }); if (W.push(X1, Z1, .22, o.y + .1, 1) || X.cars.some(k => k !== o && k.gap(X1, Z1).d < .2 && hyp(k.x - X1, k.z - Z1) < 6)) d += 8; } if (!bad && (!best || d < best.d)) best = { d, L }; }
    return (best?.L || []).map(q => { const [X1, Z1] = toWorld(o, { x: q[0], z: q[1] }); return { x: X1, z: Z1 }; });
  }
  // رفتن مسافر تا در خانه؛ وقتی دور شدی برداشته می‌شود
  function away(g, pts, b, o) { g.end = 1; g.age = 0; if (pts) g.walk([...(o ? detour(o, g.x, g.z, ...pts[0]) : []), ...pts.map(([x, z]) => ({ x, z }))], null, 1.45, () => { g.to = b.in; }); }
  function update(dt) {
    if (!L.size) return; const T = cur; if (T && T.st === 'wait') { T.tw = (T.tw || 0) + dt; const g = T.g, c = T.car, D = hyp(c.x - g.x, c.z - g.z); if (P.car === c) { g.to = D < 40 ? Math.atan2(c.x - g.x, c.z - g.z) : T.a.face; if (D < 55 && !T.waved) { T.waved = 1; g.wave(3.2); } else if (D < 22 && T.waved < 2) { T.waved = 2; if (g.d < 26) g.say(g.first('hail', 'hi')); g.wave(2.2); } } } else if (T && (T.st === 'met') && g2(T)) T.g.to = Math.atan2(P.x - T.g.x, P.z - T.g.z);
    if (T && T.st === 'ride' && P.car === T.car) ride(T, dt);
    for (const g of [...L]) { g.step(dt); if (g.end && (g.age += dt) > 5 && (g.d > 48 || g.age > 90 && g.d > 14)) lose(g); }
  }
  const g2 = T => T.g.st === 'stand';
  return { L, taxi, detour, place, spawn, lose, update, until, run, tail, side, hold, away, get cur() { return cur; }, take: (rd, g) => cur?.g?.take(rd, g), near: () => [...L].filter(g => g.g && g.d < 6 && (g.st === 'stand' || g.st === 'walk')), clear: () => { for (const g of [...L]) lose(g); cur = null; } };
}
