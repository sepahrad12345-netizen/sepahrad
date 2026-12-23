# عکس سه‌بعدی وسایل کوله‌پشتی را می‌سازد (Blender/Cycles، زمینه‌ی شفاف)
import bpy, sys, math, mathutils
name, out = sys.argv[-2:]
R = '/home/user/zuujis-cc0/'; SRC = {'can': R+'polyhaven-models-containers-and-storage/metal_jerrycan/1k/metal_jerrycan_1k.gltf', 'sand': R+'polyhaven-models-food-and-kitchen/hamburger_buns/1k/hamburger_buns_1k.gltf', 'cro': R+'polyhaven-models-food-and-kitchen/croissant/1k/croissant_1k.gltf', 'pill': R+'polyhaven-models-apparel-and-personal-items/medical_box/1k/medical_box_1k.gltf', 'tool': '/home/user/henry-luo/polyinterior/models/toolbox.lod0.glb'}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(n, col, rough=.4, metal=0, trans=0, em=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Transmission Weight'].default_value = trans
    if em: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = em
    return m
def lathe(pr, m, n=72, bump=None):
    v = []; f = []
    for r, z in pr:
        for k in range(n):
            a = k/n*math.tau; q = r*(1+(bump(a, z) if bump else 0)); v.append((math.cos(a)*q, math.sin(a)*q, z))
    for j in range(len(pr)-1):
        for k in range(n): f.append((j*n+k, j*n+(k+1)%n, (j+1)*n+(k+1)%n, (j+1)*n+k))
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True]*len(f)); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); return o
def bounds():
    bpy.context.view_layer.update(); P = [o.matrix_world @ mathutils.Vector(c) for o in sc.objects if o.type == 'MESH' for c in o.bound_box]; return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]
view = (.75, -1.5, .62)
if name in SRC:
    bpy.ops.import_scene.gltf(filepath=SRC[name])
    if name == 'sand': print([(o.name, tuple(round(x, 3) for x in o.location), tuple(round(x, 3) for x in o.dimensions)) for o in sc.objects])
if name == 'sand':
    import bmesh; bun = next(o for o in sc.objects if o.type == 'MESH' and o.name.endswith('_02')); two = []
    for up in (1, 0): # یک نان، از وسط بریده
        o = bun.copy(); o.data = bun.data.copy(); sc.collection.objects.link(o); m = bmesh.new(); m.from_mesh(o.data); Z = [v.co for v in m.verts]; ax = min(range(3), key=lambda i: max(c[i] for c in Z)-min(c[i] for c in Z)); lo = min(c[ax] for c in Z); hi = max(c[ax] for c in Z); n = mathutils.Vector([1 if i == ax else 0 for i in range(3)]); r = bmesh.ops.bisect_plane(m, geom=m.verts[:]+m.edges[:]+m.faces[:], plane_co=n*(lo+(hi-lo)*.42), plane_no=n, clear_inner=bool(up), clear_outer=not up); bmesh.ops.holes_fill(m, edges=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]); m.to_mesh(o.data); m.free(); two.append(o)
    top, bot = two; [bpy.data.objects.remove(o) for o in list(sc.objects) if o not in two]
    for o in two: o.parent = None; o.rotation_mode = 'XYZ'
    bpy.context.view_layer.update(); w = max(bot.dimensions.x, bot.dimensions.y)
    def cen(o, z):
        bpy.context.view_layer.update(); P = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]; c = [(min(p[i] for p in P)+max(p[i] for p in P))/2 for i in (0, 1)]; o.location.x -= c[0]; o.location.y -= c[1]; o.location.z += z-min(p.z for p in P)
    cen(bot, 0); h = bot.dimensions.z; r = w*.5; z = h*.9
    lathe([(0, z), (r*1.10, z), (r*1.16, z+.004), (r*1.05, z+.007), (0, z+.007)], mat('let', (.13, .42, .05), .45), 180, lambda a, z: .05*math.sin(a*17)+.03*math.sin(a*29)); z += .005
    lathe([(0, z), (r*.98, z), (r*1.02, z+.005), (r*1.02, z+.013), (r*.96, z+.019), (0, z+.019)], mat('pat', (.10, .035, .015), .75), 140, lambda a, z: .012*math.sin(a*23+z*900)+.01*math.sin(a*41)); z += .019
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z+.0015)); c = bpy.context.object; c.scale = (r*1.62, r*1.62, .003); c.rotation_euler.z = .5; c.data.materials.append(mat('chz', (.95, .47, .04), .35)); z += .003
    lathe([(0, z), (r*.9, z), (r*.93, z+.004), (r*.9, z+.007), (0, z+.007)], mat('tom', (.62, .035, .02), .2)); z += .006; cen(top, z)
if name == 'water':
    g = mat('pet', (.78, .92, 1), .03, 0, 1); g.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.12; rib = lambda a, z: 0
    pr = [(0, 0), (.026, 0), (.031, .006)]+[(.0315-(.0016 if k % 4 == 2 else 0), .01+k*.004) for k in range(12)]+[(.0318, .06), (.0318, .115)]+[(.0315-(.0016 if k % 4 == 2 else 0), .119+k*.004) for k in range(8)]+[(.031, .155), (.026, .175), (.016, .192), (.0125, .197), (.0125, .204)]; lathe(pr, g)
    lathe([(0, .002), (.0285, .004), (.0292, .06), (.0292, .15), (.024, .174), (0, .174)], mat('w', (.45, .75, .95), .02, 0, 1)); lathe([(.0322, .066), (.0322, .108)], mat('lb', (.01, .16, .62), .35)); lathe([(.0324, .083), (.0324, .092)], mat('lb2', (.95, .97, 1), .35)); lathe([(.0324, .069), (.0324, .0715)], mat('lb3', (1, .55, .05), .35))
    lathe([(0, .213), (.0135, .213), (.0145, .211), (.0145, .198), (.0138, .197)], mat('cap', (.01, .18, .75), .35), 96, lambda a, z: .02*math.sin(a*40)); view = (.5, -1.6, .35)
if name == 'cro' : view = (.5, -1.2, 1.05)
if name.startswith('n'):
    col = {'nb': (.02, .22, 1), 'np': (.42, .02, 1), 'nr': (1, .015, .03), 'ng': (.01, 1, .16)}[name]; dk = mat('dk', (.012, .013, .017), .3, .6)
    for i, (y, a) in enumerate([(-.028, 0), (.0, 0), (.028, 0)]):
        t = lathe([(0, -.1), (.0085, -.1), (.0085, .1), (0, .1)], mat('e', col, .3, 0, 0, 1.9)); t.rotation_euler = (0, math.pi/2, 0); t.location = (0, y, .012+i*.0)
        for s in (-1, 1): e = lathe([(0, -.012), (.0115, -.012), (.0115, .012), (0, .012)], dk); e.rotation_euler = (0, math.pi/2, 0); e.location = (s*.1, y, .012)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.006)); c = bpy.context.object; c.scale = (.235, .092, .012); c.data.materials.append(dk); b = c.modifiers.new('b', 'BEVEL'); b.width = .004; b.segments = 3; view = (.7, -1.1, 1.0)
if name == 'can':
    for m in bpy.data.materials:
        if m.use_nodes:
            nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if b and b.inputs['Base Color'].links:
                s = b.inputs['Base Color'].links[0].from_socket; h = nt.nodes.new('ShaderNodeHueSaturation'); x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = 1; h.inputs['Saturation'].default_value = .15; h.inputs['Value'].default_value = 1.9; nt.links.new(s, h.inputs['Color']); nt.links.new(h.outputs[0], x.inputs['A']); x.inputs['B'].default_value = (.95, .06, .03, 1); nt.links.new(x.outputs['Result'], b.inputs['Base Color'])
lo, hi = bounds(); c = mathutils.Vector([(a+b)/2 for a, b in zip(lo, hi)]); R0 = (mathutils.Vector(hi)-mathutils.Vector(lo)).length/2
d = mathutils.Vector(view).normalized(); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.lens = 85; cam.location = c+d*R0*6; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .001
dg = bpy.context.evaluated_depsgraph_get(); co = [x for o in sc.objects if o.type == 'MESH' for v in o.bound_box for x in (o.matrix_world @ mathutils.Vector(v))]; loc, _ = cam.camera_fit_coords(dg, co); cam.location = loc+d*(loc-c).length*.05
def area(p, s, e, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e*R0*R0*100; l.size = s*R0; l.color = col; o = bpy.data.objects.new('a', l); o.location = c+mathutils.Vector(p)*R0; o.rotation_euler = (c-o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
area((-3, -3, 4), 3, 1.1); area((4, -1.5, 1.5), 2, .55, (.75, .85, 1)); area((1, 4, 3), 2.5, 1.2, (1, .85, .65))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .65, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 72; sc.cycles.use_denoising = True; r.film_transparent = True; sc.cycles.film_transparent_glass = False; r.resolution_x = r.resolution_y = 320; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.color_mode = 'RGBA'; r.filepath = out; bpy.ops.render.render(write_still=True)
