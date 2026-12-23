# درخت‌های واقعی از اسکن‌های CC0 پلی‌هیون: تنه‌ی ساده‌شده + کارت‌های برگ رندرشده از خود درخت
# Usage: python -I build_trees.py <zuujis-cc0> <out-dir>
import bpy,sys,json,glob,os,math
import numpy as np
from PIL import Image
Z,OUT=sys.argv[1:3]; os.makedirs(OUT,exist_ok=True); rs=np.random.RandomState(7); D=bpy.data
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
CT={5126:('<f4',4),5125:('<u4',4),5123:('<u2',2)}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
SP=[('A','nature-3/jacaranda_tree','jacaranda_tree_LOD0','trunk',.40,60,1700),('B','nature-2/island_tree_01','island_tree_01_LOD0','island_tree_01$',1.42,46,1300),('C','nature-5/tree_small_02','tree_small_02_LOD0','trunk',1.5,40,1000),('F','nature-2/fir_tree_01','fir_tree_01_c_LOD0','trunk',.62,54,420)]
def load(t,node):
    p=f'{Z}/polyhaven-models-{t}/1k'; g=json.load(open(glob.glob(p+'/*.gltf')[0])); B=[np.memmap(p+'/'+b['uri'],mode='r') for b in g['buffers']]
    def acc(i): a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; dt,sz=CT[a['componentType']]; n=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(B[v['buffer']],dtype=dt,count=a['count']*n,offset=o).reshape(-1,n)
    m=g['meshes'][next(n for n in g['nodes'] if n.get('name')==node)['mesh']]; R={}
    for q in m['primitives']: p0=acc(q['attributes']['POSITION']); R[g['materials'][q['material']]['name']]=(p0,acc(q['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in q['attributes'] else np.stack([np.arctan2(p0[:,2],p0[:,0])/6.2832+.5,p0[:,1]/3%1],1),acc(q['indices']).reshape(-1,3).astype(np.int64))
    return R,p+'/textures/'
def mesh(name,P,U,F,m):
    u,inv=np.unique(F.ravel(),return_inverse=True); P=P[u]; F=inv.reshape(-1,3); me=D.meshes.new(name); n=len(F); me.vertices.add(len(P)); me.vertices.foreach_set('co',np.stack([P[:,0],-P[:,2],P[:,1]],1).astype('f4').ravel()); me.loops.add(n*3); me.loops.foreach_set('vertex_index',F.ravel().astype('i4')); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*3,3,dtype='i4')); l=me.uv_layers.new(name='uv'); uv=U[u][F.ravel()].copy(); uv[:,1]=1-uv[:,1]; l.data.foreach_set('uv',uv.astype('f4').ravel()); me.materials.append(m); me.update(); me.validate(); o=D.objects.new(name,me); S.collection.objects.link(o); return o
def mat(n,f,gain=1.25):
    m=D.materials.new(n); m.use_nodes=True; t=m.node_tree; N=t.nodes; N.clear(); o=N.new('ShaderNodeOutputMaterial'); i=N.new('ShaderNodeTexImage'); i.image=D.images.load(f); d=N.new('ShaderNodeBsdfDiffuse'); tr=N.new('ShaderNodeBsdfTranslucent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; h=N.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=gain; t.links.new(i.outputs[0],h.inputs['Color']); t.links.new(h.outputs[0],d.inputs[0]); t.links.new(h.outputs[0],tr.inputs[0]); t.links.new(d.outputs[0],mx.inputs[1]); t.links.new(tr.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],o.inputs[0]); return m
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=48; S.cycles.use_denoising=False; S.cycles.max_bounces=5; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=512; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.1
cm=D.cameras.new('c'); cm.type='ORTHO'; co=D.objects.new('c',cm); S.collection.objects.link(co); S.camera=co; cm.clip_end=500
AT=Image.new('RGBA',(2048,2048)); BK=Image.new('RGB',(2048,2048)); BN=Image.new('RGB',(2048,2048)); OUTM={}
for si,(K,t,node,wk,sc,nc,wt) in enumerate(SP):
    R,tp=load(t,node); import re; ln=next(k for k in R if 'leaves' in k or 'twig' in k); tn=next(k for k in R if re.search(wk,k) and 'leaves' not in k and 'branches' not in k); bn=next(k for k in R if 'branches' in k or 'bark' in k)
    P,U,F=R[ln]; C=P[F[:,0]]; sub=C[rs.choice(len(C),20000)]; ce=sub[rs.choice(len(sub),nc,replace=False)].copy()
    for _ in range(14):
        a=((sub[:,None]-ce[None])**2).sum(2).argmin(1); ce=np.stack([sub[a==k].mean(0) if (a==k).any() else sub[rs.randint(len(sub))] for k in range(nc)])
    rad=np.array([np.percentile(np.linalg.norm(sub[a==k]-ce[k],axis=1),88) if (a==k).sum()>3 else 0 for k in range(nc)]); cnt=np.bincount(a,minlength=nc); big=np.argsort(-cnt/np.maximum(rad,.01)**1.5)[:4]; ml=mat('l'+K,glob.glob(tp+'*'+('twig' if K=='F' else 'leaves')+'_diff*')[0],1.35); mb=mat('b'+K,glob.glob(tp+'*'+('fir_tree_01_bark' if K=='F' else 'branch')+'*_diff*')[0]); rc=np.median(rad)*1.22
    for q,k in enumerate(big):
        os_=[]
        for (p,u,f),m in((R[ln],ml),(R[bn],mb)):
            c=p[f[:,0]]-ce[k]; d=np.linalg.norm(c,axis=1); ang=np.arctan2(c[:,1],c[:,0]); lim=rc*(.86+.1*np.sin(ang*3+q)+.06*np.sin(ang*7+q*2)); keep=d<lim
            if m is ml: keep&=rs.rand(len(d))<1.1-.5*(d/rc)**3
            os_.append(mesh('x',p,u,f[keep],m)) if keep.any() else 0
        x,y,z=ce[k]; cm.ortho_scale=rc*2; co.location=(x,-z-rc*3,y); co.rotation_euler=(math.pi/2,0,0); S.render.filepath=f'{OUT}/card.png'; bpy.ops.render.render(write_still=True); im=Image.open(f'{OUT}/card.png').convert('RGBA')
        # رنگ برگ زیر ناحیه‌ی شفاف پخش می‌شود تا لبه‌ها تیره نشوند
        A=np.asarray(im).astype('f4'); al=A[...,3:]/255; mean=(A[...,:3]*al).sum((0,1))/al.sum(); A[...,:3]=A[...,:3]*al+mean*(1-al) if False else np.where(al>.02,A[...,:3],mean); AT.paste(Image.fromarray(A.clip(0,255).astype('u1'),'RGBA'),(q*512,si*512)); [D.objects.remove(o) for o in os_ if o]
    # تنه
    p,u,f=R[tn]; o=mesh('t',p,u,f,ml); print(K,tn,'uv',u.min(0),u.max(0),'rc',rc,'med',np.median(rad)); bpy.context.view_layer.objects.active=o; o.select_set(True)
    for i in range(1): md=o.modifiers.new('w','WELD'); md.merge_threshold=1e-4; bpy.ops.object.modifier_apply(modifier='w'); md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,wt/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    for sfx,rt in(('_wood',1),('_wood2',.13)):
      if rt<1: md=o.modifiers.new('d2','DECIMATE'); md.ratio=rt; bpy.ops.object.modifier_apply(modifier='d2')
      me=o.data; me.calc_loop_triangles(); L=np.array([t_.loops for t_ in me.loop_triangles]).ravel(); vi=np.array([l.vertex_index for l in me.loops])[L]; co_=np.array([v.co for v in me.vertices])[vi]; no=np.array([v.normal for v in me.vertices])[vi]; uv=np.empty(len(me.loops)*2,'f4'); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[L]
      tx=glob.glob(tp+(f'*trunk_a_diff*' if K=='F' else '*trunk*_diff*' if K=='A' else t.split('/')[1]+'_diff*'))[0]; bx,by=(si%2),(si//2); BK.paste(Image.open(tx).convert('RGB').resize((1024,1024)),(bx*1024,by*1024)); BN.paste(Image.open(tx.replace('_diff_','_nor_gl_')).convert('RGB').resize((1024,1024)),(bx*1024,by*1024)); uv=np.clip(uv%1.0000001,.002,.998); uv=np.stack([(bx+uv[:,0])/2,(by+1-uv[:,1])/2],1)
      g3=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); y=g3(co_)[:,1]; W=dict(p=g3(co_)*sc,n=g3(no),u=uv,c=np.repeat((.55+.45*np.clip(y*sc/1.2,0,1))[:,None],3,1)); OUTM[K+sfx]=W
    D.objects.remove(o); W=OUTM[K+'_wood']
    # کارت‌ها: دو تا برای هر خوشه، با نرمال کروی و سایه‌ی درون تاج
    pc=ce.copy(); mid=pc.mean(0); ext=np.abs(pc-mid).max(0)+rc; LP=[];LN=[];LU=[];LC=[]
    for k in range(nc):
        if cnt[k]<20 or (ce[k][1]-rc*.7)*sc<1.7: continue
        r=max(rad[k]*1.25,rc*.8); base=rs.rand()*math.pi
        for j in range(2):
            a_=base+j*math.pi/2+rs.rand()*.5; til=(rs.rand()-.5)*.9; ux=np.array([math.cos(a_),0,math.sin(a_)])*r; v=np.array([-math.sin(a_)*math.sin(til),math.cos(til),math.cos(a_)*math.sin(til)])*r; c=ce[k]+(rs.rand(3)-.5)*r*.3; cell=rs.randint(4); q=[c-ux-v,c+ux-v,c+ux+v,c-ux+v]; fl=rs.rand()<.5; u0,u1=(cell+.01)/4,(cell+.99)/4; (u0,u1)=(u1,u0) if fl else (u0,u1); v0,v1=(si+.99)/4,(si+.01)/4; quv=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]
            for i in(0,1,2,0,2,3): d=(q[i]-mid)/ext; n=d*np.array([1,1,1])+np.array([0,.35,0]); n/=np.linalg.norm(n)+1e-6; LP.append(q[i]*sc); LN.append(n); LU.append(quv[i]); LC.append([.5+.55*min(1,np.linalg.norm(d))*(.8+.25*d[1])]*3)
    OUTM[K+'_leaf']=dict(p=np.array(LP),n=np.array(LN),u=np.array(LU),c=np.clip(LC,.35,1.1)); print(K,'wood',len(W['p'])//3,'leaf',len(LP)//3,'h',W['p'][:,1].max(),np.array(LP).max(0),np.array(LP).min(0),flush=True)
# سرو: برگ کاج روی شکل دوکی
LP=[];LN=[];LU=[];LC=[]
for k in range(64):
    t=(k+.5)/64; y=.45+6.6*t; rad=.95*math.sin(math.pi*min(1,.12+t*.9))**.8*(1-t*.35); a=k*2.39996; c=np.array([math.cos(a)*rad*.45,y,math.sin(a)*rad*.45]); r=.62*(1.1-t*.55); b=a+math.pi/2+rs.rand()*.6; til=(rs.rand()-.5)*.5; ux=np.array([math.cos(b),0,math.sin(b)])*r; v=np.array([-math.sin(b)*math.sin(til),math.cos(til),math.cos(b)*math.sin(til)])*r*1.25; cell=rs.randint(4); u0,u1=(cell+.01)/4,(cell+.99)/4; q=[c-ux-v,c+ux-v,c+ux+v,c-ux+v]; quv=[(u0,.9975),(u1,.9975),(u1,.7525),(u0,.7525)]
    for i in(0,1,2,0,2,3): n=np.array([q[i][0],.25,q[i][2]]); n=n/np.linalg.norm(n); LP.append(q[i]);LN.append(n);LU.append(quv[i]);LC.append([.62+.3*t]*3)
OUTM['Y_leaf']=dict(p=np.array(LP),n=np.array(LN),u=np.array(LU),c=np.array(LC))
AT.save(OUT+'/leaf.png'); BK.save(OUT+'/bark.png'); BN.save(OUT+'/bark_nor.png')
# گره‌ی رأس‌های یکسان و خروجی دودویی ساده
hdr={};buf=b''
for k,m in OUTM.items():
    V=np.concatenate([m['p'],m['n'],m['u'],m['c'][:,:1]],1).astype('f4'); q,inv=np.unique(np.round(V,4),axis=0,return_inverse=True); q=q.astype('<f4'); i=inv.astype('<u2').ravel(); assert len(q)<65536
    hdr[k]=dict(v=len(q),i=len(i),o=len(buf)); buf+=q.tobytes()+i.tobytes(); buf+=b'\0'*(-len(buf)%4)
h=json.dumps(hdr).encode(); h+=b' '*(-len(h)%4); open(OUT+'/trees.bin','wb').write(len(h).to_bytes(4,'little')+h+buf); print('bytes',len(buf))
