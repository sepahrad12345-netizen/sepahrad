// نقشه‌ی بیرون شهر قدیم: جاده‌ها، پستی‌وبلندی و زمین‌های صاف. اینجا فقط عدد و شکل است؛ ساختن در far.js
import * as T from 'three';
import { smooth, clamp, fbm, lerp } from './util.js';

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
export const ROADS = R.map(([id, k, hw, w, pts, closed]) => ({ id, k, hw, w, pts, closed: !!closed, nav: NAV[k] ?? 1, reg: pts[0][0] > 0 ? 1 : 2 }));

// زمین‌های صاف: [x0، z0، x1، z1، شیب کناره]
export const PAD = {
  shA: [2850, 180, 3110, 221.5], shB: [3278, 182, 3500, 221.5], vilS: [3014, 300, 3222, 338], vilN: [2924, -382, 3096, -339.5], gasE: [3520, 182, 3568, 221.5], fix: [2894, 246, 2978, 286],
  gasH: [1560, 370, 1614, 416], sta: [2536, -262, 2730, -94], shb: [3748, 40, 3946, 236], dri: [2010, -30, 2140, 60], apr: [2290, -676, 2640, -574], tyard: [2540, -548, 2660, -500],
  gasW: [-1626, 196, -1572, 242], vilW: [-1916, 186, -1812, 220], shW: [-2084, 184, -2022, 221.5], ruin: [-2660, 262, -2590, 338],
};
const FLAT = [...Object.values(PAD).map(p => [...p, 60]), [1975, -440, 2470, 10, 120], [1970, -765, 3085, -535, 120], [-2170, 60, -1930, 380, 130], [2800, 40, 3660, 300, 60]];
const CX = 3240, CZ = -60, blob = (x, z) => { const a = Math.atan2(z - CZ, x - CX), r = 510 + 40 * Math.sin(2 * a + .4) + 26 * Math.sin(3 * a + 1.2); return Math.hypot(x - CX, z - CZ) - r; };
export const urban = (x, z) => x > 2700 && x < 3860 && z > -580 && blob(x, z) < 6;
// خط ساحل: جلوی شهر دوم خلیج است
export const coast = x => x < 2250 ? 757 : 757 - 352 * smooth(2250, 2760, x) + 16 * Math.sin((x - 2760) * .013) * smooth(2700, 2900, x) + 260 * smooth(3560, 4100, x);
// چمن زمین: داخل شهر دوم کامل، بیرون آرام محو می‌شود
export const green = (x, z) => { if (x < 1900) return 0; const d = Math.min(Math.max(0, blob(x, z)), rect(x, z, [1985, -430, 2460, 0]), rect(x, z, [1990, -750, 3070, -545]), rect(x, z, [2540, -260, 2730, -96])); return Math.max(1 - smooth(6, 60, d), .55 * smooth(.42, .62, fbm(x * .006 + 2, z * .006, 3)) * smooth(1900, 2200, x)) * (1 - smooth(coast(x) - 60, coast(x) - 24, z)); };
export const sandy = (x, z) => smooth(-1500, -1820, x) * (1 - smooth(-520, -900, z));
const rect = (x, z, p) => Math.hypot(Math.max(p[0] - x, 0, x - p[2]), Math.max(p[1] - z, 0, z - p[3]));
// بلندی خام؛ h: بلندی قبلی همان نقطه
export const padD = (x, z) => Math.min(...Object.values(PAD).map(p => rect(x, z, p)));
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
const GRADE = { hil: .075, min: .075 };
export function level(r) {
  const P = r.P, m = P.length; if (r.reg === 1 && r.id !== 'hil' || r.reg === 2 && r.id !== 'min') { const e = r.id === 'hwE' ? 1390 : r.id === 'hwW' ? -900 : null; for (const p of P) p[1] = e === null ? U : lerp(-.088, U, smooth(4, 90, Math.abs(p[0] - e))); return r; }
  const g = GRADE[r.id] || .04, L = 6, a = r.id === 'min' ? P[0][1] : U; P[0][1] = a; if (r.id === 'min') P[m - 1][1] = U;
  for (let q = 0; q < 900; q++) { let mv = 0; for (let i = 0; i < m - 1; i++) { const d = P[i + 1][1] - P[i][1], x = Math.abs(d) - g * L; if (x > 1e-4) { mv = 1; const s = Math.sign(d) * x / 2; if (i) P[i][1] += s; if (i + 1 < m - 1) P[i + 1][1] -= s; if (!i) P[1][1] -= s; if (i + 1 === m - 1) P[i][1] += s; } } if (!mv) break; }
  for (let q = 0; q < 24; q++) for (let i = 1; i < m - 1; i++) P[i][1] = (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4; return r;
}
// راست مسیر در نقطه‌ی k
export const side = (r, k) => { const P = r.P, m = P.length, a = r.closed ? P[(k + m - 1) % m] : P[Math.max(0, k - 1)], b = r.closed ? P[(k + 1) % m] : P[Math.min(m - 1, k + 1)], x = b[2] - a[2], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
// فاصله تا لبه‌ی نزدیک‌ترین جاده، با جست‌وجوی خانه‌ای
const HC = 32, hash = new Map(); export function index() {
  for (const r of ROADS) { const m = r.P.length; for (let k = 0; k < (r.closed ? m : m - 1); k++) { const a = r.P[k], b = r.P[(k + 1) % m], g = r.hw + 14, s = { r, ax: a[0], az: a[2], dx: b[0] - a[0], dz: b[2] - a[2] }; s.l = s.dx * s.dx + s.dz * s.dz; for (let i = Math.floor((Math.min(a[0], b[0]) - g) / HC); i <= Math.floor((Math.max(a[0], b[0]) + g) / HC); i++) for (let j = Math.floor((Math.min(a[2], b[2]) - g) / HC); j <= Math.floor((Math.max(a[2], b[2]) + g) / HC); j++) { const q = i * 4096 + j; (hash.get(q) || hash.set(q, []).get(q)).push(s); } } }
}
export function edge(x, z, no) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let e = 14; if (L) for (const s of L) { if (s.r === no) continue; const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.r.hw; if (d < e) e = d; } return e; }
// 2 آسفالت، 1 پیاده‌رو، 0 زمین
export function kind(x, z) { const L = hash.get(Math.floor(x / HC) * 4096 + Math.floor(z / HC)); let o = 0; if (L) for (const s of L) { const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.l, 0, 1), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.r.hw; if (d < 0) return 2; if (d < s.r.w) o = 1; } return o; }
const PL = Object.values(PAD).filter(p => p !== PAD.apr && p !== PAD.dri && p !== PAD.ruin); export const onPad = (x, z, g = 0) => { for (const p of PL) if (x > p[0] - g && x < p[2] + g && z > p[1] - g && z < p[3] + g) return true; return false; };
export const farName = (x, z) => x > 1950 && z < -520 && x < 3120 ? 'Foroodgah 021' : x > 1960 && x < 2480 && z < 80 && z > -470 ? 'Pist-e 021' : x > 2520 && x < 2740 && z > -280 && z < -80 ? 'Varzeshgah Azadi' : x > 3740 && z > 20 && z < 260 ? 'Shahr-e Bazi' : z > coast(x) - 4 && x > 1396 ? 'Sahel Firooze' : x > 2690 && x < 3860 && z > -580 ? Math.hypot(x - 3230, z + 40) < 230 ? 'Meydan Firooze' : z > 270 ? 'Bolvar Khalij' : z < -300 ? 'Bala Firooze' : 'Firooze Shahr' : x > 3280 && z < -470 && z > -900 ? 'Tappe Firooze' : x > 1396 ? (Math.abs(x - 1760) < 130 && Math.abs(z + 215) < 130 ? 'Mazrae Shargh' : 'Bozorgrah-e Shargh') : x < -2540 ? 'Ghale Ghadimi' : x < -1780 && x > -2320 && z > -60 && z < 500 ? 'Roosta-ye Kahgel' : 'Kavir-e Gharb';
