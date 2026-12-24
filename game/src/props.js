// وسایل واقعی مغازه و خیابان: هندسه‌ی فشرده + دو اطلس بافت مشترک، هر وسیله یک فراخوان رسم
import * as T from 'three';
import { bitmap, glb } from './load.js';
import { SMALL } from './small.js';
const U = f => new URL('../assets/' + f, import.meta.url).href;
let R, dir = 'tex/'; export const useRenderer = (r, small) => { R = r; if (small) dir = 'texm/'; }; // هر بافت همان لحظه به کارت گرافیک می‌رود و نسخه‌ی حافظه آزاد می‌شود
export async function texture(f, { srgb = true, max, aniso = 4, flip = true, clamp = false, init } = {}) { const t = new T.Texture(await bitmap(U(SMALL.has(f.slice(4, -5)) ? f.replace('tex/', dir) : f), max)); if (flip) { t.repeat.y = -1; t.offset.y = 1; } t.flipY = false; t.wrapS = t.wrapT = clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; init?.(t); t.needsUpdate = true; if (R) { const b = t.image; R.initTexture(t); if (b.close) b.close(); } return t; }
export async function loadProps(aniso = 4, max = 4096, fast) { // fast: اول فقط مدل سبک؛ مدل کامل با full() بعد از ورود
  const o = { max, aniso, flip: false };
  const [g, gl, ...t] = await Promise.all([fast ? null : glb(U('models/props.glb')), glb(U('models/props_lod.glb')), ...(fast ? [] : ['A', 'B']).flatMap(k => [texture(`tex/props_${k}.webp`, o), texture(`tex/props_${k}_orm.webp`, { ...o, srgb: false }), texture(`tex/props_${k}_nor.webp`, { ...o, srgb: false })])]);
  const mat = [0, 1].map(k => { if (fast) { const m = new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide }); m.userData.L = ['props', k]; return m; } const [c, r, n] = t.slice(k * 3, k * 3 + 3); return new T.MeshStandardMaterial({ map: c, roughnessMap: r, metalnessMap: r, normalMap: n, roughness: 1, metalness: 1, vertexColors: true, alphaTest: .45, side: T.DoubleSide }); }), P = {};
  // از حالت کوانتیده بیرون می‌آید تا نمونه‌سازی ساده بماند
  const read = (s, f) => { s.updateMatrixWorld(true); s.traverse(q => { if (!q.isMesh) return; const a = q.geometry.clone(), p = a.attributes.position, v = new T.Vector3(), o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld); o.set([v.x, v.y, v.z], i * 3); } a.setAttribute('position', new T.BufferAttribute(o, 3)); a.computeBoundingSphere(); f(q.name || q.parent.name, a, q); }); };
  const M = q => mat[q.material.name === 'B' ? 1 : 0]; if (fast) { read(gl.scene, (n, a, q) => { P[n] = { geo: a, lod: a, mat: M(q) }; }); Object.defineProperty(P, 'full', { value: async f => { const L = new Map(), rd = async (u, k) => { read((await glb(U(u))).scene, (n, a) => { L.has(n) || L.set(n, {}); L.get(n)[k] = a; }); await new Promise(y => setTimeout(y, 60)); }; await rd('models/props_far.glb', 'imp'); await rd('models/props_mid.glb', 'mid'); await rd('models/props.glb', 'geo'); for (const [n, a] of L) { await new Promise(y => setTimeout(y, 40)); f(n, a); } } }); return P; }
  read(g.scene, (n, a, q) => { P[n] = { geo: a, mat: mat[q.material.name === 'B' ? 1 : 0] }; }); read(gl.scene, (n, a) => { if (P[n]) P[n].lod = a; }); const md = await glb(U('models/props_mid.glb')).catch(() => null); if (md) read(md.scene, (n, a) => { if (P[n]) P[n].mid = a; });
  return P;
}
