// گرافیک اولترا برای کامپیوتر: سایه‌ی گوشه‌ها، پرتو نور، درخشش و رنگ سینمایی روی تصویر نهایی
import * as T from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,1.,1.);}';
const DEP = `uniform highp sampler2D tD;uniform vec2 nf;uniform vec2 pj;uniform vec2 px;
float vz(vec2 u){float d=texelFetch(tD,ivec2(clamp(u,0.,.99999)/px),0).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
vec3 vp(vec2 u,float z){return vec3((u*2.-1.)*pj*z,-z);}`;
const plain = o => new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, ...o });

export function makeUltra(r, sc, cam, SUN, NU) {
  const samples = Math.min(4, r.capabilities.maxSamples || 4), H = { type: T.HalfFloatType, depthBuffer: false };
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }), ao = new T.WebGLRenderTarget(4, 4, H), ao2 = new T.WebGLRenderTarget(4, 4, H), ray = new T.WebGLRenderTarget(4, 4, H);
  const pj = { value: new T.Vector2() }, nf = { value: new T.Vector2() }, tD = { value: main.depthTexture }, px = { value: new T.Vector2() }, sp = { value: new T.Vector3() };
  // سایه‌ی تماس و گوشه‌ها از روی عمق تصویر
  const mAO = plain({ uniforms: { tD, nf, pj, px }, fragmentShader: `varying vec2 vU;${DEP}
void main(){vec2 vC=(floor(vU/px-.25)+.5)*px;
#define vU vC
float z=vz(vU);if(z>160.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec3 p=vp(vU,z);
vec2 e=px;float l=vz(vU-vec2(e.x,0.)),ri=vz(vU+vec2(e.x,0.)),b=vz(vU-vec2(0.,e.y)),t=vz(vU+vec2(0.,e.y));
vec3 dx=abs(l-z)<abs(ri-z)?p-vp(vU-vec2(e.x,0.),l):vp(vU+vec2(e.x,0.),ri)-p,dy=abs(b-z)<abs(t-z)?p-vp(vU-vec2(0.,e.y),b):vp(vU+vec2(0.,e.y),t)-p,n=normalize(cross(dx,dy));
float R=mix(.9,2.6,clamp(z/45.,0.,1.)),s=min(R/(z*pj.y*2.),.16),an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,o=0.;
for(int i=0;i<18;i++){float k=(float(i)+.5)/18.,a=an+float(i)*2.3999632;vec2 u=vU+vec2(cos(a)*pj.y/pj.x,sin(a))*s*sqrt(k)*k;u=(floor(u/px)+.5)*px;vec3 q=vp(u,vz(u))-p;float d=dot(q,q);o+=max(0.,dot(q,n)-.012*z*.1-.02)/(d+.03)*smoothstep(R*R,0.,d);}
float a=max(pow(clamp(1.-o*.085*R,0.,1.),1.25),.3);gl_FragColor=vec4(mix(a,1.,smoothstep(90.,160.,z)),z,0.,1.);}` });
  const mBl = plain({ uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, fragmentShader: `varying vec2 vU;uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,vU).xy;float s=c.x,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec2 q=texture2D(t,vU+d*float(i)).xy;float k=exp(-float(i*i)*.09)*step(abs(q.y-c.y),.04*c.y+.08);s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}` });
  // پرتوهای خورشید از لای ساختمان‌ها و درخت‌ها
  const mRay = plain({ uniforms: { tD, nf, pj, px, sp }, fragmentShader: `varying vec2 vU;${DEP}uniform vec3 sp;void main(){vec2 d=(sp.xy-vU)*.9/28.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,w=1.;vec2 u=vU+d*j;for(int i=0;i<28;i++){vec2 q=clamp(u,0.,1.);s+=step(.99999,texture2D(tD,q).x)*w*smoothstep(.75,0.,length((q-sp.xy)*vec2(pj.x/pj.y,1.)));w*=.95;u+=d;}gl_FragColor=vec4(vec3(s/15.),1.);}` });
  const bloom = new UnrealBloomPass(new T.Vector2(4, 4), .2, .55, 1.6), mix = new T.WebGLRenderTarget(4, 4, H), one = new T.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1), nil = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); one.needsUpdate = nil.needsUpdate = true;
  const mMix = plain({ uniforms: { t: { value: main.texture }, a: { value: null }, y: { value: null }, sc: { value: new T.Color() }, k: { value: 1 } }, fragmentShader: 'varying vec2 vU;uniform sampler2D t,a,y;uniform vec3 sc;uniform float k;void main(){vec3 c=min(texture2D(t,vU).rgb,vec3(40.));float o=mix(1.,texture2D(a,vU).x,k);float l=dot(c,vec3(.3,.59,.11));c*=mix(o,1.,smoothstep(.9,2.6,l)*.6);c+=sc*texture2D(y,vU).x;gl_FragColor=vec4(c,1.);}' });
  // پایان کار: تیزی، رنگ، گوشه‌های کمی تیره و دانه‌ی خیلی ریز تا آسمان خط‌خط نشود
  const mOut = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { t: { value: mix.texture }, px, n: NU.n, f: { value: 0 } }, fragmentShader: `varying vec2 vU;uniform sampler2D t;uniform vec2 px;uniform float n,f;
vec3 g(vec2 o){return texture2D(t,vU+o*px).rgb;}
void main(){vec3 c=g(vec2(0.)),b=(g(vec2(1.,0.))+g(vec2(-1.,0.))+g(vec2(0.,1.))+g(vec2(0.,-1.)))*.25,q=1./(1.+c);vec3 s=(c-b)*q;c+=clamp(s,-.08,.08)*.42/q;c=max(c,0.);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10);c*=mix(vec3(1.02,1.,.975),vec3(.96,1.,1.05),n);vec2 v=vU-.5;c*=1.-dot(v,v)*.34;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+f,vec2(.06711056,.00583715))))-.5)/200.;}` });
  const Q = new FullScreenQuad(), go = (m, t) => { Q.material = m; r.setRenderTarget(t); Q.render(r); }, S = new T.Vector2(), v = new T.Vector3(); let W = 0, h = 0;
  const U = { ao: 1, rays: 1, bloom: 1, main, render() {
    r.getDrawingBufferSize(S); if (S.x !== W || S.y !== h) { W = S.x; h = S.y; main.setSize(W, h); mix.setSize(W, h); const a = Math.max(1, W >> 1), b = Math.max(1, h >> 1); ao.setSize(a, b); ao2.setSize(a, b); ray.setSize(Math.max(1, W >> 2), Math.max(1, h >> 2)); bloom.setSize(W, h); px.value.set(1 / W, 1 / h); }
    r.setRenderTarget(main); r.render(sc, cam); const info = [r.info.render.calls, r.info.render.triangles], P = cam.projectionMatrix.elements; pj.value.set(1 / P[0], 1 / P[5]); nf.value.set(cam.near, cam.far); const ac = r.autoClear, su = r.shadowMap.needsUpdate; r.autoClear = false;
    if (U.ao) { go(mAO, ao); mBl.uniforms.t.value = ao.texture; mBl.uniforms.d.value.set(2 / W, 0); go(mBl, ao2); mBl.uniforms.t.value = ao2.texture; mBl.uniforms.d.value.set(0, 2 / h); go(mBl, ao); }
    const n = NU.n.value; v.copy(SUN).transformDirection(cam.matrixWorldInverse); const fr = v.z < -.05 ? 1 : 0, sx = fr ? v.x / -v.z * P[0] * .5 + .5 : 0, sy = fr ? v.y / -v.z * P[5] * .5 + .5 : 0, edge = fr ? Math.max(0, 1 - Math.max(0, Math.hypot(sx - .5, sy - .5) - .5) * 1.6) : 0, k = U.rays ? edge * (1 - n) * (1 - Math.min(1, U.cloud || 0)) : 0;
    if (k > .02) { sp.value.set(sx, sy, 1); go(mRay, ray); } const m = mMix.uniforms; m.a.value = U.ao ? ao.texture : one; m.y.value = k > .02 ? ray.texture : nil; m.sc.value.setRGB(1, .84, .6).multiplyScalar(.34 * k); m.k.value = 1 - n * .35; go(mMix, mix);
    if (U.bloom) { bloom.strength = .13 + n * .30; bloom.threshold = 1.5 - n * .65; bloom.render(r, null, mix, .016, false); }
    mOut.uniforms.f.value = (mOut.uniforms.f.value + 7) % 97; go(mOut, null); r.autoClear = ac; r.shadowMap.needsUpdate = su; U.info = info;
  } };
  return U;
}
