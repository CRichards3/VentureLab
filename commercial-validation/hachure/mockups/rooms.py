"""Five rooms, modelled here from simple shapes and lit like daylight. Each holds a blank white print; place_art.py adds the drawing.
Needs Blender as a Python module (pip install bpy, in its own environment). Usage: python rooms.py <out folder> <room> <portrait|square> [width] [samples]"""
import bpy, bmesh, sys, math, random, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as wcv
out, room, shape = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 2000; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 64
random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)
def mat(name, color, rough=.6, bump=None, wood=None, metal=0, emit=0, sheen=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    if emit: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    if wood or bump: tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['Object'], mp.inputs[0])
    if wood:
        dark, axis = wood; mp.inputs['Scale'].default_value = {'x': (.55, 22, 22), 'z': (22, 22, .55), 'y': (22, .55, 22)}[axis]; oi = n.new('ShaderNodeObjectInfo'); ad = n.new('ShaderNodeVectorMath'); sm = n.new('ShaderNodeVectorMath'); sm.operation = 'SCALE'; sm.inputs[0].default_value = (9, 5, 7); l.new(oi.outputs['Random'], sm.inputs['Scale']); l.new(mp.outputs[0], ad.inputs[0]); l.new(sm.outputs[0], ad.inputs[1])
        ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 9; ns.inputs['Distortion'].default_value = .35; l.new(ad.outputs[0], ns.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .33; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = lin(dark); r.color_ramp.elements[1].color = lin(color); l.new(ns.outputs[0], r.inputs[0])
        hv = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .86; mr.inputs['To Max'].default_value = 1.08; l.new(oi.outputs['Random'], mr.inputs[0]); l.new(mr.outputs[0], hv.inputs['Value']); l.new(r.outputs[0], hv.inputs['Color']); l.new(hv.outputs[0], b.inputs['Base Color']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .002; l.new(ns.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
    if bump:
        scale, strength, mottle = bump; mp.inputs['Scale'].default_value = (1, 1, 1); ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = scale; ns.inputs['Detail'].default_value = 8; l.new(mp.outputs[0], ns.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = .004; l.new(ns.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
        if mottle: n2 = n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.7; n2.inputs['Detail'].default_value = 6; l.new(mp.outputs[0], n2.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - mottle; mr.inputs['To Max'].default_value = 1 + mottle; hv = n.new('ShaderNodeHueSaturation'); hv.inputs['Color'].default_value = lin(color); l.new(n2.outputs[0], mr.inputs[0]); l.new(mr.outputs[0], hv.inputs['Value']); l.new(hv.outputs[0], b.inputs['Base Color'])
    return m
def add(me, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False, bev=0, sub=0, seg=3):
    o = bpy.data.objects.new(me.name, me); col.objects.link(o); o.location = loc; o.rotation_euler = rot; me.materials.append(m)
    if smooth or bev or sub: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if bev: x = o.modifiers.new('b', 'BEVEL'); x.width = bev; x.segments = seg; x.harden_normals = False
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def box(size, loc, m, bev=.003, rot=(0, 0, 0), seg=3):
    me = bpy.data.meshes.new('box'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=size, verts=b.verts); b.to_mesh(me); return add(me, m, loc, rot, bev=bev, seg=seg)
def lathe(profile, loc, m, seg=64):
    me = bpy.data.meshes.new('lathe'); v = [(r * math.cos(a), r * math.sin(a), z) for r, z in profile for a in (2 * math.pi * k / seg for k in range(seg))]; f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(profile) - 1) for k in range(seg)]; me.from_pydata(v, [], f); return add(me, m, loc, smooth=True, sub=1)
def tube(pts, r, m, taper=None):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = 1 if taper is None else 1 + (taper - 1) * i / (len(pts) - 1)
    o = bpy.data.objects.new('t', c); c.materials.append(m); col.objects.link(o); return o
def cushion(w, h, d, loc, m, rot=(0, 0, 0), puff=1.):
    n = 26; vs, fs = [], []
    for side in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1): u, v = 2 * i / n - 1, 2 * j / n - 1; e = max(0, (1 - abs(u) ** 2.6) * (1 - abs(v) ** 2.6)) ** .42; pin = 1 - .06 * (1 - abs(v) ** 2) * abs(u) ** 6; pj = 1 - .06 * (1 - abs(u) ** 2) * abs(v) ** 6; wr = .006 * math.sin(7 * u + 3 * v) * math.sin(5 * v - 2 * u) * e; vs.append((u * w / 2 * pin, side * (d / 2 * e * puff + wr), v * h / 2 * pj))
    for s in range(2):
        for j in range(n):
            for i in range(n): a = s * (n + 1) ** 2 + j * (n + 1) + i; q = (a, a + 1, a + n + 2, a + n + 1); fs.append(q if s == 1 else q[::-1])
    me = bpy.data.meshes.new('cushion'); me.from_pydata(vs, [], fs); return add(me, m, loc, rot, smooth=True, sub=1)
def stems(base, m, leaf, n=9, h=.42, spread=.2, leafy=True):
    for k in range(n):
        a = random.uniform(0, 6.28); s = random.uniform(.35, 1) * spread; hh = h * random.uniform(.7, 1.05); top = Vector((base[0] + s * math.cos(a), base[1] + s * .55 * math.sin(a), base[2] + hh)); mid = Vector((base[0] + .25 * s * math.cos(a), base[1] + .14 * s * math.sin(a), base[2] + hh * .55)); tube([base, mid, top], .0016, m, .5)
        for q in range(7 if leafy else 0):
            t = .42 + .58 * q / 6; p = mid.lerp(top, max(0, (t - .5) * 2)) if t > .5 else Vector(base).lerp(mid, t * 2); me = bpy.data.meshes.new('leaf'); L, wd = random.uniform(.03, .05), random.uniform(.009, .014); me.from_pydata([(0, 0, 0), (L * .5, wd, .004), (L, 0, .0), (L * .5, -wd, .004)], [], [(0, 1, 2, 3)]); add(me, leaf, p, (random.uniform(-.6, .6), random.uniform(-1.1, .1), random.uniform(0, 6.28)), sub=2)
def books(x, y, z, specs):
    for w, d, h, c, a in specs: box((w, d, h), (x, y, z + h / 2), mat('cloth', c, .85, (400, .2, 0)), .0015, (0, 0, a)); box((w - .008, d - .004, h - .007), (x + .004, y - .003, z + h / 2), PAGES, .0005, (0, 0, a)); z += h
    return z
OAK, WAL = ('c89f6d', 'a67a48'), ('6d4a30', '4a2f1d'); PAGES = mat('pages', 'e9e1cf', .9); oak = lambda ax='x': mat('oak' + ax, OAK[0], .5, wood=(OAK[1], ax)); wal = lambda ax='x': mat('wal' + ax, WAL[0], .45, wood=(WAL[1], ax))
paper = mat('paper', 'ffffff', .95); paper.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1); paper.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
pw, ph = {'square': (.508, .508), 'portrait': (.4572, .6096), 'landscape': (.6096, .4572)}[shape]; LOW = shape != 'portrait'
corners = []
def framed(cx, cz, y=0, m=None, kind='oak', tilt=0, scale=1.):
    """Print hung on, or leaning against, the wall at y=0. The viewer is at negative y."""
    global corners; w, h, t, d = pw * scale, ph * scale, .016 if kind != 'thin' else .009, .026; root = bpy.data.objects.new('frame', None); col.objects.link(root); root.location = (cx, y, cz - h / 2 - t); root.rotation_euler = (-tilt, 0, 0)
    mh, mv = m('x'), m('z'); parts = [box((w + 2 * t, d, t), (0, -d / 2, t / 2), mh, .0012), box((w + 2 * t, d, t), (0, -d / 2, h + 1.5 * t), mh, .0012), box((t, d, h), (-w / 2 - t / 2, -d / 2, t + h / 2), mv, .0012), box((t, d, h), (w / 2 + t / 2, -d / 2, t + h / 2), mv, .0012)]
    me = bpy.data.meshes.new('print'); yy = -d + .007; q = [(-w / 2, yy, t), (w / 2, yy, t), (w / 2, yy, t + h), (-w / 2, yy, t + h)]; me.from_pydata(q, [], [(0, 1, 2, 3)]); parts.append(add(me, paper))
    for p in parts: p.parent = root
    bpy.context.view_layer.update(); corners = [root.matrix_world @ Vector(v) for v in (q[3], q[2], q[1], q[0])]
def wall(m, w=7, h=3.2): me = bpy.data.meshes.new('wall'); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)]); return add(me, m)
def floor(m, plank=True):
    if not plank: box((8, 6, .02), (0, -3, -.01), m, 0); return
    for i in range(34): box((.148, 6, .02), (-2.5 + i * .15, -3, -.01), m, .0012)
def rest(color='d8d2c6'):
    o = mat('room', color, .9); box((.05, 7, 3.2), (3.4, -3, 1.6), o, 0); box((6.1, 7, .05), (.4, -3, 3.2), o, 0); box((8, .05, 3.2), (0, -6.4, 1.6), o, 0)
def window(x=-2.6, y0=-1.62, y1=-.5, z0=.9, z1=2.75, sun=5.5, sky=95, ang=(66, 0, -52), warm=(1, .86, .68), outer='d8d2c6'):
    o = mat('winwall', outer, .9); fr = mat('winframe', 'eeeae0', .5)
    for s, p in (((.12, 7, z0), (x, -3, z0 / 2)), ((.12, 7, 3.2 - z1), (x, -3, (3.2 + z1) / 2)), ((.12, 6.5 + y0, z1 - z0), (x, (y0 - 6.5) / 2, (z0 + z1) / 2)), ((.12, .5 - y1, z1 - z0), (x, (y1 + .5) / 2, (z0 + z1) / 2))): box(s, p, o, 0)
    for k in range(1, 3): box((.03, .022, z1 - z0), (x, y0 + (y1 - y0) * k / 3, (z0 + z1) / 2), fr, 0)
    box((.03, y1 - y0, .022), (x, (y0 + y1) / 2, (z0 + z1) / 2), fr, 0); L = bpy.data.lights.new('sky', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y = y1 - y0, z1 - z0; L.energy = sky; L.color = (.86, .93, 1); a = bpy.data.objects.new('sky', L); col.objects.link(a); a.location = (x + .1, (y0 + y1) / 2, (z0 + z1) / 2); a.rotation_euler = (0, math.radians(-90), 0)
    if sun: S = bpy.data.lights.new('sun', 'SUN'); S.energy = sun; S.angle = math.radians(1.1); S.color = warm; s = bpy.data.objects.new('sun', S); col.objects.link(s); s.rotation_euler = [math.radians(v) for v in ang]
def fill(e=40, c=(1, .97, .92), loc=(.8, -4.6, 2.6)): L = bpy.data.lights.new('fill', 'AREA'); L.size = 3; L.energy = e; L.color = c; a = bpy.data.objects.new('fill', L); col.objects.link(a); a.location = loc; a.rotation_euler = (Vector((0, 0, 1.2)) - a.location).to_track_quat('-Z', 'Y').to_euler()
def camera(z, dist, lens=60, x=0, shift=0): c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_y = shift; o = bpy.data.objects.new('c', c); col.objects.link(o); o.location = (x, -dist, z); o.rotation_euler = (math.radians(90), 0, 0); sc.camera = o; return o
def base(m, h=.12): box((7, .016, h), (0, -.008, h / 2), m, .003)

if room == 'cabin':
    pine = [mat(f'pine{i}', c, .55, wood=(d, 'x')) for i, (c, d) in enumerate([('d9b88a', 'bd9562'), ('d3b083', 'b58c59'), ('dfc094', 'c49c6a')])]
    for i in range(18): box((7, .02, .176), (0, -.0, .09 + i * .178), pine[i % 3], .004)
    floor(wal('y')); rest('d9c9ae'); box((1.5, .36, .045), (0, -.22, .78), oak(), .006)
    for x in (-.66, .66): box((.05, .3, .76), (x, -.22, .38), oak('z'), .004)
    box((1.3, .28, .03), (0, -.22, .22), oak(), .004); basket = mat('basket', 'b08a58', .8, (90, 1, .1)); lathe([(0, .235), (.13, .235), (.155, .3), (.16, .42), (.15, .45), (.14, .44), (.14, .3), (0, .26)], (-.35, -.22, 0), basket)
    wool = mat('wool', 'a5452f', .95, (260, .9, .06), sheen=.4)
    for k in range(3): box((.42, .25, .035), (.28, -.22, .255 + k * .036), wool if k != 1 else mat('wool2', 'e7dcc6', .95, (260, .9, .05), sheen=.4), .016, (0, 0, .02 * k), 5)
    jug = mat('jug', 'e9e4d8', .35, (30, .08, .03)); lathe([(0, 0), (.055, 0), (.075, .05), (.078, .11), (.05, .18), (.042, .21), (.05, .225), (.044, .222), (.036, .2), (.04, .17), (0, .16)], (.52, -.2, .803), jug); stems((.52, -.2, .98), mat('stem', '6d5a3a', .8), mat('leaf', '7f8a5c', .7), 11, .36, .22)
    books(-.5, -.22, .803, [(.24, .17, .03, '35536b', .05), (.22, .16, .024, 'c9bfa8', -.06), (.19, .14, .02, '8a3b2a', .12)]); lathe([(0, 0), (.034, 0), (.037, .005), (.039, .075), (.041, .08), (.037, .078), (.034, .01), (0, .012)], (-.47, -.22, .878), mat('enamel', '2f4a43', .25)); base(oak(), .1)
    framed(0, 1.42 if not LOW else 1.36, -.012, oak if False else wal); window(sun=4.5, sky=100, outer='d9c9ae'); fill(36); camera(1.22, 3.15, 58)
elif room == 'sofa':
    wall(mat('lime', 'c9cfc3', .95, (14, .25, .05))); floor(oak('y')); rest('ded9cd'); base(mat('skirt', 'dfe2d8', .5), .14); lin1 = mat('linen', 'ddd3c1', .95, (520, .7, .03), sheen=.3); leg = wal('z')
    box((2.1, .78, .2), (0, -.62, .27), lin1, .05, seg=6); box((2.1, .2, .46), (0, -.3, .56), lin1, .075, seg=7)
    for s in (-1, 1): box((.19, .82, .42), (s * 1.06, -.62, .38), lin1, .07, seg=7); box((.05, .05, .17), (s * 1.0, -.95, .085), leg, .004)
    for s in (-.48, .48): box((.95, .62, .17), (s, -.68, .45), lin1, .055, seg=7); cushion(.9, .42, .2, (s, -.47, .7), lin1, (-.2, 0, 0), .9)
    cushion(.46, .46, .17, (-.74, -.66, .75), mat('ochre', 'b9803a', .95, (420, .7, .05), sheen=.4), (-.28, .09, .16)); cushion(.42, .42, .16, (.72, -.66, .73), mat('green', '4e6552', .95, (420, .7, .05), sheen=.4), (-.28, -.1, -.2)); cushion(.5, .3, .14, (.46, -.76, .67), mat('stripe', 'efe8da', .95, (420, .7, .02), sheen=.3), (-.3, .04, -.06))
    brass = mat('brass', 'b08d57', .3, metal=1); lathe([(0, 0), (.14, 0), (.14, .015), (.012, .02), (.009, .03)], (1.52, -.4, 0), brass); tube([(1.52, -.4, .02), (1.52, -.4, .8), (1.52, -.4, 1.46)], .009, brass); lathe([(.12, 1.7), (.2, 1.42), (.197, 1.42), (.117, 1.7)], (1.52, -.4, 0), mat('shade', 'efe6d3', .9, (300, .3, 0)))
    framed(0, 1.52 if not LOW else 1.47, -.002, oak, scale=1.12); window(sun=4.2, sky=105, ang=(66, 0, -52)); fill(42); camera(1.33, 3.7, 66)
elif room == 'ledge':
    wall(mat('clay', 'd8c2ae', .95, (16, .3, .05))); rest('e2d8cb'); box((8, 6, .02), (0, -3, -.01), oak('y'), 0); box((1.7, .13, .024), (0, -.065, 1.0), oak(), .003); box((1.7, .014, .05), (0, -.131, 1.012), oak(), .003); T = 1.012
    cer = mat('cer', 'f1ece2', .4, (40, .12, .03)); lathe([(0, 0), (.04, 0), (.062, .03), (.066, .07), (.045, .12), (.02, .15), (.018, .2), (.022, .205), (.014, .2), (.014, .15), (0, .14)], (.47, -.07, T), cer); stems((.47, -.07, T + .19), mat('dry', 'a58a5c', .9), mat('dryleaf', 'c7a878', .9), 6, .34, .12)
    lathe([(0, 0), (.036, 0), (.038, .004), (.038, .062), (.034, .062), (.034, .05), (0, .05)], (-.42, -.07, T), mat('tin', '5a6b63', .5)); lathe([(0, .05), (.033, .05), (.033, .052), (0, .056)], (-.42, -.07, T), mat('wax', 'f5edda', .5)); tube([(-.42, -.07, T + .05), (-.418, -.07, T + .068)], .001, mat('wick', '2a2420', .9))
    s = box((.09, .055, .035), (-.55, -.075, T + .018), mat('stone', '8d8f8c', .8, (30, .5, .1)), .017, (0, 0, .3), 6); box((.155, .022, .215), (.62, -.05, T + .108), mat('bk1', '3d5a64', .85, (400, .2, 0)), .0015, (-.12, 0, 0)); box((.14, .018, .2), (.6, -.075, T + .1), mat('bk2', 'c46a45', .85, (400, .2, 0)), .0015, (-.14, .0, 0))
    framed(0, T + (ph / 2 + .016), -.062, lambda ax: mat('blk', '1d1c1b', .45, (60, .1, 0)), tilt=.075); window(sun=5, sky=90, ang=(66, 0, -52)); fill(34); camera(1.29, 2.2, 62)
elif room == 'night':
    wall(mat('ink', '3b4a57', .95, (16, .22, .04))); floor(wal('y')); rest('4a5560'); h = mat('head', '7b6a5a', .95, (480, .7, .05), sheen=.4)
    for i in range(6): box((.29, .1, .62), (-.75 + i * .3, -.05, .74), h, .04, seg=6)
    sheet = mat('sheet', 'ddd6ca', .95, (12, .5, .02), sheen=.2); box((1.72, 2.0, .34), (0, -1.12, .33), sheet, .09, seg=7)
    for s in (-.42, .42): cushion(.72, .46, .2, (s, -.24, .74), sheet, (-.42, 0, 0)); cushion(.56, .38, .17, (s * .9, -.42, .68), mat('rust', 'a2573a' if s < 0 else 'c4b49c', .95, (420, .7, .05), sheen=.4), (-.5, 0, s * .12))
    for s in (-1, 1): box((.42, .36, .42), (s * 1.2, -.22, .27), wal(), .006); lathe([(0, 0), (.055, 0), (.075, .05), (.06, .12), (.02, .17), (.012, .22)], (s * 1.2, -.22, .48), mat('lampb', 'c9b9a0', .4)); lathe([(.09, .4), (.14, .22), (.138, .22), (.088, .4)], (s * 1.2, -.22, .48), mat('glow', 'ffd6a0', .9, emit=2.6)); P = bpy.data.lights.new('p', 'POINT'); P.energy = 13; P.color = (1, .72, .44); P.shadow_soft_size = .05; o = bpy.data.objects.new('p', P); col.objects.link(o); o.location = (s * 1.2, -.22, .8)
    framed(0, 1.62 if not LOW else 1.55, -.002, oak, scale=1.05); window(sun=0, sky=26, outer='4a5560'); fill(38, (1, .84, .66), (0, -4.6, 2.7)); camera(1.34, 3.75, 68)
elif room == 'desk':
    wall(mat('white', 'ebe7de', .95, (14, .22, .025))); floor(oak('y')); rest('e8e3d8'); base(mat('skirt', 'f0ece3', .5), .14); box((1.35, .58, .03), (0, -.31, .74), oak(), .005)
    for x in (-.62, .62):
        for y in (-.06, -.55): box((.04, .04, .73), (x, y, .365), oak('z'), .004)
    box((1.24, .02, .09), (0, -.08, .68), oak(), .003); T = .756; blk = mat('metal', '242423', .4, metal=.3); lathe([(0, 0), (.075, 0), (.075, .016), (.01, .02)], (.5, -.2, T), blk); tube([(.5, -.2, T + .01), (.5, -.2, T + .2), (.52, -.2, T + .36), (.42, -.22, T + .46), (.33, -.24, T + .44)], .006, blk); lathe([(.02, .045), (.035, .04), (.075, -.04), (.073, -.04), (.03, .035)], (.31, -.245, T + .41), blk)
    z = books(-.46, -.24, T, [(.25, .18, .032, '56704f', .04), (.23, .17, .026, 'd9a648', -.05), (.2, .15, .022, 'ece4d4', .1)]); lathe([(0, 0), (.036, 0), (.04, .006), (.041, .085), (.043, .09), (.038, .088), (.036, .012), (0, .014)], (.12, -.33, T), mat('mug', 'cf6b45', .35)); tube([(.16, -.33, T + .02), (.19, -.33, T + .03), (.19, -.33, T + .065), (.16, -.33, T + .075)], .005, mat('mug2', 'cf6b45', .35)); box((.21, .297, .004), (-.12, -.36, T + .002), PAGES, 0, (0, 0, .16)); tube([(-.08, -.43, T + .009), (-.03, -.3, T + .009)], .0038, mat('pencil', 'd2a63c', .5))
    lathe([(0, 0), (.05, 0), (.07, .04), (.072, .1), (.066, .12), (.062, .115), (.062, .04), (0, .02)], (-.3, -.14, T), mat('pot', 'b7694a', .8, (40, .2, .05))); stems((-.3, -.14, T + .1), mat('gstem', '5f7a4c', .7), mat('gleaf', '58784a', .55), 13, .24, .15)
    wo = wal('z'); box((.44, .42, .035), (.02, -.78, .45), wal(), .012, seg=5)
    for x in (-.17, .21):
        for y in (-.62, -.95): box((.034, .034, .45), (x, y, .22), wo, .008)
    framed(0, 1.43 if not LOW else 1.37, -.002, lambda ax: mat('wht', 'f4f1ea', .5), scale=1.); window(sun=4.6, sky=95, ang=(66, 0, -52)); fill(40); camera(1.2, 3.05, 58)
else: sys.exit('unknown room')
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .25
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 7; cy.caustics_reflective = cy.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = W, W * 3 // 4; sc.render.film_transparent = False; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = f'{out}/{room}-{shape}.exr'
bpy.context.view_layer.update(); json.dump([[(v := wcv(sc, sc.camera, c)).x * W, (1 - v.y) * W * .75] for c in corners], open(f'{out}/{room}-{shape}.json', 'w')); bpy.ops.render.render(write_still=True)
