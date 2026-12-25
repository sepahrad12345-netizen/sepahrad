// گاراژ سه‌بعدی: مدل‌های خود بازی، زیر نور استودیو و روی کف براق
import * as T from 'three';
import { CARS, PAINTS } from '../src/carlist.js';
import { CARS as LIST } from './data.js';
import { loadCar } from '../src/carkit.js';
const PRICE = Object.fromEntries(LIST.map(([n, , p]) => [n, p])); const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches, fa = n => n.toLocaleString('fa');
const L = [['aventador', 'Aventador', 'لامبورگینی اونتادور', 90, '#c9a21a', .62], ['chiron', 'Chiron', 'بوگاتی شیرون', 220, 0, -.6], ['f8', 'F8 Tributo', 'فراری F8', 105, 0, .7], ['porsche911', '911', 'پورشه ۹۱۱', 56, '#33373b', -.7], ['panamera', 'Panamera', 'پورشه پانامرا', 54, 0, .8], ['m4', 'M4', 'ب‌ام‌و M4', 42, 0, -.55], ['cullinan', 'Cullinan', 'رولزرویس کالینان', 76, 0, .75], ['g63', 'G63', 'بنز G63', 0, 0, .7], ['gtr', 'GT-R', 'نیسان GT-R', 0, 0, -.65], ['amggt', 'AMG GT', 'بنز AMG GT', 0, 0, .7], ['maybach', 'Maybach', 'مرسدس مایباخ', 0, 0, -.8], ['peugeot405', '405', 'پژو ۴۰۵', 0, 0, .7], ['l90', 'Tondar', 'تندر ۹۰', 0, 0, -.7], ['samand', 'Samand', 'سمند', 0, 0, -.7], ['peugeot206', '206', 'پژو ۲۰۶', 0, 0, .7], ['pride', 'Pride', 'پراید', 2, '#e9e9e4', -.7]];
for (const q of L) q[3] = PRICE[CARS.find(c => c.id === q[0]).name]; // قیمت از همان لیست بازی
const cv = $('#car'), box = $('#gar'), r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; let dpr = Math.min(2, devicePixelRatio || 1);
const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60);
{ // نور: چند سافت‌باکس بلند در اتاق سیاه؛ فقط همین‌ها روی بدنه دیده می‌شوند
  const s = new T.Scene(), bx = (x, y, z, w, h, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, .4, 0); s.add(m); }; s.background = new T.Color(0x060807);
  bx(0, 6, 0, 1.5, 9, 9); bx(-3.4, 5.2, 0, .5, 9, 7); bx(3.4, 5.2, 0, .5, 9, 7); bx(-8, 1.9, 1, 10, .7, 6); bx(8, 1.9, -1, 10, .7, 6); bx(0, 2.2, 9, 5, .9, 4); bx(0, 2.4, -9, 7, 1.2, 5); bx(7, 1, 7, 1.2, 3, 3); bx(-7, 1, -7, 1.2, 3, 3); const g = new T.PMREMGenerator(r); sc.environment = g.fromScene(s, .012, .1, 40).texture; }
const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(3, 6, 4); sc.add(key);
// کف: آینه‌ی تیره‌ای که به لبه‌ها محو می‌شود
const floor = new T.Mesh(new T.CircleGeometry(7, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float d=length(u*vec2(.62,.42));vec3 c=vec3(.018,.022,.020)+vec3(.05,.058,.054)*k*exp(-d*d*1.2);float s=exp(-dot(u*vec2(1.25,.48),u*vec2(1.25,.48))*1.5);c*=1.-.75*s;gl_FragColor=vec4(c,mix(.0,.9,smoothstep(2.9,1.2,d)));}' })); floor.renderOrder = -1; sc.add(floor);
const mir = new T.Group(); mir.scale.y = -1; sc.add(mir);
let cur = -1, car = null, tok = 0, yaw = .6, vy = 0, pit = .1, on = 0, want = 0, seen = 0, idle = 0, down = null, col = null; const face = new FontFace('Vazirmatn', 'url(../assets/fonts/Vazirmatn.woff2)', { weight: '100 900' }); document.fonts.add(face);
const free = c => { sc.remove(c.root); mir.clear(); c.root.traverse(o => { if (o.isMesh && o.name !== 'plate') { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose?.(); } }); };
async function show(i) {
  i = (i + L.length) % L.length; if (i === cur) return; cur = i; const [id, big, fn, pr, c, y] = L[i], me = ++tok, m = { ...CARS.find(q => q.id === id) }; if (c) m.color = c; want = 0; $('#gs').textContent = ''; box.classList.add('sw');
  [...$('#gl').children].forEach((b, k) => { b.setAttribute('aria-pressed', k === i); if (k === i && seen) $('#gl').scrollTo({ left: b.offsetLeft - ($('#gl').clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); });
  const wait = setTimeout(() => { if (me === tok) $('#gs').textContent = 'در حال آوردن ماشین…'; }, 500);
  try { await face.load().catch(() => {}); const [n] = await Promise.all([loadCar(m, '../assets/models/cars/', (navigator.deviceMemory || 8) < 4 ? 'near' : false), new Promise(y => setTimeout(y, car && !still ? 480 : 0))]); if (me !== tok) return free(n); if (car) free(car); car = n; on = 0;
    const s = n.bb.getSize(new T.Vector3()); n.root.scale.setScalar(Math.min(1.1, 4.7 / s.z)); sc.add(n.root); const k = n.root.clone(true); k.traverse(o => { o.renderOrder = -3; }); mir.add(k); yaw = y - .35; vy = 0; idle = 2; want = 1; col = m.color;
    $('#gb').textContent = big; $('#gn').textContent = fn; $('#gp').textContent = fa(pr) + ' میلیون تومان'; $('#gc').style.visibility = m.color ? '' : 'hidden'; [...$('#gc').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.c === col)); $('#gs').textContent = ''; box.classList.remove('sw'); }
  catch (e) { if (me === tok) { cur = -1; box.classList.remove('sw'); $('#gs').textContent = 'این ماشین نیامد. اینترنت را بررسی کن و دوباره بزن.'; console.warn(e); } } finally { clearTimeout(wait); }
}
L.forEach(([, , fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = fn; b.onclick = () => show(i); $('#gl').append(b); });
const FA = ['سفید', 'نقره‌ای', 'نوک‌مدادی', 'مشکی', 'آلبالویی', 'سورمه‌ای', 'سبز یشمی', 'زرد']; PAINTS.forEach(([, h], i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = h; b.style.setProperty('--c', h); b.setAttribute('aria-label', 'رنگ ' + FA[i]); b.onclick = () => { col = h; car?.setColor(h); [...$('#gc').children].forEach(q => q.setAttribute('aria-pressed', q === b)); }; $('#gc').append(b); });
$('#gx').onclick = () => show(cur + 1); $('#gz').onclick = () => show(cur - 1);
cv.onpointerdown = e => { down = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (!down) return; const d = (e.clientX - down[0]) * .0075; yaw -= d; vy = -d * 40; if (e.pointerType === 'mouse') pit = Math.max(.02, Math.min(.5, pit + (e.clientY - down[1]) * .003)); down = [e.clientX, e.clientY]; idle = 0; }; cv.onpointerup = cv.onpointercancel = () => { down = null; };
cv.onkeydown = e => { if (e.key === 'ArrowLeft') yaw -= .2; if (e.key === 'ArrowRight') yaw += .2; };
const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && cur < 0) show(0); }, { rootMargin: '30% 0px' }).observe(cv);
let last = 0, n = 0, sum = 0; r.setAnimationLoop(t => {
  if (!seen || document.hidden || !car) { last = 0; return; } const dt = Math.min(.06, last ? (t - last) / 1000 : .016); if (last) { sum += t - last; if (++n === 40) { if (sum / 40 > 36 && dpr > 1) { dpr = Math.max(1, dpr - .35); size(); } n = sum = 0; } } last = t;
  if (!down) { idle += dt; vy *= Math.exp(-dt * 3); if (!still) vy += (Math.min(1, idle / 1.5) * .25 - vy) * Math.min(1, dt * .8); yaw += vy * dt; }
  on += (want - on) * Math.min(1, dt * (want ? 1.5 : 7)); const e = on; sc.environmentIntensity = e * 1.25; key.intensity = e * 1.1; floor.material.uniforms.k.value = e;
  // فاصله همیشه یکی است: همان‌قدر که ماشین از پهلو کامل در قاب جا شود
  const tv = Math.tan(cam.fov * Math.PI / 360), a = cam.aspect, ph = a < 1.35, d = Math.max(2.5 * 1.04 / (tv * a) + 1.1, (ph ? .95 : 1.5) / tv); cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, .55 + Math.sin(pit) * d, Math.cos(yaw) * Math.cos(pit) * d); cam.lookAt(0, ph ? .62 : .42, 0); r.render(sc, cam);
}); window.gar = { show, get cur() { return cur; }, get on() { return on; }, set yaw(v) { yaw = v; }, info: r.info.render };
