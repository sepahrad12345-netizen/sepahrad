# حرکت‌های تازه به بسته‌ی کارها اضافه می‌شوند: بالا و پایین رفتن از لبه (CMU 15_02) و نشستن و بلند شدن از نیمکت کوتاه (CMU 14_31)
import sys
from build_acts import *
def step(g,mir=0,t0=137.03,t1=139.8):
    # یک پا مستقیم روی چهارپایه‌ی ۳۹ سانتی، پای دیگر از آن طرف پایین؛ مسیر رو به جلو و بالا رفتن از بدن جدا می‌شود
    c=trim(ground(clip('15_02',t0,t1,g,sg=1.2,mir=mir))); y=float(np.mean(c['yaw'])); Y=eul(np.degrees(-y),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; c['pel']=(Y@(c['pel']-c['pel'][0]*[1,0,1])[...,None])[...,0]; F=c['n']+1; P=fk(c); ty=c['body'].X['Bip01 L Toe0'][1]
    # خم راه از کنار: راستای مسیر صاف می‌شود
    k=np.polyfit(np.arange(F),c['pel'][:,0],1); a,b=('R','L') if mir else ('L','R'); T={s:P[f'Bip01 {s} Toe0']-[0,ty,0] for s in 'LR'}; py=gauss(c['pel'][:,1],1.2); top=int(np.argmax(py)); lo=int(np.argmin(py[:top])); up=np.clip((py-py[lo])/(py[top]-py[lo]),0,1); up[:lo]=0; e=float(np.median(py[-12:])); dn=np.clip((py-e)/(py[top]-e),0,1)
    S=np.concatenate([np.maximum.accumulate(up[:top+1]),np.minimum.accumulate(dn[top:])[1:]]); S=np.clip(gauss(S,1.2),0,1); H=float(np.median(T[a][(np.arange(F)>top-8)&(np.arange(F)<top+4),1])); z=gauss(c['pel'][:,2],2.5)
    c['pel']=c['pel']-np.stack([np.zeros(F),S*H,z],1); r3=lambda A:[round(float(v),3) for v in A]; pl=lambda s,lv,i0,i1:[i for i in range(i0,i1) if abs(T[s][i,1]-lv)<.05 and np.linalg.norm(T[s][min(F-1,i+1)]-T[s][max(0,i-1)])<.035]
    A=pl(a,H,lo-6,top+12); B0=pl(b,.02,0,lo+8); B1=pl(b,.02,top,F); print('  ',g,'آینه' if mir else 'اصل','بلندی',round(H,3),'اوج',top,'پای اول روی لبه',A[0],'تا',A[-1],'پای دوم زمین',B0[0],B0[-1],'→',B1[0],B1[-1],'از',F)
    return c,dict(z=r3(z),b=r3(S),h=round(H,3),top=top,a=a,L=[r3(T['L'][:,i]) for i in range(3)],R=[r3(T['R'][:,i]) for i in range(3)],pa=[A[0],A[-1]],pb=[B0[-1],B1[0]])
def sit(t0,t1,g,at,st=2): # رو به جلوی نشستن؛ ریشه مسیر لگن است
    c=trim(ground(clip('14_31',t0,t1,g,sg=1.4))); i=int((at-t0)*30); Y=eul(np.degrees(-float(c['yaw'][i])),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; c['pel']=(Y@(c['pel']-c['pel'][0]*[1,0,1])[...,None])[...,0]; F=c['n']+1; x=gauss(c['pel'][:,0],3); z=gauss(c['pel'][:,2],3); x-=x[0]; z-=z[0]; P=fk(c); r3=lambda A:[round(float(v),3) for v in A]; f={s:P[f'Bip01 {s} Toe0'][i]-c['pel'][i] for s in 'LR'}; unroot(c,x,z,np.zeros(F)); return c,dict(x=r3(x),z=r3(z),y=r3(c['pel'][:,1]),st=st)
def add(out,C): # به ته بسته‌ی موجود؛ نام تکراری جایگزین می‌شود
    b=open(out,'rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); D=np.frombuffer(b[4+n:],'<i2'); K=[k for k in h['C'] if k not in C]; N=h['names']; B=[]; off=0; H={}
    def put(a): nonlocal off; a=np.asarray(a,'<i2').ravel(); B.append(a.tobytes()); o=off; off+=len(a); return o
    for k in K: c=h['C'][k]; H[k]={**c,'q':[[i,put(D[o:o+l*4]),l] for i,o,l in c['q']],'t':[put(D[c['t'][0]:c['t'][0]+len(c['f'])*3]),c['t'][1]]}
    for k,(c,inf) in C.items():
        Q,T=local(c); M=c['n']; st=inf.get('st',2); F=list(range(0,M,st))+[M]; q=[]; Z=lambda v:np.round(np.clip(v,-1,1)*32767)
        for bn,v in Q.items():
            w=v[F]; w=w[:1] if np.all(np.abs(w-w[0])<2e-3) else w
            if bn not in N: N.append(bn)
            q.append([N.index(bn),put(Z(w)),len(w)])
        t=T[F]; S=float(np.abs(t).max()); H[k]={**{a:v for a,v in inf.items() if a!='st'},'n':M,'f':F,'q':q,'t':[put(Z(t/S)),S]}
    h=json.dumps({**h,'names':N,'C':H},separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); open(out,'wb').write(struct.pack('<I',len(h))+h+b''.join(B)); return len(b),4+len(h)+off*2
if __name__=='__main__':
    for g in 'mf':
        C={'Stp':step(g),'Stp2':step(g,1),'SitD':sit(1.12,2.98,g,2.9),'SitU':sit(6.72,7.75,g,6.8)}; c,i=stance('14_31',3.25,6.65,g,cr=24); c0=C['SitD'][0]; C['SitI']=(c,{'y':[round(float(c['pel'][:,1].mean()),3)]}); out=GAME+f'assets/models/skins/acts_{g}.bin'; print(g,add(out,C),{k:v[0]['n'] for k,v in C.items()})
