// بناهای معروف: میدان آزادی (از زیر طاقش می‌شود رد شد) و برج میلاد
import * as T from 'three';
import { Geo } from './geo.js';
import { lerp, smooth } from './util.js';
const MARB = 0xf1ece2, SHADE = 0xd9d2c5, TQ = 0x1795a0, DK = 0x23262b;
// سنگ، کاشی و شیشه را جدا برمی‌گرداند؛ مرکز پایه در صفر است
export function azadi() {
  const m = new Geo(), p = new Geo(), H = 50, AT = 25, ST = 15; // ارتفاع کل، نوک طاق اصلی، نوک طاق کناری
  const X = y => 11.4 + 13.4 * Math.pow(Math.max(0, 1 - y / 33), 2.3) + (y > 33 ? 1.5 * smooth(33, 45, y) : 0), Z = y => 8.6 + 8.6 * Math.pow(Math.max(0, 1 - y / 33), 2.1) + (y > 33 ? .9 * smooth(33, 45, y) : 0);
  const A = y => y >= AT ? 0 : 9.6 * Math.pow(1 - Math.pow(y / AT, 2.3), .62), B = y => y >= ST ? 0 : 5.6 * Math.pow(1 - Math.pow(y / ST, 2.3), .62), N = 9;
  const Y = [0]; while (Y.at(-1) < H - .01) { const y = Y.at(-1); Y.push(Math.min(H, y + (Math.abs(y - AT) < 3 || Math.abs(y - ST) < 2.5 ? .7 : y < 33 ? 1.6 : 2.4))); }
  const q = (a, b, c, d, col, k0 = 1, k1 = 1) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 3; m.quad(a, b, c, d, [0, a[1] / 3, w, d[1] / 3], col, k0, k1); };
  for (let i = 0; i < Y.length - 1; i++) { const y0 = Y[i], y1 = Y[i + 1], dk = .8 + .2 * smooth(0, 6, y0);
    for (const s of [1, -1]) {
      // نمای جلو و پشت: شیارهای عمودی که به بالا جمع می‌شوند
      for (const t of [1, -1]) for (let k = 0; k < N; k++) { const f = j => j / N, px = (j, y) => lerp(A(y), X(y), f(j)), gz = y => Z(y) - (k % 2 ? .5 : 0), P = (j, y) => [s * px(j, y), y, t * gz(y)], a = P(k, y0), b = P(k + 1, y0), c = P(k + 1, y1), d = P(k, y1), col = k % 2 ? SHADE : MARB; s * t > 0 ? q(a, b, c, d, col, dk, 1) : q(b, a, d, c, col, dk, 1);
        if (k) { const za = Z(y0), zb = Z(y1), xa = s * px(k, y0), xb = s * px(k, y1), e = t * .5, u = [xa, y0, t * za], v = [xa, y0, t * za - e], w = [xb, y1, t * zb - e], z = [xb, y1, t * zb]; (k % 2 ? 1 : -1) * s * t > 0 ? q(v, u, z, w, SHADE, dk * .8, .8) : q(u, v, w, z, SHADE, dk * .8, .8); } }
      // پهلوها
      for (const t of [1, -1]) for (let k = 0; k < 5; k++) { const pz = (j, y) => lerp(B(y), Z(y), j / 5), gx = y => X(y) - (k % 2 ? .45 : 0), a = [s * gx(y0), y0, t * pz(k, y0)], b = [s * gx(y0), y0, t * pz(k + 1, y0)], c = [s * gx(y1), y1, t * pz(k + 1, y1)], d = [s * gx(y1), y1, t * pz(k, y1)]; s * t < 0 ? q(a, b, c, d, k % 2 ? SHADE : MARB, dk, 1) : q(b, a, d, c, k % 2 ? SHADE : MARB, dk, 1); }
      // زیر طاق‌ها
      if (y0 < AT) for (const t of [1, -1]) { const L = 4; for (let k = 0; k < L; k++) { const z = (j, y) => t * lerp(y < ST ? B(y) : 0, Z(y), j / L), x = y => s * A(y), a = [x(y0), y0, z(k, y0)], b = [x(y0), y0, z(k + 1, y0)], c = [x(y1), y1, z(k + 1, y1)], d = [x(y1), y1, z(k, y1)], col = k % 2 ? 0xe6dfd2 : 0xcfc6b6; s * t > 0 ? q(a, b, c, d, col, .7, .74) : q(b, a, d, c, col, .7, .74); } }
      if (y0 < ST) for (const t of [1, -1]) { const a = [s * A(y0), y0, t * B(y0)], b = [s * X(y0), y0, t * B(y0)], c = [s * X(y1), y1, t * B(y1)], d = [s * A(y1), y1, t * B(y1)]; s * t < 0 ? q(a, b, c, d, SHADE, .68, .74) : q(b, a, d, c, SHADE, .68, .74); }
    } }
  // قاب فیروزه‌ای دور طاق اصلی و قوس تیزه‌دار بالایش
  for (const t of [1, -1]) { let o = null, u = null; for (let i = 0; i <= 40; i++) { const y = AT * Math.pow(i / 40, .8), a = [A(y) + .35, y, t * (Z(y) + .1)], yy = lerp(9, 32, i / 40), w = X(yy) * .86 * Math.pow(Math.max(0, 1 - Math.pow((yy - 9) / 23, 1.9)), .8), b = [w, yy, t * (Z(yy) + .12)]; for (const s of [1, -1]) { if (o) p.tube(s * o[0], o[1], o[2], s * a[0], a[1], a[2], .22, .22, 5, TQ); if (u && u[0] < X(u[1])) p.tube(s * u[0], u[1], u[2], s * b[0], b[1], b[2], .16, .16, 5, i % 2 ? 0xe9e2d3 : TQ); } o = a; u = b; }
    // لوزی‌های کاشی بین دو قوس
    for (let r = 0; r < 5; r++) for (let k = -r - 1; k <= r + 1; k++) { const y = 31 - r * 1.35, x = k * 1.25, z = t * (Z(y) + .06); if (Math.abs(x) > 6.2 * Math.pow(Math.max(0, 1 - Math.pow((y - 9) / 23, 1.9)), .8) + .6 || y < AT + .6 && Math.abs(x) < A(y) + 1) continue; const a = [x, y - .42, z], b = [x + .36, y, z], c = [x, y + .42, z], d = [x - .36, y, z]; t > 0 ? p.quad(a, b, c, d, undefined, TQ) : p.quad(d, c, b, a, undefined, TQ); } }
  // تاج: شکاف‌های تیره، چهار برجک و لبه‌ی کنگره‌دار
  const x = X(H), z = Z(H); for (const t of [1, -1]) { for (let k = -4; k <= 4; k++) if (k) p.box(k * 2.45 - .42, 36.5, t * (z - .15) - .3, k * 2.45 + .42, 46.8 - Math.abs(k) * .35, t * (z - .15) + .3, DK); for (let k = -2; k <= 2; k++) p.box(t * (x - .15) - .3, 37.5, k * 2.9 - .4, t * (x - .15) + .3, 46.4, k * 2.9 + .4, DK); }
  for (const t of [1, -1]) p.box(-1.25, 34, t * (z - .1) - .3, 1.25, 47.2, t * (z - .1) + .3, 0x2b5963);
  m.box(-x - .5, H, -z - .5, x + .5, H + 1.1, z + .5, MARB, 3, true).box(-x + 1.6, H + 1.1, -z + 1.6, x - 1.6, H + 2.4, z - 1.6, SHADE, 3); for (const a of [1, -1]) for (const b of [1, -1]) m.box(a * (x - 1.4) - 1.5, H + 1.1, b * (z - 1.4) - 1.5, a * (x - 1.4) + 1.5, H + 3.1, b * (z - 1.4) + 1.5, MARB, 3); for (let k = -4; k <= 4; k++) for (const t of [1, -1]) m.box(k * 2 - .5, H + 1.1, t * (z - .2) - .4, k * 2 + .5, H + 1.9, t * (z - .2) + .4, MARB, 3);
  // سکوی کف و خط نور زیر طاق
  const n = new Geo(); for (const s of [1, -1]) for (const t of [1, -1]) { n.box(s * 9.75 - .06, .12, t * 11 - 4.6, s * 9.75 + .06, .26, t * 11 + 4.6, 0xffe0a8); n.box(s * 17 - 6, .12, t * 17.55 - .05, s * 17 + 6, .3, t * 17.55 + .05, 0xffe0a8); }
  const legs = []; for (const [a, b] of [[0, 4], [4, 9], [9, 15]]) for (const s of [1, -1]) for (const t of [1, -1]) { const x0 = A(b * .4 + a * .6) + .1, x1 = X(a) - .1, z0 = B(b * .4 + a * .6) + .1, z1 = Z(a) - .1; legs.push([s > 0 ? x0 : -x1, t > 0 ? z0 : -z1, s > 0 ? x1 : -x0, t > 0 ? z1 : -z0, b - a, a]); }
  for (const s of [1, -1]) for (const [a, b] of [[15, 21], [21, 25]]) legs.push([s > 0 ? A(a) : -X(a), -Z(a), s > 0 ? X(a) : -A(a), Z(a), b - a, a]); legs.push([-X(26), -Z(26), X(26), Z(26), H + 1.1 - 25, 25]);
  return { m, p, n, legs, H };
}
export function milad() {
  const b = new Geo(), g = new Geo(), n = new Geo(), C = 0xcbc6bb, C2 = 0xb4aea2;
  // بدنه‌ی هشت‌ضلعی با پره‌های بتنی
  const R = y => 13.5 * Math.pow(1 - Math.min(1, y / 60), 2.6) + 5.6 - y * .008, oct = (r, k) => { const a = (k + .5) * Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }, Y = [0, 3, 7, 12, 18, 26, 36, 48, 62, 80, 100, 120, 140, 158];
  for (let i = 0; i < Y.length - 1; i++) for (let k = 0; k < 8; k++) { const y0 = Y[i], y1 = Y[i + 1], r0 = R(y0), r1 = R(y1), a = oct(r0, k), c = oct(r0, k + 1), d = oct(r1, k + 1), e = oct(r1, k); b.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [e[0], y1, e[1]], [d[0], y1, d[1]], undefined, k % 2 ? C : C2, .94, 1); const w = .55, v = (p, r, o) => [p[0] * (1 + o / r), p[1] * (1 + o / r)], h = (k + .5) * Math.PI / 4, tx = -Math.sin(h) * w, tz = Math.cos(h) * w, u = v(a, r0, .9), z = v(e, r1, .9); b.quad([u[0] + tx, y0, u[1] + tz], [u[0] - tx, y0, u[1] - tz], [z[0] - tx, y1, z[1] - tz], [z[0] + tx, y1, z[1] + tz], undefined, 0xdad5ca).quad([u[0] - tx, y0, u[1] - tz], [a[0] - tx, y0, a[1] - tz], [e[0] - tx, y1, e[1] - tz], [z[0] - tx, y1, z[1] - tz], undefined, C2, .85, .85).quad([a[0] + tx, y0, a[1] + tz], [u[0] + tx, y0, u[1] + tz], [z[0] + tx, y1, z[1] + tz], [e[0] + tx, y1, e[1] + tz], undefined, C2, .85, .85); }
  // راس: دوازده طبقه‌ی شیشه‌ای با حلقه‌های سفید و پره‌های مورب زیرش
  const F = [[7, 156], [11.5, 160.5], [16, 164.5], [18.6, 168], [19.6, 171], [19.8, 174], [19.4, 177], [18.2, 180], [16.2, 183], [13.6, 186], [10.8, 189], [8, 192]];
  for (let i = 0; i < F.length - 1; i++) { const [r0, y0] = F[i], [r1, y1] = F[i + 1]; if (i < 3) b.lathe([[r0, y0], [r1, y1]], 48, 0xdfdbd1); else { g.lathe([[r0 - .35, y0 + .7], [r1 - .35, y1]], 48, 0x2f4a59); b.lathe([[r0 - .5, y0 - .1], [r0 + .35, y0], [r0 + .35, y0 + .55], [r0 - .4, y0 + .72]], 48, 0xf0ede5); } }
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, c = Math.cos(a), s = Math.sin(a); b.tube(c * 6.4, 150, s * 6.4, c * 18.4, 167.6, s * 18.4, .3, .22, 5, 0xf0ede5); for (let i = 3; i < 10; i++) b.tube(c * F[i][0], F[i][1], s * F[i][0], c * F[i + 1][0], F[i + 1][1], s * F[i + 1][0], .1, .1, 4, 0xd8d4ca); }
  b.lathe([[8.4, 191.6], [8.4, 193], [6.2, 193.4], [5.6, 197], [3.6, 198], [3.4, 204], [2.2, 205]], 24, 0xe6e2d8, true); [[1.9, 1.7, 205, 222, 0xc8342a], [1.7, 1.45, 222, 238, 0xf2efe8], [1.45, 1.1, 238, 252, 0xc8342a], [1.1, .7, 252, 265, 0xf2efe8], [.6, .3, 265, 280, 0xc8342a]].forEach(([a, c, y, z, q]) => b.lathe([[a, y], [c, z]], 12, q, true)); for (let y = 208; y < 250; y += 7) b.lathe([[2.3, y], [2.6, y + .1], [2.6, y + .5], [2.3, y + .6]], 14, 0x8c8f94);
  n.lathe([[19.95, 168.15], [19.98, 168.4]], 48, 0xffdf9c).lathe([[17, 183.2], [17, 183.5]], 48, 0x9fe8ff).lathe([[14.2, 186.2], [14.2, 186.5]], 48, 0xffdf9c); for (const y of [222, 252, 279]) n.lathe([[1.9 - (y - 222) * .024, y], [2 - (y - 222) * .024, y + .5]], 10, 0xff4030);
  // لابی پای برج
  b.lathe([[30, 0], [30, 5.2], [31.5, 5.4], [31.5, 6.4], [24, 7.2], [17, 8]], 48, 0xe2ded4); g.lathe([[30.15, 1], [30.15, 4.6]], 48, 0x2f4a59); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832; b.tube(Math.cos(a) * 30.7, 0, Math.sin(a) * 30.7, Math.cos(a) * 30.7, 5.3, Math.sin(a) * 30.7, .3, .3, 8, 0xf0ede5); }
  return { b, g, n };
}
