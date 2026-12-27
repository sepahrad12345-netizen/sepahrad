// فیزیک ماشین: مدل دوچرخه با سُر خوردن جانبی، برخورد با شهر و ماشین‌های دیگر
import { spinWheel } from './hubs.js';
import * as T from 'three';
import { clamp, lerp, damp, angDiff, smooth } from './util.js';
import * as BK from './bike.js';
import * as MT from './bikes.js';
import { fit, ride, rigid } from './mods.js';
// ماشین‌هایی که قدرت خودشان را دارند: شتاب و سرعت نهایی (متر بر ثانیه)
const OWN = { azera: [6, 55], carnival: [5.4, 50], frontier: [5.2, 46], jacj3: [4.8, 43], elantra: [6, 52], e39: [7.6, 61], m4: [8.4, 65], panamera: [8.6, 66], cayenne: [8, 61], g63: [6.8, 54], rrsport: [6.8, 55], maybach: [6.3, 53], gtr: [10.2, 76], gt3: [10, 75], f8: [10.6, 79], chiron: [12, 88] };
export const topOf = c => Math.round((OWN[c.id]?.[1] || SPEC[c.group].top) * 3.6);
const SPEC = { city: { a: 5, top: 41.5 }, germ: { a: 6.6, top: 56 }, suv: { a: 5.7, top: 47 }, sport: { a: 9.2, top: 72 }, work: { a: 3.6, top: 29 }, bike: { a: 3.4, top: 13 }, moto: { a: 5.4, top: 27 } };
// حس هر دسته: چسبندگی، ترمز، چرخش بدنه دور خودش، نرمی فنر، سهم محور عقب
const FEEL = { city: { g: 18.2, br: 18.5, yaw: 17, soft: .92, rwd: 0 }, germ: { g: 20.2, br: 20.5, yaw: 18, soft: .74, rwd: .55 }, suv: { g: 16.2, br: 17.5, yaw: 15, soft: 1.25, rwd: .2 }, sport: { g: 23, br: 24, yaw: 20, soft: .46, rwd: .7 }, work: { g: 12.6, br: 13.6, yaw: 10, soft: 1.15, rwd: .15 } };
const GEAR = [.15, .29, .46, .68, 1.2];
const own = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; };
export const FIN = { f: null }; // پرداخت بدنه در کیفیت بالا
export class Car {
  constructor(kit, c) {
    this.c = c; this.root = new T.Group(); this.cab = c.bike ? this.root : new T.Group(); if (!c.bike) this.root.add(this.cab); this.dress(kit); this.S = OWN[c.id] ? { a: OWN[c.id][0], top: OWN[c.id][1] } : SPEC[c.group]; this.m = c.group === 'work' ? 3 : c.group === 'suv' ? 1.5 : c.moto ? .2 : c.bike ? .12 : 1; this.fuel = .55 + Math.random() * .45; this.hp = 1;
    this.x = this.z = this.y = this.h = this.vx = this.vz = this.steer = this.dist = this.pitch = this.roll = this.sp = this.sr = this.spin = 0; this.vf = 0; this.hit = 0;
  }
  // مدل ماشین؛ وقتی مدل کامل رسید دوباره صدا زده می‌شود و رنگ می‌ماند
  dress(kit) {
    const c = this.c, old = this.paint; for (const o of [this.model, this.lod]) o?.removeFromParent(); this.lod = null; this.body = null; this.near = undefined; this.model = kit.root.clone(true); this.root.add(this.model); this.wheels = []; let paint, solid;
    this.model.traverse(o => { if (/^wheel_..$/.test(o.name)) { o.rotation.order = 'YXZ'; this.wheels.push(o); } if (o.isMesh && o.material.name === 'paint') { o.material = paint ||= o.material.clone(); } if (o.isMesh && o.material.name === 'solid') o.material = solid ||= own(o.material); });
    if (solid) { if (paint) solid.color = paint.color; else paint = solid; if (this.solid && this.solid !== old) this.solid.dispose(); this.solid = solid; } if (old && paint) { paint.color.copy(old.color); old.dispose(); } this.paint = paint; FIN.f?.(this.model, paint); if (kit.lod) { this.lod = kit.lod.clone(true); this.lod.visible = false; this.lod.traverse(o => { if (/^wheel_..$/.test(o.name)) { o.rotation.order = 'YXZ'; this.wheels.push(o); } if (o.isMesh && o.material.name === 'paint') o.material = paint; if (o.isMesh && o.material.name === 'solid') { if (!solid) { solid = own(o.material); if (paint) solid.color = paint.color; this.solid = solid; } o.material = solid; } }); this.root.add(this.lod); } const s = kit.bb.getSize(new T.Vector3()); this.L = s.z; this.W = Math.min(s.x, c.group === 'work' ? 2.5 : 1.95); this.H = s.y; const f = this.wheels.find(w => w.name === 'wheel_fl'), r = this.wheels.find(w => w.name === 'wheel_rl');
    this.base = f && r ? f.position.z - r.position.z : 2.6; this.wr = f?.position.y || .31; this.track = f ? Math.abs(f.position.x) : .75; if (c.bike) { const m = c.moto && c.mk; this.base = m ? m.wb : 1.07; this.wr = m ? m.wr : .345; this.track = .12; this.W = m ? m.W : .56; this.L = m ? m.L : 1.72; (m ? MT : BK).rig(this); if (m && this.mod) fit(this); } else { for (const w of this.wheels) w.rotation.order = 'YZX'; rigid(this.model); if (this.lod) rigid(this.lod); if (this.mod) fit(this); } if (this.dmg) { this.dmg.map.clear(); this.dmg.x = []; this.dmg.build(); }
  }
  setColor(x) { if (this.c.color) this.paint?.color.set(x); }
  place(x, z, h, W, y) { this.x = x; this.z = z; this.h = h; this.y = W.ground(x, z, y); this.vx = this.vz = 0; this.sync(W, 1); }
  detail(on) { if (!this.lod || on === this.near) return; this.near = on; const a = on ? this.model : this.lod, b = on ? this.lod : this.model, h = this.model.parent || this.lod.parent; h.add(a); h.remove(b); a.visible = true; a.updateMatrixWorld(true); this.dmg?.sync(); }
  // دایره‌های برخورد در طول ماشین
  // برای دیوارها گوشه‌های سپر هم حساب است تا نوک ماشین در دیوار فرو نرود
  hull() { const C = this.circles(); if (this.c.bike) return C; const a = Math.min(.34, this.W / 5), x = this.W / 2 - a - .03, z = this.L / 2 - a - .03, s = Math.sin(this.h), c = Math.cos(this.h); for (const i of [-1, 1]) for (const j of [-1, 1]) C.push([this.x + s * z * j + c * x * i, this.z + c * z * j - s * x * i, a, z * j]); return C; }
  // در سرعت زیاد مسیر یک فریم تکه‌تکه آزموده می‌شود تا از دیوار نازک نپرد
  sweep(W, x0, z0) { const X = this.x, Z = this.z, n = Math.ceil(Math.hypot(X - x0, Z - z0) / .4); for (let i = 1; i < n; i++) { this.x = x0 + (X - x0) * i / n; this.z = z0 + (Z - z0) * i / n; if (this.circles().some(([x, z, r]) => W.push(x, z, r, this.y + .3))) return; } this.x = X; this.z = Z; }
  // بین دو مانع گیر کرده: تا وقتی فرو رفته، به آخرین جای سالم برمی‌گردد
  wedge(W) { const deep = () => this.circles().some(([x, z, r]) => { const p = W.push(x, z, r, this.y + .3); return p && Math.hypot(p[0], p[1]) > .12; }); if (!this.hit && !this.wg) { this.ok = [this.x, this.z, this.h]; return; } if (!deep()) { this.ok = [this.x, this.z, this.h]; this.wg = 0; return; } const o = this.ok; this.wg = 1; if (o && Math.hypot(o[0] - this.x, o[1] - this.z) < 4) { [this.x, this.z, this.h] = o; this.vx *= .2; this.vz *= .2; this.spin = this.yv = 0; this.wg = 0; } }
  circles() { const r = this.W / 2, d = this.L / 2 - r, s = Math.sin(this.h), c = Math.cos(this.h); const n = Math.max(3, Math.ceil(this.L / this.W)), o = []; for (let i = 0; i < n; i++) { const q = d - 2 * d * i / (n - 1); o.push([this.x + s * q, this.z + c * q, r, q]); } return o; }
  bump(px, pz, off, e = .25) { // جابه‌جایی + حذف سرعتِ رو به مانع
    this.x += px; this.z += pz; const l = Math.hypot(px, pz); if (l < 1e-6) return 0; const nx = px / l, nz = pz / l, vn = this.vx * nx + this.vz * nz; if (vn >= 0) return 0;
    this.vx -= nx * vn * (1 + e); this.vz -= nz * vn * (1 + e); this.spin += clamp(off * (Math.cos(this.h) * nx - Math.sin(this.h) * nz) * -vn * .05, -1.6, 1.6); return -vn;
  }
  step(dt, W, inp) {
    if (this.c.moto) return MT.step(this, dt, W, inp);
    const { brake = 0, turn = 0, hand = 0, nos = 0, sk = 0, dead = 0 } = inp, gas = brake > .1 && this.vf > .5 ? 0 : inp.gas || 0, S = this.S, F = FEEL[this.c.group] || FEEL.city, bike = this.c.bike, U = this.tn || {}, A = S.a * (1 + .13 * (U.e || 0)) * (1 + .1 * (U.t || 0)) * (1 + .05 * (U.w || 0)) * (nos ? 1.6 + .1 * nos : 1), TP = S.top * (1 + .045 * (U.e || 0) + .03 * (U.t || 0)) * (nos ? 1.115 + .025 * nos : 1); let s = Math.sin(this.h), c = Math.cos(this.h), vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s; const v0 = vf;
    const road = W.onRoad(this.x, this.z, this.y) || W.ground(this.x, this.z, this.y) < .3, mu = (road ? 1 : .72) * (1 + .07 * (U.g || 0) + .025 * (U.w || 0) + .08 * sk), G = F.g * mu, sp0 = Math.abs(vf);
    // پدال‌ها فوری ته نمی‌روند؛ دنده که عوض می‌شود کشش یک لحظه می‌افتد
    this.th = damp(this.th || 0, dead ? 0 : gas, gas > (this.th || 0) ? 7 : 13, dt); this.bk = brake ? Math.min(brake, (this.bk || 0) + 16 * dt) : 0; const th = this.th; this.shT = Math.max(0, (this.shT || 0) - dt); { let g = this.gr1 || 0; if (g < 4 && vf > GEAR[g] * TP) { g++; if (gas > .3 && !bike) this.shT = .16; } else if (g > 0 && vf < GEAR[g - 1] * TP * .8) g--; this.gr1 = g; }
    if (th > .01) { const u = clamp(vf / (TP * (road ? 1 : .55)), 0, 1.2), pull = vf < -.5 ? 14 : A * (1.18 - .1 * (this.gr1 || 0)) * Math.max(0, 1 - Math.pow(u, 1.7)) * (this.shT ? .28 : 1); vf += Math.min(pull, G * .95) * th * dt; }
    if (brake) { if (vf > .35) vf = Math.max(0, vf - Math.min(F.br * (1 + .12 * (U.b || 0) + .04 * (U.w || 0)) * (.62 + .38 * this.bk), F.br * 1.25) * (road ? 1 : .75) * brake * dt); else if (!dead) vf = Math.max(-9, vf - 5 * this.bk * dt); else vf = Math.min(vf + 6 * dt, 0) || Math.max(0, vf - 6 * dt); }
    vf -= clamp(vf, -1, 1) * (gas ? .05 : 1.5 + sp0 * .055) * dt * (road ? 1 : 2.2); if (hand) vf -= clamp(vf, -1, 1) * 5.5 * dt; if (!gas && !brake && Math.abs(vf) < .08) vf = 0;
    // فرمان: ته چرخاندن همیشه دقیقاً لبه‌ی چسبندگی همان سرعت است؛ وسط جوی‌استیک ظریف، لبه‌اش تند
    const av = Math.abs(vf), drag = Math.sqrt(Math.max(.25, 1 - Math.pow(.62 * (brake && vf > 3 ? this.bk : 0), 2))), lim = G * drag * (hand ? 1.5 : 1), t1 = Math.sign(turn) * (.72 * Math.abs(turn) + .28 * turn * turn), max = Math.min(bike ? .76 : .7, Math.atan(lim * 1.12 * this.base / Math.max(1, av * av))); { const want = t1 * max, back = Math.abs(want) < Math.abs(this.steer) || want * this.steer < 0; this.steer += clamp((want - this.steer) * (1 - Math.exp(-(back ? 18 : lerp(16, 10, clamp(av / 35, 0, 1))) * dt)), -6 * dt, 6 * dt); }
    let yt = vf * Math.tan(this.steer) / this.base; const yl = lim / Math.max(1, av); yt = clamp(yt, -yl, yl);
    // عقبِ محور عقب با گاز زیاد باز می‌شود؛ خودش هم کمک می‌کند جمع شود
    const pw = 0, sl = Math.abs(vl); this.yv = damp(this.yv || 0, yt * (1 + .22 * pw) + clamp(vl * .055, -.45, .45) * clamp(av / 6, 0, 1), F.yaw || 9, dt); if (av < 1.2) this.yv = damp(this.yv, yt, 25, dt);  this.spin = damp(this.spin, 0, 4, dt);
    // دریفت: با ترمزدستی یا گاز پر توی پیچ شروع می‌شود، با گاز و فرمان نگه داشته می‌شود و با ول کردن گاز نرم جمع می‌شود
    { const D0 = this.drf || 0, big = !bike && this.c.group !== 'work', on = big && vf > 7 && road, st = Math.abs(turn); let D1 = D0; if (on && hand && st > .3) D1 = Math.min(1, D0 + 4.5 * dt); else if (on && D0 > .15 && gas > .25 && !brake && (st > .12 || sl > 2.2)) D1 = Math.min(1, D0 + .8 * dt); else D1 = Math.max(0, D0 - (gas > .25 && on ? .9 : 1.9) * dt); this.drf = D1; if (D1 > .02) { if (st > .15) this.drd = Math.sign(turn); const k = smooth(0, 1, D1), nose = -Math.atan2(vl, Math.max(4, vf)), ctr = st > .15 && nose * turn < -.05, want = (st > .12 ? turn * (.74 + .34 * gas) : nose * .55) * k; this.yv = damp(this.yv, clamp((want - nose) * (ctr ? 4.6 : 3.4) + turn * (.28 + .3 * gas), -1.9, 1.9), 7.5 * k, dt); } }
    const hold = this.drf > .02 && !hand ? lerp(18, .85 + .6 * (1 - gas), smooth(0, 1, Math.min(1, this.drf * 1.6))) : hand ? 1.35 : lerp(18, 11, clamp(sl / 6, 0, 1)) * mu * (1 - .5 * pw) * (bike ? 1.3 : 1); vl = damp(vl, 0, hold, dt); this.slip = Math.abs(vl); if (sl > 1.5 && av > 3) vf -= Math.sign(vf) * Math.min(3.2, sl * .45) * (1 - .72 * (this.drf || 0)) * dt; // سُر خوردن سرعت را می‌خورد
    const yr = this.yv; this.vx = s * vf + c * vl; this.vz = c * vf - s * vl; this.h += (yr + this.spin) * dt; const x0 = this.x, z0 = this.z; this.x += this.vx * dt; this.z += this.vz * dt; this.sweep(W, x0, z0); this.vf = vf; this.dist += (hand ? 0 : vf) * dt;
    let hit = 0; for (const [x, z, r, o] of this.hull()) { const p = W.push(x, z, r, this.y + .3); if (p) { const b = this.bump(p[0], p[1], o); if (b > hit) { hit = b; const l = Math.hypot(p[0], p[1]) || 1; this.hx = x - p[0] / l * r; this.hz = z - p[1] / l * r; this.hnx = p[0] / l; this.hnz = p[1] / l; } } } this.hit = hit; this.wedge(W); if (W.med) { const m = W.med(this.x + s * this.base / 2, this.z + c * this.base / 2) > 0 ? 1 : 0; if (m && !this.md && Math.abs(vf) > 1) { this.vx *= .93; this.vz *= .93; } this.md = m; }
    // انتقال وزن: دماغه با ترمز پایین می‌رود، با گاز بالا؛ در پیچ بدنه به بیرون می‌خوابد
    this.al = damp(this.al || 0, clamp((vf - v0) / Math.max(dt, 1e-3), -15, 11), 16, dt); const q = F.soft || 1, K = 62 / q, D = 8.2 / Math.sqrt(q), tp = -this.al * .0052 * q, tr = clamp(yr * vf, -13, 13) * -.0066 * q; this.sp += ((tp - this.pitch) * K - this.sp * D) * dt; this.pitch = clamp(this.pitch + this.sp * dt, -.14, .14); this.sr += ((tr - this.roll) * K - this.sr * D) * dt; this.roll = clamp(this.roll + this.sr * dt, -.16, .16);
  }
  // گیر نکردن: اگر گاز یا دنده‌عقب هست ولی ماشین تکان نمی‌خورد، اول از ماشین‌های دیگر رد می‌شود، بعد جای خالی کنارش را می‌گیرد
  jam(dt, on, W, cars) {
    if (this.gh > 0) { this.gh -= dt; if (this.gh <= 0 && cars.some(o => o !== this && touch(this, o))) this.gh = .3; }
    const j = this.jm ||= { x: this.x, z: this.z, t: 0, f: 0, r: 0 }, d = Math.hypot(this.x - j.x, this.z - j.z); if (d > .7) { j.x = this.x; j.z = this.z; j.t = j.f = j.r = 0; return; } if (!on || this.air) { j.t = Math.max(0, j.t - dt * .5); return; }
    j.t += dt; j[on > 0 ? 'f' : 'r'] += dt; if (j.t > .55 && !(this.gh > 0) && cars.some(o => o !== this && touch(this, o, .12))) { this.gh = 1.4; j.t = 0; return; }
    if (j.t > 2.2 && j.f > .5 && j.r > .5) { const p = this.free(W, cars); j.t = j.f = j.r = 0; if (p) { this.x = p[0]; this.z = p[1]; this.vx = this.vz = this.vf = this.spin = 0; return 1; } }
  }
  free(W, cars) { const x0 = this.x, z0 = this.z, ok = () => !this.circles().some(([x, z, r]) => W.push(x, z, r * .98, this.y + .3)) && !cars.some(o => o !== this && touch(this, o)); let P = null; for (let R = .5; R < 9 && !P; R += .5) for (let a = 0; a < 12; a++) { this.x = x0 + Math.cos(a * .5236) * R; this.z = z0 + Math.sin(a * .5236) * R; if (Math.abs(W.ground(this.x, this.z, this.y) - this.y) < .6 && ok()) { P = [this.x, this.z]; break; } } this.x = x0; this.z = z0; return P; }
  sync(W, dt) {
    const s = Math.sin(this.h), c = Math.cos(this.h), b = this.base / 2, t = this.track, g = (f, l) => W.ground(this.x + s * f + c * l, this.z + c * f - s * l, this.y), k = dt >= 1 ? 1 : 1 - Math.exp(-26 * dt); let a = g(b, t), d = g(b, -t), e = g(-b, t), f = g(-b, -t);
    // سپر و کف ماشین از جدول وسط بلوار رد نمی‌شوند: هر جای بدنه که به جدول برسد همان سر ماشین بالا می‌آید
    if (W.med && !this.c.bike && !this.air) { const l = this.L / 2 - .12, w = this.W * .38, at = z => { let h = 0; for (const x of [-w, 0, w]) h = Math.max(h, W.med(this.x + s * z + c * x, this.z + c * z - s * x)); return h; }, N = at(l), M = Math.max(at(b * .45), at(-b * .45), at(0)), R = at(-l); if (N || M || R) { const C = this.clr ||= clamp((this.H || 1.4) * .16 - .1, .1, .3), y0 = Math.min(a, d, e, f), top = z => { let h = -1e9; for (const x of [-w, 0, w]) h = Math.max(h, g(z, x)); return h - C; }, up = (p, q) => { const F = Math.max(a, d), B = Math.max(e, f); if (p > F) { a += p - F; d += p - F; } if (q > B) { e += q - B; f += q - B; } }; up(N ? top(l) : -1e9, R ? top(-l) : -1e9); if (M) { const m = Math.max(top(b * .45), top(-b * .45), top(0)), u = m - (a + d + e + f) / 4; if (u > 0) { a += u; d += u; e += u; f += u; } } } }
    // ضربه‌ی سرعت‌گیر و چاله روی فنر جلو و عقب
    { const F = (a + d) / 2, B = (e + f) / 2, S = (a + e - d - f) / 2, q = clamp(F - (this.lF ?? F), -.06, .06), p = clamp(B - (this.lB ?? B), -.06, .06), u = clamp(S - (this.lS ?? S), -.06, .06); this.lF = F; this.lB = B; this.lS = S; this.jolt = 0; if (this.c.moto) { if (dt < 1) { MT.bumps(this, q, p); this.jolt = Math.max(Math.abs(q), Math.abs(p)) * Math.min(20, Math.abs(this.vf)) * .5; } } else if (dt < 1 && Math.abs(F) < .3) { this.sp += (p - q) * 4.5; this.sr += u * 5; this.jolt = Math.max(Math.abs(q), Math.abs(p)) * Math.min(20, Math.abs(this.vf)); } }
    { const G = (a + d + e + f) / 4; if (dt < 1 && (this.air || G < this.y - .42)) { // چرخ‌ها از زمین کنده شد
      if (!this.air) { this.air = 1; this.at = 0; this.ax = this.x; this.az = this.z; this.vy = clamp(this.vy || 0, -4, 11); } this.at += dt; this.vy -= 13 * dt; this.y += this.vy * dt; if (this.y > G) { this.gp = damp(this.gp || 0, .06, 1.2, dt); this.gr = damp(this.gr || 0, 0, 1.2, dt); this.root.position.set(this.x, this.y, this.z); this.root.rotation.set(this.gp, this.h, this.gr, 'YXZ'); for (const w of this.wheels) w.rotation.x = this.dist / this.wr % (Math.PI * 2); if (this.c.moto) this.root.rotation.z = MT.animate(this, dt); return; }
      this.y = G; this.air = 0; this.flew = [Math.hypot(this.x - this.ax, this.z - this.az), this.at]; this.jolt = Math.max(this.jolt || 0, -this.vy * .09); this.sp += -this.vy * .12; this.vy = 0; }
      const y0 = this.y; this.y += (G - this.y) * k; if (dt < 1 && dt > 0) this.vy = damp(this.vy || 0, (this.y - y0) / dt, 14, dt); else this.vy = this.air = 0; } this.gp = (this.gp || 0) + (Math.atan2((e + f - a - d) / 2, this.base) - (this.gp || 0)) * k; this.gr = (this.gr || 0) + (Math.atan2((a + e - d - f) / 2, t * 2) - (this.gr || 0)) * k;
    this.root.position.set(this.x, this.y, this.z); this.root.rotation.set(this.gp, this.h, this.gr, 'YXZ');
    if (this.bike) { this.root.rotation.z = (this.c.moto ? MT : BK).animate(this, dt >= 1 ? 0 : dt); return; } const bd = this.body ||= this.model.getObjectByName('body'); if (bd) { bd.rotation.x = this.pitch; bd.rotation.z = this.roll; } for (const w of this.wheels) { w.rotation.x = this.dist / this.wr % (Math.PI * 2); if (w.name[6] === 'f') w.rotation.y = this.steer; } spinWheel(this); if (this.mod) ride(this, dt >= 1 ? 9 : dt);
  }
}
const touch = (a, b, e = 0) => Math.hypot(a.x - b.x, a.z - b.z) < (a.L + b.L) / 2 + .5 && a.circles().some(p => b.circles().some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2] + e));
export const HIT = { x: 0, z: 0, nx: 0, nz: 0 };
export function carsHit(a, b) { // دو ماشین؛ شدت برخورد را برمی‌گرداند
  if (a.gh > 0 || b.gh > 0) return 0;
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.L + b.L) / 2 + .5) return 0; let best = 0;
  for (const p of a.circles()) for (const q of b.circles()) { const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz) || .01, m = p[2] + q[2] - d; if (m <= 0) continue;
    const nx = dx / d, nz = dz / d, vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, wa = b.m / (a.m + b.m), wb = 1 - wa; a.x += nx * m * wa; a.z += nz * m * wa; b.x -= nx * m * wb; b.z -= nz * m * wb;
    if (vn < 0) { const j = -vn * 1.25; a.vx += nx * j * wa; a.vz += nz * j * wa; b.vx -= nx * j * wb; b.vz -= nz * j * wb; const tw = (o, r, s) => r[3] * (Math.cos(o.h) * nx - Math.sin(o.h) * nz) * j * .05 * s; a.spin += clamp(tw(a, p, wa), -1.5, 1.5); b.spin -= clamp(tw(b, q, wb), -1.5, 1.5); if (-vn > best) { best = -vn; HIT.x = p[0] - nx * p[2]; HIT.z = p[1] - nz * p[2]; HIT.nx = nx; HIT.nz = nz; } } }
  return best;
}
