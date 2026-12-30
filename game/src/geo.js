// سازنده‌ی هندسه: چهارضلعی، جعبه، استوانه و سطح دوار با رنگ رأس
import * as T from 'three';
const tmp = new T.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c, k = 1) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r * k, c.g * k, c.b * k); return this.p.length / 3 - 1; }
  quad(a, b, c, d, uv = [0, 0, 1, 1], col = 0xffffff, k0 = 1, k1 = 1) {
    const q = tmp.set(col), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], w = d[0] === a[0] && d[1] === a[1] && d[2] === a[2] ? c : d, vx = w[0] - a[0], vy = w[1] - a[1], vz = w[2] - a[2]; // مثلث: گوشه‌ی چهارم روی اولی
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const s = this.v(...a, nx, ny, nz, uv[0], uv[1], q, k0); this.v(...b, nx, ny, nz, uv[2], uv[1], q, k0); this.v(...c, nx, ny, nz, uv[2], uv[3], q, k1); this.v(...d, nx, ny, nz, uv[0], uv[3], q, k1);
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return this;
  }
  // چهارضلعی رو به بالا با بافت هم‌تراز جهان: سطح‌های روی هم یکی دیده می‌شوند
  quadW(a, b, c, d, s = 3, col = 0xffffff) { const y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) + (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); if (y < 0) { const t = b; b = d; d = t; } const n = this.u.length; if (d[0] === a[0] && d[2] === a[2]) d = c; this.quad(a, b, c, d, undefined, col); [a, b, c, d].forEach((p, i) => { this.u[n + i * 2] = p[0] / s; this.u[n + i * 2 + 1] = -p[2] / s; }); return this; }
  // چهارضلعی رو به بالا با uv جدا برای هر گوشه
  quadUV(P, UV, col = 0xffffff) { const [a, b, c, d] = P, up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) + (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]) > 0, s = this.p.length / 3, q = tmp.set(col); for (let i = 0; i < 4; i++) this.v(...P[i], 0, 1, 0, UV[i][0], UV[i][1], q, 1); up ? this.i.push(s, s + 1, s + 2, s, s + 2, s + 3) : this.i.push(s, s + 2, s + 1, s, s + 3, s + 2); return this; }
  wall(ax, az, bx, bz, y0, y1, uv, col, k0 = 1, k1 = 1) { return this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], uv, col, k0, k1); }
  flat(x0, z0, x1, z1, y, s = 1, col, k = 1) { return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / s, -z1 / s, x1 / s, -z0 / s], col, k, k); }
  box(x0, y0, z0, x1, y1, z1, col = 0xffffff, s = 1, bottom = false) {
    const w = (x1 - x0) / s, d = (z1 - z0) / s, h = (y1 - y0) / s;
    this.wall(x0, z1, x1, z1, y0, y1, [0, 0, w, h], col); this.wall(x1, z1, x1, z0, y0, y1, [0, 0, d, h], col); this.wall(x1, z0, x0, z0, y0, y1, [0, 0, w, h], col); this.wall(x0, z0, x0, z1, y0, y1, [0, 0, d, h], col);
    this.flat(x0, z0, x1, z1, y1, s, col); if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, 0, w, d], col); return this;
  }
  // جعبه‌ی چرخیده حول محور y
  rbox(cx, y0, cz, w, h, d, a, col) { const g = new Geo().box(-w / 2, 0, -d / 2, w / 2, h, d / 2, col, 1, true); return this.add(g, new T.Matrix4().makeRotationY(a).setPosition(cx, y0, cz)); }
  // جعبه با لبه‌ی پخ‌خورده، و سطح دوار در یک نقطه
  bbox(x0, y0, z0, x1, y1, z1, r, col) { r = Math.min(r, (x1 - x0) / 2.1, (y1 - y0) / 2.1, (z1 - z0) / 2.1); const R = (y, i) => { const a = x0 + i, b = x1 - i, c = z0 + i, d = z1 - i; return [[a + r, y, d], [b - r, y, d], [b, y, d - r], [b, y, c + r], [b - r, y, c], [a + r, y, c], [a, y, c + r], [a, y, d - r]]; }, L = [R(y0, r * .6), R(y0 + r, 0), R(y1 - r, 0), R(y1, r * .6)]; for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) this.quad(L[k][i], L[k][(i + 1) % 8], L[k + 1][(i + 1) % 8], L[k + 1][i], undefined, col); const t = L[3], b = L[0]; for (const [p, q, u, v] of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) { this.quad(t[p], t[q], t[u], t[v], undefined, col); this.quad(b[v], b[u], b[q], b[p], undefined, col); } return this; }
  latheAt(pr, seg, col, x, y, z) { return this.add(new Geo().lathe(pr, seg, col), new T.Matrix4().makeTranslation(x, y, z)); }
  tube(ax, ay, az, bx, by, bz, r0, r1, seg = 6, col = 0xffffff) {
    const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), d = b.clone().sub(a), l = d.length(); const g = new Geo().lathe([[r0, 0], [r1, l]], seg, col, true);
    return this.add(g, new T.Matrix4().compose(a, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
  }
  lathe(pr, seg, col, cap = false, mod, us = 1) {
    const q = tmp.set(col).clone(), s = this.p.length / 3;
    pr.forEach(([r, y, c], j) => { const e = pr[Math.min(j + 1, pr.length - 1)], f = pr[Math.max(j - 1, 0)], dr = e[0] - f[0], dy = e[1] - f[1], l = Math.hypot(dr, dy) || 1, cc = c !== undefined ? new T.Color(c) : q;
      for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, m = mod ? mod(a, y) : 1; this.v(Math.cos(a) * r * m, y, Math.sin(a) * r * m, Math.cos(a) * dy / l, -dr / l, Math.sin(a) * dy / l, i / seg * us, y / 4, cc); } });
    for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < seg; i++) { const a = s + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    if (cap) { const [r, y] = pr[pr.length - 1], o = this.v(0, y, 0, 0, 1, 0, 0, 0, q); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; this.v(Math.cos(a) * r, y, Math.sin(a) * r, 0, 1, 0, 0, 0, q); } for (let i = 0; i < seg; i++) this.i.push(o, o + 2 + i, o + 1 + i); }
    return this;
  }
  add(g, m) {
    const s = this.p.length / 3, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < g.p.length; i += 3) { v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); }
    for (const a of g.u) this.u.push(a); for (const a of g.c) this.c.push(a); for (const a of g.i) this.i.push(a + s); return this;
  }
  move(x, y, z, a = 0) { const g = new Geo(); return g.add(this, new T.Matrix4().makeRotationY(a).setPosition(x, y, z)); }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
// نرمال صفر روی ویندوز سفید می‌سوزد؛ از خود مثلث‌ها دوباره حساب می‌شود
export function heal(g) {
  const N = g?.attributes?.normal, P = g?.attributes?.position, I = g?.index; if (!N || !P) return g; const bad = new Map(); for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > .3)) bad.set(i, [0, 0, 0]); if (!bad.size) return g;
  const n = I ? I.count : P.count, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); if (!v.some(k => bad.has(k))) continue; a.fromBufferAttribute(P, v[0]); b.fromBufferAttribute(P, v[1]).sub(a); c.fromBufferAttribute(P, v[2]).sub(a); b.cross(c); for (const k of v) { const q = bad.get(k); if (q) { q[0] += b.x; q[1] += b.y; q[2] += b.z; } } }
  for (const [i, q] of bad) { const l = Math.hypot(...q); l > 1e-12 ? N.setXYZ(i, q[0] / l, q[1] / l, q[2] / l) : N.setXYZ(i, 0, 1, 0); } N.needsUpdate = true; return g;
}
