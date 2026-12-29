from build2 import *; import zlib
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.1: np.array(HX(hx))*(1+(h-.5)*2*a); own=q['own']; s=srgb(q['C'].mean(0)); lum=s.mean(); sat=s.max()-s.min(); A=q['area']; M=q['M'][0]
    if M[2]>.5: return dict(kind='paint',r=.24)
    if own.startswith('wheel'):
        if M[0]>.9: return dict(kind='tyre',reps=5)
        if M[1]>.9: return dict(c=HX('#c3c6ca'),r=.28,m=.92)
        return dict(c=HX('#1d1e21'),r=.34,m=.6) if lum<.3 else dict(c=HX('#85888b'),r=.36,m=.85)
    if own=='body' and lum>.8 and c[2]<-.9: return dict(kind='plate')
    if i==49: return dict(kind='dash')
    if i==24: return dict(c=HX('#17181a'),r=.62,m=0)
    if sat>.3: return dict(c=HX('#c51313') if s[1]<.3*s[0] else HX('#e07c12'),r=.12,m=0)
    if M[0]<.06: return dict(c=HX('#dfe5e9'),r=.05,m=1.)
    if lum>.85: return dict(c=HX('#eef4f8'),r=.06,m=.2)
    if i in(20,29): return dict(c=HX('#4a4d50') if i==20 else HX('#2b2d30'),r=.45,m=.5)
    if lum<.25: return dict(c=J('#1b1c1e'),r=max(.35,M[0]),m=M[1])
    return dict(c=J('#8d9093') if lum>.45 else J('#5b5e61'),r=.36,m=.8)
CFG=dict(box=(-1.0,.95,.22,1.09),rule=rule,ao=.28,tyre=('IRAN 021','90/90-14',70,.6))
