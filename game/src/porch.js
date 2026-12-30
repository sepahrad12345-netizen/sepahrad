// تحویل دم در: لنگه‌ی در از خود نمای ساختمان بریده می‌شود و روی لولا می‌چرخد؛ صاحب‌خانه از راه‌پله می‌آید بیرون، بسته را از دست پیک می‌گیرد، پول می‌دهد و برمی‌گردد تو
import * as T from 'three';
import { clamp, damp, smooth } from './util.js';
import { Geo } from './geo.js';
import { armTo } from './armto.js';
import { makeHold } from './carry.js';
const V3 = T.Vector3, UP = new V3(0, 1, 0), hyp = Math.hypot, pick = a => a[Math.random() * a.length | 0], IN = .2, STEP = .412, LINT = 2.15; // کف راه‌پله، بالای پله، زیر سردر (از کف پیاده‌رو)
const wood = () => wood.m ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, side: T.DoubleSide }), hall = () => hall.m ||= new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
// ───── بریدن مستطیل در از دیوار ─────
const lerpA = (a, b, t) => ({ u: a.u + (b.u - a.u) * t, y: a.y + (b.y - a.y) * t, r: a.r.map((q, i) => q.map((v, j) => v + (b.r[i][j] - v) * t)) }), half = (L, k, v, s) => { const o = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], p = (a[k] - v) * s, q = (b[k] - v) * s; if (p >= 0) o.push(a); if (p > 0 && q < 0 || p < 0 && q > 0) o.push(lerpA(a, b, p / (p - q))); } return o; };
function geoOf(A, polys, off) { const n = polys.reduce((s, p) => s + p.length, 0), g = new T.BufferGeometry(), I = []; A.forEach(({ n: name, a }, k) => { const s = a.itemSize, arr = new a.array.constructor(n * s), int = !/^Float/.test(a.array.constructor.name); let j = 0; for (const p of polys) for (const v of p) for (let e = 0; e < s; e++) { let x = v.r[k][e]; if (off && name === 'position') x -= off[e] || 0; arr[j++] = int ? Math.round(x) : x; } g.setAttribute(name, new T.BufferAttribute(arr, s, a.normalized)); }); let b = 0; for (const p of polys) { for (let i = 1; i + 1 < p.length; i++) I.push(b, b + i, b + i + 1); b += p.length; } g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
export class Porch {
  constructor(X, h) {
    const t = new V3(h.bell[0] - h.x - h.nx * .045, 0, h.bell[2] - h.z - h.nz * .045), bo = t.length(); t.normalize(); Object.assign(this, { X, h, t, n: new V3(h.nx, 0, h.nz), y: h.put[1] - STEP, hw: bo * .695, th: 0, to: 0, om: 0, ok: false, M: [], F: [] }); this.w = this.hw - .012;
  }
  at(u, d, y = 0) { const { h, t, n } = this; return new V3(h.x + t.x * u + n.x * d, this.y + y, h.z + t.z * u + n.z * d); }
  uv(x, z) { const { h, t, n } = this, a = x - h.x, b = z - h.z; return [a * t.x + b * t.z, a * n.x + b * n.z]; }
  floor(x, z) { const d = this.uv(x, z)[1]; return d < 0 ? this.y + IN : d < .52 ? this.y + STEP : d < .86 ? this.y + .2 : this.X.W.ground(x, z); }
  // دیوار واقعی همین تکه‌ی شهر؛ اگر هنوز ساخته نشده، بعداً دوباره
  cut() {
    if (this.ok) return true; const { h, n, X } = this, x0 = -this.hw, x1 = 0, y0 = this.y + STEP - .02, y1 = this.y + LINT, c = this.at(-this.hw / 2, 0, 1.3), out = [], inn = []; for (const o of X.W.chunks) {
      if (!o.parent || !o.geometry?.index || !/^(city_|m_)/.test(o.name)) continue; const g = o.geometry, B = g.boundingBox; if (!B || c.x < B.min.x - .1 || c.x > B.max.x + .1 || c.z < B.min.z - .1 || c.z > B.max.z + .1 || c.y < B.min.y || c.y > B.max.y) continue; const A = Object.entries(g.attributes).map(([n, a]) => ({ n, a })); if (A.some(q => q.a.isInterleavedBufferAttribute || !q.a.array)) continue; const P = g.attributes.position.array, cells = g.userData.cells, I = cells ? cells.all : g.index.array, L = [], M = [], old = [];
      const dist = i => (P[i * 3] - h.x) * n.x + (P[i * 3 + 2] - h.z) * n.z, near = i => { const a = P[i * 3] - h.x, b = P[i * 3 + 2] - h.z; return a * a + b * b < 3600; }; for (let k = 0; k < I.length; k += 3) { const a = I[k], b = I[k + 1], d = I[k + 2]; if (a === b || !near(a) || Math.abs(dist(a)) > .03 || Math.abs(dist(b)) > .03 || Math.abs(dist(d)) > .03 || ((P[b * 3 + 2] - P[a * 3 + 2]) * (P[d * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[d * 3 + 2] - P[a * 3 + 2])) * -n.x + ((P[b * 3 + 1] - P[a * 3 + 1]) * (P[d * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[d * 3 + 1] - P[a * 3 + 1])) * -n.z <= 0) continue; let Q = [a, b, d].map(i => ({ u: this.uv(P[i * 3], P[i * 3 + 2])[0], y: P[i * 3 + 1], r: A.map(({ a: q }) => Array.from(q.array.subarray(i * q.itemSize, (i + 1) * q.itemSize))) })); if (Math.min(...Q.map(q => q.u)) >= x1 || Math.max(...Q.map(q => q.u)) <= x0 || Math.min(...Q.map(q => q.y)) >= y1 || Math.max(...Q.map(q => q.y)) <= y0) continue; const R = []; for (const [k2, v, s] of [['u', x0, 1], ['u', x1, -1], ['y', y0, 1], ['y', y1, -1]]) { if (Q.length < 3) break; const o2 = half(Q, k2, v, -s); if (o2.length > 2) R.push(o2); Q = half(Q, k2, v, s); } if (Q.length < 3) continue; M.push(...R); L.push(Q); old.push([k, I[k + 1], I[k + 2]]); }
      if (!L.length) continue; for (const [k] of old) I[k + 1] = I[k + 2] = I[k]; this.F.push({ o, g, I, cells, old }); this.fresh(this.F.at(-1)); out.push([o, A, M]); inn.push([o, A, L]);
    }
    if (!inn.length) return false; const sc = X.sc, stay = (o, g) => { const m = new T.Mesh(g, o.material); m.name = 'porch'; m.userData.none = o.userData.none; m.receiveShadow = true; return m; }; for (const [o, A, M] of out) if (M.length) { const m = stay(o, geoOf(A, M)); sc.add(m); this.M.push(m); }
    const H = this.at(-this.hw, 0), G = this.leaf = new T.Group(); G.position.set(H.x, 0, H.z); this.H = H; this.S = []; for (const [o, A, L] of inn) { const m = stay(o, geoOf(A, L)); m.frustumCulled = false; sc.add(m); this.M.push(m); this.S.push({ m, p: m.geometry.attributes.position.array.slice(), n: m.geometry.attributes.normal.array.slice(), k: m.geometry.attributes.normal.itemSize }); } G.add(this.back()); sc.add(G); this.M.push(G); const v = this.stairs(); sc.add(v); this.M.push(v); return this.ok = true;
  }
  fresh(f) { if (f.cells) { f.cells.was = null; const s = f.o.userData.sg; if (s) s.userData.was = null; } else { const x = f.g.index; for (const [k] of f.old) x.addUpdateRange(k, 3); x.needsUpdate = true; } }
  // چرخاندن روی لنگه حول لولا
  turn(a) { const c = Math.cos(a), s = Math.sin(a), { x, z } = this.H; for (const { m, p, n, k } of this.S) { const A = m.geometry.attributes, q = A.position.array, r = A.normal.array; for (let i = 0; i < p.length; i += 3) { const u = p[i] - x, v = p[i + 2] - z; q[i] = x + u * c + v * s; q[i + 2] = z - u * s + v * c; } for (let i = 0; i < n.length; i += k) { r[i] = n[i] * c + n[i + 2] * s; r[i + 2] = -n[i] * s + n[i + 2] * c; } A.position.needsUpdate = A.normal.needsUpdate = true; } this.leaf.rotation.y = a; }
  // پشت لنگه: چوب، لبه‌ها و دستگیره؛ مبدأ روی لولا
  back() { const g = new Geo(), { t, n, w } = this, y0 = this.y + STEP + .004, y1 = this.y + LINT - .006, P = (u, y, d) => [t.x * u + n.x * d, y, t.z * u + n.z * d], C = 0x6a3d1f, D = 0x4e2c16, T0 = -.045, q = (a, b, c, d, col) => g.quad(a, b, c, d, undefined, col); q(P(0, y0, T0), P(w, y0, T0), P(w, y1, T0), P(0, y1, T0), C); q(P(w, y0, -.001), P(w, y0, T0), P(w, y1, T0), P(w, y1, -.001), D); q(P(0, y0, -.001), P(0, y0, T0), P(0, y1, T0), P(0, y1, -.001), D); q(P(0, y0, -.001), P(w, y0, -.001), P(w, y0, T0), P(0, y0, T0), D); q(P(0, y1, -.001), P(w, y1, -.001), P(w, y1, T0), P(0, y1, T0), D);
    for (const [a, b] of [[.1, .62], [.72, 1.12], [1.22, 1.64]]) q(P(w * .14, y0 + a, T0 - .006), P(w * .86, y0 + a, T0 - .006), P(w * .86, y0 + b, T0 - .006), P(w * .14, y0 + b, T0 - .006), 0x77472a); const a = P(w - .07, y0 + .84, T0 - .05), b = P(w - .07, y0 + 1.0, T0 - .05), a0 = P(w - .07, y0 + .84, T0), b0 = P(w - .07, y0 + 1.0, T0); g.tube(...a, ...b, .011, .011, 8, 0xc3c8cb).tube(...a0, ...a, .009, .009, 6, 0xc3c8cb).tube(...b0, ...b, .009, .009, 6, 0xc3c8cb); const m = new T.Mesh(g.build(), wood()); m.castShadow = true; return m; }
  // راه‌پله: کف موزاییک، ازاره‌ی سنگی، صندوق‌های پست، پله و نرده، چراغ سقفی
  stairs() {
    const g = new Geo(), W2 = this.hw + .32, D = 2.3, H = 2.72, P = (u, y, d) => { const v = this.at(u, d, y); return [v.x, v.y, v.z]; }, q = (a, b, c, d, col, k0 = 1, k1 = 1) => g.quad(P(...a), P(...b), P(...c), P(...d), undefined, col, k0, k1), box = (u0, y0, d0, u1, y1, d1, c) => { q([u0, y0, d1], [u1, y0, d1], [u1, y1, d1], [u0, y1, d1], c); q([u0, y0, d0], [u0, y0, d1], [u0, y1, d1], [u0, y1, d0], c, .8, .8); q([u1, y0, d0], [u1, y0, d1], [u1, y1, d1], [u1, y1, d0], c, .8, .8); q([u0, y1, d0], [u1, y1, d0], [u1, y1, d1], [u0, y1, d1], c, 1.1, 1.1); };
    const N = 7, M = 6; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = -W2 + i * W2 * 2 / N, b = -W2 + (i + 1) * W2 * 2 / N, k = .62 + .3 * Math.sin(Math.PI * (j + .8) / (M + .6)); q([a, IN, -j * D / M], [b, IN, -j * D / M], [b, IN, -(j + 1) * D / M], [a, IN, -(j + 1) * D / M], (i + j) % 2 ? 0xc9c0ae : 0xa89c88, k, k); }
    const ST = 8, sd = .27, sh = .17, ed = D + ST * sd, top = IN + ST * sh; for (const s of [-W2, W2]) { q([s, IN, 0], [s, IN, -ed], [s, 1.2, -ed], [s, 1.2, 0], 0xa7957c, .6, .82); q([s, 1.2, 0], [s, 1.2, -ed], [s, H + 1.5, -ed], [s, H + 1.5, 0], 0xe8dfcb, .8, .98); q([s * .999, 1.2, 0], [s * .999, 1.2, -ed], [s * .999, 1.24, -ed], [s * .999, 1.24, 0], 0x6d5a45); }
    for (let i = 0; i < ST; i++) { const y = IN + i * sh, d = -D - i * sd, k = .9 - i * .045; q([-W2, y, d], [W2, y, d], [W2, y + sh, d], [-W2, y + sh, d], 0xb8ad9c, k * .62, k * .8); q([-W2, y + sh, d], [W2, y + sh, d], [W2, y + sh, d - sd], [-W2, y + sh, d - sd], 0xd3c9b8, k, k); q([-W2, y + sh - .03, d + .015], [W2, y + sh - .03, d + .015], [W2, y + sh, d + .015], [-W2, y + sh, d + .015], 0x8f8474, k, k); }
    q([-W2, top, -ed], [W2, top, -ed], [W2, H + 1.5, -ed], [-W2, H + 1.5, -ed], 0xdcd2bd, .62, .5); q([-W2, H, 0], [W2, H, 0], [W2, H, -D], [-W2, H, -D], 0xf1ece0, .85, .85); q([-W2, H, -D], [W2, H, -D], [W2, H + 1.45, -ed], [-W2, H + 1.45, -ed], 0xe6dfce, .7, .55);
    const r = (a, b, c = .018, col = 0x3a2a1c) => g.tube(...P(...a), ...P(...b), c, c, 8, col); r([W2 - .1, IN + .92, -D + .06], [W2 - .1, top + .86, -ed], .024, 0x7a4a26); for (let i = 0; i <= ST; i += 2) r([W2 - .1, IN + i * sh, -D - i * sd + .02], [W2 - .1, IN + i * sh + .9, -D - i * sd + .02], .011, 0x24272b);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const d = -.62 - i * .3, y = 1.36 + j * .26; box(W2 - .13, y, d - .27, W2 - .001, y + .23, d, 0x7d8790); q([W2 - .131, y + .15, d - .22], [W2 - .131, y + .15, d - .05], [W2 - .131, y + .175, d - .05], [W2 - .131, y + .175, d - .22], 0x1c1f23); } box(-.24, H - .05, -1.32, .24, H - .001, -.98, 0xffffff); q([-.23, H - .051, -1.31], [.23, H - .051, -1.31], [.23, H - .051, -.99], [-.23, H - .051, -.99], 0xfffdf2, 1.25, 1.25);
    // ضخامت دیوار دور سوراخ و لبه‌ی لنگه‌ی ثابت
    const h0 = -this.hw, y0 = STEP - .02; q([h0, y0, 0], [h0, y0, -.14], [h0, LINT, -.14], [h0, LINT, 0], 0x37322d, .9, .9); q([h0, LINT, 0], [0, LINT, 0], [0, LINT, -.14], [h0, LINT, -.14], 0x2d2925, .8, .8); q([0, y0, 0], [0, y0, -.045], [0, LINT, -.045], [0, LINT, 0], 0x4e2c16, .9, .9); q([0, y0, -.045], [this.hw, y0, -.045], [this.hw, LINT, -.045], [0, LINT, -.045], 0x5f3820, .7, .8); q([h0, y0, 0], [0, y0, 0], [0, y0, -.14], [h0, y0, -.14], 0x9b9284); q([h0, IN, -.14], [this.hw, IN, -.14], [this.hw, y0, -.14], [h0, y0, -.14], 0x9b9284, .6, .7);
    // پشت درز برش‌ها تیره است تا نور راه‌پله از لای درز نزند
    for (const [a, b, c, d] of [[h0 - .035, h0 + .012, 0, 4.6], [-.03, .03, 0, 4.6], [h0, 0, LINT - .01, LINT + .05]]) q([a, c, -.012], [b, c, -.012], [b, d, -.012], [a, d, -.012], 0x3b2c20, .7, .7); { const C = g.c; for (let i = 0; i < C.length; i++) C[i] *= .7; }
    const m = new T.Mesh(g.build(), hall()); m.name = 'porch'; return m;
  }
  // دستگیره‌ی پشت در
  knob() { const c = Math.cos(this.th), s = Math.sin(this.th), k = this.hw - .07; return this.at(-this.hw + k * c - .07 * s, -k * s - .07 * c, STEP + .92); }
  step(dt) { if (!this.leaf) return; const was = this.th; this.om += ((this.to - this.th) * (this.to ? 11 : 7) - this.om * (this.to ? 5.6 : 5)) * dt; this.om = clamp(this.om, -1.35, 1.9); this.th = clamp(this.th + this.om * dt, 0, 1.52); if (!this.to && was > .05 && this.th <= .05) this.X.snd('housec', this.far()); if (!this.to && this.th < .004) this.th = this.om = 0; const c = this.t.x * this.n.z - this.t.z * this.n.x; if (this.th !== was) this.turn(this.th * Math.sign(c || 1)); }
  far() { return hyp(this.X.P.x - this.h.x, this.X.P.z - this.h.z); }
  open(on = 1) { if (on && !this.to) this.X.snd('house', this.far()); this.to = on ? 1.42 : 0; }
  restore() { for (const f of this.F) { for (const [k, b, c] of f.old) { f.I[k + 1] = b; f.I[k + 2] = c; } if (f.o.parent) this.fresh(f); } this.F = []; for (const m of this.M) { m.removeFromParent(); m.traverse(o => o.geometry?.dispose()); } this.M = []; this.leaf = null; this.ok = false; }
}
// ───── دیدار دم در ─────
export function makePorch(X) {
  const { P, W } = X, L = new Set(); let pad = null;
  const free = h => h && !h.home && ![...L].some(m => m.h === h);
  // خانه‌ای که درش باز می‌شود
  const house = (x, z, a, b) => { let h; for (let i = 0; i < 24; i++) { h = W.house(x, z, a, b); if (free(h)) return h; } return h; };
  class Meet {
    constructor(h, o) { Object.assign(this, { h, o, t: 0, st: 'far', g: null, p: h.home ? null : new Porch(X, h) }); L.add(this); }
    // جای ایستادن پیک و جای بسته بین دو نفر
    get spot() { const q = this.p.at(-this.p.hw / 2 + .06, 1.3); return [q.x, q.z]; } hands(y = 1.36, d = .74) { const q = this.p.at(-this.p.hw / 2 + .06, d, y); return [q.x, q.y, q.z]; }
    spawn() { if (this.g) return this.g; const p = this.p, q = p.at(p.hw * .46, -.46), g = this.g = X.fare().spawn(q.x, q.z, Math.atan2(p.n.x, p.n.z), this.v ? { voice: this.v } : {}); g.fl = (x, z) => p.floor(x, z); g.y = p.y + IN; g.in = 1; g.solid = () => { }; return g; }
    // ۱: نزدیک شدن، بریدن در؛ ۲: صاحب‌خانه می‌آید؛ ۳: دم در؛ ۴: برگشت
    update(dt) {
      this.t += dt; const p = this.p, g = this.g; if (!p) return; const d = p.far(); if (!p.ok && this.st !== 'x' && d < 46 && (this.ct = (this.ct || 0) - dt) < 0) { this.ct = .7; p.cut(); } if (!g && this.st === 'far' && p.ok && d < 42) this.spawn(); p.step(dt); if (!this.g) return;
      if (this.st === 'come' && g.g) { if (this.t > .5 && !p.to) p.open(); const k = smooth(.25, .55, this.t) * (1 - smooth(1.15, 1.5, this.t)); g.pull = { at: p.knob(), w: k }; if (this.t > 1.55 && p.th > 1.05) { g.pull = null; this.st = 'out'; const a = p.at(-p.hw / 2 + .05, -.2), b = p.at(-p.hw / 2 + .06, .27); g.walk([{ x: a.x, z: a.z }, { x: b.x, z: b.z }], null, 1.05, () => { this.st = 'here'; g.to = Math.atan2(p.n.x, p.n.z); }); g.path.free = 1; } }
      if (this.st === 'here') { g.to = Math.atan2(clamp(P.x - g.x, -3, 3) + p.n.x * .6, clamp(P.z - g.z, -3, 3) + p.n.z * .6); }
      if (this.st === 'back' && g.st === 'stand' && !this.bw) { this.bw = 1; const S = [[-p.hw / 2 + .05, -.25, 1.1], [p.hw * .3, -1.45, 1.2], [p.hw * .3, -2.1, 1.2]].map(([u, e]) => p.at(u, e)); g.walk(S.map(q => ({ x: q.x, z: q.z })), null, 1.25, () => { this.st = 'in'; }); g.path.free = 1; }
      if ((this.st === 'back' || this.st === 'in') && p.to) { const e = p.uv(g.x, g.z)[1]; if (e < -p.hw - .32) p.to = 0; } if (this.st === 'in' && !p.th) this.end();
    }
    come() { if (!this.g) this.spawn(); this.st = 'come'; this.t = 0; }
    leave() { this.st = 'back'; this.t = 0; this.o = null; }
    end() { this.p?.restore(); if (this.g) X.fare().lose(this.g); this.g = null; this.st = 'x'; L.delete(this); }
  }
  const pads = on => { if (!on) { pad?.removeFromParent(); return null; } if (!pad) { const g = new Geo(); g.box(-.115, -.004, -.155, .115, .004, .155, 0x6b4a2a, 1, true).box(-.1, .004, -.14, .1, .007, .12, 0xf4f2ea, 1).box(-.035, .004, .125, .035, .014, .15, 0xb9bec2, 1); for (let i = 0; i < 6; i++) g.box(-.08, .0071, -.1 + i * .03, .03 + (i * 37 % 5) * .01, .0076, -.096 + i * .03, 0x55585c, 1); g.box(-.05, .0071, .085, .08, .0076, .088, 0x1d2f55, 1); pad = new T.Mesh(g.build(), wood()); } if (!pad.parent) X.sc.add(pad); return pad; };
  // o: { it, n, thing: 'Pizza', pay: [پول بگیر یا امضا], late(): دیر شده؟ , early }
  function* deliver(H, h0, o) {
    let h = h0, m = new Meet(h, o); const name = q => q.home ? q.home.h.name : `Pelak ${q.no}`, ring = (q, t = 0) => H.hand(t ? 'Javab nemide; dobare zang bezan' : `Zang-e ${name(q)} ro bezan`, [q.at[0], q.at[2]], 'Zang bezan', 'bell', { goal: q.bell, keep: 1, r: 1.2, snd: 'bell' }), lay = q => H.hand(`${o.thing} ro bezar jeloye dar`, [q.stand[0], q.stand[2]], 'Bezar jeloye dar', 'put', { goal: q.put, keep: 1, r: 1.5, leave: 1 });
    try {
      const R = Math.random(); let kind = o.kind || (R < .6 ? 'n' : R < .72 ? 'again' : R < .85 ? 'wrong' : 'leave'), h2 = null; if (kind === 'wrong') { for (let i = 0; i < 12 && !h2; i++) { const q = house(h.x, h.z, 12, 80); if (q !== h && !q.home && hyp(q.x - h.x, q.z - h.z) < 85) h2 = q; } if (!h2) kind = 'n'; } const ready = function* () { let t = 0; if (m.p && !(m.g?.g)) yield X.until('Aifoon...', dt => { t += dt; if (m.p.cut()) m.spawn(); return !!m.g?.g || t > 5; }, () => [m.h.at[0], m.h.at[2]]); }; if (kind === 'wrong') m.v = 'pc'; yield* o.fetch(h, 1); yield ring(h); yield* ready();
      if (kind === 'wrong') { // زنگ خانه‌ی اشتباهی
        const g = m.g; if (g?.g) { g.say(g.first('wrong')); let t = 0; yield X.until('Aifoon...', dt => (t += dt) > 1 && !g.talking || t > 5, () => [h.at[0], h.at[2]]); } m.end(); h = h2; m = new Meet(h, o); X.say(`Adres eshtebah; boro ${name(h)}`); yield ring(h); yield* ready(); }
      if (!m.p || !m.p.cut()) { yield lay(h); return 'leave'; }
      const g = m.spawn(); if (kind === 'again') { let t = 0; yield X.until('Montazer bash...', dt => (t += dt) > 3.2, () => [h.at[0], h.at[2]]); yield ring(h, 1); }
      if (kind === 'leave') { g.say(g.first('yes', 'sure'), g.first('crowd', 'busy')); let t = 0; yield X.until('Aifoon...', dt => (t += dt) > 1 && !g.talking || t > 7, () => [h.at[0], h.at[2]]); X.say('Goft bezar dam-e dar'); yield lay(h); g.say(g.first('thx2', 'thx')); m.gone = 1; return 'leave'; }
      { let t = 0, s = 0; yield X.until('Dare miad dam-e dar...', dt => { t += dt; if (t > .5 && !s) { s = 1; g.say(g.first('yes', 'sure'), g.first('coming', 'noprob')); } if (s === 1 && g.g && (t > 2.2 && !g.talking || t > 7)) { s = 2; m.come(); } if (s === 2 && m.st === 'here') { s = 3; const l = o.late?.() || 0; g.say('hi', l > 1 ? g.first('slow', 'long') : l ? g.first('long') : o.pay === 'sign' ? null : Math.random() < .4 ? g.first('nice', 'bother') : null); } return s === 3 && t > 3; }, () => m.spot); }
      yield H.hand(`${o.thing} ro bede be moshtari`, () => m.spot, `${o.thing} ro bede`, 'put', { r: 1.3, hold: 1.9, keep: 1, goal: () => m.hands(), start: () => { g.see = g.t + 6; g.H = makeHold(); g.H.hide = 1; g.H.set(o.it, o.n || 1); g.H.goal = new V3(...m.hands()); g.H.gk = 0; g.take = { t: 0, on: 0 }; }, hit: () => { g.H.hide = 0; g.take.on = 1; g.take.t1 = 0; if (o.it === 'big' || o.it === 'box') g.say(g.first('heavy')); else g.say(g.first(...pick([['thx'], ['vthx', 'thx'], ['bother', 'thx']]))); } });
      const at = () => m.hands(1.33, .74); if (o.pay === 'sign') yield H.hand('Emza begir', () => m.spot, 'Emza begir', 'give', { r: 1.3, hold: 2.6, keep: 1, goal: at, start: () => { const q = pads(1), a = at(); q.position.set(a[0], a[1] + .02, a[2]); q.rotation.set(0, Math.atan2(m.p.n.x, m.p.n.z), 0); q.rotateX(.12); q.visible = true; g.wr = { t: 0, at: new V3(...a) }; g.see = 0; }, end: () => { pads(0); g.wr = null; } });
      else yield H.hand('Pool ro begir', () => m.spot, 'Pool ro begir', 'give', { r: 1.3, hold: 2, keep: 1, goal: at, start: () => { g.hand2(.97, .5, .24); g.see = g.t + 4; g.smile = g.t + 4; if (!(o.late?.() > 0)) g.say(g.first(...pick([['keep'], ['keep'], ['cash', 'thx']]))); }, hit: () => X.snd('pp', 0) });
      g.say(g.first(...pick([['bye'], ['day', 'bye'], ['luck', 'bye'], ['wkend', 'bye']]))); m.leave(); m.gone = 1; return 'met';
    } finally { pads(0); if (!m.gone) m.end(); else if (m.st !== 'back') { const q = m; setTimeout(() => q.end(), 6e3); } }
  }
  // برعکس: فرستنده با بسته در دست از در می‌آید بیرون و آن را به پیک می‌دهد
  function* collect(H, h, o) {
    const m = new Meet(h, o); try {
      yield* o.fetch(h, 1); yield H.hand(`Zang-e Pelak ${h.no} ro bezan`, [h.at[0], h.at[2]], 'Zang bezan', 'bell', { goal: h.bell, r: 1.2, snd: 'bell' }); { let t = 0; if (m.p && !m.g?.g) yield X.until('Aifoon...', dt => { t += dt; if (m.p.cut()) m.spawn(); return !!m.g?.g || t > 5; }, () => [h.at[0], h.at[2]]); } const g = m.g; if (!g?.g) { yield H.hand(`${o.thing} ro bardar`, [h.stand[0], h.stand[2]], 'Bardar', 'pick', { goal: h.put, it: o.it, r: 1.5 }); return; }
      g.H = makeHold(); g.H.set(o.it, 1); g.take = { t: 1, on: 1, t1: 9 }; { let t = 0, s = 0; yield X.until('Dare miad dam-e dar...', dt => { t += dt; if (t > .4 && !s) { s = 1; g.say(g.first('yes', 'sure'), g.first('coming', 'noprob')); } if (s === 1 && (t > 2 && !g.talking || t > 7)) { s = 2; m.come(); } if (s === 2 && m.st === 'here') { s = 3; g.say('hi', g.first(...pick([['must'], ['rush', 'hurry'], ['must', 'rush']]))); } return s === 3; }, () => m.spot); }
      yield H.hand(`${o.thing} ro az ferestande begir`, () => m.spot, `${o.thing} ro begir`, 'pick', { r: 1.3, it: o.it, goal: () => { const v = g.H.g.getWorldPosition(new V3()); return [v.x, v.y, v.z]; }, start: () => { g.H.set(null); g.see = g.t + 4; } }); g.say(g.first('thx'), g.first('bye')); m.leave(); m.gone = 1;
    } finally { if (!m.gone) m.end(); }
  }
  function update(dt) { for (const m of [...L]) { m.update(dt); if (m.st !== 'x' && m.gone && m.p?.far() > 70) m.end(); } }
  return { deliver, collect, house, update, Porch, L, clear: () => { for (const m of [...L]) m.end(); } };
}
// دست‌های صاحب‌خانه: باز کردن در، گرفتن بسته، امضا
export function meetArms(g, dt, rt, fw) {
  if (g.pull?.w > .02) { const R = (g.pull.at.x - g.x) * rt.x + (g.pull.at.z - g.z) * rt.z > 0; armTo(g.rider, g.g, R ? 'R' : 'L', g.pull.at, g.pull.w, { curl: .7, out: .5 }); }
  const H = g.H; if (H?.k) { const T0 = g.take; T0.t += dt; if (!T0.on) H.gk = smooth(.15, .75, T0.t); else { T0.t1 += dt; H.gk = 1 - smooth(.05, .75, T0.t1); } if (T0.on || T0.t > .02) { if (!T0.on) { H.low0 = 1; } g.rider.carry(g.g, H); if (H.hide) H.g.visible = false; } }
  if (g.wr) { const Y = g.wr; Y.t += dt; const w = smooth(.2, .6, Y.t) * (1 - smooth(2.1, 2.5, Y.t)), k = Y.t * 13; armTo(g.rider, g.g, 'R', Y.at.clone().addScaledVector(UP, .045).addScaledVector(rt, .03 + Math.sin(k) * .018 * w - (Y.t - 1.2) * .03).addScaledVector(fw, -.06 + Math.cos(k * 1.7) * .01), w, { curl: .75, dir: fw.clone().addScaledVector(UP, -.55), out: .5, lean: .24 }); }
}
