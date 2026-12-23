// Turns downloaded car GLBs into game cars: real-world size, nose at +z, wheels as own
// nodes (wheel_fl/fr/rl/rr, origin on the axle), few draw calls, WebP textures, meshopt.
// Usage: node build_cars.mjs <assets-root> <out-dir> [id ...]   (deps: see package list below)
// npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {weld,simplify,textureCompress,quantize,reorder,prune,dedup} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'node:fs';import path from 'node:path';
const [root,out,...only]=process.argv.slice(2);const LOD=!!process.env.LOD; // LOD=1: <id>.lod.glb, few draws, texture colours baked into vertices
const P='pedrosoandre/carros/assets/';
const cars=JSON.parse(fs.readFileSync(new URL('./cars.config.json',import.meta.url)));
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const rx=s=>s?new RegExp('^(?:'+s+')$'):/$^/;
const rotY=(g,a,o,set)=>{const s=Math.sin(a),k=Math.cos(a);const f=i=>{const x=g.pos[i*3]-o[0],z=g.pos[i*3+2]-o[2],n=g.nor[i*3],m=g.nor[i*3+2];g.pos[i*3]=o[0]+x*k+z*s;g.pos[i*3+2]=o[2]-x*s+z*k;g.nor[i*3]=n*k+m*s;g.nor[i*3+2]=-n*s+m*k};if(set)set.forEach(f);else for(let i=0;i<g.pos.length/3;i++)f(i)};
// recompute normals with a crease angle, so faceted CAD exports weld and simplify well
const smooth=(g,deg)=>{{const S=new Set(),k=[];const h=v=>Math.round(g.pos[v*3]*4e3)+'_'+Math.round(g.pos[v*3+1]*4e3)+'_'+Math.round(g.pos[v*3+2]*4e3);for(let i=0;i<g.ix.length;i+=3){const a=[h(g.ix[i]),h(g.ix[i+1]),h(g.ix[i+2])].sort();if(a[0]===a[1]||a[1]===a[2])continue;const q=a.join('|');if(S.has(q))continue;S.add(q);k.push(g.ix[i],g.ix[i+1],g.ix[i+2])}g.ix=Uint32Array.from(k);
  // make windings agree across shared edges, then point each shell away from the car's middle line
  const ed=new Map(),F=g.ix.length/3,V=Array.from(g.ix,h);for(let i=0;i<F;i++)for(let a=0;a<3;a++){const x=V[i*3+a],y=V[i*3+(a+1)%3],q=x<y?x+'|'+y:y+'|'+x;(ed.get(q)||ed.set(q,[]).get(q)).push(i*2+(x<y?1:0))}
  const f=new Int8Array(F);for(let r=0;r<F;r++){if(f[r])continue;f[r]=1;const st=[r],all=[];while(st.length){const i=st.pop();all.push(i);for(let a=0;a<3;a++){const x=V[i*3+a],y=V[i*3+(a+1)%3],l=ed.get(x<y?x+'|'+y:y+'|'+x);if(l.length!==2)continue;const d=x<y?1:0;for(const e of l){const j=e>>1;if(j===i||f[j])continue;f[j]=(e&1)!==d?f[i]:-f[i];st.push(j)}}}
   let o=0;for(const i of all){const [a,b,e]=[0,1,2].map(k=>g.ix[i*3+k]*3),u=[0,1,2].map(k=>g.pos[b+k]-g.pos[a+k]),w=[0,1,2].map(k=>g.pos[e+k]-g.pos[a+k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];o+=f[i]*(n[0]*g.pos[a]+n[1]*(g.pos[a+1]-.6)+n[2]*g.pos[a+2]*.35)}if(o<0)for(const i of all)f[i]=-f[i]}
  for(let i=0;i<F;i++)if(f[i]<0){const q=g.ix[i*3];g.ix[i*3]=g.ix[i*3+1];g.ix[i*3+1]=q}} // drop doubled back faces
 const T=g.ix.length/3,fn=new Float32Array(T*3),key=new Map(),pos=new Float32Array(T*9),nor=new Float32Array(T*9),t=new Float32Array(T*6),at=[];const cs=Math.cos(deg*Math.PI/180),L=new Float32Array(T);
 for(let i=0;i<T;i++){const [a,b,e]=[0,1,2].map(k=>g.ix[i*3+k]*3),u=[0,1,2].map(k=>g.pos[b+k]-g.pos[a+k]),w=[0,1,2].map(k=>g.pos[e+k]-g.pos[a+k]),q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...q);L[i]=l;for(let k=0;k<3;k++)fn[i*3+k]=l?q[k]/l:0;
  for(let k=0;k<3;k++){const v=g.ix[i*3+k],h=Math.round(g.pos[v*3]*4e3)+'_'+Math.round(g.pos[v*3+1]*4e3)+'_'+Math.round(g.pos[v*3+2]*4e3);let z=key.get(h);if(!z)key.set(h,z=[]);z.push(i);at.push(z)}}
 for(let i=0;i<T;i++)for(let k=0;k<3;k++){const v=g.ix[i*3+k],o=i*3+k,n=[0,0,0];for(const j of at[o])if(j===i||fn[i*3]*fn[j*3]+fn[i*3+1]*fn[j*3+1]+fn[i*3+2]*fn[j*3+2]>cs)for(let a=0;a<3;a++)n[a]+=fn[j*3+a]*L[j];const l=Math.hypot(...n)||1;for(let a=0;a<3;a++){pos[o*3+a]=g.pos[v*3+a];nor[o*3+a]=Math.round(n[a]/l*800)/800}t[o*2]=g.t[v*2];t[o*2+1]=g.t[v*2+1]}
 Object.assign(g,{pos,nor,t,ix:Uint32Array.from({length:T*3},(_,i)=>i)})};
for(const c of cars){if(only.length&&!only.includes(c.id))continue;
 const d=await io.read(path.join(root,c.src||P+c.file));const R={};for(const k of ['paint','glass','drop','tyre','chrome','tail','head','fixed','lensNodes','rearTail','dropNodes'])R[k]=rx(c[k]);
 const G=[];const v=[0,0,0];
 const visit=n=>{const m=n.getWorldMatrix(),me=n.getMesh();if(me&&!R.dropNodes.test(n.getName()))for(const p of me.listPrimitives()){if(p.getMode()!==4)continue;const mt=p.getMaterial(),nm=mt?.getName()||'-';
   if(R.drop.test(nm)||(LOD&&rx(c.lodDrop).test(nm))||(mt&&mt.getAlpha()<.02&&!R.glass.test(nm)))continue;
   const A=s=>p.getAttribute(s),po=A('POSITION'),no=A('NORMAL'),uv=A('TEXCOORD_0'),N=po.getCount();const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5]);
   const pos=new Float32Array(N*3),nor=new Float32Array(N*3),t=new Float32Array(N*2);
   // inverse-transpose (cofactors) for normals
   const cf=[m[5]*m[10]-m[6]*m[9],m[6]*m[8]-m[4]*m[10],m[4]*m[9]-m[5]*m[8],m[2]*m[9]-m[1]*m[10],m[0]*m[10]-m[2]*m[8],m[1]*m[8]-m[0]*m[9],m[1]*m[6]-m[2]*m[5],m[2]*m[4]-m[0]*m[6],m[0]*m[5]-m[1]*m[4]],sg=det<0?-1:1;
   for(let i=0;i<N;i++){po.getElement(i,v);for(let k=0;k<3;k++)pos[i*3+k]=m[k]*v[0]+m[4+k]*v[1]+m[8+k]*v[2]+m[12+k];
    if(no){no.getElement(i,v);let a=0;for(let k=0;k<3;k++){const q=sg*(cf[k]*v[0]+cf[3+k]*v[1]+cf[6+k]*v[2]);nor[i*3+k]=q;a+=q*q}a=Math.sqrt(a)||1;for(let k=0;k<3;k++)nor[i*3+k]/=a}
    if(uv){uv.getElement(i,v);t[i*2]=v[0];t[i*2+1]=v[1]}}
   const ix=p.getIndices()?Uint32Array.from(p.getIndices().getArray()):Uint32Array.from({length:N},(_,i)=>i);if(det<0)for(let i=0;i<ix.length;i+=3){const q=ix[i];ix[i]=ix[i+1];ix[i+1]=q}
   if(!no)for(let i=0;i<ix.length;i+=3){const [a,b,e]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),w=[0,1,2].map(k=>pos[e+k]-pos[a+k]),q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...q)||1;for(const z of[a,b,e])for(let k=0;k<3;k++)nor[z+k]+=q[k]/l}
   G.push({mt,nm,pos,nor,t,ix,lens:R.lensNodes.test(n.getName())})}n.listChildren().forEach(visit)};d.getRoot().listScenes()[0].listChildren().forEach(visit);
 // normalise: rotate so length is z and nose is +z, scale to real length, sit on ground
 const box=g=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of g)for(const i of q.ix)for(let k=0;k<3;k++){const x=q.pos[i*3+k];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x}return[lo,hi]};
 {const [l,h]=box(G);for(let i=G.length;i--;){const [a,b]=box([G[i]]);if(b[1]-a[1]<(h[1]-l[1])*.01&&(b[0]-a[0])>(h[0]-l[0])*.45&&(b[2]-a[2])>(h[2]-l[2])*.45)G.splice(i,1)}} // ground planes
 let [lo,hi]=box(G);const xl=hi[0]-lo[0]>hi[2]-lo[2],L=Math.max(hi[0]-lo[0],hi[2]-lo[2]),s=c.len/L,f=c.flip?-1:1,cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
 for(const g of G)for(let i=0;i<g.pos.length;i+=3){const x=(g.pos[i]-cx)*s,z=(g.pos[i+2]-cz)*s,n=g.nor[i],m=g.nor[i+2];g.pos[i+1]=(g.pos[i+1]-lo[1])*s;
   if(xl){g.pos[i]=-z*f;g.pos[i+2]=x*f;g.nor[i]=-m*f;g.nor[i+2]=n*f}else{g.pos[i]=x*f;g.pos[i+2]=z*f;g.nor[i]=n*f;g.nor[i+2]=m*f}}
 if(c.yaw){const a=c.yaw*Math.PI/180;for(const g of G)rotY(g,a,[0,0,0])}
 for(const g of G)if(c.smooth)smooth(g,c.smooth);else if(R.paint.test(g.nm)&&!g.mt.getBaseColorTexture())smooth(g,c.crease||35);
 // connected components per primitive (positions welded)
 const comps=[];for(const g of G){const N=g.pos.length/3,par=new Int32Array(N).map((_,i)=>i),fd=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a},map=new Map();
   for(let i=0;i<N;i++){const k=((g.pos[i*3]*5e3)|0)+'_'+((g.pos[i*3+1]*5e3)|0)+'_'+((g.pos[i*3+2]*5e3)|0),o=map.get(k);if(o===undefined)map.set(k,i);else par[fd(i)]=fd(o)}
   for(let i=0;i<g.ix.length;i+=3){par[fd(g.ix[i])]=fd(g.ix[i+1]);par[fd(g.ix[i+2])]=fd(g.ix[i+1])}
   const M=new Map();for(let i=0;i<g.ix.length;i+=3){const r=fd(g.ix[i]);let q=M.get(r);if(!q)M.set(r,q={g,ix:[],pos:g.pos});q.ix.push(g.ix[i],g.ix[i+1],g.ix[i+2])}comps.push(...M.values())}
 for(const q of comps)q.b=box([q]);
 if(!c.tyre){const ok=new Map();for(const q of comps){const [l,h]=q.b,H=h[1]-l[1];if(H<.5||H>.95||l[1]>.05||Math.abs(H-(h[2]-l[2]))>H*.14||h[0]-l[0]>.62)continue;(ok.get(q.g.nm)||ok.set(q.g.nm,new Set).get(q.g.nm)).add((l[0]+h[0]>0?1:0)+(l[2]+h[2]>0?2:0))}
  const n=[...ok.keys()];R.tyre=n.length?new RegExp('^(?:'+n.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')$'):/$^/;console.log('  tyres',c.id,[...ok].map(([k,v])=>k+':'+v.size).join(' '))}
 // wheels from tyre material, one per quadrant
 const W=[];for(const [n,sx,sz]of[['fl',1,1],['fr',-1,1],['rl',1,-1],['rr',-1,-1]]){let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const q of comps){if(!R.tyre.test(q.g.nm))continue;const [l,h]=q.b,H=h[1]-l[1];if((l[0]+h[0])*sx<=0.6||(l[2]+h[2])*sz<=1||H<.45||H>.9||Math.abs(H-(h[2]-l[2]))>H*.14||h[0]-l[0]>.62)continue;for(let k=0;k<3;k++){a[k]=Math.min(a[k],l[k]);b[k]=Math.max(b[k],h[k])}}
   if(b[0]<-1e8){console.log('  !! no tyre',c.id,n);continue}W.push({n,a,b,c:[0,1,2].map(k=>(a[k]+b[k])/2),r:(b[1]-a[1])/2})}
 const e=.02;for(const q of comps){q.w=W.find(w=>[0,1,2].every(k=>q.b[0][k]>=w.a[k]-(k?e*.5:.06)&&q.b[1][k]<=w.b[k]+(k?e*.5:.06)));if(q.w&&(R.fixed.test(q.g.nm)||R.paint.test(q.g.nm)))q.w=null}
 // undo steering: yaw at which the tyre is thinnest along x
 for(const w of W){const V=[];for(const q of comps)if(q.w===w&&R.tyre.test(q.g.nm))for(let i=0;i<q.ix.length;i+=2)V.push(q.pos[q.ix[i]*3]-w.c[0],q.pos[q.ix[i]*3+2]-w.c[2]);let bs=1e9,ba=0;for(let d=-40;d<=40;d++){const s=Math.sin(d*Math.PI/180),k=Math.cos(d*Math.PI/180);let a=1e9,b=-1e9;for(let i=0;i<V.length;i+=2){const x=V[i]*k+V[i+1]*s;if(x<a)a=x;if(x>b)b=x}if(b-a<bs-1e-4){bs=b-a;ba=d}}
  w.steer=ba;w.wd=bs;if(Math.abs(ba)>2){const by=new Map();for(const q of comps)if(q.w===w){const z=by.get(q.g)||by.set(q.g,new Set).get(q.g);q.ix.forEach(i=>z.add(i))}for(const [g,z]of by)rotY(g,ba*Math.PI/180,w.c,z)}}
 // group into few materials
 const o=new Document();o.createBuffer();const sc=o.createScene(),mats=new Map(),tex=new Map(),car=o.createNode(c.id);sc.addChild(car);
 const cpT=t=>{if(!t)return null;if(!tex.has(t))tex.set(t,o.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType()));return tex.get(t)};
 const raw=new Map();if(LOD)for(const g of G){const t=g.mt?.getBaseColorTexture();if(t&&!raw.has(t)){const im=await sharp(t.getImage()).resize(256,256,{fit:'fill'}).removeAlpha().raw().toBuffer();raw.set(t,im)}}
 const lin=v=>Math.pow(v/255,2.2),texel=(g,i)=>{const im=raw.get(g.mt?.getBaseColorTexture());if(!im)return null;const w=v=>Math.min(255,((v%1+1)%1)*256|0),o=(w(g.t[i*2+1])*256+w(g.t[i*2]))*3;return[0,1,2].map(k=>lin(im[o+k]))};
 const kind=q=>{const k=kind0(q);return !LOD||k==='paint'||k==='glass'?k:k==='lens'?'glass':'matte'};const kind0=q=>{const g=q.g,m=g.mt,n=g.nm;if(g.lens)return'lens';if(R.rearTail.test(n)&&q.b[1][2]<-1&&Math.abs(q.b[0][0]+q.b[1][0])>.9)return'tail';if(c.maps?.[n])return'tail_'+n;if(R.paint.test(n))return'paint';if(R.glass.test(n))return c.lensFront&&q.b[0][2]>c.lensFront[0]&&q.b[1][1]<c.lensFront[1]?'lens':'glass';if(R.tail.test(n))return'tail';if(R.head.test(n))return'head';if(m?.getBaseColorTexture())return'tx_'+n;if(m&&m.getAlphaMode()==='BLEND'&&m.getAlpha()<.95)return'lens';if(R.chrome.test(n)||(m&&m.getMetallicFactor()>.6&&m.getRoughnessFactor()<.45&&!R.tyre.test(n)))return'chrome';return m&&m.getRoughnessFactor()<.35&&!R.tyre.test(n)?'gloss':'matte'};
 const mk=(k,g)=>{if(mats.has(k))return mats.get(k);const m=o.createMaterial(k),z=g.mt;if(LOD){m.setDoubleSided(true).setMetallicFactor(k==='paint'?.35:0).setRoughnessFactor(k==='glass'?.08:k==='paint'?.35:.6);if(k==='glass')m.setBaseColorFactor([.02,.025,.03,1]);mats.set(k,m);return m}m.setDoubleSided(true);const set=(a,b)=>m.setMetallicFactor(a).setRoughnessFactor(b);
   if(k.startsWith('tail_')){m.setBaseColorTexture(o.createTexture(k).setImage(fs.readFileSync(path.join(root,c.maps[z.getName()]))).setMimeType('image/png'));set(0,.12)}else if(k==='paint'){m.setBaseColorTexture(cpT(z.getBaseColorTexture())).setNormalTexture(cpT(z.getNormalTexture()));if(z.getBaseColorTexture())m.setMetallicRoughnessTexture(cpT(z.getMetallicRoughnessTexture()));set(z.getBaseColorTexture()?1:.35,z.getBaseColorTexture()?1:.35)}
   else if(k==='glass'){m.setAlphaMode('BLEND');m.setBaseColorFactor([.02,.025,.03,c.tint??.62]);set(0,.03)}
   else if(k==='lens'){m.setAlphaMode('BLEND');m.setBaseColorFactor([1,1,1,.3]);set(0,.05)}
   else if(k==='chrome')set(1,.16);else if(k==='gloss'||k==='tail'||k==='head')set(k==='head'?.6:0,.15);else if(k==='matte')set(0,.72);
   else{m.setBaseColorFactor(z.getBaseColorFactor()).setBaseColorTexture(cpT(z.getBaseColorTexture())).setNormalTexture(cpT(z.getNormalTexture())).setMetallicRoughnessTexture(cpT(z.getMetallicRoughnessTexture())).setAlphaMode(z.getAlphaMode()).setAlphaCutoff(z.getAlphaCutoff());set(z.getMetallicRoughnessTexture()?z.getMetallicFactor():Math.min(z.getMetallicFactor(),.4),z.getRoughnessFactor())}
   mats.set(k,m);return m};
 let T0=0;const emit=(node,list,org)=>{const by=new Map();for(const q of list){const k=kind(q);(by.get(k)||by.set(k,[]).get(k)).push(q)}const me=o.createMesh(node.getName());node.setMesh(me);
   for(const [k,l]of by){const pos=[],nor=[],uv=[],col=[],ix=[];const m=mk(k,l[0].g),vc=!m.getBaseColorTexture()&&k!=='paint'&&k!=='glass';for(const q of l){const g=q.g,mp=new Map(),bc=g.mt?.getBaseColorFactor()||[.5,.5,.5];let cl=k==='tail'?[.42,.008,.01]:c.recolor?.[g.nm]||bc.slice(0,3);if(R.tyre.test(g.nm)&&q.w)cl=[.018,.018,.019];
      for(const i of q.ix){let j=mp.get(i);if(j===undefined){mp.set(i,j=pos.length/3);for(let a=0;a<3;a++){pos.push(g.pos[i*3+a]-org[a]);nor.push(g.nor[i*3+a])}uv.push(g.t[i*2],g.t[i*2+1]);{const w=LOD&&!(R.tyre.test(g.nm)&&q.w&&!raw.get(g.mt?.getBaseColorTexture()))&&k!=='tail'&&texel(g,i)||cl;col.push(Math.max(w[0],.008),Math.max(w[1],.008),Math.max(w[2],.008))}}ix.push(j)}}
     T0+=ix.length/3;const ac=(t,a)=>o.createAccessor().setType(t).setArray(a).setBuffer(o.getRoot().listBuffers()[0]);const p=o.createPrimitive().setMaterial(m).setAttribute('POSITION',ac('VEC3',new Float32Array(pos))).setAttribute('NORMAL',ac('VEC3',new Float32Array(nor))).setIndices(ac('SCALAR',new Uint32Array(ix)));
     if(m.getBaseColorTexture()||m.getNormalTexture())p.setAttribute('TEXCOORD_0',ac('VEC2',new Float32Array(uv)));if(vc)p.setAttribute('COLOR_0',ac('VEC3',new Float32Array(col)));me.addPrimitive(p)}};
 const body=o.createNode('body');car.addChild(body);emit(body,comps.filter(q=>!q.w),[0,0,0]);
 for(const w of W){const n=o.createNode('wheel_'+w.n).setTranslation(w.c);car.addChild(n);emit(n,comps.filter(q=>q.w===w),w.c)}
 car.setExtras({len:c.len,r:W[0]?.r});const target=LOD?9000:c.tris||45000,ratio=Math.min(1,target/T0);
 const tr=[dedup(),weld()];if(ratio<1)tr.push(simplify({simplifier:MeshoptSimplifier,ratio,error:LOD?(c.lodErr||.03):c.err||.002}));tr.push(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:86}),reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
 await o.transform(...tr);o.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
 let T1=0,D=0;for(const m of o.getRoot().listMeshes())for(const p of m.listPrimitives()){T1+=p.getIndices().getCount()/3;D++}
 const fn=path.join(out,c.id+(LOD?'.lod':'')+'.glb');await io.write(fn,o);[lo,hi]=box(comps);console.log(c.id,'size',hi.map((h,k)=>(h-lo[k]).toFixed(2)).join('x'),'wheels',W.map(w=>w.n+' '+w.c.map(q=>q.toFixed(2))+' r'+w.r.toFixed(2)+' w'+w.wd.toFixed(2)+' st'+w.steer).join(' | '),`tris ${T0}->${T1} draws ${D} ${(fs.statSync(fn).size/1e6).toFixed(2)}MB`)}
