// وسایل واقعی مغازه و خیابان: هندسه‌ی فشرده + دو اطلس بافت مشترک، هر وسیله یک فراخوان رسم
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const U = f => new URL('../assets/' + f, import.meta.url).href;
export async function image(f, max = 4096) { const r = await fetch(U(f)); if (!r.ok) throw new Error(f); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (b.width <= max) return b; const o = await createImageBitmap(b, { resizeWidth: max, resizeHeight: b.height * max / b.width | 0, resizeQuality: 'high' }); b.close(); return o; }
export async function texture(f, { srgb = true, max, aniso = 4, flip = true } = {}) { const t = new T.Texture(await image(f, max)); if (flip) { t.repeat.y = -1; t.offset.y = 1; } t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
export async function loadProps(aniso = 4, max = 4096) {
  max = max < 1024 ? 4096 : max; const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const o = { max, aniso, flip: false };
  const [g, gl, ...t] = await Promise.all([l.loadAsync(U('models/props.glb')), l.loadAsync(U('models/props_lod.glb')), ...['A', 'B'].flatMap(k => [texture(`tex/props_${k}.webp`, o), texture(`tex/props_${k}_orm.webp`, { ...o, srgb: false }), texture(`tex/props_${k}_nor.webp`, { ...o, srgb: false })])]);
  const mat = [0, 1].map(k => { const [c, r, n] = t.slice(k * 3, k * 3 + 3); return new T.MeshStandardMaterial({ map: c, roughnessMap: r, metalnessMap: r, normalMap: n, roughness: 1, metalness: 1, vertexColors: true, alphaTest: .45, side: T.DoubleSide }); }), P = {};
  // از حالت کوانتیده بیرون می‌آید تا نمونه‌سازی ساده بماند
  const read = (s, f) => { s.updateMatrixWorld(true); s.traverse(q => { if (!q.isMesh) return; const a = q.geometry.clone(), p = a.attributes.position, v = new T.Vector3(), o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld); o.set([v.x, v.y, v.z], i * 3); } a.setAttribute('position', new T.BufferAttribute(o, 3)); a.computeBoundingSphere(); f(q.name || q.parent.name, a, q); }); };
  read(g.scene, (n, a, q) => { P[n] = { geo: a, mat: mat[q.material.name === 'B' ? 1 : 0] }; }); read(gl.scene, (n, a) => { if (P[n]) P[n].lod = a; });
  return P;
}
