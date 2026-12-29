// نقشه‌ی بیرون شهر قدیم: جاده‌ها، پستی‌وبلندی و زمین‌های صاف. اینجا فقط عدد و شکل است؛ ساختن در far.js
import * as T from 'three';
import { smooth, clamp, fbm, lerp } from './util.js';
import { R0, PAD0, FW, RAMP } from './plan.js';
// شهر جدید؛ تا وقتی کامل شود با نشانی city=2 باز می‌شود
export const NEW = !/[?&]city=1/.test(globalThis.location?.search || ''), U0 = -.04; // U0 تراز پیاده‌رو و خیابان شهر جدید
// // شهر جدید؛ ?city=1 نقشه‌ی قدیمی را می‌آورد

export const U = .13; // تراز زمین شهر دوم و همه‌ی زمین‌های ساخته‌شده
// w: پیاده‌رو، k: hwy بزرگراه، av بلوار، st خیابان، pi پیست، ru باند، di خاکی، de جاده‌ی کویر
const R = [
  // شرق
  ['hwE', 'hwy', 11, 0, [[1390, 330], [1470, 330], [1600, 352], [1790, 338], [1980, 268], [2160, 196], [2350, 136], [2540, 88], [2690, 62]]],
  ['blW', 'av', 9, 4.5, [[2690, 62], [2790, 42], [2900, 20], [3010, -10], [3100, -36], [3186, -40]]],
  ['blE', 'av', 9, 4.5, [[3274, -42], [3380, -48], [3490, -80], [3600, -130], [3720, -160]]],
  ['blS', 'st', 8, 4.5, [[3230, 4], [3232, 90], [3224, 180], [3230, 232], [3238, 290], [3240, 352]]],
  ['blN', 'st', 8, 4.5, [[3228, -84], [3222, -180], [3190, -270], [3176, -330], [3150, -400], [3140, -470]]],
  ['plz', 'st', 9, 4, [[3274, -40], [3261, -9], [3230, 4], [3199, -9], [3186, -40], [3199, -71], [3230, -84], [3261, -71]], 1],
  ['cor', 'st', 8, 5, [[2790, 42], [2765, 140], [2783, 232], [2812, 290], [2890, 334], [3000, 351], [3120, 351], [3240, 352], [3370, 340], [3500, 310], [3622, 240], [3700, 130], [3735, 10], [3720, -160]]],
  ['rgN', 'st', 8, 4.5, [[3720, -160], [3704, -270], [3620, -370], [3500, -440], [3370, -480], [3250, -484], [3140, -470], [3010, -450], [2900, -396], [2820, -300], [2780, -180], [2770, -60], [2790, 42]]],
  ['rgI', 'st', 6, 3.5, [[3404, -52], [3385, 60], [3310, 128], [3228, 142], [3130, 135], [3060, 70], [3036, -20], [3060, -130], [3130, -200], [3218, -215], [3310, -205], [3385, -140]], 1],
  ['c1', 'st', 6.5, 4, [[2783, 232], [2850, 232], [2960, 232], [3080, 232], [3170, 232], [3230, 232]]],
  ['c2', 'st', 6.5, 4, [[3230, 232], [3300, 232], [3420, 232], [3530, 232], [3622, 240]]],
  ['c3', 'st', 6, 3.5, [[3176, -330], [3110, -330], [3000, -330], [2900, -330], [2820, -300]]],
  ['c4', 'st', 6, 3.5, [[3176, -330], [3300, -336], [3440, -330], [3560, -306], [3620, -370]]],
  ['s1', 'st', 6, 3.5, [[3385, 60], [3480, 100], [3556, 170], [3622, 240]]],
  ['s2', 'st', 6, 3.5, [[3060, 70], [2970, 100], [2870, 112], [2765, 140]]],
  ['s3', 'st', 6, 3.5, [[3060, -130], [2970, -170], [2880, -188], [2780, -180]]],
  ['s4', 'st', 6, 3.5, [[3130, -200], [3074, -262], [3110, -330]]],
  ['s5', 'st', 6, 3.5, [[3310, -205], [3344, -270], [3300, -336]]],
  ['s6', 'st', 6, 3.5, [[3385, -140], [3460, -204], [3560, -222], [3704, -270]]],
  ['s7', 'st', 6, 3.5, [[3396, 6], [3500, 12], [3610, 40], [3728, 62]]],
  ['s8', 'st', 6, 3.5, [[3500, 12], [3512, -30], [3490, -80]]],
  ['hil', 'st', 5.5, 0, [[3370, -480], [3404, -556], [3330, -606], [3424, -650], [3350, -706], [3440, -752], [3390, -812]]],
  ['air', 'st', 7, 0, [[2900, -396], [2846, -470], [2770, -532], [2660, -556], [2560, -560], [2440, -566]]],
  ['run', 'ru', 22, 0, [[1960, -700], [2300, -706], [2700, -713], [3080, -720]]],
  ['tx1', 'ru', 9, 0, [[2440, -646], [2438, -676], [2440, -708]]],
  ['pia', 'st', 7, 0, [[2160, 196], [2150, 110], [2170, 40], [2186, -20], [2184, -60]]],
  ['pis', 'pi', 6.5, 0, [[2300, -66], [2180, -60], [2060, -76], [1990, -150], [2020, -250], [2110, -262], [2150, -190], [2220, -170], [2250, -250], [2190, -340], [2230, -410], [2340, -420], [2440, -370], [2420, -270], [2350, -210], [2400, -140], [2380, -80]], 1],
  ['sta', 'st', 7, 3, [[2778, -170], [2750, -176], [2730, -178]]],
  ['shb', 'st', 6, 3, [[3700, 130], [3726, 142], [3748, 144]]],
  // غرب
  ['hwW', 'de', 6.5, 0, [[-900, 330], [-985, 332], [-1120, 366], [-1290, 336], [-1440, 268], [-1540, 250], [-1640, 250], [-1720, 246], [-1800, 228], [-1930, 228], [-2010, 228], [-2090, 228]]],
  ['v1', 'di', 4.5, 0, [[-2090, 228], [-2170, 222], [-2260, 262]]],
  ['v2', 'di', 4, 0, [[-2010, 228], [-2022, 150], [-1990, 76], [-2050, 14]]],
  ['v3', 'di', 4, 0, [[-2090, 228], [-2112, 300], [-2074, 380], [-2130, 446]]],
  ['v4', 'di', 4, 0, [[-2050, 14], [-2130, 34], [-2192, 110], [-2170, 222]]],
  ['v5', 'di', 4, 0, [[-2112, 300], [-2196, 330], [-2260, 262]]],
  ['ruin', 'di', 4.5, 0, [[-2260, 262], [-2370, 306], [-2470, 262], [-2580, 300]]],
  ['min', 'di', 4.5, 0, [[-1310, -330], [-1440, -290], [-1570, -230], [-1700, -120], [-1850, -10], [-1990, 76]]],
];
const NAV = { ru: 0 };
export const ROADS = [...(NEW ? R0.map(([id, k, hw, w, pts, closed]) => ({ id: '0' + id, k, hw, w, pts, closed: !!closed, nav: 1, reg: 0 })) : []), ...R.map(([id, k, hw, w, pts, closed]) => ({ id, k, hw, w, pts, closed: !!closed, nav: NAV[k] ?? 1, reg: pts[0][0] > 0 ? 1 : 2 }))];

// زمین‌های صاف: [x0، z0، x1، z1، شیب کناره]
export const PAD = {
  shA: [2850, 180, 3110, 221.5], shB: [3278, 182, 3500, 221.5], vilS: [3014, 300, 3222, 338], vilN: [2924, -382, 3096, -339.5], gasE: [3520, 182, 3568, 221.5], fix: [2894, 246, 2978, 286],
  gasH: [1560, 370, 1614, 416], sta: [2536, -262, 2730, -94], shb: [3748, 40, 3946, 236], dri: [2010, -30, 2140, 60], apr: [2290, -676, 2640, -574], tyard: [2540, -548, 2660, -500],
  gasW: [-1626, 196, -1572, 242], vilW: [-1916, 186, -1812, 220], shW: [-2084, 184, -2022, 221.5], ruin: [-2660, 262, -2590, 338],
};
if (NEW) Object.assign(PAD, PAD0);
const FLAT = [...Object.values(PAD).map(p => [...p, 60]), [1975, -440, 2470, 10, 120], [1970, -765, 3085, -535, 120], [-2170, 60, -1930, 380, 130], [2800, 40, 3660, 300, 60]];
const CX = 3240, CZ = -60, blob = (x, z) => { const a = Math.atan2(z - CZ, x - CX), r = 510 + 40 * Math.sin(2 * a + .4) + 26 * Math.sin(3 * a + 1.2); return Math.hypot(x - CX, z - CZ) - r; };
export const urban = (x, z) => x > 2700 && x < 3860 && z > -580 && blob(x, z) < 6;
// خط ساحل: جلوی شهر دوم خلیج است
export const coast = x => x < 2250 ? 757 : 757 - 352 * smooth(2250, 2760, x) + 16 * Math.sin((x - 2760) * .013) * smooth(2700, 2900, x) + 260 * smooth(3560, 4100, x);
// چمن زمین: داخل شهر دوم کامل، بیرون آرام محو می‌شود
export const green = (x, z) => { if (inNew(x, z)) return (z > 640 ? .2 : x < -430 && z > 84 || x > 910 && z > 200 ? .18 : .85) * smooth(.3, .5, fbm(x * .02 + 4, z * .02, 2)) * (1 - smooth(690, 735, z)); if (x < 1900) return 0; const d = Math.min(Math.max(0, blob(x, z)), rect(x, z, [1985, -430, 2460, 0]), rect(x, z, [1990, -750, 3070, -545]), rect(x, z, [2540, -260, 2730, -96])); return Math.max(1 - smooth(6, 60, d), .55 * smooth(.42, .62, fbm(x * .006 + 2, z * .006, 3)) * smooth(1900, 2200, x)) * (1 - smooth(coast(x) - 60, coast(x) - 24, z)); };
export const sandy = (x, z) => smooth(-1500, -1820, x) * (1 - smooth(-520, -900, z));
const rect = (x, z, p) => Math.hypot(Math.max(p[0] - x, 0, x - p[2]), Math.max(p[1] - z, 0, z - p[3]));
// بلندی خام؛ h: بلندی قبلی همان نقطه
export const padD = (x, z) => Math.min(...Object.values(PAD).map(p => rect(x, z, p)));
// شهر جدید: تخت، و از شمال آرام به تپه‌های بالاشهر می‌رسد
export const inNew = (x, z) => NEW && x > -940 && x < 1420 && z > -1320 && z < 757;
export function raw0(x, z, h) { // تا z=-500 تخت؛ بالاشهر با شیب ملایم تا میدان تجریش، بعد کوه
  if (z > 757) return h; const n = Math.max(0, -500 - z), e = smooth(-1060, -930, x) * (1 - smooth(1410, 1520, x)), f = fbm(x * .006 + 3, z * .006 + 8, 3) - .5, k = smooth(0, 470, n), mid = smooth(-760, -420, x) * (1 - smooth(560, 900, x));
  const H = U0 + 27 * k * (.35 + .65 * mid) + f * 14 * smooth(20, 200, n) + Math.max(0, h + .06) * lerp(1, .62, mid) * smooth(400, 700, n) - smooth(735, 757, z) * .02; return lerp(h, Math.max(U0, H), e);
}
export function farRaw(x, z, h) {
  if (x > 1850) {
    const c = coast(x), s = z - c; if (s > 0) return -.06 - s * .024 - Math.max(0, s - 62) * .07; const t = smooth(1850, 2150, x), n = Math.max(0, -712 - z), r = 1 - Math.abs(fbm(x * .0021 + 40, z * .0021, 4) * 2 - 1), f = fbm(x * .0042 + 9, z * .0042 + 4, 5), D = Math.max(0, Math.min(blob(x, z), 1e3)), far = smooth(150, 1000, D), land = 1 - smooth(c - 210, c - 10, z);
    const e = (f * 34 + 3) * smooth(0, 200, D) + (r * 105 * far + smooth(3700, 4300, x) * r * 130) * land + Math.pow(n / 1000, 1.7) * (260 + r * 330);
    h = lerp(h, D < 1 ? U : Math.max(U, e * (.15 + .85 * land) * smooth(0, 160, D) + U), t);
  } else if (x < -1420) {
    const t = smooth(-1420, -1700, x), n = Math.max(0, -760 - z), r = 1 - Math.abs(fbm(x * .0021 + 40, z * .0021, 4) * 2 - 1), w = fbm(x * .004, z * .004 + 7, 3), q = x * .013 + z * .005 + w * 7, dn = Math.pow(1 - Math.abs(Math.sin(q)), 1.6) * 8.5 + w * 7, m = Math.max(0, -2500 - x);
    h = lerp(h, z > 757 ? h : Math.max(0, dn * (1 - smooth(640, 757, z)) + Math.pow(n / 1000, 1.7) * (200 + r * 320) + Math.pow(m / 700, 1.5) * 150 * r * (1 - smooth(300, 700, z))), t);
  }
  if (x > 1400 || x < -1400) { let k = 0; for (const p of FLAT) { if (x < p[0] - p[4] || x > p[2] + p[4] || z < p[1] - p[4] || z > p[3] + p[4]) continue; const d = rect(x, z, p); k = Math.max(k, 1 - smooth(14, 14 + p[4] * .75, d)); } if (h > -.5) h = lerp(h, U, k); }
  return h;
}
export function spline(road, raw) {
  const c = new T.CatmullRomCurve3(road.pts.map(p => new T.Vector3(p[0], 0, p[1])), road.closed, 'centripetal'); c.arcLengthDivisions = 60 * road.pts.length; const L = c.getLength(), n = Math.ceil(L / 6), P = c.getSpacedPoints(n).map(p => [p.x, 0, p.z]); if (road.closed) P.pop();
  P.forEach(p => { p[1] = Math.max(.02, raw(p[0], p[2])); }); const m = P.length, N = road.k === 'hwy' || road.k === 'de' ? 260 : 60; for (let k = 0; k < N; k++) for (let i = road.closed ? 0 : 1; i < (road.closed ? m : m - 1); i++) P[i][1] = (P[(i + m - 1) % m][1] + P[i][1] + P[(i + 1) % m][1]) / 3;
  return Object.assign(road, { P, L, n: m });
}
// نیم‌رخ راه: بزرگراه، راه‌های روستا و خیابان‌های شهر دوم کاملاً هم‌ترازند؛ راه‌های کوهستانی شیب محدود و نرم دارند. سر جاده با آسفالت شهر قدیم یکی است
const GRADE = { hil: .075, min: .075 }, done = [];
function level0(r) { // جای تقاطع‌ها و بخش تخت ثابت است؛ بینشان راه نرم بالا می‌رود
  const P = r.P, m = P.length, A = new Array(m).fill(null); if (r.closed) { const h = P.every(p => p[2] > -505) ? U0 : P.reduce((q, p) => q + p[1], 0) / m; for (const p of P) p[1] = h; done.push(r); return r; }
  for (let i = 0; i < m; i++) { if (P[i][2] > -505) { A[i] = U0; continue; } let d = 1e9; for (const o of done) for (const q of o.P) { const x = q[0] - P[i][0], z = q[2] - P[i][2]; if (x > 14 || x < -14 || z > 14 || z < -14) continue; const e = Math.hypot(x, z); if (e < o.hw * .8 + 2 && e < d) { d = e; A[i] = q[1]; } } }
  // سر پیچ‌های تند راه تقریباً تخت می‌شود (مثل جاده‌ی واقعی)؛ وگرنه لبه‌ی داخلی پیچ پله می‌افتاد
  const L = 6, bend = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], d = Math.atan2(b[0] - p[0], b[2] - p[2]) - Math.atan2(p[0] - a[0], p[2] - a[2]); return i && i < m - 1 ? Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) : 0; }), gr = j => { let b = 0; for (let i = j - 3; i <= j + 2; i++) b = Math.max(b, bend[i] || 0); return lerp(.115, .012, smooth(.12, .36, b)); }; let k = -1; for (let i = 0; i <= m; i++) { if (i < m && A[i] === null) continue; const a = k, b = i; if (b < m) P[b][1] = A[b]; if (a >= 0 && b < m) { const n = b - a, h0 = A[a], h1 = A[b]; for (let j = a + 1; j < b; j++) { const t = (j - a) / n, u = n > 9 ? lerp(t, t * t * (3 - 2 * t), .45) : t; P[j][1] = lerp(h0, h1, u) + clamp(P[j][1] - lerp(h0, h1, u), -3, 3) * Math.sin(Math.PI * t) ** 2 * clamp(n / 30, 0, 1); } } else if (a >= 0) for (let j = a + 1; j < m; j++) { const g = gr(j) * L; P[j][1] = clamp(P[j][1], P[j - 1][1] - g, P[j - 1][1] + g); } else if (b < m) for (let j = b - 1; j >= 0; j--) P[j][1] = clamp(P[j][1], P[j + 1][1] - .1 * L, P[j + 1][1] + .1 * L); k = i; }
  for (let q = 0; q < 10; q++) for (let i = 1; i < m - 1; i++) if (A[i] === null) P[i][1] = (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4; done.push(r); return r;
}
export function level(r) {
  if (r.reg === 0) return level0(r);
  const P = r.P, m = P.length; if (r.reg === 1 && r.id !== 'hil' || r.reg === 2 && r.id !== 'min') { const e = r.id === 'hwE' ? 1390 : r.id === 'hwW' ? -900 : null; for (const p of P) p[1] = e === null ? U : lerp(NEW ? U0 : -.088, U, smooth(4, 90, Math.abs(p[0] - e))); return r; }
  const g = GRADE[r.id] || .04, L = 6, a = r.id === 'min' ? P[0][1] : U; P[0][1] = a; if (r.id === 'min') P[m - 1][1] = U;
  for (let q = 0; q < 900; q++) { let mv = 0; for (let i = 0; i < m - 1; i++) { const d = P[i + 1][1] - P[i][1], x = Math.abs(d) - g * L; if (x > 1e-4) { mv = 1; const s = Math.sign(d) * x / 2; if (i) P[i][1] += s; if (i + 1 < m - 1) P[i + 1][1] -= s; if (!i) P[1][1] -= s; if (i + 1 === m - 1) P[i][1] += s; } } if (!mv) break; }
  for (let q = 0; q < 24; q++) for (let i = 1; i < m - 1; i++) P[i][1] = (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4; return r;
}
// راست مسیر در نقطه‌ی k
export const side = (r, k) => { const P = r.P, m = P.length, a = r.closed ? P[(k + m - 1) % m] : P[Math.max(0, k - 1)], b = r.closed ? P[(k + 1) % m] : P[Math.min(m - 1, k + 1)], x = b[2] - a[2], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
// فاصله تا لبه‌ی نزدیک‌ترین جاده، با جست‌وجوی خانه‌ای
const HC = 32, hash = new Map(); export function index() {
  for (const r of ROADS) { const m = r.P.length; for (let k = 0; k < (r.closed ? m : m - 1); k++) { const a = r.P[k], b = r.P[(k + 1) % m], g = r.hw + 14, s = { r, ax: a[0], az: a[2], dx: b[0] - a[0], dz: b[2] - a[2], y0: a[1], y1: b[1], x0: Math.min(a[0], b[0]) - r.hw, x1: Math.max(a[0], b[0]) + r.hw, z0: Math.min(a[2], b[2]) - r.hw, z1: Math.max(a[2], b[2]) + r.hw }; s.l = s.dx * s.dx + s.dz * s.dz; for (let i = Math.floor((Math.min(a[0], b[0]) - g) / HC); i <= Math.floor((Math.max(a[0], b[0]) + g) / HC); i++) for (let j = Math.floor((Math.min(a[2], b[2]) - g) / HC); j <= Math.floor((Math.max(a[2], b[2]) + g) / HC); j++) { const q = i * 4096 + j; (hash.get(q) || hash.set(q, []).get(q)).push(s); } } }
}
export function edge(x, z, no) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let e = 14; if (L) for (const s of L) { if (s.r === no || x < s.x0 - e || x > s.x1 + e || z < s.z0 - e || z > s.z1 + e) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), u = x - s.ax - s.dx * t, v = z - s.az - s.dz * t, d = Math.sqrt(u * u + v * v) - s.r.hw; if (d < e) e = d; } return e; }
// فاصله تا لبه‌ی بیرونی پیاده‌روی نزدیک‌ترین خیابان؛ منفی یعنی داخل آن
export function walkD(x, z, no) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let e = 9; if (L) for (const s of L) { const R = e + s.r.w; if (s.r === no || x < s.x0 - R || x > s.x1 + R || z < s.z0 - R || z > s.z1 + R) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), u = x - s.ax - s.dx * t, v = z - s.az - s.dz * t, d = Math.sqrt(u * u + v * v) - s.r.hw - s.r.w; if (d < e) e = d; } return e; }
// بلندی خودِ راه (نه زمین زیرش): سر تقاطع‌ها بین دو راه نرم میانگین گرفته می‌شود. بیرون راه: null
const RYm = new Map(); export function roadY(x, z) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); if (!L) return null; RYm.clear(); for (const s of L) { const R = 1 + s.r.w; if (x < s.x0 - R || x > s.x1 + R || z < s.z0 - R || z > s.z1 + R) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), u = x - s.ax - s.dx * t, v = z - s.az - s.dz * t, e = Math.sqrt(u * u + v * v) - s.r.hw - s.r.w; if (e > 1) continue; const o = RYm.get(s.r); if (!o) RYm.set(s.r, [e, s.y0 + (s.y1 - s.y0) * t]); else if (e < o[0]) { o[0] = e; o[1] = s.y0 + (s.y1 - s.y0) * t; } } let w = 0, y = 0; for (const [e, h] of RYm.values()) { const k = (1.001 - e) ** 2; w += k; y += k * h; } return w ? y / w : null; }
// 2 آسفالت، 1 پیاده‌رو، 0 زمین
export function kind(x, z) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let o = 0; if (L) for (const s of L) { const R = s.r.w; if (x < s.x0 - R || x > s.x1 + R || z < s.z0 - R || z > s.z1 + R) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), u = x - s.ax - s.dx * t, v = z - s.az - s.dz * t, d = Math.sqrt(u * u + v * v) - s.r.hw; if (d < 0) return 2; if (d < s.r.w) o = 1; } return o; }
const PL = Object.values(PAD).filter(p => p !== PAD.apr && p !== PAD.dri && p !== PAD.ruin); export const onPad = (x, z, g = 0) => { for (const p of PL) if (x > p[0] - g && x < p[2] + g && z > p[1] - g && z < p[3] + g) return true; return false; };
// ───── پل بزرگراه و رمپ‌ها: ارتفاع جدا از زمین ─────
export const DECK = []; const DH = new Map(); // هر نوار: { P: [[x, y, z, nx, nz]…], hw, k }
export const OPEN = new Set(); // تکه‌های لبه‌ی بزرگراه که رمپ به آن چسبیده و دیوار ندارد: «شماره:سمت»
function strip(P, hw, k, more) { // P[k][5]: پهنای همان نقطه، اگر فرق داشته باشد
  const D = { P, hw, k, ...more }; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = b[2] - a[2], z = a[0] - b[0], l = Math.hypot(x, z) || 1; P[i][3] = x / l; P[i][4] = z / l; }
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], g = hw + 24, s = { D, i, ax: a[0], az: a[2], dx: b[0] - a[0], dz: b[2] - a[2], y0: a[1], y1: b[1], w0: a[5] || hw, w1: b[5] || hw }; s.l = s.dx * s.dx + s.dz * s.dz; for (let u = Math.floor((Math.min(a[0], b[0]) - g) / HC); u <= Math.floor((Math.max(a[0], b[0]) + g) / HC); u++) for (let v = Math.floor((Math.min(a[2], b[2]) - g) / HC); v <= Math.floor((Math.max(a[2], b[2]) + g) / HC); v++) { const q = u * 4096 + v; (DH.get(q) || DH.set(q, []).get(q)).push(s); } } DECK.push(D); return D;
}
export function decks() {
  if (!NEW || DECK.length) return; const c = new T.CatmullRomCurve3(FW.pts.map(p => new T.Vector3(p[0], 0, p[1])), false, 'centripetal'); c.arcLengthDivisions = 1800; const L = c.getLength(), n = Math.round(L / 6), Q = c.getSpacedPoints(n), P = Q.map((p, i) => { const s = i * L / n, e = Math.min(s, L - s); return [p.x, U0 + .09 + (FW.h - .1) * smooth(24, FW.rise, e), p.z, 0, 0]; }); const D = strip(P, FW.hw, 'fw');
  // رمپ‌های هر خیابانی که از زیر پل رد می‌شود
  const X = []; for (const id of RAMP) { const r = ROADS.find(r => r.id === '0' + id); if (!r) continue; let bi = 0, bd = 1e9; P.forEach((p, i) => r.P.forEach(q => { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d < bd) { bd = d; bi = i; } })); if (bd <= 12 && bi >= 40 && bi <= P.length - 40) X.push(bi); } X.sort((a, b) => a - b);
  // سرِ بالا: خط کمکی از لبه‌ی بزرگراه کم‌کم پهن می‌شود، بعد جدا می‌شود و پایین می‌آید. سرِ پایین: تا خودِ آسفالت خیابان می‌رسد
  const HW = FW.hw, RW = 3.6;
  for (const [q, bi] of X.entries()) for (const dir of [-1, 1]) for (const s of [-1, 1]) {
    const gap = Math.abs((X[q + dir] ?? 1e4) - bi), N = Math.min(27, Math.floor(gap / 2) - 1); if (N < 16) continue; const M = clamp(Math.round(N * .33), 6, 9), R = [], I = [];
    for (let k = 0; k <= N; k++) { const i = bi + dir * (N + 1 - k), p = P[i], u = k / N, o = s * (k < M ? HW - RW + (RW * 2 + .5) * smooth(0, M, k) : HW + RW + .5 + 13 * smooth(.45, 1, u)); I.push(i); R.push([p[0] + p[3] * o, p[1], p[2] + p[4] * o, 0, 0, RW]); }
    // دهانه: هر دو گوشه‌اش روی آسفالت خیابان باشد
    const W1 = 5.4, inn = (x, z, u, v) => Math.max(edge(x + v * W1, z - u * W1), edge(x - v * W1, z + u * W1)), dir2 = (a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }; let [u, v] = dir2(R.at(-2), R.at(-1));
    while (R.length > N - 5 && inn(R.at(-1)[0], R.at(-1)[2], u, v) < -.3) { [u, v] = dir2(R.at(-2), R.at(-1)); R.pop(); }
    { const b = R.at(-1); let t = 0; while (t < 34 && inn(b[0] + u * t, b[2] + v * t, u, v) > -.3) t += .5; if (t > 33) t = 1; for (let n = Math.max(1, Math.round(t / 4)), i = 1; i <= n; i++) R.push([b[0] + u * t * i / n, b[1], b[2] + v * t * i / n, 0, 0, RW]); }
    // شیب: از جایی که از بزرگراه جدا شد تا چند متر مانده به خیابان، یک‌دست
    { const A = [0]; for (let k = 1; k < R.length; k++) A.push(A[k - 1] + Math.hypot(R[k][0] - R[k - 1][0], R[k][2] - R[k - 1][2])); const a0 = A[M] - 3, a1 = A.at(-1) - 5; R.forEach((p, k) => { const u = clamp((A[k] - a0) / (a1 - a0), 0, 1); p[1] = lerp(p[1], U0 + .1, lerp(u * u * (3 - 2 * u), u, .35 * smooth(0, .2, u) * (1 - smooth(.8, 1, u)))); }); }
    if (R.filter(p => p[1] > .5 && p[1] < 4.5 && edge(p[0], p[2]) < 2).length > 1) continue; /* رمپی که روی لاین یک خیابان می‌افتاد ساخته نمی‌شود */
    { let t = 0; for (let k = R.length - 1; k > 0 && t < 7; k--) { R[k][5] = lerp(W1, RW, smooth(0, 7, t)); t += Math.hypot(R[k][0] - R[k - 1][0], R[k][2] - R[k - 1][2]); } }
    const E = I.slice(0, M + 1).map(i => { const p = P[i]; return [p[0] + p[3] * s * HW, p[1], p[2] + p[4] * s * HW]; }); for (let k = 0; k < M; k++) OPEN.add(Math.min(I[k], I[k + 1]) + ':' + s);
    const D2 = strip(R, RW, 'rp', { M, E, i0: I[0], s }), m = R.length >> 1, c = P[I[Math.min(m, N)]], e = D2.P[m]; D2.si = Math.hypot(e[0] + e[3] - c[0], e[2] + e[4] - c[2]) < Math.hypot(e[0] - e[3] - c[0], e[2] - e[4] - c[2]) ? 1 : -1;
  }
}
// دهانه‌ی رمپ روی زمین: پیاده‌رو و جدول این‌جا بریده می‌شود
export function mouth(x, z) { const L = NEW && DH.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); if (L) for (const s of L) { if (s.D.k !== 'rp' || Math.min(s.y0, s.y1) > U0 + .6) continue; const t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l; if (t < -.02 || t > 1.02) continue; if (Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) < s.w0 + (s.w1 - s.w0) * t + .15) return true; } return false; }
// بلندی پل زیر پای کسی که خودش آن بالاست؛ y: بلندی فعلی او
export function deckAt(x, z, y) { const L = NEW && DH.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let o = null; if (L) for (const s of L) { const t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l; if (t < -.02 || t > 1.02) continue; const d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t); if (d > s.w0 + (s.w1 - s.w0) * t + .3) continue; const Y = s.y0 + (s.y1 - s.y0) * t; if (y > Y - 1 && (o === null || Y > o)) o = Y; } return o; }
export const near0 = (x, z, g) => { if (!inNew(x, z)) return false; if (deckD(x, z) < 12) return true; for (let r = 0; r <= g; r += 15) for (let k = 0; k < (r ? 8 : 1); k++) if (edge(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r) < 13) return true; return false; };
export function deckD(x, z) { const L = NEW && DH.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let e = 24; if (L) for (const s of L) { const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.w0 - (s.w1 - s.w0) * t; if (d < e) e = d; } return e; }
// محله‌های شهر جدید
export const hood = (x, z) => z < -505 ? z < -960 ? 'Darband' : x < -230 ? 'Koohsar' : x > 580 ? 'Niavaran' : z < -860 ? 'Meydan Tajrish' : 'Bala Shahr' : Math.hypot(x + 650, z - 60) < 100 ? 'Meydan Azadi' : Math.hypot(x + 156, z - 70) < 62 ? 'Meydan Valiasr' : Math.hypot(x - 300, z - 70) < 60 ? 'Meydan Ferdowsi' : x > 606 && x < 920 && z > 470 ? 'Bandar' : z > 676 ? 'Bolvar Saheli' : x < -428 ? z > 84 ? 'Payin Shahr' : 'Shahrara' : x < -170 && z < 50 ? 'Laleh' : x > 910 && z > 200 ? 'Shahrak Sanati' : x > 400 && z < 90 || x > 600 ? 'Shahrak Shargh' : x > -20 && x < 184 && z > 84 && z < 390 ? 'Bazar Bozorg' : z < 84 ? 'Markaz-e Shahr' : z > 400 ? 'Khorasan' : 'Moniriyeh';
export const dusty = (x, z) => !inNew(x, z) || z < -505 || z > 735 ? 0 : (x < -428 && z > 84 || x > 910 && z > 200 ? .95 : .3) * smooth(.2, .45, fbm(x * .03 + 9, z * .03, 2)); // حیاط‌های خاکی پایین‌شهر و صنعتی
export const farName = (x, z) => x > 1950 && z < -520 && x < 3120 ? 'Foroodgah 021' : x > 1960 && x < 2480 && z < 80 && z > -470 ? 'Pist-e 021' : x > 2520 && x < 2740 && z > -280 && z < -80 ? 'Varzeshgah Azadi' : x > 3740 && z > 20 && z < 260 ? 'Shahr-e Bazi' : z > coast(x) - 4 && x > 1396 ? 'Sahel Firooze' : x > 2690 && x < 3860 && z > -580 ? Math.hypot(x - 3230, z + 40) < 230 ? 'Meydan Firooze' : z > 270 ? 'Bolvar Khalij' : z < -300 ? 'Bala Firooze' : 'Firooze Shahr' : x > 3280 && z < -470 && z > -900 ? 'Tappe Firooze' : x > 1396 ? (Math.abs(x - 1760) < 130 && Math.abs(z + 215) < 130 ? 'Mazrae Shargh' : 'Bozorgrah-e Shargh') : x < -2540 ? 'Ghale Ghadimi' : x < -1780 && x > -2320 && z > -60 && z < 500 ? 'Roosta-ye Kahgel' : 'Kavir-e Gharb';
