// رد شدن از مانع مثل آدم واقعی. کوتاه: دست‌ها روی لبه، پاها از بغل رد می‌شوند. بلند: می‌پرد لبه را می‌گیرد، خودش را بالا می‌کشد، زانو می‌گذارد و آن طرف پایین می‌آید
import * as T from 'three';
import { spin } from './gait.js';
import { clamp, lerp, smooth } from './util.js';
import { v3, UP, wp, put, boneQ, limb, hand, palm, curl, key } from './limbs.js';
const q = new T.Quaternion();
// s فاصله از لبه‌ی جلویی مانع (منفی یعنی قبل از آن)، y ارتفاع لگن از زمینِ شروع
export function vaultOf(P, hit, top, to, over, h) { const s = Math.sin(h), c = Math.cos(h); return vaultBy(P, h, hit, top, (to[0] - P.x) * s + (to[2] - P.z) * c - hit, to[1] - P.y, over, Math.random() < .5 ? 1 : -1); }
// همان حرکت از روی چند عدد (برای دیده شدن نزد بازیکن‌های دیگر)
export function vaultBy(P, h, hit, top, e, g, over, side) {
  const low = top <= 1.3, V = { t: 0, low, h: top, y0: P.y, y1: g, over, dir: [Math.sin(h), Math.cos(h)], f: [P.x + Math.sin(h) * hit, P.z + Math.cos(h) * hit], s0: -hit, s1: e, side, d: low ? .98 + top * .1 : 1.5 + top * .28 };
  V.K = low ? over ? [[0, [V.s0, .93]], [.2, [-.36, .8]], [.42, [-.1, top + .2]], [.56, [.18, top + .33]], [.7, [lerp(.2, e, .6), Math.max(top * .75, g) + .5]], [.84, [e - .06, g + .68]], [1, [e, g + .93]]] : [[0, [V.s0, .93]], [.22, [-.34, .8]], [.48, [-.05, top + .3]], [.7, [.2, top + .52]], [1, [e, g + .93]]]
    : over ? [[0, [V.s0, .93]], [.1, [-.36, .74]], [.2, [-.32, Math.max(1, top - .85)]], [.28, [-.3, top - .72]], [.46, [-.25, top - .1]], [.6, [-.02, top + .22]], [.7, [.2, top + .3]], [.8, [lerp(.3, e, .55), top * .62 + g * .4 + .45]], [.89, [e - .05, g + .66]], [1, [e, g + .93]]] : [[0, [V.s0, .93]], [.1, [-.36, .74]], [.2, [-.32, Math.max(1, top - .85)]], [.28, [-.3, top - .72]], [.48, [-.24, top - .08]], [.64, [0, top + .26]], [.8, [.2, top + .56]], [1, [e, g + .93]]];
  return V;
}
export const vaultAt = V => { const [s, y] = key(V.K, V.t); return [V.f[0] + V.dir[0] * s, V.y0 + y - .93, V.f[1] + V.dir[1] * s]; };
export function vaultPose(V, g, rider) {
  const B = rider.B; if (!B.LHand || !B.LThigh || !B.Pelvis) return; const L = rider.saved; for (const k of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]); for (const c of ['L', 'R']) for (const k of ['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm', 'Hand']) L.push([B[c + k], B[c + k].quaternion.clone()]);
  const t = V.t, top = V.h, sd = V.side, fw = v3(V.dir[0], 0, V.dir[1]), lf = v3(V.dir[1], 0, -V.dir[0]), W = (s, x, y) => v3(V.f[0] + fw.x * s + lf.x * x, V.y0 + y, V.f[1] + fw.z * s + lf.z * x), sp = (b, a, x) => b && Math.abs(a) > .002 && spin(b, q.setFromAxisAngle(x, a)); g.updateWorldMatrix(true, true);
  const K = (...a) => key(a, t), low = V.low; // خم تنه به جلو و کج شدن روی دست
  const pit = low ? K([0, 0], [.2, .5], [.42, .62], [.6, .35], [.84, .32], [1, 0]) : V.over ? K([0, 0], [.1, .35], [.24, -.12], [.4, .1], [.56, 1.05], [.7, .95], [.84, .2], [.9, .35], [1, 0]) : K([0, 0], [.1, .35], [.24, -.12], [.4, .1], [.6, 1.1], [.78, .7], [1, 0]), rol = low && V.over ? K([0, 0], [.22, 0], [.45, .5], [.6, .52], [.8, .08], [1, 0]) * sd : 0;
  sp(B.Pelvis, pit * .55, lf); sp(B.Pelvis, -rol, fw); sp(B.Spine, pit * .2, lf); sp(B.Spine1, pit * .25, lf); sp(B.Neck, -pit * .55, lf); sp(B.Spine1, rol * .35, fw); g.updateWorldMatrix(true, true);
  const hp = wp(B.LThigh).add(wp(B.RThigh)).multiplyScalar(.5), foot = (c, p, dn = 0) => { const x = c === 'L' ? 1 : -1, F = B[c + 'Foot']; limb(B[c + 'Thigh'], B[c + 'Calf'], F, p, fw.clone().addScaledVector(lf, x * .3).addScaledVector(UP, .35)); const f = fw.clone().multiplyScalar(Math.cos(dn)).addScaledVector(UP, -Math.sin(dn)), d = UP.clone().multiplyScalar(-Math.cos(dn)).addScaledVector(fw, -Math.sin(dn)); put(F, boneQ(d, v3().crossVectors(d, f))); };
  // جای هر پا: اول روی زمین، بعد همراه لگن، آخر روی زمینِ آن طرف
  const air = (c, ds, dx, dy) => hp.clone().addScaledVector(fw, ds).addScaledVector(lf, dx).addScaledVector(UP, dy), mixP = (a, b, u) => a.clone().lerp(b, u), S = (a, b) => smooth(a, b, t), e = V.s1, G = V.y1 + .09;
  for (const c of ['L', 'R']) {
    const x = c === 'L' ? 1 : -1, st = W(V.s0 + (c === 'L' ? .04 : -.06), x * .11, .09), en = W(e + (c === 'L' ? .1 : -.06), x * .12, G); let p, dn = 0;
    if (low && V.over) { const lead = x === -sd, m = air(c, lead ? .12 : -.08, -sd * (lead ? .62 : .42), lead ? -.02 : -.2); p = mixP(mixP(st, m, S(lead ? .2 : .26, lead ? .46 : .5)), en, S(.62, lead ? .82 : .86)); dn = .7 * S(.2, .34) * (1 - S(.7, .84)); }
    else if (low) { const lead = x === sd, on = W(lead ? .14 : .1, x * .12, top + .09); p = mixP(mixP(st, on, S(lead ? .3 : .52, lead ? .52 : .78)), en, S(.8, 1)); if (t > (lead ? .3 : .52) && t < (lead ? .52 : .78)) p.y += .16 * Math.sin(Math.PI * clamp((t - (lead ? .3 : .52)) / (lead ? .22 : .26), 0, 1)); dn = .5 * S(.2, .32) * (1 - S(.42, .55)); }
    else { // بلند: پاها روی دیوار فشار می‌دهند، بعد یک زانو و پا روی لبه، بعد پای دیگر
      const lead = x === sd, u = t < .28 ? 0 : 1, wall = W(-.1, x * .13, Math.max(.35, top - 1.05 + .5 * S(.28, .5) + (lead ? .14 : 0))), on = W(V.over ? .16 : .14, x * .13, top + .09), hang = air(c, -.05, x * .1, -.8); p = mixP(st, hang, S(.11, .2)); p = mixP(p, wall, S(.22, .32)); p = mixP(p, on, S(lead ? .47 : .6, lead ? .6 : .72)); if (u && t > (lead ? .47 : .6) && t < (lead ? .6 : .72)) p.addScaledVector(fw, -.12 * Math.sin(Math.PI * (t - (lead ? .47 : .6)) / .125)); p = mixP(p, V.over ? air(c, .06, x * .11, -.74) : en, S(lead ? .72 : .75, .84)); p = mixP(p, en, S(.84, .9)); dn = .85 * S(.12, .2) * (1 - S(lead ? .5 : .62, lead ? .6 : .72)) + .5 * S(.74, .8) * (1 - S(.84, .9)); }
    foot(c, p, dn);
  }
  for (const c of ['L', 'R']) { // دست‌ها: روی لبه می‌نشینند، بدن را بالا می‌کشند و رها می‌کنند
    const x = c === 'L' ? 1 : -1, plant = low ? V.over ? x === sd ? [.12, .22, .66, .78] : [.12, .22, .42, .56] : [.14, .24, .6, .78] : [.12, .22, .72, .8], w = S(plant[0], plant[1]) * (1 - S(plant[2], plant[3])); if (w < .01) continue;
    const on = low ? .1 : .06, b = ['UpperArm', 'Forearm', 'Hand'].map(n => B[c + n]), q0 = b.map(k => k.quaternion.clone()), to = W(on, x * (low ? .3 : .24), top + .045); limb(...b, to, fw.clone().multiplyScalar(-.8).addScaledVector(lf, x * .8).addScaledVector(UP, low || t > .46 ? .25 : -.7)); const h = palm(rider, c, fw.clone().addScaledVector(lf, x * -.12).addScaledVector(UP, low ? -.05 : t < .4 ? .35 : -.05).normalize(), UP.clone().negate().addScaledVector(fw, low ? 0 : t < .4 ? -.3 : 0)); if (h) hand(B, c, h, .5); if (w < 1) { b.forEach((k, i) => k.quaternion.slerp(q0[i], 1 - w)); b[0].updateWorldMatrix(false, true); } if (!low && w > .5) { for (const f of rider.fingers()[c]) L.push([f, f.quaternion.clone()]); curl(rider, c, .5 * w, .25); }
  }
}
