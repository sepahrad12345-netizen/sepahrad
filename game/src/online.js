// وصل شدن به سرور بازی. اگر بازی از خود سرور باز شده باشد همه‌چیز روی آن ذخیره می‌شود؛ وگرنه (سایت بی‌سرور) همان روش قبلی
const TK = 'neginshahr_tok', DK = 'neginshahr_dirty', get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ذخیره بسته است */ } };
let inn; const entered = new Promise(y => { inn = y; }); // تا کسی وارد حسابش نشده به شهر وصل نمی‌شود
let here = 0; export const now = () => here; let on = false, tok = '', rev = 0, user = '', next = null, busy = false, timer = 0, hooks = {}, gone = false;
export const ready = (async () => { if (self.claude || !/^http/.test(location.protocol)) return false; try { const r = await fetch('./api/hello', { cache: 'no-store', signal: AbortSignal.timeout?.(6000) }); const j = r.ok ? await r.json() : {}; on = j.negin === 1; here = j.on | 0; } catch { on = false; } return on; })();
export const active = () => on, token = () => tok, hook = h => { hooks = { ...hooks, ...h }; };
export async function api(k, o, keep = false) { const r = await fetch('./api/' + k, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), keepalive: keep }), j = await r.json().catch(() => ({ e: 'err' })); return j; }
// بعد از ورود: پیشرفت سرور جای نسخه‌ی این دستگاه می‌نشیند؛ مگر آخرین ذخیره‌ی همین دستگاه هنوز نرسیده باشد
export async function begin(a, key) {
  tok = a.t; rev = a.rev; user = a.u; gone = false; put(TK, tok); inn(); const d = get(DK), mine = d === `${a.u}:${a.rev}` && get(key); if (mine) { try { const r = await api('save', { t: tok, rev, s: JSON.parse(mine) }); if (r.rev) { rev = r.rev; put(DK, null); if (r.fix) { const s = JSON.parse(mine); put(key, JSON.stringify(patch(s, r.fix))); } return; } } catch { /* همان نسخه‌ی سرور */ } }
  put(DK, null); put(key, a.state ? JSON.stringify(a.state) : null);
}
export const patch = (s, f) => { for (const k of ['money', 'bank', 'lv']) if (f[k] !== undefined) s[k] = f[k]; for (const k of f.cars || []) if (s.cars) delete s.cars[k]; return s; };
export const saved = () => get(TK);
export function save(s, name) { if (!on || !tok || gone) return; next = { s: JSON.stringify(s), name }; put(DK, `${user}:${rev}`); if (!timer) timer = setTimeout(flush, 4000); }
export async function flush(keep = false) {
  clearTimeout(timer); timer = 0; if (!next || !tok || gone) return; if (busy) { timer = setTimeout(flush, 1500); return; } const n = next; next = null; busy = true;
  try { const r = await api('save', { t: tok, rev, s: JSON.parse(n.s), name: n.name }, keep === true && n.s.length < 6e4); if (r.rev && !r.e) { rev = r.rev; if (next) put(DK, `${user}:${rev}`); else put(DK, null); if (r.fix) hooks.fix?.(r.fix); } else if (r.e === 'auth' || r.e === 'ban' || r.e === 'rev') lost(r.e); else { next ||= n; timer ||= setTimeout(flush, 8000); } } catch { next ||= n; timer ||= setTimeout(flush, 6000); } finally { busy = false; }
}
export function lost(why) { if (gone) return; gone = true; if (why !== 'rev') put(TK, null); put(DK, null); hooks.lost?.(why); }
export const out = async () => { await flush(); put(TK, null); };
addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });

// همان رابط room.js، این بار مستقیم با سرور خودمان
export function serverRoom() {
  const P = new Map(), cs = [], ps = []; let ws = null, up = false, me = '', mine = {}, sent = {}, tries = 0, timer = 0, last = 0, stop = false; const list = () => [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: mine }, ...P.values()], tell = (left = []) => { const e = { peers: list(), joined: [], left, updated: [] }; for (const f of ps) f(e); };
  const flush = () => { timer = 0; if (!up || ws.bufferedAmount > 65536) return; last = performance.now(); const d = {}, now = {}; let n = 0; for (const k in mine) { const v = now[k] = JSON.stringify(mine[k]); if (sent[k] !== v) { d[k] = mine[k]; n++; } } for (const k in sent) if (!(k in now)) { d[k] = null; n++; } sent = now; if (n) ws.send(JSON.stringify(d)); }, soon = () => { if (!timer) timer = setTimeout(flush, Math.max(0, 90 - (performance.now() - last))); };
  const open = () => { if (stop) return; const w = ws = new WebSocket(location.origin.replace(/^http/, 'ws') + new URL('./ws', location.href).pathname); w.binaryType = 'arraybuffer'; w.onopen = () => w.send(JSON.stringify({ t: tok }));
    w.onmessage = e => { if (typeof e.data !== 'string') { const v = new DataView(e.data), k = v.getUint16(1); for (const p of P.values()) if (p.k === k) { hooks.voice?.(p.peer, new Uint8Array(e.data, 3), v.getUint8(0) === 2); break; } return; } let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.me) { me = m.me; up = true; tries = 0; sent = {}; for (const f of cs) f(true); flush(); tell(); return; } const left = []; for (const i of m.l || []) { const p = P.get(i); if (p) { P.delete(i); left.push(p); } } for (const [i, d, k] of m.u || []) { const o = P.get(i), w = k ? { ...d } : { ...o?.presence, ...d }; if (!o && !k) continue; for (const q in w) if (w[q] === null) delete w[q]; P.set(i, { peer: i, sameTab: false, isMe: false, kind: 'viewer', presence: w, k: k || o.k }); } tell(left); };
    w.onclose = e => { if (ws !== w) return; const was = up; up = false; const L = [...P.values()]; P.clear(); if (was) { tell(L); for (const f of cs) f(false); } if (e.code === 4001) { stop = true; return lost('dup'); } if (e.code === 4003) { stop = true; return lost('ban'); } if (e.code === 4005) { stop = true; return lost('auth'); } setTimeout(open, Math.min(15000, 800 * 2 ** Math.min(5, tries++)) * (.7 + Math.random() * .6)); }; };
  entered.then(open); return { connected: () => up, peers: list, onConnection: f => { cs.push(f); f(up); }, onPeers: f => { ps.push(f); f({ peers: list(), joined: [], left: [], updated: [] }); }, presence: async p => { mine = { ...mine, ...p }; for (const k in mine) if (mine[k] === null || mine[k] === undefined) delete mine[k]; soon(); }, voice: b => { if (up && ws.bufferedAmount < 16000) ws.send(b); } };
}
