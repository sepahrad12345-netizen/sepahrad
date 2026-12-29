from build2 import *; import zlib
CHR=dict(c=HX('#d6d9dc'),r=.09,m=1.); BLK=dict(c=HX('#141416'),r=.24,m=.1)
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.12: np.array(HX(hx))*(1+(h-.5)*2*a); own=q['own']; C=q['C'].mean(0); s=srgb(C); lum=s.mean(); sat=s.max()-s.min(); A=q['area']
    if q['own']=='body' and q['cen'][1]<.22 and -.36<q['cen'][2]<-.15 and abs(q['cen'][0])<.15: return None # جک وسط؛ جک بغل تازه جایش می‌آید
    if i==124: return None # تکه‌ی اضافه روی باک
    if i in(340,341): return dict(c=HX('#c81414'),r=.12,m=0)
    if i in(107,50): return dict(kind='dash',sub=(0,.5) if i==107 else (.5,.5))
    if own.startswith('wheel'):
        T=q['ext'][1]
        if ' 1.00 0.00' in k and A>.2: return dict(kind='tyre',reps=6)
        if A>.2: return CHR
        if i in(141,): return dict(c=HX('#b9bcbf'),r=.28,m=.9)
        if A<.012: return dict(c=HX('#c9ccd0'),r=.16,m=1.)
        return dict(c=HX('#9a9da0'),r=.3,m=.88)
    if sat>.28 and lum>.12: # چراغ و راهنما
        return dict(c=HX('#c51212') if s[1]<.35*s[0] else HX('#e07a10'),r=.12,m=0)
    if own=='body':
        if k.startswith('254') and k.endswith('0.12 0.22'): return CHR if e[1]<.05 else dict(kind='paint')
        if k.endswith('0.12 1.00') and k.startswith('28,28') and A>.05: return dict(kind='paint',vis=2)
        if .08<abs(c[0]) and -.45<c[2]<-.34 and .64<c[1]<.72 and A>.055 and k.startswith('28'): return dict(kind='paint',vis=2)
        if k.endswith('1.00 0.00'): return dict(c=HX('#17171a'),r=.68,m=0) if A>.2 else dict(c=HX('#1b1b1d'),r=.75,m=0)
        if k.startswith('28') and k.endswith('0.12 0.00'): return BLK
        if k.startswith('254'): return CHR
        if c[2]<-.62 and c[1]>.5 and k.startswith('28') and A>.1: return BLK
        eng=c[1]<.76 and -.42<c[2]<.36
        if e[1]>.3 and c[1]<.5 and -.15<c[2]<.2 and A<.09: return CHR # لوله‌های اگزوز
        if A>.3 and c[2]<-.4 and c[1]<.4: return CHR # صداخفه‌کن
        if k.startswith('92,92,100') : return CHR
        if eng:
            if A>.13 and k.endswith('0.12 0.83') and k.startswith('28') and abs(c[0])>.12: return dict(c=HX('#bfc2c4'),r=.17,m=.95)
            if k.startswith(('89,89','111,111','139,139')): return dict(c=J('#8b8e91',.05),r=.36,m=.78)
            if k.startswith('28') and .5<c[1]<.63 and e[1]<.06: return dict(c=J('#7f8285',.05),r=.38,m=.75)
            if A>.4: return dict(c=HX('#6c6f72'),r=.42,m=.72)
            if A>.19 and k.startswith('28'): return dict(c=HX('#1c1d1f'),r=.55,m=0)
            if k.startswith('28'): return dict(c=J('#55585b'),r=.42,m=.65)
            return dict(c=J('#9c9fa2'),r=.28,m=.88)
        if k.startswith('32,32') or k.startswith('224'): return dict(c=HX('#c9ccd0'),r=.18,m=1.)
        if lum<.2: return dict(c=J('#1a1b1d'),r=.4,m=.3)
        return dict(c=J('#a9acb0'),r=.24,m=.92)
    # فرمان
    if k.startswith('254') and A>.05: return CHR
    if k.startswith('224'): return dict(c=HX('#a6a9ac'),r=.3,m=.9)
    if i==58 or k.startswith('166,159'): return dict(c=HX('#e6edf0'),r=.05,m=.25)
    if k.startswith('159,144'): return dict(c=HX('#c2c5c8'),r=.26,m=.92)
    if k.startswith('140,140'): return dict(c=HX('#dfe4e8'),r=.1,m=.9)
    if k.startswith('28') and k.endswith('0.12 0.65') and c[2]>.42 and c[1]>.95 and A>.06: return CHR
    if k.endswith('1.00 0.00'): return dict(c=HX('#19191b'),r=.75,m=0)
    if k.startswith('28') and k.endswith('0.12 0.83') and (A>.05 or max(e)>.12): return CHR if c[1]>.85 and abs(c[0])<.2 and A>.05 or e[0]>.4 else dict(c=HX('#17181a'),r=.3,m=.3)
    if lum<.2: return dict(c=J('#1a1b1d'),r=.36,m=.3)
    return dict(c=J('#c4c7ca',.06),r=.16,m=.95)
CFG=dict(st=(-.52,.02),box=(-1.13,.42,.52,1.07),rule=rule,ao=.3,tyre=('IRAN 021','130/90 R16',74,.6))
