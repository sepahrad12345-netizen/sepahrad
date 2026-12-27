// وسایل اصلی Poly Haven (CC0) برای ویندوز: همان مدل و همان بافت سایت، بدون ساده‌کردن. بعد از ورود، نزدیک‌ترین‌ها اول و یکی‌یکی می‌آیند
import * as T from 'three';
import { glb } from './load.js';
const HAS = new Set('ac util1 util2 hydrant barrier bin barrel crate trash plant armchair tools cart2 handtruck tyres lA lC'.split(' ')), U = n => new URL(`../assets/hq/p/${n}.glb`, import.meta.url).href;
const nap = t => new Promise(y => { const k = setTimeout(y, t); requestAnimationFrame(() => { clearTimeout(k); setTimeout(y, t / 2); }); });
// همه‌ی تکه‌ها یک هندسه با چند گروه؛ هر گروه جنس خودش را دارد
function join(s) {
  s.updateMatrixWorld(true); const L = []; s.traverse(o => { if (o.isMesh) L.push(o); }); let n = 0, t = 0; for (const o of L) { n += o.geometry.attributes.position.count; t += o.geometry.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), V = new Float32Array(n * 2), C = L.some(o => o.geometry.attributes.color) ? new Float32Array(n * 3).fill(1) : null, I = new Uint32Array(t), g = new T.BufferGeometry(), M = [], v = new T.Vector3(), nm = new T.Matrix3(); let a = 0, b = 0;
  for (const o of L) { const q = o.geometry, p = q.attributes.position, r = q.attributes.normal, u = q.attributes.uv, x = q.index; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, (a + i) * 3); v.fromBufferAttribute(r, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); V[(a + i) * 2] = u.getX(i); V[(a + i) * 2 + 1] = u.getY(i); } const c = q.attributes.color; if (C && c) for (let i = 0; i < c.count; i++) { C[(a + i) * 3] = c.getX(i); C[(a + i) * 3 + 1] = c.getY(i); C[(a + i) * 3 + 2] = c.getZ(i); } for (let i = 0; i < x.count; i++) I[b + i] = x.getX(i) + a; let k = M.indexOf(o.material); if (k < 0) k = M.push(o.material) - 1; g.addGroup(b, x.count, k); a += p.count; b += x.count; if (!o.userData.keep) q.dispose(); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(V, 2)); if (C) g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return [g, M];
}
export async function real({ W, P, r, cam, sc, target, on, tier }) {
  const done = W.real = new Set(), D = f => { let d = 1e9; for (const c of f.cells) d = Math.min(d, Math.hypot(c.x - P.x, c.z - P.z)); return d; };
  for (;;) {
    for (const f of W.fields) if ((f.a.name === 'lA' || f.a.name === 'lC') && done.has(f.a.name + '!')) { const n = tier() < 2 ? 19 : 5; if (f.t.near !== n) { f.t.near = n; W.refill(); } } // کارت گرافیک ضعیف: درخت پربرگ فقط چسبیده به بازیکن
    let b = null, d = 190; if (on()) for (const f of W.fields) { const n = f.a.name; if (done.has(n) || !(HAS.has(n) || n.startsWith('q_')) || n === 'q_ur') continue; /* گل بلوار: نسخه‌ی پررنگ خودش بهتر است */ const q = D(f); if (q < d) { d = q; b = n; } } if (!b) { await nap(1500); continue; } done.add(b);
    try {
      const s = (await glb(U(b))).scene, tr = b[0] === 'l' ? W.fields.find(f => f.a.name === b) : null; if (tr) { // درخت: همان تاج خودش، به‌علاوه‌ی شاخه و برگ واقعی که با همان باد تکان می‌خورد
        const lf = tr.t.mat; s.traverse(o => { if (o.isMesh && /leaves/.test(o.material.name)) { const m = lf.clone(); m.onBeforeCompile = lf.onBeforeCompile; m.customProgramCacheKey = lf.customProgramCacheKey; m.map = o.material.map; m.alphaTest = .35; m.name = 'realleaf'; o.material = m; } else if (o.isMesh) o.material.vertexColors = true; }); const k = new T.Mesh(tr.a.geometry, lf); k.userData.keep = 1; s.add(k); }
      const [g, M] = join(s), z = g.index.count / 3; await nap(60);
      for (const m of M) { if (tr && m === tr.t.mat) continue; m.envMapIntensity = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]) { m[k].anisotropy = 8; } if (m.alphaTest) m.side = T.DoubleSide; for (const t of new Set([m.map, m.normalMap, m.roughnessMap])) if (t) { r.initTexture(t); await nap(30); } }
      // شیدر پیش از دیده‌شدن ساخته می‌شود تا بازی گیر نکند
      const f = W.fields.filter(f => f.a.name === b), o = new T.InstancedMesh(g, M.length > 1 ? M : M[0], 1); if (f[0].col) o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); o.receiveShadow = true; o.castShadow = f[0].a.castShadow; r.setRenderTarget(target()); const w = r.compileAsync(o, cam, sc); r.setRenderTarget(null); await Promise.race([w.catch(() => {}), new Promise(y => setTimeout(y, 4000))]); await nap(40); o.dispose();
      const R = g.boundingSphere.radius, near = tr ? 19 : Math.max(9, Math.min(z > 4e4 ? 12 : z > 2e4 ? 16 : 32, 8 + R * 15)); for (const q of f) { q.a.geometry = g; q.a.material = M.length > 1 ? M : M[0]; q.t.near = Math.min(near, q.t.far); q.t.fix = 0; } W.refill(); done.add(b + "!");
    } catch (e) { console.warn('real', b, e); }
    await nap(90);
  }
}
