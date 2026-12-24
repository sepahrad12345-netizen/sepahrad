// راه رفتن و دویدن: دو حرکتِ هم‌گام با وزن سرعت قاطی می‌شوند تا پا سُر نخورد و گام‌ها طبیعی بماند؛ ژست دوچرخه‌سواری هم اینجاست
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
  play(n, fade = .22, clip) { if (!this.acts[n] && clip) this.acts[n] = this.mx.clipAction(clip, this.root); if (!this.acts[n]) return; if (this.to[n] !== 1 || Object.keys(this.to).length > 1) { if (!this.w[n]) this.acts[n].time = 0; this.aim({ [n]: 1 }, fade); } if (!fade) this.w = { [n]: 1 }; }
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
const spin = (b, r) => { b.parent.getWorldQuaternion(pq); b.getWorldQuaternion(wq); b.quaternion.copy(pq.invert()).multiply(r).multiply(wq); b.updateWorldMatrix(false, true); };
const turn = (b, from, to) => spin(b, q.setFromUnitVectors(d1.copy(from).normalize(), d2.copy(to).normalize()));
function reach(a, b, c, goal, pole) { // زنجیر دو استخوانی: a شانه یا ران، b آرنج یا زانو، c مچ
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
}
