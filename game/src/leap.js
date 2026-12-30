// پرش واقعی: جمع شدن زانو و عقب رفتن دست‌ها، کنده شدن، جمع شدن پا در هوا، دراز شدن پا برای فرود و گرفتن ضربه با زانو
// هم برای خود بازیکن است، هم برای بقیه‌ی بازیکن‌ها؛ همه‌ی زاویه‌ها حول محور چپ‌به‌راست بدن‌اند: منفی یعنی جلو
import * as T from 'three';
import { spin } from './gait.js'; import { vaultBy, vaultAt } from './vault.js'; import { Ledge } from './ledge.js';
import { lerp, smooth } from './util.js';
export const GR = 12.5, JUMP = 3.4, WIND = [.26, .07], LAND = .36; // گرانش، سرعت کنده شدن، جمع شدن (درجا و دویدن)، فرود
const q = new T.Quaternion();
export class Leap {
  constructor() { this.k = null; this.side = 1; }
  // افتادن از بلندی: دست و پا زدن در هوا
  flail(g, rider, fall, dt) {
    const B = rider.B; if (!B.LThigh || !B.LUpperArm) return; const L = rider.saved, w = smooth(.3, .9, fall), t = this.ft = (this.ft || 0) + dt * 7.5; g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, R = new T.Vector3(e[0], e[1], e[2]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), tw = (n, a, ax = R) => { const b = B[n]; if (!b) return; L.push([b, b.quaternion.clone()]); spin(b, q.setFromAxisAngle(ax, a * w)); };
    tw('Spine1', .12); tw('LUpperArm', .75, fw); tw('RUpperArm', -.75, fw); tw('LUpperArm', Math.sin(t) * .55); tw('RUpperArm', Math.cos(t * .93) * .55); tw('LThigh', -.3 + Math.sin(t * .8) * .3); tw('RThigh', -.1 - Math.sin(t * .8) * .3); tw('LCalf', .45); tw('RCalf', .35);
  }
}
// پرش بقیه: با رسیدن شماره‌ی تازه، همان کمان همین‌جا اجرا می‌شود تا نرم باشد. true یعنی بدن دست پرش است
export function farLeap(o, g, dt) {
  const J = o.jp; if (!J) return false; if (J.l) { // قدم بلند روی لبه: همان حرکت، همان جای پا
    if (!o.rig.A?.Stp) { o.jp = null; return false; } const [h, u, l, x, z, y, y0, r, ex, ez, na, sx, sz] = J.l, E = J.L ||= new Ledge(o.rig, g, o, h, { k: u ? 'u' : 'd', s: l ? 'L' : 'R', x, z, y, y0, e: null, ew: na < 90 ? [ex, ez, na] : null, sp: [sx, sz] }, r); if (E.done && !J.t) { o.jp = null; return false; } J.t += dt; const e = E.step(dt); [o.x, o.y, o.z] = E.pos; o.h = E.h; g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.h, 0); if (e === 'end') { E.finish(o.v > .3 ? Math.max(o.v, 1) : 0, g); o.jp = null; } o.rig.flat(); return true; }
  if (J.k) { const V = J.v ||= vaultBy({ x: o.x, y: o.y, z: o.z }, o.h, ...J.k); V.t += dt / V.d; if (V.t >= 1) { o.jp = null; o.rig.ease(.2); return false; } [o.x, o.y, o.z] = vaultAt(V); g.position.set(o.x, o.y, o.z); o.rig.play('Idle', .1); return true; } J.t += dt; const W = WIND[J.run ? 1 : 0], F = 2 * JUMP / GR, n = J.run ? J.q % 2 ? 'JumpR2' : 'JumpR' : 'JumpS', I = o.rig.I[n], t = J.t - W; if (!I) return false;
  if (t < 0) o.rig.hop(n, lerp(I.wd, I.tk, J.t / W)); else if (t < F) { g.position.y += JUMP * t - GR * t * t / 2; o.rig.hop(n, lerp(I.tk, I.ld, t / F)); } else { const f = I.ld + (t - F) * 30 * (J.run ? 1.15 : 1.25); if (f >= I.n - 1 || J.run && f > I.ld + 7 && o.v > 1 || o.v > 1 && f > I.ld + 10) { o.jp = null; o.rig.one = null; o.rig.ease(.22); if (I.p) o.rig.ph = o.rig.at0(I.p, f); return false; } o.rig.hop(n, f); } return true;
}
