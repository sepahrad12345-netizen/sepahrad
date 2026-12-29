from bk import *
from PIL import ImageFilter, ImageChops
SS=2; W0,H0=1024,430
FT={k:D+'f/'+v for k,v in dict(exo='Exo.ttf',race='Racing.ttf',kanit='Kanit.ttf',saira='Saira.ttf',barlow='Barlow.ttf',orb='Orbitron.ttf',arch='Archivo.ttf').items()}
class Side:
    """بوم یک پهلو به متر: z جلو، y بالا. s=1 چپ موتور (دماغه سمت چپ عکس)، -1 راست"""
    def __init__(o,box,s,base):
        o.z0,o.z1,o.y0,o.y1=box; o.s=s; o.W,o.H=W0*SS,H0*SS; o.im=Image.new('RGB',(o.W,o.H),base); o.mk=Image.new('L',(o.W,o.H),255); o.kx=o.W/(o.z1-o.z0); o.ky=o.H/(o.y1-o.y0)
    def xy(o,z,y): u=(o.z1-z) if o.s>0 else (z-o.z0); return (u*o.kx,(o.y1-y)*o.ky)
    def poly(o,pts,fill,t=0):
        q=[o.xy(*p) for p in pts]; ImageDraw.Draw(o.im).polygon(q,fill=fill); ImageDraw.Draw(o.mk).polygon(q,fill=255*t)
    def band(o,a,b,w,fill): # نوار بین دو نقطه با پهنای w متر
        (x0,y0),(x1,y1)=o.xy(*a),o.xy(*b); ImageDraw.Draw(o.im).line([x0,y0,x1,y1],fill=fill,width=max(1,int(w*o.ky)))
    def curve(o,pts,w,fill,n=60,t=0):
        P=np.array(pts,float); k=len(P)-1
        def bz(t):
            Q=[P[i]*1. for i in range(k+1)]
            for r in range(k): Q=[Q[i]*(1-t)+Q[i+1]*t for i in range(len(Q)-1)]
            return Q[0]
        q=[o.xy(*bz(u)) for u in np.linspace(0,1,n)]; ImageDraw.Draw(o.im).line(q,fill=fill,width=max(1,int(w*o.ky)),joint='curve'); ImageDraw.Draw(o.mk).line(q,fill=255*t,width=max(1,int(w*o.ky)),joint='curve')
    def grad(o,top,bot,y1,y0): # گرادیان عمودی روی همه
        a=np.array(o.im,float); Y=np.linspace(o.y1,o.y0,o.H)[:,None,None]; t=np.clip((y1-Y)/(y1-y0),0,1); g=np.array(top)*(1-t)+np.array(bot)*t; a[:]=g; o.im=Image.fromarray(a.astype(np.uint8))
    def text(o,c,h,ang,s,font,fill,stroke=0,sf=None,sx=1.,shear=0.,sp=0):
        """c مرکز متن، h بلندی حروف بزرگ به متر، ang درجه (مثبت: به سمت عقبِ موتور پایین می‌رود)"""
        f=ImageFont.truetype(FT[font],int(h*o.ky*1.42)); st=int(stroke*o.ky); im=Image.new('RGBA',(int(f.getlength(s)*1.25)+80+sp*len(s),int(h*o.ky*2.4)+40),(0,0,0,0)); d=ImageDraw.Draw(im); x=40
        if sp:
            for ch in s: d.text((x,im.height/2),ch,font=f,fill=fill,anchor='lm',stroke_width=st,stroke_fill=sf); x+=f.getlength(ch)+sp
        else: d.text((x,im.height/2),s,font=f,fill=fill,anchor='lm',stroke_width=st,stroke_fill=sf)
        im=im.crop(im.getbbox()); 
        if shear: im=im.transform((int(im.width+abs(shear)*im.height),im.height),Image.AFFINE,(1,shear,-shear*im.height if shear>0 else 0,0,1,0),Image.BICUBIC)
        if sx!=1: im=im.resize((max(1,int(im.width*sx)),im.height),Image.LANCZOS)
        im=im.rotate(-ang*o.s,expand=True,resample=Image.BICUBIC); im=im.resize((max(1,int(im.width*o.kx/o.ky)),im.height),Image.LANCZOS); x,y=o.xy(*c); at=(int(x-im.width/2),int(y-im.height/2)); o.im.paste(im,at,im); o.mk.paste(Image.new('L',im.size,0),at,im.getchannel('A'))
    def noise(o,k=3,seed=1):
        a=np.array(o.im,np.int16); r=np.random.default_rng(seed); n=r.normal(0,k,(o.H//2,o.W//2,1)); a+=np.repeat(np.repeat(n,2,0),2,1).astype(np.int16)[:o.H,:o.W]; o.im=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def plate(a='۵۲۴',b='۷۱۳۰۸'):
    """پلاک موتور ایران: دو ردیف، نوار آبی و پرچم"""
    S=4; W,H=164*S,158*S; im=Image.new('RGB',(W,H),(246,246,241)); d=ImageDraw.Draw(im); f=lambda s: ImageFont.truetype(D+'f/Vazir.ttf',s*S)
    d.rectangle((0,0,W,H),outline=(18,18,20),width=5*S); d.rectangle((5*S,5*S,34*S,72*S),fill=(12,62,150)); 
    for i,c in enumerate(((34,154,74),(255,255,255),(206,34,42))): d.rectangle((9*S,(10+i*6)*S,30*S,(16+i*6)*S),fill=c)
    d.text((19.5*S,44*S),'I.R.',font=ImageFont.truetype(FT['barlow'],12*S),fill='white',anchor='mm'); d.text((19.5*S,58*S),'IRAN',font=ImageFont.truetype(FT['barlow'],11*S),fill='white',anchor='mm')
    d.text((98*S,36*S),a,font=f(54),fill=(14,14,16),anchor='mm'); d.line((6*S,74*S,W-6*S,74*S),fill=(18,18,20),width=3*S); d.text((W/2,112*S),b,font=f(60),fill=(14,14,16),anchor='mm'); return im
CW,CH0=340,143; DASH=(690,862,162,103); PLT=(856,862,164,158); SPOT=(690,968,162,52) # جای تکه‌ها در اطلس؛ SPOT رنگ ساده
def atlas(main,clean,extra=None,spot=(24,25,27),plt=None):
    """دو پهلو با نوشته، زیرش نسخه‌ی کوچکِ بی‌نوشته، صفحه‌ی کیلومتر، پلاک و یک خانه‌ی رنگ ساده. آلفا: ۲۵۵ یعنی رنگ موتور را می‌گیرد، ۶۴ یعنی نه"""
    A=Image.new('RGB',(1024,1024),(20,21,23)); M=Image.new('L',(1024,1024),0)
    for i in (0,1):
        A.paste(main[i].im.resize((W0,H0),Image.LANCZOS),(0,i*H0)); M.paste(main[i].mk.resize((W0,H0),Image.LANCZOS),(0,i*H0)); A.paste(clean[i].im.resize((CW,CH0),Image.LANCZOS),(i*(CW+4),862)); M.paste(clean[i].mk.resize((CW,CH0),Image.LANCZOS),(i*(CW+4),862))
    if extra: A.paste(extra.resize(DASH[2:],Image.LANCZOS),DASH[:2])
    A.paste((plt or plate()).resize(PLT[2:],Image.LANCZOS),PLT[:2]); A.paste(Image.new('RGB',SPOT[2:],spot),SPOT[:2]); A.putalpha(M.point(lambda v:64+int(v*191/255))); return A
def dash(name='Ninja H2',col=(120,230,90)):
    im=Image.new('RGB',(504,320),(6,8,11)); d=ImageDraw.Draw(im); d.rounded_rectangle((6,6,498,314),18,outline=(40,46,54),width=4); f=lambda k,s: ImageFont.truetype(FT[k],s)
    for i in range(27):
        a=np.deg2rad(200-i*5.2); x,y=252+230*np.cos(a),300-250*np.sin(a); x2,y2=252+206*np.cos(a),300-224*np.sin(a); d.line((x,y,x2,y2),fill=(235,60,40) if i>21 else col if i<12 else (230,235,240),width=9)
    d.text((252,150),'021',font=f('orb',104),fill=(240,246,250),anchor='mm'); d.text((252,228),'km/h',font=f('barlow',34),fill=(150,160,170),anchor='mm'); d.text((60,262),'N',font=f('orb',66),fill=col,anchor='mm'); d.text((440,262),name,font=f('barlow',30),fill=(200,206,212),anchor='mm'); d.rectangle((150,282,354,292),fill=(40,46,54)); d.rectangle((150,282,300,292),fill=col); return im
def dials(): # دو عقربه‌ی گرد کلاسیک
    im=Image.new('RGB',(504,320),(10,10,11)); d=ImageDraw.Draw(im); f=lambda k,s: ImageFont.truetype(FT[k],s)
    for cx,mx,st,lab,val in((126,10,1,'x1000 r/min',.12),(378,240,40,'km/h',.02)):
        rx,ry=112,142; d.ellipse((cx-rx,160-ry,cx+rx,160+ry),fill=(16,16,18),outline=(196,198,200),width=7); n=int(mx/st)
        for i in range(n*2+1):
            a=np.deg2rad(225-270*i/(n*2)); q=.86 if i%2 else .78; d.line((cx+rx*.92*np.cos(a),160-ry*.92*np.sin(a),cx+rx*q*np.cos(a),160-ry*q*np.sin(a)),fill=(240,60,40) if mx==10 and i/(n*2)>.8 else (238,238,234),width=5 if i%2==0 else 3)
            if i%2==0 and (mx==10 and i%4==0 or mx>10): d.text((cx+rx*.6*np.cos(a),160-ry*.6*np.sin(a)),str(int(i/2*st)),font=f('barlow',26),fill=(240,240,236),anchor='mm')
        d.text((cx,226),lab,font=f('barlow',20),fill=(170,170,168),anchor='mm'); a=np.deg2rad(225-270*val); d.line((cx,160,cx+rx*.76*np.cos(a),160-ry*.76*np.sin(a)),fill=(255,84,30),width=8); d.ellipse((cx-13,146,cx+13,174),fill=(28,28,30))
    return im
def ninja(s,txt=1):
    o=Side((-1.12,.96,.2,1.0735),s,(58,166,24)); o.grad((74,190,34),(34,128,14),1.02,.35); K=(12,13,15); W=(236,238,236); Z=(120,126,130); P=lambda *a:[(1.078-x/900,1.178-y/900) for x,y in a]
    # پایین فیرینگ مشکی با لبه‌ی سفید و خاکستری، باله‌ها مشکی
    o.poly(P((330,418),(470,446),(560,486),(660,500),(900,466),(900,640),(640,800),(560,800)),K); o.curve(P((325,408),(470,434),(560,476),(662,489)),.0085,W); o.curve(P((322,398),(470,421),(562,463),(664,476)),.003,Z)
    # خط تیز روی دماغه
    o.poly(P((160,318),(250,300),(420,262),(500,300),(420,290),(262,330),(180,350)),K); o.curve(P((172,322),(262,306),(424,268),(500,300)),.0035,W)
    # روی باک و پشت باک مشکی
    o.poly(P((720,120),(1010,120),(1090,196),(1150,300),(1110,262),(1030,180),(900,160),(770,176)),K); o.curve(P((772,182),(900,164),(1036,184),(1160,318)),.0035,W)
    # پهلوی عقب
    o.poly(P((1290,420),(1380,300),(1440,240),(1400,330),(1330,440),(1230,580),(1110,590),(1110,520)),K); o.curve(P((1296,416),(1386,308),(1446,232)),.0045,W)
    o.poly(P((1560,165),(1625,165),(1625,240),(1500,360)),K)
    # گلگیر جلو: ساق مشکی
    o.poly(P((130,560),(250,560),(300,520),(360,520),(420,600),(340,760),(240,760)),K); o.curve(P((140,546),(250,540),(300,508),(420,500)),.004,W)
    # زیر موتور
    o.poly(P((700,760),(860,700),(1000,690),(1000,850),(700,850)),K); o.curve(P((700,752),(860,690),(1000,680)),.0045,W)
    if txt:
        o.text((1.078-505/900,1.178-376/900),.062,13,'Ninja','kanit',W,.004,(10,20,10),1.12); o.text((1.078-843/900,1.178-200/900),.026,-10,'Kawasaki','arch',W,.0,None,1.0,.12)
        o.text((1.078-1478/900,1.178-262/900),.048,-52,'H2','race',W,.0025,(8,16,8),1.15); o.text((1.078-865/900,1.178-742/900),.036,-12,'021','race',W,0,None,1.05)
        o.text((1.078-545/900,1.178-560/900),.017,22,'IRAN 021','saira',(210,214,212)); o.text((1.078-575/900,1.178-640/900),.013,48,'RACING','saira',(74,190,34))
        o.text((1.078-226/900,1.178-526/900),.016,-6,'KRT','race',W)
    return o
def numpl(bg=(246,246,243),fg=(16,17,20),bar=(214,22,28),n='21',t='HONDA'): # شماره‌ی جلوی موتور کراس
    S=4; W,H=164*S,158*S; im=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(im); d.rectangle((0,int(H*.80),W,H),fill=bar); d.rectangle((0,int(H*.77),W,int(H*.80)),fill=fg)
    d.text((W/2,H*.40),n,font=ImageFont.truetype(FT['kanit'],92*S),fill=fg,anchor='mm'); d.text((W/2,H*.895),t,font=ImageFont.truetype(FT['exo'],19*S),fill='white',anchor='mm'); return im
def crf(base,sh,acc,num,nm):
    def f(s,txt=1):
        o=Side((-1.06,.97,.60,1.03),s,base); W=(246,246,243); K=(18,18,20); P=lambda *a:[(1.1326-x/900,1.2903-y/900) for x,y in a]
        # پره‌ی کنار باک: تکه‌های تیز
        o.poly(P((640,372),(760,452),(800,600),(900,600),(900,452),(1010,430),(1130,405),(1010,398),(880,400),(760,372)),sh); o.poly(P((640,362),(770,366),(960,352),(1010,338),(1010,350),(960,366),(770,384),(700,400)),acc)
        o.poly(P((1130,300),(1290,372),(1290,470),(1216,430),(1120,392),(1010,372),(1060,330)),K); o.curve(P((1012,380),(1122,400),(1222,440),(1280,480)),.006,W)
        # قاب بغل: زمینه‌ی شماره
        o.poly(P((1232,372),(1420,356),(1560,330),(1470,430),(1380,520),(1290,590),(1250,560)),num); o.curve(P((1222,366),(1420,348),(1580,320)),.007,K); o.poly(P((1290,600),(1390,520),(1480,428),(1640,318),(1560,430),(1400,560)),sh)
        # گلگیر عقب و جلو
        o.poly(P((1700,240),(1960,240),(1960,300),(1700,320)),num); o.poly(P((160,460),(260,370),(360,300),(420,300),(380,345),(300,390)),num); o.poly(P((640,430),(700,430),(810,600),(760,600)),K)
        if txt:
            L=(17,18,20) if sum(num)>380 else W; T=W if sum(base)<520 else K
            o.text((1.1326-838/900,1.2903-316/900),.036,-6,nm,'kanit',T,.0025,K,1.05); o.text((1.1326-1140/900,1.2903-372/900),.032,20,'HONDA','exo',W)
            o.text((1.1326-1372/900,1.2903-452/900),.088,-9,'21','kanit',L,0,None,1.05); o.text((1.1326-1772/900,1.2903-296/900),.020,-7,nm,'saira',L); o.text((1.1326-845/900,1.2903-506/900),.018,72,'021','race',W if sum(sh)<380 else K)
        return o
    return f
def yz(base,sh,acc,num,nm,tt):
    def f(s,txt=1):
        o=Side((-1.09,.90,.56,1.05),s,base); W=(248,248,246); K=(18,18,20); P=lambda *a:[(1.1259-x/900,1.2555-y/900) for x,y in a]
        o.poly(P((590,470),(700,420),(860,300),(980,240),(980,330),(900,400),(800,520),(770,620),(590,620)),sh); o.poly(P((590,440),(690,396),(850,276),(900,236),(960,236),(860,296),(700,414),(590,464)),acc)
        o.poly(P((590,560),(690,520),(790,440),(890,400),(860,470),(780,560),(720,620),(590,620)),K)
        # قاب بغل
        o.poly(P((1090,270),(1540,270),(1540,470),(1300,560),(1090,560)),num); o.poly(P((1090,480),(1200,440),(1340,300),(1400,270),(1470,270),(1380,340),(1260,480),(1160,560),(1090,560)),sh); o.poly(P((1090,462),(1190,424),(1330,286),(1346,270),(1396,270),(1336,304),(1200,436),(1090,478)),acc); o.poly(P((1430,470),(1540,400),(1540,480),(1420,520)),K)
        # گلگیرها
        o.poly(P((1640,210),(1990,210),(1990,300),(1640,300)),num); o.poly(P((1610,210),(1660,210),(1630,300),(1580,300)),acc); o.poly(P((230,320),(400,320),(380,400),(230,400)),num)
        if txt:
            T=W if sum(base)<480 else K; L=K if sum(num)>380 else W; Q=W if sum(sh)<480 else K
            o.text((1.1259-752/900,1.2555-282/900),.036,-3,'YAMAHA','exo',T); o.text((1.1259-735/900,1.2555-352/900),.056,-10,nm,'kanit',T,.0025,K if T==W else W,1.0)
            o.text((1.1259-1440/900,1.2555-370/900),.082,-6,'21','kanit',L,.002,W if L==K else K,1.05); o.text((1.1259-1170/900,1.2555-515/900),.020,-24,'021','race',Q); o.text((1.1259-1205/900,1.2555-318/900),.022,-2,tt,'saira',L)
        return o
    return f
def hon(s,txt=1): # هوندا ۲۰۰: زمینه‌ی سفید با رنگ خود موتور ضرب می‌شود
    o=Side((-.95,.95,.30,1.0),s,(255,255,255)); K=(13,13,15); G=(150,150,150); P=lambda *a:[(.9808-x/900,1.2623-y/900) for x,y in a]
    o.poly(P((560,452),(640,420),(760,384),(900,362),(1010,372),(1010,520),(560,520)),K); o.curve(P((560,444),(650,410),(770,374),(905,351),(1010,362)),.0045,K); o.curve(P((560,436),(655,402),(775,366),(905,343),(1010,354)),.002,G)
    o.poly(P((970,530),(1250,530),(1250,590),(1120,604),(970,640)),K); o.curve(P((970,650),(1120,614),(1250,600)),.004,K)
    o.curve(P((980,748),(1110,772),(1240,744)),.007,K)
    if txt:
        o.text((.9808-770/900,1.2623-452/900),.036,-3,'HONDA','exo',(255,255,255)); o.text((.9808-1112/900,1.2623-672/900),.052,-5,'200','kanit',(255,255,255),.0042,K,1.08); o.text((.9808-1128/900,1.2623-567/900),.020,-6,'CG','race',(255,255,255))
        o.text((.9808-700/900,1.2623-330/900),.013,-3,'IRAN 021','saira',K)
    return o
def klk(s,txt=1): # اسکوتر
    o=Side((-1.0,.95,.22,1.09),s,(255,255,255)); K=(15,16,18); R=(224,38,44); G=(120,122,126); P=lambda *a:[(.9466-x/900,1.2827-y/900) for x,y in a]
    o.poly(P((930,640),(1010,560),(1160,600),(1420,560),(1720,470),(1720,560),(1420,680),(930,860)),K); o.curve(P((940,632),(1016,548),(1170,588),(1420,546),(1720,458)),.0055,R)
    o.poly(P((350,560),(420,600),(520,760),(600,900),(420,900),(350,700)),K); o.curve(P((352,548),(428,590),(530,752),(604,880)),.0055,R)
    o.poly(P((520,905),(1000,905),(1000,950),(520,950)),K); o.poly(P((455,280),(660,262),(660,310),(455,310)),K); o.curve(P((30,790),(110,690),(240,640),(330,640)),.003,R)
    if txt:
        o.text((.9466-1290/900,1.2827-505/900),.042,-9,'CLICK','kanit',K,0,None,1.1); o.text((.9466-1520/900,1.2827-520/900),.024,-12,'200i','race',(255,255,255)); o.text((.9466-452/900,1.2827-470/900),.020,72,'021','race',K)
        o.text((.9466-1080/900,1.2827-700/900),.015,-8,'PGM-FI','saira',(200,202,206)); o.text((.9466-760/900,1.2827-890/900),.016,0,'SMART','saira',G)
    return o
def gsx(s,txt=1):
    o=Side((-1.02,1.0,.14,1.1),s,(244,245,243)); o.mk.paste(0,(0,0,o.W,o.H)); B=(18,62,160); B2=(12,40,112); K=(14,15,17); R=(206,26,30); W=(246,247,245); P=lambda *a:[(1.0456-x/900,1.1659-y/900) for x,y in a]
    # دماغه: پایین آبی، نوار مشکی
    o.poly(P((150,440),(200,330),(300,250),(392,214),(420,300),(520,340),(700,362),(700,300),(900,300),(900,420),(720,400),(560,366),(420,376),(300,420),(250,452)),B,t=1); o.curve(P((205,322),(305,240),(396,204)),.006,R)
    # پهلوی فیرینگ: مورب آبی و مشکی
    o.poly(P((236,430),(420,560),(620,700),(760,700),(760,960),(560,960),(560,760),(260,480)),B,t=1); o.curve(P((242,418),(430,545),(640,694),(745,690)),.007,K); o.curve(P((252,404),(440,528),(650,676),(745,672)),.0045,R)
    o.poly(P((590,350),(720,400),(930,494),(930,520),(860,500),(700,470),(560,424),(470,398)),B,t=1)
    # شکم موتور آبی
    o.poly(P((560,960),(560,830),(760,776),(1000,770),(1210,730),(1210,960)),B,t=1); o.curve(P((590,888),(760,790),(1010,784),(1200,738)),.004,W)
    # باک: پشت و بالا آبی، نوار قرمز
    o.poly(P((560,130),(1110,130),(1110,340),(1010,300),(900,232),(800,206),(690,214),(600,262)),B,t=1); o.curve(P((602,270),(692,222),(800,214),(900,240),(1008,308),(1100,338)),.0055,R)
    # دم
    o.poly(P((1330,130),(1780,130),(1780,210),(1640,200),(1520,220),(1420,300),(1400,290)),B,t=1); o.curve(P((1424,306),(1524,228),(1642,208),(1720,196)),.0045,R)
    # گلگیر جلو
    o.poly(P((120,570),(230,500),(420,500),(420,540),(300,560),(260,620),(240,560)),B,t=1); o.curve(P((150,572),(236,560),(262,622)),.004,R)
    if txt:
        o.text((1.0456-478/900,1.1659-470/900),.050,19,'GSX-R','kanit',K,.0035,W,1.1); o.text((1.0456-690/900,1.1659-620/900),.018,33,'750','race',K)
        o.text((1.0456-880/900,1.1659-852/900),.036,-6,'SUZUKI','exo',W,0,None,1.05); o.text((1.0456-900/900,1.1659-280/900),.024,4,'SUZUKI','exo',K,0,None)
        o.text((1.0456-1520/900,1.1659-262/900),.034,-27,'GSX-R','kanit',B2,0,None,1.05); o.text((1.0456-292/900,1.1659-590/900),.013,55,'021','race',B2)
    return o
def cb(s,txt=1):
    o=Side((-1.13,.42,.52,1.07),s,(246,246,243)); K=(15,15,17); GO=(196,154,74); R=(186,28,28); W=(248,248,246)
    # باک: قاب مشکی با نوار طلایی و قرمز که به دم می‌رسد
    A=[(.335,.955),(.30,.985),(.05,.985),(-.10,.955),(-.205,.885),(-.10,.868),(.05,.862),(.315,.862)]
    o.poly(A,K); 
    for off,w,c in((.012,.0055,GO),(.022,.003,R)): o.curve([(.345,.955+off*.3),(.31,.995+off),(.0,1.0+off),(-.16,.955+off),(-.235,.868)],w,c); o.curve([(.33,.853-off*.6),(.05,.853-off*.7),(-.12,.858-off*.6),(-.235,.868)],w,c)
    # دم
    o.poly([(-.80,.965),(-1.13,.90),(-1.13,.875),(-.80,.905)],K); o.curve([(-.80,.972),(-1.13,.906)],.004,GO); o.curve([(-.80,.898),(-1.13,.868)],.003,R)
    # قاب بغل
    o.poly([(-.22,.80),(-.58,.80),(-.58,.765),(-.22,.765)],K); o.curve([(-.22,.757),(-.58,.757)],.004,GO)
    if txt:
        o.text((.115,.923),.050,0,'HONDA','exo',W,0,None,1.12); o.text((-.40,.700),.040,0,'CB1300','kanit',K,0,None,1.0); o.text((-.40,.645),.015,0,'SUPER FOUR','saira',R)
        o.text((-1.0,.892),.018,3,'021','race',W)
    return o
LIV=dict(honda200=dict(f=hon,dash=dials()),klick200=dict(f=klk,dash=dash('CLICK',(90,200,255))),crf450=dict(f=crf((212,20,26),(244,244,242),(20,58,150),(246,246,243),'CRF450R'),plt=numpl()),crf250=dict(f=crf((47,47,50),(208,20,26),(236,236,233),(238,238,235),'CRF250R'),plt=numpl((240,240,237),(16,17,20),(30,30,33))),yz450=dict(f=yz((16,54,186),(236,238,240),(28,150,236),(246,247,248),'YZ450F','FACTORY'),plt=numpl((246,246,243),(14,44,150),(16,54,186),'21','YAMAHA')),yz250=dict(f=yz((240,240,238),(34,34,37),(236,196,24),(240,240,238),'YZ250','2-STROKE'),plt=numpl((246,246,243),(18,18,20),(34,34,37),'21','YAMAHA')),cb1300=dict(f=cb,dash=dials()),ninja=dict(f=ninja,dash=dash()),gsx750=dict(f=gsx,dash=dash('GSX-R 750',(80,170,255))))
if __name__=='__main__':
    id=sys.argv[1]; q=LIV[id]; M=[q['f'](s) for s in(1,-1)]; C=[q['f'](s,0) for s in(1,-1)]; A=atlas(M,C,q.get('dash')); A.save(D+f'liv_{id}.png'); print(A.size)
