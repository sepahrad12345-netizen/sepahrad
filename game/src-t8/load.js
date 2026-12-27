// گرفتن فایل‌ها با صف کوتاه و تلاش دوباره، و باز کردن عکس‌ها دوتا‌دوتا تا حافظه‌ی گوشی پر نشود
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VER } from './ver.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const gate = n => { let on = 0; const q = [], go = () => { while (on < n && q.length) { on++; const [f, y, x] = q.shift(); f().then(y, x).finally(() => { on--; go(); }); } }; return f => new Promise((y, x) => { q.push([f, y, x]); go(); }); };
const net = gate(5), dec = gate(2), wait = ms => new Promise(r => setTimeout(r, ms)), short = u => u.split('/').slice(-1)[0];
export const stat = { bytes: 0, files: 0, retry: 0, hit: 0, live: 0 };
class LoadError extends Error { constructor(kind, file, why) { super(`${kind}: ${file} ${why || ''}`.trim()); this.kind = kind; } }
// چیزی که یک بار آمد در حافظه‌ی گوشی می‌ماند و دفعه‌ی بعد از اینترنت گرفته نمی‌شود
let db; const DB = () => db ||= new Promise(y => { if (/NeginApp/.test(navigator.userAgent)) return y(null); /* فایل‌ها داخل خود برنامه‌اند */ const t = setTimeout(() => y(null), 2500); try { const q = indexedDB.open('negin-files', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => { clearTimeout(t); y(q.result); }; q.onerror = q.onblocked = () => { clearTimeout(t); y(null); }; } catch { clearTimeout(t); y(null); } });
const op = async (mode, f) => { const d = await DB(); if (!d) return null; return new Promise(y => { const t = setTimeout(() => y(null), 6000), z = v => { clearTimeout(t); y(v ?? null); }; try { const q = f(d.transaction('f', mode).objectStore('f')); q.onsuccess = () => z(q.result); q.onerror = () => z(null); } catch { z(null); } }); };
const key = url => { const i = url.indexOf('assets/'); return i < 0 ? '' : url.slice(i + 7); };
const had = new Map(); export async function prime(url) { // بسته‌ی شروع: فایل‌های داخلش دیگر جدا گرفته نمی‌شوند
  const b = await new Response(new Blob([await get(url)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const [k, [o, l]] of Object.entries(h)) had.set(k, b.slice(4 + n + o, 4 + n + o + l));
}
export async function get(url) {
  for (const [k, b] of had) if (url.endsWith(k)) { had.delete(k); return b; } const k = key(url), v = VER[k]; if (v) { const c = await op('readonly', s => s.get(k)); if (c?.v === v && c.b?.byteLength) { stat.bytes += c.b.byteLength; stat.hit++; return c.b; } }
  const b = await fetch1(url); if (v) op('readwrite', s => s.put({ v, b }, k)); return b;
}
const fetch1 = url => net(async () => {
  let why = '', dead = () => {}; for (let k = 0; k < 6; k++) {
    if (k) { stat.retry++; await wait(Math.min(9000, 500 * 2 ** k) * (.7 + Math.random() * .6)); } const c = new AbortController(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 25000); }; alive();
    try {
      const r = await fetch(url, { signal: c.signal, cache: k > 1 ? 'reload' : 'default' }); if (!r.ok) { why = 'HTTP ' + r.status; if (r.status === 404 || r.status === 410) break; continue; }
      if (!r.body) { const b = await r.arrayBuffer(); stat.files++; stat.bytes += b.byteLength; return b; }
      const R = r.body.getReader(), L = []; let n = 0; dead = () => { stat.live -= n; n = 0; }; for (;;) { const { done, value } = await R.read(); if (done) break; alive(); L.push(value); n += value.length; stat.live += value.length; } const o = new Uint8Array(n); let p = 0; for (const a of L) { o.set(a, p); p += a.length; } if (!n) { why = 'empty'; continue; } stat.files++; stat.bytes += n; stat.live -= n; return o.buffer;
    } catch (e) { dead(); why = e.name === 'AbortError' ? 'timeout' : e.name + ' ' + e.message; } finally { clearTimeout(t); }
  } throw new LoadError('net', short(url), why);
});
// اندازه‌ی نهایی حداکثر max؛ اگر حافظه نرسید با نصف اندازه دوباره امتحان می‌کند
export async function bitmap(url, max = 4096) {
  const buf = await get(url); return dec(async () => {
    const blob = new Blob([buf], { type: 'image/webp' }), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let err; for (const m of [max, max >> 1, max >> 2]) try {
      let b; try { b = await createImageBitmap(blob, o); } catch { await wait(150); b = await createImageBitmap(blob); } if (b.width <= m) return b;
      try { return await createImageBitmap(b, { resizeWidth: m, resizeHeight: Math.max(1, b.height * m / b.width | 0), resizeQuality: 'high' }); } finally { b.close(); }
    } catch (e) { err = e; await wait(400); } throw new LoadError('mem', short(url), err?.name + ' ' + err?.message);
  });
}
if (!self.claude) try { MeshoptDecoder.useWorkers?.(1); } catch { /* روی همین رشته باز می‌شود */ }
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// فایل‌هایی که در نسخه‌ی تازه عوض شده‌اند
const NEW = new Set('bf1 bf3 bf4 bm1 bm2 bm3 f01 f02 f03 f04 f05 f07 f08 f09 f11 f12 f13 f14 f15 f17 fp2 m02 m03 m04 m05 m06 m07 m08 m09 m10 md2 sf2 sm3'.split(' ')), fresh = u => u.replace(/models\/skins\/(\w+)\.glb$/, (m, k) => NEW.has(k) ? `n/skins/${k}.glb` : m);
export const glb = async url => { url = fresh(url); const b = await get(url); return dec(() => L.parseAsync(b, url.slice(0, url.lastIndexOf('/') + 1)).catch(e => { throw new LoadError('parse', short(url), e.message); })); };
