// سفتیِ خودکار: برخورد هر وسیله از روی شکل واقعی خودش ساخته می‌شود، نه از فهرست دستی.
// شکل از بالا به خانه‌های ریز بریده می‌شود، بعد به چند جعبه یا یک دایره ساده می‌شود. ارتفاع هر تکه هم نگه داشته می‌شود.
const HI = 1.72, LO = .1; // تن آدم از کف تا سر
// چیزهایی که بدن واقعاً از لایشان رد می‌شود یا خودشان برخورد دقیق‌تری دارند
export const THIN = /^(tuft|crop|flw\d|flower|soil|leafs?|l[A-Z]|palm[LT]|w[A-F]|garland|glow|sig[A-Z0-9]|pool|rug|carpet|q_rug|puddle|cable|wire)/;
// تنه و شاخه‌ی درخت: برای آدم دقیق، برای ماشین فقط تنه
let KNOWN = {}; export const known = o => { KNOWN = o || {}; };
// شکلِ از پیش حساب‌شده فقط وقتی به کار می‌رود که مدل همان مدل باشد
const ready = (F, n) => { const e = KNOWN[n], o = {}; if (!e || e.n !== F.t.geo.attributes.position.count) return o; for (const k in e.s) o[k] = e.s[k].map(q => q.length === 5 ? { x: q[0], z: q[1], y0: q[2], y1: q[3], r: q[4] } : { x: q[0], z: q[1], y0: q[2], y1: q[3], hx: q[4], hz: q[5] }); if (e.t) F.tr = e.t; return o; };
export const WOOD = /^(w[A-F]|palmT|lY)$/;
// خانه‌های پر → جعبه‌ها؛ کمترین جعبه‌ای که شکل را خوب می‌پوشاند
function boxes(C, out, d = 0) {
  let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9; for (const c of C) { if (c[0] < i0) i0 = c[0]; if (c[0] > i1) i1 = c[0]; if (c[1] < j0) j0 = c[1]; if (c[1] > j1) j1 = c[1]; } const w = i1 - i0 + 1, h = j1 - j0 + 1;
  if (C.length / (w * h) > .84 || d > 6 || w * h < 7 || Math.min(w, h) < 2) { let lo = 9, hi = -9; for (const c of C) { if (c[2] < lo) lo = c[2]; if (c[3] > hi) hi = c[3]; } out.push([i0, j0, i1 + 1, j1 + 1, lo, hi]); return; }
  let best = 1e9, ax = 0, at = 0; for (let a = 0; a < 2; a++) { const n = a ? h : w, o = a ? j0 : i0, m0 = new Int32Array(n).fill(1e9), m1 = new Int32Array(n).fill(-1e9); for (const c of C) { const p = c[a] - o, q = c[1 - a]; if (q < m0[p]) m0[p] = q; if (q > m1[p]) m1[p] = q; }
    const R = new Float64Array(n + 1); let lo = 1e9, hi = -1e9, f = 0; for (let p = n - 1; p > 0; p--) { if (m0[p] < lo) lo = m0[p]; if (m1[p] > hi) hi = m1[p]; if (hi >= lo) f = f || p; R[p] = hi < lo ? 0 : (hi - lo + 1) * (f - p + 1); } lo = 1e9; hi = -1e9; for (let p = 1; p < n; p++) { if (m0[p - 1] < lo) lo = m0[p - 1]; if (m1[p - 1] > hi) hi = m1[p - 1]; const k = (hi < lo ? 0 : (hi - lo + 1) * p) + R[p]; if (k < best) { best = k; ax = a; at = o + p; } } }
  boxes(C.filter(c => c[ax] < at), out, d + 1); boxes(C.filter(c => c[ax] >= at), out, d + 1);
}
// نمونه‌های یک شکل را به خانه‌ها می‌ریزد و ساده می‌کند. S: [x, y, z, …]
export function fit(S, q, top = HI) {
  const M = new Map(); for (let i = 0; i < S.length; i += 3) { const y = S[i + 1], a = Math.floor(S[i] / q), b = Math.floor(S[i + 2] / q), k = (a + 4096) * 8192 + b + 4096; let c = M.get(k); if (!c) M.set(k, c = [a, b, 99, -99, 0]); if (y < c[2]) c[2] = y; if (y > c[3]) c[3] = y; if (y > LO && y < top) c[4]++; }
  let C = [...M.values()].filter(c => c[4] && c[2] < top - .07); if (!C.length) return []; { // سوراخ‌های بسته‌ی وسط (مثل زیر میز) پر می‌شوند
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9; for (const c of C) { i0 = Math.min(i0, c[0]); i1 = Math.max(i1, c[0]); j0 = Math.min(j0, c[1]); j1 = Math.max(j1, c[1]); } const w = i1 - i0 + 3, h = j1 - j0 + 3; if (w * h < 40000) { const G = new Uint8Array(w * h), st = [0]; let lo = 9, hi = -9; for (const c of C) { G[(c[1] - j0 + 1) * w + c[0] - i0 + 1] = 1; lo = Math.min(lo, c[2]); hi = Math.max(hi, c[3]); } G[0] = 2; while (st.length) { const p = st.pop(), x = p % w, y = p / w | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < w && b < h && !G[b * w + a]) { G[b * w + a] = 2; st.push(b * w + a); } } for (let p = 0; p < G.length; p++) if (!G[p]) C.push([p % w + i0 - 1, (p / w | 0) + j0 - 1, lo, hi, 1]); } }
  { // گرد است؟ یک دایره بس است
    let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9, lo = 99, hi = -99; for (const c of C) { i0 = Math.min(i0, c[0]); i1 = Math.max(i1, c[0]); j0 = Math.min(j0, c[1]); j1 = Math.max(j1, c[1]); lo = Math.min(lo, c[2]); hi = Math.max(hi, c[3]); } const w = i1 - i0 + 1, h = j1 - j0 + 1, x = (i0 + i1 + 1) / 2, z = (j0 + j1 + 1) / 2, r = (w + h) / 4; if (Math.max(w, h) / Math.min(w, h) < 1.22 && C.length / (w * h) > .6) { let n = 0; for (const c of C) if (Math.hypot(c[0] + .5 - x, c[1] + .5 - z) > r + .15) n++; if (n < C.length * .035 || Math.max(w, h) * q < .2) return [{ x: x * q, z: z * q, r: Math.max(.05, (r - .25) * q), y0: lo, y1: hi }]; } }
  const out = []; boxes(C, out); return out.map(b => ({ x: (b[0] + b[2]) / 2 * q, z: (b[1] + b[3]) / 2 * q, hx: Math.max(.03, (b[2] - b[0]) / 2 * q - q * .2), hz: Math.max(.03, (b[3] - b[1]) / 2 * q - q * .2), y0: b[4], y1: b[5] }));
}
// شکل یک نوع وسیله (در دستگاه خودش، کف در y=0)
export function shapeOf(geo, name = '', HI = 1.72) {
  const p = geo?.attributes?.position; if (!p || THIN.test(name) && !WOOD.test(name)) return []; geo.boundingBox || geo.computeBoundingBox(); const bb = geo.boundingBox, L = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z); if (bb.max.y < .14 || bb.min.y > HI - .05 || L > 60) return []; const q = Math.min(.12, Math.max(.035, L / 48)), ix = geo.index, N = ix ? ix.count : p.count, S = [], A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], rd = (i, o) => { const k = ix ? ix.getX(i) : i; o[0] = p.getX(k); o[1] = p.getY(k); o[2] = p.getZ(k); };
  for (let i = 0; i < N; i += 3) { rd(i, A); rd(i + 1, B); rd(i + 2, C); if (Math.min(A[1], B[1], C[1]) > HI || Math.max(A[1], B[1], C[1]) < -.4) continue; const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, n = Math.min(900, Math.ceil(ar / (q * q) * 1.6)); S.push(...A, ...B, ...C); for (let k = 0; k < n; k++) { let s = (k * .7548776662 + .31) % 1, t = (k * .569840291 + .17) % 1; if (s + t > 1) { s = 1 - s; t = 1 - t; } S.push(A[0] + ux * s + vx * t, A[1] + uy * s + vy * t, A[2] + uz * s + vz * t); } }
  return fit(S, q, HI);
}
// شکل نوع + ماتریس یک نمونه → مانع‌های دنیا
// همه‌ی نمونه‌های یک خانه؛ وسیله‌ی کوچک‌شده تا بالاتر از قد خودش هم حساب می‌شود
export function placeAll(F, c, out) {
  const n = F.a.name, w = WOOD.test(n); F.sh ||= ready(F, n); for (let i = 0; i < c.n; i++) { const o = i * 16, sy = c.m[o + 5] || 1, k = sy < .95 ? Math.max(1, Math.round(17.2 / sy)) : 17, S = F.sh[k] ||= shapeOf(F.t.geo, n, k === 17 ? 1.72 : k / 10); if (!S.length) continue; if (!w) { placeShape(S, c.m, o, out); continue; }
    if (n === 'lY') { out.push({ x: c.m[o + 12], z: c.m[o + 14], r: .5 * sy, y: c.m[o + 13], h: 3, g: 1, au: 1 }); continue; } placeShape(S, c.m, o, out, { man: 1 }); const r = F.tr ||= trunkR(F.t.geo); out.push({ x: c.m[o + 12], z: c.m[o + 14], r: r * sy, y: c.m[o + 13], h: 4, g: 1, au: 1 }); }
}
const trunkR = geo => { const p = geo.attributes.position, L = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .35 && y < 1.5) L.push(Math.hypot(p.getX(i), p.getZ(i))); } L.sort((a, b) => a - b); return Math.max(.14, Math.min(.5, L[L.length * .45 | 0] || .22)); };
export function placeShape(P, m, i, out, x) {
  const sx = Math.hypot(m[i], m[i + 2]) || 1, sz = Math.hypot(m[i + 8], m[i + 10]) || 1, sy = m[i + 5], c = m[i] / sx, s = -m[i + 2] / sx, Y = m[i + 13]; for (const e of P) {
    const X = m[i] * e.x + m[i + 8] * e.z + m[i + 12], Z = m[i + 2] * e.x + m[i + 10] * e.z + m[i + 14], y0 = Y + e.y0 * sy, h = Math.max(.05, (e.y1 - e.y0) * sy); if (e.r) { out.push({ x: X, z: Z, r: e.r * (sx + sz) / 2, y: y0, h, g: 1, au: 1, ...x }); continue; }
    let hx = e.hx * sx, hz = e.hz * sz; const a = Math.abs(c), b = Math.abs(s); if (a < .012 || b < .012) { if (a < .012) [hx, hz] = [hz, hx]; out.push({ x0: X - hx, x1: X + hx, z0: Z - hz, z1: Z + hz, y: y0, h, g: 1, au: 1, ...x }); continue; }
    const ex = hx * a + hz * b, ez = hx * b + hz * a; out.push({ x0: X - ex, x1: X + ex, z0: Z - ez, z1: Z + ez, y: y0, h, g: 1, au: 1, o: [X, Z, c, s, hx, hz], ...x }); }
  return out;
}
// سفتیِ چیزهای ثابت شهر (دیوارک، نرده، قفسه، سکو): از پیش حساب شده در assets/solid.bin
export function bakeOf(buf) {
  const d = new DataView(buf); if (d.getUint32(0, true) !== 0x31444c53) return null; const n = d.getUint16(4, true), M = new Map(); let o = 8 + n * 6; for (let i = 0; i < n; i++) { const p = 8 + i * 6, c = d.getUint16(p + 2, true); M.set(d.getInt8(p) * 4096 + d.getInt8(p + 1), [o, c]); o += c * 14; }
  let SH = {}; try { SH = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o))); } catch {}
  const f = (A, B, out) => { const e = M.get(A * 4096 + B); if (!e) return; for (let i = 0, p = e[0]; i < e[1]; i++, p += 14) { const x = A * 40 + d.getUint16(p, true) / 1600, z = B * 40 + d.getUint16(p + 2, true) / 1600, hx = d.getUint16(p + 4, true) / 1000, hz = d.getUint16(p + 6, true) / 1000, a = d.getUint16(p + 8, true) / 65535 * Math.PI / 2, y = d.getInt16(p + 10, true) / 100, h = d.getUint16(p + 12, true) / 100, c = Math.cos(a), s = Math.sin(a), ex = hx * c + hz * s, ez = hx * s + hz * c; out.push(a < .004 ? { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y, h, g: 1, au: 1, bk: 1 } : { x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y, h, g: 1, au: 1, bk: 1, o: [x, z, c, s, hx, hz] }); } }; f.shapes = SH; return f;
}
// جسمی که در زمان بازی به صحنه می‌آید (مجسمه، جعبه، کارتن): از شکل خودش سفت می‌شود. y0: بلندی زمین زیرش
export function solidOf(W, g, y0) {
  g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, a = Math.atan2(e[8], e[10]), c = Math.cos(a), s = Math.sin(a), X = e[12], Z = e[14], T = []; let L = 0; g.traverse(o => { if (!o.isMesh || o.material?.blending === 2 || o.visible === false) return; const p = o.geometry?.attributes?.position; if (!p || p.count > 200000) return; const ix = o.geometry.index, N = ix ? ix.count : p.count, m = o.matrixWorld.elements, V = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wx = m[0] * x + m[4] * y + m[8] * z + m[12] - X, wz = m[2] * x + m[6] * y + m[10] * z + m[14] - Z; V[i * 3] = wx * c - wz * s; V[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13] - y0; V[i * 3 + 2] = wx * s + wz * c; if (V[i * 3 + 1] < HI && V[i * 3 + 1] > -.5) L = Math.max(L, Math.abs(V[i * 3]), Math.abs(V[i * 3 + 2])); } T.push([V, ix, N]); });
  if (!L || L > 40) return []; const q = Math.min(.14, Math.max(.035, L / 24)), S = []; for (const [V, ix, N] of T) for (let i = 0; i < N; i += 3) { const [A, B, C] = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k) * 3); if (Math.min(V[A + 1], V[B + 1], V[C + 1]) > HI || Math.max(V[A + 1], V[B + 1], V[C + 1]) < 0) continue; const ux = V[B] - V[A], uy = V[B + 1] - V[A + 1], uz = V[B + 2] - V[A + 2], vx = V[C] - V[A], vy = V[C + 1] - V[A + 1], vz = V[C + 2] - V[A + 2], ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, n = Math.min(500, Math.max(1, Math.ceil(ar / (q * q) * 1.5))); for (let k = 0; k < n; k++) { let u = (k * .7548776662 + .31) % 1, w = (k * .569840291 + .17) % 1; if (u + w > 1) { u = 1 - u; w = 1 - w; } S.push(V[A] + ux * u + vx * w, V[A + 1] + uy * u + vy * w, V[A + 2] + uz * u + vz * w); } }
  const out = placeShape(fit(S, q), [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, X, y0, Z, 1], 0, []); out.forEach(W.addCol); return out;
}
