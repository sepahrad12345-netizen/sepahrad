// نقشه‌ی شهر: خیابان‌ها، محله‌ها، ساختمان‌ها، کوه، ساحل، بندر
import * as T from 'three';
import { rng, clamp, lerp, smooth, fbm, noise2, hash2, dist, pause } from './util.js';
import { Geo } from './geo.js';
import { signTexture } from './tex.js';

export const XS = [-900, -740, -600, -470, -340, -220, -100, 30, 160, 300, 440, 600, 760, 900];
export const ZS = [-700, -560, -420, -300, -180, -60, 70, 200, 330, 470, 610, 740];
const XM = new Set([2, 5, 8, 11]), ZM = new Set([2, 5, 8, 11]);
export const hwX = i => XM.has(i) ? 11 : 6, hwZ = j => ZM.has(j) ? 11 : 6;
const NX = XS.length, NZ = ZS.length, WALK = 5, CURB = .16, SEA = -1.4;
export const EDGE = { x0: -906, x1: 906, z0: -706, z1: 751 };
const SUPER = [{ a: 5, b: 6, c: 3, d: 4, k: 'park' }, { a: 11, b: 12, c: 9, d: 10, k: 'port' }, { a: 10, b: 10, c: 5, d: 6, k: 'bazaar' }];
const superAt = (i, j) => SUPER.find(s => i >= s.a && i <= s.b && j >= s.c && j <= s.d);
export const nsSeg = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ - 1 && !SUPER.some(s => i > s.a && i <= s.b && j >= s.c && j <= s.d);
export const ewSeg = (i, j) => i >= 0 && j >= 0 && i < NX - 1 && j < NZ && !SUPER.some(s => j > s.c && j <= s.d && i >= s.a && i <= s.b);
const nodeOk = (i, j) => !SUPER.some(s => i > s.a && i <= s.b && j > s.c && j <= s.d);

// جاده‌های بیرون شهر
const TRAILS = [
  { pts: [[-600, -700], [-600, -770], [-560, -870], [-650, -960], [-560, -1050], [-690, -1130], [-600, -1230]], end: 34, name: 'بام شهر' },
  { pts: [[-900, -300], [-985, -300], [-1100, -350], [-1210, -320], [-1310, -330]], end: 85, name: 'معدن' },
  { pts: [[440, -700], [440, -780], [520, -870], [470, -970], [540, -1070]], end: 120, name: 'شکارگاه' },
];

export function createWorld(scene, M, Q, progress) {
  const W = { mats: M, colliders: new Map(), chunks: [], props: [], pois: {}, parked: [], zones: [], lampPos: [], night: 0, update, ground, onRoad, solidAt, ray, push, nearColliders, drawMap, route, nodes: [], build };
  const R = rng(1404);

  // ───── زمین ─────
  const GN = 220, CELL = 20, GX = -2200, GZ = -2500, H = new Float32Array((GN + 1) * (GN + 1)), roadMask = new Float32Array(H.length);
  function raw(x, z) {
    const n = Math.max(0, -712 - z), w = Math.max(0, -912 - x), e = Math.max(0, x - 912), s = Math.max(0, z - 757);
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
    if (x > -885 && x < 885 && z > -685 && z < 725) h = -.6;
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
  function ground(x, z) {
    if (inCity(x, z)) return onRoad(x, z) ? 0 : CURB;
    if (x > PORT.x0 && x < PORT.x1 && z >= PORT.z0 && z < PORT.z1) return CURB;
    return terrain(x, z) + (onRoadTrail(x, z) ? .07 : 0);
  }
  function onRoadTrail(x, z) { if (z > -700 && x > -900) return false; for (const t of trails) for (const p of t.P) if (Math.abs(p[0] - x) < 6 && Math.abs(p[2] - z) < 6) return true; return false; }

  // ───── برخورد ─────
  const HC = 40, key = (a, b) => a * 4096 + b;
  function addCol(c) { const x0 = c.r ? c.x - c.r : c.x0, x1 = c.r ? c.x + c.r : c.x1, z0 = c.r ? c.z - c.r : c.z0, z1 = c.r ? c.z + c.r : c.z1; for (let a = Math.floor(x0 / HC); a <= Math.floor(x1 / HC); a++) for (let b = Math.floor(z0 / HC); b <= Math.floor(z1 / HC); b++) { const k = key(a, b); (W.colliders.get(k) || W.colliders.set(k, []).get(k)).push(c); } return c; }
  const boxCol = (x0, z0, x1, z1, h, y = 0) => addCol({ x0, z0, x1, z1, h, y }), cirCol = (x, z, r, h = 5) => addCol({ x, z, r, h, y: ground(x, z) });
  const EMPTY = [];
  function nearColliders(x, z) { return W.colliders.get(key(Math.floor(x / HC), Math.floor(z / HC))) || EMPTY; }
  // دایره را از موانع بیرون می‌راند؛ خروجی: بردار جابه‌جایی یا null
  function push(x, z, r, y = 0) {
    let px = 0, pz = 0, hit = false;
    const seen = new Set();
    for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const c of nearColliders(x + ox, z + oz)) {
      if (seen.has(c)) continue; seen.add(c); if (y > c.y + c.h) continue;
      const X = x + px, Z = z + pz;
      if (c.r) { const dx = X - c.x, dz = Z - c.z, d = Math.hypot(dx, dz), m = c.r + r - d; if (m > 0) { hit = true; px += dx / (d || 1) * m; pz += dz / (d || 1) * m; } continue; }
      const cx = clamp(X, c.x0, c.x1), cz = clamp(Z, c.z0, c.z1), dx = X - cx, dz = Z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue; hit = true;
      if (d > 1e-5) { px += dx / d * (r - d); pz += dz / d * (r - d); } else { const l = X - c.x0, rr = c.x1 - X, t = Z - c.z0, b = c.z1 - Z, m = Math.min(l, rr, t, b); if (m === l) px -= l + r; else if (m === rr) px += rr + r; else if (m === t) pz -= t + r; else pz += b + r; }
    }
    return hit ? [px, pz] : null;
  }
  const solidAt = (x, z, r = .5) => !!push(x, z, r);
  // پرتو در برابر جعبه‌ها؛ فاصله‌ی برخورد
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max; const seen = new Set();
    for (let s = 0; s <= max + HC; s += HC * .5) { const t = Math.min(s, max); for (const c of nearColliders(ox + dx * t, oz + dz * t)) { if (seen.has(c)) continue; seen.add(c);
      if (c.r) { if (c.r < .5) continue; const fx = ox - c.x, fz = oz - c.z, a = dx * dx + dz * dz, b = fx * dx + fz * dz, q = b * b - a * (fx * fx + fz * fz - c.r * c.r); if (q < 0) continue; const u = (-b - Math.sqrt(q)) / a; if (u > 0 && u < best && oy + dy * u < c.y + c.h) best = u; continue; }
      let t0 = 0, t1 = best; const ax = (o, d, lo, hi) => { if (Math.abs(d) < 1e-7) return o >= lo && o <= hi; let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); return t0 <= t1; };
      if (ax(ox, dx, c.x0, c.x1) && ax(oy, dy, c.y, c.y + c.h) && ax(oz, dz, c.z0, c.z1) && t0 < best) best = t0; } if (s > best) break; }
    return best;
  }

  // ───── قطعه‌بندی هندسه ─────
  const CH = 180, geos = new Map(), chunkOf = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
  const G = (mat, x, z) => { const k = mat + '|' + chunkOf(x, z); return geos.get(k) || geos.set(k, new Geo()).get(k); };
  const propMat = M.prop = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15 });
  M.paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  M.mark = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.lampGlow = new T.MeshBasicMaterial({ color: 0xffd9a0 });
  M.neon = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .3, roughness: .4 });
  const NOCAST = new Set(['asphalt', 'mark', 'walk', 'paver', 'yard', 'grass', 'lampGlow']);
  // تکرارشونده‌ها
  const PT = {}, inst = new Map();
  const defProp = (n, geo, mat, far = 230, cast = true) => PT[n] = { geo: geo.build ? geo.build() : geo, mat: mat || propMat, far, cast };
  const mt = new T.Matrix4(), qt = new T.Quaternion(), YA = new T.Vector3(0, 1, 0);
  function prop(n, x, y, z, a = 0, s = 1, col) { const k = n + '|' + chunkOf(x, z); const l = inst.get(k) || inst.set(k, []).get(k); const sv = typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s); l.push([new T.Matrix4().compose(new T.Vector3(x, y, z), qt.setFromAxisAngle(YA, a), sv), col]); }
  definePropTypes(defProp, M); W.wind = W_wind;

  async function build() {
    buildTerrain(); progress('کوه و ساحل'); await pause();
    buildRoads(); progress('خیابان‌ها'); await pause();
    for (let i = 0; i < NX - 1; i++) { for (let j = 0; j < NZ - 1; j++) { const s = superAt(i, j); if (s && (i !== s.a || j !== s.c)) continue; block(i, j, s ? s.b : i, s ? s.d : j, s?.k); } progress('محله‌ها'); await pause(); }
    buildOutside(); buildPOIs(); progress('مغازه‌ها'); await pause();
    for (const [k, g] of geos) { const [mn] = k.split('|'); const m = M[mn]; if (!m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; } const o = new T.Mesh(g.build(), m); o.castShadow = !NOCAST.has(mn); o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.far = 2600; scene.add(o); W.chunks.push(o); }
    geos.clear(); await pause();
    for (const [k, l] of inst) { const [n] = k.split('|'), t = PT[n], o = new T.InstancedMesh(t.geo, t.mat, l.length); l.forEach(([m, c], i) => { o.setMatrixAt(i, m); if (c !== undefined) o.setColorAt(i, new T.Color(c)); }); o.castShadow = t.cast; o.receiveShadow = t.cast; o.computeBoundingSphere(); o.matrixAutoUpdate = false; o.userData.far = t.far; scene.add(o); W.props.push(o); }
    inst.clear(); buildGraph(); progress('آماده');
  }

  // ───── زمین و آب ─────
  function buildTerrain() {
    const n = GN + 1, p = new Float32Array(n * n * 3), c = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [], col = new T.Color(), a = new T.Color();
    const C = { sand: new T.Color(0xcdb58a), dry: new T.Color(0xa08a5c), green: new T.Color(0x71804a), rock: new T.Color(0x82776a), snow: new T.Color(0xf0f4f8), dirt: new T.Color(0x9b8260) };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i, x = GX + i * CELL, z = GZ + j * CELL, h = H[q], sl = Math.hypot((H[Math.min(q + 1, n * n - 1)] - H[Math.max(q - 1, 0)]), (H[Math.min(q + n, n * n - 1)] - H[Math.max(q - n, 0)])) / (2 * CELL), f = fbm(x * .013, z * .013, 3);
      p.set([x, h, z], q * 3); uv.set([x / 9, z / 9], q * 2);
      col.copy(C.dry).lerp(C.green, smooth(.4, .62, f) * (x < -950 ? .25 : 1)); if (z > 745) col.copy(C.sand);
      col.lerp(C.rock, smooth(.34, .75, sl)); col.lerp(C.snow, smooth(190, 310, h + f * 90) * (1 - smooth(.9, 1.4, sl) * .6)); col.lerp(C.dirt, roadMask[q] * .85); if (h < SEA) col.multiplyScalar(.55);
      c.set([col.r, col.g, col.b], q * 3);
      if (i < GN && j < GN) idx.push(q, q + n + 1, q + 1, q, q + n, q + n + 1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    M.terrain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: M.groundDetail, bumpScale: 2.2 });
    M.terrain.onBeforeCompile = s => { s.uniforms.dt = { value: M.groundDetail }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float a = texture2D(dt, vBumpMapUv).r, b = texture2D(dt, vBumpMapUv * .13).r, c = texture2D(dt, vBumpMapUv * .021).r; diffuseColor.rgb *= (.42 + a * .55 + b * .3 + c * .25); }'); };
    const o = new T.Mesh(g, M.terrain); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
    // رشته‌کوه دوردست
    const far = new Geo(), sn = 140; for (let r = 0; r < 5; r++) for (let i = 0; i < sn; i++) { const pt = (r, i) => { const a = lerp(-.25, 1.25, i / sn) * Math.PI, d = 2300 + r * 420, k = [0, .5, 1, .62, .2][r] ?? 0, m = .25 + .75 * Math.pow(Math.max(0, Math.sin(a)), 1.4); return [Math.cos(a) * d, -20 + k * m * (520 + 620 * fbm(i * .21, r * .7, 4)), -300 - Math.sin(a) * d]; }; const A = pt(r, i), B = pt(r, i + 1), Cc = pt(r + 1, i + 1), D = pt(r + 1, i), hh = (A[1] + Cc[1]) / 2; far.quad(A, B, Cc, D, [0, 0, 1, 1], hh > 620 + hash2(i, r) * 120 ? 0xe9eef4 : hh > 420 ? 0x8c8a8c : 0x857a68); }
    const fg = far.build(); const fo = new T.Mesh(fg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })); fo.matrixAutoUpdate = false; scene.add(fo);
    const wg = new T.PlaneGeometry(9000, 4200, 1, 1); const wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getX(i) * 9000 / 26, wu.getY(i) * 4200 / 26);
    M.water.onBeforeCompile = s => { s.uniforms.tm = W.wt = { value: 0 }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float tm;').replace('#include <normal_fragment_maps>', `vec3 na = texture2D(normalMap, vNormalMapUv + vec2(tm*.021, tm*.013)).xyz*2.-1., nb = texture2D(normalMap, vNormalMapUv*.37 + vec2(-tm*.009, tm*.016)).xyz*2.-1., nc = texture2D(normalMap, vNormalMapUv*.07 + vec2(tm*.004,0.)).xyz*2.-1.;
      float fd = clamp(1.-length(vViewPosition)/1500., .12, 1.); vec3 nn = normalize(vec3((na.xy*.5+nb.xy*.7+nc.xy*.6)*normalScale*fd, 1.)); normal = normalize(tbn * nn);`); };
    const wo = new T.Mesh(wg, M.water); wo.rotation.x = -Math.PI / 2; wo.position.set(0, SEA, 757 + 2100); wo.receiveShadow = true; scene.add(wo);
    // کف موج کنار ساحل
    M.foam = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, alphaMap: M.groundDetail, depthWrite: false }); const fw = new T.PlaneGeometry(2400, 7, 1, 1); fw.rotateX(-Math.PI / 2); fw.attributes.uv.array.forEach((v, i, a) => a[i] = i % 2 ? v * .6 : v * 160); W.foam = new T.Mesh(fw, M.foam); W.foam.position.set(-600, SEA + .07, 812); scene.add(W.foam);
  }

  // ───── خیابان ─────
  function buildRoads() {
    const white = 0xe9e7df, yel = 0xe2a92a;
    const mk = (x0, z0, x1, z1, c) => G('mark', (x0 + x1) / 2, (z0 + z1) / 2).flat(x0, z0, x1, z1, .012, 1, c);
    const AS = 9;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (nodeOk(i, j)) { G('asphalt', XS[i], ZS[j]).flat(XS[i] - hwX(i), ZS[j] - hwZ(j), XS[i] + hwX(i), ZS[j] + hwZ(j), 0, AS); if (hash2(i, j) > .5) prop('manhole', XS[i] + 2, .012, ZS[j] - 1); }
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
  function median(x0, z0, x1, z1, ew) {
    if ((ew ? x1 - x0 : z1 - z0) < 4) return; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; G('walk', cx, cz).box(x0, 0, z0, x1, .22, z1, 0xd8d4c9, 3); G('grass', cx, cz).flat(x0 + .3, z0 + .3, x1 - .3, z1 - .3, .235, 3);
    boxCol(x0, z0, x1, z1, .5); const L = ew ? x1 - x0 : z1 - z0; for (let k = 6; k < L - 3; k += 15) { const x = ew ? x0 + k : cx, z = ew ? cz : z0 + k; prop(ZS[11] === cz ? 'palmT' : 'cypress', x, .2, z, R() * 7, R.range(.75, 1.05)); if (ZS[11] === cz) prop('palmL', x, .2, z, 0, 1); }
    for (let k = 13; k < L - 3; k += 32) { const x = ew ? x0 + k : cx, z = ew ? cz : z0 + k; prop('lamp2', x, .2, z, ew ? 0 : Math.PI / 2); W.lampPos.push([x, 8.6, z]); }
  }
  function signal(x, z, a, axis) { prop('signal', x, CURB, z, a); cirCol(x, z, .18); const s = Math.sin(a), c = Math.cos(a); for (const l of ['R', 'Y', 'G']) prop('sig' + axis + l, x, CURB, z, a); }

  // ───── بلوک‌ها ─────
  const district = (i, j) => i >= 7 && i <= 9 && j >= 3 && j <= 7 || i === 10 && j === 4 ? 'down' : j <= 1 ? 'north' : i <= 3 && j >= 6 ? 'ghetto' : i >= 10 && j >= 8 ? 'indus' : j === 10 && i >= 4 ? 'beach' : 'mid';
  W.district = (x, z) => { if (!inCity(x, z)) return z > 740 ? 'ساحل' : x < -900 ? 'راه معدن' : z < -700 ? 'کوهستان' : 'بیرون شهر'; const i = strip(XS, hwX, x)[0], j = strip(ZS, hwZ, z)[0], s = superAt(i, j); return s ? { park: 'میدان آزادگان', port: 'بندر', bazaar: 'بازار بزرگ' }[s.k] : { down: 'مرکز شهر', north: 'بالاشهر', ghetto: 'پایین‌شهر', indus: 'شهرک صنعتی', beach: 'بلوار ساحلی', mid: i < 5 ? 'شهرآرا' : 'خیابان ولی' }[district(Math.min(i, NX - 2), Math.min(j, NZ - 2))]; };
  const SPEC = { '7,2': police, '4,4': hospital, '10,3': dealer, '5,6': gas, '9,9': gas, '2,8': pitch, '12,4': gas };
  function block(i, j, i2, j2, kind) {
    const x0 = XS[i] + hwX(i), x1 = XS[i2 + 1] - hwX(i2 + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j2 + 1] - hwZ(j2 + 1), D = kind || district(i, j), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // پیاده‌رو و جدول
    const g = G('walk', cx, cz); g.box(x0, 0, z0, x1, CURB, z1, 0x9d9a92, 3); G('walk', cx, cz).flat(x0 + .3, z0 + .3, x1 - .3, z1 - .3, CURB + .004, D === 'north' || D === 'down' ? 4 : 3, D === 'ghetto' ? 0xb9ab95 : 0xffffff);
    const ix0 = x0 + WALK, ix1 = x1 - WALK, iz0 = z0 + WALK, iz1 = z1 - WALK;
    G(D === 'park' ? 'grass' : 'yard', cx, cz).flat(ix0, iz0, ix1, iz1, CURB + .012, 5, D === 'indus' || D === 'port' ? 0x9a9a98 : 0xffffff);
    furnish(x0, z0, x1, z1, D);
    if (kind === 'park') return park(ix0, iz0, ix1, iz1); if (kind === 'port') return port(ix0, iz0, ix1, iz1); if (kind === 'bazaar') return bazaar(ix0, iz0, ix1, iz1);
    const sp = SPEC[i + ',' + j]; if (sp) { const mid = iz0 + (iz1 - iz0) * .56; sp(ix0, mid, ix1, iz1, i, j); if (sp !== pitch) lots(ix0, iz0, ix1, mid - 3, D, true); else sp(ix0, iz0, ix1, iz1); return; }
    lots(ix0, iz0, ix1, iz1, D);
  }
  function furnish(x0, z0, x1, z1, D) {
    const run = (ax, az, bx, bz, a) => { const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let n = 0;
      for (let s = 9; s < L - 8; s += 5.4, n++) { const x = ax + dx * s, z = az + dz * s;
        if (n % 6 === 1) { prop('lamp', x, CURB, z, a); W.lampPos.push([x + Math.sin(a) * 2.4, 7, z + Math.cos(a) * 2.4]); cirCol(x, z, .14); prop('pool', x + Math.sin(a) * 2.6, CURB + .03, z + Math.cos(a) * 2.6, 0, 1); }
        else if (n % 2 === 0 && D !== 'indus' && D !== 'port' && R() < (D === 'north' ? .95 : D === 'ghetto' ? .35 : .72)) { const sc = R.range(.75, 1.2); if (D === 'beach') { prop('palmT', x, CURB, z, R() * 7, sc); prop('palmL', x, CURB, z, R() * 7, sc); } else { const k = R() < .7 ? 'A' : 'B'; prop('trunk', x, CURB, z, R() * 7, sc); prop('crown' + k, x, CURB, z, R() * 7, sc); } cirCol(x, z, .22); prop('pit', x, CURB + .01, z); }
        else if (R() < .1) prop(R() < .5 ? 'bench' : 'bin', x - Math.sin(a) * 1.2, CURB, z - Math.cos(a) * 1.2, a); 
        if (n % 3 === 2 && R() < .5 && L > 60) W.parked.push([x + Math.sin(a) * 2.3, z + Math.cos(a) * 2.3, a + Math.PI / 2 + (R() < .5 ? 0 : 0), D]); } };
    const o = 1.1; run(x0 + o, z1 - o, x1 - o, z1 - o, 0); run(x1 - o, z1 - o, x1 - o, z0 + o, Math.PI / 2); run(x1 - o, z0 + o, x0 + o, z0 + o, Math.PI); run(x0 + o, z0 + o, x0 + o, z1 - o, -Math.PI / 2);
  }
  const STY = {
    down: { lot: [27, 44], depth: 40, fl: [9, 26], t: ['glass', 'bronze', 'glass', 'concrete', 'stone'], shop: .8 }, north: { lot: [18, 28], depth: 24, fl: [4, 9], t: ['stone', 'stone', 'cream', 'concrete'], shop: .12 },
    ghetto: { lot: [10, 16], depth: 15, fl: [1, 3], t: ['plaster', 'brick', 'plaster', 'cream'], shop: .3 }, indus: { lot: [30, 50], depth: 38, fl: [2, 3], t: ['metal', 'metal', 'brick'], shop: 0 },
    beach: { lot: [24, 38], depth: 26, fl: [6, 13], t: ['stone', 'cream', 'concrete'], shop: .7 }, mid: { lot: [15, 26], depth: 20, fl: [3, 7], t: ['cream', 'brick', 'cream', 'concrete', 'stone'], shop: .62 },
  };
  function lots(x0, z0, x1, z1, D, one) {
    const s = STY[D], dz = z1 - z0, dx = x1 - x0, dep = Math.min(s.depth, dz / 2 - 2);
    const row = (za, zb, face) => { let x = x0; while (x < x1 - 6) { let w = R.range(...s.lot); if (x1 - x - w < s.lot[0]) w = x1 - x; const gap = D === 'indus' ? 5 : D === 'down' ? 3 : D === 'north' ? 2.5 : R() < .1 ? 4 : 0; bld(x, za, x + w - gap, zb, D, face, s); x += w; } };
    row(z0, z0 + dep, 'n'); row(z1 - dep, z1, 's');
    const a = z0 + dep + 5, b = z1 - dep - 5; if (b - a > 16) { let z = a; const dd = Math.min(s.depth, dx / 2 - 4); while (z < b - 8) { let w = Math.min(R.range(...s.lot), b - z); if (b - z - w < s.lot[0]) w = b - z; bld(x0, z, x0 + dd, z + w - 2, D, 'w', s); bld(x1 - dd, z, x1, z + w - 2, D, 'e', s); z += w; } }
    // حیاط میانی
    for (let k = 0; k < 7; k++) { const x = R.range(x0 + 24, x1 - 24), z = R.range(z0 + dep + 2, z1 - dep - 2); if (!solidAt(x, z, 2.4)) { prop('trunk', x, CURB, z, R() * 7, .9); prop('crownA', x, CURB, z, R() * 7, .9); cirCol(x, z, .22); } }
  }
  const TINT = [0xffffff, 0xf3ebe0, 0xe9e4dc, 0xfaf4ea, 0xe3dccf, 0xf7e9d6];
  function bld(x0, z0, x1, z1, D, face, s, force) {
    const w = x1 - x0, d = z1 - z0; if (w < 5 || d < 5) return; const FH = 3.3, G0 = 4.2, fl = force?.fl ?? Math.round(lerp(s.fl[0], s.fl[1], Math.pow(R(), D === 'down' ? 1.3 : 1.1))), ty = force?.t || R.pick(s.t), col = R.pick(TINT), top = G0 + fl * FH, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const shop = !force?.noshop && R() < s.shop, sm = shop ? 'shop' + R.int(0, 2) : ty === 'glass' || ty === 'bronze' ? ty : ty === 'metal' ? 'metal' : 'doors', so = R.int(0, 3) / 4, uo = R.int(0, 3) / 4, vo = R.int(0, 3) / 4;
    const faces = (a0, b0, a1, b1, f) => { f(a0, b1, a1, b1, a1 - a0, 's'); f(a1, b1, a1, b0, b1 - b0, 'e'); f(a1, b0, a0, b0, a1 - a0, 'n'); f(a0, b0, a0, b1, b1 - b0, 'w'); };
    faces(x0, z0, x1, z1, (ax, az, bx, bz, L, dir) => {
      const n = Math.max(1, Math.round(L / 7)), front = dir === face || shop && (dir === 'e' || dir === 'w'); const gm = front ? sm : ty === 'metal' ? 'metal' : ty === 'glass' || ty === 'bronze' ? ty : 'marble';
      const uv = gm.startsWith('shop') || gm === 'doors' ? [so, 0, so + n / 4, 1] : gm === 'marble' ? [0, 0, L / 5, G0 / 5] : [uo, .02, uo + Math.max(1, Math.round(L / FH)) / 4, .3];
      G(gm, cx, cz).wall(ax, az, bx, bz, CURB, G0, uv, col, .72, 1);
      if (shop && front) { const nx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, nz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, y = 2.95, o = 1.15, cc = R.pick([0xa33a2a, 0x2f5d4a, 0x2f4d78, 0xc98d2c, 0x6d6a63]); for (let k = 0; k < n; k++) if (R() < .5) { const t0 = (k + .1) / n, t1 = (k + .9) / n, X0 = lerp(ax, bx, t0), Z0 = lerp(az, bz, t0), X1 = lerp(ax, bx, t1), Z1 = lerp(az, bz, t1); G('paint', cx, cz).quad([X0 + nx * o, y - .4, Z0 + nz * o], [X1 + nx * o, y - .4, Z1 + nz * o], [X1, y, Z1], [X0, y, Z0], undefined, cc).quad([X1 + nx * o, y - .42, Z1 + nz * o], [X0 + nx * o, y - .42, Z0 + nz * o], [X0, y - .02, Z0], [X1, y - .02, Z1], undefined, 0x3a332c); } }
    });
    // لبه‌ی طبقه‌ی همکف
    if (ty !== 'metal') G('marble', cx, cz).box(x0 - .18, G0 - .1, z0 - .18, x1 + .18, G0 + .22, z1 + .18, 0xe8e2d6, 5);
    const body = (a0, b0, a1, b1, y0, fls, k1 = 1) => { faces(a0, b0, a1, b1, (ax, az, bx, bz, L) => { const n = Math.max(1, Math.round(L / 3.5)); G(ty, cx, cz).wall(ax, az, bx, bz, y0, y0 + fls * FH, [uo, vo, uo + n / 4, vo + fls / 4], col, y0 < 6 ? .86 : 1, k1); }); const Y = y0 + fls * FH; G('roof', cx, cz).flat(a0, b0, a1, b1, Y, 6, 0xffffff); const pc = ty === 'glass' || ty === 'bronze' ? 0x6b7074 : 0xd9d0c0, ph = .95; G('marble', cx, cz).box(a0 - .12, Y - .25, b0 - .12, a1 + .12, Y + ph, b0 + .22, pc, 5).box(a0 - .12, Y - .25, b1 - .22, a1 + .12, Y + ph, b1 + .12, pc, 5).box(a0 - .12, Y - .25, b0 + .22, a0 + .22, Y + ph, b1 - .22, pc, 5).box(a1 - .22, Y - .25, b0 + .22, a1 + .12, Y + ph, b1 - .22, pc, 5); return Y; };
    let Y, a0 = x0, b0 = z0, a1 = x1, b1 = z1;
    if (D === 'down' && fl > 12 && w > 20 && d > 20) { const p = R.int(2, 4), i1 = R.range(2, 4); body(x0, z0, x1, z1, G0, p); a0 += i1; b0 += i1; a1 -= i1; b1 -= i1; const m = Math.round((fl - p) * R.range(.6, .8)); Y = body(a0, b0, a1, b1, G0 + p * FH, m); if (fl - p - m > 1) { const q = R.range(2, 4); a0 += q; b0 += q; a1 -= q; b1 -= q; Y = body(a0, b0, a1, b1, Y, fl - p - m); } if (R() < .5) { prop('mast', (a0 + a1) / 2, Y, (b0 + b1) / 2, 0, R.range(.8, 1.6)); } }
    else Y = body(x0, z0, x1, z1, G0, fl);
    boxCol(x0, z0, x1, z1, top + 1);
    // بام
    const rw = a1 - a0, rd = b1 - b0; if (ty !== 'metal') { const hx = a0 + rw * R.range(.3, .5), hz = b0 + rd * .5; G('marble', cx, cz).box(hx, Y, hz - 1.6, hx + 3.4, Y + 2.7, hz + 1.6, 0xcfc6b5, 5); for (let k = 0; k < Math.min(5, 1 + rw / 8); k++) { const px = R.range(a0 + 1.6, a1 - 1.6), pz = R.range(b0 + 1.6, b1 - 1.6); if (px > hx - 1.5 && px < hx + 5 && Math.abs(pz - hz) < 3) continue; prop(R.pick(D === 'down' ? ['chiller', 'chiller', 'cooler'] : ['tank', 'cooler', 'cooler', 'dish', 'tank']), px, Y, pz, R.pick([0, 1.57, 3.14])); } } else { prop('vent', cx - 4, Y, cz); prop('vent', cx + 5, Y, cz); }
    // بالکن و کولر گازی
    if (['cream', 'brick', 'stone', 'concrete', 'plaster'].includes(ty) && fl > 1 && fl < 14) { const alt = R() < .6; faces(x0, z0, x1, z1, (ax, az, bx, bz, L, dir) => { if (dir !== face && R() < .55) return; const n = Math.max(1, Math.round(L / 3.5)), an = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[dir]; for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const t = (k + .5) / n, X = lerp(ax, bx, t), Z = lerp(az, bz, t), y = G0 + f * FH; if (alt && dir === face && k % 3 === 1 && n > 2) prop('balcony', X, y + .05, Z, an, 1); else if (hash2(X * 3, Z * 7 + f) < .13) prop('ac', X + (bx - ax) / L * 1.35, y + 1, Z + (bz - az) / L * 1.35, an); } }); }
  }
  const poi = (id, name, x, z, icon, o = {}) => W.pois[id] = { id, name, x, z, icon, ...o };
  function sign(text, x, y, z, a, w, h, bg, fg, border) { const m = new T.MeshStandardMaterial({ map: signTexture(text, bg, fg, 512, Math.max(32, Math.round(512 * h / w)), border), roughness: .4 }); m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .15; const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = a; scene.add(o); W.chunks.push(o); o.userData.far = 500; (W.signs ||= []).push(m); G('prop', x, z).rbox(x - Math.sin(a) * .1, y - h / 2 - .08, z - Math.cos(a) * .1, w + .16, h + .16, .14, a, 0x2b2d30); return o; }

  // ───── مکان‌های ویژه ─────
  function police(x0, z0, x1, z1) { bld(x0 + 8, z0 + 2, x1 - 8, z0 + 26, 'mid', 's', STY.mid, { fl: 4, t: 'concrete', noshop: 1 }); const cx = (x0 + x1) / 2; sign('کلانتری مرکز', cx, 5.6, z0 + 26.4, 0, 16, 2.6, '#0c3f7d', '#ffffff', 1); flat('asphalt', x0, z0 + 28, x1, z1, 9); poi('police', 'کلانتری', cx, z1 + 2, '⛨', { hidden: 1 }); for (let k = 0; k < 4; k++) W.parked.push([x0 + 14 + k * 5, z1 - 9, 0, 'police']); prop('flag', x1 - 10, CURB, z1 - 3); }
  function hospital(x0, z0, x1, z1) { bld(x0 + 4, z0 + 1, x1 - 4, z0 + 27, 'mid', 's', STY.mid, { fl: 6, t: 'stone', noshop: 1 }); const cx = (x0 + x1) / 2; sign('بیمارستان مهر', cx, 5.8, z0 + 27.5, 0, 17, 2.8, '#ffffff', '#c01f2e', 1); flat('asphalt', x0, z0 + 29, x1, z1, 9); poi('hospital', 'بیمارستان', cx, z1 + 2, '✚', { hidden: 1 }); G('prop', cx, z0).box(cx - 6, 4.3, z0 + 27, cx + 6, 4.6, z0 + 35, 0xe8e8e8, 1, true); for (const s of [-5.6, 5.6]) { G('prop', cx, z0).box(cx + s - .2, 0, z0 + 34.4, cx + s + .2, 4.3, z0 + 34.8, 0xd0d0d0); cirCol(cx + s, z0 + 34.6, .3); } }
  function flat(m, x0, z0, x1, z1, s) { G(m, (x0 + x1) / 2, (z0 + z1) / 2).flat(x0, z0, x1, z1, CURB + .02, s); }
  function dealer(x0, z0, x1, z1) {
    const a = z0 + 4, b = z0 + 26, g = G('prop', (x0 + x1) / 2, a), X0 = x0 + 10, X1 = x1 - 10; g.box(X0, CURB, a, X1, .4, b, 0xf2f2ee); g.box(X0 - 1, 6.2, a - 1, X1 + 1, 7.4, b + 2.5, 0xf4f4f1, 1, true); G('marble', X0, a).box(X0, .4, a, X1, 6.2, a + .5, 0xffffff, 4);
    M.showGlass = new T.MeshPhysicalMaterial({ color: 0xbfd6dc, transparent: true, opacity: .22, roughness: .04, metalness: .2, depthWrite: false }); for (const [w, x, z, r] of [[X1 - X0, (X0 + X1) / 2, b, 0], [b - a, X0, (a + b) / 2, Math.PI / 2], [b - a, X1, (a + b) / 2, Math.PI / 2]]) { const o = new T.Mesh(new T.PlaneGeometry(w, 5.8), M.showGlass); o.position.set(x, 3.3, z); o.rotation.y = r; M.showGlass.side = T.DoubleSide; scene.add(o); }
    for (let k = 0; k <= 8; k++) { const x = lerp(X0, X1, k / 8); g.box(x - .09, .4, b - .09, x + .09, 6.2, b + .09, 0x4b5054); } boxCol(X0, a, X1, b, 7); sign('نمایشگاه خودرو پایتخت', (X0 + X1) / 2, 6.8, b + 2.56, 0, 26, 1.1, '#f4f4f1', '#1b2a4a'); flat('asphalt', x0, b + 2, x1, z1, 9);
    W.show = [0, 1, 2, 3].map(k => [lerp(X0 + 9, X1 - 9, k / 3), (a + b) / 2 + 1, .5]); W.dealerOut = [x0 + 18, z1 - 6]; poi('dealer', 'نمایشگاه خودرو', (x0 + x1) / 2, b + 7, '🚗', { label: 'خرید ماشین' }); for (let k = 0; k < 4; k++) W.parked.push([x1 - 12 - k * 4.5, z1 - 7, 0, 'mid']);
  }
  let gasN = 0;
  function gas(x0, z0, x1, z1) {
    flat('asphalt', x0, z0, x1, z1, 9); const cx = (x0 + x1) / 2, cz = z0 + (z1 - z0) * .56, g = G('prop', cx, cz); g.box(cx - 15, 5.2, cz - 8, cx + 15, 6.3, cz + 8, 0xf5f5f0, 1, true); g.box(cx - 15.05, 5.5, cz - 8.05, cx + 15.05, 6, cz + 8.05, 0x0e7a4a); G('neon', cx, cz).box(cx - 13, 5.12, cz - 2, cx + 13, 5.18, cz + 2, 0xfff6e0, 1, true);
    for (const x of [-10, 0, 10]) { g.box(cx + x - .3, 0, cz - .3, cx + x + .3, 5.2, cz + .3, 0xc9ccd0); g.box(cx + x - 1, CURB, cz - 2.6, cx + x + 1, .4, cz + 2.6, 0xd9b52c); for (const s of [-1.7, 1.7]) { g.box(cx + x - .45, .4, cz + s - .35, cx + x + .45, 2.1, cz + s + .35, 0xe9e9e4); g.box(cx + x - .46, 1.4, cz + s - .3, cx + x + .46, 1.85, cz + s + .3, 0x20262a); } boxCol(cx + x - .7, cz - 2.2, cx + x + .7, cz + 2.2, 2); }
    bld(cx - 10, z0, cx + 10, z0 + 9, 'mid', 's', STY.mid, { fl: 0, t: 'concrete' }); sign('پمپ بنزین', cx, 5.75, cz + 8.1, 0, 7, .95, '#0e7a4a', '#ffffff'); const n = gasN++; poi('gas' + n, 'پمپ بنزین', cx + 5, z0 + 12, '⛽', { label: 'تعمیر، رنگ یا دزدی', kind: 'gas' });
  }
  function pitch(x0, z0, x1, z1) {
    if (W._pitch) return; W._pitch = 1; lots(x0, z0, x1, z0 + 34, 'ghetto', true); const a = z0 + 42, g = G('mark', x0, a); G('paint', x0, a).flat(x0 + 2, a, x1 - 2, z1 - 2, CURB + .03, 1, 0xb08a5a); const c = 0xf2ead8, y = CURB + .035, L = (p, q, r, s) => G('mark', x0, a).flat(p, q, r, s, y, 1, c); L(x0 + 6, a + 3, x1 - 6, a + 3.2); L(x0 + 6, z1 - 5.2, x1 - 6, z1 - 5); L(x0 + 6, a + 3, x0 + 6.2, z1 - 5); L(x1 - 6.2, a + 3, x1 - 6, z1 - 5); L((x0 + x1) / 2 - .1, a + 3, (x0 + x1) / 2 + .1, z1 - 5);
    const cz = (a + z1) / 2 - 1; for (const x of [x0 + 6, x1 - 6]) { const h = G('prop', x, cz); h.tube(x, 0, cz - 3.6, x, 2.5, cz - 3.6, .07, .07, 6, 0xffffff).tube(x, 0, cz + 3.6, x, 2.5, cz + 3.6, .07, .07, 6, 0xffffff).tube(x, 2.5, cz - 3.6, x, 2.5, cz + 3.6, .07, .07, 6, 0xffffff); } W.pitch = [(x0 + x1) / 2, cz];
  }
  function park(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, disc = (r, y, m, s = 4) => { const g = G(m, cx, cz), N = 56; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; g.quad([cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx, y, cz], [0, 0, 1, 1]); const q = g.u.length - 8; [[0, 0], [Math.cos(b), Math.sin(b)], [Math.cos(a), Math.sin(a)], [0, 0]].forEach((p, k) => { g.u[q + k * 2] = p[0] * r / s; g.u[q + k * 2 + 1] = p[1] * r / s; }); } };
    const p = (a, b, c, d) => G('paver', (a + c) / 2, (b + d) / 2).flat(a, b, c, d, CURB + .03, 3); p(cx - 5, z0, cx + 5, z1); p(x0, cz - 5, x1, cz + 5); disc(46, CURB + .04, 'paver');
    // برج میدان: بنای مرمری هشت‌پر با گنبد فیروزه‌ای
    const pr = []; for (let k = 0; k <= 34; k++) { const t = k / 34, y = t * 54; pr.push([4.6 + 12.5 * Math.pow(1 - t, 3.4) + 4.4 * Math.pow(t, 5), y + .5]); }
    const tower = new Geo().lathe(pr, 96, 0xffffff, true, (a, y) => { const t = y / 54, k = Math.pow(Math.abs(Math.cos(a * 4)), .55); return lerp(1, .56 + .5 * k, 1 - t * .55); }, 14); G('marble', cx, cz).add(tower, new T.Matrix4().setPosition(cx, CURB, cz));
    const tq = 0x1aa6a0; G('prop', cx, cz).add(new Geo().lathe([[9.4, 0, 0xf4eee0], [9.6, 1.2, 0xf4eee0], [8.4, 1.3, tq], [8.4, 3.4, tq], [7.6, 3.5, 0xf4eee0], [6.4, 4, tq], [6.9, 6, tq], [6.2, 8.6, tq], [4, 11, tq], [1.4, 13, tq], [.25, 14.4, 0xd9b04a], [.12, 18, 0xd9b04a]], 48, tq), new T.Matrix4().setPosition(cx, 54.4, cz)); G('neon', cx, cz).add(new Geo().lathe([[8.55, 0], [8.55, .35]], 48, 0x7ff5ea), new T.Matrix4().setPosition(cx, 56.6, cz));
    cirCol(cx, cz, 13.5, 60); W.monument = [cx, cz];
    // حوض
    const ring = (r0, r1, y0, y1, c) => G('marble', cx, cz).add(new Geo().lathe([[r0, y0], [r0, y1], [r1, y1], [r1, y0]].reverse(), 64, c, false, null, 20), new T.Matrix4().setPosition(cx, CURB, cz)); ring(33, 34, 0, .55, 0xffffff); ring(23, 24, 0, .55, 0xffffff); const wm = new T.Mesh(new T.RingGeometry(24, 33, 64), M.water); wm.rotation.x = -Math.PI / 2; wm.position.set(cx, .5, cz); scene.add(wm); { const u = wm.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 9); }
    W.fountains = []; for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * 6.2832; cirCol(cx + Math.cos(a) * 28.5, cz + Math.sin(a) * 28.5, 5.6, 1); W.fountains.push([cx + Math.cos(a) * 28.5, .5, cz + Math.sin(a) * 28.5]); }
    for (let k = 0; k < 230; k++) { const x = R.range(x0 + 5, x1 - 5), z = R.range(z0 + 5, z1 - 5), d = dist(x, z, cx, cz); if (d < 52 || Math.abs(x - cx) < 9 || Math.abs(z - cz) < 9 || solidAt(x, z, 3)) continue; const s = R.range(.9, 1.55), t = R(); if (t < .22) { prop('pine', x, CURB, z, R() * 7, s); } else if (t < .4) prop('cypress', x, CURB, z, R() * 7, s * 1.1); else { prop('trunk', x, CURB, z, R() * 7, s); prop(R() < .6 ? 'crownA' : 'crownB', x, CURB, z, R() * 7, s); } cirCol(x, z, .3); }
    for (let k = 0; k < 1100; k++) { const x = R.range(x0 + 1, x1 - 1), z = R.range(z0 + 1, z1 - 1); if (dist(x, z, cx, cz) < 47 || Math.abs(x - cx) < 5.6 || Math.abs(z - cz) < 5.6) continue; prop('tuft', x, CURB, z, R() * 7, R.range(.7, 1.4)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832 + .13; prop('bench', cx + Math.cos(a) * 42, CURB, cz + Math.sin(a) * 42, -a - Math.PI / 2); const b = a + .26; const lx = cx + Math.cos(b) * 44, lz = cz + Math.sin(b) * 44; prop('lamp', lx, CURB, lz, -b - Math.PI / 2); W.lampPos.push([lx, 7, lz]); cirCol(lx, lz, .14); prop('pool', lx, CURB + .06, lz); }
    for (const [dx, dz] of [[-60, -60], [62, 58], [-64, 62], [60, -62]]) { const bx = cx + dx, bz = cz + dz; G('paint', bx, bz).flat(bx - 7, bz - 3, bx + 7, bz + 3, CURB + .035, 1, 0x6b4a32); for (let k = 0; k < 70; k++) prop('flower', bx + R.range(-6.6, 6.6), CURB, bz + R.range(-2.7, 2.7), R() * 7, R.range(.7, 1.2), R.pick([0xd8344a, 0xf2c531, 0xf3f0ea, 0xb44bb0])); }
  }
  function bazaar(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = { ...STY.mid, fl: [1, 2], shop: 1, t: ['cream', 'brick'], lot: [16, 22], depth: 18 }; const dep = 18; let x = x0; while (x < x1 - 6) { const w = Math.min(22, x1 - x); if (Math.abs(x + w / 2 - cx) > 14) { bld(x, z0, x + w, z0 + dep, 'mid', 'n', s); bld(x, z1 - dep, x + w, z1, 'mid', 's', s); } x += w; } let z = z0 + dep + 6; while (z < z1 - dep - 10) { const w = Math.min(20, z1 - dep - 6 - z); if (Math.abs(z + w / 2 - cz) > 12) { bld(x0, z, x0 + dep, z + w, 'mid', 'w', s); bld(x1 - dep, z, x1, z + w, 'mid', 'e', s); } z += w; }
    G('paver', cx, cz).flat(x0 + dep, z0 + dep, x1 - dep, z1 - dep, CURB + .03, 3); G('paver', cx, cz).flat(cx - 11, z0, cx + 11, z1, CURB + .034, 3);
    // سردر و تیمچه‌ی گنبددار
    const g = G('cream', cx, cz), p = G('prop', cx, cz), tq = 0x1c9d9a, hall = (a, b, c, d, h) => { G('marble', cx, cz).box(a, CURB, b, c, h, d, 0xe9cf9f, 4); boxCol(a, b, c, d, h); };
    hall(cx - 17, cz - 17, cx + 17, cz + 17, 9); p.add(new Geo().lathe([[11, 0, 0xe9cf9f], [11, 3.4, 0xe9cf9f], [11.3, 3.5, 0xf6efe0], [11.3, 4.2, 0xf6efe0], [10.6, 4.3, tq], [11.4, 7, tq], [10.6, 10.5, tq], [8, 14, tq], [4, 17, tq], [.9, 18.6, tq], [.2, 19.4, 0xd9b04a], [.1, 22.6, 0xd9b04a]], 48, tq), new T.Matrix4().setPosition(cx, 9, cz));
    for (const [dx, dz, a] of [[0, 17.2, 0], [17.2, 0, Math.PI / 2], [0, -17.2, Math.PI], [-17.2, 0, -Math.PI / 2]]) { const iw = new Geo(); iw.box(-5.6, 0, -.4, 5.6, 11.6, .6, 0x17807f, 1, true).box(-5, .2, .6, 5, 11, .72, 0xe8d3a4); const N = 12, arch = k => { const t = k / N * 2 - 1; return [t * 3.6, 5.6 + 3.6 * Math.pow(1 - Math.abs(t), .55)]; }; for (let k = 0; k < N; k++) { const [a0, b0] = arch(k), [a1, b1] = arch(k + 1); iw.quad([a0, .2, .74], [a1, .2, .74], [a1, b1, .74], [a0, b0, .74], undefined, 0x2a211a); iw.quad([a0, b0, .78], [a1, b1, .78], [a1 * 1.08, b1 + .45, .78], [a0 * 1.08, b0 + .45, .78], undefined, 0x1fb0aa); } for (let k = 0; k < 9; k++) for (const sx of [-4.5, 4.5]) iw.box(sx - .3, 1 + k * 1.1, .72, sx + .3, 1.7 + k * 1.1, .78, k % 2 ? 0x1c5fa0 : 0x1fb0aa); p.add(iw, new T.Matrix4().makeRotationY(a).setPosition(cx + dx, CURB, cz + dz)); }
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.2832, r = 30, X = cx + Math.cos(a) * r, Z = cz + Math.sin(a) * r * 1.6; if (!solidAt(X, Z, 2.2)) { prop('stall', X, CURB, Z, -a - Math.PI / 2, 1, R.pick([0xb53a2a, 0x1f7a6c, 0xd9a12f, 0x35548c, 0xe9e2d2])); boxCol(X - 1.2, Z - 1.2, X + 1.2, Z + 1.2, 2.4); } }
    poi('gun', 'اسلحه‌فروشی', cx, z1 + 2.5, '🔫', { label: 'خرید اسلحه' }); poi('food', 'کبابی حاج رضا', cx - 30, z0 - 2.5, '🍢', { label: 'غذا و نوشیدنی' });
  }
  const CC = [0xb5402c, 0x2b5f8f, 0x3d7a55, 0xd08a2a, 0x8b9194, 0x6c3a30, 0xe0dccf];
  function port(x0, z0, x1, z1) {
    flat('asphalt', x0, z0, x1, z1, 9); const q = G('walk', 750, 800); q.box(PORT.x0, -4, z1 + 4, PORT.x1, CURB, PORT.z1, 0xb9b6ae, 4);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = x0 + 34 + c * 25, z = z0 + 34 + r * 34; if (r === 2 && c > 3 && c < 6) continue; const n = R.int(1, 4); for (let k = 0; k < n; k++) for (const s of [0, 1]) prop('container', x, CURB + k * 2.6, z + s * 2.7, R() < .05 ? .06 : 0, 1, R.pick(CC)); boxCol(x - 6.1, z - 1.3, x + 6.1, z + 4, n * 2.6); }
    for (const x of [670, 760, 850]) { crane(x, 828); } ship(750, 868);
    bld(x0 + 2, z0 + 2, x0 + 50, z0 + 24, 'indus', 'n', STY.indus, { fl: 3, t: 'metal' }); bld(x1 - 60, z0 + 2, x1 - 4, z0 + 24, 'indus', 'n', STY.indus, { fl: 3, t: 'metal' });
    poi('auction', 'مزایده کانتینر', x0 + 34 + 4.5 * 25, z0 + 105, '📦', { label: 'شرکت در مزایده' });
  }
  function crane(x, z) { const g = G('prop', x, z), c = 0xd8572a, L = (a, b, d, e, f, h, r = .45) => g.tube(x + a, b, z + d, x + e, f, z + h, r, r, 6, c); for (const s of [-7, 7]) { L(s, 0, -8, s, 30, -8, .6); L(s, 0, 8, s, 30, 8, .6); L(s, 12, -8, s, 12, 8); L(s, 30, -8, s, 30, 8); L(s, 12, -8, s, 30, 8, .25); cirCol(x + s, z - 8, .8, 30); cirCol(x + s, z + 8, .8, 30); } L(-7, 30, -8, 7, 30, -8); L(-7, 30, 8, 7, 30, 8); L(-3, 31, -24, -3, 31, 48, .5); L(3, 31, -24, 3, 31, 48, .5); L(0, 44, 2, 0, 31, 46, .2); L(0, 44, 2, 0, 31, -22, .2); L(-7, 30, 0, 0, 44, 2, .4); L(7, 30, 0, 0, 44, 2, .4); g.box(x - 2, 27, z + 22, x + 2, 30, z + 26, 0xf0efe9, 1, true); g.tube(x, 28, z + 32, x, 13, z + 32, .06, .06, 4, 0x222222); g.box(x - 6, 12.6, z + 30.8, x + 6, 13, z + 33.2, 0xe0b020); }
  function ship(x, z) { const g = G('prop', x, z), h = new Geo(), st = 26, sec = t => { const w = 11 * Math.pow(1 - Math.pow(Math.max(0, t * 2 - 1.25) / .75, 2), .5) || 0; return Math.max(.05, w) * smooth(0, .06, t + .03); }; for (let k = 0; k < st; k++) { const a = k / st, b = (k + 1) / st, xa = (a - .5) * 170, xb = (b - .5) * 170, wa = sec(a), wb = sec(b), up = t => 9 + Math.pow(Math.max(0, t - .75) * 4, 2) * 3.4; for (const s of [-1, 1]) { const q = (y0a, y1a, y0b, y1b, k0, k1, c) => { const A = [xa, y0a, s * wa * k0], B = [xb, y0b, s * wb * k0], C = [xb, y1b, s * wb * k1], D = [xa, y1a, s * wa * k1]; s > 0 ? h.quad(A, B, C, D, undefined, c) : h.quad(B, A, D, C, undefined, c); }; q(-3, 1, -3, 1, .8, .92, 0x8c2f22); q(1, up(a), 1, up(b), .92, 1, 0x20394f); } h.quad([xa, up(a) - .8, wa], [xb, up(b) - .8, wb], [xb, up(b) - .8, -wb], [xa, up(a) - .8, -wa], undefined, 0x6d5a4a); } h.box(-78, 8, -8, -62, 26, 8, 0xeeeae0).box(-80, 22, -10.5, -64, 25, 10.5, 0xf5f3ec).box(-61.9, 22.6, -8, -61.8, 24.4, 8, 0x1b252c).box(-76, 26, -2, -70, 33, 2, 0xc23b2b); g.add(h, new T.Matrix4().setPosition(x, SEA + .4, z)); for (let a = 0; a < 8; a++) for (let b = -3; b <= 3; b++) { const n = R.int(1, 4); for (let k = 0; k < n; k++) prop('container', x - 50 + a * 13, 7.6 + k * 2.6, z + b * 2.7, 0, 1, R.pick(CC)); } }

  function buildOutside() {
    // برج مخابرات در بالاشهر
    const tx = -170, tz = -770, ty = terrain(tx, tz) - 2, pr = [[13, 0], [9, 10], [6.2, 40], [5, 100], [4.4, 158]], pod = [[4.4, 156, 0xd9d4c9], [10, 163, 0xd9d4c9], [15, 168, 0x46555e], [16, 173, 0x46555e], [16, 174, 0xe8e4da], [13.5, 175, 0xe8e4da], [13, 183, 0x46555e], [9, 184, 0xe8e4da], [8, 192, 0xe8e4da], [3, 193, 0xe8e4da], [2.2, 215, 0xc33a2c], [1.5, 216, 0xf0eee8], [1.2, 238, 0xf0eee8], [.5, 239, 0xc33a2c], [.25, 262, 0xc33a2c]];
    G('prop', tx, tz).add(new Geo().lathe(pr, 24, 0xcac3b4).lathe(pod, 32, 0xffffff), new T.Matrix4().setPosition(tx, ty, tz)); G('neon', tx, tz).add(new Geo().lathe([[16.1, 170], [16.1, 172]], 32, 0xffe2a8).lathe([[13.2, 178], [13.2, 181]], 32, 0x9fe8ff), new T.Matrix4().setPosition(tx, ty, tz)); cirCol(tx, tz, 13, 200);
    // درختان تپه‌ها
    for (let k = 0; k < 2600; k++) { const x = R.range(-1500, 1500), z = R.range(-1500, 700); if (inCity(x, z) || x > -915 && x < 915 && z > -716) continue; const f = fbm(x * .006 + 3, z * .006, 3), h = terrain(x, z), hunt = dist(x, z, 540, -1090) < 260; if (h > 210 || f < (hunt ? .3 : x < -930 ? .62 : .47) || trails.some(t => t.P.some((p, i) => dist(x, z, p[0], p[2]) < (i === t.P.length - 1 ? t.end * .8 : 11)))) continue; const s = R.range(.9, 1.7); prop(R() < .75 ? 'pine' : 'cypress', x, h - .2, z, R() * 7, s); if (Math.abs(x) < 1300) cirCol(x, z, .3); }
    for (let k = 0; k < 700; k++) { const x = R.range(-1500, 1500), z = R.range(-1500, 600); if (x > -925 && x < 925 && z > -725 || trails.some(t => t.P.some(p => dist(x, z, p[0], p[2]) < 9))) continue; const s = R.range(.5, 2.6), a = R() * 7; prop('rock', x, terrain(x, z) - .2 * s, z, a, s); if (s > 1.2) cirCol(x, z, s * .8, s); }
    // معدن
    const [mx, , mz] = trails[1].P.at(-1); W.mine = []; for (let k = 0; k < 14; k++) { const a = 1.7 + k * .22, r = 46 + (k % 3) * 9, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, y = terrain(x, z); W.mine.push([x, y, z]); prop('ore', x, y - .3, z, a * 3, 1.6 + (k % 3) * .3); cirCol(x, z, 1.7, 3); }
    poi('mine', 'معدن سنگ', mx + 14, mz + 8, '⛏', { label: 'شغل معدنچی' }); bld(mx + 26, mz - 40, mx + 44, mz - 28, 'indus', 's', STY.indus, { fl: 0, t: 'metal' });
    const [hx, , hz] = trails[2].P.at(-1); W.hunt = [hx, hz]; poi('hunt', 'شکارگاه', hx - 6, hz + 40, '🦌', { label: 'شغل شکارچی' }); G('prop', hx, hz).add(cabin(), new T.Matrix4().makeRotationY(.4).setPosition(hx - 22, terrain(hx - 22, hz + 42), hz + 42)); boxCol(hx - 27, hz + 38, hx - 17, hz + 46, 5, terrain(hx - 22, hz + 42));
    const [bx, by, bz] = trails[0].P.at(-1); W.view = [bx, by, bz]; for (let k = -4; k <= 4; k++) { const x = bx + k * 5, z = bz + 22; prop('bench', x, terrain(x, z), z, 0); }
    // ساحل
    for (let k = 0; k < 150; k++) { const x = R.range(-880, 560), z = R.range(768, 800); prop('umbrella', x, terrain(x, z), z, R() * 7, 1, R.pick([0xd8402f, 0x1c8f8a, 0xf0c22e, 0xf2efe6, 0x2f5f9e])); }
    for (let k = 0; k < 90; k++) { const x = R.range(-890, 570), z = R.range(757, 764), s = R.range(.8, 1.15); prop('palmT', x, terrain(x, z), z, R() * 7, s); prop('palmL', x, terrain(x, z), z, R() * 7, s); cirCol(x, z, .25); }
    const g = G('prop', -160, 790); g.box(-164, -4, 752, -156, .35, 905, 0x8a6a48, 2); W.pier = [-160, 900]; for (let z = 760; z < 905; z += 9) for (const x of [-163.6, -156.4]) { g.tube(x, -6, z, x, 1.4, z, .16, .14, 6, 0x5e4630); } g.box(-163.8, 1.1, 752, -163.6, 1.3, 905, 0x6d5236).box(-156.4, 1.1, 752, -156.2, 1.3, 905, 0x6d5236);
    // تابلوی بزرگراه و بیلبورد
    for (const [x, z, a, t, c] of [[-220, -10, 0, 'مرکز شهر ◄    ► شهرآرا', '#0b6a3f'], [160, -110, Math.PI, 'بالاشهر    کوهستان', '#0b6a3f'], [600, 270, 0, 'بازار    بندر', '#0b4f9a'], [-600, 280, 0, 'پایین‌شهر    ساحل', '#0b6a3f'], [-600, -470, Math.PI, 'بام شهر', '#0b4f9a']]) { gantry(x, z, a, t, c); }
    const ads = [['چای دبش، حال خوش', '#a5231c', '#ffe9b8'], ['لاستیک پَهن؛ نچسب به آسفالت، بچسب به جاده', '#f0b81c', '#17181a'], ['پیکو ۵۷؛ هنوز روشن می‌شود', '#e8e0cf', '#8a2a1a'], ['دوغ چَه‌چَه', '#0f7a78', '#ffffff'], ['وام فوری با سه ضامن کارمند', '#20304d', '#f7d25a']]; let q = 0; for (const [x, z, a] of [[-200, 82, .5], [180, -285, -.4], [620, 90, .5], [-580, -165, .3], [320, 345, .2], [-80, 625, 0], [60, -430, 2.8]]) { const [t, b, f] = ads[q++ % 5], gg = G('prop', x, z); if (solidAt(x, z, 1)) { gg.tube(x, 4, z, x, 9, z, .3, .3, 8, 0x55595c); } else { gg.tube(x, 0, z, x, 9, z, .35, .3, 8, 0x55595c); cirCol(x, z, .4); } sign(t, x, 12, z, a, 13, 5.4, b, f); sign(t, x - Math.sin(a) * .5, 12, z - Math.cos(a) * .5, a + Math.PI, 13, 5.4, b, f); }
  }
  function gantry(x, z, a, t, c) { const g = G('prop', x, z), w = 12.4; for (const s of [-w, w]) { g.tube(x + s, 0, z, x + s, 7.6, z, .2, .18, 8, 0x8d9499); cirCol(x + s, z, .3); } g.tube(x - w, 7.2, z, x + w, 7.2, z, .16, .16, 6, 0x8d9499).tube(x - w, 6.4, z, x + w, 6.4, z, .12, .12, 6, 0x8d9499); sign(t, x, 7, z + Math.cos(a) * .4, a, 11, 2.3, c, '#ffffff', 1); }
  function cabin() { const g = new Geo(), c = 0x7a5534; for (let k = 0; k < 9; k++) g.box(-4, k * .32, -3, 4, k * .32 + .3, 3, k % 2 ? c : 0x6d4a2c); g.quad([-4.6, 2.7, 3.7], [4.6, 2.7, 3.7], [4.6, 5, 0], [-4.6, 5, 0], undefined, 0x5b2f22).quad([4.6, 2.7, -3.7], [-4.6, 2.7, -3.7], [-4.6, 5, 0], [4.6, 5, 0], undefined, 0x5b2f22); g.quad([4, 2.8, 3], [4, 2.8, -3], [4, 4.8, 0], [4, 4.8, 0], undefined, c).quad([-4, 2.8, -3], [-4, 2.8, 3], [-4, 4.8, 0], [-4, 4.8, 0], undefined, c).box(-.6, 0, 3, .6, 2.1, 3.06, 0x3a281a).box(1.6, 1, 3, 3, 2, 3.06, 0xf0c878); return g; }

  function buildPOIs() {
    const side = (i, j, s, t = .5) => { const x0 = XS[i] + hwX(i), x1 = XS[i + 1] - hwX(i + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j + 1] - hwZ(j + 1); return s === 's' ? [lerp(x0, x1, t), z1 - 2.6] : s === 'n' ? [lerp(x0, x1, t), z0 + 2.6] : s === 'e' ? [x1 - 2.6, lerp(z0, z1, t)] : [x0 + 2.6, lerp(z0, z1, t)]; };
    poi('taxi', 'تاکسیرانی', ...side(6, 5, 's', .3), '🚕', { label: 'شغل راننده تاکسی' }); poi('shooti', 'گاراژ شوتی', ...side(11, 7, 'w', .4), '🏁', { label: 'بار قاچاق' }); poi('jewel', 'طلافروشی نگین', ...side(9, 4, 's', .4), '💎', { label: 'دزدی طلا', kind: 'jewel' });
    poi('house0', 'اتاق پایین‌شهر', ...side(3, 7, 's', .3), '🏠', { kind: 'house', price: 18e6, tier: 0 }); poi('house1', 'آپارتمان شهرآرا', ...side(3, 3, 's', .5), '🏠', { kind: 'house', price: 95e6, tier: 1 }); poi('house2', 'سوئیت ساحلی', ...side(6, 10, 's', .5), '🏠', { kind: 'house', price: 240e6, tier: 2 }); poi('house3', 'پنت‌هاوس مرکز شهر', ...side(8, 5, 'w', .5), '🏠', { kind: 'house', price: 650e6, tier: 3 });
    [['محله‌ی سیمان', 0, 7], ['کوچه‌ی باغ', 1, 9], ['ته خط', 3, 9], ['زمین خاکی', 2, 8], ['پشت کارخانه', 1, 6]].forEach(([n, i, j], k) => { const [x, z] = side(i, j, 's', .5); W.zones.push({ id: k, name: n, x, z, x0: XS[i], x1: XS[i + 1], z0: ZS[j], z1: ZS[j + 1] }); });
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
  W.nearest = nearest;
  function route(x, z, tx, tz) {
    const s = nearest(x, z), t = nearest(tx, tz), D = new Map([[s.id, 0]]), P = new Map(), open = new Set([s.id]), done = new Set();
    while (open.size) { let c = -1, b = 1e9; for (const o of open) { const n = W.nodes[o], f = D.get(o) + dist(n.x, n.z, t.x, t.z); if (f < b) { b = f; c = o; } } if (c === t.id) break; open.delete(c); done.add(c); for (const [e, w] of W.nodes[c].e) { if (done.has(e)) continue; const d = D.get(c) + w; if (d < (D.get(e) ?? 1e9)) { D.set(e, d); P.set(e, c); open.add(e); } } }
    const r = []; let c = t.id; while (c !== undefined) { r.unshift([W.nodes[c].x, W.nodes[c].z]); c = P.get(c); }
    // حذف برگشت بی‌خود در ابتدا و انتها
    if (r.length > 1 && (r[1][0] - r[0][0]) * (x - r[0][0]) + (r[1][1] - r[0][1]) * (z - r[0][1]) > 0) r.shift(); const n = r.length; if (n > 1 && (r[n - 2][0] - r[n - 1][0]) * (tx - r[n - 1][0]) + (r[n - 2][1] - r[n - 1][1]) * (tz - r[n - 1][1]) > 0) r.pop();
    return r;
  }

  function drawMap(c, S) { // نقشه‌ی دوبعدی؛ برد: ۲۸۰۰ متر
    const k = S / 2800, X = x => (x + 1400) * k, Z = z => (z + 1600) * k; c.fillStyle = '#8f8a68'; c.fillRect(0, 0, S, S); const g = c.createLinearGradient(0, 0, 0, Z(-700)); g.addColorStop(0, '#a9a69e'); g.addColorStop(1, '#8f8a68'); c.fillStyle = g; c.fillRect(0, 0, S, Z(-700)); c.fillStyle = '#d9c79a'; c.fillRect(0, Z(757), S, S); c.fillStyle = '#3c7f92'; c.fillRect(0, Z(812), S, S);
    c.fillStyle = '#4a4f55'; c.fillRect(X(-906), Z(-706), 1812 * k, 1457 * k); c.strokeStyle = '#4a4f55'; c.lineWidth = 12 * k; c.lineJoin = 'round'; for (const t of trails) { c.beginPath(); t.P.forEach((p, i) => i ? c.lineTo(X(p[0]), Z(p[2])) : c.moveTo(X(p[0]), Z(p[2]))); c.stroke(); c.fillStyle = '#7b7257'; c.beginPath(); c.arc(X(t.P.at(-1)[0]), Z(t.P.at(-1)[2]), t.end * k * .8, 0, 7); c.fill(); }
    const COL = { down: '#b9bfc6', north: '#c3cbb1', ghetto: '#cdb596', indus: '#a9adb0', beach: '#d9cfae', mid: '#cfc8ba', park: '#7fa562', port: '#9aa0a5', bazaar: '#dcbf85' };
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { const s = superAt(i, j); if (s && (i !== s.a || j !== s.c)) continue; const i2 = s ? s.b : i, j2 = s ? s.d : j, x0 = XS[i] + hwX(i), x1 = XS[i2 + 1] - hwX(i2 + 1), z0 = ZS[j] + hwZ(j), z1 = ZS[j2 + 1] - hwZ(j2 + 1); c.fillStyle = COL[s?.k || district(i, j)]; c.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); }
    c.fillStyle = 'rgba(60,50,40,.2)'; const seen = new Set(); for (const l of W.colliders.values()) for (const b of l) if (!b.r && !seen.has(b) && b.h > 2) { seen.add(b); c.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); }
    c.fillStyle = '#9aa0a5'; c.fillRect(X(PORT.x0), Z(757), 283 * k, 88 * k); c.fillStyle = '#8a6a48'; c.fillRect(X(-164), Z(752), 8 * k, 153 * k);
  }
  W.mapScale = 2800; W.mapOff = [1400, 1600];

  let lodT = 0;
  function update(dt, cam, time, night) {
    W.night = night; if (W.wt) W.wt.value = time; if (W.wind) W.wind.value = time;
    W.foam.position.z = 815 + Math.sin(time * .5) * 1.6; M.foam.opacity = .3 + Math.sin(time * .5 + 1) * .14;
    const e = smooth(.25, .75, night); for (const m of M.facades) m.emissiveIntensity = e * .95; M.neon.emissiveIntensity = .15 + e * 2.4; M.pool.opacity = e * .42; M.lampHead.emissiveIntensity = .1 + e * 5; for (const s of W.signs) s.emissiveIntensity = .1 + e * .75;
    const ph = time % 24, st = ph < 10 ? 0 : ph < 12 ? 1 : ph < 22 ? 2 : 3; W.phase = st; const set = (ax, l, on) => M['sig' + ax + l].emissiveIntensity = on ? 3.2 : .06; set(0, 'G', st === 0); set(0, 'Y', st === 1); set(0, 'R', st > 1); set(1, 'G', st === 2); set(1, 'Y', st === 3); set(1, 'R', st < 2);
    lodT -= dt; if (lodT > 0) return; lodT = .25; const p = cam.position, k = Q.drawK; for (const a of [W.chunks, W.props]) for (const o of a) { const b = o.isInstancedMesh ? o.boundingSphere : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)), x = b.center.x + (o.isInstancedMesh ? 0 : o.position.x), z = b.center.z + (o.isInstancedMesh ? 0 : o.position.z); o.visible = Math.hypot(x - p.x, z - p.z) - b.radius < o.userData.far * k; }
  }
  return W;
}

function definePropTypes(def, M) {
  const g = () => new Geo(), st = 0x4c5359;
  def('lamp', g().tube(0, 0, 0, 0, 7.2, 0, .1, .06, 7, st).tube(0, 7.1, 0, 0, 7.5, 2.4, .05, .045, 6, st).box(-.16, 7.42, 2, .16, 7.56, 2.9, st, 1, true), null, 330); M.lampHead = new T.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc987, emissiveIntensity: .1 });
  def('lamp2', g().tube(0, 0, 0, 0, 8.6, 0, .13, .08, 8, st).tube(0, 8.5, 0, 0, 8.9, 2.6, .05, .05, 6, st).tube(0, 8.5, 0, 0, 8.9, -2.6, .05, .05, 6, st).box(-.17, 8.84, 2.2, .17, 8.98, 3.2, 0xffeccb, 1, true).box(-.17, 8.84, -3.2, .17, 8.98, -2.2, 0xffeccb, 1, true), null, 420);
  M.pool = new T.MeshBasicMaterial({ map: M.glow, color: 0xffb96b, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 }); const pg = new T.PlaneGeometry(17, 17); pg.rotateX(-Math.PI / 2); def('pool', pg, M.pool, 330, false);
  def('signal', g().tube(0, 0, 0, 0, 5.4, 0, .1, .08, 8, 0x2f3437).tube(0, 5.3, 0, -3.6, 5.6, 0, .06, .05, 6, 0x2f3437).box(-3.85, 4.75, -.16, -3.35, 6.1, .1, 0x17191b, 1, true).box(-.26, 2.6, -.2, .26, 3.9, .06, 0x17191b, 1, true), null, 260);
  for (const ax of [0, 1]) for (const [l, c, dy] of [['R', 0xff2a1c, .9], ['Y', 0xffb01c, .5], ['G', 0x22e07a, .1]]) { M['sig' + ax + l] = new T.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: .1 }); const q = g(), d = (x, y) => { const N = 12, z = .115; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; q.quad([x, y, z], [x + Math.cos(a) * .16, y + Math.sin(a) * .16, z], [x + Math.cos(b) * .16, y + Math.sin(b) * .16, z], [x, y, z]); } }; d(-3.6, 4.98 + dy); d(0, 2.82 + dy); def('sig' + ax + l, q, M['sig' + ax + l], 260, false); }
  def('manhole', g().lathe([[.45, 0], [.45, .012]], 18, 0x3b3b3c, true), null, 60, false); def('post', g().tube(0, 0, 0, 0, .9, 0, .07, .07, 6, 0xf2f2ee).tube(0, .62, 0, 0, .76, 0, .075, .075, 6, 0xc8261c), null, 160);
  def('bench', g().box(-.9, .42, -.25, .9, .48, -.05, 0x8a5a34, 1, true).box(-.9, .42, 0, .9, .48, .2, 0x8a5a34, 1, true).box(-.9, .6, -.32, .9, .95, -.27, 0x8a5a34, 1, true).box(-.8, 0, -.3, -.72, .9, .2, 0x2c2f31).box(.72, 0, -.3, .8, .9, .2, 0x2c2f31), null, 110); def('bin', g().lathe([[.24, 0], [.28, .85], [.3, .85], [.3, .92]], 12, 0x2f6b4a, true), null, 90);
  def('pit', g().box(-.6, 0, -.6, .6, .012, .6, 0x4a3a2b), null, 80, false);
  def('tank', g().lathe([[.75, .4], [.8, .5], [.8, 1.9], [.3, 2.2], [.2, 2.3]], 14, 0x2d74a8, true).box(-.7, 0, -.7, .7, .4, .7, 0x6b6b68), null, 330); def('cooler', g().box(-.55, .3, -.55, .55, 1.35, .55, 0xd8d3c4).box(-.45, .4, .55, .45, 1.25, .57, 0x9f9a8c).box(-.45, .4, -.57, .45, 1.25, -.55, 0x9f9a8c).box(-.5, 0, -.5, -.42, .3, .5, 0x555555).box(.42, 0, -.5, .5, .3, .5, 0x555555).box(-.2, .5, .57, .2, .9, 1.6, 0xb9b9b4, 1, true), null, 300);
  def('dish', g().tube(0, 0, 0, 0, 1.1, 0, .04, .04, 5, 0x888888).add(g().lathe([[.02, 0], [.35, .06], [.62, .22]], 16, 0xd6d6d2).lathe([[.62, .23], [.35, .07], [.02, .01]], 16, 0xe8e8e4), new T.Matrix4().makeRotationX(.95).setPosition(0, 1.1, 0)), null, 180); def('chiller', g().box(-2, 0, -1.2, 2, 1.9, 1.2, 0xaeb3b5).lathe([[.8, 1.9], [.8, 2.15]], 14, 0x3b4043, true), null, 420); def('vent', g().lathe([[.7, 0], [.7, .8], [1, 1], [1, 1.5], [.2, 1.9]], 12, 0x9aa1a4, true), null, 300);
  def('mast', g().tube(0, 0, 0, 0, 14, 0, .35, .08, 6, 0xb9bdc0).lathe([[2.4, 0], [2.4, 1.6]], 8, 0x777b7e, true), null, 1500);
  def('ac', g().box(-.42, 0, 0, .42, .6, .34, 0xe4e1d8, 1, true).box(-.3, .06, .34, .3, .54, .35, 0x8b8f91), null, 150);
  { const b = g().box(-1.35, -.12, 0, 1.35, 0, 1.25, 0xd6cdbd, 3, true).box(-1.35, .95, 1.17, 1.35, 1.03, 1.25, 0x3a3c3e, 1, true).box(-1.35, .95, 0, -1.29, 1.03, 1.25, 0x3a3c3e, 1, true).box(1.29, .95, 0, 1.35, 1.03, 1.25, 0x3a3c3e, 1, true); for (let k = 0; k <= 9; k++) b.box(-1.33 + k * .29, 0, 1.19, -1.3 + k * .29, .95, 1.22, 0x3a3c3e); def('balcony', b, null, 260); }
  { const c = g().box(-6, 0, -1.25, 6, 2.55, 1.25, 0xffffff); for (let k = 0; k < 30; k++) { const x = -5.8 + k * .4; for (const s of [-1, 1]) c.box(x, .15, s > 0 ? 1.25 : -1.29, x + .2, 2.4, s > 0 ? 1.29 : -1.25, 0xd8d8d8); } def('container', c, null, 900); }
  def('flag', g().tube(0, 0, 0, 0, 11, 0, .08, .05, 7, 0xd8d8d8).box(.05, 9.1, -.01, 2.6, 9.6, .01, 0xc8202a).box(.05, 9.6, -.01, 2.6, 10.1, .01, 0xf4f4f0).box(.05, 10.1, -.01, 2.6, 10.6, .01, 0x159a4a), null, 300);
  def('stall', g().box(-1.3, .75, -.6, 1.3, .85, .6, 0xb48a58, 1, true).tube(-1.2, 0, -.5, -1.2, 2.3, -.5, .04, .04, 5, 0xeeeeee).tube(1.2, 0, -.5, 1.2, 2.3, -.5, .04, .04, 5, 0xeeeeee).tube(-1.2, 0, .5, -1.2, 2, .5, .04, .04, 5, 0xeeeeee).tube(1.2, 0, .5, 1.2, 2, .5, .04, .04, 5, 0xeeeeee).quad([-1.5, 1.9, 1], [1.5, 1.9, 1], [1.5, 2.4, -.8], [-1.5, 2.4, -.8]).quad([1.5, 1.88, 1], [-1.5, 1.88, 1], [-1.5, 2.38, -.8], [1.5, 2.38, -.8]).box(-1.2, .85, -.5, -.4, 1.1, .5, 0xe5a53a).box(-.35, .85, -.5, .4, 1.05, .5, 0xc33a2a).box(.45, .85, -.5, 1.2, 1.15, .5, 0x7a9b3c), null, 170);
  { const u = g().tube(0, 0, 0, 0, 2.3, 0, .03, .03, 5, 0xeeeeee).lathe([[1.5, 1.9], [.9, 2.2], [.03, 2.4]], 10, 0xffffff).box(.5, .22, -.9, 1.1, .3, .9, 0xffffff, 1, true); def('umbrella', u, null, 260); }
  // گیاهان
  W_wind = { value: 0 }; const leafMat = (map, o = {}) => { const m = new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .85, vertexColors: true, ...o }); m.onBeforeCompile = s => { s.uniforms.wt = W_wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x*.31+instanceMatrix[3].z*.17; transformed.xz += vec2(sin(wt*1.3+ph+position.y), cos(wt*1.1+ph))*.012*position.y;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; return m; };
  M.lA = leafMat(M.leafA); M.lB = leafMat(M.leafB); M.lP = leafMat(M.leafPine); M.lPalm = leafMat(M.palm, { alphaTest: .35 });
  // کارت‌های برگ با نرمال کروی، تا نور نرم بیفتد
  const crown = (n, cy, rx, ry, sz, seed) => { const q = g(); let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = r() * 6.28, b = Math.acos(r() * 1.8 - .9), d = .45 + r() * .5, x = Math.sin(b) * Math.cos(a) * rx * d, y = Math.cos(b) * ry * d, z = Math.sin(b) * Math.sin(a) * rx * d, t = r() * 3.14, w = sz * (.8 + r() * .5), til = (r() - .5) * 1.1, ux = Math.cos(t) * w, uz = Math.sin(t) * w, vx = -Math.sin(t) * Math.sin(til) * w, vy = Math.cos(til) * w, vz = Math.cos(t) * Math.sin(til) * w, k = .62 + .5 * (y / ry * .5 + .5); const c = new T.Color(k, k, k); q.quad([x - ux - vx, cy + y - vy, z - uz - vz], [x + ux - vx, cy + y - vy, z + uz - vz], [x + ux + vx, cy + y + vy, z + uz + vz], [x - ux + vx, cy + y + vy, z - uz + vz], [0, 0, 1, 1], c); for (let m = q.n.length - 12; m < q.n.length; m += 3) { const px = q.p[m], py = q.p[m + 1] - cy + ry * .25, pz = q.p[m + 2], l = Math.hypot(px, py, pz) || 1; q.n[m] = px / l; q.n[m + 1] = py / l; q.n[m + 2] = pz / l; } } return q; };
  def('trunk', g().tube(0, -.2, 0, .1, 2.6, .05, .19, .13, 7, 0x8b8069).tube(.1, 2.5, .05, .8, 4.2, .3, .1, .05, 5, 0x7d725c).tube(.1, 2.5, .05, -.6, 4.4, -.4, .1, .05, 5, 0x7d725c).tube(.1, 2.5, .05, .1, 4.8, .5, .1, .04, 5, 0x7d725c), null, 260);
  def('crownA', crown(30, 4.9, 2.5, 2.1, 1.15, 11), M.lA, 620); def('crownB', crown(26, 5, 2.2, 2.4, 1.1, 77), M.lB, 620);
  const cyp = crown(30, 3.7, .85, 3.5, .72, 5); def('cypress', cyp, M.lP, 520); const pine = g(); for (let k = 0; k < 6; k++) pine.add(crown(7, 1.7 + k * 1.05, 2.1 - k * .32, .5, 1.12 - k * .1, 31 + k * 7), new T.Matrix4()); def('pine', pine, M.lP, 900);
  def('palmT', g().tube(0, -.2, 0, .15, 3.4, 0, .22, .17, 8, 0x8f7c5e).tube(.15, 3.4, 0, .05, 7, 0, .17, .14, 8, 0x86745a).lathe([[.05, 6.7], [.38, 6.9], [.3, 7.3], [.05, 7.5]], 8, 0x6f6a3c), null, 420);
  { const q = g(); for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + (k % 2) * .2, up = k % 2 ? .75 : .2, w = .85; let r0 = 0, y0 = 7.1; for (let s = 0; s < 4; s++) { const r1 = r0 + .82, y1 = y0 + (up - s * .42) * .8, ca = Math.cos(a), sa = Math.sin(a), px = -sa * w, pz = ca * w, v0 = s / 4, v1 = (s + 1) / 4, S = (r, y, m) => [ca * r + px * m, y - Math.abs(m) * .22, sa * r + pz * m]; q.quad(S(r0, y0, -1), S(r0, y0, 1), S(r1, y1, 1), S(r1, y1, -1), [0, v0, 1, v1]); for (let m = q.n.length - 12; m < q.n.length; m += 3) { q.n[m] = ca * .35; q.n[m + 1] = .9; q.n[m + 2] = sa * .35; } r0 = r1; y0 = y1; } } def('palmL', q, M.lPalm, 520); }
  def('tuft', (() => { const q = g(); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .08 + k * .035, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .22 + (k % 3) * .09, w = .022, lx = Math.cos(a) * .12, lz = Math.sin(a) * .12; q.quad([x - w, 0, z], [x + w, 0, z], [x + lx, h, z + lz], [x + lx, h, z + lz], undefined, k % 2 ? 0x6f9440 : 0x587a33); } return q; })(), Object.assign(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 })), 75, false);
  def('flower', g().tube(0, 0, 0, 0, .32, 0, .012, .012, 4, 0x4f7a35).lathe([[.02, .3], [.09, .34], [.1, .38], [.02, .4]], 7, 0xffffff), null, 90, false);
  { const r = new T.IcosahedronGeometry(1, 2), p = r.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + noise2(x * 1.7 + 5, z * 1.7 + y * 2.1 + 5) * .6; p.setXYZ(i, x * k, y * k * .75 + .3, z * k); } r.computeVertexNormals(); const col = (h, v) => { const a = new Float32Array(p.count * 3), c = new T.Color(h); for (let i = 0; i < p.count; i++) { const k = 1 + (hash2(i, 3) - .5) * v; a.set([c.r * k, c.g * k, c.b * k], i * 3); } return a; }; const a = r.clone(); a.setAttribute('color', new T.BufferAttribute(col(0x8d8272, .3), 3)); def('rock', a, null, 480); const b = r.clone(), bc = col(0x6a6d74, .3); for (let i = 0; i < p.count; i++) if (hash2(i, 9) > .72) bc.set([.75, .5, .16], i * 3); b.setAttribute('color', new T.BufferAttribute(bc, 3)); def('ore', b, null, 480); }
}
export let W_wind = null;
