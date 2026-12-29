# کلیپ‌های Rocketbox از npz: همان ساختار mo.clip
from mo import *
C3=np.array([[1,0,0],[0,0,1],[0,-1,0]],float); _R={}
def rb(name,g='m',t0=0,t1=None,sg=0,mir=0,y0=None,keepyaw=1):
    z=np.load(f'/tmp/claude-0/s/006054024486/scratchpad/mo/rb/{g}_{name}.npz'); rest=_R.get(g) or _R.setdefault(g,np.load(f'/tmp/claude-0/s/006054024486/scratchpad/mo/rb/{g}_REST.npz')); body=BD.get('_'+g) or BD.setdefault('_'+g,Body({'m':'m20','f':'f01'}[g]))
    nm=[str(x) for x in z['names']]; rn={str(x):i for i,x in enumerate(rest['names'])}; R=z['R'].astype(float); X=z['X'].astype(float); F=len(R); f0=int(t0*30); f1=F-1 if t1 is None else min(F-1,int(round(t1*30))); G={}
    if sg: R=orth(gauss(R,sg)); X=gauss(X,sg)
    for i,n in enumerate(nm):
        if n not in rn or n not in body.R: continue
        D=R[:,i]@rest['R'][rn[n]].T; G[n]=(C3@D@C3.T@body.R[n])[f0:f1+1]
    Xg=(C3@X[...,None])[...,0]; ip=nm.index('Bip01 Pelvis'); L=Xg[:,nm.index('Bip01 L Thigh')]-Xg[:,nm.index('Bip01 R Thigh')]; yw=np.unwrap(np.arctan2(-L[:,2],L[:,0]))[f0:f1+1]; k=body.X['Bip01 Pelvis'][1]/rest['X'][rn['Bip01 Pelvis']][2]; pel=(Xg[:,ip]*k)[f0:f1+1]; a=yw[0] if y0 is None else y0
    Y=eul(np.degrees(-a),'Y'); pel=(Y@(pel-pel[0]*[1,0,1])[...,None])[...,0]
    for n in G: G[n]=Y@G[n]
    yw=yw-a
    if mir:
        S=np.diag([-1,1,1]); N={}
        for n,m in G.items():
            t=n.replace('Bip01 L ','Bip01 # ').replace('Bip01 R ','Bip01 L ').replace('Bip01 # ','Bip01 R ')
            if t not in body.R: continue
            N[t]=S@(m@body.R[n].T)@S@body.R[t]
        G=N; pel=pel*[-1,1,1]; yw=-yw
    return dict(G=G,pel=pel,yaw=yw,body=body,n=f1-f0,k=k,mir=mir)
if __name__=='__main__':
    C={}
    for a in sys.argv[2:]:
        p=a.split(':'); t=[float(x) for x in p[1].split('-')] if len(p)>1 and p[1] else [0,None]; C[a]=(rb(p[0],t0=t[0],t1=t[1]),{})
    print(pack(C,sys.argv[1]),{k:(c[0]['n'],[round(float(v),2) for v in c[0]['pel'][-1]],round(float(np.degrees(c[0]['yaw'][-1])))) for k,c in C.items()})
