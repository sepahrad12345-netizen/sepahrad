// موتور سبک گوشی: یک شیدر کوتاه برای همه چیز، بافت‌های آرایه‌ای فشرده، سایه‌ی ثابت با یک نمونه و بازتاب از یک مکعب کوچک
import * as T from 'three';
import { get, CAP } from './load.js';
import { ease } from './util.js'; import { POOL } from './pool.js';
const U = f => new URL('../' + f, import.meta.url).href;
export const LAYER = Object.fromEntries('white wear g_road_macro f_brick f_bronze f_concrete f_cream f_glass f_plaster f_stone f_stucco g_asphalt g_floor g_grass g_inwall g_marble g_metal g_parquet g_paver g_roof g_tile g_walk g_wood g_yard w_brick w_conc w_tile w_walnut w_white g_palm g_dirt g_dry g_rock g_sand t_bark detail water_n'.split(' ').map((n, i) => [n, i]));
export const STRIP = { f_shop0: 0, f_shop1: 1, f_shop2: 2, f_doors: 3 };
// ───── باز کردن بافت ─────
let R, gl, ext, fmt, wk, seq = 0; const jobs = new Map(); let main;
const mainTc = () => main ||= (async () => { for (const s of ['lib/basis/basis_transcoder.js', 'src/tc.js']) await new Promise((y, x) => { const e = document.createElement('script'); e.src = U(s); e.onload = y; e.onerror = () => x(new Error(s)); document.head.append(e); }); const m = await window.BASIS({ wasmBinary: wasm }); m.initializeBasis(); return m; })();
let wasm; async function boot(r) {
  wasm = await get(U('lib/basis/basis_transcoder.wasm'));
  R = r; gl = r.getContext(); ext = gl.getExtension('WEBGL_compressed_texture_etc'); fmt = ext ? 1 : 13;
  await new Promise(y => { const t = setTimeout(() => { wk = null; y(); }, 9000); const no = () => { clearTimeout(t); wk = null; y(); }; try { wk = new Worker(U('src/tc.worker.js')); wk.postMessage({ wasm }); wk.onerror = e => { e.preventDefault?.(); no(); }; wk.onmessage = e => { const d = e.data; if (d.up) { clearTimeout(t); return y(); } if (d.dead) return no(); const j = jobs.get(d.id); jobs.delete(d.id); d.err ? j[1](new Error(d.err)) : j[0](d.L); }; } catch { no(); } });
}
const open = async u8 => { if (wk) return new Promise((y, x) => { const id = ++seq, b = u8.slice().buffer; jobs.set(id, [y, x]); wk.postMessage({ id, buf: b, fmt }, [b]); }); const m = await mainTc(); await new Promise(y => setTimeout(y)); return globalThis.transcode(m, u8, fmt); };
const pack = b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); return Object.fromEntries(Object.entries(h).map(([k, [o, l]]) => [k, new Uint8Array(b, 4 + n + o, l)])); };
// ───── بافت‌های خام WebGL ─────
const IF = () => ext ? 0x9279 : gl.SRGB8_ALPHA8, AN = () => { const e = gl.getExtension('EXT_texture_filter_anisotropic'); return e ? [e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))] : null; };
// بافت‌ها دو بار ساخته می‌شوند: اول نصف اندازه، بعد کامل؛ عوض کردنشان فقط یک اشاره‌گر است
function make(target, w, h, n, clamp) {
  const x = gl.createTexture(), lv = Math.floor(Math.log2(Math.max(w, h))) + 1; R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(target, x); const c = clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, c], [gl.TEXTURE_WRAP_T, c]]) gl.texParameteri(target, k, v); const a = AN(); if (a) gl.texParameterf(target, a[0], a[1]);
  if (n) gl.texStorage3D(target, lv, IF(), w, h, n); else gl.texStorage2D(target, lv, IF(), w, h); return { x, target, w, h, n };
}
function put(o, L, z) {
  R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(o.target, o.x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  L.forEach((l, i) => { if (o.n) ext ? gl.compressedTexSubImage3D(o.target, i, 0, 0, z, l.w, l.h, 1, IF(), l.d) : gl.texSubImage3D(o.target, i, 0, 0, z, l.w, l.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, l.d); else ext ? gl.compressedTexSubImage2D(o.target, i, 0, 0, l.w, l.h, IF(), l.d) : gl.texSubImage2D(o.target, i, 0, 0, l.w, l.h, gl.RGBA, gl.UNSIGNED_BYTE, l.d); });
}
const bind = (t, o) => { const p = R.properties.get(t), old = p.__webglTexture; p.__webglInit = true; p.__webglTexture = o.x; if (old) gl.deleteTexture(old); R.state.unbindTexture?.(); };
export const TX = { city: new T.DataArrayTexture(), strip: new T.DataArrayTexture(), props: new T.DataArrayTexture(), t_leaf: new T.Texture(), t_palm: new T.Texture(), t_plant: new T.Texture(), road_decal: new T.Texture() };
const SET = { city: [1024, 1024, 37], strip: [4096, 512, 4], props: [2048, 2048, 5] }, ONE = { t_leaf: [1024, 1024], t_palm: [512, 1024, 0, 1], t_plant: [1024, 1024, 0, 1], road_decal: [2048, 1024] };
async function upload(P, k, slow) {
  for (const [name, [w, h, n]] of Object.entries(SET)) { const q = Object.keys(P).filter(f => f.startsWith(name + '_')); if (!q.length) continue; const o = make(gl.TEXTURE_2D_ARRAY, w / k, h / k, n); await Promise.all(q.map(async f => { const L = await open(P[f]); if (slow) await slow(); put(o, L, +f.slice(name.length + 1)); })); bind(TX[name], o); }
  for (const [name, [w, h, , c]] of Object.entries(ONE)) if (P[name]) { const o = make(gl.TEXTURE_2D, w / k, h / k, 0, c), L = await open(P[name]); if (slow) await slow(); put(o, L); bind(TX[name], o); }
}
const add = (P, m) => m ? Object.assign(P, pack(m)) : P; // دو لایه‌ی وسایل تازه در پرونده‌ی جدا
export async function loadFast(r, tick) { const b = get(U('assets/fast/boot.bin')); await boot(r); await upload(pack(await b), 2); tick?.(); }
// بعد از ورود، نسخه‌ی کامل آرام‌آرام می‌آید؛ هر فریم حداکثر یک لایه
let turn = Promise.resolve(); const slow = () => turn = turn.then(() => new Promise(y => setTimeout(() => requestAnimationFrame(y), 60)));
export async function sharpen() { for (const f of ['hi_city', 'hi_rest']) await upload(pack(await get(U(`assets/fast/${f}.bin`))), 1, slow); if (wk) { wk.terminate(); wk = null; } }

// ───── متغیرهای مشترک همه‌ی شیدرها ─────
const v = x => ({ value: x });
export const G = { uL: v(new T.Vector3(0, 1, 0)), uSun: v(new T.Color()), uAmb: v(Array.from({ length: 9 }, () => new T.Vector3())), uHs: v(new T.Color()), uHg: v(new T.Color()), uLp: v(new T.Vector4()), uLc: v(new T.Color()), uBp: v(new T.Vector4()), uBd: v(new T.Vector3(0, 0, 1)), uBh: v(new Float32Array(9)), uFog: v(new T.Color()), uFd: v(0), uN: v(0), uWet: v(0), uSnow: v(0), uT: v(0), uWk: v(1), uWt: v(0), uQ: v(0), uSh: v(null), uSM: v(new T.Matrix4()), uEnv: v(null), uA: v(TX.city), uGm: v(null), uGo: v(new T.Vector4(0, 0, 0, 0)), uHp: v(new T.Vector4(0, 0, 0, 1)), uHa: v(1.8) };
// نقشه‌ی نور از بالا: قرمز = نزدیکی دیوار (سایه‌ی کنج)، سبز = نور چراغ‌های خیابان؛ یک بار ساخته می‌شود و هر پیکسل فقط یک بار می‌خواندش
export async function groundMap(W) { await ease(W.paveAt ? groundMapG(W, 0, [-1000, -1330, 1410, 770], 1.4) : groundMapG(W, 0, [-1290, -1040, 1743.6, 764.8], 1.2)); useGround(0); }
const GMS = []; let gmAt = -1; export const useGround = k => { if (gmAt === k || !GMS[k]) return; gmAt = k; const [t, o] = GMS[k]; G.uGm.value = t; G.uGo.value.set(...o); };
export function* groundMapG(W, K, [x0, z0, X1, Z1], S) {
  const w = Math.round((X1 - x0) / S) & ~3, h = Math.round((Z1 - z0) / S) & ~3, d = new Uint8Array(w * h * 2), seen = new Set(), R = 3.4;
  const each = (a, b, c, e, f) => { const i0 = Math.max(0, Math.ceil((a - x0) / S - .5)), i1 = Math.min(w - 1, Math.floor((c - x0) / S - .5)), j0 = Math.max(0, Math.ceil((b - z0) / S - .5)), j1 = Math.min(h - 1, Math.floor((e - z0) / S - .5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f((j * w + i) * 2, x0 + (i + .5) * S, z0 + (j + .5) * S); };
  let yc = 0; for (const l of W.colliders.values()) for (const b of l) { if (++yc % 60 === 0) yield; if (K && (b.x1 < x0 || b.x0 > X1)) continue; if (b.r || b.h < 2.5 || b.y > 2 || seen.has(b)) continue; seen.add(b); each(b.x0 - R, b.z0 - R, b.x1 + R, b.z1 + R, (q, x, z) => { const o = b.o, k = Math.max(0, 1 - (o ? Math.hypot(Math.max(Math.abs((x - o[0]) * o[2] - (z - o[1]) * o[3]) - o[4], 0), Math.max(Math.abs((x - o[0]) * o[3] + (z - o[1]) * o[2]) - o[5], 0)) : Math.hypot(Math.max(b.x0 - x, x - b.x1, 0), Math.max(b.z0 - z, z - b.z1, 0))) / R), v = k * k * 255; if (v > d[q]) d[q] = v; }); }
  for (const [x, y, z] of W.lampPos) { if (++yc % 20 === 0) yield; if (x < x0 - 30 || x > X1 + 30) continue; const g = W.ground(x, z); if (g > 3) continue; const r = 3 + (y - g) * 1.5, r2 = r * r; each(x - r, z - r, x + r, z + r, (q, a, c) => { const k = 1 - ((a - x) ** 2 + (c - z) ** 2) / r2; if (k > 0) d[q + 1] += (255 - d[q + 1]) * k * k * .72; }); }
  for (const [n, o] of Object.entries(W.pois)) if (/^gas\d/.test(n)) { const x0 = o.x - 5, z0 = o.z - 2; each(x0 - 24, z0 - 17, x0 + 24, z0 + 17, (q, x, z) => { const k = Math.max(0, 1 - Math.hypot(Math.max(Math.abs(x - x0) - 11, 0), Math.max(Math.abs(z - z0) - 4, 0)) / 13); d[q + 1] = Math.max(d[q + 1], k * k * 190); }); }
  // لکه‌های ملایم کهنگی در همان کانال سایه؛ جای دو نمونه‌ی بافت را در شیدر می‌گیرد
  const NT = 128, nt = new Float32Array(NT * NT), h2 = (i, j, p) => { i = (i % p + p) % p; j = (j % p + p) % p; const s = Math.sin(i * 127.1 + j * 311.7 + p) * 43758.5453; return s - Math.floor(s); }, vn = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h2(i, j, p), b = h2(i + 1, j, p), c = h2(i, j + 1, p), e = h2(i + 1, j + 1, p); return a + (b - a) * f + (c - a) * g + (a - b - c + e) * f * g; }; for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) nt[j * NT + i] = (vn(i / 16, j / 16, 8) * .55 + vn(i / 5.8181818, j / 5.8181818, 22) * .45) * .32;
  for (let j = 0, q = 0; j < h; j++) { if (j % 24 === 0) yield; for (let i = 0, r = (j & 127) * NT; i < w; i++, q += 2) d[q] += (255 - d[q]) * nt[r + (i & 127)]; }
  for (const a of W.halls || []) each(a[0], a[1], a[2], a[3], q => { d[q + 1] = 0; });
  const t = new T.DataTexture(d, w, h, T.RGFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; GMS[K] = [t, [x0, z0, 1 / (w * S), 1 / (h * S)]];
}
const VP = `
uniform vec3 uAmb[9]; uniform vec3 uHs, uHg; uniform mat4 uSM;
#ifndef CITY
uniform sampler2D uGm; uniform vec4 uGo; uniform float uN;
#endif
 varying vec3 vW, vN, vAm, vS;
vec3 amb(vec3 n){ return max(uAmb[0]+uAmb[1]*n.x+uAmb[2]*n.y+uAmb[3]*n.z+uAmb[4]*(n.x*n.y)+uAmb[5]*(n.y*n.z)+uAmb[6]*(n.z*n.x)+uAmb[7]*(n.x*n.x-n.z*n.z)+uAmb[8]*(n.y*n.y), vec3(0.))+mix(uHg,uHs,n.y*.5+.5); }
void put(vec4 w, vec3 n){ vW=w.xyz; vN=n; vAm=amb(n);
#ifndef CITY
if(uN>.02&&w.y<9.) vAm+=vec3(1.7,1.13,.67)*(textureLod(uGm,(w.xz-uGo.xy)*uGo.zw,0.).g*uN*(.6+.4*n.y)*smoothstep(9.,4.,w.y));
#endif
vS=(uSM*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FP = `
precision mediump sampler2DArray; precision highp sampler2DShadow; /* رنگ و نور با دقت نیمه: روی Mali تقریباً دو برابر سریع‌تر؛ مکان‌ها دقیق می‌مانند */
uniform mediump vec3 uL, uSun, uLc, uBd, uFog; uniform vec4 uLp, uBp; uniform float uBh[9]; uniform float uFd, uN, uQ; uniform sampler2DShadow uSh; uniform samplerCube uEnv; varying vec3 vW, vS; varying mediump vec3 vN, vAm;
mediump float shade(){ vec2 e=abs(vS.xy-.5); float m=max(e.x,e.y); if(m>.495) return 1.; float s=uQ>.5||dot(vW-cameraPosition,vW-cameraPosition)>900.?texture(uSh,vS):texture(uSh,vec3(vS.xy+vec2(.00022,.00011),vS.z))*.5+texture(uSh,vec3(vS.xy-vec2(.00022,.00011),vS.z))*.5; return mix(s,1.,smoothstep(.42,.495,m)); }
mediump vec3 lamps(mediump vec3 n){ mediump vec3 o=vec3(0.); if(uLp.w>0.){ vec3 d=uLp.xyz-vW; float q=dot(d,d), a=max(0.,1.-q*uLp.w); if(a>0.){ float l=sqrt(q); o+=uLc*(a*a*max(dot(n,d/l),0.)/(1.+q*.35)); } }
 if(uBp.w>0.){ vec3 d=vW-uBp.xyz; float l=length(d), c=dot(d/l,uBd); if(c>.86&&l<46.){ vec2 f=normalize(uBd.xz); float z=max(dot(d.xz,f),.05), q=(clamp(dot(d.xz,vec2(f.y,-f.x))/(z*.6),-1.,1.)*.5+.5)*8.; int i=int(min(q,7.)); /* پشت دیوار تاریک می‌ماند */ if(z*mix(uBh[i],uBh[i+1],q-float(i))<1.+.5/z) o+=vec3(1.,.93,.82)*(uBp.w*smoothstep(.86,.97,c)*max(dot(n,-d/l),0.)*(1.-l/46.)/(1.+l*.22)); } } return o; }
void done(mediump vec3 c, mediump float a){ float q=dot(vW-cameraPosition,vW-cameraPosition); mediump float fg=exp(-uFd*uFd*q); gl_FragColor=vec4(mix(uFog,min(c,vec3(12.)),fg),a);
#include <tonemapping_fragment>
gl_FragColor.rgb=max(mix(vec3(dot(gl_FragColor.rgb,vec3(.21,.72,.07))),gl_FragColor.rgb,1.1),0.);
#include <colorspace_fragment>
gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.-2.*gl_FragColor.rgb),.3);
}`;
const base = (o, u, vs, fs) => { const m = new T.ShaderMaterial({ uniforms: { ...G, ...u }, vertexShader: vs, fragmentShader: fs, ...o }); m.fast = 1; return m; };

// ───── شهر یکپارچه: هر تکه یک یا دو فراخوان رسم ─────
// fx: لایه، نوع، براقی، -   نوع: 0 ساده 1 نما با پنجره‌ی روشن 2 آسفالت 3 زمین 4 داخل مغازه 5 نئون 6 نور سقف
const cityVS = `#define CITY
attribute vec4 fx; attribute vec3 color; varying vec3 vU; varying vec3 vC, vE;
${VP}
uniform float uN; void main(){ vC=color*color; vU=vec3(uv,fx.x); float k=fx.y, e=smoothstep(.25,.75,uN); vE=vec3(k==1.?e*1.15:0., k==4.?.04+uN*.42:k==5.?.15+e*2.4:k==6.?1.+uN*.5:0., k==4.?-1.-fx.z/255.:k==2.||k==3.?k:fx.z/255.); put(vec4(position,1.), normal); }`;
const SN = `if(uSnow>.01&&n.y>.35){ mediump float sk=texture(uA,vec3(vW.xz*.031,35.)).r*.6+texture(uA,vec3(vW.xz*.21,35.)).r*.4; c=mix(c,vec3(.80,.85,.93)*(.86+sk*.2),smoothstep(.35,.8,n.y)*smoothstep(1.-uSnow*SNK,1.35-uSnow*SNK,sk+.3)); }`;
const cityFS = `uniform mediump sampler2D uGm; uniform vec4 uGo; uniform float uWet, uT, uSnow; uniform sampler2DArray uA, uTx; varying vec3 vU; varying mediump vec3 vC, vE;
${FP}
void main(){ mediump vec4 t=texture(uTx,vU); mediump vec3 c=t.rgb*vC;
vec2 q0=vW.xz-cameraPosition.xz; bool far=uQ>.5||dot(q0,q0)>3600.;
if(vE.z>1.5){ if(far) c*=vE.z<2.5?mix(vec3(1.),texture(uA,vec3(vU.xy*.1953,2.)).rgb*2.,.85)*1.03:vec3(1.07); else if(vE.z<2.5){ vec2 u=vU.xy*.1953; mediump float k=texture(uA,vec3(vU.xy*.013,35.)).r; mediump vec3 A=texture(uA,vec3(u,2.)).rgb, B=texture(uA,vec3(vec2(u.y,-u.x)*.83+.31,2.)).rgb; c*=mix(vec3(1.),mix(A,B,smoothstep(.52,.62,k))*2.,.85)*1.08*mix(vec3(1.03,1.,.96),vec3(.97,.99,1.02),k); c=mix(vec3(dot(c,vec3(.35,.5,.15))),c,.3); }
 else c*=.945+texture(uA,vec3(vU.xy*.083,35.)).r*.28; }
mediump vec3 n=normalize(vN); if(vE.y<.01){ ${SN.replaceAll('SNK', '(vE.z>1.5&&vE.z<2.5?.37:1.02)')} } mediump float wg=0.; if(uWet>.01&&vE.z>1.5&&n.y>.7){ mediump float pd=smoothstep(.47,.60,texture(uA,vec3(vW.xz*.043+.13,35.)).r); wg=uWet*(vE.z<2.5?mix(.55,1.,pd):mix(.30,.7,pd)); c*=1.-wg*.5;
  float dd=dot(q0,q0); if(uQ<.5&&dd<260.){ vec2 p=vW.xz*2.6, i=floor(p), f=fract(p)-.5; float h=fract(sin(dot(i,vec2(12.9898,78.233)))*4375.85), a=fract(uT*(.8+h*.5)+h*7.); f+=vec2(h-.5,fract(h*9.7)-.5)*.35; float l=length(f), e=l-a*.42; n.xz+=f/max(l,.02)*(sin(e*55.)*smoothstep(.09,0.,abs(e))*(1.-a)*.21*uWet*(1.-dd/260.)); n=normalize(n); } } mediump float d=dot(n,uL), s=d>0.?shade():0.; mediump vec3 l=vAm+uSun*(max(d,0.)*s)+lamps(n); if(vW.y<9.){ mediump vec2 gm=texture(uGm,(vW.xz-uGo.xy)*uGo.zw).rg; l*=1.-vec3(.52,.49,.43)*(gm.r*smoothstep(n.y>.7?1.2:2.6,0.,vW.y)); l+=vec3(2.2,1.46,.86)*(gm.g*uN*(.5+.5*max(n.y,0.))*smoothstep(9.,3.5,vW.y)); } mediump vec3 o=c*l+c*vE.y; if(vE.x>.01&&t.a>.02){ vec3 wc=floor(vW*vec3(.29,.3125,.29)); mediump float h=fract(sin(dot(wc,vec3(12.99,78.23,37.72)))*4375.5), h2=fract(h*17.3); mediump float in_=texture(uA,vec3(vec2(vW.x+vW.z,vW.y)*.11+h,35.)).r; o+=mix(vec3(1.,.60,.27),h2>.8?vec3(.62,.74,.95):vec3(1.,.80,.52),h2)*(t.a*vE.x*(.12+.75*h*h+.1*h2)*(.35+1.1*in_)); }
mediump float g=vE.z<-.5?(-vE.z-1.)*.5*t.a:vE.z<1.5?vE.z:wg; if(g>.02+uQ*.12){ mediump vec3 V=normalize(cameraPosition-vW), r=reflect(-V,n); mediump float f=1.-max(dot(n,V),0.); f*=f; f=.05+.9*f*f; o+=textureLod(uEnv,r,3.5-3.*g).rgb*(f*g+g*g*.12)+uSun*(s*g*g*pow(max(dot(r,uL),0.),90.)*2.); }
done(o,1.); }`;
export const CUT = [4, 2.6, 1.7, 1, .5, .34, .24, .17, .12, .08, .05]; // پهنای مثلث به متر
export const cityMat = (k = 'city', o = {}) => base(o, { uTx: v(TX[k]) }, cityVS, cityFS);
// هر تکه‌ی شهر به خانه‌های ۴۰ متری و شش جهت تقسیم می‌شود تا پشت دیوارها، بیرون دید و ریزه‌های زیر یک پیکسل اصلاً به کارت گرافیک نرسند
const CS = 40, NB = 12, reg = [];
function* split(P, I, bk) {
  const K = I.length / 3, id = new Uint32Array(K), M = new Map(), L = [];
  for (let t = 0; t < K; t++) { if (t % 2000 === 1999) yield; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const d = nx > .9999 ? 0 : nx < -.9999 ? 1 : nz > .9999 ? 2 : nz < -.9999 ? 3 : ny > .9999 ? 4 : ny < -.9999 ? 5 : 6, gx = Math.floor((P[a] + P[b] + P[c]) / 3 / CS), gz = Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / CS), k = gx * 8192 + gz;
    let e = M.get(k); if (!e) { M.set(k, e = { i: L.length, n: new Uint32Array(7 * NB), at: null, lim: [9e9, -9e9, 9e9, -9e9, 9e9, -9e9, 0], x0: 9e9, x1: -9e9, y0: 9e9, y1: -9e9, z0: 9e9, z1: -9e9 }); L.push(e); } id[t] = e.i * 7 * NB + d * NB + bk[t]; e.n[d * NB + bk[t]]++;
    for (const j of [a, b, c]) { const x = P[j], y = P[j + 1], z = P[j + 2]; if (x < e.x0) e.x0 = x; if (x > e.x1) e.x1 = x; if (y < e.y0) e.y0 = y; if (y > e.y1) e.y1 = y; if (z < e.z0) e.z0 = z; if (z > e.z1) e.z1 = z; }
    const m = e.lim; if (d === 0) m[0] = Math.min(m[0], P[a]); else if (d === 1) m[1] = Math.max(m[1], P[a]); else if (d === 2) m[2] = Math.min(m[2], P[a + 2]); else if (d === 3) m[3] = Math.max(m[3], P[a + 2]); else if (d === 4) m[4] = Math.min(m[4], P[a + 1]); else if (d === 5) m[5] = Math.max(m[5], P[a + 1]); }
  let s = 0; for (const e of L) { e.at = new Uint32Array(7 * NB + 1); for (let q = 0; q < 7 * NB; q++) { e.at[q] = s; s += e.n[q] * 3; } e.at[7 * NB] = s; e.D = [0, 1, 2, 3, 4, 5, 6].filter(d => e.at[d * NB + NB] > e.at[d * NB]); e.n = e.at.slice(); e.x = (e.x0 + e.x1) / 2; e.z = (e.z0 + e.z1) / 2; e.r = Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / 2; e.R = Math.hypot(e.r, (e.y1 - e.y0) / 2); }
  const J = new I.constructor(I.length); for (let t = 0; t < K; t++) { if (t % 8000 === 7999) yield; const e = L[id[t] / (7 * NB) | 0], q = id[t] % (7 * NB), o = e.n[q]; J[o] = I[t * 3]; J[o + 1] = I[t * 3 + 1]; J[o + 2] = I[t * 3 + 2]; e.n[q] += 3; } for (const e of L) e.n = null; I.set(J); return { L, all: J };
}
// C.was: همان بازه‌هایی که الان در بافر است؛ مقایسه دقیق است، نه با درهم‌سازی
// دو بافر نوبتی: همیشه در بافری نوشته می‌شود که کارت گرافیک همین الان از آن نمی‌خواند؛ وگرنه گوشی تا پایان کار قبلی می‌ایستد
export const UP = { n: 0, late: 0 };
export const flip = (o, k, a) => { const b = a.alt ||= Object.assign(new a.constructor(a.array, a.itemSize, a.normalized).setUsage(T.DynamicDrawUsage), { alt: a }); o[k] = b; return b; };
const setIx = (g, C, all, R, n) => { const o = C.was; if (o && o.length === n) { let i = 0; while (i < n && o[i] === R[i]) i++; if (i === n) return; } C.was = R.slice(0, n); const ix = flip(g, 'index', g.index); let w = 0; for (let i = 0; i < n; i += 2) { ix.array.set(all.subarray(R[i], R[i + 1]), w); w += R[i + 1] - R[i]; } ix.clearUpdateRanges(); if (w) { ix.addUpdateRange(0, w); ix.needsUpdate = true; UP.n += w * ix.array.BYTES_PER_ELEMENT; } g.setDrawRange(0, w); };
const RB = new Uint32Array(20000);
// بخش‌های دیدنی یک تکه. see(cell): فاصله‌ی افقی، یا منفی اگر دیده نمی‌شود
export function pick(g, p, see, px, big, M = 0) {
  const C = g.userData.cells, R = RB, S = C.see ||= []; let n = 0, f = 0; for (const e of C.L) if ((e.d = see(e)) >= 0 && e.d < 45) S[f++] = e; for (const e of C.L) if (e.d >= 45) S[f++] = e; /* نزدیک‌ها اول: پشت دیوار اصلاً رنگ نمی‌شود */ for (let q = 0; q < f; q++) { const e = S[q], w = e.d * px; let i = 0; while (i < CUT.length && CUT[i] > (CUT[i] > 1 ? big ? 0 : w * .6 : w)) i++; const m = e.lim;
    for (let u = 0, D = e.D; u < D.length; u++) { const d = D[u]; if (d === 0 ? p.x + M <= m[0] : d === 1 ? p.x - M >= m[1] : d === 2 ? p.z + M <= m[2] : d === 3 ? p.z - M >= m[3] : d === 4 ? p.y + M <= m[4] : d === 5 ? p.y - M >= m[5] : false) continue; const a = e.at[d * NB], b = e.at[d * NB + i + 1]; if (b <= a) continue; if (n && R[n - 1] === a) R[n - 1] = b; else { R[n++] = a; R[n++] = b; } } }
  setIx(g, C, C.all, R, n); return n > 0;
}
// سایه: فقط خانه‌هایی که در قاب نور می‌افتند
function pickShadow(o) {
  const g = o.geometry, C = g.userData.cells, V = sc2.matrixWorldInverse.elements, R = RB; let S = o.userData.sg; if (!S) { S = o.userData.sg = new T.BufferGeometry(); S.setAttribute('position', g.attributes.position); S.setAttribute('uv', g.attributes.uv); S.setIndex(new T.BufferAttribute(new C.all.constructor(C.all.length), 1).setUsage(T.DynamicDrawUsage)); }
  let n = 0; for (const e of C.L) { const y = (e.y0 + e.y1) / 2, lx = V[0] * e.x + V[4] * y + V[8] * e.z + V[12], ly = V[1] * e.x + V[5] * y + V[9] * e.z + V[13]; if (Math.abs(lx) > SR + e.R || Math.abs(ly) > SR + e.R) continue; const a = e.at[0], b = e.at[7 * NB]; if (n && R[n - 1] === a) R[n - 1] = b; else { R[n++] = a; R[n++] = b; } }
  setIx(S, S.userData, C.all, R, n); o.userData.sn = n;
}
export const caster = o => reg.push(o), uncast = o => { const i = reg.indexOf(o); if (i >= 0) reg.splice(i, 1); };
export function cityGeo(parts) { const g = cityGeoG(parts); let r; while (!(r = g.next()).done); return r.value; }
export function* cityGeoG(parts) { // parts: [{ g: Geo, m: متریال راهنما }]
  let n = 0, q = 0; for (const { g } of parts) { n += g.p.length / 3; q += g.i.length; } const P = new Float32Array(n * 3), N = new Int8Array(n * 4), Q = new Float32Array(n * 2), C = new Uint8Array(n * 4), F = new Uint8Array(n * 4), I = new (n > 65535 ? Uint32Array : Uint16Array)(q); let a = 0, b = 0; const c8 = x => Math.min(255, Math.max(0, Math.round(x * 255)));
  for (const { g, m } of parts) { const s = m.userData, [rx, ry] = s.rep || [1, 1], c = m.color, k = g.p.length / 3; for (let i = 0; i < g.p.length; i += 24000) { const e = Math.min(g.p.length, i + 24000); for (let j = i; j < e; j++) P[a * 3 + j] = g.p[j]; yield; } for (let i = 0; i < k; i++) { if (i % 1500 === 1499) yield; const j = a + i; for (let e = 0; e < 3; e++) N[j * 4 + e] = Math.round(g.n[i * 3 + e] * 127); Q[j * 2] = g.u[i * 2] * rx; Q[j * 2 + 1] = g.u[i * 2 + 1] * ry; C[j * 4] = c8(Math.sqrt(g.c[i * 3] * c.r)); C[j * 4 + 1] = c8(Math.sqrt(g.c[i * 3 + 1] * c.g)); C[j * 4 + 2] = c8(Math.sqrt(g.c[i * 3 + 2] * c.b)); F[j * 4] = s.L ? s.L[1] : 0; F[j * 4 + 1] = s.K || 0; F[j * 4 + 2] = c8(s.gloss || 0); } for (let i = 0; i < g.i.length; i++) I[b + i] = g.i[i] + a; a += k; b += g.i.length; }
  // مثلث‌ها از درشت به ریز: از دور، ریزه‌هایی که از یک پیکسل باریک‌ترند کشیده نمی‌شوند
  const K = I.length / 3, bk = new Uint8Array(K); for (let t = 0; t < K; t++) { if (t % 2500 === 2499) yield; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, d = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], wx = vx - ux, wy = vy - uy, wz = vz - uz, h = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz, 1e-9)); let k = 0; while (k < CUT.length && h < CUT[k]) k++; bk[t] = k; }
  const cells = yield* split(P, I, bk);
  const G = new T.BufferGeometry(); G.userData.cells = cells; G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 4, true)); G.setAttribute('uv', new T.BufferAttribute(Q, 2)); G.setAttribute('color', new T.BufferAttribute(C, 4, true)); G.setAttribute('fx', new T.BufferAttribute(F, 4)); G.setIndex(new T.BufferAttribute(I, 1).setUsage(T.DynamicDrawUsage)); G.computeBoundingSphere(); G.computeBoundingBox(); return G;
}
export const terrainMat = () => base({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 }, {}, `#define CITY
attribute vec4 wt; varying vec4 vQ; varying vec2 vU;\n${VP}\nvoid main(){ vQ=wt; vU=uv; put(modelMatrix*vec4(position,1.),normal); }`, `uniform sampler2DArray uA; uniform float uSnow; varying vec4 vQ; varying vec2 vU;
${FP.replace('uFd*uFd*q', 'uFd*uFd*q*mix(1.,.42,smoothstep(40.,320.,vW.y))')}
mediump vec3 two(float l, vec2 u){ return texture(uA,vec3(u,l)).rgb*.55+texture(uA,vec3(u*.173+.37,l)).rgb*.45; }
void main(){ mediump float m=texture(uA,vec3(vU*.021,35.)).r, k=texture(uA,vec3(vU*.13,35.)).r; mediump vec3 q=two(31.,vU*.9); q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,.62)*mix(vec3(1.02,1.,.93),vec3(.76,.86,.68),smoothstep(.45,.7,m)); mediump float w=smoothstep(.3,.7,vQ.x+(k-.6)*.5);
if(w>.01){ vec3 nn=normalize(vN); mediump float st=smoothstep(.80,.64,nn.y); mediump vec3 rk=vec3(0.); if(st<.99) rk+=two(32.,vU*.32)*(1.-st); if(st>.01){ mediump float b=smoothstep(.40,.60,abs(nn.x)/(abs(nn.x)+abs(nn.z)+.001)); if(b<.99) rk+=two(32.,vW.xy*.0356)*st*(1.-b); if(b>.01) rk+=two(32.,vW.zy*.0356)*st*b; } q=mix(q,rk*1.05,w); } if(vQ.x<-.01) q=mix(q,two(13.,vU*2.2)*vec3(.9,.84,.8),-vQ.x); if(vQ.y>.01) q=mix(q,two(33.,vU*1.6)*mix(vec3(.80,.70,.57),vec3(.98,.89,.75),smoothstep(.3,.7,k)),vQ.y); if(vQ.z>.01) q=mix(q,two(30.,vU*1.2)*mix(vec3(.66,.60,.52),vec3(.90,.84,.75),smoothstep(.3,.7,k)),vQ.z); mediump vec3 n=normalize(vN); if(vQ.w>.01){ /* برف روی شیب تند نمی‌ماند: سنگ تیره از لای برف بیرون می‌زند */ mediump vec3 r1=texture(uA,vec3(vU*.034,32.)).rgb, r2=texture(uA,vec3(vU*.009+.2,32.)).rgb; mediump float r=dot(r1+r2,vec3(.17)); q=mix(q,mix(vec3(.90,.95,1.02)*(.72+r*.8),(r1+r2)*vec3(.20,.18,.165),smoothstep(.50,.66,1.-n.y+(.36-r)*2.1)*.95),smoothstep(.35,.65,vQ.w+(k-.6)*.6)); } q*=.62+m*.6; { mediump vec3 c=q; ${SN.replaceAll('SNK', '1.02')} q=c; } done(q*(vAm+uSun*(max(dot(n,uL),0.)*shade())+lamps(n)),1.); }`);

// ───── بقیه‌ی مدل‌ها: هر متریال معمولی خودکار به نسخه‌ی سبک تبدیل می‌شود ─────
const objVS = `uniform float uT;
#ifdef HOLE
varying vec3 vHo;
#endif
#ifdef MR
attribute vec4 _mr; varying vec4 vMR;
#endif
 varying vec2 vU; ${'\n'}#include <common>
#ifdef WIND
uniform float uWk, uWt;
#endif
#include <color_pars_vertex>
#include <skinning_pars_vertex>
${VP}
void main(){ vU=uv;
#ifdef MR
vMR=_mr;
#endif
#include <color_vertex>
#include <beginnormal_vertex>
#include <begin_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
mat4 mm=modelMatrix;
#ifdef USE_INSTANCING
mm=modelMatrix*instanceMatrix;
#ifdef WIND
float ph=mm[3].x*.31+mm[3].z*.17; transformed.xz+=(vec2(sin(uWt*1.3+ph+position.y),cos(uWt*1.1+ph))+vec2(.5,.25)*uWk*.6)*.012*position.y*uWk; transformed+=vec3(sin(uWt*7.3+position.x*5.+position.y*3.),sin(uWt*8.1+position.z*6.),cos(uWt*6.7+position.z*5.))*.011*uWk;
#endif
#endif
put(mm*vec4(transformed,1.),normalize(mat3(mm)*objectNormal)); 
#ifdef HOLE
vHo=vec3(gl_Position.xy,gl_Position.w);
#endif
}`;
// تکه‌ی شیدر اضافه‌ی یک متریال (مو، پرچم) در موتور سبک
const hooked = (m, v, f) => { const h = m.userData.hook; return h ? [v.replace('#include <common>', '#include <common>\n' + h.vd).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + h.vb).replace('mat3(mm)*objectNormal)); ', 'mat3(mm)*objectNormal)); ' + (h.ve || '')), f.replace('#include <common>', '#include <common>\n' + h.fd).replace('mediump vec3 c=t.rgb*uC;', 'vec4 diffuseColor=vec4(t.rgb*uC,1.);\n' + h.fm + '\nmediump vec3 c=diffuseColor.rgb;').replace('#ifdef FLAT\nmediump vec3 n=', h.fe ? 'diffuseColor.rgb=c;\n' + h.fe + '\nc=diffuseColor.rgb;\n#ifdef FLAT\nmediump vec3 n=' : '#ifdef FLAT\nmediump vec3 n=')] : [v, f]; };
const objFS = `#include <common>
#include <color_pars_fragment>
varying vec2 vU; uniform mediump vec3 uC, uE; uniform mediump float uEi, uO, uR, uM, uAt, uKn; uniform sampler2D uMap, uNor, uEm; uniform sampler2DArray uTx; uniform float uPf; uniform float uLy, uSnow; uniform vec4 uUv;
#ifdef HOLE
uniform vec4 uHp; uniform float uHa; varying vec3 vHo;
#endif
#ifdef MR
varying mediump vec4 vMR;
#endif
${FP}
void main(){ vec2 u=vU*uUv.xy+uUv.zw; mediump vec4 t=vec4(1.);
#ifdef HOLE
if(vHo.z<uHp.z){ vec2 hq=(vHo.xy/vHo.z-uHp.xy)*vec2(uHa,1.)/uHp.w; if(dot(hq,hq)<.62+.5*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
#endif
#ifdef MAP
t=texture(uMap,u);
#endif
#ifdef ARR
t=texture(uTx,vec3(u,uLy));
#endif
mediump float a=uO;
#if defined(MAP)
a*=t.a;
#endif
#ifdef CUT
#ifdef THIN
{ float q=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(smoothstep(2.2,5.5,length(vW-cameraPosition))<q*.98+.01) discard; }
#endif
if(a<uAt) discard; a=uO;
#endif
mediump vec3 c=t.rgb*uC;
#ifdef MR
c=mix(vec3(1.),uC,vMR.z); a=vMR.w;
#endif
#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR) || defined(USE_COLOR_ALPHA)
c*=vColor.rgb;
#endif
#ifdef FLAT
mediump vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));
#else
mediump vec3 n=normalize(vN);
#endif
#if defined(TWO) && !defined(WIND) && !defined(FLAT)
if(!gl_FrontFacing) n=-n;
#endif
#ifdef HAIR
n=normalize(n*.38+normalize(cameraPosition-vW)*.45+vec3(0.,.3,0.)); /* کارت‌های مو یک‌دست نور می‌گیرند؛ درزشان پیدا نیست */
#endif
#ifdef NOR
{ vec3 p=dFdx(vW), q=dFdy(vW); vec2 s=dFdx(vU), r=dFdy(vU); vec3 x=cross(q,n), y=cross(n,p), A=x*s.x+y*r.x, B=x*s.y+y*r.y; float d=max(dot(A,A),dot(B,B)); float k=d==0.?0.:inversesqrt(d); vec3 m=texture(uNor,u).xyz*2.-1.; m.xy*=uKn; n=normalize(A*(m.x*k)+B*(m.y*k)+n*m.z); }
#endif
#ifdef WIND
if(uSnow>.01){ mediump float sk=.5+.22*sin(vW.x*2.7+vW.y*1.9)+.18*sin(vW.z*3.1-vW.y*2.3)+.1*sin(vW.x*7.3+vW.z*6.1); c=mix(c*(1.-.3*uSnow),vec3(.78,.83,.91),uSnow*.86*smoothstep(.56,.80,sk*.62+max(n.y,0.)*.34)); }
#endif
mediump float d=dot(n,uL); 
#ifdef WIND
d=abs(d)*.6+.25;
#endif
mediump float s=d>0.?shade():0.;
#ifdef WIND
s=.24+.76*s;
#endif
mediump vec3 l=vAm+uSun*(max(d,0.)*s)+lamps(n); mediump float g=1.-uR, me=uM;
#ifdef MR
g=1.-vMR.x; me=vMR.y;
#endif
#ifdef ARR
g=t.a*.55; me=0.;
#endif
#ifdef SKIN
mediump float sk=smoothstep(.2,.48,(t.r-t.b)/max(t.r,.05))*smoothstep(.03,.14,t.r); if(d>0.) l+=uSun*vec3(.34,.10,.05)*(sk*s*(1.-d)*d*2.2); 
#endif
#ifdef MR
if(vMR.z>.5) c*=.74; if(n.y<-.2) l*=1.+.6*(n.y+.2);
#endif
float pq=0., ck=1.;
#ifdef MR
if(vMR.z>.5) pq=uPf;
#endif
#ifdef COAT
pq=uPf;
#endif
if(pq>.5){ if(pq<1.5){ ck=.12; g=min(g,.3); } else { mediump float fv=1.-max(dot(n,normalize(cameraPosition-vW)),0.); if(pq<2.5) c=mix(c,c*.55+vec3(.5+.5*cos(6.28*(fv*1.1)),.5+.5*cos(6.28*(fv*1.1+.33)),.5+.5*cos(6.28*(fv*1.1+.67)))*.34,.3); else if(pq<3.5){ mediump float lu=dot(c,vec3(.3,.6,.1)); c=max(mix(vec3(lu),c,1.5),0.)*mix(1.25,.45,fv); ck=1.35; } else { c*=.45; ck=4.5; } } }
mediump vec3 o=c*l*(1.-me*.85);
#ifdef SKIN
{ mediump vec3 V=normalize(cameraPosition-vW), r=reflect(-V,n); mediump float f=1.-max(dot(n,V),0.); f*=f; o+=sk*(l*(f*f*.10)+uSun*(s*(.03+.12*f)*pow(max(dot(r,uL),0.),11.))); }
#endif
#ifdef SHINY
{ mediump vec3 V=normalize(cameraPosition-vW), r=reflect(-V,n); mediump float nv=max(dot(n,V),0.), f=1.-nv; f*=f; f*=f; mediump vec3 F=mix(vec3(.045),c,me); F+=(1.-F)*f*(.25+.75*g); mediump float rg=clamp(1.-g,0.,1.);
#ifdef MR
F*=1.-.42*me;
if(vMR.z>.5){ o+=min(textureLod(uEnv,r,ck<.5?4.:.3).rgb,vec3(2.5))*((.13+.87*f)*mix(.22,1.,smoothstep(-.3,.12,r.y)))*(pq>3.5?c*4.5+.05:vec3(ck)); o+=min(uSun*(s*pow(max(dot(r,uL),0.),170.)*1.8),vec3(.55)); }
#endif
#ifdef COAT
o+=min(textureLod(uEnv,r,.3).rgb,vec3(2.5))*((.1+.85*f)*mix(.22,1.,smoothstep(-.3,.12,r.y)))*uKn*(pq>3.5?c*4.5+.05:vec3(ck)); o+=min(uSun*(s*pow(max(dot(r,uL),0.),170.)*1.8),vec3(.55));
#endif
o+=min(textureLod(uEnv,r,rg*5.).rgb,vec3(3.))*F*(g*g); o+=min(uSun*F*(s*g*pow(max(dot(r,uL),0.),6.+g*g*160.)*(1.+g*3.)),vec3(.6)); }
#endif
#ifdef EMAP
o+=uE*uEi*texture(uEm,u).rgb;
#else
#ifdef ARR
o+=uE*uEi*t.rgb;
#else
o+=uE*uEi;
#endif
#endif
done(o,a); }`;
const live = f => ({ get value() { return f(); }, set value(_) {} }), NONE = new T.Vector4(1, 1, 0, 0);
// هر متریال برای مدل تکی، تکراری و تکراری رنگی نسخه‌ی جدا دارد؛ وگرنه شیدرش هر فریم چند بار از نو تنظیم می‌شد
const caches = [0, 1, 2].map(() => new WeakMap()); export function fastOf(m, ob) {
  const cache = caches[ob?.isInstancedMesh ? ob.instanceColor ? 2 : 1 : 0]; let f = cache.get(m); if (f) return f; let side = m.side; if (m.transparent && side === T.BackSide && !m.forceSinglePass) { m.forceSinglePass = true; side = T.DoubleSide; } /* سه‌بعدی‌ساز شیشه‌ی دورو را دو بار می‌کشد و سمتش را موقتی عوض می‌کند */ if (m.userData.K === 'terrain') f = terrainMat(); else if (m.userData.K === 'water') f = waterMat(); else if (m.userData.K === 'pool') f = poolMat(); else if (m.userData.K === 'basin') f = basinMat(); else {
    const D = {}, L = m.userData.L, map = m.map, rep = m.userData.rep; if (L) D.ARR = 1; else if (map) D.MAP = 1; if (m.alphaTest > 0 && map) D.CUT = 1; if (m.userData.wind) D.WIND = 1; if (m.userData.thin) D.THIN = 1; if (m.userData.hole) D.HOLE = 1; if (map && !L && /^(head|skin|body(\.\d+)?)$/.test(m.name)) D.SKIN = 1; if (/^opacity/.test(m.name)) D.HAIR = 1; if (m.flatShading) D.FLAT = 1; if (side === T.DoubleSide) D.TWO = 1; if (m.normalMap && m.userData.nor) D.NOR = 1; if ((L || m.roughness < .75 || m.metalness > .3) && !D.HAIR) D.SHINY = 1; if (m.clearcoat > 0) D.COAT = 1; if (m.userData.mr) D.MR = D.SHINY = 1; if (m.emissiveMap && m.emissiveMap !== map && !L) D.EMAP = 1; if (m.emissiveMap && m.emissiveMap === map) D.EMAP = 1;
    f = base({ defines: D, transparent: m.transparent, depthWrite: m.depthWrite, depthTest: m.depthTest, side, vertexColors: m.vertexColors, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, blending: m.blending, forceSinglePass: true, toneMapped: m.toneMapped }, {
      ...m.userData.hook?.u, uC: v(m.color), uE: v(m.emissive), uEi: live(() => m.emissiveIntensity), uO: live(() => m.transparent ? m.opacity : 1), uR: live(() => m.roughness), uM: live(() => m.metalness), uAt: v(m.alphaTest), uPf: live(() => m.userData.pf || 0), uKn: live(() => D.COAT ? m.clearcoat : m.normalScale.x), uMap: live(() => m.map), uNor: live(() => m.normalMap), uEm: live(() => m.emissiveMap), uTx: v(L ? TX[L[0]] : TX.city), uLy: v(L ? L[1] : 0), uUv: live(() => { if (rep) return NONE2(rep); const t = m.map; if (!t || t.repeat.x === 1 && t.repeat.y === 1 && !t.offset.x && !t.offset.y) return NONE; const w = t.userData.uv4 ||= new T.Vector4(); return w.set(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y); }) }, ...hooked(m, objVS, objFS));
  }
  f.name = m.name; cache.set(m, f); m.addEventListener('dispose', () => { f.dispose(); cache.delete(m); }); return f;
}
const reps = new Map(), NONE2 = r => reps.get(r) || reps.set(r, new T.Vector4(r[0], r[1], 0, 0)).get(r);
const waterMat = () => base({}, {}, `varying vec2 vU;\n${VP}\nvoid main(){ vU=uv; put(modelMatrix*vec4(position,1.),vec3(0.,1.,0.)); }`, `uniform sampler2DArray uA; uniform float uT; varying vec2 vU;
${FP}
void main(){ vec3 a=texture(uA,vec3(vU+vec2(uT*.021,uT*.013),36.)).xyz*2.-1., b=texture(uA,vec3(vU*.37+vec2(-uT*.009,uT*.016),36.)).xyz*2.-1., e=texture(uA,vec3(vU*.07+vec2(uT*.004,0.),36.)).xyz*2.-1.; float q=length(cameraPosition-vW), k=clamp(1.-q/1500.,.12,1.); vec2 w=(a.xy*.5+b.xy*.7+e.xy*.6)*.55*k; vec3 n=normalize(vec3(w.x,1.,-w.y)), V=(cameraPosition-vW)/q, r=reflect(-V,n); r.y=abs(r.y); float f=1.-max(dot(n,V),0.); f*=f; f=.04+.8*f*f; done(vec3(.010,.068,.082)*(vAm*1.4+uSun*.5)+textureLod(uEnv,r,1.).rgb*f+uSun*(pow(max(dot(r,uL),0.),260.)*3.),1.); }`);

// آب شفاف استخر و کاشی کف با نورِ لرزان
const poolMat = () => base({ transparent: true, depthWrite: false }, {}, `varying vec2 vU;\n${VP}\nvoid main(){ vU=uv; put(modelMatrix*vec4(position,1.),vec3(0.,1.,0.)); }`, `uniform sampler2DArray uA; uniform float uT; varying vec2 vU;
${FP}
void main(){ vec3 a=texture(uA,vec3(vU*1.1+vec2(uT*.035,uT*.021),36.)).xyz*2.-1., b=texture(uA,vec3(vU*.46+vec2(-uT*.02,uT*.027),36.)).xyz*2.-1.; vec2 w=(a.xy*.55+b.xy*.75)*.3; vec3 n=normalize(vec3(w.x,1.,-w.y)), V=normalize(cameraPosition-vW), r=reflect(-V,n); r.y=abs(r.y); float f=1.-max(dot(n,V),0.); f=.02+.98*f*f*f*f*f; float al=clamp(f*1.3+.05,0.,1.); done((textureLod(uEnv,r,1.).rgb*f*1.15+uSun*(pow(max(dot(r,uL),0.),300.)*3.*shade())+vec3(0.,.012,.016)*vAm)/al,al); }`);
const basinMat = () => base({}, { cT: POOL.caus, tP: POOL.tile, dy: POOL.day }, `attribute vec2 dg; varying vec2 vU, vD;\n${VP}\nvoid main(){ vU=uv; vD=dg; put(modelMatrix*vec4(position,1.),normal); }`, `uniform sampler2D cT, tP; uniform float uT, dy; varying vec2 vU, vD;
${FP}
void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vW); vec2 cu=vW.xz+uL.xz/max(uL.y,.25)*vD.x; float ca=min(texture2D(cT,cu*.41+vec2(uT*.031,uT*.017)).r,texture2D(cT,cu*.36-vec2(uT*.023,-uT*.028)).r); ca=ca*ca*3.4+ca*.9; vec3 t=texture2D(tP,vU).rgb, c=t*(vAm+uSun*(max(dot(n,uL),0.)*shade()*(.42+ca*1.25))+lamps(n)); c+=t*vD.y*(1.-dy)*vec3(.42,.95,1.12)*1.5; if(vD.x>0.&&vD.x<.16) c*=vec3(.42,.62,.8); float d=max(vD.x,0.)*(1.+1./max(V.y,.35)); c=c*exp(-vec3(.42,.075,.045)*d)+vec3(.006,.15,.185)*(1.-exp(-d*.24))*(.05+.95*dy+vD.y*(1.-dy)*.9); done(c,1.); }`);

// ───── سایه‌ی شهر ─────
const SR = 60, sc2 = new T.OrthographicCamera(-SR, SR, SR, -SR, 1, 300); let rt, rt2, job = null, mode = 0, part = 0, parts = 1; const dV = `#include <common>\n#include <skinning_pars_vertex>\nvarying vec2 vU; void main(){ vU=uv; vec3 transformed=position; mat4 mm=modelMatrix;\n#ifdef USE_INSTANCING\nmm=modelMatrix*instanceMatrix;\n#endif\ngl_Position=projectionMatrix*viewMatrix*mm*vec4(transformed,1.); }`;
const dep = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: dV, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }), depA = new Map(), depOf = m => { const t = m.alphaTest > 0 && m.map; if (!t) return dep; if (!depA.has(t)) depA.set(t, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: v(t) }, vertexShader: dV, fragmentShader: 'varying vec2 vU;uniform sampler2D t;void main(){if(texture2D(t,vU).a<.4)discard;gl_FragColor=vec4(1.);}' })); return depA.get(t); };
const BI = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const SHN = () => CAP.weak ? 1024 : 2048, mkRT = () => { const d = new T.DepthTexture(SHN(), SHN(), T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; return new T.WebGLRenderTarget(SHN(), SHN(), { depthTexture: d, generateMipmaps: false }); };
// نقشه‌ی سایه‌ی تازه در شش فریم پشت صحنه کشیده و بعد یک‌باره جابه‌جا می‌شود. خروجی: هنوز کار مانده؟
export function shadows(r, sc, x, y, z, dir) {
  const g = SR * 2 / SHN() * 4; if (!job) { x = Math.round(x / g) * g; z = Math.round(z / g) * g; const o = shadows.at, all = !o || Math.hypot(o[0] - x, o[1] - z) > 34 || Math.abs(o[2] - y) > 12; job = { x, y, z, k: 0, n: all ? 1 : G.uQ.value ? 10 : 6 }; rt2 ||= mkRT(); }
  const J = job; sc2.position.set(J.x, J.y, J.z).addScaledVector(dir, 150); sc2.lookAt(J.x, J.y, J.z); sc2.updateMatrixWorld(); sc2.updateProjectionMatrix();
  if (!J.k) for (const o of reg) pickShadow(o);
  const bg = r.getRenderTarget(), ac = r.autoClear, au = sc.matrixWorldAutoUpdate; mode = 1; part = J.k; parts = J.n; r.autoClear = J.k === 0; sc.matrixWorldAutoUpdate = J.k === 0; r.setRenderTarget(rt2); r.render(sc, sc2); r.setRenderTarget(bg); mode = 0; parts = 1; r.autoClear = ac; sc.matrixWorldAutoUpdate = au;
  if (++J.k < J.n) return true; job = null; [rt, rt2] = [rt2, rt]; G.uSM.value.multiplyMatrices(BI, sc2.projectionMatrix).multiply(sc2.matrixWorldInverse); G.uSM.value.elements[14] -= .0011; G.uSh.value = rt.depthTexture; shadows.at = [J.x, J.z, J.y]; return false;
}
// ───── بازتاب: عکس مکعبی واقعی از خود شهر، یک بار روز و یک بار شب ─────
const ENV = []; export const cubeRT = () => new T.WebGLCubeRenderTarget(4, { type: T.HalfFloatType });
export async function capture(r, sc, i, p, nap) { const c = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), k = new T.CubeCamera(.5, 3000, c); k.position.copy(p); G.uEnv.value = blank(); k.coordinateSystem = r.coordinateSystem; k.updateCoordinateSystem(); k.updateMatrixWorld(true);
  for (let f = 0; f < 6; f++) { c.texture.generateMipmaps = f === 5; const b = r.getRenderTarget(); r.setRenderTarget(c, f); r.render(sc, k.children[f]); r.setRenderTarget(b); await nap(); } ENV[i] = c.texture; }
let bl; const blank = () => { if (!bl) { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#8fa0b4'; x.fillRect(0, 0, 4, 4); bl = new T.CubeTexture([c, c, c, c, c, c]); bl.colorSpace = T.SRGBColorSpace; bl.needsUpdate = true; } return bl; };
export const envAt = n => { G.uEnv.value = ENV[n > .5 ? 1 : 0] || ENV[0] || blank(); };
// همه‌ی رسم‌ها از اینجا رد می‌شوند
// چیزهایی که هنوز روی کارت گرافیک نرفته‌اند (هندسه، بافت، شیدر) یکی‌یکی و آرام آماده می‌شوند تا وسط رانندگی گیر نکند. خروجی: یک قدم؛ تا کار مانده true
export function warmer(r, sc, L, rt = null) { // rt: شیدرهای مخصوص عکس بازتاب
  const c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); c.layers.set(7); c.position.y = -900; c.updateMatrixWorld(); const done = new Set(), vp = new T.Vector4();
  return () => { let o; do o = L.pop(); while (o && (!o.parent || done.has(o.geometry) && done.has(o.material))); if (!o) return false; done.add(o.geometry); done.add(o.material); const u = o.userData, s = [o.visible, o.frustumCulled, u.hid, u.vis], au = sc.matrixWorldAutoUpdate; o.visible = true; o.frustumCulled = false; u.hid = false; if (u.vis === 0) u.vis = 1; o.layers.enable(7); sc.matrixWorldAutoUpdate = false; r.getViewport(vp); r.setViewport(0, 0, 1, 1); if (rt) r.setRenderTarget(rt, 0); try { r.render(sc, c); } finally { if (rt) r.setRenderTarget(null); r.setViewport(vp); sc.matrixWorldAutoUpdate = au; o.layers.disable(7); [o.visible, o.frustumCulled, u.hid, u.vis] = s; } return true; };
}
// اول چیزهای توپر از نزدیک به دور، بعد برگ و توری: کارت گرافیک چیزِ پنهان را رنگ نمی‌کند. شیشه‌ی دورو هم یک بار کشیده می‌شود، نه دو بار با آماده‌سازی دوباره‌ی شیدر در هر فریم
const cutOf = o => o.material.alphaTest > 0 ? 1 : 0, zOf = o => { const z = o.object.userData.zz; return z === undefined || z < 40 ? 0 : z < 160 ? 1 : 2; };
export function hook(r) {
  Object.defineProperty(T.Material.prototype, 'forceSinglePass', { configurable: true, get: () => true, set() { } });
  r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || cutOf(a) - cutOf(b) || zOf(a) - zOf(b) || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
  const o = r.renderBufferDirect; r.renderBufferDirect = function (cam, sc, geo, m, ob, gr) { if (mode) { if (!ob.castShadow || parts > 1 && ob.id % parts !== part) return; if (ob.userData.sg) { if (!ob.userData.sn) return; geo = ob.userData.sg; } return o.call(r, cam, sc, geo, depOf(m), ob, gr); } if (ob.userData.hid) return; const vis = ob.userData.vis; if (vis !== undefined && ob.isInstancedMesh) { if (!vis) return; const n = ob.count; ob.count = vis; o.call(r, cam, sc, geo, m.isMeshStandardMaterial ? fastOf(m, ob) : m, ob, gr); ob.count = n; return; } return o.call(r, cam, sc, geo, m.isMeshStandardMaterial ? fastOf(m, ob) : m, ob, gr); };
}
