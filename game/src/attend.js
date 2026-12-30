// کارگر پمپ بنزین: ماشین‌ها خودشان می‌آیند کنار پمپ، راننده شیشه را پایین می‌دهد؛ نازل، لیتر دقیق، شیشه پاک کردن و گرفتن پول با دست
import * as T from 'three';
import { armTo } from './armto.js';
import { Auto } from './garage.js';
import { capOf } from './fuel.js';
import { SEATS } from './seats.js';
const V3 = T.Vector3, hyp = Math.hypot, pick = a => a[Math.random() * a.length | 0], CARS = ['pride', 'l90', 'peugeot405', 'peugeot206', 'samand', 'saina', 'camry', 'golf'], COLS = ['#e9e9e4', '#aeb2b5', '#2a2d31', '#7d1420', '#1f3f66', '#c9c2ae', '#3a5a44'];
export function makeAttend(X) {
  const { P, W } = X, gone = []; let cur = null, ST = null, turn = 0;
  // جایگاه: مرکز، خط‌ها، راه ورود و خروج (با اندازه‌گیری مانع‌ها)
  const site = () => {
    if (ST) return ST; const p0 = W.pumps?.[0]; if (!p0) return null; const L = W.pumps.filter(p => hyp(p.x - p0.x, p.z - p0.z) < 34), xs = [...new Set(L.map(p => p.x))].sort((a, b) => a - b), cx = xs[1] ?? xs[0], cz = L.reduce((a, p) => a + p.z, 0) / L.length, free = (x, z, r = 1.2) => !W.push(x, z, r, W.ground(x, z) + .25); let zr = cz + 20; while (zr < cz + 70 && !W.onRoad(cx, zr)) zr += .5; const row = zr + 3.6;
    const cross = x => { for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8]) { let ok = 1; for (let z = cz + 14; z < zr + 1.5; z += .7) if (!free(x + d, z)) { ok = 0; break; } if (ok) return x + d; } return x; };
    return ST = { cx, cz, xs, zr, row, cross, pumps: L, xo: cross(cx - 19) };
  };
  const plan = (S, X0, s, dz, pz) => { // s: پمپ در کدام طرف خط است (+۱: خط در شرق جزیره)
    const xl = X0 + s * 2.32, zs = pz + dz + .12, xe = S.cross(xl), { row, zr, cz, xo } = S; return { zs, in: [[xe + 46, row], [xe + 28, row], [xe + 13, row], [xe + 2.6, row - 1.2], [xe, zr - 4.5], [(xe + xl * 2) / 3, cz + 15], [xl, cz + 9.5], [xl, zs + 3], [xl, zs]], out: [[xl, zs], [xl, zs - 4], [xl - .3, cz - 7.6], [xl - 3.2, cz - 11.4], [xl - 8, cz - 12.4], [(xl + xo) / 2 - 1, cz - 12.4], [xo + 4.4, cz - 11.6], [xo + .7, cz - 7.4], [xo, cz - 1], [xo, cz + 12], [xo, zr - 4.5], [xo - 2.6, row - 1.2], [xo - 13, row], [xo - 46, row]] };
  };
  const on = (o, x, y, z) => { o.root.updateMatrixWorld(true); const p = o.root.localToWorld(new V3(x, y, z)); return [p.x, p.y, p.z]; };
  function* pump(c, H) {
    let n = 0; { const S = site(), L = []; for (const x of S.xs) for (const s of [1, -1]) { const w = plan(S, x, s, -1.35, S.cz - 1.36); L.push(w.in, w.out); } X.lane(L); } try { for (;;) {
      const S = site(), F = X.fuel(), id = pick(CARS), T0 = cur = { o: null, g: null, st: 'come', want: pick([10, 15, 20, 20, 25, 30]), extra: ++n > 1 && Math.random() < .55 }; try {
        yield { wait: 1 }; H.await_(c.bring(id, S.cx + 60, S.row, -Math.PI / 2, pick(COLS)).then(k => { T0.o = k; k.lock = 1; return k; }));
        yield X.until('Mashin-e badi dare miad', dt => {
          const o = T0.o; if (!o) return false; if (!T0.au) { const cap = capOf(o), left = (cap?.s || -1) > 0, isl = left ? pick([S.xs[1] ?? S.xs[0], S.xs[0]]) : pick([S.xs[1] ?? S.xs[0], S.xs[2] ?? S.xs[0]]), s = left ? 1 : -1, pz = Math.min(...S.pumps.filter(p => p.x === isl).map(p => p.z)) + (turn++ % 2 ? 0 : 0), cz = (cap?.p[2] ?? -1.35); T0.w = plan(S, isl, s, cz, pz); T0.side = s; T0.isl = isl; o.fuel = .08 + Math.random() * .12; T0.au = new Auto(X, o, T0.w.in, { v: 7.5 }); const g = T0.g = X.fare().spawn(o.x, o.z, 0, { car: o, seat: 0, st: 'ride' }); g.boss = 1; }
          if (T0.au.wait > 11) return T0.skip = true; if (T0.au.step(dt)) { o.h = Math.PI; o.ld |= 4; o.on = false; const g = T0.g; if (!T0.t) T0.t = 0; if ((T0.t += dt) < .8) return false; g.see = g.t + 6; g.say('hi', g.first(...pick([['easy'], ['hurry', 'late'], ['noprob', 'easy']]))); X.say(`${T0.want} litr bezan`); o.mine = 1; F.S.job = { car: o, got: 0, want: T0.want }; return true; } return false;
        }, () => [T0.o?.x ?? S.cx, T0.o?.z ?? S.cz]);
        if (T0.skip) { cur = null; X.fare().lose(T0.g); X.remove(T0.o); continue; } const o = T0.o, J = F.S.job; T0.st = 'fill'; const fill = X.until('', () => { const st = F.state; J.last = st; return J.got > .3 && !st; }, () => [T0.isl + T0.side * .85, o.z + 1.3], 1); Object.defineProperty(fill, 'text', { get: () => { const st = F.state; return !st ? 'Nazel ro az pomp bardar' : st === 'hand' ? J.got > .3 ? 'Nazel ro bezar sar-e jash' : 'Nazel ro bezan too bak' : st === 'run' ? `Sar-e ${T0.want} litr bas kon` : 'Nazel...'; } }); yield fill;
        const off = Math.abs(J.got - T0.want), ex = off < .6 ? 9e3 : off < 1.6 ? 5e3 : off < 3.5 ? 2e3 : 0; F.S.job = null; o.mine = 0;
        if (T0.extra) { const g = T0.g; g.see = g.t + 4; g.say(g.first('mind', 'nice')); const s = -1 * T0.side, sp = () => { const p = on(o, s * (o.W / 2 + .3), 0, o.L * .235); return [p[0], p[2]]; }; yield H.hand('Shishe-ye jolo ro pak kon', sp, 'Shishe ro pak kon', 'wipe', { r: 1.3, hold: 4.4, goal: () => on(o, s * .42, o.H * .78, o.L * .19), beat: ['cloth', .75, .5] }); }
        const g = T0.g, win = () => { const p = on(o, o.W / 2 + .62, 0, SEATS[o.c.id][2] + .12); return [p[0], p[2]]; }; yield H.hand('Pool ro az ranande begir', win, 'Pool ro begir', 'give', { r: 1.15, hold: 2.2, goal: () => on(o, o.W / 2 + .1, 1.12, SEATS[o.c.id][2] + .14), start: () => { g.hush(); g.see = g.t + 5; g.say(ex ? g.first(...pick([['thx'], ['thx2', 'thx'], ['luck', 'thx']])) : g.first('unfair', 'much', 'thx'), ex > 8e3 ? g.first('keep') : null); g.win = { t: 0 }; }, hit: () => X.snd('pp', 0) });
        cur = null; o.ld &= ~4; gone.push({ o, g, w: T0.w, c, t: .9 }); H.pay(15e3 + T0.want * 160 + ex + (T0.extra ? 5e3 : 0), ex > 8e3 ? 'Daghigh zadi, anaam!' : off > 3.5 ? 'Litr dorost nabood' : 'Dastmozd');
      } finally { if (cur === T0) { cur = null; F.drop(); F.S.job = null; if (T0.g) X.fare().lose(T0.g); } }
    } } finally { X.lane(null); }
  }
  function update(dt) { for (let i = gone.length; i--;) { const q = gone[i], { o, g } = q; if (!X.cars.includes(o)) { X.fare().lose(g); gone.splice(i, 1); continue; } if ((q.t -= dt) > 0) continue; q.a ||= new Auto(X, o, q.w.out, { v: 7 }); const d = q.a.step(dt); if (d || q.a.s > 40 && hyp(o.x - P.x, o.z - P.z) > 62) { X.fare().lose(g); X.remove(o); gone.splice(i, 1); } } }
  return { pump, update, site, get cur() { return cur; }, clear: () => { for (const q of gone.splice(0)) { X.fare().lose(q.g); X.remove(q.o); } } };
}
// راننده از پنجره پول می‌دهد
export function winArm(g, dt) { const Y = g.win; if (!Y) return; Y.t += dt; const o = g.car, S = SEATS[o.c.id], w = Math.min(1, Math.max(0, (Y.t - .1) / .5)) * (1 - Math.min(1, Math.max(0, (Y.t - 1.35) / .5))), k = w * w * (3 - 2 * w), at = o.cab.localToWorld(new V3(o.W / 2 + .16, 1.1, S[2] + .16)), out = new V3(1, 0, 0).transformDirection(o.cab.matrixWorld), r = armTo(g.rider, g.g, 'L', at, k, { curl: .45, dir: out, palm: new V3(0, 1, 0), out: .4 }), c = g.cash ||= g.bill(); if (c.parent !== g.X.sc) g.X.sc.add(c); c.visible = Y.t > .3 && Y.t < 1.14; if (r) { c.position.copy(r.palm).addScaledVector(out, .06); c.position.y += .02; c.rotation.y = Math.atan2(out.x, out.z); } if (Y.t > 2) { c.removeFromParent(); g.win = null; } }
