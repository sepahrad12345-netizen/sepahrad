# بسته‌ی کارها: بلند شدن از زمین، دعوا و… (بعد از ورود، در پس‌زمینه می‌آید)
from build_body import *
from swimclip import swims
def face(c,yend): # جهت ایستادن در پایان رو به z+
    Y=eul(np.degrees(-yend),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; p=c['pel']-c['pel'][0]*[1,0,1]; c['pel']=(Y@p[...,None])[...,0]; c['yaw']=c['yaw']-yend; return c
def getup(name,t0,t1,g,up,mir=0):
    c=trim(ground(clip(name,t0,t1,g,mir=mir))); P=fk(c); a=P['Bip01 L Thigh'][-1]-P['Bip01 R Thigh'][-1]; ye=float(np.arctan2(-a[2],a[0])); c=face(c,ye); P=fk(c); d=(P['Bip01 Pelvis'][0]-P['Bip01 Neck'][0])*(1 if up else -1); f=P['Bip01 L Foot'][-1]/2+P['Bip01 R Foot'][-1]/2; # جای ایستادن در پایان
    # کف: پایین‌ترین نقطه‌ی بدن در هر فریم روی زمین
    F=c['n']+1; e=(P['Bip01 L Foot'][-1]+P['Bip01 R Foot'][-1])/2*[1,0,1]+[0,0,.03]; u=np.clip((np.arange(F)/(F-1)-.45)/.55,0,1); u=u*u*(3-2*u); x,z=e[0]*u,e[2]*u; c['pel']=c['pel']-np.stack([x,x*0,z],1); r3=lambda A:[round(float(v),3) for v in A]; return c,dict(a=round(float(np.arctan2(d[0],d[2])),3),x=r3(x),z=r3(z),up=int(up))
def fingers(c,k): # مشت بسته: انگشت‌های اسکلت ضبط‌شده باز است؛ خود بازی مشت را می‌بندد
    return c
def splice(c,a,b,k=5): # دو تکه که حالت بدنشان نزدیک است به هم چسبیده می‌شوند
    N=c['n']+1; w=np.linspace(0,1,k+2)[1:-1]
    for n,m in c['G'].items(): c['G'][n]=np.concatenate([m[:a],orth(m[a:a+k]*(1-w)[:,None,None]+m[b:b+k]*w[:,None,None]),m[b+k:]])
    p=c['pel']; d=p[a]-p[b]; d[1]=0; q=p+d; c['pel']=np.concatenate([p[:a],p[a:a+k]*(1-w)[:,None]+q[b:b+k]*w[:,None],q[b+k:]]); c['n']=len(c['pel'])-1; c['yaw']=np.concatenate([c['yaw'][:a+k],c['yaw'][b+k:]]); return c
def hit(name,t0,th,t1,g,part,mir=0,face=None,sg=1.2,cut=None):
    # ضربه: جهت ضربه رو به z+؛ ریشه همان مسیر لگن؛ th لحظه‌ی برخورد
    c=trim(ground(clip(name,t0,t1,g,mir=mir,sg=sg)));
    if cut: c=splice(c,int(round((cut[0]-t0)*30)),int(round((cut[1]-t0)*30)))
    P=fk(c); h=int(round((th-t0)*30)); side=part[0] if not mir else ('R' if part[0]=='L' else 'L'); bone=f'Bip01 {side} '+('Hand' if part[1]=='h' else 'Foot'); w=P[bone]; hs=[i for i in range(max(0,h-3),min(c['n'],h+4))]; d=w-c['pel']; i=max(hs,key=lambda k:np.hypot(d[k][0],d[k][2])); a=np.arctan2(d[i][0],d[i][2]) if face is None else face
    Y=eul(np.degrees(-a),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; p=c['pel']-c['pel'][0]*[1,0,1]; c['pel']=(Y@p[...,None])[...,0]; F=c['n']+1; x=gauss(c['pel'][:,0],2.5); z=gauss(c['pel'][:,2],2.5); x-=x[0]; z-=z[0]; x[-1]=x[-1]; unroot(c,x,z,np.zeros(F)); P=fk(c); w=P[bone][i]; r3=lambda A:[round(float(v),3) for v in A]
    return c,dict(x=r3(x),z=r3(z),hit=i,s=1 if side=='L' else -1,foot=int(part[1]=='f'),rc=round(float(w[2]),3),hy=round(float(w[1]),3),hx=round(float(w[0]),3),st=1)
def stance(name,t0,t1,g,mir=0,cr=9): # حلقه‌ی گارد: آخرش نرم به اولش می‌رسد
    c=trim(ground(clip(name,t0,t1,g,mir=mir,sg=2.5))); F=c['n']+1; L=(c['G']['Bip01 L UpperArm'][:,:,0]*0); P=fk(c); y=float(np.mean(c['yaw'])); a=0; Y=eul(np.degrees(-y),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; p=(Y@(c['pel']-c['pel'].mean(0)*[1,0,1])[...,None])[...,0]; c['pel']=p; N=F-cr; w=np.linspace(0,1,cr); 
    for n in c['G']:
        m=c['G'][n]; e=m[N:N+cr]*(1-w)[:,None,None]+m[:cr]*w[:,None,None]; m=np.concatenate([orth(e),m[cr:N]]); c['G'][n]=np.concatenate([m,m[:1]])
    p=c['pel']; e=p[N:N+cr]*(1-w)[:,None]+p[:cr]*w[:,None]; p=np.concatenate([e,p[cr:N]]); c['pel']=np.concatenate([p,p[:1]]); c['n']=len(c['pel'])-1; return c,{}
def still(c,sm=0): # حرکت در جا: ریشه ثابت
    p=c['pel']; m=p.mean(0); c['pel']=p-m*[1,0,1]; return c
def rbl(name,t0,t1,g,loop=0,st=3,yaw0=1,alt=None): # کلیپ Rocketbox؛ loop طول قاطی شدن آخر به اول (فریم)
    try: c=trim(rb(name,g,t0,t1))
    except FileNotFoundError: c=trim(rb(alt,g,t0,t1))
    y=float(np.mean(c['yaw'])); Y=eul(np.degrees(-y),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; c['pel']=(Y@c['pel'][...,None])[...,0]; still(c)
    if loop:
        F=c['n']+1; N=F-loop; w=np.linspace(0,1,loop); w=w*w*(3-2*w)
        for n in c['G']: m=c['G'][n]; e=m[N:]*(1-w)[:,None,None]+m[:loop]*w[:,None,None]; m=np.concatenate([orth(e),m[loop:N]]); c['G'][n]=np.concatenate([m,m[:1]])
        p=c['pel']; e=p[N:]*(1-w)[:,None]+p[:loop]*w[:,None]; p=np.concatenate([e,p[loop:N]]); c['pel']=np.concatenate([p,p[:1]]); c['n']=len(c['pel'])-1
    return c,dict(st=st)
def cml(name,t0,t1,g,face='start',st=2,sg=1.6,mir=0): # کلیپ CMU رو به جلو، با مسیر ریشه
    c=trim(ground(clip(name,t0,t1,g,sg=sg,mir=mir))); y={'start':0.,'mean':float(np.mean(c['yaw'])),'end':float(c['yaw'][-1])}[face]; Y=eul(np.degrees(-y),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; c['pel']=(Y@(c['pel']-c['pel'][0]*[1,0,1])[...,None])[...,0]; F=c['n']+1; x=gauss(c['pel'][:,0],3); z=gauss(c['pel'][:,2],3); x-=x[0]; z-=z[0]; unroot(c,x,z,np.zeros(F)); r3=lambda A:[round(float(v),3) for v in A]; return c,dict(st=st,x=r3(x),z=r3(z))
def main():
    for g in 'mf':
        BD.pop('_'+g,None); C={}
        C['UpF']=getup('140_01',1.15,4.95,g,0); C['UpF2']=getup('139_17',1.15,5.6,g,0); C['UpB']=getup('140_09',.85,4.85,g,1); C['UpB2']=getup('140_03',1.25,6.4,g,1)
        # دعوای خیابانی: راست، چپ، راستِ پرتابی با قدم، لگد؛ و یک دست دیگر برای تنوع
        C['A1']=hit('141_14',.64,.985,1.2,g,'Rh'); C['A2']=hit('141_14',1.03,1.345,1.6,g,'Lh'); C['A3']=hit('113_13',1.42,1.83,2.7,g,'Rh'); C['A4']=hit('141_14',1.83,2.15,2.84,g,'Rf',cut=(2.27,2.55))
        C['B1']=hit('143_23',.28,.53,.98,g,'Lh'); C['B2']=hit('143_23',.93,1.17,1.62,g,'Rh'); C['B3']=hit('14_03',16.86,17.2,17.95,g,'Rh'); C['B4']=hit('14_02',25.3,25.47,26.2,g,'Lh')
        C['Grd']=stance('14_01',3.1,4.75,g); C['Blk']=stance('143_23',0,.34,g,cr=3)
        # دست و زندگی روزمره
        C['Drk']=cml('13_09',.75,4.5,g,'mean',3); C['PhT']=rbl('cell_phone_textmessage',4.,13.,g,24,5); C['PhC']=rbl('cell_phone_talk_01',2.7,14.7,g,24,5); C['Pic']=rbl('take_picture',.2,7.8,g,0,3); C['Not']=rbl('documents_note',3.2,8.3,g,0,3)
        C['PkB']=cml('143_11',1.45,2.75,g,'start',2); C['PtB']=cml('143_11',3.75,5.05,g,'start',2); C['PkH']=cml('143_10',.95,2.15,g,'start',2); C['Shf']=cml('115_06',1.25,2.75,g,'start',2)
        C.update(swims(g)) # شنا: قورباغه، کرال، درجا
        out=GAME+f'assets/models/skins/acts_{g}.bin'; print(g,pack(C,out)); [print(' ',k,c['n'],i) for k,(c,i) in C.items()]
if __name__=='__main__': main()
