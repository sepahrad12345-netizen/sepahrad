// راه رفتن و دویدن: دو حرکتِ هم‌گام با وزن سرعت قاطی می‌شوند تا پا سُر نخورد و گام‌ها طبیعی بماند؛ ژست دوچرخه‌سواری هم اینجاست
import { KIND as HOLDS } from './carry.js';
import * as T from 'three';
import { clamp, damp, smooth } from './util.js';
import { glb } from './load.js';
const CLIP = {}, NAT = { m: [1.5, 5.84], f: [1.53, 5.38] }; // سرعت طبیعی هر حرکت، متر بر ثانیه
export const PACE = { walk: 1.7, run: 5 };
export const loadGait = s => CLIP[s] ||= glb(`./assets/models/skins/walk_${s}.glb`).then(g => Object.fromEntries(g.animations.map(a => [a.name, a]))).catch(e => { delete CLIP[s]; throw e; });
export class Rig {
  constructor(root, clips, gait, f) { this.mx = new T.AnimationMixer(root); this.root = root; this.nat = NAT[f ? 'f' : 'm']; this.acts = {}; for (const c of clips) if (!gait[c.name]) this.acts[c.name] = this.mx.clipAction(c); for (const k in gait) this.acts[k] = this.mx.clipAction(gait[k]); this.w = {}; this.to = {}; this.ph = 0; this.k = 12; }
  // هدف وزن‌ها؛ fade صفر یعنی فوری
  aim(to, fade) { this.to = to; this.k = fade > 0 ? 3 / fade : 1e4; }
  play(n, fade = .22, clip) { if (!this.acts[n] && clip) this.acts[n] = this.mx.clipAction(clip, this.root); if (!this.acts[n]) return; if (this.to[n] !== 1 || Object.keys(this.to).length > 1) { if (!this.w[n]) this.acts[n].time = 0; this.aim({ [n]: 1 }, fade); } if (!fade) { for (const k in this.w) if (k !== n) this.acts[k].stop(); this.w = { [n]: 1 }; } } // حرکت قبلی باید خاموش شود، وگرنه نصفش روی بدن می‌ماند
  move(v, dt) {
    const m = smooth(.12, .95, v), r = smooth(2.1, 4, v), [a, b] = this.nat, A = this.acts, hz = v / a / A.Walk.getClip().duration * (1 - r) + v / b / A.Run.getClip().duration * r;
    this.ph = (this.ph + dt * Math.max(m > .02 ? .55 : 0, hz)) % 1; this.aim({ Idle: 1 - m, Walk: m * (1 - r), Run: m * r }, .22);
  }
  update(dt) {
    const e = 1 - Math.exp(-this.k * dt), W = this.w; for (const n in this.to) W[n] ??= 0;
    for (const n in W) { const t = this.to[n] || 0, a = this.acts[n]; W[n] += (t - W[n]) * e; if (Math.abs(t - W[n]) < .004) W[n] = t; if (!W[n] && !t) { a.stop(); delete W[n]; continue; } if (!a.isRunning()) { a.enabled = true; a.paused = false; a.play(); } a.setEffectiveWeight(W[n]); if (n === 'Walk' || n === 'Run') { a.timeScale = 0; a.time = this.ph * a.getClip().duration; } }
    this.mx.update(dt);
  }
  stop() { this.mx.stopAllAction(); this.w = {}; this.to = {}; }
}
// ───── دوچرخه‌سوار: دست روی فرمان، پا روی رکاب ─────
const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), d1 = new T.Vector3(), d2 = new T.Vector3(), ax = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion(), wq = new T.Quaternion();
export const spin = (b, r) => { b.parent.getWorldQuaternion(pq); b.getWorldQuaternion(wq); b.quaternion.copy(pq.invert()).multiply(r).multiply(wq); b.updateWorldMatrix(false, true); };
export const turn = (b, from, to) => spin(b, q.setFromUnitVectors(d1.copy(from).normalize(), d2.copy(to).normalize()));
export function reach(a, b, c, goal, pole) { // زنجیر دو استخوانی: a شانه یا ران، b آرنج یا زانو، c مچ
  const A = a.getWorldPosition(new T.Vector3()), B = b.getWorldPosition(v1), C = c.getWorldPosition(v2), l1 = A.distanceTo(B), l2 = B.distanceTo(C), D = v3.copy(goal).sub(A), d = clamp(D.length(), .05, (l1 + l2) * .998); D.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); ax.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const K = new T.Vector3().copy(A).addScaledVector(D, x).addScaledVector(ax, h), G = new T.Vector3().copy(A).addScaledVector(D, d);
  turn(a, B.sub(A), new T.Vector3().copy(K).sub(A)); b.getWorldPosition(v1); c.getWorldPosition(v2); turn(b, v2.sub(v1), G.sub(v1));
}
export class Rider {
  constructor(body) { this.saved = []; const B = this.B = {}; body.traverse(o => { const k = /Bip01_?\s?([LR])[_ ]?(Thigh|Calf|Foot|UpperArm|Forearm|Hand)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else { const s = /Bip01[_ ]?(Pelvis|Spine|Spine1|Spine2|Neck|Head)$/.exec(o.name); if (s) B[s[1]] = o; } }); this.body = body; }
  undo() { for (const [b, r] of this.saved) b.quaternion.copy(r); this.saved = []; }
  pose(g, c) { // g: گروه شخصیت، c: دوچرخه
    const B = this.B, L = this.saved, K = c.bike; if (!K || !B.LHand || !B.LFoot) return; for (const k of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LFoot', 'RFoot', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]);
    c.root.updateWorldMatrix(true, true); const e = c.root.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), up = new T.Vector3(e[4], e[5], e[6]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), lean = new T.Quaternion();
    K.rid = 4; for (const [k, a] of [['Pelvis', .2], ['Spine', .1], ['Spine1', .1], ['Spine2', .08], ['Neck', -.34]]) if (B[k]) spin(B[k], lean.setFromAxisAngle(right, a));
    // باسن دقیقاً روی زین؛ قد هر شخصیتی که باشد
    { const hip = B.LThigh.getWorldPosition(new T.Vector3()).add(B.RThigh.getWorldPosition(v1)).multiplyScalar(.5), to = K.seat.getWorldPosition(new T.Vector3()).addScaledVector(up, .088).addScaledVector(fw, .035); g.parent.worldToLocal(hip); g.parent.worldToLocal(to); g.position.add(to.sub(hip)); g.updateWorldMatrix(false, true); }
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1, ped = K.pedal[s].getWorldPosition(new T.Vector3()), hand = K.grip[s].getWorldPosition(new T.Vector3());
      const foot = B[s + 'Foot'], dn = s === 'L' ? K.stand : 0; foot.getWorldQuaternion(wq); const fr = wq.clone(), T0 = ped.addScaledVector(up, .1).addScaledVector(fw, -.085); if (dn > .01) T0.lerp(new T.Vector3().copy(K.seat.getWorldPosition(v1)).addScaledVector(right, .2).addScaledVector(fw, .14).setY(c.y + .135), dn); reach(B[s + 'Thigh'], B[s + 'Calf'], foot, T0, new T.Vector3().copy(fw).addScaledVector(up, .35).addScaledVector(right, x * .12));
      foot.parent.getWorldQuaternion(pq); foot.quaternion.copy(pq.invert()).multiply(q.setFromAxisAngle(right, .14 * Math.sin(K.crank.rotation.x + (x > 0 ? 0 : Math.PI)) + .1 + .3 * dn)).multiply(fr); foot.updateWorldMatrix(false, true);
      reach(B[s + 'UpperArm'], B[s + 'Forearm'], B[s + 'Hand'], hand.addScaledVector(up, .028).addScaledVector(fw, -.062).addScaledVector(right, -x * .004), new T.Vector3().copy(up).multiplyScalar(-.8).addScaledVector(right, x * .75).addScaledVector(fw, -.25));
      // کف دست رو به پایین و انگشت‌ها رو به جلو
      const H = B[s + 'Hand'], f = H.children.find(o => /Finger2$/.test(o.name)) || H.children[0]; if (f) { H.getWorldPosition(v1); f.getWorldPosition(v2); turn(H, v2.sub(v1), new T.Vector3().copy(fw).addScaledVector(up, -.42).addScaledVector(right, x * .3)); }
    }
  }
  // گرفتن جسم با دو دست جلوی شکم؛ کف دست‌ها زیر دو لبه‌ی جسم
  carry(g, H) {
    const B = this.B, L = this.saved, K = HOLDS[H.k]; H.g.visible = !!K; if (!K || !B.LHand || !B.Neck) return; if (H.g.parent !== g) g.add(H.g);
    const fs = this.fing ||= ['L', 'R'].flatMap(k => { const l = []; B[k + 'Hand']?.traverse(o => { if (/Finger[1-4]\d?$/.test(o.name)) l.push(o); }); return l; }); for (const k of ['LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]);
    g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(-e[0], -e[1], -e[2]).normalize(), up = new T.Vector3(0, 1, 0), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), n = B.Neck.getWorldPosition(new T.Vector3()), arm = B.LUpperArm.getWorldPosition(new T.Vector3()).distanceTo(B.LForearm.getWorldPosition(v1)) + v1.distanceTo(B.LHand.getWorldPosition(v2));
    const at = n.addScaledVector(up, -arm * .74 - (K.low || 0)).addScaledVector(fw, .15 + K.d / 2 + H.push * .12); if (H.gk > 0) at.lerp(H.goal, H.gk); H.g.position.copy(g.worldToLocal(at.clone()));
    for (const c of ['L', 'R']) { const x = c === 'R' ? 1 : -1, A = B[c + 'Hand'], F = i => fs.find(o => new RegExp('[_ ]?' + c + '[_ ]?Finger' + i + '$').test(o.name));
      reach(B[c + 'UpperArm'], B[c + 'Forearm'], A, at.clone().addScaledVector(up, K.up - .022).addScaledVector(right, x * (K.w / 2 - .012)).addScaledVector(fw, -.075), new T.Vector3().copy(up).multiplyScalar(-1).addScaledVector(right, x * .35).addScaledVector(fw, -.5));
      const i = F(1), m = F(2) || i, p = F(4) || F(3) || F(2); if (!i || !p || i === p) continue; const W = A.getWorldPosition(new T.Vector3()), dir = new T.Vector3().copy(fw).addScaledVector(right, -x * .42).addScaledVector(up, .03).normalize(); turn(A, m.getWorldPosition(new T.Vector3()).sub(W), dir);
      const s = i.getWorldPosition(new T.Vector3()).sub(p.getWorldPosition(new T.Vector3())), t = new T.Vector3().copy(right).multiplyScalar(x); s.addScaledVector(dir, -s.dot(dir)).normalize(); t.addScaledVector(dir, -t.dot(dir)).normalize(); const an = Math.atan2(new T.Vector3().crossVectors(s, t).dot(dir), s.dot(t)); spin(A, new T.Quaternion().setFromAxisAngle(dir, an)); }
  }
  // مشت: گارد، ضربه، برگشت. u: صفر تا یک، s: دست ضربه (۱ راست، -۱ چپ)
  punch(g, u, s, t = 0) { if (t === 3) return this.kick(g, u, s);
    const B = this.B, L = this.saved; if (!B.LHand || !B.Neck) return; const fs = this.fing ||= ['L', 'R'].flatMap(k => { const l = []; B[k + 'Hand']?.traverse(o => { if (/Finger[1-4]\d?$/.test(o.name)) l.push(o); }); return l; });
    for (const k of ['Spine', 'Spine1', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]); for (const f of fs) L.push([f, f.quaternion.clone()]);
    g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(-e[0], -e[1], -e[2]).normalize(), up = new T.Vector3(0, 1, 0), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), r = new T.Quaternion(), a = smooth(0, .16, u) * (1 - smooth(.72, 1, u)), k = smooth(.12, .34, u) * (1 - smooth(.46, .74, u));
    spin(B.Spine1, r.setFromAxisAngle(up, s * (k * [.55, .95, .4][t] - a * (t ? .3 : .12)))); if (B.Spine) spin(B.Spine, r.setFromAxisAngle(right, -.1 * a)); const n = B.Neck.getWorldPosition(new T.Vector3());
    for (const c of ['L', 'R']) { const x = c === 'R' ? 1 : -1, on = x === s ? k : 0, H = B[c + 'Hand'], to = new T.Vector3().copy(n).addScaledVector(fw, .27 + [.42, .3, .26][t] * on).addScaledVector(up, -.13 + [.09, .1, .2][t] * on - (t === 2 && x === s ? .34 * Math.sin(Math.PI * Math.min(1, u / .3)) * (1 - on) : 0)).addScaledVector(right, x * (.15 * (1 - on) + (t === 1 && x === s ? .3 * Math.sin(Math.PI * k) - .1 * on : 0))); to.lerpVectors(H.getWorldPosition(new T.Vector3()), to, a); reach(B[c + 'UpperArm'], B[c + 'Forearm'], H, to, new T.Vector3().copy(up).multiplyScalar(-1).addScaledVector(right, x * .55)); }
    for (const c of ['L', 'R']) { const H = B[c + 'Hand'], F = n => fs.find(o => new RegExp('[_ ]?' + c + '[_ ]?Finger' + n + '$').test(o.name)), i = F(1), m = F(2) || i, p = F(4) || F(3); if (!i || !p) continue; // مچ در امتداد ساعد، انگشت‌ها جمع
      const A = B[c + 'Forearm'].getWorldPosition(new T.Vector3()), W = H.getWorldPosition(new T.Vector3()), hq = H.quaternion.clone(); turn(H, m.getWorldPosition(new T.Vector3()).sub(W), W.clone().sub(A)); H.quaternion.slerpQuaternions(hq, H.quaternion.clone(), a); H.updateWorldMatrix(false, true);
      const ax2 = i.getWorldPosition(new T.Vector3()).sub(p.getWorldPosition(new T.Vector3())).normalize(); if (c === 'L') ax2.negate(); for (const f of fs) if (f.name.includes(c + '_Finger') || f.name.includes(c + ' Finger') || f.name.includes(c + 'Finger')) spin(f, r.setFromAxisAngle(ax2, (/Finger\d$/.test(f.name) ? 1.25 : 1.45) * a)); }
  }
  // لگد جلو: زانو بالا، ضربه، برگشت
  kick(g, u, s) { const B = this.B, n = s > 0 ? 'R' : 'L', o = s > 0 ? 'L' : 'R'; if (!B[n + 'Foot'] || !B.Neck) return; this.guard(g, smooth(0, .15, u) * (1 - smooth(.75, 1, u)) * .8); for (const k of ['Spine', n + 'Thigh', n + 'Calf', n + 'Foot', o + 'Thigh', o + 'Calf', o + 'Foot']) if (B[k]) this.saved.push([B[k], B[k].quaternion.clone()]); g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), up = new T.Vector3(0, 1, 0), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), a = smooth(0, .22, u) * (1 - smooth(.6, .95, u)), k = smooth(.2, .38, u) * (1 - smooth(.46, .66, u)), f = B[n + 'Foot'], hip = B[n + 'Thigh'].getWorldPosition(new T.Vector3()), to = hip.clone().addScaledVector(fw, .3 + .62 * k).addScaledVector(up, -.32 + .3 * k); spin(B.Spine, new T.Quaternion().setFromAxisAngle(right, -.3 * k)); to.lerpVectors(f.getWorldPosition(new T.Vector3()), to, a); reach(B[n + 'Thigh'], B[n + 'Calf'], f, to, new T.Vector3().copy(up).addScaledVector(fw, .5)); }
  // گارد: ساعدها جلوی صورت، کمی خمیده
  guard(g, a) { const B = this.B; if (a < .01 || !B.LHand || !B.Neck) return; for (const k of ['Spine', 'Neck', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand']) if (B[k]) this.saved.push([B[k], B[k].quaternion.clone()]); g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(-e[0], -e[1], -e[2]).normalize(), up = new T.Vector3(0, 1, 0), fw = new T.Vector3(e[8], e[9], e[10]).normalize(); spin(B.Spine, new T.Quaternion().setFromAxisAngle(right, -.2 * a)); const n = B.Neck.getWorldPosition(new T.Vector3()); for (const c of ['L', 'R']) { const x = c === 'R' ? 1 : -1, H = B[c + 'Hand'], to = n.clone().addScaledVector(fw, .24 + x * .03).addScaledVector(up, .13).addScaledVector(right, x * .085); to.lerpVectors(H.getWorldPosition(new T.Vector3()), to, a); reach(B[c + 'UpperArm'], B[c + 'Forearm'], H, to, new T.Vector3().copy(up).multiplyScalar(-1).addScaledVector(right, x * .3)); const f = H.children.find(o => /Finger2$/.test(o.name)) || H.children[0]; if (f) { const W = H.getWorldPosition(new T.Vector3()), q0 = H.quaternion.clone(); turn(H, f.getWorldPosition(new T.Vector3()).sub(W), new T.Vector3().copy(up).addScaledVector(fw, -.25)); H.quaternion.slerpQuaternions(q0, H.quaternion.clone(), a); H.updateWorldMatrix(false, true); } } }
  // زمین خوردن به پشت و بلند شدن
  fall(g, u) { const B = this.B; if (!B.LFoot || !B.LThigh) return; const d = smooth(0, .2, u) ** 1.5 * (1 - smooth(.66, .95, u)), up1 = Math.sin(Math.PI * smooth(.62, 1, u)), L = this.saved; for (const k of ['Spine', 'Neck', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]); g.rotation.order = 'YXZ'; g.rotation.x = -1.5 * d; g.position.y += .13 * d - .34 * up1 * (1 - d); g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), r = new T.Quaternion(), S = (n, ax, a) => B[n] && spin(B[n], r.setFromAxisAngle(ax, a)), im = Math.sin(Math.PI * Math.min(1, u / .3)); S('Spine', right, .35 * im + .9 * up1); S('Neck', right, .45 * im * d + .2 * up1); S('LThigh', right, -.5 * d - 1.1 * up1); S('LCalf', right, .75 * d + 1.5 * up1); S('RThigh', right, -.16 * d - .7 * up1); S('RCalf', right, .25 * d + 1.1 * up1); S('LUpperArm', fw, .75 * d); S('RUpperArm', fw, -.95 * d); S('LForearm', right, -.5 * up1); S('RForearm', right, -.5 * up1 - .2 * d); }
  // خوردن مشت: بالاتنه و سر یک لحظه عقب می‌رود
  flinch(g, u) {
    const B = this.B, L = this.saved; if (!B.Neck) return; g.updateWorldMatrix(true, true); const e = g.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), r = new T.Quaternion(), k = smooth(0, .2, u) * (1 - smooth(.35, 1, u)); for (const [n, a] of [['Spine', -.1], ['Spine1', -.12], ['Neck', -.38]]) if (B[n]) { L.push([B[n], B[n].quaternion.clone()]); spin(B[n], r.setFromAxisAngle(right, a * k)); }
  }
  // نشستن توی ماشین. S: ردیف seats.js، n: ۰ راننده، ۱ کنار، ۲ و ۳ عقب
  drive(g, c, S, n = 0) {
    const B = this.B, L = this.saved; if (!B.LHand || !B.LFoot || !S) return; { const m = this.memo; if (m && m.c === c && m.n === n && m.S === S && Math.abs(m.st - (c.steer || 0)) < .012) { for (const [b, w] of m.Q) { L.push([b, b.quaternion.clone()]); b.quaternion.copy(w); } g.position.copy(m.p); return; } } for (const k of ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LThigh', 'RThigh', 'LCalf', 'RCalf', 'LFoot', 'RFoot', 'LUpperArm', 'RUpperArm', 'LForearm', 'RForearm', 'LHand', 'RHand']) if (B[k]) L.push([B[k], B[k].quaternion.clone()]);
    const [sx, cy, hz, roof, floor, wy, wz] = S, back = n > 1 ? -.84 : 0, x0 = n === 0 || n === 2 ? sx : -sx; g.updateWorldMatrix(true, true); const e = c.cab.matrixWorld.elements, right = new T.Vector3(e[0], e[1], e[2]).normalize(), up = new T.Vector3(e[4], e[5], e[6]).normalize(), fw = new T.Vector3(e[8], e[9], e[10]).normalize(), r = new T.Quaternion(), P = (x, y, z) => c.cab.localToWorld(new T.Vector3(x, y, z));
    // تنه: از حالت فعلی تا زاویه‌ی پشتی صندلی؛ هرچه سقف کوتاه‌تر، خوابیده‌تر
    const hip = B.LThigh.getWorldPosition(new T.Vector3()).add(B.RThigh.getWorldPosition(v1)).multiplyScalar(.5), nk = B.Neck.getWorldPosition(new T.Vector3()).sub(hip), len = nk.length(), hd = .25, seat = Math.max(floor + .13, Math.min(cy + .085, roof - .03 - (len * .97 + hd))), room = roof - .03 - hd - seat, rec = clamp(Math.acos(clamp(room / len, -1, 1)) || 0, .2, .95), now = Math.atan2(-nk.dot(fw), nk.dot(up)), d = rec - now;
    for (const [k, w] of [['Pelvis', .55], ['Spine', .2], ['Spine1', .15], ['Spine2', .1]]) if (B[k]) spin(B[k], r.setFromAxisAngle(right, -d * w)); if (B.Head) { const h = B.Head.getWorldPosition(new T.Vector3()).sub(B.Neck.getWorldPosition(v1)); const a = Math.atan2(-h.dot(fw), h.dot(up)); spin(B.Neck, r.setFromAxisAngle(right, clamp(a + .12, -1, 1))); }
    B.LThigh.getWorldPosition(hip).add(B.RThigh.getWorldPosition(v1)).multiplyScalar(.5); { const to = P(x0, seat, hz + back - Math.max(0, rec - .3) * -.12); g.parent.worldToLocal(hip); g.parent.worldToLocal(to); g.position.add(to.sub(hip)); g.updateWorldMatrix(false, true); }
    const st = n ? 0 : clamp(c.steer || 0, -.6, .6) * 1.3; for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1, foot = B[s + 'Foot']; foot.getWorldQuaternion(wq); const fr = wq.clone(); reach(B[s + 'Thigh'], B[s + 'Calf'], foot, P(x0 + x * (n ? .1 : .12), floor + .1, hz + back + (n > 1 ? .5 : .66)), new T.Vector3().copy(up).addScaledVector(fw, .35).addScaledVector(right, x * .16)); foot.parent.getWorldQuaternion(pq); foot.quaternion.copy(pq.invert()).multiply(r.setFromAxisAngle(right, n ? 0 : -.35)).multiply(fr); foot.updateWorldMatrix(false, true);
      const H = B[s + 'Hand'], to = n ? P(x0 + x * .11, seat + .13, hz + back + .3) : P(x0 + x * .165 * Math.cos(st), wy + .03 - x * .165 * Math.sin(st), wz - .05); reach(B[s + 'UpperArm'], B[s + 'Forearm'], H, to, new T.Vector3().copy(up).multiplyScalar(-1).addScaledVector(right, x * .55).addScaledVector(fw, -.2));
      const f = H.children.find(o => /Finger2$/.test(o.name)) || H.children[0]; if (f) { H.getWorldPosition(v1); f.getWorldPosition(v2); turn(H, v2.sub(v1), new T.Vector3().copy(fw).addScaledVector(up, n ? -.15 : .35).addScaledVector(right, -x * .25)); }
    }
    this.memo = { c, n, S, st: c.steer || 0, p: g.position.clone(), Q: L.map(([b]) => [b, b.quaternion.clone()]) }; // تا فرمان نچرخد همین حالت می‌ماند
  }
}
