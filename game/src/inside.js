// داخل چند مدل، سفید یا هم‌رنگ بدنه مانده بود؛ صندلی، داشبورد و رودری رنگ واقعی خودشان را می‌گیرند
import * as T from 'three';
import { clamp } from './util.js';
import { SEATS } from './seats.js';
// [صندلی, داشبورد و رودری, ۱: رنگ‌های تند هم عوض شود، ۲: کل رودری] رنگ‌ها خطی‌اند
const LOOK = { samand: [[.105, .1, .094], [.05, .05, .052], 1], pars: [[.12, .115, .108], [.06, .06, .062]], amggt: [[.03, .03, .032], [.022, .022, .024], 0, .16], azera: [[.2, .155, .112], [.045, .043, .042]], rrsport: [[.03, .03, .032], [.026, .025, .025]], cullinan: [[.52, .44, .34], [.4, .33, .25], 2], lexus: [[.24, .185, .135], [.05, .046, .042]], gt3: [[.03, .03, .032], [.024, .024, .026]], sportage: [[.06, .06, .064], [.035, .035, .037]], peugeot207: [[.05, .05, .054], [.035, .035, .038]] };
const MT = new Map(), trim = k => { const q = k.join(); let m = MT.get(q); if (!m) { m = new T.MeshStandardMaterial({ roughness: .78, metalness: 0, side: T.DoubleSide }); m.color.setRGB(...k); m.name = 'trim'; MT.set(q, m); } return m; };
export function tidy(root, id) {
  const K = LOOK[id], S = SEATS[id]; if (!K || !S) return; root.updateMatrixWorld(true); const v = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3(), L = []; let hw = 0;
  root.traverse(o => { if (o.isMesh && /^(solid|paint|matte|gloss)$/.test(o.material.name) && !/wheel/.test(o.parent.name) && !o.geometry.userData.tid) L.push(o); });
  for (const o of L) if (/^(solid|paint)$/.test(o.material.name)) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.z > S[2] - .1 && v.z < S[6] - .2 && v.y > S[1] && v.y < S[1] + .22) hw = Math.max(hw, Math.abs(v.x)); } } if (hw < .5) return;
  // نقطه‌ی v با عمود n داخل اتاق است؟ ۱ بله، ۰ نه
  const room = () => { const ax = Math.abs(v.x), u = clamp((v.y - S[5]) / (S[3] - S[5]), 0, 1); if (v.z < S[2] - (K[2] ? 1.8 : 1.3) || v.z > S[6] + (K[3] ? .6 : .42) || v.y < S[4] - .02 || v.y > S[3] - (K[2] ? -.02 : .1) || v.z > S[6] - .1 && v.y > S[5] + .15 + (K[3] || 0) - Math.max(0, v.z - S[6] - .2) * .3) return K[3] && v.y < S[3] - .06 && ax > hw * .45 && ax < hw * (.95 - .3 * u) && n.x * Math.sign(v.x) < .05 && n.y < .55 ? 1 : 0; return ax <= hw * (.86 - .3 * u) || n.x * Math.sign(v.x) < -.25 && ax <= hw * (.97 - .3 * u) ? 1 : 0; }, seatAt = () => v.z < S[2] + .42 && v.y < S[1] + .78 && Math.abs(v.x) > .1 && Math.abs(v.x) < hw - .16;
  for (const o of L) { const G = o.geometry, A = G.attributes, P = A.position, C = A.color, Q = A._mr; G.userData.tid = 1; N.getNormalMatrix(o.matrixWorld);
    if (!C) { // مدل کامل: داشبوردِ هم‌رنگ بدنه از پوسته جدا می‌شود
      const I = G.index, m = (I ? I.count : P.count) / 3 | 0, keep = [], cut = [], a = new T.Vector3(), b = new T.Vector3(), at = (i, q) => I ? I.getX(i * 3 + q) : i * 3 + q; for (let i = 0; i < m; i++) { const x = at(i, 0), y = at(i, 1), z = at(i, 2); v.set(0, 0, 0); n.set(0, 0, 0); for (const k of [x, y, z]) { v.add(a.fromBufferAttribute(P, k)); n.add(b.fromBufferAttribute(A.normal, k)); } v.multiplyScalar(1 / 3).applyMatrix4(o.matrixWorld); n.applyMatrix3(N).normalize(); (v.y < S[3] - .1 && room() ? cut : keep).push(x, y, z); }
      if (cut.length < 60) continue; const big = P.count > 65535, ix = l => new T.BufferAttribute(big ? new Uint32Array(l) : new Uint16Array(l), 1), g = new T.BufferGeometry(); for (const k in A) if (k === 'position' || k === 'normal') g.setAttribute(k, A[k]); g.setIndex(ix(cut)); g.userData.tid = 1; g.boundingBox = G.boundingBox; g.boundingSphere = G.boundingSphere; G.setIndex(ix(keep)); const q = new T.Mesh(g, trim(K[1])); q.name = 'trim'; q.position.copy(o.position); q.quaternion.copy(o.quaternion); q.scale.copy(o.scale); q.receiveShadow = true; o.parent.add(q); continue;
    }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); if (!room()) continue; const ax = Math.abs(v.x), r = C.getX(i), g = C.getY(i), b = C.getZ(i), l = r * .3 + g * .6 + b * .1, pt = Q ? Q.getZ(i) > .5 : 0, hot = Math.max(r, g, b) - Math.min(r, g, b) > .12; if (v.y > S[3] - .1 && (pt || !hot)) continue;
      if (!pt && (Q && Q.getY(i) > .5 || l < .3 && !(K[2] && hot) && !(K[2] > 1 && ax > hw * .62 && v.y < S[5]))) continue;
      const seat = seatAt(), k = K[seat ? 0 : 1], f = pt ? .9 : clamp(.45 + l * .7, .6, 1.1); C.setXYZ(i, k[0] * f, k[1] * f, k[2] * f); if (Q) { Q.setZ(i, 0); Q.setX(i, seat ? .72 : .8); Q.setY(i, 0); }
    } if (C.isInterleavedBufferAttribute) C.data.needsUpdate = true; else C.needsUpdate = true; if (Q) Q.needsUpdate = true; }
}
