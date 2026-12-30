// چهره‌ی زنده با استخوان‌های خود صورت: پلک، نگاه، ابرو، لبخند و دهانی که با صدا باز و بسته می‌شود
import * as T from 'three';
const RX = /(?:^|[ _])(MJaw|[LR]Eye|[LR]EyeBlinkTop|[LR]EyeBlinkBottom|MUpperLip|MBottomLip|[LR]Upperlip|[LR]MouthCorner|[LR]MouthBottom|[LR]Cheek|[LR]InnerEyebrow|[LR]OuterEyebrow|MMiddleEyebrow)$/, q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3(), m4 = new T.Matrix4();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export class Face {
  constructor(root) {
    this.b = {}; root.traverse(o => { const m = o.isBone && RX.exec(o.name); if (m) { this.b[m[1]] = { o, q: o.quaternion.clone(), p: o.position.clone() }; } }); this.ok = !!(this.b.MJaw && this.b.LEyeBlinkTop);
    this.head = this.b.LEye?.o.parent; this.t = Math.random() * 4; this.nx = 1 + Math.random() * 3; this.bl = 0; this.jaw = this.smile = this.brow = this.wide = 0; this.ex = this.ey = this.tx = this.ty = 0; this.sac = 0; this.on = false;
    // پلک بالا باید تا پلک پایین بیاید: فاصله‌ی واقعی چشم خود همین چهره
    const a = this.b.LEyeBlinkTop, c = this.b.LEyeBlinkBottom; this.lid = a && c ? c.p.clone().sub(a.p) : new T.Vector3(-1.4, 0, 0);
  }
  // o: { amp بلندی صدا ۰ تا ۱، smile، brow، look نقطه‌ی نگاه در دنیا، far دور }
  step(dt, o = {}) {
    if (!this.ok) return; const B = this.b; this.on = true; this.t += dt;
    // پلک: هر چند ثانیه یک بار، گاهی دوتایی
    if (this.t > this.nx) { this.bl = 1; this.t = 0; this.nx = Math.random() < .16 ? .28 : 1.8 + Math.random() * 4.2; } this.bl = Math.max(0, this.bl - dt / .17); const lid = Math.max(o.shut || 0, Math.sin(Math.PI * Math.min(1, this.bl)) ** .7);
    this.jaw = damp(this.jaw, o.amp || 0, (o.amp || 0) > this.jaw ? 34 : 17, dt); this.smile = damp(this.smile, o.smile || 0, 5, dt); this.brow = damp(this.brow, o.brow || 0, 6, dt); this.wide = damp(this.wide, (o.amp || 0) * (.35 + .65 * Math.abs(Math.sin(this.t * 7.3))), 12, dt);
    // نگاه: چشم زودتر از سر به طرف می‌رسد؛ مدام کمی جابه‌جا می‌شود
    if ((this.sac -= dt) < 0) { this.sac = .5 + Math.random() * 1.9; const k = o.look ? .035 : .16; this.jx = (Math.random() - .5) * k * 2; this.jy = (Math.random() - .5) * k; } let tx = this.jx || 0, ty = this.jy || 0; if (o.look && this.head) { this.head.updateWorldMatrix(true, false); v.copy(B.LEye.o.position).add(B.REye.o.position).multiplyScalar(.5).applyMatrix4(this.head.matrixWorld); w.copy(o.look).sub(v); m4.copy(this.head.matrixWorld).invert(); w.transformDirection(m4); tx += clamp(Math.atan2(w.z, w.y), -.5, .5); ty += clamp(Math.atan2(w.x, w.y), -.3, .3); }
    this.ex = damp(this.ex, tx, 22, dt); this.ey = damp(this.ey, ty, 22, dt); this.put(lid);
  }
  put(lid) {
    const B = this.b, set = (n, f) => { const e = B[n]; if (!e) return; e.o.position.copy(e.p); e.o.quaternion.copy(e.q); f(e.o, e); };
    // محورهای سر: x رو به بالا، y رو به جلو، z رو به چپ
    const J = this.jaw, S = this.smile, up = (e, x, y = 0, z = 0) => { e.position.x += x; e.position.y += y; e.position.z += z; };
    set('MJaw', e => e.quaternion.premultiply(q.setFromAxisAngle(Z, .2 * J))); set('MUpperLip', e => up(e, .18 * J + .05 * S)); set('LUpperlip', e => up(e, .14 * J + .16 * S, 0, .06 * S)); set('RUpperlip', e => up(e, .14 * J + .16 * S, 0, -.06 * S));
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; set(s + 'MouthCorner', e => up(e, .42 * S - .16 * J, -.12 * S, k * (.34 * S - .22 * this.wide))); set(s + 'Cheek', e => up(e, .3 * S, .1 * S)); set(s + 'InnerEyebrow', e => up(e, .34 * this.brow)); set(s + 'OuterEyebrow', e => up(e, .26 * this.brow)); set(s + 'EyeBlinkTop', (e, r) => { e.position.addScaledVector(this.lid, clamp(lid * .93 + .1 * S - .12 * this.brow + Math.max(0, -this.ey) * .5, -.15, .95)); e.position.z = r.p.z; e.position.y += .22 * lid; }); set(s + 'EyeBlinkBottom', e => up(e, .1 * lid + .14 * S)); set(s + 'Eye', e => { e.quaternion.premultiply(q.setFromAxisAngle(X, -this.ex)).premultiply(q.setFromAxisAngle(Z, this.ey)); }); } set('MMiddleEyebrow', e => up(e, .3 * this.brow));
  }
  // برگشت به چهره‌ی ساده (وقتی دور است)
  off() { if (!this.on) return; this.on = false; for (const k in this.b) { const e = this.b[k]; e.o.position.copy(e.p); e.o.quaternion.copy(e.q); } this.jaw = this.smile = this.brow = 0; }
}
