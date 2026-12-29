from build2 import *
def rule(q):
    k,i,c,e=q['key'],q['id'],q['cen'],q['ext']
    if k=='uv': return dict(kind='tx')
    if c[2]<-.85: return dict(c=HX('#c21414') if srgb(q['C'].mean(0))[0]>.25 else HX('#1a1b1d'),r=.15,m=0)
    return dict(c=q['C'],r=.4,m=.1)
CFG=dict(box=(-1,1,0,1),rule=rule,ao=.5,tx=(.34,.12))
