// فایل نصبی اندروید. ۱۹۰ مگ آن همان فایل‌های بازی است که سرور دارد؛ فقط باقی‌مانده (سرآیندها، امضا، کد) در apk/rest.bin می‌آید
// و این‌جا دوباره کنار هم چیده می‌شود. اگر حتی یک بایت فرق کند، فایل ساخته‌شده کنار گذاشته می‌شود و قبلی می‌ماند.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { pipeline } from 'node:stream/promises'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.APKDIR || path.join(HERE, 'backup/apk');
export const APK = { cur: null };
const have = n => { const f = path.join(OUT, n + '.apk'); try { return { v: n, f, size: fs.statSync(f).size }; } catch { return null; } };
export async function build(ROOT, log = () => {}) {
  let R; try { R = JSON.parse(fs.readFileSync(path.join(HERE, 'apk/recipe.json'))); } catch { return; }
  fs.mkdirSync(OUT, { recursive: true }); const old = () => fs.readdirSync(OUT).filter(f => /^[0-9a-f]{12}\.apk$/.test(f)).map(f => [f, fs.statSync(path.join(OUT, f)).mtimeMs]).sort((a, b) => b[1] - a[1]);
  const v = R.sha.slice(0, 12); APK.cur = have(v); if (APK.cur?.size === R.size) return; const o = old()[0]; APK.cur = o ? have(o[0].slice(0, 12)) : null;
  const tmp = path.join(OUT, 'tmp'), h = crypto.createHash('sha256'), rest = path.join(HERE, 'apk/rest.bin');
  try {
    await pipeline(async function* () { let p = 0; for (const s of R.parts) { const [f, a, n] = typeof s === 'number' ? [rest, p, s] : [path.join(ROOT, s), 0, 0]; if (n) p += n; for await (const b of fs.createReadStream(f, n ? { start: a, end: a + n - 1 } : {})) { h.update(b); yield b; } } }, fs.createWriteStream(tmp));
    if (h.digest('hex') !== R.sha) throw Error('sha'); fs.renameSync(tmp, path.join(OUT, v + '.apk')); APK.cur = have(v); for (const [f] of old().slice(2)) fs.unlinkSync(path.join(OUT, f)); log('apk', v, R.size);
  } catch (e) { try { fs.unlinkSync(tmp); } catch {} log('apk fail', e.message); }
}
// دانلود با ادامه از وسط، برای اینترنت‌های ضعیف
export function send(q, r, p) {
  const m = /^\/apk\/([0-9a-f]{12})\/(?:negin-shahr|iran021)\.apk$/.exec(p), a = m ? have(m[1]) : null; if (!m && APK.cur) { r.writeHead(302, { location: `/apk/${APK.cur.v}/iran021.apk`, 'cache-control': 'no-store', 'content-length': 0 }); return r.end(); }
  if (!a) { r.writeHead(APK.cur ? 302 : 404, { ...(APK.cur ? { location: `/apk/${APK.cur.v}/iran021.apk` } : {}), 'cache-control': 'no-store', 'content-length': 0 }); return r.end(); }
  const tag = `"${a.v}"`, H = { 'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename="iran021.apk"', 'accept-ranges': 'bytes', etag: tag, 'cache-control': 'public, max-age=31536000, immutable' };
  let s = 0, e = a.size - 1, c = 200; const g = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || ''); if (g && (g[1] || g[2]) && (!q.headers['if-range'] || q.headers['if-range'] === tag)) { if (g[1]) { s = +g[1]; if (g[2]) e = Math.min(e, +g[2]); } else s = Math.max(0, a.size - +g[2]); if (s > e) { r.writeHead(416, { 'content-range': `bytes */${a.size}`, 'content-length': 0 }); return r.end(); } c = 206; H['content-range'] = `bytes ${s}-${e}/${a.size}`; }
  r.writeHead(c, { ...H, 'content-length': e - s + 1 }); if (q.method === 'HEAD') return r.end(); const f = fs.createReadStream(a.f, { start: s, end: e, highWaterMark: 262144 }); f.on('error', () => r.destroy()); r.on('close', () => f.destroy()); f.pipe(r);
}
