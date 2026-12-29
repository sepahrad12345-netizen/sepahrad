// موتور پیک: ۱۲۵ خیابونی با جعبه‌ی پیتزا روی ترک‌بند؛ مدل دست‌ساز بازی، جلو به سمت z+
import * as T from 'three';
import { Geo } from './geo.js';
import { signTexture } from './tex.js';
import { Part, solidMat } from './bike.js';
export const MOTO = { id: 'moto', group: 'moto', name: 'Motor Peyk', bike: 1, moto: 1, color: '#b3262b', seat: [0, .43, -.16], credit: { author: 'Iran 021', title: 'Courier motorbike' } };
const MET = [.2, .95], ALU = [.42, .8], PLA = [.55, 0], SGN = [1, -1];
// جعبه‌ی گوشه‌گرد
export function rbox(w, h, d, r, s = 3) { const a = w / 2 - r, b = d / 2 - r, sh = new T.Shape(); sh.moveTo(-a, -d / 2 + 0); sh.lineTo(a, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -b); sh.lineTo(w / 2, b); sh.quadraticCurveTo(w / 2, d / 2, a, d / 2); sh.lineTo(-a, d / 2); sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, b); sh.lineTo(-w / 2, -b); sh.quadraticCurveTo(-w / 2, -d / 2, -a, -d / 2); const e = Math.min(r * .5, h * .2); return new T.ExtrudeGeometry(sh, { depth: h - e * 2, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: s, curveSegments: s * 2 }).rotateX(-Math.PI / 2).translate(0, e, 0); }
const BX = { w: .48, h: .4, d: .46, y: .882, z: -.665 }; let TX;
// جعبه‌ی پیتزا: بدنه و دری که از عقب باز می‌شود
function crate(mesh, lo) { const g = new T.Group(); g.name = 'crate'; g.position.set(0, BX.y, BX.z); const { w, h, d } = BX, P = new Part(), t = .018, c = 0xf1efe9, WH = [.32, 0], h1 = h - .06, W = (a, b, e, f, y0 = 0) => P.put(new Geo().box(a, y0, b, e, h1, f, c, 1, true), WH);
  if (lo) P.from(rbox(w, h, d, .035, 1), c, WH); else { W(-w / 2, -d / 2, -w / 2 + t, d / 2); W(w / 2 - t, -d / 2, w / 2, d / 2); W(-w / 2, d / 2 - t, w / 2, d / 2); W(-w / 2, -d / 2, w / 2, -d / 2 + t); P.put(new Geo().box(-w / 2, 0, -d / 2, w / 2, .02, d / 2, 0x2a2c2f, 1, true), PLA).put(new Geo().box(-w / 2 + t, .02, -d / 2 + t, w / 2 - t, .024, d / 2 - t, 0xb9bdc0, 1, true), ALU); for (const x of SGN) for (const z of SGN) P.put(new Geo().box(x * w / 2 - (x > 0 ? .02 : .006), 0, z * d / 2 - (z > 0 ? .02 : .006), x * w / 2 + (x > 0 ? .006 : .02), h1 + .001, z * d / 2 + (z > 0 ? .006 : .02), 0x1c1e20, 1, true), PLA); } g.add(mesh(P));
  if (!lo) { const lid = new T.Group(); lid.name = 'lid'; lid.position.set(0, h1, d / 2); const L = new Part(); L.from(rbox(w + .02, .062, d + .02, .03, 3).translate(0, 0, -d / 2), 0xb3262b, WH); L.put(new Geo().box(-.045, -.03, -d - .022, .045, .02, -d - .008, 0xb9bdc0, 1, true), MET); for (const x of SGN) L.put(new Geo().box(x * .14 - .02, -.03, .004, x * .14 + .02, .02, .018, 0x3a3d40, 1, true), MET); lid.add(mesh(L)); g.add(lid); }
  return g; }
// موتور پیک: همان هوندا با جعبه‌ی پیتزا و رنگ خودش
let CU; export function courier(k, fix) {
  if (CU) return CU; const mat = fix(solidMat()), mesh = P => { const o = new T.Mesh(P.build(), mat); o.castShadow = o.receiveShadow = true; return o; }; TX ||= signTexture('Pizza 021', '#b3262b', '#fff3d8', 512, 256); const sm = new T.MeshStandardMaterial({ map: TX, roughness: .45 }), own = new Map(); sm.name = 'sign';
  const make = (r, lo) => { r = r.clone(true); r.traverse(o => { if (!o.isMesh || !/^(paint|solid)$/.test(o.material.name)) return; let m = own.get(o.material); if (!m) { own.set(o.material, m = o.material.clone()); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.color.set(MOTO.color); } o.material = m; }); const cr = crate(mesh, lo); for (const [x, z, a, w] of [[BX.w / 2 + .0015, 0, Math.PI / 2, .37], [-BX.w / 2 - .0015, 0, -Math.PI / 2, .37], [0, -BX.d / 2 - .0015, Math.PI, .4]]) { const o = new T.Mesh(new T.PlaneGeometry(w, .2), sm); o.position.set(x, .18, z); o.rotation.y = a; cr.add(o); } r.getObjectByName('body').add(cr); return r; };
  return CU = { ...k, root: make(k.root, 0), lod: make(k.lod, 1), bb: new T.Box3(new T.Vector3(-.38, 0, -.98), new T.Vector3(.38, 1.28, .94)) };
}
export const boxAt = c => { const s = Math.sin(c.h), k = Math.cos(c.h); return [c.x - s * 1.32, c.z - k * 1.32]; };
