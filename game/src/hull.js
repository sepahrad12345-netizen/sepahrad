// پوسته‌ی واقعی هر وسیله: نمای از بالای بدنه به شکل چندضلعی؛ آدم، ماشین، دیوار و وسایل دقیقاً به همان می‌خورند و از هم رد نمی‌شوند
import * as T from 'three';
import { clamp } from './util.js';
const v = new T.Vector3(), m4 = new T.Matrix4(), HC = new Map();
function convex(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const H = []; for (const p of L) { while (H.length > 1 && c(H[H.length - 2], H[H.length - 1], p) <= 1e-9) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(P), ...half([...P].reverse())]; }
// رأس‌های کم‌اثر حذف می‌شوند تا حداکثر n رأس بماند
function thin(H, n) { H = H.slice(); while (H.length > n) { let b = 1e9, k = 0; for (let i = 0; i < H.length; i++) { const a = H[(i + H.length - 1) % H.length], c = H[i], d = H[(i + 1) % H.length], q = Math.abs((c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0])); if (q < b) { b = q; k = i; } } H.splice(k, 1); } return H; }
// محدب، در دستگاه خود وسیله (x چپ، z جلو)؛ آینه‌ها حساب نمی‌شوند
export function hullOf(kit, c, L, Wd) {
  const key = c.id + '|' + (kit.near ? 1 : 0); let H = HC.get(key); if (H) return H; const P = [], bike = c.bike, lo = bike ? .1 : .24, hi = bike ? 1.25 : c.group === 'work' ? 1.7 : .82, hw = Math.max(Wd, 1) / 2 + .12, hl = L / 2 + .12;
  try { kit.root.updateMatrixWorld(true); m4.copy(kit.root.matrixWorld).invert(); kit.root.traverse(o => { if (!o.isMesh || /glass|lamp|light/i.test(o.material?.name || '')) return; const p = o.geometry.attributes.position; if (!p) return; const M = o.matrixWorld.clone().premultiply(m4), st = Math.max(1, Math.floor(p.count / 9000)); for (let i = 0; i < p.count; i += st) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.y > lo && v.y < hi && Math.abs(v.x) < hw && Math.abs(v.z) < hl + 1) P.push([v.x, v.z]); } }); } catch {}
  if (P.length > 60) { for (let i = P.length - 1; i >= 0; i--) P.push([-P[i][0], P[i][1]]); H = thin(convex(P), bike ? 8 : 14); const xs = H.map(p => p[0]), zs = H.map(p => p[1]), w = Math.max(...xs), l = Math.max(...zs) - Math.min(...zs); if (w > (bike ? .1 : .5) && l > L * .7 && l < L * 1.4) { HC.set(key, H); return H; } }
  const w = Wd / 2, l = L / 2, r = bike ? w * .7 : .32; return [[-w, -l + r], [-w + r, -l], [w - r, -l], [w, -l + r], [w, l - r * 1.6], [w - r, l], [-w + r, l], [-w, l - r * 1.6]];
}
// چندضلعی در دنیا؛ موتور افتاده پهن‌تر و خوابیده است
const LIE = [1, -1].map(s => { const L = [[-.12, -.82], [.5, -.78], [.98, -.2], [1.02, .35], [.62, .84], [-.12, .92]].map(([x, z]) => [x * s, z]); return s > 0 ? L : L.reverse(); });
export function world(o, out = []) { const H = o.dn ? LIE[o.dn.a > 0 ? 0 : 1] : o.poly, s = Math.sin(o.h), c = Math.cos(o.h); out.length = 0; for (const p of H) out.push([o.x + p[0] * c + p[1] * s, o.z + p[1] * c - p[0] * s]); return out; }
// فاصله‌ی نقطه تا لبه: بیرون مثبت، داخل منفی؛ n از بدنه به بیرون
const G = { d: 0, x: 0, z: 0 };
export function gap(Q, x, z) {
  let best = 1e9, bx = 0, bz = 0, inn = -1e9, ix = 0, iz = 0, out = false; for (let i = 0, n = Q.length; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1e-6, nx = ez / l, nz = -ex / l, d = (x - a[0]) * nx + (z - a[1]) * nz; if (d > inn) { inn = d; ix = nx; iz = nz; } if (d > 0) out = true; const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (l * l), 0, 1), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, q = dx * dx + dz * dz; if (q < best) { best = q; bx = dx; bz = dz; } }
  if (out) { const d = Math.sqrt(best) || 1e-6; G.d = d; G.x = bx / d; G.z = bz / d; } else { G.d = inn; G.x = ix; G.z = iz; } return G;
}
const pr = (Q, x, z) => { let a = 1e9, b = -1e9; for (const p of Q) { const d = p[0] * x + p[1] * z; if (d < a) a = d; if (d > b) b = d; } return [a, b]; };
// هم‌پوشانی دو چندضلعی محدب: عمق و جهتی که A باید برود
const S = { d: 0, x: 0, z: 0, cx: 0, cz: 0 };
export function overlap(A, B, e = 0) {
  let best = 1e9, nx = 0, nz = 0; for (const Q of [A, B]) for (let i = 0, n = Q.length; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-5) continue; const x = ez / l, z = -ex / l, [a0, a1] = pr(A, x, z), [b0, b1] = pr(B, x, z), p = a1 + e - b0, q = b1 + e - a0; if (p <= 0 || q <= 0) return null; if (p < best) { best = p; nx = -x; nz = -z; } if (q < best) { best = q; nx = x; nz = z; } }
  // نقطه‌ی تماس: میانگین رأس‌های فرورفته
  let cx = 0, cz = 0, k = 0; for (const [Q, R] of [[A, B], [B, A]]) for (const p of Q) if (gap(R, p[0], p[1]).d < .02) { cx += p[0]; cz += p[1]; k++; } if (!k) { for (const p of A) { cx += p[0]; cz += p[1]; k++; } for (const p of B) { cx += p[0]; cz += p[1]; k++; } } S.d = best; S.x = nx; S.z = nz; S.cx = cx / k; S.cz = cz / k; return S;
}
// بدنه‌ی یک وسیله در برابر همه‌ی موانع شهر؛ f(dx, dz, cx, cz) برای هر برخورد. خروجی: بیشترین عمق
const box = [[0, 0], [0, 0], [0, 0], [0, 0]]; let SN = 0; const SC = 8;
export function hitWorld(W, Q, y, f, man = 0) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, max = 0; for (const p of Q) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; } const sn = ++SN;
  for (let a = Math.floor(x0 / SC); a <= Math.floor(x1 / SC); a++) for (let b = Math.floor(z0 / SC); b <= Math.floor(z1 / SC); b++) for (const c of W.nearColliders((a + .5) * SC, (b + .5) * SC)) {
    if (c.hn === sn) continue; c.hn = sn; if (c.off || c.man && !man || y > c.y + c.h - (c.s || (c.au ? man ? .2 : -.06 : 0)) || y + 1.6 < c.y) continue; let dx, dz, cx, cz;
    if (c.r) { if (c.x + c.r < x0 || c.x - c.r > x1 || c.z + c.r < z0 || c.z - c.r > z1) continue; const g = gap(Q, c.x, c.z), m = c.r - g.d; if (m <= 0) continue; dx = -g.x * m; dz = -g.z * m; cx = c.x + g.x * -c.r; cz = c.z + g.z * -c.r; if (m > max) max = m; }
    else { if (c.x1 < x0 || c.x0 > x1 || c.z1 < z0 || c.z0 > z1) continue; if (c.o) { const [ox, oz, k, s, hx, hz] = c.o; for (let i = 0; i < 4; i++) { const u = i === 0 || i === 3 ? -hx : hx, w = i < 2 ? -hz : hz; box[i][0] = ox + u * k + w * s; box[i][1] = oz + w * k - u * s; } } else { box[0][0] = box[3][0] = c.x0; box[1][0] = box[2][0] = c.x1; box[0][1] = box[1][1] = c.z0; box[2][1] = box[3][1] = c.z1; } const o = overlap(Q, box); if (!o) continue; dx = o.x * o.d; dz = o.z * o.d; cx = o.cx; cz = o.cz; if (o.d > max) max = o.d; }
    if (!f) return max; for (const p of Q) { p[0] += dx; p[1] += dz; } x0 += dx; x1 += dx; z0 += dz; z1 += dz; f(dx, dz, cx, cz); }
  return max;
}
