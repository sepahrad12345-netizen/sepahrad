# مدل دور تازه از روی مدل کامل: فقط چیزی که از بیرون دیده می‌شود می‌ماند؛ بدنه همان بافت مدل نزدیک را می‌گیرد
from bk import *
id=sys.argv[1]; J=json.load(open(D+f'out_{id}.json')); A={}
for p in J['prims']:
    k=p['kind']; n=len(p['P'])//3; P=np.array(p['P']).reshape(-1,3); N=np.array(p['N']).reshape(-1,3); C=np.array(p['C']).reshape(-1,3); M=np.array(p['M']).reshape(-1,4); U=np.array(p['U']).reshape(-1,2) if p['U'] else np.zeros((n,2)); I=np.array(p['I']).reshape(-1,3)
    if k=='tyre': C=np.minimum(C,1)*.0225; M=np.tile([.88,0,0,1.],(n,1)); U=U*0; k='solid'
    if k=='paint': u=U[I].mean(1); I=I[~((u[:,1]>.84)&(u[:,0]<.672))] # رویه‌ی داخلی قاب‌ها در مدل دور لازم نیست
    if not len(I): continue
    if k=='solid' and p['own']=='body':
        z=M[I[:,0],2]>.5
        if z.any(): A.setdefault((p['own'],'frame'),[]).append((P,N,C,M,U,I[z])); I=I[~z]
    A.setdefault((p['own'],k),[]).append((P,N,C,M,U,I))
L=[];V=[];F=[];src=[];n=0
for (own,k),Q in A.items():
    o=0; I=[]
    for q in Q: I.append(q[5]+o); o+=len(q[0])
    P,N,C,M,U=[np.concatenate([q[i] for q in Q]) for i in range(5)]; I=np.concatenate(I); key=np.c_[np.round(P*1e4),np.round(N*32),np.round(C**.45*40),np.round(M*20),np.round(U*4096)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); P,N,C,M,U=P[ix],N[ix],C[ix],M[ix],U[ix]; I=inv[I]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
    a=Prim(); a.own,a.kind,a.P,a.N,a.C,a.M,a.U,a.I=own,k,P,N,C,M,U,I; L.append(a)
    if k!='glassy': V.append(P);F.append(I+n);src+=[(len(L)-1,t) for t in range(len(I))];n+=len(P)
m=trimesh.Trimesh(np.concatenate(V),np.concatenate(F),process=False); src=np.array(src); R=RayMeshIntersector(m); hit=np.zeros(len(m.faces)); top=np.zeros(len(m.faces)); b=m.bounds; c=b.mean(0); r=np.linalg.norm(b[1]-b[0])/2; PX=170; W=int(2*r*PX)
Dv=[(a,e) for e in (-6,14,34) for a in range(0,360,30)]+[(0,80),(90,60),(270,60)]
for az,el in Dv:
    z,e=np.radians(az),np.radians(el); d=np.array([np.cos(e)*np.sin(z),np.sin(e),np.cos(e)*np.cos(z)]); s=np.array([np.cos(z),0,-np.sin(z)]); u=np.cross(d,s); X,Y=np.meshgrid((np.arange(W)+.5)/W*2-1,(np.arange(W)+.5)/W*2-1); O=c+d*r*2+X.reshape(-1,1)*r*s+Y.reshape(-1,1)*r*u; t=R.intersects_first(O,np.tile(-d,(len(O),1))); q=np.bincount(t[t>=0],minlength=len(hit)); hit+=q; top=np.maximum(top,q)
S=[]
for i,a in enumerate(L):
    if a.kind=='glassy': S.append(a); continue
    k=np.where(src[:,0]==i)[0]; h=hit[k]; _,w=np.unique(np.round(a.P/3e-4).astype(np.int64),axis=0,return_inverse=True); w=w.reshape(-1); T=w[a.I]; vis=np.zeros(w.max()+1,bool); vis[T[h>0].reshape(-1)]=True; keep=(h>0)|vis[T].all(1); l=comps(a,3e-4,False); cnt=np.bincount(l,h,minlength=l.max()+1)/len(Dv); big=cnt[l]>=(1.1 if a.own.startswith('wheel') else .8)
    if a.own.startswith('wheel'): # پره‌های سیمی از دور دیده نمی‌شوند و فقط چشمک می‌زنند
        for j in np.unique(l):
            v=a.P[np.unique(a.I[l==j])]; e=np.sort(np.linalg.eigvalsh(np.cov((v-v.mean(0)).T)))[::-1]**.5
            if len(v)>3 and e[0]>.02 and e[1]<.0032: big[l==j]=False
    keep&=big; a.I=a.I[keep]
    if len(a.I): S.append(a)
json.dump(dict(id=id,nodes=J['nodes'],tx=J.get('tx'),prims=[dict(own=a.own,kind=a.kind,P=a.P.round(5).reshape(-1).tolist(),N=a.N.round(4).reshape(-1).tolist(),C=a.C.round(5).reshape(-1).tolist(),M=a.M.round(3).reshape(-1).tolist(),U=a.U.round(5).reshape(-1).tolist(),I=a.I.reshape(-1).tolist()) for a in S]),open(D+f'pre_{id}.json','w')); print('vis',id,len(m.faces),'->',sum(len(a.I) for a in S))
