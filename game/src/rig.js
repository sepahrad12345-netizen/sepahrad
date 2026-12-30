// حرکت بدن: راه رفتن، نرم‌دو و دویدنِ هم‌گام، با شروع، توقف و چرخشِ ضبط‌شده از آدم واقعی.
// هر کلیپِ شروع و توقف با «مسافت» جلو می‌رود نه با زمان؛ برای همین پا روی زمین سُر نمی‌خورد.
import * as T from 'three';
import { clamp, damp, smooth } from './util.js';
import { get } from './load.js';
import { reach as limb } from './gait.js';
const CLIP = {}, ACT = {}, LOOP = ['Walk', 'Jog', 'Run'], isLoop = n => n === 'Walk' || n === 'Jog' || n === 'Run' || n === 'Limp' || n === 'Hurt' || n === 'HurtR';
export const PACE = { walk: 1.6, run: 5 };
// بسته‌ی حرکت: سرآیند JSON و کواترنیون‌های ۱۶ بیتی
export const unpack = b => {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D = new Int16Array(b, 4 + n), A = {}, I = {}, K = 1 / 32767, node = x => T.PropertyBinding.sanitizeNodeName(h.names[x]);
  for (const [k, c] of Object.entries(h.C)) { const t = Float32Array.from(c.f, f => f / 30), tr = c.q.map(([i, o, l]) => new T.QuaternionKeyframeTrack(node(i) + '.quaternion', l === 1 ? [0] : t, Float32Array.from(D.subarray(o, o + l * 4), v => v * K))); tr.push(new T.VectorKeyframeTrack('Bip01_Pelvis.position', t, Float32Array.from(D.subarray(c.t[0], c.t[0] + c.f.length * 3), v => v * K * c.t[1]))); A[k] = new T.AnimationClip(k, c.n / 30, tr); const { f, q, t: _t, ...r } = c; I[k] = r; }
  A.info = I; return A;
};
export const loadActs = s => ACT[s] ||= get(`./assets/models/skins/acts_${s}.bin`).then(unpack).catch(e => { delete ACT[s]; throw e; });
export const loadGait = s => CLIP[s] ||= get(`./assets/models/skins/body_${s}.bin`).then(unpack).catch(e => { delete CLIP[s]; throw e; });
const arcP = (a, b) => { const d = Math.abs(a - b) % 1; return d > .5 ? 1 - d : d; }, qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
export class Rig {
  // هر شخصیت راه رفتن خودش را دارد: [تاب شانه، تاب دست، سهم چرخش تنه، خم آرنج]
  constructor(root, clips, gait, fem, st) { const Y = this.st = { s: [.62, .55, 1.5, 1.25], c: [.1, .16, .75, .35], p: [.26, .5, .9, 1.5], n: [.24, .3, 1, .8], g: [.62, .55, 1.5, 1.25] }[st] || [.24, .3, 1, .8]; this.wide = st === 'g' ? 1 : 0; /* غلاف یا جلیقه‌ی پهن: دست‌ها بازتر */ this.fem = !!fem; this.sg = 0; this.mx = new T.AnimationMixer(root); this.root = root; this.I = gait.info; this.nat = LOOP.map(n => this.I[n].v); this.cyc = LOOP.map(n => this.I[n].n / 30); this.acts = {}; for (const c of clips) if (!gait[c.name]) this.acts[c.name] = this.mx.clipAction(c); for (const k in gait) if (k !== 'info') this.acts[k] = this.mx.clipAction(gait[k]); this.w = {}; this.to = {}; this.ph = 0; this.k = 12; this.gnd = null; this.one = null; this.ft = 1; this.v = 0; this.pv = 0; this.ac = this.sw = this.lk = 0; this.sav = []; root.traverse(o => { const k = /Bip01[_ ]?(Spine1|Spine2|Neck|Head)$/.exec(o.name); if (k) (this.B ||= {})[k[1]] = o; }); }
  // هدف وزن‌ها؛ fade صفر یعنی فوری
  aim(to, fade) { this.to = to; this.k = fade > 0 ? 3 / fade : 1e4; }
  play(n, fade = .22, clip) { this.one = null; this.v = 0; this.still(n, fade, clip); }
  still(n, fade, clip) { if (!this.acts[n] && clip) this.acts[n] = this.mx.clipAction(clip, this.root); if (!this.acts[n]) return; if (this.to[n] !== 1 || Object.keys(this.to).length > 1) { if (!this.w[n]) this.acts[n].time = 0; this.aim({ [n]: 1 }, fade); } if (!fade) { for (const k in this.w) if (k !== n) this.acts[k].stop(); this.w = { [n]: 1 }; } } // حرکت قبلی باید خاموش شود، وگرنه نصفش روی بدن می‌ماند
  // زخمی: لنگیدن با پای تیرخورده، یا راه رفتن خسته و دویدن با دست روی شکم
  lame(v, dt, fade) { const leg = this.hurt === 'leg', na = leg ? 'Limp' : 'Hurt', A = this.I[na], B = this.I.HurtR, u = leg ? 0 : smooth(1.7, 2.7, v), hz = v / (A.v * A.n / 30 * (1 - u) + B.v * B.n / 30 * u); this.ph = (this.ph + (this.dir || 1) * dt * Math.min(hz, 1.9) + 1) % 1; const m = smooth(.05, .4, v), to = { [na]: m * (1 - u) }; if (u) to.HurtR = m * u; if (m < 1) to.Idle = 1 - m; this.aim(to, Math.max(fade, .25)); }
  loop(v, dt, fade = .2) { // سه حرکتِ هم‌گام؛ طول گام از سرعت می‌آید
    if (this.hurt && this.I.Limp) return this.lame(v, dt, fade);
    const [a, b, c] = this.nat, r = v < b ? this.fast ? 1 : smooth(1.9, 2.7, v) : 1 + smooth(3.3, 4.6, v), i = Math.min(1, Math.floor(r)), u = r - i, sp = [a, b, c], hz = v / ((sp[i] * this.cyc[i]) * (1 - u) + sp[i + 1] * this.cyc[i + 1] * u);
    this.ph = (this.ph + (this.dir || 1) * dt * hz + 1) % 1; const m = smooth(.05, .5, v), to = { [LOOP[i]]: m * (1 - u), [LOOP[i + 1]]: m * u }; if (m < 1) to.Idle = 1 - m; this.aim(to, fade);
  }
  // شروع: از ایستاده، با پای چپ و راست نوبتی
  begin(run) { const n = (run ? 'GoR' : 'GoW') + (this.ft > 0 ? '' : '2'), I = this.I[n]; this.ft = -this.ft; let f = 0; while (I.z[f + 1] < .02) f++; this.one = { k: 'go', n, I, f, r: 1.15 }; this.ease(.14); this.aim({ [n]: 1 }, 0); }
  // توقف: از بین چهار کلیپ، جایی که پای فعلی و مسافتِ ماندن جور درمی‌آید
  halt(v) {
    const run = v > 2.3, want = run ? Math.min(1.25, .3 + v * .19) : .42; let best = 9, B = null; for (const n of run ? ['EndR', 'EndR2'] : ['EndW', 'EndW2']) { const I = this.I[n]; for (let f = 0; f < I.n * .75; f++) { const left = I.z[I.n] - I.z[f]; if (left < want * .5 || left > want * 2.6) continue; const e = arcP(I.p[f], this.ph) * 5 + Math.abs(left - want) * .55 / want + (f > 0 ? 0 : .02); if (e < best) { best = e; B = { k: 'end', n, I, f }; } } }
    if (!B) return false; const c = this.slope(B.I, B.f); B.r = clamp(v / Math.max(.4, c), .8, 2); this.one = B; this.ease(run ? .16 : .2); this.aim({ [B.n]: 1 }, 0); return true;
  }
  slope(I, f) { const a = clamp(Math.floor(f) - 1, 0, I.n), b = Math.min(I.n, a + 3); return (I.z[b] - I.z[a]) / ((b - a) / 30); }
  at(I, k, f) { const i = clamp(Math.floor(f), 0, I.n), j = Math.min(I.n, i + 1); return I[k][i] + (I[k][j] - I[k][i]) * (f - i); }
  get stopping() { return this.one?.k === 'end' ? this.one : null; }
  // سرعتِ بدن در توقف از خودِ حرکت می‌آید
  brake(dt) { const o = this.one, s0 = this.at(o.I, 'z', o.f); o.r = damp(o.r, 1.2, 4, dt); o.f = Math.min(o.I.n, o.f + dt * 30 * o.r); const d = Math.max(0, this.at(o.I, 'z', o.f) - s0); if (o.f >= o.I.n - 1) { this.one = null; this.ease(.35); this.aim({ Idle: 1 }, 0); } return this.v = dt > 0 ? d / dt : 0; }
  // چرخش درجا: قدم‌ها با زاویه‌ی چرخیده جلو می‌روند
  twist(dy) { const n = dy > 0 ? 'TurnL' : 'TurnR', I = this.I[n]; if (this.one?.n !== n) { this.one = { k: 'turn', n, I, f: 10, q: 0 }; this.aim({ [n]: 1 }, .14); } const o = this.one; o.q = .16; o.f += Math.abs(dy) / 1.5 * (I.n - 26); if (o.f > I.n - 14) o.f = 12; }
  hop(n, f) { const o = this.one, I = this.I[n]; if (o?.k !== 'jump' || o.n !== n) { this.ease(.09); this.one = { k: 'jump', n, I, f }; this.aim({ [n]: 1 }, 0); } this.one.f = clamp(f, 0, I.n); }
  // وقتی فقط سرعت معلوم است (بازیکن‌های دیگر، نشانه گرفتن): شروع و توقف از روی تغییر سرعت فهمیده می‌شود و کلیپ با مسافت جلو می‌رود
  move(v, dt) {
    v = Math.abs(v); if (this.hurt && this.I.Limp) { if (this.one && this.one.k !== 'turn') { this.one = null; this.ease(.25); } if (v < .12) return this.rest(dt); this.one = null; this.v = v; return this.loop(v, dt, .25); } const o = this.one, was = this.v, W = this.w; this.pk = Math.max(v, (this.pk || 0) - dt * 3);
    if (o?.k === 'end') {
      if (v > was + dt * 1.5 && v > .9) { this.back(v); return; } const c = this.slope(o.I, o.f); o.f = Math.min(o.I.n, o.f + dt * 30 * (c > .35 && v > .3 ? clamp(v / c, .7, 1.8) : 1.15)); this.v = v; if (o.f >= o.I.n - 1) { this.one = null; this.ease(.35); this.aim({ Idle: 1 }, 0); } return;
    }
    if (o?.k === 'go') { if (v < .1 && was < .1) { this.one = null; this.ease(.25); return this.rest(dt); } const c = this.slope(o.I, o.f); o.f += dt * 30 * clamp(c > .2 ? v / c : 1.2, .8, 2); this.v = v; if (o.f >= o.I.n - 1 || v > 2.4 && o.f > o.I.n * .6) this.back(v); return; }
    this.one = null; if (v < .12) return this.rest(dt);
    if (was < .12 && (W.Idle || 0) > .7 && this.dir !== -1 && !this.quiet) { this.v = v; return this.begin(0); }
    if (this.dir !== -1 && !this.quiet && v < was && v < this.pk * .84 && was > .6 && this.halt(v)) { this.v = v; return; }
    this.v = v; this.loop(v, dt, .15);
  }
  // برگشت از شروع یا توقف به راه رفتن، از همان جای قدم
  back(v) { const o = this.one; if (o?.I.p) this.ph = this.at0(o.I.p, o.f); this.one = null; this.ease(.2); this.v = this.pk = v; this.k = 1e4; this.loop(v, 0, 0); }
  at0(A, f) { return A[clamp(Math.round(f), 0, A.length - 1)]; }
  at0i(A, f) { const i = clamp(Math.floor(f), 0, A.length - 1), j = Math.min(A.length - 1, i + 1); return A[i] + (A[j] - A[i]) * (f - i); }
  // چرخه‌ی راه رفتن و دویدن با سرعت دلخواه
  free(v, dt) { this.one = null; this.v = v; this.loop(v, dt, .15); }
  // ایستادن: پاها در کمتر از یک‌چهارم ثانیه کنار هم می‌آیند
  rest(dt) {
    const o = this.one, W = this.w; if (o?.k === 'turn' && (o.q -= dt) > 0) return; this.v = 0; this.one = null; const mv = (W.Walk || 0) + (W.Jog || 0) + (W.Run || 0) + (W.Limp || 0) + (W.Hurt || 0) + (W.HurtR || 0);
    if (mv > .05) { const q = this.ph % .5, d = (.25 - q + .5) % .5; this.ph = (this.ph + Math.min(d, dt * 1.5)) % 1; } if (this.to.Idle !== 1 || Object.keys(this.to).length > 1) this.still('Idle', this.acts.Idle && this.w.Idle ? .2 : .24);
  }
  // گذر نرم: اختلاف بدن با حرکت تازه یک‌جا برداشته و آرام صفر می‌شود؛ دو حرکت با هم قاطی نمی‌شوند، پس پا نمی‌لغزد
  ease(d = .2) { const B = this.bones || this.find(); if (!B.P || !this.raw) return; this.in = { t: 0, d, f: 1, q: this.raw.map(q => q.clone()), p: this.rawP.clone() }; }
  settle(dt) {
    const B = this.bones || this.find(); if (!B.P) return; const L = B.all, N = this.in; if (N) {
      if (N.f) { N.f = 0; N.o = L.map((b, i) => { const q = N.q[i].multiply(qa.copy(b.quaternion).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return q; }); N.p.sub(B.P.position); } N.t += dt; const u = N.t / N.d;
      if (u >= 1) this.in = null; else { const w = 1 - u * u * u * (u * (u * 6 - 15) + 10); for (let i = 0; i < L.length; i++) { this.sav.push([L[i], L[i].quaternion.clone()]); L[i].quaternion.premultiply(qa.identity().slerp(N.o[i], w)); } this.pel ||= B.P.position.clone(); B.P.position.addScaledVector(N.p, w); }
    }
    if (!this.raw) { this.raw = L.map(b => b.quaternion.clone()); this.rawP = B.P.position.clone(); } else { for (let i = 0; i < L.length; i++) this.raw[i].copy(L[i].quaternion); this.rawP.copy(B.P.position); }
  }
  // کارِ یک‌باره روی بدن (مشت، نوشیدن، بلند شدن): o = { in, out, r سرعت، from, to, mask(استخوان) → وزن، hold نگه داشتن آخر، on: [[ثانیه، تابع]] }
  tracks(clip) { const B = this.bones || this.find(), m = this.smp ||= new Map(); let S = m.get(clip); if (!S) { const by = {}; for (const b of B.all) by[b.name] = b; S = clip.tracks.map(t => { const [n, p] = t.name.split('.'); const b = by[n]; return b && { b, p, i: t.createInterpolant(new Float32Array(p === 'position' ? 3 : 4)) }; }).filter(Boolean); m.set(clip, S); } return S; }
  // حالت الان بدن (هر که ساخته باشدش) پایه‌ی گذر بعدی می‌شود
  grab() { const B = this.bones || this.find(); if (!B.P) return; this.raw ||= B.all.map(b => b.quaternion.clone()); B.all.forEach((b, i) => this.raw[i].copy(b.quaternion)); this.rawP ||= new T.Vector3(); this.rawP.copy(B.P.position); }
  act(clip, o = {}) { const S = this.tracks(clip), L = { clip, S, t: o.from || 0, w: 0, in: .12, out: .25, r: 1, to: clip.duration, ...o, n: 0 }; (this.lay ||= []).push(L); return L; }
  acting(dt) {
    const Y = this.lay; if (!Y?.length) return; const B = this.bones; for (let k = Y.length; k--;) { const L = Y[k]; L.t += dt * L.r; if (L.loop && L.t >= L.to) L.t %= L.to; while (L.on && L.n < L.on.length && L.t >= L.on[L.n][0]) L.on[L.n++][1](); const end = L.end || L.t >= L.to && !L.hold && !L.loop; L.w = clamp(L.w + (end ? -dt / L.out : dt / L.in), 0, 1); if (end && L.w <= 0) { Y.splice(k, 1); L.done?.(); } }
    for (const L of Y) { const e = L.w * L.w * (3 - 2 * L.w) * (L.k ?? 1), t = Math.min(L.t, L.to - 1e-3, L.clip.duration - 1e-3); for (const { b, p, i } of L.S) { const w = e * (L.mask ? L.mask(b.name) : 1); if (w <= 0) continue; const v = i.evaluate(t); if (p === 'position') { this.pel ||= b.position.clone(); b.position.lerp(v0.fromArray(v), w); } else { this.sav.push([b, b.quaternion.clone()]); b.quaternion.slerp(qa.fromArray(v), w); } } }
  }
  update(dt) {
    for (let i = this.sav.length; i--;) this.sav[i][0].quaternion.copy(this.sav[i][1]); this.sav.length = 0;
    const e = 1 - Math.exp(-this.k * dt), W = this.w, O = this.one; for (const n in this.to) W[n] ??= 0;
    for (const n in W) { const t = this.to[n] || 0, a = this.acts[n]; W[n] += (t - W[n]) * e; if (Math.abs(t - W[n]) < .004) W[n] = t; if (!W[n] && !t) { a.stop(); delete W[n]; continue; } if (!a.isRunning()) { a.enabled = true; a.paused = false; a.play(); } a.setEffectiveWeight(W[n]); if (isLoop(n)) { a.timeScale = 0; a.time = this.ph * a.getClip().duration; } else if (this.I[n]) { a.timeScale = 0; if (O?.n === n) a.time = Math.min(O.f / 30, a.getClip().duration - 1e-4); } }
    if (this.pel) { this.bones.P.position.copy(this.pel); this.pel = null; } this.mx.update(dt); this.settle(dt); this.acting(dt); if (this.near !== false && !this.lay?.length) this.calm(Math.min(dt, .1)); if (this.lean) this.tilt(); this.swag(dt); if (this.near !== false) this.alive(Math.min(dt, .1));
    const N = this.hd; if (N) { N.t += dt; const u = N.t / N.d, B = this.bones; if (u >= 1) this.hd = null; else { const w = 1 - u * u * (3 - 2 * u); B.all.forEach((b, i) => { this.sav.push([b, b.quaternion.clone()]); b.quaternion.slerp(N.q[i], w); }); this.pel ||= B.P.position.clone(); B.P.position.lerp(N.p, w); } }
  }
  // همین حالتِ دیده‌شده‌ی بدن نگه داشته می‌شود و آرام به حرکت بعدی می‌رسد (بعد از پیاده شدن)
  freeze(d = .32) { const B = this.bones || this.find(); if (B.P) this.hd = { t: 0, d, q: B.all.map(b => b.quaternion.clone()), p: B.P.position.clone() }; }
  // ───── جان دادن به بدن: نفس، جابه‌جا کردن وزن، نگاه به اطراف، کارهای کوچک موقع ایستادن و چسبیدن پا به زمین ─────
  find() { const B = this.bones = { F: { L: [], R: [] }, all: [] }; this.root.traverse(o => { if (/Bip01[_ ]?(Pelvis|Spine\d?|Neck|Head|[LR][_ ]?(Clavicle|UpperArm|Forearm|Hand|Thigh|Calf|Foot|Toe0|Finger\d+))$/.test(o.name)) B.all.push(o); }); this.root.traverse(o => { let k = /Bip01[_ ]?([LR])[_ ]?(Thigh|Calf|Foot|Toe0|UpperArm|Forearm|Hand|Clavicle)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else if ((k = /Bip01[_ ]?([LR])[_ ]?Finger([1-4])([12]?)$/.exec(o.name))) B.F[k[1]].push([o, +(k[3] || 0)]); else if ((k = /Bip01[_ ]?(Pelvis|Spine|Spine1|Spine2|Neck|Head)$/.exec(o.name))) B[k[1] === 'Pelvis' ? 'P' : k[1]] = o; }); B.ok = !!(B.P && B.LFoot && B.RFoot && B.LToe0 && B.RToe0 && B.LHand && B.Head); return B; }
  // چرخاندن یک استخوان حول محورهای خود بدن؛ x منفی یعنی به جلو
  tw(b, x, y, z) { if (!b || Math.abs(x) + Math.abs(y) + Math.abs(z) < .0015) return; this.sav.push([b, b.quaternion.clone()]); const top = this.root.parent; qa.identity(); for (let p = b.parent; p && p !== top; p = p.parent) qa.premultiply(p.quaternion); qb.setFromEuler(E0.set(x, y, z, 'YXZ')).multiply(qa); b.quaternion.premultiply(qb.premultiply(qa.invert())); }
  alive(dt) {
    const B = this.bones || this.find(); if (!B.ok) return; const W = this.w, idle = Math.min(1, W.Idle || 0) * (this.one ? .4 : 1), mv = Math.min(1, (W.Walk || 0) + (W.Jog || 0) + (W.Run || 0)), on = this.gnd ? 1 : 0, L = this.L ||= { t: Math.random() * 60, tire: 0, a: 0, ws: 0, wt: 1, wn: 3, yaw: 0, yt: 0, yn: 2, pt: 0, k: 0, n: 7 + Math.random() * 8, u: 0, fist: 0, dip: 0, skid: 0, ft: null };
    L.tire = clamp(L.tire + (this.v > 3 ? dt / 9 : -dt / 11), 0, 1); L.t += dt * (1.5 + L.tire * 2.6); L.a = damp(L.a, idle > .9 && !this.quiet ? 1 : 0, idle > .5 ? 2.5 : 9, dt); const a = L.a, br = Math.sin(L.t), H = this.root.parent; H.updateWorldMatrix(true, false);
    // نفس: سینه باز و بسته می‌شود، بعد از دویدن تندتر و عمیق‌تر
    const deep = (.011 + .03 * L.tire) * (.35 + .65 * Math.max(idle, .3)); this.tw(B.Spine1, L.tire * .13 * a - br * deep, 0, 0); this.tw(B.Spine2, -br * deep * .9, 0, 0); this.tw(B.LClavicle, 0, 0, br * deep * 1.1); this.tw(B.RClavicle, 0, 0, -br * deep * 1.1);
    // وزن از این پا به آن پا، نگاه آرام به اطراف
    if ((L.wn -= dt) < 0) { L.wt = -Math.sign(L.wt) * (.55 + Math.random() * .45); L.wn = 4 + Math.random() * 6; } L.ws = damp(L.ws, L.wt * a, 1.5, dt); if ((L.yn -= dt) < 0) { L.yt = Math.random() < .35 ? 0 : (Math.random() - .5) * .9; L.yp = (Math.random() - .5) * .12; L.yn = 2.6 + Math.random() * 4.4; }
    let hy = (this.eye ?? L.yt) * a, hp = (this.eye != null ? 0 : L.yp || 0) * a; if (a > .97 && this.eye == null) { if (!L.k && (L.n -= dt) < 0) { L.k = Math.random() < .6 ? 1 : 2; L.u = 0; } } else if (a < .5) L.k = 0;
    // گاهی یک نفس عمیق یا کج کردن آرام گردن؛ دست‌ها دیگر بالا نمی‌آیند تا از لباس رد نشوند
    if (L.k) { const D = [0, 4.6, 4][L.k]; L.u += dt / D; if (L.u >= 1) { L.k = 0; L.n = 12 + Math.random() * 16; } else { const e = Math.sin(Math.PI * L.u) ** 2 * a; if (L.k === 1) { this.tw(B.Spine1, -.03 * e, 0, 0); this.tw(B.Spine2, -.04 * e, 0, 0); this.tw(B.LClavicle, 0, 0, .05 * e); this.tw(B.RClavicle, 0, 0, -.05 * e); hp += .05 * e; } else this.tw(B.Neck, .05 * e, 0, Math.sin(L.u * 6.2832) * .13 * a); } }
    { const k = this.eye != null ? 3.2 : 1.9; L.yaw = damp(L.yaw, hy, k, dt); L.pt = damp(L.pt, hp, k, dt); } const s = L.ws;
    // پاها: جای هر پا قبل از تکان خوردن لگن برداشته می‌شود، بعد پا همان‌جا می‌ماند
    if (on || Math.abs(s) > .01) this.feet(B, L, dt, s);
    if (a > .01) { this.tw(B.Spine, 0, 0, s * .05); this.tw(B.Spine1, 0, L.yaw * .1, s * .02); this.tw(B.LUpperArm, -.03 * a, 0, a * .035 - s * .03); this.tw(B.RUpperArm, -.03 * a, 0, -a * .035 - s * .03); this.tw(B.LForearm, (-.1 + br * .008) * a, 0, 0); this.tw(B.RForearm, (-.14 + br * .008) * a, 0, 0); } this.tw(B.Neck, L.pt * .45, L.yaw * .4, -s * .03); this.tw(B.Head, L.pt * .55, L.yaw * .5, -s * .02);
    // مشت نیمه‌بسته موقع دویدن
    L.fist = damp(L.fist, Math.min(1, (W.Run || 0) * 1.1 + (W.Jog || 0) * .95 + (W.Walk || 0) * .46 + (W.Idle || 0) * .34 + (this.fly ? .5 : 0)), 7, dt); if (L.fist > .03 && !this.quiet) for (const c of ['L', 'R']) { const F = B.F[c]; if (F.length < 9) continue; const ax = this.curl(B, c); for (const [f, j] of F) { this.sav.push([f, f.quaternion.clone()]); f.quaternion.premultiply(qa.setFromAxisAngle(ax.get(f), L.fist * [.55, .8, .5][j])); } }
  }
  // تنه و سر صاف می‌ماند: چرخش و کج شدنِ زیادیِ کمر و گردن در راه رفتن، دویدن و مخصوصا ایستادن گرفته می‌شود
  calm(dt) {
    const B = this.bones || this.find(), W = this.w, H = this.root.parent; if (!B.ok || !H || !B.Spine2) return; H.updateWorldMatrix(true, false); const inv = qd.setFromRotationMatrix(H.matrixWorld).invert().clone(), rel = b => { b.updateWorldMatrix(true, false); return b.getWorldQuaternion(new T.Quaternion()).premultiply(inv); };
    if (!this.base) { if ((W.Idle || 0) < .999) return; this.base = [B.Spine2, B.Head].map(b => rel(b).invert()); return; }
    const O = this.one, R = Math.min(1, W.Run || 0), J = Math.min(1, W.Jog || 0), wk = Math.min(1, W.Walk || 0), end = Object.keys(W).reduce((a, n) => a + (n.startsWith('End') ? W[n] : 0), 0), go = Object.keys(W).reduce((a, n) => a + (n.startsWith('Go') ? W[n] : 0), 0), mv = Math.min(1, R + J + wk + end + go), rest = Math.min(1, (W.Idle || 0) + mv); this.cg = damp(this.cg || 0, this.fly || this.quiet ? 0 : mv > .02 ? 1 : 0, 9, dt); if (this.cg < .01 || rest < .5) return;
    // سهم باقی‌مانده: [خم جلو، چرخش، کجی]
    const mx = (a, b, c, d, e) => (a * wk + b * J + c * R + d * end + e * go) / Math.max(.05, mv), F = this.fem ? .8 : 1, keep = [mx(1, 1, .92, .8, .95), mx(.95, .95, .9, .75, .9) * F, mx(.9, .9, .85, .7, .85) * F];
    const fix = (bone, b0, on, sh, kp) => { E0.setFromQuaternion(rel(bone).multiply(b0), 'YXZ'); const c = [E0.x, E0.y, E0.z].map((v, i) => -clamp(v, -.7, .7) * (1 - kp[i]) * this.cg); for (const [b, s] of on) this.tw(b, c[0] * s, c[1] * s, c[2] * s); };
    fix(B.Spine2, this.base[0], [[B.Spine, .4], [B.Spine1, .6]], 1, keep); fix(B.Head, this.base[1], [[B.Neck, .5], [B.Head, .5]], 1, [.75, .6, .6]);
  }
  // دست و تنه همان حرکت ضبط‌شده است؛ فقط برای غلاف و جلیقه‌ی پهن، بازو کمی بازتر می‌شود تا دست از لباس رد نشود
  swag(dt) {
    const W = this.w, jr = (W.Jog || 0) + (W.Run || 0), mv = Math.min(1, (W.Walk || 0) + jr + (W.Hurt || 0)); this.sg = damp(this.sg, this.quiet || this.fly ? 0 : mv, 12, Math.min(dt, .1)); const k = this.sg; if (k < .01) return; const B = this.bones || this.find(); if (!B.ok) return;
    const ab = ((this.wide ? .15 : .035) + this.st[0] * .06) * k * (1 - .35 * Math.min(1, jr)); this.tw(B.LUpperArm, 0, 0, ab); this.tw(B.RUpperArm, 0, 0, -ab); if (this.wide) { this.tw(B.LForearm, 0, 0, -ab * .55); this.tw(B.RForearm, 0, 0, ab * .55); }
  }
  hand(B, q) { return (this.hq ||= { L: B.LHand.quaternion.clone(), R: B.RHand.quaternion.clone() })[q]; }
  // استخوان را طوری می‌چرخاند که بچه‌اش رو به جهت داده‌شده (در فضای خود بدن) باشد
  aimAt(b, ch, x, y, z, w) {
    if (!b || !ch) return; const H = this.root.parent; this.sav.push([b, b.quaternion.clone()]); b.updateWorldMatrix(true, false); ch.updateMatrix(); ch.updateMatrixWorld(true); H.getWorldQuaternion(qd); const a = b.getWorldPosition(v0), d = ch.getWorldPosition(v1).sub(a).normalize(), t = v2.set(x, y, z).normalize().applyQuaternion(qd); qa.setFromUnitVectors(d, t); if (w < 1) qa.slerp(qb.identity(), 1 - w); b.getWorldQuaternion(qb); b.parent.getWorldQuaternion(qc); b.quaternion.copy(qc.invert()).multiply(qa).multiply(qb); b.updateMatrixWorld(true);
  }
  curl(B, c) { const K = this.cx ||= {}; if (K[c]) return K[c]; const m = K[c] = new Map(), F = B.F[c], i = F.find(q => /Finger1$/.test(q[0].name))[0], p = F.find(q => /Finger4$/.test(q[0].name))[0], ax = i.getWorldPosition(new T.Vector3()).sub(p.getWorldPosition(v1)).normalize(); if (c === 'L') ax.negate(); for (const [f] of F) { f.parent.getWorldQuaternion(qa); m.set(f, ax.clone().applyQuaternion(qa.invert())); } return m; }
  feet(B, L, dt, s) {
    const H = this.root.parent, base = H.matrixWorld.elements[13], g = this.gnd, S = L.ft ||= { L: { d: 0, x: 0, z: 0, n: 0, h: 9 }, R: { d: 0, x: 0, z: 0, n: 0, h: 9 } }, T0 = {}; let low = 0, any = Math.abs(s) > .01; H.getWorldQuaternion(qb); const fw = v4.set(0, 0, 1).applyQuaternion(qb).clone(), rt = v4.set(1, 0, 0).applyQuaternion(qb).clone();
    for (const c of ['L', 'R']) {
      const F = B[c + 'Foot'], o = S[c]; o.fl = null; const A = T0[c] = { p: F.getWorldPosition(new T.Vector3()), q: F.getWorldQuaternion(new T.Quaternion()) }, t = B[c + 'Toe0'].getWorldPosition(v0), h = t.y - base; o.h = Math.min(o.h + dt * .02, h); const sp = o.px === undefined || dt <= 0 ? 0 : Math.hypot(t.x - o.px, t.z - o.pz) / dt; o.px = t.x; o.pz = t.z; o.sp = o.sp === undefined ? sp : o.sp + (sp - o.sp) * .55; const down = h < o.h + .022 && o.sp < (o.lk ? 1.25 : .8); let gx = 0, gz = 0, tilt = 0;
      if (g) { // نوک پا همان‌جا که زمین را گرفته می‌ماند
        if (down && o.lk) { gx = o.lk[0] - t.x; gz = o.lk[1] - t.z; if (Math.hypot(gx, gz) > .13) { o.lk = null; gx = o.x; gz = o.z; } else { o.x = gx; o.z = gz; } } if (down && !o.lk) { o.lk = [t.x + o.x, t.z + o.z]; if (o.up > .07) this.steps = (this.steps || 0) + 1; o.up = 0; } else if (!down) o.up = (o.up || 0) + dt; if (!down) o.lk = null; if (!o.lk) { o.x = damp(o.x, 0, 14, dt); o.z = damp(o.z, 0, 14, dt); } else { o.x = o.lk[0] - t.x; o.z = o.lk[1] - t.z; }
        const y = g(A.p.x + o.x, A.p.z + o.z) - base, y2 = g(t.x + o.x, t.z + o.z) - base, w = clamp(y, -.32, .32); if (Math.abs(y2 - y) < .012) o.fl = base + Math.max(y, y2); /* زمین صاف: لازم نیست زیر هر گوشه‌ی کفش دوباره پرسیده شود */ o.d = damp(o.d, w, 16, dt); o.n = damp(o.n, down ? clamp(Math.atan2(y2 - y, .15), -.4, .4) * (Math.abs(y2 - y) < .07 ? 1 : 0) : 0, 14, dt); tilt = o.n;
      } else { o.x = damp(o.x, 0, 14, dt); o.z = damp(o.z, 0, 14, dt); o.d = damp(o.d, 0, 12, dt); o.n = 0; o.lk = null; }
      A.p.x += o.x; A.p.z += o.z; A.p.y += o.d; if (g && Math.abs(o.d) < .3) { const un = this.under(c, A.p, A.q, o.fl === null ? g : () => o.fl); if (un > .001) { A.p.y += un; any = true; } } /* پاشنه زیر زمین نمی‌رود */ if (Math.abs(tilt) > .01) A.q.premultiply(qa.setFromAxisAngle(rt, -tilt)); low = Math.min(low, o.d); if (Math.abs(o.x) + Math.abs(o.z) + Math.abs(o.d) + Math.abs(tilt) > .002) any = true;
    }
    L.skid = damp(L.skid, 0, 5, dt); L.dip = damp(L.dip, low, 12, dt); if (!any && Math.abs(L.dip) < .003 && L.skid < .02) return;
    { const P = B.P; this.pel ||= P.position.clone(); P.parent.updateWorldMatrix(true, false); const w = P.getWorldPosition(v0).addScaledVector(rt, s * .026); w.y += L.dip - Math.abs(s) * .008 - L.skid * .1 - .004; w.addScaledVector(fw, -L.skid * .1); P.position.copy(P.parent.worldToLocal(w)); P.updateMatrixWorld(true); if (Math.abs(s) > .01) this.tw(P, 0, 0, s * -.035); }
    for (const c of ['L', 'R']) { const F = B[c + 'Foot'], th = B[c + 'Thigh'], cf = B[c + 'Calf'], A = T0[c]; for (const b of [th, cf, F]) this.sav.push([b, b.quaternion.clone()]); th.getWorldPosition(v0); cf.getWorldPosition(v1); F.getWorldPosition(v2); const po = v5.copy(v1).sub(v0).addScaledVector(v3.copy(v2).sub(v0), -.5).multiplyScalar(4).addScaledVector(fw, .25).clone(); limb(th, cf, F, A.p, po); F.parent.getWorldQuaternion(qa); F.quaternion.copy(qa.invert()).multiply(A.q); F.updateMatrixWorld(true); }
    if (g) this.toes((x, z, c) => S[c].fl ?? g(x, z));
  }
  // کفش واقعی هر مدل، یک بار از خود مدل: چهار گوشه‌ی کف در فضای استخوان پا، و پنجه (l درازا، y بلندی بند، r شیب پایه)؛ ha زاویه‌ی مچ تا پنجه
  soles() {
    if (this.sl) return this.sl; const B = this.bones || this.find(), M = []; this.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.includes(B.LFoot) && o.skeleton.bones.includes(B.LToe0)) M.push(o); }); if (!M.length) return null; const key = M[0].geometry; if (SOLE.has(key)) return this.sl = SOLE.get(key);
    const S = M[0].skeleton, R = {}, m = new T.Matrix4(), v = new T.Vector3(), at = b => { m.copy(S.boneInverses[S.bones.indexOf(b)]).invert(); return [new T.Vector3().setFromMatrixPosition(m), new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m))]; };
    for (const c of ['L', 'R']) {
      const [a, q] = at(B[c + 'Foot']), [t, tq] = at(B[c + 'Toe0']), f = t.clone().sub(a).setY(0), D = f.length() || .14, i = q.clone().invert(); f.divideScalar(D); const s = new T.Vector3(f.z, 0, -f.x), H = { d: 0, y: 9, a: 0, b: 0 }, N = { y: 9, a: 0, b: 0 }, U = { l: 0, y: 9, b: 0 };
      for (const o of M) { const J = o.skeleton.bones, x = J.indexOf(B[c + 'Foot']), y = J.indexOf(B[c + 'Toe0']), A = o.geometry.attributes, I = A.skinIndex, W = A.skinWeight; for (let n = 0; n < I.count; n++) { const g = (k, w) => k === x || k === y ? w : 0; if (g(I.getX(n), W.getX(n)) + g(I.getY(n), W.getY(n)) + g(I.getZ(n), W.getZ(n)) + g(I.getW(n), W.getW(n)) < .6) continue; v.fromBufferAttribute(A.position, n).applyMatrix4(o.bindMatrix); const h = v.y; if (h > .09) continue; v.sub(a); const d = v.dot(f), l = v.dot(s); if (d < D * .35) { H.d = Math.min(H.d, d); H.y = Math.min(H.y, h); if (h < .03) { H.a = Math.min(H.a, l); H.b = Math.max(H.b, l); } } if (Math.abs(d - D) < .03) { N.y = Math.min(N.y, h); if (h < .04) { N.a = Math.min(N.a, l); N.b = Math.max(N.b, l); } } if (d > D) { U.l = Math.max(U.l, d - D); U.y = Math.min(U.y, h); const fw = (I.getX(n) === x ? W.getX(n) : 0) + (I.getY(n) === x ? W.getY(n) : 0) + (I.getZ(n) === x ? W.getZ(n) : 0) + (I.getW(n) === x ? W.getW(n) : 0); if (fw > .3) U.b = Math.max(U.b, d - D); } } }
      const hy = H.y > 1 ? 0 : H.y, ny = N.y > 1 ? 0 : N.y, P = (d, l, y) => new T.Vector3(0, y - a.y, 0).addScaledVector(f, d).addScaledVector(s, l).applyQuaternion(i); R[c] = [P(Math.min(H.d, -.04), H.a * .85, hy), P(Math.min(H.d, -.04), H.b * .85, hy), P(D, N.a || -.045, ny), P(D, N.b || .045, ny)]; { const b = clamp(U.b, .012, .045); R[c].push(P(D + b, (N.a || -.045) * .7, ny + .018), P(D + b, (N.b || .045) * .7, ny + .018)); } R[c].toe = { l: clamp(U.l, .05, .14), y: clamp(t.y - (U.y > 1 ? 0 : U.y), 0, .06), r: v.set(1, 0, 0).applyQuaternion(tq).y }; R[c].s = s.clone().applyQuaternion(i); R[c].ha = Math.atan2(a.y - t.y, D); R[c].d = D; R[c].b = -Math.min(H.d, -.04);
    }
    SOLE.set(key, R); return this.sl = R;
  }
  // اگر مچ در p و پا با چرخش q باشد، کفش چقدر زیر زمین است
  under(c, p, q, g) { const S = this.soles(); if (!S) return 0; let d = 0; for (const v of S[c]) { v4.copy(v).applyQuaternion(q).add(p); d = Math.max(d, g(v4.x, v4.z, c) - v4.y); } return Math.min(d, .1); }
  // پنجه‌ی کفش زیر زمین نمی‌رود: وقتی پاشنه بلند است، بند پنجه روی زمین صاف می‌شود. g(x, z, پا) بلندی زمین
  toes(g, sv = this.sav) { const B = this.bones, Q = B?.LToe0 && this.soles(); if (!Q) return; for (const c of ['L', 'R']) { const t = B[c + 'Toe0']; t.updateWorldMatrix(true, false); const e = t.matrixWorld.elements, l = Math.hypot(e[0], e[1], e[2]) || 1, x = e[0] / l, y = e[1] / l, z = e[2] / l, u = Q[c].toe, k = Math.min(.8, u.r + (g(e[12] + x * u.l, e[14] + z * u.l, c) + u.y + .001 - e[13]) / u.l); if (y >= k) continue; /* جهت پنجه از پهلوی خود پا گرفته می‌شود تا وقتی پاشنه خیلی بلند است انگشت‌ها به عقب تا نخورند */ B[c + 'Foot'].getWorldQuaternion(qa); v2.copy(Q[c].s).applyQuaternion(qa); const hx = -v2.z, hz = v2.x, hh = Math.hypot(hx, hz), h = Math.hypot(x, z) || 1, m = Math.sqrt(1 - k * k), X = hh > .3 ? hx / hh : x / h, Z = hh > .3 ? hz / hh : z / h; sv.push([t, t.quaternion.clone()]); t.parent.getWorldQuaternion(qa); t.getWorldQuaternion(qb); t.quaternion.copy(qa.invert()).multiply(qc.setFromUnitVectors(v0.set(x, y, z), v1.set(X * m, k, Z * m))).multiply(qb); t.updateMatrixWorld(true); } }
  // تنه با شتاب و پیچ خم می‌شود، سر زودتر از بدن به سمت مسیر نگاه می‌کند
  body(v, yr, dt, look = 0) { if (dt <= 0) return; const a = clamp((v - this.pv) / dt, -9, 9); this.pv = v; this.ac = damp(this.ac, a, 7, dt); this.sw = damp(this.sw, clamp(v * yr, -9, 9), 7, dt); this.lk = damp(this.lk, clamp(look, -1, 1), 8, dt); this.gr = damp(this.gr || 0, this.grade || 0, 6, dt); const p = clamp(this.ac * .006, -.06, .06) + clamp(this.gr * .22, -.05, .13), r = clamp(this.sw * -.009, -.07, .07); this.lean = [p, r, this.lk]; this.root.rotation.set(p, 0, r); }
  flat() { if (!this.lean) return; this.lean = null; this.ac = this.sw = this.lk = this.pv = 0; this.root.rotation.set(0, 0, 0); }
  tilt() { const [p, r, l] = this.lean, B = this.B; if (!B || Math.abs(p) + Math.abs(r) + Math.abs(l) < .01) return; const tw = (b, x, y, z) => { if (!b) return; this.sav.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); this.root.parent.getWorldQuaternion(qb); qc.setFromEuler(E0.set(x, y, z, 'YXZ')); qb.multiply(qc).multiply(this.root.parent.getWorldQuaternion(qd).invert()); b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa)); }; tw(B.Spine2, 0, l * .08, r * -.25); tw(B.Neck, -p * .7, l * .16, -r * .45); tw(B.Head, 0, l * .16, -r * .2); }
  stop() { this.in = null; this.lay = []; this.mx.stopAllAction(); this.w = {}; this.to = {}; this.one = null; this.flat(); }
}
const SOLE = new WeakMap(), E0 = new T.Euler(), qd = new T.Quaternion(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3();
