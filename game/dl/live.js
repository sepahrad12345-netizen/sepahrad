// صفحه‌ی اول زنده: همان عکس، با عمق، آسفالت خیس، باران و اسمِ شیشه‌ای
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement;
const VS = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D P,M,N;uniform vec2 R;uniform vec4 C;uniform float t,z,on,tl,rn;uniform vec2 m;
float h(vec2 a){a=fract(a*vec2(123.34,456.21));a+=dot(a,a+45.32);return fract(a.x*a.y);}
vec2 cover(vec2 u){return C.xy+u*C.zw;}
// حلقه‌ی قطره روی آب
vec2 ring(vec2 q,float s){vec2 g=floor(q),f=fract(q)-.5,r=vec2(0.);for(int i=0;i<2;i++){float n=h(g+float(i)*17.3+s),T=t*.75+n*9.,k=fract(T),a=h(g+floor(T)+3.1*float(i)),b=h(g.yx+floor(T)*1.7);vec2 d=f-(vec2(a,b)-.5)*.5;float l=length(d),w=sin((l-k*.42)*62.)*smoothstep(.06,0.,abs(l-k*.42))*(1.-k);r+=d/(l+.001)*w;}return r;}
float streak(vec2 u,float s,float sp,float w){u.x+=u.y*.05;vec2 q=u*vec2(s,s*.055);float c=floor(q.x);q.y+=t*sp+h(vec2(c,s))*40.;float n=h(vec2(c,floor(q.y))),y=fract(q.y);return step(.72,n)*smoothstep(w,0.,abs(fract(q.x)-.5))*smoothstep(0.,.25,y)*smoothstep(.62,.3,y);}
void main(){vec2 u=vec2(v.x,1.-v.y),c=cover((u-vec2(.5,.62))/z+vec2(.5,.62));float A=R.x/R.y;vec4 k=texture(M,c);
 vec2 q=c+m*(k.g-.32)*vec2(.03,.016);k=texture(M,q);float g=smoothstep(.45,.9,k.r);
 if(g>0.){float d=max(.03,q.y-.6);vec2 w=vec2((q.x-.5)/d*1.6,1./d*1.3);vec2 r=ring(w*2.2,1.)+ring(w*3.7+5.,2.)*.6;r+=vec2(sin(w.y*9.+t*1.3+w.x*3.),cos(w.x*7.-t))*.10;q+=r*g*d*vec2(.022,.05)*rn;}
 vec3 a=texture(P,q).rgb;float L=.86+.14*sin(t*.9)*sin(t*.37);a+=a*vec3(1.6,.3,.2)*k.b*tl;a=mix(a*vec3(.10,.12,.14),a*L/.93,on);
 vec3 amb=textureLod(P,q,6.).rgb;float s=streak(vec2(u.x*A,u.y),34.,3.1,.05)*.5+streak(vec2(u.x*A+3.,u.y),58.,2.5,.07)*.34+streak(vec2(u.x*A+9.,u.y),96.,2.,.10)*.2;a+=(amb*1.5+.07)*s*rn*on;
 // شیشه
 vec2 e=vec2(2.5)/R;float H=texture(N,v).g;vec2 n=vec2(texture(N,v+vec2(e.x,0.)).g-texture(N,v-vec2(e.x,0.)).g,texture(N,v+vec2(0.,e.y)).g-texture(N,v-vec2(0.,e.y)).g);float T=texture(N,v).r,F=texture(N,v).b;
 a*=1.-.62*F*(1.-T);
 if(T>.004){vec2 b=q+vec2(-n.x,n.y)*.16*C.zw;vec3 x=textureLod(P,b,2.6).rgb*.55+textureLod(P,b,4.6).rgb*.75;x=mix(x*vec3(.15),x,on);float r=length(n);vec2 l=normalize(vec2(-.45+m.x*.8,.85+m.y*.3));float f=dot(n/(r+1e-4),l);float W=smoothstep(.22,0.,abs(fract(v.x*.8+v.y*.25-t*.05+m.x*.3)-.5));
  x+=.36+.10*v.y+W*.16;x+=vec3(1.,1.,.97)*smoothstep(.05,.5,r)*(max(f,0.)*1.05+max(-f,0.)*.42);x*=1.-.10*smoothstep(0.,.35,r)*(1.-abs(f));a=mix(a,min(x,1.),T);}
 o=vec4(a,1.);}`;
const cv = $('#sky'), hero = $('#top'), h1 = $('#top h1'), wide = matchMedia('(min-aspect-ratio:1/1)'); let gl, pr, U = {}, tex = {}, iw = 1, ih = 1, res = 1, mx = 0, my = 0, tx = 0, ty = 0, t0 = 0, lit = 0, seen = 1, slow = 0, last = 0, dead = 0, zoom = 0;
const img = s => new Promise((y, n) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => y(i), () => y(i)); i.onerror = n; i.src = s; });
const pics = {}; const load = n => pics[n] ||= Promise.all([img(n + '.webp'), img(n + 'm.webp')]);
function up(k, unit, src, mip) { const t = tex[k] ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, k === 'N'); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }
// اسم را در سه لایه می‌کشیم: لبه‌ی تیز، برجستگی، سایه
function name() {
  const a = hero.getBoundingClientRect(), b = h1.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), W = Math.round(a.width * k), H = Math.round(a.height * k), cs = getComputedStyle(h1), fs = parseFloat(cs.fontSize) * k;
  const lay = (blur, col) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = col; x.font = `${cs.fontWeight} ${fs}px Changa`; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; if (blur) x.filter = `blur(${blur}px)`; const w = x.measureText(h1.textContent), y = (b.top - a.top + b.height / 2) * k + (w.fontBoundingBoxAscent - w.fontBoundingBoxDescent) / 2; x.fillText(h1.textContent, (b.left - a.left + b.width / 2) * k, y); return c; };
  const o = lay(0, '#f00'), x = o.getContext('2d'); x.globalCompositeOperation = 'lighter'; const g = lay(fs * .034, '#0f0'), s = lay(fs * .16, '#00f'); const f = document.createElement('canvas'); f.width = W; f.height = H; const y = f.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'lighter'; for (const q of [o, g, s]) y.drawImage(q, 0, 0); up('N', 2, f);
}
function size() {
  const w = hero.clientWidth, h = hero.clientHeight, d = Math.min(1.6, devicePixelRatio || 1) * res; cv.width = Math.round(w * d); cv.height = Math.round(h * d); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height);
  const a = w / h, b = iw / ih, X = a > b ? 1 : a / b, Y = a > b ? b / a : 1; gl.uniform4f(U.C, (1 - X) * (wide.matches ? .4 : .42), (1 - Y) * .92, X, Y);
}
async function pick() { const [p, m] = await load(wide.matches ? 'wide1' : 'tall1'); iw = p.naturalWidth; ih = p.naturalHeight; up('P', 0, p, 1); up('M', 1, m); size(); name(); }
async function start() {
  gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) throw 0;
  pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(pr, q); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.bindAttribLocation(pr, 0, 'p'); const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['P', 'M', 'N', 'R', 'C', 't', 'z', 'on', 'tl', 'rn', 'm']) U[n] = gl.getUniformLocation(pr, n); gl.uniform1i(U.P, 0); gl.uniform1i(U.M, 1); gl.uniform1i(U.N, 2);
  await Promise.all([document.fonts.load('800 80px Changa', 'نگین شهر')]); await pick(); root.classList.add('gl');
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => pick().catch(() => {}), 160); }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = 1; root.classList.remove('gl'); });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(hero); draw(0); if (!still) requestAnimationFrame(loop);
}
// چراغ‌ها مثل برق آمدنِ یک خیابان، تکه‌تکه روشن می‌شوند
const lamp = s => s < 0 ? 0 : s < .10 ? .75 : s < .2 ? .12 : s < .42 ? .16 : s < .5 ? .95 : s < .6 ? .5 : Math.min(1, .5 + (s - .6) * 1.1);
function draw(t) { const s = lit ? (t - lit) / 1000 : -1, bk = Math.max(0, Math.sin(t / 1000 * .42)) ** 18; gl.uniform1f(U.t, still ? 4 : t / 1000 % 900); gl.uniform1f(U.on, still ? 1 : lamp(s)); gl.uniform1f(U.tl, .25 + bk * 1.2); gl.uniform1f(U.rn, 1); gl.uniform2f(U.m, mx, my); gl.uniform1f(U.z, 1.035 + zoom * .42 + (still ? 0 : .012 * Math.sin(t / 9000))); gl.drawArrays(gl.TRIANGLES, 0, 3); }
let n = 0, sum = 0; function loop(t) {
  if (dead) return; requestAnimationFrame(loop); if (!seen || document.hidden) { last = 0; return; } if (last && t - last < 26) return; const dt = last ? t - last : 33; last = t; mx += (tx - mx) * .06; my += (ty - my) * .06; zoom += ((+hero.dataset.p || 0) - zoom) * .14; draw(t);
  // گوشی ضعیف: اول وضوح کم می‌شود، اگر باز سنگین بود تصویر ثابت می‌ماند
  if (dt < 400) { sum += dt; if (++n === 24) { const a = sum / 24; n = sum = 0; if (a > 46 && lit && t - lit > 1500) { if (res > .5) { res *= .72; size(); } else if (++slow > 3) { gl.uniform1f(U.on, 1); draw(t); dead = 1; } } } }
}
addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; }, { passive: true });
addEventListener('deviceorientation', e => { if (e.gamma == null) return; const L = innerWidth > innerHeight; tx = Math.max(-1, Math.min(1, (L ? e.beta : e.gamma) / 26)); ty = Math.max(-1, Math.min(1, ((L ? Math.abs(e.gamma) : e.beta) - 45) / 34)); }, { passive: true });

// ورود: نگین روشن می‌شود و دوربین از وسطش رد می‌شود
const box = $('#in'), gc = $('#gem'), g = gc.getContext('2d'); let W = 0, H = 0, glow = 0, F = []; let on = null;
let gmx = 0, gmy = 0;
const ring = (r, q) => { const x = W / 2 * r, y = H / 2 * r - (1 - r) * (H - W) * .1, c = Math.min(x, y) * q; return [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]]; };
function cut() { const d = Math.min(2.5, devicePixelRatio || 1), r = gc.getBoundingClientRect(); W = gc.width = r.width * d; H = gc.height = r.height * d; const R = [ring(.985, .5), ring(.80, .5), ring(.63, .5), ring(.47, .5)]; F = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, a = R[k][i], b = R[k][j], c = R[k + 1][j], e = R[k + 1][i], an = Math.atan2(a[1] + b[1], a[0] + b[0]), tl = [.95, .62, .34][k]; F.push({ p: [a, b, c, e], n: [Math.cos(an) * tl, Math.sin(an) * tl], k, i }); } F.push({ p: R[3], n: [0, 0], k: 3, i: 0 });  }
function draw2() { const im = on; if (!im.naturalWidth) return; const nw = im.naturalWidth, nh = im.naturalHeight, tall = nh > nw; g.setTransform(1, 0, 0, 1, W / 2, H / 2); g.clearRect(-W, -H, W * 2, H * 2);
  for (const f of F) { g.save(); g.beginPath(); f.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.clip(); const nx = f.n[0] + gmx * .5, ny = f.n[1] + gmy * .5, s = f.k === 3 ? 1.5 : [.95, 1.2, .8][f.k], w = nw * (tall ? .62 : .34) / s, h = w * H / W;
    // مرکزِ تکه‌ی عکس: وسط، خود خیابان؛ لبه‌ها، پنجره‌ها و بازتاب خیس
    const cx = nw * (tall ? .5 : .38) + nx * w * (f.k === 3 ? .5 : .62) * (f.i % 2 ? 1 : -1), cy = nh * (tall ? .72 : .66) + ny * h * .42, sx = Math.max(0, Math.min(nw - w, cx - w / 2)), sy = Math.max(0, Math.min(nh - h, cy - h / 2)); if (f.i % 2) g.scale(-1, 1); if (f.k !== 3) g.rotate(f.i % 4 * .22 * (f.i % 2 ? -1 : 1)); g.filter = 'brightness(1.55) saturate(.7)'; g.drawImage(im, sx, sy, w, h, -W * .66, -H * .66, W * 1.32, H * 1.32); g.restore();
    const L = Math.max(0, nx * -.55 + ny * -.8), sp = Math.pow(Math.max(0, 1 - Math.hypot(nx + .42 - gmx * 1.1, ny + .62 - gmy * 1.1)), 2.4), b = f.k === 3 ? .05 : .03; g.beginPath(); f.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${70 + L * 185 | 0},${205 + L * 50 | 0},${145 + L * 110 | 0})`; g.fill(); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(40,190,120,${b * 2.4 + L * .3})`; g.fill(); g.fillStyle = `rgba(236,255,246,${Math.min(.85, sp * 1.9 * glow)})`; g.fill(); g.globalCompositeOperation = 'source-over'; if (glow < 1) { g.fillStyle = `rgba(5,7,6,${.72 * (1 - glow)})`; g.fill(); }
    g.lineWidth = Math.max(1, W * .0045); g.strokeStyle = `rgba(214,245,230,${.16 + L * .5})`; g.stroke(); } }
const light = () => { lit = performance.now(); root.classList.add('lit'); };
async function intro() {
  const first = !still && !location.hash && !sessionStorage.getItem('ns_in'); if (!first) { box.remove(); return; } sessionStorage.setItem('ns_in', 1); document.body.style.overflow = 'hidden';
  let skip; const tap = new Promise(y => skip = y); box.onclick = skip; const pic = await Promise.race([load(wide.matches ? 'wide1' : 'tall1').then(a => a[0]), tap, new Promise(y => setTimeout(y, 2600))]); 
  if (pic?.naturalWidth) { on = pic; cut(); const a = performance.now(); gc.style.opacity = 1; await Promise.race([tap, new Promise(y => { const f = t => { const s = (t - a) / 1150; glow = Math.min(1, Math.max(0, s)); gmx = -.7 + s * 1.1; gmy = -.5 + s * .3; draw2(); s < 1 ? requestAnimationFrame(f) : y(); }; requestAnimationFrame(f); })]); }
  light(); document.body.style.overflow = ''; box.classList.add('go'); setTimeout(() => box.remove(), 1000);
}
start().catch(e => { if (e) console.warn(e); root.classList.remove('gl'); }).finally(() => { if (!box.isConnected || still) light(); }); intro().finally(() => lit || light());
