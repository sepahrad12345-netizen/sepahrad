// ابزارهای کوچک مشترک
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }
export const fa = n => String(n);
export const num = n => fa(Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ','));
export const toman = n => num(n) + ' Toman';
export const pause = () => new Promise(r => setTimeout(r));
// کار سنگین تکه‌تکه می‌شود تا صفحه یخ نزند: هر ۱۰ میلی‌ثانیه نوبت به لمس و نقاشی صفحه می‌رسد
let beat = 0; const MC = new MessageChannel(), WT = []; MC.port1.onmessage = () => WT.shift()?.();
export const air = () => performance.now() - beat < 10 ? null : new Promise(r => { WT.push(() => { beat = performance.now(); r(); }); MC.port2.postMessage(0); });
export async function ease(g) { let r; while (!(r = g.next()).done) { const a = air(); if (a) await a; } return r.value; }
