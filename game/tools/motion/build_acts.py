# بسته‌ی کارها: بلند شدن از زمین، دعوا و… (بعد از ورود، در پس‌زمینه می‌آید)
from build_body import *
def face(c,yend): # جهت ایستادن در پایان رو به z+
    Y=eul(np.degrees(-yend),'Y'); c['G']={n:Y@m for n,m in c['G'].items()}; p=c['pel']-c['pel'][0]*[1,0,1]; c['pel']=(Y@p[...,None])[...,0]; c['yaw']=c['yaw']-yend; return c
def getup(name,t0,t1,g,up,mir=0):
    c=trim(ground(clip(name,t0,t1,g,mir=mir))); P=fk(c); a=P['Bip01 L Thigh'][-1]-P['Bip01 R Thigh'][-1]; ye=float(np.arctan2(-a[2],a[0])); c=face(c,ye); P=fk(c); d=(P['Bip01 Pelvis'][0]-P['Bip01 Neck'][0])*(1 if up else -1); f=P['Bip01 L Foot'][-1]/2+P['Bip01 R Foot'][-1]/2; # جای ایستادن در پایان
    # کف: پایین‌ترین نقطه‌ی بدن در هر فریم روی زمین
    F=c['n']+1; e=(P['Bip01 L Foot'][-1]+P['Bip01 R Foot'][-1])/2*[1,0,1]+[0,0,.03]; u=np.clip((np.arange(F)/(F-1)-.45)/.55,0,1); u=u*u*(3-2*u); x,z=e[0]*u,e[2]*u; c['pel']=c['pel']-np.stack([x,x*0,z],1); r3=lambda A:[round(float(v),3) for v in A]; return c,dict(a=round(float(np.arctan2(d[0],d[2])),3),x=r3(x),z=r3(z),up=int(up))
def main():
    for g in 'mf':
        BD.pop('_'+g,None); C={}
        C['UpF']=getup('140_01',1.15,4.95,g,0); C['UpF2']=getup('139_17',1.15,5.6,g,0); C['UpB']=getup('140_09',.85,4.85,g,1); C['UpB2']=getup('140_03',1.25,6.4,g,1)
        out=GAME+f'assets/models/skins/acts_{g}.bin'; print(g,pack(C,out)); [print(' ',k,c['n'],i) for k,(c,i) in C.items()]
if __name__=='__main__': main()
