// بازیکن‌های آنلاین: هر صفحه جای خودش را می‌گوید و بقیه را نرم نشان می‌دهد. هر چه از دیگران می‌رسد نامطمئن است و اینجا تمیز می‌شود.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, damp, angDiff } from './util.js';
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, n) : '', hexc = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null, r2 = v => Math.round(v * 100) / 100;
const KIND = { say: 'say', me: 'me', ooc: 'info' };
export function makeNet(X) {
  const { sc, P, cars, cam, low } = X, R = new Map(), MAX = low ? 6 : 14, FAR = 260; let room = null, on = false, live = false, sendT = 0, lastS = '', chat = [], seq = Date.now() % 1e6 * 1000 | 0, ownTime = false;
  const st = { get online() { return live; }, get count() { return R.size + 1; }, all: () => [...R.values()].filter(o => o.n), get onlineWith() { return st.all().length; } };
  // ───── فرستادن ─────
  const me = () => { const c = P.car, d = { n: X.name(), s: X.skin().id, l: X.S().lv, e: X.emo() || null, h: ownTime ? null : r2(X.hour()), p: c ? [r2(c.x), r2(c.z), r2(c.y), r2(c.h % (Math.PI * 2)), r2(c.vx), r2(c.vz), r2(c.vf), r2(c.steer)] : [r2(P.x), r2(P.z), r2(P.y), r2(P.h % (Math.PI * 2)), r2(P.v)], c: c ? { i: c.c.id, col: c.paint ? '#' + c.paint.color.getHexString() : null, l: X.lights() ? 1 : 0, ne: c.neon || null } : null, t: X.S().shirt }; return d; };
  function send(dt) { sendT -= dt; if (sendT > 0 || !room || !on) return; const d = me(), mv = P.car ? Math.abs(P.car.vf) > .1 : P.v > .1; const h = d.h; d.h = null; const k = JSON.stringify(d); d.h = h; if (k === lastS && (send.n = (send.n || 0) + 1) < 100) return; send.n = 0; lastS = k; sendT = mv ? .09 : .2; room.presence(d).catch(() => {}); }
  st.chat = (text, kind = 'say') => { if (!room) return; chat = [...chat, [++seq, kind, String(text).slice(0, 160)]].slice(-4); room.presence({ m: chat }).catch(() => {}); };
  st.enter = () => { on = true; };
  st.ownTime = () => { ownTime = true; };
  // ───── گرفتن ─────
  function take(p) {
    const d = p.presence; if (p.sameTab || p.kind !== 'viewer' || !d || typeof d.n !== 'string' || !Array.isArray(d.p)) return; let o = R.get(p.peer), fresh = !o;
    if (fresh) { if (R.size >= 60) return; o = { id: p.peer, seen: 0, x: num(d.p[0], -4000, 4000), z: num(d.p[1], -4000, 4000), y: num(d.p[2], -5, 200), h: num(d.p[3], -7, 7), v: 0, tag: null }; R.set(p.peer, o); }
    if (o.raw === d) return; o.raw = d; o.n = str(d.n, 26).trim() || 'شهروند'; o.s = X.SKINS.some(k => k.id === d.s) ? d.s : 'hero'; o.lv = num(d.l, 1, 999, 1) | 0; o.e = str(d.e, 24) || null; o.shirt = hexc(d.t); o.hr = typeof d.h === 'number' && d.h >= 0 && d.h < 24 ? d.h : null; o.hrAt = performance.now();
    const a = d.p, c = d.c && typeof d.c === 'object' && X.ALL.some(k => k.id === d.c.i) ? d.c : null, car = c ? 1 : 0; o.T = { at: performance.now(), x: num(a[0], -4000, 4000, o.x), z: num(a[1], -4000, 4000, o.z), y: num(a[2], -5, 200, o.y), h: num(a[3], -7, 7, o.h), vx: car ? num(a[4], -95, 95) : Math.sin(num(a[3], -7, 7)) * num(a[4], 0, 7), vz: car ? num(a[5], -95, 95) : Math.cos(num(a[3], -7, 7)) * num(a[4], 0, 7), v: car ? num(a[6], -95, 95) : num(a[4], 0, 7), st: num(a[7], -.7, .7) };
    o.car = c ? { i: c.i, col: hexc(c.col), l: !!c.l, ne: hexc(c.ne) } : null;
    const M = Array.isArray(d.m) ? d.m.slice(-4).filter(m => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[2] === 'string') : []; if (fresh) { o.seen = M.reduce((a, m) => Math.max(a, m[0]), 0); X.log(`${o.n} وارد شهر شد.`, 'pay', 'آنلاین:'); }
    for (const m of M) if (m[0] > o.seen) { o.seen = m[0]; const t = str(m[2], 160).trim(), k = KIND[m[1]]; if (!t || !k) continue; if (m[1] === 'say') X.log(t, 'say', o.n + ':'); else X.log(t, k); if (m[1] !== 'ooc') o.bub = [t, performance.now() + 6500]; }
  }
  function lose(id) { const o = R.get(id); if (!o) return; o.dead = 1; body(o, null); wheels(o, null); o.tag?.remove(); R.delete(id); X.log(`${o.n} از شهر رفت.`, 'info', 'آنلاین:'); }
  st.start = async () => {
    try { room = await (self.claude?.use?.('room') ?? null); } catch { room = null; } if (!room) { X.status(0); return; } const end = () => { live = false; room = null; for (const id of [...R.keys()]) lose(id); X.status(0); };
    room.onConnection(c => { live = c; X.status(c ? st.count : 0); }, end);
    room.onPeers(c => { for (const p of c.left) lose(p.peer); for (const p of c.peers) take(p); if (live) X.status(st.count); }, end);
  };
  // ───── بدن و ماشین دیگران ─────
  const free = g => g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); } });
  async function body(o, s) {
    if (o.bs === s) return; o.bs = s; const old = o.g; o.g = null; o.cur = null; if (old) { old.removeFromParent(); o.mx.stopAllAction(); free(old); } if (!s) return;
    try { const g = await new GLTFLoader().loadAsync(X.SKINS.find(k => k.id === s).src); if (o.dead || o.bs !== s) return free(g.scene); X.prep(g.scene); const w = new T.Group(); w.add(g.scene); o.g = w; o.mx = new T.AnimationMixer(g.scene); o.root = g.scene; o.acts = {}; for (const c of g.animations) o.acts[c.name] = o.mx.clipAction(c); o.tint = null; o.seat = null; } catch { if (o.bs === s) { o.bs = null; o.retry = performance.now() + 4000; } }
  }
  async function wheels(o, c) {
    if (o.cs === (c && c.i)) return; o.cs = c && c.i; if (o.g) { sc.add(o.g); o.seat = null; } if (o.k) { X.drop(o.k); o.k = null; } if (!c) return;
    try { const k = await X.kit(c.i); if (o.dead || o.cs !== c.i) return; o.k = X.add(k, X.ALL.find(a => a.id === c.i), o.x, o.z, o.h, c.col); o.k.net = o; o.kc = c.col; } catch { if (o.cs === c.i) { o.cs = null; o.retry = performance.now() + 4000; } }
  }
  function play(o, n, f = .22, clip) { let a = o.acts[n]; if (!a && clip) a = o.acts[n] = o.mx.clipAction(clip, o.root); if (!a || a === o.cur) return a; a.reset().setEffectiveWeight(1).play(); if (o.cur) o.cur.crossFadeTo(a, f, false); return o.cur = a; }
  let near = 0; const v3 = new T.Vector3();
  st.update = dt => {
    send(dt); if (!R.size) return; const now = performance.now(); near -= dt; if (near < 0) { near = .5; const L = [...R.values()].sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9)); L.forEach((o, i) => { const show = i < MAX && (o.d ?? 0) < FAR; if (o.retry > now) return; body(o, show ? o.s : null); wheels(o, show ? o.car : null); }); }
    for (const o of R.values()) {
      const t = o.T, age = Math.min(.45, (now - t.at) / 1000), tx = t.x + t.vx * age, tz = t.z + t.vz * age, jump = Math.hypot(tx - o.x, tz - o.z) > (o.car ? 25 : 8), run = now - t.at < 450 ? 1 : 0;
      if (jump) { o.x = tx; o.z = tz; o.y = t.y; o.h = t.h; } else { o.x = damp(o.x + t.vx * dt * run, tx, 9, dt); o.z = damp(o.z + t.vz * dt * run, tz, 9, dt); o.y = damp(o.y, t.y, 12, dt); o.h += angDiff(o.h, t.h) * (1 - Math.exp(-11 * dt)); }
      o.v = damp(o.v, now - t.at > 6000 ? 0 : t.v, 9, dt); o.d = Math.hypot(o.x - P.x, o.z - P.z);
      const k = o.k; if (k) { k.x = o.x; k.z = o.z; k.h = o.h; k.vx = t.vx * run; k.vz = t.vz * run; k.vf = o.v; k.spin = 0; k.steer = damp(k.steer, t.st, 10, dt); k.dist += o.v * dt; k.lit = o.car?.l; k.neon = o.car?.ne; if (o.car?.col && o.kc !== o.car.col) { o.kc = o.car.col; k.setColor(o.kc); } const rd = Math.hypot(o.x - cam.position.x, o.z - cam.position.z); k.detail(rd < (low ? 16 : 30)); if (o.d < FAR) k.sync(X.W(), Math.min(dt, .1)); }
      const g = o.g; if (!g) continue; if (o.tint !== o.shirt) { o.tint = o.shirt; g.traverse(m => { if (m.isMesh && m.material.name === 'tank' && o.shirt) m.material.color.set(o.shirt); if (m.isMesh && m.material.name === 'jeans') m.material.color.set('#6f6a66'); }); }
      if (k && o.car) { if (o.seat !== k) { o.seat = k; k.root.add(g); X.sit(g, k); g.visible = true; play(o, 'Sit', 0); } if (o.d < 60) o.mx.update(dt); continue; }
      if (o.seat !== 1) { o.seat = 1; sc.add(g); g.scale.setScalar(1); } g.visible = !o.car; g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.h, 0);
      if (o.e && o.v < .3) { const f = X.SKINS.find(s => s.id === o.s)?.f ? 'f' : 'm', C = X.emotes(f); if (C.L) { const c = Object.hasOwn(C.L, o.e) && C.L[o.e]; if (c) play(o, 'em_' + o.e, .25, c); } } else if (o.v < .25) play(o, 'Idle'); else if (o.v < 2.4) { play(o, 'Walk'); o.cur.timeScale = o.v / 1.15; } else { play(o, 'Run'); o.cur.timeScale = o.v / 3.07 * .85; }
      if (o.d < 120) o.mx.update(dt);
    }
    const M = [...R.values()].filter(o => o.hr !== null).sort((a, b) => a.id < b.id ? -1 : 1)[0], mine = room?.peers().find(p => p.sameTab)?.peer; if (M && mine && M.id < mine && !ownTime && now - M.hrAt < 2500) X.setHour(M.hr);
  };
  // ───── اسم بالای سر ─────
  let occ = 0; st.labels = dt => {
    occ -= dt; const chk = occ < 0; if (chk) occ = .25; const w = innerWidth, h = innerHeight, c = cam.position, now = performance.now();
    for (const o of R.values()) {
      if (!o.tag) { o.tag = document.createElement('div'); o.tag.className = 'pl'; o.tag.append(document.createElement('p'), document.createElement('b'), document.createElement('small')); X.box.append(o.tag); }
      const y = o.y + (o.k ? o.k.H + .35 : 2.02); v3.set(o.x, y, o.z); if (chk) { v3.sub(c); const l = v3.length(); v3.divideScalar(l); o.see = o.d < 70 && X.W().ray(c.x, c.y, c.z, v3.x, v3.y, v3.z, l) > l - 1; v3.set(o.x, y, o.z); } v3.project(cam); const ok = o.see && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.1; o.tag.hidden = !ok; if (!ok) continue;
      const b = o.bub && now < o.bub[1] ? o.bub[0] : '', k = o.n + '|' + o.lv + '|' + b; if (o.tk !== k) { o.tk = k; const [p, n, s] = o.tag.children; p.textContent = b; p.hidden = !b; n.textContent = o.n; s.textContent = 'لول ' + X.fa(o.lv); } o.tag.style.transform = `translate(${((v3.x + 1) * w / 2).toFixed(1)}px,${((1 - v3.y) * h / 2).toFixed(1)}px) translate(-50%,-100%)`;
    }
  };
  return st;
}
