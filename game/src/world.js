// نقشه‌ی شهر: خیابان‌ها، محله‌ها، ساختمان‌ها، کوه، ساحل، بندر
import { parkedBike, tintBike, solidMat, BIKE_COL } from './bike.js';
import { mrMat } from './carkit.js';
import * as T from 'three';
import { hook } from './hair.js';
import { rng, clamp, lerp, smooth, fbm, noise2, hash2, dist, pause } from './util.js';
import { Geo } from './geo.js';
import { caster, cityGeo, cityMat, pick } from './fast.js';
import { signTexture } from './tex.js';
import { defineInterior, makePlaces } from './places.js';
import { HBLK, homeDeep, makeHomes } from './homes.js';

export const XS = [-900, -740, -600, -470, -340, -220, -100, 30, 160, 300, 440, 600, 760, 900, 1060, 1220, 1390];
export const ZS = [-700, -560, -420, -300, -180, -60, 70, 200, 330, 470, 610, 740];
const XM = new Set([2, 5, 8, 11, 14]), ZM = new Set([2, 5, 8, 11]);
export const hwX = i => XM.has(i) ? 11 : 6, hwZ = j => ZM.has(j) ? 11 : 6;
const NX = XS.length, NZ = ZS.length, WALK = 5, CURB = .16, CURBIN = 2.15, SEA = -1.4;
export const EDGE = { x0: -906, x1: 1396, z0: -706, z1: 751 };
const SUPER = [{ a: 5, b: 6, c: 3, d: 4, k: 'park' }, { a: 11, b: 12, c: 9, d: 10, k: 'port' }, { a: 10, b: 10, c: 5, d: 6, k: 'bazaar' }];
const superAt = (i, j) => SUPER.find(s => i >= s.a && i <= s.b && j >= s.c && j <= s.d);
export const nsSeg = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ - 1 && !SUPER.some(s => i > s.a && i <= s.b && j >= s.c && j <= s.d);
export const ewSeg = (i, j) => i >= 0 && j >= 0 && i < NX - 1 && j < NZ && !SUPER.some(s => j > s.c && j <= s.d && i >= s.a && i <= s.b);
const nodeOk = (i, j) => !SUPER.some(s => i > s.a && i <= s.b && j > s.c && j <= s.d);

// جاده‌های بیرون شهر
const TRAILS = [
  { pts: [[-600, -700], [-600, -770], [-560, -870], [-650, -960], [-560, -1050], [-690, -1130], [-600, -1230]], end: 34, name: 'Bam-e Shahr' },
  { pts: [[-900, -300], [-985, -300], [-1100, -350], [-1210, -320], [-1310, -330]], end: 85, name: 'Madan' },
  { pts: [[440, -700], [440, -780], [520, -870], [470, -970], [540, -1070]], end: 120, name: 'Shekargah' },
  { pts: [[1390, -180], [1470, -180], [1560, -235], [1660, -205], [1760, -215]], end: 95, name: 'Mazrae' },
];

export function createWorld(scene, M, Q, progress) {
  const W = { fields: [], mats: M, colliders: new Map(), chunks: [], props: [], pois: {}, parked: [], zones: [], lampPos: [], night: 0, update, ground, onRoad, solidAt, ray, push, nearColliders, drawMap, route, nodes: [], build };
  let R = rng(1404), STY, mute = 0, dry = null; // mute: چیزی کاشته نمی‌شود؛ dry: فقط ترتیب عددهای تصادفی جلو می‌رود تا بقیه‌ی شهر عوض نشود

  // ───── زمین ─────
  const GN = 220, CELL = 20, GX = -2200, GZ = -2500, H = new Float32Array((GN + 1) * (GN + 1)), roadMask = new Float32Array(H.length);
  function raw(x, z) {
    const n = Math.max(0, -712 - z), w = Math.max(0, -912 - x), e = Math.max(0, x - 1402), s = Math.max(0, z - 757);
    if (s > 0) return -.06 - s * .024 - Math.max(0, s - 62) * .07;
    const land = 1 - smooth(560, 757, z);
    const f = fbm(x * .0042 + 9, z * .0042 + 4, 5), r = 1 - Math.abs(fbm(x * .0021 + 40, z * .0021, 4) * 2 - 1);
    let h = smooth(0, 200, n) * (f * 26 - 4) + Math.pow(n / 1000, 1.7) * (260 + r * 330) + smooth(0, 220, w) * (f * 44 + 4) * land + Math.pow(w / 900, 1.6) * 120 * r * land + smooth(0, 260, e) * (f * 38 + 2) * land + Math.pow(e / 900, 1.6) * 110 * r * land;
    return Math.max(h, 0) - .06;
  }
  const trails = TRAILS.map(t => {
    const c = new T.CatmullRomCurve3(t.pts.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 6), P = c.getSpacedPoints(n).map(p => [p.x, 0, p.z]);
    P.forEach(p => p[1] = raw(p[0], p[2])); for (let k = 0; k < 50; k++) for (let i = 1; i < P.length; i++) P[i][1] = i === P.length - 1 ? P[i - 1][1] * .5 + P[i][1] * .5 : (P[i - 1][1] + P[i][1] + P[i + 1][1]) / 3;
    return { ...t, P };
  });
  for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) {
    const x = GX + i * CELL, z = GZ + j * CELL; let h = raw(x, z), best = 1e9, by = 0;
    for (const t of trails) { t.P.forEach((p, k) => { const last = k === t.P.length - 1, d = Math.max(0, dist(x, z, p[0], p[2]) - (last ? t.end : 0)); if (d < best) { best = d; by = p[1]; } }); }
    const k = 1 - smooth(26, 80, best); if (z < 700) { h = lerp(h, by, k); roadMask[j * (GN + 1) + i] = 1 - smooth(8, 40, best); }
    if (x > -885 && x < 1375 && z > -685 && z < 725) h = -.6;
    if (x > 590 && x < 930 && z > 725 && z < 860) h = Math.min(h, -3);
    H[j * (GN + 1) + i] = h;
  }
  function terrain(x, z) {
    const u = clamp((x - GX) / CELL, 0, GN - .001), v = clamp((z - GZ) / CELL, 0, GN - .001), i = u | 0, j = v | 0, fx = u - i, fz = v - j, q = j * (GN + 1) + i, a = H[q], b = H[q + 1], c = H[q + GN + 1], d = H[q + GN + 2];
    return fx > fz ? a + (b - a) * fx + (d - b) * fz : a + (d - c) * fx + (c - a) * fz;
  }
  const PORT = { x0: 611, x1: 894, z0: 740, z1: 845 };
  const strip = (A, hw, v) => { for (let i = 0; i < A.length; i++) { if (Math.abs(v - A[i]) <= hw(i)) return [i, true]; if (i < A.length - 1 && v > A[i] && v < A[i + 1] - hw(i + 1)) return [i, false]; } return [A.length - 1, true]; };
  const inCity = (x, z) => x > EDGE.x0 && x < EDGE.x1 && z > EDGE.z0 && z < EDGE.z1;
  function onRoad(x, z) {
    if (!inCity(x, z)) return trails.some(t => t.P.some(p => dist(x, z, p[0], p[2]) < 6));
    const [i, rx] = strip(XS, hwX, x), [j, rz] = strip(ZS, hwZ, z);
    if (rx && rz) return nodeOk(i, j); if (rx) return nsSeg(i, j); if (rz) return ewSeg(i, j); return false;
  }
  // سرعت‌گیر و چاله: ارتفاع واقعی زیر چرخ
  const BUMPS = new Map(), bk = (x, z) => Math.floor(x / 20) * 4096 + Math.floor(z / 20), addBump = b => { const r = b.r || Math.max(b.w, b.l); for (let a = Math.floor((b.x - r) / 20); a <= Math.floor((b.x + r) / 20); a++) for (let c = Math.floor((b.z - r) / 20); c <= Math.floor((b.z + r) / 20); c++) { const k = a * 4096 + c; (BUMPS.get(k) || BUMPS.set(k, []).get(k)).push(b); } };
  W.bumpAt = (x, z) => { const l = BUMPS.get(bk(x, z)); let h = 0; if (l) for (const b of l) { if (b.r) { const d = Math.hypot(x - b.x, z - b.z) / b.r; if (d < 1) h += b.h * Math.min(1, (1 - d) * 2.5); } else { const u = Math.abs(b.ew ? x - b.x : z - b.z) / b.w, v = Math.abs(b.ew ? z - b.z : x - b.x); if (u < 1 && v < b.l) h = Math.max(h, b.h * .5 * (1 + Math.cos(Math.PI * u))); } } return h; };
  const MED = new Map(), MH = .22; W.med = (x, z) => { const l = MED.get(bk(x, z)); if (l) for (const m of l) { const d = Math.min(x - m[0], m[2] - x, z - m[1], m[3] - z); if (d > 0) return Math.min(1, d / .16); } return 0; }; // جدول وسط بلوار؛ چرخ از لبه‌اش بالا می‌رود
  function ground(x, z) { const pd = W.pad; if (pd && x > pd[0] && x < pd[2] && z > pd[1] && z < pd[3]) return pd[4];
    if (inCity(x, z)) return onRoad(x, z) ? Math.max(W.bumpAt(x, z), MH * W.med(x, z)) : CURB;
    if (x > PORT.x0 && x < PORT.x1 && z >= PORT.z0 && z < PORT.z1) return CURB;
    const g = terrain(x, z) + (onRoadTrail(x, z) ? .07 : 0); if (z > 768 && z < 776 && W.ramps) for (const r of W.ramps) { const u = (x - r.x) * r.s / r.L; if (u > 0 && u < 1 && Math.abs(z - r.z) < r.w) return Math.max(g, r.y + r.H * u); } return g;
  }
  function onRoadTrail(x, z) { if (inCity(x, z)) return false; for (const t of trails) for (const p of t.P) if (Math.abs(p[0] - x) < 6 && Math.abs(p[2] - z) < 6) return true; return false; }

  // ───── برخورد ─────
  const HC = 40, key = (a, b) => a * 4096 + b;
  function addCol(c) { if (mute) return c; dry?.push(c); const x0 = c.r ? c.x - c.r : c.x0, x1 = c.r ? c.x + c.r : c.x1, z0 = c.r ? c.z - c.r : c.z0, z1 = c.r ? c.z + c.r : c.z1; for (let a = Math.floor(x0 / HC); a <= Math.floor(x1 / HC); a++) for (let b = Math.floor(z0 / HC); b <= Math.floor(z1 / HC); b++) { const k = key(a, b); (W.colliders.get(k) || W.colliders.set(k, []).get(k)).push(c); } return c; }
  function rmCol(c) { for (const [k, x, z] of [[c.x0 ?? c.x - c.r, c.x1 ?? c.x + c.r, c.z0 ?? c.z - c.r, c.z1 ?? c.z + c.r]].flatMap(([a, b, d, e]) => { const L = []; for (let i = Math.floor(a / HC); i <= Math.floor(b / HC); i++) for (let j = Math.floor(d / HC); j <= Math.floor(e / HC); j++) L.push([key(i, j)]); return L; })) { const l = W.colliders.get(k), i = l ? l.indexOf(c) : -1; if (i >= 0) l.splice(i, 1); } }
  Object.assign(W, { addCol, rmCol });
  const boxCol = (x0, z0, x1, z1, h, y = 0) => addCol({ x0, z0, x1, z1, h, y }), cirCol = (x, z, r, h = 5) => addCol({ x, z, r, h, y: ground(x, z) });
  const EMPTY = [];
  function nearColliders(x, z) { return W.colliders.get(key(Math.floor(x / HC), Math.floor(z / HC))) || EMPTY; }
  // دایره را از موانع بیرون می‌راند؛ خروجی: بردار جابه‌جایی یا null
  function push(x, z, r, y = 0) {
    let px = 0, pz = 0, hit = false;
    const seen = new Set();
    for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const c of nearColliders(x + ox, z + oz)) {
      if (seen.has(c)) continue; seen.add(c); if (c.off || y > c.y + c.h - (c.s || 0) || y + 1.6 < c.y) continue;
      const X = x + px, Z = z + pz;
      if (c.r) { const dx = X - c.x, dz = Z - c.z, d = Math.hypot(dx, dz), m = c.r + r - d; if (m > 0) { hit = true; px += dx / (d || 1) * m; pz += dz / (d || 1) * m; } continue; }
      const cx = clamp(X, c.x0, c.x1), cz = clamp(Z, c.z0, c.z1), dx = X - cx, dz = Z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue; hit = true;
      if (d > 1e-5) { px += dx / d * (r - d); pz += dz / d * (r - d); } else { const l = X - c.x0, rr = c.x1 - X, t = Z - c.z0, b = c.z1 - Z, m = Math.min(l, rr, t, b); if (m === l) px -= l + r; else if (m === rr) px += rr + r; else if (m === t) pz -= t + r; else pz += b + r; }
    }
    return hit ? [px, pz] : null;
  }
  function solidAt(x, z, r = .5) { return !!push(x, z, r); }
  // پرتو در برابر جعبه‌ها؛ فاصله‌ی برخورد
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max; const seen = new Set();
    for (let s = 0; s <= max + HC; s += HC * .5) { const t = Math.min(s, max); for (const c of nearColliders(ox + dx * t, oz + dz * t)) { if (c.g || c.off || seen.has(c)) continue; seen.add(c);
      if (c.r) { if (c.r < .5) continue; const fx = ox - c.x, fz = oz - c.z, a = dx * dx + dz * dz, b = fx * dx + fz * dz, q = b * b - a * (fx * fx + fz * fz - c.r * c.r); if (q < 0) continue; const u = (-b - Math.sqrt(q)) / a; if (u > 0 && u < best && oy + dy * u < c.y + c.h) best = u; continue; }
      let t0 = 0, t1 = best; const ax = (o, d, lo, hi) => { if (Math.abs(d) < 1e-7) return o >= lo && o <= hi; let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); return t0 <= t1; };
      if (ax(ox, dx, c.x0, c.x1) && ax(oy, dy, c.y, c.y + c.h) && ax(oz, dz, c.z0, c.z1) && t0 < best) best = t0; } if (s > best) break; }
    return best;
  }

  // ───── قطعه‌بندی هندسه ─────
  const CH = 240, geos = new Map(), chunkOf = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
  const G = (mat, x, z) => { if (dry) return new Geo(); const k = mat + '|' + chunkOf(x, z); return geos.get(k) || geos.set(k, new Geo()).get(k); };
  const propMat = M.prop = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15 });
  M.paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = i / (n - 1); d.set([0, 0, 0, 150 * v * v], i * 4); } const t = new T.DataTexture(d, 1, n); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; M.ao = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); }
  M.mark = new T.MeshStandardMaterial({ vertexColors: true, map: M.wear, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  { // آسفالت: دانه‌ی ریز از نزدیک، ترک و رد لاستیک و لکه در مقیاس بزرگ؛ دو نمونه‌ی چرخیده تا تکرار پیدا نباشد
    const m = M.asphalt; m.onBeforeCompile = s => { Object.assign(s.uniforms, { dt: { value: M.groundDetail }, rm: { value: M.roadMacro } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt, rm;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 u = vMapUv * .1953; vec3 A = texture2D(rm, u).rgb, B = texture2D(rm, vec2(u.y, -u.x) * .83 + .31).rgb; float k = texture2D(dt, vMapUv * .013).r, q = texture2D(dt, vMapUv * .047 + .2).r; vec3 c = mix(A, B, smoothstep(.52, .62, k)) * 2.; diffuseColor.rgb *= mix(vec3(1.), c, .85) * (.70 + q * .5) * mix(vec3(1.03, 1., .96), vec3(.97, .99, 1.02), k); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (.82 + texture2D(rm, vMapUv * .1953).g * .4), .35, 1.);'); }; m.customProgramCacheKey = () => 'road'; }
  for (const n of ['walk', 'paver', 'yard', 'grass', 'roof', 'concreteFloor']) { const m = M[n]; m.onBeforeCompile = s => { s.uniforms.dt = { value: M.groundDetail }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float a = texture2D(dt, vMapUv * .083).r, b = texture2D(dt, vMapUv * .019 + .3).r; diffuseColor.rgb *= .62 + a * .28 + b * .4; }'); }; m.customProgramCacheKey = () => 'macro'; }
  M.lampGlow = new T.MeshBasicMaterial({ color: 0xffd9a0 });
  M.neon = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .3, roughness: .4 });
  const NOCAST = new Set(['plaque', 'decal', 'ao', 'polished', 'parquet', 'wTile', 'wBrick', 'wWhite', 'wConc', 'wWalnut', 'tile', 'woodFloor', 'lampPanel', 'pane', 'neon', 'garland', 'concreteFloor', 'inwall', 'asphalt', 'mark', 'walk', 'paver', 'yard', 'grass', 'lampGlow']);
  // تکرارشونده‌ها
  const PT = {}, inst = new Map(), PC = 40;
  const defProp = (n, geo, mat, far = 230, cast = true, near = 45, lod = null, fix = 0) => PT[n] = { fix, geo: geo.build ? geo.build() : geo, mat: mat || propMat, far, cast, near: Math.min(near, far), lod, inn: far === 60 ? 2 : far === 95 ? 1 : 0 };
  // تنه‌ی درخت و نیمکت و… رد شدنی نیستند؛ در پایان ساخت شهر برخوردشان ثبت می‌شود
  const sol = [], SOL = { wA: 1, wB: 1, wC: 1, wF: 1, palmT: .22, lY: .34, lamp2: .14, bench: 2, bin: .27, post: .1, umbrella: .07, flag: .1, hydrant: [.14, .14, .85], util1: [.26, .21, 1.2], util2: [.46, .21, 1.2], planter: [.45, .2, .5], trash: [.22, .22, .6], plant: [.24, .24, .9], boxes: [.58, .47, 1.35], rock: [.62, .62, .75] };
  const trunk = n => { const p = PT[n].geo.attributes.position, L = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .35 && y < 1.5) L.push(Math.hypot(p.getX(i), p.getZ(i))); } L.sort((a, b) => a - b); return Math.max(.16, Math.min(.6, L[L.length * .6 | 0] || .25)); };
  const solids = () => { const Q = Object.values(W.pois); for (const [n, x, y, z, a, s] of sol) { if (Math.abs(y - ground(x, z)) > .6 || n === 'umbrella' && z < 782) continue; /* راه سکوهای پرش باز بماند */ if (n === 'bench') { for (const k of [-.55, 0, .55]) addCol({ x: x + Math.cos(a) * k, z: z - Math.sin(a) * k, r: .32, h: .5, y: ground(x, z) }); continue; } const K = SOL[n]; if (Array.isArray(K)) { if (n === 'rock' && s * K[2] < .45 || W.halls?.some(h => x > h[0] && x < h[2] && z > h[1] && z < h[3]) || Q.some(p => Math.hypot(p.x - x, p.z - z) < .9)) continue; /* ردیف دایره در راستای بلندترین ضلع */ const [hx, hz] = K, r = Math.min(hx, hz) * s, L = (Math.max(hx, hz) * s - r), m = Math.ceil(L / (r * .8)), ax = hx >= hz ? [Math.cos(a), -Math.sin(a)] : [Math.sin(a), Math.cos(a)]; for (let i = -m; i <= m; i++) { const k = m ? i / m * L : 0, X = x + ax[0] * k, Z = z + ax[1] * k; if (!solidAt(X, Z, .02)) addCol({ x: X, z: Z, r, h: K[2] * s, y: ground(x, z) }); } continue; } if (SOL[n] === 1) SOL[n] = trunk(n); if (!solidAt(x, z, .04) && !(n === 'bin' && Q.some(p => Math.hypot(p.x - x, p.z - z) < 1))) addCol({ x, z, r: SOL[n] * s, h: n === 'bin' ? 1 : 4, y: ground(x, z) }); } W.solidN = sol.length; sol.length = 0; };
  const mt = new T.Matrix4(), qt = new T.Quaternion(), YA = new T.Vector3(0, 1, 0);
  function prop(n, x, y, z, a = 0, s = 1, col) { if (mute || dry || n === 'pool' && Q.fast && y < 3) return; /* گوشی نور چراغ را از نقشه‌ی نور می‌گیرد */ const k = n + '|' + Math.floor(x / PC) + ',' + Math.floor(z / PC); const l = inst.get(k) || inst.set(k, []).get(k); if (SOL[n]) sol.push([n, x, y, z, a, typeof s === 'number' ? s : s[0]]); const sv = typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s); l.push([new T.Matrix4().compose(new T.Vector3(x, y, z), qt.setFromAxisAngle(YA, a), sv), col]); }
  definePropTypes(defProp, M, Q); defineInterior(defProp, M); { const bm = mrMat(solidMat()), g0 = parkedBike(0), g1 = parkedBike(1); BIKE_COL.forEach((c, i) => defProp('bike' + i, tintBike(g0, c), bm, 150, true, 11, tintBike(g1, c))); } W.wind = W_wind;
  // تنه و برگ یک درخت با هم می‌چرخند
  const tree = (k, x, y, z, s = 1) => { const a = R() * 7; if (k !== 'Y') prop('w' + k, x, y, z, a, s); prop('l' + k, x, y, z, a, s); };

  // دورتر از این فاصله دیده نمی‌شوند؛ برای سبک ماندن روی گوشی
  const FAR = { plaque: 60, decal: 150, ao: 70, polished: 130, parquet: 130, wTile: 130, wBrick: 130, wWhite: 130, wConc: 130, wWalnut: 130,  woodFloor: 130,  pane: 120, lampPanel: 120, inwall: 130, tile: 130, concreteFloor: 160, mark: 230, paint: 300, neon: 420, prop: 330, marble: 480, doors: 480, shop0: 480, shop1: 480, shop2: 480, roof: 900, walk: 800, paver: 700, yard: 700, grass: 900 };
  const cityM = []; async function build() {
    buildTerrain(); progress('Kooh o Sahel'); await pause();
    buildRoads(); progress('Khiaboon-ha'); await pause();
    for (let i = 0; i < NX - 1; i++) { for (let j = 0; j < NZ - 1; j++) { const s = superAt(i, j); if (s && (i !== s.a || j !== s.c)) continue; block(i, j, s ? s.b : i, s ? s.d : j, s?.k); } progress('Mahalle-ha'); await pause(); }
    buildOutside(); buildPOIs(); progress('Maghaze-ha'); await pause();
    if (Q.fast) { // همه‌ی متریال‌های هر تکه در یک هندسه: بنا، جزئیات نزدیک، ویترین، خط‌کشی
      Object.assign(M.paint.userData, { L: ['city', 0] }); Object.assign(M.prop.userData, { L: ['city', 0], gloss: .1 }); M.mark.userData = { L: ['city', 1] }; M.neon.userData = { L: ['city', 0], K: 5 }; M.lampGlow.userData = { L: ['city', 0], K: 6 }; M.lampPanel.userData = { L: ['city', 0], K: 6 }; const by = new Map(), CM = { a: cityMat(), b: null, s: cityMat('strip'), m: cityMat('city', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }; CM.b = CM.a;
      for (const [k, g] of geos) { const [mn, c] = k.split('|'), m = M[mn], L = m.userData.L; if (!L || m.transparent || !g.i.length) continue; const far = FAR[mn] || 1500, t = L[0] === 'strip' ? 's' : mn === 'mark' ? 'm' : far <= 330 ? 'b' : 'a', id = t + '|' + c, e = by.get(id) || by.set(id, { t, P: [], far: 0, cast: false }).get(id); e.P.push({ g, m }); e.far = Math.max(e.far, t === 'a' ? 900 : far); e.cast ||= !NOCAST.has(mn); geos.delete(k); }
      for (const e of by.values()) { const o = new T.Mesh(cityGeo(e.P), CM[e.t]); o.castShadow = e.cast; o.matrixAutoUpdate = false; o.name = 'city_' + e.t; o.userData.far = o.geometry.boundingBox.max.y > 34 ? 2600 : e.t === 'a' ? 1500 : e.far; scene.add(o); W.chunks.push(o); cityM.push(o); if (o.castShadow) caster(o); await 0; }
    }
    for (const [k, g] of geos) { const [mn] = k.split('|'); const m = M[mn]; if (!m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; } const o = new T.Mesh(g.build(), m); o.castShadow = !NOCAST.has(mn); o.receiveShadow = true; o.matrixAutoUpdate = false; o.geometry.computeBoundingBox(); o.userData.far = o.geometry.boundingBox.max.y > 34 ? 2600 : FAR[mn] || 1500; scene.add(o); W.chunks.push(o); }
    geos.clear(); await pause();
    // هر نوع وسیله حداکثر دو فراخوان رسم: نزدیک (کامل، سایه‌دار) و دور (سبک)؛ فقط نمونه‌های جلوی دوربین پر می‌شوند
    solids(); const by = new Map(); for (const [k, l] of inst) { const [n, c] = k.split('|'), [a, b] = c.split(',').map(Number), m = new Float32Array(l.length * 16), cl = l.some(q => q[1] !== undefined) ? new Float32Array(l.length * 3).fill(1) : null; l.forEach(([M4, col], i) => { M4.toArray(m, i * 16); if (cl && col !== undefined) new T.Color(col).toArray(cl, i * 3); }); (by.get(n) || by.set(n, []).get(n)).push({ x: (a + .5) * PC, z: (b + .5) * PC, m, c: cl, n: l.length }); }
    for (const [n, cells] of by) { const t = PT[n], tot = cells.reduce((a, c) => a + c.n, 0), col = cells.some(c => c.c), mk = (geo, cast) => { const o = new T.InstancedMesh(geo, t.mat, tot); o.instanceMatrix.setUsage(T.DynamicDrawUsage); if (col) { o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(tot * 3).fill(1), 3); o.instanceColor.setUsage(T.DynamicDrawUsage); } o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; o.name = n; if (Q.fast) o.renderOrder = 1; o.count = 0; scene.add(o); W.props.push(o); return o; }; W.fields.push({ t, cells, col, a: mk(t.geo, t.cast), b: t.far > t.near ? mk(t.lod || t.geo, false) : null, mk }); }
    inst.clear(); buildGraph(); progress('Amade');
  }

  // ───── زمین و آب ─────
  function buildTerrain() {
    const n = GN + 1, p = new Float32Array(n * n * 3), c = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), wt = new Float32Array(n * n * 4), idx = [], col = new T.Color(), a = new T.Color();
    const C = { sand: new T.Color(0xcdb58a), dry: new T.Color(0xa08a5c), green: new T.Color(0x71804a), rock: new T.Color(0x82776a), snow: new T.Color(0xf0f4f8), dirt: new T.Color(0x9b8260) };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i, x = GX + i * CELL, z = GZ + j * CELL, h = H[q], sl = Math.hypot((H[Math.min(q + 1, n * n - 1)] - H[Math.max(q - 1, 0)]), (H[Math.min(q + n, n * n - 1)] - H[Math.max(q - n, 0)])) / (2 * CELL), f = fbm(x * .013, z * .013, 3);
      p.set([x, h, z], q * 3); uv.set([x / 9, z / 9], q * 2);
      col.copy(C.dry).lerp(C.green, smooth(.4, .62, f) * (x < -950 ? .25 : 1)); if (z > 745) col.copy(C.sand);
      col.lerp(C.rock, smooth(.34, .75, sl)); col.lerp(C.snow, smooth(190, 310, h + f * 90) * (1 - smooth(.9, 1.4, sl) * .6)); col.lerp(C.dirt, roadMask[q] * .85); if (h < SEA) col.multiplyScalar(.55);
      c.set([col.r, col.g, col.b], q * 3); { const rk = smooth(.3, .7, sl), sn = smooth(190, 310, h + f * 90) * (1 - smooth(.9, 1.4, sl) * .6); wt.set([rk, z > 745 ? 1 : smooth(735, 752, z), roadMask[q] * .85, sn], q * 4); }
      if (i < GN && j < GN) idx.push(q, q + n + 1, q + 1, q, q + n, q + n + 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('wt', new T.BufferAttribute(wt, 4)); g.setIndex(idx); g.computeVertexNormals();
    M.terrain = new T.MeshStandardMaterial({ roughness: 1, bumpMap: M.groundDetail, bumpScale: 2.2 });
    M.terrain.onBeforeCompile = s => { Object.assign(s.uniforms, { dt: { value: M.groundDetail }, tR: { value: M.t_rock }, tG: { value: M.t_dry }, tS: { value: M.t_sand }, tD: { value: M.t_dirt } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wt; varying vec4 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = wt;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt, tR, tG, tS, tD; varying vec4 vW; vec3 two(sampler2D t, vec2 u) { return texture2D(t, u).rgb * .55 + texture2D(t, u * .173 + .37).rgb * .45; }').replace('#include <color_fragment>', `{ vec2 u = vBumpMapUv; float m = texture2D(dt, u * .021).r, k = texture2D(dt, u * .13).r; vec3 q = two(tG, u * .9) * mix(vec3(1.05, 1., .84), vec3(.72, .86, .62), smoothstep(.45, .7, m));
        q = mix(q, two(tR, u * .32) * 1.05, smoothstep(.3, .7, vW.x + (k - .6) * .5)); q = mix(q, two(tS, u * 1.6), vW.y); q = mix(q, two(tD, u * 1.2), vW.z); q = mix(q, vec3(.86, .9, .95) * (.8 + k * .3), smoothstep(.35, .65, vW.w + (k - .6) * .6)); diffuseColor.rgb *= q * (.62 + m * .6); }`); };
    if (Q.fast) { // زمین تکه‌تکه: تکه‌ی صاف زیر شهر فقط دو مثلث است و پشت دوربین رسم نمی‌شود
      M.terrain.userData.K = 'terrain'; const S = 20, TL = new Map(); for (let b = 0; b < GN; b += S) for (let a = 0; a < GN; a += S) { const at = (i, j) => j * n + i, o0 = at(a, b); let flat = true; for (let j = b; j <= b + S && flat; j++) for (let i = a; i <= a + S; i++) { const q = at(i, j); if (Math.abs(H[q] - H[o0]) > 1e-4 || wt[q * 4] !== wt[o0 * 4] || Math.abs(wt[q * 4 + 1] - wt[o0 * 4 + 1]) > .01 || Math.abs(wt[q * 4 + 2] - wt[o0 * 4 + 2]) > .01) { flat = false; break; } }
        const tk = Math.floor(b / 40) + ',' + Math.floor(a / 40), { I, I2, I4, bx } = TL.get(tk) || TL.set(tk, { I: [], I2: [], I4: [], bx: new T.Box3() }).get(tk), st = flat ? S : 1, vv = new T.Vector3(); for (let j = b; j < b + S; j += st) for (let i = a; i < a + S; i += st) { const q = at(i, j), r = at(i + st, j), d = at(i, j + st), e = at(i + st, j + st); I.push(q, e, r, q, d, e); if (flat) { I2.push(q, e, r, q, d, e); I4.push(q, e, r, q, d, e); } } if (!flat) for (const [k, L] of [[2, I2], [4, I4]]) for (let j = b; j < b + S; j += k) for (let i = a; i < a + S; i += k) { // کوه دور با خانه‌های درشت؛ لبه‌ها کامل می‌ماند تا درز باز نشود
          const l = i === a, r = i + k === a + S, u = j === b, w = j + k === b + S; if (!l && !r && !u && !w) { const q = at(i, j), y = at(i + k, j), d = at(i, j + k), e = at(i + k, j + k); L.push(q, e, y, q, d, e); continue; } const E = [], c = at(i + k / 2, j + k / 2); for (let s = 0; s < k; s += l ? 1 : k) E.push(at(i, j + s)); for (let s = 0; s < k; s += w ? 1 : k) E.push(at(i + s, j + k)); for (let s = 0; s < k; s += r ? 1 : k) E.push(at(i + k, j + k - s)); for (let s = 0; s < k; s += u ? 1 : k) E.push(at(i + k - s, j)); for (let s = 0; s < E.length; s++) L.push(c, E[s], E[(s + 1) % E.length]); } for (let j = b; j <= b + S; j += st) for (let i = a; i <= a + S; i += st) { const q = at(i, j) * 3; bx.expandByPoint(vv.set(p[q], p[q + 1], p[q + 2])); } }
      W.land = []; for (const { I, I2, I4, bx } of TL.values()) { const mk = I => { const h = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'wt']) h.setAttribute(k, g.attributes[k]); h.setIndex(I); h.boundingBox = bx; h.boundingSphere = bx.getBoundingSphere(new T.Sphere()); return h; }, G = [mk(I), mk(I2), mk(I4)], o = new T.Mesh(G[0], M.terrain); o.matrixAutoUpdate = false; o.renderOrder = 2; scene.add(o); if (I2.length < I.length) W.land.push([o, G, bx]); } }
    else { const o = new T.Mesh(g, M.terrain); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
    // رشته‌کوه دوردست
{ const sn = 260, rn = 14, V = [], C = [], I = [], c = new T.Color(), RK = new T.Color(0x7d746a), RD = new T.Color(0x5e5850), SN = new T.Color(0xeef2f7); for (let r = 0; r < rn; r++) for (let i = 0; i <= sn; i++) { const a = lerp(-.25, 1.25, i / sn) * Math.PI, t = r / (rn - 1), d = 2250 + t * 1900, k = Math.sin(Math.min(1, t * 1.5) * Math.PI / 2), X = Math.cos(a) * d, Z = -300 - Math.sin(a) * d, m = .25 + .75 * Math.pow(Math.max(0, Math.sin(a)), 1.4), rg = 1 - Math.abs(fbm(X * .0011 + 20, Z * .0011 + 20, 5) * 2 - 1), sp = 1 - Math.abs(fbm(X * .0038 + 9, Z * .0038 + 60, 4) * 2 - 1), y = -20 + k * m * (260 + 760 * rg * rg + 300 * sp * sp); V.push(X, y, Z); c.copy(RD).lerp(RK, sp).lerp(SN, smooth(430, 640, y + (sp - .6) * 260)); C.push(c.r, c.g, c.b); if (r < rn - 1 && i < sn) { const q = r * (sn + 1) + i; I.push(q, q + 1, q + sn + 2, q, q + sn + 2, q + sn + 1); } }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(V, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); fg.setIndex(I); fg.computeVertexNormals(); const fo = new T.Mesh(fg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, flatShading: true })); fo.matrixAutoUpdate = false; if (!Q.fast) scene.add(fo); else { const N = 8, w = sn / N; for (let k = 0; k < N; k++) { const J = []; for (let i = 0; i < I.length; i += 6) { const q = I[i] % (sn + 1); if (Math.min(N - 1, Math.floor(q / w)) === k) J.push(...I.slice(i, i + 6)); } const pg = new T.BufferGeometry(), at = (A, n) => { const o = new Float32Array(J.length * 3); J.forEach((v, i) => { for (let u = 0; u < 3; u++) o[i * 3 + u] = A[v * 3 + u]; }); pg.setAttribute(n, new T.BufferAttribute(o, 3)); }; at(V, 'position'); at(C, 'color'); at(fg.attributes.normal.array, 'normal'); pg.setIndex(J.map((_, i) => i)); pg.computeBoundingSphere(); const o = new T.Mesh(pg, fo.material); o.matrixAutoUpdate = false; scene.add(o); } } }
    const wg = new T.PlaneGeometry(9000, 4200, 1, 1); const wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getX(i) * 9000 / 26, wu.getY(i) * 4200 / 26);
    M.water.onBeforeCompile = s => { s.uniforms.tm = W.wt = { value: 0 }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float tm;').replace('#include <normal_fragment_maps>', `vec3 na = texture2D(normalMap, vNormalMapUv + vec2(tm*.021, tm*.013)).xyz*2.-1., nb = texture2D(normalMap, vNormalMapUv*.37 + vec2(-tm*.009, tm*.016)).xyz*2.-1., nc = texture2D(normalMap, vNormalMapUv*.07 + vec2(tm*.004,0.)).xyz*2.-1.;
      float fd = clamp(1.-length(vViewPosition)/1500., .12, 1.); vec3 nn = normalize(vec3((na.xy*.5+nb.xy*.7+nc.xy*.6)*normalScale*fd, 1.)); normal = normalize(tbn * nn);`); };
    const wo = new T.Mesh(wg, M.water); wo.rotation.x = -Math.PI / 2; wo.position.set(0, SEA, 757 + 2100); wo.receiveShadow = true; scene.add(wo);
    // کف موج کنار ساحل
    M.foam = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, alphaMap: M.groundDetail, depthWrite: false }); const fw = new T.PlaneGeometry(2400, 7, 1, 1); fw.rotateX(-Math.PI / 2); fw.attributes.uv.array.forEach((v, i, a) => a[i] = i % 2 ? v * .6 : v * 160); W.foam = new T.Mesh(fw, M.foam); W.foam.position.set(-600, SEA + .07, 812); const f2 = W.foam.clone(); f2.position.set(2700, 0, 0); W.foam.add(f2); scene.add(W.foam);
  }

  // ───── خیابان ─────
  function buildRoads() {
    const white = 0xe9e7df, yel = 0xe2a92a;
    const mk = (x0, z0, x1, z1, c) => G('mark', (x0 + x1) / 2, (z0 + z1) / 2).flat(x0, z0, x1, z1, .012, 1, c);
    const AS = 9;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (nodeOk(i, j)) { G('asphalt', XS[i], ZS[j]).flat(XS[i] - hwX(i), ZS[j] - hwZ(j), XS[i] + hwX(i), ZS[j] + hwZ(j), 0, AS); decal(7, XS[i] + 2, ZS[j] - 1, .42, .42, hash2(i, j) * 6); decal(6, XS[i] - 3, ZS[j] + 2, 1.5, 5, hash2(j, i) * 6); if (hash2(i, j + 9) > .4) decal(5, XS[i] + hash2(i, j + 3) * 6 - 3, ZS[j] + 3, 1, 1.2, i); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ - 1; j++) if (nsSeg(i, j)) {
      const x = XS[i], w = hwX(i), a = ZS[j] + hwZ(j), b = ZS[j + 1] - hwZ(j + 1); G('asphalt', x, (a + b) / 2).flat(x - w, a, x + w, b, 0, AS);
      for (const s of [-1, 1]) { mk(x + s * (w - .55) - .07, a + 5, x + s * (w - .55) + .07, b - 5, white); if (w > 8) for (let z = a + 9; z < b - 9; z += 9) mk(x + s * 5.8 - .08, z, x + s * 5.8 + .08, z + 3.5, white); }
      if (w > 8) median(x - 1.1, a + 7, x + 1.1, b - 7, false); else for (let z = a + 7; z < b - 7; z += 7) mk(x - .08, z, x + .08, z + 3, yel);
      for (const z of [a + 1, b - 4]) for (let k = -w + 1; k < w - .8; k += 1.1) mk(x + k, z, x + k + .55, z + 3, white);
      mk(x - w + .6, a + 5, x - (w > 8 ? 1.2 : .2), a + 5.4, white); mk(x + (w > 8 ? 1.2 : .2), b - 5.4, x + w - .6, b - 5, white);
    }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ; j++) if (ewSeg(i, j)) {
      const z = ZS[j], w = hwZ(j), a = XS[i] + hwX(i), b = XS[i + 1] - hwX(i + 1); G('asphalt', (a + b) / 2, z).flat(a, z - w, b, z + w, 0, AS);
      for (const s of [-1, 1]) { mk(a + 5, z + s * (w - .55) - .07, b - 5, z + s * (w - .55) + .07, white); if (w > 8) for (let x = a + 9; x < b - 9; x += 9) mk(x, z + s * 5.8 - .08, x + 3.5, z + s * 5.8 + .08, white); }
      if (w > 8) median(a + 7, z - 1.1, b - 7, z + 1.1, true); else for (let x = a + 7; x < b - 7; x += 7) mk(x, z - .08, x + 3, z + .08, yel);
      for (const x of [a + 1, b - 4]) for (let k = -w + 1; k < w - .8; k += 1.1) mk(x, z + k, x + 3, z + k + .55, white);
    }
    wearRoads();
    // چراغ راهنما
    for (let i = 1; i < NX - 1; i++) for (let j = 1; j < NZ; j++) if (nodeOk(i, j) && (XM.has(i) || ZM.has(j))) { const w = hwX(i) + 1, d = hwZ(j) + 1; signal(XS[i] + w, ZS[j] + d, Math.PI, 0); signal(XS[i] - w, ZS[j] - d, 0, 0); signal(XS[i] + w, ZS[j] - d, -Math.PI / 2, 1); signal(XS[i] - w, ZS[j] + d, Math.PI / 2, 1); }
    // مسیرهای بیرون شهر
    for (const t of trails) for (let k = 0; k < t.P.length - 1; k++) {
      const [ax, , az] = t.P[k], [bx, , bz] = t.P[k + 1], e = t.P[Math.min(k + 2, t.P.length - 1)], pv = t.P[Math.max(0, k - 1)], n1 = [bz - pv[2], pv[0] - bx], n2 = [e[2] - az, ax - e[0]], l1 = Math.hypot(...n1), l2 = Math.hypot(...n2); n1[0] /= l1; n1[1] /= l1; n2[0] /= l2; n2[1] /= l2;
      const g = G('asphalt', ax, az), Y = (x, z) => Math.max(terrain(x, z), -.02) + .09, st = 4; for (let s = -st; s < st; s++) { const o0 = s * 5 / st, o1 = (s + 1) * 5 / st; const P = (x, z, n, o) => { const X = x + n[0] * o, Z = z + n[1] * o; return [X, Y(X, Z), Z]; }; g.quad(P(ax, az, n1, o1), P(ax, az, n1, o0), P(bx, bz, n2, o0), P(bx, bz, n2, o1), [o1 / 9, k * .66, o0 / 9, k * .66 + .66]); }
      if (k % 2) { const P = (x, z, n, o) => { const X = x + n[0] * o, Z = z + n[1] * o; return [X, Y(X, Z) + .02, Z]; }; G('mark', ax, az).quad(P(ax, az, n1, .09), P(ax, az, n1, -.09), P(bx, bz, n2, -.09), P(bx, bz, n2, .09), undefined, yel); }
      if (k % 3 === 0 && k > 4) { const X = ax + n1[0] * 6.2, Z = az + n1[1] * 6.2; prop('post', X, terrain(X, Z), Z); const X2 = ax - n1[0] * 6.2, Z2 = az - n1[1] * 6.2; prop('post', X2, terrain(X2, Z2), Z2); }
    }
  }
  // برچسب روی آسفالت: 0و1 چاله، 2و3 وصله، 4 ترک، 5 روغن، 6 رد ترمز، 7 دریچه
  function decal(n, x, z, w, l, a = 0, k = 1) { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * w * c + v * l * s, .008, z - u * w * s + v * l * c], u0 = (n % 4 + .004) / 4, v0 = ((n >> 2) + .996) / 2, v1 = ((n >> 2) + .004) / 2; G('decal', x, z).quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), [u0, v0, u0 + .248, v1], undefined, k, k); }
  function hump(x, z, w, ew, rubber) { // سرعت‌گیر آسفالتی پهن یا لاستیکی زرد و مشکی
    const h = rubber ? .055 : .10, hw = rubber ? .24 : 1.6, l = w - .5, N = rubber ? 4 : 10, at = (t, v, up = 0) => { const y = h * .5 * (1 + Math.cos(Math.PI * t)) + up; return ew ? [x + t * hw, y, z + v] : [x + v, y, z + t * hw]; }, strip = (mat, v0, v1, up, col, t0 = -1, t1 = 1, s = 9) => { const g = G(mat, x, z); for (let k = 0; k < N; k++) { const a = lerp(t0, t1, k / N), b = lerp(t0, t1, (k + 1) / N), q = ew ? [at(a, v1, up), at(b, v1, up), at(b, v0, up), at(a, v0, up)] : [at(b, v0, up), at(b, v1, up), at(a, v1, up), at(a, v0, up)]; g.quad(...q, [q[0][0] / s, -q[0][2] / s, q[1][0] / s, -q[2][2] / s], col); } };
    if (rubber) { const n = Math.round(l * 2 / .5); for (let k = 0; k < n; k++) strip('mark', lerp(-l, l, k / n), lerp(-l, l, (k + 1) / n), .004, k % 2 ? 0xe5ad1c : 0x1d1d1f, -1, 1, 1); } else { strip('asphalt', -l, l, .004, 0xb9b6b0); const n = Math.round(l * 2 / 1.1); for (let k = 0; k < n; k += 1) strip('mark', lerp(-l, l, (k + .2) / n), lerp(-l, l, (k + .75) / n), .012, k % 2 ? 0xe2a92a : 0xe9e7df, -.72, .72, 1); }
    addBump({ x, z, h, w: hw, l, ew }); W.humps.push([x, z]);
  }
  function wearRoads() {
    const Q = rng(907); W.humps = []; W.holes = [];
    const seg = (cx, cz, L, w, ew, D) => { if (L < 40) return; const at = (s, o) => ew ? [cx - L / 2 + s, cz + o] : [cx + o, cz - L / 2 + s], bad = { ghetto: 2.4, indus: 1.9, mid: 1.1, beach: .8, down: .6, north: .5 }[D] || 1, big = w > 8, taken = [];
      if (!big && Q() < (D === 'down' ? .25 : .5)) { const s = L * Q.range(.36, .64), [x, z] = at(s, 0); hump(x, z, w, ew, Q() < .4); taken.push(s); }
      const free = (s, r) => taken.every(t => Math.abs(t - s) > r), spot = m => [Q.range(9, L - 9), (Q() < .5 ? -1 : 1) * Q.range(big ? 2.4 : .8, w - m)], ang = ew ? Math.PI / 2 : 0;
      for (let k = 0; k < L / 34 * bad; k++) if (Q() < .2) { const [s, o] = spot(1.4), r = Q.range(.42, .8); if (!free(s, 5)) continue; const [x, z] = at(s, o); decal(Q.int(0, 1), x, z, r * 1.7, r * 1.7, Q() * 6.28); addBump({ x, z, r: r * .95, h: -Q.range(.05, .09) }); W.holes.push([x, z]); taken.push(s); }
      for (let k = 0; k < L / 26 * bad; k++) { const [s, o] = spot(1.9); if (!free(s, 4)) continue; const [x, z] = at(s, o); decal(Q.int(2, 3), x, z, Q.range(.7, 1.5), Q.range(1, 3.2), ang + Q.range(-.04, .04), Q.range(.8, 1.15)); taken.push(s); }
      for (let k = 0; k < L / 20 * bad; k++) { const [s, o] = spot(2), [x, z] = at(s, o); decal(4, x, z, Q.range(1.2, 2.4), Q.range(1.4, 3), Q() * 6.28); }
      for (let k = 0; k < L / 30; k++) { const [s, o] = spot(1.6), [x, z] = at(s, o); decal(5, x, z, Q.range(.4, 1), Q.range(.4, 1.2), Q() * 6.28); }
      if (Q() < .6) { const [s, o] = spot(2.4), [x, z] = at(s, o); decal(6, x, z, 1.25, Q.range(3, 6), ang + Q.range(-.1, .1)); } if (Q() < .7) { const [s, o] = spot(1.2), [x, z] = at(s, o); decal(7, x, z, .42, .42, Q()); } };
    const D = (i, j) => district(clamp(i, 0, NX - 2), clamp(j, 0, NZ - 2));
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ - 1; j++) if (nsSeg(i, j)) { const a = ZS[j] + hwZ(j), b = ZS[j + 1] - hwZ(j + 1); seg(XS[i], (a + b) / 2, b - a, hwX(i), false, D(i, j)); }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ; j++) if (ewSeg(i, j)) { const a = XS[i] + hwX(i), b = XS[i + 1] - hwX(i + 1); seg((a + b) / 2, ZS[j], b - a, hwZ(j), true, D(i, j)); }
  }
  function median(x0, z0, x1, z1, ew) {
    if ((ew ? x1 - x0 : z1 - z0) < 4) return; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; G('walk', cx, cz).box(x0, 0, z0, x1, .22, z1, 0xd8d4c9, 3); G('grass', cx, cz).flat(x0 + .3, z0 + .3, x1 - .3, z1 - .3, .235, 3);
    for (let a = Math.floor(x0 / 20); a <= Math.floor(x1 / 20); a++) for (let b = Math.floor(z0 / 20); b <= Math.floor(z1 / 20); b++) { const k = a * 4096 + b; (MED.get(k) || MED.set(k, []).get(k)).push([x0, z0, x1, z1]); } const L = ew ? x1 - x0 : z1 - z0; for (let k = 6; k < L - 3; k += 15) { const x = ew ? x0 + k : cx, z = ew ? cz : z0 + k; if (ZS[11] === cz) lit(x, .2, z); else tree('Y', x, .2, z, R.range(.7, .9)); }
    for (let k = 13; k < L - 3; k += 32) { const x = ew ? x0 + k : cx, z = ew ? cz : z0 + k; prop('lamp2', x, .2, z, ew ? 0 : Math.PI / 2); W.lampPos.push([x, 8.6, z]); }
  }
  function signal(x, z, a, axis) { (W.sigPos ||= []).push({ x, z, a, axis }); prop('signal', x, CURB, z, a); cirCol(x, z, .18); const s = Math.sin(a), c = Math.cos(a); for (const l of ['R', 'Y', 'G']) prop('sig' + axis + l, x, CURB, z, a); }

  // ───── بلوک‌ها ─────
  const GARL = [0xffc46b, 0x7fe9ff, 0xff7ad9, 0xffe6b0]; let gn = 0; const lit = (x, y, z, sc = 1) => { const r = (x * 7 + z * 3) % 7; prop('palmT', x, y, z, r, sc); prop('palmL', x, y, z, r, sc); prop('garland', x, y, z, r, sc, GARL[gn++ % 4]); };
  const district = (i, j) => i >= 13 ? (j === 10 ? 'beach' : j >= 7 ? 'indus' : j <= 2 ? 'north' : 'mid') : i >= 7 && i <= 9 && j >= 3 && j <= 7 || i === 10 && j === 4 ? 'down' : j <= 1 ? 'north' : i <= 3 && j >= 6 ? 'ghetto' : i >= 10 && j >= 8 ? 'indus' : j === 10 && i >= 4 ? 'beach' : 'mid';
  W.district = (x, z) => { if (!inCity(x, z)) return z > 740 ? 'Sahel' : x > 1396 ? 'Mazrae Shargh' : x < -900 ? 'Rah-e Madan' : z < -700 ? 'Koohestan' : 'Biroon-e Shahr'; const i = strip(XS, hwX, x)[0], j = strip(ZS, hwZ, z)[0], s = superAt(i, j); return s ? { park: 'Meydan Azadegan', port: 'Bandar', bazaar: 'Bazar Bozorg' }[s.k] : { down: 'Markaz-e Shahr', north: 'Bala Shahr', ghetto: 'Payin Shahr', indus: 'Shahrak Sanati', beach: 'Bolvar Saheli', mid: i >= 13 ? 'Shahrak Shargh' : i < 5 ? 'Shahrara' : 'Khiaban Vali' }[district(Math.min(i, NX - 2), Math.min(j, NZ - 2))]; };
  const PL = makePlaces({ G, W, R, M, bld, boxCol, cirCol, sign, prop, flat, poi: (...a) => poi(...a), STY: null, CURB, lots, scene, lit: (...a) => lit(...a), sty: () => STY });
  const SPEC = { '5,5': PL.cityhall, '7,2': PL.police, '4,4': PL.hospital, '10,3': dealer, '5,6': gas, '9,9': gas, '2,8': pitch, '12,4': gas, '14,6': gas,
    '6,6': PL.shops('pizza', 'market', 'clothes'), '6,5': PL.shops('office', 'bank', 'cafe'), '3,5': PL.workshop, '8,8': PL.terminal, '10,8': PL.factory, '14,8': PL.factory, '2,6': PL.depot, '8,3': PL.shops('bank', 'clothes', 'cafe', 'drug'), '1,7': PL.shops('market', 'drug'),
    '13,4': PL.fire, '13,6': PL.shops('pizza', 'market', 'drug'), '14,5': PL.workshop, '12,1': PL.shops('market', 'barber', 'clothes'), '9,1': PL.shops('rest', 'gym'), '7,7': PL.shops('barber', 'gym', 'cafe', 'clothes'), '6,10': PL.shops('rest', 'pizza', 'market'), '13,10': PL.shops('cafe', 'market'), '14,3': PL.hospital, '4,7': PL.shops('market', 'gym', 'barber') };
  let HM = null; function block(i, j, i2, j2, kind) {
    const x0 = XS[i] + hwX(i), x1 = XS[i2 + 1] - hwX(i2 + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j2 + 1] - hwZ(j2 + 1), D = kind || district(i, j), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // پیاده‌رو و جدول
    const g = G('walk', cx, cz); g.box(x0, 0, z0, x1, CURB, z1, 0x9d9a92, 3); G('walk', cx, cz).flat(x0 + .3, z0 + .3, x1 - .3, z1 - .3, CURB + .004, D === 'north' || D === 'down' ? 4 : 3, D === 'ghetto' ? 0xb9ab95 : 0xffffff);
    const ix0 = x0 + WALK, ix1 = x1 - WALK, iz0 = z0 + WALK, iz1 = z1 - WALK;
    G(D === 'park' ? 'grass' : 'yard', cx, cz).flat(ix0, iz0, ix1, iz1, CURB + .012, 5, D === 'indus' || D === 'port' ? 0x9a9a98 : 0xffffff);
    const hk = !kind && HBLK[i + ',' + j] && i + ',' + j; if (hk) HM ||= makeHomes({ G, W, M, bld, addCol, sign, prop, tree, poi, CURB, sty: () => STY, cirCol, fast: Q.fast, scene }); furnish(x0, z0, x1, z1, D, hk && HM.clear(hk, ix0, ix1));
    if (hk) { const n = W.parked.length; dry = []; lots(ix0, iz0, ix1, iz1, D); const L = dry; dry = null; L.forEach(rmCol); W.parked.length = n; const R0 = R, d = homeDeep(hk); R = rng(77 + i * 31 + j); HM.row(hk, ix0, iz1 - d, ix1, iz1); lots(ix0, iz0, ix1, iz1 - d - 3, D, true); R = R0; return; }
    if (kind === 'park') return park(ix0, iz0, ix1, iz1); if (kind === 'port') return port(ix0, iz0, ix1, iz1); if (kind === 'bazaar') return bazaar(ix0, iz0, ix1, iz1);
    const sp = SPEC[i + ',' + j]; if (sp) { const mid = iz0 + (iz1 - iz0) * .56; sp(ix0, mid, ix1, iz1, i, j); if (sp !== pitch) lots(ix0, iz0, ix1, mid - 3, D, true); else sp(ix0, iz0, ix1, iz1); return; }
    lots(ix0, iz0, ix1, iz1, D);
  }
  function furnish(x0, z0, x1, z1, D, clear) {
    const run = (ax, az, bx, bz, a) => { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let n = 0;
      for (let s = 9; s < L - 8; s += 5.4, n++) { const x = ax + dx * s, z = az + dz * s; mute = clear && a === 0 && clear.some(([p, q]) => x > p && x < q) ? 1 : 0;
        if (n % 6 === 1) { prop('lamp', x, CURB, z, a); if (!mute) W.lampPos.push([x + Math.sin(a) * 2.4, 7, z + Math.cos(a) * 2.4]); cirCol(x, z, .14); prop('pool', x + Math.sin(a) * 2.6, CURB + .03, z + Math.cos(a) * 2.6, 0, 1); }
        else if (n % 2 === 0 && D !== 'indus' && D !== 'port' && R() < (D === 'north' ? .95 : D === 'ghetto' ? .35 : .72)) { const sc = R.range(.75, 1.2); if (D === 'beach') { prop('palmT', x, CURB, z, R() * 7, sc); prop('palmL', x, CURB, z, R() * 7, sc); } else R() < .68 ? tree('C', x, CURB, z, sc * .95 + .1) : tree('A', x, CURB, z, sc * .9 + .1); cirCol(x, z, .22); prop('pit', x, CURB + .01, z); }
        else if (R() < .3) { const u = R(), X = x - Math.sin(a) * 1.4, Z = z - Math.cos(a) * 1.4; if (u < .3) prop('bench', X, CURB, Z, a); else if (u < .5) prop('bin', X, CURB, Z, a + R()); else if (u < .62) prop('hydrant', x, CURB, z, a); else if (u < .74) prop('util' + R.int(1, 2), X, CURB, Z, a); else if (u < .9 && (D === 'mid' || D === 'north' || D === 'down')) prop('planter', X, CURB, Z, a, 1.7); else if (D === 'ghetto' || D === 'indus') prop('trash', X, CURB, Z, a + R()); } 
        if (n % 3 === 2 && R() < .5 && L > 60 && !mute) W.parked.push([x + Math.sin(a) * CURBIN, z + Math.cos(a) * CURBIN, a + Math.PI / 2 + (R() < .5 ? 0 : 0), D]); else if (mute) mute = 0; } mute = 0; };
    const o = 1.1; run(x0 + o, z1 - o, x1 - o, z1 - o, 0); run(x1 - o, z1 - o, x1 - o, z0 + o, Math.PI / 2); run(x1 - o, z0 + o, x0 + o, z0 + o, Math.PI); run(x0 + o, z0 + o, x0 + o, z1 - o, -Math.PI / 2);
  }
  STY = {
    down: { lot: [27, 44], depth: 40, fl: [9, 26], t: ['glass', 'bronze', 'glass', 'concrete', 'stone'], shop: .8 }, north: { lot: [18, 28], depth: 24, fl: [4, 9], t: ['stone', 'stone', 'cream', 'concrete'], shop: .12 },
    ghetto: { lot: [10, 16], depth: 15, fl: [1, 3], t: ['plaster', 'ybrick', 'plaster', 'ybrick', 'brick'], shop: .3 }, indus: { lot: [30, 50], depth: 38, fl: [2, 3], t: ['metal', 'metal', 'ybrick'], shop: 0 },
    beach: { lot: [24, 38], depth: 26, fl: [6, 13], t: ['stone', 'cream', 'cream', 'concrete'], shop: .7 }, mid: { lot: [15, 26], depth: 20, fl: [3, 7], t: ['cream', 'ybrick', 'cream', 'brick', 'stone', 'plaster'], shop: .62 },
  };
  function lots(x0, z0, x1, z1, D, one) {
    const s = STY[D], dz = z1 - z0, dx = x1 - x0, dep = Math.min(s.depth, dz / 2 - 2);
    const row = (za, zb, face) => { let x = x0; while (x < x1 - 6) { let w = R.range(...s.lot); if (x1 - x - w < s.lot[0]) w = x1 - x; const gap = D === 'indus' ? 5 : D === 'down' ? 3 : D === 'north' ? 2.5 : R() < .1 ? 4 : 0; bld(x, za, x + w - gap, zb, D, face, s); x += w; } };
    row(z0, z0 + dep, 'n'); row(z1 - dep, z1, 's');
    const a = z0 + dep + 5, b = z1 - dep - 5; if (b - a > 16) { let z = a; const dd = Math.min(s.depth, dx / 2 - 4); while (z < b - 8) { let w = Math.min(R.range(...s.lot), b - z); if (b - z - w < s.lot[0]) w = b - z; bld(x0, z, x0 + dd, z + w - 2, D, 'w', s); bld(x1 - dd, z, x1, z + w - 2, D, 'e', s); z += w; } }
    // حیاط میانی
    const gx0 = x0 + Math.min(s.depth, dx / 2 - 4) + 4, gx1 = x1 - Math.min(s.depth, dx / 2 - 4) - 4, gz0 = z0 + dep + 4, gz1 = z1 - dep - 4, lawn = D !== 'indus' && gx1 - gx0 > 8 && gz1 - gz0 > 8;
    if (lawn) { const mx = (gx0 + gx1) / 2, mz = (gz0 + gz1) / 2; for (const [a, b, c, d] of [[gx0, gz0, mx - 1.6, mz - 1.6], [mx + 1.6, gz0, gx1, mz - 1.6], [gx0, mz + 1.6, mx - 1.6, gz1], [mx + 1.6, mz + 1.6, gx1, gz1]]) { if (c - a < 1 || d - b < 1) continue; G('walk', mx, mz).box(a - .15, CURB, b - .15, c + .15, CURB + .12, d + .15, 0xc9c5bb, 3); G('grass', mx, mz).flat(a, b, c, d, CURB + .13, 3); for (let k = 0; k < (c - a) * (d - b) / 9 && k < 46; k++) prop('tuft', R.range(a + .4, c - .4), CURB + .12, R.range(b + .4, d - .4), R() * 7, R.range(.7, 1.3)); } for (const [a, b] of [[-1, 0], [1, Math.PI]]) prop('bench', mx + a * 3, CURB, mz + a * 1.2, b); }
    for (let k = 0; k < 12; k++) { const x = R.range(gx0 + 1, gx1 - 1), z = R.range(gz0 + 1, gz1 - 1); if (!lawn) break; if (!solidAt(x, z, 2.4)) { tree(R() < .5 ? 'A' : 'B', x, CURB, z, .8); cirCol(x, z, .22); } }
  }
  const TINT = [0xffffff, 0xf3ebe0, 0xe9e4dc, 0xfaf4ea, 0xe3dccf, 0xf7e9d6];
  function bld(x0, z0, x1, z1, D, face, s, force) { const hall = force?.hall;
    const w = x1 - x0, d = z1 - z0; if (w < 5 || d < 5) return; const FH = 3.3, G0 = 4.2, fl = force?.fl ?? Math.round(lerp(s.fl[0], s.fl[1], Math.pow(R(), D === 'down' ? 1.3 : 1.1))), ty = force?.t || R.pick(s.t), col = R.pick(TINT), top = G0 + fl * FH, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const shop = !force?.noshop && R() < s.shop, sm = shop ? 'shop' + R.int(0, 2) : ty === 'glass' || ty === 'bronze' ? ty : ty === 'metal' ? 'metal' : 'doors', so = R.int(0, 3) / 4, uo = R.int(0, 3) / 4, vo = R.int(0, 3) / 4;
    const faces = (a0, b0, a1, b1, f) => { f(a0, b1, a1, b1, a1 - a0, 's'); f(a1, b1, a1, b0, b1 - b0, 'e'); f(a1, b0, a0, b0, a1 - a0, 'n'); f(a0, b0, a0, b1, b1 - b0, 'w'); };
    faces(x0, z0, x1, z1, (ax, az, bx, bz, L, dir) => {
      const n = Math.max(1, Math.round(L / 7)), front = dir === face || shop && (dir === 'e' || dir === 'w'); const gm = front ? sm : ty === 'metal' ? 'metal' : ty === 'glass' || ty === 'bronze' ? ty : 'marble';
      const uv = gm.startsWith('shop') || gm === 'doors' ? [so, 0, so + n / 4, 1] : gm === 'marble' ? [0, 0, L / 5, G0 / 5] : [uo, .02, uo + Math.max(1, Math.round(L / FH)) / 4, .3];
      if (hall) return; G(gm, cx, cz).wall(ax, az, bx, bz, CURB, G0, uv, col, .72, 1);
      if (gm === 'doors' && !dry && !mute) for (let k = 0, X = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, Z = dir === 's' ? 1 : dir === 'n' ? -1 : 0, U = (bx - ax) / L, V = (bz - az) / L; k < n; k++) { const q = (Math.round(so * 4) + k) % 4; if (q % 2) continue; doorway(ax + (bx - ax) * (k + (q ? .457 : .5)) / n, az + (bz - az) * (k + (q ? .457 : .5)) / n, X, Z, U, V, L / n * (q ? .168 : .18), cx, cz); }
      if (shop && front) { const nx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, nz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, y = 2.95, o = 1.15, cc = R.pick([0xa33a2a, 0x2f5d4a, 0x2f4d78, 0xc98d2c, 0x6d6a63]); for (let k = 0; k < n; k++) if (R() < .5) { const t0 = (k + .1) / n, t1 = (k + .9) / n, X0 = lerp(ax, bx, t0), Z0 = lerp(az, bz, t0), X1 = lerp(ax, bx, t1), Z1 = lerp(az, bz, t1); G('paint', cx, cz).quad([X0 + nx * o, y - .4, Z0 + nz * o], [X1 + nx * o, y - .4, Z1 + nz * o], [X1, y, Z1], [X0, y, Z0], undefined, cc).quad([X1 + nx * o, y - .42, Z1 + nz * o], [X0 + nx * o, y - .42, Z0 + nz * o], [X0, y - .02, Z0], [X1, y - .02, Z1], undefined, 0x3a332c); } }
    });
    // لبه‌ی طبقه‌ی همکف
    if (ty !== 'metal') G('marble', cx, cz).box(x0 - .18, G0 - .1, z0 - .18, x1 + .18, G0 + .22, z1 + .18, 0xe8e2d6, 5);
    const body = (a0, b0, a1, b1, y0, fls, k1 = 1) => { faces(a0, b0, a1, b1, (ax, az, bx, bz, L) => { const n = Math.max(1, Math.round(L / 3.5)); G(ty, cx, cz).wall(ax, az, bx, bz, y0, y0 + fls * FH, [uo, vo, uo + n / 4, vo + fls / 4], col, y0 < 6 ? .86 : 1, k1); }); const Y = y0 + fls * FH; G('roof', cx, cz).flat(a0, b0, a1, b1, Y, 6, 0xffffff); const pc = ty === 'glass' || ty === 'bronze' ? 0x6b7074 : 0xd9d0c0, ph = force?.bare ? .3 : .95; G('marble', cx, cz).box(a0 - .12, Y - .25, b0 - .12, a1 + .12, Y + ph, b0 + .22, pc, 5).box(a0 - .12, Y - .25, b1 - .22, a1 + .12, Y + ph, b1 + .12, pc, 5).box(a0 - .12, Y - .25, b0 + .22, a0 + .22, Y + ph, b1 - .22, pc, 5).box(a1 - .22, Y - .25, b0 + .22, a1 + .12, Y + ph, b1 - .22, pc, 5); return Y; };
    let Y, a0 = x0, b0 = z0, a1 = x1, b1 = z1;
    if (!force?.bare && D === 'down' && fl > 12 && w > 20 && d > 20) { const p = R.int(2, 4), i1 = R.range(2, 4); body(x0, z0, x1, z1, G0, p); a0 += i1; b0 += i1; a1 -= i1; b1 -= i1; const m = Math.round((fl - p) * R.range(.6, .8)); Y = body(a0, b0, a1, b1, G0 + p * FH, m); if (fl - p - m > 1) { const q = R.range(2, 4); a0 += q; b0 += q; a1 -= q; b1 -= q; Y = body(a0, b0, a1, b1, Y, fl - p - m); } if (R() < .5) { prop('mast', (a0 + a1) / 2, Y, (b0 + b1) / 2, 0, R.range(.8, 1.6)); } }
    else Y = body(x0, z0, x1, z1, G0, fl);
    hall ? boxCol(x0, z0, x1, z1, top + 1 - G0, G0 - .1) : boxCol(x0, z0, x1, z1, force?.bare ? top - .1 : top + 1); if (force?.bare) return;
    // بام
    const rw = a1 - a0, rd = b1 - b0; if (ty !== 'metal') { const hx = a0 + rw * R.range(.3, .5), hz = b0 + rd * .5; G('marble', cx, cz).box(hx, Y, hz - 1.6, hx + 3.4, Y + 2.7, hz + 1.6, 0xcfc6b5, 5); for (let k = 0; k < Math.min(5, 1 + rw / 8); k++) { const px = R.range(a0 + 1.6, a1 - 1.6), pz = R.range(b0 + 1.6, b1 - 1.6); if (px > hx - 1.5 && px < hx + 5 && Math.abs(pz - hz) < 3) continue; prop(R.pick(D === 'down' ? ['chiller', 'chiller', 'cooler'] : ['tank', 'cooler', 'cooler', 'dish', 'tank']), px, Y, pz, R.pick([0, 1.57, 3.14])); } } else { prop('vent', cx - 4, Y, cz); prop('vent', cx + 5, Y, cz); }
    // بالکن و کولر گازی
    if (['cream', 'ybrick', 'stone', 'plaster'].includes(ty) && fl > 1 && fl < 14) { const alt = R() < .6; faces(x0, z0, x1, z1, (ax, az, bx, bz, L, dir) => { if (dir !== face && R() < .55) return; const n = Math.max(1, Math.round(L / 3.5)), an = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[dir]; for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const t = (k + .5) / n, X = lerp(ax, bx, t), Z = lerp(az, bz, t), y = G0 + f * FH; if (alt && dir === face && k % 3 === 1 && n > 2) { prop('balcony', X, y + .05, Z, an, 1); const h = hash2(X * 5 + f, Z * 3); if (h < .42) prop('laundry' + (h < .14 ? 0 : h < .28 ? 1 : 2), X, y + .05, Z, an); } else if (hash2(X * 3, Z * 7 + f) < .13) prop('ac', X + (bx - ax) / L * 1.35, y + 1, Z + (bz - az) / L * 1.35, an); } }); }
  }
  // در واقعی خانه‌ها: دو پله، پادری، آیفون و پلاک. پیک و بقیه‌ی شغل‌ها همین‌جا تحویل می‌دهند
  W.doors = []; function doorway(x, z, X, Z, U, V, bo, cx, cz) {
    const no = 1 + W.doors.length % 128, P = (a, y, d) => [x + U * a + X * d, y, z + V * a + Z * d], S = (w, y0, y1, d, d0, m, c) => { const a = P(-w, 0, d0), b = P(w, 0, d); G(m, cx, cz).box(Math.min(a[0], b[0]), y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1, Math.max(a[2], b[2]), c, 1.4); };
    S(1.12, CURB, CURB + .2, .86, 0, 'marble', 0xd8d2c6); S(1.0, CURB + .2, CURB + .4, .52, 0, 'marble', 0xe6e0d4); S(.5, CURB + .4, CURB + .412, .47, .06, 'paint', 0x4a3527); const a = P(-1.12, 0, 0), b = P(1.12, 0, .86); boxCol(Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2]), .4, CURB);
    const e = bo - .07, f = bo + .07, y = CURB + 1.36; G('prop', cx, cz).quad(P(e, y, .035), P(f, y, .035), P(f, y + .23, .035), P(e, y + .23, .035), undefined, 0xc9cdd0).quad(P(e, y, 0), P(e, y, .035), P(e, y + .23, .035), P(e, y + .23, 0), undefined, 0x8f9497).quad(P(f, y, .035), P(f, y, 0), P(f, y + .23, 0), P(f, y + .23, .035), undefined, 0x8f9497).quad(P(e, y + .23, .035), P(f, y + .23, .035), P(f, y + .23, 0), P(e, y + .23, 0), undefined, 0xdadddf).quad(P(e + .02, y + .13, .037), P(f - .02, y + .13, .037), P(f - .02, y + .21, .037), P(e + .02, y + .21, .037), undefined, 0x15181b).quad(P(bo - .018, y + .04, .039), P(bo + .018, y + .04, .039), P(bo + .018, y + .076, .039), P(bo - .018, y + .076, .039), undefined, 0xf2f4f4);
    const u = (no - 1) % 8 / 8, v = 1 - ((no - 1 >> 3) + 1) / 16; G('plaque', cx, cz).quad(P(bo - .17, y + .3, .02), P(bo + .17, y + .3, .02), P(bo + .17, y + .51, .02), P(bo - .17, y + .51, .02), [u, v, u + .125, v + .0625]);
    W.doors.push({ x, z, nx: X, nz: Z, no, bell: P(bo, y + .058, .045), at: P(bo, 0, .6), put: P(0, CURB + .412, .3), stand: P(0, 0, 1.24) });
  }
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; const D = () => { for (let i = 0; i < 128; i++) { const X = i % 8 * 128, Y = (i >> 3) * 64; x.fillStyle = '#e9edf0'; x.fillRect(X, Y, 128, 64); x.fillStyle = '#12408c'; x.fillRect(X + 4, Y + 4, 120, 56); x.strokeStyle = '#e9edf0'; x.lineWidth = 2; x.strokeRect(X + 9, Y + 9, 110, 46); x.fillStyle = '#fff'; x.font = '800 40px Vazirmatn, sans-serif'; x.fillText(String(i + 1), X + 64, Y + 36); } }; D(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; document.fonts?.load('800 40px Vazirmatn', '1').then(() => { D(); t.needsUpdate = true; }).catch(() => {}); M.plaque = new T.MeshStandardMaterial({ map: t, roughness: .35 }); }
  const poi = (id, name, x, z, icon, o = {}) => W.pois[id] = { id, name, x, z, icon, ...o };
  function sign(text, x, y, z, a, w, h, bg, fg, border) { if (dry) return; const m = new T.MeshStandardMaterial({ map: signTexture(text, bg, fg, 512, Math.max(32, Math.round(512 * h / w)), border), roughness: .4 }); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .15; const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = a; scene.add(o); W.chunks.push(o); o.userData.far = 220; (W.signs ||= []).push(m); G('prop', x, z).rbox(x - Math.sin(a) * .1, y - h / 2 - .08, z - Math.cos(a) * .1, w + .16, h + .16, .14, a, 0x2b2d30); return o; }

  // ───── مکان‌های ویژه ─────
  function flat(m, x0, z0, x1, z1, s) { G(m, (x0 + x1) / 2, (z0 + z1) / 2).flat(x0, z0, x1, z1, CURB + .02, s); }
  function dealer(x0, z0, x1, z1) {
    const a = z0 + 3, b = z0 + 27, cx = (x0 + x1) / 2, cz = (a + b) / 2, X0 = x0 + 10, X1 = x1 - 10, F = .4, gap = 6, g = G('prop', cx, a), night = 0x191c22; G('polished', cx, cz).box(X0, CURB, a, X1, F, b, 0x8f939a, 4); g.box(X0 - 1, 6.2, a - .6, X1 + 1, 7.6, b + 2.6, night, 1, true).box(X0 - 1.02, 6.2, b + 2.58, X1 + 1.02, 6.32, b + 2.66, 0xd9a441);
    G('wWalnut', cx, a).box(X0, F, a, X1, 6.2, a + .4, 0xffffff, 2.6); for (let x = X0 + .4; x < X1; x += .34) if (Math.abs(x - cx) > 8) G('wWalnut', cx, a).box(x, F, a + .4, x + .12, 6.2, a + .5, 0xd8c8b8, 2.6, true); G('marble', cx, a).box(cx - 8, F, a + .4, cx + 8, 6.2, a + .56, 0x3a3d45, 4);
    const lp = G('lampPanel', cx, cz); for (let x = X0 + 5; x < X1 - 3; x += 8) for (const z of [a + 5, a + 12, a + 19]) lp.box(x - 2.2, 6.12, z - .14, x + 2.2, 6.19, z + .14, 0xfff6e6, 1, true).box(x - .14, 6.12, z - 2.2, x + .14, 6.19, z + 2.2, 0xfff6e6, 1, true); G('neon', cx, b).box(X0 - 1, 6.05, b + 2.5, X1 + 1, 6.12, b + 2.6, 0xffb648);
    M.showGlass = new T.MeshPhysicalMaterial({ color: 0x9fc0cc, transparent: true, opacity: .13, roughness: .03, metalness: .2, depthWrite: false, side: T.DoubleSide }); for (const [w, x, z, r] of [[cx - gap - X0, (X0 + cx - gap) / 2, b, 0], [X1 - cx - gap, (X1 + cx + gap) / 2, b, 0], [b - a, X0, cz, Math.PI / 2], [b - a, X1, cz, Math.PI / 2]]) { const o = new T.Mesh(new T.PlaneGeometry(w, 5.8), M.showGlass); o.position.set(x, 3.3, z); o.rotation.y = r; scene.add(o); }
    for (let k = 0; k <= 12; k++) { const x = lerp(X0, X1, k / 12); if (Math.abs(x - cx) < gap - .5) continue; g.box(x - .06, F, b - .08, x + .06, 6.2, b + .08, night); } for (const s of [-1, 1]) g.box(cx + s * gap - .15, F, b - .2, cx + s * gap + .15, 6.2, b + .2, night);
    boxCol(X0, a, X1, a + .6, 7); boxCol(X0 - .15, a, X0 + .15, b, 7); boxCol(X1 - .15, a, X1 + .15, b, 7); boxCol(X0, b - .15, cx - gap, b + .15, 7); boxCol(cx + gap, b - .15, X1, b + .15, 7); sign('Namayeshgah Khodro Paytakht', cx, 6.95, b + 2.7, 0, 22, 1.15, '#14171d', '#ffcf7a'); sign('Paytakht', cx, 3.9, a + .7, 0, 7, 1.7, '#24272e', '#ffcf7a'); flat('asphalt', x0, b + 2, x1, z1, 9); G('paver', cx, b + 1).flat(X0 - 1, b, X1 + 1, b + 2.4, CURB + .03, 3);
    for (const s of [-1, 1]) { prop('counter', cx + s * 1.75, F, a + 3.2, 0); prop('plant', cx + s * 7, F, a + 1.4, 0); prop('armchair', cx + s * 5.4, F, a + 5.5, -s * 1.2); prop('armchair', cx + s * 5.4, F, a + 7.2, -s * 1.9); } boxCol(cx - 3.5, a + 2.7, cx + 3.5, a + 3.7, 1.5); (W.halls ||= []).push([X0, a, X1, b, 'Namayeshgah', 1]);
    W.pad = [X0, a, X1, b, F]; W.show = []; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) W.show.push([cx + s * (12.5 + k * 11.5), k % 2 ? a + 9 : a + 14.5, s * -.55]); W.dealerOut = [x0 + 18, z1 - 6]; poi('dealer', 'Namayeshgah Khodro', cx, a + 5.6, '🚗', { label: 'Entekhab-e mashin', svc: 'dealer' }); for (let k = 0; k < 4; k++) W.parked.push([x1 - 12 - k * 4.5, z1 - 7, 0, 'mid']);
  }
  let gasN = 0;
  function gas(x0, z0, x1, z1) {
    flat('asphalt', x0, z0, x1, z1, 9); const cx = (x0 + x1) / 2, cz = z0 + (z1 - z0) * .56, g = G('prop', cx, cz); g.box(cx - 15, 5.2, cz - 8, cx + 15, 6.3, cz + 8, 0xf5f5f0, 1, true); g.box(cx - 15.05, 5.5, cz - 8.05, cx + 15.05, 6, cz + 8.05, 0x0e7a4a); G('neon', cx, cz).box(cx - 13, 5.12, cz - 2, cx + 13, 5.18, cz + 2, 0xfff6e0, 1, true);
    for (const x of [-10, 0, 10]) { g.box(cx + x - .3, 0, cz - .3, cx + x + .3, 5.2, cz + .3, 0xc9ccd0); g.box(cx + x - 1, CURB, cz - 2.6, cx + x + 1, .4, cz + 2.6, 0xd9b52c); for (const s of [-1.7, 1.7]) { g.box(cx + x - .45, .4, cz + s - .35, cx + x + .45, 2.1, cz + s + .35, 0xe9e9e4); g.box(cx + x - .46, 1.4, cz + s - .3, cx + x + .46, 1.85, cz + s + .3, 0x20262a); } boxCol(cx + x - .7, cz - 2.2, cx + x + .7, cz + 2.2, 2); }
    bld(cx - 10, z0, cx + 10, z0 + 9, 'mid', 's', STY.mid, { fl: 0, t: 'concrete' }); sign('Pomp Benzin', cx, 5.75, cz + 8.1, 0, 7, .95, '#0e7a4a', '#ffffff'); const n = gasN++; poi('gas' + n, 'Pomp Benzin', cx + 5, cz + 2, '⛽', { label: 'Benzin', svc: 'fuel', car: 1 });
  }
  function pitch(x0, z0, x1, z1) {
    if (W._pitch) return; W._pitch = 1; lots(x0, z0, x1, z0 + 34, 'ghetto', true); const a = z0 + 42, g = G('mark', x0, a); G('paint', x0, a).flat(x0 + 2, a, x1 - 2, z1 - 2, CURB + .03, 1, 0xb08a5a); const c = 0xf2ead8, y = CURB + .035, L = (p, q, r, s) => G('mark', x0, a).flat(p, q, r, s, y, 1, c); L(x0 + 6, a + 3, x1 - 6, a + 3.2); L(x0 + 6, z1 - 5.2, x1 - 6, z1 - 5); L(x0 + 6, a + 3, x0 + 6.2, z1 - 5); L(x1 - 6.2, a + 3, x1 - 6, z1 - 5); L((x0 + x1) / 2 - .1, a + 3, (x0 + x1) / 2 + .1, z1 - 5);
    const cz = (a + z1) / 2 - 1; for (const x of [x0 + 6, x1 - 6]) { const h = G('prop', x, cz); for (const q of [-3.6, 3.6]) cirCol(x, cz + q, .1, 2.6); h.tube(x, 0, cz - 3.6, x, 2.5, cz - 3.6, .07, .07, 6, 0xffffff).tube(x, 0, cz + 3.6, x, 2.5, cz + 3.6, .07, .07, 6, 0xffffff).tube(x, 2.5, cz - 3.6, x, 2.5, cz + 3.6, .07, .07, 6, 0xffffff); } W.pitch = [(x0 + x1) / 2, cz];
  }
  function park(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, disc = (r, y, m, s = 4) => { const g = G(m, cx, cz), N = 56; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; g.quad([cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx, y, cz], [0, 0, 1, 1]); const q = g.u.length - 8; [[0, 0], [Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)], [0, 0]].forEach((p, k) => { g.u[q + k * 2] = p[0] * r / s; g.u[q + k * 2 + 1] = p[1] * r / s; }); } };
    const p = (a, b, c, d) => G('paver', (a + c) / 2, (b + d) / 2).flat(a, b, c, d, CURB + .03, 3); p(cx - 5, z0, cx + 5, z1); p(x0, cz - 5, x1, cz + 5); disc(46, CURB + .04, 'paver');
    // برج میدان: بنای مرمری هشت‌پر با گنبد فیروزه‌ای
    const pr = []; for (let k = 0; k <= 34; k++) { const t = k / 34, y = t * 54; pr.push([4.6 + 12.5 * Math.pow(1 - t, 3.4) + 4.4 * Math.pow(t, 5), y + .5]); }
    const tower = new Geo().lathe(pr, 96, 0xffffff, true, (a, y) => { const t = y / 54, k = Math.pow(Math.abs(Math.cos(a * 4)), .55); return lerp(1, .56 + .5 * k, 1 - t * .55); }, 14); G('marble', cx, cz).add(tower, new T.Matrix4().setPosition(cx, CURB, cz));
    const tq = 0x1aa6a0; G('prop', cx, cz).add(new Geo().lathe([[9.4, 0, 0xf4eee0], [9.6, 1.2, 0xf4eee0], [8.4, 1.3, tq], [8.4, 3.4, tq], [7.6, 3.5, 0xf4eee0], [6.4, 4, tq], [6.9, 6, tq], [6.2, 8.6, tq], [4, 11, tq], [1.4, 13, tq], [.25, 14.4, 0xd9b04a], [.12, 18, 0xd9b04a]], 48, tq), new T.Matrix4().setPosition(cx, 54.4, cz)); G('neon', cx, cz).add(new Geo().lathe([[8.55, 0], [8.55, .35]], 48, 0x7ff5ea), new T.Matrix4().setPosition(cx, 56.6, cz));
    cirCol(cx, cz, 17, 5); cirCol(cx, cz, 13.5, 60); W.monument = [cx, cz];
    // حوض
    const ring = (r0, r1, y0, y1, c) => G('marble', cx, cz).add(new Geo().lathe([[r0, y0], [r0, y1], [r1, y1], [r1, y0]].reverse(), 64, c, false, null, 20), new T.Matrix4().setPosition(cx, CURB, cz)); ring(33, 34, 0, .55, 0xffffff); ring(23, 24, 0, .55, 0xffffff); const wm = new T.Mesh(new T.RingGeometry(24, 33, 64), M.water); wm.rotation.x = -Math.PI / 2; wm.position.set(cx, .5, cz); scene.add(wm); { const u = wm.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 9); }
    W.fountains = []; for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * 6.2832; cirCol(cx + Math.cos(a) * 28.5, cz + Math.sin(a) * 28.5, 5.6, 1); W.fountains.push([cx + Math.cos(a) * 28.5, .5, cz + Math.sin(a) * 28.5]); }
    for (let k = 0; k < 230; k++) { const x = R.range(x0 + 5, x1 - 5), z = R.range(z0 + 5, z1 - 5), d = dist(x, z, cx, cz); if (d < 52 || Math.abs(x - cx) < 9 || Math.abs(z - cz) < 9 || solidAt(x, z, 3)) continue; const s = R.range(.9, 1.55), t = R(); if (t < .2) tree('F', x, CURB, z, s); else if (t < .32) tree('Y', x, CURB, z, s); else tree(t < .62 ? 'A' : t < .84 ? 'B' : 'C', x, CURB, z, s * .95); cirCol(x, z, .3); }
    for (let k = 0; k < 1100; k++) { const x = R.range(x0 + 1, x1 - 1), z = R.range(z0 + 1, z1 - 1); if (dist(x, z, cx, cz) < 47 || Math.abs(x - cx) < 5.6 || Math.abs(z - cz) < 5.6) continue; prop('tuft', x, CURB, z, R() * 7, R.range(.7, 1.4)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832 + .13; prop('bench', cx + Math.cos(a) * 42, CURB, cz + Math.sin(a) * 42, -a - Math.PI / 2); const b = a + .26; const lx = cx + Math.cos(b) * 44, lz = cz + Math.sin(b) * 44; prop('lamp', lx, CURB, lz, -b - Math.PI / 2); W.lampPos.push([lx, 7, lz]); cirCol(lx, lz, .14); prop('pool', lx, CURB + .06, lz); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832 + .22, px = cx + Math.cos(a) * 49, pz = cz + Math.sin(a) * 49; if (Math.abs(px - cx) < 9 || Math.abs(pz - cz) < 9) continue; lit(px, CURB, pz, 1.05); cirCol(px, pz, .25); }
    PL.billboard(cx + 13, z1 - 3, 0, 'Pizza Atishpare, dagh dam-e dar', '#f2b81c', '#17181a'); PL.billboard(x0 + 3, cz + 14, -Math.PI / 2, 'Bank Negin, har 5 daghighe 1% sood', '#0a3f94', '#ffffff'); PL.billboard(x1 - 3, cz - 14, Math.PI / 2, 'Taxi Negin, estekhdam fori', '#e0861c', '#17181a');
    for (const [dx, dz] of [[-60, -60], [62, 58], [-64, 62], [60, -62]]) { const bx = cx + dx, bz = cz + dz; G('paint', bx, bz).flat(bx - 7, bz - 3, bx + 7, bz + 3, CURB + .035, 1, 0x6b4a32); for (let k = 0; k < 70; k++) prop('flower', bx + R.range(-6.6, 6.6), CURB, bz + R.range(-2.7, 2.7), R() * 7, R.range(.7, 1.2), R.pick([0xd8344a, 0xf2c531, 0xf3f0ea, 0xb44bb0])); }
  }
  function bazaar(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = { ...STY.mid, fl: [1, 2], shop: 1, t: ['cream', 'ybrick'], lot: [16, 22], depth: 18 }; const dep = 18; let x = x0; while (x < x1 - 6) { const w = Math.min(22, x1 - x); if (Math.abs(x + w / 2 - cx) > 14) { bld(x, z0, x + w, z0 + dep, 'mid', 'n', s); bld(x, z1 - dep, x + w, z1, 'mid', 's', s); } x += w; } let z = z0 + dep + 6; while (z < z1 - dep - 10) { const w = Math.min(20, z1 - dep - 6 - z); if (Math.abs(z + w / 2 - cz) > 12) { bld(x0, z, x0 + dep, z + w, 'mid', 'w', s); bld(x1 - dep, z, x1, z + w, 'mid', 'e', s); } z += w; }
    G('paver', cx, cz).flat(x0 + dep, z0 + dep, x1 - dep, z1 - dep, CURB + .03, 3); G('paver', cx, cz).flat(cx - 11, z0, cx + 11, z1, CURB + .034, 3);
    // سردر و تیمچه‌ی گنبددار
    const g = G('cream', cx, cz), p = G('prop', cx, cz), tq = 0x1c9d9a, hall = (a, b, c, d, h) => { G('marble', cx, cz).box(a, CURB, b, c, h, d, 0xe9cf9f, 4); boxCol(a, b, c, d, h); };
    hall(cx - 17, cz - 17, cx + 17, cz + 17, 9); p.add(new Geo().lathe([[11, 0, 0xe9cf9f], [11, 3.4, 0xe9cf9f], [11.3, 3.5, 0xf6efe0], [11.3, 4.2, 0xf6efe0], [10.6, 4.3, tq], [11.4, 7, tq], [10.6, 10.5, tq], [8, 14, tq], [4, 17, tq], [.9, 18.6, tq], [.2, 19.4, 0xd9b04a], [.1, 22.6, 0xd9b04a]], 48, tq), new T.Matrix4().setPosition(cx, 9, cz));
    for (const [dx, dz, a] of [[0, 17.2, 0], [17.2, 0, Math.PI / 2], [0, -17.2, Math.PI], [-17.2, 0, -Math.PI / 2]]) { const iw = new Geo(); iw.box(-5.6, 0, -.4, 5.6, 11.6, .6, 0x17807f, 1, true).box(-5, .2, .6, 5, 11, .72, 0xe8d3a4); const N = 12, arch = k => { const t = k / N * 2 - 1; return [t * 3.6, 5.6 + 3.6 * Math.pow(1 - Math.abs(t), .55)]; }; for (let k = 0; k < N; k++) { const [a0, b0] = arch(k), [a1, b1] = arch(k + 1); iw.quad([a0, .2, .74], [a1, .2, .74], [a1, b1, .74], [a0, b0, .74], undefined, 0x2a211a); iw.quad([a0, b0, .78], [a1, b1, .78], [a1 * 1.08, b1 + .45, .78], [a0 * 1.08, b0 + .45, .78], undefined, 0x1fb0aa); } for (let k = 0; k < 9; k++) for (const sx of [-4.5, 4.5]) iw.box(sx - .3, 1 + k * 1.1, .72, sx + .3, 1.7 + k * 1.1, .78, k % 2 ? 0x1c5fa0 : 0x1fb0aa); p.add(iw, new T.Matrix4().makeRotationY(a).setPosition(cx + dx, CURB, cz + dz)); { const ex = dx ? .8 : 5.6, ez = dz ? .8 : 5.6; boxCol(cx + dx - ex, cz + dz - ez, cx + dx + ex, cz + dz + ez, 11); } }
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.2832, r = 30, X = cx + Math.cos(a) * r, Z = cz + Math.sin(a) * r * 1.6; if (!solidAt(X, Z, 2.2)) { prop('stall', X, CURB, Z, -a - Math.PI / 2); boxCol(X - 1.2, Z - 1.2, X + 1.2, Z + 1.2, 2.4); } }
    poi('food', 'Kababi Haj Reza', cx - 30, z0 - 2.5, '', { label: 'Ghaza o Nooshidani', svc: 'food' });
  }
  const CC = [0xb5402c, 0x2b5f8f, 0x3d7a55, 0xd08a2a, 0x8b9194, 0x6c3a30, 0xe0dccf];
  function port(x0, z0, x1, z1) {
    flat('asphalt', x0, z0, x1, z1, 9); const q = G('walk', 750, 800); q.box(PORT.x0, -4, z1 + 4, PORT.x1, CURB, PORT.z1, 0xb9b6ae, 4);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = x0 + 34 + c * 25, z = z0 + 34 + r * 34; if (r === 2 && c > 3 && c < 6) continue; const n = R.int(1, 4); for (let k = 0; k < n; k++) for (const s of [0, 1]) prop('container', x, CURB + k * 2.6, z + s * 2.7, R() < .05 ? .06 : 0, 1, R.pick(CC)); boxCol(x - 6.1, z - 1.3, x + 6.1, z + 4, n * 2.6); }
    for (const x of [670, 760, 850]) { crane(x, 828); } ship(750, 868);
    bld(x0 + 2, z0 + 2, x0 + 50, z0 + 24, 'indus', 'n', STY.indus, { fl: 3, t: 'metal' }); bld(x1 - 60, z0 + 2, x1 - 4, z0 + 24, 'indus', 'n', STY.indus, { fl: 3, t: 'metal' });
    W.job.port = [x0 + 34 + 4 * 25 + 8, z0 + 103]; poi('truck', 'Barbari Bandar', x0 + 34 + 4 * 25 - 4, z0 + 96, '', { svc: 'job:truck', label: 'Shoghl: Ranande Bari' });
  }
  function crane(x, z) { const g = G('prop', x, z), c = 0xd8572a, L = (a, b, d, e, f, h, r = .45) => g.tube(x + a, b, z + d, x + e, f, z + h, r, r, 6, c); for (const s of [-7, 7]) { L(s, 0, -8, s, 30, -8, .6); L(s, 0, 8, s, 30, 8, .6); L(s, 12, -8, s, 12, 8); L(s, 30, -8, s, 30, 8); L(s, 12, -8, s, 30, 8, .25); cirCol(x + s, z - 8, .8, 30); cirCol(x + s, z + 8, .8, 30); } L(-7, 30, -8, 7, 30, -8); L(-7, 30, 8, 7, 30, 8); L(-3, 31, -24, -3, 31, 48, .5); L(3, 31, -24, 3, 31, 48, .5); L(0, 44, 2, 0, 31, 46, .2); L(0, 44, 2, 0, 31, -22, .2); L(-7, 30, 0, 0, 44, 2, .4); L(7, 30, 0, 0, 44, 2, .4); g.box(x - 2, 27, z + 22, x + 2, 30, z + 26, 0xf0efe9, 1, true); g.tube(x, 28, z + 32, x, 13, z + 32, .06, .06, 4, 0x222222); g.box(x - 6, 12.6, z + 30.8, x + 6, 13, z + 33.2, 0xe0b020); }
  function ship(x, z) { const g = G('prop', x, z), h = new Geo(), st = 26, sec = t => { const w = 11 * Math.pow(1 - Math.pow(Math.max(0, t * 2 - 1.25) / .75, 2), .5) || 0; return Math.max(.05, w) * smooth(0, .06, t + .03); }; for (let k = 0; k < st; k++) { const a = k / st, b = (k + 1) / st, xa = (a - .5) * 170, xb = (b - .5) * 170, wa = sec(a), wb = sec(b), up = t => 9 + Math.pow(Math.max(0, t - .75) * 4, 2) * 3.4; for (const s of [-1, 1]) { const q = (y0a, y1a, y0b, y1b, k0, k1, c) => { const A = [xa, y0a, s * wa * k0], B = [xb, y0b, s * wb * k0], C = [xb, y1b, s * wb * k1], D = [xa, y1a, s * wa * k1]; s > 0 ? h.quad(A, B, C, D, undefined, c) : h.quad(B, A, D, C, undefined, c); }; q(-3, 1, -3, 1, .8, .92, 0x8c2f22); q(1, up(a), 1, up(b), .92, 1, 0x20394f); } h.quad([xa, up(a) - .8, wa], [xb, up(b) - .8, wb], [xb, up(b) - .8, -wb], [xa, up(a) - .8, -wa], undefined, 0x6d5a4a); } h.box(-78, 8, -8, -62, 26, 8, 0xeeeae0).box(-80, 22, -10.5, -64, 25, 10.5, 0xf5f3ec).box(-61.9, 22.6, -8, -61.8, 24.4, 8, 0x1b252c).box(-76, 26, -2, -70, 33, 2, 0xc23b2b); g.add(h, new T.Matrix4().setPosition(x, SEA + .4, z)); for (let a = 0; a < 8; a++) for (let b = -3; b <= 3; b++) { const n = R.int(1, 4); for (let k = 0; k < n; k++) prop('container', x - 50 + a * 13, 7.6 + k * 2.6, z + b * 2.7, 0, 1, R.pick(CC)); } }

  function buildOutside() {
    // برج مخابرات در بالاشهر
    const tx = -170, tz = -770, ty = terrain(tx, tz) - 2, pr = [[13, 0], [9, 10], [6.2, 40], [5, 100], [4.4, 158]], pod = [[4.4, 156, 0xd9d4c9], [10, 163, 0xd9d4c9], [15, 168, 0x46555e], [16, 173, 0x46555e], [16, 174, 0xe8e4da], [13.5, 175, 0xe8e4da], [13, 183, 0x46555e], [9, 184, 0xe8e4da], [8, 192, 0xe8e4da], [3, 193, 0xe8e4da], [2.2, 215, 0xc33a2c], [1.5, 216, 0xf0eee8], [1.2, 238, 0xf0eee8], [.5, 239, 0xc33a2c], [.25, 262, 0xc33a2c]];
    G('prop', tx, tz).add(new Geo().lathe(pr, 24, 0xcac3b4).lathe(pod, 32, 0xffffff), new T.Matrix4().setPosition(tx, ty, tz)); G('neon', tx, tz).add(new Geo().lathe([[16.1, 170], [16.1, 172]], 32, 0xffe2a8).lathe([[13.2, 178], [13.2, 181]], 32, 0x9fe8ff), new T.Matrix4().setPosition(tx, ty, tz)); cirCol(tx, tz, 13.2, 200);
    // درختان تپه‌ها
    for (let k = 0; k < 3300; k++) { const x = R.range(-1500, 1950), z = R.range(-1500, 700); if (inCity(x, z) || x > -915 && x < 1405 && z > -716) continue; const f = fbm(x * .006 + 3, z * .006, 3), h = terrain(x, z), hunt = dist(x, z, 540, -1090) < 260; if (h > 210 || f < (hunt ? .3 : x < -930 ? .62 : .47) || trails.some(t => t.P.some((p, i) => dist(x, z, p[0], p[2]) < (i === t.P.length - 1 ? t.end * .8 : 11)))) continue; const s = R.range(.9, 1.7); tree(R() < .8 ? 'F' : 'B', x, h - .2, z, s); cirCol(x, z, .3); }
    for (let k = 0; k < 800; k++) { const x = R.range(-1500, 1950), z = R.range(-1500, 600); if (x > -925 && x < 1415 && z > -725 || trails.some(t => t.P.some(p => dist(x, z, p[0], p[2]) < 9))) continue; const s = R.range(.5, 2.6), a = R() * 7; prop('rock', x, terrain(x, z) - .2 * s, z, a, s); if (s > 1.2) cirCol(x, z, s * .8, s); }
    // معدن
    const [mx, , mz] = trails[1].P.at(-1); W.mine = []; for (let k = 0; k < 14; k++) { const a = 1.7 + k * .22, r = 46 + (k % 3) * 9, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, y = terrain(x, z); W.mine.push([x, y, z]); prop('ore', x, y - .3, z, a * 3, 1.6 + (k % 3) * .3); cirCol(x, z, 1.7, 3); }
    poi('mine', 'Madan Sang', mx + 14, mz + 8, '⛏', { label: 'Shoghl: Madanchi', svc: 'job:mine' }); bld(mx + 26, mz - 40, mx + 44, mz - 28, 'indus', 's', STY.indus, { fl: 0, t: 'metal' });
    const [hx, , hz] = trails[2].P.at(-1); W.hunt = [hx, hz]; G('prop', hx, hz).add(cabin(), new T.Matrix4().makeRotationY(.4).setPosition(hx - 22, terrain(hx - 22, hz + 42), hz + 42)); boxCol(hx - 27, hz + 38, hx - 17, hz + 46, 5, terrain(hx - 22, hz + 42));
    const [bx, by, bz] = trails[0].P.at(-1); W.view = [bx, by, bz]; for (let k = -4; k <= 4; k++) { const x = bx + k * 5, z = bz + 22; prop('bench', x, terrain(x, z), z, 0); }
    // ساحل
    for (let k = 0; k < 150; k++) { const x = R.range(-880, 560), z = R.range(768, 800); prop('umbrella', x, terrain(x, z), z, R() * 7, 1, R.pick([0xd8402f, 0x1c8f8a, 0xf0c22e, 0xf2efe6, 0x2f5f9e])); }
    for (let k = 0; k < 90; k++) { const x = R.range(-890, 570), z = R.range(757, 764), s = R.range(.8, 1.15); prop('palmT', x, terrain(x, z), z, R() * 7, s); prop('palmL', x, terrain(x, z), z, R() * 7, s); cirCol(x, z, .25); }
    const g = G('prop', -160, 790); g.box(-164, -4, 752, -156, .35, 905, 0x8a6a48, 2); W.pier = [-160, 900]; for (let z = 760; z < 905; z += 9) for (const x of [-163.6, -156.4]) { g.tube(x, -6, z, x, 1.4, z, .16, .14, 6, 0x5e4630); } g.box(-163.8, 1.1, 752, -163.6, 1.3, 905, 0x6d5236).box(-156.4, 1.1, 752, -156.2, 1.3, 905, 0x6d5236); boxCol(-163.85, 757, -163.4, 905, 1.35); boxCol(-156.6, 757, -156.15, 905, 1.35);
    // تابلوی بزرگراه و بیلبورد
    for (const [x, z, a, t, c] of [[-220, -10, 0, 'Markaz-e Shahr  ◄  ►  Shahrara', '#0b6a3f'], [160, -110, Math.PI, 'Bala Shahr     Koohestan', '#0b6a3f'], [600, 270, 0, 'Bazar     Bandar', '#0b4f9a'], [-600, 280, 0, 'Payin Shahr     Sahel', '#0b6a3f'], [-600, -470, Math.PI, 'Bam-e Shahr', '#0b4f9a']]) { gantry(x, z, a, t, c); }
    const ads = [['Chai Debsh, hal-e khosh', '#a5231c', '#ffe9b8'], ['Lastik Pahn, becharkh ta tahe jadde', '#f0b81c', '#17181a'], ['Piko 57, hanooz roshan mishe', '#e8e0cf', '#8a2a1a'], ['Doogh Chah-Chah', '#0f7a78', '#ffffff'], ['Vam-e fori ba 3 zamen', '#20304d', '#f7d25a']]; let q = 0; for (const [x, z, a] of [[-200, 82, .5], [180, -285, -.4], [620, 90, .5], [-580, -165, .3], [320, 345, .2], [-80, 625, 0], [60, -430, 2.8]]) { const [t, b, f] = ads[q++ % 5], gg = G('prop', x, z); if (solidAt(x, z, 1)) { gg.tube(x, 4, z, x, 9, z, .3, .3, 8, 0x55595c); } else { gg.tube(x, 0, z, x, 9, z, .35, .3, 8, 0x55595c); cirCol(x, z, .4); } sign(t, x, 12, z, a, 13, 5.4, b, f); sign(t, x - Math.sin(a) * .5, 12, z - Math.cos(a) * .5, a + Math.PI, 13, 5.4, b, f); }
  }
  function gantry(x, z, a, t, c) { const g = G('prop', x, z), w = 12.4; for (const s of [-w, w]) { g.tube(x + s, 0, z, x + s, 7.6, z, .2, .18, 8, 0x8d9499); cirCol(x + s, z, .3); } g.tube(x - w, 7.2, z, x + w, 7.2, z, .16, .16, 6, 0x8d9499).tube(x - w, 6.4, z, x + w, 6.4, z, .12, .12, 6, 0x8d9499); sign(t, x, 7, z + Math.cos(a) * .4, a, 11, 2.3, c, '#ffffff', 1); }
  function cabin() { const g = new Geo(), c = 0x7a5534; for (let k = 0; k < 9; k++) g.box(-4, k * .32, -3, 4, k * .32 + .3, 3, k % 2 ? c : 0x6d4a2c); g.quad([-4.6, 2.7, 3.7], [4.6, 2.7, 3.7], [4.6, 5, 0], [-4.6, 5, 0], undefined, 0x5b2f22).quad([4.6, 2.7, -3.7], [-4.6, 2.7, -3.7], [-4.6, 5, 0], [4.6, 5, 0], undefined, 0x5b2f22); g.quad([4, 2.8, 3], [4, 2.8, -3], [4, 4.8, 0], [4, 4.8, 0], undefined, c).quad([-4, 2.8, -3], [-4, 2.8, 3], [-4, 4.8, 0], [-4, 4.8, 0], undefined, c).box(-.6, 0, 3, .6, 2.1, 3.06, 0x3a281a).box(1.6, 1, 3, 3, 2, 3.06, 0xf0c878); return g; }

  function buildPOIs() {
    const side = (i, j, s, t = .5) => { const x0 = XS[i] + hwX(i), x1 = XS[i + 1] - hwX(i + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j + 1] - hwZ(j + 1); return s === 's' ? [lerp(x0, x1, t), z1 - 2.6] : s === 'n' ? [lerp(x0, x1, t), z0 + 2.6] : s === 'e' ? [x1 - 2.6, lerp(z0, z1, t)] : [x0 + 2.6, lerp(z0, z1, t)]; };
    buildFarm(); buildStops();
  }

  function buildFarm() {
    const [fx, , fz] = trails[3].P.at(-1), at = (x, z) => [x, terrain(x, z), z]; W.job.crops = []; for (let r = 0; r < 9; r++) for (let k = 0; k < 44; k++) { const x = fx - 12 + k * 1.5, z = fz - 34 + r * 4.4; prop('crop', x, terrain(x, z) - .03, z, k * 2.3 + r, R.range(.85, 1.3)); if (r % 2 === 1 && k % 11 === 5) W.job.crops.push([x, z + 1.6]); }
    const b = [fx - 34, fz + 22], y = terrain(...b); G('prop', ...b).add(cabin(), new T.Matrix4().makeScale(1.7, 1.7, 1.7).setPosition(b[0], y - .1, b[1])); boxCol(b[0] - 6.8, b[1] - 5.1, b[0] + 6.8, b[1] + 5.1, 8, y); W.job.barn = [b[0] + 10, b[1] + 2]; for (let k = 0; k < 4; k++) prop('boxes', b[0] + 8 + k * 1.5, terrain(b[0] + 8 + k * 1.5, b[1] - 3), b[1] - 3, .1 * k);
    poi('farm', 'Mazrae Shargh', b[0] + 2, b[1] + 7.5, '', { svc: 'job:farm', label: 'Shoghl: Keshavarz' }); W.job.pier = [W.pier[0], 902]; poi('fish', 'Eskele Mahigiri', W.pier[0], 890, '', { svc: 'job:fish', label: 'Shoghl: Mahigir' });
    for (let k = 0; k < 70; k++) { const x = R.range(920, 1380), z = R.range(768, 800); prop('umbrella', x, terrain(x, z), z, R() * 7, 1, R.pick([0xd8402f, 0x1c8f8a, 0xf0c22e, 0x2f5f9e])); } for (let k = 0; k < 40; k++) { const x = R.range(925, 1385), z = R.range(757, 764); prop('palmT', x, terrain(x, z), z, 0, 1); prop('palmL', x, terrain(x, z), z, 0, 1); cirCol(x, z, .25); }
  }
  // نقطه‌ی کنار خیابان: جای توقف ماشین و جای ایستادن در پیاده‌رو
  function curb(ax, az, bx, bz, hw, t) { const L = dist(ax, az, bx, bz), dx = (bx - ax) / L, dz = (bz - az) / L, x = ax + dx * L * t, z = az + dz * L * t, o = hw - 2.2, f = hw + 1.9; return { car: [x - dz * o, z + dx * o], foot: [x - dz * f, z + dx * f], a: Math.atan2(dx, dz) }; }
  W.spot = (x, z, min, max) => { for (let k = 0; k < 400; k++) { const n = W.cityNodes[Math.random() * W.cityNodes.length | 0], e = n.e[Math.random() * n.e.length | 0]; if (!e) continue; const b = W.nodes[e[0]]; if (b.trail) continue; const s = curb(n.x, n.z, b.x, b.z, n.x === b.x ? hwX(n.i) : hwZ(n.j), .32 + Math.random() * .36), d = dist(x, z, ...s.car); if (d > min && d < max && !solidAt(...s.foot, .5)) return s; } return W.spot(x, z, 0, 9999); };
  // خانه‌ای برای تحویل: در واقعی، جای ایستادن موتور کنار جدول و مسیر باز
  const stopBy = d => { for (let k = 1.5; k < 34; k += .5) { const x = d.x + d.nx * k, z = d.z + d.nz * k; if (onRoad(x, z)) return [x + d.nx * 1.5, z + d.nz * 1.5]; } return null; };
  W.house = (x, z, min, max) => { const L = W.houses ||= [...W.doors.map(d => ({ ...d, addr: d.no })), ...Object.values(W.homes || {}).filter(D => !D.sky).map(D => ({ x: D.door[0], z: D.door[1], nx: 0, nz: 1, home: D, bell: [D.door[0] + D.dw / 2 + .32, D.by + 1.4, D.door[1] + .16], at: [D.door[0] + D.dw / 2 + .32, 0, D.door[1] + .75], put: [D.door[0], D.by + .01, D.door[1] + .55], stand: [D.door[0], 0, D.door[1] + 1.45] }))]; for (let k = 0; k < 500; k++) { const d = L[Math.random() * L.length | 0], l = dist(x, z, d.x, d.z); if (l < min || l > max || d.bad) continue; d.car ||= stopBy(d); if (!d.car || solidAt(d.at[0], d.at[2], .3) || solidAt(d.stand[0], d.stand[2], .3)) { d.bad = 1; continue; } return d; } return min > 0 ? W.house(x, z, 0, 9999) : null; };
  function buildStops() {
    W.stops = [[8, 9, 7, 9], [6, 9, 5, 9], [4, 8, 4, 7], [4, 7, 4, 6], [4, 5, 5, 5], [6, 5, 7, 5], [8, 6, 8, 7], [8, 8, 8, 9]].map(([a, b, c, d]) => { const s = curb(XS[a], ZS[b], XS[c], ZS[d], a === c ? hwX(a) : hwZ(b), .5), q = s.a - Math.PI / 2, r = a === c ? hwX(a) : hwZ(b), dx = Math.sin(s.a), dz = Math.cos(s.a), x = s.car[0] - dz * 5.1, z = s.car[1] + dx * 5.1; prop('shelter', x, CURB, z, Math.atan2(dz, -dx)); a === c ? boxCol(x - .75, z - 2, x + .75, z + 2, 2.6) : boxCol(x - 2, z - .75, x + 2, z + .75, 2.6); return s; });
    W.parked = W.parked.filter(p => !W.stops.some(s => dist(p[0], p[1], ...s.car) < 20));
  }

  // ───── گراف مسیر ─────
  function buildGraph() {
    const N = W.nodes, id = (i, j) => i * NZ + j; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) N[id(i, j)] = nodeOk(i, j) ? { id: id(i, j), i, j, x: XS[i], z: ZS[j], e: [] } : null;
    const link = (a, b) => { const A = N[a], B = N[b]; if (A && B) { const d = dist(A.x, A.z, B.x, B.z); A.e.push([b, d]); B.e.push([a, d]); } };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ - 1; j++) if (nsSeg(i, j)) link(id(i, j), id(i, j + 1)); for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ; j++) if (ewSeg(i, j)) link(id(i, j), id(i + 1, j));
    W.cityNodes = N.filter(Boolean); W.node = (i, j) => N[id(i, j)];
    for (const t of trails) { let prev = N.findIndex(n => n && dist(n.x, n.z, t.P[0][0], t.P[0][2]) < 5); for (let k = 4; k < t.P.length; k += 4) { N.push({ id: N.length, x: t.P[k][0], z: t.P[k][2], e: [], trail: 1 }); link(prev, N.length - 1); prev = N.length - 1; } }
  }
  const nearest = (x, z) => { let b = null, d = 1e9; for (const n of W.nodes) if (n) { const q = dist(x, z, n.x, n.z); if (q < d) { d = q; b = n; } } return b; };
  W.nearest = nearest; W.hasSignal = n => n.i > 0 && n.i < NX - 1 && n.j > 0 && (XM.has(n.i) || ZM.has(n.j));
  function route(x, z, tx, tz) {
    const s = nearest(x, z), t = nearest(tx, tz), D = new Map([[s.id, 0]]), P = new Map(), open = new Set([s.id]), done = new Set();
    while (open.size) { let c = -1, b = 1e9; for (const o of open) { const n = W.nodes[o], f = D.get(o) + dist(n.x, n.z, t.x, t.z); if (f < b) { b = f; c = o; } } if (c === t.id) break; open.delete(c); done.add(c); for (const [e, w] of W.nodes[c].e) { if (done.has(e)) continue; const d = D.get(c) + w; if (d < (D.get(e) ?? 1e9)) { D.set(e, d); P.set(e, c); open.add(e); } } }
    const r = []; let c = t.id; while (c !== undefined) { r.unshift([W.nodes[c].x, W.nodes[c].z]); c = P.get(c); }
    // حذف برگشت بی‌خود در ابتدا و انتها
    if (r.length > 1 && (r[1][0] - r[0][0]) * (x - r[0][0]) + (r[1][1] - r[0][1]) * (z - r[0][1]) > 0) r.shift(); const n = r.length; if (n > 1 && (r[n - 2][0] - r[n - 1][0]) * (tx - r[n - 1][0]) + (r[n - 2][1] - r[n - 1][1]) * (tz - r[n - 1][1]) > 0) r.pop();
    return r;
  }

  function drawMap(c, S, big = 0) { const RD = big ? '#07080c' : '#14161c'; // نقشه‌ی دوبعدی؛ برد: ۲۸۰۰ متر
    const k = S / 3400, X = x => (x + 1400) * k, Z = z => (z + 1600) * k; c.fillStyle = big ? '#23301f' : '#7d9457'; c.fillRect(0, 0, S, S); const g = c.createLinearGradient(0, 0, 0, Z(-700)); g.addColorStop(0, big ? '#2c2f2e' : '#8b9576'); g.addColorStop(1, big ? '#23301f' : '#7d9457'); c.fillStyle = g; c.fillRect(0, 0, S, Z(-700)); c.fillStyle = big ? '#4b4634' : '#d8cda9'; c.fillRect(0, Z(757), S, S); c.fillStyle = big ? '#0f2230' : '#5f93b4'; c.fillRect(0, Z(812), S, S);
    c.fillStyle = RD; c.fillRect(X(-906), Z(-706), 2302 * k, 1457 * k); c.strokeStyle = RD; c.lineWidth = 12 * k; c.lineJoin = 'round'; for (const t of trails) { c.beginPath(); t.P.forEach((p, i) => i ? c.lineTo(X(p[0]), Z(p[2])) : c.moveTo(X(p[0]), Z(p[2]))); c.stroke(); c.fillStyle = '#7b7257'; c.beginPath(); c.arc(X(t.P.at(-1)[0]), Z(t.P.at(-1)[2]), t.end * k * .8, 0, 7); c.fill(); }
    const COL = big ? { down: '#3c4150', north: '#5a4a1e', ghetto: '#4d2350', indus: '#4a2a24', beach: '#1f4a55', mid: '#32363f', park: '#2c5a2c', port: '#263f5c', bazaar: '#6b4419' } : { down: '#f4f5f7', north: '#e9ebe6', ghetto: '#dcdcdf', indus: '#c9ccd2', beach: '#ebe4cf', mid: '#e6e7ea', park: '#86a95a', port: '#c4c9cf', bazaar: '#efe0bd' }; 
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { const s = superAt(i, j); if (s && (i !== s.a || j !== s.c)) continue; const i2 = s ? s.b : i, j2 = s ? s.d : j, x0 = XS[i] + hwX(i), x1 = XS[i2 + 1] - hwX(i2 + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j2 + 1] - hwZ(j2 + 1); c.fillStyle = COL[s?.k || district(i, j)]; c.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); }
    c.fillStyle = big ? 'rgba(255,255,255,.13)' : 'rgba(28,30,40,.34)'; const seen = new Set(); for (const l of W.colliders.values()) for (const b of l) if (!b.r && !seen.has(b) && b.h > 2.7 && b.y < 5) { seen.add(b); c.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); }
    c.fillStyle = '#9aa0a5'; c.fillRect(X(PORT.x0), Z(757), 283 * k, 88 * k); c.fillStyle = '#8a6a48'; c.fillRect(X(-164), Z(752), 8 * k, 153 * k);
  }
  W.mapScale = 3400; W.mapOff = [1400, 1600];

  const last = { x: 1e9, z: 0, a: 0, t: 0 }, dv = new T.Vector3();
  // ───── افق: ساختمان‌ها چه چیزی را از دید دوربین پنهان کرده‌اند؟ (فقط گوشی) ─────
  const NB = 512, RG = [18, 28, 40, 55, 75, 100, 140, 200], HZ1 = new Float32Array(NB * 8), HZ2 = new Float32Array(NB * 8), TAU = Math.PI * 2; let HZ = HZ1, oc = null, eye = null;
  function horizon(p, m, hall) { // m: حاشیه‌ی امن برای حرکت دوربین تا نوبت بعد
    if (!oc) { const seen = new Set(); oc = []; for (const l of W.colliders.values()) for (const b of l) if (!b.r && !b.open && !seen.has(b)) { seen.add(b); if (b.h > 5 && b.y < 1 && b.x1 - b.x0 > 6 && b.z1 - b.z0 > 6) oc.push(b); } }
    HZ.fill(-9); eye = { x: p.x, y: p.y, z: p.z, hall }; if (p.y > 60 || W.noHide) { eye = null; return; }
    for (const b of oc) {
      if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) continue; const x0 = b.x0 + m - p.x, x1 = b.x1 - m - p.x, z0 = b.z0 + m - p.z, z1 = b.z1 - m - p.z; if (x1 <= x0 || z1 <= z0) continue; const nx = Math.max(x0, -x1, 0), nz = Math.max(z0, -z1, 0); if (nx * nx + nz * nz > 40000 || !nx && !nz) continue;
      const c = Math.atan2((x0 + x1) / 2, (z0 + z1) / 2); let lo = 9, hi = -9, D = 0; for (let i = 0; i < 4; i++) { const x = i & 1 ? x1 : x0, z = i & 2 ? z1 : z0; let a = Math.atan2(x, z) - c; if (a > Math.PI) a -= TAU; else if (a < -Math.PI) a += TAU; if (a < lo) lo = a; if (a > hi) hi = a; const d = Math.hypot(x, z); if (d > D) D = d; }
      let r = 0; while (r < 8 && RG[r] < D) r++; if (r > 7) continue; const s = (b.y + b.h - p.y - .3) / D, a = Math.ceil((c + lo + TAU) / TAU * NB), e = Math.floor((c + hi + TAU) / TAU * NB); for (let i = a; i < e; i++) { const o = (i % NB) * 8 + r; if (HZ[o] < s) HZ[o] = s; }
    }
    for (let i = 0; i < NB; i++) for (let r = 1, o = i * 8; r < 8; r++) if (HZ[o + r] < HZ[o + r - 1]) HZ[o + r] = HZ[o + r - 1];
  }
  // جسمی به شعاع rad و سقف top کاملاً پنهان است؟
  function hid(x, z, rad, top) {
    if (!eye) return false; const h = eye.hall; if (h?.[5]) { // نمایشگاه دیوار کناری شیشه‌ای دارد: فقط سایه‌ی دیوار پشت
      if (z + rad < h[1]) { let ok = true; for (let i = 0; i < 4 && ok; i++) { const X = x + (i & 1 ? rad : -rad), Z = z + (i & 2 ? rad : -rad), t = (eye.z - h[1]) / (eye.z - Z), q = eye.x + (X - eye.x) * t; ok = q > h[0] + 3 && q < h[2] - 3 && eye.y + (top - eye.y) * t < 6.5; } if (ok) return true; }
    } else if (h && z + rad < h[3] - .6) { if (x + rad < h[0] || x - rad > h[2] || z + rad < h[1]) return true; } const X = x - eye.x, Z = z - eye.z, d = Math.hypot(X, Z), n = d - rad; if (n < RG[0]) return false; let r = 7; while (RG[r] > n) r--;
    const s = top > eye.y ? (top - eye.y) / n : (top - eye.y) / (d + rad), a = (Math.atan2(X, Z) + TAU) / TAU * NB, w = Math.asin(rad / d) / TAU * NB; for (let i = Math.floor(a - w); i <= a + w; i++) if (HZ[(i + NB) % NB * 8 + r] < s) return false; return true;
  }
  // چیدن درخت و وسایل اطراف بین چند فریم پخش می‌شود تا هنگام چرخاندن دوربین مکث نیفتد
  // cl: دیدی که همه‌ی تکه‌ها با آن حساب شده‌اند، nx: نوبت نیمه‌کاره. تا نوبت تازه تمام نشده، اعتبار با cl سنجیده می‌شود
  let cl = { x: 1e9, y: 0, z: 0, a: 0, m: 3, t: 0, h: null }, nx = null, cg = null, ce = null; function trim(cam) {
    const p = cam.position; cam.getWorldDirection(dv); const a = Math.atan2(dv.x, dv.z), e0 = eye, mv = c => Math.hypot(p.x - c.x, p.z - c.z, p.y - c.y), tn = c => Math.abs(Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a))), late = c => mv(c) > c.m || tn(c) > .45 || c.h !== W.hall;
    const start = () => { const now = performance.now(), v = Math.min(45, mv(cl) / Math.max(.05, (now - cl.t) / 1000)), m = 3 + Math.min(7, v * .24); HZ = HZ2; horizon(p, m, W.hall); ce = eye; nx = { x: p.x, y: p.y, z: p.z, a, m, t: now, h: W.hall }; cg = city(nx, a, cam, m); }, step = lim => { HZ = HZ2; eye = ce; const t0 = performance.now(); while (!cg.next().done) if (performance.now() - t0 > lim) return; cl = nx; nx = cg = null; };
    if (late(cl)) { if (!nx || late(nx)) start(); step(1e9); } else { if (!cg && (mv(cl) > cl.m * .5 || tn(cl) > .1)) start(); if (cg) step(.6); } HZ = HZ1; eye = e0;
  }
  function* city(p, a, cam, M) {
    const t = Math.tan(cam.fov * Math.PI / 360), half = Math.min(3, Math.atan(t * cam.aspect / Math.max(.3, Math.cos(Math.min(1.2, Math.abs(Math.asin(dv.y)) + cam.fov * Math.PI / 360)))) + .5), ch = Math.cos(half), dx = Math.sin(a), dz = Math.cos(a), px = [.001, .0018, .0026][Q.lite] || .001; // M: جابه‌جایی مجاز دوربین تا نوبت بعد
    const see = e => { const X = e.x - p.x, Z = e.z - p.z, d = Math.hypot(X, Z), w = Math.hypot(Math.max(e.x0 - p.x, p.x - e.x1, 0), Math.max(e.z0 - p.z, p.z - e.z1, 0)); if (d > e.r + 25 && X * dx + Z * dz + e.r + M < ch * (d - e.r - M)) return -1; return eye && w > 8 && e.r < 45 && hid(e.x, e.z, e.r + M, e.y1) ? -1 : Math.max(0, w - M); };
    let n = 0; for (const o of cityM) { const s = o.geometry.boundingSphere, f = o.userData; if (Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius > f.far) continue; f.none = !pick(o.geometry, p, see, px, f.far > 2000, M); if (++n % 2 === 0) yield; }
  }
  let gen = null; function fill(cam, k, all) {
    if (all) { cl.x = 1e9; nx = cg = null; } const p = cam.position; if (all || Math.hypot(p.x - last.x, p.z - last.z) > 45) gen = null; if (!gen) { cam.getWorldDirection(dv); const a = Math.atan2(dv.x, dv.z); if (Math.hypot(p.x - last.x, p.z - last.z) > 45) all = 1; else if (Math.hypot(p.x - last.x, p.z - last.z) < (Q.fast ? 3 : 4) && Math.abs(Math.atan2(Math.sin(a - last.a), Math.cos(a - last.a))) < .12) return; const now = performance.now(), v = Math.min(45, Math.hypot(p.x - last.x, p.z - last.z) / Math.max(.05, (now - last.t) / 1000)); if (Q.fast) horizon(p, 2 + (all ? 0 : Math.min(6, v * .22)), W.hall); Object.assign(last, { x: p.x, z: p.z, a, t: now }); gen = lay({ x: p.x, z: p.z }, a, cam, k); }
    const t0 = performance.now(); while (!gen.next().done) if (!all && performance.now() - t0 > (Q.fast ? .9 : .45)) return; gen = null;
  }
  const BACK = { ac: 1, balcony: .4 }; // چسبیده به نما: از پشت، خود ساختمان جلویش است
  function* lay(p, a, cam, k) {
    const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .5, ch = Math.cos(Math.min(half, 3)), dx = Math.sin(a), dz = Math.cos(a), R0 = PC * .72;
    for (const f of W.fields) { const { t, a: A, b: B, c: M } = f, far = Math.max(t.far * k, Math.min(t.far, 48)), nr = B ? Math.min(Math.max(t.near * k, t.fix && t.fix.length ? t.fix[Q.lite] : t.fix), far) : far, m2 = MIDR * MIDR, mm = M?.instanceMatrix.array, inn = t.inn, bk = BACK[f.a.name] || 0, n2 = nr * nr, f2 = far * far, ma = A.instanceMatrix.array, mb = B?.instanceMatrix.array; let i = 0, j = 0, l = 0; const bs = A.geometry.boundingSphere || (A.geometry.computeBoundingSphere(), A.geometry.computeBoundingBox(), A.geometry.boundingSphere), bb = A.geometry.boundingBox || (A.geometry.computeBoundingBox(), A.geometry.boundingBox), br = Math.hypot(Math.max(-bb.min.x, bb.max.x), Math.max(-bb.min.z, bb.max.z)), cast = A.castShadow, late = [];
      for (const c of f.cells) { const X = c.x - p.x, Z = c.z - p.z, d = Math.hypot(X, Z); if (d - R0 > far) continue; if (d > 62) { const s = d - R0 * 1.5; if ((X * dx + Z * dz) + R0 * 1.4 < ch * s) continue; }
        for (let q = 0; q < c.n; q++) { const o = q * 16, e = c.m[o + 12] - p.x, g = c.m[o + 14] - p.z, r = e * e + g * g; if (r > f2) continue; if (bk) { const s = e * c.m[o + 8] + g * c.m[o + 10]; if (s > 1.5 && s * bk > Math.abs(e * c.m[o + 10] - g * c.m[o + 8])) { if (r < n2 && A.castShadow && r < 8000) late.push(c, q); continue; } } if (inn) { const h = (c.h ||= hallsOf(c))[q]; if (h && h !== W.hall && !h[5] && p.z < h[3] - .3 && !(p.z > h[1] && p.x > h[0] && p.x < h[2]) || inn > 1 && r > 81 && e * dx + g * dz < ch * Math.sqrt(r) - 3) continue; } const dy = c.m[o + 13] - cam.position.y, r3 = r + dy * dy, nq = B ? r3 < n2 : true, md = !nq && M && r3 < m2; if (eye) { const sc = Math.hypot(c.m[o], c.m[o + 1], c.m[o + 2]); if (hid(c.m[o + 12], c.m[o + 14], br * sc, c.m[o + 13] + bb.max.y * sc)) { if (nq && cast) late.push(c, q); continue; } } const D = nq ? ma : md ? mm : mb, w = (nq ? i++ : md ? l++ : j++) * 16; for (let u = 0; u < 16; u++) D[w + u] = c.m[o + u]; if (f.col) { const C = (nq ? A : md ? M : B).instanceColor.array, v = w / 16 * 3; for (let u = 0; u < 3; u++) C[v + u] = c.c ? c.c[q * 3 + u] : 1; } } }
      A.userData.vis = i; for (let e = 0; e < late.length; e += 2) { const c = late[e], q = late[e + 1], w = i++ * 16; for (let u = 0; u < 16; u++) ma[w + u] = c.m[q * 16 + u]; if (f.col) for (let u = 0; u < 3; u++) A.instanceColor.array[w / 16 * 3 + u] = c.c ? c.c[q * 3 + u] : 1; } // پنهان‌ها فقط برای سایه‌شان می‌مانند
      for (const [o, n] of [[A, i], [B, j], [M, l]]) { if (!o) continue; o.count = n; o.visible = n > 0; if (!n) continue; o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceMatrix.needsUpdate = true; if (f.col) { o.instanceColor.clearUpdateRanges(); o.instanceColor.addUpdateRange(0, n * 3); o.instanceColor.needsUpdate = true; } } yield; }
  }
  W.refill = () => { last.x = 1e9; }; W.upgrade = (n, { geo, mid, imp, mat }) => { for (const f of W.fields) if (f.a.name === n && f.b) { const { t } = f; f.imp ||= !!mat; if (imp) { f.b.geometry = imp; if (mat) f.b.material = mat; } if (geo) { f.a.geometry = geo; const z = geo.index.count / 3; if (z > 7000) t.near = Math.min(t.near, 5); if (n !== 'ac') t.fix = z < 700 ? 20 : mid || f.imp ? [7, 5.5, 4.5] : n === 'produce' ? [7, 4.5, 3.5] : z < 1600 ? 12 : 0; }  if (mid && !f.imp && !f.c && n !== 'ac') { f.c = f.mk(mid, false); f.c.updateMatrixWorld = () => {}; } W.refill(); } };
  const MIDR = 22, hallsOf = c => Array.from({ length: c.n }, (_, q) => { const x = c.m[q * 16 + 12], z = c.m[q * 16 + 14]; return W.halls?.find(h => x > h[0] && x < h[2] && z > h[1] && z < h[3]) || null; }); // جنس داخل مغازه از پشت دیوار یا از مغازه‌ی کناری کشیده نمی‌شود
  let lodT = 0;
  function update(dt, cam, time, night) {
    W.night = night; if (W.wt) W.wt.value = time; if (W.wind) W.wind.value = time;
    W.foam.position.z = 815 + Math.sin(time * .5) * 1.6; M.foam.opacity = .3 + Math.sin(time * .5 + 1) * .14;
    const e = smooth(.25, .75, night); for (const m of M.facades) m.emissiveIntensity = e * 1.15; M.neon.emissiveIntensity = .15 + e * 2.4; M.pool.opacity = e * .55; M.lampHead.emissiveIntensity = .1 + e * 5; for (const s of W.signs) s.emissiveIntensity = (.1 + e * 1.05) * (s.fk ?? 1);
    const ph = time % 24, st = ph < 10 ? 0 : ph < 12 ? 1 : ph < 22 ? 2 : 3; W.phase = st; const set = (ax, l, on) => M['sig' + ax + l].emissiveIntensity = on ? 3.2 : .06; set(0, 'G', st === 0); set(0, 'Y', st === 1); set(0, 'R', st > 1); set(1, 'G', st === 2); set(1, 'Y', st === 3); set(1, 'R', st < 2);
    fill(cam, Q.drawK); if (Q.fast) trim(cam); lodT -= dt; if (lodT > 0) return; lodT = .25; const p = cam.position, k = Q.drawK, px = Q.fast ? [.0026, .0045, .0062][Q.lite] : 0; if (W.land) for (const [o, G, b] of W.land) { const d = Math.hypot(Math.max(b.min.x - p.x, p.x - b.max.x, 0), Math.max(b.min.z - p.z, p.z - b.max.z, 0)); o.geometry = G[d < (Q.lite ? 60 : 160) ? 0 : d < (Q.lite ? 380 : 750) ? 1 : 2]; } for (const o of W.chunks) { const b = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), x = b.center.x + o.position.x, z = b.center.z + o.position.z; o.visible = Math.hypot(x - p.x, z - p.z) - b.radius < o.userData.far * (Q.fast && o.userData.far >= 1500 ? Math.max(k, Q.lite > 1 && o.userData.far < 2000 ? .42 : .5) : k); if (Q.fast && o.visible) { const g = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox), h = W.hall; o.userData.hid = !!o.userData.none || (eye ? !!(h && !h[5] && g.max.z + o.position.z < h[3] - .6 && (g.max.x + o.position.x < h[0] || g.min.x + o.position.x > h[2] || g.max.z + o.position.z < h[1])) || b.radius < 30 && hid(x, z, b.radius, b.center.y + o.position.y + b.radius) : false); } }
  }
  return W;
}

function definePropTypes(def, M, Q = {}) {
  W_wind = { value: 0 };
  const g = () => new Geo(), st = 0x4c5359;
  def('lamp', g().tube(0, 0, 0, 0, 7.2, 0, .1, .06, 7, st).tube(0, 7.1, 0, 0, 7.5, 2.4, .05, .045, 6, st).box(-.16, 7.42, 2, .16, 7.56, 2.9, st, 1, true), null, 330); M.lampHead = new T.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc987, emissiveIntensity: .1 });
  def('lamp2', g().tube(0, 0, 0, 0, 8.6, 0, .13, .08, 8, st).tube(0, 8.5, 0, 0, 8.9, 2.6, .05, .05, 6, st).tube(0, 8.5, 0, 0, 8.9, -2.6, .05, .05, 6, st).box(-.17, 8.84, 2.2, .17, 8.98, 3.2, 0xffeccb, 1, true).box(-.17, 8.84, -3.2, .17, 8.98, -2.2, 0xffeccb, 1, true), null, 420);
  M.pool = new T.MeshBasicMaterial({ map: M.glow, color: 0xffb96b, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 }); const pg = new T.PlaneGeometry(17, 17); pg.rotateX(-Math.PI / 2); def('pool', pg, M.pool, 330, false);
  def('signal', g().tube(0, 0, 0, 0, 5.4, 0, .1, .08, 8, 0x2f3437).tube(0, 5.3, 0, -3.6, 5.6, 0, .06, .05, 6, 0x2f3437).box(-3.85, 4.75, -.16, -3.35, 6.1, .1, 0x17191b, 1, true).box(-.26, 2.6, -.2, .26, 3.9, .06, 0x17191b, 1, true), null, 260);
  for (const ax of [0, 1]) for (const [l, c, dy] of [['R', 0xff2a1c, .9], ['Y', 0xffb01c, .5], ['G', 0x22e07a, .1]]) { M['sig' + ax + l] = new T.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: .1 }); const q = g(), d = (x, y) => { const N = 12, z = .115; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; q.quad([x, y, z], [x + Math.cos(a) * .16, y + Math.sin(a) * .16, z], [x + Math.cos(b) * .16, y + Math.sin(b) * .16, z], [x, y, z]); } }; d(-3.6, 4.98 + dy); d(0, 2.82 + dy); def('sig' + ax + l, q, M['sig' + ax + l], 260, false); }
  { const q = g(), S = 190, P = t => { const a = t * 6.2832 * 7.5, y = .35 + t * 5.9, r = lerp(.235, .17, t) + .02, ox = y < 3.4 ? .15 * y / 3.4 : .15 - .1 * (y - 3.4) / 3.6; return [ox + Math.cos(a) * r, y, Math.sin(a) * r]; }; for (let k = 0; k < S; k++) { const a = P(k / S), b = P((k + 1) / S); if (k % 2) q.quad([a[0], a[1] - .03, a[2]], [b[0], b[1] - .03, b[2]], [b[0], b[1] + .03, b[2]], [a[0], a[1] + .03, a[2]]); } M.garland = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: true }); def('garland', q, M.garland, 230, false); }
  def('manhole', g().lathe([[.45, 0], [.45, .012]], 18, 0x3b3b3c, true), null, 60, false); def('post', g().tube(0, 0, 0, 0, .9, 0, .07, .07, 6, 0xf2f2ee).tube(0, .62, 0, 0, .76, 0, .075, .075, 6, 0xc8261c), null, 160);
  def('bench', g().box(-.9, .42, -.25, .9, .48, -.05, 0x8a5a34, 1, true).box(-.9, .42, 0, .9, .48, .2, 0x8a5a34, 1, true).box(-.9, .6, -.32, .9, .95, -.27, 0x8a5a34, 1, true).box(-.8, 0, -.3, -.72, .9, .2, 0x2c2f31).box(.72, 0, -.3, .8, .9, .2, 0x2c2f31), null, 110); def('bin', g().lathe([[.24, 0], [.28, .85], [.3, .85], [.3, .92]], 12, 0x2f6b4a, true), null, 90);
  M.pitM = new T.MeshStandardMaterial({ map: M.t_dirt || null, color: 0x9c8468, vertexColors: true, roughness: 1 }); if (!M.t_dirt) M.pitM.userData.L = ['city', 30]; def('pit', g().box(-.62, 0, -.62, .62, .03, -.54, 0xd0ccc2).box(-.62, 0, .54, .62, .03, .62, 0xd0ccc2).box(-.62, 0, -.54, -.54, .03, .54, 0xd0ccc2).box(.54, 0, -.54, .62, .03, .54, 0xd0ccc2).box(-.54, 0, -.54, .54, .012, .54, 0x8a745c), M.pitM, 90, false);
  def('tank', (() => { const P = [[.76, .4], [.8, .46]]; for (const y of [.8, 1.15, 1.5]) P.push([.8, y], [.765, y + .035], [.765, y + .075], [.8, y + .11]); P.push([.8, 1.86], [.77, 1.94], [.52, 2.08], [.31, 2.15], [.31, 2.17], [.35, 2.18], [.35, 2.26], [.3, 2.3]); return g().lathe(P, 20, 0x2d74a8, true).box(-.72, .3, -.72, .72, .4, .72, 0x74736f, 1, true).box(-.68, 0, -.68, -.46, .3, .68, 0x63625f).box(.46, 0, -.68, .68, .3, .68, 0x63625f).tube(.76, .55, 0, 1.02, .55, 0, .035, .035, 8, 0xc9ccd0).tube(1, .57, 0, 1, .02, 0, .035, .035, 8, 0xc9ccd0).box(.93, .5, -.05, 1.05, .6, .05, 0x9a2a22, 1, true); })(), null, 330, true, 45, g().lathe([[.77, .4], [.8, .5], [.8, 1.88], [.5, 2.09], [.33, 2.16], [.33, 2.28]], 13, 0x2d74a8, true).box(-.7, 0, -.7, .7, .4, .7, 0x6b6b68).build(), 20); def('cooler', g().box(-.55, .3, -.55, .55, 1.35, .55, 0xd8d3c4).box(-.45, .4, .55, .45, 1.25, .57, 0x9f9a8c).box(-.45, .4, -.57, .45, 1.25, -.55, 0x9f9a8c).box(-.5, 0, -.5, -.42, .3, .5, 0x555555).box(.42, 0, -.5, .5, .3, .5, 0x555555).box(-.2, .5, .57, .2, .9, 1.6, 0xb9b9b4, 1, true), null, 300);
  def('dish', g().tube(0, 0, 0, 0, 1.1, 0, .04, .04, 5, 0x888888).add(g().lathe([[.02, 0], [.35, .06], [.62, .22]], 16, 0xd6d6d2).lathe([[.62, .23], [.35, .07], [.02, .01]], 16, 0xe8e8e4), new T.Matrix4().makeRotationX(.95).setPosition(0, 1.1, 0)), null, 180); def('chiller', g().box(-2, 0, -1.2, 2, 1.9, 1.2, 0xaeb3b5).lathe([[.8, 1.9], [.8, 2.15]], 14, 0x3b4043, true), null, 420); def('vent', g().lathe([[.7, 0], [.7, .8], [1, 1], [1, 1.5], [.2, 1.9]], 12, 0x9aa1a4, true), null, 300);
  def('mast', g().tube(0, 0, 0, 0, 14, 0, .35, .08, 6, 0xb9bdc0).lathe([[2.4, 0], [2.4, 1.6]], 8, 0x777b7e, true), null, 1500);
  def('ac', g().box(-.42, 0, 0, .42, .6, .34, 0xe4e1d8, 1, true).box(-.3, .06, .34, .3, .54, .35, 0x8b8f91), null, 150);
  { const rail = 0x3a3c3e, bal = full => { const b = g().box(-1.35, -.12, 0, 1.35, 0, 1.25, 0xd6cdbd, 3, true); if (full) b.box(-1.4, -.03, 0, 1.4, .012, 1.3, 0xe6dfd1, 3, true).box(-1.3, -.17, 0, 1.3, -.12, 1.18, 0xb9b0a0, 3, true); b.box(-1.36, .97, 1.165, 1.36, 1.03, 1.26, rail, 1, true).box(-1.36, .97, 0, -1.28, 1.03, 1.17, rail, 1, true).box(1.28, .97, 0, 1.36, 1.03, 1.17, rail, 1, true).box(-1.33, .1, 1.195, 1.33, .13, 1.225, rail, 1, true); if (full) { for (const x of [-1, 1]) b.box(x * 1.32 - .015, .1, 0, x * 1.32 + .015, .13, 1.2, rail, 1, true).box(x * 1.32 - .03, 0, 1.18, x * 1.32 + .03, 1.07, 1.24, rail).box(x * 1.32 - .04, 1.07, 1.17, x * 1.32 + .04, 1.1, 1.25, 0x55585b); }
    for (let k = 0; k <= 18; k++) { const x = -1.3 + k * 2.6 / 18; if (full) b.box(x - .009, .1, 1.2, x + .009, .97, 1.218, rail); else if (k % 2 === 0) b.wall(x - .016, 1.215, x + .016, 1.215, .1, .97, [0, 0, 1, 1], rail); } for (let k = 1; k < 9; k++) { const z = k * 1.2 / 9; for (const x of [-1, 1]) if (full) b.box(x * 1.32 - .009, .1, z - .009, x * 1.32 + .009, .97, z + .009, rail); else if (k % 2) b.quad(...(x > 0 ? [[1.33, .1, z + .016], [1.33, .1, z - .016], [1.33, .97, z - .016], [1.33, .97, z + .016]] : [[-1.33, .1, z - .016], [-1.33, .1, z + .016], [-1.33, .97, z + .016], [-1.33, .97, z - .016]]), [0, 0, 1, 1], rail); } return b; }; def('balcony', bal(1), null, 260, true, 26, bal(0).build(), 20); }
  { const c = g().box(-6, 0, -1.25, 6, 2.55, 1.25, 0xffffff); for (let k = 0; k < 30; k++) { const x = -5.8 + k * .4; for (const s of [-1, 1]) c.box(x, .15, s > 0 ? 1.25 : -1.29, x + .2, 2.4, s > 0 ? 1.29 : -1.25, 0xd8d8d8); } def('container', c, null, 900); }
  const wave = (key, vb) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }); hook(m, key, { wt: W_wind }, 'uniform float wt;', vb, '', ''); return m; };
  { const f = g().tube(0, 0, 0, 0, 11, 0, .08, .05, 7, 0xd8d8d8).lathe([[.02, 11.24], [.11, 11.12], [.02, 11]].reverse(), 10, 0xc9a24a, true); for (let k = 0; k < 14; k++) for (const [y, c] of [[9.1, 0xc8202a], [9.6, 0xf4f4f0], [10.1, 0x159a4a]]) { const x = .05 + k * .185; f.quad([x, y, 0], [x + .185, y, 0], [x + .185, y + .5, 0], [x, y + .5, 0], undefined, c); } def('flag', f, wave('pflag', 'float fw = step(9., position.y) * max(0., position.x - .06) * .42; transformed.z += (sin(position.x * 3.1 - wt * 4.6) * .3 + sin(position.x * 5.3 - wt * 7. + position.y * 1.7) * .1) * fw; transformed.y -= fw * (.16 + .06 * sin(wt * 3. - position.x * 2.));'), 300); }
  { // رخت روی بند بالکن: پیراهن، حوله و شلوار که با باد تکان می‌خورند
    const wm = wave('wash', 'float dw = max(0., 1.62 - position.y); transformed.z += (sin(wt * 2.3 + position.x * 3.) * .09 + sin(wt * 3.7 + position.x * 7.) * .035) * dw;'), Z = 1.12, sq = (o, x0, x1, y0, y1, c) => { const n = 3; for (let k = 0; k < n; k++) { const a = y0 + (y1 - y0) * k / n, b = y0 + (y1 - y0) * (k + 1) / n; o.quad([x0, a, Z], [x1, a, Z], [x1, b, Z], [x0, b, Z], undefined, c, .82 + k * .06, .88 + k * .06); } };
    const shirt = (o, x, c) => { sq(o, x - .2, x + .2, .98, 1.6, c); o.quad([x - .38, 1.3, Z], [x - .2, 1.24, Z], [x - .2, 1.6, Z], [x - .3, 1.56, Z], undefined, c, .85, 1).quad([x + .2, 1.24, Z], [x + .38, 1.3, Z], [x + .3, 1.56, Z], [x + .2, 1.6, Z], undefined, c, .85, 1); }, pants = (o, x, c) => { sq(o, x - .17, x - .015, .72, 1.4, c); sq(o, x + .015, x + .17, .72, 1.4, c); sq(o, x - .17, x + .17, 1.38, 1.62, c); };
    const set = (k, f) => { const o = g().tube(-1.25, 1.62, Z, 1.25, 1.62, Z, .006, .006, 4, 0xd9d9d4).tube(-1.25, 0, Z, -1.25, 1.66, Z, .014, .014, 5, 0x55595c).tube(1.25, 0, Z, 1.25, 1.66, Z, .014, .014, 5, 0x55595c); f(o); def('laundry' + k, o, wm, 95, false); };
    set(0, o => { shirt(o, -.8, 0xe9ebee); shirt(o, .02, 0x30527e); sq(o, .5, 1.05, .8, 1.62, 0xb8433c); }); set(1, o => { sq(o, -1.1, -.45, .72, 1.62, 0xf1ead9); pants(o, -.12, 0x27364f); shirt(o, .62, 0x4d6b52); }); set(2, o => { pants(o, -.9, 0x3b3a3c); shirt(o, -.25, 0xc9a24a); shirt(o, .6, 0xdfe3e8); });
  }
  def('stall', g().box(-1.3, .75, -.6, 1.3, .85, .6, 0xb48a58, 1, true).tube(-1.2, 0, -.5, -1.2, 2.3, -.5, .04, .04, 5, 0xeeeeee).tube(1.2, 0, -.5, 1.2, 2.3, -.5, .04, .04, 5, 0xeeeeee).tube(-1.2, 0, .5, -1.2, 2, .5, .04, .04, 5, 0xeeeeee).tube(1.2, 0, .5, 1.2, 2, .5, .04, .04, 5, 0xeeeeee).quad([-1.5, 1.9, 1], [1.5, 1.9, 1], [1.5, 2.4, -.8], [-1.5, 2.4, -.8]).quad([1.5, 1.88, 1], [-1.5, 1.88, 1], [-1.5, 2.38, -.8], [1.5, 2.38, -.8]).box(-1.2, .85, -.5, -.4, 1.1, .5, 0xe5a53a).box(-.35, .85, -.5, .4, 1.05, .5, 0xc33a2a).box(.45, .85, -.5, 1.2, 1.15, .5, 0x7a9b3c), null, 170);
  { const u = g().tube(0, 0, 0, 0, 2.3, 0, .03, .03, 5, 0xeeeeee).lathe([[1.5, 1.9], [.9, 2.2], [.03, 2.4]], 10, 0xffffff).box(.5, .22, -.9, 1.1, .3, .9, 0xffffff, 1, true); def('umbrella', u, null, 260); }
  // گیاهان
  // تاج درخت از دور: نصف برگ‌ها با برگ‌های بزرگ‌تر؛ از آن فاصله همان شکل دیده می‌شود
  const thinner = g => { if (!Q.fast) return undefined; const I = g.index.array, n = g.attributes.position.count, p = Uint32Array.from({ length: n }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { p[f(I[i + 1])] = f(I[i]); p[f(I[i + 2])] = f(I[i]); } const S = new Map(); for (let i = 0; i < n; i++) { const r = f(i); (S.get(r) || S.set(r, []).get(r)).push(i); } if (S.size < 20) return undefined; const o = g.clone(), P = o.attributes.position, keep = new Set(); let k = 0; for (const [r, L] of S) { if (k++ % 2) continue; keep.add(r); const c = [0, 0, 0]; for (const i of L) { c[0] += P.getX(i) / L.length; c[1] += P.getY(i) / L.length; c[2] += P.getZ(i) / L.length; } for (const i of L) P.setXYZ(i, c[0] + (P.getX(i) - c[0]) * 1.36, c[1] + (P.getY(i) - c[1]) * 1.36, c[2] + (P.getZ(i) - c[2]) * 1.36); } const J = []; for (let i = 0; i < I.length; i += 3) if (keep.has(f(I[i]))) J.push(I[i], I[i + 1], I[i + 2]); o.setIndex(J); return o; };
  const leafMat = (map, o = {}) => { const m = new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .85, vertexColors: true, ...o }); m.onBeforeCompile = s => { s.uniforms.wt = W_wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x*.31+instanceMatrix[3].z*.17; transformed.xz += vec2(sin(wt*1.3+ph+position.y), cos(wt*1.1+ph))*.012*position.y;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.userData.wind = 1; return m; };
  const thin = m => { m.userData.thin = 1; const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n{ float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (smoothstep(2.2, 5.5, length(vViewPosition)) < n * .98 + .01) discard; }'); }; return m; };
  M.leaf = thin(leafMat(M.leafT, { alphaTest: .36 })); M.lPalm = leafMat(M.palm, { alphaTest: .35 });
  def('lY', M.trees.Y_leaf, M.leaf, 600, true, 70, thinner(M.trees.Y_leaf)); for (const k of 'ABCF') { def('w' + k, M.trees[k + '_wood'], M.bark, k === 'F' ? 200 : 420, true, 34, M.trees[k + '_wood2']); def('l' + k, M.trees[k + '_leaf'], M.leaf, k === 'F' ? 1100 : 700, true, 70, thinner(M.trees[k + '_leaf'])); }
  def('palmT', g().tube(0, -.2, 0, .15, 3.4, 0, .22, .17, 9, 0xffffff).tube(.15, 3.4, 0, .05, 7, 0, .17, .14, 9, 0xffffff).lathe([[.05, 6.7], [.38, 6.9], [.3, 7.3], [.05, 7.5]], 8, 0xb0a878), M.palmBark, 420);
  { const q = g(), H = rng(31); for (let k = 0; k < 26; k++) { const a = k * 2.39996, t = k / 25, up = lerp(1.25, -.75, t) + H() * .2, len = lerp(2.9, 3.5, H()), w = .52, S = 6; let r0 = .05, y0 = 7.05, th = up; for (let s = 0; s < S; s++) { const st = len / S, r1 = r0 + Math.cos(th) * st, y1 = y0 + Math.sin(th) * st, ca = Math.cos(a), sa = Math.sin(a), P = (r, y, m) => [ca * r - sa * w * m, y - Math.abs(m) * .16, sa * r + ca * w * m], v0 = 1 - s / S, v1 = 1 - (s + 1) / S, sh = lerp(.62, 1.1, 1 - t) * lerp(.75, 1.05, s / S); for (const m of [-1, 0]) { q.quad(P(r0, y0, m), P(r0, y0, m + 1), P(r1, y1, m + 1), P(r1, y1, m), [(m + 1) / 2, v0, (m + 2) / 2, v1], undefined, sh, sh); } for (let m = q.n.length - 24; m < q.n.length; m += 3) { q.n[m] = ca * .45; q.n[m + 1] = .85; q.n[m + 2] = sa * .45; } r0 = r1; y0 = y1; th -= .2 + s * .07; } } def('palmL', q, M.lPalm, 520); }
  def('tuft', (() => { const q = g(); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .08 + k * .035, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .22 + (k % 3) * .09, w = .022, lx = Math.cos(a) * .12, lz = Math.sin(a) * .12; q.quad([x - w, 0, z], [x + w, 0, z], [x + lx, h, z + lz], [x + lx, h, z + lz], undefined, k % 2 ? 0x6f9440 : 0x587a33); } return q; })(), Object.assign(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 })), 75, false);
  def('flower', g().tube(0, 0, 0, 0, .32, 0, .012, .012, 4, 0x4f7a35).lathe([[.02, .3], [.09, .34], [.1, .38], [.02, .4]], 7, 0xffffff), null, 90, false);
  { const r = new T.IcosahedronGeometry(1, 2), p = r.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + noise2(x * 1.7 + 5, z * 1.7 + y * 2.1 + 5) * .6; p.setXYZ(i, x * k, y * k * .75 + .3, z * k); } r.computeVertexNormals(); const col = (h, v) => { const a = new Float32Array(p.count * 3), c = new T.Color(h); for (let i = 0; i < p.count; i++) { const k = 1 + (hash2(i, 3) - .5) * v; a.set([c.r * k, c.g * k, c.b * k], i * 3); } return a; }; const a = r.clone(); a.setAttribute('color', new T.BufferAttribute(col(0x8d8272, .3), 3)); def('rock', a, null, 480); const b = r.clone(), bc = col(0x6a6d74, .3); for (let i = 0; i < p.count; i++) if (hash2(i, 9) > .72) bc.set([.75, .5, .16], i * 3); b.setAttribute('color', new T.BufferAttribute(bc, 3)); def('ore', b, null, 480); }
}
export let W_wind = null;
