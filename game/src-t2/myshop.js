// مغازه‌ی خودم: سه مغازه‌ی واقعی کنار شهرداری. می‌خری، اسم می‌گذاری، جنس می‌آوری، قیمت می‌گذاری و پول دخل را پای پیشخوان برمی‌داری.
// بازیکن‌های دیگر هم می‌توانند از مغازه‌ی تو خرید کنند و پولش مستقیم به تو می‌رسد
import * as T from 'three';
import { fa, clamp } from './util.js';
import { list, log, shut } from './ui.js';
import { signTexture } from './tex.js';
// قیمت مغازه، قیمت خرید هر جنس، فروش در دقیقه با قیمت معمولی، و چیزهایی که مشتری برمی‌دارد: [نام، قیمت، غذا، آب، انرژی]
export const KINDS = {
  u1: { n: 'Supermarket', cost: 6e6, buy: 20e3, rate: 1, bg: '#0e7a3e', fg: '#ffffff', goods: [['Ab madani', 15e3, 0, 30, 2], ['Noon va panir', 45e3, 28, 0, 8], ['Noshabe', 25e3, 0, 26, 6], ['Biscuit', 30e3, 16, 0, 5]] },
  u2: { n: 'Pooshak', cost: 14e6, buy: 90e3, rate: .55, bg: '#22262c', fg: '#f3dfae', goods: [['Dastmal gardan', 120e3, 0, 0, 0], ['Kolah', 160e3, 0, 0, 0]] },
  u3: { n: 'Cafe', cost: 10e6, buy: 34e3, rate: .9, bg: '#3b2417', fg: '#f1d6ab', goods: [['Ghahve', 60e3, 0, 14, 22], ['Cake shokolati', 70e3, 26, 0, 8], ['Chai', 30e3, 0, 24, 6]] },
};
const PR = [['Arzoon', 1.15, 1.6], ['Mamooli', 1.45, 1], ['Geroon', 1.85, .5]], CAP = 120, H12 = 720, UP = [0, 4e6, 9e6], TRIP = 80, OFF = .62, clean = s => String(s || '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18);
export function makeShops(X) {
  const { P, W, sc } = X, J = () => X.JB(), S = () => J().S, tm = n => J().toman(n), N = () => X.net(), err = t => { log(t, 'err', 'Khata:'); X.blip(0); }, UN = Object.values(W.pois).filter(p => p.svc === 'myshop'); if (!UN.length) return null;
  const kind = p => KINDS['u' + p.unit], own = p => S().shop?.['u' + p.unit], sig = new Map(); let trip = null, act0 = 0;
  // فروش از آخرین باری که حساب شده؛ وقتی بازی بسته است هم تا ۱۲ ساعت
  function tick(p) { const o = own(p); if (!o) return null; const k = kind(p), now = Date.now(), m = clamp((now - o.t) / 6e4, 0, H12), can = m * k.rate * o.lv * PR[o.pr][2] + (o.f || 0), n = Math.min(o.st, Math.floor(can)); if (n > 0) { o.st -= n; o.till += Math.round(n * k.buy * PR[o.pr][1]); o.sold += n; } o.f = o.st > 0 ? can - Math.floor(can) : 0; o.t = now; return o; }
  const fix = () => { const s = S().shop; if (s && (typeof s !== 'object' || Array.isArray(s))) { delete S().shop; return; } for (const k in s || {}) { const o = s[k]; if (!KINDS[k] || !o || typeof o !== 'object') { delete s[k]; continue; } o.n = clean(o.n) || KINDS[k].n; o.lv = clamp(o.lv | 0, 1, 3); o.pr = clamp(o.pr | 0, 0, 2); for (const q of ['st', 'till', 'sold']) o[q] = Number.isFinite(o[q]) ? Math.max(0, o[q]) : 0; o.st = Math.min(o.st, CAP * o.lv); if (!Number.isFinite(o.t) || o.t > Date.now()) o.t = Date.now(); } };
  const seller = p => N().all().filter(o => o.shops?.some(q => q[0] === p.unit)).sort((a, b) => a.id < b.id ? -1 : 1)[0];
  // تابلوی سردر با اسم صاحبش
  function boardOf(p) { const o = own(p), f = !o && seller(p), k = kind(p), t = o ? o.n : f ? f.shops.find(q => q[0] === p.unit)[1] : 'Foroushi: ' + k.n, key = t + (o ? 1 : 0); let b = sig.get(p.id); if (b?.key === key) return; if (!b) { const m = new T.Mesh(new T.PlaneGeometry(11, 1.15), new T.MeshStandardMaterial({ roughness: .4 })); m.position.set(p.sx, p.sy, p.sz + .03); m.material.emissive.set(0xffffff); sc.add(m); sig.set(p.id, b = { m }); (W.signs ||= []).push(m.material); } b.key = key; b.m.material.map?.dispose(); b.m.material.map = b.m.material.emissiveMap = signTexture(t, o || f ? k.bg : '#8c1420', o || f ? k.fg : '#ffffff', 512, 54, 1); b.m.material.emissiveIntensity = .2; b.m.material.needsUpdate = true; }
  // پنجره‌ی اسم
  function ask(now, done) { shut(); const d = document.createElement('dialog'); d.className = 'win'; d.innerHTML = '<h2>Esm-e maghaze</h2><p>Hamin esm rooye tabloo-ye maghaze neveshte mishe.</p><form method="dialog" style="padding:4px 14px 14px;display:grid;gap:10px"><input maxlength="18" autocomplete="off" style="height:44px;border-radius:9px;background:#ffffff17;border:1px solid #ffffff2b;padding:0 12px;font-size:16px;color:#fff;user-select:text;-webkit-user-select:text"><button style="height:44px;border-radius:9px;background:var(--amber);color:var(--on);font-weight:800">Sabt</button></form>'; const i = d.querySelector('input'); i.value = now; i.placeholder = 'Mesal: Super Sepehr'; document.body.append(d); d.querySelector('form').onsubmit = e => { e.preventDefault(); const v = clean(i.value); if (!v) return i.focus(); d.close(); done(v); }; d.addEventListener('close', () => d.remove()); d.showModal(); }
  function open(p) {
    const o = tick(p), k = kind(p); if (!o) return visit(p); J().save(); const cap = CAP * o.lv, room = cap - o.st, back = () => open(p), full = Math.min(room, Math.floor(S().money / (k.buy * 1.15)));
    list({ title: o.n, text: `Jens ${fa(o.st)} az ${fa(cap)}, ta alan ${fa(o.sold)} ta forookhte shode. ${o.st ? 'Maghaze baze va dare miforooshe.' : 'Jens tamoom shode; ta jens nayari chizi foroosh nemire.'}`, num: 0, rows: [
      { c: ['Bardasht-e dakhl', tm(o.till)], t: ['a', 'g'], id: 'till', f: () => { const n = Math.floor(o.till); if (!n) return X.say('Dakhl khalie'); o.till = 0; S().money += n; J().save(); X.on('earn', n); log(`Dakhl-e ${o.n}: ${tm(n)}`, 'pay', 'Maghaze:'); X.blip(1); open(p); } },
      { c: ['Khodet jens biar (arzoon-tar)', `${fa(Math.min(TRIP, room))} ta, ${tm(Math.round(Math.min(TRIP, room) * k.buy * OFF))}`], id: 'trip', f: () => go(p, Math.min(TRIP, room)) },
      { c: ['Sefaresh-e telefoni, hamin alan', full > 0 ? `${fa(full)} ta, ${tm(Math.round(full * k.buy * 1.15))}` : room ? 'Poolet kafi nist' : 'Anbar pore'], id: 'order', f: () => { if (full < 1) return X.blip(0); if (J().spend(Math.round(full * k.buy * 1.15))) { o.st += full; J().save(); X.snd('open'); log(`${fa(full)} ta jens resid be ${o.n}.`, 'pay', 'Maghaze:'); open(p); } } },
      { c: ['Gheymat-e foroosh', PR[o.pr][0]], t: ['', 'a'], id: 'price', f: () => list({ title: 'Gheymat-e foroosh', text: 'Arzoon zood foroosh mire, geroon soodesh bishtare vali dir foroosh mire.', back, num: 0, cols: ['Gheymat', 'Har jens', 'Foroosh dar saat'], rows: PR.map((a, i) => ({ c: [a[0], tm(Math.round(k.buy * a[1])), fa(Math.round(k.rate * o.lv * a[2] * 60)) + ' ta'], t: [i === o.pr ? 'a' : '', 'g'], id: 'p' + i, f: () => { o.pr = i; J().save(); open(p); } })) }) },
      { c: ['Bozorg kardan-e maghaze', o.lv < 3 ? `Daraje ${fa(o.lv + 1)}: ${tm(UP[o.lv])}` : 'Bishtarin daraje'], id: 'up', f: () => { if (o.lv > 2) return X.say('Bozorgtar az in nemishe'); if (J().spend(UP[o.lv])) { o.lv++; J().save(); X.blip(1); log(`${o.n} bozorgtar shod: anbar ${fa(CAP * o.lv)} ta va foroosh ${fa(o.lv)} barabar.`, 'pay', 'Maghaze:'); open(p); } } },
      { c: ['Avaz kardan-e esm', o.n], id: 'name', f: () => ask(o.n, v => { o.n = v; J().save(); boardOf(p); open(p); }) }] });
  }
  // مغازه‌ی فروشی یا مغازه‌ی یک بازیکن دیگر
  function visit(p) {
    const k = kind(p), f = seller(p), q = f?.shops.find(a => a[0] === p.unit), buy = { c: [`In maghaze ro bekhar`, tm(k.cost)], t: ['a', S().money >= k.cost ? 'g' : 'r'], id: 'buy', f: () => { if (!J().spend(k.cost)) return; (S().shop ||= {})['u' + p.unit] = { n: k.n + ' ' + X.name().split(' ')[0], lv: 1, st: 40, pr: 1, till: 0, sold: 0, t: Date.now(), f: 0 }; J().save(); X.on('biz'); X.blip(1); log(`Mobarake! ${k.n} male to shod, ba ${fa(40)} ta jens-e avalie.`, 'pay', 'Maghaze:'); boardOf(p); ask(own(p).n, v => { own(p).n = v; J().save(); boardOf(p); open(p); }); } };
    list({ title: q ? q[1] : k.n + '-e foroushi', text: q ? `Sahebesh ${f.n}. Harchi bekhari poolesh be khodesh mirese.` : 'Bekharesh, esm rooye tabloo bezar, jens biar va gheymat bede. Hata vaghti bazi bastast ta 12 saat miforooshe.', num: 0, rows: [...(q ? k.goods.map(g => ({ c: [g[0], tm(g[1])], t: ['', 'g'], f: () => { const s = S(); if (s.money < g[1]) return err('Poolet kafi nist.'); if (!N().give(f, g[1])) return err('Alan vasl nist.'); s.money -= g[1]; s.food = Math.min(100, s.food + g[2]); s.drink = Math.min(100, s.drink + g[3]); s.energy = Math.min(100, s.energy + g[4]); J().save(); X.blip(1); X.say('Kharidi: ' + g[0]); } })) : []), buy] });
  }
  // ───── جنس آوردن: با هر ماشینی برو بندر، بار بزن، برگرد و خالی کن ─────
  function go(p, n) { if (n < 1) return X.say('Anbar pore'); if (J().job) return err('Aval kar-e feli ro tamoom kon.'); const c = Math.round(n * kind(p).buy * OFF); if (S().money < c) return err(`Poolet kafi nist. ${tm(c)} lazeme.`); shut(); trip = { p, n, c, s: 0, t: 0 }; J().setGps({ name: 'Anbar-e Bandar', x: W.job.port[0], z: W.job.port[1] }); log('Ba ye mashin boro Bandar, bar bezan va bargard. Jens onja kheyli arzoon-tare.', 'info', 'Maghaze:'); }
  const at = q => Math.hypot(q[0] - P.x, q[1] - P.z);
  function act() {
    if (!trip) return null; const c = P.car, still = c && !c.bike && Math.abs(c.vf) < 1.2; if (trip.s === 0 && still && at(W.job.port) < 14) return { t: 'Bar bezan', hot: 1, f: () => { if (!J().spend(trip.c)) return; trip.s = 1; trip.car = c; X.snd('open'); X.say('Bar zadi; bargard maghaze'); J().setGps({ name: own(trip.p)?.n || 'Maghaze', x: trip.p.x, z: trip.p.z + 12 }); } };
    if (trip.s === 1 && still && c === trip.car && Math.hypot(P.x - trip.p.x, P.z - trip.p.z) < 34) return { t: 'Khali kardan-e bar', hot: 1, f: () => { const o = tick(trip.p); if (!o) return void (trip = null); const n = Math.min(trip.n, CAP * o.lv - o.st); o.st += n; X.snd('close'); log(`${fa(n)} ta jens raft too ghafase-haye ${o.n}.`, 'pay', 'Maghaze:'); X.blip(1); trip = null; J().save(); } }; return null;
  }
  let t = 0, live = 0; return {
    open, act, send: () => { const s = S().shop, L = s ? Object.keys(s).filter(k => KINDS[k] && s[k].st > 0).map(k => [+k[1], s[k].n]) : []; return { sp: L.length ? L : null }; }, read(d, o) { o.shops = Array.isArray(d.sp) ? d.sp.slice(0, 3).filter(a => Array.isArray(a) && KINDS['u' + a[0]]).map(a => [a[0], clean(a[1]) || KINDS['u' + a[0]].n]) : null; },
    update(dt) { if ((t -= dt) > 0) return; t = 1; if (!live) { live = 1; } fix(); for (const p of UN) if (Math.hypot(p.x - P.x, p.z - P.z) < 240) boardOf(p); },
  };
}
