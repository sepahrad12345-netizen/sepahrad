// فیزیک ماشین: مدل دوچرخه با سُر خوردن جانبی، برخورد با شهر و ماشین‌های دیگر
import * as T from 'three';
import { clamp, lerp, damp, angDiff } from './util.js';
import * as BK from './bike.js';
import * as MT from './bikes.js';
import { fit, ride, rigid } from './mods.js';
const SPEC = { city: { a: 5.2, top: 46 }, germ: { a: 7, top: 62 }, suv: { a: 6, top: 52 }, sport: { a: 10, top: 80 }, work: { a: 3.6, top: 32 }, bike: { a: 3.4, top: 13 }, moto: { a: 5.4, top: 27 } };
const own = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; };
export class Car {
  constructor(kit, c) {
    this.c = c; this.root = new T.Group(); this.cab = c.bike ? this.root : new T.Group(); if (!c.bike) this.root.add(this.cab); this.dress(kit); this.S = SPEC[c.group]; this.m = c.group === 'work' ? 3 : c.group === 'suv' ? 1.5 : c.moto ? .2 : c.bike ? .12 : 1; this.fuel = .55 + Math.random() * .45; this.hp = 1;
    this.x = this.z = this.y = this.h = this.vx = this.vz = this.steer = this.dist = this.pitch = this.roll = this.sp = this.sr = this.spin = 0; this.vf = 0; this.hit = 0;
  }
  // مدل ماشین؛ وقتی مدل کامل رسید دوباره صدا زده می‌شود و رنگ می‌ماند
  dress(kit) {
    const c = this.c, old = this.paint; for (const o of [this.model, this.lod]) o?.removeFromParent(); this.lod = null; this.body = null; this.near = undefined; this.model = kit.root.clone(true); this.root.add(this.model); this.wheels = []; let paint, solid;
    this.model.traverse(o => { if (/^wheel_..$/.test(o.name)) { o.rotation.order = 'YXZ'; this.wheels.push(o); } if (o.isMesh && o.material.name === 'paint') { o.material = paint ||= o.material.clone(); } if (o.isMesh && o.material.name === 'solid') o.material = solid ||= own(o.material); });
    if (solid) { if (paint) solid.color = paint.color; else paint = solid; if (this.solid && this.solid !== old) this.solid.dispose(); this.solid = solid; } if (old && paint) { paint.color.copy(old.color); old.dispose(); } this.paint = paint; if (kit.lod) { this.lod = kit.lod.clone(true); this.lod.visible = false; this.lod.traverse(o => { if (/^wheel_..$/.test(o.name)) { o.rotation.order = 'YXZ'; this.wheels.push(o); } if (o.isMesh && o.material.name === 'paint') o.material = paint; if (o.isMesh && o.material.name === 'solid') { if (!solid) { solid = own(o.material); if (paint) solid.color = paint.color; this.solid = solid; } o.material = solid; } }); this.root.add(this.lod); } const s = kit.bb.getSize(new T.Vector3()); this.L = s.z; this.W = Math.min(s.x, c.group === 'work' ? 2.5 : 1.95); this.H = s.y; const f = this.wheels.find(w => w.name === 'wheel_fl'), r = this.wheels.find(w => w.name === 'wheel_rl');
    this.base = f && r ? f.position.z - r.position.z : 2.6; this.wr = f?.position.y || .31; this.track = f ? Math.abs(f.position.x) : .75; if (c.bike) { const m = c.moto && c.mk; this.base = m ? m.wb : 1.07; this.wr = m ? m.wr : .345; this.track = .12; this.W = m ? m.W : .56; this.L = m ? m.L : 1.72; (m ? MT : BK).rig(this); } else { for (const w of this.wheels) w.rotation.order = 'YZX'; rigid(this.model); if (this.lod) rigid(this.lod); if (this.mod) fit(this); } if (this.dmg) { this.dmg.map.clear(); this.dmg.x = []; this.dmg.build(); }
  }
  setColor(x) { if (this.c.color) this.paint?.color.set(x); }
  place(x, z, h, W) { this.x = x; this.z = z; this.h = h; this.y = W.ground(x, z); this.vx = this.vz = 0; this.sync(W, 1); }
  detail(on) { if (!this.lod || on === this.near) return; this.near = on; const a = on ? this.model : this.lod, b = on ? this.lod : this.model, h = this.model.parent || this.lod.parent; h.add(a); h.remove(b); a.visible = true; a.updateMatrixWorld(true); this.dmg?.sync(); }
  // دایره‌های برخورد در طول ماشین
  circles() { const r = this.W / 2, d = this.L / 2 - r, s = Math.sin(this.h), c = Math.cos(this.h); const n = Math.max(3, Math.ceil(this.L / this.W)), o = []; for (let i = 0; i < n; i++) { const q = d - 2 * d * i / (n - 1); o.push([this.x + s * q, this.z + c * q, r, q]); } return o; }
  bump(px, pz, off, e = .25) { // جابه‌جایی + حذف سرعتِ رو به مانع
    this.x += px; this.z += pz; const l = Math.hypot(px, pz); if (l < 1e-6) return 0; const nx = px / l, nz = pz / l, vn = this.vx * nx + this.vz * nz; if (vn >= 0) return 0;
    this.vx -= nx * vn * (1 + e); this.vz -= nz * vn * (1 + e); this.spin += clamp(off * (Math.cos(this.h) * nx - Math.sin(this.h) * nz) * -vn * .05, -1.6, 1.6); return -vn;
  }
  step(dt, W, inp) {
    if (this.c.moto) return MT.step(this, dt, W, inp);
    const { gas = 0, brake = 0, turn = 0, hand = 0, nos = 0, sk = 0, dead = 0 } = inp, S = this.S, U = this.tn || {}, A = S.a * (1 + .13 * (U.e || 0)) * (nos ? 1.7 : 1), TP = S.top * (1 + .045 * (U.e || 0)) * (nos ? 1.14 : 1); let s = Math.sin(this.h), c = Math.cos(this.h), vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s; const v0 = vf;
    const road = W.onRoad(this.x, this.z) || W.ground(this.x, this.z) < .3, grip = (road ? 1 : .7) * (1 + .07 * (U.g || 0) + .10 * sk);
    if (gas) vf += (vf < -.5 ? 18 : A * Math.max(0, 1 - Math.pow(Math.max(0, vf) / (TP * (road ? 1 : .55)), 1.6))) * gas * dt;
    if (brake) { if (vf > .6) vf = Math.max(0, vf - 21 * (1 + .12 * (U.b || 0)) * (road ? 1 : .75) * brake * dt); else if (!dead) vf = Math.max(-10, vf - 6 * brake * dt); else vf = Math.min(vf + 6 * dt, 0) || Math.max(0, vf - 6 * dt); }
    vf -= clamp(vf, -1, 1) * (gas ? .05 : .9 + Math.abs(vf) * .035) * dt * (road ? 1 : 2.2); if (hand) vf -= clamp(vf, -1, 1) * 6 * dt; if (!gas && !brake && Math.abs(vf) < .08) vf = 0;
    const av = Math.abs(vf), max = lerp(.76, .10, clamp(Math.pow(av / 46, .75), 0, 1)); this.steer = damp(this.steer, turn * max, turn ? 11 : 14, dt);
    let yr = vf * Math.tan(this.steer) / this.base; const lim = lerp(17, 11, clamp((av - 12) / 22, 0, 1)) * grip * (hand ? 1.4 : 1) / Math.max(1, av); yr = clamp(yr, -lim, lim); this.spin = damp(this.spin, 0, 4, dt);
    vl = damp(vl, 0, hand ? 1.6 : lerp(15, 8, clamp(Math.abs(vl) / 7, 0, 1)) * grip, dt); this.slip = Math.abs(vl);
    this.vx = s * vf + c * vl; this.vz = c * vf - s * vl; this.h += (yr + this.spin) * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.vf = vf; this.dist += (hand ? 0 : vf) * dt;
    let hit = 0; for (const [x, z, r, o] of this.circles()) { const p = W.push(x, z, r, this.y + .3); if (p) { const b = this.bump(p[0], p[1], o); if (b > hit) { hit = b; const l = Math.hypot(p[0], p[1]) || 1; this.hx = x - p[0] / l * r; this.hz = z - p[1] / l * r; this.hnx = p[0] / l; this.hnz = p[1] / l; } } } this.hit = hit; if (W.med) { const m = W.med(this.x + s * this.base / 2, this.z + c * this.base / 2) > 0 ? 1 : 0; if (m && !this.md && Math.abs(vf) > 1) { this.vx *= .93; this.vz *= .93; } this.md = m; } if (hit > 2.5) this.hp = Math.max(.05, this.hp - hit * .008 / Math.sqrt(this.m));
    // خوابیدن بدنه روی فنر
    const al = clamp((vf - v0) / dt, -13, 11), tp = -al * .0042, tr = clamp(yr * vf, -10, 10) * -.0055; this.sp += ((tp - this.pitch) * 90 - this.sp * 9) * dt; this.pitch += this.sp * dt; this.sr += ((tr - this.roll) * 90 - this.sr * 9) * dt; this.roll += this.sr * dt;
  }
  sync(W, dt) {
    const s = Math.sin(this.h), c = Math.cos(this.h), b = this.base / 2, t = this.track, g = (f, l) => W.ground(this.x + s * f + c * l, this.z + c * f - s * l), a = g(b, t), d = g(b, -t), e = g(-b, t), f = g(-b, -t), k = dt >= 1 ? 1 : 1 - Math.exp(-26 * dt);
    // ضربه‌ی سرعت‌گیر و چاله روی فنر جلو و عقب
    { const F = (a + d) / 2, B = (e + f) / 2, S = (a + e - d - f) / 2, q = clamp(F - (this.lF ?? F), -.06, .06), p = clamp(B - (this.lB ?? B), -.06, .06), u = clamp(S - (this.lS ?? S), -.06, .06); this.lF = F; this.lB = B; this.lS = S; this.jolt = 0; if (this.c.moto) { if (dt < 1) { MT.bumps(this, q, p); this.jolt = Math.max(Math.abs(q), Math.abs(p)) * Math.min(20, Math.abs(this.vf)) * .5; } } else if (dt < 1 && Math.abs(F) < .3) { this.sp += (p - q) * 4.5; this.sr += u * 5; this.jolt = Math.max(Math.abs(q), Math.abs(p)) * Math.min(20, Math.abs(this.vf)); } }
    { const G = (a + d + e + f) / 4; if (dt < 1 && (this.air || G < this.y - .42)) { // چرخ‌ها از زمین کنده شد
      if (!this.air) { this.air = 1; this.at = 0; this.ax = this.x; this.az = this.z; this.vy = clamp(this.vy || 0, -4, 11); } this.at += dt; this.vy -= 13 * dt; this.y += this.vy * dt; if (this.y > G) { this.gp = damp(this.gp || 0, .06, 1.2, dt); this.gr = damp(this.gr || 0, 0, 1.2, dt); this.root.position.set(this.x, this.y, this.z); this.root.rotation.set(this.gp, this.h, this.gr, 'YXZ'); for (const w of this.wheels) w.rotation.x = this.dist / this.wr % (Math.PI * 2); if (this.c.moto) this.root.rotation.z = MT.animate(this, dt); return; }
      this.y = G; this.air = 0; this.flew = [Math.hypot(this.x - this.ax, this.z - this.az), this.at]; this.jolt = Math.max(this.jolt || 0, -this.vy * .09); this.sp += -this.vy * .12; this.vy = 0; }
      const y0 = this.y; this.y += (G - this.y) * k; if (dt < 1 && dt > 0) this.vy = damp(this.vy || 0, (this.y - y0) / dt, 14, dt); else this.vy = this.air = 0; } this.gp = (this.gp || 0) + (Math.atan2((e + f - a - d) / 2, this.base) - (this.gp || 0)) * k; this.gr = (this.gr || 0) + (Math.atan2((a + e - d - f) / 2, t * 2) - (this.gr || 0)) * k;
    this.root.position.set(this.x, this.y, this.z); this.root.rotation.set(this.gp, this.h, this.gr, 'YXZ');
    if (this.bike) { this.root.rotation.z = (this.c.moto ? MT : BK).animate(this, dt >= 1 ? 0 : dt); return; } const bd = this.body ||= this.model.getObjectByName('body'); if (bd) { bd.rotation.x = this.pitch; bd.rotation.z = this.roll; } for (const w of this.wheels) { w.rotation.x = this.dist / this.wr % (Math.PI * 2); if (w.name[6] === 'f') w.rotation.y = this.steer; } if (this.mod) ride(this, dt >= 1 ? 9 : dt);
  }
}
export const HIT = { x: 0, z: 0, nx: 0, nz: 0 };
export function carsHit(a, b) { // دو ماشین؛ شدت برخورد را برمی‌گرداند
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.L + b.L) / 2 + .5) return 0; let best = 0;
  for (const p of a.circles()) for (const q of b.circles()) { const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz) || .01, m = p[2] + q[2] - d; if (m <= 0) continue;
    const nx = dx / d, nz = dz / d, vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, wa = b.m / (a.m + b.m), wb = 1 - wa; a.x += nx * m * wa; a.z += nz * m * wa; b.x -= nx * m * wb; b.z -= nz * m * wb;
    if (vn < 0) { const j = -vn * 1.25; a.vx += nx * j * wa; a.vz += nz * j * wa; b.vx -= nx * j * wb; b.vz -= nz * j * wb; const tw = (o, r, s) => r[3] * (Math.cos(o.h) * nx - Math.sin(o.h) * nz) * j * .05 * s; a.spin += clamp(tw(a, p, wa), -1.5, 1.5); b.spin -= clamp(tw(b, q, wb), -1.5, 1.5); if (-vn > best) { best = -vn; HIT.x = p[0] - nx * p[2]; HIT.z = p[1] - nz * p[2]; HIT.nx = nx; HIT.nz = nz; } } }
  return best;
}
// راننده‌های شهر: روی گراف خیابان، سمت راست، با چراغ راهنما و فاصله از جلویی
import { hwX, hwZ } from './world.js';
const lane = w => w > 8 ? 3.9 : 3;
export class Driver {
  constructor(car, W, a, b, t) { this.car = car; this.W = W; this.b = b; this.pts = []; this.s = 0; this.v = 0; this.wait = 0; this.cruise = 9 + Math.random() * 5; this.seg(a, b); this.s = this.len * t; this.place(1); }
  half(n, ns) { return n.i === undefined ? 6 : ns ? hwZ(n.j) : hwX(n.i); }
  seg(a, b) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, ns = Math.abs(dz) > .5, o = lane(ns ? hwX(a.i) : hwZ(a.j)), s0 = this.half(a, ns) + 3, s1 = L - this.half(b, ns) - 3, P = s => [a.x + dx * s - dz * o, a.z + dz * s + dx * o];
    const from = this.pts.at(-1); this.pts = from ? [from] : []; if (from) { const q = P(s0), pd = this.dir, c = Math.abs(dx * pd[0] + dz * pd[1]) > .9 ? [(from[0] + q[0]) / 2, (from[1] + q[1]) / 2] : Math.abs(pd[1]) > .5 ? [from[0], q[1]] : [q[0], from[1]]; for (let i = 1; i < 10; i++) { const t = i / 10, u = 1 - t; this.pts.push([u * u * from[0] + 2 * u * t * c[0] + t * t * q[0], u * u * from[1] + 2 * u * t * c[1] + t * t * q[1]]); } }
    this.pts.push(P(s0), P(s1)); this.dir = [dx, dz]; this.ns = ns; this.a = a; this.b = b; this.cum = [0]; for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1])); this.len = this.cum.at(-1); this.straight = this.cum.at(-2);
  }
  at(s) { let i = 1; while (i < this.cum.length - 1 && this.cum[i] < s) i++; const a = this.pts[i - 1], b = this.pts[i], t = (s - this.cum[i - 1]) / (this.cum[i] - this.cum[i - 1] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
  place(k) { const [x, z, h] = this.at(this.s), c = this.car, p = c.h; c.x = x; c.z = z; c.h += angDiff(c.h, h) * k; c.steer = clamp(angDiff(p, c.h) * 3, -.5, .5); }
  update(dt, others) {
    const c = this.car, W = this.W, s = Math.sin(c.h), k = Math.cos(c.h); let want = this.s < this.straight ? 5.5 : this.cruise; const left = this.len - this.s; if (left < 24) want = Math.min(want, 5.5 + left * .25);
    if (this.b.i !== undefined && left < 20 && W.hasSignal(this.b) && W.phase !== (this.ns ? 0 : 2)) want = Math.min(want, Math.max(0, (left - .5) * .8));
    for (const q of [2, 5, 9]) if (W.bumpAt(c.x + s * q, c.z + k * q) > .02) want = Math.min(want, 3.2 + q * .25);
    let gap = 1e9; for (const o of others) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * s + dz * k; if (f < 0 || f > 24) continue; const l = Math.abs(dx * k - dz * s), wd = o.L ? 1.75 : 1.3; if (l < wd + (f > 8 ? 0 : .2) && !(o.ai && this.wait > 6)) gap = Math.min(gap, f - (c.L + (o.L || .5)) / 2); }
    if (gap < 1e8) want = Math.min(want, Math.max(0, (gap - 1.8) * .9)); this.wait = want < .3 && gap < 1e8 ? this.wait + dt : Math.max(0, this.wait - dt * 3); this.block = gap < 5 && want < .5;
    this.v += clamp(want - this.v, -9 * dt, 2.6 * dt); this.v = Math.max(0, this.v); this.s += this.v * dt; c.dist += this.v * dt; c.vf = this.v;
    if (this.s >= this.len) { const e = this.b.e.map(x => W.nodes[x[0]]).filter(n => n !== this.a && !n.trail), n = e.length ? e[Math.random() * e.length | 0] : this.a, r = this.s - this.len; this.seg(this.b, n); this.s = r; }
    this.place(1 - Math.exp(-9 * dt)); c.vx = Math.sin(c.h) * this.v; c.vz = Math.cos(c.h) * this.v;
  }
}
