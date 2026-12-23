import bpy,bmesh,numpy as np,os
from mathutils import Matrix,Vector
from PIL import Image,ImageFilter
from scipy import ndimage as nd
S='/tmp/claude-0/s/006054024486/scratchpad/ch/'; R='/home/user/microsoft/microsoft-rocketbox/Assets/'; N=2048
rd=lambda n:np.asarray(Image.open(S+n+'.png')).astype(np.float32)/255
def sv(n,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(S+'out/'+n+'.png')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(f):
    old=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=R+f); n=[o for o in bpy.data.objects if o not in old]
    return [o for o in n if o.type=='ARMATURE'][0],[o for o in n if o.type=='MESH'][0]
A12,a12=load('Avatars/Adults/Male_Adult_12/Export/Male_Adult_12.fbx'); A1,s1=load('Avatars/Professions/Sports_Male_01/Export/Sports_Male_01.fbx')
def arr(o):
    me=o.data; v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); M=np.array(o.matrix_world); v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    u=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',u); f=np.array([p.vertices[:] for p in me.polygons]); l=np.array([p.loop_indices[:] for p in me.polygons]); m=np.array([p.material_index for p in me.polygons]); return v,u.reshape(-1,2)[l],f,m
va,ua,fa,ma=arr(a12); vs,us,fs,ms=arr(s1)
def raster(uv,val=None):
    out=np.full((N,N)+(() if val is None else (3,)),0. if val is None else np.nan)
    for i,t in enumerate(uv):
        p=np.c_[t[:,0]*N-.5,(1-t[:,1])*N-.5]; x0,y0=np.maximum(np.floor(p.min(0)-1).astype(int),0); x1,y1=np.minimum(np.ceil(p.max(0)+1).astype(int),N-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(d)<1e-9: continue
        a=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/d; b=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/d; c=1-a-b; k=(a>=-.02)&(b>=-.02)&(c>=-.02)
        if val is None: out[y0:y1+1,x0:x1+1][k]=1
        else: out[y0:y1+1,x0:x1+1][k]=(a[...,None]*val[i][0]+b[...,None]*val[i][1]+c[...,None]*val[i][2])[k]
    return out
# ── پوست: هم‌رنگ کردن بدن با سر ──
Hc,Hs=rd('a12_head_color'),rd('s1_head_color'); ref=(slice(1010,1150),slice(150,560)); lin=lambda c:np.power(c,2.2); 
ta,tb=Hc[ref].reshape(-1,3),Hs[ref].reshape(-1,3); print('ref',ta.mean(0),tb.mean(0))
def dark(c): r=c/tb.mean(0); g=r.mean(-1,keepdims=True); r=g+(r-g)*.55; return ta.mean(0)*np.power(np.maximum(r,.02),1.25)
bodyC=dark(rd('s1_body_color')); headD=dark(Hs)
cov=raster(ua[ma==1]); inside=nd.distance_transform_edt(cov>0); w=ss(6,150,inside)[...,None]; w=np.where(((np.arange(N)[:,None]>1220)&(np.arange(N)[None,:]<750)&(cov>0))[...,None],1,w); headC=Hc*w+headD*(1-w)
hn1,hn2=rd('a12_head_normal'),rd('s1_head_normal'); headN=hn1*w+hn2*(1-w); headN[...,:2]+=0
covs=raster(us[ms==1]); allc=(cov>0)|(covs>0); ii=nd.distance_transform_edt(~nd.binary_erosion(allc,iterations=2),return_distances=False,return_indices=True); headC=headC[ii[0],ii[1]]
spec=nd.gaussian_filter(rd('a12_head_specular').mean(-1),3); hair=ss(.27,.15,headC.mean(-1)-.0)*(np.arange(N)[:,None]<1010); sk=nd.gaussian_filter(headC[...,0]-headC[...,2],8); hair=ss(.10,.045,sk)*(np.arange(N)[:,None]<1010); print('hair',hair.mean(),'spec',spec[300:900,700:1300].mean()); rough=np.clip(.60-.25*(spec-spec[300:900,700:1300].mean()),.42,.75); rough=rough*(1-hair)+.97*hair; sv('head_r',np.dstack([np.ones((N,N)),rough,np.zeros((N,N))]))
grain=np.random.default_rng(1).random((N,N)); grain=nd.gaussian_filter(grain,1.6); grain=(grain-grain.mean())/grain.std(); headC=headC*(1+.22*grain*hair)[...,None]
gx,gy=np.gradient(grain)[::-1]; hn=np.dstack([-gx*.55*hair,-gy*.55*hair,np.zeros((N,N))])
sv('head_c',headC); hq=(headN*2-1); hq[...,:2]+=hn[...,:2]; hq/=np.linalg.norm(hq,axis=-1,keepdims=True); sv('head_n',hq*.5+.5); sv('body_c',bodyC); sv('body_n',rd('s1_body_normal'))
# ── هندسه ──
keepHeadS=np.zeros(len(fs),bool); cuv=us.mean(1)
for i in np.where(ms==1)[0]:
    x,y=int(cuv[i,0]*N),int((1-cuv[i,1])*N); z=vs[fs[i]][:,2].mean(); pq=[(int(min((1-q[1])*N,N-1)),int(min(q[0]*N,N-1))) for q in us[i]]; keepHeadS[i]=z<1.575 and min(inside[a,b] for a,b in pq)<14
torsoUV=(cuv[:,0]>.32)&(cuv[:,0]<.68)&(cuv[:,1]>.18); cz=vs[fs].mean(1); arm=(ms==0)&~torsoUV&((np.abs(cz[:,0])>.24)|(cz[:,2]>1.2))
print('neck faces',keepHeadS.sum(),'z',vs[fs[keepHeadS]][...,2].min(),vs[fs[keepHeadS]][...,2].max(),'torso z',cz[(ms==0)&torsoUV][:,2].min(),'arm',arm.sum())
cua=ua.mean(1); caz=va[fa].mean(1); jeans=(ma==0)&(((cua[:,0]<.305)|(cua[:,0]>.73))&(cua[:,1]>.578)); shoes=(ma==0)&(caz[:,2]<.17)&~jeans
print('jeans z',va[fa[jeans]][...,2].min(),va[fa[jeans]][...,2].max(),'shoes',shoes.sum())
# هیکل ورزیده
def buff(v):
    v=v.copy(); sx=np.sign(v[:,0]); ax=np.abs(v[:,0]); v[:,0]+=sx*.017*ss(.09,.19,ax)*ss(1.05,1.25,v[:,2])
    sh=np.array([.21,.025,1.428]); el=np.array([.40,.0,1.235]); 
    b={x.name:np.array(A1.matrix_world@x.head_local) for x in A1.data.bones}; sh,el,wr=b['Bip01 L UpperArm'],b['Bip01 L Forearm'],b['Bip01 L Hand']
    m=v*[1,1,1]; m[:,0]=np.abs(m[:,0])
    sh,el,wr=[q*[np.sign(q[0]),1,1]+[.015,0,0] for q in(sh,el,wr)]; inA=ax>.17
    d=el-sh; t=((m-sh)@d)/(d@d); ax1=sh+np.clip(t,0,1)[:,None]*d; k=.17*np.sin(np.clip(t*.86+.12,0,1)*np.pi)**.8
    d2=wr-el; t2=((m-el)@d2)/(d2@d2); ax2=el+np.clip(t2,0,1)[:,None]*d2; k2=.11*np.sin(np.clip(t2*1.05+.18,0,1)*np.pi)
    lo=t2>0; c=np.where(lo[:,None],ax2,ax1); kk=np.where(lo,k2,k)*ss(.17,.24,ax); r=(m-c)*kk[:,None]*inA[:,None]; r[:,0]*=np.sign(v[:,0]); v+=r
    ch=ss(1.12,1.24,v[:,2])*(1-ss(1.36,1.44,v[:,2]))*(1-ss(.13,.19,ax)); v[:,1]-=.012*ch*(v[:,1]<-.02); return v
vsb=buff(vs)
from mathutils.bvhtree import BVHTree
hf=fa[(ma==1)]; bv=BVHTree.FromPolygons(va.tolist(),hf.tolist()); nkv=np.unique(fs[keepHeadS]); ins={}
for i in np.where(keepHeadS)[0]:
    for a,q in zip(fs[i],us[i]): ins[a]=max(ins.get(a,0),inside[int(min((1-q[1])*N,N-1)),int(min(q[0]*N,N-1))])
cp=[];cd=[]
for a in nkv:
    if ins[a]>1: loc,no,_,d=bv.find_nearest(Vector(vsb[a])); q=np.array(loc)-np.array(no)*.0009*min(1,ins[a]/12); cp.append(vsb[a].copy()); cd.append(q-vsb[a])
cp=np.array(cp);cd=np.array(cd); print('collar pts',len(cp),'max move',np.linalg.norm(cd,axis=1).max())
near=np.where((vsb[:,2]>1.38)&(vsb[:,2]<1.6)&(np.abs(vsb[:,0])<.16))[0]
for a in near:
    d=np.linalg.norm(cp-vsb[a],axis=1); 
    if d.min()<1e-6: vsb[a]+=cd[d.argmin()]; continue
    ww=1/d**3; vsb[a]+=(ww[:,None]*cd).sum(0)/ww.sum()*np.exp(-(d.min()/.03)**2)
b={x.name:np.array(A1.matrix_world@x.head_local) for x in A1.data.bones}
vab=va.copy(); leg=np.zeros(len(va),bool); leg[np.unique(fa[jeans])]=1
for sd in(1,-1):
    hp,kn,ft=[b['Bip01 %s %s'%('L' if sd>0 else 'R',n)] for n in('Thigh','Calf','Foot')]; q=leg&(np.sign(va[:,0])==sd); z=va[q][:,2]; c=np.where((z>kn[2])[:,None],kn+(hp-kn)*np.clip((z-kn[2])/(hp[2]-kn[2]),0,1)[:,None],ft+(kn-ft)*np.clip((z-ft[2])/(kn[2]-ft[2]),0,1)[:,None]); k=.09*(1-ss(.62,.82,z))+.03; d=va[q]-c; d[:,2]=0; nv=va[q]+d*k[:,None]; vab[q]=nv
# ── رکابی ──
def region(p): # مثبت یعنی پارچه
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; fr=ss(.03,-.04,y) if False else np.clip((.03-y)/.07,0,1); rz=.075+.085*fr
    neck=np.sqrt((x/.094)**2+((z-1.505)/rz)**2)-1; armx=.152+.04*np.clip((1.335-z)/.05,0,1)**1.5-.012*np.exp(-((z-1.385)/.035)**2); a=(armx-x); a=np.where(z<1.29,.05,a)
    return np.minimum(neck*np.where(neck>0,.08,.1),a)
bt=(ms==0)&torsoUV
sv('jean_c',np.clip(rd('a12_body_color'),0,1)); sv('jean_n',rd('a12_body_normal'))
# ── مونتاژ ──
def mk(name,V,F,U,src,mat,sm=True):
    used=np.unique(F); mp=-np.ones(len(V),int); mp[used]=np.arange(len(used)); me=bpy.data.meshes.new(name); me.from_pydata(V[used].tolist(),[],mp[F].tolist()); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',U.reshape(-1)); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    gn={g.index:g.name for g in src.vertex_groups}; vg={}
    for i,u in enumerate(used):
        for g in src.data.vertices[int(u)].groups:
            if g.weight>.004: n=gn[g.group]; (vg.get(n) or vg.setdefault(n,o.vertex_groups.new(name=n))).add([i],g.weight,'REPLACE')
    mat and me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(F)); return o
def material(n,c,nm,rough,spec=.5,alpha=False,ns=1):
    m=bpy.data.materials.new(n); 
    try: m.use_nodes=True
    except Exception: pass
    t=m.node_tree; p=[x for x in t.nodes if x.type=='BSDF_PRINCIPLED'][0]; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(S+'out/'+c+'.png'); t.links.new(i.outputs[0],p.inputs['Base Color']); j=t.nodes.new('ShaderNodeTexImage'); j.image=bpy.data.images.load(S+'out/'+nm+'.png'); j.image.colorspace_settings.name='Non-Color'; q=t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value=ns; t.links.new(j.outputs[0],q.inputs['Color']); t.links.new(q.outputs[0],p.inputs['Normal']); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=spec
    if n in('head',): k=t.nodes.new('ShaderNodeTexImage'); k.image=bpy.data.images.load(S+'out/head_r.png'); k.image.colorspace_settings.name='Non-Color'; z=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(k.outputs[0],z.inputs[0]); t.links.new(z.outputs['Green'],p.inputs['Roughness'])
    if alpha: r=t.nodes.new('ShaderNodeMath'); r.operation='GREATER_THAN'; r.inputs[1].default_value=.5; t.links.new(i.outputs[1],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Alpha'])
    return m
eye=(ma==1)&(np.abs(caz[:,2]-1.685)<.02)&(cua[:,0]>.2)&(cua[:,0]<.36)&(cua[:,1]<.16); 
# پوست زیر رکابی حذف می‌شود
rv=region(vsb); hid=bt&(rv[fs].min(1)>.016)&(cz[:,2]<1.40)|bt&(cz[:,2]<1.12)
# پوسته‌ی رکابی
from scipy.interpolate import RBFInterpolator
ush=us.copy(); nf_=np.where(keepHeadS&(cz[:,2]<1.53))[0]; cn=np.cross(vsb[fs[:,1]]-vsb[fs[:,0]],vsb[fs[:,2]]-vsb[fs[:,0]]); 
for side in(0,1):
    q=np.where(bt&((cuv[:,1]>.55)==bool(side))&(cz[:,2]>1.22))[0]; P=vsb[fs[q]].reshape(-1,3); U=us[q].reshape(-1,2); _,k=np.unique(P.round(5),axis=0,return_index=True); f=RBFInterpolator(P[k],U[k],kernel='linear',neighbors=None)
    n=nf_[(cz[nf_][:,1]>.02)==bool(side)]; ush[n]=f(vsb[fs[n]].reshape(-1,3)).reshape(-1,3,2)
tk=(bt|np.isin(np.arange(len(fs)),nf_))&(rv[fs].max(1)>-.012); T=mk('tank',vsb,fs[tk],ush[tk],s1,None); me=T.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); PL=bm.verts.layers.float_vector.new('p0')
for v in bm.verts: v[PL]=v.co
for _ in range(3): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary and v.co.z<1.36 and v.co.y<0],factor=.45,use_axis_x=True,use_axis_y=True,use_axis_z=True)
bm.normal_update()
jv=vab[np.unique(fa[jeans])]; jv=jv[jv[:,2]>.86]
for v in bm.verts:
    z=v.co.z; lo=float(ss(1.20,.98,z)) if False else float(np.clip((1.18-z)/.2,0,1)); n=v.normal.copy(); n.z*=.3; v.co+=n*(.0065+.007*lo)
bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1,use_grid_fill=True,smooth=.6)
uvl=bm.loops.layers.uv.active; dl=bm.verts.layers.deform.active; J=vab[np.unique(fa[jeans])]; jid=np.unique(fa[jeans]); cy=-.02
def rad(ang,z):
    k=(np.abs(J[:,2]-max(min(z,.995),.86))<.03); a=np.arctan2(J[k,1]-cy,J[k,0]); r=np.hypot(J[k,0],J[k,1]-cy); d=np.abs(np.angle(np.exp(1j*(a-ang)))); q=d<.3; return r[q].max() if q.any() else 0
def fit(v,extra):
    ang=np.arctan2(v.co.y-cy,v.co.x); r=np.hypot(v.co.x,v.co.y-cy); R0=max(r,rad(ang,v.co.z)+extra) if v.co.z<1.03 else r; v.co.x=np.cos(ang)*R0; v.co.y=cy+np.sin(ang)*R0
gi={g.index:g.name for g in a12.vertex_groups}; tg=lambda n:(T.vertex_groups.get(n) or T.vertex_groups.new(name=n)).index
for step in range(5):
    E=[e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts)<1.075-step*.03+.02*(step==0)]; info={}
    for e in E:
        l=e.link_loops[0]
        for q in (l,l.link_loop_next): info[(q.vert.index if 0 else q.vert)]=q[uvl].uv.copy()
    uvs={}; r=bmesh.ops.extrude_edge_only(bm,edges=E); nv=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]; nf=[g for g in r['geom'] if isinstance(g,bmesh.types.BMFace)]
    near={}
    for v in nv:
        o0=min((q for e in v.link_edges for q in [e.other_vert(v)] if q in info),key=lambda q:(q.co-v.co).length); near[v]=o0
    for v in nv: v.co.z-=.031; fit(v,.006+.0025*np.sin(np.arctan2(v.co.y-cy,v.co.x)*9))
    for v in nv: 
        d=np.linalg.norm(J-np.array(v.co),axis=1); j=int(jid[d.argmin()]); w=v[dl]; w.clear()
        for g in a12.data.vertices[j].groups:
            if g.weight>.01: w[tg(gi[g.group])]=g.weight
    for f in nf:
        for l in f.loops:
            o0=near.get(l.vert,l.vert); 
            cand=[q[uvl].uv for q in o0.link_loops if q.face not in nf]
            if cand:
                # یووی همان سمت (جلو یا پشت)
                ref=[c for c in cand if (c.y>.5)==(f.calc_center_median().y>cy)] or cand; u=ref[0].copy(); 
                if l.vert in near: u.y+=.019 if u.y>.5 else -.019
                l[uvl].uv=u
BB=BVHTree.FromPolygons(vsb.tolist(),fs[(bt|arm|keepHeadS)].tolist())
for v in bm.verts:
    if v.co.z<1.05: continue
    loc,no,_,d=BB.find_nearest(v.co); sd=(v.co-loc).dot(no)
    if sd<.0065: v.co+=no*(.0065-sd)
JB=BVHTree.FromPolygons(vab.tolist(),fa[jeans].tolist())
for it in range(14):
    q=[v for v in bm.verts if not v.is_boundary and .86<v.co.z<1.13]; bmesh.ops.smooth_vert(bm,verts=q,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=False)
    for v in bm.verts:
        if v.co.z>1.16: continue
        for B,g in((JB,.011),(BB,.0065)):
            loc,no,_,d=B.find_nearest(v.co)
            if loc is None or d>.05: continue
            if abs(no.z)>.7: continue
            sd=(v.co-loc).dot(no)
            if sd<g: k=Vector((no.x,no.y,0)).normalized(); v.co+=k*(g-sd)
print('tank z',min(v.co.z for v in bm.verts)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
for v in bm.verts:
    if v.co.z<1.03: v[PL]=v.co
bm.to_mesh(me); bm.free()
me=T.data; me.calc_loop_triangles(); TU=np.array([[me.uv_layers[0].data[l].uv[:] for l in t.loops] for t in me.loop_triangles]); lay=me.attributes['p0'].data; p0=np.array([d.vector[:] for d in lay]); TP=np.array([p0[list(t.vertices)] for t in me.loop_triangles])
pos=raster(TU,TP); reg=np.where(np.isnan(pos[...,0]),np.nan,region(np.nan_to_num(pos))); valid=~np.isnan(reg); idx=nd.distance_transform_edt(~valid,return_distances=False,return_indices=True); regF=reg[idx[0],idx[1]]; posF=pos[idx[0],idx[1]]
s4n=rd('s4_body_normal'); yy,xx=np.mgrid[0:N,0:N].astype(np.float32); X=(xx/N-.327)/.346*.35+.325; Y=(yy/N-.095)/.707*.80+.045; tn=np.stack([nd.map_coordinates(s4n[...,k],[Y*N,X*N],order=1,mode='nearest') for k in range(3)],-1)
s4c=rd('s4_body_color'); L=s4c.mean(-1); L=nd.map_coordinates(L,[Y*N,X*N],order=1,mode='nearest'); Ls=nd.gaussian_filter(L,28); det=np.clip(L/np.maximum(Ls,.03),.8,1.2); det=1+(det-1)*.25
mus=rd('s1_body_normal'); ny=(tn[...,1]-.5)*2; nx=(tn[...,0]-.5)*2; RC=np.arctan2(posF[...,1]-cy,posF[...,0])*.165; rib=np.sin(RC*2*np.pi/.0044); 
fd=ss(1.05,1.13,posF[...,2]); ny=(ny-nd.gaussian_filter(ny,70))*fd; nx=(nx-nd.gaussian_filter(nx,70))*fd; tn=.5+(tn-.5)*[1,1,0]*fd[...,None]+np.array([0,0,.5]); mus=.5+(mus-.5)*[1,1,0]*fd[...,None]+np.array([0,0,.5])
sh=.82+.16*ny+.05*nx+.04*((mus[...,1]-.5)*2); 
ao=1-.10*ss(1.05,.9,posF[...,2])-.10*ss(.10,.18,np.abs(posF[...,0])); stain=nd.gaussian_filter(np.random.default_rng(3).random((N,N)),22); stain=(stain-stain.mean())/stain.std()
t=sh*ao*(1+.016*rib)*(1+.012*stain); hem=(regF<.0095); t=np.where(hem,t*1.02,t); t=np.where(np.abs(regF-.0095)<.0010,t*.80,t); t=t*(1-.18*np.exp(-np.maximum(regF,0)/.0016)); t=np.where(np.abs(posF[...,2]-.892)<.0012,t*.8,t)
al=np.clip(regF/.0008+.5,0,1); sv('tank_c',np.dstack([t*1.0,t*.985,t*.955,al])); 
def blendn(a,b,k): r=a*2-1; q=b*2-1; r=np.dstack([r[...,0]*k+q[...,0],r[...,1]*k+q[...,1],np.ones((N,N))]); r/=np.linalg.norm(r,axis=-1,keepdims=True); return r*.5+.5
rn=np.dstack([.5+.10*np.cos(RC*2*np.pi/.0044),np.full((N,N),.5),np.ones((N,N))]); sv('tank_n',blendn(blendn(tn,rn,1.25),mus,.45))
# سایه‌ی رکابی روی پوست
tnm=0
sk=bodyC*(1-.42*np.exp(-np.abs(np.minimum(regF,0))/.006)*valid*(regF<.0))[...,None]; sv('body_c',sk)
Mh=material('head','head_c','head_n',.5); Mb=material('skin','body_c','body_n',.6); Mt=material('tank','tank_c','tank_n',.92,.2,True); Mj=material('jeans','jean_c','jean_n',.85,.25)
Me=material('eye','head_c','head_n',.06,.6,False,0); T.data.materials.append(Mt)
O=[mk('head',va,fa[(ma==1)&~eye],ua[(ma==1)&~eye],a12,Mh),mk('eyes',va,fa[eye],ua[eye],a12,Me),mk('neck',vsb,fs[keepHeadS],us[keepHeadS],s1,Mh),mk('skin',vsb,fs[(bt|arm)&~hid],us[(bt|arm)&~hid],s1,Mb),mk('jeans',vab,fa[jeans|shoes],ua[jeans|shoes],a12,Mj)]
O.append(T)
bpy.data.objects.remove(a12); bpy.data.objects.remove(s1); bpy.data.objects.remove(A1); arm_o=A12
arm_o.animation_data_clear()
for o in O:
    mw=o.matrix_world.copy(); o.parent=arm_o; o.matrix_parent_inverse=arm_o.matrix_world.inverted(); mo=o.modifiers.new('a','ARMATURE'); mo.object=arm_o
# ── انیمیشن ──
from bpy_extras import anim_utils
sc=bpy.context.scene; sc.render.fps=30; tr=arm_o.animation_data_create()
for name,f in (('Idle','_static/m_idle_breathe_01'),('Walk','_xy/m_walk_cool_01'),('Run','_xy/m_run_neutral'),('Sit','_static/m_sit_chair_breathe_01')):
    old=set(bpy.data.objects); oa=set(bpy.data.actions); bpy.ops.import_scene.fbx(filepath=R+'Animations/all_animations_max_motextr'+f+'.max.fbx'); new=[o for o in bpy.data.objects if o not in old]; src=[o for o in new if o.type=='ARMATURE' and 'Bip01 Head' in o.data.bones][0]; act=src.animation_data.action; f0,f1=map(int,act.frame_range); f1=min(f1,f0+240) if name=='Idle' else f1
    na=bpy.data.actions.new(name); arm_o.animation_data.action=na; bones=[p for p in arm_o.pose.bones if p.name in src.pose.bones]
    for p in bones: p.rotation_mode='QUATERNION'
    step=2 if name=='Idle' else 1; prev={}; prevloc={}
    for fr in range(f0,f1+1,step):
        sc.frame_set(fr); P={}
        for p in bones:
            s=src.pose.bones[p.name]; W=src.matrix_world@s.matrix; W=arm_o.matrix_world.inverted()@W; q=W.to_quaternion(); par=p.parent
            pm=P.get(par.name) if par else None; rest=p.bone.matrix_local; base=(pm@par.bone.matrix_local.inverted()@rest) if par else rest
            loc=W.translation if not par else base.translation; m=Matrix.LocRotScale(loc,q,None); P[p.name]=m; bs=base.inverted()@m; qb=bs.to_quaternion(); 
            if p.name in prev and prev[p.name].dot(qb)<0: qb.negate()
            prev[p.name]=qb; p.rotation_quaternion=qb; p.keyframe_insert('rotation_quaternion',frame=(fr-f0))
            if not par: prevloc[fr-f0]=tuple(arm_o.matrix_world@W.translation)
            if not par: p.location=bs.translation; p.keyframe_insert('location',frame=(fr-f0))
    rp=[p for p in bones if not p.parent][0]; F=sorted(prevloc); X=np.array([prevloc[k] for k in F]); tt=np.linspace(0,1,len(F))[:,None]; D=X[-1]-X[0]; D[2]=0
    W0=arm_o.matrix_world.to_3x3(); 
    for k,x,t1 in zip(F,X,tt[:,0]):
        x2=x-D*t1; mean=(X-D*tt).mean(0); x2=np.array([x2[0]-mean[0],x2[1]-mean[1],x2[2]]); m=Matrix.LocRotScale(arm_o.matrix_world.inverted()@Vector(x2),None,None).translation; rl=rp.bone.matrix_local; rp.location=rl.to_3x3().inverted()@(m-rl.translation); rp.keyframe_insert('location',frame=k)
    print(name,'drift',D.round(3)); prevloc={}
    tk=arm_o.animation_data.nla_tracks.new(); tk.name=name; tk.strips.new(name,0,na); arm_o.animation_data.action=None; print(name,f1-f0)
    for o in new: bpy.data.objects.remove(o)
for t in arm_o.animation_data.nla_tracks: t.mute=True
bpy.ops.wm.save_as_mainfile(filepath=S+'out/hero.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=S+'out/hero.glb',export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='WEBP',export_image_quality=88,export_tangents=False,export_skins=True,export_optimize_animation_size=True)
print({o.name:len(o.data.polygons) for o in O})
