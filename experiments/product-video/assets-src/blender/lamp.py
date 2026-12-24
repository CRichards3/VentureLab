from kit import *
AL='#2b2f31'
def build(color='#d3d0c6', on=False, warm='#ffdcae', emit=26, cordon=False):
    paint = mat('paint', color, .38, 0, bump=.1, bump_scale=260, coat=.08)
    alu = mat('alu', '#c2c5c6', .26, 1, aniso=.4); dark = mat('dark', '#101213', .5)
    brass = mat('brass', '#b98a45', .28, 1)
    diff = mat('diff', '#f4f1ea', .55, emit=emit if on else .0, emit_color=warm)
    cord = mat('cord', '#17191a', .8, bump=.3, bump_scale=300)
    # base: weighted puck
    lathe('base', round_profile([(0,0),(.86,0),(.9,0,.03),(.9,.17,.05),(.0,.17)], 8), paint)
    lathe('foot', round_profile([(0,-.02),(.84,-.02),(.84,.01),(0,.01)], 3), dark)
    lathe('dialring', round_profile([(0,.165),(.155,.165),(.155,.215,.015),(0,.215)], 5), alu).location = (0,-.52,0)
    lathe('dial', round_profile([(0,.2),(.125,.2),(.125,.27,.02),(0,.275)], 5), paint).location = (0,-.52,0)
    # stem
    p0 = Vector((0.45,.25,.17)); p1 = Vector((.62,.25,2.55)); p2 = Vector((-1.72,.25,4.18))
    def rod(a, b, r, m, n='rod'):
        d = b-a; o = cyl(n, r, d.length, (a+b)/2, (0,0,0), m, .01, 48); o.rotation_euler = d.to_track_quat('Z','Y').to_euler(); return o
    lathe('sock', round_profile([(0,.165),(.14,.165),(.14,.36,.03),(0,.36)], 5), alu).location = (p0.x,p0.y,0)
    rod(p0, p1, .058, paint)
    off = Vector((0,-.0,0))
    rod(p1, p2, .058, paint)
    # joints (horizontal drums along y)
    for p, r in ((p1,.155),(p2,.13)):
        cyl('j', r, .34, p, (math.pi/2,0,0), paint, .02)
        cyl('jc', r*.72, .37, p, (math.pi/2,0,0), brass, .012)
        cyl('js', r*.28, .385, p, (math.pi/2,0,0), dark, .008)
    # counterweight tail
    d = (p1-p2).normalized(); rod(p1, p1+d*.62, .058, paint); q = p1+d*.72; o = cyl('cw', .15, .34, q, (0,0,0), brass, .03); o.rotation_euler = d.to_track_quat('Z','Y').to_euler()
    # head: slim bar with a lipped diffuser underneath
    hc = p2+Vector((-.42,0,-.2)); tilt = math.radians(-7)
    par = bpy.data.objects.new('head', None); bpy.context.collection.objects.link(par); par.location = hc; par.rotation_euler = (math.radians(-24), tilt, 0)
    def dome(name, prof, m): 
        o = lathe(name, prof, m, 200); o.parent = par; return o
    dome('shade', round_profile([(.0,.205),(.17,.205,.03),(.21,.13,.05),(.74,-.02,.05),(.76,-.12,.01),(.735,-.12),(.72,-.03,.03),(.2,.09),(0,.09)], 8), paint)
    dome('diff', round_profile([(0,-.075),(.68,-.075),(.72,-.06,.01),(.72,-.02)], 4), diff)
    dome('ring', round_profile([(.715,-.09),(.745,-.09),(.745,-.128,.004),(.715,-.128),(.715,-.09)], 3), brass)
    n = cyl('neck', .05, .26, p2+Vector((-.2,0,-.03)), (0,math.radians(74),0), paint, .01)
    # fins
    for i in range(3):
        c = lathe('fin', round_profile([(.1,.2+.035*i),(.155-.012*i,.2+.035*i,.004),(.155-.012*i,.218+.035*i,.004),(.1,.218+.035*i)], 3), paint, 96); c.parent = par
    if cordon: tube('cord', [(.45,.9,.05),(.7,1.5,.035),(1.5,2.0,.03),(3.2,2.2,.03)], .028, cord)
    return hc
def bulb(hc, power, warm=(1,.72,.42)):
    l = bpy.data.lights.new('b','AREA'); l.shape='DISK'; l.size=1.2; l.energy=power; l.color=warm; l.spread=math.radians(150)
    o = bpy.data.objects.new('b', l); bpy.context.collection.objects.link(o); o.location = hc+Vector((0,0,-.14)); o.rotation_euler=(math.radians(-14),math.radians(-7),0); o.visible_camera=False
CAM = dict(loc=(-1.0,-17.5,4.0), target=(-.62,0,2.24), lens=112, w=1400, h=1700)
if __name__ == '__main__':
    for n,c in {'chalk':'#d3d0c6','graphite':'#2c3234','ochre':'#c08a1e'}.items():
        if want('pellam-'+n): reset(); build(c); studio((-.5,0,2.2), .8 if n=='chalk' else 1.4, 1.35); camera(**CAM); render('pellam-'+n)
    if want('pellam-on'):
        reset(); hc = build(on=True, emit=7); studio((-.5,0,2.2), .42, 1.35); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.06; bulb(hc, 62); camera(**CAM); render('pellam-on')
    if want('pellam-desk'):
        reset(); hc = build(on=True, emit=5, cordon=True); bulb(hc, 330)
        wood = mat('wood', '#5a3a24', .42, coat=.1); nt = wood.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35,5,5)
        n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=2.2; n1.inputs['Detail'].default_value=8; n1.inputs['Distortion'].default_value=1.2
        cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[0].color=lin('#3a2314'); cr.color_ramp.elements[1].position=.72; cr.color_ramp.elements[1].color=lin('#7a5233')
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n1.inputs['Vector']); nt.links.new(n1.outputs['Fac'],cr.inputs[0]); nt.links.new(cr.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
        box('desk',(16,7,.3),(-1,.6,-.17),wood,.03); box('wall',(30,.2,16),(0,4.2,4),mat('wall','#39444a',.9),0)
        paper = mat('paper','#eceae3',.85); cover = mat('cover','#8c3b22',.6,bump=.2,bump_scale=200); cover2 = mat('cover2','#27424a',.6)
        box('bk1',(1.5,2.05,.2),(-2.0,-.15,.1),cover2,.02,(0,0,.12)); box('bk1p',(1.46,2.0,.15),(-1.97,-.18,.1),paper,.0,(0,0,.12))
        box('nb',(1.45,2.0,.035),(-2.05,-.2,.225),paper,.005,(0,0,-.06))
        for i in range(9): box('ln',(1.15,.008,.002),(-2.05+.0,-.85+i*.17,.2435),mat('l%d'%i,'#9aa7ad',.9),0,(0,0,-.06))
        cyl('pen',.035,1.35,(-1.55,-.35,.28),(0,math.pi/2,.9),mat('pen','#b98a45',.25,1),.02)
        lathe('mug',round_profile([(0,0),(.36,0,.05),(.4,.85,.02),(.365,.85,.02),(.34,.1,.05),(0,.08)],8),mat('mug','#c9c4b6',.35,bump=.1,bump_scale=60,coat=.3)).location=(-3.35,.75,0)
        tube('hd',[(-3.72,.75,.68),(-3.98,.75,.6),(-3.98,.75,.32),(-3.7,.75,.2)],.045,mat('mug2','#c9c4b6',.35,coat=.3))
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.12
        area((6,-3,6),(0,0,1),4,260,(.6,.75,1)); area((-7,-6,6),(-1,0,2),4,120,(1,.85,.7)); camera((-2.6,-15.5,4.8),(-.85,0,2.1),76,1200,2000,2.2,(-1,-.2,2)); render('pellam-desk',False)
    if want('pellam-head'):
        reset(); hc = build(on=True, emit=6); bulb(hc, 26); backdrop('#4a5054',5); studio((-1.7,0,4), .7); camera((-4.6,-6.2,2.9),(-2.1,.1,4.0),86,1350,1800,2.2,(-2.4,-.4,3.95)); render('pellam-head',False)
    if want('pellam-joint'):
        reset(); build(); backdrop('#4a5054',5); studio((.6,0,2.6), .8); camera((-1.2,-5.4,3.3),(.66,.1,2.56),110,1350,1800,2.2,(.6,-.0,2.56)); render('pellam-joint',False)
    if want('pellam-dial'):
        reset(); build(); backdrop('#4a5054',5,-.02); studio((0,0,.6), .8); camera((-1.5,-5.6,2.7),(.05,-.3,.3),100,1350,1800,2.4,(0,-.55,.25)); render('pellam-dial',False)
    if want('pellam-cable'):
        reset(); c=mat('cord','#17191a',.75,bump=.3,bump_scale=300); 
        pts=[]
        for i in range(150):
            a=i/149*math.pi*2*4.2; r=.62+.02*math.sin(i*.7)+.03*(i%7)/7; pts.append((r*math.cos(a),r*math.sin(a),.03+.012*(i/8)))
        tube('coil',pts,.028,c,kind='POLY'); pl=mat('plug','#1b1e1f',.45); sil=mat('s','#c2c5c6',.25,1)
        box('u',(.13,.3,.08),(.66,-.75,.1),pl,.03,(0,0,.3)); box('u2',(.085,.12,.03),(.715,-.94,.1),sil,.012,(0,0,.3)); tube('end',[(.63,-.05,.1),(.62,-.35,.1),(.63,-.62,.1)],.028,c)
        studio((0,0,.1),.9); camera((0,-9,8),(0,-.12,.05),190,1100,900); render('pellam-cable')
    if want('pellam-adapter'):
        reset(); pl=mat('plug','#1b1e1f',.42,bump=.1,bump_scale=200); sil=mat('s','#c9ccce',.22,1)
        box('b',(.62,.62,.5),(0,0,.4),pl,.09); 
        for x in(-.13,.13): box('pin',(.03,.13,.34),(x,0,.8),sil,.008)
        box('port',(.18,.02,.06),(0,-.312,.4),mat('d','#050505',.4),.02)
        studio((0,0,.5),.9); camera((-3,-8,4),(0,0,.52),200,800,900); render('pellam-adapter')
