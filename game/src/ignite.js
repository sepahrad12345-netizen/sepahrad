// روشن کردن با دست و پای خود بازیکن: هندل برای موتورهای سبک، دکمه‌ی استارت برای سنگین‌ها، سوییچ برای ماشین.
// هر ضربه‌ی دکمه یک هندل است؛ استارت و سوییچ را باید نگه داشت تا موتور بگیرد. موتور کهنه‌ی سرد گاهی بار اول نمی‌گیرد.
import { clamp, smooth } from './util.js';
import { profOf } from './engine.js';
const HIT = .15, STROKE = .78, OLD = new Set(['honda200', 'moto']);
export const kindOf = o => o.c.moto ? o.c.mk?.kick ? 'kick' : 'btn' : o.bike ? '' : 'key';
// حالت بدن و هندل. w: وزن پا روی هندل، s: زمان ضربه (منفی یعنی منتظر)
export function kickFrame(o, w, s) {
  const b = o.bike, on = s >= 0, load = on ? smooth(0, HIT, s) * (1 - smooth(HIT, HIT + .1, s)) : 0, push = on ? clamp((s - HIT) / .15, 0, 1) ** 1.7 : 0, back = on ? smooth(.4, .72, s) : 0, a = (on ? Math.max(.06 * smooth(0, HIT, s), push) : 0) * (1 - back), drop = on ? smooth(HIT, HIT + .14, s) * (1 - smooth(.38, .76, s)) : 0, tall = o.c.mk.seat[1] > .9 ? .45 : 1, e = smooth(0, 1, w), q = b.kb ||= {};
  b.kw = e; b.ka = a; q.up = (e * .05 + load * .035) * tall - drop * .075; q.side = e * .02 - drop * .045; q.fwd = e * .03 + load * .012; q.pitch = e * .12 - load * .06 + drop * .24; q.roll = e * .05 + drop * .08; q.look = e * (on ? 1 - smooth(.12, .34, s) : 1); b.kl = -drop * .032;
}
export const kickOff = o => { const b = o.bike; if (b) { b.kw = b.ka = b.kl = 0; } };
// هندل زدن بازیکن‌های دیگر
export function kickShow(o, dt) { if (o.kt === undefined) return; o.kt += dt; const t = o.kt, L = .28, E = L + STROKE + .32; if (t > E || !o.bike) { o.kt = undefined; return kickOff(o); } kickFrame(o, clamp(Math.min(t / L, (E - t) / .32), 0, 1), t > L && t < L + STROKE ? t - L : -1); }
export function makeIgnite(X) { // X: { SFX, warm, tip }
  const { SFX } = X; let tipT = -9;
  const st = o => o.ig ||= { q: 0, w: 0, s: -1, n: 0, idle: 0, d: 0, t: 0, need: 0, snd: null, ok: 0, turn: 0, hand: 0, blip: 0 };
  const chance = (o, n) => { const hot = o.hotT && performance.now() - o.hotT < 24e4; return n >= 2 || Math.random() < (OLD.has(o.c.id) ? hot ? [.86, 1] : [.5, .85] : hot ? [1, 1] : [.72, .95])[Math.min(1, n)]; };
  const fire = o => { const g = o.ig; o.on = 1; o.rp = .46; o.er = undefined; o.flare = 1; g.blip = o.c.moto ? .62 : 0; g.n = 0; SFX.play('pop', o.c.moto ? .15 : .06, .02); };
  const kill = o => { o.on = 0; o.hotT = performance.now(); SFX.play('key', .6); if (o.ig) { o.ig.d = 0; o.ig.q = 0; } };
  // d: یک یعنی فشار دادن، صفر یعنی ول کردن
  function press(o, d) {
    const k = o && kindOf(o); if (!k) return; const g = st(o); if (!d) { g.d = 0; return; } if (o.on) { if (Math.abs(o.vf) < .8) kill(o); return; } if (o.off || !o.bike && o.fuel <= 0) return SFX.play('key', .5); X.warm?.(profOf(o.c));
    if (k === 'kick') { g.q = Math.min(2, g.q + 1); return; } g.d = 1; g.t = 0; g.need = k === 'btn' ? .42 + Math.random() * .3 : .62 + Math.random() * .5; SFX.play('key', .5);
  }
  function update(o, dt, free) { // free: دست و پا آزاد است (سوار شدن تمام شده)
    const g = o.ig, b = o.bike; if (!g) return; const k = kindOf(o); g.blip = Math.max(0, g.blip - dt); if (b) b.blip = g.blip;
    if (k === 'kick') {
      const busy = g.s >= 0, want = free && !(o.on && !busy) && (g.q > 0 || busy || g.idle > 0) ? 1 : 0; g.idle = Math.max(0, g.idle - dt); g.w = clamp(g.w + (want ? dt / .38 : -dt / .34), 0, 1);
      if (!busy && g.q > 0 && g.w >= 1) { g.q--; g.s = 0; o.kq = (o.kq || 0) % 9999 + 1; g.ok = chance(o, g.n) ? 1 : 0; g.n++; }
      if (g.s >= 0) { const p = g.s; g.s += dt; if (p < HIT + .04 && g.s >= HIT + .04) SFX.play('lever', .85); if (p < HIT + .13 && g.s >= HIT + .13) { if (g.ok) { fire(o); g.q = 0; } else SFX.play('pop', .05, .02); } if (g.s >= STROKE) { g.s = -1; g.idle = o.on ? 0 : 1.4; } }
      if (g.w > 0) kickFrame(o, g.w, g.s); else kickOff(o); return;
    }
    // استارت برقی و سوییچ
    const on = g.d && !o.on && free; g.hand = clamp(g.hand + ((on || g.idle > 0) && free ? dt / .3 : -dt / .4), 0, 1); g.idle = Math.max(0, g.idle - dt); if (b) b.thumb = on ? 1 : 0; g.turn = clamp(g.turn + (on && g.hand >= 1 ? dt / .1 : -dt / .12), 0, 1);
    if (on && (k === 'btn' || g.hand >= 1)) { if (!g.snd || g.sT <= 0) { g.snd = SFX.play('crank', k === 'btn' ? .5 : .7) || { stop() {} }; g.sT = .7; } g.sT -= dt; g.t += dt; o.shk = 1; if (g.t >= g.need) { g.snd.stop(.05); g.snd = null; g.d = 0; g.idle = .25; fire(o); } } else { if (g.snd) { g.snd.stop(.04); g.snd = null; } }
  }
  // گاز دادن با موتور خاموش: یک یادآوری کوتاه
  const nudge = (o, t) => { if (t - tipT < 5) return; tipT = t; X.tip?.(kindOf(o)); };
  return { press, update, nudge, kill, reset: o => { if (o?.ig) { o.ig.snd?.stop(.03); o.ig = null; } if (o) kickOff(o); } };
}
