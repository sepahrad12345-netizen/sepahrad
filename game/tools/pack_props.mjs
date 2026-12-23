// props.raw.glb -> meshopt GLB. Run next to a node_modules with @gltf-transform (see build_cars.mjs).
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {quantize,reorder} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);await d.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:14}));d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});await io.write(process.argv[3],d);

// مدل سبک برای فاصله‌ی دور
if(process.argv[4]){const {MeshoptSimplifier:S}=await import('meshoptimizer');await S.ready;const {weld}=await import('@gltf-transform/functions');const e=await io.read(process.argv[2]);await e.transform(weld());const log=[];
for(const m of e.getRoot().listMeshes())for(const p of m.listPrimitives()){const I=p.getIndices(),A=n=>p.getAttribute(n),ix=new Uint32Array(I.getArray()),P=new Float32Array(A('POSITION').getArray()),nv=P.length/3,U=A('TEXCOORD_0').getArray(),N=A('NORMAL').getArray(),at=new Float32Array(nv*5);for(let i=0;i<nv;i++){at.set([U[i*2],U[i*2+1],N[i*3],N[i*3+1],N[i*3+2]],i*5)}
// وزن زیاد UV تا رنگ بسته‌ها روی هم نریزد
const n=ix.length/3,want=Math.floor(Math.min(n,Math.max(60,n*.16)));let r=ix;for(const [w,err,fl] of [[14,.03,[]],[14,.06,[]],[9,.10,[]]]){[r]=S.simplifyWithAttributes(ix,P,3,at,5,[w,w,.08,.08,.08],null,want*3,err,fl);if(r.length/3<=Math.max(want*1.6,2600))break}
log.push((m.getName()||'?')+' '+n+'>'+r.length/3);p.setIndices(I.clone().setArray(new Uint32Array(r)))}
const {prune}=await import('@gltf-transform/functions');console.log(log.join(', '));await e.transform(weld(),prune({keepAttributes:true}),reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:14}));e.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});await io.write(process.argv[4],e)}
