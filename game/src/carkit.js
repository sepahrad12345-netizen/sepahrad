// بارگذاری ماشین + رنگ بدنه + پلاک ایران؛ هم نمایشگاه و هم بازی از همین استفاده می‌کنند
import { newWheels } from './wheel.js';
import { split } from './hubs.js';
import { tidy } from './inside.js';
import * as T from 'three';
import { Geo } from './geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glb } from './load.js';
import { PL } from './platepos.js';
// «solid»: چند متریال که در tools/join_cars.mjs یکی شده‌اند؛ خواص هر رأس در _mr است
export function mrMat(m) { m.userData.mr = 1; m.vertexColors = true; m.roughness = m.metalness = 1; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mr; varying vec4 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR = _mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMR;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb, vMR.z) * vColor.rgb; diffuseColor.a *= vMR.w;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.y;'); }; m.customProgramCacheKey = () => 'mr'; return m; }
// بدنه‌ی موتورها: آلفای بافت می‌گوید کجا رنگ خود موتور را می‌گیرد؛ نوشته و طرح و پلاک رنگ نمی‌گیرند
const TNT = (t, c) => `#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\ndiffuseColor.rgb = ${t}.rgb * vColor.rgb * mix(vec3(1.), ${c}, smoothstep(.35, .7, ${t}.a));\n#endif\n`;
export function tintMat(m) { m.userData.tint = 1; m.userData.hook = { u: {}, vd: '', vb: '', fd: '', fm: '', fe: TNT('t', 'uC') + 'a = 1.;\n' }; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', TNT('sampledDiffuseColor', 'diffuse') + '#include <roughnessmap_fragment>'); }; m.customProgramCacheKey = () => 'tint'; return m; }
// محور بعضی چرخ‌ها در فایل اصلی کمی کج است و موقع چرخیدن لنگ می‌زند؛ لبه‌ی دو طرف لاستیک در ۱۶ جهت سنجیده و صاف می‌شود
const VV = new T.Vector3(); export function tilt(w) {
  w.updateWorldMatrix(true, true); const inv = w.matrixWorld.clone().invert(), M = new T.Matrix4(), P = []; w.traverse(o => { if (!o.isMesh) return; M.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { VV.fromBufferAttribute(a, i).applyMatrix4(M); P.push(VV.x, VV.y, VV.z); } });
  let R = 0; for (let i = 0; i < P.length; i += 3) R = Math.max(R, Math.hypot(P[i + 1], P[i + 2])); const N = 16, lo = Array(N).fill(9), hi = Array(N).fill(-9); for (let i = 0; i < P.length; i += 3) { if (Math.hypot(P[i + 1], P[i + 2]) < R * .86) continue; const k = Math.floor((Math.atan2(P[i + 2], P[i + 1]) / 6.28318531 + 1) * N) % N; lo[k] = Math.min(lo[k], P[i]); hi[k] = Math.max(hi[k], P[i]); }
  let n = 0, b = 0, c = 0, m = 0; const X = []; for (let k = 0; k < N; k++) if (hi[k] > lo[k]) { const x = (lo[k] + hi[k]) / 2; X.push([x, (k + .5) / N * 6.28318531]); m += x; n++; } if (n < N) return null; m /= n; for (const [x, t] of X) { b += (x - m) * Math.cos(t) * 2 / n; c += (x - m) * Math.sin(t) * 2 / n; }
  let e0 = 0, e1 = 0; for (const [x, t] of X) { e0 += (x - m) ** 2; e1 += (x - m - b * Math.cos(t) - c * Math.sin(t)) ** 2; } return { b: b / (R * .95), c: c / (R * .95), deg: Math.atan(Math.hypot(b, c) / (R * .95)) * 57.3, fit: e0 ? 1 - e1 / e0 : 0 };
}
function trueUp(w, again = 1) {
  const t = tilt(w); if (!t || t.deg < .35 || t.deg > 12 || t.fit < .8) return; const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, -t.b, -t.c).normalize(), new T.Vector3(1, 0, 0));
  if (w.isMesh) { w.geometry = w.geometry.clone().applyQuaternion(q); } for (const o of w.children) { o.position.applyQuaternion(q); o.quaternion.premultiply(q); } if (again) trueUp(w, 0);
}
// کف چوبی اتاق بار (خود مدل کف نداشت)
let dk = null; function deck() { if (!dk) { const g = new Geo(), C = [0x7a5f3f, 0x6d5337, 0x846845, 0x735939]; for (let i = 0; i < 9; i++) g.box(-.86 + i * .1912, .7, -2.3, -.86 + (i + 1) * .1912 - .006, .738, .12, C[(i * 7) % 4], 1, true); for (const z of [-2.2, -1.3, -.4]) g.box(-.86, .737, z - .02, .86, .742, z + .02, 0x5d6368, 1); dk = [g.build(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 })]; } const m = new T.Mesh(...dk); m.name = 'deck'; m.receiveShadow = true; return m; }
export async function loadCar(c, base = './assets/models/cars/', lod = false) {
  const g = await glb(base + c.id + (lod === 'mid' || lod === 'near' ? '.' + lod : lod ? '.lod' : '') + '.glb'), m = g.scene, wheels = []; let paint;
  const phys = new Map();
  m.traverse(o => {
    if (/^wheel_..$/.test(o.name)) wheels.push(o);
    if (!o.isMesh) return; const k = o.material; o.castShadow = !/^(glass|glassy|lens)$/.test(k.name); o.receiveShadow = o.castShadow;
    if (k.name === 'paint') {
      if (!phys.has(k)) { const p = new T.MeshPhysicalMaterial({ map: k.map, normalMap: k.normalMap, roughnessMap: k.roughnessMap, metalnessMap: k.metalnessMap, metalness: k.metalness, roughness: k.roughness, clearcoat: k.map ? .9 : 1, clearcoatRoughness: k.map ? .12 : .04, side: T.DoubleSide, vertexColors: k.vertexColors }); p.name = 'paint'; if (c.moto && k.map) tintMat(p); phys.set(k, p); }
      o.material = paint = phys.get(k); if (c.color) paint.color.set(c.color);
    }
    if (k.name === 'solid' || k.name === 'glassy') { if (!k.userData.mr) mrMat(k); if (k.name === 'solid') { paint ||= k; if (c.color) k.color.set(c.color); } }
    if (k.name === 'glass' || k.name === 'lens' || k.name === 'glassy') { k.depthWrite = false; k.envMapIntensity = 1.5; o.renderOrder = 2; }
    if (c.id === 'peugeot206' && o.geometry.attributes.color && !o.geometry.userData.nt) { const a = o.geometry.attributes.color; o.geometry.userData.nt = 1; for (let i = 0; i < a.count; i++) if (a.getY(i) > a.getX(i) * 1.6 && a.getY(i) > .3) a.setXYZ(i, .20, .215, .225); }
    if (/Tire_Cover/.test(k.name)) k.color.set(0xa3a7ab);
    for (const t of [k.map, k.normalMap]) if (t) t.anisotropy = 8;
  });
  for (const w of wheels) { trueUp(w); w.traverse(o => { const a = o.isMesh && o.geometry.attributes.color; if (!a || o.material.map || o.geometry.userData.dim) return; o.geometry.userData.dim = 1; for (let i = 0; i < a.count; i++) { const r = a.getX(i), g = a.getY(i), b = a.getZ(i), l = Math.max(r, g, b); if (l > .52 && l - Math.min(r, g, b) < .16) { const k = .52 / l; a.setXYZ(i, r * k, g * k, b * k); } } }); } if (lod !== true) tidy(m, c.id); split(m, c, lod !== true);
  if ((lod === true || lod === 'kit') && !m.userData.nw) { m.userData.nw = 1; newWheels(m, c); } if (lod === true) return m; m.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(m); plates(m, c, bb, lod || '');
  if (c.id === 'titan') m.add(deck());
  return { root: m, wheels, bb, setColor: x => c.color && paint?.color.set(x) };
}
export function plateTexture(code = ['۱۲', 'ب', '۳۴۵', '۱۱']) {
  const k = document.createElement('canvas'); k.width = 1040; k.height = 220; const x = k.getContext('2d');
  x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, 1040, 220); x.fillStyle = '#0a3f94'; x.fillRect(0, 0, 100, 220);
  x.fillStyle = '#229a4a'; x.fillRect(16, 20, 68, 14); x.fillStyle = '#fff'; x.fillRect(16, 34, 68, 14); x.fillStyle = '#d3242b'; x.fillRect(16, 48, 68, 14);
  x.fillStyle = '#fff'; x.font = '700 34px Vazirmatn'; x.textAlign = 'center'; x.direction = 'ltr'; x.fillText('I.R.', 50, 150); x.fillText('IRAN', 50, 192);
  x.fillStyle = '#111'; x.font = '800 168px Vazirmatn'; x.fillText(code[0], 215, 172); x.fillText(code[1], 410, 160); x.fillText(code[2], 665, 172); x.font = '700 44px Vazirmatn'; x.fillText('ایران', 940, 62); x.font = '800 108px Vazirmatn'; x.fillText(code[3], 940, 178);
  x.lineWidth = 10; x.strokeStyle = '#111'; x.strokeRect(5, 5, 1030, 210); x.beginPath(); x.moveTo(845, 0); x.lineTo(845, 220); x.stroke();
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
let pm;
// جای پلاک روی بدنه از قبل حساب شده (tools/platepos)؛ حساب کردنش روی گوشی هر بار که ماشینی می‌آمد بازی را نگه می‌داشت
export const PLNEW = {};
export function plates(m, c, bb, v = '') {
  pm ||= new T.MeshStandardMaterial({ map: plateTexture(), roughness: .45, metalness: 0 }); const rc = new T.Raycaster(), Q = [], body = m.getObjectByName('body'), hw = .26, hh = .055;
  c.plate.forEach((y, i) => {
    if (!y) return; const s = i ? -1 : 1, key = [c.id, v, i, y].join('|'); let r = PL[key]; if (!r) { r = PLNEW[key] = find() || [0]; } if (r.length > 1) Q.push(new T.PlaneGeometry(.52, c.id === 'rav4' && !i ? .165 : .11).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-r[1], i ? Math.PI : 0, 0, 'YXZ')).setPosition(0, y, r[0] * s)));
    function find() { const hit = (x, yy) => { rc.set(new T.Vector3(x, yy, s * (Math.abs(i ? bb.min.z : bb.max.z) + 1)), new T.Vector3(0, 0, -s)); return rc.intersectObject(body, true).find(h => h.distance < 1.9)?.point.z; };
    const hz = (x, yy) => { const z = hit(x, yy); return z === undefined ? -9 : z * s; };
    // صفحه‌ای که روی گوشه‌ها و وسط بنشیند و توی بدنه فرو نرود
    const xs = [-hw, -hw / 2, 0, hw / 2, hw], top = Math.max(...xs.map(x => hz(x, y + hh))), bot = Math.max(...xs.map(x => hz(x, y - hh))), mid = Math.max(...xs.map(x => hz(x, y))); if (mid < 0) return null;
    let a = top > 0 && bot > 0 ? Math.atan2(bot - top, 2 * hh) : 0; a = T.MathUtils.clamp(a, -.45, .45); const z = Math.max(mid, top > 0 && bot > 0 ? (top + bot) / 2 : mid) + .008 + (i ? 0 : { rav4: .035, gt3: .014, maybach: .014, pride: .035, peugeot206: .035 }[c.id] || 0);
    return [+z.toFixed(4), +a.toFixed(4)]; }
  });
  if (Q.length) { const p = new T.Mesh(Q.length > 1 ? mergeGeometries(Q) : Q[0], pm); p.name = 'plate'; m.add(p); }
}
