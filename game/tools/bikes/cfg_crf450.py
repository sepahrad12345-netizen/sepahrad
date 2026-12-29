from build2 import *; import zlib
V=250 if '250' in sys.argv[1] else 450
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; h=(zlib.crc32(str(i).encode())%1000)/1000; J=lambda hx,a=.12: np.array(HX(hx))*(1+(h-.5)*2*a); own=q['own']; A=q['area']
    if k=='uv':
        if i==281: return dict(kind='plate',front=1)
        if i==908: return dict(c=HX('#17171a'),r=.78,m=0)
        return dict(kind='paint',r=.35)
    if own.startswith('wheel'):
        H=q['hub'][own]; rad=np.hypot(c[1]-H[1],c[2]-H[2])
        if k.startswith('28') and k.endswith('1.00 0.00'): return dict(c=J('#2b2a29',.08),r=.92,m=0) # لاستیک خاردار
        if k.startswith('132,81'): return dict(c=J('#b8892f',.06),r=.3,m=.95,**({'own':'body'} if rad>.16 and A<.01 else {}))
        if k.startswith('131'): return dict(c=HX('#c3c6ca'),r=.28,m=.92)
        if k.startswith('147'): return dict(c=J('#8f9295'),r=.38,m=.85)
        if A>.1: return dict(c=HX('#1a1b1d'),r=.35,m=.55)
        if A<.004: return dict(c=HX('#b4b7ba'),r=.25,m=.95)
        return dict(c=HX('#c0151b') if V==450 else HX('#2a2b2e'),r=.35,m=.75)
    if k.startswith('147,144'):
        if own=='steer': return dict(c=J('#8d9093'),r=.36,m=.85) if i!=261 else dict(c=HX('#2a2b2e'),r=.4,m=.6)
        if i in(676,): return dict(c=HX('#b2b5b8'),r=.36,m=.88) # قاب آلومینیومی
        if i in(671,898): return dict(c=HX('#a7aaad'),r=.34,m=.88)
        if i==696: return dict(c=HX('#6b6e71'),r=.48,m=.7)
        if i==740: return dict(c=HX('#a88f63'),r=.4,m=.8) if V==450 else dict(c=HX('#54575a'),r=.42,m=.75)
        return dict(c=J('#7c7f82',.2),r=.42,m=.78)
    if k.startswith('132,81'): return dict(c=HX('#b8862c'),r=.2,m=.95) if A>.05 else dict(c=J('#b8892f',.06),r=.3,m=.95)
    if k.startswith('90,72'): return dict(c=J('#8f8a86',.06),r=.27,m=.94) if '0.40' in k else dict(c=lambda P: np.array(lin('#9a8573'))*np.ones((len(P),1)),r=.26,m=.94)
    if k.startswith('37,37'): return dict(c=HX('#19191b'),r=.45,m=.3) if i==663 else dict(c=HX('#55585b'),r=.45,m=.7)
    if k.startswith('233') or k.startswith('217'): return dict(c=HX('#c2171d') if V==450 else HX('#cfd1d2'),r=.35,m=.05)
    if k.startswith('171'): return dict(c=HX('#c3c6c9'),r=.25,m=.95)
    if k.endswith('0.12 0.00') and own=='steer': return dict(c=HX('#d0d3d6'),r=.12,m=1.)
    if ' 0.32 ' in k: return dict(c=J('#1b1c1e'),r=.55,m=.1)
    if ' 1.00 ' in k: return dict(c=J('#18181a'),r=.8,m=0)
    return dict(c=J('#1d1e20'),r=.4,m=.4)
CFG=dict(box=(-1.06,.97,.60,1.03),rule=rule,ao=.3)
