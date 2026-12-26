// کارهای چندنفره: تاکسی بین بازیکن‌ها و مسابقه‌ی گروهی. هر کس فقط حال خودش را می‌فرستد؛ چیزی که از بقیه می‌رسد نامطمئن است و اینجا تمیز می‌شود.
// تا کار تمام نشده پول کرایه یا شرط در S.hold می‌ماند؛ اگر بازی وسط کار بسته شود، دفعه‌ی بعد به صاحبش برمی‌گردد.
import { fa } from './util.js';
import { $, list, log, shut } from './ui.js';
const D = (a, b, c, d) => Math.hypot(a - c, b - d), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b ? v : null, num = v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 4000 ? v : null, id = v => typeof v === 'string' && v ? v.slice(0, 64) : null;
const m2 = d => fa(d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m'), BETS = [0, 50e3, 100e3, 250e3, 500e3, 1e6], MAXR = 8, GRACE = 60;
export function makeMeet(X) {
  const { P, W } = X, N = () => X.net(), J = () => X.JB(), S = () => J().S, tm = n => J().toman(n), say = X.say, err = t => { log(t, 'err', 'Khata:'); X.blip(0); };
  let seq = Date.now() % 1e9 | 0, tx = null, td = null, duty = false, rc = null, rj = null, rw = null, G = null, clock = 0; // tx درخواست من، td سفری که راننده‌اش منم، rc مسابقه‌ای که ساختم، rj عضویت من، rw نتیجه‌ای که من اعلام کردم
  const peer = i => N().all().find(o => o.id === i), me = () => N().me, ok = () => N().online || (err('Alan be bakhsh-e online vasl nisti.'), false);
  const hold = n => { const s = S(); if (s.money < n) { err(`Poolet kafi nist. ${tm(n)} lazeme.`); return false; } s.money -= n; s.hold = n; J().save(); return true; };
  const free = () => { const s = S(), n = s.hold || 0; s.hold = 0; s.money += n; J().save(); return n; };
  const payTo = (o, n) => { const s = S(); n = Math.min(n, s.hold || 0); if (!n || !o || !N().give(o, n)) { free(); return 0; } const back = s.hold - n; s.hold = 0; s.money += back; J().save(); return n; };
  // ───── خواندن حرف بقیه ─────
  function read(d) {
    const t = d.tx, a = d.td, r = d.rc, j = d.rj, w = d.rw, o = {};
    if (t && typeof t === 'object' && int(t.q, 1, 2e9) && num(t.x) !== null && num(t.z) !== null && int(t.f, 1, 5e6)) o.tx = { q: t.q, x: t.x, z: t.z, f: t.f, n: String(t.n || '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 40), d: id(t.d), b: t.b ? 1 : 0 };
    if (a && typeof a === 'object') o.td = { of: id(a.of), q: int(a.q, 1, 2e9) };
    if (r && typeof r === 'object' && int(r.q, 1, 2e9) && W.tracks.some(k => k.id === r.k) && BETS.includes(r.b)) o.rc = { q: r.q, k: r.k, b: r.b, go: Array.isArray(r.go) ? r.go.slice(0, MAXR).map(id).filter(Boolean) : null };
    if (j && typeof j === 'object' && id(j.of) && int(j.q, 1, 2e9)) o.rj = { of: id(j.of), q: j.q, i: int(j.i, 0, 99) ?? 0, t: typeof j.t === 'number' && j.t > 1 && j.t < 9999 ? j.t : null, x: j.x ? 1 : 0 };
    if (w && typeof w === 'object' && int(w.q, 1, 2e9) && Array.isArray(w.r)) o.rw = { of: id(w.of), q: w.q, w: id(w.w), r: w.r.slice(0, MAXR).filter(e => Array.isArray(e) && id(e[0])).map(e => [id(e[0]), typeof e[1] === 'number' && e[1] > 0 && e[1] < 9999 ? e[1] : null]) };
    return o;
  }
  const send = () => ({ tx, td: td ? { of: td.of, q: td.q } : duty ? {} : null, rc, rj, rw });
  // ───── جاها ─────
  function road(x, z) { let b = [x, z], d = 1e9; for (const n of W.cityNodes) for (const [e] of n.e) { const m = W.nodes[e]; if (!m || m.trail || m.id < n.id) continue; const vx = m.x - n.x, vz = m.z - n.z, l = vx * vx + vz * vz || 1, k = Math.min(1, Math.max(0, ((x - n.x) * vx + (z - n.z) * vz) / l)), px = n.x + vx * k, pz = n.z + vz * k, q = D(x, z, px, pz); if (q < d) { d = q; b = [Math.round(px), Math.round(pz)]; } } return b; }
  const len = (x, z, tx, tz) => { let s = 0, a = [x, z]; for (const p of [...W.route(x, z, tx, tz), [tx, tz]]) { s += D(...a, ...p); a = p; } return Math.min(s, D(x, z, tx, tz) * 2.2); }, fare = l => Math.min(900e3, Math.round((30e3 + l * 130) / 5e3) * 5e3);
  // ───── تاکسی: مسافر ─────
  const drivers = () => N().all().filter(o => o.meet?.td && !o.meet.td.of), calls = () => N().all().filter(o => o.meet?.tx && !o.meet.tx.d).sort((a, b) => a.d - b.d);
  const busy = () => rj ? 'Aval mosabeghat ro tamoom kon.' : tx ? 'Ye darkhast-e taxi baz dari.' : td ? 'Alan sar-e ye safari.' : null;
  function call(p) {
    if (!ok()) return; const b = busy(); if (b) return err(b); if (P.car || P.ride) return err('Baraye taxi gereftan bayad piade bashi.'); if (J().job) return err('Aval kar-e feli ro tamoom kon.');
    const [x, z] = road(p.x, p.z), l = len(P.x, P.z, x, z); if (l < 120) return err('Maghsad hamin nazdiki-hast; piade boro.'); const f = fare(l);
    list({ title: 'Taxi ta ' + p.name, text: `Masir ${m2(l)}, keraye ${tm(f)}. Pool ro vaghti residi ranande migire; age kasi naiad barmigarde.`, num: 0, back: taxi, rows: [{ c: ['Taxi khabar kon', tm(f)], t: ['g', 'g'], id: 'callgo', f: () => { shut(); if (busy() || !hold(f)) return; tx = { q: ++seq, x, z, n: p.name, f, d: null, b: 0 }; G = { at: clock, l, who: null }; const n = drivers().length; log(n ? `Darkhastet raft baraye ${fa(n)} ranande.` : 'Alan ranande amadei nist, vali darkhastet ro hame mibinan.', 'info', 'Taxi:'); } }] });
  }
  const dests = () => list({ title: 'Koja miri?', back: taxi, rows: [...(J().goal() ? [{ c: ['Hamoon jaei ke rooye naghshe zadam', J().goal().name || ''], t: ['a'], f: () => { const g = J().goal(); g && call({ name: g.name || 'Noghte rooye naghshe', x: g.x, z: g.z }); } }] : []), ...['hall', 'dealer', 'bank', 'food', 'clothes', 'heal', 'race', 'house', 'job:factory', 'job:fish', 'job:farm', 'job:mine'].map(k => J().pois.filter(p => p.svc === (k === 'hall' ? 'jobs' : k)).sort((a, b) => D(a.x, a.z, P.x, P.z) - D(b.x, b.z, P.x, P.z))[0]).filter(Boolean).map(p => ({ c: [p.svc === 'jobs' ? 'Shahrdari Iran 021' : p.name, m2(D(p.x, p.z, P.x, P.z))], id: p.id, f: () => call(p.svc === 'jobs' ? { ...p, name: 'Shahrdari Iran 021' } : p) }))] });
  const cancelTx = (why, bad) => { if (!tx) return; const n = free(); tx = G = null; if (why) { say(why); log(`${why}${n ? ` ${tm(n)} bargasht be hesabet.` : ''}`, bad ? 'err' : 'info', 'Taxi:'); } };
  function rider(dt) {
    if (!tx) return; const o = tx.d && peer(tx.d);
    if (!tx.d) { if (P.car) return cancelTx('Savar-e mashin shodi; darkhast-e taxi laghv shod.'); const L = N().all().filter(o => o.meet?.td?.of === me() && o.meet.td.q === tx.q).sort((a, b) => a.d - b.d)[0]; if (L) { tx = { ...tx, d: L.id }; X.blip(1); say(`${L.n} dare miad donbalet`); log(`${L.n} darkhastet ro ghabool kard va dare miad.`, 'pay', 'Taxi:'); } else if (clock - G.at > 240) cancelTx('Ranandei peyda nashod.', 1); return; }
    const on = o && o.meet?.td?.of === me() && o.meet.td.q === tx.q;
    if (!tx.b) { if (P.car) return cancelTx('Savar-e mashin shodi; darkhast-e taxi laghv shod.'); if (!on) { G.miss = (G.miss || 0) + dt; if (G.miss > 2.5) { tx = { ...tx, d: null }; G.miss = 0; G.at = clock; say('Ranande naioomad'); log('Ranande safar ro laghv kard. Darkhastet dobare baze.', 'err', 'Taxi:'); } return; } G.miss = 0; if (P.ride?.of === tx.d) { tx = { ...tx, b: 1 }; G.l = Math.max(60, len(P.x, P.z, tx.x, tx.z)); log(`Maghsad: ${tx.n}. Keraye vaghti residi pardakht mishe.`, 'info', 'Taxi:'); } return; }
    const left = D(P.x, P.z, tx.x, tx.z), h = N().host(tx.d); G.done = Math.max(G.done || 0, 1 - len(P.x, P.z, tx.x, tx.z) / G.l);
    if (P.ride?.of === tx.d) { if (!on) return cancelTx('Ranande safar ro tamoom kard.'); if (left < 22 && Math.abs(h?.k?.vf || 0) < 2.5) { const f = tx.f, n = o.n, q = payTo(o, f); tx = G = null; X.off(); say('Residi'); log(q ? `Residi. ${tm(f)} Keraye be ${n} dadi.` : 'Residi.', 'pay', 'Taxi:'); X.on('taxi'); } return; }
    // وسط راه جدا شدیم: اگر خود مسافر پیاده شد سهم راه رفته را می‌دهد، وگرنه همه برمی‌گردد
    if (on && h?.on && !h.kicked) { const f = Math.max(5e3, Math.round(tx.f * Math.min(1, Math.max(.2, G.done)) / 5e3) * 5e3), n = o.n, q = payTo(o, Math.min(f, tx.f)); tx = G = null; log(q ? `Vasat-e rah piade shodi; ${tm(q)} be ${n} dadi.` : 'Vasat-e rah piade shodi.', 'info', 'Taxi:'); } else cancelTx('Safar nime kare moond.', 1);
  }
  // ───── تاکسی: راننده ─────
  const canDrive = () => !P.car || P.car.bike ? 'Baraye mosafer keshi bayad posht-e farmoon-e mashin bashi.' : J().job && J().job.id !== 'taxi' ? 'Aval kar-e feli ro tamoom kon.' : null;
  function accept(o) { if (!ok()) return; const b = busy() || canDrive(); if (b) return err(b); const t = o.meet?.tx; if (!t || t.d) return err('In mosafer ro yeki dige bardasht.'); shut(); duty = true; td = { of: o.id, q: t.q, t, at: clock, n: o.n, was: 0 }; X.blip(1); say(`Boro donbal-e ${o.n}`); }
  const dropTd = (t, bad) => { td = null; if (t) { say(t); log(t, bad ? 'err' : 'info', 'Taxi:'); } };
  function driver(dt) {
    if (duty && !td && canDrive()) { duty = false; log('Az mashin piade shodi; dige mosafer-e jadid nemigiri.', 'info', 'Taxi:'); }
    if (!td) return; const o = peer(td.of), t = o?.meet?.tx, same = t && t.q === td.q;
    if (!o) { td.miss = (td.miss || 0) + dt; if (td.miss > 3) dropTd(`${td.n} az shahr raft.`, 1); return; } td.miss = 0;
    if (!P.car) { td.foot = (td.foot || 0) + dt; if (td.foot > 25 || td.b) return dropTd('Piade shodi va safar laghv shod.', 1); } else td.foot = 0;
    if (same) { td.t = t; if (t.d === me()) td.was = 1; else if (t.d) return dropTd('Ranande digei zoodtar ghaboolesh kard.'); else if (td.was || clock - td.at > 8) return dropTd('Mosafer javab nadad.'); if (t.b && !td.b) { td.b = 1; X.blip(1); say('Maghsad: ' + t.n); } if (t.b) td.near = D(o.x, o.z, t.x, t.z) < 40; return; }
    if (td.b && td.near) { td = null; J().reward(20e3, 30); say('Mosafer resid'); X.on('steps'); } else dropTd(td.b ? 'Mosafer vasat-e rah piade shod.' : 'Mosafer darkhastesh ro laghv kard.');
  }
  function toggle() { if (duty) { if (td) return err('Aval safar-e feli ro tamoom kon.'); duty = false; shut(); return log('Dige mosafer nemigiri.', 'info', 'Taxi:'); } if (!ok()) return; const b = busy() || canDrive(); if (b) return err(b); duty = true; shut(); say('Amade mosafer'); log('Amade mosaferi. Darkhast ke biad, dokme ghaboolesh vasat-e safhe miad.', 'info', 'Taxi:'); }
  function taxi() {
    if (!J()) return; const L = calls(), n = drivers().length; if (tx) return list({ title: 'Taxi Man', text: `Maghsad: ${tx.n}, keraye ${tm(tx.f)}`, num: 0, rows: tx.b ? [{ c: ['Edame masir'], f: shut }] : [{ c: ['Laghv-e darkhast'], t: ['r'], id: 'txoff', f: () => { shut(); cancelTx('Darkhast-e taxi laghv shod.'); } }] });
    if (td) return list({ title: 'Mosafer: ' + td.n, text: `Maghsad: ${td.t.n}, keraye ${tm(td.t.f)}`, num: 0, rows: [{ c: ['Edame masir'], f: shut }, { c: ['Laghv-e safar'], t: ['r'], f: () => { shut(); const o = peer(td.of); if (td.b && o) N().kick(o); dropTd('Safar ro laghv kardi.'); } }] });
    list({ title: 'Taxi', text: 'Ranande-ha bazikon-haye vaghei-e shahran.' + (N().online ? n ? ` Alan ${fa(n)} ranande amadast.` : ' Alan kasi amade mosafer keshi nist.' : ' Alan be bakhsh-e online vasl nisti.'), rows: [{ c: ['Taxi mikham', 'Entekhab-e maghsad'], t: ['a'], id: 'txcall', f: dests }, { c: [duty ? 'Dige mosafer nemigiram' : 'Khodam mosafer keshi mikonam', duty ? 'Alan amadei' : 'Ba mashinet'], id: 'txduty', f: toggle }, ...L.map(o => ({ c: [`Mosafer: ${o.n}, ta ${o.meet.tx.n}`, `${m2(o.d)}, ${tm(o.meet.tx.f)}`], t: ['', 'g'], f: () => accept(o) }))] });
  }
  // ───── مسابقه‌ی گروهی ─────
  const track = k => W.tracks.find(t => t.id === k), start = k => W.pois[k.id], games = () => [...(rc && !rc.go ? [{ o: null, r: rc }] : []), ...N().all().filter(o => o.meet?.rc && !o.meet.rc.go).map(o => ({ o, r: o.meet.rc }))];
  const joined = (of, q) => { const L = N().all().filter(o => o.meet?.rj?.of === of && o.meet.rj.q === q).map(o => o.id); if (rj?.of === of && rj.q === q) L.push(me()); return L.sort(); };
  const nameOf = i => i === me() ? X.name() : peer(i)?.n || 'Bazikon';
  const canRace = k => busy() || (J().job ? 'Aval kar-e feli ro tamoom kon.' : !P.car || P.car.bike ? 'Baraye mosabeghe bayad posht-e farmoon-e mashin bashi.' : X.life().race ? 'Alan vasat-e ye mosabeghei.' : D(P.x, P.z, start(k).x, start(k).z) > 60 ? 'Bayad sar-e khat-e shoroo bashi.' : null);
  const atStart = k => { const p = start(k); return D(P.x, P.z, p.x, p.z) < 60; };
  const make = k => list({ title: 'Mosabeghe Goroohi / ' + k.name, text: 'Shart ro entekhab kon. Har ki mibaze hamin mablagh ro be barande mide.', back: () => races(), rows: BETS.map(b => ({ c: [b ? tm(b) : 'Bedoone shart'], t: [b ? 'g' : ''], id: 'bet' + b, dim: b > S().money, f: () => { if (!ok()) return; const e = canRace(k); if (e) return err(e); if (b && !hold(b)) return; shut(); const q = ++seq; duty = false; rw = null; rc = { q, k: k.id, b, go: null }; rj = { of: me(), q, i: 0, t: null, x: 0 }; G = { k, b, host: 1, at: clock }; say('Mosabeghe sakhte shod'); log('Sabr kon baghie bian sar-e khat-e shoroo, bad dokme shoroo ro bezan.', 'info', 'Mosabeghe:'); } })) });
  function join(o) { if (!ok()) return; const r = o.meet?.rc; if (!r || r.go) return err('In mosabeghe shoroo shode ya dige nist.'); const k = track(r.k); if (!atStart(k)) { shut(); X.rp().go(start(k)); return; } const e = canRace(k); if (e) return err(e); if (joined(o.id, r.q).length >= MAXR) return err('In mosabeghe pore.'); if (r.b && !hold(r.b)) return; shut(); duty = false; rw = null; rj = { of: o.id, q: r.q, i: 0, t: null, x: 0 }; G = { k, b: r.b, at: clock }; X.blip(1); say(`Montazer-e shoroo ${o.n}`); }
  const leave = (t, bad) => { const n = free(); rj = rc = G = null; if (t) { say(t); log(`${t}${n ? ` ${tm(n)} bargasht be hesabet.` : ''}`, bad ? 'err' : 'info', 'Mosabeghe:'); } };
  function races(k0) {
    if (!J()) return; if (rj && !G.run) { const L = joined(rj.of, rj.q); return list({ title: 'Mosabeghe Goroohi / ' + G.k.name, text: `${G.b ? 'Shart ' + tm(G.b) : 'Bedoone shart'}. Montazer-e shoroo.`, rows: [...L.map(i => ({ c: [nameOf(i), i === rj.of ? 'Sazande' : 'Amade'] })), ...(G.host ? [{ c: ['Shoroo Mosabeghe', L.length < 2 ? 'Hadaghal 2 nafar' : ''], t: ['g'], id: 'rgo', dim: L.length < 2, f: launch }] : []), { c: ['Enseraf'], t: ['r'], id: 'roff', f: () => { shut(); leave('Az mosabeghe oomadi biroon.'); } }] }); }
    if (rj) return list({ title: 'Mosabeghe Goroohi', num: 0, rows: [{ c: ['Edame Mosabeghe'], f: shut }, { c: ['Enseraf'], t: ['r'], f: () => { shut(); X.life().quit(); } }] });
    const L = games(), T = k0 ? [k0] : W.tracks; list({ title: 'Mosabeghe ba bazikon-ha', text: L.length ? 'Vared-e yeki az in-ha sho ya mosabeghe khodet ro besaz.' : 'Alan mosabeghe bazi nist. Boro sar-e khat-e shoroo-e yeki az masir-ha va khodet besaz.', rows: [...L.map(({ o, r }) => { const k = track(r.k), p = start(k); return { c: [`Mosabeghe ${o.n}, ${k.name}`, `${r.b ? tm(r.b) : 'Bedoone shart'}, ${m2(D(P.x, P.z, p.x, p.z))}`], t: ['a', 'g'], f: () => join(o) }; }), ...T.map(k => ({ c: ['Sakhtan-e mosabeghe: ' + k.name, atStart(k) ? 'Haminja' : m2(D(P.x, P.z, start(k).x, start(k).z))], id: 'mk' + k.id, f: () => { if (atStart(k)) return make(k); X.rp().go(start(k)); } }))] });
  }
  function launch() { if (!rc || rc.go) return; const L = joined(me(), rc.q); if (L.length < 2) return err('Hadaghal ye nafar-e dige bayad vared-e mosabeghe beshe.'); shut(); rc = { ...rc, go: L.slice(0, MAXR) }; }
  function begin(L) { // خط شروع: دو ستون، پشت سر هم
    G.run = L; G.gone = {}; const c = P.car, k = G.k; if (!c || c.bike) { rj = { ...rj, x: 1 }; G.out = 1; return; } const p = start(k), m = k.c[0], l = D(p.x, p.z, ...m) || 1, dx = (m[0] - p.x) / l, dz = (m[1] - p.z) / l, /* جهت از خود خط شروع؛ در رالی، دروازه‌ی آخر ته جاده است */ j = L.indexOf(me()), b = (j >> 1) * 7.5, s = j % 2 ? 6.4 : 0;
    c.vx = c.vz = c.vf = 0; c.place(p.x - dx * b + dz * s, p.z - dz * b - dx * s, Math.atan2(dx, dz), W); P.x = c.x; P.z = c.z; X.face(c.h); X.life().startRace(k, { gate: i => { if (rj) rj = { ...rj, i }; }, done: t => { if (!rj) return; rj = { ...rj, t: Math.round(t * 100) / 100, i: k.c.length }; say('Residi; sabr kon baghie ham beresan'); }, quit: () => { if (rj && !rj.t) { rj = { ...rj, x: 1 }; G.out = 1; } } });
  }
  const prog = (i, r, x, z) => r.t ? 1e6 - r.t : r.x ? -1 : (() => { const c = G.k.c, a = c[(r.i + c.length - 1) % c.length], b = c[r.i] || c[0]; return r.i + 1 - Math.min(1, D(x, z, ...b) / (D(...a, ...b) || 1)); })();
  const state = i => { if (i === me()) return rj; const o = peer(i), r = o?.meet?.rj; if (r && r.of === rj.of && r.q === rj.q) { G.gone[i] = 0; return (G.last ||= {})[i] = r; } G.gone[i] ||= clock; const l = G.last?.[i]; return l?.t ? l : clock - G.gone[i] > 4 ? { i: 0, t: null, x: 1 } : l || { i: 0, t: null, x: 0 }; };
  const rank = () => { const v = G.run.map(i => { const o = peer(i); return [i, prog(i, state(i), i === me() ? P.x : o?.x ?? 0, i === me() ? P.z : o?.z ?? 0)]; }).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); return v.findIndex(e => e[0] === me()) + 1; };
  const judge = () => G.run.includes(rj.of) && (rj.of === me() || peer(rj.of)) ? rj.of : G.run.filter(i => i === me() || peer(i)).sort()[0];
  function racing() {
    if (!rj) return; const hostO = rj.of === me() ? null : peer(rj.of), r = rj.of === me() ? rc : hostO?.meet?.rc;
    if (!G.run) {
      if (!P.car || P.car.bike || !atStart(G.k)) return leave('Az khat-e shoroo door shodi; mosabeghe barat laghv shod.', 1); if (r?.q === rj.q) G.miss = 0; else { G.miss = (G.miss || 0) + .1; if (G.miss > 3) return leave('Sazande mosabeghe ro laghv kard.', 1); return; }
      if (r.go) { if (r.go.includes(me())) begin(r.go); else leave('Bedoone to shoroo shod.', 1); } else if (G.host && clock - G.at > 600) leave('Kasi naioomad; mosabeghe laghv shod.'); return;
    }
    const J0 = judge(); if (J0 === me() && !rw) { const L = G.run.map(i => [i, state(i)]), f = L.filter(e => e[1].t), open = L.filter(e => !e[1].t && !e[1].x); if (f.length && !G.first) G.first = clock; if (!open.length || G.first && clock - G.first > GRACE) { const R = [...f.sort((a, b) => a[1].t - b[1].t || (a[0] < b[0] ? -1 : 1)), ...L.filter(e => !e[1].t)]; rw = { of: rj.of, q: rj.q, w: f[0]?.[0] || null, r: R.map(e => [e[0], e[1].t]) }; G.pub = clock; } }
    const w = J0 === me() ? rw : peer(J0)?.meet?.rw; if (w && w.q === rj.q && w.of === rj.of) settle(w);
  }
  function settle(w) {
    const n = G.run.length, b = G.b, k = G.k, win = w.w === me(), o = w.w && !win && G.run.includes(w.w) ? peer(w.w) : null, pos = w.r.findIndex(e => e[0] === me()) + 1; if (X.life().race) X.life().quit(1); let paid = 0; if (!win && o && b) paid = payTo(o, b); else free();
    const L = w.r.map(([i, t], j) => ({ c: [nameOf(i), t ? X.life().clock(t) : 'Naresid'], t: [j ? '' : 'a', t ? 'g' : 'r'] })); rj = rc = G = null; if (rw) { const q = rw.q; setTimeout(() => { if (rw?.q === q) rw = null; }, 15000); }
    if (win) { J().reward(20e3 * (n - 1), 60); X.card('Barande shodi', b ? `Shart-e baghie baraye toe: ${tm(b * (n - 1))}` : k.name); } else { X.blip(0); X.card(w.w ? `nafar ${fa(pos || n)} shodi` : 'Mosabeghe bi barande moond', paid ? `${tm(paid)} be barande dadi` : k.name); }
    X.on('race'); log(`${k.name} Tamoom shod.${w.w ? ` Barande: ${nameOf(w.w)}` : ''}`, 'ad', 'Mosabeghe:'); if (!$('dsh').open) list({ title: 'Natije Mosabeghe', text: b ? 'Shart ' + tm(b) : '', rows: L });
  }
  // ───── خبر دادن درخواست‌های تازه ─────
  const seen = new Set(); function news() { for (const o of N().all()) { const t = o.meet?.tx, r = o.meet?.rc; if (t && !t.d && !seen.has('t' + o.id + t.q)) { seen.add('t' + o.id + t.q); log(`${o.n} Taxi mikhad ta "${t.n}", keraye ${tm(t.f)}, ${m2(o.d ?? 0)} oon taraf tar. /taxi`, 'ad', 'Taxi:'); if (duty && !td) X.blip(1); } if (r && !r.go && !seen.has('r' + o.id + r.q)) { seen.add('r' + o.id + r.q); log(`${o.n} mosabeghe gozashte: ${track(r.k).name}, ${r.b ? 'Shart ' + tm(r.b) : 'Bedoone shart'}. ‎/races`, 'ad', 'Mosabeghe:'); } } if (seen.size > 400) seen.clear(); }
  let tick = 0, was = false; function update(dt) {
    clock += dt; if ((tick -= dt) > 0 || !J()) return; tick = .1; if (!N().online) { if (was) { was = false; if (tx) cancelTx('Internet ghat shod; taxi laghv shod.', 1); if (td) dropTd('Internet ghat shod; safar laghv shod.', 1); if (rj) { if (X.life().race) X.life().quit(1); leave('Internet ghat shod; mosabeghe laghv shod.', 1); } duty = false; rw = null; } return; } was = true;
    news(); rider(.1); driver(.1); racing();
  }
  // ───── چیزهایی که صفحه نشان می‌دهد ─────
  function act() {
    if (tx?.d && !tx.b && !P.car && !P.ride) { const o = peer(tx.d); if (o?.car && !o.car.q && D(o.x, o.z, P.x, P.z) < 9 && Math.abs(o.k?.vf || 0) < 5) return { t: 'Savar-e taxi sho', f: () => X.hop(o) }; }
    if (duty && !td && !rj && P.car) { const o = calls()[0]; if (o) return { t: `Ghabool-e mosafer: ${o.n}, ${tm(o.meet.tx.f)}`, f: () => accept(o) }; }
    if (rj && !G.run && G.host && joined(me(), rj.q).length > 1) return { t: `Shoroo Mosabeghe, ${fa(joined(me(), rj.q).length)} nafar`, f: launch };
    if (!rj && !tx && !td && P.car && !P.car.bike && !X.life().race && !J().job && Math.abs(P.car.vf) < 3) { const g = games().find(g => g.o && D(P.x, P.z, start(track(g.r.k)).x, start(track(g.r.k)).z) < 45); if (g) return { t: `Vorood be mosabeghe ${g.o.n}, ${g.r.b ? tm(g.r.b) : 'Bedoone shart'}`, f: () => join(g.o) }; } return null;
  }
  const goal = () => { if (td) { if (td.b) return { x: td.t.x, z: td.t.z, name: td.t.n, r: 5 }; const o = peer(td.of); return o ? { x: o.x, z: o.z, name: o.n, r: 2.5 } : null; } if (tx?.b) return { x: tx.x, z: tx.z, name: tx.n, r: 5 }; return null; };
  const task = () => { // عنوان، توضیح، دکمه
    if (td) { const g = goal(), d = g ? D(g.x, g.z, P.x, P.z) : 0; return ['Mosafer: ' + td.n, td.b ? d < 22 ? 'Residi; kamel vaysa' : `Bebaresh ${td.t.n}, ${m2(d)}` : d < 14 ? 'Vaysa ta savar beshe' : `Boro donbalesh, ${m2(d)}`, 'Menu', taxi]; }
    if (tx) { const o = tx.d && peer(tx.d); return ['Taxi', tx.b ? `Dar rah ${tx.n}, ${m2(D(tx.x, tx.z, P.x, P.z))}` : o ? `${o.n} Dare miad, ${m2(o.d ?? 0)}` : 'Montazer-e ranande...', tx.b ? 'Menu' : 'Laghv', taxi]; }
    if (rj && !G.run) { const n = joined(rj.of, rj.q).length; return ['Mosabeghe Goroohi', `${fa(n)} nafar amade ${G.host ? n < 2 ? 'Montazer-e harif...' : 'Mitooni shoroo koni' : 'Montazer-e sazande...'}`, 'Menu', races]; }
    if (rj && (rj.t || rj.x)) return ['Mosabeghe Goroohi', rj.t ? 'Residi; montazer-e baghie...' : 'Az mosabeghe ja moondi; montazer-e natije...', '', null]; return null;
  };
  return { send, read, update, act, goal, task, taxi, races, get place() { return rj && G?.run ? [rank(), G.run.length] : null; }, get trip() { return !!td || !!tx; }, get duty() { return duty; }, mine: i => tx?.d === i, state: () => ({ tx, td, rc, rj, rw, duty, run: G?.run }) };
}
