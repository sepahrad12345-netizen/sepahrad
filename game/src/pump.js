// دستگاه پمپ بنزین: بدنه، صفحه‌ی نمایش، جای نازل، کارت‌خوان؛ مبدأ کف دستگاه، دو رو به ±x
import * as T from 'three';
import { Geo } from './geo.js';
export const ISLE = .17, FACE = .3, HOSE = { x: .27, y: 1.98, z: .4 }, BOOT = { x: .285, y: .93, z: .24 };
export function pumpGeo() {
  const g = new Geo(), W = 0xe9ebe6, D = 0x1b1f24, GR = 0x0f7a4c, S = 0x9aa0a5; g.bbox(-.26, 0, -.48, .26, .09, .48, .02, 0x3a3e43).bbox(-.225, .09, -.45, .225, 1.06, .45, .035, W).bbox(-.2, 1.17, -.465, .2, 1.9, .465, .04, D).bbox(-.235, 1.9, -.49, .235, 2, .49, .035, GR); for (const z of [-.37, .37]) g.box(-.12, 1.04, z - .06, .12, 1.19, z + .06, S, 1, true);
  { const f = new Geo(), b = (x0, y0, z0, x1, y1, z1, c) => f.box(x0, y0, z0, x1, y1, z1, c, 1, true);
    b(.222, .16, -.4, .232, .6, .4, GR); for (let k = 0; k < 6; k++) b(.23, .2 + k * .03, -.34, .235, .212 + k * .03, -.06, 0x0a4d31); b(.222, .62, -.4, .23, .635, .4, S);
    // کارت‌خوان و صفحه‌کلید
    b(.222, .72, -.37, .245, 1, -.12, 0x2b3036); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b(.244, .75 + j * .042, -.34 + i * .045, .25, .78 + j * .042, -.307 + i * .045, j ? 0xc9ced2 : i === 2 ? 0x2f9e5a : i ? 0xe0b020 : 0xb3302b); b(.244, .94, -.2, .252, .955, -.135, 0x3aa0e8); b(.244, .76, -.18, .262, .9, -.14, 0x15181c);
    // قاب نمایشگر و برچسب سوخت
    b(.198, 1.27, -.41, .206, 1.83, .17, 0x0b0d10); b(.198, 1.27, .2, .207, 1.83, .42, 0xd9b01f); b(.205, 1.6, .22, .21, 1.8, .4, 0xf3f3ee); b(.205, 1.3, .22, .21, 1.56, .4, 0x15181c);
    // جای نازل
    b(.222, .7, .13, .305, 1.02, .16, D); b(.222, .7, .32, .305, 1.02, .35, D); b(.222, .7, .13, .305, .73, .35, D); b(.222, .73, .16, .232, 1.05, .32, 0x101215); b(.29, .7, .13, .305, .86, .35, D);
    // بازوی شیلنگ
    f.tube(.1, 1.96, HOSE.z, HOSE.x, HOSE.y + .03, HOSE.z, .022, .02, 10, 0x2b2f34); f.latheAt([[.024, -.05], [.028, -.02], [.026, .03], [.012, .04]], 12, S, HOSE.x, HOSE.y, HOSE.z);
    g.add(f, new T.Matrix4()); g.add(f, new T.Matrix4().makeRotationY(Math.PI)); // روی دوم چرخیده‌ی همین است
  } return g;
}
// سکوی پمپ: لبه‌ی گرد، راه‌راه هشدار، میله‌ی ضربه‌گیر دو سر
export function isleGeo(l = 2.75, w = .62) {
  const g = new Geo(), n = 10, R = w, P = []; for (const e of [1, -1]) for (let i = 0; i <= n; i++) { const a = (e > 0 ? 0 : Math.PI) + Math.PI * i / n; P.push([Math.cos(a) * R, e * (l - R) + Math.sin(a) * R]); } const N = P.length; for (let i = 0; i < N; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % N], L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(1, Math.round(L / .32)); for (let k = 0; k < m; k++) { const a = k / m, b = (k + 1) / m, A = [x0 + (x1 - x0) * a, z0 + (z1 - z0) * a], B = [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]; g.quad([B[0], 0, B[1]], [A[0], 0, A[1]], [A[0], ISLE, A[1]], [B[0], ISLE, B[1]], undefined, (i * 3 + k) % 2 ? 0x1d1f22 : 0xe0b11e); } } for (let i = 1; i + 1 < N; i++) g.quad([P[0][0], ISLE, P[0][1]], [P[i + 1][0], ISLE, P[i + 1][1]], [P[i][0], ISLE, P[i][1]], [P[0][0], ISLE, P[0][1]], undefined, 0xa9aaa6);
  for (const e of [1, -1]) { for (const x of [-.3, .3]) g.tube(x, ISLE, e * (l - .3), x, .95, e * (l - .3), .042, .042, 12, 0xc8291f).tube(x, .55, e * (l - .3), x, .72, e * (l - .3), .0435, .0435, 12, 0xf2f2ee); g.tube(-.3, .93, e * (l - .3), .3, .93, e * (l - .3), .042, .042, 12, 0xc8291f); } return g;
}
