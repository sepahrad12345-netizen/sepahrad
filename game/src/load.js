// گرفتن فایل‌ها با صف کوتاه و تلاش دوباره، و باز کردن عکس‌ها دوتا‌دوتا تا حافظه‌ی گوشی پر نشود
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const gate = n => { let on = 0; const q = [], go = () => { while (on < n && q.length) { on++; const [f, y, x] = q.shift(); f().then(y, x).finally(() => { on--; go(); }); } }; return f => new Promise((y, x) => { q.push([f, y, x]); go(); }); };
const net = gate(5), dec = gate(2), wait = ms => new Promise(r => setTimeout(r, ms)), short = u => u.split('/').slice(-1)[0];
export const stat = { bytes: 0, files: 0, retry: 0 };
class LoadError extends Error { constructor(kind, file, why) { super(`${kind}: ${file} ${why || ''}`.trim()); this.kind = kind; } }
export const get = url => net(async () => {
  let why = ''; for (let k = 0; k < 6; k++) {
    if (k) { stat.retry++; await wait(Math.min(9000, 500 * 2 ** k) * (.7 + Math.random() * .6)); } const c = new AbortController(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 25000); }; alive();
    try {
      const r = await fetch(url, { signal: c.signal, cache: k > 1 ? 'reload' : 'default' }); if (!r.ok) { why = 'HTTP ' + r.status; if (r.status === 404 || r.status === 410) break; continue; }
      if (!r.body) { const b = await r.arrayBuffer(); stat.files++; stat.bytes += b.byteLength; return b; }
      const R = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; alive(); L.push(value); n += value.length; } const o = new Uint8Array(n); let p = 0; for (const a of L) { o.set(a, p); p += a.length; } if (!n) { why = 'empty'; continue; } stat.files++; stat.bytes += n; return o.buffer;
    } catch (e) { why = e.name === 'AbortError' ? 'timeout' : e.name + ' ' + e.message; } finally { clearTimeout(t); }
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
const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const glb = async url => { const b = await get(url); return dec(() => L.parseAsync(b, url.slice(0, url.lastIndexOf('/') + 1)).catch(e => { throw new LoadError('parse', short(url), e.message); })); };
