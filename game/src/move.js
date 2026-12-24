// پرش، افتادن، بالا رفتن از مانع و پریدن از روی دیوار
import * as T from 'three';
import { clamp, damp } from './util.js';
const GR = 15, JUMP = 5.4, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function makeMover({ P, W, hero, thud }) {
  let v = null, B = null, body = null, saved = [], amt = 0, land = 0, sw = 0; const X = new T.Vector3(1, 0, 0), q = new T.Quaternion(), pq = new T.Quaternion(), hq = new T.Quaternion(), r = new T.Quaternion();
  // بلندترین سطحی که زیر پاست: زمین، یا لبه‌ی جعبه‌ای که از ارتفاع فعلی پایین‌تر است
  const floor = (x, z, y, pad = .12) => { let g = W.ground(x, z); for (const c of W.nearColliders(x, z)) { const t = c.y + c.h; if (!c.off && t <= y + (c.s || .3) && t > g && (c.r ? c.r > .35 && Math.hypot(x - c.x, z - c.z) < c.r + pad : x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad)) g = t; } return g; };
  const m = { get busy() { return !!v; }, get air() { return !!P.air || !!v; }, floor,
    jump() {
      if (P.air && P.tryChute?.()) return 'chute'; if (v || P.air || P.car || P.ride || P.swim) return false; const s = Math.sin(P.h), c = Math.cos(P.h), hit = Math.min(W.ray(P.x, P.y + .45, P.z, s, 0, c, 1.35), W.ray(P.x, P.y + .85, P.z, s, 0, c, 1.35));
      if (hit < 1.3) { // دیوار جلوست: قدش چقدر است و آن طرفش جا هست؟
        let top = 0; for (let h = .5; h <= 2.55; h += .1) if (W.ray(P.x, P.y + h, P.z, s, 0, c, hit + .6) > hit + .5) { top = h; break; }
        if (top) { let to = null; for (let L = hit + .5; L < hit + 2.4; L += .15) { const x = P.x + s * L, z = P.z + c * L, g = W.ground(x, z); if (g > P.y - 4 && !W.push(x, z, .34, g + .1)) { to = [x, g, z]; break; } }
          if (!to && top <= 2.3) { const L = hit + .55, x = P.x + s * L, z = P.z + c * L, y = floor(x, z, P.y + top + .15, 0); if (y > P.y + .2 && !W.push(x, z, .3, y + .15)) to = [x, y, z]; }
          if (to) { v = { t: 0, d: .5 + top * .22, a: [P.x, P.y, P.z], b: to, w: [P.x + s * (hit + .1), P.y + top, P.z + c * (hit + .1)], over: to[1] < P.y + top - .3 }; P.v = 0; return 'vault'; } }
      }
      P.air = 1; P.vy = JUMP; return 'jump';
    },
    // حرکت عمودی؛ خروجی true یعنی کنترل راه رفتن دست پرش است
    step(dt) {
      if (v) { v.t = Math.min(1, v.t + dt / v.d); const t = v.t, up = sm(t / .55), ov = sm((t - .42) / .5), { a, b, w } = v, peak = w[1] + .04; P.x = a[0] + (w[0] - a[0]) * sm(t / .4) * .75 + (b[0] - a[0] - (w[0] - a[0]) * .75) * ov; P.z = a[2] + (w[2] - a[2]) * sm(t / .4) * .75 + (b[2] - a[2] - (w[2] - a[2]) * .75) * ov; const y = a[1] + (peak - a[1]) * up; P.y = t < .62 ? y : y + (b[1] - y) * Math.pow((t - .62) / .38, 1.7); if (t >= 1) { P.x = b[0]; P.y = b[1]; P.z = b[2]; v = null; land = .22; P.air = 0; P.v = 2.5; thud?.(1); } return true; }
      if (W.ground(P.x, P.z) < -2.55 && P.y < -1.5 && floor(P.x, P.z, P.y) < -2.5) { if (!P.swim) { P.swim = 1; P.air = P.chute = 0; thud?.(1); } P.y = damp(P.y, -1.72, 5, dt); return false; } P.swim = 0;
      const g = floor(P.x, P.z, P.y); if (P.air) { if (P.chute) P.vy = damp(P.vy, -3.4, 2.2, dt); else P.vy = Math.max(-55, P.vy - GR * dt); P.y += P.vy * dt; if (P.y <= g && P.vy <= 0) { P.y = g; P.air = 0; land = Math.min(.35, -P.vy * .03); thud?.(-P.vy); } } else if (g < P.y - .42) { P.air = 1; P.vy = 0; } else P.y = damp(P.y, g, 14, dt); return false;
    },
    reset() { v = null; P.air = P.swim = P.chute = 0; P.vy = 0; land = 0; m.unpose(); },
    unpose() { for (const [b, o] of saved) b.quaternion.copy(o); saved = []; },
    pose(bd, dt) {
      if (bd !== body) { body = bd; B = {}; bd.traverse(o => { const k = /Bip01_?\s?([LR])[_ ]?(Thigh|Calf|UpperArm|Forearm)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else if (/Bip01[_ ]?Spine1$/.test(o.name)) B.S = o; }); }
      land = Math.max(0, land - dt); amt = damp(amt, m.air || land > 0 || P.swim ? 1 : 0, 16, dt); if (amt < .03 || P.car || P.ride) return; let A; sw += dt * (2.2 + P.v * 1.6);
      if (P.swim) { const f = Math.sin(sw * 2.4) * .3, on = P.v > .4; A = on ? { LUpperArm: -(sw % 6.283), RUpperArm: -((sw + 3.14) % 6.283), LThigh: f, RThigh: -f, LCalf: .25, RCalf: .25, S: -.1 } : { LUpperArm: -.9 + f, RUpperArm: -.9 - f, LThigh: -.5 + f, RThigh: -.5 - f, LCalf: .7, RCalf: .7 }; }
      else if (P.chute) A = { LUpperArm: -2.7, RUpperArm: -2.7, LForearm: -.3, RForearm: -.3, LThigh: -.35, RThigh: -.2, LCalf: .5, RCalf: .4 };
      else if (v) { const t = v.t, reach = 1 - sm((t - .3) / .25), tuck = sm((t - .25) / .25) * (1 - sm((t - .8) / .2)); A = { LUpperArm: -2.5 * reach - .5 * tuck, RUpperArm: -2.5 * reach - .5 * tuck, LThigh: -1.7 * tuck, RThigh: -1.25 * tuck, LCalf: 1.8 * tuck, RCalf: 1.9 * tuck, S: .45 * tuck }; }
      else if (P.air) { const u = clamp(P.vy / JUMP, -1, 1); A = { LThigh: -.95 - u * .25, RThigh: .1, LCalf: 1.15, RCalf: .9 + u * .3, LUpperArm: .35, RUpperArm: -1.0 - u * .5, LForearm: -.5, RForearm: -.5, S: .15 }; }
      else { const k = land / .3; A = { LThigh: -.7 * k, RThigh: -.6 * k, LCalf: 1.2 * k, RCalf: 1.1 * k, S: .35 * k }; }
      hero.updateWorldMatrix(true, true); hero.getWorldQuaternion(hq); for (const k of ['S', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) { const b = B[k], a = A[k]; if (!b || !a) continue; saved.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq); r.setFromAxisAngle(X, a * amt); q.copy(pq).invert().multiply(hq).multiply(r).multiply(hq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); }
    } };
  return m;
}
