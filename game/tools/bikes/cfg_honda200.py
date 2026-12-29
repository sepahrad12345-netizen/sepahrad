from build2 import *; import zlib
CHR=dict(c=HX('#d3d6d9'),r=.1,m=1.)
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.1: np.array(HX(hx))*(1+(h-.5)*2*a); own=q['own']; s=srgb(q['C'].mean(0)); lum=s.mean(); sat=s.max()-s.min(); A=q['area']; M=q['M'][0]
    if own=='kstand': return None # جک تازه در gear.py ساخته می‌شود
    if M[2]>.5: return dict(kind='paint',r=.22)
    if own.startswith('wheel'):
        if M[0]>.9 and A>.2: return dict(kind='tyre',reps=6)
        if M[0]>.9: return None # آج ریز قدیمی؛ حالا در بافت است
        if A>.05 and lum>.5 and M[1]>.9: return CHR
        return dict(c=J('#b9bcbf',.05),r=.22,m=.95) if A<.02 else dict(c=HX('#8d9093'),r=.36,m=.85)
    if own=='body' and M[1]<.1 and .8<lum<.95 and .84<c[1]<.9 and e[2]>.15: return None # نوار قدیمی باک؛ حالا طرح دارد
    if own=='body' and abs(c[2]+.8885)<.006 and lum<.2 and A<.004: return None # رقم‌های مکعبی پلاک
    if own=='body' and lum>.8 and c[2]<-.86 and e[0]>.15: return dict(kind='plate')
    if sat>.3: return dict(c=HX('#c51313') if s[1]<.3*s[0] else HX('#e07c12'),r=.12,m=0)
    if own=='body' and M[1]>.7 and c[1]<.62 and -.2<c[2]<.25: # موتور
        if e[2]>.15 and e[1]<.012 or e[1]<.016 and e[0]>.12: return dict(c=J('#7b7e81',.06),r=.4,m=.75)
        if abs(c[0])>.09 and e[1]>.12 and e[0]<.06: return dict(c=HX('#a9acaf'),r=.2,m=.92)
        if lum>.75: return CHR
        return dict(c=J('#63666a',.08),r=.46,m=.68)
    if M[1]>.9 and lum>.7: return CHR
    if M[0]<.06: return dict(c=HX('#dfe5e9'),r=.05,m=1.) # آینه
    if own=='steer' and i==135: return dict(c=q['C'],r=.1,m=.5)
    if M[1]>.7: return dict(c=J('#8c8f92'),r=.34,m=.85)
    if ' 0.72 ' in k: return dict(c=HX('#19191b'),r=.7,m=0)
    if lum<.25: return dict(c=J('#1a1b1d'),r=max(.3,M[0]),m=M[1])
    return dict(c=q['C'],r=M[0],m=M[1])
CFG=dict(box=(-.95,.95,.30,1.0),rule=rule,ao=.28,tyre=('IRAN 021','3.00-17',70,.6))
