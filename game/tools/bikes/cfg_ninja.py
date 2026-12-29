from build2 import *; import zlib
G=HX('#38a81a'); BLK=HX('#17181a')
PAINT={335,332,1532,1436,391,386,1076,389,1216,527,429,1262,80,684,1283,400,345,1167,871,325,1658,334,1094,1485,333,326,1659,1105,863,368,1078,340,1217,398,1476}
LET={204,468,205,48,1500,49,488,50,476,207,1538,206,47,1526,1504,51,1559,461,520,490,1514,1548,458,1507,480,1545,457,1529,1547,462}
def heat(P): # رنگ حرارت تیتانیوم: کنار سرسیلندر طلایی و بنفش و آبی، بعد خاکستری گرم
    y=P[:,1]; st=[(.56,'#c39a5c'),(.47,'#a5774f'),(.40,'#6f5a78'),(.34,'#566a92'),(.27,'#8c8a86'),(.10,'#a59d92')]; Y=np.array([s[0] for s in st])[::-1]; C=np.array([lin(s[1]) for s in st])[::-1]; return np.c_[[np.interp(y,Y,C[:,i]) for i in range(3)]].T
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.18: np.array(HX(hx))*(1+(h-.5)*2*a)
    own=q['own']
    if own.startswith('wheel'):
        H=q['hub'][own]; rad=np.hypot(c[1]-H[1],c[2]-H[2])
        if i in (18,229): return dict(kind='tyre',reps=5 if own=='wheel_fl' else 6)
        if i in (20,21): return None # دیسک تازه ساخته می‌شود
        mv={'own':'steer' if own=='wheel_fl' else 'body'} if rad>.055 and q['area']>.0006 and max(e)>.03 else {}
        if k.startswith('38,148'): return dict(c=J('#b9bdc2',.05),r=.32,m=.85,**mv)
        if i in (19,17,230,231): return dict(c=HX('#1b1c1f'),r=.36,m=.6)
        if k.startswith('178'): return dict(c=HX('#8f8a80'),r=.35,m=.9)
        if k.startswith('160'): return dict(c=HX('#8d8f92'),r=.42,m=.85)
        if k.startswith('100'): return dict(c=J('#6d7074'),r=.42,m=.8,**mv)
        return dict(c=J('#26272a'),r=.45,m=.6,**mv)
    if i in PAINT: return dict(kind='paint')
    if i in LET: return dict(kind='paint',vis=2)
    if i==793: return dict(kind='plate')
    if i in(884,863,1105,1104,866): return dict(c=HX('#eaf3f8'),r=.05,m=.2)
    if k.startswith('203') and c[2]>0: return dict(c=HX('#dfe7ec'),r=.12,m=.6)
    if k.startswith('38,148'):
        if own=='steer' and e.max()<.17: return dict(c=J('#b4b8bd',.05),r=.32,m=.85) if i in(93,128) else dict(c=J('#2a2c2f'),r=.4,m=.6)
        return dict(c=np.array(G)*1.25,r=.24,m=0,p=1) # قاب لوله‌ای همرنگ بدنه
    if i==560: return dict(c=HX('#2a2f33'),r=.05,m=.1,a=.46)
    if k.startswith('155,141'): return dict(c=heat,r=.3,m=.92) if i in(697,790,418,497,859) or c[1]<.7 else dict(c=HX('#33363a'),r=.35,m=.8)
    if i in (337,360,358): return dict(c=HX('#57534f'),r=.3,m=.92)
    if k.startswith('28,28'): return dict(c=HX('#1d1e20'),r=.42,m=.5)
    if i in(352,): return dict(c=HX('#8a8d91'),r=.34,m=.88)
    if i in(351,1655,349): return dict(c=HX('#202225'),r=.4,m=.6)
    if i in(1455,350,1650): return dict(c=HX('#54585d'),r=.4,m=.8)
    if k.startswith('137') : return dict(c=J('#8f9296',.1),r=.3,m=.9)
    if k.startswith('147'): return dict(c=HX('#b8893a'),r=.2,m=.95) if own=='steer' else dict(c=HX('#c4c7ca'),r=.16,m=1)
    if k.startswith('148'): return dict(c=HX('#dfe4e8'),r=.05,m=1.) if c[1]>.9 and abs(c[0])>.2 else dict(c=HX('#c9ced4'),r=.12,m=.9)
    if k.startswith('114,103') or k.startswith('114,'): return dict(c=HX('#d9690c'),r=.18,m=0)
    if k.startswith('202') or k.startswith('201') or k.startswith('20'): return dict(c=HX('#c21414'),r=.16,m=0)
    if k.startswith('255') or k.startswith('22'): return dict(c=HX('#eef2f5'),r=.1,m=.1)
    if i==582 or i in(470,1392,853): return dict(c=HX('#19191b'),r=.7,m=0)
    if i in(705,707): return dict(c=HX('#7d8085'),r=.42,m=.75)
    if i in(716,465,413,444,401,1437,412,734,616,588): return dict(c=HX('#1c1d20'),r=.62,m=.1)
    if k.startswith('100'):
        if i in(456,553,430,729,428,397): return dict(c=J('#45484c',.1),r=.52,m=.6)
        return dict(c=J('#5a5d61',.3),r=.45,m=.7)
    if k.startswith('36,36,38'): return dict(c=J('#1b1c1e',.1),r=.62,m=0)
    if ' 0.70 ' in k: return dict(c=J('#161618',.1),r=.8,m=0)
    if ' 0.38 0.40' in k: return dict(c=J('#1c1d20',.15),r=.42,m=.45)
    return dict(c=J('#2b2d30'),r=.45,m=.5)
def extra(O,hub,H):
    o=O('wheel_fl','solid'); c=hub['wheel_fl']
    for x in(.068,-.068): H['disc'](o,c,x,.098,.155,.005)
    for w,hw,r in(('wheel_fl',.0634,.2325),('wheel_rl',.1052,.2365)):
        for s in(1,-1): P,N,I=H['ring'](hub[w],r,r+.0055,s*hw,s,56); O(w,'solid').add(P,N,HX('#43c01f'),(.3,0,0,1),None,I)
CFG=dict(box=(-1.12,.96,.2,1.0735),rule=rule,extra=extra,ao=.26)
