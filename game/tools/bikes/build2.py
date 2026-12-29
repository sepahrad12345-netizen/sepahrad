# رنگ و جنس تازه برای مدل موتورها: سایه‌ی گوشه‌ها، متریال هر قطعه، نقاشی بدنه، لاستیک و دیسک. خروجی: out_<id>.json برای pack2.mjs
from bk import *; import liv, importlib, zlib; from gear import gear
HX=lambda h: tuple(lin(h))
def ao(P,N,mesh,rays=48,dist=.55,seed=0):
    """سهم آسمان هر نقطه؛ هر دو روی پوسته سنجیده می‌شود و روشن‌تر می‌ماند"""
    rng=np.random.default_rng(seed); u=(np.arange(rays)+.5)/rays; ph=np.arange(rays)*2.399963; r=np.sqrt(u); D=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-u)]; I=RayMeshIntersector(mesh); best=np.zeros(len(P))
    for sg in (1,-1):
        n=N*sg; a=np.where(np.abs(n[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]); t=np.cross(a,n); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; b=np.cross(n,t); acc=np.zeros(len(P))
        for k in range(0,rays,8):
            q=D[k:k+8]; dr=(t[:,None]*q[None,:,:1]+b[:,None]*q[None,:,1:2]+n[:,None]*q[None,:,2:3]).reshape(-1,3); o=np.repeat(P+n*2.5e-3,len(q),0); tri,ray,loc=I.intersects_id(o,dr,return_locations=True,multiple_hits=False); h=np.zeros(len(o)); d=np.linalg.norm(loc-o[ray],axis=1); h[ray]=np.clip(1-d/dist,0,1)**.7; acc+=h.reshape(len(P),-1).sum(1)
        best=np.maximum(best,(1-acc/rays)*(1 if sg>0 else .82))
    return best
class Out: # یک متریال در یک گره
    def __init__(o,own,kind): o.own,o.kind=own,kind; o.P=[];o.N=[];o.C=[];o.M=[];o.U=[];o.I=[];o.n=0
    def add(o,P,N,C,M,U,I):
        k=len(P); o.P.append(P);o.N.append(N);o.C.append(np.broadcast_to(C,(k,3)));o.M.append(np.broadcast_to(M,(k,4)));o.U.append(np.zeros((k,2)) if U is None else U);o.I.append(np.asarray(I)+o.n);o.n+=k
    def js(o): c=lambda L,k: np.concatenate(L).round(k).reshape(-1).tolist(); return dict(own=o.own,kind=o.kind,P=c(o.P,5),N=c(o.N,4),C=c(o.C,5),M=c(o.M,3),U=c(o.U,5),I=np.concatenate(o.I).reshape(-1).tolist())
def ring(c,r0,r1,x,s,n=48,r2=None): # حلقه‌ی تخت روی پهلوی چرخ
    a=np.linspace(0,2*np.pi,n,endpoint=False); P=np.concatenate([np.c_[np.full(n,x),c[1]+r*np.cos(a),c[2]+r*np.sin(a)] for r in (r0,r1)]); I=[]
    for i in range(n): j=(i+1)%n; I+=[[i,j,n+j],[i,n+j,n+i]] if s>0 else [[i,n+j,j],[i,n+i,n+j]]
    return P,np.tile([s,0,0],(2*n,1)).astype(float),np.array(I)
def disc(o,c,x,r0,r1,th,holes=36,car=.0,col=HX('#c9ccd0')): # دیسک ترمز سوراخ‌دار با لبه
    for s in (1,-1): o.add(*ring(c,r0,r1,x+s*th/2,s,56)[:2],col,(.3,.9,0,1),None,ring(c,r0,r1,x+s*th/2,s,56)[2])
    n=56; a=np.linspace(0,2*np.pi,n,endpoint=False)
    for r,sg in ((r1,1),(r0,-1)):
        P=np.concatenate([np.c_[np.full(n,x+q*th/2),c[1]+r*np.cos(a),c[2]+r*np.sin(a)] for q in (1,-1)]); N=np.tile(np.c_[np.zeros(n),np.cos(a),np.sin(a)]*sg,(2,1)); I=[]
        for i in range(n): j=(i+1)%n; I+=[[i,n+i,n+j],[i,n+j,j]]
        o.add(P,N,np.array(col)*.6,(.4,.9,0,1),None,I)
    for s in (1,-1): # سوراخ‌ها: شش‌ضلعی تیره کمی بیرون‌تر
        for k in range(holes):
            for q,(rr,of) in enumerate(((r0+(r1-r0)*.3,0),(r0+(r1-r0)*.7,.5))):
                t=(k+of)/holes*2*np.pi; cy,cz=c[1]+rr*np.cos(t),c[2]+rr*np.sin(t); b=np.arange(6)/6*2*np.pi; P=np.c_[np.full(6,x+s*(th/2+.0006)),cy+.0042*np.cos(b),cz+.0042*np.sin(b)]; I=[[0,i,i+1] if s>0 else [0,i+1,i] for i in range(1,5)]; o.add(P,np.tile([s,0,0],(6,1)).astype(float),HX('#1a1b1d'),(.9,0,0,1),None,I)
def tyreUV(P,N,I,c,reps): # دور لاستیک و پهنای مقطع
    ang=np.arctan2(P[:,2]-c[2],P[:,1]-c[1])/(2*np.pi); rad=np.c_[P[:,1]-c[1],P[:,2]-c[2]]; rad/=np.linalg.norm(rad,axis=1)[:,None]; nr=(N[:,1:]*rad).sum(1); ph=np.degrees(np.arctan2(N[:,0],nr)); v=np.clip(.5-ph/220,0.004,.996)
    key={};VP=[];VN=[];VU=[];J=[]
    for t in I:
        a0=ang[t[0]]; q=[]
        for i in t:
            w=int(round(a0-ang[i])); k=(i,w)
            if k not in key: key[k]=len(VP); VP.append(P[i]);VN.append(N[i]);VU.append(((ang[i]+w)*reps,v[i]))
            q.append(key[k])
        J.append(q)
    return np.array(VP),np.array(VN),np.array(VU),np.array(J)
def smoothN(P,I): # نرمال نرم از روی مثلث‌ها
    k=np.round(P/2e-4).astype(np.int64); _,w=np.unique(k,axis=0,return_inverse=True); w=w.reshape(-1); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros((w.max()+1,3)); [np.add.at(n,w[I[:,j]],f) for j in range(3)]; n/=np.linalg.norm(n,axis=1)[:,None]+1e-12; return n[w]
def tyreTex(name='021 RACING',size='200/55 ZR17',tone=150,hh=1.):
    S=2; W,H=512*S,256*S; im=Image.new('RGB',(W,H),(44,44,47)); d=ImageDraw.Draw(im); f=lambda k,s: ImageFont.truetype(liv.FT[k],s*S)
    r=np.random.default_rng(5); a=np.array(im,np.int16)+r.normal(0,3.2,(H,W,1)).astype(np.int16); im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im)
    y=lambda v:int(v*H)
    d.rectangle((0,y(.455),W,y(.545)),fill=(52,52,54)) # وسط آج ساییده‌تر
    for i in range(3): # شیارهای آج مثل لاستیک اسپرت
        x=i*W/3
        for s in (-1,1):
            P=[(x+10*S,y(.5+s*.035)),(x+70*S,y(.5+s*.1)),(x+118*S,y(.5+s*.215)),(x+126*S,y(.5+s*.27))]
            for ox in (0,W,-W): d.line([(p[0]+ox,p[1]) for p in P],fill=(17,17,18),width=9*S,joint='curve')
            Q=[(x+96*S,y(.5+s*.055)),(x+146*S,y(.5+s*.13)),(x+168*S,y(.5+s*.235))]
            for ox in (0,W,-W): d.line([(p[0]+ox,p[1]) for p in Q],fill=(17,17,18),width=6*S,joint='curve')
    for v in (.175,.19,.81,.825): d.line((0,y(v),W,y(v)),fill=(30,30,32),width=2*S)
    for s in (0,1): # نوشته‌ی دیواره، هر طرف رو به بیرون
        t=Image.new('RGBA',(W,y(.13)),(0,0,0,0)); q=ImageDraw.Draw(t); q.text((W*.27,t.height*.52),name,font=f('kanit',int(27*hh)),fill=(tone,tone,tone+2),anchor='mm'); q.text((W*.75,t.height*.52),size,font=f('barlow',int(22*hh)),fill=(int(tone*.7),)*3,anchor='mm')
        if s: t=t.rotate(180)
        im.paste(t,(0,y(.025) if s else y(.845)),t)
    return im.resize((512,256),Image.LANCZOS)
AX=np.array([0,.905,-.425]); AX/=np.linalg.norm(AX)
def rotA(a): # چرخش دور محور فرمان
    x,y,z=AX; c,s=np.cos(a),np.sin(a); C=1-c; return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def straighten(nodes,L,a,stx=0): # فرمانی که کج مدل شده صاف می‌شود؛ لاستیک و گلگیر جلو از بدنه به جای خودشان می‌روند (همان قاعده‌ی قدیمی بازی)
    S=np.array(nodes['steer']['w']); H=np.array(nodes['wheel_fl']['w']); R=rotA(a); Q=[]
    for p in L:
        if p.own=='body' and p.mat!='glassy':
            c=comps(p,byMat=False); q=(p.P-H)@R.T; r=np.hypot(q[:,1],q[:,2]); go=np.empty(len(p.I),object); go[:]='body'
            for j in range(c.max()+1):
                k=c==j; v=np.unique(p.I[k]); 
                if r[v].max()<.56 and np.abs(q[v,0]).max()<.2: go[k]='wheel_fl' if r[v].max()<.39 and q[v,1].min()<-.26 and np.abs(q[v,0]).max()<.1 else 'steer'
                elif p.P[v,1].min()>1.05 or np.abs(p.P[v,0]).min()>.17 and p.P[v,2].min()>.3: go[k]='steer' # آینه و راهنمای چپ که به بدنه مانده بودند
            for own in('body','steer','wheel_fl'):
                k=go==own
                if not k.any(): continue
                v,inv=np.unique(p.I[k],return_inverse=True); n=Prim(); n.own=own; n.mat=p.mat; n.P=p.P[v]; n.N=p.N[v]; n.C=None if p.C is None else p.C[v]; n.M=None if p.M is None else p.M[v]; n.U=None if p.U is None else p.U[v]; n.I=inv.reshape(-1,3); Q.append(n)
        else: Q.append(p)
    for p in Q:
        if p.own in('steer','wheel_fl'): p.P=S+(p.P-S)@R.T+[stx,0,0]; p.N=p.N@R.T
    H=S+R@(H-S)+[stx,0,0]; S=S+[stx,0,0]; nodes['steer']['w']=S.tolist(); nodes['steer']['t']=S.tolist(); nodes['wheel_fl']['w']=H.tolist(); nodes['wheel_fl']['t']=(H-S).tolist(); return Q
def run(id,cfg):
    nodes,L=load(id); L=straighten(nodes,L,*cfg['st']) if 'st' in cfg else L; m,own=merged(L); F=[];n=0; cid=np.full(len(m.faces),-1); names=[]
    for i,p in enumerate(L):
        if p.mat=='glassy': continue
        c=comps(p); k=np.where(own[:,0]==i)[0]; cid[k]=c[own[k,1]]+n; names+=[i]*(c.max()+1); n+=c.max()+1
    T=m.triangles; hub={w:np.array(nodes[w]['w']) for w in ('wheel_fl','wheel_rl')}; wheelc=dict(cfg.get('hub',{}))
    # مرکز واقعی چرخ از روی لاستیک
    for w in hub:
        if w in wheelc: hub[w]=np.array(wheelc[w]); continue
        i=[j for j,p in enumerate(L) if p.own==w]; P=np.concatenate([L[j].P for j in i]); hub[w]=np.array([0,(P[:,1].min()+P[:,1].max())/2,(P[:,2].min()+P[:,2].max())/2])
    vis=np.zeros(len(m.faces),bool)
    for v in 'LR': t,_=view(m,v,520); u,c=np.unique(t[t>=0],return_counts=True); vis[u[c>=1]]=1
    box=cfg['box']; outs={}; O=lambda own,kind: outs.setdefault((own,kind),Out(own,kind)); W,H=liv.W0,liv.H0
    full=m; wheelM={w:trimesh.Trimesh(np.concatenate([L[j].P for j in range(len(L)) if L[j].own==w]),np.concatenate([L[j].I+sum(len(L[q].P) for q in range(j) if L[q].own==w) for j in range(len(L)) if L[j].own==w]),process=False) for w in hub}
    stat={}; fn=D+f'ao_{id}.npz'; import os
    if os.path.exists(fn): z=np.load(fn); AO=[z['a%d'%i] for i in range(len(L))]
    else:
        AO=[np.ones(len(p.P)) if p.mat=='glassy' else ao(p.P,p.N,wheelM[p.own] if p.own.startswith('wheel') else full) for p in L]; np.savez(fn,**{'a%d'%i:a for i,a in enumerate(AO)})
    for j in range(n):
        k=np.where(cid==j)[0]; i=names[j]; p=L[i]; I=p.I[own[k,1]]; vid,inv=np.unique(I,return_inverse=True); inv=inv.reshape(-1,3); P=p.P[vid]; N=p.N[vid]; own1=p.own; cen=(P.min(0)+P.max(0))/2; ext=P.max(0)-P.min(0)
        key='uv' if p.C is None else ','.join(str(int(x*255)) for x in srgb(p.C[vid[0]]))+' %.2f %.2f'%(p.M[vid[0],0],p.M[vid[0],1]); area=float(m.area_faces[k].sum())
        inf=dict(id=j,own=own1,key=key,cen=cen,ext=ext,area=area,min=P.min(0),max=P.max(0),n=len(k),C=None if p.C is None else p.C[vid],M=None if p.M is None else p.M[vid],P=P,U=None if p.U is None else p.U[vid],hub=hub)
        q=cfg['rule'](inf)
        if q is None: continue
        if 'own' in q: own1=q['own']
        wh=own1.startswith('wheel'); a=AO[i][vid]; lo=cfg.get('ao',.3); A=(lo+(1-lo)*np.clip(a*1.12,0,1)**1.15)[:,None]; kind=q.get('kind','solid')
        if kind=='paint':
            s=1 if cen[0]>0 else -1; tn=m.face_normals[k]; ce=T[k].mean(1); side=np.where(np.abs(ce[:,0])<.012,np.where(tn[:,0]>=0,1,-1),np.where(ce[:,0]>0,1,-1)) if ext[0]>.12 and abs(cen[0])<.06 else np.full(len(k),s); vv=np.ones(len(k),bool) if q.get('vis')==2 else vis[k]&q.get('vis',True); key2={};VI=[];VU=[];J=[]
            for t,sd,w in zip(inv,side,vv):
                r=[]
                for i0 in t:
                    kk=(i0,sd,w)
                    if kk not in key2:
                        key2[kk]=len(VI); VI.append(i0); y,z=P[i0,1],P[i0,2]; u=(box[1]-z)/(box[1]-box[0]) if sd>0 else (z-box[0])/(box[1]-box[0]); v=(box[3]-y)/(box[3]-box[2]); u=min(max(u,.002),.998); v=min(max(v,.004),.996)
                        VU.append((u*W/1024,(v*H+(0 if sd>0 else H))/1024) if w else ((u*liv.CW+(0 if sd>0 else liv.CW+4))/1024,(862+v*liv.CH0)/1024))
                    r.append(key2[kk])
                J.append(r)
            VI=np.array(VI); O(own1,'paint').add(P[VI],N[VI],A[VI]*q.get('mul',1),(q.get('r',.25),0,1,1),np.array(VU),J)
        elif kind=='tyre':
            VP,VN,VU,J=tyreUV(P,N,inv,hub[own1],q.get('reps',6)); O(own1,'tyre').add(VP,VN,np.full((len(VP),3),1.)*np.clip(ao(VP,VN,wheelM[own1])*1.2,.55,1)[:,None],(.86,0,0,1),VU,J)
        elif kind in('dash','plate'): # رو به بالا/عقب: مستطیل اطلس روی صفحه
            X,Y,w_,h_=(liv.DASH if kind=='dash' else liv.PLT); sb=q.get('sub'); X,w_=(X+w_*sb[0],w_*sb[1]) if sb else (X,w_); x0,x1=P[:,0].min(),P[:,0].max(); y0,y1=P[:,1].min(),P[:,1].max(); U=np.c_[(X+1+(w_-2)*np.clip((x1-P[:,0])/(x1-x0),0,1))/1024,(Y+1+(h_-2)*np.clip(1-(P[:,1]-y0)/max(1e-5,y1-y0),0,1))/1024]
            if q.get('front'): U[:,0]=(2*X+w_)/1024-U[:,0]
            bk=m.face_normals[k][:,2]>.2 if q.get('front') else m.face_normals[k][:,2]<-.35; X2,Y2,w2,h2=liv.SPOT; O(own1,'paint').add(P,N,(1,1,1),(.2,0,1,1),U,inv[bk]) if bk.any() else 0; O(own1,'solid').add(P,N,HX('#141517'),(.6,0,0,1),None,inv[~bk]) if (~bk).any() else 0
        elif kind=='tx': O(own1,'tx').add(P,N,A,(.5,0,0,1),inf['U'],inv)
        else:
            col=np.array(q['c'](P) if callable(q['c']) else q['c']); al=q.get('a',1); O(own1,'glassy' if al<1 else 'solid').add(P,N,np.broadcast_to(col,(len(P),3))*(A if al==1 else 1),(q['r'],q['m'],q.get('p',0),al),None,inv)
        stat[kind]=stat.get(kind,0)+len(k)
    for p in L:
        if p.mat=='glassy': O(p.own,'glassy').add(p.P,p.N,np.array(HX('#2a3036')) if cfg.get('smoke',1) else p.C,(.06,.15,0,.42),None,p.I)
    gear(O,nodes,id,HX)
    if 'extra' in cfg: cfg['extra'](O,hub,dict(ring=ring,disc=disc,HX=HX))
    json.dump(dict(id=id,nodes=nodes,tx=cfg.get('tx'),prims=[o.js() for o in outs.values()]),open(D+f'out_{id}.json','w')); print(id,'hub',{k:v.round(3).tolist() for k,v in hub.items()},stat,'prims',[(o.own,o.kind,sum(len(q) for q in o.I),o.n) for o in outs.values()])
