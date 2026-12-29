// کلت مثل سی‌جی: توی دست راست کنار ران آویزان است، با راه رفتن و دویدن همراه دست تاب می‌خورد و فقط موقع نشانه‌گیری بالا می‌آید.
// آرنج و زانو دور لولای واقعی خودشان خم می‌شوند و چرخش مچ بین مچ و ساعد پخش می‌شود
import * as T from 'three';
import { spin } from './gait.js';
import { solveGrip } from './grip.js';
import { clamp, lerp, smooth } from './util.js';
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = v3(0, 1, 0), pq = new T.Quaternion(), mt = new T.Matrix4(), X1 = v3(1, 0, 0), wp = b => b.getWorldPosition(v3()), wq = b => b.getWorldQuaternion(new T.Quaternion());
const put = (b, w) => { b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert()).multiply(w); b.updateWorldMatrix(false, true); };
// پایه از دو جهت: x طول استخوان
const boneQ = (x, z) => { const X = x.clone().normalize(), Z = z.clone().addScaledVector(X, -z.dot(X)).normalize(); return new T.Quaternion().setFromRotationMatrix(mt.makeBasis(X, v3().crossVectors(Z, X), Z)); };
// کلت: لوله رو به d، پشت گلنگدن رو به u
const gunQ = (d, u) => { const D = d.clone().normalize(), U = u.clone().addScaledVector(D, -u.dot(D)).normalize(); return new T.Quaternion().setFromRotationMatrix(mt.makeBasis(v3().crossVectors(U, D), U, D)); };
// دو استخوان با لولای درست: a شانه یا ران، b آرنج یا زانو، c مچ؛ pole سمتی که آرنج یا زانو می‌زند بیرون
export function limb(a, b, c, goal, pole) {
  const A = wp(a), l1 = A.distanceTo(wp(b)), l2 = wp(b).distanceTo(wp(c)), D = goal.clone().sub(A), d = clamp(D.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); D.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), K = A.clone().addScaledVector(D, x).addScaledVector(P, h), G = A.clone().addScaledVector(D, d), z = v3().crossVectors(D, P);
  put(a, boneQ(K.clone().sub(A), z)); put(b, boneQ(G.sub(K), z));
}
// پیچش دست حول ساعد: نصفش را خود ساعد می‌گیرد تا مچ مثل آب‌نبات نپیچد
function hand(B, c, w, share = .5) {
  const F = B[c + 'Forearm'], H = B[c + 'Hand'], r = wq(F).invert().multiply(w), rest = c === 'R' ? 1.24 : -1.24; let t = 2 * Math.atan2(r.x, r.w) - rest; t = Math.atan2(Math.sin(t), Math.cos(t)); F.quaternion.multiply(pq.setFromAxisAngle(X1, clamp(t, -1.5, 1.5) * share)); F.updateWorldMatrix(false, true); put(H, w);
}
// حالت انگشت‌ها دور دسته یک بار برای هر شخصیت حل می‌شود
function gripOf(rd, g, gun, fw) {
  if (rd.gripC) return rd.gripC; const B = rd.B, L = [], sv = rd.saved, p0 = gun.position.clone(), q0 = gun.quaternion.clone(); for (const c of ['L', 'R']) for (const n of ['UpperArm', 'Forearm', 'Hand']) L.push([B[c + n], B[c + n].quaternion.clone()]); for (const f of rd.fingers().all) L.push([f, f.quaternion.clone()]);
  rd.saved = []; gun.position.copy(wp(B.Neck)).addScaledVector(fw, .4).addScaledVector(UP, -.03); gun.quaternion.copy(gunQ(fw, UP)); let C; try { C = solveGrip(rd, g, gun); C.iq = C.R.q.clone().invert(); } catch { C = { bad: 1 }; }
  for (const [b, q] of L) b.quaternion.copy(q); rd.saved = sv; gun.position.copy(p0); gun.quaternion.copy(q0); g.updateWorldMatrix(true, true); return rd.gripC = C;
}
// جهت کف دست: df مچ به سمت انگشت‌ها، pn رو به بیرون کف دست
function palm(rd, c, df, pn) {
  const K = rd.palmC ||= {}; let i = K[c]; const H = rd.B[c + 'Hand']; if (!i) { const F = rd.fingers()[c], at = n => F.find(o => o.userData.fk[0] === n && !o.userData.fk[1]), m = at(2) || at(1), a = at(1), b = at(4) || at(3); if (!m || !a || !b) return null; const o = wp(H), x = wp(m).sub(o).normalize(), s = wp(b).sub(wp(a)), n = v3().crossVectors(x, s).multiplyScalar(c === 'R' ? 1 : -1); i = K[c] = wq(H).invert().multiply(boneQ(x, n)).invert(); }
  return boneQ(df, pn).multiply(i);
}
// پاها و لگن برای ایستادن پشت اسلحه: o: { yaw, drop, L و R: [جلو، پهلو، زاویه‌ی نوک پا] }
function stand(rd, g, right, fw, a, o) {
  const B = rd.B, r = new T.Quaternion(), F = ['L', 'R'].map(c => [c, wp(B[c + 'Foot']), wq(B[c + 'Foot'])]); for (const n of ['LThigh', 'RThigh', 'LCalf', 'RCalf', 'LFoot', 'RFoot']) rd.saved.push([B[n], B[n].quaternion.clone()]);
  const c0 = g.getWorldPosition(v3()); g.position.y -= o.drop * a; g.position.addScaledVector(fw, (o.fwd || 0) * a); g.updateWorldMatrix(true, true); spin(B.Pelvis, r.setFromAxisAngle(UP, o.yaw * a));
  for (const [c, p, w] of F) { const [f, s, t] = o[c], x = c === 'R' ? 1 : -1, td = fw.clone().applyAxisAngle(UP, t), to = c0.clone().addScaledVector(fw, f).addScaledVector(right, x * s); to.y = p.y; const flat = boneQ(v3(0, -1, 0), v3().crossVectors(v3(0, -1, 0), td)); limb(B[c + 'Thigh'], B[c + 'Calf'], B[c + 'Foot'], p.lerp(to, a), fw.clone().lerp(td, a)); put(B[c + 'Foot'], w.slerp(flat, a)); }
}
// فاصله‌ی دو پاره‌خط با نمونه‌برداری
const gap = (a, b, p, q) => { let m = 9; const d = q.clone().sub(p), l = d.lengthSq(); for (const u of [0, .5, 1]) { const x = a.clone().lerp(b, u), t = clamp(x.clone().sub(p).dot(d) / l, 0, 1); m = Math.min(m, x.distanceTo(p.clone().addScaledVector(d, t))); } return m; };
const ONE = { yaw: .46, drop: .035, L: [-.17, .125, .8], R: [.17, .06, .05] }, TWO = { yaw: -.34, drop: .045, fwd: .02, L: [.2, .1, -.05], R: [-.17, .11, -.75] };
// هر فریم بعد از حرکت بدن. o: { m وزن نشانه‌گیری, pitch, kick, rl خشاب, dr کشیدن از کمر ۰ تا ۱، one یک‌دستی, v سرعت, t زمان, back گلنگدن }
export function gunPose(rd, g, gun, o) {
  const B = rd.B; if (!B.RHand || !B.LHand || !B.Neck || !B.RThigh || !B.LFoot) return null; g.updateWorldMatrix(true, true);
  const e = g.matrixWorld.elements, right = v3(-e[0], -e[1], -e[2]).normalize(), fw = v3(e[8], e[9], e[10]).normalize(), C = gripOf(rd, g, gun, fw); if (C.bad) return null;
  const r = new T.Quaternion(), L = rd.saved, S = (n, ax, a) => { if (B[n] && a) spin(B[n], r.setFromAxisAngle(ax, a)); }, m = smooth(0, 1, o.m), one = o.one, still = 1 - smooth(.25, 1.1, o.v || 0), k = o.kick || 0, pitch = o.pitch || 0, clav = c => B[c + 'UpperArm'].parent;
  for (const n of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'RUpperArm', 'RForearm', 'RHand', 'LUpperArm', 'LForearm', 'LHand']) if (B[n]) L.push([B[n], B[n].quaternion.clone()]); for (const f of rd.fingers().all) L.push([f, f.quaternion.clone()]); for (const c of ['R', 'L']) L.push([clav(c), clav(c).quaternion.clone()]);
  const RA = [B.RUpperArm, B.RForearm, B.RHand], LA = [B.LUpperArm, B.LForearm, B.LHand], get = A => A.map(b => b.quaternion.clone()), set = (A, q) => { A.forEach((b, i) => b.quaternion.copy(q[i])); A[0].updateWorldMatrix(false, true); }, mix = (A, q, w) => { A.forEach((b, i) => b.quaternion.slerp(q[i], w)); A[0].updateWorldMatrix(false, true); };
  // ───── تنه و پا: موقع نشانه‌گیری پاها باز، زانو کمی خم، شانه‌ی دستِ تیر جلو و سر رو به هدف
  if (m > .005) {
    const sl = m * still; if (sl > .01) stand(rd, g, right, fw, sl, one ? ONE : TWO); const Y = (one ? lerp(.62, .84, still) : lerp(-.24, -.42, still)) * m, Yp = (one ? ONE : TWO).yaw * sl, Ys = Y - Yp;
    S('Spine', UP, Ys * .3); S('Spine1', UP, Ys * .4); S('Spine2', UP, Ys * .3); S('Spine', right, (one ? -.02 : -.06) * m); S('Spine1', right, (pitch * .28 - (one ? .03 : .07) + k * .06) * m); if (one) S('Spine1', UP, -k * .05 * m);
    S('Neck', UP, -Y * .5); S('Head', UP, -Y * .46); S('Neck', right, pitch * .22 * m); S('Head', right, (pitch * .3 - .02) * m); S('Head', fw, (one ? .05 : .11) * m); r.setFromAxisAngle(UP, .13 * m); spin(clav('R'), r); r.setFromAxisAngle(fw, -.1 * m); spin(clav('R'), r); if (!one) { r.setFromAxisAngle(UP, -.16 * m); spin(clav('L'), r); }
  }
  const from = get(RA), fromL = get(LA);
  // ───── آویزان: دست از حرکت بدن می‌آید، فقط مچ دور دسته می‌نشیند و کلت از پا فاصله می‌گیرد
  const hang = () => { const el = wp(B.RForearm), fd = wp(B.RHand).sub(el).normalize(), s = smooth(.3, .85, fd.dot(fw)), ff = fw.clone().multiplyScalar(1 - s).addScaledVector(UP, s); ff.addScaledVector(fd, -ff.dot(fd)).normalize(); const be = lerp(.2, -.12, s), d = fd.clone().multiplyScalar(Math.cos(be)).addScaledVector(ff, Math.sin(be)), side = right.clone().multiplyScalar(-1), u = ff.clone().addScaledVector(side, lerp(.3, .1, s)); hand(B, 'R', gunQ(d, u).multiply(C.R.q)); };
  S('RUpperArm', fw, -.05); const f0 = B.RForearm.quaternion.clone(); hang(); { const Q = wq(B.RHand).multiply(C.iq), p = wp(B.RHand).sub(C.R.p.clone().applyQuaternion(Q)), D = v3(0, 0, 1).applyQuaternion(Q), a = p.clone().addScaledVector(v3(0, 1, 0).applyQuaternion(Q), -.05), b = p.clone().addScaledVector(D, .13), h = wp(B.RThigh), kn = wp(B.RCalf), ft = wp(B.RFoot), gp = Math.min(gap(a, b, h, kn) - .115, gap(a, b, kn, ft) - .085); if (gp < 0) { S('RUpperArm', fw, -clamp(-gp / .5, 0, .3)); B.RForearm.quaternion.copy(f0); hang(); } }
  // ───── کشیدن از کمر: دست می‌رود پشت کمر سمت راست و با کلت برمی‌گردد
  const dr = o.dr ?? 1, dw = dr < 1 ? Math.sin(Math.PI * clamp(dr, 0, 1)) ** .8 : 0; if (dw > .01) { const q1 = get(RA), hp = wp(B.RThigh).addScaledVector(right, .15).addScaledVector(UP, .1).addScaledVector(fw, -.12), Q = gunQ(v3().addScaledVector(UP, -.95).addScaledVector(fw, .1).addScaledVector(right, -.1), fw.clone().addScaledVector(right, -.25)); limb(...RA, hp, fw.clone().multiplyScalar(-1).addScaledVector(right, .75)); hand(B, 'R', Q.multiply(C.R.q)); const q2 = get(RA); set(RA, q1); mix(RA, q2, dw); }
  // ───── نشانه‌گیری
  const d = fw.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(UP, Math.sin(pitch)), u2 = v3().crossVectors(right, d).normalize(), t = o.t || 0, n = wp(B.Neck); let P = null, Q = null;
  if (m > .005) {
    const q1 = get(RA); set(RA, from); const sh = wp(B.RUpperArm), len = sh.distanceTo(wp(B.RForearm)) + wp(B.RForearm).distanceTo(wp(B.RHand)), ca = one ? .15 : .03, gd = d.clone().multiplyScalar(Math.cos(k * .36)).addScaledVector(u2, Math.sin(k * .36)), U = u2.clone().multiplyScalar(Math.cos(ca)).addScaledVector(right, -Math.sin(ca)); Q = gunQ(gd, U);
    const eye = n.clone().addScaledVector(UP, (one ? .075 : .1) + pitch * .04 + Math.sin(t * 1.7) * .0045).addScaledVector(right, (one ? .1 : .02) + Math.sin(t * 1.1) * .004), w0 = C.R.p.clone().applyQuaternion(Q), a = eye.clone().add(w0).sub(sh), ad = a.dot(d), ext = -ad + Math.sqrt(Math.max(.02, ad * ad - a.lengthSq() + (len * (one ? .972 : .95)) ** 2)); P = eye.addScaledVector(d, ext - k * .075).addScaledVector(u2, k * .05);
    limb(...RA, P.clone().add(w0), v3(0, -1, 0).addScaledVector(right, one ? .5 : .4)); hand(B, 'R', Q.clone().multiply(C.R.q)); const q2 = get(RA); set(RA, q1); mix(RA, q2, m);
    if (!one) { limb(...LA, P.clone().add(C.L.p.clone().applyQuaternion(Q)), v3(0, -1, 0).addScaledVector(right, -.45)); hand(B, 'L', Q.clone().multiply(C.L.q)); const q3 = get(LA); set(LA, fromL); mix(LA, q3, m); for (const [b, q] of C.L.f) b.quaternion.slerp(q, m); }
    else { S('LUpperArm', fw, .1 * m); S('LForearm', right, .22 * m); }
  }
  // ───── خشاب: کلت جلوی سینه، دست چپ خشاب را از کمر می‌آورد، جا می‌زند و گلنگدن را می‌کشد
  const rl = o.rl || 0; let back = o.back || 0, mag = null; if (rl > 0 && rl < 1) {
    const w = smooth(0, .13, rl) * (1 - smooth(.88, 1, rl)), P1 = n.clone().addScaledVector(fw, .33).addScaledVector(UP, -.17).addScaledVector(right, .07), Q1 = gunQ(fw.clone().multiplyScalar(.78).addScaledVector(UP, .5).addScaledVector(right, -.34), UP.clone().multiplyScalar(.8).addScaledVector(right, .5).addScaledVector(fw, -.3)); const q1 = get(RA); limb(...RA, P1.clone().add(C.R.p.clone().applyQuaternion(Q1)), v3(0, -1, 0).addScaledVector(right, .6)); hand(B, 'R', Q1.clone().multiply(C.R.q)); const q2 = get(RA); set(RA, q1); mix(RA, q2, w);
    const HQ = wq(B.RHand).multiply(C.iq), HP = wp(B.RHand).sub(C.R.p.clone().applyQuaternion(HQ)), G = (x, y, z) => v3(x, y, z).applyQuaternion(HQ), ax = G(0, -.973, -.23), well = HP.clone().add(G(0, -.056, -.0435)), hip = wp(B.LThigh).addScaledVector(right, -.13).addScaledVector(UP, .08).addScaledVector(fw, .05), below = well.clone().addScaledVector(ax, .19), top = HP.clone().add(G(0, .03, -.03));
    const c1 = smooth(.42, .64, rl), c2 = smooth(.64, .7, rl), c3 = smooth(.72, .79, rl), c4 = smooth(.79, .85, rl), at = hip.clone().lerp(below, c1).lerp(well, c2); if (rl > .4 && rl < .71) mag = { p: at.clone(), q: gunQ(fw, UP).slerp(HQ, c1) }; const df = G(-.62, .5, .5).lerp(G(-.9, -.1, .42), c3), pn = G(-.15, .8, -.35).lerp(G(-.1, -1, 0), c3), hq = palm(rd, 'L', rl < .42 ? UP.clone().multiplyScalar(-.8).addScaledVector(fw, .5).lerp(df, c1) : df, rl < .42 ? right.clone() : pn);
    const pl = at.addScaledVector(ax, .055).lerp(top.addScaledVector(G(0, 0, -1), .05 * Math.sin(Math.PI * c4)), c3); back = Math.max(back, Math.sin(Math.PI * clamp((rl - .79) / .07, 0, 1))); const lw = smooth(0, .3, rl) * (1 - smooth(.86, 1, rl)); { const q3 = get(LA); if (hq) { const pw = wp((rd.fingers().L.find(f => f.userData.fk[0] === 2 && !f.userData.fk[1])) || B.LHand).distanceTo(wp(B.LHand)) * .75; limb(...LA, pl.addScaledVector(v3(1, 0, 0).applyQuaternion(hq), -pw), v3(0, -1, 0).addScaledVector(right, -.7)); hand(B, 'L', hq); const q4 = get(LA); set(LA, q3); mix(LA, q4, lw); for (const [b, q] of C.L.f) b.quaternion.slerp(q, lw * .8); } }
  }
  // شروع کشیدن و پایان جا گذاشتن: نرم از حالت خود بدن
  const ww = dr < 1 ? o.off ? 1 - smooth(.6, 1, dr) : smooth(0, .34, dr) : 1; if (ww < 1) { RA.forEach((b, i) => b.quaternion.slerpQuaternions(from[i], b.quaternion.clone(), ww)); RA[0].updateWorldMatrix(false, true); }
  // انگشت‌ها دور دسته؛ کلت همیشه دقیق از روی خود دست جا می‌گیرد
  const fg = dr < 1 ? smooth(.28, .5, o.off ? 1 - dr : dr) : 1; for (const [b, q] of C.R.f) b.quaternion.slerp(q, fg); g.updateWorldMatrix(true, true); const q9 = wq(B.RHand).multiply(C.iq), p9 = wp(B.RHand).sub(C.R.p.clone().applyQuaternion(q9)); gun.quaternion.copy(q9); gun.position.copy(p9); gun.slide.position.z = -back * .036; if (gun.mag) { gun.mag.visible = !!mag; if (mag) { gun.mag.position.copy(mag.p); gun.mag.quaternion.copy(mag.q); } }
  return { at: p9, d: v3(0, 0, 1).applyQuaternion(q9), up: v3(0, 1, 0).applyQuaternion(q9), right: v3(-1, 0, 0).applyQuaternion(q9), aim: P };
}
