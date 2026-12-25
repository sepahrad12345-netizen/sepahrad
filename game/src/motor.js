// روشن شدن و صدای موتور: هندل برای موتورهای هندلی، استارت برقی برای سنگین‌ها و کلیک، استارت سوییچی برای ماشین‌ها
import { makeEngine, profOf, redOf, idleOf } from './engine.js';
import { clamp, damp, smooth } from './util.js';
const TOP = { city: 46, germ: 62, suv: 52, sport: 80, work: 32 }, GR = [.17, .3, .45, .62, .81, 1.02];
export function makeMotor(X) { // X: { P, cars, SFX, ac, yaw, host, slim, gas }
  const { P, cars, SFX } = X; let E = null, own = null, oth = [], last = null; const bus = a => { const c = a.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 3; dk = a.createGain(); c.connect(dk).connect(a.destination); return c; }; let dk = null, dv = 1; const duck = v => { if (dk && dv !== v) { dv = v; dk.gain.setTargetAtTime(v, dk.context.currentTime, .12); } };
  const up = () => { const a = X.ac(); if (!a) return null; if (!E) { E = makeEngine(a, bus(a), () => SFX.bank('engine'), (n, v, d) => SFX.play(n, v, d)); own = E.voice(); oth = Array.from({ length: X.slim ? 1 : 2 }, () => E.voice()); } return E; };
  // استارت: تا روشن نشود گاز کار نمی‌کند
  function start(o, dt) {
    if (o.on) return; const m = o.c.mk, b = o.bike; if (!o.sq) { o.sq = { t: -.25, n: m?.kick ? 1 + (Math.random() < .4 ? 1 : 0) : 0, k: 0, e: 0 }; up()?.warm(profOf(o.c)); } const q = o.sq, on = () => { o.on = 1; o.sq = null; o.rp = .42; if (b) b.kick = 0; }; q.t += dt; if (q.t < 0) return;
    if (m?.kick) { const u = q.t / .82; if (!q.e && u > .34) { q.e = 1; SFX.play('lever', .8); SFX.play('pop', q.k + 1 < q.n ? .1 : .16, .05); } if (b) b.kick = u < 1 ? .01 + smooth(.22, .5, u) * (1 - smooth(.62, .98, u)) : 0; if (u >= 1) { q.k++; q.t = -.12; q.e = 0; if (q.k >= q.n) on(); } return; }
    if (!q.e) { q.e = 1; SFX.play(m ? 'crank' : 'carstart', m ? .45 : .7); } if (q.t > (m ? .62 : .95)) on();
  }
  // دور موتور ماشین‌ها از روی سرعت و دنده
  function car(o, dt, gas) {
    const id = profOf(o.c) + (o.mod?.es ? '#x' + o.mod.es : o.mod?.ex > 3 ? '#x6' : ''), red = redOf(id), idle = idleOf(id), v = Math.abs(o.vf), top = TOP[o.c.group] || 46, g = o.eg ??= 0; if (o.rev > 0) { o.rev -= dt; const u = 1 - o.rev / 1.8; return [id, idle + (red * .82 - idle) * Math.max(0, Math.sin(Math.min(1, u * 1.15) * Math.PI * 2 - .7)), u < .32 || u > .55 && u < .78 ? .95 : .05]; } o.es = Math.max(0, (o.es || 0) - dt); if (!o.es) { if (g < 5 && v > top * GR[g] * (gas > .5 ? .9 : .62)) { o.eg++; o.es = .2; } else if (g > 0 && v < top * GR[g - 1] * (gas > .5 ? .62 : .42)) { o.eg--; o.es = .14; } }
    const k = v / (top * GR[o.eg]), w = Math.max(idle * (1 + .02 * Math.sin(performance.now() / 190)) + (v < 4 ? gas * red * .26 : 0), k * red * .96); o.er = damp(o.er || idle, o.es ? w * .86 : w, 9, dt); return [id, o.er, o.es ? .1 : gas];
  }
  const bike = (o, dt, gas) => { const id = profOf(o.c) + (o.mod?.ex ? '#' + o.mod.ex : ''), red = redOf(id), m = o.c.mk; if (o.rev > 0) { o.rev -= dt; const u = 1.6 - o.rev; return [id, red * (.16 + .66 * Math.max(0, Math.sin(Math.min(u / 1.6, 1) * Math.PI * 2 - .6))), .9]; } if (!o.own || o.net) { const v = Math.abs(o.vf); let g = 0; while (g < m.g.length - 1 && v > m.g[g] * .9) g++; o.rp = damp(o.rp ?? .13, Math.max(idleOf(id) / red, m.cvt && v > 1 ? .7 + v / m.top * .2 : v / m.g[g]), 9, dt); } const r = Math.max(o.rp ?? .13, idleOf(id) / red * (1 + .025 * Math.sin(performance.now() / 160))); return [id, r * red, o.shT ? .05 : gas]; };
  function update(dt) {
    const c = P.car || X.host(); if (P.car !== last) { if (last) { last.on = 0; last.sq = null; if (last.bike) last.bike.kick = 0; } last = P.car; } if (!X.ac() || X.ac().state !== 'running') return; if (!c && !E) return; if (!up()) return;
    const mute = o => !o || o.bike && !o.c.moto; if (mute(c) || c.off || P.car && (!c.on || c.fuel <= 0 && !c.bike) && !(c.rev > 0)) own.run(dt, null, 900, 0, 0); else { const gas = P.car ? c.c.moto ? c.th || 0 : X.gas() : acc(c, dt), [id, rpm, ld] = c.c.moto ? bike(c, dt, gas) : car(c, dt, gas); own.run(dt, id, rpm, ld, c.c.moto ? .6 : .56); }
    const L = cars.filter(o => o.net?.car && !o.net.car.q && o !== c && !mute(o)).map(o => [Math.hypot(o.x - P.x, o.z - P.z), o]).filter(a => a[0] < 90).sort((a, b) => a[0] - b[0]); const used = new Set(L.slice(0, oth.length).map(a => a[1]));
    for (const v of oth) if (!used.has(v.o)) v.o = null; for (const [, o] of L.slice(0, oth.length)) if (!oth.some(v => v.o === o)) { const v = oth.find(v => !v.o); if (v) v.o = o; }
    for (const v of oth) { const o = v.o; if (!o) { v.run(dt, null, 900, 0, 0); continue; } const d = Math.hypot(o.x - P.x, o.z - P.z), a = Math.atan2(o.x - P.x, o.z - P.z) - X.yaw(), [id, rpm, ld] = o.c.moto ? bike(o, dt, acc(o, dt)) : car(o, dt, acc(o, dt)); v.run(dt, id, rpm, ld, .6 / (1 + d * d * .012), -Math.sin(a) * Math.min(1, d / 8)); }
  }
  const acc = (o, dt) => { const a = (Math.abs(o.vf) - (o.av0 ?? Math.abs(o.vf))) / Math.max(dt, .004); o.av0 = Math.abs(o.vf); return o.ag = damp(o.ag || 0, clamp(a * .28 + .12, 0, 1), 5, dt); };
  return { start, update, duck };
}
