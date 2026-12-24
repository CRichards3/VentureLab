"""Procedurally models and renders the sample "photos" (original artwork, no external assets).

  uv venv -p 3.13 && uv pip install bpy
  python scripts/render_scenes.py OUT_DIR [view ...] [--spp 12] [--w 800]

Every view is rendered twice: <view>-a.png (move-in) and <view>-b.png (move-out).
"""
import bpy, sys, math, random, os
from mathutils import Vector

args = sys.argv[1:]
OUT = os.path.abspath(args[0]); SPP = 12; W = 800; only = []
i = 1
while i < len(args):
    if args[i] == '--spp': SPP = int(args[i+1]); i += 2
    elif args[i] == '--w': W = int(args[i+1]); i += 2
    else: only.append(args[i]); i += 1

# ---------- helpers ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03; s.cycles.max_bounces = 7; s.render.use_persistent_data = True
    s.render.resolution_x = W; s.render.resolution_y = W * 3 // 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = 0.30
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.80, .88, 1, 1); bg.inputs[1].default_value = 1.1
    return s

class M:
    """Tiny node-graph builder around a Principled BSDF working in world space."""
    def __init__(s, name, color, rough=.5, spec=.5, metal=0.0):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree
        s.b = s.t.nodes['Principled BSDF']
        s.b.inputs['Roughness'].default_value = rough; s.b.inputs['Metallic'].default_value = metal
        s.b.inputs['Specular IOR Level'].default_value = spec
        g = s.n('ShaderNodeNewGeometry'); s.pos = g.outputs['Position']
        rgb = s.n('ShaderNodeRGB'); rgb.outputs[0].default_value = (*color, 1); s.col = rgb.outputs[0]
        s.bump = None
    def n(s, t, **k):
        x = s.t.nodes.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def math(s, op, a, b=None, c=None):
        x = s.n('ShaderNodeMath', operation=op)
        for k, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[k].default_value = v
            else: s.l(v, x.inputs[k])
        return x.outputs[0]
    def noise(s, scale, detail=4, rough=.55, stretch=(1, 1, 1), src=None):
        mp = s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; s.l(src or s.pos, mp.inputs[0])
        x = s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail
        x.inputs['Roughness'].default_value = rough; s.l(mp.outputs[0], x.inputs['Vector']); return x.outputs[0]
    def smooth(s, v, lo, hi):
        x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.l(v, x.inputs[0])
        x.inputs[1].default_value = lo; x.inputs[2].default_value = hi; return x.outputs[0]
    def mix(s, fac, color, mode='MIX'):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        if isinstance(fac, (int, float)): x.inputs[0].default_value = fac
        else: s.l(fac, x.inputs[0])
        s.l(s.col, x.inputs[6])
        if isinstance(color, tuple): x.inputs[7].default_value = (*color, 1)
        else: s.l(color, x.inputs[7])
        s.col = x.outputs[2]
    def blob(s, c, r, wob=.35, nscale=9, stretch=(1, 1, 1), rot=(0, 0, 0), soft=.12):
        """1 inside a noise-distorted ellipsoid at world point c."""
        sub = s.n('ShaderNodeVectorMath', operation='SUBTRACT'); s.l(s.pos, sub.inputs[0]); sub.inputs[1].default_value = c
        mp = s.n('ShaderNodeMapping'); s.l(sub.outputs[0], mp.inputs[0])
        mp.inputs['Rotation'].default_value = rot; mp.inputs['Scale'].default_value = tuple(1/(r*k) for k in stretch)
        ln = s.n('ShaderNodeVectorMath', operation='LENGTH'); s.l(mp.outputs[0], ln.inputs[0])
        nz = s.noise(nscale, 5); d = s.math('ADD', ln.outputs['Value'], s.math('MULTIPLY', s.math('SUBTRACT', nz, .5), wob*2))
        return s.math('SUBTRACT', 1, s.smooth(d, 1-soft, 1+soft)), d
    def bumpn(s, h, strength=.2, dist=.01):
        x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = strength; x.inputs['Distance'].default_value = dist
        s.l(h, x.inputs['Height'])
        if s.bump: s.l(s.bump, x.inputs['Normal'])
        s.bump = x.outputs[0]
    def rough(s, v): s.l(v, s.b.inputs['Roughness'])
    def done(s):
        s.l(s.col, s.b.inputs['Base Color'])
        if s.bump: s.l(s.bump, s.b.inputs['Normal'])
        return s.m

def box(c, d, mat, bevel=0.0, rot=(0, 0, 0), seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object
    o.scale = d; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg
        for p in o.data.polygons: p.use_smooth = True
        b.harden_normals = True
    o.data.materials.append(mat); return o

def cyl(c, r, h, mat, rot=(0, 0, 0), v=48, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=c, rotation=rot, vertices=v); o = bpy.context.object
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth_by_angle(angle=.7); o.data.materials.append(mat); return o

def tube(pts, r, mat, bez=False):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('c', cu); bpy.context.collection.objects.link(o); cu.materials.append(mat); return o

def area(c, size, power, rot, color=(1, 1, 1), sizey=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color
    if sizey: l.shape = 'RECTANGLE'; l.size_y = sizey
    o = bpy.data.objects.new('a', l); o.location = c; o.rotation_euler = rot; bpy.context.collection.objects.link(o)
    o.visible_camera = False; return o

def sun(rot, power=3.0, angle=.01):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = power; l.angle = angle; l.color = (1, .93, .82)
    o = bpy.data.objects.new('s', l); o.rotation_euler = rot; bpy.context.collection.objects.link(o)

def shoot(name, cam, at, lens=26):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_start = .01
    o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = cam
    o.rotation_euler = (Vector(at) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('rendered', name, flush=True)

def want(v): return not only or v in only

# ---------- shared materials ----------
def paint(name='paint', color=(.83, .82, .78), marks=()):
    m = M(name, color, .62, .3); n = m.noise(260, 2); m.bumpn(n, .10, .002)
    big = m.noise(1.3, 3); m.mix(m.math('MULTIPLY', m.smooth(big, .35, .75), .06), (.6, .58, .52))
    for f in marks: f(m)
    return m.done()

def scuff(c, r, stretch, rot, color=(.10, .095, .09), amt=.7, ns=60, grain=(1, 1, 1)):
    def f(m):
        b, _ = m.blob(c, r, .25, 14, stretch, rot, .25)
        br = m.smooth(m.noise(ns, 5, .7, grain), .34, .60)
        m.mix(m.math('MULTIPLY', m.math('MULTIPLY', b, br), amt), color)
    return f

WHITE = lambda: M('white', (.88, .88, .86), .35, .4).done()
METAL = lambda r=.25: M('metal', (.62, .63, .65), r, .5, 1.0).done()
DARK = lambda: M('dark', (.018, .017, .016), .85, .1).done()

def oak(marks=()):
    m = M('oak', (.50, .315, .17), .42, .4)
    oi = m.n('ShaderNodeObjectInfo')
    off = m.n('ShaderNodeVectorMath', operation='SCALE'); m.l(m.pos, off.inputs[0]); off.inputs[3].default_value = 1
    comb = m.n('ShaderNodeCombineXYZ'); m.l(m.math('MULTIPLY', oi.outputs['Random'], 37.0), comb.inputs[0]); m.l(m.math('MULTIPLY', oi.outputs['Random'], 11.0), comb.inputs[2])
    add = m.n('ShaderNodeVectorMath', operation='ADD'); m.l(m.pos, add.inputs[0]); m.l(comb.outputs[0], add.inputs[1])
    g = m.noise(3.2, 7, .62, (9, .7, 9), add.outputs[0]); fine = m.noise(24, 5, .7, (9, .35, 9), add.outputs[0])
    m.mix(m.smooth(g, .36, .68), (.32, .18, .085)); m.mix(m.math('MULTIPLY', m.smooth(fine, .5, .72), .45), (.21, .115, .05))
    m.mix(m.math('MULTIPLY', oi.outputs['Random'], .34), (.62, .43, .26))
    m.bumpn(fine, .08, .002)
    for f in marks: f(m)
    return m.done()

def plank_floor(x0, x1, y0, y1, mat, w=.145):
    random.seed(4); x = x0
    box(((x0+x1)/2, (y0+y1)/2, -.02), (x1-x0, y1-y0, .02), DARK())
    while x < x1:
        y = y0 - random.random()*1.2
        while y < y1:
            L = random.uniform(1.0, 1.9); box((x+w/2, y+L/2, -.006), (w-.0022, L-.0022, .012), mat, .0011, seg=1); y += L
        x += w

def window_wall(y, x0, x1, H, wx0, wx1, wz0, wz1, mat, T=.18):
    yc = y + T/2
    box(((x0+wx0)/2, yc, H/2), (wx0-x0, T, H), mat); box(((wx1+x1)/2, yc, H/2), (x1-wx1, T, H), mat)
    box(((wx0+wx1)/2, yc, wz0/2), (wx1-wx0, T, wz0), mat); box(((wx0+wx1)/2, yc, (wz1+H)/2), (wx1-wx0, T, H-wz1), mat)

def window_frame(y, wx0, wx1, wz0, wz1, white, sill=None, T=.18):
    cx, cz, f = (wx0+wx1)/2, (wz0+wz1)/2, .055
    for x in (wx0+f/2, wx1-f/2, cx): box((x, y+T*.7, cz), (f, .06, wz1-wz0), white, .006)
    for z in (wz0+f/2, wz1-f/2): box((cx, y+T*.7, z), (wx1-wx0-.004, .054, f-.003), white, .006)
    box((cx, y+.02, wz0-.012), (wx1-wx0+.14, .22, .03), sill or white, .008)

def outside():
    g = M('green', (.16, .22, .11), .9); g.mix(g.smooth(g.noise(1.2, 6), .4, .6), (.34, .40, .22)); box((0, 14, -1.5), (50, 18, .1), g.done())
    br = M('far', (.52, .46, .40), .9); br.mix(br.smooth(br.noise(.7, 2), .4, .7), (.42, .37, .33)); fm = br.done()
    gl = M('glz', (.08, .1, .13), .1).done()
    for x, h in ((-5, 4.6), (1.5, 5.6), (8, 4.2)):
        box((x, 16, h/2-1.5), (5.6, 3, h), fm)
        for k in range(3):
            for z in (0.4, 2.4): box((x-1.7+k*1.7, 14.48, z), (.8, .06, 1.1), gl)

def shell(x0, x1, y0, H, wall, white, backwall=None):
    """side walls, rear wall, ceiling, skirting. Far wall (y=0) is made by the caller."""
    T = .12
    box((x0-T/2, y0/2, H/2), (T, -y0+.4, H), wall); box((x1+T/2, y0/2, H/2), (T, -y0+.4, H), wall)
    box(((x0+x1)/2, y0-T/2, H/2), (x1-x0+.4, T, H), wall)
    box(((x0+x1)/2, y0/2, H+T/2), (x1-x0+.4, -y0+.4, T), M('ceil', (.86, .86, .84), .8, .2).done())
    sk = .11
    box((x0+.008, y0/2, sk/2), (.016, -y0, sk), white, .004); box((x1-.008, y0/2, sk/2), (.016, -y0, sk), white, .004)
    box(((x0+x1)/2, -.008, sk/2), (x1-x0, .016, sk), white, .004)

def outlet(c, n, white):
    """double outlet facing -y (n='y') or +x (n='x')."""
    d = DARK()
    def P(u, v, w): return (c[0]+u, c[1]-w, c[2]+v) if n == 'y' else (c[0]+w, c[1]+u, c[2]+v)
    def D(a, b, t): return (a, t, b) if n == 'y' else (t, a, b)
    box(P(0, 0, .003), D(.075, .118, .006), white, .003)
    for z in (.028, -.028):
        box(P(0, z, .0062), D(.036, .034, .003), white, .0012)
        for u in (-.0065, .0065): box(P(u, z+.004, .0078), D(.0022, .009, .0006), d)
        o = box(P(0, z-.009, .0078), D(.005, .005, .0006), d)
    box(P(0, 0, .0065), D(.005, .005, .002), METAL())

def blinds(y, x0, x1, z0, z1, broken):
    m = M('slat', (.90, .89, .85), .45, .4).done(); random.seed(9)
    box(((x0+x1)/2, y-.02, z1+.015), (x1-x0+.03, .05, .045), m, .004)
    n = int((z1-z0)/.041)
    for k in range(n):
        z = z1 - .035 - k*.041; tilt = math.radians(38); cx, cz, ry, rz, L = (x0+x1)/2, z, 0, 0, x1-x0
        if broken:
            if k in (13, 14, 20): continue
            if k == 12: ry = .10; cz -= .05
            if k == 15: ry = -.13; cz -= .07
            if k == 16: ry = -.05; cz -= .02
            if k == 21: ry = .17; cz -= .12
        o = box((cx, y-.02, cz), (L, .046, .0016), m, 0, (tilt, ry, rz))
    zb = z1 - .035 - n*.041
    box(((x0+x1)/2, y-.02, zb-.004), (x1-x0, .03, .018), m, .003, (0, .028 if broken else 0, 0))
    for x in (x0+.18, x1-.18): tube([(x, y-.045, z1), (x, y-.045, zb)], .0011, m)

# ---------- rooms ----------
def living(b):
    s = reset(); white = WHITE()
    wall_marks = [scuff((-2.0, -1.92, .56), .055, (.6, .7, 1), (0, 0, 0), (.45, .33, .2), .35)]   # small mark present in both
    if b: wall_marks += [
        scuff((-2.0, -1.30, .80), .20, (1, 1.7, .20), (.12, 0, 0), amt=.95, ns=9, grain=(1, .8, 14)), scuff((-2.0, -1.42, .70), .16, (1, 1.5, .17), (-.10, 0, 0), amt=.92, ns=9, grain=(1, .8, 14)),
        scuff((-2.0, -1.16, .93), .13, (1, 1.2, .20), (.35, 0, 0), amt=.9, ns=9, grain=(1, .8, 14)), scuff((-2.0, -1.66, .88), .10, (1, 1.8, .18), (.02, 0, 0), amt=.85, ns=9, grain=(1, .8, 14))]
    wall = paint('wall', (.80, .79, .74), wall_marks)
    fm = []
    if b:
        def stain(m):
            k, d = m.blob((.35, -1.62, 0), .24, .22, 6, (1.15, .9, 1)); m.mix(m.math('MULTIPLY', k, .72), (.17, .062, .016))
            ring = m.math('MULTIPLY', m.smooth(d, .72, .94), m.math('SUBTRACT', 1, m.smooth(d, .97, 1.06))); m.mix(m.math('MULTIPLY', ring, .88), (.075, .024, .006))
        fm = [stain, scuff((-.42, -1.95, 0), .30, (1, .018, 1), (0, 0, .5), (.75, .62, .45), .9, 40), scuff((-.36, -2.03, 0), .24, (1, .016, 1), (0, 0, .55), (.75, .62, .45), .9, 40)]
    plank_floor(-2, 2, -3.7, .02, oak(fm))
    shell(-2, 2, -3.7, 2.45, wall, white); window_wall(0, -2.1, 2.1, 2.45, -.75, .95, .85, 2.1, wall)
    window_frame(0, -.75, .95, .85, 2.1, white); blinds(.075, -.68, .88, .9, 2.06, b); outside()
    # panel radiator
    r = M('rad', (.88, .88, .86), .3).done()
    box((.1, -.07, .43), (1.1, .05, .50), r, .01)
    for k in range(27): box((-.41+k*.0392, -.098, .43), (.018, .012, .44), r, .005)
    outlet((-2, -1.62, .33), 'x', white)
    if b:
        dk = DARK()
        for y, z in ((-1.50, 1.40), (-1.18, 1.41)): cyl((-1.9995, y, z), .0055, .002, dk, (0, math.pi/2, 0), 14)
        pl = paint('plaster', (.55, .53, .49))
        cyl((-1.9994, -1.34, 1.33), .013, .0016, pl, (0, math.pi/2, 0), 9)
    sun((math.radians(56), 0, math.radians(158)), 3.2); area((.1, -.12, 1.5), 1.6, 34, (math.radians(-90), 0, 0), (.9, .95, 1), 1.2); area((0, -2.6, 2.4), 2.2, 26, (0, 0, 0), (1, .95, .88))
    j = .03 if b else 0
    if want('living-overall'): shoot(f'living-overall-{"ab"[b]}', (1.55+j, -3.5, 1.5-j), (-.45, -.4, .92), 21)
    if want('living-wall'): shoot(f'living-wall-{"ab"[b]}', (-.62, -1.36+j, .98), (-2, -1.42, .82+j), 27)
    if want('living-floor'): shoot(f'living-floor-{"ab"[b]}', (.15+j, -2.75, 1.15), (.08, -1.75, 0), 28)
    if want('living-blinds'): shoot(f'living-blinds-{"ab"[b]}', (.55, -1.95+j, 1.45), (.1, 0, 1.46), 26)
    if want('living-outlet'): shoot(f'living-outlet-{"ab"[b]}', (-1.45, -1.68+j, .52), (-2, -1.72, .42), 30)

def shaker(c, w, h, mat, rot=0, handle=None, side=1, hm=None, pivot=None):
    """cabinet door facing -y."""
    objs = [box((c[0], c[1], c[2]), (w-.004, .014, h-.004), mat, .001)]
    f = .062
    for x in (-w/2+f/2, w/2-f/2): objs.append(box((c[0]+x, c[1]-.010, c[2]), (f-.004, .012, h-.004), mat, .002))
    for z in (-h/2+f/2, h/2-f/2): objs.append(box((c[0], c[1]-.010, c[2]+z), (w-2*f+.004, .012, f-.002), mat, .002))
    if handle is not None:
        x = c[0]+side*(w/2-.032); z = c[2]+handle
        objs.append(cyl((x, c[1]-.048, z), .0055, .15, hm)); objs += [cyl((x, c[1]-.030, z+q), .004, .036, hm, (math.pi/2, 0, 0)) for q in (-.055, .055)]
    if rot:
        e = bpy.data.objects.new('e', None); e.location = pivot; bpy.context.collection.objects.link(e); bpy.context.view_layer.update()
        for o in objs: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
        e.rotation_euler = rot
    return objs

def kitchen(b):
    s = reset(); white = WHITE(); wall = paint('wall', (.80, .80, .76)); cab = M('cab', (.27, .34, .35), .42, .4).done(); hm = METAL(.3); dk = DARK()
    lam = M('counter', (.70, .68, .63), .32, .45); sp = lam.noise(210, 2, .5); lam.mix(lam.smooth(sp, .56, .66), (.36, .34, .31)); lam.mix(lam.smooth(lam.noise(150, 2), .60, .68), (.90, .88, .84))
    if b:
        k, d = lam.blob((.62, -.33, .92), .105, .05, 10, (1, 1, 3), soft=.06); lam.mix(lam.math('MULTIPLY', k, .38), (.30, .15, .05))
        ring = lam.math('MULTIPLY', lam.smooth(d, .74, .86), lam.math('SUBTRACT', 1, lam.smooth(d, .95, 1.04))); lam.mix(lam.math('MULTIPLY', ring, .93), (.022, .014, .010))
        for q in (scuff((.30, -.42, .92), .16, (1, .02, 1), (0, 0, .5), (.25, .24, .22), .8, 30), scuff((.27, -.36, .92), .12, (1, .022, 1), (0, 0, .25), (.25, .24, .22), .8, 30)): q(lam)
    lam = lam.done()
    fl = M('vinyl', (.50, .49, .46), .4); fl.mix(fl.smooth(fl.noise(5, 6), .4, .65), (.42, .41, .385)); fl = fl.done(); gr = M('gr', (.28, .27, .25), .8).done()
    box((0, -1.6, -.02), (4.2, 3.6, .02), gr)
    for i in range(10):
        for j in range(9): box((-1.9+i*.42, .0-.2-j*.42, -.005), (.414, .414, .01), fl, .0015)
    box((0, .06, 1.225), (4.2, .12, 2.45), wall); shell(-1.8, 1.9, -3.3, 2.45, wall, white)
    # base units: carcass, plinth, doors
    box((.05, -.29, .49), (3.66, .56, .78), M('carc', (.75, .74, .72), .6).done()); box((.05, -.27, .05), (3.66, .50, .10), dk)
    xs = [-1.48, -.88, -.28, .92, 1.52]
    for k, x in enumerate(xs):
        if x == .92 and b:
            shaker((x, -.581, .49), .6, .77, cab, (0, math.radians(4.2), math.radians(-13)), .27, 1, hm, (x-.3, -.575, .13))
        else: shaker((x, -.581, .49), .6, .77, cab, 0, .27, 1 if k % 2 else -1, hm)
    # oven
    box((.32, -.585, .49), (.596, .03, .77), M('steel', (.55, .56, .57), .32, .5, 1).done(), .003); box((.32, -.603, .43), (.50, .006, .44), M('og', (.012, .012, .014), .06, .6).done(), .004)
    cyl((.32, -.64, .715), .009, .48, hm, (0, math.pi/2, 0))
    for k in range(4): cyl((.14+k*.12, -.612, .815), .017, .024, dk, (math.pi/2, 0, 0), bevel=.003)
    box((.05, -.305, .90), (3.70, .63, .04), lam, .006)
    # hob (left of the mark), sink
    box((.10-.95+1.0-.45, -.30, .923), (.56, .48, .008), M('hob', (.010, .010, .012), .08, .6).done(), .003)
    ringm = M('rg', (.16, .16, .17), .3).done()
    for dx, dy, r in ((-.13, .11, .075), (.13, .11, .06), (-.13, -.11, .06), (.13, -.11, .085)):
        bpy.ops.mesh.primitive_torus_add(location=(-.30+dx+0.0, -.30+dy, .9268), major_radius=r, minor_radius=.0012, major_segments=64); bpy.context.object.data.materials.append(ringm); bpy.context.object.scale[2] = .3
    st = METAL(.28); box((1.42, -.32, .921), (.62, .46, .006), st, .003); box((1.36, -.32, .9238), (.40, .36, .003), M('bowl', (.16, .165, .17), .35, .5, 1).done(), .001)
    tube([(1.36, -.10, .92), (1.36, -.10, 1.16)] + [(1.36, -.10-.085*(1-math.cos(a)), 1.16+.085*math.sin(a)) for a in [k*math.pi/12 for k in range(1, 13)]] + [(1.36, -.27, 1.12)], .011, hm)
    # splash tiles
    t = M('spl', (.86, .86, .83), .12, .5).done(); box((.05, -.003, 1.19), (3.7, .008, .54), M('g2', (.62, .61, .58), .9).done())
    for r in range(5):
        for k in range(20): 
            x = -1.72+k*.2+(.1 if r % 2 else 0)
            if x < 1.86: box((x, -.010, .975+r*.103), (.196, .012, .099), t, .003)
    # wall units
    box((-1.2, -.16, 1.82), (1.2, .30, .70), cab)
    for k, x in enumerate((-1.5, -.9)): shaker((x, -.32, 1.82), .6, .70, cab, 0, -.24, 1 if k == 0 else -1, hm)
    box((1.3, -.16, 1.82), (1.2, .30, .70), cab)
    for k, x in enumerate((1.0, 1.6)): shaker((x, -.32, 1.82), .6, .70, cab, 0, -.24, 1 if k == 0 else -1, hm)
    box((-.30, -.24, 1.62), (.6, .46, .10), st, .004); box((-.30, -.12, 2.05), (.26, .22, .78), st, .003)
    area((0, -1.9, 2.4), 1.6, 46, (0, 0, 0), (1, .94, .86)); area((1.6, -2.9, 1.7), 1.5, 40, (math.radians(75), 0, math.radians(35)), (.88, .94, 1)); area((.5, -.18, 1.5), 1.6, 3.5, (0, 0, 0), (1, .95, .88), .1)
    j = .03 if b else 0
    if want('kitchen-overall'): shoot(f'kitchen-overall-{"ab"[b]}', (-.75+j, -2.95, 1.5), (.28, -.2, .98-j), 22)
    if want('kitchen-counter'): shoot(f'kitchen-counter-{"ab"[b]}', (.58+j, -1.10, 1.50), (.58, -.26, .92), 30)
    if want('kitchen-door'): shoot(f'kitchen-door-{"ab"[b]}', (.55, -1.95+j, .86), (.92, -.55, .50), 32)

def bathroom(b):
    s = reset(); white = WHITE(); wall = paint('wall', (.72, .77, .77)); chrome = METAL(.08); dk = DARK()
    gr = M('gr', (.50, .50, .48), .9).done(); tile = M('tile', (.87, .88, .86), .10, .5); tile.bumpn(tile.noise(5, 2), .03, .02); tile = tile.done()
    box((0, .06, 1.225), (3.4, .12, 2.45), wall); shell(-1.3, 1.3, -2.9, 2.45, wall, white)
    box((0, -.003, 1.0), (2.6, .008, 2.0), gr); ts = .15
    crack_t = (6, 8)
    for i in range(18):
        for j in range(14): 
            x = -1.225+i*ts; z = .075+j*ts
            if x > 1.3: continue
            o = box((x, -.011, z), (ts-.003, .014, ts-.003), tile, .002)
            if b and (i, j) == crack_t: o.hide_render = True
    # cracked tile: three shards with a gap, one corner missing
    cx, cz = -1.225+crack_t[0]*ts, .075+crack_t[1]*ts; h = ts/2-.0015
    if b:
        def shard(pts, tilt, push):
            me = bpy.data.meshes.new('s'); n = len(pts)
            me.from_pydata([(cx+p[0], -.018-push-p[0]*tilt, cz+p[1]) for p in pts]+[(cx+p[0], -.005, cz+p[1]) for p in pts], [], [tuple(range(n))]+[(k, k+n, (k+1) % n+n, (k+1) % n) for k in range(n)])
            o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); me.materials.append(tile)
            bm = o.modifiers.new('b', 'BEVEL'); bm.width = .0008; bm.segments = 1
        g = .0024
        box((cx, -.0062, cz), (ts-.004, .002, ts-.004), M('bed', (.20, .185, .165), .95, .05).done())
        shard([(-h, -h), (-.012-g, -h), (-.004-g, -.030), (.010-g, -.004), (-.010, .012-g), (-.042, .020-g), (-h, .036-g)], .012, 0)
        shard([(-.012+g, -h), (h, -h), (h, .022-g), (.034, .006-g), (.010+g, -.004), (-.004+g, -.030)], -.02, .0012)
        shard([(-h, .036+g), (-.042, .020+g), (-.010, .012+g), (.010+g*.5, -.004+g), (.034, .006+g), (h, .022+g), (h, .040), (.052, .046), (.040, h), (-h, h)], .004, .0004)
        # hairline running into the neighbouring tile
        tube([(cx+h+.002, -.0182, cz+.024), (cx+h+.03, -.0182, cz+.038), (cx+h+.052, -.0182, cz+.035), (cx+h+.085, -.0182, cz+.060)], .0009, dk)
    # basin + mirror
    cer = M('cer', (.90, .90, .88), .08, .5).done()
    o = box((.75, -.23, .83), (.56, .42, .13), cer, .05, seg=6); 
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(.75, -.25, .925), segments=48, ring_count=24); c = bpy.context.object; c.scale = (.205, .135, .10); c.hide_render = True
    bl = o.modifiers.new('x', 'BOOLEAN'); bl.object = c; bl.operation = 'DIFFERENCE'
    cyl((.75, -.17, .40), .075, .80, cer); cyl((.75, -.085, .94), .013, .10, chrome); tube([(.75, -.085, .985), (.75, -.20, .965)], .010, chrome); cyl((.75, -.24, .831), .017, .004, chrome)
    box((.75, -.024, 1.50), (.50, .010, .66), M('mir', (.9, .9, .9), .01, .5, 1).done(), .003)
    # bath along the left wall
    bath = box((-.93, -.86, .28), (.74, 1.66, .56), cer, .03, seg=5)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-.93, -.86, .42)); c = bpy.context.object; c.scale = (.58, 1.46, .62); bpy.ops.object.transform_apply(location=False, scale=True)
    bb = c.modifiers.new('b', 'BEVEL'); bb.width = .13; bb.segments = 8; c.hide_render = True
    bl = bath.modifiers.new('x', 'BOOLEAN'); bl.object = c; bl.operation = 'DIFFERENCE'
    cyl((-1.02, -.03, .72), .024, .04, chrome, (math.pi/2, 0, 0)); cyl((-.84, -.03, .72), .024, .04, chrome, (math.pi/2, 0, 0)); tube([(-.93, -.01, .72), (-.93, -.15, .72), (-.93, -.165, .69)], .014, chrome)
    # chip in the bath rim: present on both dates
    chip = M('chip', (.05, .05, .055), .7).done(); 
    bpy.ops.mesh.primitive_ico_sphere_add(radius=.012, subdivisions=2, location=(-.60, -.98, .5605)); c = bpy.context.object; c.scale = (1.25, .85, .10); c.data.materials.append(chip)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=.005, subdivisions=2, location=(-.615, -.957, .5605)); c = bpy.context.object; c.scale = (1.2, 1, .2); c.data.materials.append(chip)
    # towel rail
    y0 = -.018; z0 = 1.35; xa, xb = .0-.20, .0+.30
    if not b:
        for x in (xa, xb): cyl((x, y0-.004, z0), .024, .008, chrome, (math.pi/2, 0, 0), bevel=.002); cyl((x, y0-.035, z0), .009, .07, chrome, (math.pi/2, 0, 0))
        cyl(((xa+xb)/2, y0-.062, z0), .009, xb-xa+.03, chrome, (0, math.pi/2, 0), bevel=.002)
    else:
        pl = M('plug', (.55, .56, .57), .6).done()
        for x in (xa, xb):
            for dz in (-.013, .013): cyl((x, y0-.0005, z0+dz), .0048, .0016, pl, (math.pi/2, 0, 0), 20); cyl((x, y0-.0012, z0+dz), .0028, .0016, dk, (math.pi/2, 0, 0), 14)
    fl = M('fl', (.17, .19, .20), .35).done(); box((0, -1.4, -.02), (3, 3.2, .02), gr)
    for i in range(14):
        for j in range(15): box((-1.2+i*.2, -.1-j*.2, -.005), (.196, .196, .01), fl, .002)
    area((0, -1.4, 2.4), 1.0, 30, (0, 0, 0), (1, .95, .88)); area((.4, -2.7, 1.8), 1.3, 22, (math.radians(80), 0, 0), (.92, .96, 1))
    j = .025 if b else 0
    if want('bath-overall'): shoot(f'bath-overall-{"ab"[b]}', (.55+j, -2.65, 1.55), (-.12, -.2, .88), 21)
    if want('bath-tile'): shoot(f'bath-tile-{"ab"[b]}', (cx+.06+j, -.62, cz+.06), (cx+.03, 0, cz), 36)
    if want('bath-rail'): shoot(f'bath-rail-{"ab"[b]}', (.12-j, -.98, 1.45), (.05, 0, 1.33), 32)
    if want('bath-chip'): shoot(f'bath-chip-{"ab"[b]}', (-.33+j, -1.32, .92), (-.64, -.95, .55), 38)

def bedroom(b):
    s = reset(); white = WHITE(); wall = paint('wall', (.79, .77, .73)); hm = METAL(.3); dk = DARK()
    c = M('carpet', (.42, .40, .365), .97, .1); n1 = c.noise(150, 4, .85); c.mix(c.math('MULTIPLY', c.smooth(n1, .35, .7), .75), (.22, .205, .185)); c.mix(c.math('MULTIPLY', c.smooth(c.noise(3.5, 4), .4, .7), .3), (.52, .50, .46)); c.bumpn(n1, 1.0, .02)
    if b:
        k, d = c.blob((.25, -1.75, 0), .19, .30, 7, (1.2, .85, 1), soft=.16); c.mix(c.math('MULTIPLY', k, .72), (.115, .040, .028))
        k, _ = c.blob((.60, -1.62, 0), .045, .4, 16, soft=.2); c.mix(c.math('MULTIPLY', k, .7), (.115, .040, .028)); k, _ = c.blob((-.06, -1.50, 0), .03, .4, 20, soft=.2); c.mix(c.math('MULTIPLY', k, .7), (.115, .040, .028))
    box((0, -1.8, -.01), (4, 4, .02), c.done())
    shell(-1.7, 1.7, -3.6, 2.45, wall, white)
    window_wall(0, -1.9, 1.9, 2.45, .15, 1.35, .9, 2.1, wall)
    sill = M('sill', (.86, .86, .83), .4)
    if not b:   # flaking paint on the sill at move-in, repainted later
        k, _ = sill.blob((.62, -.05, .9), .16, .75, 26, (1.5, .55, 1), soft=.03); sill.mix(k, (.36, .25, .15)); k, _ = sill.blob((.95, -.06, .9), .07, .8, 34, (1.3, .6, 1), soft=.03); sill.mix(k, (.36, .25, .15))
    window_frame(0, .15, 1.35, .9, 2.1, white, sill.done()); outside()
    # door in the far wall
    dm = M('door', (.85, .85, .82), .4)
    dx = -.85
    box((dx, -.012, 1.0), (.80, .03, 2.0), dm.done(), .003)
    for x, w in ((-.20, .27), (.20, .27)):
        for z, h in ((.52, .70), (1.42, .92)):
            for sx in (-1, 1): box((dx+x+sx*w/2, -.030, z), (.022, .012, h+.022), white, .005)
            for sz in (-1, 1): box((dx+x, -.030, z+sz*h/2), (w, .012, .022), white, .005)
    for x in (-.45, .45): box((dx+x, -.02, 1.03), (.09, .045, 2.12), white, .006)
    box((dx, -.0195, 2.095), (1.02, .050, .09), white, .006)
    cyl((dx+.34, -.034, 1.0), .026, .010, hm, (math.pi/2, 0, 0)); cyl((dx+.34, -.055, 1.0), .009, .05, hm, (math.pi/2, 0, 0)); tube([(dx+.34, -.078, 1.0), (dx+.22, -.080, 1.0)], .009, hm)
    if b:   # split panel
        me = bpy.data.meshes.new('h'); random.seed(3); pts = []
        for k in range(22):
            a = k/22*2*math.pi; r = (.062 if k % 2 else .042)*random.uniform(.8, 1.25); pts.append((dx-.20+r*1.0*math.cos(a), -.0285, .60+r*1.15*math.sin(a)))
        me.from_pydata(pts, [], [tuple(range(22))]); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); me.materials.append(dk)
        wood = M('wood', (.50, .36, .21), .8).done()
        for a, L in ((.4, .10), (1.9, .12), (2.9, .09), (4.4, .13), (5.4, .09)):
            tube([(dx-.20+.045*math.cos(a), -.030, .60+.05*math.sin(a)), (dx-.20+(.045+L*.5)*math.cos(a+.12), -.0290, .60+(.05+L*.55)*math.sin(a+.12)), (dx-.20+(.045+L)*math.cos(a), -.0284, .60+(.05+L)*math.sin(a))], .0011, dk)
            o = box((dx-.20+.040*math.cos(a), -.034, .60+.046*math.sin(a)), (.030, .004, .012), wood, .001, (.25, -a, 0))
    # smoke alarm
    al = M('al', (.88, .88, .85), .4).done(); cyl((-.25, -1.3, 2.435), .058, .03, al, bevel=.008); cyl((-.25, -1.3, 2.416), .040, .012, al, bevel=.004); cyl((-.232, -1.325, 2.409), .0028, .003, M('led', (.05, .5, .08), .3).done())
    sun((math.radians(52), 0, math.radians(200)), 3.0); area((.75, -.14, 1.5), 1.1, 30, (math.radians(-90), 0, 0), (.9, .95, 1), 1.1); area((0, -2.6, 2.4), 2.0, 26, (0, 0, 0), (1, .95, .88))
    j = .03 if b else 0
    if want('bed-overall'): shoot(f'bed-overall-{"ab"[b]}', (1.35, -3.4+j, 1.5), (-.22, -.4, .88), 21)
    if want('bed-carpet'): shoot(f'bed-carpet-{"ab"[b]}', (.32+j, -2.75, 1.10), (.20, -1.72, 0), 30)
    if want('bed-door'): shoot(f'bed-door-{"ab"[b]}', (-.62+j, -1.20, .92), (-.92, 0, .74), 29)
    if want('bed-sill'): shoot(f'bed-sill-{"ab"[b]}', (.74+j, -.62, 1.62), (.76, -.03, .90), 32)
    if want('bed-alarm'): shoot(f'bed-alarm-{"ab"[b]}', (.05+j, -1.80, 1.90), (-.25, -1.3, 2.44), 36)

VIEWS = {living: ['living-overall', 'living-wall', 'living-floor', 'living-blinds', 'living-outlet'], kitchen: ['kitchen-overall', 'kitchen-counter', 'kitchen-door'],
         bathroom: ['bath-overall', 'bath-tile', 'bath-rail', 'bath-chip'], bedroom: ['bed-overall', 'bed-carpet', 'bed-door', 'bed-sill', 'bed-alarm']}
for room, vs in VIEWS.items():
    if any(want(v) for v in vs):
        for b in (0, 1): room(b)
