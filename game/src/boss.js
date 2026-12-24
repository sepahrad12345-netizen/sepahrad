// ابزار رئیس شهر. هر دستور با کلیدی امضا می‌شود که فقط از رمز رئیس ساخته می‌شود؛ بقیه فقط نیمه‌ی عمومی‌اش را دارند، پس کسی نمی‌تواند خودش را رئیس جا بزند.
import { fa } from './util.js';
import { $, list, log, shut } from './ui.js';
import { isVip, signer, BOSSKEY } from './account.js';
const BK = 'neginshahr_ban', AK = 'neginshahr_ad', enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* ذخیره بسته است */ } };
const left = ms => ms > 36e5 * 36 ? fa(Math.ceil(ms / 864e5)) + ' روز' : ms > 36e5 * 1.5 ? fa(Math.ceil(ms / 36e5)) + ' ساعت' : fa(Math.max(1, Math.ceil(ms / 6e4))) + ' دقیقه', clean = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
export const banned = () => { const b = get(BK); if (!b || !(b.t > Date.now())) return ''; return `رئیس شهر ${b.k ? 'بیرونت کرد' : 'مسدودت کرده'}. ${left(b.t - Date.now())} دیگه می‌تونی برگردی.`; };
export function makeBoss(X) {
  const { P } = X, N = () => X.net(), J = () => X.JB(), S = () => J().S, tm = n => J().toman(n), say = X.say, err = t => { log(t, 'err', 'خطا:'); X.blip(0); };
  let ad = [], badge = null, badgeFor = '', mute = 0, rp = null, seq = Date.now() % 1e9 | 0, last = get(AK) || 0, pub = null; const quiet = new Set(), out = new Set(), hush = new Map(), checked = new Map(), done = new Set(), reports = [];
  const sign = async o => { const k = await signer(); if (!k) throw 0; const s = JSON.stringify(o); return [s, b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(s)))]; };
  async function verify([s, g]) { pub ||= crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...BOSSKEY }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await pub, un(g), enc.encode(s)); }
  async function order(a, to = '*', v = null) { if (!isVip()) return false; if (!N().online) { err('الان به بخش آنلاین وصل نیستی.'); return false; } try { const at = Date.now(), e = await sign({ m: N().me, q: at, a, to, v }); ad = [...ad, { e, at }].slice(-3); return true; } catch { err('امضای رئیس آماده نشد. یه بار از بازی برو بیرون و دوباره وارد شو.'); return false; } }
  // ───── گرفتن دستور: فقط با امضای درست و از همان نشستی که امضا شده ─────
  function read(d, o) {
    const L = [...(Array.isArray(d.ad) ? d.ad.slice(-3) : []), ...(d.bo ? [d.bo] : [])].filter(e => Array.isArray(e) && typeof e[0] === 'string' && e[0].length < 700 && typeof e[1] === 'string' && e[1].length < 120);
    for (const e of L) { const k = o.id + e[1]; if (checked.has(k)) continue; checked.set(k, 1); if (checked.size > 300) checked.delete(checked.keys().next().value); verify(e).then(v => { if (!v) return; let c; try { c = JSON.parse(e[0]); } catch { return; } if (c?.m !== o.id || !Number.isInteger(c.q)) return; o.isBoss = true; if (c.a !== 'badge') run(c, o, e); }).catch(() => {}); }
    const r = d.rp; return { rp: r && typeof r === 'object' && Number.isInteger(r.q) && typeof r.to === 'string' ? { q: r.q, to: r.to.slice(0, 64), w: clean(r.w, 30) } : null };
  }
  function run(c, o, e) {
    if (done.has(c.q)) return; done.add(c.q); const me = c.to === N().me, all = c.to === '*', v = c.v;
    if (c.a === 'say' && all) { if (c.q <= last) return; mark(c.q); const t = clean(v, 120); if (t) { X.card('اعلان رئیس شهر', t); log(t, 'ad', 'رئیس شهر:'); X.blip(1); } }
    else if (c.a === 'sky' && all) { X.life().wx.force = ['rain', 'clear', 'fog', 'cloudy'].includes(v) ? v : null; }
    else if (c.a === 'gift' && (me || all) && Number.isInteger(v) && v > 0 && v <= 1e8) { if (c.q <= last || !J()) return; mark(c.q); S().money += v; J().save(); X.blip(1); X.card('جایزه‌ی رئیس', tm(v)); log(`رئیس شهر ${tm(v)} بهت جایزه داد.`, 'pay', 'جایزه:'); }
    else if (c.a === 'mute') { const t = Math.min(1440, Math.max(0, v | 0)); if (me) { if (isVip()) return; mute = t ? performance.now() + t * 6e4 : 0; log(t ? `رئیس شهر ${left(t * 6e4)} بی‌صدات کرد.` : 'دوباره می‌تونی حرف بزنی.', t ? 'err' : 'info', 'رئیس شهر:'); } else hush.set(c.to, t ? performance.now() + t * 6e4 : 0); }
    else if (c.a === 'kick' || c.a === 'ban') { if (me) { if (isVip()) return; put(BK, { t: Date.now() + (c.a === 'ban' ? Math.min(30, Math.max(1, v | 0)) * 864e5 : 3 * 6e4), k: c.a === 'kick' ? 1 : 0 }); J()?.save(); N().leave(); location.reload(); } else { out.add(c.to); } }
    else if (c.a === 'cop' && me) { if (c.q > last) { mark(c.q); X.copSay(e, c); } } else if (c.a === 'uncop') X.copSay(e, c); else if (c.a === 'bring' && me && Array.isArray(v) && v.every(n => typeof n === 'number' && Math.abs(n) < 4000)) { if (isVip()) return; X.warp(v[0], v[1]); say('رئیس آوردت پیش خودش'); }
  }
  const mark = q => { last = q; put(AK, q); };
  // ───── گزارش بازیکن‌ها ─────
  const report = (o, w) => { shut(); rp = { q: ++seq, to: o.id, w, at: performance.now() }; const b = N().all().some(o => o.isBoss); log(b ? `گزارش ${o.n} رسید دست رئیس شهر.` : 'رئیس الان توی شهر نیست. فعلاً می‌تونی خودت بی‌صداش کنی.', b ? 'info' : 'err', 'گزارش:'); };
  const got = new Set(); function reported() { if (!isVip()) return; for (const o of N().all()) { const r = o.boss?.rp; if (!r || got.has(o.id + r.q)) continue; got.add(o.id + r.q); const t = N().all().find(x => x.id === r.to); if (!t) continue; reports.unshift({ to: t.id, n: t.n, by: o.n, w: r.w }); reports.length = Math.min(reports.length, 20); X.blip(1); log(`${o.n} از ${t.n} گزارش داد: ${r.w}. ‎/admin`, 'ad', 'گزارش:'); } }
  // ───── منوها ─────
  const AMT = [100e3, 500e3, 1e6, 5e6, 20e6], gift = (to, n, back) => list({ title: 'جایزه به ' + n, back, num: 0, rows: AMT.map(v => ({ c: [tm(v)], t: ['g'], id: 'gift' + v, f: async () => { shut(); if (await order('gift', to, v)) log(`${tm(v)} به ${n} جایزه دادی.`, 'pay', 'رئیس شهر:'); } })) });
  const isBoss = () => isVip(), send = () => ({ ad: ad.length ? ad.map(a => a.e) : null, bo: badge, rp: rp ? { q: rp.q, to: rp.to, w: rp.w } : null });
  function menu() {
    if (!J()) return; if (!isBoss()) return err('این بخش فقط برای رئیس شهره.'); const L = N().all(); list({ title: 'مدیریت شهر', text: N().online ? `${fa(L.length)} بازیکن دیگه توی شهرن. برای کار با هر بازیکن روی اسمش بزن.` : 'الان به بخش آنلاین وصل نیستی.', rows: [{ c: ['اعلان برای همه'], t: ['a'], id: 'ann', f: () => { shut(); X.type('/announce '); } }, { c: ['جایزه برای همه'], id: 'giftall', f: () => gift('*', 'همه', menu) }, { c: ['هوای شهر برای همه'], id: 'sky', f: () => list({ title: 'هوای شهر', back: menu, num: 0, rows: [['صاف', 'clear'], ['ابری', 'cloudy'], ['بارونی', 'rain'], ['مه', 'fog'], ['خودکار', 'auto']].map(([n, k]) => ({ c: [n], id: k, f: async () => { shut(); if (await order('sky', '*', k)) { X.life().wx.force = k === 'auto' ? null : k; say('هوای شهر: ' + n); } } })) }) }, { c: ['گزارش‌ها', fa(reports.length)], t: ['', reports.length ? 'r' : ''], id: 'reps', f: () => list({ title: 'گزارش‌ها', text: reports.length ? '' : 'گزارشی نیست.', back: menu, rows: reports.map(r => ({ c: [r.n, r.w, 'از ' + r.by], f: () => { const o = N().all().find(o => o.id === r.to); o ? X.one(o) : err('این بازیکن رفته.'); } })) }) }, ...L.map(o => ({ c: [o.n, 'لول ' + fa(o.lv)], id: 'pl' + o.id, f: () => X.one(o) }))] });
  }
  const WHY = ['فحش و بی‌ادبی', 'مزاحمت', 'تقلب', 'اسم نامناسب'];
  function rows(o) {
    const q = quiet.has(o.id), R = [{ c: [q ? 'صداش رو بشنوم' : 'بی‌صدا کردن برای خودم'], id: 'quiet', f: () => { shut(); q ? quiet.delete(o.id) : quiet.add(o.id); say(q ? `پیام‌های ${o.n} رو می‌بینی` : `دیگه پیام‌های ${o.n} رو نمی‌بینی`); } }];
    if (!isBoss()) return o.isBoss ? [] : [...R, { c: ['گزارش به رئیس شهر'], t: ['r'], id: 'report', f: () => list({ title: 'گزارش ' + o.n, num: 0, back: () => X.one(o), rows: WHY.map((w, i) => ({ c: [w], id: 'why' + i, f: () => report(o, w) })) }) }];
    const sure = (t, d, f) => () => list({ title: t, text: d, num: 0, back: () => X.one(o), rows: [{ c: ['آره'], t: ['r'], id: 'yes', f: () => { shut(); f(); } }] }), done = t => ok => ok && log(t, 'info', 'رئیس شهر:'); const m = (hush.get(o.id) || 0) > performance.now();
    return [{ c: ['برو کنارش'], id: 'goto', f: () => { shut(); X.warp(o.x + 1.6, o.z + 1.6); } }, { c: ['بیارش پیش من'], id: 'bringhim', f: () => { shut(); order('bring', o.id, [Math.round((P.x + 1.6) * 10) / 10, Math.round((P.z + 1.6) * 10) / 10]).then(done(`${o.n} رو آوردی پیش خودت.`)); } }, { c: ['جایزه دادن'], t: ['g'], id: 'gifthim', f: () => gift(o.id, o.n, () => X.one(o)) },
      { c: [m ? 'بذار حرف بزنه' : 'بی‌صدا کردن، ۱۰ دقیقه'], t: ['a'], id: 'mute', f: () => { shut(); const t = m ? 0 : 10; order('mute', o.id, t).then(k => { if (!k) return; hush.set(o.id, t ? performance.now() + t * 6e4 : 0); log(t ? `${o.n} ده دقیقه بی‌صدا شد.` : `${o.n} دوباره می‌تونه حرف بزنه.`, 'info', 'رئیس شهر:'); }); } },
      { c: ['اخراج از شهر'], t: ['r'], id: 'kick', f: sure('اخراج ' + o.n, 'همین الان از بازی میره بیرون و ۳ دقیقه نمی‌تونه برگرده.', () => order('kick', o.id).then(done(`${o.n} رو بیرون کردی.`))) }, { c: ['مسدود کردن، ۱ روز'], t: ['r'], id: 'ban1', f: sure('مسدود کردن ' + o.n, 'روی همین گوشی تا ۱ روز نمی‌تونه وارد بشه.', () => order('ban', o.id, 1).then(done(`${o.n} یک روز مسدود شد.`))) }, { c: ['مسدود کردن، ۷ روز'], t: ['r'], id: 'ban7', f: sure('مسدود کردن ' + o.n, 'روی همین گوشی تا ۷ روز نمی‌تونه وارد بشه.', () => order('ban', o.id, 7).then(done(`${o.n} هفت روز مسدود شد.`))) }];
  }
  const announce = async a => { if (!isBoss()) return err('این بخش فقط برای رئیس شهره.'); const t = clean(a, 120); if (!t) return log('متن اعلان رو بعد از ‎/announce بنویس.', 'info', 'راهنما:'); if (await order('say', '*', t)) { X.card('اعلان رئیس شهر', t); log(t, 'ad', 'رئیس شهر:'); } };
  let tick = 0; function update(dt) {
    if ((tick -= dt) > 0) return; tick = .5; const t = performance.now(), now = Date.now(); if (ad.length && now - ad[0].at > 25000) ad = ad.filter(a => now - a.at < 25000); if (rp && t - rp.at > 15000) rp = null; if (!N()?.online) return; reported();
    if (isVip() && N().me && badgeFor !== N().me) { badgeFor = N().me; sign({ m: N().me, q: 1, a: 'badge' }).then(e => { badge = e; }).catch(() => { badgeFor = ''; }); }
  }
  return { order, send, read, update, rows, menu, announce, out: i => out.has(i), silent: o => quiet.has(o.id) || (hush.get(o.id) || 0) > performance.now(), muted: () => { if (mute <= performance.now()) return false; err(`رئیس شهر بی‌صدات کرده. ${left(mute - performance.now())} دیگه صبر کن.`); return true; } };
}
