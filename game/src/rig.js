// حرکت بدن: راه رفتن، نرم‌دو و دویدنِ هم‌گام، با شروع، توقف و چرخشِ ضبط‌شده از آدم واقعی.
// هر کلیپِ شروع و توقف با «مسافت» جلو می‌رود نه با زمان؛ برای همین پا روی زمین سُر نمی‌خورد.
import * as T from 'three';
import { clamp, damp, smooth } from './util.js';
import { get } from './load.js';
import { reach as limb } from './gait.js';
const CLIP = {}, LOOP = ['Walk', 'Jog', 'Run'], isLoop = n => n === 'Walk' || n === 'Jog' || n === 'Run';
export const PACE = { walk: 1.6, run: 5 };
export const loadGait = s => CLIP[s] ||= get(`./assets/models/skins/gait_${s}.bin`).then(b => {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D = new Int16Array(b, 4 + n), A = {}, I = {}, K = 1 / 32767, node = x => T.PropertyBinding.sanitizeNodeName(h.names[x]);
  for (const [k, c] of Object.entries(h.C)) { const t = Float32Array.from(c.f, f => f / 30), tr = c.q.map(([i, o, l]) => new T.QuaternionKeyframeTrack(node(i) + '.quaternion', l === 1 ? [0] : t, Float32Array.from(D.subarray(o, o + l * 4), v => v * K))); tr.push(new T.VectorKeyframeTrack('Bip01_Pelvis.position', t, Float32Array.from(D.subarray(c.t[0], c.t[0] + c.f.length * 3), v => v * K * c.t[1]))); A[k] = new T.AnimationClip(k, c.n / 30, tr); I[k] = { v: c.v, n: c.n, s: c.s, p: c.p, y: c.y, end: c.s?.[c.n] }; }
  A.info = I; return A;
}).catch(e => { delete CLIP[s]; throw e; });
const arcP = (a, b) => { const d = Math.abs(a - b) % 1; return d > .5 ? 1 - d : d; }, qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
export class Rig {
  // هر شخصیت راه رفتن خودش را دارد: [تاب شانه، تاب دست، سهم چرخش تنه، خم آرنج]
  constructor(root, clips, gait, fem, st) { const Y = this.st = { s: [.62, .55, 1.5, 1.25], c: [.1, .16, .75, .35], p: [.26, .5, .9, 1.5], n: [.24, .3, 1, .8], g: [.62, .55, 1.5, 1.25] }[st] || [.24, .3, 1, .8]; this.wide = st === 'g' ? 1 : 0; /* غلاف یا جلیقه‌ی پهن: دست‌ها بازتر */ this.fem = !!fem; this.sg = 0; this.mx = new T.AnimationMixer(root); this.root = root; this.I = gait.info; this.nat = LOOP.map(n => this.I[n].v); this.cyc = LOOP.map(n => this.I[n].n / 30); this.acts = {}; for (const c of clips) if (!gait[c.name]) this.acts[c.name] = this.mx.clipAction(c); for (const k in gait) if (k !== 'info') this.acts[k] = this.mx.clipAction(gait[k]); this.w = {}; this.to = {}; this.ph = 0; this.k = 12; this.gnd = null; this.one = null; this.ft = 1; this.v = 0; this.pv = 0; this.ac = this.sw = this.lk = 0; this.sav = []; root.traverse(o => { const k = /Bip01[_ ]?(Spine1|Spine2|Neck|Head)$/.exec(o.name); if (k) (this.B ||= {})[k[1]] = o; }); }
  // هدف وزن‌ها؛ fade صفر یعنی فوری
  aim(to, fade) { this.to = to; this.k = fade > 0 ? 3 / fade : 1e4; }
  play(n, fade = .22, clip) { this.one = null; this.v = 0; this.still(n, fade, clip); }
  still(n, fade, clip) { if (!this.acts[n] && clip) this.acts[n] = this.mx.clipAction(clip, this.root); if (!this.acts[n]) return; if (this.to[n] !== 1 || Object.keys(this.to).length > 1) { if (!this.w[n]) this.acts[n].time = 0; this.aim({ [n]: 1 }, fade); } if (!fade) { for (const k in this.w) if (k !== n) this.acts[k].stop(); this.w = { [n]: 1 }; } } // حرکت قبلی باید خاموش شود، وگرنه نصفش روی بدن می‌ماند
  loop(v, dt, fade = .2) { // سه حرکتِ هم‌گام؛ طول گام از سرعت می‌آید
    const [a, b, c] = this.nat, r = v < b ? smooth(1.9, 2.7, v) : 1 + smooth(3.3, 4.6, v), i = Math.min(1, Math.floor(r)), u = r - i, sp = [a, b, c], hz = v / ((sp[i] * this.cyc[i]) * (1 - u) + sp[i + 1] * this.cyc[i + 1] * u);
    this.ph = (this.ph + (this.dir || 1) * dt * hz + 1) % 1; const m = smooth(.05, .5, v), to = { [LOOP[i]]: m * (1 - u), [LOOP[i + 1]]: m * u }; if (m < 1) to.Idle = 1 - m; this.aim(to, fade);
  }
  // شروع: از ایستاده، با پای چپ و راست نوبتی
  begin(run) { const n = (run ? 'GoR' : 'GoW') + (this.ft > 0 ? '' : '2'), I = this.I[n]; this.ft = -this.ft; let f = 0; while (I.s[f + 1] < .022) f++; this.one = { k: 'go', n, I, s: I.s[f], f, f0: f }; this.aim({ [n]: 1 }, .16); }
  // توقف: از بین چهار کلیپ، جایی که پای فعلی و مسافتِ ماندن جور درمی‌آید
  halt(v) {
    const run = v > 2.3, want = run ? 1.05 : .42; let best = 9, B = null; for (const n of run ? ['EndR', 'EndR2'] : ['EndW', 'EndW2']) { const I = this.I[n]; for (let f = 0; f < I.n * .75; f++) { const left = I.end - I.s[f]; if (left < want * .5 || left > want * 2.6) continue; const e = arcP(I.p[f], this.ph) * 5 + Math.abs(left - want) * .55 / want + (f > 0 ? 0 : .02); if (e < best) { best = e; B = { k: 'end', n, I, f }; } } }
    if (!B) return false; const c = this.slope(B.I, B.f); B.r = clamp(v / Math.max(.4, c), .8, 2); this.one = B; this.aim({ [B.n]: 1 }, .14); return true;
  }
  slope(I, f) { const a = clamp(Math.floor(f) - 1, 0, I.n), b = Math.min(I.n, a + 3); return (I.s[b] - I.s[a]) / ((b - a) / 30); }
  at(I, k, f) { const i = clamp(Math.floor(f), 0, I.n), j = Math.min(I.n, i + 1); return I[k][i] + (I[k][j] - I[k][i]) * (f - i); }
  get stopping() { return this.one?.k === 'end' ? this.one : null; }
  // سرعتِ بدن در توقف از خودِ حرکت می‌آید
  brake(dt) { const o = this.one, s0 = this.at(o.I, 's', o.f); o.r = damp(o.r, 1.25, 5, dt); o.f = Math.min(o.I.n, o.f + dt * 30 * o.r); const d = Math.max(0, this.at(o.I, 's', o.f) - s0); if (o.I.end - this.at(o.I, 's', o.f) < .02 && o.f > o.I.n * .45) this.one = null; return this.v = dt > 0 ? d / dt : 0; }
  // چرخش درجا: قدم‌ها با زاویه‌ی چرخیده جلو می‌روند
  twist(dy) { const n = dy > 0 ? 'TurnL' : 'TurnR', I = this.I[n]; if (this.one?.n !== n) { this.one = { k: 'turn', n, I, f: 10, q: 0 }; this.aim({ [n]: 1 }, .14); } const o = this.one; o.q = .16; o.f += Math.abs(dy) / 1.5 * (I.n - 26); if (o.f > I.n - 14) o.f = 12; }
  // یک قدم حرکت، مثل ویدیوی ایران‌سمپ: بدون قدمِ شروع و پایانِ اضافه؛ بدن همان لحظه راه می‌افتد و همان لحظه می‌ایستد
  move(v, dt) {
    v = Math.abs(v); this.one = null; if (v < .12) return this.rest(dt); const W = this.w;
    if (this.v < .12 && (W.Walk || 0) + (W.Jog || 0) + (W.Run || 0) < .25) { this.ph = this.ft > 0 ? .19 : .69; this.ft = -this.ft; } // قدم اول از حالتی که پاها کنار هم‌اند
    this.v = v; this.loop(v, dt, .15);
  }
  // ایستادن: پاها در کمتر از یک‌چهارم ثانیه کنار هم می‌آیند
  rest(dt) {
    const o = this.one, W = this.w; if (o?.k === 'turn' && (o.q -= dt) > 0) return; this.v = 0; this.one = null; const mv = (W.Walk || 0) + (W.Jog || 0) + (W.Run || 0);
    if (mv > .05) { const q = this.ph % .5, d = (.25 - q + .5) % .5; this.ph = (this.ph + Math.min(d, dt * 1.5)) % 1; } if (this.to.Idle !== 1 || Object.keys(this.to).length > 1) this.still('Idle', this.acts.Idle && this.w.Idle ? .2 : .24);
  }
  update(dt) {
    for (let i = this.sav.length; i--;) this.sav[i][0].quaternion.copy(this.sav[i][1]); this.sav.length = 0;
    const e = 1 - Math.exp(-this.k * dt), W = this.w, O = this.one; for (const n in this.to) W[n] ??= 0;
    for (const n in W) { const t = this.to[n] || 0, a = this.acts[n]; W[n] += (t - W[n]) * e; if (Math.abs(t - W[n]) < .004) W[n] = t; if (!W[n] && !t) { a.stop(); delete W[n]; continue; } if (!a.isRunning()) { a.enabled = true; a.paused = false; a.play(); } a.setEffectiveWeight(W[n]); if (isLoop(n)) { a.timeScale = 0; a.time = this.ph * a.getClip().duration; } else if (this.I[n]) { a.timeScale = 0; if (O?.n === n) a.time = Math.min(O.f / 30, a.getClip().duration - 1e-4); } }
    if (this.pel) { this.bones.P.position.copy(this.pel); this.pel = null; } this.mx.update(dt); if (this.near !== false) this.calm(Math.min(dt, .1)); if (this.lean) this.tilt(); this.swag(dt); if (this.near !== false) this.alive(Math.min(dt, .1));
  }
  // ───── جان دادن به بدن: نفس، جابه‌جا کردن وزن، نگاه به اطراف، کارهای کوچک موقع ایستادن و چسبیدن پا به زمین ─────
  find() { const B = this.bones = { F: { L: [], R: [] } }; this.root.traverse(o => { let k = /Bip01[_ ]?([LR])[_ ]?(Thigh|Calf|Foot|Toe0|UpperArm|Forearm|Hand|Clavicle)$/.exec(o.name); if (k) B[k[1] + k[2]] = o; else if ((k = /Bip01[_ ]?([LR])[_ ]?Finger([1-4])([12]?)$/.exec(o.name))) B.F[k[1]].push([o, +(k[3] || 0)]); else if ((k = /Bip01[_ ]?(Pelvis|Spine|Spine1|Spine2|Neck|Head)$/.exec(o.name))) B[k[1] === 'Pelvis' ? 'P' : k[1]] = o; }); B.ok = !!(B.P && B.LFoot && B.RFoot && B.LToe0 && B.RToe0 && B.LHand && B.Head); return B; }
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
    const mx = (a, b, c, d, e) => (a * wk + b * J + c * R + d * end + e * go) / Math.max(.05, mv), Y = this.st[2], keep = [mx(.7, .6, .5, .3, .55), mx(.55, .5, .5, .22, .45) * (1 - R * .3 + (Y - 1) * .6), mx(.4, .4, .38, .18, .35) * Y];
    const fix = (bone, b0, on, sh, kp) => { E0.setFromQuaternion(rel(bone).multiply(b0), 'YXZ'); const c = [E0.x, E0.y, E0.z].map((v, i) => -clamp(v, -.7, .7) * (1 - kp[i]) * this.cg); for (const [b, s] of on) this.tw(b, c[0] * s, c[1] * s, c[2] * s); };
    fix(B.Spine2, this.base[0], [[B.Spine, .4], [B.Spine1, .6]], 1, keep); fix(B.Head, this.base[1], [[B.Neck, .5], [B.Head, .5]], 1, [.35, .3, .3]);
  }
  // حالت بدن و دست از روی ویدیوی ایران‌سمپ. راه رفتن: سینه صاف، دست‌ها کمی باز از بدن با آرنج نیمه‌خم. دویدن: تنه کمی جلو، آرنج نود درجه و نزدیک بدن
  swag(dt) {
    const W = this.w, wk = W.Walk || 0, jg = W.Jog || 0, rn = W.Run || 0, mv = Math.min(1, wk + jg + rn); this.sg = damp(this.sg, this.quiet || this.dir === -1 || this.fly ? 0 : mv, 12, Math.min(dt, .1)); const k = this.sg; if (k < .01) return; const B = this.bones || this.find(); if (!B.ok) return;
    const R = clamp((jg + rn) / Math.max(.05, mv), 0, 1), S = rn / Math.max(.05, mv), p = this.ph * 6.2832, s = Math.cos(p), c = Math.sin(p), f = Math.cos(p * 2), F = this.fem, m = (a, b) => a + (b - a) * R, tw = m(F ? .06 : .1, .15) * k, ro = m(F ? .03 : .045, .03) * k;
    this.tw(B.Spine, m(-.02, .05) * k, -s * tw * .25, -c * ro * .5); this.tw(B.Spine1, m(-.025, .06) * k + f * .012 * k, s * tw * .6, -c * ro * .8); this.tw(B.Spine2, 0, s * tw * .6, -c * ro * .4);
    this.tw(B.Neck, m(.02, -.05) * k, -s * tw * .5, c * ro * .8); this.tw(B.Head, m(.01, -.04) * k, -s * tw * .45, c * ro * .7); if (F && R < .9) this.tw(B.P, 0, 0, c * .045 * k * (1 - R));
    // دست‌ها: جهت بازو و ساعد مستقیم داده می‌شود؛ پس نه خشک می‌ماند و نه توی لباس می‌رود
    const lag = this.ph * 6.2832 - .22, g = Math.cos(lag), Y = this.st, w = k * (F ? .8 : .94); for (const [q, n] of [['L', 1], ['R', -1]]) {
      const u = -n * g, th = m((F ? 0 : -.02) + u * (F ? .24 : .29), -.42 + u * (.52 + S * .12)), O = this.wide, ab = m(F ? .1 : .19 + Y[0] * .06 + O * .13, F ? .2 : .27 + O * .2), el = m((F ? .26 : .36) + Math.max(0, u) * .15 + Y[3] * .05, 1.62 + u * .14 - S * .1 + O * .1), inn = m(.1 + Math.max(0, u) * .16 - O * .06, .36 + Math.max(0, u) * .16 - O * (.3 - Math.max(0, u) * .2));
      this.aimAt(B[q + 'UpperArm'], B[q + 'Forearm'], n * Math.sin(ab), -Math.cos(ab) * Math.cos(th), Math.cos(ab) * Math.sin(th), w); this.aimAt(B[q + 'Forearm'], B[q + 'Hand'], n * (Math.sin(ab) * .6 - inn), -Math.cos(th + el), Math.sin(th + el), w); this.sav.push([B[q + 'Hand'], B[q + 'Hand'].quaternion.clone()]); B[q + 'Hand'].quaternion.slerp(this.hand(B, q), w * .7);
    }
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
      const F = B[c + 'Foot'], o = S[c], A = T0[c] = { p: F.getWorldPosition(new T.Vector3()), q: F.getWorldQuaternion(new T.Quaternion()) }, t = B[c + 'Toe0'].getWorldPosition(v0), h = t.y - base; o.h = Math.min(o.h + dt * .02, h); const down = h < o.h + .022; let gx = 0, gz = 0, tilt = 0;
      if (g) { // نوک پا همان‌جا که زمین را گرفته می‌ماند
        if (down && o.lk) { gx = o.lk[0] - t.x; gz = o.lk[1] - t.z; if (Math.hypot(gx, gz) > .13) { o.lk = null; gx = o.x; gz = o.z; } else { o.x = gx; o.z = gz; } } if (down && !o.lk) o.lk = [t.x + o.x, t.z + o.z]; if (!down) o.lk = null; if (!o.lk) { o.x = damp(o.x, 0, 14, dt); o.z = damp(o.z, 0, 14, dt); } else { o.x = o.lk[0] - t.x; o.z = o.lk[1] - t.z; }
        const y = g(A.p.x + o.x, A.p.z + o.z) - base, y2 = g(t.x + o.x, t.z + o.z) - base, w = clamp(y, -.32, .32); o.d = damp(o.d, w, 16, dt); o.n = damp(o.n, down ? clamp(Math.atan2(y2 - y, .15), -.4, .4) * (Math.abs(y2 - y) < .07 ? 1 : 0) : 0, 14, dt); tilt = o.n;
      } else { o.x = damp(o.x, 0, 14, dt); o.z = damp(o.z, 0, 14, dt); o.d = damp(o.d, 0, 12, dt); o.n = 0; o.lk = null; }
      A.p.x += o.x; A.p.z += o.z; A.p.y += o.d; if (Math.abs(tilt) > .01) A.q.premultiply(qa.setFromAxisAngle(rt, -tilt)); low = Math.min(low, o.d); if (Math.abs(o.x) + Math.abs(o.z) + Math.abs(o.d) + Math.abs(tilt) > .002) any = true;
    }
    L.skid = damp(L.skid, 0, 5, dt); L.dip = damp(L.dip, low, 12, dt); if (!any && Math.abs(L.dip) < .003 && L.skid < .02) return;
    { const P = B.P; this.pel = P.position.clone(); P.parent.updateWorldMatrix(true, false); const w = P.getWorldPosition(v0).addScaledVector(rt, s * .026); w.y += L.dip - Math.abs(s) * .008 - L.skid * .1 - .004; w.addScaledVector(fw, -L.skid * .1); P.position.copy(P.parent.worldToLocal(w)); P.updateMatrixWorld(true); if (Math.abs(s) > .01) this.tw(P, 0, 0, s * -.035); }
    for (const c of ['L', 'R']) { const F = B[c + 'Foot'], th = B[c + 'Thigh'], cf = B[c + 'Calf'], A = T0[c]; for (const b of [th, cf, F]) this.sav.push([b, b.quaternion.clone()]); th.getWorldPosition(v0); cf.getWorldPosition(v1); F.getWorldPosition(v2); const po = v5.copy(v1).sub(v0).addScaledVector(v3.copy(v2).sub(v0), -.5).multiplyScalar(4).addScaledVector(fw, .25).clone(); limb(th, cf, F, A.p, po); F.parent.getWorldQuaternion(qa); F.quaternion.copy(qa.invert()).multiply(A.q); F.updateMatrixWorld(true); }
  }
  // تنه با شتاب و پیچ خم می‌شود، سر زودتر از بدن به سمت مسیر نگاه می‌کند
  body(v, yr, dt, look = 0) { if (dt <= 0) return; const a = clamp((v - this.pv) / dt, -9, 9); this.pv = v; this.ac = damp(this.ac, a, 7, dt); this.sw = damp(this.sw, clamp(v * yr, -9, 9), 7, dt); this.lk = damp(this.lk, clamp(look, -1, 1), 8, dt); const p = clamp(this.ac * .005, -.035, .05), r = clamp(this.sw * -.009, -.07, .07); this.lean = [p, r, this.lk]; this.root.rotation.set(p, 0, r); }
  flat() { if (!this.lean) return; this.lean = null; this.ac = this.sw = this.lk = this.pv = 0; this.root.rotation.set(0, 0, 0); }
  tilt() { const [p, r, l] = this.lean, B = this.B; if (!B || Math.abs(p) + Math.abs(r) + Math.abs(l) < .01) return; const tw = (b, x, y, z) => { if (!b) return; this.sav.push([b, b.quaternion.clone()]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(qa); this.root.parent.getWorldQuaternion(qb); qc.setFromEuler(E0.set(x, y, z, 'YXZ')); qb.multiply(qc).multiply(this.root.parent.getWorldQuaternion(qd).invert()); b.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa)); }; tw(B.Spine2, 0, l * .08, r * -.25); tw(B.Neck, -p * .7, l * .16, -r * .45); tw(B.Head, 0, l * .16, -r * .2); }
  stop() { this.mx.stopAllAction(); this.w = {}; this.to = {}; this.one = null; this.flat(); }
}
const E0 = new T.Euler(), qd = new T.Quaternion(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3();
