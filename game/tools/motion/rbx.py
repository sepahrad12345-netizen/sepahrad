# حرکت‌های Rocketbox → چرخش جهانی هر استخوان (npz). با bpy: python -I rbx.py part parts
import bpy,sys,os,glob,numpy as np
P,N=int(sys.argv[1]),int(sys.argv[2]); R='/tmp/claude-0/s/006054024486/scratchpad/rb/r/Assets/'; O='/tmp/claude-0/s/006054024486/scratchpad/mo/rb/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for c in (bpy.data.actions,bpy.data.armatures,bpy.data.meshes,bpy.data.materials,bpy.data.images):
        for a in list(c): c.remove(a)
if P==0:
    for g,a in (('m','Male'),('f','Female')):
        bpy.ops.import_scene.fbx(filepath=f'{R}Avatars/Adults/{a}_Adult_01/Export/{a}_Adult_01.fbx'); arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; B=arm.data.bones; np.savez(O+g+'_REST.npz',names=np.array([b.name for b in B]),R=np.array([np.array((arm.matrix_world@b.matrix_local).to_quaternion().to_matrix()) for b in B]),X=np.array([np.array((arm.matrix_world@b.matrix_local).translation) for b in B])); clear()
F=sorted(glob.glob(R+'Animations/**/*.max.fbx',recursive=True))[P::N]
for f in F:
    n=os.path.basename(f)[:-8]
    if os.path.exists(O+n+'.npz'): continue
    try:
        bpy.ops.import_scene.fbx(filepath=f); src=[o for o in bpy.data.objects if o.type=='ARMATURE' and 'Bip01 Head' in o.data.bones][0]; f0,f1=map(int,src.animation_data.action.frame_range); B=[p for p in src.pose.bones if p.name.startswith('Bip01')]; A=[];X=[]
        for k in range(f0,f1+1):
            sc.frame_set(k); bpy.context.view_layer.update(); M=src.matrix_world; A.append([np.array((M@p.matrix).to_quaternion().to_matrix()) for p in B]); X.append([np.array(M@p.head) for p in B])
        np.savez_compressed(O+n+'.npz',names=np.array([p.name for p in B]),R=np.array(A,np.float32),X=np.array(X,np.float32),fps=sc.render.fps); print(n,len(A),flush=True)
    except Exception as e: print('ERR',n,e,flush=True)
    clear()
