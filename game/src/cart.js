// چرخ‌دستی فلزی بار کنار محل کار: سفت، با قفسه و بسته‌ها؛ جنس از روی همین برداشته می‌شود
import * as T from 'three';
import { Geo } from './geo.js';
import { copyOf } from './carry.js';
let mt = null, g0 = null; const M = () => mt ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 });
// مبدأ وسط کف؛ جلویش رو به +z
function geo() {
  if (g0) return g0; const g = new Geo(), S = 0xaab0b4, K = 0x202327, C = [0xb48a58, 0xc49a63, 0xa97f4f, 0xb98f5c]; for (const x of [-.4, .4]) for (const z of [-.28, .28]) { g.tube(x, .14, z, x, 1.55, z, .013, .013, 8, S); g.tube(x * .86 - .02, .055, z * .86, x * .86 + .02, .055, z * .86, .055, .055, 14, K).box(x * .86 - .025, .06, z * .86 - .02, x * .86 + .025, .14, z * .86 + .02, 0x6d7478, 1, true); }
  g.box(-.41, .14, -.29, .41, .165, .29, 0x7d8488, 1, true).box(-.4, .8, -.28, .4, .815, .28, 0x8a9195, 1, true); for (const y of [.5, 1.18, 1.55]) { g.tube(-.4, y, -.28, .4, y, -.28, .009, .009, 6, S); for (const x of [-.4, .4]) g.tube(x, y, -.28, x, y, .28, .009, .009, 6, S); } for (let i = 1; i < 6; i++) g.tube(-.4 + i * .133, .165, -.28, -.4 + i * .133, 1.55, -.28, .005, .005, 5, S); for (const x of [-.4, .4]) for (let i = 1; i < 4; i++) g.tube(x, .165, -.28 + i * .14, x, 1.55, -.28 + i * .14, .005, .005, 5, S);
  let i = 0; for (const [x0, y0, z0, w, h, d] of [[-.37, .166, -.25, .36, .3, .44], [.02, .166, -.25, .34, .24, .42], [.05, .407, -.22, .28, .2, .34], [-.33, .467, -.2, .28, .16, .3], [-.37, .816, -.26, .24, .17, .2], [.16, .816, -.26, .21, .24, .2]]) { const c = C[i++ % 4]; g.box(x0, y0, z0, x0 + w, y0 + h, z0 + d, c, 1).box(x0 + w / 2 - .025, y0 + .001, z0 - .001, x0 + w / 2 + .025, y0 + h + .001, z0 + d + .001, 0xd9c39a, 1); } return g0 = g.build();
}
export function makeCart(W, sc, x, z, kind) {
  let B = null; for (const r of [1.7, 2.1, 2.6, 3.2]) { for (let k = 0; k < 12 && !B; k++) { const a = k / 12 * 6.2832, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r, h = Math.atan2(x - u, z - v), y = W.ground(u, v), ok = (p, q, e) => !W.push(p, q, e, W.ground(p, q) + .1, 1); if (!W.onRoad(u, v) && ok(u, v, .62) && ok(u + Math.sin(h) * .8, v + Math.cos(h) * .8, .28) && Math.abs(W.ground(x, z) - y) < .12) B = { u, v, h, y }; } if (B) break; }
  B ||= { u: x, v: z + 1.8, h: Math.PI, y: W.ground(x, z + 1.8) }; const G = new T.Group(), m = new T.Mesh(geo(), M()); m.castShadow = m.receiveShadow = true; G.add(m); const it = copyOf(kind, 1); it.position.set(0, .816, .06); G.add(it); G.position.set(B.u, B.y, B.v); G.rotation.y = B.h; sc.add(G); const s = Math.sin(B.h), c = Math.cos(B.h), e = [Math.abs(c) * .43 + Math.abs(s) * .31, Math.abs(s) * .43 + Math.abs(c) * .31], col = W.addCol({ x0: B.u - e[0], x1: B.u + e[0], z0: B.v - e[1], z1: B.v + e[1], y: B.y, h: 1.56, g: 1, au: 1 });
  return { at: [B.u + s * .72, B.v + c * .72], goal: [B.u + s * .06, B.y + .818, B.v + c * .06], show: on => { it.visible = on; }, drop: () => { G.removeFromParent(); W.rmCol(col); } };
}
// بسته‌ی بسته‌شده با کش روی ترک موتور
const ray = new T.Raycaster(); export const topY = (o, z = -(o.L / 2 - .35)) => { o.root.updateMatrixWorld(true); ray.set(o.root.localToWorld(new T.Vector3(0, 1.7, z)), new T.Vector3(0, -1, 0)); ray.far = 1.3; const h = ray.intersectObject(o.root, true).find(h => h.object.visible && !h.object.isSkinnedMesh && !h.object.userData.pk); return h ? o.root.worldToLocal(h.point.clone()).y : .86; };
export function tied(o, y = topY(o)) { const G = new T.Group(), m = copyOf('env', 1), g = new Geo(); for (const x of [-.08, .08]) g.box(x - .008, -.004, -.128, x + .008, .078, .128, 0xd8322a, 1, true); const s = new T.Mesh(g.build(), M()); G.add(m, s); G.position.set(0, y + .004, -(o.L / 2 - .35)); (o.bike?.body || o.cab).add(G); return G; }
