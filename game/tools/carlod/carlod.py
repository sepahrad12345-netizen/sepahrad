import re,sys; sys.path.insert(0,'.'); from bk import *; from bk import shellsOf
id=sys.argv[1]; J=json.load(open(f'cars/{id}.c.json')); L=[]
for o in J['P']:
    if o['own']!='body': continue
    p=Prim(); p.own='body'; p.mat='glassy' if o['blend'] or o['mat']=='glassy' else 'solid'; f=lambda k,n: np.array(o[k],np.float64).reshape(-1,n); p.P,p.N,p.C,p.M=f('P',3),f('N',3),f('C',3),f('M',4); p.U=None; p.I=np.array(o['I'],np.int64).reshape(-1,3); cr=np.cross(p.P[p.I[:,1]]-p.P[p.I[:,0]],p.P[p.I[:,2]]-p.P[p.I[:,0]]); bad=(cr*p.N[p.I].sum(1)).sum(1)<0; p.I[bad]=p.I[bad][:,::-1]; L.append(p)
AL=np.concatenate([p.P for p in L]); Y0,HH,LL=AL[:,1].min(),np.ptp(AL[:,1]),np.ptp(AL[:,2])
# شیشه: تیره و کدر، تا داخل ماشین لازم نباشد
for p in L:
    if p.mat=='glassy':
        l=comps(p,3e-4,False); vl=np.zeros(len(p.P),int); vl[p.I.reshape(-1)]=np.repeat(l,3); lens=np.zeros(len(p.P),int) # ۱ چراغ جلو، ۲ چراغ عقب
        for j in np.unique(l):
            v=np.unique(p.I[l==j]); Q=p.P[v]; cy,cz=(Q[:,1].min()+Q[:,1].max())/2,(Q[:,2].min()+Q[:,2].max())/2
            if cy<Y0+.60*HH and abs(cz)>.30*LL and Q[:,1].max()<Y0+.74*HH: lens[v]=0 if np.ptp(Q[:,1])<.06 and np.ptp(Q[:,0])>.9 else 1 if cz>0 else 2
        lum=srgb(p.C).mean(1); red=(srgb(p.C)[:,0]>.45)&(srgb(p.C)[:,1]<.35); a=p.M[:,3]; g=np.where((lum>.55)&(a>.5)&(lens>0),0,1)*(~red); K0=np.where(g[:,None]>0,np.array(lin('#15191d'))*np.ones((len(p.C),1)),p.C); K0=np.where((lens==1)[:,None]&(g>0)[:,None],np.where(lum[:,None]>.5,p.C,np.array(lin('#b9c2c8'))),K0); p.C=np.where((lens==2)[:,None]&(g>0)[:,None],np.array(lin('#a31414')),K0); p.M=np.c_[np.where(g>0,.06,p.M[:,0]),np.where(g>0,.1,p.M[:,1]),np.zeros(len(p.C)),np.ones(len(p.C))]; p.mat='solid'
outward(id,L); V=[];N=[];C=[];M=[];I=[];n=0
for p in L: V.append(p.P);N.append(p.N);C.append(p.C);M.append(p.M);I.append(p.I+n);n+=len(p.P)
P,N,C,M,I=[np.concatenate(x) for x in (V,N,C,M,I)]
key=np.c_[np.round(P*1e4),np.round(N*24),np.round(np.clip(C,0,1)**.45*32),np.round(M*16)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); I=inv.reshape(-1)[I]; P,N,C,M=P[ix],N[ix],C[ix],M[ix]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
for o in J['P']: # ترمز و کالیپر پشت رینگ در مدل دور لازم نیست
    if not o['own'].startswith('wheel'): continue
    Q=np.array(o['P'],np.float64).reshape(-1,3); lo,hi=Q.min(0),Q.max(0); c0=(lo+hi)/2; r0=max(hi[1]-lo[1],hi[2]-lo[2])/2; ct=P[I].mean(1); I=I[~((np.hypot(ct[:,1]-c0[1],ct[:,2]-c0[2])<r0*.86)&(ct[:,0]>min(lo[0],lo[0]-.06))&(ct[:,0]<hi[0]+.06))]
m=trimesh.Trimesh(P,I,process=False); R=RayMeshIntersector(m); b=m.bounds; c=b.mean(0); r=np.linalg.norm(b[1]-b[0])/2; W=int(2*r*85); hit=np.zeros(len(I)); DV=[(a,e) for e in (-4,12,32) for a in range(0,360,30)]+[(0,75),(180,75)]
for az,el in DV:
    z,e=np.radians(az),np.radians(el); d=np.array([np.cos(e)*np.sin(z),np.sin(e),np.cos(e)*np.cos(z)]); s=np.array([np.cos(z),0,-np.sin(z)]); u=np.cross(d,s); X,Y=np.meshgrid((np.arange(W)+.5)/W*2-1,(np.arange(W)+.5)/W*2-1); O=c+d*r*2+X.reshape(-1,1)*r*s+Y.reshape(-1,1)*r*u; t=R.intersects_first(O,np.tile(-d,(len(O),1))); hit+=np.bincount(t[t>=0],minlength=len(hit))
_,w=np.unique(np.round(P/5e-4).astype(np.int64),axis=0,return_inverse=True); w=w.reshape(-1); T=w[I]; vis=np.zeros(w.max()+1,bool); vis[T[hit>0].reshape(-1)]=True; keep=(hit>0)|vis[T].all(1)
q=Prim(); q.P=P; q.I=I; q.C=None; l=comps(q,5e-4,False); cnt=np.bincount(l,hit,minlength=l.max()+1)/len(DV); keep&=cnt[l]>=.7; I=I[keep]; u,inv=np.unique(I,return_inverse=True); I=inv.reshape(-1,3); f=lambda a,k: a[u].round(k).reshape(-1).tolist()
json.dump(dict(P=f(P,5),N=f(N,4),C=f(C,5),M=f(M,3),I=I.reshape(-1).tolist()),open(f'cars/{id}.pre.json','w')); print(id,'vis',len(hit),'->',len(I))
