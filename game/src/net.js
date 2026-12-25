// بازیکن‌های آنلاین: هر صفحه جای خودش را می‌گوید و بقیه را نرم نشان می‌دهد. هر چه از دیگران می‌رسد نامطمئن است و اینجا تمیز می‌شود.
import { farLeap, WIND } from './leap.js';
import { Board } from './board.js';
import { KIND as HOLDS, makeHold, SND } from './carry.js';
import { fit, pack, unpack } from './mods.js';
import * as T from 'three';
import { glb } from './load.js';
import { clamp, damp, angDiff } from './util.js';
import { openRoom } from './room.js';
import { active, serverRoom } from './online.js';
import { wearFit, cleanFit, NOFIT } from './outfit.js';
import { SEATS } from './seats.js';
import { dmg } from './damage.js';
import { act, AT } from './acts.js';
import { Rig, Rider, loadGait } from './gait.js';
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, n) : '', hexc = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null, r2 = v => Math.round(v * 100) / 100;
export const PUNCHLV = 10;
const KIND = { say: 'say', me: 'me', ooc: 'info', g: 'g' };
export function makeNet(X) {
  const { sc, P, cars, cam, low } = X, R = new Map(), most = () => low ? 6 : [14, 9, 6][X.lite()], FAR = 260; let room = null, on = false, live = false, sendT = 0, lastS = '', chat = [], myId = '', kicks = [], acks = []; const pend = new Map(), done = new Set(); let seq = Date.now() % 1e6 * 1000 | 0, hf = 0, pun = [0, '', 1], hurt = 0;
  const seatsOf = c => c.id === 'moto' ? 0 : c.group === 'sport' || c.group === 'work' || c.bike || c.id === 'gullwing' ? 1 : 3; // جای مسافر، بدون راننده
  const st = { get online() { return live; }, get count() { return R.size + 1; }, all: () => [...R.values()].filter(o => o.n), get me() { return myId; }, get onlineWith() { return st.all().length; } };
  // ───── فرستادن ─────
  const me = () => { const c = P.car, mine = cars.filter(o => o.brought && !o.net), w = c || mine.at(-1), more = mine.filter(o => o !== w).slice(-3), d = { n: X.name(), s: X.skin().id, l: X.S().lv, e: X.emo() || null, h: r2(X.hour()), p: c ? [r2(c.x), r2(c.z), r2(c.y), r2(c.h % (Math.PI * 2)), r2(c.vx), r2(c.vz), r2(c.vf), r2(c.steer), ...(c.c.moto && c.wy > .1 ? [r2(c.wy)] : [])] : [r2(P.x), r2(P.z), r2(P.hb ?? P.y), r2(P.h % (Math.PI * 2)), r2(P.v)], c: w ? { i: w.c.id, col: w.paint ? '#' + w.paint.color.getHexString() : null, l: c && X.lights() ? 1 : 0, ne: w.neon || null, m: w.ms || undefined, d: w.dmg?.pack() || undefined, k: w.lock ? 1 : 0, t: w.tk || undefined, bo: w.bor || undefined, bk: w.hp < .13 ? 1 : undefined, q: c ? null : [r2(w.x), r2(w.z), r2(w.h % (Math.PI * 2))] } : null, pk: more.length ? more.map(o => [o.c.id, r2(o.x), r2(o.z), r2(o.h % (Math.PI * 2)), o.paint ? '#' + o.paint.color.getHexString() : null, o.lock ? 1 : 0, o.ms || '', o.dmg?.pack() || '', o.bor || '']) : undefined, t: X.S().shirt, r: P.ride ? { of: P.ride.of, s: P.ride.s, t: P.ride.t } : null, x: kicks, g: [...pend].map(([id, a]) => a.tag ? [id, a.to, a.n, a.tag] : [id, a.to, a.n]), a: acks, u: pun, w: hurt, wf: hf || undefined, gd: X.guard?.() ? 1 : undefined, j: X.leap?.() || undefined, hb: X.hold?.() || undefined, ac: X.acted?.() || undefined, ...X.meet() }; return d; };
  // هر چه بازیکن‌ها دورتر باشند جای من کمتر فرستاده می‌شود؛ نزدیک‌ها همان دقت کامل را می‌بینند. پول، چت و ضربه همیشه فوری است
  const crowd = () => { if (pend.size || P.ride) return 0; let d = 1e9, n = 0; for (const o of R.values()) { const q = Math.hypot(o.T?.x - P.x, o.T?.z - P.z); if (q < d) d = q; if (q < 60) n++; } return !R.size ? .5 : d > 420 ? 1.2 : d > 240 ? .6 : d > 130 ? .25 : n > 24 ? .2 : n > 12 ? .14 : 0; };
  function send(dt) { sendT -= dt; if (sendT > 0 || !room || !on) return; const d = me(), mv = P.car ? Math.abs(P.car.vf) > .1 : P.v > .1; const h = d.h; d.h = null; const k = JSON.stringify(d); d.h = h; if (k === lastS && (send.n = (send.n || 0) + 1) < 100) return; send.n = 0; lastS = k; sendT = Math.max(mv ? .09 : .2, crowd()); room.presence(d).catch(() => {}); }
  st.chat = (text, kind = 'say') => { if (!room || X.muted()) return; chat = [...chat, [++seq, kind, String(text).slice(0, 160)]].slice(-4); room.presence({ m: chat }).catch(() => {}); };
  st.enter = () => { on = true; }; st.leave = () => { on = false; room?.presence({ n: null }).catch(() => {}); };
  // ───── گرفتن ─────
  function take(p) {
    const d = p.presence; if (p.sameTab || p.kind !== 'viewer' || !d || typeof d.n !== 'string' || !Array.isArray(d.p)) return; if (X.out(p.peer)) { if (R.has(p.peer)) lose(p.peer); return; } let o = R.get(p.peer), fresh = !o;
    if (fresh) { if (R.size >= 60) return; o = { id: p.peer, seen: 0, x: num(d.p[0], -4000, 4000), z: num(d.p[1], -4000, 4000), y: num(d.p[2], -5, 200), h: num(d.p[3], -7, 7), v: 0, tag: null }; R.set(p.peer, o); }
    if (o.raw === d) return; o.raw = d; o.n = str(d.n, 26).trim() || 'Shahrvand'; o.s = X.SKINS.some(k => k.id === d.s) ? d.s : 'hero'; o.lv = num(d.l, 1, 999, 1) | 0; o.hb = Array.isArray(d.hb) && Object.hasOwn(HOLDS, String(d.hb[0])) ? [String(d.hb[0]), num(d.hb[1], 1, 3, 1) | 0] : null; o.e = str(d.e, 24) || null; o.shirt = hexc(d.t); o.ft = cleanFit(d.ft); o.hr = typeof d.h === 'number' && d.h >= 0 && d.h < 24 ? d.h : null; o.hrAt = performance.now(); if (Array.isArray(d.ac)) { const q = num(d.ac[0], 0, 2e6, 0), k = String(d.ac[1]); if (o.aq !== undefined && q !== o.aq && /^(put|pick|bell|give|fix|pickaxe|rod|spray|reap|aid|wipe)$/.test(k)) o.act = { k, L: num(d.ac[2], .5, 15, 1.5), y: num(d.ac[3], -2, 3, 0), t: 0 }; o.aq = q; } else o.aq ??= 0;
    const a = d.p, c = d.c && typeof d.c === 'object' && X.ALL.some(k => k.id === d.c.i) ? d.c : null; let car = c && !Array.isArray(c.q) ? 1 : 0; o.T = { at: performance.now(), x: num(a[0], -4000, 4000, o.x), z: num(a[1], -4000, 4000, o.z), y: num(a[2], -5, 200, o.y), h: num(a[3], -7, 7, o.h), vx: car ? num(a[4], -95, 95) : Math.sin(num(a[3], -7, 7)) * num(a[4], 0, 7), vz: car ? num(a[5], -95, 95) : Math.cos(num(a[3], -7, 7)) * num(a[4], 0, 7), v: car ? num(a[6], -95, 95) : num(a[4], 0, 7), st: num(a[7], -.8, .8), wy: num(a[8], 0, 1.2, 0) };
    o.car = c ? { i: c.i, col: hexc(c.col), l: !!c.l, ne: hexc(c.ne), m: pack(unpack(c.m)), dm: str(c.d, 390) || '', lock: !!c.k, bk: c.bk === 1, bo: str(c.bo, 40), tk: ['taxi', 'police', 'ambulance', 'fire', 'pizza'].includes(c.t) ? c.t : null, q: Array.isArray(c.q) ? [num(c.q[0], -4000, 4000), num(c.q[1], -4000, 4000), num(c.q[2], -7, 7)] : null } : null; 
    o.lot = Array.isArray(d.pk) ? d.pk.slice(0, 3).filter(a => Array.isArray(a) && X.ALL.some(k => k.id === a[0])).map(a => ({ i: a[0], q: [num(a[1], -4000, 4000), num(a[2], -4000, 4000), num(a[3], -7, 7)], col: hexc(a[4]), lock: !!a[5], m: pack(unpack(str(a[6], 400))), dm: str(a[7], 390), bo: str(a[8], 40) })) : []; o.ln = Array.isArray(d.ln) ? d.ln.slice(0, 6).filter(a => Array.isArray(a) && typeof a[0] === 'string' && typeof a[1] === 'string') : [];
    const rd = d.r && typeof d.r === 'object' && typeof d.r.of === 'string' && Number.isInteger(d.r.s) && d.r.s > 0 && d.r.s < 4 ? { of: d.r.of.slice(0, 64), s: d.r.s } : null; if (o.ride?.of !== rd?.of && myId) { if (rd?.of === myId) X.log(`${o.n} savar-e mashinet shod.`, 'info', 'Mashin:'); else if (o.ride?.of === myId) X.log(`${o.n} piade shod.`, 'info', 'Mashin:'); } o.ride = rd;
    o.kicks = Array.isArray(d.x) ? d.x.slice(-6) : []; o.gives = Array.isArray(d.g) ? d.g.slice(-6) : []; o.acks = Array.isArray(d.a) ? d.a.slice(-16) : [];
    const u = Array.isArray(d.u) && Number.isInteger(d.u[0]) ? d.u : null; if (u && u[0] !== o.us) { if (o.us !== undefined && u[0]) { o.pt = 0; o.ps = u[2] === -1 ? -1 : 1; o.pk = num(u[3], 0, 3, 0) | 0; const t = performance.now(); if (u[1] && u[1] === myId && o.lv >= PUNCHLV && t - (o.hitAt || 0) > 380) { o.hitAt = t; const PK = o.pk, PS = o.ps; setTimeout(() => { if (o.dead || !on) return; const R0 = X.hit(o, PK, PS); if (R0 && R0 !== 'g') { hf = R0 === 'f' ? 1 : 0; hurt = hurt % 1e6 + 1; sendT = 0; } }, 120); } else { const q = R.get(u[1]); if (q) q.hz = [o.pk, o.ps]; } } o.us = u[0]; } const w = Number.isInteger(d.w) ? d.w : 0; o.gd = d.gd ? 1 : 0; if (o.ws !== undefined && w !== o.ws && w) { if (d.wf) { o.fl = 0; X.snd?.('fall', o.d || 0); } else if (performance.now() - (o.pf || -9e9) > 900) o.ht = 0; } o.ws = w;
    { const j = Array.isArray(d.j) && Number.isInteger(d.j[0]) ? d.j[0] : 0; if (o.jq !== undefined && j && j !== o.jq) o.jp = { t: 0, q: j, run: d.j[1] ? 1 : 0 }; o.jq = j; }
    X.read(d, o);
    const M = Array.isArray(d.m) ? d.m.slice(-4).filter(m => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[2] === 'string') : []; if (fresh) { o.seen = M.reduce((a, m) => Math.max(a, m[0]), 0); X.log(`${o.n} vared-e shahr shod.`, 'pay', 'Online:'); }
    for (const m of M) if (m[0] > o.seen) { o.seen = m[0]; const t = str(m[2], 160).trim(), k = KIND[m[1]]; if (!t || !k || X.silent(o)) continue; if (k === 'g') { X.heard(o, t); continue; } if (m[1] === 'say') X.log(t, 'say', o.n + ':'); else X.log(t, k); if (m[1] !== 'ooc') o.bub = [t, performance.now() + 6500]; }
  }
  // ───── پول دادن: فرستنده کم می‌کند، گیرنده یک بار برمی‌دارد و رسید می‌دهد؛ بی‌رسید پول برمی‌گردد ─────
  function deals() {
    const now = performance.now(); for (const o of R.values()) for (const g of o.gives || []) { if (!Array.isArray(g) || g[1] !== myId || !Number.isInteger(g[0]) || !Number.isInteger(g[2]) || g[2] < 1 || g[2] > 999999999) continue; const k = o.id + ':' + g[0]; if (done.has(k)) continue; if (g[3] !== undefined && !X.deal(o, g[3], g[2])) continue; done.add(k); acks = [...acks, k].slice(-12); X.got(o, g[2]); }
    for (const [id, a] of [...pend]) { const o = R.get(a.to); if (o?.acks?.includes(myId + ':' + id)) { pend.delete(id); X.paid(a, true); } else if (!o || now - a.at > 20000) { pend.delete(id); X.paid(a, false); } }
  }
  st.give = (o, n, tag) => { if (!live || !R.has(o.id) || pend.size >= 4) return false; pend.set(++seq, { to: o.id, name: o.n, n, tag, at: performance.now() }); sendT = 0; return true; };
  st.now = () => { sendT = 0; };
  st.took = (o, k, s) => { o.hz = [k, s]; o.pf = performance.now(); o.ht = 0; }; st.punch = (id, s, k = 0) => { pun = [pun[0] % 1e6 + 1, id, s, k]; sendT = 0; };
  // جای خالی کنار آدم‌ها: بدن‌ها از هم رد نمی‌شوند
  st.walkers = () => { const l = []; for (const o of R.values()) if (o.n && !o.ride && (!o.car || o.car.q) && o.d < 40) l.push(o); return l; };
  // ───── مسافر ─────
  st.host = id => { const o = R.get(id); return o ? { o, k: o.k, on: !!(o.k && o.car && !o.car.q), kicked: (o.kicks || []).some(x => Array.isArray(x) && x[0] === myId && x[1] === P.ride?.t) } : null; };
  st.seat = (id, not = 0) => { const h = st.host(id); if (!h?.on) return 0; for (let s = 1; s <= seatsOf(h.k.c); s++) if (s !== not && ![...R.values()].some(o => o.ride?.of === id && o.ride.s === s)) return s; return 0; };
  st.clash = () => P.ride && [...R.values()].some(o => o.ride?.of === P.ride.of && o.ride.s === P.ride.s && o.id < myId);
  st.riders = () => [...R.values()].filter(o => o.ride?.of === myId);
  st.kick = o => { kicks = [...kicks, [o.id, o.raw?.r?.t ?? 0]].slice(-4); sendT = 0; };
  function lose(id) { const o = R.get(id); if (!o) return; o.dead = 1; body(o, null); wheels(o, null); o.lot = []; lots(o); o.tag?.remove(); X.bye(o); R.delete(id); X.log(`${o.n} az shahr raft.`, 'info', 'Online:'); }
  st.voice = b => room?.voice?.(b); st.canTalk = () => !!room?.voice && live; st.byId = id => R.get(id);
  st.start = async () => {
    try { const t = location.hostname === 'localhost' && new URLSearchParams(location.search).get('room'); room = self.claude?.use ? await self.claude.use('room') : active() ? serverRoom() : t ? openRoom(t.split(',')) : location.protocol === 'https:' ? openRoom() : null; } catch { room = null; } if (!room) { X.status(0); return; } const end = () => { live = false; room = null; for (const id of [...R.keys()]) lose(id); deals(); X.status(0); };
    room.onConnection(c => { live = c; X.status(c ? st.count : 0); }, end);
    room.onPeers(c => { myId ||= c.peers.find(p => p.sameTab)?.peer || ''; for (const p of c.left) lose(p.peer); for (const p of c.peers) take(p); if (live) X.status(st.count); }, end);
  };
  // ───── بدن و ماشین دیگران ─────
  const free = g => g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); } });
  async function body(o, s) {
    if (o.bs === s) return; o.bs = s; const old = o.g; o.g = null; if (old) { old.removeFromParent(); o.rig.stop(); free(old); } if (!s) return;
    try { const sk = X.SKINS.find(k => k.id === s), [g, gt] = await Promise.all([glb(sk.src), loadGait(sk.f ? 'f' : 'm')]); if (o.dead || o.bs !== s) return free(g.scene); X.prep(g.scene); const w = new T.Group(); w.add(g.scene); o.g = w; o.rig = new Rig(g.scene, g.animations, gt, sk.f); o.rider = new Rider(g.scene); o.tint = null; o.seat = null; o.hk = ''; } catch { if (o.bs === s) { o.bs = null; o.retry = performance.now() + 4000; } }
  }
  // ماشین هر بازیکن. هر درخواست شماره‌ی خودش را دارد تا مدلی که دیر رسیده دوتا نشود؛ تا مدل برسد یک ماشین ساده جایش را نگه می‌دارد
  const unseat = o => { if (o.bd) { o.bd.stop(); o.bd = null; } if (o.g) { sc.add(o.g); o.seat = null; } for (const p of R.values()) if (p !== o && p.ride?.of === o.id && p.g) { if (p.bd) { p.bd.stop(); p.bd = null; } sc.add(p.g); p.seat = null; } };
  const seen = i => hide.get(i) > performance.now(), hide = new Map(); st.hide = (id, i, t) => { hide.set(id + i, performance.now() + t); near = 0; };
  async function wheels(o, c) {
    if (c && seen(o.id + c.i)) c = null; const id = c && c.i; if (o.cs === id) return; if (o.k || o.bd) unseat(o); o.cs = id; const n = o.cn = (o.cn || 0) + 1; clearTimeout(o.ct); if (o.k) { X.drop(o.k); o.k = null; } if (!c) return;
    const put = (k, d, col) => { if (o.dead || o.cn !== n) return; if (o.k) { unseat(o); X.drop(o.k); } o.k = X.add(k, d, o.x, o.z, o.h, col); o.k.net = o; o.kc = col; o.km = ''; const tk = o.car?.tk; if (tk) X.topper(o.k, tk); }, D = X.ALL.find(a => a.id === id), col = () => o.car?.i === id && o.car.col || c.col;
    if (!D.bike && D.group !== 'work') o.ct = setTimeout(() => X.stand().then(([k, d]) => { if (o.cn === n && !o.k) put(k, d, col()); }).catch(() => {}), 700);
    try { const k = await X.kit(id); clearTimeout(o.ct); if (o.k?.c.id !== id) put(k, D, col()); else if (o.cn === n) o.cs = id; } catch { if (o.cn === n) { o.cs = o.k ? '-' : null; o.retry = performance.now() + 4000; } }
  }
  // بقیه‌ی ماشین‌های پارک‌شده‌ی هر بازیکن؛ فقط نزدیک‌ها ساخته می‌شوند
  const lotN = () => { let n = 0; for (const o of R.values()) n += o.pm?.size || 0; return n; };
  function lots(o) {
    const M = o.pm ||= new Map(); for (const [i, e] of M) { const a = o.lot?.find(a => a.i === i); if (!a || seen(o.id + i) || Math.hypot(a.q[0] - P.x, a.q[1] - P.z) > (low ? 90 : 150)) { M.delete(i); e.x = 1; if (e.k) X.drop(e.k); } else e.a = a; }
    for (const a of o.lot || []) { if (M.has(a.i) || o.dead || seen(o.id + a.i) || lotN() >= (low ? 5 : 9) || Math.hypot(a.q[0] - P.x, a.q[1] - P.z) > (low ? 80 : 140)) continue; const e = { a, k: null, sg: '' }; M.set(a.i, e); X.kit(a.i).then(k => { if (e.x || o.dead) return; e.k = X.add(k, X.ALL.find(d => d.id === a.i), ...e.a.q, e.a.col); e.k.net = o; e.k.pe = e.a; }).catch(() => setTimeout(() => { if (M.get(a.i) === e) M.delete(a.i); }, 4000)); }
    for (const e of M.values()) { const k = e.k, a = e.a; if (!k) continue; k.pe = a; const sg = a.q + a.col + a.m + a.dm; if (e.sg !== sg) { e.sg = sg; [k.x, k.z, k.h] = a.q; if (a.col) k.setColor(a.col); fit(k, unpack(a.m)); if (!k.bike && (k.dmg?.src || '') !== a.dm) dmg(k)?.load(a.dm); k.sync(X.W(), 1); } k.detail(Math.hypot(k.x - cam.position.x, k.z - cam.position.z) < (low ? 14 : 28)); }
  }
  const play = (o, n, f = .22, clip) => o.rig.play(n, f, clip);
  const sideOf = (V, x, z) => (x - V.x) * Math.cos(V.h) - (z - V.z) * Math.sin(V.h) < 0 ? -1 : 1; // از کدام طرف
  let near = 0; const v3 = new T.Vector3();
  st.update = dt => {
    send(dt); const now = performance.now(); near -= dt; if (near < 0 && on) deals(); if (!R.size) { if (near < 0) near = .5; return; } if (near < 0) { near = .5; const L = [...R.values()].sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9)); L.forEach((o, i) => { const show = i < most() && (o.d ?? 0) < FAR; if (o.retry > now) return; body(o, show ? o.s : null); const q = o.car?.q; wheels(o, q ? Math.hypot(q[0] - P.x, q[1] - P.z) < (i < most() ? FAR : 60) ? o.car : null : show ? o.car : null); lots(o); }); }
    for (const o of R.values()) {
      const t = o.T, age = Math.min(.45, (now - t.at) / 1000), tx = t.x + t.vx * age, tz = t.z + t.vz * age, jump = Math.hypot(tx - o.x, tz - o.z) > (o.car ? 25 : 8), run = now - t.at < 450 ? 1 : 0;
      if (jump) { o.x = tx; o.z = tz; o.y = t.y; o.h = t.h; } else { o.x = damp(o.x + t.vx * dt * run, tx, 9, dt); o.z = damp(o.z + t.vz * dt * run, tz, 9, dt); o.y = damp(o.y, t.y, 12, dt); o.h += angDiff(o.h, t.h) * (1 - Math.exp(-11 * dt)); }
      o.v = damp(o.v, now - t.at > 6000 ? 0 : t.v, 9, dt); o.d = Math.hypot(o.x - P.x, o.z - P.z);
      const k = o.k, dv = k && o.car && !o.car.q; if (k && o.car && k.c.id === o.car.i && !k.bike && (k.dmg?.src || '') !== o.car.dm && o.d < 90) dmg(k)?.load(o.car.dm); if (k && o.car && k.c.id === o.car.i && o.km !== o.car.m && o.d < 90) { o.km = o.car.m; fit(k, unpack(o.km)); } if (k && o.car?.q) { [k.x, k.z, k.h] = o.car.q; k.vx = k.vz = k.vf = k.spin = 0; k.lit = false; k.neon = o.car.ne; k.detail(Math.hypot(k.x - cam.position.x, k.z - cam.position.z) < (low ? 16 : 30)); k.sync(X.W(), Math.min(dt, .1)); } else if (k) { k.x = o.x; k.z = o.z; k.h = o.h; k.vx = t.vx * run; k.vz = t.vz * run; k.vf = o.v; k.spin = 0; k.steer = damp(k.steer, t.st, 10, dt); if (k.c.moto) k.wy = damp(k.wy || 0, t.wy || 0, 8, dt); k.dist += o.v * dt; k.lit = o.car?.l; k.neon = o.car?.ne; if (o.car?.col && o.kc !== o.car.col) { o.kc = o.car.col; k.setColor(o.kc); } const rd = Math.hypot(o.x - cam.position.x, o.z - cam.position.z); k.detail(rd < (low ? 16 : 30)); if (o.d < FAR) k.sync(X.W(), Math.min(dt, .1)); }
      const g = o.g; if (!g) continue; if ((g.userData.fk || NOFIT) !== o.ft) { g.userData.fk = o.ft; try { wearFit(g, o.ft); } catch (e) { console.error(e); } } if (o.tint !== o.shirt) { o.tint = o.shirt; g.traverse(m => { if (m.isMesh && m.material.name === 'tank' && o.shirt) m.material.color.set(o.shirt); if (m.isMesh && m.material.name === 'jeans') m.material.color.set('#6f6a66'); }); }
      const V = dv ? k : o.ride ? o.ride.of === myId ? P.car : R.get(o.ride.of)?.k : null, sn = dv ? 0 : o.ride?.s || 0; if (o.ride && !V && !dv) { g.visible = false; continue; }
      const bx = () => ({ g, rider: o.rider, rig: o.rig, sit: X.sit, snd: n => X.snd?.(n, o.d) }); if (o.bd && (V ? o.bd.dir === 'out' || o.bd.o !== V : o.bd.dir === 'in' || !g.parent)) { o.bd.stop(); o.bd = null; }
      if (V) { if (!dv) { o.x = V.x; o.z = V.z; o.y = V.y; } if (o.seat !== V || o.sn !== sn) { const soft = o.seat === 1 && o.d < 45 && Math.abs(V.vf) < 3 && Math.hypot(g.position.x - V.x, g.position.z - V.z) < 5 && sideOf(V, g.position.x, g.position.z); o.seat = V; o.sn = sn; V.cab.add(g); X.sit(g, V, sn); g.visible = true; if (soft) o.bd = new Board(bx(), V, sn, 'in', soft); else play(o, 'Sit', 0); } if (o.bd) { if (o.hold) o.hold.g.visible = false; o.rider.undo(); o.rig.update(dt); if (o.bd.update(dt)) { o.bd = null; play(o, 'Sit', 0); } continue; } if (o.hold) o.hold.g.visible = false; if (o.d < 60) { o.rider.undo(); o.rig.update(dt); if (V.bike) o.rider.pose(g, V, sn); else if (o.d < 40) o.rider.drive(g, V, SEATS[V.c.id], sn); } continue; } o.rider.undo();
      if (o.seat !== 1 && o.seat?.cab && g.parent === o.seat.cab && !o.bd && o.d < 45 && Math.abs(o.seat.vf) < 3 && Math.hypot(o.x - o.seat.x, o.z - o.seat.z) < 5) { const V0 = o.seat; o.seat = 1; o.bd = new Board(bx(), V0, o.sn || 0, 'out', sideOf(V0, t.x, t.z)); }
      if (o.bd) { g.visible = true; o.rig.update(dt); if (!o.bd.update(dt)) continue; o.bd = null; sc.add(g); g.scale.setScalar(1); }
      if (o.seat !== 1) { o.seat = 1; sc.add(g); g.scale.setScalar(1); } g.visible = !o.car || !!o.car.q; g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.h, 0);
      if (o.e && o.v < .3) { const f = X.SKINS.find(s => s.id === o.s)?.f ? 'f' : 'm', C = X.emotes(f); if (C.L) { const c = Object.hasOwn(C.L, o.e) && C.L[o.e]; if (c) play(o, 'em_' + o.e, .25, c); } } else if (o.jp && o.jp.t > WIND[0]) play(o, 'Idle', .12); else { const dh = angDiff(o.ph0 ?? o.h, o.h); if (o.v < .3 && Math.abs(dh) > dt * .9) o.rig.twist(dh); else o.rig.move(o.v, dt); if (o.d < 60 && !o.act) o.rig.body(o.v, dt > 0 ? clamp(dh / dt, -8, 8) : 0, dt); else o.rig.flat(); } o.ph0 = o.h; if (o.jp || o.e) o.rig.flat();
      o.rig.near = o.d < 15; o.rig.quiet = !!(o.act || o.e || o.gd || o.pt !== undefined); if (o.d < 120) o.rig.update(dt); if (o.jp && !V) { if (o.d < 90) farLeap(o, g, dt); else o.jp = null; } if (o.hb || o.hold?.k) { (o.hold ||= makeHold()).set(o.hb?.[0], o.hb?.[1]); if (o.d < 60 && !o.act) o.rider.carry(g, o.hold); } if (o.act) { const A = o.act; A.t += dt; const u = A.t / A.L; if (u >= 1 || o.v > .9 || V) { o.act = null; if (o.hold) o.hold.gk = 0; } else if (o.d < 60) { o.hold ||= makeHold(); if (!A.g) A.g = new T.Vector3(o.x + Math.sin(o.h) * .72, o.y + A.y, o.z + Math.cos(o.h) * .72); act(o.rider, g, A.k, u, o.hold, A.g, now / 1000, null); if (!A.e && u > (AT[A.k] || 2)) { A.e = 1; { const s = A.k === 'bell' ? 'bell' : A.k === 'put' || A.k === 'pick' ? SND[o.hold?.k]?.[A.k === 'put' ? 1 : 0] : null; if (s) X.snd?.(s, o.d); }; } } } if (o.pt !== undefined) { o.fw = 1.5; o.pt += dt / .5; if (o.pt >= 1) o.pt = undefined; } if (o.fw > 0 || o.fs > .01) { o.fw -= dt; o.fs = (o.fs || 0) + ((o.fw > 0 && !V && o.v < 3 && o.fl === undefined && !o.hold?.k ? 1 : 0) - (o.fs || 0)) * (1 - Math.exp(-(o.fw > 0 ? 20 : 7) * dt)); if (o.d < 60 && !V) o.rider.punch(g, o.pt ?? 1, o.ps, o.pk, o.fs, Math.min(1, o.v / 1.4)); } o.gk = (o.gk || 0) + ((o.gd && o.pt === undefined ? 1 : 0) - (o.gk || 0)) * (1 - Math.exp(-14 * dt)); if (o.gk > .02 && o.d < 60 && !o.hold?.k) o.rider.guard(g, o.gk); if (o.town?.dn && o.fl === undefined && !V) o.fl = 0; if (o.fl !== undefined) { o.fl += dt / 2.6; if (o.town?.dn) o.fl = Math.min(o.fl, .46); if (o.fl >= 1) o.fl = undefined; else if (o.d < 60) o.rider.fall(g, o.fl); } if (o.ht !== undefined) { o.ht += dt / .6; if (o.ht >= 1) o.ht = undefined; else if (o.d < 60) o.rider.flinch(g, o.ht, o.hz?.[0], o.hz?.[1]); }
    }
  };
  // ───── اسم بالای سر ─────
  let occ = 0; st.labels = dt => {
    occ -= dt; const chk = occ < 0; if (chk) occ = .25; const w = innerWidth, h = innerHeight, c = cam.position, now = performance.now();
    for (const o of R.values()) {
      if (!o.tag) { o.tag = document.createElement('div'); o.tag.className = 'pl'; o.tag.append(document.createElement('p'), document.createElement('b'), document.createElement('small')); X.box.append(o.tag); }
      const y = o.y + (o.k && o.car && !o.car.q ? o.k.H + .35 : o.ride ? 1.75 + o.ride.s * .28 : 2.02); v3.set(o.x, y, o.z); if (chk) { v3.sub(c); const l = v3.length(); v3.divideScalar(l); o.see = o.d < 70 && X.W().ray(c.x, c.y, c.z, v3.x, v3.y, v3.z, l) > l - 1; v3.set(o.x, y, o.z); } v3.project(cam); const ok = o.see && (o.g?.parent || o.k) && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.1; o.tag.hidden = !ok; if (!ok) continue;
      const b = o.bub && now < o.bub[1] ? o.bub[0] : '', g = o.crew?.gg, k = o.n + '|' + o.lv + '|' + b + '|' + (g ? g.n + g.c : '') + (o.isBoss ? 1 : 0) + (o.cop?.r || 0) + (o.law?.want && o.law ? 'w' : '') + (o.town?.dn ? 'd' : o.town?.dr ? 'r' : ''); if (o.tk !== k) { o.tk = k; const [p, n, s] = o.tag.children; p.textContent = b; p.hidden = !b; n.textContent = o.n; n.style.color = o.isBoss ? '#ffc04d' : o.cop ? '#8db4ff' : g?.c || ''; s.textContent = (o.isBoss ? 'Raees Shahr' : o.cop ? X.copName(o) : o.town?.dr ? 'Doctor' : 'Lvl ' + X.fa(o.lv)) + (o.town?.dn ? ', zamin-gir' : '') + (o.law?.want ? ', taht-e taghib' : '') + (g ? ', gorooh ' + g.n : ''); } o.tag.style.transform = `translate(${((v3.x + 1) * w / 2).toFixed(1)}px,${((1 - v3.y) * h / 2).toFixed(1)}px) translate(-50%,-100%)`;
    }
  };
  return st;
}
