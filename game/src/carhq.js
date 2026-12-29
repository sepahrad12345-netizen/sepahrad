// بدنه‌ی ماشین در نسخه‌ی ویندوز: رنگ متالیک زیر لاک شفاف، و بازتاب زنده‌ی همان خیابان روی بدنه و شیشه
import * as T from 'three';
export const PB = { tex: { value: null }, pos: { value: new T.Vector3() }, k: { value: 0 } };
const COMMON = '#include <common>\nuniform samplerCube pbT; uniform vec3 pbP; uniform float pbK; varying vec3 vPo, vPw;\nfloat ph(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\nvec3 pbox(vec3 r){ vec3 a=(vec3(16.,9.,16.)-(vPw-pbP))/r,b=(vec3(-16.,-1.2,-16.)-(vPw-pbP))/r,m=max(a,b);float d=min(min(m.x,m.y),m.z);return (vPw-pbP)+r*d; }';
const wire = (m, key, frag) => { const was = m.onBeforeCompile, k0 = (m.userData.mr ? 'mr' : '') + (m.userData.tint ? 'tn' : ''); m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.pbT = PB.tex; s.uniforms.pbP = PB.pos; s.uniforms.pbK = PB.k;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo, vPw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo = position;').replace('#include <project_vertex>', '#include <project_vertex>\nvPw = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = frag(s.fragmentShader.replace('#include <common>', COMMON)); }; m.customProgramCacheKey = () => key + k0; m.needsUpdate = true; };
// وزن بازتاب زنده: فقط ماشین نزدیکِ دوربینِ بازتاب
const W = 'float pw = pbK * smoothstep(7., 4., length(vPw - pbP));';
export function lacquer(m) {
  if (m.userData.lac) return; m.userData.lac = 1; if (m.isMeshPhysicalMaterial) { if (!m.metalnessMap) { m.metalness = .12; m.roughness = .42; m.specularIntensity = .3; } m.clearcoat = 1; m.clearcoatRoughness = .025; m.envMapIntensity = 1; m.iridescence = 1e-4; }
  if (!m.isMeshPhysicalMaterial) return; wire(m, 'lac', f => f
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), vd = length(vViewPosition), fl = 1. - nv; diffuseColor.rgb *= mix(.92, .42, fl * fl); float lm = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = max(mix(vec3(lm), diffuseColor.rgb, 1.3), 0.);
  float sz = 420.; vec3 q = floor(vPo * sz); float h = ph(q), g = ph(q + 17.), nr = smoothstep(7., 1.2, vd); if (nr > 0.) { normal = normalize(normal + (vec3(h, g, ph(q + 5.)) - .5) * .05 * nr * step(.5, metalnessFactor + .3)); diffuseColor.rgb *= 1. + (h - .5) * .07 * nr; } }`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ iblIrradiance = mix(iblIrradiance, vec3(dot(iblIrradiance, vec3(.33))) * vec3(1.03, 1., .96), .75) * .86; ${W} if (pw > .001) { vec3 r = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix); vec3 e = clamp(textureCube(pbT, pbox(r)).rgb, 0., 9.); clearcoatRadiance = mix(clearcoatRadiance, e, pw); vec3 r2 = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); radiance = mix(radiance, clamp(textureCube(pbT, r2, 4.5).rgb, 0., 3.), pw * .7); } }`));
}
export function glaze(m) { if (m.userData.lac) return; m.userData.lac = 1; wire(m, 'glz', f => f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ ${W} if (pw > .001) { vec3 r = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); radiance = mix(radiance, clamp(textureCube(pbT, pbox(r)).rgb, 0., 9.), pw); } }`)); }
// رینگ‌های روشن فلز تراش‌خورده می‌شوند، لاستیک همان مات می‌ماند
const RIM = new WeakMap(); const rim = m => { let q = RIM.get(m); if (q) return q; q = m.clone(); q.userData = { ...m.userData, lac: 1 }; q.color = m.color; wire(q, 'rim', f => f.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
{ float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), k = smoothstep(.12, .3, hi) * (1. - smoothstep(.12, .3, hi - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)))); metalnessFactor = mix(metalnessFactor, .92, k); roughnessFactor = mix(roughnessFactor, .27, k); diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb, vec3(.62)), k); }`)
  .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ ${W} if (pw > .001) { vec3 r = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); radiance = mix(radiance, clamp(textureCube(pbT, r, 2.6).rgb, 0., 6.), pw); } }`)); RIM.set(m, q); return q; };
export const shine = (model, paint) => { if (paint) lacquer(paint); model.traverse(o => { if (/^wheel_..$/.test(o.name)) o.traverse(w => { if (w.isMesh && w.material.name === 'matte') w.material = rim(w.material); }); if (o.isMesh && /^(glass|lens|chrome|gloss)$/.test(o.material.name)) glaze(o.material); }); };
// هر فریم فقط یک وجه از شش وجه کشیده می‌شود؛ وقتی کامل شد جایش عوض می‌شود
export function makeProbe(r, sc) {
  const mk = () => { const t = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); t.texture.generateMipmaps = false; return t; }, RT = [mk(), mk()], C = new T.CubeCamera(.25, 260, RT[0]), at = new T.Vector3(); let face = 0, w = 0, on = null, tick = 0; C.coordinateSystem = r.coordinateSystem; C.updateCoordinateSystem(); PB.tex.value = RT[1].texture;
  return { get on() { return on; }, update(car, dt, hide = [], every = 1) {
    if (!car) { PB.k.value = Math.max(0, PB.k.value - dt * 2); if (PB.k.value === 0) { on = null; face = 0; } return; }
    if (on && on !== car && PB.k.value > 0) { PB.k.value = Math.max(0, PB.k.value - dt * 4); return; } if (on !== car) { on = car; face = 0; w = 0; PB.k.value = 0; }
    if (tick++ % every) return; if (!face) at.set(car.x, car.y + .95, car.z); C.position.copy(at); C.updateMatrixWorld(true); const cam = C.children[face], t = RT[0], old = r.getRenderTarget(), au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, vis = [car.root, ...hide].filter(Boolean).map(o => [o, o.visible]);
    for (const [o] of vis) o.visible = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; t.texture.generateMipmaps = face === 5; r.setRenderTarget(t, face); r.clear(); r.render(sc, cam); t.texture.generateMipmaps = false; r.setRenderTarget(old); r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; for (const [o, v] of vis) o.visible = v;
    if (++face > 5) { face = 0; RT.reverse(); PB.tex.value = RT[1].texture; PB.pos.value.copy(at); w = 1; } if (w) PB.k.value = Math.min(1, PB.k.value + dt * 4);
  } };
}
