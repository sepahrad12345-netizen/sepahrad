// ده دقیقه‌ی اول: شش قدم کوتاه، از گواهینامه تا اولین ماشین؛ هر قدم مسیر خودش را روشن می‌کند
import { fa } from './util.js'; import { log } from './ui.js';
export function makeStart(X) {
  const { P } = X, J = () => X.JB(), S = () => J().S, tm = n => J().toman(n), q = k => S().q?.[k] || 0, D = p => Math.hypot(p.x - P.x, p.z - P.z), near = f => J().pois.filter(f).sort((a, b) => D(a) - D(b))[0], cars = () => Object.keys(S().cars || {}).length, PRIDE = 2e6;
  const L = [
    { t: 'Govahiname begir', x: 'Bedoonesh nemitooni ranandegi koni. Shahrdari hamin rooberooe', at: () => near(p => p.svc === 'docs'), ok: () => (S().docs || []).includes('lic'), n: 100e3 },
    { t: 'Avalin kar: Peyk Pizza', x: 'Boro Pizza Atishpare va "Peyk Pizza" ro shoroo kon', at: () => near(p => p.svc === 'job:pizza'), ok: () => J().job?.id === 'pizza' || q('steps') >= 3 },
    { t: 'Se ta sefaresh tahvil bede', x: 'Ba hamin kar pool-e avalin mashinet dar miad', at: () => near(p => p.svc === 'job:pizza'), ok: () => q('j_pizza') >= 3 || q('steps') >= 9, p: () => q('j_pizza') / 3, n: 100e3 },
    { t: 'Ye chizi bokhor', x: 'Gorosne bemooni energy-t tamoom mishe', at: () => near(p => p.svc === 'food'), ok: () => q('eat') >= 1, n: 30e3 },
    { t: 'Poolet ro bezar bank', x: 'Har 5 daghighe sood migire. Tooye bank variz ro bezan', at: () => near(p => p.svc === 'bank'), ok: () => q('bank') >= 1, n: 30e3 },
    { t: 'Avalin mashinet ro bekhar', x: () => { const l = PRIDE - S().money - S().bank; return l > 0 ? `${tm(l)} ta Pride moonde. Kar-ha: /jobs` : 'Poolet kamele! Boro namayeshgah va Pride ro bekhar'; }, at: () => S().money + S().bank >= PRIDE ? near(p => p.svc === 'dealer') : null, ok: () => cars() > 0, p: () => (S().money + S().bank) / PRIDE, end: 1 },
  ];
  let tick = 0, shown = -1, told = 0; const on = () => { const s = S(), i = s.tut ?? (s.lv <= 3 && !cars() ? 0 : 99); return i < L.length ? i : -1; };
  const way = i => { const p = L[i].at(); const g = J().goal(); if (p && !J().job && (!g || g.beg)) J().setGps(D(p) > 14 ? { name: p.name, x: p.x, z: p.z, beg: 1 } : null); else if (!p && g?.beg) J().setGps(null); };
  function update(dt) {
    if ((tick -= dt) > 0 || !J()) return; tick = .5; const s = S(); let i = on(); if (i < 0) return; if (L[i].ok()) { const a = L[i]; if (a.n) { s.money += a.n; X.on('earn', a.n); log(`${a.t}: anjam shod. ${tm(a.n)} hedie-ye Shahrdari.`, 'pay', 'Shoroo:'); X.blip(1); } s.tut = i + 1; J().save(); if (a.end) { X.card('Mobarak bashe!', 'Avalin mashinet'); log('Hala ye sazman peyda kon (/sazman), mahalle begir (/mahalle) ya ba /quest edame bede.', 'ad', 'Shoroo:'); return; } if ((i = on()) >= 0 && !L[i].ok()) { X.card(`Ghadam-e ${fa(i + 1)} az ${fa(L.length)}`, L[i].t); way(i); } return; }
    if (L[i].end && !told && L[i].p() >= 1 && !J().job) { told = 1; X.card('Poolet kamele!', 'Vaghte Pride'); way(i); }
    if (shown !== i) { shown = i; s.tut = i; if (!i) way(0); }
  }
  const skip = () => { S().tut = 99; J().save(); X.say('Rahnama baste shod; /rahnama dobare neshoonesh mide'); };
  const task = () => { if (!J() || J().job) return null; const i = on(); if (i < 0) return null; const a = L[i]; return [`${fa(i + 1)}/${fa(L.length)}  ${a.t}`, typeof a.x === 'function' ? a.x() : a.x, 'Bastan', skip, Math.min(1, a.p?.() || 0)]; };
  return { update, task, again: () => { S().tut = Math.max(0, L.findIndex(a => !a.ok())); shown = -1; tick = 0; J().setGps?.(null); way(S().tut); } };
}
