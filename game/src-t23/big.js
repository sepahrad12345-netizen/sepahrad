// مدل‌های یکتای بزرگ (Sketchfab، CC BY؛ سازنده‌ها در assets/n/LICENSE.md): دروازه‌ی ملل، کشتی، قایق. فقط وقتی نزدیک شوی بارگذاری و دیده می‌شوند
import * as T from 'three';
import { glb } from './load.js';
const U = f => new URL('../assets/n/big/' + f, import.meta.url).href, KIT = new Map();
// همه‌ی گره‌ها در یک دستگاه مختصات؛ flip: آینه در راستای z
async function kit(f, fast) {
  if (KIT.has(f)) return KIT.get(f); const p = glb(U(f + (fast ? '_m' : '') + '.glb')).then(g => { const L = [], v = new T.Vector3(), nm = new T.Matrix3(); g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const q = o.geometry, a = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv, N = a.count, P = new Float32Array(N * 3), R = new Float32Array(N * 3), V = u ? new Float32Array(N * 2) : null; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < N; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(R, i * 3); if (V) { V[i * 2] = u.getX(i); V[i * 2 + 1] = u.getY(i); } }
      const mk = z => { const e = new T.BufferGeometry(), p = P.slice(), r = R.slice(), I = q.index.array.slice(); if (z < 0) { for (let i = 2; i < p.length; i += 3) { p[i] = -p[i]; r[i] = -r[i]; } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } e.setAttribute('position', new T.BufferAttribute(p, 3)); e.setAttribute('normal', new T.BufferAttribute(r, 3)); if (V) e.setAttribute('uv', new T.BufferAttribute(V, 2)); if (q.attributes.color) { const c = q.attributes.color, C = new Float32Array(N * 3); for (let i = 0; i < N; i++) { C[i * 3] = c.getX(i); C[i * 3 + 1] = c.getY(i); C[i * 3 + 2] = c.getZ(i); } e.setAttribute('color', new T.BufferAttribute(C, 3)); } e.setIndex(new T.BufferAttribute(I, 1)); e.computeBoundingSphere(); return e; };
      const m = o.material; if (o.geometry.attributes.color) m.vertexColors = true; if (m.map) m.map.anisotropy = fast ? 4 : 12; m.envMapIntensity = .9; if (fast || /farvahar/i.test(m.name)) m.side = T.DoubleSide; let a1, a2; L.push({ m, geo: z => z < 0 ? a2 ||= mk(-1) : a1 ||= mk(1) }); }); return L; }); KIT.set(f, p); return p;
}
// هر مورد: { f, at: [x, y, z], a, flip, near, sea }؛ sea: آرام روی موج تکان می‌خورد
export function bigOnes({ scene, who, fast }) {
  const L = []; let busy = 0;
  const build = async o => { const g = new T.Group(), K = await kit(o.f, fast); g.position.set(...o.at); g.rotation.y = o.a || 0; if (o.s) g.scale.setScalar(o.s); for (const { m, geo } of K) { const q = new T.Mesh(geo(o.flip ? -1 : 1), m); q.castShadow = !o.sea && !fast; q.receiveShadow = !fast; g.add(q); } g.updateMatrixWorld(true); g.traverse(q => { q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; });
    if (o.sea) { const B = g.matrixWorld.clone(), t0 = o.at[0] * .7, e = new T.Euler(), R = new T.Matrix4(), S = o.sea; for (const q of g.children) q.onBeforeRender = () => { const t = performance.now() / 1000 + t0; R.makeRotationFromEuler(e.set(Math.sin(t * .7) * .012 * S, 0, Math.sin(t * .9 + 1) * .02 * S)); R.elements[13] = Math.sin(t * .8) * .07 * S; q.matrixWorld.multiplyMatrices(B, R); }; }
    scene.add(g); o.g = g; };
  const tick = async () => { const P = who(); if (!P) return; for (const o of L) { const d = Math.hypot(o.at[0] - P.x, o.at[2] - P.z); if (o.g) o.g.visible = d < o.near * 1.15; else if (d < o.near && !busy && !o.bad) { busy = 1; try { await build(o); } catch (e) { o.bad = 1; console.warn('big', o.f, e); } busy = 0; await new Promise(y => setTimeout(y, 200)); } } };
  setTimeout(() => setInterval(tick, 700), fast ? 5000 : 1500);
  return { add: o => { if (fast) o.near *= o.sea > .5 || !o.sea ? .62 : .85; /* گوشی: پشت ساختمان‌ها بی‌خود کشیده نشود */ if (!L.some(q => q.f === o.f && q.at[0] === o.at[0] && q.at[2] === o.at[2])) L.push(o); }, L, tick };
}
