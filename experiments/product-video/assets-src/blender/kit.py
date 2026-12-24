"""Shared Blender (bpy) helpers for the Specreel sample packshots. Units: 1 BU = 100 mm."""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out')
HERE = os.path.dirname(os.path.abspath(__file__))
SCALE = float(os.environ.get('SCALE', '1'))
SAMPLES = int(os.environ.get('SAMPLES', '96'))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8
    s.cycles.sample_clamp_indirect = 6
    s.render.threads_mode = 'FIXED'; s.render.threads = 3
    s.render.film_transparent = True
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, .9, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .22
    return s

def lin(hexs):
    h = hexs.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c) + (1,)

def mat(name, color='#888888', rough=.5, metal=0, bump=0, bump_scale=400, coat=0, emit=0, emit_color=None, sheen=0, trans=0, aniso=0, noise_detail=2, spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Anisotropic'].default_value = aniso
    b.inputs['Specular IOR Level'].default_value = spec
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit_color or color)
        b.inputs['Emission Strength'].default_value = emit
    if bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = bump_scale; n.inputs['Detail'].default_value = noise_detail
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def obj(name, verts, faces, m=None, smooth=True, uvs=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if uvs:
        ul = me.uv_layers.new(name='uv')
        for p in me.polygons:
            for li, vi in zip(p.loop_indices, p.vertices): ul.data[li].uv = uvs(vi, p)
    if m: me.materials.append(m)
    return o

def round_profile(pts, seg=8):
    """pts: list of (r,z,fillet). Returns a filleted polyline."""
    out = []
    n = len(pts)
    for i, p in enumerate(pts):
        r, z = p[0], p[1]; f = p[2] if len(p) > 2 else 0
        if f == 0 or i in (0, n-1): out.append((r, z)); continue
        a = Vector((pts[i-1][0], pts[i-1][1])); b = Vector((r, z)); c = Vector((pts[i+1][0], pts[i+1][1]))
        d1 = (a-b); d2 = (c-b); f = min(f, d1.length*.49, d2.length*.49)
        s = b + d1.normalized()*f; e = b + d2.normalized()*f
        for k in range(seg+1):
            t = k/seg; q = s*(1-t)**2 + b*2*t*(1-t) + e*t*t; out.append((q.x, q.y))
    return out

def lathe(name, prof, m=None, seg=160):
    verts = []; faces = []; N = len(prof)
    for i in range(seg):
        a = 2*math.pi*i/seg + math.pi/2
        for r, z in prof: verts.append((r*math.cos(a), r*math.sin(a), z))
    for i in range(seg):
        j = (i+1) % seg
        for k in range(N-1): faces.append((i*N+k, j*N+k, j*N+k+1, i*N+k+1))
    zmin = min(p[1] for p in prof); zmax = max(p[1] for p in prof)
    def uv(vi, p):
        i = vi//N; vs = [v//N for v in p.vertices]
        u = i/seg
        if max(vs)-min(vs) > seg/2 and i < seg/2: u += 1
        return (u, (prof[vi % N][1]-zmin)/(zmax-zmin))
    return obj(name, verts, faces, m, uvs=uv)

def bevel(o, w=.02, seg=4, angle=35):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle)
    b.harden_normals = False
    return o

def box(name, size, loc=(0, 0, 0), m=None, bev=.02, rot=(0, 0, 0)):
    x, y, z = [s/2 for s in size]
    v = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o = obj(name, v, f, m); o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, bev)
    return o

def cyl(name, r, h, loc=(0,0,0), rot=(0,0,0), m=None, fillet=.02, seg=96):
    o = lathe(name, round_profile([(0,-h/2),(r,-h/2,fillet),(r,h/2,fillet),(0,h/2)], 5), m, seg); o.location = loc; o.rotation_euler = rot
    return o

def tube(name, pts, r, m=None, closed=False, kind='BEZIER', flat=None, res=24):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.resolution_u = res; cu.bevel_depth = r; cu.bevel_resolution = 8
    sp = cu.splines.new(kind)
    if kind == 'BEZIER':
        sp.bezier_points.add(len(pts)-1)
        for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    else:
        sp.points.add(len(pts)-1)
        for bp, p in zip(sp.points, pts): bp.co = (*p, 1)
    sp.use_cyclic_u = closed; cu.use_fill_caps = True
    if flat:
        w, t = flat; prof = bpy.data.curves.new(name+'p', 'CURVE'); prof.dimensions = '2D'
        s = prof.splines.new('POLY'); c = min(w, t)*.35; P = []
        for sx, sy, a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            for k in range(5):
                a = math.radians(a0+k*22.5); P.append((sx*(w/2-c)+c*math.cos(a), sy*(t/2-c)+c*math.sin(a)))
        s.points.add(len(P)-1)
        for q, p in zip(s.points, P): q.co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
        po = bpy.data.objects.new(name+'p', prof); bpy.context.collection.objects.link(po); po.hide_render = True
        cu.bevel_mode = 'OBJECT'; cu.bevel_object = po
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    if m: cu.materials.append(m)
    return o

def area(loc, target, size, power, color=(1,1,1), sizey=None, visible=True):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = sizey or size; l.energy = power; l.color = color
    o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o

def studio(c=(0,0,1.3), k=1.0, dist=1.0, key='L'):
    """Two-strip packshot set: big soft key, tall strip on the other side, top fill, and black flags for edge definition."""
    s = -1 if key == 'L' else 1; c = Vector(c); d = dist
    area(c+Vector((s*4.2*d,-3.2*d,1.6*d)), c, 2.6*d, 330*k*d*d, (1,.97,.93), 4.2*d)
    area(c+Vector((-s*4.4*d,-.6*d,.5*d)), c, .9*d, 230*k*d*d, (.93,.97,1), 4.6*d)
    area(c+Vector((0,.8*d,4.6*d)), c, 3.2*d, 190*k*d*d)
    area(c+Vector((s*1.5*d,4.*d,1.*d)), c, 2*d, 90*k*d*d)
    area(c+Vector((0,-6*d,.2*d)), c, 5*d, 60*k*d*d)

def camera(loc, target, lens=100, w=1200, h=1800, fstop=None, focus=None):
    s = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.lens = lens; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36
    o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    if fstop:
        cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop; cam.dof.focus_distance = (Vector(focus or target)-Vector(loc)).length
    s.render.resolution_x = int(w*SCALE); s.render.resolution_y = int(h*SCALE)
    return o

def backdrop(color='#cccccc', y=6, z=0, rough=.9, w=40):
    """Seamless paper sweep."""
    pts = []
    R = 3
    pts.append((-30, z)); pts.append((y-R, z))
    for k in range(1, 17):
        a = math.pi/2*k/16; pts.append((y-R+R*math.sin(a), z+R-R*math.cos(a)))
    pts.append((y, z+30))
    v = []; f = []
    for (yy, zz) in pts: v += [(-w, yy, zz), (w, yy, zz)]
    for i in range(len(pts)-1): f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
    return obj('sweep', v, f, mat('sweep', color, rough, spec=.2))

def render(name, transparent=True):
    s = bpy.context.scene; s.render.film_transparent = transparent
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('rendered', name, flush=True)

def want(name): 
    a = sys.argv[1:]; return (not a) or any(name == x or name.startswith(x+'-') for x in a)
