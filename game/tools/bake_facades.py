# Renders tileable facade textures (colour, normal, roughness/metal) from CC0 Poly Haven building kits.
# Usage: python -I bake_facades.py <polyhaven-root> <work-dir> <out-dir> <cream|stone|plaster|doors|shop0|shop1|shop2> [scale]
import bpy,sys,glob,math,random,re,os
import numpy as np
from mathutils import Vector,Matrix
Z,WD,OUT,KIND=sys.argv[1:5]; SC=float(sys.argv[5]) if len(sys.argv)>5 else 1; random.seed(sum(map(ord,KIND)))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; D=bpy.data
def img(p,raw=False):
    i=D.images.load(p,check_existing=True); i.colorspace_settings.name='Non-Color' if raw else 'sRGB'; return i
def tx(n,k): 
    for r in('2k','1k'):
        for p in sorted(glob.glob(f'{Z}/polyhaven-textures-*/{n}/{r}/*')):
            if k in p: return p
ALL=[] # (material, set_mode)
def mat(name,col=(.8,.8,.8),rough=.6,metal=0,photo=None,rep=2.,tint=None,src=None,gain=1,glass=False,emit=0,flat=False,mixw=None):
    m=D.materials.new(name); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); geo=N.new('ShaderNodeNewGeometry')
    def world(): # box projection along the dominant normal axis is overkill: facades face -Y
        sp=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'],sp.inputs[0]); sn=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'],sn.inputs[0]); a=N.new('ShaderNodeMath'); a.operation='ABSOLUTE'; L.new(sn.outputs[0],a.inputs[0]); g=N.new('ShaderNodeMath'); g.operation='GREATER_THAN'; L.new(a.outputs[0],g.inputs[0]); g.inputs[1].default_value=.7; mx=N.new('ShaderNodeMix'); mx.data_type='FLOAT'; L.new(g.outputs[0],mx.inputs[0]); L.new(sp.outputs[0],mx.inputs[2]); L.new(sp.outputs[1],mx.inputs[3]); cb=N.new('ShaderNodeCombineXYZ'); L.new(mx.outputs[0],cb.inputs[0]); L.new(sp.outputs[2],cb.inputs[1]); v=N.new('ShaderNodeVectorMath'); v.operation='SCALE'; v.inputs[3].default_value=1/rep; L.new(cb.outputs[0],v.inputs[0]); return v.outputs[0]
    c=None; nrm=None; rgh=None
    if photo:
        u=world(); q=N.new('ShaderNodeTexImage'); q.image=img(tx(photo,'_diff_')); L.new(u,q.inputs[0]); c=q.outputs[0]; n=tx(photo,'nor_gl'); 
        if n: q=N.new('ShaderNodeTexImage'); q.image=img(n,1); L.new(u,q.inputs[0]); nrm=q.outputs[0]
        a=tx(photo,'_arm_') 
        if a: q=N.new('ShaderNodeTexImage'); q.image=img(a,1); L.new(u,q.inputs[0]); z=N.new('ShaderNodeSeparateColor'); L.new(q.outputs[0],z.inputs[0]); rgh=z.outputs[1]
    elif src:
        q=N.new('ShaderNodeTexImage'); q.image=src; c=q.outputs[0]
    if c is not None and tint:
        h=N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=tint[3]; h.inputs['Value'].default_value=gain; L.new(c,h.inputs['Color']); m2=N.new('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.inputs[0].default_value=1; L.new(h.outputs[0],m2.inputs[6]); m2.inputs[7].default_value=(*tint[:3],1); c=m2.outputs[2]
        if mixw: m3=N.new('ShaderNodeMix'); m3.data_type='RGBA'; m3.inputs[0].default_value=mixw[3]; L.new(c,m3.inputs[6]); m3.inputs[7].default_value=(*mixw[:3],1); c=m3.outputs[2]
    sh=N.new('ShaderNodeBsdfDiffuse'); 
    if c is not None: L.new(c,sh.inputs[0])
    else: sh.inputs[0].default_value=(*col,1)
    final=sh.outputs[0]
    if glass: tr=N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.95,.97,.97,1) if glass<.1 else (.78,.84,.86,1); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(.32,.42,.5,1); e.inputs[1].default_value=.42; mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=glass; L.new(tr.outputs[0],mx.inputs[1]); L.new(e.outputs[0],mx.inputs[2]); final=mx.outputs[0]
    if emit: e=N.new('ShaderNodeEmission'); e.inputs[1].default_value=emit; e.inputs[0].default_value=(*col,1); final=e.outputs[0]; (L.new(c,e.inputs[0]) if c is not None else 0)
    em=N.new('ShaderNodeEmission')
    vm=N.new('ShaderNodeVectorMath'); vm.operation='MULTIPLY_ADD'; L.new(geo.outputs['Normal'],vm.inputs[0]); vm.inputs[1].default_value=(.5,.5,.5); vm.inputs[2].default_value=(.5,.5,.5); s2=N.new('ShaderNodeSeparateXYZ'); L.new(vm.outputs[0],s2.inputs[0]); iv=N.new('ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1; L.new(s2.outputs[1],iv.inputs[1]); c2=N.new('ShaderNodeCombineXYZ'); L.new(s2.outputs[0],c2.inputs[0]); L.new(s2.outputs[2],c2.inputs[1]); L.new(iv.outputs[0],c2.inputs[2]); nout=c2.outputs[0]
    if nrm is not None: f=N.new('ShaderNodeMath'); f.operation='GREATER_THAN'; L.new(iv.outputs[0],f.inputs[0]); f.inputs[1].default_value=.95; m4=N.new('ShaderNodeMix'); m4.data_type='RGBA'; L.new(f.outputs[0],m4.inputs[0]); L.new(nout,m4.inputs[6]); L.new(nrm,m4.inputs[7]); nout=m4.outputs[2]
    ro=N.new('ShaderNodeCombineColor'); ro.inputs[0].default_value=1; ro.inputs[1].default_value=rough; ro.inputs[2].default_value=metal; (L.new(rgh,ro.inputs[1]) if rgh is not None else 0)
    def mode(k):
        for l in list(em.inputs[0].links): L.remove(l)
        if k=='col': L.new(final,out.inputs[0])
        else: L.new(nout if k=='nor' else ro.outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0])
    mode('col'); ALL.append(mode); return m
def box(x0,y0,z0,x1,y1,z1,m,uvimg=None):
    v=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]; f=[(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6),(4,5,7,6),(2,3,1,0)]; me=D.meshes.new('b'); me.from_pydata(v,[],f); u=me.uv_layers.new(); 
    for p in me.polygons:
        for k,l in enumerate(p.loop_indices): u.uv[l].vector=(uvimg or (0,0,1,1))[(0,2,2,0)[k]],(uvimg or (0,0,1,1))[(1,1,3,3)[k]]
    me.materials.append(m); o=D.objects.new('b',me); S.collection.objects.link(o); return o
def kit(n):
    p=f'{Z}/polyhaven-models-architecture/{n}/1k/{n}_1k.gltf'; b=set(D.objects); bpy.ops.import_scene.gltf(filepath=p); K={}
    for o in set(D.objects)-b:
        if o.type!='MESH': continue
        o.data.transform(o.matrix_world.to_3x3().to_4x4()); K[re.sub('^modular_(urban_apartments|factory)_facade_','',o.name)]=o.data
    for o in set(D.objects)-b: D.objects.remove(o)
    return K
def place(me,x,z,sx=1,sz=1,over=None,y=0):
    d=me
    if over:
        key=(me.name,tuple(sorted((k,v.name) for k,v in over.items())))
        d=CP.get(key)
        if not d:
            d=me.copy(); CP[key]=d
            for i,mm in enumerate(d.materials):
                for k,v in over.items():
                    if mm and re.search(k,mm.name): d.materials[i]=v; break
    o=D.objects.new('p',d); o.location=(x,y,z); o.scale=(sx,(sx+sz)/2,sz); S.collection.objects.link(o); return o
CP={}
dark=mat('dark',(.012,.013,.016)); glass=mat('glass',rough=.06,metal=.55,glass=.42); 
CUR=[mat(f'cu{i}',c,.12,.25) for i,c in enumerate([(.62,.57,.48),(.75,.73,.68),(.42,.36,.29),(.55,.56,.58),(.33,.4,.44),(.7,.6,.5)])]
def curtains(x0,x1,z0,z1,y=.2):
    r=random.random(); c=random.choice(CUR); w=x1-x0
    def pl(a,b,zb=z0):
        n=int((b-a)/.05)+2; v=[]; 
        for k in range(n+1): t=k/n; yy=y+.03*math.sin(t*(b-a)*42); v+=[(a+t*(b-a),yy,zb),(a+t*(b-a),yy,z1)]
        me=D.meshes.new('c'); me.from_pydata(v,[],[(2*k,2*k+2,2*k+3,2*k+1) for k in range(n)]); me.materials.append(c); [setattr(p,'use_smooth',True) for p in me.polygons]; S.collection.objects.link(D.objects.new('c',me))
    if r<.32: pl(x0,x0+w*random.uniform(.18,.34)); pl(x1-w*random.uniform(.18,.34),x1)
    elif r<.5: pl(x0,x1)
    elif r<.78: box(x0,y,z1-(z1-z0)*random.uniform(.2,.85),x1,y+.01,z1,c)
W,Hh,RX=14.,13.2,2048
if KIND in('cream','stone','plaster','stucco'):
    # (پهنای پنجره، ارتفاع، کف پنجره) برای هر ستون؛ پنجره‌ی آلومینیومی کشویی با قاب سنگی
    T={'cream':dict(photo='marble_01',rep=2.6,tint=(1.05,1.0,.94,.7),gain=1.12,st=('granite_tile',(1,1,1,.3),.7),fr=(.035,.037,.04),w=[(2.5,1.9,.55),(1.25,2.3,.2),(1.25,2.3,.2),(2.5,1.9,.55)],pier=1),
       'stone':dict(photo='granite_tile',rep=2.4,tint=(1.02,1.0,.98,.4),gain=2.3,st=('marble_01',(1,.97,.92,.5),1.1),fr=(.03,.03,.033),w=[(2.7,2.35,.35),(1.0,2.35,.35),(2.7,2.35,.35),(1.7,2.35,.35)],pier=0),
       'plaster':dict(photo='yellow_brick',rep=1.5,tint=(1.05,.95,.84,.6),gain=1.3,st=('marble_01',(1,.96,.9,.5),1.05),fr=(.75,.74,.71),w=[(1.7,1.55,.85),(1.0,1.2,1.2),(1.7,1.55,.85),(1.7,1.55,.85)],pier=0),
       'stucco':dict(photo='painted_plaster_wall',rep=3.5,tint=(1.0,.9,.76,.5),gain=1.15,st=('concrete_pavement',(1,1,1,.3),1.2),fr=(.1,.16,.17),w=[(1.5,1.45,.95),(.9,.8,1.5),(1.5,1.45,.95),(1.3,1.45,.95)],pier=0)}[KIND]
    wall=mat('wall',photo=T['photo'],rep=T['rep'],tint=T['tint'],gain=T['gain']); st=mat('st',photo=T['st'][0],rep=2.1,tint=T['st'][1],gain=T['st'][2],rough=.5); fr=mat('fr',T['fr'],.35,.5); rail=mat('rail',(.03,.03,.033),.4,.5); acw=mat('acw',(.72,.72,.7),.5)
    box(-4,1.3,-4,18,1.35,18,dark)
    for k in range(-1,5):
        w,h,sl=T['w'][k%4]; x0=k*3.5; a=x0+(3.5-w)/2; b=a+w; box(x0,0,-4,a,.4,18,wall); box(b,0,-4,x0+3.5,.4,18,wall)
        for f in range(-1,5):
            z=f*3.3; z0=z+sl; z1=z0+h; box(a,0,z1,b,.4,z+3.3+sl,wall); e=.11
            box(a-e,-.045,z0-.02,a,.1,z1+e,st); box(b,-.045,z0-.02,b+e,.1,z1+e,st); box(a-e,-.06,z1,b+e,.1,z1+e+.03,st); box(a-e-.05,-.13,z0-.09,b+e+.05,.4,z0,st)
            n=2 if w<1.4 else 3 if w>2.4 else 2; t=.055; yy=.2
            box(a,yy-.03,z0,a+t,yy+.05,z1,fr); box(b-t,yy-.03,z0,b,yy+.05,z1,fr); box(a,yy-.03,z0,b,yy+.05,z0+t,fr); box(a,yy-.03,z1-t,b,yy+.05,z1,fr)
            for q in range(1,n): X=a+w*q/n; box(X-t*.6,yy-.025,z0,X+t*.6,yy+.05,z1,fr)
            if h>2: box(a,yy-.02,z0+.62,b,yy+.05,z0+.62+t,fr); [box(a+.02,.03+0*q,z0+.12+q*.17,b-.02,.05,z0+.135+q*.17,rail) for q in range(4)]
            box(a,yy,z0,b,yy+.008,z1,glass); curtains(a,b,z0,z1,.42)
    for f in range(-1,5): box(-4,-.05,f*3.3-.17,18,.0,f*3.3+.02,st) if KIND!='stone' else box(-4,-.004,f*3.3-.012,18,.0,f*3.3+.012,dark)
    if T['pier']:
        for k in(0,2,4): box(k*3.5-.22,-.09,-4,k*3.5+.22,.0,18,st)
else:
    W,Hh,RX=28.,4.04,4096; al=mat('alu',(.05,.053,.058),.35,.6); wallm=mat('wm',photo='marble_01',rep=2.2,tint=(1.0,.96,.9,.7),gain=1.15); 
    if KIND=='doors':
        K=kit('modular_urban_apartments_facade'); ti=lambda k:next(i for i in D.images if k in i.name and 'diff' in i.name); fr=mat('fr',src=ti('objects'),tint=(1,1,1,.1),gain=1,mixw=(.05,.045,.04,.6),rough=.4,metal=.2); wood=mat('wood',photo='teak_veneer',rep=1.4,tint=(.8,.62,.5,.9),gain=.8,rough=.45); shut=mat('shut',photo='painted_metal_shutter',rep=1.7,tint=(.75,.78,.8,.2),gain=.9,rough=.5,metal=.3); shut2=mat('shut2',photo='painted_metal_shutter',rep=1.7,tint=(.34,.3,.26,.4),gain=1,rough=.5,metal=.3)
        fr2=mat('gran',photo='granite_tile',rep=1.8,tint=(1,1,1,.4),gain=.9,rough=.4); lamp=mat('lamp',(1,.85,.6),emit=1.2); steel=mat('steel',(.55,.56,.58),.25,.9); box(-4,1.2,-1,32,1.25,6,dark)
        def wallrect(holes):
            xs=sorted({-8,36,*[h[0] for h in holes],*[h[1] for h in holes]})
            for a,b in zip(xs,xs[1:]):
                h=next((h for h in holes if a>=h[0]-1e-6 and b<=h[1]+1e-6),None)
                if not h: box(a,0,-1,b,.5,6,wallm)
                else:
                    if h[2]>0: box(a,0,-1,b,.5,h[2],wallm)
                    box(a,0,h[3],b,.5,6,wallm)
        H=[(2.6,4.4,0,2.75),(.5,1.7,1.1,2.5),(5.3,6.5,1.1,2.5),(8.0,13,0,3.0),(16.4,18.0,0,2.6),(14.7,15.8,1.1,2.5),(18.8,20.3,1.1,2.5),(22,27,0,3.0)]; wallrect(H)
        for a,b,z0,z1 in H:
            e=.12; box(a-e,-.065,z0,a,.4,z1+e,fr2); box(b,-.065,z0,b+e,.4,z1+e,fr2); box(a,-.05,z1,b,.4,z1+e,fr2)
            if z0>0: box(a-.15,-.08,z0-.1,b+.15,.4,z0,fr2); box(a,.22,z0,b,.23,z1,glass); curtains(a,b,z0,z1,.4); [box(x-.03,.16,z0,x+.03,.24,z1,al) for x in(a+.03,(a+b)/2,b-.03)]; box(a,.16,z1-.06,b,.24,z1,al); box(a,.16,z0,b,.24,z0+.06,al); [box(a+k*.13,.05,z0,a+k*.13+.016,.066,z1,al) for k in range(1,int((b-a)/.13)+1)]; box(a,.05,(z0+z1)/2,b,.066,(z0+z1)/2+.02,al)
            elif b-a>3:
                m=shut if a<10 else shut2; box(a,.28,0,b,.33,z1,m)
                for k in range(int(z1/.11)): box(a,.255+(k%2)*.012,k*.11,b,.29,k*.11+.09,m)
                box(a,.2,0,a+.08,.33,z1,al); box(b-.08,.2,0,b,.33,z1,al); box((a+b)/2-.2,.24,.9,(a+b)/2+.2,.26,.96,steel)
            else:
                dz=2.15; box(a,.2,0,b,.26,dz,wood); box(a,.16,dz,b,.26,dz+.07,al); box(a,.22,dz+.07,b,.23,z1,glass); mid=(a+b)/2
                for (p,q) in((a,mid),(mid,b)):
                    box(p+.01,.17,.01,q-.01,.21,dz-.01,wood)
                    for z in(.18,.86,1.5): box(p+.14,.15,z,q-.14,.18,z+.5,wood); box(p+.18,.14,z+.04,q-.18,.16,z+.46,wood)
                box(mid-.09,.1,.85,mid-.06,.13,1.35,steel); box(mid+.06,.1,.85,mid+.09,.13,1.35,steel); box(mid-.012,.14,0,mid+.012,.18,dz,al)
                for x in(a-.42,b+.34): box(x-.04,-.12,2.0,x+.1,0,2.3,al); box(x-.01,-.1,1.95,x+.07,-.02,2.0,lamp)
                box(b+.3,-.02,1.35,b+.44,.0,1.6,steel)
        box(-4,-.05,-.1,32,.0,.42,fr2); box(-4,-.04,3.72,32,.02,3.84,wallm)
    else:
        bpy.ops.import_scene.gltf(filepath=WD+'/props/out/props.raw.glb'); P={o.name:o for o in D.objects if o.type=='MESH'}; am={k:mat('at'+k,src=img(f'{WD}/props/out/props_{k}.webp'),rough=.5) for k in 'AB'}
        for o in P.values(): m=o.data.materials[0].name[0]; o.data.materials.clear(); o.data.materials.append(am[m]); S.collection.objects.unlink(o) if o.name in S.collection.objects else 0
        n0=int(KIND[-1])*4; sg=mat('signs',src=img(WD+'/fb/signs.png'),rough=.35); warm=mat('warm',(1,.9,.74),emit=46); cool=mat('cool',(1,.98,.95),emit=40); fl=mat('fl',photo='marble_01',rep=2.4,rough=.3); shut=mat('shut',photo='painted_metal_shutter',rep=1.7,tint=(.8,.82,.84,.2),gain=1,rough=.5,metal=.3); wl={k:mat('w'+k,c) for k,c in dict(cream=(.72,.66,.55),white=(.8,.8,.78),dark=(.035,.035,.04),green=(.08,.16,.13),red=(.25,.07,.05),grey=(.35,.36,.37)).items()}
        sgl=mat('sgl',rough=.05,metal=.35,glass=.05); fr2=mat('gran',photo='granite_tile',rep=1.8,tint=(1,1,1,.4),gain=.75,rough=.35); lf=mat('lf',(.9,.85,.7),emit=.9)
        I=[('cream',warm,[('cakes',-1.6,1.2),('shelf3',1.5,2.6),('cakes',1.4,1.0)]),('white',cool,[('shelf',-1.7,1.6),('shelf3',1.5,2.6),('fridge',1.9,3.4),('checkout',1.6,1.0)]),('red',warm,[('table',-1.6,1.4),('table',1.7,1.6),('oven',.2,3.2),('menuboard',-1.9,3.4,1.5)]),('dark',cool,[('counter',-1.4,1.3),('shoeshelf',1.7,2.8),('counter',1.7,1.2),('menuboard',-1.4,3.5,1.5)]),
           ('white',warm,[('cakes',-1.7,.9),('cakes',1.2,.9),('shelf3',0,3)]),('white',cool,[('medshelf',-1.6,2.8),('medshelf',1.6,2.8),('counter',.9,1.4)]),('grey',cool,[('partshelf',-1.6,2.6),('tyres',1.0,1.0),('tyres',1.8,1.1),('partshelf',1.6,2.8),('barrel',2.5,1.0),('barrel',-2.6,.9)]),('cream',warm,[('wallshirts',-1.6,3),('wallshirts',1.7,3),('rack',-1.6,1.2),('foldtable',1.6,1.2)]),
           ('cream',warm,[('produce',-1.6,1.2),('fridge',1.6,2.8),('fridge',-.8,2.8),('table2',1.7,1.0)]),('dark',warm,[('counter',-1.7,1.2),('counter',1.7,1.2),('armchair',0,1.6),('cakes',0,3)]),('green',warm,[('table',-1.7,1.4),('coffee',1.4,2.5),('table',1.6,1.3),('plant',-.2,1),('menuboard',-1.3,3.4,1.5)]),('grey',cool,[('partshelf',-1.6,2.4),('partshelf',1.6,2.4),('tyres',.2,1),('counter',1.5,1.2)])]
        for q in range(4):
            wa,li,items=I[n0+q]; X=q*7; w=wl[wa]; cx=X+3.5; a,b=X+.35,X+6.65; closed=KIND=='shop1' and q==2 and False
            box(X,3.9,-.2,X+7,3.95,4,w); box(X-.02,.3,-.2,X+.02,3.9,4,w); box(X+6.98,.3,-.2,X+7.02,3.9,4,w); box(X,.3,-.2,X+7,3.9,.02,fl); box(X,.2,3.05,X+7,3.95,3.1,wl['white'])
            for xx in(1.4,3.5,5.6):
                for yy in(1.1,2.5): box(X+xx-.6,yy-.1,3.0,X+xx+.6,yy+.1,3.03,li)
            for it in items: o=P[it[0]].copy(); o.location=(cx+it[1],.55+it[2],it[3] if len(it)>3 else .02); S.collection.objects.link(o)
            # قاب، شیشه، در
            box(X-.01,-.08,-.1,a,.4,4.3,fr2); box(b,-.08,-.1,X+7.01,.4,4.3,fr2); box(a,-.02,0,b,.3,.32,fr2); box(a,-.08,3.86,b,.4,4.3,fr2)
            i=n0+q; u0=(i%2)*.5; v1=1-(i//2)*(172/1032); box(a-.1,-.2,2.92,b+.1,.0,3.82,sg,(u0,v1-172/1032,u0+.5,v1)); box(a-.12,-.24,3.82,b+.12,.02,3.86,al); box(a-.12,-.24,2.88,b+.12,.02,2.92,al); box(a,-.22,2.86,b,-.14,2.88,lf)
            D0=X+2.75; box(a,.12,.32,D0,.13,2.9,sgl); box(D0+1.5,.12,.32,b,.13,2.9,sgl); box(D0,.12,.0,D0+1.5,.13,2.9,sgl)
            for x in(a+.03,D0,D0+1.5,b-.03,(D0+1.5+b)/2): box(x-.03,.07,0,x+.03,.2,2.9,al)
            for z in(2.3,): box(a,.07,z,b,.2,z+.05,al)
            box(D0+.72,.07,0,D0+.78,.2,2.3,al); box(D0+.6,.03,.95,D0+.63,.06,1.45,li if 0 else al); box(D0+.87,.03,.95,D0+.9,.06,1.45,al)
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.render.resolution_x=int(RX*SC); S.render.resolution_y=int(round(RX*Hh/W*SC/2)*2); S.render.film_transparent=False
w=D.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; bg.inputs[0].default_value=(1,1,1,1); tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; mr.inputs[3].default_value=.55; mr.inputs[4].default_value=1.45; nt.links.new(sp.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],bg.inputs[1])
cm=D.cameras.new('c'); cm.type='ORTHO'; cm.ortho_scale=max(W,Hh); o=D.objects.new('c',cm); o.location=(W/2,-20,Hh/2); o.rotation_euler=(math.pi/2,0,0); S.collection.objects.link(o); S.camera=o; cm.clip_end=60
S.render.image_settings.file_format='PNG'; S.cycles.max_bounces=4; S.cycles.diffuse_bounces=3; S.cycles.transparent_max_bounces=6
for k in('col','nor','orm'):
    [m(k) for m in ALL]; S.cycles.samples=40 if k=='col' else 6; S.cycles.use_denoising=k=='col'; S.view_settings.view_transform='Standard' if k=='col' else 'Raw'; S.render.filter_size=1.2; S.render.filepath=f'{OUT}/{KIND}_{k}.png'; bpy.ops.render.render(write_still=True)
