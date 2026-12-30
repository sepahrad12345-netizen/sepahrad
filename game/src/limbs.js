// ابزار مشترک حالت بدن: لولای درست آرنج و زانو، چرخش مچ، کف دست و انگشت‌ها، و منحنی زمان‌بندی
import * as T from 'three';
import { spin } from './gait.js';
import { clamp } from './util.js';
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = v3(0, 1, 0), wp = b => b.getWorldPosition(v3()), wq = b => b.getWorldQuaternion(new T.Quaternion());
const pq = new T.Quaternion(), mt = new T.Matrix4(), X1 = v3(1, 0, 0), r1 = new T.Quaternion();
export const put = (b, w) => { b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert()).multiply(w); b.updateWorldMatrix(false, true); };
// پایه از دو جهت: x طول استخوان
export const boneQ = (x, z) => { const X = x.clone().normalize(), Z = z.clone().addScaledVector(X, -z.dot(X)).normalize(); return new T.Quaternion().setFromRotationMatrix(mt.makeBasis(X, v3().crossVectors(Z, X), Z)); };
// دو استخوان با لولای درست: a شانه یا ران، b آرنج یا زانو، c مچ؛ pole سمتی که آرنج یا زانو می‌زند بیرون
export function limb(a, b, c, goal, pole) {
  const A = wp(a), l1 = A.distanceTo(wp(b)), l2 = wp(b).distanceTo(wp(c)), D = goal.clone().sub(A), d = clamp(D.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); D.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), K = A.clone().addScaledVector(D, x).addScaledVector(P, h), G = A.clone().addScaledVector(D, d), z = v3().crossVectors(D, P);
  put(a, boneQ(K.clone().sub(A), z)); put(b, boneQ(G.sub(K), z));
}
// پیچش دست حول ساعد: نصفش را خود ساعد می‌گیرد تا مچ مثل آب‌نبات نپیچد
export function hand(B, c, w, share = .5) {
  const F = B[c + 'Forearm'], H = B[c + 'Hand'], r = wq(F).invert().multiply(w), rest = c === 'R' ? 1.24 : -1.24; let t = 2 * Math.atan2(r.x, r.w) - rest; t = Math.atan2(Math.sin(t), Math.cos(t)); F.quaternion.multiply(pq.setFromAxisAngle(X1, clamp(t, -1.5, 1.5) * share)); F.updateWorldMatrix(false, true); put(H, w);
}
// جهت کف دست: df مچ به سمت انگشت‌ها، pn رو به بیرون کف دست
export function palm(rd, c, df, pn) {
  const K = rd.palmC ||= {}; let i = K[c]; const H = rd.B[c + 'Hand']; if (!i) { const F = rd.fingers()[c], at = n => F.find(o => o.userData.fk[0] === n && !o.userData.fk[1]), m = at(2) || at(1), a = at(1), b = at(4) || at(3); if (!m || !a || !b) return null; const o = wp(H), x = wp(m).sub(o).normalize(), s = wp(b).sub(wp(a)), n = v3().crossVectors(x, s).multiplyScalar(c === 'R' ? 1 : -1); i = K[c] = wq(H).invert().multiply(boneQ(x, n)).invert(); }
  return boneQ(df, pn).multiply(i);
}
// بستن انگشت‌ها: k هر چهار انگشت، th شست. محور خم شدن از خود دست درمی‌آید
export function curl(rd, c, k, th = k * .6, one = null) {
  const F = rd.fingers()[c], at = (n, j = 0) => F.find(o => o.userData.fk[0] === n && o.userData.fk[1] === j), a = at(1), b = at(4) || at(3), m = at(2) || a; if (!a || !b || a === b) return; const H = rd.B[c + 'Hand'], dir = wp(m).sub(wp(H)).normalize(), ax = wp(a).sub(wp(b)); ax.addScaledVector(dir, -ax.dot(dir)).normalize(); if (c === 'L') ax.negate();
  for (const f of F) { const [n, j] = f.userData.fk; if (n) spin(f, r1.setFromAxisAngle(ax, (one ? one[n - 1] ?? k : k) * [.85, 1.25, .85][j])); else if (j) spin(f, r1.setFromAxisAngle(ax, th * .7)); }
}
// کلفتی انگشت این بدن؛ یک بار از خود مدل حساب می‌شود
export const thick = rd => { if (rd.fr) return rd.fr; const R = [], v = v3(), L = rd.fingers().all, fs = new Set(L), sc = L[0] ? v3().setFromMatrixScale(L[0].matrixWorld).x : 1; rd.body.traverse(m => { if (!m.isSkinnedMesh) return; const S = m.skeleton, id = S.bones.map(b => fs.has(b) && b.userData.fk[0] > 0), A = m.geometry.attributes, si = A.skinIndex, sw = A.skinWeight; if (!si || !id.some(Boolean)) return; for (let i = 0; i < si.count; i++) { const k = si.getX(i); if (sw.getX(i) < .7 || !id[k]) continue; v.fromBufferAttribute(A.position, i).applyMatrix4(m.bindMatrix).applyMatrix4(S.boneInverses[k]); R.push(Math.hypot(v.y, v.z) * sc); } }); R.sort((a, b) => a - b); return rd.fr = R.length ? clamp(R[R.length * .95 | 0], .007, .032) : .012; };
// انگشت‌ها روی سطح صافی به بلندی y می‌خوابند و داخلش نمی‌روند؛ r کلفتی انگشت
export function lay(rd, c, y, keep, r = thick(rd)) {
  const F = rd.fingers()[c]; for (let n = 0; n < 5; n++) { const L = F.filter(o => o.userData.fk[0] === n).sort((a, b) => a.userData.fk[1] - b.userData.fk[1]); L.forEach((b, i) => { const a = wp(b), d = (L[i + 1] ? wp(L[i + 1]) : a.clone().addScaledVector(X1.clone().applyQuaternion(wq(b)), .024)).sub(a), l = d.length() || 1, k = clamp((y + r - a.y) / l, -1, .7); d.divideScalar(l); if (d.y >= k) return; const m = Math.sqrt(1 - k * k) / (Math.hypot(d.x, d.z) || 1); keep(b); spin(b, r1.setFromUnitVectors(d, v3(d.x * m, k, d.z * m).normalize())); }); }
}
// منحنی نرم از چند نقطه: K = [[زمان، مقدار یا آرایه], …]؛ سرعت در هر نقطه از همسایه‌ها می‌آید، در دو سر صفر است
export function key(K, t) {
  const n = K.length, V = i => K[i][1]; if (t <= K[0][0]) return V(0); if (t >= K[n - 1][0]) return V(n - 1); let i = 0; while (t > K[i + 1][0]) i++; const [t0, a] = K[i], [t1, b] = K[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = 3 * u2 - 2 * u3, h11 = u3 - u2;
  const m = (j, g) => { if (j <= 0 || j >= n - 1) return 0; const p = g(K[j - 1][1]), q = g(K[j][1]), r = g(K[j + 1][1]); if ((q - p) * (r - q) <= 0) return 0; return (r - p) / (K[j + 1][0] - K[j - 1][0]); }, f = g => h00 * g(a) + h10 * h * m(i, g) + h01 * g(b) + h11 * h * m(i + 1, g); return typeof a === 'number' ? f(x => x) : a.map((_, c) => f(x => x[c]));
}
