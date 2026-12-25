// بارگذاری ماشین + رنگ بدنه + پلاک ایران؛ هم نمایشگاه و هم بازی از همین استفاده می‌کنند
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glb } from './load.js';
import { PL } from './platepos.js';
// «solid»: چند متریال که در tools/join_cars.mjs یکی شده‌اند؛ خواص هر رأس در _mr است
export function mrMat(m) { m.userData.mr = 1; m.vertexColors = true; m.roughness = m.metalness = 1; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _mr; varying vec4 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR = _mr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMR;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb, vMR.z) * vColor.rgb; diffuseColor.a *= vMR.w;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.y;'); }; m.customProgramCacheKey = () => 'mr'; return m; }
export async function loadCar(c, base = './assets/models/cars/', lod = false) {
  const g = await glb(base + c.id + (lod === 'mid' || lod === 'near' ? '.' + lod : lod ? '.lod' : '') + '.glb'), m = g.scene, wheels = []; let paint;
  const phys = new Map();
  m.traverse(o => {
    if (/^wheel_..$/.test(o.name)) wheels.push(o);
    if (!o.isMesh) return; const k = o.material; o.castShadow = !/^(glass|glassy|lens)$/.test(k.name); o.receiveShadow = o.castShadow;
    if (k.name === 'paint') {
      if (!phys.has(k)) { const p = new T.MeshPhysicalMaterial({ map: k.map, normalMap: k.normalMap, roughnessMap: k.roughnessMap, metalnessMap: k.metalnessMap, metalness: k.metalness, roughness: k.roughness, clearcoat: k.map ? .9 : 1, clearcoatRoughness: k.map ? .12 : .04, side: T.DoubleSide }); p.name = 'paint'; phys.set(k, p); }
      o.material = paint = phys.get(k); if (c.color) paint.color.set(c.color);
    }
    if (k.name === 'solid' || k.name === 'glassy') { if (!k.userData.mr) mrMat(k); if (k.name === 'solid') { paint ||= k; if (c.color) k.color.set(c.color); } }
    if (k.name === 'glass' || k.name === 'lens' || k.name === 'glassy') { k.depthWrite = false; k.envMapIntensity = 1.5; o.renderOrder = 2; }
    if (/Tire_Cover/.test(k.name)) k.color.set(0xa3a7ab);
    for (const t of [k.map, k.normalMap]) if (t) t.anisotropy = 8;
  });
  if (lod === true) return m; m.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(m); plates(m, c, bb, lod || '');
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
    if (!y) return; const s = i ? -1 : 1, key = [c.id, v, i, y].join('|'); let r = PL[key]; if (!r) { r = PLNEW[key] = find() || [0]; } if (r.length > 1) Q.push(new T.PlaneGeometry(.52, .11).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-r[1], i ? Math.PI : 0, 0, 'YXZ')).setPosition(0, y, r[0] * s)));
    function find() { const hit = (x, yy) => { rc.set(new T.Vector3(x, yy, s * (Math.abs(i ? bb.min.z : bb.max.z) + 1)), new T.Vector3(0, 0, -s)); return rc.intersectObject(body, true).find(h => h.distance < 1.9)?.point.z; };
    const hz = (x, yy) => { const z = hit(x, yy); return z === undefined ? -9 : z * s; };
    // صفحه‌ای که روی گوشه‌ها و وسط بنشیند و توی بدنه فرو نرود
    const xs = [-hw, -hw / 2, 0, hw / 2, hw], top = Math.max(...xs.map(x => hz(x, y + hh))), bot = Math.max(...xs.map(x => hz(x, y - hh))), mid = Math.max(...xs.map(x => hz(x, y))); if (mid < 0) return null;
    let a = top > 0 && bot > 0 ? Math.atan2(bot - top, 2 * hh) : 0; a = T.MathUtils.clamp(a, -.45, .45); const z = Math.max(mid, top > 0 && bot > 0 ? (top + bot) / 2 : mid) + .008 + (i ? 0 : { gt3: .014, maybach: .014, pride: .035, peugeot206: .035 }[c.id] || 0);
    return [+z.toFixed(4), +a.toFixed(4)]; }
  });
  if (Q.length) { const p = new T.Mesh(Q.length > 1 ? mergeGeometries(Q) : Q[0], pm); p.name = 'plate'; m.add(p); }
}
