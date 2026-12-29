from build2 import *; import zlib
LET={568,346,331,558,562,336,555,324,577,573,576,592,275,587,270,597,280,594,277,595,276,593,278,588}
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.18: np.array(HX(hx))*(1+(h-.5)*2*a); own=q['own']
    if own.startswith('wheel'):
        H=q['hub'][own]; rad=np.hypot(c[1]-H[1],c[2]-H[2])
        if i in(2,160): return dict(kind='tyre',reps=5 if i==2 else 6)
        if k.startswith('254') and q['area']>.01: return dict(c=HX('#1a1b1e'),r=.34,m=.6)
        if k.startswith('231'): return dict(c=HX('#c2c5c9'),r=.3,m=.92)
        if k.startswith('93,94'): return dict(c=HX('#8a8b8d'),r=.38,m=.85,own='body') if rad>.03 else dict(c=HX('#7b7d80'),r=.4,m=.8)
        return dict(c=J('#232427'),r=.45,m=.6)
    if i in LET or k.startswith('231') and k.endswith('0.12 0.49'): return dict(kind='paint',vis=2)
    if k.startswith('254') and k.endswith('0.26 0.08'): return dict(kind='paint',**({'vis':2} if q['area']<.004 and own=='body' else {}))
    if i==428: return dict(kind='dash')
    if i==357: return dict(c=HX('#23282d'),r=.05,m=.1,a=.42)
    if i==315: return dict(c=HX('#c9d4dc'),r=.04,m=.1,a=.3)
    if k.endswith('1.00 1.00'): # چراغ‌ها، آینه، شیشه
        if c[2]<-.6: return dict(c=HX('#c01212'),r=.12,m=0)
        if abs(c[0])>.28: return dict(c=HX('#dfe4e8'),r=.05,m=1.)
        return dict(c=HX('#eef4f8'),r=.08,m=.45)
    if k.endswith('1.00 0.20'): return dict(c=HX('#d8d2bd'),r=.4,m=0)
    if k.startswith('75,74'): return dict(c=J('#4b4c4b',.08),r=.5,m=.62) if i!=561 else dict(c=HX('#777875'),r=.36,m=.82)
    if k.startswith('107'): return dict(c=J('#8b7a68',.12),r=.3,m=.92)
    if i==342: return dict(c=HX('#1a1a1c'),r=.72,m=0)
    if i in(309,335): return dict(c=HX('#2b2d30'),r=.65,m=.3)
    if i in(286,): return dict(c=HX('#1b1c1f'),r=.3,m=.55)
    if i in(351,486): return dict(c=HX('#232428'),r=.34,m=.6)
    if i in(394,399,384): return dict(c=HX('#3a3b3d'),r=.3,m=.85)
    if i in(310,475,406,376,383,456,293,429,317,418): return dict(c=HX('#19191b'),r=.6,m=.05)
    if k.startswith('166') and c[0]<-.13 and .32<c[1]<.43 and -.32<c[2]<-.2: return dict(c=HX('#35373a'),r=.45,m=.7) # سر اگزوز کارخانه
    if k.startswith('166'): return dict(c=HX('#b98a35'),r=.22,m=.95) if i in(93,123) else dict(c=J('#a6a9ac'),r=.33,m=.88)
    if k.startswith('154'): return dict(c=J('#8f9295'),r=.32,m=.9)
    if k.startswith('231'): return dict(c=J('#c6c9cc',.05),r=.25,m=.95)
    if k.startswith('93,94'): return dict(c=J('#6f7174'),r=.4,m=.8) if i!=422 else dict(c=HX('#c79a1c'),r=.35,m=.1)
    if k.startswith('195') or k.startswith('221'): return dict(c=HX('#c81818'),r=.3,m=0)
    if ' 0.38 ' in k: return dict(c=J('#1c1d1f',.12),r=.5,m=.2)
    if ' 0.20 ' in k: return dict(c=J('#17181a',.1),r=.35,m=.3)
    return dict(c=q['C'],r=.5,m=.1)
def extra(O,hub,H):
    for w,hw,r in(('wheel_fl',.0,0),('wheel_rl',.0,0)):
        for s in(1,-1): P,N,I=H['ring'](hub[w],RIM[w][1]-.012,RIM[w][1]-.006,s*(RIM[w][0]+.0012),s,56); O(w,'solid').add(P,N,HX('#2a6be0'),(.3,0,0,1),None,I)
    # دو عدسی گرد پشت شیشه‌ی چراغ
    for x in(.085,-.085):
        n=20; a=np.arange(n)/n*2*np.pi; P=np.r_[[[x,.80,.757]],np.c_[x+.026*np.cos(a),.80+.026*np.sin(a),np.full(n,.750)]]; O('body','solid').add(P,np.r_[[[0,0,1.]],np.c_[.4*np.cos(a),.4*np.sin(a),np.full(n,.9)]],HX('#f4f9fc'),(.05,.2,0,1),None,[[0,1+i,1+(i+1)%n] for i in range(n)])
def rimOf(id): # بیرونی‌ترین لبه‌ی رینگ: [نصف پهنا، شعاع]
    nodes,L=load(id); R={}
    for w in('wheel_fl','wheel_rl'):
        P=np.concatenate([p.P for p in L if p.own==w]); c=[(P[:,1].min()+P[:,1].max())/2,(P[:,2].min()+P[:,2].max())/2]; T=(P[:,1].max()-P[:,1].min())/2; Q=np.concatenate([p.P[p.M[:,0]<.5] for p in L if p.own==w and p.M is not None]); r=np.hypot(Q[:,1]-c[0],Q[:,2]-c[1]); k=(r<T*.86)&(r>T*.68); x=np.abs(Q[k,0]).max(); q=k&(np.abs(Q[:,0])>x-.006); R[w]=(x,np.percentile(r[q],90)); print(w,'T',round(T,3),'rim',R[w])
    return R
RIM=dict(wheel_fl=(.0507,.2275),wheel_rl=(.0806,.2335))
CFG=dict(box=(-1.02,1.0,.14,1.1),rule=rule,extra=extra,ao=.27)
