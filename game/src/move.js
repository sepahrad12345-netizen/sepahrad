// پرش، افتادن، بالا رفتن از مانع و پریدن از روی دیوار
import * as T from 'three';
import { clamp, damp, lerp } from './util.js';
import { Leap, GR, JUMP, WIND } from './leap.js'; import { vaultOf, vaultAt, vaultPose } from './vault.js';
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export function makeMover({ P, W, hero, thud, wet }) {
  let v = null, vs = null, wind = null, rest = 0, arc = 0, vy0 = JUMP, runk = 0, fall = 0, land = null, lp = new Leap(), seq = 0, B = null, body = null, saved = [], amt = 0, sw = 0, lg = null; const X = new T.Vector3(1, 0, 0), q = new T.Quaternion(), pq = new T.Quaternion(), hq = new T.Quaternion(), r = new T.Quaternion();
  // بلندترین سطحی که زیر پاست: زمین، یا لبه‌ی جعبه‌ای که از ارتفاع فعلی پایین‌تر است
  const floor = (x, z, y, pad = .12) => { let g = W.ground(x, z, y); for (const c of W.nearColliders(x, z)) { const t = c.y + c.h; if (!c.off && t <= y + (c.s || .3) && t > g && (c.r ? c.r > (c.au ? .12 : .35) && Math.hypot(x - c.x, z - c.z) < c.r + pad : x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad && (!c.o || W.inBox(c, x, z, pad)))) g = t; } if (g < y - .22 && g > y - 1.6 && !P.swim) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, s = Math.sin(a) * .26, k = Math.cos(a) * .26, m = Math.min(W.ground(x + s, z + k, y), W.ground(x - s, z - k, y)); if (m > y - .14 && m < y + .3) return m; } return g; };
  const m = { get wind() { return !!wind; }, get sent() { return !seq ? null : lg ? [seq, 3, ...lg] : vs ? [seq, 2, ...vs] : [seq, runk > .5 ? 1 : 0]; }, get busy() { return !!v; }, get air() { return !!P.air || !!v; }, floor, mark(a) { seq = seq % 1e6 + 1; vs = null; lg = a; }, /* قدم بلند روی لبه؛ بقیه هم می‌بینند */
    jump() {
      if (P.air && P.tryChute?.()) return 'chute'; if (v || wind || P.air || P.car || P.ride || rest > 0) return false; const s = Math.sin(P.h), c = Math.cos(P.h), hit = Math.min(W.ray(P.x, P.y + .45, P.z, s, 0, c, 1.35, 1), W.ray(P.x, P.y + .85, P.z, s, 0, c, 1.35, 1));
      { const E = hit >= 1.3 && m.wall?.(P.h); if (E && E.dy > .4 && E.dy <= 2.45 && E.d < 1.15) { const L = E.d + .55, x = P.x + s * L, z = P.z + c * L, y = floor(x, z, E.y, 0); if (Math.abs(y - E.y) < .3 && !W.push(x, z, .3, y + .15, 1)) { v = vaultOf(P, E.d, E.dy, [x, y, z], false, P.h); seq = seq % 1e6 + 1; lg = null; vs = [E.d, E.dy, v.s1, v.y1, 0, v.side].map(n => Math.round(n * 100) / 100); P.v = 0; land = null; P.swim = 0; m.sy = 0; return 'vault'; } } } // لبه‌ی خاکی یا پیاده‌روی بلند: با دست بالا می‌کشد
      if (hit < 1.3) { // دیوار جلوست: قدش چقدر است و آن طرفش جا هست؟
        let top = 0; for (let h = .5; h <= 2.55; h += .1) if (W.ray(P.x, P.y + h, P.z, s, 0, c, hit + .6, 1) > hit + .5) { top = h; break; }
        if (top) { let to = null; for (let L = hit + .5; L < hit + 1.3; L += .15) { const x = P.x + s * L, z = P.z + c * L, g = W.ground(x, z, P.y); if (g > P.y - 4 && !W.push(x, z, .34, g + .1, 1)) { to = [x, g, z]; break; } }
          if (!to && top <= 2.3) { const L = hit + .55, x = P.x + s * L, z = P.z + c * L, y = floor(x, z, P.y + top + .15, 0); if (y > P.y + .2 && !W.push(x, z, .3, y + .15, 1)) to = [x, y, z]; }
          if (to) { v = vaultOf(P, hit, top, to, to[1] < P.y + top - .3, P.h); seq = seq % 1e6 + 1; lg = null; vs = [hit, top, v.s1, v.y1, v.over ? 1 : 0, v.side].map(n => Math.round(n * 100) / 100); P.v = 0; land = null; P.swim = 0; m.sy = 0; return 'vault'; } }
      } if (P.swim || P.wade > .75) return false;
      runk = P.v > 2.3 ? 1 : 0; wind = { t: 0, d: WIND[runk] }; land = null; vs = lg = null; lp.side = -lp.side; seq = seq % 1e6 + 1; return 'jump';
    },
    // حرکت عمودی؛ خروجی true یعنی کنترل راه رفتن دست پرش است
    step(dt) {
      rest = Math.max(0, rest - dt); if (wind && !P.swim) { wind.t += dt; if (wind.t >= wind.d) { wind = null; P.hb = P.y; P.air = 1; arc = 1; fall = 0; P.vy = vy0 = JUMP; if (!runk) P.v = P.v > .3 ? Math.max(P.v, 1.1) : 0; } }
      if (v) { v.t = Math.min(1, v.t + dt / v.d); [P.x, P.y, P.z] = vaultAt(v); if (!v.s && v.t > .16) { v.s = 1; thud?.(.6); } if (v.t >= 1) { P.y = v.y0 + v.y1; v = null; land = null; rest = .3; P.air = 0; P.v = 0; } else if (!v.e && v.t > .85) { v.e = 1; thud?.(2); } return true; }
      const wl = W.waterAt?.(P.x, P.z, P.y) ?? null, wf = wl === null ? 0 : floor(P.x, P.z, P.y); P.wl = wl; P.wade = wl === null ? 0 : Math.max(0, wl - P.y);
      if (wl !== null && wl - wf > (P.swim ? 1.2 : 1.34) && P.y < wl - (P.swim ? .6 : 1.05)) { // شناور: با ضربه پایین می‌رود و آب بالا می‌آوردش
        if (!P.swim) { P.swim = 1; m.sy = P.air ? clamp(P.vy * .62, -4.6, 0) : 0; if (P.air) wet?.(P.vy); P.air = P.chute = 0; wind = land = null; P.hb = undefined; arc = 0; } const to = wl - 1.45; m.sy = (m.sy || 0) + ((to - P.y) * 13 - (m.sy || 0) * 4.4) * dt; P.y = Math.max(wf, P.y + m.sy * dt); P.wade = 0; return false; }
      if (P.swim) { P.swim = 0; m.sy = 0; }
      const g = floor(P.x, P.z, P.y); if (P.air) { if (P.chute) P.vy = damp(P.vy, -3.4, 2.2, dt); else P.vy = Math.max(-55, P.vy - GR * dt); if (P.wade > .5 && P.vy < -1.6) { wet?.(P.vy); P.vy *= .35; } if (P.vy < -vy0 * 1.15 || !arc) { fall += dt; P.hb = undefined; } P.y += P.vy * dt; if (P.y <= g && P.vy <= 0) { P.y = g; P.air = 0; P.hb = undefined; arc = 0; rest = .1; if (!P.chute) { land = { t: 0, v: -P.vy, run: runk && P.v > 1.6 && P.vy > -7 ? 1 : 0 }; if (!land.run) P.v = 0; } runk = land?.run ? 1 : 0; thud?.(-P.vy); } } else if (g < P.y - .42) { P.air = 1; P.vy = 0; arc = 0; fall = 0; runk = 0; P.hb = undefined; } else P.y = damp(P.y, g, 14, dt); return false;
    },
    reset() { v = wind = land = null; P.hb = undefined; rest = arc = 0; P.air = P.swim = P.chute = 0; P.vy = 0; m.unpose(); m.off?.(); },
    // حرکت ضبط‌شده‌ی پرش: جمع شدن، کنده شدن، هوا، فرود. خروجی: بدن دست پرش است
    hop(rig, dt) {
      if (P.swim || P.chute || P.car || P.ride || v) return false; const n = runk ? lp.side > 0 ? 'JumpR' : 'JumpR2' : 'JumpS', I = rig.I[n]; if (!I) return false; if (wind) { rig.hop(n, lerp(I.wd, I.tk, wind.t / wind.d)); return true; }
      if (P.air) { if (!arc && fall < .12) return false; const u = arc ? clamp((vy0 - P.vy) / (2 * vy0), 0, 1) : clamp(.35 + fall * .7, 0, .8); rig.hop(n, lerp(I.tk, I.ld, Math.min(u, fall > 0 && arc ? .9 : 1))); return true; }
      if (land) { land.t += dt; const s = land.v > 6 ? .85 : 1.25; const f = I.ld + land.t * 30 * s; if (land.run || f >= I.n - 1 || f > I.ld + 9 && m.go) { const r = land.run; land = null; if (r) { rig.one = { k: 'go', n, I, f: I.ld, f0: I.ld, h0: P.h, y0: 0, yn: 0, ex: 0, t: 0, j: 1 }; return true; } rig.one = null; rig.ease(.3); return false; } rig.hop(n, f); P.v = 0; return true; } return false;
    }, get landing() { return !!land; },
    unpose() { for (const [b, o] of saved) b.quaternion.copy(o); saved = []; },
    pose(bd, dt, rider) {
      if (bd !== body) { body = bd; B = {}; bd.traverse(o => { const k = /Bip01_?\s?([LR])[_ ]?(Thigh|Calf|UpperArm|Forearm)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else if (/Bip01[_ ]?Spine1$/.test(o.name)) B.S = o; }); }
      if (rider && !P.car && !P.ride && !P.swim && !P.chute) {
        if (v) return vaultPose(v, hero, rider); if (P.air && fall > .3) return lp.flail(hero, rider, fall, dt); // افتادن از بلندی: دست و پا زدن روی همان حرکت پرش
      }
      amt = damp(amt, P.swim && !P.sw || P.chute ? 1 : 0, 16, dt); if (amt < .03 || P.car || P.ride) return; let A; sw += dt * (2.2 + P.v * 1.6);
      if (P.swim) { const f = Math.sin(sw * 2.4) * .3, on = P.v > .4; A = on ? { LUpperArm: -(sw % 6.283), RUpperArm: -((sw + 3.14) % 6.283), LThigh: f, RThigh: -f, LCalf: .25, RCalf: .25, S: -.1 } : { LUpperArm: -.9 + f, RUpperArm: -.9 - f, LThigh: -.5 + f, RThigh: -.5 - f, LCalf: .7, RCalf: .7 }; }
      else if (P.chute) A = { LUpperArm: -2.7, RUpperArm: -2.7, LForearm: -.3, RForearm: -.3, LThigh: -.35, RThigh: -.2, LCalf: .5, RCalf: .4 };
      else return;
      hero.updateWorldMatrix(true, true); hero.getWorldQuaternion(hq); for (const k of ['S', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) { const b = B[k], a = A[k]; if (!b || !a) continue; saved.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(pq); r.setFromAxisAngle(X, a * amt); q.copy(pq).invert().multiply(hq).multiply(r).multiply(hq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); }
    } };
  return m;
}
