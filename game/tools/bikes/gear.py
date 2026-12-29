# هندل و جک بغل: گره‌های جدا که در بازی واقعاً می‌چرخند
import numpy as np
def pipe(pts,r,n=10,cap=True):
    P=np.array(pts,float); r=np.broadcast_to(r,(len(P),)).astype(float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; a=np.array([1.,0,0]) if abs(T[0][0])<.9 else np.array([0,1.,0]); u=np.cross(T[0],a); u/=np.linalg.norm(u); V=[];N=[];I=[]; k=np.linspace(0,2*np.pi,n,endpoint=False)
    for i in range(len(P)):
        u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); w=np.cross(T[i],u); d=np.cos(k)[:,None]*u+np.sin(k)[:,None]*w; V.append(P[i]+d*r[i]); N.append(d)
    for i in range(len(P)-1):
        for j in range(n): q=(j+1)%n; a,b,c,d=i*n+j,i*n+q,(i+1)*n+j,(i+1)*n+q; I+=[[a,b,d],[a,d,c]]
    V=np.concatenate(V);N=np.concatenate(N)
    if cap:
        for i,s in((0,-1),(len(P)-1,1)):
            m=len(V); V=np.r_[V,V[i*n:i*n+n],[P[i]]]; N=np.r_[N,np.tile(T[i]*s,(n+1,1))]
            for j in range(n): q=(j+1)%n; I.append([m+n,m+j,m+q] if s>0 else [m+n,m+q,m+j])
    return V,N,np.array(I)
def smoothen(pts,k=5): # منحنی نرم از نقطه‌ها
    P=np.array(pts,float); Q=np.r_[[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]; o=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,k,endpoint=False): a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    return np.array(o+[P[-1]])
LEAN=np.tan(.16)
KICK=dict(honda200=((-.136,.33,-.10),.195,'road'),crf450=((-.104,.46,-.175),.21,'mx'),crf250=((-.104,.46,-.175),.21,'mx'),yz450=((-.082,.43,-.02),.21,'mx'),yz250=((-.082,.43,-.02),.21,'mx'))
STAND=dict(honda200=(.085,.27,-.05),crf450=(.078,.36,-.06),crf250=(.078,.36,-.06),yz450=(.084,.33,-.03),yz250=(.084,.33,-.03),ninja=(.105,.27,-.27),gsx750=(.10,.28,-.24),bking=(.12,.28,-.22),cb1300=(.098,.27,-.06),klick200=(.12,.2,-.16))
def gear(O,nodes,id,HX):
    add=lambda own,g,c,m: O(own,'solid').add(g[0]+np.array(nodes[own]['w']),g[1],HX(c),(*m,0,1),None,g[2])
    if id in KICK:
        P,r,st=KICK[id]; nodes['kicker']=dict(t=list(P),w=list(P)); s=-1; road=st=='road'
        add('kicker',pipe([(.012,0,0),(-.03,0,0)],.0175 if road else .0165,16),'#8f9396' if not road else '#c9ccd0',(.3,.9))
        arm=smoothen([(-.02,0,0),(-.03,.035,-.002),(-.044,.10,-.010),(-.05,r*.78,-.02),(-.05,r,-.028)]); add('kicker',pipe(arm,np.linspace(.0105,.0078,len(arm)),12),'#d2d5d8' if road else '#a9adb0',(.16,1.) if road else (.34,.9))
        add('kicker',pipe([(-.045,r,-.028),(-.062,r+.002,-.028)],.0095,12),'#c4c7ca',(.25,.95))
        if road:
            L=[(-.058-.0125*k,r+.002,-.028) for k in range(7)]; R=[.0118,.0138,.0122,.0138,.0122,.0138,.0112]; add('kicker',pipe(L,R,14),'#141517',(.85,0))
        else:
            add('kicker',pipe([(-.058,r+.002,-.028),(-.118,r+.004,-.028)],.0082,12),'#b9bdc0',(.35,.9))
            for k in range(5): add('kicker',pipe([(-.066-.0115*k,r+.004,-.028),(-.0705-.0115*k,r+.004,-.028)],.0112,10),'#83878a',(.45,.85))
    if id in STAND:
        P=np.array(STAND[id]); T=np.array([P[0]+.155,(P[0]+.155)*LEAN,P[2]+.05])-P; nodes['kstand']=dict(t=P.tolist(),w=P.tolist()); d=T/np.linalg.norm(T); c='#1c1d1f' if id not in('honda200','cb1300') else '#c6c9cc'; m=(.4,.6) if c=='#1c1d1f' else (.18,.98)
        add('kstand',pipe([(-.012,0,0),(.016,0,0)],.0125,14),'#3a3c3f',(.4,.8)); add('kstand',pipe(smoothen([(0,0,0),T*.35+[.006,0,0],T*.99]),.0088,10),c,m); f=T+[0,.004,0]; w=np.array([np.cos(.16),np.sin(.16),0]); add('kstand',pipe([f-w*.012,f+w*.03],.0135,12),'#26282a',(.5,.7)); add('kstand',pipe([T*.72,T*.72+[.034,.004,0]],.0048,8),'#26282a',(.5,.7))
