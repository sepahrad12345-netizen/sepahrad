// بارگذاری ماشین + رنگ بدنه + پلاک ایران؛ هم نمایشگاه و هم بازی از همین استفاده می‌کنند
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const ld = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function loadCar(c, base = './assets/models/cars/', lod = false) {
  const g = await ld.loadAsync(base + c.id + (lod ? '.lod' : '') + '.glb'), m = g.scene, wheels = []; let paint;
  const phys = new Map();
  m.traverse(o => {
    if (/^wheel_..$/.test(o.name)) wheels.push(o);
    if (!o.isMesh) return; const k = o.material; o.castShadow = k.name !== 'glass' && k.name !== 'lens'; o.receiveShadow = o.castShadow;
    if (k.name === 'paint') {
      if (!phys.has(k)) { const p = new T.MeshPhysicalMaterial({ map: k.map, normalMap: k.normalMap, roughnessMap: k.roughnessMap, metalnessMap: k.metalnessMap, metalness: k.metalness, roughness: k.roughness, clearcoat: k.map ? .4 : 1, clearcoatRoughness: k.map ? .35 : .04, side: T.DoubleSide }); p.name = 'paint'; phys.set(k, p); }
      o.material = paint = phys.get(k); if (c.color) paint.color.set(c.color);
    }
    if (k.name === 'glass' || k.name === 'lens') { k.depthWrite = false; k.envMapIntensity = 1.5; o.renderOrder = 2; }
    for (const t of [k.map, k.normalMap]) if (t) t.anisotropy = 8;
  });
  if (lod) return m; m.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(m); plates(m, c, bb);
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
export function plates(m, c, bb) {
  pm ||= new T.MeshStandardMaterial({ map: plateTexture(), roughness: .45, metalness: 0 }); const rc = new T.Raycaster(), body = m.getObjectByName('body'), hw = .26, hh = .055;
  c.plate.forEach((y, i) => {
    if (!y) return; const s = i ? -1 : 1, hit = (x, yy) => { rc.set(new T.Vector3(x, yy, s * (Math.abs(i ? bb.min.z : bb.max.z) + 1)), new T.Vector3(0, 0, -s)); return rc.intersectObject(body, true).find(h => h.distance < 1.9)?.point.z; };
    const hz = (x, yy) => { const z = hit(x, yy); return z === undefined ? -9 : z * s; };
    // صفحه‌ای که روی گوشه‌ها و وسط بنشیند و توی بدنه فرو نرود
    const xs = [-hw, -hw / 2, 0, hw / 2, hw], top = Math.max(...xs.map(x => hz(x, y + hh))), bot = Math.max(...xs.map(x => hz(x, y - hh))), mid = Math.max(...xs.map(x => hz(x, y))); if (mid < 0) return;
    let a = top > 0 && bot > 0 ? Math.atan2(bot - top, 2 * hh) : 0; a = T.MathUtils.clamp(a, -.45, .45); const z = Math.max(mid, top > 0 && bot > 0 ? (top + bot) / 2 : mid) + .008;
    const p = new T.Mesh(new T.BoxGeometry(.52, .11, .006), [0, 0, 0, 0, 1, 0].map(f => f ? pm : (plates.b ||= new T.MeshStandardMaterial({ color: 0x15161a, roughness: .6 })))); p.name = 'plate'; p.position.set(0, y, z * s); p.rotation.order = 'YXZ'; p.rotation.set(-a, i ? Math.PI : 0, 0); m.add(p);
  });
}
