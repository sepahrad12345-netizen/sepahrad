// آینه‌ی ماشین در دید داخل: یک تصویر واقعی از پشت سر، هم برای آینه‌ی وسط هم آینه‌ی بغل. فقط روی کامپیوتر
import * as T from 'three';
import { SEATS } from './seats.js';
import { CK } from './ckpos.js';
export function makeRear({ r, sc }) {
  const rt = new T.WebGLRenderTarget(768, 256, { type: T.HalfFloatType, samples: 2 }), v = new T.PerspectiveCamera(25, 3, .25, 520), m = new T.MeshBasicMaterial({ map: rt.texture, color: 0xe4eaec }), q = new T.Quaternion(), p = new T.Vector3(), back = new T.Quaternion().setFromEuler(new T.Euler(-.035, 0, 0)), blk = new T.MeshStandardMaterial({ color: 0x101113, roughness: .5 }); let on = null, g = null, n = 0, tiny = [];
  // ریزه‌کاری‌هایی که در آینه‌ی کوچک دیده نمی‌شوند ولی خرج دارند
  const TINY = /^(ac|tank|balcony|wA|wB|wC)$/, LEAF = /^l[A-Z]$/, EVERY = [2, 2, 3, 5, 8];
  const glass = (w, h, u0, u1, r0 = .16) => { const s = new T.Shape(), a = w / 2, b = h / 2, k = h * r0 * 1.6; s.moveTo(-a + k, -b); s.lineTo(a - k, -b); s.quadraticCurveTo(a, -b, a, -b + k); s.lineTo(a, b - k); s.quadraticCurveTo(a, b, a - k, b); s.lineTo(-a + k, b); s.quadraticCurveTo(-a, b, -a, b - k); s.lineTo(-a, -b + k); s.quadraticCurveTo(-a, -b, -a + k, -b); const G = new T.ShapeGeometry(s, 6), P = G.attributes.position, U = G.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, u0 + (u1 - u0) * (P.getX(i) / w + .5), .14 + .74 * (P.getY(i) / h + .5)); return new T.Mesh(G, m); };
  return {
    // eye: چشم راننده در فضای کابین
    enter(o, eye) {
      this.leave(); on = o; tiny = []; sc.traverse(m => { if (m.isInstancedMesh && (TINY.test(m.name) || LEAF.test(m.name))) tiny.push(m); }); g = new T.Group(); const S = SEATS[o.c.id], K = CK[o.c.id] || {}; { const [x, y, z, w, h] = K.m || [0, S[3] - .13, S[6] - .1, .245, .07], c = new T.Vector3(x, y, z), d = eye.clone().sub(c).normalize(), M = glass(w * .93, h * .84, .8, .2); if (!K.m) { const b = new T.Mesh(new T.BoxGeometry(w + .012, h + .012, .026), blk), st = new T.Mesh(new T.CylinderGeometry(.008, .012, .1, 8), blk); b.position.copy(c).addScaledVector(d, -.016); b.lookAt(eye); st.position.set(x, y + .07, z + .03); st.rotation.x = .5; g.add(b, st); } M.position.copy(c).addScaledVector(d, K.m ? .012 : .001); M.lookAt(eye); g.add(M); }
      if (K.s) { const [x0, x1, y0, y1, z0] = K.s, M = glass((x1 - x0) * .84, (y1 - y0) * .78, .99, .6, .3); M.position.set((x0 + x1) / 2 + .004, (y0 + y1) / 2, z0 - .006); const d = eye.clone().sub(M.position).normalize(); M.lookAt(M.position.clone().add(new T.Vector3(d.x * .42, d.y * .2, -1))); g.add(M); }
      g.traverse(k => { k.frustumCulled = false; k.castShadow = false; }); (o.cab || o.root).add(g);
    },
    leave() { if (!g) return; g.removeFromParent(); g.traverse(k => k.geometry?.dispose()); g = null; on = null; },
    draw(tier = 0) {
      if (!on || n++ % (EVERY[tier] || 2)) return; const hid = tiny.filter(m => m.visible && (tier > 2 || !LEAF.test(m.name))); for (const m of hid) m.visible = false; const far = tier > 1 ? 260 : 520; if (v.far !== far) { v.far = far; v.updateProjectionMatrix(); } const o = on, S = SEATS[o.c.id], C = o.cab || o.root; C.updateWorldMatrix(true, false); v.position.copy(C.localToWorld(p.set(0, S[3] - .2, S[2] - .5))); C.getWorldQuaternion(q); v.quaternion.copy(q).multiply(back); v.updateMatrixWorld();
      const was = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, ac = r.autoClear, vis = o.root.visible; o.root.visible = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = true; r.setRenderTarget(rt); r.render(sc, v); r.setRenderTarget(was); r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu; r.autoClear = ac; o.root.visible = vis; for (const m of hid) m.visible = true;
    }
  };
}
