// بافت‌های شهر: نماهای رندرشده و زمینِ اسکن‌شده؛ فایل‌ها با tools/pack_tex.py ساخته می‌شوند
import * as T from 'three';
import { texture, lateTex } from './props.js';
import { LAYER, STRIP, TX } from './fast.js';
import { get } from './load.js';
import { rng, clamp, noise2, pause } from './util.js';

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
let aniso = 4;
function tx(ctx, srgb = true) { const t = new T.CanvasTexture(ctx.canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
function normalFrom(ctx, k = 2) {
  const w = ctx.canvas.width, h = ctx.canvas.height, s = ctx.getImageData(0, 0, w, h).data, o = cv(w, h), d = o.createImageData(w, h), q = d.data, H = new Float32Array(w * h); for (let i = 0; i < H.length; i++) H[i] = s[i * 4] / 255;
  for (let y = 0; y < h; y++) { const u = (y + h - 1) % h * w, n = (y + 1) % h * w, r = y * w; for (let x = 0; x < w; x++) { const dx = (H[r + (x + w - 1) % w] - H[r + (x + 1) % w]) * k, dy = (H[n + x] - H[u + x]) * k, l = 1 / Math.hypot(dx, dy, 1), i = (r + x) * 4; q[i] = (dx * l * .5 + .5) * 255; q[i + 1] = (dy * l * .5 + .5) * 255; q[i + 2] = (l * .5 + .5) * 255; q[i + 3] = 255; } }
  o.putImageData(d, 0, 0); return o;
}
function perPixel(S, f) { const c = cv(S), d = c.createImageData(S, S), q = d.data; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { const v = f(x / S, y / S); q[i] = v[0]; q[i + 1] = v[1]; q[i + 2] = v[2]; q[i + 3] = 255; } c.putImageData(d, 0, 0); return c; }
const tn = (x, y, n) => { const u = x * n, v = y * n, a = clamp(x, 0, 1), b = clamp(y, 0, 1); return (noise2(u, v) * (1 - a) + noise2(u - n, v) * a) * (1 - b) + (noise2(u, v - n) * (1 - a) + noise2(u - n, v - n) * a) * b; };

// q: { c: سقف اندازه‌ی رنگ، m: سقف اندازه‌ی نرمال و زبری }
export async function makeMaterials(q, an, progress) {
  aniso = an; const m = {}, all = [];
  const rep = (t, x, y = x) => { t.repeat.set(x, Math.sign(t.repeat.y) * y); if (t.repeat.y < 0) t.offset.y = y; return t; };
  // گوشی: متریال فقط یک راهنماست (لایه‌ی بافت، نوع، براقی)؛ رسم با src/fast.js
  const KIND = { asphalt: 2, walk: 3, paver: 3, yard: 3, grass: 3, roof: 3, concreteFloor: 4, tile: 4, woodFloor: 4, inwall: 4, wBrick: 4, wWhite: 4, wTile: 4, wConc: 4, wWalnut: 4, parquet: 4, polished: 4 }, GLOSS = { glass: .92, bronze: .8, marble: 0, polished: .9, tile: .6, parquet: .5, woodFloor: .4 };
  const set = (k, f, { r = [1, 1], lit, glow = false, n = 1, ...o } = {}) => q.fast ? (() => { const s = m[k] = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o }); s.userData = { L: f in STRIP ? ['strip', STRIP[f]] : ['city', LAYER[f]], rep: r, K: lit ? 1 : KIND[k] || 0, gloss: GLOSS[k] || 0 }; if (lit) { s.emissive.set(0xffffff); s.emissiveIntensity = 0; } })() : all.push((async () => {
    const p = `tex/${f}`, w = f.startsWith('f_shop') || f === 'f_doors', cm = w ? Math.max(q.c, 3072) : q.c, mm = w ? q.m * 2 : q.m;
    const [c, nr, orm, e] = await Promise.all([texture(p + '.webp', { max: cm, aniso }), texture(p + '_nor.webp', { srgb: false, max: mm, aniso: 4 }), texture(p + '_orm.webp', { srgb: false, max: mm, aniso: 4 }), lit ? texture(p + '_lit.webp', { aniso: 4 }) : null]);
    for (const t of [c, nr, orm, e]) if (t) rep(t, ...r);
    const s = m[k] = new T.MeshStandardMaterial({ map: c, normalMap: nr, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, ...o }); s.normalScale.setScalar(n); if (e) { s.emissiveMap = e; s.emissive.set(0xffffff); s.emissiveIntensity = 0; } progress();
  })());
  const L = { lit: 1 };
  set('cream', 'f_cream', L); set('stone', 'f_stone', L); set('plaster', 'f_stucco', L); set('ybrick', 'f_plaster', L);
  set('brick', 'f_brick', { ...L, r: [4 / 6, 4 / 6] }); set('concrete', 'f_concrete', { ...L, r: [4 / 6, 4 / 6] }); set('glass', 'f_glass', { ...L, r: [.5, .5] }); set('bronze', 'f_bronze', { ...L, r: [.5, .4] });
  for (let i = 0; i < 3; i++) set('shop' + i, 'f_shop' + i, L); set('doors', 'f_doors');
  set('metal', 'g_metal', { r: [5, 5], color: 0x9aa6ab }); set('walk', 'g_walk', { color: 0xb9b6b0 }); set('paver', 'g_paver', { color: 0xc9c4bb }); set('yard', 'g_yard', { color: 0xaaa69e }); set('marble', 'g_marble', { r: [1.4, 1.4], color: 0xeeeae2 });
  set('roof', 'g_roof', { color: 0xa9a7a2 }); set('grass', 'g_grass'); set('asphalt', 'g_asphalt', { r: [3.2, 3.2], color: 0x8d928d, n: 1.4 }); set('tile', 'g_tile', { color: 0xddd0ba, envMapIntensity: .8 }); set('concreteFloor', 'g_floor', { color: 0xc4b9a6, envMapIntensity: .8 }); set('woodFloor', 'g_wood'); set('inwall', 'g_inwall', { color: 0xfff4e4, emissive: 0xffe9cc, emissiveIntensity: .1, n: .6 });
{ const c = 0xfff0dc, w = { emissive: 0xffe4c4, emissiveIntensity: .03 }; set('wBrick', 'w_brick', { n: 1.3, color: c, ...w }); set('wWhite', 'w_white', { color: c }); set('wTile', 'w_tile', { color: 0xf0e4d2 }); set('wConc', 'w_conc', { color: 0xfff4e2, emissive: 0xffe4c4, emissiveIntensity: .05 }); set('wWalnut', 'w_walnut', { n: .7, color: c }); set('parquet', 'g_parquet', { color: 0xf0dcc0 }); set('polished', 'g_marble', { r: [1.6, 1.6], color: 0xd9ccb8, envMapIntensity: .9 }); }
  set('palmBark', 'g_palm', { r: [2, 3] });
  if (q.fast) { Object.assign(m, { leafT: TX.t_leaf, palm: TX.t_palm, bark: new T.MeshStandardMaterial({ roughness: .95, vertexColors: true }), water: new T.MeshStandardMaterial({ color: 0x1a4a55 }), decal: new T.MeshStandardMaterial({ map: TX.road_decal, roughness: .88, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) }); m.bark.userData.L = ['city', LAYER.t_bark]; m.water.userData.K = 'water'; } else {
  all.push(Promise.all(['rock', 'dry', 'sand', 'dirt'].map(k => texture(`tex/g_${k}.webp`, { max: q.c, aniso }).then(t => { m['t_' + k] = t; progress(); }))));
  all.push(Promise.all([texture('tex/t_leaf.webp', { max: q.c, aniso: 4, flip: false }), texture('tex/t_bark.webp', { max: q.c, aniso: 4, flip: false }), texture('tex/t_bark_nor.webp', { srgb: false, max: q.m, flip: false })]).then(([l, b, n]) => { m.leafT = l; m.bark = new T.MeshStandardMaterial({ map: b, normalMap: n, roughness: .95, vertexColors: true }); progress(); }));
  all.push(Promise.all([texture('tex/g_road_macro.webp', { srgb: false, max: Math.max(q.c, 1536), aniso }), texture('tex/road_decal.webp', { max: 2048, aniso, flip: false }), texture('tex/road_decal_nor.webp', { srgb: false, max: q.c, aniso: 4, flip: false })]).then(([a, d, n]) => { m.roadMacro = a; m.decal = new T.MeshStandardMaterial({ map: d, normalMap: n, normalScale: new T.Vector2(1.6, 1.6), roughness: .88, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); progress(); }));
  all.push(texture('tex/t_palm.webp', { max: q.c, aniso: 4, flip: false, clamp: true }).then(t => { m.palm = t; progress(); })); }
  m.grime = new T.MeshStandardMaterial({ map: lateTex('grime_s.webp', 'grime.webp', { aniso }), roughness: .96, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  await Promise.all([...all, document.fonts.load('900 40px Vazirmatn', 'سلام').catch(() => {})]);
  const S = 512; if (!q.fast) {
  { const h = perPixel(S, (x, y) => { const v = 255 * (tn(x, y, 6) * .45 + tn(x, y, 14) * .33 + tn(x, y, 34) * .22); return [v, v, v]; }), n = tx(normalFrom(h, 5), false); m.water = new T.MeshStandardMaterial({ color: 0x1a4a55, roughness: .1, metalness: .35, normalMap: n, normalScale: new T.Vector2(.55, .55) }); } await pause();
  const R = rng(77); m.groundDetail = tx(perPixel(S, (x, y) => { const v = 150 + (tn(x, y, 8) - .5) * 90 + (tn(x, y, 40) - .5) * 70 + (R() - .5) * 50; return [v, v, v]; }), false);
  // ساییدگی خط‌کشی خیابان
  { const Q = rng(12), c = perPixel(512, (x, y) => { const f = tn(x, y, 9) * .5 + tn(x, y, 27) * .3 + tn(x, y, 71) * .2, k = clamp((f - .60) * 9, 0, 1), cr = clamp(1 - Math.abs(tn(x, y, 11) - .5) * 60, 0, 1) * clamp((tn(x, y, 4) - .5) * 6, 0, 1), v = 214 + (tn(x, y, 5) - .5) * 44 + (Q() - .5) * 34 - k * (46 + 60 * Q()) - cr * 80 - (Q() < .03 ? 60 : 0); return [v, v, v]; }); m.wear = tx(c); } } else { const c = cv(64), d = c.createImageData(64, 64), H = rng(5); for (let i = 0; i < d.data.length; i += 4) { const v = 120 + H() * 110; d.data.set([v, v, v, 255], i); } c.putImageData(d, 0, 0); m.groundDetail = tx(c, false); }
  const gl = cv(128); { const g = gl.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); gl.fillStyle = g; gl.fillRect(0, 0, 128, 128); } m.glow = tx(gl);
  m.facades = ['brick', 'ybrick', 'cream', 'stone', 'concrete', 'plaster', 'glass', 'bronze', 'shop0', 'shop1', 'shop2'].map(k => m[k]);
  return m;
}
export const SK = { v: 2 };
// تابلوی مغازه: وزیر، یک زمینه‌ی تخت و قاب باریک
const PIC = {}; export const picture = u => new Promise(ok => { const i = new Image(); i.onload = () => { PIC[u] = i; ok(); }; i.onerror = () => ok(); i.src = u; }); // لوح و تابلوی آماده: متن تابلو همان نشانی عکس است
export function signTexture(text, bg, fg, w = 512, h = 128, border) {
  if (PIC[text]) { const i = PIC[text], c = cv(i.width, i.height); c.drawImage(i, 0, 0); return tx(c); }
  const k = SK.v, c = cv(w * k, h * k); c.scale(k, k); c.fillStyle = bg; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (border) { c.strokeStyle = fg; c.globalAlpha = .55; c.lineWidth = Math.max(1, h / 60); c.strokeRect(h / 12, h / 12, w - h / 6, h - h / 6); c.globalAlpha = 1; }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = /[ء-ی]/.test(text) ? 'rtl' : 'ltr'; let fs = h * .6; const f = () => c.font = `900 ${fs}px Vazirmatn`; f(); while (c.measureText(text).width > w * .86) { fs *= .95; f(); } c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = h / 24; c.shadowOffsetY = h / 50; c.fillText(text, w / 2, h * .52); return tx(c);
}
// درخت‌های اسکن‌شده: { A_wood, A_leaf, … }
export async function loadTrees() {
  const b = await get(new URL('../assets/models/trees.bin', import.meta.url).href), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = {};
  for (const [k, { v, i, o: at }] of Object.entries(h)) { const f = new Float32Array(b.slice(4 + n + at, 4 + n + at + v * 36)), g = new T.BufferGeometry(), a = (s, c) => { const r = new Float32Array(v * c); for (let q = 0; q < v; q++) for (let e = 0; e < c; e++) r[q * c + e] = f[q * 9 + s + e]; return new T.BufferAttribute(r, c); }, col = new Float32Array(v * 3); for (let q = 0; q < v; q++) col.fill(f[q * 9 + 8], q * 3, q * 3 + 3);
    g.setAttribute('position', a(0, 3)); g.setAttribute('normal', a(3, 3)); g.setAttribute('uv', a(6, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(4 + n + at + v * 36, 4 + n + at + v * 36 + i * 2)), 1)); g.computeBoundingSphere(); o[k] = g; }
  return o;
}
