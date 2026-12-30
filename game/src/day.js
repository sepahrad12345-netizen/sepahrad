// کارهای روزمره: خوردن و نوشیدن با جسم واقعی، برای خودم و بازیکن‌های دیگر
import { Meal, MEAL, mealOf } from './daily.js';
const low = b => /Pelvis|Thigh|Calf|Foot|Toe/.test(b), RA = b => /Bip01_R_(Clavicle|UpperArm|Forearm|Hand|Finger)/.test(b);
// بدنِ ضبط‌شده‌ی آدمِ گوشی به‌دست: جابه‌جا کردن وزن، دست به کمر، تکان دادن سر موقع حرف زدن. دست راست را خود گوشی می‌گیرد
export function phoneBody(o, rig, on, call, v, dt) {
  const A = rig.A; if (!A?.PhT) return 0; const n = call ? 'PhC' : 'PhT'; let L = o.phL; if (on && (!L || L.end || L.k !== n)) { if (L) L.end = 1; const st = { m: v > .15 ? 1 : 0 }; L = o.phL = rig.act(A[n], { in: .6, out: .5, loop: 1, k: n, st, mask: b => RA(b) ? 0 : low(b) ? 1 - st.m : 1, from: Math.random() * 4 }); } else if (!on && L) { L.end = 1; o.phL = null; }
  if (!L) return 0; L.st.m += ((v > .15 ? 1 : 0) - L.st.m) * (1 - Math.exp(-10 * dt)); return L.w;
}
export function makeDay(X) {
  const { P, sc } = X; let m = null, w = null;
  // اول دست خالی می‌شود (کلت غلاف، گوشی توی جیب)، بعد شروع
  const meal = (name, t = .15) => { const k = Object.hasOwn(MEAL, name) ? name : mealOf(name); if (!k || P.car || P.ride || P.air || P.swim) return false; if (X.gun()) X.holster(); w = { k, t, n: 3.5 }; return true; };
  const step = dt => {
    if (w) { w.t -= dt; w.n -= dt; if (w.t <= 0 && X.free()) { m?.drop(); m = new Meal(w.k, { sc, snd: X.snd, ready: X.ready }); X.tell('e:' + w.k, m.L); w = null; } else if (w.n < 0) w = null; }
    if (!m) return; if (!X.free() || P.v > 3.3) m.stop(); if (m.pose(X.rider(), X.hero, dt)) m = null;
  };
  const far = (o, g, dt) => { if (o.eat) { const k = o.eat; o.eat = null; o.meal?.drop(); o.meal = o.d < 45 ? new Meal(k, { sc, snd: (n, v) => X.sndAt(n, o.d, v), ready: X.ready }) : null; } const q = o.meal; if (!q) return; if (o.d > 55 || o.v > 3.3 || o.fl !== undefined) q.stop(); if (q.pose(o.rider, g, dt)) o.meal = null; }, bye = o => { o.meal?.drop(); o.meal = null; };
  return { meal, step, far, bye, get busy() { return !!(m || w); }, get now() { return m; }, stop: () => m?.stop() };
}
