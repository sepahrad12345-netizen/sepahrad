// گرفتن کلت با تماس واقعی: انگشت‌ها تا جایی خم می‌شوند که به دسته برسند، اشاره کنار ماشه، دست چپ روی دست راست.
// حل کامل فقط یک بار برای هر شخصیت؛ بعد هر فریم همان حالت نسبت به کلت گذاشته می‌شود
import * as T from 'three';
import { spin, reach } from './gait.js';
const mix = (A, v) => A[0].clone().multiplyScalar(v[0]).addScaledVector(A[1], v[1]).addScaledVector(A[2], v[2]);
const axes = g => { const e = g.matrixWorld.elements; return [new T.Vector3(-e[0], -e[1], -e[2]).normalize(), new T.Vector3(0, 1, 0), new T.Vector3(e[8], e[9], e[10]).normalize()]; };
// بعضی اسکین‌های لول بالا یک‌دستی می‌گیرند؛ همیشه همان‌ها
export const oneHand = (id, lv) => lv >= 40 && [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 5 < 2;
const EL = { R: [.38, -1, 0], L: [-.38, -1, 0] };
export { solve as solveGrip };
function solve(rd, root, g) {
const B=rd.B,Q=g.quaternion,P=g.position,V=(x,y,z)=>new T.Vector3(x,y,z),W=v=>v.clone().applyQuaternion(Q).add(P),D=v=>v.clone().applyQuaternion(Q),iq=Q.clone().invert(),L=v=>v.clone().sub(P).applyQuaternion(iq),A=axes(root),wp=b=>b.getWorldPosition(new T.Vector3());
const ang=.236,gd=V(0,-Math.cos(ang),-Math.sin(ang)),gf=V(0,-Math.sin(ang),Math.cos(ang)),gc=V(0,-.056,-.0435);
const box=(p,c,hx,ha,hf)=>{const d=p.clone().sub(c),q=[Math.abs(d.x)-hx,Math.abs(d.dot(gd))-ha,Math.abs(d.dot(gf))-hf],e=q.map(v=>Math.max(v,0));return Math.hypot(...e)+Math.min(Math.max(...q),0)};
const place=(c,mcp,wr,line,el)=>{const H=B[c+'Hand'],F={};H.traverse(b=>{const k=new RegExp(c+'[_ ]?Finger([0-4])([12]?)$').exec(b.name);if(k)F[k[1]+(k[2]||'0')]=b});for(const b in F)rd.saved.push([F[b],F[b].quaternion.clone()]);
const palm=wp(F['20']).distanceTo(wp(H)),dir=mcp.clone().sub(wr).normalize(),w=mcp.clone().addScaledVector(dir,-palm);reach(B[c+'UpperArm'],B[c+'Forearm'],H,W(w),mix(A,el));
const q=new T.Quaternion(),dw=D(dir),v0=wp(F['20']).sub(wp(H)).normalize();spin(H,q.setFromUnitVectors(v0,dw));const s=wp(F['10']).sub(wp(F['40']||F['30']));s.addScaledVector(dw,-s.dot(dw)).normalize();const t=D(line);t.addScaledVector(dw,-t.dot(dw)).normalize();spin(H,q.setFromAxisAngle(dw,Math.atan2(new T.Vector3().crossVectors(s,t).dot(dw),s.dot(t))));return F};
// هر بند تا جایی خم می‌شود که به جسم برسد
const wrap=(F,n,axis,sd,r,lim,pre=[.12,.15,.1])=>{const q=new T.Quaternion(),a=D(axis),J=[F[n+'0'],F[n+'1'],F[n+'2']];if(!J[2])return;const tip=()=>{const p=wp(J[2]),k=p.clone().sub(wp(J[1]));return p.addScaledVector(k,.82)};
// اول صاف در امتداد کف دست
const dw=wp(F['20']).sub(wp(J[0].parent)).normalize();for(let i=0;i<2;i++){const v=wp(J[i+1]).sub(wp(J[i])).normalize();spin(J[i],q.setFromUnitVectors(v,dw))}
for(let i=0;i<3;i++){let t=0;const st=.035;while(t<lim[i]){spin(J[i],q.setFromAxisAngle(a,st));t+=st;const e0=wp(J[i]),e1=i<2?wp(J[i+1]):tip();let hit=false;for(const k of[.35,.6,.85,1]){if(sd(L(e0.clone().lerp(e1,k)))<r[i]){hit=true;break}}if(hit){spin(J[i],q.setFromAxisAngle(a,i===2?.3:-st));break}}}};
const thumb=(F,pts)=>{const q=new T.Quaternion(),J=[F['00'],F['01'],F['02']];if(!J[2])return;const go=(b,e,to)=>{const p=wp(b);spin(b,q.setFromUnitVectors(e.clone().sub(p).normalize(),W(to).sub(p).normalize()))};go(J[0],wp(J[1]),pts[0]);go(J[1],wp(J[2]),pts[1]);const p=wp(J[2]),k=p.clone().sub(wp(J[1]));go(J[2],p.clone().add(k),pts[2])};
const sR=p=>box(p,gc,.0137,.052,.0165),up=gd.clone().negate(),YR=up.clone();
const F=place('R',V(-.0225,-.0455,-.049),V(-.008,-.052,-.136),up,EL.R);
for(const n of['2','3','4'])wrap(F,n,YR,sR,[.0072,.0068,.0062],[1.5,1.9,1.5]);
// اشاره: صاف کنار بدنه، بالای ماشه
{const q=new T.Quaternion(),go=(b,e,to)=>{const p=wp(b);spin(b,q.setFromUnitVectors(e.clone().sub(p).normalize(),W(to).sub(p).normalize()))},J=[F['10'],F['11'],F['12']];const y=-.0035;go(J[0],wp(J[1]),V(-.0222,y,-.012));go(J[1],wp(J[2]),V(-.0203,y,.016));const p=wp(J[2]),k=p.clone().sub(wp(J[1]));go(J[2],p.clone().add(k),V(-.0190,y,.04))}
thumb(F,true?[V(.0185,-.008,-.055),V(.0222,-.003,-.022),V(.0215,.000,.006)]:[V(.0175,-.014,-.055),V(.0225,-.014,-.022),V(.0205,-.020,.004)]);
let FL;{FL=place('L',V(.0370,-.052,-.020),V(.029,-.066,-.104),up,EL.L);const sL=p=>Math.min(box(p,gc.clone().addScaledVector(gf,.0085).add(V(-.002,0,0)),.0315,.05,.0245));for(const n of['1','2','3','4'])wrap(FL,n,up.clone().negate(),sL,[.0066,.0062,.0058],[1.5,1.7,1.4]);thumb(FL,[V(.037,-.012,-.035),V(.033,-.012,.0),V(.024,-.010,.03)])}
const pack=(c,F)=>{const H=B[c+'Hand'];return{q:iq.clone().multiply(H.getWorldQuaternion(new T.Quaternion())),p:L(wp(H)),f:Object.values(F).map(b=>[b,b.quaternion.clone()])}};
return{R:pack('R',F),L:pack('L',FL)};}
const wq = new T.Quaternion(), pq = new T.Quaternion(), to = new T.Vector3();
export function grip(rd, root, g, left = 1) {
  const B = rd.B; if (!B.RHand || !B.LHand) return; root.updateWorldMatrix(true, true); let C = rd.gripC; if (!C) { const LA = ['LUpperArm', 'LForearm', 'LHand'].map(n => [B[n], B[n].quaternion.clone()]); B.LHand.traverse(b => b !== B.LHand && LA.push([b, b.quaternion.clone()])); try { C = solve(rd, root, g); } catch (e) { C = { bad: 1 }; } rd.gripC = C; if (rd.one) { for (const [b, q] of LA) b.quaternion.copy(q); root.updateWorldMatrix(true, true); } } if (C.bad) return; const A = axes(root);
  for (const c of left > .5 && !rd.one ? ['R', 'L'] : ['R']) { const H = B[c + 'Hand'], k = C[c]; reach(B[c + 'UpperArm'], B[c + 'Forearm'], H, to.copy(k.p).applyQuaternion(g.quaternion).add(g.position), mix(A, EL[c])); H.parent.getWorldQuaternion(pq); H.quaternion.copy(pq.invert()).multiply(wq.copy(g.quaternion).multiply(k.q)); for (const [b, q] of k.f) { rd.saved.push([b, b.quaternion.clone()]); b.quaternion.copy(q); } H.updateWorldMatrix(false, true); }
}
