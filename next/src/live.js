// ساختن ذره‌ذره‌ی منطقه‌های دور: جا و برخورد هر چیز از اول هست، ولی شکلش وقتی نزدیک می‌شوی در تکه‌های حدود یک میلی‌ثانیه‌ای ساخته می‌شود
import * as T from 'three';
import { Geo } from './geo.js';
import { clamp, ease, rng, hash2 } from './util.js';
import { cityGeoG, caster, uncast, groundMapG, useGround } from './fast.js';
const OPS = ['quad', 'quadW', 'wall', 'flat', 'box', 'rbox', 'bbox', 'tube', 'lathe', 'latheAt', 'add'];
class Rec { constructor() { this.o = []; } } for (const k of OPS) Rec.prototype[k] = function (...a) { this.o.push(k, a); return this; };
const NUL = {}; for (const k of OPS) NUL[k] = () => NUL;
const TS = 160;
export function makeLive({ W, M, Q, scene, FAR, NOCAST, CM, cityM, setR }) {
  const NW = !!W.paveAt, NEAR = !NW ? 950 : Q.fast ? 560 : 1500, DROP = !NW ? 1500 : Q.fast ? 900 : 2300; // شهر جدید: دورها فقط به شکل خط افق دیده می‌شوند
  const tiles = new Map(); let st = null, sky = null, mode = 0, frame = null, rec = null, job = null, cur = null, lx = 1e9, lz = 1e9, hot = 0;
  const L = { get main() { return !!st?.main; }, get sky() { return mode === 1 && Q.fast && NW; }, get geo() { return mode === 2; }, get on() { return mode; }, tiles, spins: [],
    frame(x, z, a, y, fn) { const was = frame; frame = { x, z, y, a, c: Math.cos(a), s: Math.sin(a), m: new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeTranslation(-x, 0, -z)), g: new Map() }; if (mode === 2) rec.push(frame); fn(); frame = was; },
    at(x, z) { if (!frame) return [x, z]; const u = x - frame.x, v = z - frame.z; return [frame.x + u * frame.c + v * frame.s, frame.z - u * frame.s + v * frame.c]; }, get f() { return frame; },
    G(mat) { if (mode === 1) return NUL; const m = frame ? frame.g : rec.g; return m.get(mat) || m.set(mat, new Rec()).get(mat); },
    late(f) { if (mode === 2) rec.late.push(f); },
    // خط افق: هر ساختمان یک جعبه با همان نما؛ تا شکل کاملش ساخته شود دیده می‌شود
    box(x0, z0, x1, z1, y0, y1, ty, uo, vo, col, FH) { const F = frame, [x, z] = L.at((x0 + x1) / 2, (z0 + z1) / 2); sky.push([x, z, F ? F.c : 1, F ? F.s : 0, (x1 - x0) / 2, (z1 - z0) / 2, y0 + (F ? F.y : 0), y1 + (F ? F.y : 0), ty, uo, vo, col, FH]); },
    // قاب چرخیده برای برخوردها
    col(c) { const F = frame; if (!F) return c; if (c.r) { [c.x, c.z] = L.at(c.x, c.z); c.y = W.ground(c.x, c.z) ; return c; } const hx = (c.x1 - c.x0) / 2, hz = (c.z1 - c.z0) / 2, [x, z] = L.at((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2), a = Math.abs(F.c), b = Math.abs(F.s), ex = hx * a + hz * b, ez = hx * b + hz * a; return Object.assign(c, { x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y: c.y + F.y, o: [x, z, F.c, F.s, hx, hz] }); },
    *data(steps) { // گذر اول
      const keep = { doors: W.doors, blank: W.blank, fronts: W.fronts, roofs: W.roofs, tops: W.tops }; let jb = { ...W.job }; for (const [i, s] of steps.entries()) { mode = 0; yield; mode = 1; s.id = i; W.job = { ...jb }; sky = []; W.doors = []; W.blank = []; W.fronts = []; W.roofs = []; W.tops = []; run(s); if (s.main) { jb = W.job; keep.doors.push(...W.doors); } const k = Math.floor(s.x / TS) + ',' + Math.floor(s.z / TS); let t = tiles.get(k); if (!t) tiles.set(k, t = { x: (Math.floor(s.x / TS) + .5) * TS, z: (Math.floor(s.z / TS) + .5) * TS, S: [], st: 0, O: [] }); t.S.push(s); if (sky.length) (t.sky ||= []).push(...sky); } mode = 0; Object.assign(W, keep); W.job = jb; if (Q.fast && NW) for (const t of tiles.values()) if (t.sky) { yield; t.sk = new T.Mesh(skyGeo(t.sky, M), CM.a); t.sky = null; t.sk.matrixAutoUpdate = false; t.sk.name = 'sky'; t.sk.visible = false; scene.add(t.sk); } },
    tick(cam, dt, night) {
      const p = cam.position; for (const s of L.spins) s.f(p, dt, night); if (!NW && Math.abs(p.x) < 200 && !job && !L.any) return; if (NW && (skT -= dt) < 0) { skT = .3; for (const t of tiles.values()) if (t.sk) t.sk.visible = t.st !== 2 && Math.hypot(t.x - p.x, t.z - p.z) < 2400; } useGround(p.x > 1570 ? 1 : p.x < -1090 ? 2 : 0);
      const jump = Math.hypot(p.x - lx, p.z - lz) > 160; lx = p.x; lz = p.z; if (jump) hot = 90; else if (hot) hot--;
      let near = cur ? Math.hypot(cur.x - p.x, cur.z - p.z) : 1e9; if (!job) next(p); if (!job) return; near = Math.hypot(cur.x - p.x, cur.z - p.z); const t0 = performance.now(), slow = clamp(dt * 60, 1, 8), lim = hot && near < 420 ? Math.max(14, 6 * slow) : near < 260 ? Math.max(5, 2.6 * slow) : 1.1 * slow; /* فریم کند است؟ سهم ساخت هم به همان نسبت بیشتر می‌شود */ do { if (job.next().done) { job = null; next(p); if (!job) break; } } while (performance.now() - t0 < lim && !L.one); L.one = 0;
    },
    // پیش از ورود: هر چه دور بازیکن است کامل ساخته شود
    async fill(p, R = NW && Q.fast ? 300 : 420) { lx = p.x; lz = p.z; if (p.x > 1200) await ease(gm(1)); else if (p.x < -800) await ease(gm(2)); for (;;) { const t = pickT(p, R); if (!t) break; let n = 0; for (const _ of build(t)) if (++n % 40 === 0) await new Promise(y => setTimeout(y)); } },
    any: 0, make: t => build(t),
  };
  function run(s) { st = s; let mine = rng(s.r || (s.id * 7919 + 17)); const was = setR(mine); try { s.f(mine); } finally { setR(was); st = null; } }
  const pickT = (p, R) => { let b = null, d = R; for (const t of tiles.values()) { const q = Math.hypot(t.x - p.x, t.z - p.z); if (!t.st && q < d) { d = q; b = t; } } return b; };
  let skT = 0; let scan = 0; function next(p) { if (--scan > 0) return; const g = p.x > 800 ? 1 : p.x < -500 ? 2 : 0; if (g && !gmd[g]) { cur = { x: p.x + (hot ? 100 : 400), z: p.z }; job = gm(g); return; } const t = pickT(p, NEAR); if (t) { cur = t; job = build(t); scan = 0; return; } scan = 20; let n = 0; for (const t of tiles.values()) if (t.st === 2) { if (Math.hypot(t.x - p.x, t.z - p.z) > DROP) drop(t); else n++; } L.any = n; }
  const gmd = {}; function* gm(k) { gmd[k] = 1; if (!Q.fast) return; yield* groundMapG(W, k, k === 1 ? [1400, -860, 3980, 430] : [-2700, -120, -880, 520], 2); }
  function drop(t) { for (const o of t.O) { scene.remove(o); if (o.userData.own) { o.geometry.dispose(); if (o.userData.own === 2) { o.material.map?.dispose(); o.material.dispose(); const i = W.signs.indexOf(o.material); if (i >= 0) W.signs.splice(i, 1); } } if (o.castShadow) uncast(o); o.userData.sg?.dispose(); for (const A of [W.chunks, cityM]) { const i = A.indexOf(o); if (i >= 0) A.splice(i, 1); } } t.O = []; t.st = 0; }
  const put = (t, o) => { o.matrixAutoUpdate = false; o.updateMatrix(); o.updateMatrixWorld(true); o.updateMatrixWorld = () => {}; o.visible = false; o.receiveShadow = true; o.geometry.computeBoundingBox(); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); scene.add(o); t.O.push(o); W.chunks.push(o); };
  function* build(t) {
    t.st = 1; const by = new Map(), late = [], mat = n => by.get(n) || by.set(n, new Geo()).get(n);
    for (const s of t.S) { // گذر دوم: فقط شکل؛ هر چیزی که دنیا را عوض کند دور ریخته می‌شود
      const keep = { ...W }; for (const k of ['doors', 'blank', 'fronts', 'roofs', 'tops', 'halls', 'lampPos', 'parked', 'chunks', 'cells', 'beds', 'taxis']) W[k] = []; W.pois = { ...W.pois }; W.homes = { ...W.homes }; W.job = { ...W.job }; rec = []; rec.g = new Map(); rec.late = late; mode = 2; try { run(s); } finally { mode = 0; for (const k in W) if (!(k in keep)) delete W[k]; for (const k of ['doors', 'blank', 'fronts', 'roofs', 'tops', 'halls', 'lampPos', 'parked', 'chunks', 'cells', 'beds', 'taxis', 'pois', 'homes', 'job']) W[k] = keep[k]; } const R = rec; rec = null; yield;
      const play = function* (m, F) { for (const [n, r] of m) { const g = F ? new Geo() : mat(n); for (let i = 0; i < r.o.length; i += 2) { g[r.o[i]](...r.o[i + 1]); if (i % 8 === 0) yield; } if (F && g.i.length) { mat(n).add(g, F.m); yield; } } };
      yield* play(R.g); for (const F of R) yield* play(F.g, F); }
    if (Q.fast) { const P = new Map(); for (const [n, g] of by) { const m = M[n], K = m.userData.L; if (!K || m.transparent || !g.i.length) continue; const far = FAR[n] || 1500, k = K[0] === 'strip' ? 's' : n === 'mark' ? 'm' : n === 'propN' ? 'n' : far <= 330 ? 'b' : 'a', e = P.get(k) || P.set(k, { k, P: [], far: 0, cast: false }).get(k); e.P.push({ g, m }); e.far = Math.max(e.far, k === 'a' ? 900 : far); e.cast ||= !NOCAST.has(n); by.delete(n); }
      for (const e of P.values()) { const g = yield* cityGeoG(e.P), o = new T.Mesh(g, CM[e.k] || CM.b); o.castShadow = e.cast; o.name = 'city_' + e.k; o.userData.own = 1; o.userData.none = true; o.userData.far = g.boundingBox.max.y > 34 ? 2600 : e.k === 'a' ? 1500 : e.far; put(t, o); cityM.push(o); if (o.castShadow) caster(o); L.one = 1; yield; } }
    for (const [n, g] of by) { if (!g.i.length) continue; const m = M[n]; if (!m.vertexColors) { m.vertexColors = true; m.needsUpdate = true; } const o = new T.Mesh(g.build(), m); o.castShadow = !NOCAST.has(n); o.userData.own = 1; o.geometry.computeBoundingBox(); o.userData.far = o.geometry.boundingBox.max.y > 34 ? 2600 : FAR[n] || 1500; put(t, o); L.one = 1; yield; }
    for (const f of late) { const o = f(); o.userData.own = 2; put(t, o); L.one = 1; yield; } t.st = 2; L.any = 1;
  }
  return L;
}
// یک هندسه‌ی ساده از جعبه‌ها با همان ویژگی‌های شیدر شهر
function skyGeo(B, M) {
  const n = B.length * 20, P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), I = new (n > 65535 ? Uint32Array : Uint16Array)(B.length * 30), c = new T.Color(); let v = 0, q = 0;
  for (const [x, z, co, si, hx, hz, y0, y1, ty, uo, vo, col, FH] of B) { const m = M[ty] || M.marble, s = m.userData, [rx, ry] = s.rep || [1, 1], r = M.roof.userData; c.set(col).multiply(m.color); const cc = [c.r, c.g, c.b].map(a => Math.min(255, Math.round(Math.sqrt(a) * 255))), at = (u, w) => [x + u * co + w * si, z - u * si + w * co];
    const K = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]]; for (let k = 0; k < 4; k++) { const a = at(...K[k]), b = at(...K[(k + 1) % 4]), l = k % 2 ? hz * 2 : hx * 2, nx = k === 1 ? 1 : k === 3 ? -1 : 0, nz = k === 0 ? 1 : k === 2 ? -1 : 0, X = nx * co + nz * si, Z = nz * co - nx * si, w = FH && FH !== 1 ? Math.max(1, Math.round(l / 3.5)) / 4 : l / 5, h = FH && FH !== 1 ? (y1 - y0) / FH / 4 : (y1 - y0) / 5; for (const [p, y, u, t] of [[a, y0, 0, 0], [b, y0, w, 0], [b, y1, w, h], [a, y1, 0, h]]) { P.set([p[0], y, p[1]], v * 3); N.set([X * 127, 0, Z * 127, 0], v * 4); U.set([(uo + u) * rx, (vo + t) * ry], v * 2); C.set([...cc, 255], v * 4); F.set([s.L ? s.L[1] : 0, s.K || 0, (s.gloss || 0) * 255, 0], v * 4); v++; } I.set([v - 4, v - 3, v - 2, v - 4, v - 2, v - 1], q); q += 6; }
    for (const [u, w] of K) { const p = at(u, w); P.set([p[0], y1, p[1]], v * 3); N.set([0, 127, 0, 0], v * 4); U.set([p[0] / 6, p[1] / 6], v * 2); C.set([215, 212, 206, 255], v * 4); F.set([r.L ? r.L[1] : 0, 0, 0, 0], v * 4); v++; } I.set([v - 4, v - 3, v - 2, v - 4, v - 2, v - 1], q); q += 6; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setAttribute('fx', new T.BufferAttribute(F, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
// چرخ‌وفلک و کاروسل و قطار: همیشه در صحنه، فقط نزدیک که باشی می‌چرخند و دیده می‌شوند
export function spinner({ M, scene, W }, o, S) {
  M.bulb ||= new T.MeshBasicMaterial({ vertexColors: true }); const g = new T.Group(), a = new T.Mesh(o.w.build(), M.spinM ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15 })), b = new T.Mesh(o.nb.build(), M.bulb); a.castShadow = false; a.frustumCulled = b.frustumCulled = false; g.visible = false; g.add(a, b); g.position.set(...o.at); scene.add(g); let c = null, t = 0; const m = new T.Matrix4();
  if (o.cab) { c = new T.InstancedMesh(o.cab.build(), M.spinM, o.n); c.frustumCulled = false; for (let i = 0; i < o.n; i++) c.setColorAt(i, new T.Color(o.col[i % o.col.length])); scene.add(c); }
  const E = { g, c, f(p, dt, night) { const on = E.hold || Math.hypot(p.x - o.at[0], p.z - o.at[2]) < (o.y ? 420 : 1300); g.visible = on; if (c) c.visible = on; if (!on) return; t = (t + dt * o.v) % 6.28318530718; if (o.y) g.rotation.y = t; else g.rotation.z = t; M.bulb.color.setScalar(.35 + night * 1.1); if (c) { for (let i = 0; i < o.n; i++) { const q = t + i / o.n * 6.28318530718; c.setMatrixAt(i, m.makeTranslation(o.at[0] + Math.cos(q) * o.r, o.at[1] + Math.sin(q) * o.r, o.at[2])); } c.instanceMatrix.needsUpdate = true; } } }; S.push(E); return E;
}
