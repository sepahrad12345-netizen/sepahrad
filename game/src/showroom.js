// نمایشگاه زنده‌ی ماشین‌ها با همان موتور بازی
import * as T from 'three';
import { CARS, GROUPS, PAINTS } from './carlist.js';
import { loadCar } from './carkit.js';
const $ = i => document.getElementById(i), cv = $('c'), msg = $('msg'), q = new URLSearchParams(location.search);
let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch { msg.textContent = 'این مرورگر نمایش سه‌بعدی را پشتیبانی نمی‌کند. صفحه را با کروم باز کن.'; throw new Error('webgl'); }
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 400);
// آسمان عصر تهران با خط کوه؛ همین آسمان روی بدنه هم منعکس می‌شود
const SUN = new T.Vector3(-.62, .36, .55).normalize();
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN }, env: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 s;uniform float env;
float h1(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float h2(vec2 a){return fract(sin(dot(a,vec2(12.9,78.2)))*43758.5);}float n2(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(p);float h=d.y,a=atan(d.x,d.z)*6.;float sd=max(dot(d,s),0.);
vec3 c=mix(vec3(.86,.47,.22),vec3(.07,.19,.46),pow(clamp(h*1.9,0.,1.),.6));c+=vec3(1.,.62,.3)*pow(sd,6.)*.5;
if(h>.02){vec2 u=d.xz/(h+.12)*1.4;float k=n2(u)*.5+n2(u*2.1+3.)*.27+n2(u*4.3)*.15+n2(u*8.7)*.08;c=mix(c,vec3(.95,.66,.47),smoothstep(.48,.78,k)*.65*smoothstep(.02,.2,h));}
c+=vec3(1.,.85,.6)*(pow(sd,900.)*(env>.5?60.:14.)+pow(sd,60.)*.6);
float m=.018+.05*n(a*1.1+9.)+.022*n(a*3.7)+.008*n(a*9.)+.003*n(a*31.);vec2 mu=vec2(a*9.+h*22.,h*70.);float rk=n2(mu)*.5+n2(mu*2.3)*.3+n2(mu*5.1)*.2;float snow=smoothstep(.045,.075,h+(rk-.5)*.035);vec3 mc=mix(vec3(.23,.215,.24),vec3(.72,.70,.72),snow*.75);mc*=.6+.8*rk;mc=mix(mc,vec3(.62,.40,.27),.45-.35*smoothstep(0.,.06,h));
c=mix(mc,c,smoothstep(m-.0012,m+.0012,h));
c=mix(c,env>.5?vec3(.11,.11,.115):vec3(.26,.20,.16),smoothstep(.004,-.01,h));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const dome = new T.Mesh(new T.SphereGeometry(300, 48, 32), skyM); { const s2 = new T.Scene(), d2 = dome.clone(); d2.material = skyM.clone(); d2.material.uniforms.s.value = SUN; d2.material.uniforms.env.value = 1; d2.material.toneMapped = false; s2.add(d2); const g = new T.PMREMGenerator(r); sc.environment = g.fromScene(s2, 0, .1, 400).texture; } sc.add(dome); sc.environmentIntensity = 1; sc.fog = new T.Fog(0x7d6250, 30, 130);
const sun = new T.DirectionalLight(0xffe0b8, 3.2); sun.position.copy(SUN).multiplyScalar(12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 24 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .02; sun.shadow.radius = 4; sc.add(sun);
const tl = new T.TextureLoader(), tex = n => { const t = tl.load(`./assets/tex/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(80, 80); if (!n.endsWith('rough')) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const road = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ map: tex('asphalt'), roughnessMap: tex('asphalt_rough'), color: 0xc9c2b8, roughness: 1 })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; sc.add(road);
const lines = new T.Group(), lm = new T.MeshStandardMaterial({ color: 0xd8d5cc, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), dash = new T.InstancedMesh(new T.PlaneGeometry(.14, 3).rotateX(-Math.PI / 2), lm, 80); { const m = new T.Matrix4(); for (let i = 0; i < 80; i++) dash.setMatrixAt(i, m.makeTranslation(i % 2 ? 1.9 : -5.4, .004, ((i >> 1) - 20) * 9)); dash.frustumCulled = false; dash.receiveShadow = true; lines.add(dash); const e = new T.Mesh(new T.PlaneGeometry(.16, 240).rotateX(-Math.PI / 2), lm); e.position.set(-1.9 - 3.6 + 3.6, .004, 0); e.receiveShadow = true; lines.add(e); } sc.add(lines);
// سایه‌ی تماس زیر ماشین
const blob = (() => { const k = document.createElement('canvas'); k.width = 128; k.height = 256; const x = k.getContext('2d'); x.filter = 'blur(12px)'; x.fillStyle = '#000'; x.fillRect(26, 26, 76, 204); const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(k), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })); m.position.y = .006; m.renderOrder = 1; sc.add(m); return m; })();
let yaw = q.has('yaw') ? +q.get('yaw') : .68, pitch = q.has('pitch') ? +q.get('pitch') : .1, zoom = +(q.get('zoom') || 1), car, idx = -1, tok = 0, sp = 0, go = q.has('go'), wr = .31;
const free = c => { sc.remove(c.root); c.root.traverse(o => { if (o.isMesh && o.name !== 'plate') { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose?.(); } }); };
async function show(i) {
  if (i === idx) return; idx = i; const c = CARS[i], t = ++tok; $('name').textContent = c.name; msg.textContent = 'در حال آوردن ماشین…'; strip(c.group, i); $('cars').children[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches || !car ? 'auto' : 'smooth' });
  $('paint').toggleAttribute('data-off', !c.color); press('paint', PAINTS.findIndex(p => p[1] === c.color));
  try { await document.fonts.load('800 100px Vazirmatn', 'ب۱۲'); const n = await loadCar(c); if (t !== tok) return free(n); if (car) free(car); car = n; sc.add(n.root); wr = n.wheels[0]?.position.y || .31; const s = n.bb.getSize(new T.Vector3()); blob.scale.set((s.x - .25) * 1.5, 1, s.z * 1.12); msg.textContent = ''; window.info = r.info.render; requestAnimationFrame(() => requestAnimationFrame(() => { window.done = JSON.stringify([c.id, r.info.render.calls, r.info.render.triangles, n.wheels.length]); })); }
  catch (e) { if (t === tok) { idx = -1; msg.textContent = 'این ماشین بارگذاری نشد. اینترنت را بررسی کن و دوباره انتخابش کن.'; console.error(e); } }
}
const press = (id, i) => [...$(id).querySelectorAll('button')].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
const strip = (g, i) => { press('groups', GROUPS.findIndex(x => x[0] === g)); [...$('cars').children].forEach((b, k) => { b.hidden = CARS[k].group !== g; b.setAttribute('aria-pressed', k === i); }); };
GROUPS.forEach(([g, n]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { if (CARS[idx]?.group !== g) show(CARS.findIndex(c => c.group === g)); }; $('groups').append(b); });
CARS.forEach((c, i) => { const b = document.createElement('button'); b.textContent = c.name; b.onclick = () => show(i); $('cars').append(b); const l = document.createElement('li'), a = document.createElement('a'); a.href = c.credit.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = c.credit.title; l.append(a, ' by ' + c.credit.author); $('cl').append(l); });
PAINTS.forEach(([n, h], i) => { const b = document.createElement('button'); b.dataset.c = h; b.style.setProperty('--c', h); b.title = n; b.setAttribute('aria-label', n); b.onclick = () => { car?.setColor(h); press('paint', i); }; $('paint').append(b); });
$('go').onclick = () => { go = !go; $('go').textContent = go ? 'توقف' : 'حرکت'; $('go').setAttribute('aria-pressed', go); }; $('cr').onclick = () => $('dl').showModal(); $('cx').onclick = () => $('dl').close();
const P = new Map(); let pd = 0; cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; }; cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pd = 0; };
cv.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; if (P.size === 1) { yaw -= (e.clientX - o[0]) * .008; pitch = T.MathUtils.clamp(pitch + (e.clientY - o[1]) * .004, -.02, 1.1); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) setZ(pd / d); pd = d; } };
const setZ = k => zoom = T.MathUtils.clamp(zoom * k, .4, 1.5); cv.addEventListener('wheel', e => { e.preventDefault(); setZ(Math.exp(e.deltaY * .001)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest?.('button,dialog')) return; if (e.key === 'ArrowLeft') yaw -= .15; if (e.key === 'ArrowRight') yaw += .15; });
function size() { const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
const ck = new T.Clock(), look = new T.Vector3(); let dist = 0;
r.setAnimationLoop(() => {
  const dt = Math.min(ck.getDelta(), .05); sp = T.MathUtils.damp(sp, go ? 16 : 0, 1.4, dt); if (sp < .02) sp = 0; dist += sp * dt;
  road.material.map.offset.y = road.material.roughnessMap.offset.y = (dist * 80 / 240) % 1; dash.position.z = -(dist % 9); if (car) { for (const w of car.wheels) w.rotation.x = dist / wr % (Math.PI * 2); const b = car.root.getObjectByName('body'); if (b) b.position.y = (b.userData.y ??= b.position.y) + (sp ? Math.sin(dist * 1.7) * .0025 * sp / 16 : 0); }
  // فاصله طوری که کل ماشین در هر نسبت صفحه جا شود
  const half = Math.abs(Math.sin(yaw)) * 2.35 + Math.abs(Math.cos(yaw)) * 1.05 + .02, tv = Math.tan(cam.fov * Math.PI / 360), d = Math.max(half / (tv * cam.aspect), 1.35 / tv) * zoom + .35, tall = cam.aspect < 1; look.set(0, .68 - (tall ? .1 : .22) * zoom, 0); cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.max(look.y + Math.sin(pitch) * d, .12), Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(look); dome.position.copy(cam.position); r.render(sc, cam);
});
const st = CARS.findIndex(c => c.id === (q.get('car') || location.hash.slice(1))); show(Math.max(0, st));
