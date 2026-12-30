import * as T from 'three';
// آسمان عصر تهران با خط کوه؛ همین آسمان روی بدنه هم منعکس می‌شود
export const SUN = new T.Vector3(-.62, .36, .55).normalize();
export const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN }, env: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 s;uniform float env;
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
// آسمان واقعی روز (عکس HDR پلی‌هیون)؛ در حالت env خورشید پررنگ‌تر می‌شود تا روی بدنه‌ی ماشین برق بیفتد
export const cityEl = 48 * Math.PI / 180;
// شب: آسمان سرمه‌ای و بنفش با ستاره، ماه کامل و هاله‌ی نور شهر روی افق
const NIGHT = `uniform float nn, dd, cw; float hh(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);} float vn(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
vec3 nightSky(vec3 d,vec3 s,float env){float h=max(d.y,0.);vec3 c=mix(vec3(.078,.072,.165),vec3(.008,.014,.050),pow(clamp(h*1.7,0.,1.),.55));c+=vec3(.30,.13,.10)*exp(-h*13.)*.55*(1.-.75*cw);
vec2 u=d.xz/(h+.16)*1.5;float k=vn(u)*.5+vn(u*2.1+3.)*.27+vn(u*4.3)*.15+vn(u*8.7)*.08;float cl=smoothstep(.50,.80,k)*smoothstep(.02,.22,h);
if(env<.5){float vis=smoothstep(.02,.24,h);{vec3 g=d*105.;vec3 q=floor(g);float r=hh(q.xy+q.z*17.3),t=mix(.9966,.9915,cw),b=max(0.,(r-t)/(1.-t));c+=step(t,r)*smoothstep(.46,.05,length(fract(g)-.5))*vis*(.32+1.35*b*b*b)*mix(vec3(1.12,.95,.80),vec3(.82,.93,1.25),hh(q.zx+3.1));}
if(cw>.03){vec3 g=d*215.;vec3 q=floor(g);float r=hh(q.xy*1.3+q.z*7.7),mw=exp(-pow(dot(d,normalize(vec3(.46,.42,-.78)))*3.3,2.)),t=mix(.9935,.972,mw);c+=step(t,r)*smoothstep(.5,.08,length(fract(g)-.5))*vis*cw*(.12+.30*hh(q.yz));float f=vn(d.xz*5.+d.y*3.)*.6+vn(d.zx*13.+d.y*7.)*.4;c+=vec3(.052,.050,.076)*mw*cw*vis*(.25+1.2*f*f);}}
c=mix(c,vec3(.062,.060,.118)*(1.-.3*cw),cl*.75*(1.-.45*cw));
vec3 m=normalize(vec3(s.x,.36,s.z));float a=dot(d,m),R=.9991;vec3 e1=normalize(cross(vec3(0,1,0),m)),e2=cross(m,e1);vec2 w=vec2(dot(d,e1),dot(d,e2))*24.;float cr=.62+.38*smoothstep(.34,.66,vn(w*2.2+9.)*.65+vn(w*5.)*.35);
c+=vec3(.42,.40,.72)*(pow(max(a,0.),260.)*.35+pow(max(a,0.),28.)*.07);c=mix(c,vec3(1.18,1.13,1.02)*cr,smoothstep(R,R+.00012,a)*(env>.5?3.:1.));return c*(env>.5?1.9:1.);}`;
// more: عکس واقعی غروب و هوای ابری (پلی‌هیون) که بعد از ورود می‌رسد و نرم جای رنگ محاسبه‌ای می‌نشیند
export function citySky(map, env, U = { n: { value: 0 }, d: { value: 0 }, w: { value: 0 }, c: { value: new T.Color() } }) {
  map.wrapS = T.RepeatWrapping; map.wrapT = T.ClampToEdgeWrapping; map.generateMipmaps = false; map.minFilter = T.LinearFilter; for (const k of ['mD', 'mR']) if (U[k] && !U[k].value) U[k].value = map;
  return new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: !env, uniforms: { map: { value: map }, s: { value: SUN }, env: { value: env ? 1 : 0 }, nn: U.n, dd: U.d, cw: U.k || { value: 0 }, mD: U.mD || { value: map }, mR: U.mR || { value: map }, kD: U.kD || { value: 0 }, kR: U.kR || { value: 0 }, ww: U.w || { value: 0 }, wc: U.c || { value: new T.Color() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform sampler2D map,mD,mR;uniform float ww,kD,kR;uniform vec3 wc;uniform vec3 s;uniform float env;
${NIGHT}
void main(){vec3 d=normalize(p);float u=atan(d.z,d.x)-atan(s.z,s.x);u=u/6.2831853+.5947;float v=acos(clamp(d.y,-1.,1.))/3.14159265;v=min(v,.499);
vec3 c=textureLod(map,vec2(u,v*1024./528.),0.).rgb*2.2;
float a=max(dot(d,s),0.);c+=vec3(1.,.93,.82)*(pow(a,1800.)*(env>.5?70.:9.)+pow(a,90.)*.35);
c=mix(c,env>.5?vec3(.30,.29,.27):vec3(.62,.70,.78),smoothstep(.0,env>.5?-.02:-.004,d.y));if(dd>.001){ // غروب: افق نارنجی، وسط صورتی، بالا سرمه‌ای؛ زیر ابرها از خورشید سرخ می‌شود
float h=max(d.y,0.),sd=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(s.x,0.,s.z)))*.5+.5,0.),lum=dot(c,vec3(.3,.6,.1)),cl=smoothstep(.45,.86,c.r/max(c.b,.05))*smoothstep(.03,.12,d.y);sd*=sd;
vec3 g=mix(vec3(.60,.36,.38),vec3(1.7,.55,.10),sd);g=mix(g,mix(vec3(.36,.27,.42),vec3(.92,.36,.20),sd),smoothstep(.02,.20,h));g=mix(g,vec3(.10,.15,.36),smoothstep(.10,.55,h));g+=vec3(1.5,.62,.18)*exp(-h*16.)*sd*.8;
vec3 k=mix(mix(vec3(.20,.17,.27),vec3(.46,.20,.18),sd),mix(vec3(.80,.44,.44),vec3(2.1,.82,.32),sd),smoothstep(.5,1.7,lum));vec3 pc=mix(g,k,cl*.9);if(kD>.001){float el=max(d.y,0.);vec3 q=textureLod(mD,vec2(u-.5947+.60,v*1024./528.),0.).rgb;q=q*q*(1.9-.5*smoothstep(0.,.5,el))+q*.62;q*=mix(vec3(1.),vec3(1.32,.94,.72),sd*exp(-el*3.));q+=vec3(1.3,.55,.16)*exp(-el*14.)*sd*.55;pc=mix(pc,q,kD);}c=mix(c,pc,dd*.94);}
if(nn>.001)c=mix(c,nightSky(d,s,env),nn);if(env>.5&&d.y<0.)c=mix(c,vec3(.05,.035,.075),nn);if(ww>.001){vec3 r=wc*(1.+.12*max(d.y,0.));if(kR>.001){float g=dot(textureLod(mR,vec2(u,v*1024./528.),0.).rgb,vec3(.33));r*=mix(1.,.42+g*1.9,kR*smoothstep(.0,.16,d.y));}c=mix(c,r,clamp(ww*1.25,0.,.96));}gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
