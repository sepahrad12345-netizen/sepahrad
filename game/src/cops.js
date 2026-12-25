// پلیس‌هایی که خودشان بازیکن‌اند: استخدام با امضای رئیس شهر، جریمه، دستبند، زندان و وثیقه، ۱۱۰.
// حکم هر پلیس را رئیس با کلید خودش امضا می‌کند و پلیس هم در هر ورود با کلید خودش؛ پس کسی نمی‌تواند خودش را پلیس جا بزند.
import { fa } from './util.js';
import { list, log, shut } from './ui.js';
import { isVip, BOSSKEY } from './account.js';
const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), EC = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' }, KK = 'neginshahr_copkey', RK = 'neginshahr_copout', get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ذخیره بسته است */ } };
const RANK = ['', 'Sarbaz', 'Afsar', 'Farmande'], COPLV = 10, NEAR = 4, FINE = [40e3, 100e3, 200e3, 500e3, 1e6], WHY = ['Ranandegi khatarnak', 'Dargiri va dava', 'Tirandazi', 'Serghat-e mashin', 'Bi ehterami be police', 'Serghat az maghaze'], int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return fa((s / 60 | 0) + ':' + String(s % 60).padStart(2, '0')); };
export function makeCops(X) {
  const { P, W } = X, N = () => X.net(), J = () => X.JB(), S = () => J().S, tm = n => J().toman(n), say = X.say, err = t => { log(t, 'err', 'Khata:'); X.blip(0); }, D = o => Math.hypot(o.x - P.x, o.z - P.z);
  let duty = false, sig = null, sigFor = '', lw = [], seq = Date.now() % 1e9 | 0, sos = null, car = null, app = null, paid = new Map(), bossPub = null, tick = 0; const ok = new Map(), seen = new Set(), sosSeen = new Set(), asked = new Set(), out = new Set(get(RK) || []);
  // ───── کلید و حکم ─────
  async function key() { let k = get(KK); if (!k) { const p = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); k = await crypto.subtle.exportKey('jwk', p.privateKey); k = { x: k.x, y: k.y, d: k.d }; put(KK, k); } return k; }
  const pubOf = k => k.x + '.' + k.y, imp = (k, u) => crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...k }, EC, false, [u]);
  const chain = async (tok, sg, peer) => { // حکم درست + امضای صاحبش روی همین نشست
    bossPub ||= imp(BOSSKEY, 'verify'); if (!await crypto.subtle.verify(SG, await bossPub, un(tok[1]), enc.encode(tok[0]))) return null; const c = JSON.parse(tok[0]), v = c.v; if (c.a !== 'cop' || !v || typeof v.k !== 'string' || !(v.x > Date.now()) || !int(v.r, 1, 3) || out.has(v.k)) return null; const [x, y] = v.k.split('.'); if (!await crypto.subtle.verify(SG, await imp({ x, y }, 'verify'), un(sg), enc.encode('neginshahr:' + peer))) return null; return { r: v.r, k: v.k };
  };
  const mine = () => { const c = S().cop; return c && c.x > Date.now() && !out.has(c.k) ? c : null; };
  function hired(e, c) { const v = c.v; if (!v || typeof v.k !== 'string' || !int(v.r, 1, 3)) return; key().then(k => { if (pubOf(k) !== v.k) return; S().cop = { t: e, k: v.k, r: v.r, x: v.x }; S().copask = 0; J().save(); app = null; X.card('Estekhdam Police', `${RANK[v.r]} shodi`); log('Hokm-e police boodanet emza shod. Boro Kalantari va shiftet ro shoroo kon.', 'pay', 'Kalantari:'); X.blip(1); }); }
  function fired(k) { if (typeof k !== 'string') return; out.add(k); put(RK, [...out].slice(-60)); ok.clear(); if (S().cop?.k === k) { if (duty) end(); S().cop = null; J().save(); log('Raees shahr hokm-e police boodanet ro batel kard.', 'err', 'Kalantari:'); } }
  // ───── فرستادن و گرفتن ─────
  const cuffed = () => (S().cuff || 0) > Date.now(), jailed = () => !!S().jail, wanted = () => (S().want || 0) > Date.now();
  const send = () => { if (!J()) return {}; const c = duty && mine(); return { co: c && sig && sigFor === N().me ? [c.t, sig] : null, ca: app ? [app.q, app.k] : null, lw: lw.length ? lw.map(a => a.slice(0, 4)) : null, cf: cuffed() ? 1 : null, ja: jailed() ? 1 : null, wa: wanted() ? 1 : null, so: sos ? [sos.q, sos.x, sos.z, sos.k] : null }; };
  function read(d, o) {
    const c = d.co, r = { cuff: !!d.cf, jail: !!d.ja, want: !!d.wa, lw: [], ask: null, so: null };
    if (Array.isArray(c) && Array.isArray(c[0]) && typeof c[0][0] === 'string' && c[0][0].length < 600 && typeof c[0][1] === 'string' && typeof c[1] === 'string') { const k = o.id + c[0][1] + c[1]; r.tok = c[0]; if (!ok.has(k)) { ok.set(k, null); if (ok.size > 200) ok.delete(ok.keys().next().value); chain(c[0], c[1], o.id).then(v => ok.set(k, v)).catch(() => {}); } o.cop = ok.get(k) || null; } else o.cop = null;
    if (o.cop && Array.isArray(d.lw)) for (const a of d.lw.slice(-3)) if (Array.isArray(a) && int(a[0], 1, 2e9) && typeof a[1] === 'string' && ['fine', 'cuff', 'free', 'jail', 'out'].includes(a[2])) r.lw.push([a[0], a[1], a[2], a[3]]);
    if (Array.isArray(d.ca) && int(d.ca[0], 1, 2e9) && typeof d.ca[1] === 'string' && d.ca[1].length < 100) r.ask = { q: d.ca[0], k: d.ca[1] };
    if (Array.isArray(d.so) && int(d.so[0], 1, 2e9) && [d.so[1], d.so[2]].every(v => typeof v === 'number' && Math.abs(v) < 4000)) r.so = { q: d.so[0], x: d.so[1], z: d.so[2], k: ['m', 'r'].includes(d.so[3]) ? d.so[3] : 'p' }; return r;
  }
  const order = (o, k, v) => { lw = [...lw, [++seq, o.id, k, v, performance.now()]].slice(-3); };
  // ───── دستور پلیس روی من ─────
  function obey(o, [q, to, k, v]) {
    if (to !== N().me || seen.has(o.id + q)) return; seen.add(o.id + q); if (D(o) > NEAR + 5 || isVip() || duty) return; const s = S();
    if (k === 'fine' && FINE.includes(v?.[0])) { const n = Math.min(v[0], s.money + s.bank), a = Math.min(n, s.money); s.money -= a; s.bank -= n - a; J().save(); X.card('Jarime shodi', tm(n)); log(`${o.n} ${tm(n)} jarimat kard. Dalil: ${WHY[v[1]] || WHY[0]}.`, 'err', 'Police:'); X.blip(0); }
    if (k === 'cuff' && !P.car && !P.ride) { s.cuff = Date.now() + 18e4; J().save(); X.snd('clank'); X.card('Dastband khordi', `${o.n} gereftet`); log('Ta vaghti dastband dari nemitooni bedoi, bepari ya savar beshi. Khodesh bad az 3 daghighe baz mishe.', 'info', 'Police:'); }
    if (k === 'free') { s.cuff = 0; J().save(); X.snd('clank'); say('Dastbandet baz shod'); }
    if (k === 'jail' && int(v?.[0], 1, 10)) lock(v[0], WHY[v[1]] || WHY[1], o.n); if (k === 'out' && s.jail) free('Police azadet kard.');
  }
  function lock(min, why, by) { const s = S(); if (J().job) J().end(); s.cuff = 0; s.want = 0; s.jail = { t: Date.now() + min * 6e4, m: min, w: why, c: Math.random() * (W.cells?.length || 1) | 0 }; J().save(); cellIn(); X.snd('gate'); X.card('Oftadi zendan', `${fa(min)} daghighe`); log(`${by} zendaniat kard. Dalil: ${why}. Ba vasighe zoodtar azad mishi.`, 'err', 'Police:'); }
  const cell = () => W.cells?.[S().jail?.c || 0] || W.cells?.[0], cellIn = () => { const c = cell(); if (c) X.warp(c[0], c[1]); };
  function free(t) { const s = S(); s.jail = null; J().save(); X.snd('gate'); const o = W.jailOut; if (o) X.warp(o[0], o[1]); X.card('Azad shodi', t); }
  const bail = () => Math.max(1, Math.ceil((S().jail.t - Date.now()) / 6e4)) * 200e3;
  // ───── شیفت ─────
  async function begin(back) {
    const c = mine(); if (!c) return apply(); if (wanted() || jailed()) return err('Alan khodet taht-e taghibi.'); if (J().job) return err('Aval kar-e feli ro tamoom kon.'); if (!N().online) return err('Baraye shift-e police bayad online bashi.'); shut();
    try { const k = await key(); sig = b64(await crypto.subtle.sign(SG, await imp(k, 'sign'), enc.encode('neginshahr:' + N().me))); sigFor = N().me; } catch { return err('Hokmet khoonde nashod. Ye bar az bazi boro biroon va dobare vared sho.'); }
    duty = true; X.uniform(X.skin().f ? 'pf1' : c.r > 1 ? 'pl3' : 'pl7'); X.card('Shift Police', RANK[c.r] + ' ' + X.name()); log('Kenar-e har bazikon dokme "Kar-e Police" miad. Mashin police ro az hamin miz begir.', 'info', 'Kalantari:');
  }
  function end() { duty = false; sig = null; if (car) { X.drop(car); car = null; } X.uniform(null); say('Shiftet tamoom shod'); }
  async function ride() { const p = W.job.patrol; shut(); if (car) X.drop(car); try { car = await X.spawn('samand', p[0], p[1], 0, '#e9e9e4'); car.mine = 1; car.job = 1; X.topper(car, 'police'); J().setGps({ name: 'Mashin Police', x: p[0], z: p[1] }); say('Mashin police jeloye Kalantarie'); } catch { err('Mashin naresid; dobare bezan.'); } }
  async function apply() {
    if (S().lv < COPLV) return err(`Estekhdam-e police az Lvl ${fa(COPLV)} baz mishe.`); if (!N().online) return err('Alan be bakhsh-e online vasl nisti.'); shut(); const k = await key(); app = { q: ++seq, k: pubOf(k) }; S().copask = 1; J().save(); const b = N().all().some(o => o.isBoss); log(b ? 'Darkhastet resid dast-e raees shahr.' : 'Darkhastet sabt shod. Raees ke biad tooye shahr mibinatesh.', 'info', 'Kalantari:');
  }
  function menu() {
    const c = mine(), L = N().all().filter(o => o.cop); if (!c) return list({ title: 'Estekhdam Police', text: `Police-haye shahr khod-e bazikon-ha hastan va raees shahr taeedeshoon mikone. Az Lvl ${fa(COPLV)}.`, num: 0, rows: [{ c: [app || S().copask ? 'Darkhastet montazer-e taeed-e raeese' : 'Darkhast-e Estekhdam'], t: ['a'], dim: !!app, id: 'capply', f: apply }, { c: ['Gasht Police (shoghl-e sade)', 'Hamin miz'], f: () => { shut(); J().open({ svc: 'job:patrol', name: 'Gasht Police' }); } }, ...bailRow()] });
    list({ title: 'Kalantari, ' + RANK[c.r], text: L.length ? `Alan ${fa(L.length)} police-e dige sar-e shifte.` : 'Alan police-e digei sar-e shift nist.', num: 0, rows: [duty ? { c: ['Payan Shift'], t: ['r'], id: 'cend', f: () => { shut(); end(); } } : { c: ['Shoroo Shift'], t: ['g'], id: 'cduty', f: () => begin() }, ...(duty ? [{ c: ['Mashin police begir'], t: ['a'], id: 'ccar', f: ride }, ...wantedList()] : []), { c: ['Gasht Police (shoghl-e sade)'], f: () => { shut(); J().open({ svc: 'job:patrol', name: 'Gasht Police' }); } }] });
  }
  const bailRow = () => [], wantedList = () => N().all().filter(o => o.law?.want).map(o => ({ c: [o.n + ', taht-e taghib', fa(Math.round(D(o))) + ' m'], t: ['r'], f: () => { shut(); J().setGps({ name: o.n, x: o.x, z: o.z }); } }));
  // ───── کار پلیسی روی یک بازیکن ─────
  const near = o => D(o) <= NEAR && !P.car, late = o => { const t = performance.now() - (paid.get(o.id) || -1e9); return t < 45000; };
  function on(o) {
    const L = o.law || {}, chk = f => () => { shut(); if (!near(o)) return err(`Bayad kenar-e ${o.n} bashi.`); f(); }, why = (t, f) => list({ title: t, text: 'Dalil ro entekhab kon.', num: 0, back: () => on(o), rows: WHY.map((w, i) => ({ c: [w], id: 'w' + i, f: chk(() => f(i)) })) });
    list({ title: o.n, text: `Lvl ${fa(o.lv)}${L.want ? ', taht-e taghib' : ''}${L.cuff ? ', dastband dare' : ''}${L.jail ? ', zendanie' : ''}`, num: 0, rows: [{ c: ['Jarime'], t: ['a'], id: 'pfine', dim: late(o), f: () => late(o) ? err('Hamin alan jarimash kardi. Kami sabr kon.') : list({ title: 'Jarime ' + o.n, num: 0, back: () => on(o), rows: FINE.map(n => ({ c: [tm(n)], id: 'f' + n, f: () => why(tm(n), i => { order(o, 'fine', [n, i]); paid.set(o.id, performance.now()); X.act('give'); X.rp(`* ${X.name()} ${o.n} ro ${tm(n)} jarime kard.`); J().reward(Math.min(40e3, n * .1), 14); }) })) }) },
      L.cuff ? { c: ['Baz kardan-e dastband'], id: 'puncuff', f: chk(() => { order(o, 'free'); X.act('give'); }) } : { c: ['Dastband zadan', o.car && !o.car.q || o.ride ? 'Bayad piade bashe' : ''], id: 'pcuff', dim: !!(o.car && !o.car.q || o.ride), f: chk(() => { order(o, 'cuff'); X.act('give'); X.rp(`* ${X.name()} be ${o.n} dastband zad.`); }) },
      L.jail ? { c: ['Azad kardan az zendan'], id: 'pout', f: () => { shut(); order(o, 'out'); } } : { c: ['Bordan be zendan', L.cuff ? '' : 'Aval dastband bezan'], t: ['r'], dim: !L.cuff, id: 'pjail', f: () => L.cuff ? list({ title: 'Zendan ' + o.n, num: 0, back: () => on(o), rows: [2, 3, 5, 10].map(m => ({ c: [fa(m) + ' daghighe'], id: 'm' + m, f: () => why(fa(m) + ' daghighe', i => { order(o, 'jail', [m, i]); X.rp(`* ${X.name()} ${o.n} ro be zendan bord.`); J().reward(60e3, 25); }) })) }) : err('Aval bayad dastband bezani.') }] });
  }
  const act = () => { if (jailed()) return { t: `Vasighe, ${tm(bail())}`, f: () => list({ title: 'Azadi ba vasighe', text: `Dalil-e zendan: ${S().jail.w}. ${mmss(S().jail.t - Date.now())} moonde.`, num: 0, rows: [{ c: ['Pardakht-e vasighe', tm(bail())], t: ['', 'g'], id: 'bail', f: () => { const n = bail(), s = S(); if (s.money + s.bank < n) return err('Pool naghd va hesabet ba ham kafi nist.'); const a = Math.min(n, s.money); s.money -= a; s.bank -= n - a; shut(); free('Ba vasighe'); } }] }) }; if (!duty || P.car) return null; const o = N().all().filter(o => !o.cop && D(o) <= NEAR - .6).sort((a, b) => D(a) - D(b))[0]; return o ? { t: 'Kar-e Police: ' + o.n, f: () => on(o) } : null; };
  // ───── استخدام از طرف رئیس ─────
  const hire = (o, r) => key().then(() => X.order('cop', o.id, { k: o.law.ask.k, r, x: Date.now() + 90 * 864e5 })).then(v => v && log(`${o.n} ${RANK[r]} police shod.`, 'info', 'Raees Shahr:'));
  function rows(o) { const R = []; if (duty && !o.cop) R.push({ c: ['Kar-e Police', near(o) ? '' : 'Bayad nazdikesh bashi'], t: ['a'], id: 'copon', f: () => on(o) }); if (isVip()) { if (o.law?.ask && !o.cop) for (const r of [1, 2, 3]) R.push({ c: ['Estekhdam police, ' + RANK[r]], t: ['g'], id: 'hire' + r, f: () => { shut(); hire(o, r); } }); if (o.cop) R.push({ c: ['Batel kardan-e hokm-e police'], t: ['r'], id: 'fire', f: () => { shut(); const k = o.cop.k; X.order('uncop', '*', k).then(v => { if (v) { fired(k); log(`Hokm-e police ${o.n} batel shod.`, 'info', 'Raees Shahr:'); } }); } }); } return R; }
  const help = k => { if (!N().online) return err('Alan be bakhsh-e online vasl nisti.'); sos = { q: ++seq, x: Math.round(P.x), z: Math.round(P.z), k, at: performance.now() }; if (k === 'r') return; const n = N().all().filter(o => o.cop).length; log(k === 'm' ? 'Komak khasti. Har emdadgari tooye shahr bashe mibine.' : n ? `Gozareshet be ${fa(n)} police resid.` : 'Alan police-i sar-e shift nist. Gozareshet ta 1 daghighe mimoone.', 'info', k === 'm' ? 'Orzhans:' : 'Police 110:'); };
  function update(dt) {
    if ((tick -= dt) > 0 || !J()) return; tick = .25; const s = S(), t = performance.now(); lw = lw.filter(a => t - a[4] < 12000); if (sos && t - sos.at > 60000) sos = null; if (!app && s.copask && !mine() && N().online) key().then(k => { app ||= { q: ++seq, k: pubOf(k) }; }); if (mine()) app = null;
    if (duty && (!mine() || sigFor !== N().me && N().online)) { if (!mine()) end(); else begin(); } if (car && !X.has(car)) car = null;
    if (s.jail) { if (Date.now() >= s.jail.t) free('Modat-e zendanet tamoom shod'); else { const c = cell(); if (c && Math.hypot(P.x - c[0], P.z - c[1]) > 2.3) cellIn(); } }
    for (const o of N().all()) { for (const a of o.law?.lw || []) obey(o, a); const so = o.law?.so; if (so && !sosSeen.has(o.id + so.q)) { sosSeen.add(o.id + so.q); if (so.k !== 'm' ? duty : J().job?.id === 'ambulance' || X.town().doc) { X.blip(1); log(so.k === 'r' ? `Serghat tooye ${W.district(so.x, so.z)}! Boro onja.` : `${o.n} komak khast; ${W.district(so.x, so.z)}.`, 'ad', so.k !== 'm' ? '110:' : 'Orzhans:'); if (!J().goal()) J().setGps({ name: so.k === 'r' ? 'Mahal-e serghat' : o.n, x: so.x, z: so.z }); } } if (isVip() && o.law?.ask && !asked.has(o.id + o.law.ask.k)) { asked.add(o.id + o.law.ask.k); X.blip(1); log(`${o.n} mikhad police beshe. Esmesh ro tooye "Bazikon-ha" bezan va estekhdamesh kon.`, 'ad', 'Kalantari:'); } }
    if (seen.size > 400) seen.clear();
  }
  const task = () => S().jail ? ['Zendan', `${S().jail.w}, ${mmss(S().jail.t - Date.now())} moonde`, ''] : cuffed() ? ['Dastband', `${mmss(S().cuff - Date.now())} ta baz shodan`, ''] : null;
  return { lock, send, read, update, act, rows, menu, task, help, hired, fired, jailed, cuffed, wanted, begin, end, get duty() { return duty; }, want: min => { if (duty || isVip()) return; const was = wanted(); S().want = Math.max(S().want || 0, Date.now() + min * 6e4); J().save(); if (!was) log('Taht-e taghibi. Police-ha jat ro rooye naghshe mibinan.', 'err', 'Police:'); }, sosList: () => duty ? N().all().filter(o => o.law?.so && o.law.so.k !== 'm').map(o => o.law.so) : [], pin: o => o.cop ? '#3f7bff' : duty && o.law?.want ? '#ff3b47' : null };
}
