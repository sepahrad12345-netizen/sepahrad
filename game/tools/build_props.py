# Builds the shop and street props from CC0/MIT scans: composes shelves, racks, furniture,
# bakes ambient occlusion into vertices and packs every texture into two atlases.
# Usage: python -I build_props.py <polyhaven-root> <polyinterior-root> <labels-dir> <out-dir>
import bpy,sys,os,re,json,math,struct,io,random,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from mathutils import Vector
from mathutils.bvhtree import BVHTree
Z,PI,LAB,OUT=sys.argv[1:5]; ONLY=sys.argv[5].split(',') if len(sys.argv)>5 else None
random.seed(7); np.random.seed(7); os.makedirs(OUT,exist_ok=True); pi=math.pi
CELL={} # name -> dict(size, col, orm, nor)
def solid(name,rgb,rough=.6,metal=0,size=32):
    if name not in CELL: CELL[name]=dict(size=size,col=Image.new('RGB',(size,size),tuple(int(v) for v in rgb)),orm=(rough,metal),nor=None)
    return name
def hexs(h): return tuple(int(h[i:i+2],16) for i in (0,2,4))
def tex(name,folder=None,size=512,tint=None,res='1k',crop=None,rough=None,metal=None):
    if name in CELL: return name
    f=folder or name; d=glob.glob(f'{Z}/polyhaven-textures-*/{f}/{res}') or glob.glob(f'{Z}/polyhaven-textures-*/{f}/2k'); d=d[0]
    P=lambda *k:[p for q in k for p in sorted(glob.glob(d+'/*')) if q in os.path.basename(p)]
    c=Image.open(P('_diff_','_col_01','_color','col')[0]).convert('RGB'); n=P('nor_gl'); a=P('_arm_','_rough_'); arm=bool(P('_arm_'))
    o=Image.open(a[0]).convert('RGB') if a else None
    if o and not arm: r=o.split()[0]; o=Image.merge('RGB',(Image.new('L',r.size,255),r,Image.new('L',r.size,0)))
    n=Image.open(n[0]).convert('RGB') if n else None
    if crop: b=[int(v*c.width) for v in crop]; c=c.crop(b); n=n and n.crop([int(v*n.width) for v in crop]); o=o and o.crop([int(v*o.width) for v in crop])
    if tint: g=np.asarray(c).astype(float); g=g.mean(2,keepdims=True); g=g/g.mean(); c=Image.fromarray(np.clip(g**.8*np.array(tint),0,255).astype('uint8'))
    CELL[name]=dict(size=size,col=c,orm=o if rough is None else (rough,metal or 0),nor=n); return name
def pic(name,im,size,rough=.5,metal=0,nor=None):
    if name not in CELL: CELL[name]=dict(size=size,col=im,orm=(rough,metal),nor=nor)
    return name
# ---- mesh = list of (P[n,3,3], N[n,3,3], U[n,3,2], cell)
def xf(m,x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0):
    c,si=math.cos(ry),math.sin(ry); R=np.array([[c,0,si],[0,1,0],[-si,0,c]]); a,b=math.cos(rx),math.sin(rx); R=R@np.array([[1,0,0],[0,a,-b],[0,b,a]]); a,b=math.cos(rz),math.sin(rz); R=R@np.array([[a,-b,0],[b,a,0],[0,0,1]])
    S=np.array(s if isinstance(s,(tuple,list)) else (s,s,s),float); t=np.array([x,y,z]); out=[]
    for P,N,U,k in m:
        n=(N/S)@R.T; n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-9); out.append(((P*S)@R.T+t,n,U,k))
    return out
def bbox(m): A=np.concatenate([p[0].reshape(-1,3) for p in m]); return A.min(0),A.max(0)
def ground(m,cx=True): a,b=bbox(m); return xf(m,-(a[0]+b[0])/2 if cx else 0,-a[1],-(a[2]+b[2])/2 if cx else 0)
def quad(a,b,c,d,cell,uv=(0,0,1,1)):
    A=[np.array(v,float) for v in (a,b,c,d)]; n=np.cross(A[1]-A[0],A[3]-A[0]); n/=np.linalg.norm(n) or 1; u=[(uv[0],uv[1]),(uv[2],uv[1]),(uv[2],uv[3]),(uv[0],uv[3])]
    return [(np.array([[A[0],A[1],A[2]],[A[0],A[2],A[3]]]),np.tile(n,(2,3,1)),np.array([[u[0],u[1],u[2]],[u[0],u[2],u[3]]],float),cell)]
def box(x0,y0,z0,x1,y1,z1,cell,den=1.,front=None,uv=None,fc=None):
    w,h,d=min(1,(x1-x0)*den),min(1,(y1-y0)*den),min(1,(z1-z0)*den); g=lambda a,b:(0,0,a,b); f=front or cell; F=uv or (0,0,1,1) if front else g(w,h); o=[]
    o+=quad((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),f,F); o+=quad((x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0),f if front and not fc else cell,F if front and not fc else g(w,h))
    o+=quad((x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),cell,g(d,h)); o+=quad((x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y1,z0),cell,g(d,h)); o+=quad((x0,y1,z1),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0),cell,g(w,d)); o+=quad((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),cell,g(w,d)); return o
def grid(fn,nu,nv,cell,uvf=None,flip=False):
    P=np.array([[fn(i/nu,j/nv) for i in range(nu+1)] for j in range(nv+1)],float); du=np.gradient(P,axis=1); dv=np.gradient(P,axis=0); N=np.cross(du,dv); N/=np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
    if np.allclose(P[:,0],P[:,-1],atol=1e-6): n=N[:,0]+N[:,-1]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); N[:,0]=N[:,-1]=n
    if flip: N=-N
    U=np.array([[(uvf(P[j,i],i/nu,j/nv) if uvf else (i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)],float); I=[]
    for j in range(nv):
        for i in range(nu): a,b,c,d=(j,i),(j,i+1),(j+1,i+1),(j+1,i); I+=[(a,c,b),(a,d,c)] if flip else [(a,b,c),(a,c,d)]
    I=np.array(I); return [(P[I[:,:,0],I[:,:,1]],N[I[:,:,0],I[:,:,1]],U[I[:,:,0],I[:,:,1]],cell)]
def lathe(pr,seg,cell,uv=(0,0,1,1),wrap=1):
    L=[0]; [L.append(L[-1]+math.hypot(pr[k][0]-pr[k-1][0],pr[k][1]-pr[k-1][1])) for k in range(1,len(pr))]; T=L[-1]; o=[]
    P=[]; N=[]; U=[]
    nr=[]
    for k in range(len(pr)-1): dr,dy=pr[k+1][0]-pr[k][0],pr[k+1][1]-pr[k][1]; l=math.hypot(dr,dy) or 1; nr.append((dy/l,-dr/l))
    def vn(k,s): # smooth when the bend is gentle
        a=nr[s]; o2=[nr[q] for q in (k-1,k) if 0<=q<len(nr)]; n=[q for q in o2 if q[0]*a[0]+q[1]*a[1]>.6]; x=sum(q[0] for q in n); y=sum(q[1] for q in n); l=math.hypot(x,y) or 1; return x/l,y/l
    for s in range(len(pr)-1):
        for i in range(seg):
            q=[]
            for (ii,kk) in ((i,s),(i+1,s),(i+1,s+1),(i,s+1)):
                a=ii/seg*2*pi; r,y=pr[kk]; n=vn(kk,s); q.append(((math.sin(a)*r,y,math.cos(a)*r),(math.sin(a)*n[0],n[1],math.cos(a)*n[0]),(uv[0]+(uv[2]-uv[0])*((ii/seg*wrap)),uv[1]+(uv[3]-uv[1])*L[kk]/T)))
            for t in ((0,1,2),(0,2,3)):
                if np.linalg.norm(np.cross(np.subtract(q[t[1]][0],q[t[0]][0]),np.subtract(q[t[2]][0],q[t[0]][0])))<1e-10: continue
                P.append([q[k][0] for k in t]); N.append([q[k][1] for k in t]); U.append([q[k][2] for k in t])
    return [(np.array(P,float),np.array(N,float),np.array(U,float),cell)]
def tube(a,b,r,cell,seg=8,r1=None):
    a,b=np.array(a,float),np.array(b,float); d=b-a; l=np.linalg.norm(d); d/=l; m=lathe([(0,0),(r,0),(r if r1 is None else r1,l),(0,l)],seg,cell,(0,0,min(1,r*8),min(1,l)))
    ax=np.cross([0,1,0],d); s=np.linalg.norm(ax); c=d[1]
    if s<1e-6: R=np.eye(3) if c>0 else np.diag([1,-1,-1])
    else: k=ax/s; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); R=np.eye(3)+s*K+(1-c)*K@K
    return [(P@R.T+a,N@R.T,U,k2) for P,N,U,k2 in m]
# ---- import a model and turn its materials into atlas cells
def gl(path):
    raw=open(path,'rb').read(); b=b''
    if raw[:4]==b'glTF': n=struct.unpack('<I',raw[12:16])[0]; j=json.loads(raw[20:20+n]); b=raw[28+n:]
    else: j=json.loads(raw)
    def img(t):
        if t is None: return None
        q=j['textures'][t['index']]; i=j['images'][q.get('source',q.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))]
        if 'uri' in i: return Image.open(os.path.join(os.path.dirname(path),i['uri']))
        v=j['bufferViews'][i['bufferView']]; o=v.get('byteOffset',0); return Image.open(io.BytesIO(b[o:o+v['byteLength']]))
    return j,img
CACHE={}
def load(src,tris=1500,size=512,nodes=None,over=None,drop=None,key=None,mult=None):
    ck=(src,tris,size,nodes,str(over),drop,key)
    if ck in CACHE: return CACHE[ck]
    if '/' in src: p=glob.glob(f'{Z}/polyhaven-models-*/{src.split("/")[1]}/1k/*.gltf')[0]; base=src.split('/')[1]
    else: p=f'{PI}/models/{src}.lod0.glb'; base=src
    j,img=gl(p); mm={}
    for m in j['materials']: mm[m.get('name')]=m
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=p); O=[o for o in bpy.data.objects if o.type=='MESH' and (not nodes or re.search(nodes,o.name)) and not (drop and re.search(drop,o.name))]
    tot=sum(sum(len(q.vertices)-2 for q in o.data.polygons) for o in O) or 1; out=[]
    for o in O:
        if tot>tris: md=o.modifiers.new('d','DECIMATE'); md.ratio=max(.004,tris/tot); md.use_collapse_triangulate=True
        dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); W=np.array(o.matrix_world); n=len(me.loop_triangles)
        if not n: continue
        li=np.empty(n*3,int); me.loop_triangles.foreach_get('loops',li); vi=np.empty(n*3,int); me.loop_triangles.foreach_get('vertices',vi); mi=np.empty(n,int); me.loop_triangles.foreach_get('material_index',mi)
        co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)@W[:3,:3].T+W[:3,3]; cn=np.empty(len(me.loops)*3,'f'); me.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3)@np.linalg.inv(W[:3,:3]); cn/=np.maximum(np.linalg.norm(cn,axis=1,keepdims=True),1e-9)
        uv=np.zeros(len(me.loops)*2,'f')
        if me.uv_layers: me.uv_layers[0].uv.foreach_get('vector',uv)
        uv=uv.reshape(-1,2)[li].reshape(n,3,2).astype(float); P=co[vi].reshape(n,3,3); N=cn[li].reshape(n,3,3); sw=lambda A:np.stack([A[...,0],A[...,2],-A[...,1]],-1); P,N=sw(P),sw(N)
        for s in range(max(1,len(o.material_slots))):
            q=mi==s
            if not q.any(): continue
            mn=o.material_slots[s].material.name if o.material_slots and o.material_slots[s].material else None; mn2=re.sub(r'\.\d{3}$','',mn or ''); m=mm.get(mn) or mm.get(mn2) or {}
            pb=m.get('pbrMetallicRoughness',{}); u=uv[q].copy(); ov=next((v for k,v in (over or {}).items() if re.search(k,mn2)),None)
            if ov: # planar projection, one tile over the whole piece
                pp=P[q]; nn=np.abs(np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0])).argmax(1); sc=ov[1] if isinstance(ov,tuple) else 1.6; cell=ov[0] if isinstance(ov,tuple) else ov
                for a,(b,c) in enumerate(((2,1),(0,2),(0,1))): z=nn==a; u[z]=np.stack([pp[z][...,b],pp[z][...,c]],-1)*sc
            else:
                cell=(key or base)+':'+mn2
                if cell not in CELL:
                    f=pb.get('baseColorFactor',[1,1,1,1]); im=img(pb.get('baseColorTexture')) if pb.get('baseColorTexture') else None; s8=lambda v:255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055)
                    small=im is None or (f[:3]!=[1,1,1] and '/' not in src); fc=tuple(s8(v) for v in f[:3])
                    if im is None: solid(cell,fc,pb.get('roughnessFactor',1),pb.get('metallicFactor',1))
                    else:
                        im=im.convert('RGBA' if im.mode in('RGBA','LA','P') and m.get('alphaMode','OPAQUE')!='OPAQUE' else 'RGB')
                        if f[:3]!=[1,1,1]: a=np.asarray(im).astype(float).copy(); a[...,:3]*=np.array([s8(v) for v in f[:3]])/255; im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
                        if mult: a=np.asarray(im).astype(float).copy(); a[...,:3]*=mult; im=Image.fromarray(np.clip(a,0,255).astype('uint8'))
                        o2=img(pb.get('metallicRoughnessTexture')) if pb.get('metallicRoughnessTexture') else None; nr=img(m.get('normalTexture')) if m.get('normalTexture') else None
                        CELL[cell]=dict(size=128 if small else size,col=im,orm=o2.convert('RGB') if o2 else (pb.get('roughnessFactor',1),pb.get('metallicFactor',1)),nor=nr.convert('RGB') if nr else None)
            c0=np.floor(u.mean(1,keepdims=True)+1e-6) if not ov else np.floor(u.min(1,keepdims=True)+1e-6); u-=c0; sp=u.max()-min(0,u.min())
            if u.max()>1.02 or u.min()<-.02: # tile runs over the edge: fold it back
                u=np.abs(((u+1)%2)-1) if False else 1-np.abs(((u)%2)-1)
            out.append((P[q],N[q],np.clip(u,.002,.998),cell))
        e.to_mesh_clear()
    CACHE[ck]=out; return out
ph=lambda n,**k:load('ph/'+n,**k)
# ---- goods
lab=Image.open(LAB+'/labels.png').convert('RGB'); l2=Image.open(LAB+'/l2.png').convert('RGB')
G='tea pasta cookie rice wash tissue chips puff paste oil milk cola water doogh lime shampoo'.split()
for i,n in enumerate(G): pic('L:'+n,lab.crop((i%4*512,i//4*512,i%4*512+512,i//4*512+512)),512,.38)
for i in range(8): pic(f'M:{i}',l2.crop((i%4*512,i//4*256,i%4*512+512,i//4*256+256)),256,.45)
pic('pizzabox',l2.crop((0,512,512,1024)),512,.8); pic('menu',l2.crop((512,512,1536,1024)),512,.35); pic('screen',l2.crop((1536,512,2048,832)),256,.2); pic('keys',l2.crop((1536,832,2048,1024)),256,.6)
white=solid('white',(228,228,224),.42); steel=solid('steel',(176,180,184),.28,.9); chrome=solid('chrome',(205,208,210),.16,1); dark=solid('dark',(34,36,39),.5); black=solid('black',(16,17,18),.45); red=solid('redm',(150,28,24),.4); green=solid('greenm',(12,92,62),.45); blue=solid('bluem',(20,62,130),.42); yel=solid('yelm',(222,165,24),.45); navy=solid('navy',(26,42,78),.6); lite=solid('lite',(255,250,238),.6); cream=solid('cream',(236,228,210),.6)
oak=tex('oak_veneer_01',size=512); teak=tex('teak_veneer',size=512); ply=tex('plywood',size=512); planks=tex('brown_planks_03',size=512); rubber=solid('rubber',(24,24,25),.85); bluemet=tex('blue_metal_plate',size=512); tread=tex('metal_plate',size=512)
def pack(l,w,h,d,side=None):
    s=CELL['L:'+l if isinstance(l,str) else f'M:{l}']; n='L:'+l if isinstance(l,str) else f'M:{l}'; a=np.asarray(s['col'])[20:120,6:40].reshape(-1,3).mean(0); sc=solid('side:'+n,a,.42)
    return box(-w/2,0,-d/2,w/2,h,d/2,sc,1,n)
def bottle(l,col,cap,r=.043,h=.3,seg=10):
    c=solid('b:'+col,hexs(col),.12); k=solid('k:'+cap,hexs(cap),.4); m=lathe([(0,0),(r*.86,0),(r,.02),(r,h*.26)],seg,c); m+=lathe([(r*1.012,h*.26),(r*1.012,h*.62)],seg,'L:'+l,(0,0,1,1),1.999); m[-1]=(m[-1][0],m[-1][1],1-np.abs((m[-1][2]*[1,1])%2-1) if False else np.stack([np.abs((m[-1][2][...,0]*1)%1),m[-1][2][...,1]],-1),m[-1][3])
    return m+lathe([(r,h*.62),(r*.93,h*.7),(r*.36,h*.88),(r*.32,h*.92)],seg,c)+lathe([(r*.4,h*.92),(r*.4,h),(0,h)],seg,k)
def lab2(l,r,h,top=None,seg=14): # can with a printed wrap, label twice around
    m=[];
    for q in range(2):
        P=[];N=[];U=[]
        for i in range(seg//2):
            a,b=[(q*pi-pi/2+(i+t)/(seg//2)*pi) for t in (0,1)]; p=lambda a,y:(math.sin(a)*r,y,math.cos(a)*r); n=lambda a:(math.sin(a),0,math.cos(a)); ua,ub=i/(seg//2),(i+1)/(seg//2)
            P+=[[p(a,.006),p(b,.006),p(b,h-.006)],[p(a,.006),p(b,h-.006),p(a,h-.006)]];N+=[[n(a),n(b),n(b)],[n(a),n(b),n(a)]];U+=[[(ua,0),(ub,0),(ub,1)],[(ua,0),(ub,1),(ua,1)]]
        m+=[(np.array(P),np.array(N),np.array(U),'L:'+l)]
    t=top or chrome; return m+lathe([(0,h-.004),(r*.9,h-.004),(r*.97,h),(r*1.01,h-.006)][::-1],seg,t)+lathe([(r*.98,0),(r*1.01,.006)],seg,t)
def bottle(l,col,cap,r=.043,h=.3,seg=12):
    c=solid('b:'+col,hexs(col),.12); k=solid('k:'+cap,hexs(cap),.4); w=xf(lab2(l,r*1.012,h*.36,c,seg),0,h*.26)
    return lathe([(0,0),(r*.86,0),(r,.02),(r,h*.27)],seg,c)+w[:2]+lathe([(r,h*.61),(r*.93,h*.7),(r*.36,h*.88),(r*.32,h*.92)],seg,c)+lathe([(r*.4,h*.92),(r*.4,h),(0,h)],seg,k)
def bag(l,w=.19,h=.27,d=.075):
    c='L:'+l; f=lambda s:grid(lambda u,v:((u-.5)*w*(1-.05*math.sin(v*pi)),v*h,s*d/2*(math.sin(u*pi)**.6*math.sin(min(1,max(0,(v-.05)/.9))*pi)**.6)+s*.001),6,7,c,None,s<0)
    return f(1)+f(-1)
def fruit(n,t=70,size=256): return ground(ph(n,tris=t,size=size))
food=lambda n,t=130,s=512,nm='long_life_food':ground(ph(nm,tris=t,size=s,nodes=n,key=nm))
def row(items,w,step,dep=(0,),jit=.004,y=0,z=0):
    o=[];x=-w/2;i=0;n=len(items);seq=[];tot=0
    # facings: every product takes 2-4 places side by side
    while tot<w-.02:
        it=items[i%n];b=bbox(it);sw=b[1][0]-b[0][0]+step;k=random.randint(2,4)
        for _ in range(k):
            if tot+sw>w: break
            seq.append((it,sw)); tot+=sw
        i+=1
        if i>60: break
    x=-tot/2
    for it,sw in seq:
        for dz in dep:
            if random.random()<.05: continue
            o+=xf(it,x+sw/2+random.uniform(-jit,jit),y,z+dz+random.uniform(-jit,jit)*2,random.uniform(-.06,.06))
        x+=sw
    return o
def gondola(sets,L=3.0):
    o=box(-L/2,0,-.45,L/2,.12,.45,dark)+box(-L/2,.12,-.02,L/2,1.78,.02,white)
    for x in np.linspace(-L/2,L/2,4): o+=box(x-.02,.0,-.035,x+.02,1.8,.035,steel)
    for k,y in enumerate((.12,.52,.92,1.32)):
        d=.45 if k==0 else .38; o+=box(-L/2,y,-d,L/2,y+.025,d,white)
        for s in (-1,1):
            o+=box(-L/2,y-.012,s*d-(.004 if s>0 else .008),L/2,y+.034,s*d+(.008 if s>0 else .004),cream)
            for q in range(7): x=-L/2+.25+q*.42; o+=box(x-.035,y-.008,s*d+(.008 if s>0 else -.011),x+.035,y+.03,s*d+(.011 if s>0 else -.008),yel if q%3==1 else lite)
            r=row(sets[(k+(0 if s>0 else 2))%len(sets)],L-.08,.012,(.0,),y=y+.026,z=0); o+=xf(r,0,0,s*(d-.12),0 if s>0 else pi)
    return o
# ---- cloth
def fabric(name,src,tint=None,kind=None,trim=(30,30,30)):
    if name in CELL: return name
    tex(name,src,512,tint); c=CELL[name]['col'].resize((512,512),Image.LANCZOS); a=np.asarray(c).astype(float); x=np.linspace(0,1,512); 
    fold=1+.10*np.sin(x*31+2)+.07*np.sin(x*17); y=np.linspace(0,1,512)[:,None]; a*=(fold[None,:]*(.55+.45*y)+(1-(.55+.45*y)))[...,None]; im=Image.fromarray(np.clip(a,0,255).astype('uint8')); d=ImageDraw.Draw(im,'RGBA')
    if kind=='shirt':
        d.rectangle((244,60,268,512),fill=(0,0,0,26)); d.line((243,60,243,512),fill=(0,0,0,90),width=2); d.line((269,60,269,512),fill=(255,255,255,40),width=1)
        for k in range(7): d.ellipse((251,96+k*60,261,106+k*60),fill=(240,236,226,255),outline=(90,80,70,255))
        d.rectangle((318,170,392,256),outline=(0,0,0,80),width=2); d.line((318,184,392,184),fill=(0,0,0,70),width=2)
    if kind=='print': d.rectangle((318,150,372,156),fill=trim+(255,)); d.rectangle((318,162,350,165),fill=trim+(200,))
    if kind=='hood': d.rectangle((160,300,352,400),outline=(0,0,0,90),width=3); d.line((236,80,232,190),fill=(240,238,230,255),width=4); d.line((276,80,280,180),fill=(240,238,230,255),width=4)
    if kind=='jean': d.line((256,0,256,150),fill=(196,140,60,200),width=2); d.arc((90,-60,230,100),0,120,fill=(196,140,60,220),width=3); d.arc((282,-60,422,100),60,180,fill=(196,140,60,220),width=3); d.rectangle((0,0,512,26),fill=(0,0,0,50)); d.ellipse((248,6,264,22),fill=(190,130,70,255))
    CELL[name]['col']=im; return name
def shirt(cell,L=.72,long=True,hood=False,seed=0):
    h=lambda t,K:np.interp(t,[k[0] for k in K],[k[1] for k in K]); W=[(0,.265),(.3,.25),(.62,.262),(.84,.235),(.93,.17),(.98,.085),(1,.072)]; D=[(0,.055),(.3,.06),(.62,.075),(.84,.055),(.93,.045),(1,.05)]; uvf=lambda p,u,v:(np.clip(p[0]/.74+.5,.01,.99),np.clip((p[1]+L)/L*.98+.01,.01,.99))
    def f(u,v):
        a=-u*2*pi; ca,sa=math.cos(a),math.sin(a); w,d=h(v,W),h(v,D); e=lambda q:math.copysign(abs(q)**.72,q); k=1+(.10*math.sin(5*a+seed)+.06*math.sin(11*a+seed*2))*(1-v)**.7; return (e(ca)*w,(v-1)*L+(.02*math.sin(3*a+seed) if v==0 else 0),e(sa)*d*k)
    o=grid(lambda u,v:f(u,v),18,11,cell,uvf,False)
    for s in (-1,1):
        l=.56 if long else .24
        def g(u,v,s=s,l=l):
            a=-u*2*pi; r=.062-.022*v if long else .075-.01*v; cx=s*(.222+.085*v+.02*math.sin(v*3)); cy=-.075-v*l+.03*math.cos(a)*s*0; return (cx+math.cos(a)*r*(1+.1*math.sin(v*9+seed)),cy+(1-v)*.03*math.cos(a)*-s,math.sin(a)*r*.62*(1+.12*math.sin(v*14+seed)))
        o+=grid(g,9,7,cell,uvf,True)
    o+=grid(lambda u,v:(math.cos(-u*2*pi)*(.075+.012*v),-.012+v*.045,math.sin(-u*2*pi)*(.055+.01*v)),12,2,cell,lambda p,u,v:(.05+.9*u,.93+.05*v))
    if hood: o+=grid(lambda u,v:(math.cos(-u*pi)*(.1*math.sin(v*pi)**.6+.02),-.02-.2*v,-.05-math.sin(u*pi)*.06*math.sin(v*pi)-.02),10,7,cell,lambda p,u,v:(.1+.8*u,.5+.4*v),False)
    return o
def pants(cell,L=.98,seed=0):
    uvf=lambda p,u,v:(np.clip(p[0]/.4+.5,.01,.99),np.clip(1+p[1]/L,.01,.99)); o=[]
    for s in (-1,1): o+=grid(lambda u,v,s=s:(s*(.085+.012*v)+math.cos(u*2*pi)*(.095-.022*v)*(1+.06*math.sin(v*12+seed)),-v*L,math.sin(u*2*pi)*(.045-.008*v)*(1+.18*math.sin(v*9+u*6+seed))),10,9,cell,uvf,False)
    return o
def hanger(): m=solid('hang',(92,62,38),.45); return tube((-.2,-.085,0),(0,.01,0),.011,m,6)+tube((0,.01,0),(.2,-.085,0),.011,m,6)+tube((0,.0,0),(0,.075,0),.0035,chrome,5)+tube((0,.075,0),(.022,.1,0),.0035,chrome,5)+tube((.022,.1,0),(0,.118,0),.0035,chrome,5)
JE=fabric('jean1','denim_fabric',None,'jean'); JB=fabric('jean2','denim_fabric_05',(52,58,70),'jean'); JK=fabric('jean3','denim_fabric',(150,128,92),'jean')
S=dict(ging=fabric('ging','gingham_check',None,'shirt'),plaid=fabric('plaid','fabric_pattern_07',None,'shirt'),check=fabric('check','fabric_pattern_05',None,'shirt'),whit=fabric('whit','cotton_jersey',(226,224,218),'shirt'),sky=fabric('sky','cotton_jersey',(142,172,206),'shirt'),olive=fabric('olive','denim_fabric',(98,104,66),'shirt'),blk=fabric('blkt','cotton_jersey',(38,38,42),'print',(179,38,43)),tee=fabric('teew','cotton_jersey',(230,228,222),'print',(20,62,130)),must=fabric('must','cotton_jersey',(206,150,42)),burg=fabric('burg','jogging_melange',(118,34,42),'hood'),grey=fabric('greyh','jogging_melange',None,'hood'),nav=fabric('navh','jogging_melange',(40,54,88),'hood'),knit=fabric('knit','knitted_fleece',(172,150,116)),wool=fabric('wool','poly_wool_herringbone',None,'shirt'),caban=fabric('camel','caban',(170,124,74),'shirt'))
def rail(items,L=1.9,H=1.62):
    o=tube((-L/2,.06,0),(-L/2,H,0),.018,chrome)+tube((L/2,.06,0),(L/2,H,0),.018,chrome)+tube((-L/2-.02,H,0),(L/2+.02,H,0),.016,chrome,10)+tube((-L/2,.22,0),(L/2,.22,0),.013,chrome)
    for s in (-1,1): o+=tube((s*L/2,.06,-.3),(s*L/2,.06,.3),.018,chrome); o+=xf(lathe([(0,0),(.03,0),(.03,.05),(0,.05)],8,rubber),s*L/2,0,-.28)+xf(lathe([(0,0),(.03,0),(.03,.05),(0,.05)],8,rubber),s*L/2,0,.28)
    n=len(items); 
    for k,it in enumerate(items): o+=xf(it,-L/2+.1+k*(L-.2)/(n-1),H-.115,0,pi/2+random.uniform(-.16,.16),1,0,random.uniform(-.02,.02))
    return o
def folded(cell,w=.3,d=.36,h=.035,n=4):
    o=[]
    for k in range(n):
        y=k*h; j=random.uniform(-.006,.006); f=lambda u,v,y=y,j=j:((u-.5)*w+j,y+h*(math.sin(min(1,max(0,v))*pi)**.28),(v-.5)*d)
        o+=grid(lambda u,v,y=y,j=j:(-math.cos(pi*u)*w/2+j,y+.001+(h-.001)*(min(1,60*u*(1-u)*(1 if 1 else 0))**.3 if 0<u<1 else 0)*(min(1,60*v*(1-v))**.3 if 0<v<1 else 0),math.cos(pi*v)*d/2),10,10,cell,lambda p,u,v:(.1+.8*(p[0]/w+.5),.35+.6*(p[2]/d+.5)),False)+quad((-w/2+j,y+.003,-d/2),(w/2+j,y+.003,-d/2),(w/2+j,y+.003,d/2),(-w/2+j,y+.003,d/2),cell)
    return o
# ---- the props
PR={}
def prop(n,at,fn):
    if ONLY and n not in ONLY: return
    m=fn(); PR[n]=(at,m); a,b=bbox(m); print(n,at,sum(len(q[0]) for q in m),'tri',np.round(a,2),np.round(b,2),flush=True)
milk,tom,bean,sard=[food(k) for k in('milk','tomatoes','beans','sardines')]; clean=ground(ph('all_purpose_cleaner',tris=170,size=512)); bleach=ground(ph('bleach_bottle',tris=170,size=512)); spray=ground(ph('lubricant_spray',tris=140,size=256,nodes='^lubricant_spray')); tin=ground(ph('cleaner_tin_01',tris=140,size=256))
B=lambda *a,**k:bottle(*a,**k)
cola=B('cola','2a0f0c','b3121b',.046,.31); lime=B('lime','7fb52a','2f7d12',.046,.31); wat=B('water','bcdcea','1c6fc0',.038,.27); doo=B('doogh','eef0ea','2f7a3c',.044,.3); oilb=B('oil','e3b325','c8261c',.05,.3); sham=B('shampoo','176349','e8efe9',.036,.22)
pk=dict(tea=pack('tea',.13,.17,.07),pasta=pack('pasta',.17,.19,.05),cookie=pack('cookie',.2,.13,.05),rice=pack('rice',.17,.24,.08),wash=pack('wash',.19,.26,.09),tissue=pack('tissue',.22,.11,.11),carton=pack('milk',.075,.2,.075),chips=bag('chips'),puff=bag('puff'),paste=lab2('paste',.05,.12))
prop('shelf','A',lambda:gondola([[pk['tea'],pk['paste'],tom],[bean,sard,pk['pasta']],[pk['pasta'],pk['cookie'],tom],[pk['rice'],oilb]]))
prop('shelf2','A',lambda:gondola([[clean,bleach],[sham,tin,spray],[pk['wash'],bleach],[pk['tissue'],pk['wash']]]))
prop('shelf3','A',lambda:gondola([[pk['chips'],pk['puff']],[pk['cookie'],pk['tea']],[pk['puff'],pk['chips']],[cola,lime,wat]]))
def cooler():
    o=box(-1.1,0,-.36,1.1,.16,.34,dark)+box(-1.1,.16,-.36,1.1,2.0,-.31,lite)+box(-1.1,.16,-.36,-1.05,2.0,.32,white)+box(1.05,.16,-.36,1.1,2.0,.32,white)+box(-1.1,2.0,-.36,1.1,2.32,.36,blue)+box(-1.05,1.96,-.3,1.05,2.0,.3,lite)
    o+=quad((-1.02,2.05,.362),(1.02,2.05,.362),(1.02,2.27,.362),(-1.02,2.27,.362),'L:water',(0,.62,1,.9)); S=[[cola,lime],[wat,doo],[pk['carton'],milk,doo],[lime,cola,wat],[wat,pk['carton']]]
    for k in range(5): y=.18+k*.355; o+=box(-1.05,y,-.3,1.05,y+.012,.22,steel)+box(-1.05,y-.005,.22,1.05,y+.028,.228,lite)+row(S[k],2.02,.01,(0,-.11,),y=y+.013,z=.14)
    for x in (-1.075,-.36,.36,1.075): o+=box(x-.025,.16,.33,x+.025,2.0,.36,steel)
    for x in (-.41,.31,1.02): o+=box(x-.012,.8,.36,x+.012,1.3,.385,chrome)
    return o
prop('fridge','A',cooler)
def produce():
    o=[];cr=ph('plastic_crate_02',tris=700,size=512); cr=ground(cr); a,b=bbox(cr); w,d,h=b[0]-a[0],b[2]-a[2],b[1]-a[1]; k=.58/w; cr=xf(cr,s=k); w,d,h=w*k,d*k,h*k; F=[fruit('food_apple_01'),fruit('food_lime_01'),fruit('food_pomegranate_01',90),ground(ph('bananas',tris=900,size=512,nodes='bunch|hand|bananas_0?5|05'))if 0 else fruit('food_apple_01')]
    o+=box(-1.25,0,-.55,1.25,.1,.55,dark)+box(-1.25,.1,-.55,1.25,.42,-.45,planks)+box(-1.25,.1,.42,1.25,.3,.5,planks)
    for j,(y,z) in enumerate(((.34,.22),(.62,-.28))):
        o+=box(-1.25,y-.05,z-.24,1.25,y-.01,z+.26,planks)
        for i in range(4):
            x=-.93+i*.62; c=xf(cr,x,y,z,0,1,.22); o+=c; f=F[(i+j*2)%3]; r=(bbox(f)[1][0]-bbox(f)[0][0]); n=max(3,int((w-.06)/r)); m=max(2,int((d-.05)/r))
            for u in range(n):
                for v in range(m): px=(u-(n-1)/2)*(w-.06-r)/max(1,n-1); pz=(v-(m-1)/2)*(d-.05-r)/max(1,m-1); py=h*.62+.03*math.cos(px*5)*math.cos(pz*5)+random.uniform(0,.02); co,si=math.cos(.22),math.sin(.22); o+=xf(f,x+px,y+py*co-pz*si,z+py*si+pz*co,random.uniform(0,6),1,random.uniform(-.5,.5))
    return o
prop('produce','A',produce)
mon=xf(ground(load('monitor',tris=500,size=128,over=dict(display='white'))),0,0,0)
def pc(x,y,z,ry=0):
    o=box(-.27,.12,-.02,.27,.45,.02,black)+quad((-.255,.135,.021),(.255,.135,.021),(.255,.435,.021),(-.255,.435,.021),'screen')+box(-.03,.01,-.05,.03,.2,-.02,dark)+box(-.13,0,-.1,.13,.012,.08,dark)+box(-.22,0,.16,.22,.018,.31,black)+quad((-.215,.0185,.305),(.215,.0185,.305),(.215,.0185,.165),(-.215,.0185,.165),'keys'); return xf(o,x,y,z,ry)
def counter(top=True):
    o=box(-1.6,.08,-.33,1.6,.98,.33,oak,.5)+box(-1.55,0,-.28,1.55,.08,.28,dark)+box(-1.68,.98,-.42,1.68,1.03,.42,marb,.33)
    for k in range(4): x=-1.6+k*.8; o+=box(x+.03,.14,.33,x+.77,.92,.345,teak,.9)
    o+=box(-1.6,.94,.33,1.6,.965,.352,steel)
    if top: o+=pc(.95,1.03,-.05,pi)+box(.2,1.03,-.1,.42,1.1,.14,dark)+quad((.22,1.101,.13),(.4,1.101,.13),(.4,1.101,-.02),(.22,1.101,-.02),'keys')
    return o
marb=tex('marb','marble_01',512,None,'2k',(0,0,.5,.5))
prop('counter','A',counter)
prop('checkout','A',lambda:counter()+xf(row([pk['cookie'],pk['chips']],1.1,.02,(0,)),-.85,1.03,.05))
def med():
    o=box(-1.5,0,-.35,1.5,.75,.2,white)+box(-1.5,.75,-.35,1.5,2.3,-.31,white)
    for x in (-1.5,-.5,.5,1.47): o+=box(x,.75,-.33,x+.03,2.3,-.02,white)
    for q in range(6): x=-1.47+q*.49; o+=box(x+.01,.1,.2,x+.48,.7,.212,cream)+box(x+.2,.6,.212,x+.29,.615,.23,chrome)
    M=[pack(i,.13,.07,.06) for i in range(8)]+[pack(2,.1,.16,.05),pack(5,.09,.15,.05),pack(7,.1,.16,.05),pack(3,.08,.15,.05)]
    for k in range(6): y=.76+k*.255; o+=box(-1.5,y,-.33,1.5,y+.015,-.03,white); random.shuffle(M); o+=row(M,2.9,.008,(0,),y=y+.016,z=-.12)+(row(M[4:]+M[:4],2.9,.008,(0,),y=y+.088,z=-.13) if k%2 else [])
    return o+box(-1.5,2.28,-.35,1.5,2.42,0,green)
prop('medshelf','A',med)
prop('rack','A',lambda:rail([shirt(S[k],seed=i*1.7,long=k not in('blk','tee','must'),hood=k in('burg','grey','nav'))+hanger() for i,k in enumerate(['ging','whit','plaid','sky','blk','olive','check','tee','wool','must','ging','sky','plaid','whit','caban','olive'])]))
prop('rack2','A',lambda:rail([(pants([JE,JB,JK][i%3],seed=i) if i%5<2 else shirt(S[['burg','grey','nav','knit'][i%4]],seed=i*1.3,hood=i%4<3))+hanger() for i in range(15)],1.9,1.66))
def foldt():
    o=box(-.95,.74,-.5,.95,.79,.5,oak,.5); 
    for x in (-.88,.88):
        for z in (-.43,.43): o+=box(x-.035,0,z-.035,x+.035,.74,z+.035,oak)
    o+=box(-.9,.2,-.46,.9,.23,.46,oak,.5); K=[S['ging'],JE,S['whit'],S['burg'],S['sky'],JB,S['knit'],S['nav'],S['plaid'],S['grey']]
    for i in range(5):
        for j in range(2): o+=xf(folded(K[(i+j*5)%10],n=random.randint(3,5)),-.74+i*.37,.79,-.21+j*.43,random.uniform(-.04,.04))
    for i in range(4): o+=xf(folded([JE,JB,JK,S['olive']][i],.32,.38,.045,4),-.66+i*.44,.23,0)
    return o
prop('foldtable','A',foldt)
def shoes():
    o=box(-1,0,-.2,1,2,-.17,white); K=[ground(load(n,tris=650,size=128)) for n in('sneakers','loafers','chelsea' if os.path.exists(PI+'/models/chelsea.lod0.glb') else 'sneakers')]
    for x in (-1,-.01,.97): o+=box(x,0,-.2,x+.03,2,.16,white)
    for k in range(5):
        y=.1+k*.39; o+=box(-1,y,-.18,1,y+.025,.16,oak,.5)
        for i in range(6): s=K[(i+k)%3]; a,b=bbox(s); q=.3/max(b[0]-a[0],b[2]-a[2]); o+=xf(s,-.82+i*.33,y+.026,.0,random.uniform(-.1,.1),q)
    return o
prop('shoeshelf','A',shoes)
def wallsh():
    o=box(-1.6,.35,-.06,1.6,2.35,-.02,teak,.5)+tube((-1.5,2.12,.12),(1.5,2.12,.12),.012,chrome)
    for x in(-1.5,1.5): o+=tube((x,2.12,-.03),(x,2.12,.12),.012,chrome)
    for i,k in enumerate(['nav','ging','tee','caban','blk','plaid']): o+=xf(shirt(S[k],hood=k=='nav',long=k not in('tee','blk'),seed=i)+hanger(),-1.28+i*.51,2.0,.12)
    for i in range(6): o+=xf(pants([JB,JE,JK][i%3],.95,i),-1.28+i*.51,1.24,.07)
    return o
prop('wallshirts','A',wallsh)
def cafe():
    t=xf(ground(ph('round_wooden_table_01',tris=900,size=512)),0,0,0); a,b=bbox(t); t=xf(t,s=(1.05/(b[0]-a[0]),.76/b[1],1.05/(b[0]-a[0]))); c=ground(ph('dining_chair_02',tris=700,size=512)); o=t
    for k in range(4): a=k*pi/2+pi/4; o=o+xf(c,math.sin(a)*.82,0,math.cos(a)*.82,a+CH)
    return o+xf(ground(ph('tea_set_01',tris=900,size=512)),0,.765,0,.6)
CH=pi
prop('table','A',cafe)
def outd(): 
    c=ph('outdoor_table_chair_set_01',tris=2600,size=512); return ground(c)
prop('table2','A',lambda:outd())
def cakes():
    o=box(-1.2,0,-.35,1.2,.5,.35,teak,.5)+box(-1.2,.5,-.35,1.2,.53,.35,marb,.5)+box(-1.2,1.2,-.35,1.2,1.23,.1,steel)+box(-1.2,.53,-.35,1.2,1.2,-.32,lite)+box(-1.2,.86,-.32,1.2,.875,.16,steel); C=ground(ph('carrot_cake',tris=700,size=512)); Q=ground(ph('croissant',tris=220,size=512))
    for x in(-1.2,1.18): o+=box(x,.53,-.35,x+.02,1.2,.3,steel)
    for i in range(6): o+=xf(C,-.98+i*.39,.53,0,i,min(1,.32/(bbox(C)[1][0]-bbox(C)[0][0])))
    for i in range(10): o+=xf(Q,-1.05+i*.23,.876,-.08+(i%2)*.1,.4+i,1)
    return o
prop('cakes','A',cakes)
prop('coffee','A',lambda:ground(ph('CoffeeCart_01',tris=9000,size=512)))
prop('menuboard','A',lambda:box(-1.5,-.4,-.03,1.5,1.1,0,dark,1,'menu',None,1))
prop('pizzaboxes','A',lambda:sum([xf(box(-.18,0,-.18,.18,.045,.18,solid('kraft',(196,162,116),.85))+quad((-.18,.0452,.18),(.18,.0452,.18),(.18,.0452,-.18),(-.18,.0452,-.18),'pizzabox'),random.uniform(-.01,.01),k*.0465,0,random.uniform(-.05,.05)) for k in range(9)],[]))
brick=tex('brickA','red_brick',512,None,'2k',(0,0,.5,.5))
def oven():
    o=box(-1.1,0,-.8,1.1,.95,.75,brick,.7)+box(-1.15,.95,-.85,1.15,1.03,.95,marb,.4); f=lambda u,v:(math.cos(-pi*u*2)*1.02*math.cos(v*pi/2),1.03+math.sin(v*pi/2)*.95,-.05+math.sin(-pi*u*2)*.78*math.cos(v*pi/2)); o+=grid(f,26,9,brick,lambda p,u,v:(1-abs(((u*5)%2)-1),v*.95+.02)); fire=solid('fire',(255,150,40),1); soot=solid('soot',(18,14,12),1)
    A=[(-.42,1.03),(-.42,1.35),(-.3,1.52),(0,1.6),(.3,1.52),(.42,1.35),(.42,1.03)]
    for i in range(6): (x0,y0),(x1,y1)=A[i],A[i+1]; o+=quad((x1,y1,.76),(x0,y0,.76),(x0*1.22,1.03+(y0-1.03)*1.18,.79),(x1*1.22,1.03+(y1-1.03)*1.18,.79),marb)+quad((0,1.03,.765),(x1,y1,.765),(x0,y0,.765),(0,1.03,.765),soot)
    for x in(-.2,0,.16): o+=tube((x-.12,1.07,.78),(x+.14,1.09,.8),.03,planks,7)
    for x in(-.18,-.05,.08,.2): o+=quad((x-.06,1.09,.795),(x+.06,1.09,.795),(x+.01,1.3+x*.2,.79),(x-.01,1.3+x*.2,.79),fire)
    return o+lathe([(.2,0),(.2,2.2)],14,steel) and o+xf(lathe([(.2,0),(.2,2.2)],14,steel),0,1.9,-.2)
prop('oven','A',oven)
desk=lambda:ground(ph('metal_office_desk',tris=1800,size=512))
ergo=lambda:ground(load('ergonomic',tris=2600,size=128)) if os.path.exists(PI+'/models/ergonomic.lod0.glb') else ground(ph('modern_arm_chair_01',tris=2000,size=512))
prop('desk','A',lambda:(lambda d:d+pc(0,bbox(d)[1][1],-.1)+xf(ergo(),0,0,.85,pi))(desk()))
def chairs():
    c=ground(ph('SchoolChair_01',tris=900,size=512)); return sum([xf(c,-1.02+k*.68,0,0,random.uniform(-.04,.04)) for k in range(4)],[])
prop('chairs','A',chairs)
prop('armchair','A',lambda:ground(ph('modern_arm_chair_01',tris=2400,size=512)))
def bed():
    sh=tex('sheet','cotton_jersey',256,(214,226,232)); bl=tex('blanket','cotton_jersey',256,(92,150,168)); f=lambda x0,x1,z0,z1,y0,h,r,c,w=.0:grid(lambda u,v:(x0+(x1-x0)*u,y0+h*(min(1,r*min(u,1-u)+.0)**.4)*(min(1,r*min(v,1-v))**.4)+w*math.sin(u*9+v*13)*math.sin(v*21),z1+(z0-z1)*v),14,14,c)
    o=box(-.46,.42,-1,.46,.56,1,white)+f(-.47,.47,-1.0,1.0,.5,.17,14,sh)+f(-.32,.32,-.93,-.5,.655,.13,3,sh,.006)+f(-.485,.485,-.38,1.01,.52,.185,16,bl,.008)
    for z in(-1.04,1.04):
        h=1.08 if z<0 else .86; o+=tube((-.46,0,z),(-.46,h,z),.018,chrome)+tube((.46,0,z),(.46,h,z),.018,chrome)+tube((-.46,h,z),(.46,h,z),.018,chrome)+box(-.44,.5,z-.012,.44,h-.06,z+.012,cream)
    for x in(-.5,.5):
        for y in(.72,.86): o+=tube((x,y,-.6),(x,y,.35),.011,chrome)
        for z in(-.6,-.28,.04,.35): o+=tube((x,.5,z),(x,.86,z),.009,chrome)
    o+=tube((-.44,.3,-.95),(-.44,.3,.95),.02,steel)+tube((.44,.3,-.95),(.44,.3,.95),.02,steel); 
    for x in(-.44,.44):
        for z in(-.95,.95): o+=tube((x,.08,z),(x,.42,z),.02,steel)+xf(lathe([(0,-.02),(.06,-.02),(.06,.02),(0,.02)],10,rubber),x,.06,z,0,1,0,pi/2)
    o+=tube((.72,.05,-.9),(.72,1.95,-.9),.012,chrome)+tube((.6,1.95,-.9),(.84,1.95,-.9),.008,chrome)+xf(bag('water',.12,.2,.05),.62,1.72,-.9)
    for a in range(4): o+=tube((.72,.05,-.9),(.72+math.sin(a*pi/2)*.24,.03,-.9+math.cos(a*pi/2)*.24),.012,chrome)
    return o
prop('bed','A',bed)
prop('extinguisher','A',lambda:ground(ph('korean_fire_extinguisher_01',tris=1100,size=512)))
prop('plant','A',lambda:ground(ph('potted_plant_02',tris=5200,size=512)))
# ---- workshops, factory, street
def cart(n='tool_cart'): return ground(ph(n,tris=2600,size=1024))
prop('tools','B',cart); prop('cart2','B',lambda:cart('industrial_storage_cart')); prop('handtruck','B',lambda:ground(ph('hand_truck',tris=1500,size=512)))
card=lambda:ground(ph('cardboard_box_01',tris=700,size=1024))
def pallet():
    o=[]
    for k in range(7): o+=box(-.6,.115,-.5+k*.151,.6,.135,-.5+k*.151+.095,planks,.9)
    for z in(-.46,0,.46): o+=box(-.6,.02,z-.04,.6,.115,z+.04,planks,.9)
    for k in(-.55,0,.55): o+=box(k-.05,0,-.5,k+.05,.02,.5,planks,.9)
    return o
def boxes():
    o=pallet(); c=card(); a,b=bbox(c); s=(.58/(b[0]-a[0]),.4/b[1],.48/(b[2]-a[2]))
    for y in range(3):
        for x in(-.3,.3):
            for z in(-.25,.25): o+=xf(c,x+random.uniform(-.01,.01),.135+y*.4,z,random.choice([0,pi])+random.uniform(-.03,.03),s)
    return o
prop('pallet','B',pallet); prop('boxes','B',boxes); prop('carton','B',lambda:(lambda c:xf(c,s=.55/(bbox(c)[1][0]-bbox(c)[0][0])))(card()))
def cement():
    o=pallet(); c=ground(ph('cement_bag',tris=600,size=512,)); a,b=bbox(c); L=[b[i]-a[i] for i in range(3)]
    flat=ground(xf(c,0,0,0,0,1,-pi/2)); a,b=bbox(flat); s=(.4/(b[0]-a[0]),.12/(b[1]-a[1]),.5/(b[2]-a[2]))
    for y in range(5):
        for x in(-.4,0,.4):
            for z in(-.25,.25): o+=xf(flat,x*.98,.135+y*.115,z,(y%2)*pi+random.uniform(-.04,.04),s)
    return o
prop('cement','B',cement)
prop('barrel','B',lambda:ground(ph('barrel_03',tris=700,size=512))); prop('crate','B',lambda:ground(ph('plastic_crate_01',tris=1600,size=512))); prop('trash','B',lambda:ground(ph('trashbag',tris=900,size=512)))
def partshelf():
    s=ground(ph('worn_metal_rack',tris=1500,size=512)); a,b=bbox(s); sx,sy=1.5/(b[0]-a[0]),2.0/b[1]; o=[]; P=s[0][0].reshape(-1,3)
    J=ground(ph('plastic_jerrycan',tris=350,size=512)); sp=ground(ph('lubricant_spray',tris=160,size=256,nodes='^lubricant_spray')); c=card(); c=xf(c,s=.3/(bbox(c)[1][0]-bbox(c)[0][0])); ty=xf(lathe([(.1,-.09),(.27,-.09),(.3,-.06),(.3,.06),(.27,.09),(.1,.09),(.1,-.09)],20,rubber),0,.3,0,0,1,0,0)
    for x in(-.75,.75):
        o+=box(x-.75,0,-.25,x-.72,2.1,-.22,bluemet)+box(x+.72,0,-.25,x+.75,2.1,-.22,bluemet)+box(x-.75,0,.22,x-.72,2.1,.25,bluemet)+box(x+.72,0,.22,x+.75,2.1,.25,bluemet)
    S=[[J],[c,sp],[sp,xf(J,s=.8)],[c],[c]]
    for k in range(5): y=.12+k*.45; o+=box(-1.5,y,-.25,1.5,y+.03,.25,steel)+(row(S[k],2.8,.03,(0,),y=y+.031) if k<5 else [])
    return o
prop('partshelf','B',partshelf)
def tyres():
    o=[]; t=[(.19,.0),(.2,.015),(.29,.01),(.325,.04),(.33,.06),(.33,.15),(.325,.17),(.29,.2),(.2,.195),(.19,.21),(.185,.1),(.19,0)]; tr=tex('tread','rubber_tiles',256,(34,34,35))
    for k in range(4): o+=xf(lathe(t,28,rubber,(0,0,1,1)),random.uniform(-.02,.02),k*.212,random.uniform(-.02,.02))
    for k in range(4):
        for i in range(40): a=i/40*2*pi; o+=xf(box(-.017,.045,.327,.017,.165,.336,tr),0,k*.212,0,a)
    return o
prop('tyres','B',tyres)
def lift():
    o=[]
    for s in(-1.45,1.45): o+=box(s-.15,0,-.2,s+.15,2.9,.2,bluemet,.5)+box(s-.3,0,-.45,s+.3,.05,.45,bluemet,.6)+box(s-.17,.35,.2,s+.17,.85,.26,dark)+box(s-.05,.05,.2,s+.05,2.8,.215,steel)
    o+=box(-1.45,2.78,-.12,1.45,2.92,.12,bluemet,.5)
    for s in(-1,1):
        for z in(-1,1): o+=box(min(s*1.42,s*.62),.12,z*.12-.05,max(s*1.42,s*.62),.2,z*.12+.05,yel) if 0 else tube((s*1.38,.16,z*.14),(s*.66,.16,z*.95),.05,yel,6)+xf(lathe([(0,0),(.08,0),(.08,.05),(0,.05)],10,rubber),s*.66,.2,z*.95)
    return o+box(1.6,1.1,-.12,1.72,1.5,.12,red)+box(1.72,1.36,-.05,1.74,1.44,.05,green)
prop('lift','B',lift)
gmet=tex('gmet','blue_metal_plate',512,(66,112,92)); gry=tex('gry','blue_metal_plate',512,(150,154,152)); omet=tex('omet','blue_metal_plate',256,(214,150,30))
def machine():
    o=box(-1.2,.12,-.9,1.2,1.85,.9,gry,.42)+box(-1.24,0,-.94,1.24,.12,.94,dark)+box(-1.22,1.85,-.92,1.22,1.95,.92,gmet,.4)+box(-.82,.68,.9,.22,1.52,.93,gmet)+box(-.76,.74,.93,.16,1.46,.935,solid('glassd',(20,30,36),.08,.4))
    for x in(-.8,.2): o+=box(x-.02,.95,.935,x+.02,1.25,.96,chrome)
    o+=box(.45,.85,.9,1.02,1.62,.99,gmet)+quad((.5,1.2,.991),(.97,1.2,.991),(.97,1.55,.991),(.5,1.55,.991),'screen'); 
    for i,c in enumerate((green,red,yel)): o+=xf(lathe([(0,0),(.034,0),(.034,.03),(0,.034)],12,c),.56+i*.17,1.05,.99,0,1,pi/2)
    for k in range(9): o+=box(-1.05,.25+k*.035,.9,-.2,.265+k*.035,.915,dark)
    for x,z in((-.7,-.4),(.5,-.4)): o+=xf(lathe([(.16,0),(.16,1.3)],14,steel),x,1.95,z)+xf(lathe([(.2,0),(.2,.08)],14,steel),x,2.4,z)
    return o+box(-1.24,.12,.94,1.24,.13,1.2,omet)+tube((1.21,.4,.6),(1.21,1.5,.6),.03,yel)
prop('machine','B',machine)
def belt():
    o=box(-4,.74,-.42,4,.79,.42,rubber)+box(-4,.6,-.5,4,.84,-.43,omet,.3)+box(-4,.6,.43,4,.84,.5,omet,.3)
    for x in(-3.6,-1.8,0,1.8,3.6):
        for z in(-.46,.46): o+=box(x-.035,0,z-.035,x+.035,.62,z+.035,steel)+box(x-.08,0,z-.06,x+.08,.015,z+.06,dark)
    for x in np.arange(-3.9,4,.3): o+=tube((x,.7,-.43),(x,.7,.43),.035,chrome,8)
    c=card(); c=xf(c,s=.46/(bbox(c)[1][0]-bbox(c)[0][0]))
    for k in range(4): o+=xf(c,-3.1+k*1.95,.79,0,.1*k)
    return o
prop('belt','B',belt)
prop('ac','B',lambda:(lambda m:xf(m,0,0,-bbox(m)[0][2]))(ground(ph('exterior_aircon_unit',tris=900,size=512,drop='rusted'))))
prop('util1','B',lambda:ground(ph('utility_box_01',tris=700,size=512))); prop('util2','B',lambda:ground(ph('utility_box_02',tris=700,size=512)))
prop('hydrant','B',lambda:ground(ph('fire_hydrant',tris=1300,size=512,drop='aged'))); prop('barrier','B',lambda:ground(ph('concrete_road_barrier',tris=500,size=512)))
prop('bin','B',lambda:ground(ph('metal_trash_can',tris=1500,size=512,drop='rust')) )
def dump():
    gg=tex('dgreen','blue_metal_plate',512,(38,98,62)); o=[]; pr=lambda z0,z1,x0,x1:0
    o+=quad((-.85,.18,.4),(.85,.18,.4),(.95,1.15,.55),(-.95,1.15,.55),gg)+quad((.85,.18,-.4),(-.85,.18,-.4),(-.95,1.15,-.55),(.95,1.15,-.55),gg)+quad((.85,.18,.4),(.85,.18,-.4),(.95,1.15,-.55),(.95,1.15,.55),gg)+quad((-.85,.18,-.4),(-.85,.18,.4),(-.95,1.15,.55),(-.95,1.15,-.55),gg)
    o+=box(-.99,1.1,-.59,.99,1.17,.59,gg)+grid(lambda u,v:(-1+2*u,1.17+.2*math.sin(v*pi),.6-1.2*v),6,8,gg)
    for x in(-.6,-.2,.2,.6): o+=box(x-.03,.2,.47,x+.03,1.1,.56,gg)
    for x in(-.7,.7):
        for z in(-.32,.32): o+=xf(lathe([(0,-.03),(.09,-.03),(.09,.03),(0,.03)],12,rubber),x,.09,z,0,1,0,pi/2)+box(x-.05,.1,z-.05,x+.05,.2,z+.05,steel)
    t=ground(ph('trashbag',tris=900,size=512)); return o+xf(t,1.3,0,.1,.6)
prop('dumpster','B',dump)
def bench():
    w=planks;o=[]
    for k in range(4): o+=box(-.95,.43,-.2+k*.115,.95,.465,-.2+k*.115+.095,w,.52)
    for k in range(3): o+=xf(box(-.95,0,-.015,.95,.095,.02,w,.52),0,.55+k*.12,-.26-k*.03,0,1,-.22)
    for x in(-.72,.72): o+=tube((x,0,.2),(x,.43,.17),.022,dark)+tube((x,0,-.24),(x,.43,-.2),.022,dark)+tube((x,.43,-.2),(x,.92,-.34),.02,dark)+tube((x,.42,-.22),(x,.42,.22),.02,dark)+tube((x,.43,.2),(x,.62,.2),.016,dark)+tube((x,.62,.2),(x,.62,-.24),.016,dark)
    return o
prop('bench','B',bench)
def shelter():
    gl2=solid('shgl',(168,190,196),.1,.2); o=box(-2,0,-.8,2,.04,.8,gry,.3)+box(-2.15,2.5,-.95,2.15,2.6,.95,gmet,.25)+box(-2.1,2.47,-.9,2.1,2.5,.9,lite)
    for x in(-1.95,0,1.95): o+=box(x-.04,0,-.76,x+.04,2.5,-.68,dark)
    for x in(-.98,.98): o+=box(x-.92,.35,-.73,x+.92,2.25,-.72,gl2)
    o+=box(1.93,.35,-.7,1.95,2.25,.35,dark)+quad((1.925,.4,.3),(1.925,.4,-.65),(1.925,2.2,-.65),(1.925,2.2,.3),'pizzabox')+quad((1.955,.4,-.65),(1.955,.4,.3),(1.955,2.2,.3),(1.955,2.2,-.65),'L:cola')
    for k in range(3): o+=box(-1.5,.43,-.52+k*.13,1.3,.465,-.52+k*.13+.11,planks,.4)
    for x in(-1.2,0,1): o+=box(x-.03,0,-.5,x+.03,.43,-.2,dark)
    return o+tube((2.4,0,.5),(2.4,2.75,.5),.035,steel)+box(2.1,2.15,.47,2.7,2.75,.53,blue)+box(2.2,2.3,.53,2.6,2.6,.535,lite)
prop('shelter','B',shelter)
prop('planter','B',lambda:(lambda p:p+xf(ground(ph('shrub_04',tris=5000,size=512,)),0,bbox(p)[1][1]-.16,0,0,1))(ground(ph('planter_box_01',tris=900,size=512))))
def stall():
    o=box(-1.3,.74,-.6,1.3,.8,.6,planks,.4)
    for x in(-1.24,1.24):
        for z in(-.54,.54): o+=tube((x,0,z),(x,2.35 if z<0 else 2.0,z),.022,steel)
    c=tex('awn','gingham_check',512); o+=grid(lambda u,v:(-1.45+2.9*u,1.95+.45*v-.06*math.sin(u*pi)*math.sin(v*pi),1-1.75*v),10,8,c); f=[fruit('food_apple_01',60),fruit('food_pomegranate_01',70),fruit('food_lime_01',60)]; cr=ground(ph('plastic_crate_02',tris=500,size=512)); a,b=bbox(cr); k=.62/(b[0]-a[0])
    for i in range(4):
        x=-.95+i*.635; o+=xf(cr,x,.8,.05,0,k); q=f[i%3]
        for u in range(6):
            for v in range(4): o+=xf(q,x-.24+u*.095,.8+(b[1]-a[1])*k*.62+random.uniform(0,.03),-.09+v*.095,u*2+v,1.1)
    return o
prop('stall','B',stall)
# ---- pack atlases, bake AO, write glb
for k in ('jean3','camel','wool','knit','must','greyh','leaf'):
    if k in CELL: CELL[k]['size']=256
def atlas(at,size):
    use=set(k for a,m in PR.values() if a==at for *_,k in m); L=sorted(use,key=lambda k:-CELL[k]['size']); area=sum(CELL[k]['size']**2 for k in L); print('atlas',at,len(L),'fill %.2f'%(area/size**2)); pos={}
    n=size//1024; free={1024:[(x*1024,y*1024) for y in range(n) for x in range(n)]}
    def take(s):
        if s>1024: raise Exception('big')
        if free.get(s): return free[s].pop(0)
        if s==1024: raise Exception('atlas full')
        x,y=take(s*2); h=s; free[s]=[(x+h,y),(x,y+h),(x+h,y+h)]; return x,y
    C=Image.new('RGBA',(size,size),(128,128,128,255)); O=Image.new('RGB',(size//2,size//2),(255,160,0)); Nn=Image.new('RGB',(size//2,size//2),(128,128,255))
    for k in L:
        c=CELL[k]; s=c['size']; x,y=take(s); p=max(2,s//64); i=s-2*p; pos[k]=(x+p,y+p,i)
        def put(dst,im,f):
            im=im.resize((i//f,i//f),Image.LANCZOS); a=np.asarray(im); pp=p//f; a=np.pad(a,((pp,pp),(pp,pp),(0,0)),'edge'); dst.paste(Image.fromarray(a),(x//f,y//f))
        put(C,c['col'].convert('RGBA'),1); o=c['orm']; put(O,o if isinstance(o,Image.Image) else Image.new('RGB',(64,64),(255,int(o[0]*255),int(o[1]*255))),2)
        if c['nor'] is not None: put(Nn,c['nor'],2)
    C=C if np.asarray(C)[...,3].min()<250 else C.convert('RGB'); C.save(f'{OUT}/props_{at}.webp',quality=88,method=5,exact=True); O.save(f'{OUT}/props_{at}_orm.webp',quality=82,method=5); Nn.save(f'{OUT}/props_{at}_nor.webp',quality=90,method=5); return pos
def ao(P,N):
    V=P.reshape(-1,3); key=np.round(np.concatenate([V,N.reshape(-1,3)*.4],1)*250).astype(int); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); bv=BVHTree.FromPolygons([tuple(v) for v in V],[(i*3,i*3+1,i*3+2) for i in range(len(P))]); n=14; g=(1+5**.5)/2
    D=[(math.cos(2*pi*i/g)*math.sqrt(1-((i+.5)/n)**2),(i+.5)/n,math.sin(2*pi*i/g)*math.sqrt(1-((i+.5)/n)**2)) for i in range(n)]; A=np.ones(len(ix)); NV=N.reshape(-1,3)
    for q,i in enumerate(ix):
        nn=Vector(NV[i]); 
        if nn.length<.1: continue
        t=nn.orthogonal().normalized(); b=nn.cross(t); o=Vector(V[i])+nn*.004; h=0
        for d in D:
            r=bv.ray_cast(o,t*d[0]+nn*d[1]+b*d[2],.45)
            if r[0] is not None: h+=1-r[3]/.45*.6
        A[q]=1-.78*h/n
    return A[inv]
def write(path):
    j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[dict(name='A',pbrMetallicRoughness={}),dict(name='B',pbrMetallicRoughness={})],accessors=[],bufferViews=[],buffers=[]); bb=bytearray()
    def acc(a,t,c,tg):
        while len(bb)%4: bb.append(0)
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(bb),byteLength=a.nbytes,target=tg)); bb.extend(a.tobytes()); d=dict(bufferView=len(j['bufferViews'])-1,componentType=c,count=len(a),type=t)
        if t=='VEC3' and tg==34962: d['min'],d['max']=a.min(0).tolist(),a.max(0).tolist()
        j['accessors'].append(d); return len(j['accessors'])-1
    sz=dict(A=4096,B=4096); pos={a:atlas(a,sz[a]) for a in sorted(set(p[0] for p in PR.values()))}
    for n,(at,m) in PR.items():
        P=np.concatenate([q[0] for q in m]); N=np.concatenate([q[1] for q in m]); U=[]
        for _,_,u,k in m: x,y,i=pos[at][k]; u=np.clip(u,0,1); U.append(np.stack([(x+u[...,0]*i)/sz[at],(y+(1-u[...,1])*i)/sz[at]],-1))
        A=ao(P,N); V=np.concatenate([P.reshape(-1,3),N.reshape(-1,3),np.concatenate(U).reshape(-1,2),A[:,None]],1).astype('f'); q=np.round(V*[2000]*1 if 0 else V*np.array([2000]*3+[60]*3+[8192]*2+[24])).astype(int); _,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); W=V[ix]; inv=inv.reshape(-1).astype('uint32')
        c=(np.clip(W[:,8],0,1)*255).astype('uint8'); col=np.stack([c,c,c,np.full_like(c,255)],1); pr=dict(attributes=dict(POSITION=acc(W[:,:3].copy(),'VEC3',5126,34962),NORMAL=acc(W[:,3:6].copy(),'VEC3',5126,34962),TEXCOORD_0=acc(W[:,6:8].copy(),'VEC2',5126,34962),COLOR_0=acc(col,'VEC4',5121,34962)),indices=acc(inv,'SCALAR',5125,34963),material='AB'.index(at)); j['accessors'][pr['attributes']['COLOR_0']]['normalized']=True
        j['meshes'].append(dict(name=n,primitives=[pr])); j['nodes'].append(dict(name=n,mesh=len(j['meshes'])-1)); j['scenes'][0]['nodes'].append(len(j['nodes'])-1)
    while len(bb)%4: bb.append(0)
    j['buffers']=[dict(byteLength=len(bb))]; s=json.dumps(j).encode(); s+=b' '*(-len(s)%4); open(path,'wb').write(b'glTF'+struct.pack('<II',2,28+len(s)+len(bb))+struct.pack('<I',len(s))+b'JSON'+s+struct.pack('<I',len(bb))+b'BIN\0'+bytes(bb))
write(OUT+'/props.raw.glb')
