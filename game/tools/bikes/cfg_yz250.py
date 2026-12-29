from build2 import *
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']; own=q['own']; A=q['area']
    if k=='uv':
        if own=='body' and A>.26 and .10<abs(c[0])<.18 and c[1]>.7: return dict(kind='paint',r=.35)
        if own=='body' and A>.25 and c[1]>.9 and c[2]<-.7: return dict(kind='paint',r=.35)
        if own=='body' and A>.28 and abs(c[0])<.02 and .85<c[1]<.93 and c[2]>.05: return dict(c=HX('#1a1b1e'),r=.4,m=0)
        if own=='steer' and A>.2 and e[2]>.5: return dict(kind='paint',r=.35)
        if own=='steer' and .11<A<.14 and e[1]>.24 and e[2]<.08: return dict(kind='plate',front=1)
        if own=='body' and A>.3 and c[1]>.95 and abs(c[0])<.02: return dict(c=HX('#17171a'),r=.8,m=0)
        return dict(kind='tx')
    return dict(c=HX('#c6c9cc') if not k.startswith('228') else HX('#c39a45'),r=.22,m=.95)
CFG=dict(box=(-1.09,.90,.56,1.05),rule=rule,ao=.34)
