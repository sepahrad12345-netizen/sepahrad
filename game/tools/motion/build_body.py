# بسته‌ی حرکت پایه: راه رفتن، دویدن، راه افتادن (صاف و با چرخش)، ایستادن، چرخش درجا، لنگیدن
from rbc import *
KEEP=re.compile(r'Bip01 (Pelvis|Spine\d?|Neck|Head|[LR] (Clavicle|UpperArm|Forearm|Hand|Thigh|Calf|Foot|Toe0|Finger\d+))$')
GR={}
def trim(c): c['G']={n:m for n,m in c['G'].items() if KEEP.match(n)}; return c
LEG=['Bip01 L Thigh','Bip01 L Calf','Bip01 R Thigh','Bip01 R Calf','Bip01 L UpperArm','Bip01 R UpperArm']
def vec(c,yaw=True): # جهت ران و ساق در فضای بدن: برای پیدا کردن فاز
    b=c['body']; o=[]
    for n in LEG: m=c['G'][n]; d=m[...,:,0]; o.append(d)
    return np.concatenate(o,1)
def unroot(c,x,z,y): # حرکت کلی (x,z,yaw) از بدن گرفته می‌شود
    F=c['n']+1; Y=eul(np.degrees(-y),'Y'); p=c['pel']-np.stack([x,np.zeros(F),z],1); c['pel']=(Y@p[...,None])[...,0]; c['G']={n:Y@m for n,m in c['G'].items()}; return c
def loop(name,g,mir=0,pose=None):
    c=trim(rb(name,g,mir=mir)); N=c['n']; p=c['pel']; d=p[-1]-p[0]; d[1]=0; L=np.linalg.norm(d); a=np.arctan2(d[0],d[2]); Y=eul(np.degrees(-a),'Y')
    # راستای مسیر رو به جلو
    c['pel']=(Y@p[...,None])[...,0]; c['G']={n:Y@m for n,m in c['G'].items()}; t=np.arange(N+1)/N; c['pel'][:,2]-=t*L; m=c['pel'][:-1].mean(0); c['pel']-=m*[1,0,1]
    P=fk(c); s=int(np.argmax((P['Bip01 L Foot']-P['Bip01 R Foot'])[:-1,2])); I=[(k+s)%N for k in range(N+1)]; c['pel']=c['pel'][I]; c['G']={n:q[I] for n,q in c['G'].items()}; return c,dict(v=round(float(L/(N/30)),3),st=1 if N<26 else 2)
def one(name,g,ref=None,mir=0,cut0=0,kind='go'):
    c=trim(rb(name,g,mir=mir)); F=c['n']+1; y=gauss(c['yaw'],2.5)
    if kind in('go','end'): y=y*0
    p=c['pel']; x=gauss(p[:,0],3) if kind=='turngo' else p[:,0]*0; z=gauss(p[:,2],3) if kind=='turngo' else p[:,2].copy()
    if kind=='spin': x=x*0; z=z*0; c['pel'][:,[0,2]]*=.5
    if kind in('go','end'): c['pel'][:,0]-=c['pel'][0 if kind=='go' else -1,0]
    if kind=='turngo': y=y-y[0]
    x=x-x[0]; z=z-z[0]; unroot(c,x,z,y); inf=dict(x=[round(float(v),3) for v in x],z=[round(float(v),3) for v in z],y=[round(float(v),3) for v in y])
    if kind!='turngo': inf.pop('x')
    if not np.any(y): inf.pop('y')
    if ref is not None:
        V=vec(ref); M=V[:-1]; W=vec(c); D=np.linalg.norm(M[None]-W[:,None],axis=2); inf['p']=[round(int(i)/len(M),3) for i in D.argmin(1)]; inf['e']=[round(float(v),2) for v in D.min(1)]
    return c,inf
def jump(name,t0,t1,g,tw,tt,tl,ref,mir=0):
    # پرش: قوس بالا رفتن از کلیپ برداشته می‌شود؛ بازی خودش بدن را بالا می‌برد
    c=trim(ground(clip(name,t0,t1,g,mir=mir))); F=c['n']+1; z=gauss(c['pel'][:,2],2); z=z-z[0]; x=gauss(c['pel'][:,0],3); x=x-x[0]; y=np.zeros(F); P=c['pel']; a,b=int(round((tt-t0)*30)),int(round((tl-t0)*30)); k=np.arange(F); u=np.clip((k-a)/(b-a),0,1); base=np.interp(k,[a,b],[P[a,1],P[b,1]]); h=(P[a:b+1,1]-base[a:b+1]).max(); P[:,1]-=4*h*u*(1-u); unroot(c,x,z,y); inf=dict(z=[round(float(v),3) for v in z],wd=int(round((tw-t0)*30)),tk=a,ld=b,ht=round(float(h),3))
    if ref is not None: V=vec(ref); M=V[:-1]; D=np.linalg.norm(M[None]-vec(c)[:,None],axis=2); inf['p']=[round(int(i)/len(M),3) for i in D.argmin(1)]; inf['e']=[round(float(v),2) for v in D.min(1)]
    return c,inf
def limp(name,t0,t1,g,mir=0,lo=1.0,hi=2.0,bl=7,sg=1.3): # لنگیدن از ضبط CMU: بهترین دوره پیدا می‌شود، ته حلقه نرم به اولش می‌رسد
    c=trim(ground(clip(name,t0,t1,g,sg=sg,mir=mir))); F=c['n']+1; V=vec(c); dV=np.gradient(V,axis=0)*4; py=c['pel'][:,1:2]*2; W=np.concatenate([V,dV,py],1); best=(9e9,0,0)
    for a in range(0,F-int(lo*30)-bl):
        for b in range(a+int(lo*30),min(F-bl,a+int(hi*30))): e=np.linalg.norm(W[a]-W[b])+.6*np.linalg.norm(W[a+bl//2]-W[b+bl//2]); best=min(best,(e,a,b))
    e,a,b=best; N=b-a; I=np.arange(a,b+bl+1); G={n:m[I].copy() for n,m in c['G'].items()}; P=c['pel'][I].copy(); d=P[N]-P[0]; d[1]=0; L=np.linalg.norm(d); an=np.arctan2(d[0],d[2]); Y=eul(np.degrees(-an),'Y'); G={n:Y@m for n,m in G.items()}; P=(Y@P[...,None])[...,0]; t=np.arange(len(P))/N; P[:,2]-=t*L; P[:,0]-=np.linspace(0,1,1)[0]
    w=np.linspace(0,1,bl+1); w=(w*w*(3-2*w)) # فریم‌های بعد از پایان دوره روی اول حلقه قاطی می‌شوند
    for n in G: m=G[n]; m[:bl+1]=orth(m[N:N+bl+1]*(1-w)[:,None,None]+m[:bl+1]*w[:,None,None]); G[n]=np.concatenate([m[:N],m[:1]])
    P[:bl+1]=P[N:N+bl+1]*(1-w)[:,None]+P[:bl+1]*w[:,None]; P=np.concatenate([P[:N],P[:1]]); P-=P[:-1].mean(0)*[1,0,1]; c['G']=G; c['pel']=P; c['n']=N; f=fk(c); s=int(np.argmax((f['Bip01 L Foot']-f['Bip01 R Foot'])[:-1,2])); I=[(k+s)%N for k in range(N+1)]; c['pel']=c['pel'][I]; c['G']={n:q[I] for n,q in c['G'].items()}; fw=c['G']['Bip01 Pelvis']; print('   لنگ',name,'خطا',round(e,2),'از',round(t0+a/30,2),'دوره',N/30,'سرعت',round(L/(N/30),2)); return c,dict(v=round(float(L/(N/30)),3),st=1)
def upright(ci,W,lean=16,arm='L'): # تنه صاف‌تر، یک دست روی ران زخمی می‌ماند و دست دیگر مثل راه رفتن تاب می‌خورد
    c,inf=ci; F=c['n']+1; G=c['G']; up=G['Bip01 Spine2'][:,:,0]; a=np.degrees(np.arctan2(up[:,2],up[:,1])); m=a[:-1].mean(); th=np.maximum(0,a-lean-(a-m)*.45); R=lambda k: eul(-th*k,'X')
    for n in list(G):
        if n=='Bip01 Pelvis': k=.38
        elif n=='Bip01 Spine': k=.6
        elif n=='Bip01 Spine1': k=.82
        elif re.search('Spine2|Neck|Head|Clavicle',n): k=1
        elif re.search(' [LR] (UpperArm|Forearm|Hand|Finger)',n): k=.35
        else: continue
        G[n]=R(k)@G[n]
    i=np.round(np.arange(F)/(F-1)*W['n']).astype(int)
    for n in list(G):
        if re.search(f' {arm} (UpperArm|Forearm|Hand|Finger)',n) and n in W['G']: G[n]=orth(W['G'][n][i]*.8+G[n]*.2)
    for n in ('Bip01 Neck','Bip01 Head'): G[n]=eul(np.full(F,-10. if 'Head' in n else -5.),'X')@G[n]
    f=fk(c); h=min(f['Bip01 L Foot'][:-1,1].min(),f['Bip01 R Foot'][:-1,1].min()); c['pel'][:,1]-=0; return c,inf
if __name__=='__main__':
    for g in 'mf':
        BD.pop('_'+g,None); C={}
        C['Walk']=loop('walk_neutral_01' if 0 else 'walk_fast_01',g); C['Jog']=loop('run_neutral',g); C['Run']=loop('run_fast_01',g); C['Hurt']=loop('walk_bruised',g); C['Limp']=upright(limp('77_19',.95,4.1,g),C['Walk'][0]); C['HurtR']=loop('run_injured',g)
        W,J=C['Walk'][0],C['Jog'][0]
        for m in (0,1): s='2' if m else ''; C['GoW'+s]=one('walk_start',g,W,m); C['GoR'+s]=one('run_start',g,J,m); C['EndW'+s]=one('walk_stop',g,W,m,kind='end'); C['EndR'+s]=one('run_stop',g,J,m,kind='end')
        for d in ('left','right'):
            for a in (60,120,180): C[f'T{a}{d[0].upper()}']=one(f'turn_{d}_{a}_to_walk',g,W,kind='turngo')
            C['Turn'+d[0].upper()]=one(f'turn_{d}_90',g,kind='spin')
        C['JumpS']=jump('13_40',.72,2.55,g,.80,1.25,1.80,None); C['JumpR']=jump('127_25',.36,1.57,g,.42,.53,1.10,J); C['JumpR2']=jump('127_25',.36,1.57,g,.42,.53,1.10,J,1)
        out=GAME+f'assets/models/skins/body_{g}.bin'; print(g,pack(C,out)); 
        for k,(c,i) in C.items(): print(' ',k,c['n'],'v',i.get('v'),'z',(i.get('z') or [0])[-1],'x',(i.get('x') or [0])[-1],'y',(i.get('y') or [0])[-1],'p',(i.get('p') or [0])[-3:],'e',(i.get('e') or [0])[-3:])
