from kit import *
from PIL import Image, ImageDraw, ImageFont
import glob
FONT = os.environ.get('LOGOFONT')
def logo():
    p = os.path.join(OUT, '_ostrel.png')
    W, H = 4096, 3400
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 250)
    t = Image.new('L', (1500, 400), 0); td = ImageDraw.Draw(t)
    x = 60
    for ch in 'OSTREL': td.text((x, 40), ch, 255, font=f); x += td.textlength(ch, font=f) + 34
    t = t.crop(t.getbbox()).rotate(90, expand=True)
    im.paste(t, (W//2 - t.width//2, H - 1130 - t.height))
    # small mark: three stacked bars (thermal layers)
    im.save(p); return p
def build(color, lid='#16181a', lid_on=True, loc=(0,0,0), roll=0):
    par = bpy.data.objects.new('bottle', None); bpy.context.collection.objects.link(par)
    steel = mat('steel', '#c9ccce', .27, 1, aniso=.5)
    body = mat('coat', color, .42, 0, bump=.16, bump_scale=230, noise_detail=2, coat=.05)
    nt = body.node_tree; b = nt.nodes['Principled BSDF']
    img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(logo()); img.image.colorspace_settings.name = 'Non-Color'
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[6].default_value = lin(color); mix.inputs[7].default_value = lin('#d9dcdd')
    nt.links.new(img.outputs[0], mix.inputs[0]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    nt.links.new(img.outputs[0], b.inputs['Metallic'])
    R = .39
    base = lathe('base', round_profile([(0,.0),(.30,.0),(.33,.0,.02),(.362,.03,.02),(.362,.075)], 5), steel)
    prof = round_profile([(.355,.07),(R,.075,.02),(R,1.88,.22),(.262,2.12,.12),(.262,2.2)], 14)
    # dense body so uv/logo is smooth
    o = lathe('body', prof, body, 220)
    collar = lathe('collar', round_profile([(.25,2.185),(.272,2.19,.01),(.272,2.262,.01),(.25,2.268)], 4), steel)
    parts = [base, o, collar]
    if lid_on:
        L = mat('lid', lid, .5, 0, bump=.12, bump_scale=160)
        # ribbed cap
        N = 220; pr = round_profile([(0,2.275),(.29,2.275,.015),(.29,2.50,.05),(.0,2.515)], 6)
        cap = lathe('cap', pr, L, 288)
        for v in cap.data.vertices:
            r = math.hypot(v.co.x, v.co.y)
            if r > .27 and 2.29 < v.co.z < 2.46:
                a = math.atan2(v.co.y, v.co.x); k = 1 - .018*(.5+.5*math.cos(a*48)); v.co.x *= k; v.co.y *= k
        ringm = steel
        band = lathe('band', round_profile([(.27,2.262),(.281,2.265,.004),(.281,2.279,.004),(.27,2.281)], 3), steel)
        # carry loop
        pts = [(-.262,0,2.43),(-.262,0,2.60),(-.17,0,2.70),(0,0,2.725),(.17,0,2.70),(.262,0,2.60),(.262,0,2.43)]
        h = tube('loop', pts, .03, L, flat=(.15,.05))
        p1 = cyl('pin1', .045, .05, (-.285,0,2.47), (0, math.pi/2, 0), steel, .01); p2 = cyl('pin2', .045, .05, (.285,0,2.47), (0, math.pi/2, 0), steel, .01)
        parts += [cap, band, h, p1, p2]
    else:
        lipm = steel
        lip = lathe('lip', round_profile([(.262,2.2),(.262,2.36,.03),(.225,2.38,.02),(.215,2.3),(.215,2.0),(.33,1.8),(.33,.1),(0,.1)], 6), steel)
        for k in range(3):
            parts.append(tube('thr', [(.268*math.cos(a), .268*math.sin(a), 2.29+.012*k*0+.05*(i/36.)) for i, a in enumerate([math.radians(10*j) for j in range(40)])], .008, steel, kind='POLY')) if k == 0 else None
        parts.append(lip)
    for q in parts: q.parent = par
    par.rotation_euler = (0, 0, roll); par.location = loc
    return par
COL = {'pine':'#1d4a3c', 'rust':'#a83f1a', 'chalk':'#d9d6cc'}
if __name__ == '__main__':
    for n, c in COL.items():
        if want('ostrel-'+n) :
            reset(); build(c, roll=math.radians(-14)); studio((0,0,1.35))
            camera((0,-13.5,2.5), (0,0,1.36), 160, 720, 1800); render('ostrel-'+n)
    if want('ostrel-macro'):
        reset(); build(COL['rust'], roll=math.radians(-20)); backdrop('#c9683f', 5); studio((0,0,2.1), .8)
        camera((-1.9,-3.7,3.15), (.02,0,2.27), 95, 1350, 1800, 1.6, (-.1,-.28,2.27)); render('ostrel-macro', False)
    if want('ostrel-grain'):
        reset(); build(COL['rust'], roll=math.radians(8)); backdrop('#c9683f', 5); studio((0,0,1.2), .8)
        camera((1.7,-3.6,1.9), (.06,0,1.35), 90, 1350, 1800, 1.8, (.05,-.39,1.35)); render('ostrel-grain', False)
    if want('ostrel-open'):
        reset(); build(COL['rust'], lid_on=False, roll=math.radians(-14)); studio((0,0,1.35)); camera((0,-12.5,6.2), (0,0,1.25), 160, 760, 1800); render('ostrel-open')
    if want('ostrel-gaskets'):
        reset(); g = mat('sil', '#e4e2da', .45, coat=.1)
        for i,(x,y) in enumerate([(-.24,0),(.24,.1)]):
            o = lathe('g', round_profile([(.19,0),(.25,0,.02),(.25,.06,.02),(.19,.06,.02),(.19,0)],5), g); o.location=(x,y,.0 if i==0 else .035); 
            if i: o.rotation_euler=(.13,-.12,0)
        studio((0,0,.1), .8); camera((0,-9,6.5), (0,0,.05), 200, 1100, 760); render('ostrel-gaskets')
    if want('ostrel-brush'):
        reset(); wire = mat('wire','#c9ccce',.25,1); br = mat('bristle','#f0eee6',.6); hnd = mat('h','#16181a',.45)
        par = bpy.data.objects.new('p', None); bpy.context.collection.objects.link(par)
        ps=[tube('w',[(0,0,.0),(0,0,2.5)],.018,wire), cyl('hd',.055,.85,(0,0,-.35),(0,0,0),hnd,.04)]
        import random; random.seed(4)
        v=[];f=[]
        for i in range(5200):
            z=1.55+.95*random.random(); a=z*70+random.choice((0,math.pi))+random.gauss(0,.25); L=.2+random.gauss(0,.006)
            c,s=math.cos(a),math.sin(a); w=.0032; n=len(v); dz=random.gauss(0,.012)
            v+=[(-s*w,c*w,z),(s*w,-c*w,z),(c*L+s*w,s*L-c*w,z+dz),(c*L-s*w,s*L+c*w,z+dz)]; f.append((n,n+1,n+2,n+3))
        ps.append(obj('br',v,f,br,smooth=False))
        for q in ps: q.parent=par
        par.rotation_euler=(0,math.radians(0),0); studio((0,0,.9)); camera((0,-13,1.6),(0,0,.87),118,360,1800); render('ostrel-brush')
