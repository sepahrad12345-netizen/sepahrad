# عکس‌های اسکن‌شده (CC0) و نماهای رندرشده → webp بازی. رنگ، نرمال، و orm (سبز: زبری، آبی: فلزی)
# Usage: python -I pack_tex.py <zuujis-cc0> <facade-dir> <tree-dir> <assets/tex> [all|names…]
import sys,glob,os,random
import numpy as np
from PIL import Image,ImageFilter,ImageEnhance
Z,FB,TR,OUT=sys.argv[1:5]; WANT=sys.argv[5:] or ['all']; R=random.Random(3)
want=lambda k:'all' in WANT or k in WANT
def save(im,n,q=84,**k): im.save(f'{OUT}/{n}.webp',quality=q,method=5,**k)
def find(n,k):
    for r in('2k','1k'):
        for p in sorted(glob.glob(f'{Z}/polyhaven-textures-*/{n}/{r}/*{k}*')): return p
# نام بازی: (اسکن، اندازه، اشباع، روشنی، ضرب رنگ)
G=dict(g_asphalt=('asphalt_pit_lane',1024,.35,1.75,(1,1,1)),g_walk=('concrete_pavement_02',1024,.45,1.45,(1,.99,.96)),g_paver=('rectangular_paving',1024,.75,1.35,(1,.97,.93)),g_yard=('concrete_pavement',1024,.4,1.4,(1,.99,.96)),
 g_marble=('marble_01',1024,.4,1.28,(1,.99,.97)),g_roof=('concrete_floor_worn_001',1024,.3,1.5,(1,.99,.97)),g_grass=('leafy_grass',1024,.85,.92,(.80,1.0,.62)),g_tile=('large_floor_tiles_02',1024,.35,2.0,(1.03,1,.95)),g_floor=('garage_floor',1024,.25,1.45,(1,1,1)),
 g_wood=('laminate_floor_02',1024,.9,1.1,(1,1,1)),g_inwall=('painted_plaster_wall',1024,.2,1.35,(1,.99,.97)),g_metal=('box_profile_metal_sheet',1024,0,4.2,(1,1.02,1.03)),g_rock=('aerial_rocks_02',1024,.45,1.12,(1.04,1,.94)),g_dry=('aerial_grass_rock',1024,.55,1.25,(1.18,1,.86)),g_sand=('aerial_sand',1024,.8,1.12,(1.04,1,.9)),g_dirt=('dirt',1024,.7,1.5,(1,1,1)),g_palm=('palm_bark',512,.6,1.3,(1,1,1)))
G.update(w_brick=('red_brick_03',1024,1.0,1.0,(1,1,1)),w_white=('whitewashed_brick',1024,.75,1.15,(1,.99,.96)),w_tile=('long_white_tiles',1024,.35,1.25,(1,1,1)),w_conc=('concrete_wall_008',1024,.35,1.05,(1,1,.99)),w_walnut=('american_walnut_veneer',1024,1,.72,(1.22,.92,.70)),g_parquet=('herringbone_parquet',1024,.8,1.0,(1,.98,.95)))
if want('palm'):
    from PIL import ImageDraw; W,H=1024,2048; im=Image.new('RGBA',(W,H),(74,92,42,0)); d=ImageDraw.Draw(im); q=random.Random(4)
    for i in range(150):
        f=i/149; y=H*(.985-f*.95); l=W*.47*min(1,.35+f*3.2)*(1-max(0,f-.45)/.55*.72)
        for s in(-1,1):
            l2=l*q.uniform(.86,1.04); up=H*(.05+.055*f)*q.uniform(.8,1.25); sag=q.uniform(-.02,.05)*H*.4; v=q.uniform(.72,1.18); dry=q.random()<.05; c=(150*v,128*v,70*v) if dry else (72*v,94*v+6,40*v); pts=[]; wd=q.uniform(8,12)
            P=[(W/2+s*l2*t,y-up*t**.8+sag*t*t) for t in np.linspace(0,1,9)]
            for j in range(8):
                w0=wd*(1-abs(j/8-.3)*1.15); w1=wd*(1-abs((j+1)/8-.3)*1.15)*(j<7); a,b=P[j],P[j+1]; sh=.82+.32*j/8
                d.polygon([(a[0],a[1]-w0),(b[0],b[1]-w1),(b[0],b[1]),(a[0],a[1])],fill=tuple(int(min(255,x*sh*1.12)) for x in c)+(255,)); d.polygon([(a[0],a[1]),(b[0],b[1]),(b[0],b[1]+w1*.8),(a[0],a[1]+w0*.8)],fill=tuple(int(min(255,x*sh*.74)) for x in c)+(255,))
    d.polygon([(W/2-13,H),(W/2+13,H),(W/2+3,H*.03),(W/2-3,H*.03)],fill=(142,136,78,255)); d.polygon([(W/2-13,H),(W/2-3,H),(W/2-1,H*.03),(W/2-3,H*.03)],fill=(108,104,58,255)); save(im.resize((512,1024),Image.LANCZOS),'t_palm',86,exact=True)
for k,(n,s,sat,br,t) in G.items():
    if not want(k): continue
    c=Image.open(find(n,'_diff_')).convert('RGB').resize((s,s),Image.LANCZOS); a=np.asarray(c).astype('f4'); g=a.mean(2,keepdims=True); a=(g+(a-g)*sat)*br*np.array(t)
    if k=='g_grass': m=a.mean((0,1)); g=a.mean(2,keepdims=True); a=a*.62+.38*g*np.array([.86,1.08,.58])
    a=255*(1-np.exp(-np.maximum(a,0)/255*1.35))/(1-np.exp(-1.35)) if br>1.3 else a
    save(Image.fromarray(a.clip(0,255).astype('u1')),k); nf=find(n,'nor_gl'); nr=Image.open(nf); nr=nr.convert('RGB') if nr.mode!='I;16' else nr; save(nr.resize((s,s),Image.LANCZOS),k+'_nor',80); af=find(n,'_arm_') or find(n,'_rough_')
    if af: o=Image.open(af).convert('RGB').resize((512,512),Image.LANCZOS); a=np.asarray(o).copy(); a=np.stack([np.full(a.shape[:2],255,'u1'),a[...,1],a[...,2] if '_arm_' in af else a[...,2]*0],2); save(Image.fromarray(a),k+'_orm',80)
    print(k,np.asarray(Image.open(f'{OUT}/{k}.webp').convert('RGB')).mean((0,1)).round(),bool(af),flush=True)
if want('road'):
    AS=f'{Z}/polyhaven-textures-asphalt-and-bitumen'; L=lambda n,k='diff':Image.open(f'{AS}/{n}/2k/{n}_{k}_2k.jpg').convert('RGB'); g1=lambda a,s:a.mean(2,keepdims=True)+(a-a.mean(2,keepdims=True))*s
    a=g1(np.asarray(L('aerial_asphalt_01')).astype('f4'),.25); m=a.mean(); a=m+(a-m)*1.35; save(Image.fromarray((a/a.mean()*128).clip(0,255).astype('u1')),'g_road_macro',88)
    # برچسب‌های آسفالت: چاله، وصله، ترک، لکه‌ی روغن، رد ترمز، دریچه
    from scipy import ndimage as N; rs=np.random.RandomState(5); C=np.zeros((1024,2048,4),'f4'); H=np.zeros((1024,2048),'f4'); yy,xx=np.mgrid[0:512,0:512]/511.*2-1; blob=lambda s,sg:(lambda z:z/np.abs(z).max())(N.gaussian_filter(np.random.RandomState(s).normal(0,1,(512,512)),sg)); fit=lambda im:np.asarray(im.resize((512,512),Image.LANCZOS)).astype('f4'); pit=np.asarray(L('asphalt_pit_lane').crop((0,0,900,900)).resize((512,512),Image.LANCZOS)).astype('f4'); pit=g1(pit,.3)
    def put(i,rgb,al,h): x,y=i%4*512,i//4*512; e=np.clip((1-np.maximum(abs(xx),abs(yy)))*25,0,1); C[y:y+512,x:x+512,:3]=rgb; C[y:y+512,x:x+512,3]=np.clip(al,0,1)*255*e; H[y:y+512,x:x+512]=h*e
    grav=np.asarray(L('road_damaged_2').crop((330,330,1000,1000)).resize((512,512),Image.LANCZOS)).astype('f4'); grav=g1(grav,.45)
    for i,(sx,sy,sd) in enumerate([(.62,.5,1),(.5,.58,2)]):
        r=np.hypot(xx/sx,yy/sy)+blob(sd,38)*.30+blob(sd+9,12)*.13+blob(sd+20,4)*.05; dep=np.clip((1-r)*4.5,0,1); rim=np.exp(-((r-1.04)/.07)**2); ring=np.clip((1.45-r)*2.4,0,1); crk=np.clip(1-np.abs(blob(sd+30,14))*26,0,1)*np.clip((1.5-r)*3,0,1)*(r>1); up=np.clip((yy+.2)*.35,-.2,.25)
        c=grav*1.25*dep[...,None]*(.72+up[...,None])+pit*1.15*(1-dep[...,None]); c=c*(1-.55*rim*(r<1.06))[...,None]+26*(rim*(r>1.02))[...,None]; c=c*(1-.7*crk)[...,None]; put(i,c,np.maximum(np.maximum(dep,ring*.45),crk*.9),-dep*22+rim*3+blob(sd+44,2.2)*3*dep)
    for i,sd in((2,3),(3,4)):
        e=np.maximum(abs(xx)/.86,abs(yy)/.8)+blob(sd,40 if i==3 else 70)*(.10 if i==3 else .02)+blob(sd+5,5)*.012; ins=np.clip((1-e)*60,0,1); tar=np.exp(-((e-1)/.022)**2); c=pit*(.70 if i==2 else .82)*(1+blob(sd+8,60)[...,None]*.12); c=c*(1-tar[...,None]*.72); put(i,c,np.maximum(ins,tar),ins*3)
    lum=N.gaussian_filter(np.asarray(L('asphalt_02').resize((1024,1024),Image.LANCZOS)).astype('f4').mean(2),1.1); cr=np.clip((N.gaussian_filter(lum,28)-lum-17)/20,0,1); lb,nn=N.label(cr>.25); sz=N.sum(cr>.25,lb,range(nn+1)); cr=cr*N.binary_dilation((sz>260)[lb],iterations=3); cr=np.asarray(Image.fromarray((cr*255).astype('u1')).resize((512,512),Image.LANCZOS)).astype('f4')/255; put(4,np.ones((512,512,3))*17,cr*np.clip((1-np.abs(yy))*5,0,1)*np.clip((1-np.abs(xx))*7,0,1)*.95,-cr*8)
    r=np.hypot(xx,yy*1.15)+blob(15,34)*.35+blob(16,9)*.09; put(5,np.ones((512,512,3))*np.array([18,17,17]),np.clip((.72-r)*1.5,0,.42)+np.clip(blob(17,7)-.55,0,1)*np.clip(1.1-r,0,1)*1.6,r*0)
    tr=sum(np.exp(-(np.abs(xx-o-.05*np.sin(yy*2.2))/.075)**6) for o in(-.52,.52)); fade=np.clip((1-abs(yy))*2.2,0,1)*np.clip(.55+blob(18,30)*.8,0,1)*(.8+.2*np.sin(xx*160)); put(6,np.ones((512,512,3))*16,tr*fade*.6,r*0)
    r=np.hypot(xx,yy); lid=(r<.80); fram=(r>=.80)&(r<.93); st=(np.maximum(np.sin(xx*42),np.sin(yy*42))>.35)&(r<.68); c=np.where(st[...,None],98.,70.)*np.array([1,.97,.93])*(1+blob(21,3)[...,None]*.25); c=np.where((np.abs(r-.80)<.014)[...,None],14,c); c=np.where(fram[...,None],84+blob(22,3)[...,None]*20,c); ho=((np.abs(np.abs(xx)-.5)<.05)&(np.abs(yy)<.03)); c=np.where(ho[...,None],10,c); put(7,c,np.clip((.94-r)*60,0,1),(st*5+fram*3).astype('f4'))
    al=C[...,3:]/255; mean=np.array([58,57,55]); C[...,:3]=np.where(al>.01,C[...,:3],mean); save(Image.fromarray(C.clip(0,255).astype('u1'),'RGBA'),'road_decal',90,exact=True); H=N.gaussian_filter(H,.8); gx,gy=np.gradient(H,axis=1)*.55,np.gradient(H,axis=0)*.55; l=1/np.sqrt(gx*gx+gy*gy+1); save(Image.fromarray((np.stack([-gx*l,gy*l,l],2)*127.5+127.5).clip(0,255).astype('u1')),'road_decal_nor',88)
WARM=[(255,214,160),(255,196,120),(255,232,196),(214,228,255),(255,183,105)]
def lit(col,orm,grid,p):
    # پنجره‌های روشنِ شب: فقط روی شیشه، برای هر خانه جدا
    w,h=512,max(64,512*col.height//col.width); c=np.asarray(col.resize((w,h),Image.LANCZOS)).astype('f4')/255; m=np.asarray(orm.resize((w,h),Image.LANCZOS))[...,2].astype('f4')/255; m=np.clip((m-.35)*6,0,1); E=np.zeros((h,w,3),'f4'); gx,gy=grid
    for j in range(gy):
        for i in range(gx):
            if R.random()<p: q=np.array(R.choice(WARM))/255*R.uniform(.55,1); s=(slice(j*h//gy,(j+1)*h//gy),slice(i*w//gx,(i+1)*w//gx)); E[s]=q*(.35+c[s].mean(2,keepdims=True)*1.3)
    return Image.fromarray((E*m[...,None]*255).clip(0,255).astype('u1'))
def seam(im,b=10):
    a=np.asarray(im).astype('f4'); n=b
    for k in range(n): t=.5*(1-k/n); L=a[:,k].copy(); Rr=a[:,-1-k].copy(); a[:,k]=L*(1-t)+Rr*t; a[:,-1-k]=Rr*(1-t)+L*t
    return Image.fromarray(a.astype('u1'))
F=dict(cream=(1.2,.94),stone=(1.3,1),plaster=(1.15,1.05),stucco=(1.2,1),doors=(1.2,1),shop0=(1.18,1.12),shop1=(1.18,1.12),shop2=(1.18,1.12))
for k,(br,sat) in F.items():
    if not want('f_'+k) or not os.path.exists(f'{FB}/{k}_orm.png'): continue
    c=ImageEnhance.Color(ImageEnhance.Brightness(Image.open(f'{FB}/{k}_col.png').convert('RGB')).enhance(br)).enhance(sat); o=Image.open(f'{FB}/{k}_orm.png').convert('RGB'); n=Image.open(f'{FB}/{k}_nor.png').convert('RGB'); sh=k.startswith('shop') or k=='doors'
    c=c.filter(ImageFilter.UnsharpMask(1.2,60,2)); W=4096 if sh else 2048; H=512 if sh else 2048; c=c.resize((W,H*(1 if not sh else 1)),Image.LANCZOS); save(c,'f_'+k,86); save(n.resize((W//2,H//2),Image.LANCZOS),'f_'+k+'_nor',82); save(o.resize((W//2,H//2),Image.LANCZOS),'f_'+k+'_orm',82)
    if k.startswith('shop'): a=np.asarray(c.resize((1024,128),Image.LANCZOS)).astype('f4'); save(Image.fromarray((a*1.0).clip(0,255).astype('u1')),'f_'+k+'_lit',82)
    elif not sh: save(lit(c,o,(4,4),.45),'f_'+k+'_lit',80)
    print('f_'+k,np.asarray(c).mean((0,1)).round(),flush=True)
# نماهای عکس‌برداری‌شده برای برج‌ها: (اسکن، روشنی، تعداد پنجره برای چراغ)
A=dict(glass=('Facade006',1.55,(16,8)),bronze=('Facade001',1.7,(16,10)),concrete=('Facade019A',1.75,(6,6)),brick=('Facade020A',1.6,(6,6)))
for k,(n,br,gr) in A.items():
    if not want('f_'+k): continue
    d=glob.glob(f'{Z}/ambientcg-materials-facade*/{n}/2K-JPG')[0]; g=lambda t:(glob.glob(f'{d}/*{t}*') or [None])[0]; c=ImageEnhance.Brightness(Image.open(g('Color')).convert('RGB')).enhance(br); ro=np.asarray(Image.open(g('Roughness')).convert('L').resize((1024,1024))); me=g('Metalness'); me=np.asarray(Image.open(me).convert('L').resize((1024,1024))) if me else ro*0
    c=ImageEnhance.Color(c).enhance(.95 if k=='glass' else .5)
    small=np.asarray(c.resize((1024,1024))).astype('f4'); lum=small.mean(2); gl=(ro<np.percentile(ro,45)) if ro.std()>8 else lum<np.median(lum); met=np.maximum(me,np.where(gl,120,0)).astype('u1') if k!='glass' else np.where(gl,130,0).astype('u1'); o=Image.fromarray(np.stack([np.full_like(ro,255),np.where(gl,np.minimum(ro,40),ro),met],2).astype('u1')); print(k,'rough',ro.min(),ro.mean(),ro.max(),'met',me.mean(),'glass',gl.mean().round(2),np.asarray(c).mean((0,1)).round())
    save(c,'f_'+k,86); save(Image.open(g('NormalGL')).convert('RGB').resize((1024,1024),Image.LANCZOS),'f_'+k+'_nor',82); save(o,'f_'+k+'_orm',82); save(lit(c,o,gr,.3),'f_'+k+'_lit',80)
if want('trees') and os.path.exists(TR+'/trees.bin'):
    im=Image.open(TR+'/leaf.png').convert('RGBA'); save(im,'t_leaf',86,exact=True); save(Image.open(TR+'/bark.png').convert('RGB').resize((1024,1024)),'t_bark',84); save(Image.open(TR+'/bark_nor.png').convert('RGB').resize((1024,1024)),'t_bark_nor',82); import shutil; shutil.copy(TR+'/trees.bin',OUT+'/../models/trees.bin')
if want('sky'):
    p=glob.glob(f'{Z}/polyhaven-hdris-pure-skies/kloofendal*/**/*.hdr',recursive=True)[0]; b=open(p,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); _,h,_,w=b[i:j].split(); h,w=int(h),int(w); d=np.frombuffer(b,'u1',offset=j+1); o=0; X=np.zeros((h,w,4),'u1')
    for y in range(h):
        assert d[o]==2 and d[o+1]==2; o+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[o]); o+=1
                if n>128: X[y,x:x+n-128,c]=d[o]; o+=1; x+=n-128
                else: X[y,x:x+n,c]=d[o:o+n]; o+=n; x+=n
    H=X[...,:3].astype('f4')*np.exp2(X[...,3:].astype('f4')-136); L=H.mean(2); y,x=np.unravel_index(np.argmax(L),L.shape); print('sun u',x/w,'elev',90-180*y/h,'max',L.max(),'zenith',H[40].mean(0),'horizon',H[h//2-20].mean(0),'mean',H[:h//2].mean((0,1)))
    k=.5/np.percentile(L[:h//2],60); a=H*k; a=np.where(np.arange(h)[:,None,None]>h//2,a[h//2:h//2+1],a); s=np.clip(a/2.2,0,1)**(1/2.2); im=Image.fromarray((s*255).astype('u1')); im=im.crop((0,0,w,h//2+16)).resize((4096,2080),Image.LANCZOS); save(im,'sky',88); print('k',k)
