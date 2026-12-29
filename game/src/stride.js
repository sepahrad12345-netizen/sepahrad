// راه رفتن بازیکن خودمان مثل آدم واقعی: از جا کنده شدن، چرخیدن با قدم، پیچیدن، ترمز و ایستادن.
// در شروع، چرخش و توقف، جابه‌جایی بدن از خود حرکت ضبط‌شده می‌آید؛ برای همین پا روی زمین سُر نمی‌خورد
import { clamp, damp, angDiff } from './util.js';
const sg = Math.sign;
export class Stride {
  constructor() { this.w = 0; this.u = [0, 0]; }
  reset() { this.w = 0; }
  // P: { v, h }؛ want سرعت خواسته‌شده، th جهت خواسته‌شده یا null؛ خروجی جابه‌جایی [x, z]
  step(rig, P, want, th, dt) {
    if (!(dt > 0)) return [0, 0]; const run = want > 2.6, a = th == null ? 0 : angDiff(P.h, th); let o = rig.one; rig.pk = P.v; rig.fast = run;
    if (o?.k === 'turn') o = null; if (!o && P.v < .35 && want > .1) { this.go(rig, P, a, run); o = rig.one; }
    if (o?.k === 'go') return this.lead(rig, P, o, want, th, run, dt);
    if (o?.k === 'end') {
      if (want > .1) { if (Math.abs(a) < 1.15 && P.v > .75) { rig.back(P.v); o = null; } else if (P.v < .7) { this.go(rig, P, a, run); return this.lead(rig, P, rig.one, want, th, run, dt); } }
      if (o) { P.v = rig.brake(dt); if (want > .1) this.steer(P, a, 3.4, dt); return [Math.sin(P.h) * P.v * dt, Math.cos(P.h) * P.v * dt]; }
    }
    if (want < .1) { if (P.v < .12) { P.v = 0; this.w = 0; rig.rest(dt); return [0, 0]; } if (rig.halt(P.v)) { P.v = rig.brake(dt); return [Math.sin(P.h) * P.v * dt, Math.cos(P.h) * P.v * dt]; } }
    // پیچ تند: اول سرعت کم می‌شود، بعد بدن با چند قدم می‌چرخد
    const A = Math.abs(a), k = A > .7 ? Math.max(.26, 1 - (A - .7) * .55) : 1, top = Math.max(want * k, Math.min(want, 1.15)), dv = top - P.v; P.v = Math.max(0, P.v + clamp(dv, -(P.v > 2.5 ? 10 : 6) * dt, (P.v < 2 ? 5.2 : 6.4) * dt)); this.steer(P, a, P.v < 1.4 ? 4.3 : P.v < 2.6 ? 3.8 : 3.3, dt); rig.free(P.v, dt); return [Math.sin(P.h) * P.v * dt, Math.cos(P.h) * P.v * dt];
  }
  steer(P, a, m, dt) { this.w = damp(this.w, clamp(a * 7.5, -m, m), 13, dt); const d = this.w * dt; P.h += Math.abs(d) > Math.abs(a) && sg(d) === sg(a) ? a : d; }
  // راه افتادن از ایستاده؛ زاویه‌ی زیاد یعنی کلیپ چرخش و قدم
  go(rig, P, a, run) {
    const A = Math.abs(a), t = A < .6 ? 0 : A < 1.5 ? 60 : A < 2.55 ? 120 : 180, n = t ? `T${t}${a > 0 ? 'L' : 'R'}` : (run ? 'GoR' : 'GoW') + (rig.ft > 0 ? '' : '2'), I = rig.I[n]; if (!t) rig.ft = -rig.ft;
    let f = 0; const mv = i => Math.hypot(I.x?.[i] || 0, I.z[i]) > .018 || Math.abs(I.y?.[i] || 0) > .05; while (f < I.n * .4 && !mv(f + 1)) f++; const y0 = I.y?.[f] || 0, yn = I.y?.[I.n] || 0;
    rig.one = { k: 'go', n, I, f, f0: f, h0: P.h, y0, yn, ex: a - (yn - y0), t }; this.w = 0; rig.ease(.15); rig.aim({ [n]: 1 }, 0);
  }
  lead(rig, P, o, want, th, run, dt) {
    const I = o.I, at = (A, f) => A ? rig.at0i(A, f) : 0, r = o.t ? run ? 1.6 : 1.32 : run ? 1.3 : 1.18; if (want < .1 && o.f < o.f0 + 5 && !o.t && !o.j) { rig.one = null; rig.ease(.25); P.v = 0; rig.rest(dt); return [0, 0]; }
    const f0 = o.f, f1 = o.f = Math.min(I.n, f0 + dt * 30 * r), Y = f => (at(I.y, f) - o.y0) / ((o.yn - o.y0) || 1); if (th != null) { const left = angDiff(o.h0 + (o.yn - o.y0) + o.ex, th); if (Math.abs(left) < 1.6) o.ex += clamp(left, -2.6 * dt, 2.6 * dt); }
    const p = o.t ? clamp(Y(f1), 0, 1) : clamp((f1 - o.f0) / (I.n - o.f0) * 1.6, 0, 1), e = o.ex * p, H = o.h0 - o.y0 + e, dx = at(I.x, f1) - at(I.x, f0), dz = at(I.z, f1) - at(I.z, f0); P.h = o.h0 + (at(I.y, f1) - o.y0) + e;
    const X = Math.cos(H) * dx + Math.sin(H) * dz, Z = -Math.sin(H) * dx + Math.cos(H) * dz; P.v = damp(P.v, Math.hypot(X, Z) / dt, 18, dt);
    if (f1 >= I.n - 1 || o.t && p > .93 && Math.hypot(X, Z) / dt > .8 && rig.at0(I.e, f1) < .8) { const v = Math.max(P.v, run ? 1.7 : .9); rig.back(v); P.v = v; } return [X, Z];
  }
}
