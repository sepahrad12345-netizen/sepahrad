// شب و روز نگین‌شهر: آسمان، ماه، نور چراغ خیابان، چراغ ماشین، بازتاب رنگ چراغ راهنما روی آسفالت
import * as T from 'three';
import { clamp, lerp, damp, smooth } from './util.js';
import { SUN } from './sky.js';
const C = (a, b, t, o) => o.set(a).lerp(tmp.set(b), t), tmp = new T.Color();
export const nightOf = h => h < 12 ? 1 - smooth(4.8, 6.6, h) : smooth(18.4, 20.2, h);
export const duskOf = h => Math.max(0, 1 - Math.abs(h - 19) / 1.5, 1 - Math.abs(h - 5.9) / 1.2);
export const NU = { n: { value: 0 }, d: { value: 0 }, w: { value: 0 }, c: { value: new T.Color() } };
export function makeNight({ sc, W, M, sun, env, low }) {
  const hemi = new T.HemisphereLight(0x9aa0dc, 0x5a4a52, 0); sc.add(hemi);
  const lamp = new T.PointLight(0xffb978, 0, 15, 1.7), beam = new T.SpotLight(0xfff0d8, 0, 46, .52, .75, 1.3); sc.add(lamp, beam, beam.target);
  // روشنایی داخل مغازه‌ها وقتی بیرون تاریک است
  const inner = ['wBrick', 'wWhite', 'wTile', 'wConc', 'wWalnut', 'parquet', 'polished', 'tile', 'concreteFloor', 'woodFloor', 'inwall'].map(k => M[k]).filter(Boolean).map(m => { const e = m.emissiveIntensity, c = m.emissive.clone(), had = c.getHex() !== 0; if (!m.emissiveMap) { m.emissiveMap = m.map; } if (!had) m.emissive.set(0xffe6c6); return { m, e: had ? e : 0 }; }), goods = [...new Set(Object.values(M.props).map(p => p.mat))]; for (const m of goods) { m.emissive.set(0xffe8cf); m.emissiveMap = m.map; m.emissiveIntensity = 0; }
  // هاله‌ی چراغ‌ها: همه با یک فراخوان رسم
  const MAX = 420, pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), siz = new Float32Array(MAX), g = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['color', col, 3], ['size', siz, 1]]) g.setAttribute(k, new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
  const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 600 }, t: { value: M.glow } }, vertexShader: 'attribute vec3 color;attribute float size;varying vec3 c;uniform float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);c=color*smoothstep(340.,220.,-p.z);p.xyz*=1.-min(.4,.03*-p.z)/max(.1,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*k/max(.5,-p.z),2.,260.);}', fragmentShader: 'varying vec3 c;uniform sampler2D t;void main(){float d=length(gl_PointCoord-.5)*2.,a=pow(max(0.,1.-d),2.6)*.8+smoothstep(.2,.05,d);gl_FragColor=vec4(c*a,1.);}' });
  const pts = new T.Points(g, pm); pts.frustumCulled = false; pts.renderOrder = 8; sc.add(pts); let n = 0; const glow = (x, y, z, s, r, gg, b) => { if (n >= MAX) return; pos.set([x, y, z], n * 3); col.set([r, gg, b], n * 3); siz[n++] = s; };
  // لکه‌ی نور رنگی روی زمین (چراغ راهنما، نئون زیر ماشین) و نور جلوی ماشین‌ها
  const dm = (map, op) => new T.MeshBasicMaterial({ map, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, fog: false }), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pool = new T.InstancedMesh(flat, dm(M.glow, 1), 60);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; { const x = cv.getContext('2d'), d = x.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const t = j / 255, u = (i - 63.5) / 63.5, w = .30 + t * .62, l = Math.exp(-Math.pow((u + w * .38) / (w * .45), 2)) + Math.exp(-Math.pow((u - w * .38) / (w * .45), 2)), a = Math.min(1, l) * smooth(0, .10, t) * Math.pow(1 - t, 1.5) * (1 - smooth(.8, 1, Math.abs(u))); d.data.set([255, 255, 255, a * 255], (j * 128 + i) * 4); } x.putImageData(d, 0, 0); } const bt = new T.CanvasTexture(cv); bt.flipY = false;
  const road = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), dm(bt, 1), 40); for (const o of [pool, road]) { o.frustumCulled = false; o.renderOrder = 4; o.setColorAt(0, tmp.set(1, 1, 1)); sc.add(o); }
  const mt = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), s3 = new T.Vector3(), cc = new T.Color(); let near = [], nt = 0, ins = 0; const st = { hall: null, hemi, lamp, beam };
  const put = (o, i, x, y, z, h, w, l, r, gg, b) => { o.setMatrixAt(i, mt.compose(v.set(x, y, z), q.setFromAxisAngle(up, h), s3.set(w, 1, l))); o.setColorAt(i, cc.setRGB(r, gg, b)); };
  st.update = (dt, h, cam, P, cars, lights) => {
    const N = nightOf(h), D = duskOf(h), p = cam.position; st.n = N; NU.n.value = N; NU.d.value = D; const in_ = W.halls?.find(a => P.x > a[0] && P.x < a[2] && P.z > a[1] && P.z < a[3]); st.hall = in_ || null; { const c = cam.position, h = in_ && c.x > in_[0] && c.x < in_[2] && c.z > in_[1] && c.z < in_[3] ? in_ : null; if (W.hall !== h) { W.hall = h; W.refill?.(); } } ins = damp(ins, in_ ? 1 : 0, 5, dt);
    const half = N < .5; if (sc.environment !== (half ? env.day : env.night)) sc.environment = half ? env.day : env.night; sc.environmentIntensity = half ? lerp(1.15, .22, N * 2) : lerp(.75, 1, N * 2 - 1);
    C(0xb7c6d6, 0x211c3c, N, sc.fog.color); if (D) sc.fog.color.lerp(tmp.set(0x9a6a72), D * .45); sc.fog.density = lerp(.0004, .00075, N);
    C(0xfff0da, 0xb4beff, N, sun.color); if (D) sun.color.lerp(tmp.set(0xff9a5a), D * (1 - N) * .8); sun.intensity = lerp(3.4, 1.0, smooth(0, .85, N)); hemi.intensity = N * lerp(1.7, .5, ins);
    for (const a of inner) a.m.emissiveIntensity = a.e + N * .42; for (const m of goods) m.emissiveIntensity = N * lerp(.07, .34, ins); if (M.garland) M.garland.color.setScalar(.45 + N * .75); if (M.lampPanel) M.lampPanel.color.set(0xfff6e6).multiplyScalar(1 + N * .5);
    nt -= dt; if (nt < 0) { nt = .4; near = W.lampPos.map(l => [Math.hypot(l[0] - p.x, l[2] - p.z), l]).filter(a => a[0] < 330).sort((a, b) => a[0] - b[0]).slice(0, 170); }
    n = 0; let a = 0, b = 0;
    if (N > .02) {
      for (const [, l] of near) { glow(l[0], l[1] + .25, l[2], 2.6, 1.0 * N, .66 * N, .30 * N); }
      for (const s of W.sigPos || []) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d > 170) continue; const f = (dx * Math.sin(s.a) + dz * Math.cos(s.a)) / d; if (f < .05) continue; const ph = W.phase, k = s.axis ? ph === 2 ? 'G' : ph === 3 ? 'Y' : 'R' : ph === 0 ? 'G' : ph === 1 ? 'Y' : 'R', c = k === 'G' ? [.1, 1, .42] : k === 'Y' ? [1, .62, .1] : [1, .10, .08], y = k === 'G' ? 5.02 : k === 'Y' ? 5.42 : 5.82, cx = s.x + Math.cos(s.a) * -3.6 + Math.sin(s.a) * .4, cz = s.z + Math.sin(s.a) * 3.6 + Math.cos(s.a) * .4, e = N * Math.min(1, f * 3); glow(cx, y, cz, 2.1, c[0] * e, c[1] * e, c[2] * e); if (d < 90 && a < 40) put(pool, a++, cx + Math.sin(s.a) * 3.5, .07, cz + Math.cos(s.a) * 3.5, 0, 17, 17, c[0] * .34 * N, c[1] * .30 * N, c[2] * .34 * N); }
      for (const o of cars) { const on = o === P.car ? lights : o.net ? o.lit : o.ai; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1; if (d > 230) continue; const s = Math.sin(o.h), c = Math.cos(o.h), f = (dx * s + dz * c) / d;
        if (o.neon && a < 58) { cc.set(o.neon); put(pool, a++, o.x, o.y + .06, o.z, o.h, o.W * 2.1, o.L * 1.35, cc.r * .105 * N, cc.g * .95 * N, cc.b * .95 * N); }
        if (!on) continue; const w = o.W * .36, y = o.y + Math.min(1, o.H * .46), L = o.L / 2, br = o.vf < (o.pv ?? 0) - .02 || o.vf < .3 ? 1 : .42; o.pv = o.vf; const F = Math.max(0, f), R = Math.max(0, -f); for (const k of o.c.bike ? [0] : [-w, w]) { if (F > .02) glow(o.x + s * L + c * k, y, o.z + c * L - s * k, 1.0 + F * 1.1, F * N, F * N * .94, F * N * .82); if (R > .02) glow(o.x - s * L + c * k, y + .1, o.z - c * L - s * k, .9, R * N * br, R * N * .05, R * N * .06); }
        if (b < 40 && d < 120) put(road, b++, o.x + s * (L + .2), o.y + .07, o.z + c * (L + .2), o.h, o.c.bike ? 3.4 : 6.6, 17, .62 * N, .56 * N, .46 * N); }
    }
    g.setDrawRange(0, n); if (n) for (const k of ['position', 'color', 'size']) g.attributes[k].needsUpdate = true; pts.visible = n > 0; pm.uniforms.k.value = innerHeight * .9 * Math.min(devicePixelRatio, 2) / Math.tan(cam.fov * Math.PI / 360) / 2;
    pool.count = a; road.count = b; pool.visible = a > 0; road.visible = b > 0; for (const o of [pool, road]) if (o.count) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
    // نزدیک‌ترین چراغ واقعاً روی شخصیت و دیوار نور می‌اندازد؛ داخل مغازه نور سقف
    if (in_) { lamp.position.set(P.x, P.y + 3.3, P.z + 1); lamp.color.set(0xffe8cc); lamp.distance = 13; lamp.intensity = 16 * N; } else { let m = near[0]?.[1], d0 = 1e9; for (const [, l] of near.slice(0, 14)) { const d = Math.hypot(l[0] - P.x, l[2] - P.z); if (d < d0) { d0 = d; m = l; } } if (m) lamp.position.set(m[0], m[1] - .4, m[2]); lamp.color.set(0xffb06a); lamp.distance = 19; lamp.intensity = m ? 95 * N * smooth(21, 12, d0) : 0; }
    const o = P.car; if (o && lights && N > .02) { const s = Math.sin(o.h), c = Math.cos(o.h), L = o.L / 2; beam.position.set(o.x + s * L, o.y + .75, o.z + c * L); beam.target.position.set(o.x + s * (L + 16), o.y + .1, o.z + c * (L + 16)); beam.intensity = 80 * N; } else beam.intensity = 0;
  }; return st;
}
