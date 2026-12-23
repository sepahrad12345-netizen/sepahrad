// بافت‌ها: عکس‌های CC0 به‌عنوان پایه + پنجره، مغازه، تابلو و کثیفی که روی کنواس کشیده می‌شود
import * as T from 'three';
import { rng, clamp, noise2, fbm, pause } from './util.js';

const img = {};
const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = i; ok(); }; i.onerror = () => no(new Error('texture ' + n)); i.src = new URL('../assets/tex/' + n + '.webp', import.meta.url).href; });
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
let aniso = 4;
function tx(ctx, srgb = true) {
  const t = new T.CanvasTexture(ctx.canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso;
  if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
}
// نقشه‌ی نرمال از روی ارتفاع
function normalFrom(ctx, k = 2) {
  const w = ctx.canvas.width, h = ctx.canvas.height, s = ctx.getImageData(0, 0, w, h).data, o = cv(w, h), d = o.createImageData(w, h), q = d.data;
  const H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = s[i * 4] / 255;
  for (let y = 0; y < h; y++) { const u = (y + h - 1) % h * w, n = (y + 1) % h * w, r = y * w;
    for (let x = 0; x < w; x++) {
      const dx = (H[r + (x + w - 1) % w] - H[r + (x + 1) % w]) * k, dy = (H[n + x] - H[u + x]) * k, l = 1 / Math.hypot(dx, dy, 1), i = (r + x) * 4;
      q[i] = (dx * l * .5 + .5) * 255; q[i + 1] = (dy * l * .5 + .5) * 255; q[i + 2] = (l * .5 + .5) * 255; q[i + 3] = 255;
    } }
  o.putImageData(d, 0, 0); return o;
}
function tile(c, name, n, S, alpha = 1, op = 'source-over') { c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = op; const s = S / n; for (let y = 0; y < c.canvas.height / s; y++) for (let x = 0; x < c.canvas.width / s; x++) c.drawImage(img[name], x * s, y * s, s + 1, s + 1); c.restore(); }
const orm = (rough, metal) => `rgb(255,${rough * 255 | 0},${metal * 255 | 0})`;

const WARM = ['#ffd9a0', '#ffc67a', '#ffe9c4', '#fff4de', '#cfe4ff', '#ffb765'];

function facade(sp, S, seed) {
  const R = rng(seed), C = cv(S), H = cv(S), M = cv(S), E = cv(S), b = S / 4, px = S / 1024;
  C.fillStyle = sp.base || '#aaa'; C.fillRect(0, 0, S, S);
  H.fillStyle = '#999'; H.fillRect(0, 0, S, S);
  M.fillStyle = orm(sp.rough ?? .85, 0); M.fillRect(0, 0, S, S);
  E.fillStyle = '#000'; E.fillRect(0, 0, S, S);
  if (sp.photo) { tile(C, sp.photo, sp.rep || 4, S); H.filter = 'grayscale(1) contrast(1.2)'; tile(H, sp.photo, sp.rep || 4, S, .35); H.filter = 'none'; }
  if (sp.tint) { C.globalCompositeOperation = 'multiply'; C.fillStyle = sp.tint; C.fillRect(0, 0, S, S); C.globalCompositeOperation = 'source-over'; }
  if (sp.lift) { C.fillStyle = sp.lift; C.fillRect(0, 0, S, S); }
  const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) {
    const x0 = k * b, y0 = f * b;
    if (sp.curtain) { // نمای شیشه‌ای
      const n = sp.curtain, g = C.createLinearGradient(0, y0, 0, y0 + b); const j = R.range(-9, 9);
      g.addColorStop(0, sp.glassA); g.addColorStop(1, sp.glassB); C.fillStyle = g; C.fillRect(x0, y0, b, b);
      rect(C, `rgba(${j > 0 ? 255 : 0},${j > 0 ? 255 : 0},${j > 0 ? 255 : 0},${Math.abs(j) / 130})`, x0, y0, b, b);
      rect(M, orm(.09, .82), x0, y0, b, b); rect(H, '#777', x0, y0, b, b);
      rect(C, sp.spandrel, x0, y0 + b * .8, b, b * .2); rect(M, orm(.32, .5), x0, y0 + b * .8, b, b * .2);
      if (R() < .42) { rect(E, R.pick(WARM), x0, y0 + b * .04, b, b * .74); E.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 5; i++) E.fillRect(x0 + R() * b, y0 + b * R.range(.35, .7), b * R.range(.04, .2), b * .4); }
      for (let i = 0; i <= n; i++) { const w = 7 * px; rect(C, sp.mullion, x0 + i * b / n - w / 2, y0, w, b); rect(H, '#fff', x0 + i * b / n - w / 2, y0, w, b); rect(M, orm(.4, .7), x0 + i * b / n - w / 2, y0, w, b); rect(E, '#000', x0 + i * b / n - w / 2, y0, w, b); }
      rect(C, sp.mullion, x0, y0, b, 8 * px); rect(H, '#fff', x0, y0, b, 8 * px); rect(C, sp.mullion, x0, y0 + b * .79, b, 6 * px); rect(H, '#fff', x0, y0 + b * .79, b, 6 * px);
      continue;
    }
    if (sp.metal) { // سوله
      for (let i = 0; i < 16; i++) { const x = x0 + i * b / 16; rect(H, i % 2 ? '#fff' : '#555', x, y0, b / 16, b); rect(C, i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)', x, y0, b / 16, b); }
      if (f === 0 && k % 2) { rect(C, '#5b6a72', x0 + b * .1, y0 + b * .3, b * .8, b * .3); rect(M, orm(.2, .6), x0 + b * .1, y0 + b * .3, b * .8, b * .3); rect(E, '#8fa', x0 + b * .1, y0 + b * .3, b * .8, b * .3); }
      continue;
    }
    const wide = sp.pattern ? sp.pattern[k] : 1; if (!wide) { if (sp.band) rect(C, sp.band, x0, y0 + b * .93, b, b * .07); continue; }
    const w = b * (wide === 2 ? .78 : sp.w || .5), h = b * (wide === 2 ? .74 : sp.h || .55), x = x0 + (b - w) / 2, y = y0 + b * (wide === 2 ? .16 : .18), fr = 9 * px;
    if (sp.surround) { rect(C, sp.surround, x - 16 * px, y - 16 * px, w + 32 * px, h + 32 * px); rect(H, '#e8e8e8', x - 16 * px, y - 16 * px, w + 32 * px, h + 32 * px); }
    C.fillStyle = 'rgba(0,0,0,.35)'; C.fillRect(x - 4 * px, y - 4 * px, w + 8 * px, 10 * px);
    rect(H, '#222', x, y, w, h); rect(C, sp.frame, x, y, w, h);
    const panes = wide === 2 ? 3 : sp.panes || 2, pw = (w - fr * (panes + 1)) / panes, lit = R() < (sp.lit ?? .4), col = R.pick(WARM), cur = R();
    for (let i = 0; i < panes; i++) {
      const wx = x + fr + i * (pw + fr), g = C.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#5d7486'); g.addColorStop(.5, '#2c3a46'); g.addColorStop(1, '#1a232b'); C.fillStyle = g; C.fillRect(wx, y + fr, pw, h - fr * 2);
      rect(M, orm(.08, .55), wx, y + fr, pw, h - fr * 2); rect(H, '#111', wx, y + fr, pw, h - fr * 2);
      if (lit) rect(E, col, wx, y + fr, pw, h - fr * 2);
      if (cur < .6 && (i === 0 || i === panes - 1 || cur < .2)) { const cc = R.pick(['#d8cfbd', '#b9a98e', '#e9e4da', '#8d7f86']); C.globalAlpha = .75; const cw = cur < .2 ? pw : pw * .6, cx = i === panes - 1 && cur >= .2 ? wx + pw - cw : wx;
        for (let s = 0; s < 6; s++) rect(C, s % 2 ? cc : '#fff2', cx + s * cw / 6, y + fr, cw / 6, h - fr * 2); C.globalAlpha = 1; rect(M, orm(.3, .1), cx, y + fr, cw, h - fr * 2); }
    }
    rect(C, sp.sill || '#cfcabf', x - 14 * px, y + h, w + 28 * px, 15 * px); rect(H, '#fff', x - 14 * px, y + h, w + 28 * px, 15 * px);
    const st = C.createLinearGradient(0, y + h + 15 * px, 0, y0 + b * 1.05); st.addColorStop(0, 'rgba(30,24,18,.34)'); st.addColorStop(1, 'rgba(30,24,18,0)'); C.fillStyle = st; for (let i = 0; i < 4; i++) C.fillRect(x + R() * w, y + h + 15 * px, R.range(6, 26) * px, b * .22);
    if (sp.bars && R() < .5) { C.strokeStyle = '#2b2a28'; C.lineWidth = 3 * px; for (let i = 1; i < 8; i++) { C.beginPath(); C.moveTo(x + i * w / 8, y); C.lineTo(x + i * w / 8, y + h); C.stroke(); } }
    if (sp.band) { rect(C, sp.band, x0, y0 + b * .93, b, b * .07); rect(H, '#eee', x0, y0 + b * .93, b, b * .07); }
  }
  if (!sp.curtain) { C.globalCompositeOperation = 'multiply'; for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = R.range(60, 210) * px, g = C.createRadialGradient(x, y, 0, x, y, r), a = R.range(.03, .13); g.addColorStop(0, `rgba(70,55,40,${a})`); g.addColorStop(1, 'rgba(70,55,40,0)'); C.fillStyle = g; C.fillRect(x - r, y - r, r * 2, r * 2); } C.globalCompositeOperation = 'source-over'; }
  const o = tx(M, false);
  return new T.MeshStandardMaterial({ map: tx(C), normalMap: tx(normalFrom(H, sp.curtain ? 1.2 : 2.4), false), roughnessMap: o, metalnessMap: o, metalness: 1, roughness: 1, emissiveMap: tx(E), emissive: 0xffffff, emissiveIntensity: 0 });
}

const SHOPS = [
  ['نان سنگک برکت', '#7b3f12', '#ffe7b0'], ['سوپرمارکت امید', '#0c6b3c', '#ffffff'], ['کبابی حاج رضا', '#a31616', '#ffe04a'], ['موبایل ستاره', '#123c8c', '#ffffff'],
  ['قنادی شیرین', '#b43a6d', '#fff3f7'], ['داروخانه شبانه‌روزی', '#f2f5f3', '#0a7d43'], ['تعویض روغن رفیق', '#e8b410', '#1b1b1b'], ['پوشاک پارسه', '#1d1d20', '#f1ede2'],
  ['آبمیوه بستنی یخ‌چین', '#ee6a1c', '#ffffff'], ['طلا و جواهر نگین', '#3a1f45', '#f3cf6a'], ['کافه کوچه', '#26443c', '#f2e3c6'], ['لوازم یدکی البرز', '#c22222', '#ffffff'],
];
function shopStrip(set, S, seed) {
  const R = rng(seed), W = S * 2, Hh = S / 2, C = cv(W, Hh), H = cv(W, Hh), M = cv(W, Hh), E = cv(W, Hh), b = W / 4, px = S / 1024;
  tile(C, 'wall_stone', 1, S); H.fillStyle = '#aaa'; H.fillRect(0, 0, W, Hh); M.fillStyle = orm(.7, 0); M.fillRect(0, 0, W, Hh); E.fillStyle = '#000'; E.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 4; k++) {
    const x = k * b + 14 * px, w = b - 28 * px, [name, bg, fg] = SHOPS[set * 4 + k], sh = Hh * .27, top = Hh * .06;
    C.fillStyle = bg; C.fillRect(x, top, w, sh); E.fillStyle = bg; E.globalAlpha = .55; E.fillRect(x, top, w, sh); E.globalAlpha = 1; H.fillStyle = '#fff'; H.fillRect(x, top, w, sh); M.fillStyle = orm(.35, 0); M.fillRect(x, top, w, sh);
    for (const c of [C, E]) { c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; let fs = sh * .72; c.font = `${fs}px Lalezar`; while (c.measureText(name).width > w * .92) { fs *= .93; c.font = `${fs}px Lalezar`; } c.fillText(name, x + w / 2, top + sh * .55); }
    const y = top + sh + 12 * px, h = Hh - y; H.fillStyle = '#222'; H.fillRect(x, y, w, h);
    if (R() < .22) { for (let i = 0; i < 26; i++) { C.fillStyle = i % 2 ? '#8b8f92' : '#6f7478'; C.fillRect(x, y + i * h / 26, w, h / 26 + 1); H.fillStyle = i % 2 ? '#aaa' : '#666'; H.fillRect(x, y + i * h / 26, w, h / 26 + 1); } M.fillStyle = orm(.5, .6); M.fillRect(x, y, w, h); continue; }
    const g = C.createLinearGradient(0, y, 0, Hh); g.addColorStop(0, '#594a36'); g.addColorStop(1, '#221d18'); C.fillStyle = g; C.fillRect(x, y, w, h);
    E.fillStyle = '#7d6440'; E.fillRect(x, y, w, h);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { const col = `hsl(${R() * 360},${R.range(35, 75)}%,${R.range(35, 65)}%)`, gx = x + w * (.03 + i * .041), gy = y + h * (.2 + r * .2), gw = w * .034, gh = h * R.range(.08, .15); if (gx > x + w * .7) break; C.fillStyle = col; C.fillRect(gx, gy - gh, gw, gh); E.globalAlpha = .6; E.fillStyle = col; E.fillRect(gx, gy - gh, gw, gh); E.globalAlpha = 1; if (!i) { C.fillStyle = '#c9b48f'; C.fillRect(x, gy, w * .7, 5 * px); } }
    M.fillStyle = orm(.1, .25); M.fillRect(x, y, w, h);
    C.fillStyle = '#d5d7d8'; H.fillStyle = '#fff'; for (const fx of [0, .35, .7, .985]) { C.fillRect(x + w * fx, y, w * .015, h); H.fillRect(x + w * fx, y, w * .015, h); }
    C.fillStyle = 'rgba(200,225,235,.16)'; C.beginPath(); C.moveTo(x + w * .1, y + h); C.lineTo(x + w * .3, y); C.lineTo(x + w * .45, y); C.lineTo(x + w * .25, y + h); C.fill();
  }
  const o = tx(M, false); return new T.MeshStandardMaterial({ map: tx(C), normalMap: tx(normalFrom(H, 2), false), roughnessMap: o, metalnessMap: o, metalness: 1, roughness: 1, emissiveMap: tx(E), emissive: 0xffffff, emissiveIntensity: 0 });
}
// ورودی خانه و پارکینگ
function doorStrip(S, seed) {
  const R = rng(seed), W = S * 2, Hh = S / 2, C = cv(W, Hh), H = cv(W, Hh), b = W / 4, px = S / 1024; tile(C, 'wall_stone', 1, S); H.fillStyle = '#999'; H.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 4; k++) { const gar = k % 2, x = k * b + b * (gar ? .12 : .3), w = b * (gar ? .76 : .4), y = Hh * (gar ? .22 : .26), h = Hh - y, col = R.pick(['#5a4636', '#2f4a45', '#3b3f47', '#6e6a60', '#7a2f28']);
    C.fillStyle = '#e4dcc9'; C.fillRect(x - 12 * px, y - 12 * px, w + 24 * px, h + 12 * px); H.fillStyle = '#eee'; H.fillRect(x - 12 * px, y - 12 * px, w + 24 * px, h + 12 * px); C.fillStyle = col; C.fillRect(x, y, w, h); H.fillStyle = '#444'; H.fillRect(x, y, w, h);
    const n = gar ? 6 : 2; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { C.strokeStyle = 'rgba(0,0,0,.45)'; C.lineWidth = 4 * px; const a = [x + (i + .12) * w / n, y + (j + .1) * h / 3, w / n * .76, h / 3 * .8]; C.strokeRect(...a); H.fillStyle = '#888'; H.fillRect(...a); } }
  return new T.MeshStandardMaterial({ map: tx(C), normalMap: tx(normalFrom(H, 2), false), roughness: .75 });
}

function perPixel(S, f) { const c = cv(S), d = c.createImageData(S, S), q = d.data; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { const v = f(x / S, y / S); q[i] = v[0]; q[i + 1] = v[1]; q[i + 2] = v[2]; q[i + 3] = v[3] ?? 255; } c.putImageData(d, 0, 0); return c; }
// نویز تکرارشونده
const tn = (x, y, n) => { const u = x * n, v = y * n, a = clamp(x, 0, 1), b = clamp(y, 0, 1); return (noise2(u, v) * (1 - a) + noise2(u - n, v) * a) * (1 - b) + (noise2(u, v - n) * (1 - a) + noise2(u - n, v - n) * a) * b; };

function asphalt(S) {
  const R = rng(5), c = perPixel(S, (x, y) => { const g = 66 + (tn(x, y, 5) - .5) * 26 + (tn(x, y, 24) - .5) * 14 + (R() - .5) * 30; return [g, g * 1.0, g * 1.03]; }), h = perPixel(S, () => { const v = 110 + R() * 90; return [v, v, v]; });
  c.lineCap = 'round'; for (let i = 0; i < 7; i++) { let x = R() * S, y = R() * S, a = R() * 7; c.strokeStyle = 'rgba(20,20,22,.6)'; c.lineWidth = S / 400; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { a += R.range(-.7, .7); x += Math.cos(a) * S / 40; y += Math.sin(a) * S / 40; c.lineTo(x, y); } c.stroke(); }
  c.fillStyle = 'rgba(28,28,31,.35)'; c.fillRect(S * .15, S * .55, S * .22, S * .14); c.fillRect(S * .7, S * .1, S * .1, S * .3);
  return new T.MeshStandardMaterial({ map: tx(c), normalMap: tx(normalFrom(h, 1.1), false), roughness: .82, metalness: .04 });
}
function leaves(S, hue, dense) {
  const R = rng(hue * 7 + 3), c = cv(S); c.clearRect(0, 0, S, S);
  for (let i = 0; i < dense; i++) { const a = R() * 7, r = Math.pow(R(), .6) * S * .44, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, l = 18 + 26 * (1 - (y / S)) + R() * 14; c.save(); c.translate(x, y); c.rotate(R() * 7); c.fillStyle = `hsl(${hue + R.range(-12, 12)},${R.range(30, 52)}%,${l}%)`; c.beginPath(); c.ellipse(0, 0, S * R.range(.018, .036), S * R.range(.009, .016), 0, 0, 7); c.fill(); c.restore(); }
  const t = tx(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t;
}
function palmLeaf(S) { const c = cv(S); c.strokeStyle = '#6d7a3a'; c.lineWidth = S / 60; c.beginPath(); c.moveTo(S / 2, S); c.lineTo(S / 2, 0); c.stroke(); for (let i = 0; i < 46; i++) { const y = S - i / 46 * S * .97, l = S * .46 * Math.sin(Math.min(1, (46 - i) / 30) * 1.5) + 4; for (const s of [-1, 1]) { c.fillStyle = `hsl(${80 + i % 5 * 4},38%,${26 + i % 7 * 3}%)`; c.beginPath(); c.moveTo(S / 2, y); c.lineTo(S / 2 + s * l, y - S * .1); c.lineTo(S / 2, y - S / 55); c.fill(); } } const t = tx(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }

export async function makeMaterials(S, an, progress) {
  aniso = an;
  await Promise.all([...['wall_brick_red', 'wall_brick_white', 'wall_concrete', 'wall_plaster_white', 'wall_stone', 'floor_concrete', 'floor_stone', 'floor_terrazzo'].map(load), document.fonts.load('40px Lalezar', 'سلام'), document.fonts.load('600 16px Vazirmatn', 'سلام')]);
  const m = {}, step = async (k, f) => { m[k] = f(); progress(); await pause(); };
  await step('brick', () => facade({ photo: 'wall_brick_red', rep: 6, tint: '#cdb3a2', frame: '#e6e2d8', pattern: [1, 1, 2, 0], w: .46, bars: 1, band: '#b8aa97' }, S, 11));
  await step('cream', () => facade({ photo: 'wall_brick_white', rep: 5, tint: '#f3dcae', lift: 'rgba(255,226,170,.16)', frame: '#5b4a3b', pattern: [2, 1, 1, 2], w: .5, band: '#d9c7a2', sill: '#e7dcc2' }, S, 12));
  await step('stone', () => facade({ photo: 'wall_stone', rep: 3, tint: '#f6efe2', lift: 'rgba(255,250,240,.28)', frame: '#2d2f33', pattern: [2, 1, 1, 2], w: .42, h: .66, surround: '#efe6d4', panes: 2 }, S, 13));
  await step('concrete', () => facade({ photo: 'wall_concrete', rep: 2, frame: '#4b5256', pattern: [1, 2, 1, 1], w: .62, band: '#8a8a86', panes: 3 }, S, 14));
  await step('plaster', () => facade({ photo: 'wall_plaster_white', rep: 2, tint: '#f2e2c8', lift: 'rgba(240,215,175,.30)', frame: '#3f6f77', pattern: [1, 0, 1, 1], w: .38, h: .44, bars: 1, lit: .5 }, S, 15));
  await step('glass', () => facade({ curtain: 2, glassA: '#8fb1c6', glassB: '#5f86a0', spandrel: '#3d5563', mullion: '#aab4ba' }, S, 16));
  await step('bronze', () => facade({ curtain: 3, glassA: '#9a8468', glassB: '#6f5c48', spandrel: '#3a3029', mullion: '#2b2724' }, S, 17));
  await step('metal', () => facade({ metal: 1, base: '#8c979b', rough: .55 }, S, 18));
  for (let i = 0; i < 3; i++) await step('shop' + i, () => shopStrip(i, S, 30 + i));
  await step('doors', () => doorStrip(S, 40));
  await step('asphalt', () => asphalt(S / 2));
  const photo = (n, rep, o = {}) => { const c = cv(S / 2); tile(c, n, rep, S / 2); const h = cv(S / 2); h.filter = 'grayscale(1) contrast(1.5)'; tile(h, n, rep, S / 2); return new T.MeshStandardMaterial({ map: tx(c), normalMap: tx(normalFrom(h, o.k || 1.6), false), roughness: .9, ...o.m }); };
  await step('walk', () => photo('floor_stone', 1, { m: { color: 0xd8d2c8 } }));
  await step('paver', () => photo('floor_terrazzo', 1));
  await step('yard', () => photo('wall_plaster_white', 1, { m: { color: 0xc9bfae } }));
  await step('marble', () => photo('wall_stone', 2, { k: 1, m: { color: 0xfff8ea, roughness: .55 } }));
  await step('roof', () => { const R = rng(9); return new T.MeshStandardMaterial({ map: tx(perPixel(S / 4, (x, y) => { const g = 128 + (tn(x, y, 6) - .5) * 60 + (R() - .5) * 14 - ((x * 8 % 1) < .03 ? 40 : 0); return [g, g, g * .98]; })), roughness: .75, metalness: .15 }); });
  await step('water', () => { const h = perPixel(S / 2, (x, y) => { const v = 255 * (tn(x, y, 6) * .45 + tn(x, y, 14) * .33 + tn(x, y, 34) * .22); return [v, v, v]; }); const n = tx(normalFrom(h, 5), false); return new T.MeshStandardMaterial({ color: 0x1a4a55, roughness: .1, metalness: .35, normalMap: n, normalScale: new T.Vector2(.55, .55) }); });
  const R = rng(77);
  m.groundDetail = tx(perPixel(S / 2, (x, y) => { const v = 150 + (tn(x, y, 8) - .5) * 90 + (tn(x, y, 40) - .5) * 70 + (R() - .5) * 50; return [v, v, v]; }), false);
  await step('grass', () => new T.MeshStandardMaterial({ map: tx(perPixel(S / 2, (x, y) => { const v = tn(x, y, 7) * .5 + tn(x, y, 40) * .3 + R() * .35; return [58 + v * 46, 82 + v * 52, 36 + v * 22]; })), roughness: 1 }));
  m.leafA = leaves(256, 92, 620); m.leafB = leaves(256, 74, 560); m.leafPine = leaves(256, 128, 760); m.palm = palmLeaf(256);
  const gl = cv(128); { const g = gl.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); gl.fillStyle = g; gl.fillRect(0, 0, 128, 128); } m.glow = tx(gl);
  m.facades = ['brick', 'cream', 'stone', 'concrete', 'plaster', 'glass', 'bronze', 'metal', 'shop0', 'shop1', 'shop2'].map(k => m[k]);
  return m;
}
export function signTexture(text, bg, fg, w = 512, h = 128, border) {
  const c = cv(w, h); c.fillStyle = bg; c.fillRect(0, 0, w, h); if (border) { c.strokeStyle = fg; c.lineWidth = h / 22; c.strokeRect(h / 16, h / 16, w - h / 8, h - h / 8); }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; let fs = h * .7; c.font = fs + 'px Lalezar'; while (c.measureText(text).width > w * .9) { fs *= .93; c.font = fs + 'px Lalezar'; } c.fillText(text, w / 2, h * .54); return tx(c);
}
