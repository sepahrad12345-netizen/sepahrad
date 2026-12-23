// دموی قابل بازی: شخصیت، ماشین، ترافیک، دوربین، رادار و کنترل لمسی
import * as AC from './account.js';
import { SKINS, need } from './skins.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CARS, WORKS, PAINTS } from './carlist.js';
import { loadCar } from './carkit.js';
import { SUN, citySky, cityEl } from './sky.js';
import { makeMaterials, loadTrees } from './tex.js';
import { loadProps, texture } from './props.js';
import { createWorld } from './world.js';
import { makeJobs } from './jobs.js';
import { busKit } from './bus.js';
import { Car, Driver, carsHit } from './drive.js';
import { clamp, damp, dampAng, angDiff, fa } from './util.js';
import { makeNight, NU } from './night.js';
import { list as uiList, $, icons, SET, saveSet, myName, log, T as LG } from './ui.js';
import { makeRP, JOBLV } from './rp.js';
import { makeNet } from './net.js';
const q = new URLSearchParams(location.search), cv = $('c'), stop = t => { $('msg').textContent = t; };
let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { stop('این مرورگر بازی سه‌بعدی را پشتیبانی نمی‌کند. صفحه را با کروم باز کن.'); throw new Error('webgl'); }
const low = SET.gfx === 'low' || SET.gfx !== 'high' && (navigator.deviceMemory || 8) < 6; let pr = Math.min(devicePixelRatio, low ? 1.25 : 1.75); r.setPixelRatio(pr); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.22;
const phone = low || matchMedia('(pointer: coarse)').matches; SUN.set(-.68 * Math.cos(cityEl), Math.sin(cityEl), .733 * Math.cos(cityEl)).normalize();
const sc = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .15, 5200); sc.fog = new T.FogExp2(0xb7c6d6, .0004);
const ENV = {}; async function sky() { // گنبد آسمان و دو نور محیط: روز و شب
  const t = await texture('tex/sky.webp', { max: phone ? 2048 : 4096, flip: false }), dome = new T.Mesh(new T.SphereGeometry(4600, 48, 32), citySky(t, 0, NU)); dome.renderOrder = -1; dome.frustumCulled = false; W0.dome = dome; const g = new T.PMREMGenerator(r); for (const [k, n] of [['day', 0], ['night', 1]]) { const s2 = new T.Scene(); s2.add(new T.Mesh(new T.SphereGeometry(300, 48, 32), citySky(t, 1, { n: { value: n }, d: { value: 0 } }))); ENV[k] = g.fromScene(s2, 0, .1, 400).texture; } g.dispose(); sc.environment = ENV.day; sc.add(dome); }
const W0 = { dome: new T.Object3D() };
sc.environmentIntensity = 1.15;
const sun = new T.DirectionalLight(0xfff0da, 3.4), SR = 48; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sc.add(sun, sun.target);
const size = () => { const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

// ───── بارگذاری ─────
let done = 0; const N = 48, tick = t => { $('fill').style.width = Math.min(100, ++done / N * 100) + '%'; if (t) stop(t); };
const OPT = ['peugeot207', 'pars']; // مدل این دو در ریپو نیست؛ اگر فایلشان نبود از بازی کنار می‌روند
const ALL = [...CARS, ...WORKS], CITY = ['pride', 'peugeot405', 'samand', 'peugeot206', 'peugeot207', 'pars', 'l90', 'camry'];
const kits = new Map(), kit = id => { if (!kits.has(id)) { const c = ALL.find(c => c.id === id); kits.set(id, id === 'bus' ? Promise.resolve(busKit(c)) : Promise.all([loadCar(c), CITY.includes(id) ? loadCar(c, undefined, true) : null]).then(([k, l]) => { k.lod = l; k.root.traverse(o => { if (o.isMesh && !/^(paint|matte|tx_)/.test(o.material.name)) o.castShadow = false; }); return k; }).catch(e => { kits.delete(id); throw e; })); } return kits.get(id); };
let MT, JB, RP, W, NT, hero, mixer, acts = {}, cur;
async function boot() {
  await Promise.all(['800 100px Vazirmatn', '40px Lalezar'].map(f => document.fonts.load(f, 'ب۱۲سلام')));
  const [M, props, trees] = await Promise.all([makeMaterials(low ? { c: 1024, m: 512 } : phone ? { c: 1536, m: 768 } : { c: 2048, m: 1024 }, 8, () => tick('رنگ و نمای ساختمان‌ها')), loadProps(8, low ? 2048 : phone ? 3072 : 4096), loadTrees(), sky()]); M.props = props; M.trees = trees;
  MT = M;
  W = createWorld(sc, M, { drawK: low ? .6 : .85 }, t => tick(t)); await W.build(); NT = makeNight({ sc, W, M, sun, env: ENV, low });
  stop('ماشین‌ها و شخصیت'); hero = new T.Group(); sc.add(hero); await wear(SKINS[0]); tick();
  await Promise.all([...new Set(CITY)].map(id => kit(id).then(() => tick()).catch(e => { if (!OPT.includes(id)) throw e; for (const L of [CARS, ALL]) L.splice(L.findIndex(c => c.id === id), 1); for (let i; (i = CITY.indexOf(id)) >= 0;) CITY.splice(i, 1); })));
}
const prep = m => m.traverse(o => { if (!o.isMesh) return; const k = o.material; o.receiveShadow = true; o.castShadow = true; o.frustumCulled = false; if (k.name === 'tank' || k.name === 'opacity') { k.transparent = false; k.alphaTest = k.name === 'tank' ? .5 : .4; k.side = T.DoubleSide; k.depthWrite = true; } if (k.name === 'eye') k.normalMap = null; for (const t of [k.map, k.normalMap]) if (t) t.anisotropy = 4; });
let body, skin, emo = null; const EM = {}; async function wear(k) { // شخصیت را عوض می‌کند؛ حرکت‌ها داخل فایل خودش است
  const g = await new GLTFLoader().loadAsync(k.src), m = g.scene, old = body; prep(m);
  if (old) { mixer.stopAllAction(); hero.remove(old); old.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); } }); }
  body = m; skin = k; hero.add(m); mixer = new T.AnimationMixer(m); acts = {}; cur = null; emo = null; for (const c of g.animations) acts[c.name] = mixer.clipAction(c); play(P.car ? 'Sit' : 'Idle', 0); mixer.update(0); JB?.reskin(acts.Sit.getClip());
}
function play(n, f = .22) { const a = acts[n]; if (!a || a === cur) return; a.reset().setEffectiveWeight(1).play(); if (cur) cur.crossFadeTo(a, f, false); cur = a; }

// حرکت‌های نمایشی؛ فایلش فقط بار اول می‌آید
let emoK = null; const loadEm = s => EM[s] ||= new GLTFLoader().loadAsync(`./assets/models/skins/emotes_${s}.glb`).then(g => Object.fromEntries(g.animations.map(a => [a.name, a]))).catch(e => { EM[s] = null; throw e; });
async function emote(k) {
  if (!k) { if (emo) { emo.fadeOut(.2); emo = null; cur = null; play('Idle'); } return; } if (P.car) return log('اول از ماشین پیاده شو.', 'err', 'خطا:'); const s = skin.f ? 'f' : 'm', b = body; loadEm(s); if (!body.userData.em) say('یه لحظه…');
  try { const L = await EM[s]; if (body !== b || P.car) return; body.userData.em = 1; const a = mixer.clipAction(L[k], body); if (emo === a) return; a.reset().setEffectiveWeight(1).fadeIn(.25).play(); if (emo) emo.fadeOut(.25); else cur?.fadeOut(.25); emo = a; emoK = k; cur = null; RP.on('emote'); } catch { say('انیمیشن نرسید؛ اینترنت را بررسی کن'); }
}

// ───── بازیکن‌های آنلاین ─────
let NET; const emL = { m: {}, f: {} }, netAPI = { get P() { return P; }, get cars() { return cars; }, sc, cam, low, SKINS, get ALL() { return ALL; }, fa, box: $('labs'), log: (...a) => log(...a), prep, kit: id => kit(id), add: (...a) => add(...a), drop: o => cars.includes(o) && drop(o), sit: (g, o) => sit(g, o), W: () => W, S: () => JB.S, name: myName, skin: () => skin, emo: () => emo && emoK, hour: () => hour, setHour: h => { if (SET.clock === 'cycle') hour = h; }, lights: () => lightsNow(),
  emotes: f => { const e = emL[f]; if (!e.p) { e.p = 1; loadEm(f).then(L => { e.L = L; }).catch(() => setTimeout(() => { e.p = 0; }, 5000)); } return e; },
  status: n => { const t = n ? `آنلاین: ${fa(n)} نفر` : 'آفلاین'; document.querySelectorAll('.net').forEach(e => { e.textContent = t; e.classList.toggle('off', !n); }); } };
// ───── وضعیت بازی ─────
const P = { x: -160, z: 50, y: 0, h: Math.PI, v: 0, car: null }, cars = [], drivers = []; let cy = Math.PI, cp = .16, idle = 9, shake = 0, time = 0, hour = 21.5, lightOn = null, sprint = 1, camM = 0, fly = 0, playing = false; const lightsNow = () => lightOn ?? NU.n.value > .35;
const add = (k, c, x, z, h, col) => { const o = new Car(k, c); if (col) o.setColor(col); o.place(x, z, h, W); sc.add(o.root); cars.push(o); return o; }, drop = o => { sc.remove(o.root); o.paint?.dispose(); cars.splice(cars.indexOf(o), 1); };
const pick = a => a[Math.random() * a.length | 0], COL = PAINTS.slice(0, 5).map(p => p[1]).concat('#e9e9e4', '#e9e9e4', '#aeb2b5');
const near = (x, z, d) => cars.some(o => Math.hypot(o.x - x, o.z - z) < d);
async function start() {
  P.x = W.start.x; P.z = W.start.z; for (const c of W.start.cars) W.parked.push([...c, 0]); for (const [i, id] of ['e90', 'peugeot207', 'supra', 'gclass', 'mustang', 'pars'].filter(id => CARS.some(c => c.id === id)).entries()) if (W.show?.[i]) W.parked.unshift([...W.show[i], 0, CARS.find(c => c.id === id).color, id]); W.taxis.forEach((t, i) => { const s = [t[0], t[1], t[2], 0, '#e8851a']; s.used = i < (low ? 2 : 5); W.parked.unshift(s); if (s.used) kit('samand').then(k => { add(k, CARS.find(c => c.id === 'samand'), s[0], s[1], s[2], s[4]).slot = s; }); });
  for (let i = 0; i < (low ? 7 : 11); i++) await spawn(30, 170);
  NET = makeNet(netAPI); RP = makeRP(API); JB = makeJobs({ rp: () => RP, P, W, sc, M: MT, cars, hero, say, blip, clip: acts.Sit.getClip(), levelUp: l => setTimeout(() => { const n = SKINS.filter(k => k.lv === l); const t = `لول ${fa(l)}` + (n.length ? `؛ ${n.map(k => k.name).join(' و ')} باز شد` : ''); say(t); log(t, 'ad', 'لول جدید:'); }, 2500), removeCar: o => { if (cars.includes(o)) { if (o.ai) free(o.ai); if (o.slot) o.slot.used = null; drop(o); } }, leaveCar: () => out(), spawnCar: async (id, x, z, h, col) => add(await kit(id), ALL.find(c => c.id === id), x, z, h, col) });
  const k = SKINS.find(k => k.id === JB.S.skin); if (k && k.id !== 'hero' && JB.S.lv >= k.lv) await wear(k).catch(() => {});
}
async function spawn(min, max) {
  const E = []; for (const n of W.cityNodes) for (const [e] of n.e) { const b = W.nodes[e]; if (!b.trail) E.push([n, b]); }
  for (let k = 0; k < 40; k++) { const [a, b] = pick(E), t = .15 + Math.random() * .6, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d = Math.hypot(x - P.x, z - P.z); if (d < min || d > max || near(x, z, 14)) continue;
    const id = pick(CITY), o = add(await kit(id), CARS.find(c => c.id === id), x, z, 0, pick(COL)), D = new Driver(o, W, a, b, t); o.ai = D; drivers.push(D); o.sync(W, 1); return; }
}
const free = D => { D.car.ai = null; drivers.splice(drivers.indexOf(D), 1); };
let popT = 0; function populate(dt) {
  popT -= dt; if (popT > 0) return; popT = .7;
  for (const D of [...drivers]) if (Math.hypot(D.car.x - P.x, D.car.z - P.z) > (D.wait > 14 ? 45 : 230)) { free(D); drop(D.car); } if (drivers.length < (low ? 7 : 11)) spawn(110, 200);
  for (const o of [...cars]) if (!o.ai && !o.mine && !o.job && !o.net && o !== P.car && Math.hypot(o.x - P.x, o.z - P.z) > 130) { if (o.slot) o.slot.used = null; drop(o); }
  let n = cars.filter(o => o.slot).length; for (const s of W.parked) { if (n >= (low ? 6 : 10)) break; const d = Math.hypot(s[0] - P.x, s[1] - P.z); if (s.used || d > 100 || d < (s[5] ? 0 : 25) || near(s[0], s[1], 7)) continue; n++; s.used = 1; const id = s[5] || (s[4] ? 'samand' : pick(CITY)); kit(id).then(k => { const o = add(k, CARS.find(c => c.id === id), s[0], s[1], s[2], s[4] || pick(COL)); o.slot = s; }); }
}

// ───── ورودی ─────
const K = {}, IN = { x: 0, y: 0 }, B = { gas: 0, brk: 0, hand: 0 }, code = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'h', ShiftLeft: 's' }, HOT = { KeyF: () => use(), KeyE: () => JB?.act?.f(), KeyT: () => RP.chat(1), Slash: () => RP.chat(1, '/'), KeyM: () => bigMap(), KeyG: () => RP.gps(), KeyI: () => RP.bag(), KeyQ: () => RP.main(), KeyL: () => lights(), KeyC: () => camMode(), KeyJ: () => RP.quests() };
addEventListener('keydown', e => { if (!playing || /INPUT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = code[e.code]; if (k) { K[k] = 1; e.preventDefault(); } if (e.code === 'KeyH') horn(1); if (HOT[e.code] && playing && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); HOT[e.code](); } sound(); }); addEventListener('keyup', e => { const k = code[e.code]; if (k) K[k] = 0; if (e.code === 'KeyH') horn(0); }); addEventListener('blur', () => { for (const k in K) K[k] = 0; for (const k in B) B[k] = 0; });
for (const id of ['gas', 'brk', 'hand']) { const b = $(id), set = v => e => { e.preventDefault(); if (v) { b.setPointerCapture(e.pointerId); sound(); } B[id] = v; b.classList.toggle('on', !!v); }; b.onpointerdown = set(1); b.onpointerup = b.onpointercancel = b.onlostpointercapture = set(0); b.oncontextmenu = e => e.preventDefault(); }
const st = $('stick'), knob = st.firstElementChild; let sid = null, look = null, so = [0, 0]; const pt = new Map();
cv.onpointerdown = e => { sound(); cv.setPointerCapture(e.pointerId); if (!$('chat').hidden) RP.chat(0); if (e.pointerType !== 'mouse' && sid === null && e.clientX < innerWidth * .5 && e.clientY > innerHeight * .4) { sid = e.pointerId; so = [e.clientX, e.clientY]; const b = st.getBoundingClientRect(); st.classList.add('on'); st.style.translate = `${e.clientX - b.left - b.width / 2}px ${e.clientY - b.top - b.height / 2}px`; } else pt.set(e.pointerId, [e.clientX, e.clientY]); };
cv.onpointermove = e => { if (e.pointerId === sid) { let x = (e.clientX - so[0]) / 52, y = (e.clientY - so[1]) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } IN.x = x; IN.y = -y; knob.style.translate = `${x * 46}px ${y * 46}px`; return; } const o = pt.get(e.pointerId); if (!o) return; cy -= (e.clientX - o[0]) * .0065 * SET.sens; cp = clamp(cp + (e.clientY - o[1]) * .0045, -.12, 1.1); pt.set(e.pointerId, [e.clientX, e.clientY]); idle = 0; };
cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === sid) { sid = null; IN.x = IN.y = 0; st.classList.remove('on'); knob.style.translate = ''; st.style.translate = ''; } pt.delete(e.pointerId); };
const openD = d => d.showModal();
let pickS; const showS = k => { pickS = k; const S = JB.S, open = S.lv >= k.lv, on = S.skin === k.id; $('skp').src = k.img; $('skp').alt = k.name; $('skn').textContent = k.name; $('skl').textContent = k.look; $('skb').disabled = !open || on; $('skb').textContent = on ? 'همین رو پوشیدی' : open ? 'انتخاب کن' : `در لول ${fa(k.lv)} باز می‌شه`; document.querySelectorAll('#skg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === k.id)); };
function skins() { if (!JB) return; const S = JB.S; $('lvn').textContent = `لول ${fa(S.lv)}`; $('lvt').textContent = `${fa(S.xp)} از ${fa(need(S.lv))} امتیاز. هر کاری که انجام بدی امتیاز داره.`; $('lvb').style.width = S.xp / need(S.lv) * 100 + '%'; $('skg').replaceChildren(...SKINS.map(k => { const b = document.createElement('button'), i = new Image(), t = document.createElement('span'); i.src = k.img; i.alt = ''; i.loading = 'lazy'; b.dataset.id = k.id; const lock = S.lv < k.lv; b.classList.toggle('lock', lock); t.textContent = lock ? 'لول ' + fa(k.lv) : k.name; b.setAttribute('aria-label', k.name + (lock ? `، قفل تا لول ${fa(k.lv)}` : '')); b.append(i, t); b.onclick = () => showS(k); return b; })); showS(SKINS.find(k => k.id === S.skin) || SKINS[0]); openD($('dsk')); }
$('skb').onclick = async () => { const k = pickS, b = $('skb'); if (JB.S.lv < k.lv) return; b.disabled = true; b.textContent = 'داره آماده می‌شه…'; try { await wear(k); JB.S.skin = k.id; JB.save(); $('dsk').close(); say(k.name); face(); RP.on('skin'); } catch { b.disabled = false; b.textContent = 'نشد؛ دوباره بزن'; } }; $('lv').onclick = skins; $('act').onclick = () => { sound(); JB.act?.f(); }; $('quit').onclick = () => JB.end(); $('mapb').onclick = () => bigMap(); $('cr').onclick = () => openD($('dlr')); document.querySelectorAll('.x').forEach(b => b.onclick = () => b.closest('dialog').close()); document.querySelectorAll('dialog.win,#dwh').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const b = d.getBoundingClientRect(); if (d.id === 'dwh' || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } }));
const face = () => { $('lvi').src = skin.img; };
ALL.forEach(c => { if (!c.credit.url) return; const l = document.createElement('li'), a = document.createElement('a'); a.href = c.credit.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = c.credit.title; l.append(a, ' by ' + c.credit.author); $('cl').append(l); });
const lights = () => { lightOn = !lightsNow(); say(lightOn ? 'چراغ‌ها روشن شد' : 'چراغ‌ها خاموش شد'); }, camMode = () => { camM = (camM + 1) % 3; say(['دوربین معمولی', 'دوربین دور', 'دوربین نزدیک'][camM]); };
const API = { P, CARS, say: t => say(t), blip: o => blip(o), JB: () => JB, W: () => W, skin: () => skin, skins, bring, unbring: id => unbring(id), emote, lights, cam: camMode, use: () => use(), horn: v => horn(v), map: () => bigMap(), setTime: h => { hour = h; NET.ownTime(); if (SET.clock !== 'cycle') { SET.clock = 'cycle'; saveSet(); } }, applySet: k => { if (k === 'fps') $('fps').hidden = !SET.fps; if (k === 'sound' && ac) SET.sound ? ac.resume() : ac.suspend(); if (k === 'gfx') say('با ورود دوباره به بازی کامل اعمال می‌شه'); },
  spawn: () => { if (P.car) out(); P.x = W.start.x; P.z = W.start.z; P.h = cy = Math.PI; P.v = 0; }, unstuck: () => { const c = P.car; if (c) { const n = W.cityNodes.reduce((a, b) => Math.hypot(a.x - c.x, a.z - c.z) < Math.hypot(b.x - c.x, b.z - c.z) ? a : b), b = W.nodes[n.e[0][0]], l = Math.hypot(b.x - n.x, b.z - n.z), t = 24 / l; c.vx = c.vz = 0; c.place(n.x + (b.x - n.x) * t, n.z + (b.z - n.z) * t, Math.atan2(b.x - n.x, b.z - n.z), W); P.x = c.x; P.z = c.z; } else for (let d = 1; d < 30; d += 1.5) for (let a = 0; a < 6.28; a += .7) if (!W.push(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, .5, 0)) { P.x += Math.sin(a) * d; P.z += Math.cos(a) * d; return; } }, bubble: t => { bub = [t, time + 6]; }, net: () => NET }; let bub = null;
const keep = o => { const w = o?.own && JB.S.cars[o.own]; if (w) { w.fuel = +o.fuel.toFixed(3); w.hp = +o.hp.toFixed(3); w.neon = o.neon || null; JB.save(); } }, unbring = id => { for (const o of [...cars]) if (o.own === id) { if (P.car === o) out(); else keep(o); drop(o); } }; addEventListener('pagehide', () => P.car && keep(P.car));
async function bring(c, b) {
  b.disabled = true; let k; try { k = await kit(c.id); } catch { say('ماشین نرسید؛ اینترنت را بررسی کن'); return; } finally { b.disabled = false; if ($('dsh').open) $('dsh').close(); }
  if (P.car) out(); const f = [Math.sin(cy), Math.cos(cy)]; let best = null, road = 0; for (const d of [4, 6, 8, 11, 15, 20]) for (const a of [0, .5, -.5, 1, -1, 1.7, -1.7, 3.1]) { const x = P.x + Math.sin(cy + a) * d, z = P.z + Math.cos(cy + a) * d; if (!best && !W.push(x, z, 2.4, 0) && !near(x, z, 5.5)) best = [x, z]; } let hd = cy; for (let d = 4; d < 34 && !road; d += 2) for (let a = 0; a < 6.28; a += .52) { const x = P.x + Math.sin(cy + a) * d, z = P.z + Math.cos(cy + a) * d; if (W.onRoad(x, z) && !W.push(x, z, 2.4, 0) && !near(x, z, 6)) { best = [x, z]; road = 1; hd = [0, 1.5708].map(h => { let n = 0; for (let k = -30; k <= 30; k += 6) n += W.onRoad(x + Math.sin(h) * k, z + Math.cos(h) * k) ? 1 : 0; return [n, h]; }).sort((p, q) => q[0] - p[0])[0][1]; break; } } best ||= [P.x + f[0] * 5, P.z + f[1] * 5];
  const old = cars.filter(o => o.brought); unbring(c.id); if (old.length > 3 && cars.includes(old[0])) { keep(old[0]); drop(old[0]); } const o = add(k, c, ...best, road ? hd : cy + Math.PI / 2); o.mine = o.brought = 1; { const w = JB.S.cars[c.id]; o.own = c.id; if (w.col && w.col !== c.color) o.setColor(w.col); o.fuel = w.fuel; o.hp = w.hp; o.neon = w.neon; } into(o); cy = o.h; say(c.name); log(`${c.name} تحویلت شد.`, 'info', 'حمل‌ونقل:');
}
let nt; const say = t => { $('name').textContent = t; $('name').classList.add('on'); clearTimeout(nt); nt = setTimeout(() => $('name').classList.remove('on'), 2400); };

// ───── سوار و پیاده ─────
const target = () => { let b = null, d = 3.6; for (const o of cars) { const s = Math.sin(o.h), c = Math.cos(o.h), dx = P.x - o.x, dz = P.z - o.z, l = Math.max(0, Math.abs(dx * s + dz * c) - o.L / 2) , w = Math.max(0, Math.abs(dx * c - dz * s) - o.W / 2), e = Math.hypot(l, w); if (e < d - 1.2 && Math.abs(o.vf) < 6 && o.mine) { d = e + 1.2; b = o; } } return b; };
function use() { if (P.car) { if (Math.abs(P.car.vf) < 7) out(); else say('اول سرعتت رو کم کن'); } else { const o = target(); if (o) into(o); else if (cars.some(o => Math.hypot(o.x - P.x, o.z - P.z) < 3)) say('این ماشین مال تو نیست'); } }
$('use').onclick = use;
function into(o) {
  emo = null; mixer.stopAllAction(); cur = null; if (o.ai) free(o.ai); if (o.slot) o.slot = null; o.mine = 1; P.car = o; play('Sit', 0); o.root.add(hero); sit(hero, o); ui(); say(o.c.name); idle = 9;
}
function sit(g, o) {
  const f = o.wheels.find(w => w.name === 'wheel_fl'); g.scale.setScalar(.94); if (o.c.seat) g.position.set(...o.c.seat); else g.position.set(.36, (o.c.group === 'suv' ? .72 : o.c.group === 'sport' ? .30 : .44) - .47, (f?.position.z || 1.3) - (o.c.group === 'sport' ? 1.75 : 1.52)); g.rotation.set(0, 0, 0);
}
function out() {
  const o = P.car; let done = false; for (const [l, f] of [[1, .2], [-1, .2], [0, -1], [0, 1]]) { const s = Math.sin(o.h), c = Math.cos(o.h), a = l * (o.W / 2 + .55), b = f * (l ? 1 : o.L / 2 + .6), x = o.x + c * a + s * b, z = o.z - s * a + c * b; if (!done && !W.push(x, z, .35, o.y)) { P.x = x; P.z = z; done = true; } } if (!done) { P.x = o.x; P.z = o.z; }
  P.car = null; keep(o); o.vx *= .4; o.vz *= .4; sc.add(hero); hero.scale.setScalar(1); P.h = o.h; P.v = 0; P.y = W.ground(P.x, P.z); play('Idle', 0); ui();
}
function ui() { const d = !!P.car; document.body.classList.toggle('drv', d); for (const i of ['gas', 'brk', 'hand', 'hornb', 'camb', 'speed']) $(i).hidden = !d; $('runb').hidden = d; $('use').hidden = false; $('use').innerHTML = ''; delete $('use').dataset.done; $('use').dataset.i = d ? 'door' : 'car'; icons($('use').parentNode); if (!d) horn(0); for (const k in B) B[k] = 0; IN.x = IN.y = 0; sid = null; }

// ───── صدا ─────
let ac, eng, skid, hn; function horn(v) { if (!ac || !P.car && v) return; if (v && !hn) { const g = ac.createGain(); g.gain.value = .06; g.connect(ac.destination); hn = [370, 466].map(f => { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = f; const l = ac.createBiquadFilter(); l.frequency.value = 1500; o.connect(l).connect(g); o.start(); return o; }); } else if (!v && hn) { hn.forEach(o => o.stop()); hn = null; } }
function sound() { if (!SET.sound) return; if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext; if (!C) return; ac = new C(); const g = ac.createGain(), f = ac.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; const os = [1, .5, 1.5].map((m, i) => { const o = ac.createOscillator(); o.type = i === 1 ? 'square' : 'sawtooth'; o.m = m; o.connect(f); o.start(); return o; }); f.connect(g).connect(ac.destination); eng = { g, f, os }; const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = ac.createBufferSource(), bf = ac.createBiquadFilter(), sg = ac.createGain(); n.buffer = nb; n.loop = true; bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = 2; sg.gain.value = 0; n.connect(bf).connect(sg).connect(ac.destination); n.start(); skid = { g: sg, nb }; }
function blip(ok) { if (!ac) return; const t = ac.currentTime; (ok ? [660, 990] : [220, 165]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.07, t + i * .09); g.gain.exponentialRampToValueAtTime(.001, t + i * .09 + .16); o.connect(g).connect(ac.destination); o.start(t + i * .09); o.stop(t + i * .09 + .18); }); }
function crash(v) { if (!ac || v < 1.5) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = skid.nb; f.type = 'lowpass'; f.frequency.value = 500 + v * 90; g.gain.setValueAtTime(Math.min(.6, v * .05), t); g.gain.exponentialRampToValueAtTime(.001, t + .35); n.connect(f).connect(g).connect(ac.destination); n.start(t); n.stop(t + .4); }
const GE = [0, 9, 17, 27, 39, 90]; function engine(dt) { if (!ac) return; const t = ac.currentTime, c = P.car; if (!c) { eng.g.gain.setTargetAtTime(0, t, .1); skid.g.gain.setTargetAtTime(0, t, .05); return; } if (c.off || c.fuel <= 0) { eng.g.gain.setTargetAtTime(0, t, .1); return; } const v = Math.abs(c.vf); let g = 1; while (v > GE[g]) g++; const k = clamp((v - GE[g - 1] * .6) / (GE[g] - GE[g - 1] * .6), 0, 1), rpm = 34 + k * 95 + (B.gas || K.u ? 8 : 0); for (const o of eng.os) o.frequency.setTargetAtTime(rpm * o.m, t, .05); eng.f.frequency.setTargetAtTime(260 + k * 700 + (B.gas || K.u ? 350 : 0), t, .06); eng.g.gain.setTargetAtTime(.035 + (B.gas || K.u ? .03 : 0), t, .08); skid.g.gain.setTargetAtTime(clamp((c.slip - 2.2) * .03, 0, .12), t, .05); }

// ───── شخصیت ─────
const od = { walk: 0, km: 0 }, odo = (k, m) => { if ((od[k] += m) > 100) { od[k] -= 100; RP.on(k, .1); } };
function walk(dt) {
  let x = IN.x + (K.r ? 1 : 0) - (K.l ? 1 : 0), y = IN.y + (K.u ? 1 : 0) - (K.d ? 1 : 0); const l = Math.min(1, Math.hypot(x, y)), run = l > .55 && !!(sprint || (K.u || K.d || K.l || K.r) && !K.s) && (JB?.S.energy ?? 1) > 0, want = l < .12 ? 0 : run ? 5 : 1.6; if (emo && l > .12) emote(null); if (RP && P.v > .3) odo('walk', P.v * dt); P.v = damp(P.v, want, 9, dt);
  if (l > .12) { P.h = dampAng(P.h, cy + Math.atan2(-x, y), 11, dt); } P.x += Math.sin(P.h) * P.v * dt; P.z += Math.cos(P.h) * P.v * dt; const p = W.push(P.x, P.z, .34, P.y + .1); if (p) { P.x += p[0]; P.z += p[1]; }
  for (const o of cars) if (Math.hypot(o.x - P.x, o.z - P.z) < o.L / 2 + 1.6) for (const [a, b, r0] of o.circles()) { const dx = P.x - a, dz = P.z - b, d = Math.hypot(dx, dz), m = r0 + .3 - d; if (m > 0) { P.x += dx / d * m; P.z += dz / d * m; } }
  P.y = damp(P.y, W.ground(P.x, P.z), 14, dt); hero.position.set(P.x, P.y, P.z); hero.rotation.set(0, P.h, 0); if (emo) return; if (P.v < .25) play('Idle'); else if (P.v < 2.4) { play('Walk'); cur.timeScale = P.v / (skin.f ? 1.29 : 1.05); } else { play('Run'); cur.timeScale = P.v / 3.07 * .85; }
}
function drive(dt) {
  const c = P.car, up = Math.max(K.u || 0, B.gas), dn = Math.max(K.d || 0, B.brk); c.step(dt, W, { gas: c.fuel > 0 && !c.off ? up * (c.hp < .3 ? .45 : 1) : 0, brake: dn, turn: clamp((K.l || 0) - (K.r || 0) - Math.sign(IN.x) * Math.max(0, Math.abs(IN.x) - .08) / .92 * .95, -1, 1), hand: K.h || B.hand }); { const f = c.fuel; c.fuel = Math.max(0, f - Math.abs(c.vf) * dt / 14000 - up * dt / 5000); if (f > 0 && !c.fuel) say('بنزین تموم شد!'); } if (c.hit > 1.5) { crash(c.hit); shake = Math.min(1, c.hit * .06); } P.x = c.x; P.z = c.z; P.y = c.y; if (RP) odo('km', Math.abs(c.vf) * dt);
}
function traffic(dt) {
  const you = P.car || { x: P.x, z: P.z }, all = [...cars.filter(o => o !== P.car), you]; for (const D of [...drivers]) D.update(dt, all);
  for (const o of cars) { if (o !== P.car && !o.ai && !o.net && (Math.abs(o.vx) + Math.abs(o.vz) > .05 || Math.abs(o.spin) > .02)) o.step(dt, W, { hand: o.pushed ? 1 : 0 }); if (P.car && o !== P.car) { const v = carsHit(P.car, o); if (v > .6 || v > 0 && !o.ai) { if (o.ai) { free(o.ai); o.pushed = 1; } crash(v); shake = Math.max(shake, Math.min(1, v * .06)); } } }
  for (const o of cars) if (!o.net) if (o === P.car || Math.hypot(o.x - P.x, o.z - P.z) < 220) { o.detail(o === P.car || Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < (low ? 16 : 24)); o.sync(W, dt); }
  if (P.car && time > joltT && P.car.jolt > .22) { joltT = time + .3; const v = Math.abs(P.car.vf); shake = Math.max(shake, Math.min(.7, P.car.jolt * .8)); if (v > 5) crash(Math.min(2.2, v * .11)); if (v > 15) P.car.hp = Math.max(.05, P.car.hp - .006); }
}
let joltT = 0;

// ───── دوربین، رادار و نمایشگر ─────
const tgt = new T.Vector3(), pos = new T.Vector3(); let dist = 4;
function camera(dt) {
  const c = P.car, sp = c ? Math.hypot(c.vx, c.vz) : 0, tall = cam.aspect < 1; idle += dt; if (c && idle > 1.1 && sp > 1.5) { cy = dampAng(cy, c.vf < -1 ? c.h + Math.PI : Math.atan2(c.vx, c.vz) * 1, 2.6, dt); cp = damp(cp, .17, 1.6, dt); }
  const want = c ? Math.min(c.L, 7.5) * (tall ? 1.55 : 1.2) + (c.L > 8 ? 3.5 : 1.2) + sp * .035 + [0, 3.5, -1.2][camM] : (tall ? 4.4 : 3.6) + [0, 2, -1.2][camM]; tgt.set(P.x, P.y + (c ? c.H * .82 : 1.5), P.z); const dx = -Math.sin(cy) * Math.cos(cp), dy = Math.sin(cp), dz = -Math.cos(cy) * Math.cos(cp), free = Math.max(.6, W.ray(tgt.x, tgt.y, tgt.z, dx, dy, dz, want + .3) - .3), D = Math.min(want, free); dist = D < dist ? D : damp(dist, D, 4, dt);
  pos.set(tgt.x + dx * dist, tgt.y + dy * dist, tgt.z + dz * dist); pos.y = Math.max(pos.y, W.ground(pos.x, pos.z) + .3); cam.position.copy(pos); if (shake > .01) { cam.position.x += (Math.random() - .5) * shake * .25; cam.position.y += (Math.random() - .5) * shake * .25; shake = damp(shake, 0, 7, dt); } if (fly > 0) { fly = Math.max(0, fly - dt / 3.6); const e = fly * fly * (3 - 2 * fly); pos.set(P.x + 130 * e + (cam.position.x - P.x) * (1 - e), P.y + 5 + 150 * e, P.z + 210 * e); cam.position.lerp(pos, Math.min(1, e * 1.6)); } cam.lookAt(tgt);
  W0.dome.position.set(cam.position.x, 0, cam.position.z); const f = SR * .55, sx = P.x + Math.sin(cy) * f, sz = P.z + Math.cos(cy) * f, g = SR * 2 / 2048 * 4; sun.target.position.set(Math.round(sx / g) * g, P.y, Math.round(sz / g) * g); sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
}
let mapC, mapD; const mx = $('map').getContext('2d'), base = big => { const k = big ? low ? 2048 : 3072 : 2048, c = document.createElement('canvas'); c.width = c.height = k; W.drawMap(c.getContext('2d'), k, big); return c; };
const pin = (x, X, Y, c, r) => { x.fillStyle = c; x.strokeStyle = '#05070f'; x.lineWidth = r * .4; x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke(); x.fill(); };
function arrow(x, s) { x.fillStyle = '#fff'; x.strokeStyle = '#05070f'; x.lineWidth = s * .22; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .72, s * .8); x.lineTo(0, s * .4); x.lineTo(-s * .72, s * .8); x.closePath(); x.stroke(); x.fill(); }
function radar() {
  mapC ||= base(0); const k = 2048 / W.mapScale, z = P.car ? 1.25 : 1.9, S = 248, h = S / 2; mx.save(); mx.setTransform(1, 0, 0, 1, 0, 0); mx.fillStyle = '#7d9457'; mx.fillRect(0, 0, S, S); mx.translate(h, h); mx.rotate(cy + Math.PI); mx.scale(z, z); mx.drawImage(mapC, -(P.x + W.mapOff[0]) * k, -(P.z + W.mapOff[1]) * k); const X = x => (x - P.x) * k, Z = z => (z - P.z) * k, g = JB.goal();
  if (g) { mx.strokeStyle = '#e02bd0'; mx.lineWidth = 7 / z; mx.lineJoin = 'round'; mx.beginPath(); mx.moveTo(0, 0); for (const [a, b] of JB.path) mx.lineTo(X(a), Z(b)); mx.lineTo(X(g.x), Z(g.z)); mx.stroke(); }
  for (const p of JB.pois) if (Math.hypot(p.x - P.x, p.z - P.z) < 190) pin(mx, X(p.x), Z(p.z), JB.col(p), 6.5 / z); for (const o of cars) if (o.mine && o !== P.car) pin(mx, X(o.x), Z(o.z), '#fff', 4.5 / z);
  for (const o of NET.all()) { const a = X(o.x), b = Z(o.z), l = Math.hypot(a, b) * z, e = Math.min(1, 104 / (l || 1)); pin(mx, a * e, b * e, '#3fe0ff', 8 / z); }
  if (g) { const a = X(g.x), b = Z(g.z), l = Math.hypot(a, b) * z, e = Math.min(1, 104 / l); pin(mx, a * e, b * e, '#ff3b47', 10 / z); } mx.setTransform(1, 0, 0, 1, h, h); mx.rotate(cy - (P.car ? P.car.h : P.h)); arrow(mx, 15); mx.restore();
  const a = cy + Math.PI, R = 52; $('nn').style.translate = `${(Math.sin(a) * R).toFixed(1)}px ${(-Math.cos(a) * R).toFixed(1)}px`;
}
// نقشه‌ی تمام‌صفحه: کشیدن، بزرگ‌نمایی، زدن روی هر نقطه
const mv = { x: 0, z: 0, s: .45 }, mb = $('mbig'), mp = new Map(); let mm = 0, pinch = 0;
function drawBig() {
  const d = Math.min(2, devicePixelRatio), w = mb.clientWidth, h = mb.clientHeight, x = mb.getContext('2d'); if (mb.width !== w * d | 0 || mb.height !== h * d | 0) { mb.width = w * d; mb.height = h * d; } mapD ||= base(1); mv.s = clamp(mv.s, .16, 2.2); mv.x = clamp(mv.x, -1300, 1900); mv.z = clamp(mv.z, -1500, 1000); const X = v => (v - mv.x) * mv.s + w / 2, Z = v => (v - mv.z) * mv.s + h / 2; x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#1b2619'; x.fillRect(0, 0, w, h); x.fillStyle = '#0f2230'; x.fillRect(0, Z(812), w, h); const f = W.mapScale * mv.s; x.drawImage(mapD, X(-W.mapOff[0]), Z(-W.mapOff[1]), f, f);
  x.textAlign = 'center'; x.direction = 'rtl'; const lab = (t, a, b, c, n) => { x.font = `800 ${n}px Vazirmatn`; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = '#05070fd0'; x.fillStyle = c; x.strokeText(t, X(a), Z(b)); x.fillText(t, X(a), Z(b)); };
  const g = JB.goal(); if (g) { x.strokeStyle = '#ff43e4'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(P.x), Z(P.z)); for (const [a, b] of JB.path) x.lineTo(X(a), Z(b)); x.lineTo(X(g.x), Z(g.z)); x.stroke(); } for (const p of JB.pois) pin(x, X(p.x), Z(p.z), JB.col(p), mv.s > .8 ? 8 : 5.5); if (g) pin(x, X(g.x), Z(g.z), '#ff3b47', 9);
  if (mv.s > .85) for (const p of JB.pois) lab(p.name, p.x, p.z - 14 / mv.s, '#fff', 12); else for (const [t, a, b] of [['بالاشهر', 180, -590], ['مرکز شهر', 300, 20], ['شهرآرا', -590, -240], ['پایین‌شهر', -590, 440], ['میدان آزادگان', -95, -180], ['خیابان ولی', -160, 270], ['شهرک صنعتی', 830, 560], ['شهرک شرق', 1190, 0], ['بلوار ساحلی', 160, 690]]) lab(t, a, b, '#ffffffd9', 15);
  for (const o of NET.all()) { pin(x, X(o.x), Z(o.z), '#3fe0ff', 8); lab(o.n, o.x, o.z - 14 / mv.s, '#8ff0ff', 13); }
  x.save(); x.translate(X(P.x), Z(P.z)); x.rotate(Math.PI - P.h); arrow(x, 12); x.restore();
}
function bigMap() { if (!JB) return; mv.x = P.x; mv.z = P.z; mv.s = innerHeight < 500 ? .45 : .5; if (!$('dmap').open) openD($('dmap')); drawBig(); }
mb.onpointerdown = e => { mb.setPointerCapture(e.pointerId); mp.set(e.pointerId, [e.clientX, e.clientY]); if (mp.size === 1) mm = 0; pinch = 0; };
mb.onpointermove = e => { const o = mp.get(e.pointerId); if (!o) return; if (mp.size === 1) { const a = e.clientX - o[0], b = e.clientY - o[1]; mm += Math.hypot(a, b); mv.x -= a / mv.s; mv.z -= b / mv.s; } mp.set(e.pointerId, [e.clientX, e.clientY]); if (mp.size === 2) { const [a, b] = [...mp.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) mv.s *= l / pinch; pinch = l; mm = 99; } drawBig(); };
mb.onpointerup = mb.onpointercancel = e => { if (!mp.delete(e.pointerId) || e.type !== 'pointerup' || mm > 9) return; const b = mb.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / mv.s + mv.x, z = (e.clientY - b.top - b.height / 2) / mv.s + mv.z, p = JB.pois.map(p => [Math.hypot(p.x - x, p.z - z) * mv.s, p]).sort((a, b) => a[0] - b[0])[0]; if (JB.job) { $('dmap').close(); log('اول کار فعلی رو تموم کن، بعد مسیر جدید بگیر.', 'err', 'خطا:'); return; } JB.setGps(p[0] < 22 ? p[1] : { name: W.district(x, z), x, z }); $('dmap').close(); };
mb.onwheel = e => { mv.s *= e.deltaY < 0 ? 1.15 : .87; drawBig(); }; $('mzi').onclick = () => { mv.s *= 1.5; drawBig(); }; $('mzo').onclick = () => { mv.s /= 1.5; drawBig(); }; addEventListener('resize', () => $('dmap').open && drawBig());

// ───── برچسب‌های شناور، پیکان درها و نشان «i» ─────
let tags = [], arrows, eyes, labT = 0; const LB = Array.from({ length: 9 }, () => { const d = document.createElement('div'); d.hidden = true; $('labs').append(d); return d; }), v3 = new T.Vector3();
function marks() {
  const seen = new Set(); tags = JB.pois.map(p => { const h = p.svc === 'house', i = p.svc === 'quest' || p.svc === 'guide'; return { x: p.x, z: p.z, y: h ? 2.5 : i ? 2.35 : 2, far: h ? 15 : i ? 34 : p.car ? 40 : 20, p, t: i ? `<< ${p.name} >>` : `« ${p.name} »`, s: () => h ? (JB.S.homes.includes(p.id) ? `خانه‌ی ${myName()}` : `آزاد، ${JB.toman(p.price)}`) : i ? '' : p.svc.startsWith('job:') ? `شغل؛ از لول ${fa(JOBLV[p.svc.slice(4)])}` : p.label || '' }; }); for (const s of W.signs3 || []) tags.push(s);
  const a = new T.ConeGeometry(.34, .5, 4, 1).rotateX(Math.PI).translate(0, .25, 0), D = (W.halls || []).filter(h => { const k = h[0] + ',' + h[1]; return !seen.has(k) && seen.add(k); }); arrows = new T.InstancedMesh(a, new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), D.length); const m = new T.Matrix4(); D.forEach((h, i) => arrows.setMatrixAt(i, m.makeTranslation((h[0] + h[2]) / 2, 2.55, h[3] + 1.3))); arrows.frustumCulled = false; sc.add(arrows);
  const I = JB.pois.filter(p => p.svc === 'quest' || p.svc === 'guide'), bar = new T.CapsuleGeometry(.1, .34, 6, 14), dot = new T.SphereGeometry(.13, 18, 12); eyes = new T.Group(); const mt = new T.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xc27800, emissiveIntensity: .8, roughness: .3, metalness: .2 }), gm = new T.SpriteMaterial({ map: MT.glow, color: 0xff3a1a, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false }); for (const p of I) { const g = new T.Group(), b = new T.Mesh(bar, mt), d = new T.Mesh(dot, mt), s = new T.Sprite(gm); d.position.y = .52; s.position.y = .15; s.scale.setScalar(1.9); g.add(b, d, s); g.position.set(p.x, W.ground(p.x, p.z) + 1.15, p.z); eyes.add(g); } sc.add(eyes);
}
function labels(dt) {
  if (arrows) { arrows.position.y = Math.sin(time * 3) * .13; for (const g of eyes.children) g.rotation.y = time * 1.6; } labT -= dt; const c = cam.position;
  if (labT < 0) { labT = .25; for (const t of tags) t.d = Math.hypot(t.x - P.x, t.z - P.z); const L = tags.filter(t => t.d < t.far).sort((a, b) => a.d - b.d).slice(0, 8).filter(t => { v3.set(t.x, t.y + W.ground(t.x, t.z), t.z).sub(c); const l = v3.length(); v3.divideScalar(l); return W.ray(c.x, c.y, c.z, v3.x, v3.y, v3.z, l) > l - .8; }); LB.forEach((e, i) => { const t = i < 8 ? L[i] : null; e.t = t; if (!t) { if (i < 8) e.hidden = true; return; } const s = t.s?.() || '', k = t.t + s; if (e.k !== k) { e.k = k; e.className = ''; const b = document.createElement('b'), m = document.createElement('small'); b.textContent = t.t; m.textContent = s; e.replaceChildren(b, m); } }); }
  const w = innerWidth, h = innerHeight, at = (e, x, y, z) => { v3.set(x, y, z).project(cam); const ok = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; e.hidden = !ok; if (ok) e.style.transform = `translate(${((v3.x + 1) * w / 2).toFixed(1)}px,${((1 - v3.y) * h / 2).toFixed(1)}px) translate(-50%,-100%)`; }; for (let i = 0; i < 8; i++) { const t = LB[i].t; if (t) at(LB[i], t.x, t.y + W.ground(t.x, t.z), t.z); }
  const b = LB[8]; if (bub && time < bub[1]) { if (b.k !== bub[0]) { b.k = b.textContent = bub[0]; b.className = 'bub'; } at(b, P.x, P.y + (P.car ? P.car.H + .4 : 2.05), P.z); b.style.marginLeft = 0; } else { bub = null; b.hidden = true; }
}

const ARC = Math.PI * 63, cl2 = v => String(v).padStart(2, '0'), clock = () => fa(cl2(hour | 0) + ':' + cl2((hour % 1) * 60 | 0)); LG.clock = c => c ? clock() : (d => [d.getHours(), d.getMinutes(), d.getSeconds()].map(cl2).join(':'))(new Date()); { let t = ''; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, r = i % 4 ? 52 : 48; t += `M${(75 - Math.cos(a) * 56).toFixed(1)} ${(80 - Math.sin(a) * 56).toFixed(1)}L${(75 - Math.cos(a) * r).toFixed(1)} ${(80 - Math.sin(a) * r).toFixed(1)}`; } $('tk').innerHTML = `<path d="${t}"/>`; }
let hudT = 0, fr = 0, ft = 0, dist0 = '', plT, hunger = 0; const date = new Date().toLocaleDateString('fa-IR', { month: 'long', day: 'numeric' }), set = (i, v) => { const e = $(i); if (e.v !== v) { e.v = v; e.textContent = v; } };
let plEnd = 0; const place = (a, b, t = 3800) => { if (performance.now() < plEnd) return; if (t > 9999) plEnd = performance.now() + t; const e = $('place'); e.firstElementChild.textContent = a; e.lastElementChild.textContent = b; e.classList.add('on'); clearTimeout(plT); plT = setTimeout(() => e.classList.remove('on'), t); };
function hud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = .1; radar(); const c = P.car, S = JB.S, a = JB.act, st = JB.step, D = W.district(P.x, P.z); if (D !== dist0) { if (dist0) place('منطقه', D); dist0 = D; } const gz = W.green && P.x > W.green[0] && P.x < W.green[2] && P.z > W.green[1] && P.z < W.green[3]; $('gz').hidden = !gz;
  $('use').classList.toggle('on', !!c); $('use').hidden = !c && !target(); $('runb').classList.toggle('on', !!sprint); $('runb').setAttribute('aria-pressed', !!sprint); $('hornb').classList.toggle('on', !!hn);
  set('money', JB.toman(S.money).replace(' تومان', '')); set('lvh', 'لول ' + fa(S.lv)); $('xp').style.width = S.xp / need(S.lv) * 100 + '%'; $('en').style.width = S.energy + '%'; set('date', `${date}   ${clock()}`); if (SET.fps) set('fps', 'FPS ' + Math.round(fps));
  if (c) { const v = Math.abs(c.vf) * 3.6; $('speed').querySelector('b').textContent = fa(Math.round(v)); $('arc').setAttribute('stroke-dasharray', `${Math.min(1, v / 260) * ARC} 300`); set('fu', fa(Math.round(c.fuel * 45)) + ' لیتر'); set('hp', fa(Math.round(c.hp * 100)) + '٪'); $('fu0').style.color = c.fuel < .15 ? '#ff6d6d' : ''; $('hp0').style.color = c.hp < .3 ? '#ff6d6d' : ''; $('lightb').classList.toggle('on', lightsNow()); }
  if (S.energy < 12 && time > hunger) { hunger = time + 90; log('گرسنه‌ای و انرژیت داره تموم می‌شه. غذا بخور یا ‎/eat بزن.', 'err', 'هشدار:'); }
  $('act').hidden = !a; if (a) { set('act', a.t); $('act').classList.toggle('hot', !!a.hot); } $('task').hidden = !JB.job; if (JB.job) { set('tn', JB.job.d.name); const pr = JB.prog > 0, d = st ? Math.hypot(st.at[0] - P.x, st.at[1] - P.z) : 0; set('tt', !st ? 'منتظر مشتری…' : pr && st.wait ? st.wait : st.by === 'car' && c !== JB.job.car ? 'سوار ماشین کار شو' : st.text + (d > 12 ? '، ' + fa(d > 999 ? (d / 1000).toFixed(1) + ' کیلومتر' : Math.round(d / 10) * 10 + ' متر') : '')); $('tl').hidden = !st?.limit; if (st?.limit) { const l = Math.max(0, Math.ceil(JB.job.left)); set('tl', fa((l / 60 | 0) + ':' + cl2(l % 60))); } $('tp').style.width = JB.prog * 100 + '%'; }
}
$('runb').onclick = () => { sprint = sprint ? 0 : 1; hudT = 0; }; $('lightb').onclick = lights; $('camb').onclick = camMode; { const b = $('hornb'); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); sound(); horn(1); }; b.onpointerup = b.onpointercancel = () => horn(0); }
// اگر گوشی کم آورد وضوح را کم می‌کند
let fps = 60; function adapt(dt) { fr++; ft += dt; if (ft < 1.5) return; const f = fps = fr / ft; fr = ft = 0; if (q.has('fix') || SET.gfx === 'high') return; const n = f < 27 ? Math.max(.7, pr * .87) : f > 55 ? Math.min(devicePixelRatio, low ? 1.25 : 1.75, pr * 1.08) : pr; if (Math.abs(n - pr) > .02) { pr = n; r.setPixelRatio(pr); size(); } }

function step(dt) { time += dt; hour = SET.clock === 'day' ? 11 : SET.clock === 'night' ? 22 : (hour + dt / (NU.n.value > .5 ? 80 : 50)) % 24; if (P.car) drive(dt); else walk(dt); traffic(dt); populate(dt); mixer.update(dt); if (JB) { JB.update(dt); JB.pose(); } }
const view = dt => { camera(dt); NT.update(dt, hour, cam, P, cars, lightsNow()); W.update(dt, cam, time, NU.n.value); labels(dt); NET.labels(dt); };
let last = 0; const loop = t => { const raw = Math.min(.25, (t - last) / 1000 || .016); last = t; if (!document.querySelector('dialog[open]')) { const n = Math.min(4, Math.max(1, Math.ceil(raw / .025))), dt = Math.min(raw, .1) / n; for (let i = 0; i < n; i++) step(dt); RP.update(raw); } NET.update(raw); view(Math.min(raw, .1)); hud(raw); engine(raw); adapt(raw); r.render(sc, cam); };

// ───── ورود ─────
icons(); // ───── ورود و ثبت‌نام ─────
let signing = false, human = false, busy = false; const bot = on => { human = on; $('rb').setAttribute('aria-checked', on); $('rbt').textContent = on ? 'خب مث که نیستی' : 'ربات مبات که نیستی؟'; };
const regUI = on => { signing = on; $('reg').classList.toggle('up', on); $('rin').setAttribute('aria-selected', !on); $('rup').setAttribute('aria-selected', on); $('gt').textContent = on ? 'ثبت‌نام و ورود' : 'ورود به شهر'; $('rp').autocomplete = on ? 'new-password' : 'current-password'; $('rp').value = ''; $('re').textContent = ''; $('ru').value = on ? '' : AC.last(); };
bot(false); regUI(signing); $('rb').onclick = () => { bot(!human); $('re').textContent = ''; }; $('rin').onclick = () => regUI(false); $('rup').onclick = () => regUI(true); $('rr').onclick = () => RULES(); $('reg').onsubmit = e => { e.preventDefault(); $('go').click(); };
$('rv').onclick = () => { const on = $('rp').type === 'password'; $('rp').type = on ? 'text' : 'password'; $('rv').textContent = on ? 'پنهان' : 'نمایش'; };
async function auth() {
  const v = i => $(i).value.trim().replace(/\s+/g, ' '), u = AC.norm($('ru').value), p = $('rp').value.trim(), a = v('rf'), b = v('rl'), y = +AC.norm(v('ra')), ok = /^[\p{L}\u200c ]{2,12}$/u;
  const bad = !u ? ['ru', 'نام کاربریت رو بنویس.'] : signing && !AC.okUser(u) ? ['ru', 'نام کاربری: ۳ تا ۱۶ حرف انگلیسی یا عدد.'] : signing && AC.taken(u) ? ['ru', 'این نام کاربری گرفته شده.'] : !p ? ['rp', 'رمزت رو بنویس.'] : signing && p.length < 6 ? ['rp', 'رمز باید حداقل ۶ حرف باشه.'] : signing && !ok.test(a) ? ['rf', 'اسمت رو با حروف بنویس، حداقل دو حرف.'] : signing && !ok.test(b) ? ['rl', 'نام خانوادگیت رو با حروف بنویس.'] : signing && !(y >= 7 && y <= 99) ? ['ra', 'سنت رو با عدد بنویس.'] : signing && !$('rc').checked ? ['rc', 'اول قانون‌های شهر رو قبول کن.'] : !human ? ['rb', 'اول بگو ربات نیستی.'] : null;
  $('re').textContent = bad?.[1] || ''; if (bad) { $(bad[0]).focus(); return false; }
  const t = $('gt').textContent; $('gt').textContent = 'در حال بررسی…'; try { if (signing) await AC.signup(u, p, a + ' ' + b, y); else if (!await AC.login(u, p)) { $('re').textContent = 'نام کاربری یا رمز درست نیست.'; $('rp').value = ''; bot(false); return false; } return true; } catch { $('re').textContent = 'ورود توی این مرورگر ممکن نیست.'; return false; } finally { $('gt').textContent = t; }
}
async function mine() { if (!JB) return; JB.load(); const k = SKINS.find(k => k.id === JB.S.skin && JB.S.lv >= k.lv) || SKINS[0]; if (k !== skin) await wear(k).catch(() => {}); face(); }
API.applySet('fps');
let ok = false, want = false; function enter() {
  if (playing) return; playing = true; if (!q.has('test')) { P.x += Math.random() * 5 - 2.5; P.z += Math.random() * 3 - 1.5; } NET.enter(); $('launch').remove(); $('load').remove(); ui(); $('hud').hidden = false; fr = ft = 0; place('خوش اومدی به نگین‌شهر', myName(), 60000); log(`${myName()}، به نگین‌شهر خوش اومدی. ‎/help همه‌ی دستورها رو نشون می‌ده.`, 'sys', 'نگین‌شهر:'); log('کنار میدون، نشان زرد «از کجا شروع کنم؟» رو ببین.', 'ad', 'شروع:'); if (!q.has('test')) { fly = 1; last = performance.now(); r.setAnimationLoop(loop); } cv.focus();
}
function starfield() { const c = $('stars'), x = c.getContext('2d'), S = Array.from({ length: 210 }, () => [Math.random(), Math.random(), Math.random() ** 3 * 1.5 + .4, Math.random() * 7]); const f = t => { if (!c.isConnected) return; const w = c.width = innerWidth, h = c.height = innerHeight; for (const [a, b, s, p] of S) { x.globalAlpha = .35 + .6 * Math.abs(Math.sin(t / 1300 + p)); x.fillStyle = s > 1.4 ? '#ffd9a0' : '#cfe0ff'; x.beginPath(); x.arc(a * w, b * h, s, 0, 7); x.fill(); } requestAnimationFrame(f); }; f(0); }
$('go').onclick = async () => { if (busy) return; busy = true; sound(); try { if (!await auth()) return; document.activeElement?.blur(); await mine(); want = true; $('launch').hidden = true; if (ok) enter(); else starfield(); } finally { busy = false; } };
if (q.has('test')) AC.testUser(); boot().then(start).then(async () => {
  await mine(); NET.start(); marks(); face(); view(.05); r.render(sc, cam); ok = true; if (q.has('test')) { window.G = { NET, wear, SKINS, skins, emote, API, SET, get RP() { return RP; }, get NT() { return NT; }, get MT() { return MT; }, get hour() { return hour; }, set hour(v) { hour = v; }, get emo() { return emo; }, get hero() { return hero; }, get body() { return body; }, P, cars, drivers, W, step, camera, hud, use, into, K, B, IN, CARS, bring, get JB() { return JB; }, bigMap, r, sc, cam, set(o) { if ('cy' in o) cy = o.cy; if ('cp' in o) cp = o.cp; if ('sprint' in o) sprint = o.sprint; idle = o.idle ?? 0; dist = 9; }, draw() { view(.05); W.update(1, cam, time, NU.n.value); labT = 0; labels(0); hudT = 0; hud(1); r.info.reset(); r.render(sc, cam); return [r.info.render.calls, r.info.render.triangles]; } }; enter(); } else if (want) enter(); window.done = 'ready';
}).catch(e => { console.error(e); stop('بازی بارگذاری نشد. اینترنت را بررسی کن و صفحه را دوباره باز کن.'); if ($('launch')) $('launch').hidden = true; });
