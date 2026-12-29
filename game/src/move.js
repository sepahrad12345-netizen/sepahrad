// پرش، افتادن، بالا رفتن از مانع و پریدن از روی دیوار
import * as T from 'three';
import { clamp, damp } from './util.js';
import { Leap, GR, JUMP, WIND, LAND } from './leap.js';
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function makeMover({ P, W, hero, thud }) {
  let v = null, wind = null, rest = 0, arc = 0, vy0 = JUMP, runk = 0, fall = 0, land = null, lp = new Leap(), seq = 0, B = null, body = null, saved = [], amt = 0, sw = 0; const X = new T.Vector3(1, 0, 0), q = new T.Quaternion(), pq = new T.Quaternion(), hq = new T.Quaternion(), r = new T.Quaternion();
  // بلندترین سطحی که زیر پاست: زمین، یا لبه‌ی جعبه‌ای که از ارتفاع فعلی پایین‌تر است
  const floor = (x, z, y, pad = .12) => { let g = W.ground(x, z, y); for (const c of W.nearColliders(x, z)) { const t = c.y + c.h; if (!c.off && t <= y + (c.s || .3) && t > g && (c.r ? c.r > (c.au ? .12 : .35) && Math.hypot(x - c.x, z - c.z) < c.r + pad : x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad && (!c.o || W.inBox(c, x, z, pad)))) g = t; } return g; };
  const m = { get wind() { return !!wind; }, get sent() { return seq ? [seq, runk > .5 ? 1 : 0] : null; }, get busy() { return !!v; }, get air() { return !!P.air || !!v; }, floor,
    jump() {
      if (P.air && P.tryChute?.()) return 'chute'; if (v || wind || P.air || P.car || P.ride || P.swim || rest > 0) return false; const s = Math.sin(P.h), c = Math.cos(P.h), hit = Math.min(W.ray(P.x, P.y + .45, P.z, s, 0, c, 1.35, 1), W.ray(P.x, P.y + .85, P.z, s, 0, c, 1.35, 1));
      if (hit < 1.3) { // دیوار جلوست: قدش چقدر است و آن طرفش جا هست؟
        let top = 0; for (let h = .5; h <= 2.55; h += .1) if (W.ray(P.x, P.y + h, P.z, s, 0, c, hit + .6, 1) > hit + .5) { top = h; break; }
        if (top) { let to = null; for (let L = hit + .5; L < hit + 1.3; L += .15) { const x = P.x + s * L, z = P.z + c * L, g = W.ground(x, z, P.y); if (g > P.y - 4 && !W.push(x, z, .34, g + .1, 1)) { to = [x, g, z]; break; } }
          if (!to && top <= 2.3) { const L = hit + .55, x = P.x + s * L, z = P.z + c * L, y = floor(x, z, P.y + top + .15, 0); if (y > P.y + .2 && !W.push(x, z, .3, y + .15, 1)) to = [x, y, z]; }
          if (to) { v = { t: 0, d: .5 + top * .22, a: [P.x, P.y, P.z], b: to, w: [P.x + s * (hit + .1), P.y + top, P.z + c * (hit + .1)], over: to[1] < P.y + top - .3, n: [P.x + s * Math.max(0, hit - .28), P.z + c * Math.max(0, hit - .28)] }; P.v = 0; land = null; return 'vault'; } }
      }
      runk = clamp((P.v - 1.2) / 2.2, 0, 1); wind = { t: 0, d: WIND[runk > .5 ? 1 : 0] }; land = null; lp.side = -lp.side; seq = seq % 1e6 + 1; return 'jump';
    },
    // حرکت عمودی؛ خروجی true یعنی کنترل راه رفتن دست پرش است
    step(dt) {
      rest = Math.max(0, rest - dt); if (wind && !P.swim) { wind.t += dt; if (wind.t >= wind.d) { wind = null; P.hb = P.y; P.air = 1; arc = 1; fall = 0; P.vy = vy0 = JUMP; if (runk < .5) P.v = Math.max(P.v, .9); } }
      if (v) { v.t = Math.min(1, v.t + dt / v.d); const t = v.t, up = sm(t / .55), ov = sm((t - .42) / .5), { a, b, w, n } = v, peak = w[1] + .04; /* تا پا به بالای مانع نرسیده بدن جلو نمی‌رود */ P.x = a[0] + (n[0] - a[0]) * sm(t / .4) + (b[0] - n[0]) * ov; P.z = a[2] + (n[1] - a[2]) * sm(t / .4) + (b[2] - n[1]) * ov; const y = a[1] + (peak - a[1]) * up; P.y = t < .62 ? y : y + (b[1] - y) * Math.pow((t - .62) / .38, 1.7); if (t >= 1) { P.x = b[0]; P.y = b[1]; P.z = b[2]; v = null; land = { t: 0, f: .7, run: .5 }; rest = .3; P.air = 0; P.v = 1.6; thud?.(2); } return true; }
      if (W.ground(P.x, P.z, P.y) < -2.55 && P.y < -1.5 && floor(P.x, P.z, P.y) < -2.5) { if (!P.swim) { P.swim = 1; P.air = P.chute = 0; thud?.(1); } P.y = damp(P.y, -1.72, 5, dt); return false; } P.swim = 0;
      const g = floor(P.x, P.z, P.y); if (P.air) { if (P.chute) P.vy = damp(P.vy, -3.4, 2.2, dt); else P.vy = Math.max(-55, P.vy - GR * dt); if (P.vy < -vy0 * 1.15 || !arc) { fall += dt; P.hb = undefined; } P.y += P.vy * dt; if (P.y <= g && P.vy <= 0) { P.y = g; P.air = 0; P.hb = undefined; arc = 0; rest = .1; if (!P.chute) { land = { t: 0, f: .35 + -P.vy * .16, run: clamp((P.v - 1.2) / 2.2, 0, 1) }; P.v *= P.vy < -7 ? .4 : runk > .5 ? .92 : .7; } thud?.(-P.vy); } } else if (g < P.y - .42) { P.air = 1; P.vy = 0; arc = 0; fall = 0; P.hb = undefined; } else P.y = damp(P.y, g, 14, dt); return false;
    },
    reset() { v = wind = land = null; P.hb = undefined; rest = arc = 0; P.air = P.swim = P.chute = 0; P.vy = 0; m.unpose(); },
    unpose() { for (const [b, o] of saved) b.quaternion.copy(o); saved = []; },
    pose(bd, dt, rider) {
      if (bd !== body) { body = bd; B = {}; bd.traverse(o => { const k = /Bip01_?\s?([LR])[_ ]?(Thigh|Calf|UpperArm|Forearm)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else if (/Bip01[_ ]?Spine1$/.test(o.name)) B.S = o; }); }
      if (rider && !P.car && !P.ride && !P.swim && !P.chute) {
        if (v) return lp.climb(hero, rider, v.t, v.w); if (wind) return lp.pose(hero, rider, { k: 'wind', u: wind.t / wind.d, run: runk }, dt);
        if (P.air) return lp.pose(hero, rider, { k: 'air', u: arc ? clamp((vy0 - P.vy) / (2 * vy0), 0, 1) : .75, run: arc ? runk : 0, fall: arc ? Math.max(0, fall - .1) : fall }, dt);
        if (land) { land.t += dt; if (land.t >= LAND) land = null; else return lp.pose(hero, rider, { k: "land", u: land.t / LAND, run: land.run, f: land.f }, dt); }
      }
      amt = damp(amt, P.swim || P.chute ? 1 : 0, 16, dt); if (amt < .03 || P.car || P.ride) return; let A; sw += dt * (2.2 + P.v * 1.6);
      if (P.swim) { const f = Math.sin(sw * 2.4) * .3, on = P.v > .4; A = on ? { LUpperArm: -(sw % 6.283), RUpperArm: -((sw + 3.14) % 6.283), LThigh: f, RThigh: -f, LCalf: .25, RCalf: .25, S: -.1 } : { LUpperArm: -.9 + f, RUpperArm: -.9 - f, LThigh: -.5 + f, RThigh: -.5 - f, LCalf: .7, RCalf: .7 }; }
      else if (P.chute) A = { LUpperArm: -2.7, RUpperArm: -2.7, LForearm: -.3, RForearm: -.3, LThigh: -.35, RThigh: -.2, LCalf: .5, RCalf: .4 };
      else return;
      hero.updateWorldMatrix(true, true); hero.getWorldQuaternion(hq); for (const k of ['S', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) { const b = B[k], a = A[k]; if (!b || !a) continue; saved.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq); r.setFromAxisAngle(X, a * amt); q.copy(pq).invert().multiply(hq).multiply(r).multiply(hq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); }
    } };
  return m;
}
