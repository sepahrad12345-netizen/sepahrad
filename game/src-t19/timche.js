// تیمچه‌ی بازار: طاق‌های کاشی‌کاری و گنبد واقعی ایرانی (اسکن و مدل از Sketchfab، CC BY؛ سازنده‌ها در assets/n/LICENSE.md)
import * as T from 'three';
import { glb } from './load.js';
import { texture } from './props.js';
const U = f => new URL('../assets/n/' + f, import.meta.url).href;
const nap = t => new Promise(y => setTimeout(y, t));
let dome = null; // هندسه و بافت گنبد یک بار بارگذاری می‌شود و همه‌جا همان است
export const gonbad = async (fast) => dome ||= glb(U(fast ? 'gonbad_m.glb' : 'gonbad.glb')).then(g => { let q; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) q = o; }); const e = q.geometry.clone(), a = e.attributes.position, v = new T.Vector3(), p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(q.matrixWorld).toArray(p, i * 3); } e.setAttribute('position', new T.BufferAttribute(p, 3)); e.computeVertexNormals(); { /* درز بافت: نرمال رأس‌های هم‌جا یکی می‌شود */ const n = e.attributes.normal, M = new Map(); for (let i = 0; i < a.count; i++) { const k = [0, 1, 2].map(j => Math.round(p[i * 3 + j] * 900)).join(); let t = M.get(k); if (!t) M.set(k, t = [0, 0, 0, []]); t[0] += n.getX(i); t[1] += n.getY(i); t[2] += n.getZ(i); t[3].push(i); } for (const [x, y, z, L] of M.values()) { const l = Math.hypot(x, y, z) || 1; for (const i of L) n.setXYZ(i, x / l, y / l, z / l); } } e.computeBoundingSphere(); e.computeBoundingBox(); const m = q.material; m.envMapIntensity = .8; m.color.setHex(0xe4e4e4); if (m.map) m.map.anisotropy = 8; return [e, m]; });
// گنبد روی بام: r شعاع، y کف؛ پایین‌تر از کمربند کاشی داخل بام فرو می‌رود
export async function putDome(scene, x, y, z, r, fast, sink = .62) { const [e, m] = await gonbad(fast), k = r / 1.0, o = new T.Mesh(e, m); o.position.set(x, y + sink * k, z); o.scale.setScalar(k); o.castShadow = !fast; o.receiveShadow = !fast; o.updateMatrix(); o.matrixAutoUpdate = false; o.updateMatrixWorld(true); scene.add(o); return o; }
export async function timche({ scene, cx, cz, y, H, fast, rows = [] }) {
  await nap(fast ? 5000 : 1500); // اول شهر، بعد تزئین
  const o = { aniso: fast ? 4 : 12 }, [t, s] = [await texture('n/taq.webp', { ...o, max: fast ? 1024 : 2048, clamp: true }), await texture('n/setare.webp', { ...o, max: fast ? 512 : 1024, clamp: true })];
  const P = [], N = [], V = [], I = [], quad = (a, b, c, d, u) => { const k = P.length / 3, e = new T.Vector3().subVectors(b, a), f = new T.Vector3().subVectors(d, a), n = e.cross(f).normalize(); for (const [i, q] of [a, b, c, d].entries()) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); V.push(...u[i]); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const R = 17, W = 6.2, D = 1.02, PH = 13.4, full = [[0, 0], [1, 0], [1, 1], [0, 1]], brick = [[.02, .16], [.1, .16], [.1, .8], [.02, .8]];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), i = Math.sin(a), p = (u, h, d) => new T.Vector3(cx + u * c + d * i, y + h, cz - u * i + d * c), f = (u0, u1, h0, h1, d, u) => quad(p(u0, h0, d), p(u1, h0, d), p(u1, h1, d), p(u0, h1, d), u);
    for (const [u0, u1] of [[-R - .06, -W], [W, R + .06]]) f(u0, u1, 0, H, R + .06, full); // دو طاق کناری
    f(-W, W, 0, PH, R + D, full); // سردر بلند وسط
    for (const s of [-1, 1]) { const A = p(s * W, 0, R + D), B = p(s * W, 0, R - 3), C = p(s * W, PH, R - 3), E = p(s * W, PH, R + D); s > 0 ? quad(A, B, C, E, brick) : quad(B, A, E, C, brick); }
    quad(p(-W, PH, R + D), p(W, PH, R + D), p(W, PH, R - 3), p(-W, PH, R - 3), brick); quad(p(W, 0, R - 3), p(-W, 0, R - 3), p(-W, PH, R - 3), p(W, PH, R - 3), brick); }
  // رواق دور میدان: دیوار پشت ساختمان‌ها با طاق‌نما پوشیده می‌شود. هر ردیف: [x0, x1, z, جهت، بلندی]
  for (const [x0, x1, z, d, h] of rows) { const n = Math.round((x1 - x0) / 4.4), w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const a = x0 + k * w, b = a + w, q = (x, e) => new T.Vector3(x, y + e, z + d * .09); d > 0 ? quad(q(a, 0), q(b, 0), q(b, h), q(a, h), full) : quad(q(b, 0), q(a, 0), q(a, h), q(b, h), full); } }
  const mk = (P, N, V, I, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeBoundingSphere(); const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; o.receiveShadow = !fast; scene.add(o); return o; };
  mk(P, N, V, I, new T.MeshStandardMaterial({ map: t, roughness: .82, color: 0xd6d3cf }));
  { const P = [], N = [], V = [], I = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = cx + Math.sin(a) * 25.5, z = cz + Math.cos(a) * 25.5, r = 4.6, b = P.length / 3; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { P.push(x + u * r, y + .052, z + v * r); N.push(0, 1, 0); V.push((u + 1) / 2, (1 - v) / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } mk(P, N, V, I, new T.MeshStandardMaterial({ map: s, roughness: .35, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
  await putDome(scene, cx, y + H, cz, 10.4, fast);
}
