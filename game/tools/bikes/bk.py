import json, numpy as np, trimesh, sys, os
from PIL import Image, ImageDraw, ImageFont
from trimesh.ray.ray_pyembree import RayMeshIntersector
D=os.environ.get('BIKE_DIR',os.getcwd())+'/' # پوشه‌ی کار: خروجی dump.mjs و بافت‌ها و فونت‌ها
def lin(h):
    c=np.array([int(h[i:i+2],16) for i in (1,3,5)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
class Prim: pass
def load(id):
    j=json.load(open(D+id+'.json')); L=[]
    for o in j['P']:
        p=Prim(); p.own=o['own']; p.mat=o['mat']; p.P=np.array(o['P'],np.float64).reshape(-1,3); p.N=np.array(o['N'],np.float64).reshape(-1,3); p.C=np.array(o['C'],np.float64).reshape(-1,3) if o['C'] else None; p.M=np.array(o['M'],np.float64).reshape(-1,4) if o['M'] else None; p.U=np.array(o['U'],np.float64).reshape(-1,2) if o['U'] else None; p.I=np.array(o['I'],np.int64).reshape(-1,3); f=np.cross(p.P[p.I[:,1]]-p.P[p.I[:,0]],p.P[p.I[:,2]]-p.P[p.I[:,0]]); bad=(f*p.N[p.I].sum(1)).sum(1)<0; p.I[bad]=p.I[bad][:,::-1]; L.append(p) # ترتیب رأس‌ها با نرمال یکی می‌شود
    outward(id,L); return j['nodes'],L
def shellsOf(p,tol=2e-4):
    """تکه‌هایی که جهت مثلث‌هایشان با هم یکی است (یال مشترک با جهت مخالف)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _,w=np.unique(np.round(p.P/tol).astype(np.int64),axis=0,return_inverse=True); T=w.reshape(-1)[p.I]; n=len(T); m=T.max()+1
    a=np.r_[T[:,0],T[:,1],T[:,2]].astype(np.int64); b=np.r_[T[:,1],T[:,2],T[:,0]].astype(np.int64); f=np.tile(np.arange(n),3); k=a*m+b; r=b*m+a; o=np.argsort(k,kind='stable'); q=np.searchsorted(k[o],r); q=np.minimum(q,len(k)-1); hit=k[o][q]==r
    g=coo_matrix((np.ones(hit.sum()),(f[hit],f[o][q[hit]])),shape=(n,n)); return connected_components(g,False)[1]
def outward(id,L):
    """نرمال هر پوسته باید به سمتی باشد که هوای آزاد می‌بیند؛ پشت‌وروها برگردانده می‌شوند"""
    m,_=merged(L); R=RayMeshIntersector(m); g=np.random.default_rng(3); nf=0; af=0.
    for p in L:
        if p.mat=='glassy': continue
        l=shellsOf(p); a,b,c=p.P[p.I[:,0]],p.P[p.I[:,1]],p.P[p.I[:,2]]; cr=np.cross(b-a,c-a); ar=np.linalg.norm(cr,axis=1); n=cr/np.maximum(ar,1e-12)[:,None]; flip=np.zeros(len(p.I),bool); K=90; J=np.unique(l); O=[];Dr=[]; ix=np.argsort(l,kind='stable'); st=np.searchsorted(l[ix],J); en=np.r_[st[1:],len(ix)]
        for s,e in zip(st,en):
            t=ix[s:e]; w=ar[t]+1e-12; t=g.choice(t,K,p=w/w.sum()); u=g.dirichlet((1,1,1),K); q=a[t]*u[:,:1]+b[t]*u[:,1:2]+c[t]*u[:,2:]; d=g.normal(size=(K,3)); d/=np.linalg.norm(d,axis=1)[:,None]
            for sg in (1,-1): N=n[t]*sg; v=N*1.02+d; v/=np.linalg.norm(v,axis=1)[:,None]; O.append(q+N*6e-4); Dr.append(v)
        h=~R.intersects_any(np.concatenate(O),np.concatenate(Dr)); h=h.reshape(-1,2,K).mean(2)
        for (s,e),(x,y) in zip(zip(st,en),h):
            t=ix[s:e]; F=False
            if max(x,y)>.03: F=y>x*1.15+.02
            else: ct=(a[t]+b[t]+c[t]).mean(0)/3; F=np.einsum('ij,ij->i',a[t]-ct,cr[t]).sum()/6<-.01*(ar[t].sum()/2)**1.5
            if F: flip[t]=True; nf+=1; af+=ar[t].sum()/2
        if flip.any():
            v,inv=np.unique(p.I[flip],return_inverse=True); k=len(p.P); p.I=p.I.copy(); p.I[flip]=(inv.reshape(-1,3)+k)[:,::-1]
            for z in ('P','C','M','U'):
                q=getattr(p,z)
                if q is not None: setattr(p,z,np.r_[q,q[v]])
            p.N=np.r_[p.N,-p.N[v]]
    print('flip',id,nf,'shells',round(af,2),'m2')
def comps(p,tol=2e-4,byMat=True):
    """شماره‌ی تکه‌ی پیوسته برای هر مثلث (نقطه‌های هم‌جا جوش می‌خورند)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    k=np.round(p.P/tol).astype(np.int64); _,w=np.unique(k,axis=0,return_inverse=True); w=w.reshape(-1); T=w[p.I]; n=w.max()+1
    if byMat and p.C is not None:
        q=np.round(np.c_[p.C,p.M]*200).astype(np.int64); _,m=np.unique(q,axis=0,return_inverse=True); m=m.reshape(-1); key=w*(m.max()+1)+m; _,w=np.unique(key,return_inverse=True); w=w.reshape(-1); T=w[p.I]; n=w.max()+1
    g=coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(n,n)); _,l=connected_components(g,False); return l[T[:,0]]
def merged(L,skip=('glassy',)):
    V=[];F=[];own=[];n=0
    for i,p in enumerate(L):
        if p.mat in skip: continue
        V.append(p.P);F.append(p.I+n);own+= [(i,k) for k in range(len(p.I))];n+=len(p.P)
    m=trimesh.Trimesh(np.concatenate(V),np.concatenate(F),process=False); return m,np.array(own)
VIEWS={'L':((1,0,0),(0,0,-1)),'R':((-1,0,0),(0,0,1)),'T':((0,1,0),(0,0,-1)),'F':((0,0,1),(1,0,0)),'B':((0,0,-1),(-1,0,0)),'D':((0,-1,0),(0,0,-1))}
def view(m,v,px=700,box=None):
    """پرتو موازی: تصویر شماره‌ی مثلث. L از چپِ موتور (x+)"""
    d,r=[np.array(q,float) for q in VIEWS[v]]; u=np.cross(d,r) if v!='T' and v!='D' else np.array([1.,0,0])
    if v in 'TD': u=np.cross(d,r)
    b=m.bounds if box is None else np.array(box); c=(b[0]+b[1])/2; e=(b[1]-b[0]); w=abs(e@np.abs(r))*1.04; h=abs(e@np.abs(u))*1.04; W=int(w*px);H=int(h*px)
    X,Y=np.meshgrid((np.arange(W)+.5)/W-.5,.5-(np.arange(H)+.5)/H); O=c+d*4+X.reshape(-1,1)*w*r+Y.reshape(-1,1)*h*u; I=RayMeshIntersector(m); t=I.intersects_first(O,np.tile(-d,(len(O),1))); return t.reshape(H,W),(c,r,u,w,h,W,H)
def shade(m,t,col,d):
    n=m.face_normals; l=np.array([.4,.8,.35]); l/=np.linalg.norm(l); s=.35+.65*np.clip(np.abs(n@np.array(d,float))*.6+np.clip(n@l,0,1)*.5,0,1); c=np.r_[col*s[:,None],[[.75,.78,.82]]]; return Image.fromarray((np.clip(c[t],0,1)*255).astype(np.uint8))
