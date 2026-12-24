# Builds the house furniture from MIT models (henry-luo/polyinterior) and CC0 scans (Poly Haven): composes sets,
# bakes ambient occlusion into vertices and packs every texture into one atlas.
# Usage: python -I build_home.py <polyhaven-root> <polyinterior-root> <labels-dir> <out-dir> [only,...]
import os,sys
SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_props.py')).read()
ONLYH=sys.argv[5].split(',') if len(sys.argv)>5 else None; sys.argv=sys.argv[:5]
exec(SRC.split('# ---- goods')[0].replace("1024]={}","1024]={}"))
exec('white='+SRC.split('\nwhite=')[1].split('\n')[0])
PK=SRC.split('# ---- pack atlases, bake AO, write glb')[1]
PR={}
def prop(n,f):
    if ONLYH and n not in ONLYH: return
    m=f(); PR[n]=('C',m); a,b=bbox(m); print(n,sum(len(p[0]) for p in m),'tri',np.round(a,2),np.round(b,2),flush=True)
pi2=pi/2
wal=tex('walnutC','teak_veneer',512,(132,84,54)); oakC=tex('oakC','oak_veneer_01',256,(214,184,146)); wht=tex('whtC','oak_veneer_01',128,(236,234,228)); blk=tex('blkC','oak_veneer_01',128,(44,42,42))
marb=tex('marbC','marble_01',256,(226,224,220))
gold=solid('goldC',(196,150,74),.28,.9); blackm=solid('blackm',(24,25,27),.4,.4); glow=solid('glowC',(255,236,204),.5); glass=solid('glassC',(150,176,184),.06,.3); mir=solid('mirC',(188,204,210),.05,.9); ink=solid('inkC',(12,13,16),.12,.2); leath=solid('leathC',(150,86,48),.42)
def fab(n,h,s=128): return tex('fab:'+n,'cotton_jersey',s,hexs(h))
cream=fab('cream','e8e0d2'); sand=fab('sand','cbb89b'); grey=fab('grey','8d9196'); char=fab('char','4b4f56'); teal=fab('teal','2f6a6c'); rust=fab('rust','a8502f'); navy=fab('navy','2b3a57'); sage=fab('sage','8a9a80'); wine=fab('wine','6d2430'); whtf=fab('whtf','f4f2ee')
IT=lambda n,t=1200,**k:ground(load(n,tris=t,size=128,**k))
fit=lambda m,w=None,h=None:(lambda a,b:xf(m,s=(w/(b[0]-a[0]) if w else h/(b[1]-a[1]))))(*bbox(m))
def pil(c,w=.5,h=.34,t=.15): # soft cushion standing on its edge
    f=lambda s:grid(lambda u,v:((u-.5)*w*(1-.10*math.sin(v*pi)),(v-.5)*h*(1-.10*math.sin(u*pi)),s*t/2*(math.sin(u*pi)*math.sin(v*pi))**.45),8,7,c,None,s<0)
    return f(1)+f(-1)
def lay(c,w,d,t): return xf(pil(c,w,d,t),0,t/2,0,0,1,-pi2)
def duvet(x0,x1,z0,z1,y,c,drop=.24,fold=None):
    f=lambda u,v:(x0+(x1-x0)*u,y+.075*(min(1,9*min(u,1-u)))**.5+.012*math.sin(u*11+v*7)*math.sin(v*17)-drop*(max(0,1-u*16)+max(0,1-(1-u)*16)),z1+(z0-z1)*v)
    o=grid(f,22,14,c)
    if fold: o+=grid(lambda u,v:(x0-.01+(x1-x0+.02)*u,y+.095+.02*math.sin(v*pi)-(drop*.9)*(max(0,1-u*16)+max(0,1-(1-u)*16)),z0+.34*(1-v)),22,3,fold)
    return o
def bedset(b,w,l,y,c,fold,acc,zh): # zh: head end z
    s=1 if zh>0 else -1; o=list(b)
    for x in(-w*.24,w*.24): o+=xf(pil(whtf,w*.42,.46,.2),x,y+.2,zh-s*.2,0 if s<0 else pi,1,-.95)+xf(pil(acc,w*.34,.36,.17),x,y+.2,zh-s*.42,0 if s<0 else pi,1,-.8)
    k=duvet(-w/2-.02,w/2+.02,-l/2+.62,l/2+.02,y,c,.24,fold); return o+(k if s<0 else xf(k,0,0,0,pi))
def beds(n,t,yf,c,fold,acc,**k):
    b=IT(n,t,**k); a,e=bbox(b); P=np.concatenate([p[0].reshape(-1,3) for p in b]); top=P[P[:,1]>e[1]*.93]; s=1 if top[:,2].mean()>0 else -1
    if s>0: b=xf(b,ry=pi)
    return b,a,e
books=[solid('bk%d'%i,hexs(h),.7) for i,h in enumerate(('7a2f2a','2d4a5e','c9b48a','3d5a46','20242c','a8793c','d9d3c6','5a3a5e'))]
def bookrow(w,h=.24,d=.17,seed=1):
    r=random.Random(seed); x=0; o=[]
    while x<w-.03:
        t=r.uniform(.022,.05); hh=h*r.uniform(.78,1); o+=box(x,0,-d/2,x+t-.002,hh,d/2*r.uniform(.8,1),r.choice(books)); x+=t
        if r.random()<.10: x+=.07
    return xf(o,-w/2)
def shelfy(m): # heights of flat horizontal faces
    P=np.concatenate([p[0] for p in m]); N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); A=np.linalg.norm(N,axis=1); up=(N[:,1]/np.maximum(A,1e-9)>.95); y=P[up][:,:,1].mean(1); h=np.round(y,2); return sorted(set(k for k in h if A[up][h==k].sum()>.12))
# ---- seats
prop('sofa1',lambda:IT('low-sofa',1700)+xf(pil(sand),-.72,.6,.02,.25,1,-.3)+xf(pil(rust,.42,.32),.74,.6,.03,-.3,1,-.3))
prop('sofa2',lambda:IT('roll-sofa',1900)+xf(pil(teal),-.7,.64,.05,.2,1,-.3)+xf(pil(sage,.44,.34),.72,.64,.05,-.25,1,-.3))
prop('sofa3',lambda:IT('chesterfield',2700))
def corner():
    f=[('hide',(grey,1.1))]; a=IT('low-sofa',1500,over=dict(f),key='lsg'); b=xf(a,s=(.86,1,1)); o=xf(a,0,0,0)+xf(b,-1.02,0,.98,pi2)
    return ground(o+xf(pil(navy),.7,.6,.02,-.25,1,-.3)+xf(pil(sand),-.5,.6,.02,.1,1,-.3)+xf(pil(rust,.42,.32),-1.0,.6,1.5,pi2-.2,1,-.3))
prop('sofa4',corner)
prop('arm1',lambda:IT('swivel',1500)); prop('arm2',lambda:IT('wing',1500)); prop('arm3',lambda:IT('swivel',1500,over={'(?i)cloth':(char,1.6)},key='sw2'))
prop('pouf',lambda:IT('ottoman',500))
# ---- beds
def b1(): b,a,e=beds('slat-bed',900,0,0,0,0); return bedset(b,1.5,2.0,.5,navy,whtf,sand,-1.0)
def b2(): b,a,e=beds('padded-bed',1200,0,0,0,0); return bedset(b,1.6,2.0,.52,cream,whtf,rust,-1.0)
def b3(): b,a,e=beds('sleigh',1500,0,0,0,0); return bedset(b,1.6,2.0,.56,sage,whtf,cream,-1.0)
def b4(): b,a,e=beds('round-bed',1500,0,0,0,0); return bedset(b,1.62,1.75,.5,cream,whtf,navy,-.72)
def b5(): b,a,e=beds('four-poster',2000,0,0,0,0); return bedset(b,1.62,2.0,.58,wine,whtf,cream,-1.0)
for n,f in(('bed1',b1),('bed2',b2),('bed3',b3),('bed4',b4),('bed5',b5)): prop(n,f)
prop('side1',lambda:(lambda b:b+xf(IT('pleated',450),0,bbox(b)[1][1],0))(IT('bedside',420)))
prop('side2',lambda:(lambda b:b+xf(IT('mushroom',380),0,bbox(b)[1][1],0))(IT('bedside',420,over={'.*':(wal,1.4)},key='bsw')))
# ---- storage
prop('ward1',lambda:IT('sliding-wardrobe',900)); prop('ward2',lambda:IT('fluted-wardrobe',1100)); prop('ward3',lambda:IT('armoire',1000))
prop('chest1',lambda:(lambda b:b+xf(IT('opal',260),-.5,bbox(b)[1][1],0)+xf(bookrow(.4),.35,bbox(b)[1][1],0))(IT('chest',900)))
prop('cred',lambda:(lambda b:b+xf(IT('mushroom',380),.55,bbox(b)[1][1],0))(IT('credenza',900)))
prop('hutch',lambda:IT('hutch',1000))
def full(n,t,w,d,seed,**k):
    b=IT(n,t,**k); a,e=bbox(b); o=list(b)
    for i,y in enumerate(shelfy(b)):
        if y>e[1]-.15 or y<.03: continue
        o+=xf(bookrow(w*(.9 if i%2 else .55),.23,d,seed+i),(0 if i%2 else (-1)**(i//2)*w*.2),y+.004,0)
    return o
prop('books1',lambda:full('library',500,.68,.19,3)); prop('books2',lambda:full('etagere',700,.8,.2,21))
# ---- tables
prop('ct1',lambda:IT('ellipse',500)+xf(IT('deco-books',160),0,bbox(IT('ellipse',500))[1][1],0,.3,.6))
prop('ct2',lambda:IT('kidney',500))
prop('ct3',lambda:box(-.65,.3,-.4,.65,.36,.4,marb)+box(-.6,.0,-.35,-.57,.3,.35,gold)+box(.57,0,-.35,.6,.3,.35,gold)+box(-.57,0,-.35,.57,.02,.35,gold)+xf(bookrow(.2),-.2,.36,.1,.3)+xf(lathe([(0,0),(.09,.0),(.12,.05),(.1,.07)],14,gold),.25,.36,0))
def dine(tb,ch,n,tw,ends=False):
    t=tb(); a,b=bbox(t); o=list(t); c=ch(); k=n//2 if not ends else (n-2)//2; dz=b[2]+.16
    for i in range(k):
        x=(i-(k-1)/2)*(tw/k); o+=xf(c,x,0,-dz,0)+xf(c,x,0,dz,pi)
    if ends: o+=xf(c,a[0]-.16,0,0,pi2)+xf(c,b[0]+.16,0,0,-pi2)
    top=b[1]; bowl=lathe([(0,.0),(.07,0),(.17,.07),(.16,.075),(.06,.02),(0,.02)],14,white); return o+xf(bowl,0,top,0)
prop('din1',lambda:(lambda t,c:t+sum([xf(c,math.sin(k*pi2)*.72,0,math.cos(k*pi2)*.72,k*pi2+pi) for k in range(4)],[])+xf(lathe([(0,.0),(.07,0),(.17,.07),(.16,.075),(.06,.02),(0,.02)],14,gold),0,bbox(t)[1][1],0))(IT('tulip-table',500),IT('cross-back',420)))
prop('din2',lambda:dine(lambda:IT('trestle',400),lambda:IT('parsons',360),6,1.75))
prop('din3',lambda:dine(lambda:box(-1.4,.7,-.52,1.4,.76,.52,marb)+box(-.9,0,-.3,-.82,.7,.3,gold)+box(.82,0,-.3,.9,.7,.3,gold)+box(-.82,.1,-.02,.82,.16,.02,gold),lambda:IT('parsons',360,over={'(?i)graphite':(cream,1.5)},key='pc2'),8,2.4,True))
# ---- kitchen
def cab(x0,x1,y0,y1,z0,z1,c,top=None,n=None,hand=None):
    o=box(x0,y0,z0,x1,y1,z1-.022,c,.9); n=n or max(1,round((x1-x0)/.6)); w=(x1-x0)/n
    for i in range(n): a=x0+i*w; o+=box(a+.004,y0+.006,z1-.022,a+w-.004,y1-.006,z1,c,.9); o+=box(a+w*.2,(y1-.05 if y0<.5 else y0+.03),z1,a+w*.8,(y1-.035 if y0<.5 else y0+.045),z1+.018,hand or gold)
    return o
def kit(w,c,c2,top,hood=True):
    z0,z1=-.3,.3; o=box(-w/2,0,z0,w/2,.1,z1-.06,blackm)+cab(-w/2,w/2,.1,.88,z0,z1,c)+box(-w/2-.01,.88,z0,w/2+.01,.92,z1+.02,top,.5)+box(-w/2,.92,z0,w/2,1.48,z0+.015,top,.5)
    o+=xf(IT('cooktop',420),-w*.22,.92,.0)+xf(IT('oven',380),-w*.22,.24,.02,0,(.98,.98,.99)); s=w*.22
    o+=box(s-.3,.921,-.18,s+.3,.926,.2,blackm)+box(s-.27,.93,-.15,s+.27,.932,.17,steel)+tube((s,.92,-.22),(s,1.22,-.22),.014,chrome)+tube((s,1.22,-.22),(s,1.24,-.02),.012,chrome)+tube((s,1.24,-.02),(s,1.17,-.01),.011,chrome)
    o+=cab(-w/2+(.0),-w*.22-.32,1.5,2.2,z0,.05,c2)+cab(-w*.22+.32,w/2,1.5,2.2,z0,.05,c2)+box(-w*.22+.33,1.488,z0+.02,w/2,1.5,.0,glow)
    if hood: o+=box(-w*.22-.3,1.58,z0,-w*.22+.3,1.66,.12,blackm)+box(-w*.22-.14,1.66,z0,-w*.22+.14,2.2,-.02,blackm)
    return o+xf(IT('coffee',220),w*.42,.92,-.05)
prop('kit1',lambda:kit(2.6,wht,wht,oakC)); prop('kit2',lambda:kit(3.4,wal,blackm,marb)); prop('kit3',lambda:kit(4.2,blkC if 0 else blk,wal,marb))
prop('fridge',lambda:IT('fridge',420)); prop('fridge2',lambda:xf(IT('fridge',420),-.31)+xf(IT('fridge',420),.31))
def isl(c,top,st,w=2.4):
    s=IT('counter',330) if st else IT('saddle-stool',300); return box(-w/2+.05,0,-.35,w/2-.05,.1,.3,blackm)+cab(-w/2,w/2,.1,.88,-.4,.32,c)+box(-w/2-.03,.88,-.42,w/2+.03,.94,.62,top,.4)+sum([xf(s,(k-1)*.72,0,.74,pi) for k in range(3)],[])+xf(lathe([(0,.0),(.09,0),(.2,.08),(.19,.085),(.07,.02),(0,.02)],16,gold),.5,.94,0)
prop('isl1',lambda:isl(wht,oakC,0,2.2)); prop('isl2',lambda:isl(blk,marb,1,2.7))
# ---- bath
prop('tub',lambda:IT('tub',900)); prop('wc',lambda:IT('wc',800)); prop('washer',lambda:IT('washer',500))
prop('basin',lambda:(lambda b:b+xf(box(-.3,1.15,0,.3,1.95,.02,mir)+box(-.32,1.13,-.002,.32,1.97,.012,blackm),0,0,bbox(b)[0][2]))(IT('basin',700)))
prop('vanity',lambda:cab(-.7,.7,.35,.8,-.26,.24,wal)+box(-.72,.8,-.27,.72,.85,.26,marb,.5)+sum([xf(lathe([(0,.0),(.12,0),(.2,.11),(.19,.115),(.11,.015),(0,.015)],18,white),x,.85,.0)+tube((x,.85,-.2),(x,1.08,-.2),.012,gold)+tube((x,1.08,-.2),(x,1.07,-.06),.011,gold) for x in(-.34,.34)],[])+xf(lathe([(0,0),(.52,0),(.52,.012),(0,.012)],36,mir),0,1.62,-.25,0,1,pi2)+xf(lathe([(.51,0),(.545,0),(.545,.03),(.51,.03)],36,gold),0,1.62,-.255,0,1,pi2))
prop('shower',lambda:(lambda s:box(-.5,0,-.5,.5,.05,.5,white)+xf(s,0,.35,-.5-bbox(s)[0][2])+box(-.5,.05,.48,.5,2.05,.495,glass)+box(-.5,2.05,.475,.5,2.08,.5,blackm)+box(-.5,.05,.475,-.48,2.05,.5,blackm)+box(.48,.05,.475,.5,2.05,.5,blackm))(IT('shower',700)))
prop('rail',lambda:xf(IT('rack',600),0,.55)+xf(lay(teal,.42,.6,.03),0,1.35,.06,0,1,pi2))
# ---- lamps
prop('lamp1',lambda:IT('torchere',420)); prop('lamp2',lambda:IT('cluster',650)); prop('lamp3',lambda:IT('easel',520))
hang=lambda n,t,w:(lambda m:xf(m,0,-bbox(m)[1][1],0))(fit(IT(n,t),w=w))
prop('hang1',lambda:lathe([(0,-.05),(.34,-.05),(.34,-.0)],24,gold)+lathe([(.33,-.24),(.33,-.05)],24,cream)+xf(lathe([(0,0),(.32,0)],24,glow),0,-.235,0,0,1,pi)); prop('hang2',lambda:hang('ring-light',620,.95)); prop('hang3',lambda:hang('sputnik',900,1.0)); prop('hang4',lambda:hang('island',260,1.5)); prop('hang5',lambda:hang('candelabra',900,.95))
prop('scon',lambda:(lambda m:xf(m,0,0,-bbox(m)[0][2]))(IT('globe-sconce',340)))
# ---- rugs, art, plants, leisure
flat=lambda n,w,s=256:(lambda m:fit(m,w=w))(ground(load(n,tris=500,size=s)))

def farsh(name,F,A,B,C,D,W=512): # Persian carpet: medallion, corners, vine border
    S=W*2; im=Image.new('RGB',(S,S),B); d=ImageDraw.Draw(im); r=random.Random(name)
    def flower(x,y,q,c1,c2):
        for k in range(8): a=k*pi/4; d.ellipse((x+math.cos(a)*q-q*.55,y+math.sin(a)*q-q*.55,x+math.cos(a)*q+q*.55,y+math.sin(a)*q+q*.55),fill=c1)
        d.ellipse((x-q*.55,y-q*.55,x+q*.55,y+q*.55),fill=c2)
    e=S*.02
    for k,(m,c) in enumerate(((.0,C),(.012,A),(.03,C),(.036,B),(.145,C),(.152,A),(.17,C),(.176,F))): d.rectangle((S*m,S*m,S-S*m,S-S*m),fill=c)
    n=11
    for k in range(n):
        t=S*(.09+.82*k/(n-1)); q=S*(.022 if k%2 else .03)
        for x,y in((t,S*.09),(t,S*.91),(S*.09,t),(S*.91,t)): flower(x,y,q*.62,A if k%2 else C,D)
    for k in range(260): # scattered blossoms, mirrored four ways
        x,y=r.uniform(.19,.5),r.uniform(.19,.5); c=r.choice((A,C,D,B)); q=S*r.uniform(.003,.008)
        for X in(x,1-x):
            for Y in(y,1-y): d.ellipse((X*S-q,Y*S-q,X*S+q,Y*S+q),fill=c)
    def star(R,c,lobes,amp): d.polygon([(S/2+math.cos(a)*R*(1+amp*abs(math.cos(lobes*a/2)))*.86,S/2+math.sin(a)*R*(1+amp*abs(math.cos(lobes*a/2)))*1.0) for a in [i/360*2*pi for i in range(360)]],fill=c)
    for R,c in((.215,C),(.205,B),(.15,C),(.143,A),(.085,C),(.079,F),(.04,D)): star(S*R,c,16,.16)
    for k in range(16): a=k*pi/8; flower(S/2+math.cos(a)*S*.158,S/2+math.sin(a)*S*.182,S*.009,D,C)
    for cx,cy in((.176,.176),(.824,.176),(.176,.824),(.824,.824)):
        for R,c in((.15,C),(.141,B),(.09,C),(.083,A),(.04,D)):
            P=[(cx*S,cy*S)]+[(cx*S+(1 if cx<.5 else -1)*math.cos(a)*R*S*(1+.1*math.cos(a*12)),cy*S+(1 if cy<.5 else -1)*math.sin(a)*R*S*(1+.1*math.cos(a*12))) for a in [i/40*pi2 for i in range(41)]]; d.polygon(P,fill=c)
    im=im.resize((W,W),Image.LANCZOS); a=np.asarray(im).astype(float); g=np.random.default_rng(3).normal(0,6,(W,W,1)); a=a+g; a[::2]*=.96; CELL[name]=dict(size=W,col=Image.fromarray(np.clip(a,0,255).astype('uint8')),orm=(.95,0),nor=None); return name
def rug(c,w,d,e): return box(-w/2,0,-d/2,w/2,.012,d/2,e)+quad((-w/2,.014,d/2),(w/2,.014,d/2),(w/2,.014,-d/2),(-w/2,.014,-d/2),c)
def rrug(c,R):
    o=lathe([(R,0),(R,.012)],40,sand)
    for i in range(40): a,b=[(k/40)*2*pi for k in(i,i+1)]; P=[(0,.014,0),(math.sin(a)*R,.014,math.cos(a)*R),(math.sin(b)*R,.014,math.cos(b)*R)]; o+=[(np.array([P]),np.tile(np.array([0,1.,0]),(1,3,1)),np.array([[(.5+p[0]/R*.31,.5-p[2]/R*.31) for p in P]]),c)]
    return o
prop('rug1',lambda:rug(farsh('farshR',(134,28,34),(28,38,66),(28,38,66),(226,204,164),(188,132,70)),3.3,2.3,sand)); prop('rug2',lambda:rrug(farsh('farshB',(38,62,92),(150,62,48),(214,196,160),(236,226,204),(176,134,78)),1.35)); prop('rug3',lambda:flat('hide-rug',1.8))
def plain(c,e,w=3.2,d=2.3): return box(-w/2,0,-d/2,w/2,.012,d/2,e)+quad((-w/2+.09,.014,d/2-.09),(w/2-.09,.014,d/2-.09),(w/2-.09,.014,-d/2+.09),(-w/2+.09,.014,-d/2+.09),c)
prop('rug4',lambda:plain(cream,sand)); prop('rug5',lambda:plain(char,blackm))
def paint(i,W=384):
    r=np.random.default_rng(40+i); im=Image.new('RGB',(W,W)); d=ImageDraw.Draw(im); L=[((236,226,208),(168,80,47),(32,58,72),(205,160,92)),((28,33,44),(196,150,74),(226,219,206),(74,104,112)),((222,214,200),(94,112,92),(172,132,96),(48,52,50)),((240,236,228),(22,24,28),(150,40,34),(190,182,168))][i%4]
    d.rectangle((0,0,W,W),fill=L[0])
    if i%4==0:
        for k in range(5): y=W*(.42+.13*k); pts=[(x,y+18*math.sin(x/47+k*1.7)+12*math.sin(x/21+k)) for x in range(0,W+8,8)]; d.polygon([*pts,(W,W),(0,W)],fill=tuple(int(a*(1-k/6)+b*k/6) for a,b in zip(L[1],L[2])))
        d.ellipse((W*.58,W*.12,W*.8,W*.34),fill=L[3])
    elif i%4==1:
        for k in range(9): a=r.uniform(0,W,2); s=r.uniform(40,170); d.arc((a[0]-s,a[1]-s,a[0]+s,a[1]+s),r.uniform(0,360),r.uniform(361,620),fill=L[1+k%3],width=int(r.uniform(5,26)))
    elif i%4==2:
        for k in range(7): x=W*(.08+.13*k); h=r.uniform(.35,.85)*W; d.rounded_rectangle((x,W-h,x+W*.11,W+40),28,fill=L[1+k%3])
    else:
        d.ellipse((W*.2,W*.18,W*.74,W*.72),fill=L[1]); d.rectangle((W*.48,W*.4,W*.88,W*.56),fill=L[2]); d.line((W*.1,W*.86,W*.92,W*.74),fill=L[3],width=16)
    im=im.filter(ImageFilter.GaussianBlur(.8)); a=np.asarray(im).astype(float)+r.normal(0,5,(W,W,1)); CELL['art%d'%i]=dict(size=256,col=Image.fromarray(np.clip(a,0,255).astype('uint8')),orm=(.75,0),nor=None); return 'art%d'%i
def art(i,w,h,fr): c=paint(i); return box(-w/2-.03,-h/2-.03,0,w/2+.03,h/2+.03,.03,fr)+quad((-w/2,-h/2,.032),(w/2,-h/2,.032),(w/2,h/2,.032),(-w/2,h/2,.032),c)
prop('art1',lambda:art(0,1.5,1.0,blackm)); prop('art2',lambda:art(1,1.1,1.1,gold)); prop('art3',lambda:xf(art(2,.7,.95,blackm),-.45)+xf(art(3,.7,.95,blackm),.45)); prop('sun',lambda:xf(lathe([(0,.02),(.26,.02),(.26,0)],28,mir),0,0,0,0,1,pi2)+xf(lathe([(.255,0),(.255,.035),(.29,.035),(.29,0)],28,gold),0,0,0,0,1,pi2)+sum([tube((math.cos(a)*.28,math.sin(a)*.28,.012),(math.cos(a)*(.56 if k%2 else .46),math.sin(a)*(.56 if k%2 else .46),.012),.007,gold,4) for k in range(36) for a in [k*pi/18]],[])); prop('mirror',lambda:(lambda m:fit(m,h=1.85))(IT('arch',240)))
prop('curt',lambda:(lambda m:xf(m,0,0,0,0,(1.35,1.12,1)))(IT('curtain',700,over={'(?i)(fab|curt|linen|velvet|cloth)':(sand,1.2)},key='cur2')))
prop('plant1',lambda:fit(ground(ph('potted_plant_02',tris=2300,size=256)),h=1.55)); prop('plant2',lambda:ground(ph('potted_plant_02',tris=2300,size=256)))
def tvset(b,w,extra=()):
    t=fit(IT('television',300),w=w); a,e=bbox(b); return b+xf(t,0,e[1],-.02)+list(extra)
prop('tv1',lambda:tvset(IT('tv-unit',650),1.15))
def tv2():
    o=cab(-1.4,1.4,.12,.48,-.22,.2,wal,n=4)+box(-1.42,.48,-.23,1.42,.51,.21,marb,.4)+box(-1.3,0,-.18,1.3,.12,.12,blackm); W2=1.85; H=W2*.565; y=.78
    CELL['tvpic']=dict(size=256,col=Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','launch.webp')).convert('RGB'),orm=(.15,0),nor=None)
    o+=box(-W2/2-.02,y-.02,-.22,W2/2+.02,y+H+.02,-.18,blackm)+quad((-W2/2,y,-.178),(W2/2,y,-.178),(W2/2,y+H,-.178),(-W2/2,y+H,-.178),'tvpic'); s=IT('speaker-box',300); return o+xf(s,-1.75,0,0)+xf(s,1.75,0,0)
prop('tv2',tv2)
prop('desk1',lambda:(lambda t:t+xf(IT('ultrawide',420),0,bbox(t)[1][1],-.12)+xf(IT('director',900),.1,0,.72,pi-.25))(IT('lift-desk',500)))
prop('desk2',lambda:IT('deco-vanity',900)); prop('piano',lambda:IT('upright-piano',1500)+xf(IT('piano-bench',400),0,0,.75)); prop('pool',lambda:IT('billiards',1500)); prop('ping',lambda:IT('ping-pong',500)); prop('bar',lambda:IT('deco-bar',900))
prop('gym',lambda:IT('weight-bench',500)+xf(IT('barbell',500),0,.0,-.75)); prop('music',lambda:(lambda b:b+xf(IT('turntable',500),0,bbox(b)[1][1],0))(IT('vinyl-rack',400))); prop('div1',lambda:IT('slat-divider',500)); prop('sculp',lambda:box(-.17,0,-.17,.17,.8,.17,marb)+xf(lathe([(0,0),(.05,0),(.03,.05),(.12,.2),(.16,.32),(.1,.45),(.03,.52),(.06,.58),(0,.6)],20,gold),0,.8,0))
def fire():
    o=box(-1.0,0,-.3,1.0,2.6,.12,marb,.45); o+=box(-.75,.35,.12,.75,1.0,.125,ink)+box(-.79,.31,.12,.79,.35,.15,gold)+box(-.79,1.0,.12,.79,1.04,.15,gold)+box(-.79,.31,.12,-.75,1.04,.15,gold)+box(.75,.31,.12,.79,1.04,.15,gold)
    c=[solid('fl1',(255,176,64),1),solid('fl2',(255,112,28),1)]
    for k in range(9): x=-.6+k*.15; h=.2+.16*abs(math.sin(k*2.1)); o+=quad((x-.08,.37,.128+.001*k),(x+.08,.37,.128+.001*k),(x+.012,.37+h,.128+.001*k),(x-.012,.37+h,.128+.001*k),c[k%2])
    return o+box(-.7,.35,.126,.7,.38,.14,blackm)
prop('fire',fire)
prop('sunb',lambda:ground(xf(box(-.34,.3,-.95,.34,.36,.45,oakC)+xf(box(-.34,0,-.35,.34,.06,.35,oakC),0,.44,-.42*2-.02,0,1,1.0) if 0 else box(-.36,.26,-1.0,.36,.32,1.0,oakC)+box(-.33,.0,-.9,-.27,.26,-.84,oakC)+box(.27,.0,-.9,.33,.26,-.84,oakC)+box(-.33,.0,.8,-.27,.26,.86,oakC)+box(.27,.0,.8,.33,.26,.86,oakC)+xf(lay(cream,.68,1.35,.12),0,.31,.28)+xf(lay(cream,.68,.75,.12),0,.52,-.68,0,1,.62)+xf(lay(teal,.5,.22,.1),0,.66,-.72,0,1,.62))))
prop('patio',lambda:(lambda t,c:t+xf(c,-.95,0,0,pi2)+xf(c,.95,0,0,-pi2))(fit(IT('shelf-table',200),w=.8),xf(IT('rail',700),s=1.0)))
for k,c in CELL.items(): # flat materials need few pixels
    if c['size']>64 and k not in('tvpic','farshR','farshB') and not k.startswith('art'):
        a=np.asarray(c['col'].convert('RGB').resize((c['size'],)*2,Image.LANCZOS)).astype(float); b=np.asarray(c['col'].convert('RGB').resize((c['size']//2,)*2,Image.LANCZOS).resize((c['size'],)*2,Image.BICUBIC)).astype(float); e=math.sqrt(((a-b)**2).mean())
        while c['size']>32 and e<1.8: c['size']//=2; a=np.asarray(c['col'].convert('RGB').resize((c['size'],)*2,Image.LANCZOS)).astype(float); b=np.asarray(c['col'].convert('RGB').resize((c['size']//2,)*2,Image.LANCZOS).resize((c['size'],)*2,Image.BICUBIC)).astype(float); e=math.sqrt(((a-b)**2).mean())
exec(PK.replace("sz=dict(A=4096,B=4096)","sz=dict(C=2048)").replace("[dict(name='A',pbrMetallicRoughness={}),dict(name='B',pbrMetallicRoughness={})]","[dict(name='C',pbrMetallicRoughness={})]").replace("'AB'.index(at","'C'.index(at").replace("/props.raw.glb","/home.raw.glb").replace("props_{at}","home_{at}"))
