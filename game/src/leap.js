// پرش واقعی: جمع شدن زانو و عقب رفتن دست‌ها، کنده شدن، جمع شدن پا در هوا، دراز شدن پا برای فرود و گرفتن ضربه با زانو
// هم برای خود بازیکن است، هم برای بقیه‌ی بازیکن‌ها؛ همه‌ی زاویه‌ها حول محور چپ‌به‌راست بدن‌اند: منفی یعنی جلو
import * as T from 'three';
import { spin, reach } from './gait.js';
import { clamp, lerp, smooth } from './util.js';
export const GR = 12.5, JUMP = 3.95, WIND = [.17, .085], LAND = .42; // گرانش، سرعت کنده شدن، جمع شدن (درجا و دویدن)، فرود
const v = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion(), mix = (K, u) => { let i = 1; while (i < K.length - 1 && K[i][0] < u) i++; const [a, x] = K[i - 1], [b, y] = K[i], t = smooth(a, b, u); return x.map((n, k) => lerp(n, y[k], t)); };
// هر ردیف: ران، زانو، ران، زانو، بازو، بازو، آرنج، تنه (پای جلو و دست مقابلش اول می‌آیند)
const STAND = [[0, [.14, .08, .24, .12, -.5, -.34, -.75, -.03]], [.22, [-.08, .4, .2, .5, -.44, -.26, -.85, 0]], [.5, [-.78, 1.15, -.3, 1.0, -.2, .06, -.8, .16]], [.78, [-.5, .5, -.28, .46, -.06, .14, -.6, .15]], [1, [-.24, .22, -.16, .2, -.16, -.1, -.45, .1]]];
const RUN = [[0, [-1.0, 1.2, .5, .22, .5, -.72, -.9, .08]], [.3, [-1.15, 1.0, .64, .55, .6, -.74, -.8, .1]], [.6, [-.9, .5, .32, 1.05, .32, -.5, -.7, .17]], [.85, [-.6, .16, -.1, 1.15, .06, -.3, -.7, .18]], [1, [-.46, .12, -.3, 1.2, -.05, -.2, -.75, .15]]];
const FALL = [-.35, .5, -.12, .7, -.35, -.5, -.9, .18];
export class Leap {
  constructor() { this.k = null; this.side = 1; }
  // حالت: wind جمع شدن، air هوا، land فرود. u پیشرفت، run صفر تا یک، f شدت فرود
  pose(g, rider, s, dt) {
    const B = rider.B; if (!B.LThigh || !B.LFoot || !B.LUpperArm || !s) return; const L = rider.saved, run = clamp(s.run, 0, 1);
    for (const k of ['Spine', 'Spine1', 'Neck', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LFoot', 'RFoot', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]);
    g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, R = new T.Vector3(e[0], e[1], e[2]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), up = new T.Vector3(0, 1, 0), tw = (b, a, ax = R) => b && Math.abs(a) > .002 && spin(b, q.setFromAxisAngle(ax, a));
    if (s.k === 'air') {
      let A = run < .02 ? mix(STAND, s.u) : run > .98 ? mix(RUN, s.u) : mix(STAND, s.u).map((n, i) => lerp(n, mix(RUN, s.u)[i], run)); if (s.fall > 0) { const w = smooth(0, .5, s.fall), t = s.fall * 7; A = A.map((n, i) => lerp(n, FALL[i] + (i === 4 ? Math.sin(t) * .35 : i === 5 ? Math.cos(t) * .35 : 0), w)); }
      const [a, b] = this.side > 0 ? ['R', 'L'] : ['L', 'R'], w = s.w ?? 1, open = (.2 + .42 * Math.sin(Math.PI * Math.min(1, s.u * 1.12)) + (s.fall > 0 ? .7 * smooth(0, .6, s.fall) : 0)) * w;
      tw(B.Spine1 || B.Spine, A[7] * w); tw(B.Neck, -A[7] * .6 * w); tw(B[a + 'Thigh'], A[0] * w); tw(B[a + 'Calf'], A[1] * w); tw(B[b + 'Thigh'], A[2] * w); tw(B[b + 'Calf'], A[3] * w);
      tw(B[a + 'UpperArm'], A[4] * w); tw(B[b + 'UpperArm'], A[5] * w); for (const c of ['L', 'R']) { tw(B[c + 'Forearm'], A[6] * w); tw(B[c + 'UpperArm'], (c === 'L' ? 1 : -1) * open, fw); tw(B[c + 'Foot'], (s.u < .45 ? .55 * (1 - smooth(.15, .45, s.u)) : -.12) * w); } // نوک پا هنگام کنده شدن رو به پایین
      return;
    }
    // پا روی زمین ثابت، لگن پایین می‌آید
    let dip, back, lean; if (s.k === 'wind') { const c = smooth(0, 1, s.u); dip = c * lerp(.2, .1, run); back = c * lerp(.95, .35, run); lean = c * lerp(.42, .16, run); }
    else { const c = smooth(0, .24, s.u) * (1 - smooth(.3, 1, s.u)), f = clamp(s.f, .25, 1.6); dip = c * f * lerp(.2, .1, run); back = -.42 * c * f; lean = c * f * lerp(.4, .2, run); }
    if (dip < .004) return; const ft = ['L', 'R'].map(c => { const F = B[c + 'Foot']; return [c, F, F.getWorldPosition(new T.Vector3()), F.getWorldQuaternion(new T.Quaternion())]; }); g.position.y -= dip; g.position.x -= fw.x * dip * .28; g.position.z -= fw.z * dip * .28; g.updateWorldMatrix(true, true);
    const pole = new T.Vector3(); for (const [c, F, p, r] of ft) { reach(B[c + 'Thigh'], B[c + 'Calf'], F, p, pole.copy(fw).addScaledVector(R, c === 'L' ? .22 : -.22)); F.parent.getWorldQuaternion(pq); F.quaternion.copy(pq.invert()).multiply(r); F.updateWorldMatrix(false, true); }
    tw(B.Spine, lean * .5); tw(B.Spine1, lean * .6); tw(B.Neck, -lean * .75); for (const c of ['L', 'R']) { tw(B[c + 'UpperArm'], back); tw(B[c + 'UpperArm'], (c === 'L' ? 1 : -1) * Math.abs(back) * .22, fw); tw(B[c + 'Forearm'], -Math.abs(back) * .5); }
  }
  // دست روی لبه‌ی دیوار، بالا کشیدن، رد کردن پاها
  climb(g, rider, t, w) {
    const B = rider.B; if (!B.LHand || !B.LThigh) return; const L = rider.saved; for (const k of ['Spine', 'Spine1', 'Neck', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]);
    g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, R = new T.Vector3(e[0], e[1], e[2]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), tw = (b, a) => b && spin(b, q.setFromAxisAngle(R, a)), tuck = smooth(.22, .5, t) * (1 - smooth(.72, 1, t)), pull = smooth(0, .12, t) * (1 - smooth(.3, .45, t));
    tw(B.Spine, .25 * tuck); tw(B.Spine1, .3 * tuck); tw(B.Neck, -.35 * tuck - .3 * pull); tw(B.LThigh, -1.75 * tuck - .35 * pull); tw(B.LCalf, 1.9 * tuck + .7 * pull); tw(B.RThigh, -1.1 * tuck + .1 * pull); tw(B.RCalf, 1.75 * tuck + .3 * pull);
    const h = smooth(.02, .14, t) * (1 - smooth(.6, .78, t)); if (h > .01) for (const c of ['L', 'R']) { const H = B[c + 'Hand'], x = c === 'L' ? .23 : -.23, to = v.set(w[0], w[1] + .05, w[2]).addScaledVector(R, x).addScaledVector(fw, .02).clone(), a = H.getWorldPosition(new T.Vector3()); reach(B[c + 'UpperArm'], B[c + 'Forearm'], H, a.lerp(to, h), new T.Vector3(0, -.5, 0).addScaledVector(R, Math.sign(x)).addScaledVector(fw, -.5)); }
  }
}
// پرش بقیه: با رسیدن شماره‌ی تازه، همان کمان همین‌جا اجرا می‌شود تا نرم باشد
export function farLeap(o, g, dt) {
  const J = o.jp; if (!J) return 0; J.t += dt; const W = WIND[J.run ? 1 : 0], F = 2 * JUMP / GR; o.leap ||= new Leap(); o.leap.side = J.run && J.q % 2 ? -1 : 1;
  if (J.t < W) { o.leap.pose(g, o.rider, { k: 'wind', u: J.t / W, run: J.run }, dt); return 0; }
  if (J.t < W + F) { const t = J.t - W; g.position.y += JUMP * t - GR * t * t / 2; o.leap.pose(g, o.rider, { k: 'air', u: t / F, run: J.run, w: 1 }, dt); return 1; }
  const u = (J.t - W - F) / LAND; if (u >= 1) { o.jp = null; return 0; } o.leap.pose(g, o.rider, { k: 'land', u, run: J.run, f: 1 }, dt); return 0;
}
