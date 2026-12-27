// نمایش زنده‌ی شخصیت با همان موتور بازی
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const cv = document.getElementById('c'), msg = document.getElementById('msg'), q = new URLSearchParams(location.search);
const fail = t => { msg.textContent = t; };
let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch { fail('این مرورگر نمایش سه‌بعدی را پشتیبانی نمی‌کند. صفحه را با کروم باز کن.'); throw new Error('webgl'); }
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .05, 80);
// آسمان غروب برای نور محیط
const sky = new T.Scene(); sky.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(1.,.72,.45),vec3(.30,.46,.72),smoothstep(0.,.55,h));c=mix(c,vec3(.20,.17,.14),smoothstep(.02,-.08,h));c+=vec3(1.,.7,.4)*pow(max(dot(d,normalize(vec3(-.6,.45,.7))),0.),24.)*2.;gl_FragColor=vec4(c,1.);}' })));
sc.environment = new T.PMREMGenerator(r).fromScene(sky, .02).texture; sc.environmentIntensity = .85; sc.fog = new T.Fog(0xb59f86, 9, 30); sc.background = new T.Color(0xb59f86);
const sun = new T.DirectionalLight(0xffd9a8, 3.1); sun.position.set(-3.4, 4.6, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 16 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3; sc.add(sun);
const rim = new T.DirectionalLight(0x9fc0ff, .9); rim.position.set(3, 3, -4); sc.add(rim);
const tl = new T.TextureLoader(), tex = (n, x, y) => { const t = tl.load(`./assets/tex/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ map: tex('floor_concrete', 16, 16), color: 0xa89f94, roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const wall = new T.Mesh(new T.PlaneGeometry(40, 6), new T.MeshStandardMaterial({ map: tex('wall_brick_red', 40, 6), color: 0x9d968c, roughness: .95 })); wall.position.set(0, 3, -2.6); wall.receiveShadow = true; const bg = new T.Group(); bg.add(wall); sc.add(bg);
let yaw = .42, pitch = .05, zoom = 1, face = 0, faceT = q.has('face') ? 1 : 0, mixer, cur, acts = {}, fl = 0; if (q.has('yaw')) yaw = +q.get('yaw');
const root = new T.Group(); sc.add(root);
new GLTFLoader().load('./assets/models/hero.glb', g => {
  const m = g.scene; m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const k = o.material; for (const t of [k.map, k.normalMap]) if (t) t.anisotropy = 8; if (k.name === 'tank') { k.transparent = false; k.alphaTest = .5; k.alphaToCoverage = true; k.side = T.DoubleSide; } if (k.name === 'eye') { k.normalMap = null; k.envMapIntensity = 1.4; } });
  root.add(m); mixer = new T.AnimationMixer(m); for (const c of g.animations) acts[c.name] = mixer.clipAction(c); play(q.get('a') || 'Idle', 0); if (q.has('t')) mixer.setTime(+q.get('t')); msg.remove(); requestAnimationFrame(() => requestAnimationFrame(() => { window.done = Object.keys(acts).join(); }));
}, undefined, () => fail('شخصیت بارگذاری نشد. اینترنت را بررسی کن و صفحه را دوباره باز کن.'));
function play(n, f = .3) { const a = acts[n]; if (!a || a === cur) return; a.reset().play(); if (cur) cur.crossFadeTo(a, f, false); cur = a; cur.n = n; document.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === n)); }
document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => play(b.dataset.a));
const fb = document.getElementById('face'); fb.onclick = () => { faceT = faceT ? 0 : 1; zoom = 1; fb.setAttribute('aria-pressed', !!faceT); };
const P = new Map(); let pd = 0; cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; }; cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pd = 0; };
cv.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; if (P.size === 1) { yaw -= (e.clientX - o[0]) * .008; pitch = T.MathUtils.clamp(pitch + (e.clientY - o[1]) * .004, -.04, .7); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) setZ(pd / d); pd = d; } };
const setZ = k => zoom = T.MathUtils.clamp(zoom * k, .45, 1.6); cv.addEventListener('wheel', e => { e.preventDefault(); setZ(Math.exp(e.deltaY * .001)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest?.('button')) return; if (e.key === 'ArrowLeft') yaw -= .15; if (e.key === 'ArrowRight') yaw += .15; });
function size() { const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
const ck = new T.Clock(), look = new T.Vector3();
r.setAnimationLoop(() => {
  const dt = Math.min(ck.getDelta(), .05); if (!q.has('t')) mixer?.update(dt); face = q.has('t') ? faceT : T.MathUtils.damp(face, faceT, 6, dt);
  const sp = cur?.n === 'Walk' ? 1.05 : cur?.n === 'Run' ? 3.07 : 0; fl += sp * dt; floor.material.map.offset.y = fl * 16 / 40 % 1;
  const ar = cam.aspect, full = Math.max(4.1, 2.2 / ar), d = T.MathUtils.lerp(full, Math.max(1.35, .62 / ar), face) * zoom, y = T.MathUtils.lerp(.88, 1.60, face); look.set(0, y, 0); cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(look);
  bg.rotation.y = yaw; sun.position.set(-3.4, 4.6, 4.2).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw * .6); r.render(sc, cam);
});
