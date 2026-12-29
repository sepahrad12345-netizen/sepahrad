// جای خالی کنار در: تا دیوار، ستون یا ماشین بغلی چقدر راه است؟ در فقط همان‌قدر باز می‌شود و آدم در همان فاصله می‌ایستد
import { lerp } from './util.js';
export const NARROW = .4; // کمتر از این، از آن طرف نمی‌شود سوار شد
export function doorRoom(W, cars, o, r) {
  if (!r || r.k === 'p') return 9; const s = Math.sin(o.h), c = Math.cos(o.h), y = o.y; let w = 1.12; const near = cars.filter(k => k !== o && Math.abs(k.y - y) < 2 && Math.hypot(k.x - o.x, k.z - o.z) < (k.L + o.L) / 2 + 1.6), a = r.k === 'c' ? r.z0 + .1 : r.piv[2] - .15, b = r.k === 'c' ? r.hz + .45 : r.hz - .45;
  for (let i = 0; i <= 6; i++) { const z = lerp(a, b, i / 6); for (let d = .12; d < w; d += .07) { const x = r.s * (r.hw + d), X = o.x + c * x + s * z, Z = o.z - s * x + c * z, p = W.push(X, Z, .06, y + .5, 1); if (p && Math.hypot(p[0], p[1]) > .02 || near.some(k => k.gap(X, Z).d < .05)) { w = d - .03; break; } } } return w;
}
