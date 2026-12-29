# حرکت ضبط‌شده (CMU، BVH) روی اسکلت شخصیت‌های بازی. فقط numpy
import numpy as np,struct,json,re,sys,os
RB='/tmp/claude-0/s/006054024486/scratchpad/rb/cmu/data/'; GAME='/home/user/sepahrad/game/'
def eul(a,ax):
    a=np.radians(a); c,s=np.cos(a),np.sin(a); m=np.zeros(a.shape+(3,3)); m[...,0,0]=m[...,1,1]=m[...,2,2]=1; i,j={'X':(1,2),'Y':(2,0),'Z':(0,1)}[ax]; m[...,i,i]=c; m[...,j,j]=c; m[...,i,j]=-s; m[...,j,i]=s; return m
class Bvh:
    def __init__(s,name,bl=2.0):
        t=open(f"{RB}{int(name.split('_')[0]):03d}/{name}.bvh").read(); h,m=t.split('MOTION'); s.J=[];s.P=[];s.O=[];s.C=[];st=[]; k=None
        for l in h.split('\n'):
            w=l.split()
            if not w: continue
            if w[0] in('ROOT','JOINT'): s.J.append(w[1]); s.P.append(st[-1] if st else -1); k=len(s.J)-1
            elif w[0]=='End': s.J.append(s.J[st[-1]]+'_end'); s.P.append(st[-1]); s.C.append([]) ; k=len(s.J)-1
            elif w[0]=='OFFSET': s.O.append([float(x) for x in w[1:]])
            elif w[0]=='CHANNELS': s.C.append(w[2:])
            elif w[0]=='{': st.append(k)
            elif w[0]=='}': st.pop()
        L=m.strip().split('\n'); D=np.array([[float(x) for x in l.split()] for l in L[2:] if l.strip()]); D=D[1:] # فریم اول حالت تی است
        F=len(D); s.F=F; o=0; s.O=np.array(s.O); n=len(s.J); R=np.zeros((n,F,3,3)); X=np.zeros((n,F,3)); s.i={j:i for i,j in enumerate(s.J)}
        for i in range(n):
            r=np.broadcast_to(np.eye(3),(F,3,3)).copy(); tr=np.broadcast_to(s.O[i],(F,3)).copy()
            for c in s.C[i]:
                v=D[:,o]; o+=1
                if c.endswith('position'): tr[:, 'XYZ'.index(c[0])]=v if s.P[i]<0 else tr[:, 'XYZ'.index(c[0])]+v
                else: r=r@eul(v,c[0])
            p=s.P[i]
            if p<0: R[i]=r; X[i]=tr
            else: R[i]=R[p]@r; X[i]=X[p]+(R[p]@tr[...,None])[...,0]
        s.R=R; s.X=X
def gauss(A,sg):
    if sg<=0: return A
    r=int(sg*3+1); k=np.exp(-.5*(np.arange(-r,r+1)/sg)**2); k/=k.sum(); P=np.concatenate([np.repeat(A[:1],r,0),A,np.repeat(A[-1:],r,0)]); return sum(k[i]*P[i:i+len(A)] for i in range(2*r+1))
def orth(M):
    U,_,V=np.linalg.svd(M); d=np.linalg.det(U@V); U[...,:,2]*=d[...,None]; return U@V
def m2q(M):
    M=np.asarray(M); t=np.trace(M,axis1=-2,axis2=-1); q=np.zeros(M.shape[:-2]+(4,))
    for i in np.ndindex(M.shape[:-2]):
        m=M[i]; T=t[i]
        if T>0: s=np.sqrt(T+1)*2; q[i]=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
        else:
            a=int(np.argmax(np.diag(m))); b,c=(a+1)%3,(a+2)%3; s=np.sqrt(1+m[a,a]-m[b,b]-m[c,c])*2; v=[0,0,0,0]; v[a]=s/4; v[b]=(m[a,b]+m[b,a])/s; v[c]=(m[a,c]+m[c,a])/s; v[3]=(m[c,b]-m[b,c])/s; q[i]=v
    return q
def rot(a,b): # کوچک‌ترین چرخش از a به b
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def ax(v,a): v=v/np.linalg.norm(v); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
class Body:
    def __init__(s,f='m20'):
        b=open(GAME+f'assets/models/skins/{f}.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); N=j['nodes']; par={c:i for i,k in enumerate(N) for c in k.get('children',[])}
        def Rq(q): x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        def M(k): m=np.eye(4); m[:3,:3]=Rq(k.get('rotation',[0,0,0,1]))*np.array(k.get('scale',[1,1,1])); m[:3,3]=k.get('translation',[0,0,0]); return m
        def W(i): m=M(N[i]); p=par.get(i); return m if p is None else W(p)@m
        s.name=[k.get('name','') for k in N]; s.id={k:i for i,k in enumerate(s.name)}; s.par={k:(s.name[par[i]] if i in par else None) for k,i in s.id.items()}; s.R={};s.X={};s.T={}
        for k,i in s.id.items(): w=W(i); s.R[k]=w[:3,:3]/np.linalg.norm(w[:3,0]); s.X[k]=w[:3,3]; s.T[k]=np.array(N[i].get('translation',[0,0,0]))
        s.sc=np.linalg.norm(W(s.id['Bip01'])[:3,0]); s.root=W(s.id['Bip01'])
MAP={'Pelvis':'Hips','Spine':'LowerBack','Spine1':'Spine','Spine2':'Spine1','Neck':'Neck','Head':'Head'}
for a,b in (('L','Left'),('R','Right')): MAP.update({f'{a} Clavicle':f'{b}Shoulder',f'{a} UpperArm':f'{b}Arm',f'{a} Forearm':f'{b}ForeArm',f'{a} Hand':f'{b}Hand',f'{a} Thigh':f'{b}UpLeg',f'{a} Calf':f'{b}Leg',f'{a} Foot':f'{b}Foot',f'{a} Toe0':f'{b}ToeBase'})
ALN={'UpperArm':'ForeArm','Forearm':'Hand','Thigh':'Leg','Calf':'Foot'}
BD={}
def clip(name,t0=0,t1=None,g='m',fps=30,sg=1.6,mir=0,yaw0=None,flip=0):
    """خروجی: dict با q محلی هر استخوان (F,4)، pel جای لگن در متر (فضای بدن: x چپ، z جلو)، yaw"""
    B=BD.get(name) or BD.setdefault(name,Bvh(name)); body=BD.get('_'+g) or BD.setdefault('_'+g,Body({'m':'m20','f':'f01'}[g])); f0=int(t0*120); f1=int(t1*120) if t1 else B.F-1; f1=min(f1,B.F-1); fr=np.linspace(f0,f1,max(2,int(round((f1-f0)/120*fps))+1)); ix=np.round(fr).astype(int)
    lt=B.O[B.i['LeftLeg']]; k=(body.X['Bip01 L Thigh'][1]-body.X['Bip01 L Foot'][1])/(np.linalg.norm(B.O[B.i['LeftLeg']])+np.linalg.norm(B.O[B.i['LeftFoot']])); lo=max(0,f0-12); hi=min(B.F,f1+13)
    G={}
    for bn,sj in MAP.items():
        R=orth(gauss(B.R[B.i[sj]][lo:hi],sg))[ix-lo]; tn='Bip01 '+bn; Rt=body.R[tn]; A=np.eye(3); w=bn.split()[-1]
        if w in ALN:
            side='Left' if bn[0]=='L' else 'Right'; A=rot(Rt[:,0],B.O[B.i[side+ALN[w]]])
        G[tn]=R@A@Rt
    # دست: راستای ساعد در حالت تی، بعد چرخش خودش
    for a,b in (('L','Left'),('R','Right')): R=orth(gauss(B.R[B.i[b+'Hand']][lo:hi],sg))[ix-lo]; Rt=body.R[f'Bip01 {a} Hand']; d=B.O[B.i[b+'Hand']]; G[f'Bip01 {a} Hand']=R@rot(Rt[:,0],d)@Rt
    # نوک پا: در مدل ما نوک پا رو به جلو؛ مچ پا رو به پایین
    X=gauss(B.X[B.i['Hips']][lo:hi],sg)[ix-lo]*k; hipoff=(B.X[B.i['LeftUpLeg']]+B.X[B.i['RightUpLeg']])[lo:hi]/2; HP=gauss(hipoff,sg)[ix-lo]*k
    # جهت بدن در فریم اول رو به z+
    a=B.X[B.i['LeftUpLeg']]-B.X[B.i['RightUpLeg']]; a=gauss(a[lo:hi],6)[ix-lo]; yw=np.unwrap(np.arctan2(-a[:,2],a[:,0])); y0=yw[0] if yaw0 is None else yaw0; Y=eul(np.degrees(-y0),'Y')
    for n in G: G[n]=Y@G[n]
    HP=(Y@(HP-HP[0]*[1,0,1])[...,None])[...,0]; yw=yw-y0
    if mir: # آینه: چپ و راست عوض
        S=np.diag([-1,1,1]); N={}
        for n,m in G.items():
            t=n.replace('Bip01 L ','Bip01 # ').replace('Bip01 R ','Bip01 L ').replace('Bip01 # ','Bip01 R '); d=m@body.R[n].T; N[t]=S@d@S@body.R[t]
        G=N; HP=HP*[-1,1,1]; yw=-yw
    # لگن ما وسط ران‌هاست (y=.895)؛ کمی پایین‌تر از نقطه‌ی هیپ
    hip0=(body.X['Bip01 L Thigh']+body.X['Bip01 R Thigh'])/2; off=body.X['Bip01 Pelvis']-hip0; pel=HP+(G['Bip01 Pelvis']@(body.R['Bip01 Pelvis'].T@off)[...,None])[...,0]
    return dict(G=G,pel=pel,yaw=yw,body=body,n=len(ix)-1,k=k,mir=mir)
def fk(c): # جای پاها و دست‌ها برای بررسی
    b=c['body']; F=c['n']+1; P={'Bip01 Pelvis':c['pel']}
    def pos(n):
        if n in P: return P[n]
        p=b.par[n]; pp=pos(p); W=c['G'][p] if p in c['G'] else None; P[n]=pp+(W@(b.T[n]*b.sc)[:,None])[...,0]; return P[n]
    for n in c['G']: pos(n)
    return P
def ground(c,lift=None): # کف پا روی زمین: پایین‌ترین نوک پا در کل کلیپ صفر شود
    P=fk(c); b=c['body']; low=min(np.percentile(P['Bip01 L Toe0'][:,1],3),np.percentile(P['Bip01 R Toe0'][:,1],3)) if lift is None else lift; c['pel']=c['pel']+np.array([0,b.X['Bip01 L Toe0'][1]-low,0]); return c
def local(c):
    b=c['body']; Q={}; G=c['G']
    for n in G:
        p=b.par[n]; W=G[p] if p in G else np.broadcast_to(b.R[p],G[n].shape); q=m2q(np.swapaxes(W,-1,-2)@G[n])
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]=-q[i]
        Q[n]=q
    # لگن در فضای گره‌ی Bip01
    M=np.linalg.inv(b.root); T=(M[:3,:3]@c['pel'][...,None])[...,0]+M[:3,3]; return Q,T
def pack(C,out,extra=None): # C: {نام: (clip, info)}
    names=[]; H={}; B=[]; off=0
    def put(a):
        nonlocal off; v=np.round(np.clip(a,-1,1)*32767).astype('<i2').ravel(); B.append(v.tobytes()); o=off; off+=len(v); return o
    for n,(c,inf) in C.items():
        Q,T=local(c); N=c['n']; st=inf.get('st',2); F=list(range(0,N,st))+[N]; q=[]
        for k,v in Q.items():
            w=v[F]; still=np.all(np.abs(w-w[0])<2e-3)
            if still: w=w[:1]
            if k not in names: names.append(k)
            q.append([names.index(k),put(w),len(w)])
        t=T[F]; S=float(np.abs(t).max()); H[n]={**{k:v for k,v in inf.items() if k!='st'},'n':N,'f':F,'q':q,'t':[put(t/S),S]}
    h=json.dumps({'names':names,'C':H,**(extra or {})},separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); open(out,'wb').write(struct.pack('<I',len(h))+h+b''.join(B)); return os.path.getsize(out)
if __name__=='__main__':
    # پیش‌نمایش: python mo.py out.bin name[:t0-t1][:m] …
    C={}
    for a in sys.argv[2:]:
        p=a.split(':'); t=[float(x) for x in p[1].split('-')] if len(p)>1 and p[1] else [0,None]; c=ground(clip(p[0],t[0],t[1],mir=int(len(p)>2 and 'm' in p[2]))); C[a]=(c,{})
    print(pack(C,sys.argv[1]),{k:c[0]['n'] for k,c in C.items()})
