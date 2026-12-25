# آواتارهای Rocketbox (MIT) → اسکین بازی: assets/models/skins/<id>.glb + پرتره
# Usage: python -I build_skins.py <rocketbox/Assets> <work> <out> id=Category/Avatar …
import bpy,sys,os,glob,math
import numpy as np
from PIL import Image
from mathutils import Matrix,Vector
R,S,OUT=sys.argv[1:4]; os.makedirs(S,exist_ok=True); os.makedirs(OUT,exist_ok=True)
AN={'m':(('Idle','_static/m_idle_breathe_01'),('Walk','_xy/m_walk_cool_01'),('Run','_xy/m_run_neutral'),('Sit','_static/m_sit_chair_breathe_01')),'f':(('Idle','_static/f_idle_breathe_01'),('Walk','_xy/f_walk_neutral'),('Run','_xy/f_run_neutral'),('Sit','_static/f_sit_chair_breathe_01'))}
# EMOTE=1 → فقط حرکت‌های منوی انیمیشن (بعد با pack_emotes.mjs بدون مش ذخیره می‌شود)
EM=os.environ.get('EMOTE')
if EM=='2': AN={x:tuple((n,f'_static/{x}_{f}') for n,f in (('DanceD','dancing_silly'),('Music','headphones_idle'),('Yawn','idle_yawn_01'),('Dust','idle_dust_01'),('Argue','gestic_talk_excited_01' if x=='m' else 'gestic_talk_angry_01'))) for x in 'mf'} # موج دوم حرکت‌ها، در فایل جدا
elif EM: AN={x:tuple((n,f'_static/{x}_{f}') for n,f in ((n,'cell_phone_textmessage' if x=='f' and n=='Phone' else f) for n,f in (('DanceA','dancing_aggressive'),('DanceB','dancing_cool'),('DanceC','dancing_neutral'),('Clap','claphands_01'),('Cheer','cheer_01'),('Wave','wave_01'),('Phone','cell_phone_talk_01'),('Laugh','gestic_laugh_loud'),('Shrug','gestic_shrug_01'),('Stretch','idle_stretch_arms_01'),('Photo','take_picture'),('Think','gestic_thoughtful_01'),('Crouch','crouch_idle'),('Angry','idle_angry_01')))) for x in 'mf'}
# WALK=1 → راه رفتن و دویدن مشترک همه‌ی شخصیت‌ها؛ چرخه از لحظه‌ی جلو بودن پای چپ شروع می‌شود
WALK=os.environ.get('WALK')
if WALK: AN={x:(('Walk',f'_xy/{x}_walk_fast_01'),('Run',f'_xy/{x}_run_fast_01')) for x in 'mf'}
def img(n,a): f=f'{S}/{n}.png'; a.save(f); return f
for arg in sys.argv[4:]:
    ID,path=arg.split('='); n=path.split('/')[-1]; sex='f' if 'Female' in n else 'm'; D=f'{R}/Avatars/{path}'
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; bpy.ops.import_scene.fbx(filepath=f'{D}/Export/{n}.fbx'); arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; ME=[o for o in bpy.data.objects if o.type=='MESH']
    T=lambda k,c:(glob.glob(f'{D}/Textures/{PX}_{k}_{c}.tga')+glob.glob(f'{D}/Textures/*_{k}_{c}*.tga')+[None])[0]
    for m in bpy.data.materials:
        k=next((k for k in('head','opacity','equipment','pistol','hat','helmet','body') if k in m.name.lower()),'body'); PX=m.name.lower().split('_')[0]; m.name=k; m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); p=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(p.outputs[0],o.inputs[0])
        print('MAT',PX,k,flush=True)
        sz={'head':1536,'body':2048,'opacity':1024}.get(k,512); c=Image.open(T(k,'color')); c=c.convert('RGBA' if k=='opacity' else 'RGB').resize((sz,sz),Image.LANCZOS); a=np.asarray(c).astype('f4')
        g=a[...,:3].mean(2,keepdims=True); a[...,:3]=np.clip((g+(a[...,:3]-g)*1.04)*np.array([1.0,.985,.945]),0,255); c=Image.fromarray(a.astype('u1'),c.mode)
        def tex(f,data):
            i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f); 
            if data: i.image.colorspace_settings.name='Non-Color'
            return i
        i=tex(img(f'{ID}_{k}_c',c),False); t.links.new(i.outputs[0],p.inputs['Base Color'])
        if k=='opacity': r=t.nodes.new('ShaderNodeMath'); r.operation='GREATER_THAN'; r.inputs[1].default_value=.45; t.links.new(i.outputs[1],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Alpha']); m.use_backface_culling=False
        if T(k,'normal'): j=tex(img(f'{ID}_{k}_n',Image.open(T(k,'normal')).convert('RGB').resize((1024,1024),Image.LANCZOS)),True); q=t.nodes.new('ShaderNodeNormalMap'); t.links.new(j.outputs[0],q.inputs['Color']); t.links.new(q.outputs[0],p.inputs['Normal'])
        if T(k,'specular') and k!='opacity':
            s=np.asarray(Image.open(T(k,'specular')).convert('L').resize((512,512),Image.LANCZOS)).astype('f4')/255; lo,hi=np.percentile(s,5),np.percentile(s,97); s=np.clip((s-lo)/max(hi-lo,.05),0,1); r=(.72-.26*s) if k in('head','hat','helmet') else (.98-.2*s); j=tex(img(f'{ID}_{k}_r',Image.fromarray((np.stack([r*0+1,r,r*0],2)*255).astype('u1'))),True); z=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(j.outputs[0],z.inputs[0]); t.links.new(z.outputs['Green'],p.inputs['Roughness'])
        else: p.inputs['Roughness'].default_value=.62
    # حرکت‌ها
    sc.render.fps=30; arm.animation_data_clear(); arm.animation_data_create(); info=[]; Wi=arm.matrix_world.inverted()
    for name,f in AN[sex]:
        old=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f'{R}/Animations/all_animations_max_motextr{f}.max.fbx'); new=[o for o in bpy.data.objects if o not in old]; src=[o for o in new if o.type=='ARMATURE' and 'Bip01 Head' in o.data.bones][0]; act=src.animation_data.action; f0,f1=map(int,act.frame_range)
        if EM or name in('Idle','Sit'): f1=min(f1,f0+240)
        na=bpy.data.actions.new(name); arm.animation_data.action=na; bones=[p for p in arm.pose.bones if p.name in src.pose.bones]; step=2 if EM else 3 if name in('Idle','Sit') else 1; F=list(range(f0,f1+1,step)); Q={p.name:[] for p in bones}; X=[]
        for p in bones: p.rotation_mode='QUATERNION'
        if WALK:
            hd=lambda n:np.array(src.matrix_world@src.pose.bones['Bip01 '+n].head); sc.frame_set(f0); a0=hd('Pelvis'); sc.frame_set(f1); dv=hd('Pelvis')-a0; dv[2]=0; fw=dv/np.linalg.norm(dv); gp=[]
            for fr in range(f0,f1): sc.frame_set(fr); gp.append((hd('L Foot')-hd('R Foot'))@fw)
            sh=int(np.argmax(gp)); print('PHASE',name,sh,round(max(gp),2),round(min(gp),2),(f1-f0)/30)
        for fr in F:
            sc.frame_set(fr); P={}
            for p in bones:
                W=Wi@src.matrix_world@src.pose.bones[p.name].matrix; par=p.parent; rest=p.bone.matrix_local; pm=P.get(par.name) if par else None; base=(pm@par.bone.matrix_local.inverted()@rest) if pm else rest; m=Matrix.LocRotScale(base.translation if par else W.translation,W.to_quaternion(),None); P[p.name]=m; q=(base.inverted()@m).to_quaternion(); L=Q[p.name]
                if L and L[-1].dot(q)<0: q.negate()
                L.append(q)
                if not par: X.append(tuple(arm.matrix_world@W.translation)); rp=p
        X=np.array(X); tt=np.linspace(0,1,len(F))[:,None]; Dv=X[-1]-X[0]; Dv[2]=0; me_=(X-Dv*tt).mean(0); hip=(arm.matrix_world@rp.bone.matrix_local).translation.z
        zs=1.0
        if name!='Sit': zs=hip/max(X[:,2].mean(),.1) if abs(hip/X[:,2].mean()-1)<.2 else 1
        if WALK:
            R_=[(i+sh)%(len(F)-1) for i in range(len(F))]; X=(X-Dv*tt)[R_]+Dv*tt
            for k_ in Q:
                L=[Q[k_][i].copy() for i in R_]
                for a,b in zip(L,L[1:]):
                    if a.dot(b)<0: b.negate()
                Q[k_]=L
        for p in bones:
            for i,fr in enumerate(F): p.rotation_quaternion=Q[p.name][i]; p.keyframe_insert('rotation_quaternion',frame=fr-f0)
        rl=rp.bone.matrix_local
        for i,fr in enumerate(F): x=X[i]-Dv*tt[i]; w=Wi@Vector((x[0]-me_[0],x[1]-me_[1],x[2]*zs)); rp.location=rl.to_3x3().inverted()@(w-rl.translation); rp.keyframe_insert('location',frame=fr-f0)
        info.append(f'{name}:{np.linalg.norm(Dv)/((f1-f0)/30):.2f}m/s')
        tk=arm.animation_data.nla_tracks.new(); tk.name=name; tk.strips.new(name,0,na); arm.animation_data.action=None
        for o in new: bpy.data.objects.remove(o)
    if os.environ.get('PORTRAIT','1')=='1':
        for tk in arm.animation_data.nla_tracks: tk.mute=tk.name!='Idle'
        sc.frame_set(20); bpy.context.view_layer.update(); H=arm.matrix_world@arm.pose.bones['Bip01 Head'].head; sc.render.engine='CYCLES'; sc.cycles.samples=40
        try: sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'
        except Exception: pass
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.56,.66,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
        for nm,lc,e,col,sz in(('k',(-1.1,-1.5,.7),42,(1,.93,.84),.9),('r',(1.2,1.0,.9),70,(.75,.86,1),.6),('f',(1.4,-1.2,0),9,(1,1,1),1.2)):
            l=bpy.data.lights.new(nm,'AREA'); l.energy=e; l.color=col; l.size=sz; o=bpy.data.objects.new(nm,l); o.location=H+Vector(lc); o.rotation_euler=(-Vector(lc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
        cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); cd.lens=85; tg=H+Vector((0,0,-.10)); cam.location=tg+Vector((.42,-1.75,.05)); cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(cam); sc.camera=cam; sc.render.film_transparent=True; sc.render.resolution_x,sc.render.resolution_y=480,600; sc.render.filepath=f'{S}/{ID}_p.png'; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; bpy.ops.render.render(write_still=True)
        a=Image.open(f'{S}/{ID}_p.png').convert('RGBA'); yy,xx=np.mgrid[0:600,0:480]; v=np.clip(1-np.hypot((xx-240)/420,(yy-230)/470),0,1)[...,None]; bg=Image.fromarray((np.array([22,24,27])+v*np.array([46,48,50])).astype('u1')).convert('RGBA'); bg.alpha_composite(a); bg.convert('RGB').save(f'{OUT}/{ID}.webp',quality=86,method=6)
        for o in list(bpy.data.objects):
            if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
    for tk in arm.animation_data.nla_tracks: tk.mute=True
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{S}/{ID}.glb',export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='WEBP',export_image_quality=85,export_tangents=False,export_skins=True,export_optimize_animation_size=True)
    print('SKIN',ID,sum(len(o.data.polygons) for o in ME),round(os.path.getsize(f'{S}/{ID}.glb')/1e6,2),*info,flush=True)
