# حرکت‌های راه رفتن از ضبط واقعی Rocketbox (MIT) روی اسکلت شخصیت‌ها + منحنی مسافت و چرخش هر حرکت
# python -I build_gait.py <avatar.fbx> <Animations> <m|f> <out.glb> <out.json>   (بعد pack_emotes.mjs)
import bpy,sys,json,math,numpy as np
from mathutils import Matrix,Vector,Quaternion
S,D,G,OUT,JS=sys.argv[1:6]; XY=f'{D}/all_animations_max_motextr_xy/{G}_'; XZ=f'{D}/all_animations_max_motextr_xyz/{G}_'
LOOP={'Walk':XY+'walk_fast_01','Jog':XY+'run_neutral','Run':XY+'run_fast_01'}
ONE={'GoW':XY+'walk_start','GoR':XY+'run_start','EndW':XY+'walk_stop','EndR':XY+'run_stop','TurnL':XZ+'turn_left_90','TurnR':XZ+'turn_right_90'}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=30; bpy.ops.import_scene.fbx(filepath=S)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type=='MESH': [bpy.data.objects.remove(o)]
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action=None
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
for p in arm.pose.bones: p.matrix_basis=Matrix()
RS={p.name:(arm.matrix_world@p.bone.matrix_local).to_quaternion() for p in arm.pose.bones}; HREF=None
arm.animation_data_create(); Wi=arm.matrix_world.inverted(); info={}
LEG=['Bip01 L Thigh','Bip01 L Calf','Bip01 R Thigh','Bip01 R Calf','Bip01 L UpperArm','Bip01 R UpperArm']; vec=lambda q:np.array([c for n in LEG for c in (q[n]@RS[n].inverted()@Vector((0,0,-1)))]); ref={}
def swap(n): return n.replace('Bip01 L ','Bip01 # ').replace('Bip01 R ','Bip01 L ').replace('Bip01 # ','Bip01 R ')
def read(f):
    old=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f+'.max.fbx'); new=[o for o in bpy.data.objects if o not in old]; src=[o for o in new if o.type=='ARMATURE' and 'Bip01 Head' in o.data.bones][0]
    f0,f1=map(int,src.animation_data.action.frame_range); sb={p.name:p for p in src.pose.bones}; A=[]; h=lambda n:np.array(src.matrix_world@sb['Bip01 '+n].head)
    sc.frame_set(f0+3); bpy.context.view_layer.update()
    for k in range(f0,f1+1): sc.frame_set(k); bpy.context.view_layer.update(); A.append(({n:(src.matrix_world@p.matrix).to_quaternion() for n,p in sb.items()},h('Pelvis'),h('L Foot'),h('R Foot'),h('L Thigh')-h('R Thigh')))
    for o in new: bpy.data.objects.remove(o)
    yaw=np.unwrap([math.atan2(a[4][0],-a[4][1]) for a in A]); return A,np.array([a[1] for a in A]),yaw-yaw[0],{'m':.9,'f':.92}[G]
def write(name,Q,X,hz): # Q: اختلاف جهت هر استخوان با حالت استراحت در فضای جهان؛ X: جای لگن
    act=bpy.data.actions.new(name); arm.animation_data.action=act; prev={}; bones=[p for p in arm.pose.bones if p.name in Q[0]]; root=[p for p in bones if not p.parent or p.parent.name not in Q[0]][0]
    for p in bones: p.rotation_mode='QUATERNION'
    rl=root.bone.matrix_local; z0=(arm.matrix_world@rl).translation.z
    for k,(q0,x) in enumerate(zip(Q,X)):
        W={}
        for p in arm.pose.bones:
            par=p.parent; base=(W[par.name]@par.bone.matrix_local.to_quaternion().inverted()@p.bone.matrix_local.to_quaternion()) if par else p.bone.matrix_local.to_quaternion()
            if p.name in q0:
                w=Wi.to_quaternion()@q0[p.name]; q=base.inverted()@w; q.normalize()
                if p.name in prev and prev[p.name].dot(q)<0: q.negate()
                prev[p.name]=q; p.rotation_quaternion=q; p.keyframe_insert('rotation_quaternion',frame=k); W[p.name]=w
            else: W[p.name]=base
        w=Wi@Vector((x[0],x[1],x[2]*z0/hz)); root.location=rl.to_3x3().inverted()@(w-rl.translation); root.keyframe_insert('location',frame=k)
    tk=arm.animation_data.nla_tracks.new(); tk.name=name; tk.strips.new(name,0,act); arm.animation_data.action=None
for name,f in LOOP.items():
    A,X,yaw,hz=read(f); N=len(A)-1; d=X[-1]-X[0]; d[2]=0; L=np.linalg.norm(d); fw=d/L; s=int(np.argmax([(a[2]-a[3])@fw for a in A[:-1]])); tt=np.arange(N+1)/N; XD=X-np.outer(tt,d); m=XD.mean(0); m[2]=0; I=[(k+s)%N for k in range(N+1)]
    write(name,[A[i][0] for i in I],[XD[i]-m for i in I],hz); V=np.array([vec(A[i][0]) for i in I]); ref[name]=V; info[name]={'v':round(L/(N/30),3),'n':N}
MQ=lambda q:Quaternion((q.w,q.x,-q.y,-q.z))
for name,f in ONE.items():
    A,X,yaw,hz=read(f); N=len(A)-1; d=X[-1]-X[0]; turn=name[0]=='T'
    for mir in ((0,1) if name[0] in 'EG' else (0,)):
        Q=[]; P=[]; Y=yaw if turn else yaw*0; s=np.zeros(N+1)
        for k,a in enumerate(A):
            r=Quaternion((0,0,1),-float(Y[k])) # چرخش از حرکت جدا می‌شود؛ بازی خودش بدن را می‌چرخاند
            q={n:r@v for n,v in a[0].items()}
            if mir: q={swap(n):MQ(v@RS[n].inverted())@RS[swap(n)] for n,v in q.items() if n in RS and swap(n) in q}
            Q.append(q); x=a[1].copy(); o=X[0]*0; s[k]=-(x[1]-X[0][1]); side=(x[0]-X[-1 if name[0]=='E' else 0][0])*(0 if not turn else .5); P.append([(-side if mir else side),0,x[2]])
        nm=name+('2' if mir else ''); write(nm,Q,P,hz); I={'n':N}
        if turn: I['y']=[round(float(v),3) for v in Y]
        else:
            I['s']=[round(float(v),3) for v in s]; V=ref['Walk' if name[-1]=='W' else 'Jog']; n=len(V)-1; fr=range(0,N+1); I['p']=[round(int(np.argmin(np.linalg.norm(V[:-1]-vec(Q[k]),axis=1)))/n,3) for k in fr]; I['e']=[round(float(np.linalg.norm(V[:-1]-vec(Q[k]),axis=1).min()),2) for k in fr]
        info[nm]=I
json.dump(info,open(JS,'w'),separators=(',',':')); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='NONE',export_skins=True,export_optimize_animation_size=True)
for k,v in info.items(): print('CLIP',k,json.dumps(v))
