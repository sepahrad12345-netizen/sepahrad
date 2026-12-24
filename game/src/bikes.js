// موتورسیکلت‌ها: فهرست، مشخصات واقعی، بارگذاری مدل، اسکلت سوار و فیزیک موتور
import * as T from 'three';
import { loadCar } from './carkit.js';
import { MOTO, motoKit } from './moto.js';
import { scootKit } from './scooter.js';
import { clamp, damp, lerp, smooth } from './util.js';
import { boost } from './bikemod.js';
const S = 'https://sketchfab.com/3d-models/none-', by = (author, title, url) => ({ author, title, url }), HAND = { author: 'Negin Shahr', title: 'Hand-built scooter' };
const CRF = by('Jacobdesigns', '(FREE) Honda CRF 450', S + 'c80f0e732e844580af412958c9d67315'), YZ = by('tevy.dev', 'Dirt bike (CC0)', 'https://tevy.dev/models/dirt-bike'), NJ = by('Jonrss', 'Kawashaki ninja h2', 'https://sketchfab.com/3d-models/kawashaki-ninja-h2-73eebe213a3043d1a1eb277c8ce05b5f'), CB = by('ᗩᒪE᙭. Kᗩ.', 'Honda CB 750 F Super Sport 1970', S + 'f121301624174b179ca4d50158797b03'), BK = by('Silyboy', 'GSX-R 750', S + '3e05cd872ef0458ca3d6b0770bb03622');
// a: شتاب، top: متر بر ثانیه، g: سرعت پایان هر دنده، lean: بیشترین خوابیدن، kick: هندل، snd: صدای موتور، off: چسبندگی در خاک
// seat/grip/peg: جای نشستن، دسته و جاپا؛ hunch: خم بودن تنه، sl: کج شدن موتور موقع ایستادن
const base = (o, k) => ({ kick: 1, off: .72, hunch: 1, sl: .09, mass: 150, box: 1, ...k, ...o });
const DIRT = { off: .97, lean: .72, agile: 1.15, brake: 9.4, hunch: .62, sl: .17, sus: 1.9 }, SPORT = { off: .5, lean: .9, agile: 1.02, brake: 12.6, kick: 0, sus: .8 };
export const SPECS = {
  moto: base({ a: 4.6, top: 28, g: [8, 14, 20.5, 28], lean: .66, agile: 1, brake: 9.2, snd: 's125', sus: 1, wb: 1.23, wr: .3, W: .66, L: 1.98, seat: [0, .785, -.2], grip: [.335, 1.012, .212], peg: [.2, .285, .02], fl: [0, .8, .55], rl: [0, .615, -.89] }),
  honda200: base({ a: 5.4, top: 33, g: [9, 16, 23, 29, 33], lean: .68, agile: 1, brake: 9.4, snd: 's200', sus: 1, wb: 1.23, wr: .3, W: .66, L: 1.98, seat: [0, .785, -.2], grip: [.335, 1.012, .212], peg: [.2, .285, .02], fl: [0, .8, .55], rl: [0, .615, -.89] }),
  crf250: base({ a: 7.6, top: 37, g: [10, 17, 24, 31, 37], snd: 's250', wb: 1.48, wr: .336, W: .7, L: 2.1, seat: [0, .955, -.17], grip: [.345, 1.222, .186], peg: [.19, .37, -.08], fl: [0, .98, .56], rl: [0, .9, -.92] }, DIRT),
  crf450: base({ a: 9.2, top: 42, g: [11.5, 19.5, 27, 35, 42], snd: 's450', wb: 1.48, wr: .336, W: .7, L: 2.1, seat: [0, .955, -.17], grip: [.345, 1.222, .186], peg: [.19, .37, -.08], fl: [0, .98, .56], rl: [0, .9, -.92] }, DIRT),
  yz250: base({ a: 8, top: 38, g: [10, 17, 24.5, 32, 38], snd: 't250', wb: 1.47, wr: .335, W: .7, L: 2.1, seat: [0, .985, -.16], grip: [.36, 1.195, .266], peg: [.19, .37, -.05], fl: [0, .98, .5], rl: [0, .93, -.95] }, DIRT),
  yz450: base({ a: 9.4, top: 42.5, g: [11.5, 19.5, 27.5, 35.5, 42.5], snd: 's450', wb: 1.47, wr: .335, W: .7, L: 2.1, seat: [0, .985, -.16], grip: [.36, 1.195, .266], peg: [.19, .37, -.05], fl: [0, .98, .5], rl: [0, .93, -.95] }, DIRT),
  ninja: base({ a: 11.4, top: 79, g: [28, 40, 51, 62, 71, 79], snd: 'nj', wb: 1.455, wr: .32, W: .74, L: 2.05, seat: [0, .835, -.34], grip: [.335, .825, .328], peg: [.18, .4, -.35], hunch: 2.1, tuck: .32, fl: [0, .77, .86], rl: [0, .95, -.75] }, SPORT),
  bking: base({ a: 10.6, top: 70, g: [27, 38, 48, 57, 64, 70], snd: 'bk', wb: 1.525, wr: .335, W: .76, L: 2.1, seat: [0, .885, -.3], grip: [.305, .906, .37], peg: [.18, .42, -.3], hunch: 1.9, tuck: .28, fl: [0, .84, .9], rl: [0, 1.04, -.97] }, SPORT),
  cb1300: base({ a: 9.4, top: 62, g: [24, 34, 44, 53, 62], lean: .78, agile: .9, snd: 'cb', wb: 1.515, wr: .355, W: .78, L: 2.2, seat: [0, .92, -.28], st0: -.52, stx: .02, grip: [.345, 1.112, .272], peg: [.2, .35, -.04], hunch: .9, tuck: .15, fl: [0, .96, .62], rl: [0, .77, -1.19] }, SPORT),
  klick200: base({ a: 5.2, top: 31, g: [31], lean: .62, agile: 1.1, brake: 9.2, kick: 0, snd: 'sc', cvt: 1, sus: .9, wb: 1.25, wr: .275, W: .66, L: 1.93, seat: [0, .785, -.3], grip: [.315, .99, .222], peg: [.095, .275, .14], hunch: .25, fl: [0, .68, .56], rl: [0, .755, -.98] })
};
const mk = (id, name, color, credit, cls) => ({ id, group: 'moto', name, bike: 1, moto: 1, color, cls, seat: [0, SPECS[id].seat[1] - .35, SPECS[id].seat[2]], plate: [0, 0], credit });
export const BIKES = [mk('honda200', 'Honda 200', '#8f1418', MOTO.credit, 'Khiabani'), mk('klick200', 'Klick 200', '#c9ccd0', HAND, 'Scooter'), mk('crf250', 'Honda CRF250', null, CRF, 'Kheyli Khaki'), mk('yz250', 'Yamaha YZ250', null, YZ, 'Kheyli Khaki'), mk('crf450', 'Honda CRF450', null, CRF, 'Kheyli Khaki'), mk('yz450', 'Yamaha YZ450', null, YZ, 'Kheyli Khaki'), mk('cb1300', 'Honda CB1300', '#e9e9e4', CB, 'Sangin'), mk('bking', 'Suzuki B-King', null, BK, 'Sangin'), mk('ninja', 'Kawasaki Ninja', null, NJ, 'Sangin')];
for (const c of [MOTO, ...BIKES]) c.mk = SPECS[c.id];
for (const c of BIKES) c.cls = { 'Kheyli Khaki': 'Cross', Khiabani: 'Khiabooni', Scooter: 'Scooter', Sangin: 'Sangin' }[c.cls];
export async function motoKitOf(c, fix) { if (c.id === 'moto') return motoKit(fix); if (c.id === 'honda200') return motoKit(fix, 1); if (c.id === 'klick200') return scootKit(fix); const [k, l] = await Promise.all([loadCar(c, './assets/models/bikes/'), loadCar(c, './assets/models/bikes/', true)]); k.lod = l; return k; }

// ───── اسکلت: جای زین، دسته‌ها و جاپا روی مدل ─────
const AX = new T.Vector3(0, .905, -.425).normalize(), QZ = new T.Quaternion();
// مدلی که فرمانش کج ساخته شده و لاستیک جلویش به بدنه چسبیده: پره‌ها صاف، لاستیک هم به چرخ برمی‌گردد
const FLAT = new Map(); function straight(root, a) {
  const w = root.getObjectByName('wheel_fl'), body = root.getObjectByName('body'); if (!w || !body || w.userData.fl) return; w.userData.fl = 1; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), hub = w.getWorldPosition(new T.Vector3()).applyMatrix4(inv), v = new T.Vector3(), rel = o => new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
  const bake = (g, M) => { const N = new T.Matrix3().getNormalMatrix(M); for (const k of ['position', 'normal']) { const A = g.attributes[k]; if (!A) continue; const o = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i); k === 'position' ? v.applyMatrix4(M) : v.applyMatrix3(N).normalize(); v.toArray(o, i * 3); } g.setAttribute(k, new T.BufferAttribute(o, 3)); } g.boundingBox = null; g.computeBoundingSphere(); return g; };
  let F = FLAT.get(w.geometry); if (!F) { F = { w: bake(w.geometry.clone(), new T.Matrix4().makeRotationAxis(AX, a).multiply(new T.Matrix4().makeScale(w.scale.x, w.scale.y, w.scale.z))), m: new Map() }; body.traverse(o => { if (!o.isMesh || !o.geometry.index) return; const g = o.geometry, M = new T.Matrix4().makeRotationAxis(AX, a).multiply(new T.Matrix4().makeTranslation(-hub.x, -hub.y, -hub.z)).multiply(rel(o)), ix = g.index, A = g.attributes.position, n = A.count, pr = Int32Array.from({ length: n }, (_, q) => q), find = q => { while (pr[q] !== q) q = pr[q] = pr[pr[q]]; return q; }, seen = new Map(), C = new Map(), t = [], f = [], k = [];
    for (let q = 0; q < n; q++) { const h = A.getX(q).toFixed(4) + A.getY(q).toFixed(4) + A.getZ(q).toFixed(4); if (seen.has(h)) pr[find(q)] = find(seen.get(h)); else seen.set(h, q); } for (let q = 0; q < ix.count; q += 3) { const r = find(ix.getX(q)); pr[find(ix.getX(q + 1))] = r; pr[find(ix.getX(q + 2))] = find(r); }
    for (let q = 0; q < n; q++) { v.fromBufferAttribute(A, q).applyMatrix4(M); const r = find(q), c = C.get(r) || { r: 0, x: 0, y: 9 }; c.r = Math.max(c.r, Math.hypot(v.y, v.z)); c.x = Math.max(c.x, Math.abs(v.x)); c.y = Math.min(c.y, v.y); C.set(r, c); }
    for (let q = 0; q < ix.count; q += 3) { const c = C.get(find(ix.getX(q))); (c.r < .56 && c.x < .2 ? c.r < .39 && c.y < -.26 && c.x < .1 ? t : f : k).push(ix.getX(q), ix.getX(q + 1), ix.getX(q + 2)); }
    if (!t.length && !f.length) return; const tg = g.clone(), kg = g.clone(), fg = g.clone(); tg.setIndex(t); kg.setIndex(k); fg.setIndex(f); bake(fg, new T.Matrix4().makeTranslation(-root.getObjectByName('steer').position.x, -root.getObjectByName('steer').position.y, -root.getObjectByName('steer').position.z).multiply(rel(o))); bake(tg, M); F.m.set(g, [kg, tg, fg]); }); FLAT.set(w.geometry, F); }
  const p = new T.Object3D(); p.position.copy(w.position); p.quaternion.setFromAxisAngle(AX, -a); w.parent.add(p); p.add(w); w.position.set(0, 0, 0); w.scale.set(1, 1, 1); w.geometry = F.w; const L = []; body.traverse(o => { const q = o.isMesh && F.m.get(o.geometry); if (q) L.push([o, q]); }); for (const [o, [k, t, f]] of L) { o.geometry = k; for (const [g, q] of [[t, w], [f, p.parent]]) { const n = new T.Mesh(g, o.material); n.castShadow = o.castShadow; q.add(n); } }
}
export function rig(car) {
  const m = car.c.mk, g = n => car.model.getObjectByName(n), st = g('steer'), body = g('body'), ob = (p, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); p.add(o); return o; }, old = car.bike, st0 = m.st0 || 0, gr = x => { const o = new T.Object3D(); o.position.set(x * m.grip[0], m.grip[1], m.grip[2]).sub(st.position).applyAxisAngle(AX, -st0); st.add(o); return o; }, wf = g('wheel_fl'), wr = g('wheel_rl');
  if (m.stx && st && !st.userData.sx) { st.userData.sx = 1; for (const q of [st, car.lod?.getObjectByName('steer')]) if (q) q.position.x += m.stx; }
  if (st0) for (const r of [car.model, car.lod]) if (r) straight(r, st0);
  car.bike = { moto: 1, m, body, steer: st, crank: new T.Object3D(), pedal: { L: ob(body, m.peg[0], m.peg[1], m.peg[2]), R: ob(body, -m.peg[0], m.peg[1], m.peg[2]) }, grip: { L: gr(1), R: gr(-1) }, seat: ob(body, ...m.seat), wf, wr, fy: wf.position.y, fz: wf.position.z, ry: wr.position.y, rz: wr.position.z, lid: g('lid'), ks: g('kstand'), stand: old?.stand || 0, rid: old?.rid || 0, open: old?.open || 0, kick: 0, tuck: 0 };
  // گره‌های نسخه‌ی دور هم همراه بچرخند
  if (car.lod) { const q = n => car.lod.getObjectByName(n), f = q('wheel_fl'), r = q('wheel_rl'); car.bike.lo = { body: q('body'), steer: q('steer'), wf: f, wr: r }; }
}
export function animate(car, dt) {
  const b = car.bike, m = b.m, v = car.vf, av = Math.abs(v), rid = b.rid > 0, e = k => dt ? 1 - Math.exp(-k * dt) : 1; if (rid && dt) b.rid--;
  const st = rid && av < 1.1 && !car.air ? 1 : 0; b.stand += (st - b.stand) * e(st ? 7 : 5);
  if (!car.own) { const t = clamp(Math.atan(v * v * Math.tan(car.steer) / 9.8 / car.base), -m.lean, m.lean); car.lean = (car.lean || 0) + (t - (car.lean || 0)) * e(7); if (!rid || !dt) { car.ff = car.rr = 0; if (!car.net) car.wy = 0; } else { const a = clamp((v - (car.pv0 ?? v)) / dt, -12, 12); car.ff = damp(car.ff || 0, -a * .0035 * m.sus, 9, dt); car.rr = damp(car.rr || 0, a * .003 * m.sus, 9, dt); } car.pv0 = v; }
  const park = rid || av > .3 ? 0 : 1, lean = (car.lean || 0) * (1 - b.stand) + b.stand * m.sl + park * .16, cs = car.own ? car.cs || 0 : 0; b.pk = (b.pk || 0) + (park - (b.pk || 0)) * e(5);
  const bar = clamp(car.steer * .9 - cs, -.62, .62) + b.pk * .42, ff = car.ff || 0, rr = car.rr || 0, w = -(car.wy || 0), s = Math.sin(w), c = Math.cos(w);
  for (const q of b.lo ? [b, b.lo] : [b]) { if (!q.steer) continue; q.steer.quaternion.setFromAxisAngle(AX, bar + (m.st0 || 0)); q.wf.rotation.x = q.wr.rotation.x = car.dist / m.wr % 6.2832; if (car.lock1) q.wr.rotation.x = car.lkA ??= q.wr.rotation.x; else car.lkA = undefined; q.body.rotation.x = w + (ff - rr) / m.wb; q.body.position.set(0, b.rz * s - (ff + rr) / 2, b.rz - b.rz * c); q.wf.position.y = b.fy + ff; q.wr.position.y = b.ry + rr; }
  const k = b.pk > .5 ? 0 : 1.5; if (b.ks) { b.kk = (b.kk ?? k) + (k - (b.kk ?? k)) * e(8); b.ks.rotation.x = b.kk; } if (b.lid) { b.lv = (b.lv || 0) + (b.open - (b.lv || 0)) * e(9); b.lid.rotation.x = 1.25 * b.lv; }
  b.tuck = damp(b.tuck || 0, (m.tuck || 0) * smooth(16, 40, av), 3, dt || 1); b.phi = car.lean || 0;
  // مچ دست راست با گاز می‌چرخد: گاز که می‌دهی مچ پایین می‌آید، موقع دنده عوض کردن و ترمز برمی‌گردد
  { const a = dt ? (v - (b.v0 ?? v)) / dt : 0; b.v0 = v; b.ac = damp(b.ac || 0, a, 6, dt || 1); const t = !rid ? 0 : car.own && !car.net ? (car.th || 0) * (car.shT > 0 ? .3 : 1) : clamp(b.ac * .16 + av * .012, 0, 1); b.tw = damp(b.tw || 0, t, t > (b.tw || 0) ? 9 : 15, dt || 1); }
  return -lean;
}

// ───── فیزیک: خوابیدن، دنده، ترمز، فنر و تک‌چرخ ─────
const G = 9.8;
export function step(o, dt, W, I) {
  const m = boost(o), { gas = 0, brake = 0, turn = 0, hand = 0, sk = 0, dead = 0, wh = 0 } = I; let s = Math.sin(o.h), c = Math.cos(o.h), vf = o.vx * s + o.vz * c, vl = o.vx * c - o.vz * s; const v0 = vf; o.own ||= 1;
  const road = W.onRoad(o.x, o.z) || W.ground(o.x, o.z) < .3 && !W.onDirt?.(o.x, o.z), mu = (road ? 1.08 : m.off * .92) * (1 + .06 * sk), v = Math.abs(vf);
  // گاز و دنده
  o.th = damp(o.th || 0, dead ? 0 : gas, gas > (o.th || 0) ? 6.5 : 14, dt); o.gr1 ??= 0; o.shT = Math.max(0, (o.shT || 0) - dt); const g = m.g, top = g[o.gr1]; if (!m.cvt && !o.shT) { if (v > top * .955 && o.gr1 < g.length - 1 && gas) { o.gr1++; o.shT = .15; o.shift = 1; } else if (o.gr1 > 0 && v < g[o.gr1 - 1] * (gas ? .58 : .7)) { o.gr1--; o.shT = gas ? .1 : .06; o.shift = -1; } }
  const r = clamp(v / g[o.gr1], 0, 1.04), tq = r > 1.02 ? 0 : .6 + .4 * Math.sin(Math.PI * clamp(r * .82 + .06, 0, 1)), kd = m.a * .36 / (m.top * m.top), gearF = m.cvt ? 1 - .62 * r : Math.pow(g[0] / g[o.gr1], .74);
  let a = o.shT ? 0 : m.a * tq * gearF * o.th * (o.air ? 0 : 1); a = Math.min(a, mu * G * .92); o.spinR = !o.air && o.th > .85 && m.a * gearF > mu * G * .8 && v < 7 ? 1 : 0;
  if (vf > -.3 || gas) vf += (vf < -.3 ? 7 * gas : a) * dt;
  // ترمز، ترمز موتور، باد
  let dec = 0; if (vf > .25) { dec = Math.pow(Math.abs(turn), 3) * clamp((v - 7) / 8, 0, 1) * 3.4 + brake * Math.min(m.brake * (1 + .05 * sk), mu * G * 1.12) + (hand ? 4.2 * mu : 0) + (1 - o.th) * (.5 + .9 * r * (g.length > 1 ? 1.3 : 1)) + (road ? 0 : 1.1 * (1 - m.off)) * (v > 1 ? 1 : 0); vf = Math.max(0, vf - dec * dt); } else if (brake && !dead) vf = Math.max(-2.8, vf - 4 * dt); else if (!gas) vf = damp(vf, 0, 6, dt); vf -= Math.sign(vf) * kd * vf * vf * dt; if (!gas && !brake && Math.abs(vf) < .06) vf = 0;
  // فرمان: در سرعت کم با چرخاندن دسته، در سرعت بالا با خواباندن موتور
  const av = Math.abs(vf), sg = vf < -.05 ? -1 : 1, shp = turn * (.62 + .38 * Math.abs(turn)), LM = Math.min(m.lean, Math.atan(mu * 1.12)), yM = Math.min(av * Math.tan(.78) / m.wb, G * Math.tan(LM) * lerp(1.75, 1.3, clamp(av / 38, 0, 1)) / Math.max(av, .5)), yT = shp * yM * (brake > .5 && av > 8 ? .8 : 1), pT = o.air ? (o.lean || 0) * .97 : clamp(Math.atan(av * yT / G / 1.35), -LM, LM), w = lerp(12.5, 7.2, clamp(av / 42, 0, 1)) * m.agile; o.lean ??= 0; o.lv ??= 0; o.lv += (w * w * (pT - o.lean) - 1.72 * w * o.lv) * dt; o.lean = clamp(o.lean + o.lv * dt, -LM - .05, LM + .05); o.yl = damp(o.yl || 0, yT, 13, dt);
  if ((o.wy || 0) > .15) { o.yl *= .9; o.lean *= 1 - 3 * dt; } const kL = smooth(1.8, 5.5, av); let yr = o.air ? (o.yl *= .995) * .4 : lerp(o.yl, .5 * o.yl + .5 * G * Math.tan(o.lean) * lerp(1.75, 1.3, clamp(av / 38, 0, 1)) / Math.max(av, 1.5), kL) * sg; o.lock1 = hand && av > 1.2 && !o.air; if (o.lock1 && av > 4) yr *= 1.42; o.spin = damp(o.spin, 0, 5, dt);
  o.steer = clamp(Math.atan(m.wb * yr * sg / Math.max(av, .6)), -.62, .62); if (av < .6) o.steer = damp(o.st0 || 0, turn * .5, 6, dt); o.st0 = o.steer; o.cs = clamp(o.lv * .055 * kL, -.16, .16);
  vl = damp(vl, 0, o.air ? 0 : o.lock1 ? 1.5 : o.spinR ? 5 : 15 * Math.min(1, mu), dt); o.slip = Math.abs(vl);
  o.vx = s * vf + c * vl; o.vz = c * vf - s * vl; o.h += (yr + o.spin) * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.vf = vf; o.dist += vf * dt;
  // فنر جلو و عقب، دماغه‌زدن موقع ترمز، سبک شدن چرخ جلو
  const al = clamp((vf - v0) / dt, -14, 13), Sx = m.sus, gx = G * (1 / Math.cos(o.lean) - 1), sp = (k, x, t) => { const q = k + 'v'; o[q] = (o[q] || 0) + ((t - x) * 230 - (o[q] || 0) * 17) * dt; return clamp(x + o[q] * dt, -.05 * Sx, .1 * Sx); }; o.ff = sp('ff', o.ff || 0, .012 * Sx + clamp(-al, -4, 13) * .0042 * Sx + gx * .0022); o.rr = sp('rr', o.rr || 0, .014 * Sx + clamp(al, -9, 9) * .0032 * Sx + gx * .0025);
  const lift = o.air ? 0 : al > 6.6 && o.gr1 < 2 ? clamp((al - 6.6) * .045, 0, .17) : al < -10.8 && av > 5 && Math.abs(o.lean) < .2 && road ? clamp((al + 10.8) * .03, -.05, 0) : 0; if (wh && !o.air && av > 2.2 && !brake) { o.wh = (o.wh || 0) + dt; o.wv = (o.wv || 0) + ((o.wy || 0) > .5 ? 1.15 : 2.6 * (.75 + m.a * .03)) * dt * (1 + .35 * (o.wy || 0)); o.wv = Math.min(o.wv, .3 + (o.wy || 0) * .55); } else if ((o.wy || 0) > .2) { o.wv = (o.wv || 0) - (brake ? 9 : 3.4) * dt; o.wh = (o.wh || 0) + dt; } else { if (o.wh > 1.1 && !wh) o.whD = o.wh; o.wh = 0; o.wv = (o.wv || 0) + ((lift - (o.wy || 0)) * 26 - (o.wv || 0) * 8.5) * dt; } if ((o.wy || 0) > 1.12) { o.flip = 1; o.wh = 0; } o.wy = Math.max(o.wy + o.wv * dt || 0, -.06); if (Math.abs(o.wy) < 1e-4) o.wy = 0;
  // دور موتور برای صدا و نشانگر
  const id = m.idle ??= .13, want = m.cvt ? lerp(id, .82, smooth(0, .25, o.th)) * (o.th > .05 ? 1 : 1) + r * .14 * (o.th > .05 ? 1 : 3) : Math.max(id + (o.th > .05 && av < 3 ? .34 * o.th : 0), r); o.rp = damp(o.rp ?? id, o.shT && gas ? want * .82 : want + (o.spinR ? .12 : 0), 13, dt);
  let hit = 0; for (const [x, z, R, q] of o.circles()) { const p = W.push(x, z, R, o.y + .3); if (p) { const b = o.bump(p[0], p[1], q, .12); if (b > hit) { hit = b; const l = Math.hypot(p[0], p[1]) || 1; o.hx = x - p[0] / l * R; o.hz = z - p[1] / l * R; o.hnx = p[0] / l; o.hnz = p[1] / l; } } } o.hit = hit; if (hit > 1) { o.lv += (Math.random() - .5) * hit * .25; o.wv -= hit * .04; } if (hit > 2.5) o.hp = Math.max(.05, o.hp - hit * .012);
  o.pitch = o.roll = 0;
}
// دست‌انداز: ضربه‌ی چرخ جلو و عقب به فنر خودش
export const bumps = (o, q, p) => { if (!o.own) return; o.ffv = (o.ffv || 0) + clamp(q, -.06, .06) * 22; o.rrv = (o.rrv || 0) + clamp(p, -.06, .06) * 20; };
