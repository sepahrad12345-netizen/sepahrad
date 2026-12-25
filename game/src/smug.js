// قاچاق لول ۳۵ و پلیس ضد قاچاق لول ۵۰: بار فقط با پارس یا ۴۰۵ شخصی‌سازی‌شده‌ی خود بازیکن؛ پلیس باید نزدیک بماند تا شناسایی کند، بعد بگیردش.
import { fa } from './util.js';
import { log } from './ui.js';
import { parkAt } from './jobs2.js';
const D = (a, b, c, d) => Math.hypot(a - c, b - d), OK = ['peugeot405', 'pars'], LVP = 50, int = v => Number.isInteger(v) && v > 0 && v < 2e9, FINE = 500e3, pick = a => a[Math.random() * a.length | 0];
export function makeSmug(X) {
  const { P, W, cars } = X, JB = () => X.JB(), N = () => X.net(), S = () => JB().S; let load = 0, hunt = null, bust = null, seq = Date.now() % 1e9 | 0, warned = '', tick = 0; const done = new Set(), told = new Map(), jail = new Map();
  const modded = m => !!m && Object.entries(m).some(([k, v]) => k !== 'v' && !!v && (!Array.isArray(v) || v.length));
  const job = id => JB()?.job?.id === id, carry = () => load && job('smuggle'), tuned = o => { const m = S().cars?.[o.own]?.mod; return modded(m); };
  const mine = () => cars.filter(o => o.own && OK.includes(o.c.id) && !o.net && D(o.x, o.z, P.x, P.z) < 45).find(tuned);
  const why = () => { const L = OK.filter(id => S().cars?.[id]); if (!L.length) return 'In kar faghat ba Peugeot Pars ya Peugeot 405 khodet mishe. Aval yekish ro az namayeshgah bekhar.'; if (!L.some(id => { const m = S().cars[id].mod; return modded(m); })) return 'Mashinet kheyli sadast. Aval tooye "Sport va Tamir Mashin" sportesh kon: shooti, doodi, ring ya sticker.'; if (!mine()) return 'Mashin sportet ro biar haminja, bad shoroo kon.'; return ''; };
  // ───── کار قاچاقچی ─────
  function* smuggle(c, H) {
    const { drive, hand, spot, me, stow, grab, lay, give } = H; for (;;) {
      load = 0; const a = spot(250, 700), b = W.spot(...a.car, 700, 1700), d0 = D(P.x, P.z, ...a.car), d = D(...a.car, ...b.car);
      yield drive('Boro sar-e gharar va bar ro tahvil begir', a.car, .8, { r: 9 }); for (let k = 0; k < 2; k++) { yield hand(`Karton ${fa(k + 1)} az ${fa(2)} ro bardar`, a.foot, 'Bardar', 'pick', { r: 2.2, it: 'box' }); yield stow(c, 'box', 'Bezaresh tooye sandogh', .7); }
      load = 1; hunt = null; log('Bar tooye sandoghete. Police-haye zedd-e ghachagh mitoonan shenasaeit konan; nazar nazdiket bemoonan.', 'info', 'Ghachagh:'); const hp = c.car.hp;
      yield drive('Bar ro beresoon be kharidar', b.car, .8, { r: 9, limit: 40 + d / 8 }); const l = Math.max(0, c.left); for (let k = 0; k < 2; k++) { yield grab(c, 'box', 'Karton ro az sandogh bardar', .7); yield lay('Tahvil-e kharidar bede', b.foot, { r: 2.2, keep: 1 }); }
      load = 0; give('smuggle', d0 + d, 62 + Math.min(20, l * .4), 'Bar forookhte shod', 1.15 * Math.max(.4, 1 - (hp - c.car.hp) * 1.2)); }
  }
  // ───── کار پلیس ضد قاچاق ─────
  const suspects = () => N().all().filter(o => o.law?.sg && o.car && !o.car.q && !o.cop).sort((a, b) => D(a.x, a.z, P.x, P.z) - D(b.x, b.z, P.x, P.z));
  function* police(c, H) {
    const { drive, hand, spot, give } = H; for (;;) {
      const o = suspects()[0]; if (o) { let id = 0, st = 0, res = 0; const d0 = D(o.x, o.z, P.x, P.z), t0 = performance.now(); hunt = null;
        yield { by: 'hunt', text: 'Ghachaghchi tooye shahre; nazdikesh sho ta shenasaei beshe', at: () => [o.x, o.z], r: 6, hold: 1, tick(dt) {
          if (bust?.to === o.id) { if (o.law?.jail || !o.law?.sg) { res = 1; return 1; } if (performance.now() - bust.at > 9000) { bust = null; } return 0; } if (!suspects().includes(o)) return 1; const d = D(o.x, o.z, P.x, P.z);
          if (!hunt) { this.text = d < 45 ? 'Dari shenasaeish mikoni; azash ja namoon' : 'Ghachaghchi tooye shahre; nazdikesh sho ta shenasaei beshe'; id = d < 45 ? id + dt : Math.max(0, id - dt * .5); if (id > 3) { hunt = o.id; X.blip(1); X.card('Ghachaghchi shenasaei shod', o.n); X.snd('radio'); } return 0; }
          this.text = 'Begiresh! Bechasb behesh ta vayse'; const slow = Math.abs(o.v ?? 0) < 3 && (!P.car || Math.abs(P.car.vf) < 3.5); st = d < 8 && slow ? st + dt : 0; if (st > 1.4) { bust = { q: ++seq, to: o.id, at: performance.now() }; X.snd('clank'); X.say('Dari dastgiresh mikoni...'); } if (d > 420) hunt = null; return 0;
        } }; hunt = null; bust = null; if (res) { give('antismug', 900 + d0, Math.min(120, (performance.now() - t0) / 1000 * .6) + 60, 'Ghachaghchi dastgir shod'); } else X.say('Ghachaghchi az dastet dar raft'); continue; }
      // کسی آنلاین قاچاق نمی‌کند: بازرسی ماشین‌های مشکوک پارک‌شده
      const s = spot(200, 700), r = parkAt(W, ...s.car, (x, z) => cars.some(o => D(o.x, o.z, x, z) < 6), 0), d = D(P.x, P.z, r[0], r[1]), hot = Math.random() < .6; yield { wait: 1 }; const car = H.await_(c.bring(pick(OK.filter(X.has)), r[0], r[1], r[2], pick(['#0b0c0e', '#e9e9e4', '#33373b'])));
      yield drive('Ye mashin-e mashkook gozaresh shode', [r[0], r[1]], .6, { r: 13 }); const T = () => [r[0] - Math.sin(r[2]) * 2.85, r[1] - Math.cos(r[2]) * 2.85]; yield hand('Sandoghesh ro begard', T, 'Bazresi kon', 'aid', { r: 2, hold: 5, goal: () => [r[0] - Math.sin(r[2]) * 2.1, P.y + .7, r[1] - Math.cos(r[2]) * 2.1], beat: ['cloth', 1.2, .5] });
      if (hot) { yield hand('Bar-e ghachagh ro zabt kon', T, 'Zabt kon', 'pick', { r: 2.6, auto: 1, it: 'box' }); yield H.stow(c, 'box', 'Bezaresh tooye mashin police', .75); give('antismug', d, 46, 'Bar-e ghachagh zabt shod'); } else give('antismug', d, 14, 'Mashin pak bood'); c.take(car);
    }
  }
  // ───── فرستادن و گرفتن ─────
  const send = () => JB() ? { sg: carry() ? 1 : null, hs: hunt && job('antismug') ? hunt : null, bu: bust ? [bust.q, bust.to] : null } : {};
  const read = (d, o, r) => { r.sg = d.sg === 1 && o.lv >= 35; r.hs = typeof d.hs === 'string' && o.lv >= LVP ? d.hs.slice(0, 64) : null; r.bu = Array.isArray(d.bu) && int(d.bu[0]) && typeof d.bu[1] === 'string' && o.lv >= LVP ? [d.bu[0], d.bu[1]] : null; };
  function caught(o) { const s = S(), n = Math.min(FINE, s.money + s.bank), a = Math.min(n, s.money); load = 0; if (P.car) X.leave(); JB().end('Bar zabt shod'); s.money -= a; s.bank -= n - a; JB().save(); log(`${o.n} ba bar-e ghachagh gereftet. Baret zabt shod va ${JB().toman(n)} jarime shodi.`, 'err', 'Police:'); X.cops().lock(3, 'Ghachagh-e kala', o.n); }
  function update(dt) {
    if (!JB() || (tick -= dt) > 0) return; tick = .2; if (load && !job('smuggle')) load = 0; if (hunt && !job('antismug')) hunt = null; if (bust && !job('antismug')) bust = null;
    for (const o of N().all()) { const L = o.law; if (!L) continue; const d = D(o.x, o.z, P.x, P.z); if (carry()) { if (L.hs === N().me && d < 460 && warned !== o.id) { warned = o.id; X.blip(0); X.snd('radio'); X.card('Police shenasaeit kard', 'Farar kon!'); log(`${o.n} donbalete. Age kenaresh vaysi dastgiret mikone.`, 'err', 'Ghachagh:'); } if (L.bu && L.bu[1] === N().me && !done.has(o.id + L.bu[0])) { done.add(o.id + L.bu[0]); if (d < 14 && (!P.car || Math.abs(P.car.vf) < 6)) return caught(o); } } else warned = ''; }
    // تا قاچاقچی واقعی پیدا شد، کار بازرسی کنار می‌رود
    if (job('antismug')) { const o = suspects()[0], s = JB().step; if (o && s && s.by !== 'hunt' && !JB().hold && performance.now() - (told.get(o.id) || -1e9) > 40000) { told.set(o.id, performance.now()); X.blip(1); X.snd('radio'); log(`${o.n} dare bar-e ghachagh jabeja mikone; ${W.district(o.x, o.z)}.`, 'ad', 'Bisim:'); JB().redo(); } }
    if (done.size > 200) done.clear();
  }
  return { smuggle, police, why, mine, send, read, update, get load() { return carry(); }, pin: o => hunt === o.id ? '#ff3b47' : job('antismug') && o.law?.sg ? '#ff9a3b' : carry() && o.law?.hs === N().me ? '#3f7bff' : null };
}
