// سوار و پیاده شدن واقعی: دست به دستگیره، باز شدن در، نشستن یا بلند شدن، بستن در. برای خود بازیکن و بقیه یکی است
import * as T from 'three';
import { clamp, lerp, smooth } from './util.js';
import { spin, reach } from './gait.js';
import { SEATS, place } from './seats.js';
import { doorsOf } from './doors.js';
const v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
// جای ایستادن کنار در، در فضای ماشین
export function stand(o, seat, side) {
  if (o.bike) return { s: side || 1, x: (side || 1) * .62, z: seat && o.bike.seat2 ? o.bike.seat2.position.z - .1 : -.28 }; const D = doorsOf(o), S = SEATS[o.c.id]; if (!D) { const s = side || (seat === 0 || seat === 2 ? 1 : -1); return { s, x: s * (o.W / 2 + .45), z: place(o.c.id, seat)?.[2] ?? (seat > 1 ? -.84 : 0) }; }
  const r = D.door(seat, side); return { s: r.s, r, x: r.s * (r.hw + (r.k === 'u' ? .62 : .46)), z: r.k === 'p' ? (r.z0 + r.z1) / 2 : r.k === 'c' ? r.hz + .1 : r.hz - .2 };
}
export const toWorld = (o, a) => { const s = Math.sin(o.h), c = Math.cos(o.h); return [o.x + c * a.x + s * a.z, o.z - s * a.x + c * a.z]; };
const LEN = { in: 2.15, out: 2.2 };
export class Board {
  // X: { g گروه شخصیت, rider, rig, sit, W, snd }
  constructor(X, o, seat, dir, side) { Object.assign(this, X); this.o = o; this.seat = seat; this.dir = dir; this.t = 0; this.a = stand(o, seat, side); this.L = o.bike ? dir === 'in' ? .95 : .85 : LEN[dir]; this.rider.memo = null; this.done = false; o.cab.add(this.g); this.g.rotation.set(0, 0, 0); if (dir === 'in') this.rig.play('Idle', .15); else this.rig.play('Idle', 0); }
  ease() { const t = this.t; if (this.o.bike) return this.dir === 'in' ? smooth(.05, .9, t) : 1 - smooth(.02, .8, t); return this.dir === 'in' ? smooth(.66, 1.5, t) : 1 - smooth(.5, 1.32, t); }
  door() { const t = this.t; return this.dir === 'in' ? smooth(.22, .72, t) * (1 - smooth(1.6, 1.98, t) ** 1.6) : smooth(.1, .52, t) * (1 - smooth(1.62, 2, t) ** 1.6); }
  // بعد از rig.update؛ حالت بدن و در را می‌گذارد
  update(dt) {
    if (this.done) return true; const p = this.t, o = this.o, g = this.g, B = this.rider.B, S = SEATS[o.c.id], a = this.a, s = a.s; this.t = Math.min(this.L, this.t + dt); const t = this.t, at = k => p < k && t >= k; if (g.parent !== o.cab) o.cab.add(g);
    const D = !o.bike && o.near !== false && doorsOf(o), r = D && a.r ? D.R.find(x => x.n === a.r.n && x.s === a.r.s) : null, d = this.door(); if (!o.bike) { if (this.dir === 'in' ? at(.22) : at(.1)) this.snd?.('open'); if (this.dir === 'in' ? at(1.93) : at(1.95)) this.snd?.('close'); if (r) D.set(r, t >= this.L ? 0 : d); }
    const k = this.ease(), out = this.dir === 'out'; g.scale.setScalar(lerp(1, .94, k)); g.updateWorldMatrix(true, false);
    // حالت نشسته، بعد آمیختن هر عضو با زمان خودش: اول پای نزدیک ماشین، بعد لگن، آخر پای دیگر
    const A = new T.Vector3(a.x, 0, a.z), yaw = o.bike ? -s * .25 : -s * (r?.k === 'p' ? 1.57 : 1.05), P1 = new T.Vector3(); this.rider.saved.length || 0;
    if (k > 0) { const f0 = B.LFoot ? 1 : 0; this.sit(g, o, this.seat); g.scale.setScalar(lerp(1, .94, k)); g.updateWorldMatrix(true, true); if (f0) { if (o.bike) this.rider.pose(g, o, this.seat); else this.rider.drive(g, o, S, this.seat); } P1.copy(g.position);
      const near = s > 0 ? 'R' : 'L', far = s > 0 ? 'L' : 'R', kn = o.bike ? smooth(.1, .75, k) : smooth(0, .6, k), kf = o.bike ? smooth(.55, 1, k) : smooth(.42, 1, k), kb = smooth(.12, .92, k), ka = smooth(.45, 1, k), M = new Map(); for (const [b, q0] of this.rider.saved) if (!M.has(b)) M.set(b, q0); const own = n => n && [B[n + 'Thigh'], B[n + 'Calf'], B[n + 'Foot']]; const N = own(near), F = own(far), H = ['L', 'R'].flatMap(n => [B[n + 'UpperArm'], B[n + 'Forearm'], B[n + 'Hand']]); if (k < 1) for (const [b, q0] of M) b.quaternion.slerpQuaternions(q0, b.quaternion.clone(), N.includes(b) ? kn : F.includes(b) ? kf : H.includes(b) ? ka : kb); }
    const Bz = o.bike ? new T.Vector3(s * .42, 0, P1.z) : r?.k === 'p' ? new T.Vector3(s * .55, .3, a.z) : new T.Vector3(s * ((r?.hw || o.W / 2) + .16), 0, lerp(a.z, P1.z, .85)), u = 1 - k; if (k > 0 && k < 1) { g.position.set(u * u * A.x + 2 * u * k * Bz.x + k * k * P1.x, lerp(0, P1.y, o.bike ? smooth(.2, 1, k) : r?.k === 'p' ? smooth(.1, .8, k) : smooth(.25, 1, k)), u * u * A.z + 2 * u * k * Bz.z + k * k * P1.z); } else g.position.copy(k ? P1 : A);
    if (out && k === 0) { const m = smooth(1.35, 1.75, t); g.position.x += 0; g.rotation.set(0, yaw * lerp(.4, 1, m), 0); } else g.rotation.set(0, yaw * (1 - smooth(0, .7, k)) * (out ? .4 : 1), 0); g.updateWorldMatrix(true, true);
    const e = o.cab.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), sv = this.rider.saved, keep = n => { if (B[n] && !sv.some(x => x[0] === B[n])) sv.push([B[n], B[n].quaternion.clone()]); };
    // خم شدن زیر سقف
    const duck = Math.sin(Math.PI * k); if (duck > .02 && !o.bike && r?.k !== 'p') { for (const [n, z] of [['Spine', .3], ['Spine1', .2], ['Neck', .16]]) if (B[n]) { keep(n); spin(B[n], q.setFromAxisAngle(right, z * duck)); spin(B[n], q.setFromAxisAngle(fw, s * .1 * duck)); } }
    // پای دور از روی زین رد می‌شود
    if (o.bike && duck > .02) { const n = s > 0 ? 'R' : 'L', f = B[n + 'Foot']; if (f) reach(B[n + 'Thigh'], B[n + 'Calf'], f, f.getWorldPosition(v).clone().addScaledVector(UP, .62 * duck).addScaledVector(fw, (o.c.moto ? -.05 : -.42) * duck), new T.Vector3().copy(fw).addScaledVector(UP, .3)); }
    // دست روی دستگیره
    if (r) { const n = s > 0 ? 'L' : 'R', H = B[n + 'Hand'], h = out ? Math.max(smooth(.02, .12, t) * (1 - smooth(.44, .62, t)), smooth(1.48, 1.62, t) * (1 - smooth(2, 2.15, t))) : Math.max(smooth(0, .2, t) * (1 - smooth(.6, .82, t)), smooth(1.46, 1.62, t) * (1 - smooth(2, 2.13, t))), inn = out ? t < 1 : t > 1; if (h > .01 && H && r.k !== 'p') { for (const x of ['UpperArm', 'Forearm', 'Hand']) keep(n + x); D.grip(r, v, inn ? 1 : 0); if (out && !inn) v.y += .12; (D.fix || o.cab).localToWorld(v); H.getWorldPosition(w); w.lerp(v, h); reach(B[n + 'UpperArm'], B[n + 'Forearm'], H, w.clone(), new T.Vector3(0, -1, 0).addScaledVector(right, s * .5)); } }
    if (t >= this.L) { this.done = true; this.rider.memo = null; } return this.done;
  }
  stop() { if (this.done) return; this.done = true; this.rider.memo = null; const D = this.o.dr; if (D && this.a.r && D.ok) D.set(this.a.r, 0); }
}
