# شنای ضبط‌شده (CMU 125 و 126): یک دوره‌ی تمیز پیدا می‌شود، چرخش آرامِ کل بدن گرفته و ته حلقه نرم به اولش وصل می‌شود
from build_body import *
def swim(name,t0,t1,g,lo,hi,depth,sg=1.6,bl=8,flat=0.,yk=1.,vb=0):
    c=trim(clip(name,t0,t1,g,sg=sg)); F=c['n']+1; P=fk(c); s=P['Bip01 Neck']-P['Bip01 Pelvis']; y=np.unwrap(np.arctan2(s[:,0],s[:,2])); y=gauss(y,26); Y=eul(np.degrees(-y),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; p=c['pel']; p=p-np.stack([gauss(p[:,0],26),gauss(p[:,1],40),gauss(p[:,2],26)],1); p=(Y@p[...,None])[...,0]; c['pel']=p
    P=fk(c); s=P['Bip01 Neck']-P['Bip01 Pelvis']; pit=np.degrees(np.arctan2(s[:,1],s[:,2])); a=pit.mean()-flat # تنه روی آب
    X=eul(np.full(F,a),'X'); c['G']={n:X@m for n,m in c['G'].items()}
    V=vec(c); W=np.concatenate([V,np.gradient(V,axis=0)*4,c['G']['Bip01 Spine2'][:,:,1]],1); best=(9e9,0,0)
    for i in range(0,F-int(lo*30)-bl):
        for j in range(i+int(lo*30),min(F-bl,i+int(hi*30))):
            e=np.linalg.norm(W[i]-W[j])+.6*np.linalg.norm(W[i+bl//2]-W[j+bl//2]); 
            if e<best[0]: best=(e,i,j)
    e,i,j=best; N=j-i; I=np.arange(i,j+bl+1); w=np.linspace(0,1,bl+1); w=w*w*(3-2*w); G={}
    for n,m in c['G'].items(): m=m[I].copy(); m[:bl+1]=orth(m[N:N+bl+1]*(1-w)[:,None,None]+m[:bl+1]*w[:,None,None]); G[n]=np.concatenate([m[:N],m[:1]])
    q=c['pel'][I].copy(); q[:bl+1]=q[N:N+bl+1]*(1-w)[:,None]+q[:bl+1]*w[:,None]; q=np.concatenate([q[:N],q[:1]]); q-=q[:-1].mean(0); q[:,0]*=.6; q[:,1]*=yk; q[:,1]+=depth; c['G']=G; c['pel']=q; c['n']=N; print('  ',name,'خطا',round(float(e),2),'از',round(t0+i/30,2),'دوره',round(N/30,2),'شیب',round(float(a),1)); return c,dict(st=2)
def ik(S,to,l1,l2,pole): # آرنج یا زانو: جهت دو استخوان
    d=to-S; L=np.linalg.norm(d); L=min(L,(l1+l2)*.985); u=d/np.linalg.norm(d); p=pole-u*(pole@u); p/=np.linalg.norm(p); a=(l1*l1-l2*l2+L*L)/(2*L); h=np.sqrt(max(0,l1*l1-a*a)); m=S+u*a+p*h; e=S+u*L; return (m-S)/l1,(e-m)/l2
def tread(g,N=54,pit=13.): # درجا ماندن روی آب: پارو زدن دست‌ها جلوی سینه و چرخش نوبتی پاها
    c=trim(clip('126_04',0,1.9,g)); b=c['body']; X=b.X; R=b.R; B='Bip01 '; F=N+1; G={n:np.repeat(R[n][None],F,0) for n in c['G']}; T=np.arange(F)/N*2*np.pi; ln=lambda p,q: np.linalg.norm(X[B+q]-X[B+p]); pel=np.zeros((F,3)); H=X[B+'Pelvis'][1]
    for i,t in enumerate(T):
        P=eul(pit+2.2*np.sin(t),'X'); Y=eul(5*np.sin(t),'Y'); Q=Y@P; pel[i]=[.012*np.sin(t),H-.10+.022*np.sin(2*t+.6),0]
        for n in G:
            if re.search('Pelvis|Spine|Clavicle',n): G[n][i]=Q@R[n]
            elif re.search('Neck|Head',n): G[n][i]=eul(-4.,'X')@R[n]
        at=lambda n: pel[i]+Q@(X[B+n]-X[B+'Pelvis'])
        for s,x in (('L',1),('R',-1)):
            S=at(s+' UpperArm'); a=t if x>0 else t+.35; to=S+np.array([x*(.10+.20*np.cos(a)),-.23+.035*np.sin(2*a),.36+.05*np.sin(a)]); u,f=ik(S,to,ln(s+' UpperArm',s+' Forearm'),ln(s+' Forearm',s+' Hand'),np.array([x*.8,-.75,-.25])); G[B+s+' UpperArm'][i]=rot(R[B+s+' UpperArm'][:,0],u)@R[B+s+' UpperArm']; fr=rot(R[B+s+' Forearm'][:,0],f)@R[B+s+' Forearm']
            h=rot(R[B+s+' Hand'][:,0],f)@R[B+s+' Hand']; k=[B+s+' Finger1',B+s+' Finger4']; pn=np.cross(X[k[1]]-X[k[0]],R[B+s+' Hand'][:,0])*x; pn=rot(R[B+s+' Hand'][:,0],f)@(pn/np.linalg.norm(pn)); w=np.array([x*.42*np.sin(a),-1.,-.1]); w=w-f*(w@f); w/=np.linalg.norm(w); an=np.arctan2(np.cross(pn,w)@f,pn@w); tw=ax(f,an); G[B+s+' Forearm'][i]=ax(f,an*.55)@fr; G[B+s+' Hand'][i]=tw@h
            for n in G:
                if re.search(f' {s} Finger',n): G[n][i]=G[B+s+' Hand'][i]@R[B+s+' Hand'].T@R[n]
            S=at(s+' Thigh'); a=(t if x>0 else -t+np.pi*.9); to=S+np.array([x*(.13+.13*np.cos(a)),-.60+.085*np.sin(a),.05+.16*np.sin(a+.5)]); u,f=ik(S,to,ln(s+' Thigh',s+' Calf'),ln(s+' Calf',s+' Foot'),np.array([x*.55,.25,1.])); G[B+s+' Thigh'][i]=rot(R[B+s+' Thigh'][:,0],u)@R[B+s+' Thigh']; G[B+s+' Calf'][i]=rot(R[B+s+' Calf'][:,0],f)@R[B+s+' Calf']; q=rot(R[B+s+' Calf'][:,0],f); G[B+s+' Foot'][i]=q@eul(22+18*np.sin(a),'X')@R[B+s+' Foot']
            if B+s+' Toe0' in G: G[B+s+' Toe0'][i]=G[B+s+' Foot'][i]@R[B+s+' Foot'].T@R[B+s+' Toe0']
    c['G']=G; c['pel']=pel; c['n']=N; return c,dict(st=2)
def swims(g): return dict(Brs=swim('126_04',0,13,g,1.1,2.4,1.27),Crl=swim('126_11',0,15,g,1.2,3.2,1.31),Trd=tread(g))
if __name__=='__main__':
    for g in 'mf': BD.pop('_'+g,None); print(g,pack(swims(g),sys.argv[1]+g+'.bin'))
