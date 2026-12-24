from kit import *
import random
from mathutils.bvhtree import BVHTree
W,D,H=2.75,1.55,4.05
def rr(t, w, d, r):
    """point on rounded rect at arclength fraction t; t=0 is middle of the back, going round via +x to front."""
    r=min(r,w/2-.001,d/2-.001); a=w-2*r; b=d-2*r; q=math.pi*r/2
    segs=[('l',a/2,(0,d/2),(1,0)),('c',q,(w/2-r,d/2-r),90),('l',b,(w/2,d/2-r),(0,-1)),('c',q,(w/2-r,-d/2+r),0),('l',a,(w/2-r,-d/2),(-1,0)),('c',q,(-w/2+r,-d/2+r),-90),('l',b,(-w/2,-d/2+r),(0,1)),('c',q,(-w/2+r,d/2-r),180),('l',a/2,(-w/2+r,d/2),(1,0))]
    L=sum(s[1] for s in segs); s=t%1*L
    for k,l,p,x in segs:
        if s<=l+1e-9:
            if k=='l': return p[0]+x[0]*s, p[1]+x[1]*s
            f=s/l if l else 0; an=math.radians(x-90*f); return p[0]+r*math.cos(an), p[1]+r*math.sin(an)
        s-=l
    return 0,d/2
def fabric(name,color,rough=.62):
    m=mat(name,color,rough,sheen=.25); nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Sheen Roughness'].default_value=.4
    uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='uv'; sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0],sep.inputs[0])
    outs=[]
    for ax in (0,1):
        mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=30; nt.links.new(sep.outputs[ax],mu.inputs[0])
        fr=nt.nodes.new('ShaderNodeMath'); fr.operation='FRACT'; nt.links.new(mu.outputs[0],fr.inputs[0])
        lt=nt.nodes.new('ShaderNodeMath'); lt.operation='LESS_THAN'; lt.inputs[1].default_value=.16; nt.links.new(fr.outputs[0],lt.inputs[0]); outs.append(lt)
    mx=nt.nodes.new('ShaderNodeMath'); mx.operation='MAXIMUM'; nt.links.new(outs[0].outputs[0],mx.inputs[0]); nt.links.new(outs[1].outputs[0],mx.inputs[1])
    tc=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=140; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
    ad=nt.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.7; nt.links.new(n.outputs['Fac'],ad.inputs[0]); nt.links.new(mx.outputs[0],ad.inputs[2])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.28; bp.inputs['Distance'].default_value=.006; nt.links.new(ad.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    hs=nt.nodes.new('ShaderNodeMix'); hs.data_type='RGBA'; hs.inputs[6].default_value=lin(color); c=lin(color); hs.inputs[7].default_value=tuple(min(1,x*1.1+.004) for x in c[:3])+(1,)
    nt.links.new(mx.outputs[0],hs.inputs[0]); nt.links.new(hs.outputs[2],b.inputs['Base Color'])
    return m
def sim(o, pins, pressure, frames=36, shrink=-.06, stiff=12, seed=1):
    s=bpy.context.scene; s.gravity=(0,0,-9.8)
    vg=o.vertex_groups.new(name='pin')
    for i,w in pins.items(): vg.add([i],w,'REPLACE')
    random.seed(seed)
    c=o.modifiers.new('cloth','CLOTH'); st=c.settings; st.quality=6; st.mass=.25; st.tension_stiffness=stiff; st.compression_stiffness=stiff; st.shear_stiffness=stiff*.5; st.bending_stiffness=.35
    st.vertex_group_mass='pin'; st.use_pressure=True; st.uniform_pressure_force=pressure; st.shrink_min=shrink; st.effector_weights.gravity=.05
    c.collision_settings.use_collision=False; c.collision_settings.use_self_collision=False
    c.point_cache.frame_start=1; c.point_cache.frame_end=frames
    for f in range(1,frames+1): s.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
    for p in me.polygons: p.use_smooth=True
    sb=o.modifiers.new('s','SUBSURF'); sb.levels=1; sb.render_levels=1
    return o
def web(name,pts,m,w=.2,t=.03,**k): return tube(name,pts,.03,m,flat=(w,t),**k)
def strip(name,pts,normals,w,t,m):
    """flat webbing following points with explicit surface normals"""
    v=[];f=[]; n=len(pts); P=[Vector(p) for p in pts]; N=[Vector(q).normalized() for q in normals]
    for i in range(n):
        d=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); s=d.cross(N[i]).normalized()*w/2; u=N[i]*t
        v+=[P[i]-s,P[i]+s,P[i]+s*.96+u,P[i]-s*.96+u]
    for i in range(n-1):
        for k in range(4): a=i*4+k;b=i*4+(k+1)%4; f.append((a,b,b+4,a+4))
    f+=[(3,2,1,0),((n-1)*4,(n-1)*4+1,(n-1)*4+2,(n-1)*4+3)]
    L=[0]
    for i in range(1,n): L.append(L[-1]+(P[i]-P[i-1]).length)
    o=obj(name,[tuple(x) for x in v],f,m,smooth=False,uvs=lambda vi,p:((vi%4 in(1,2))*w,L[vi//4])); return o
def buckle(loc,rot,m,s=1):
    par=bpy.data.objects.new('bk',None); bpy.context.collection.objects.link(par); par.location=loc; par.rotation_euler=rot
    for q in (box('a',(.27*s,.07,.17*s),(0,0,.1*s),m,.025),box('b',(.24*s,.06,.2*s),(0,0,-.08*s),m,.03),box('c',(.05*s,.075,.2*s),(-.125*s,0,-.02),m,.02),box('d',(.05*s,.075,.2*s),(.125*s,0,-.02),m,.02)): q.parent=par
    return par
def build(color,accent='#c8381e',seed=3):
    fab=fabric('fab',color); dark=fabric('dark','#1c1f21',.7); wb=mat('web','#17191b',.72,bump=.5,bump_scale=110); pl=mat('pl','#121415',.42); acc=mat('acc',accent,.7,bump=.3,bump_scale=200)
    alu=mat('alu','#b9bdbf',.3,1); hyp=mat('hyp','#24282a',.8,bump=.6,bump_scale=60)
    NU,NV=176,96
    def sec(z):
        t=max(0,(z-3.35)/(H-3.35)); e=t*t*(3-2*t); base=min(1,z/.35); g=.86+.14*math.sin(base*math.pi/2)
        return (W*g*(1-.02*e)*(1-.05*z/H), D*g*(1-.86*e)*(1-.12*z/H), .42*(1-e)+.07)
    v=[];f=[];uv=[]
    rings=[]
    for k in range(9): rings.append((0,(k+1)/10))
    for k in range(NV): rings.append((H*k/(NV-1),1))
    per=2*(W+D)*.9
    for z,s in rings:
        w,d,r=sec(z)
        for i in range(NU): x,y=rr(i/NU,w,d,r); v.append((x*s,y*s-.0,z+(0 if s==1 else .0))); uv.append((i/NU*per,z if s==1 else -(1-s)*.8))
    R=len(rings)
    for j in range(R-1):
        for i in range(NU): a=j*NU+i;b=j*NU+(i+1)%NU; f.append((a,b,b+NU,a+NU))
    f.append(tuple(reversed(range(NU))))
    def uvf(vi,p):
        u,vv=uv[vi]
        if vi%NU==0 and any(q%NU==NU-1 for q in p.vertices): u+=per
        return (u,vv)
    body=obj('body',v,f,fab,uvs=uvf); body.data.materials.append(dark)
    for p in body.data.polygons:
        if p.center.z<.62 : p.material_index=1
    pins={}
    corner=[]
    w,d,r=W,D,.42
    for j,(z,s) in enumerate(rings):
        for i in range(NU):
            t=i/NU; a=0
            if j<9: a=.9
            if z>H-.25: a=1
            if abs(z-2.62)<.07 and s==1: a=max(a,.55)
            if abs(z-.62)<.05 and s==1: a=max(a,.8)
            # back panel stiff
            x,y,_=v[j*NU+i]
            if y>D*.36: a=max(a,.9)
            if a: pins[j*NU+i]=a
    sim(body,pins,2.3,34,shrink=-.06,seed=seed)
    # helper: ray to surface
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ev=BVHTree.FromObject(body,dg)
    def hit(x,z,off=.0,frm=(0,-1,0),yz=None):
        o0=Vector((x,-6,z)) if yz is None else Vector((yz[0]*6,yz[1],z)); dr=Vector((0,1,0)) if yz is None else Vector((-yz[0],0,0))
        p,n,_i,_=ev.ray_cast(o0,dr)
        if p is None: return Vector((x,-D/2,z)),Vector((0,-1,0))
        if n.dot(dr)>0: n=-n
        return p+n*off,n
    # top roll: spiral of fabric with stiff collar
    vv=[];ff=[];N=150;M=40; turns=2.6
    for i in range(N):
        a=i/(N-1)*turns*2*math.pi; r=.075+.105*a/(turns*2*math.pi)
        for j in range(M+1):
            x=(j/M-.5)*W*1.0; wob=.012*math.sin(j*.9+a*.7)+.008*math.sin(j*2.3+1)
            vv.append((x,(r+wob)*math.cos(a)-.02,(r+wob)*math.sin(a)*.92+H+.07+.03*math.cos(x*1.1)))
    for i in range(N-1):
        for j in range(M): k=i*(M+1)+j; ff.append((k,k+1,k+M+2,k+M+1))
    roll=obj('roll',vv,ff,fab,uvs=lambda vi,p:((vi%(M+1))/M*W,(vi//(M+1))*.02)); so=roll.modifiers.new('so','SOLIDIFY'); so.thickness=.014
    # roll end buckles and side straps down the flanks
    for sx in(-1,1):
        x=sx*W*.5
        web('rs',[(x*.93,0,H+.12),(x+sx*.05,-.02,H+.16),(x+sx*.13,-.03,H-.05),(x+sx*.12,-.05,H-.3)],wb,.24,.03)
        buckle((x+sx*.13,-.05,H-.42),(0,0,math.pi/2*sx),pl,.95)
        pts=[];nn=[]
        for k in range(15):
            z=H-.55-k*(1.45/14); p,n=hit(0,z,.012,yz=(sx,-.05)); 
            if k<4: p=p.lerp(Vector((x+sx*.12,-.05,z)),1-k/4)
            pts.append(p);nn.append((sx,0,.05))
        strip('sd',pts,nn,.2,.025,wb)
        # side pocket: stretch panel hugging lower flank
        pv=[];pf=[];A=22;B=18
        for b in range(B+1):
            for a in range(A+1):
                y=-D*.5+.3+(D*.72)*a/A; top=1.55-.5*(1-a/A)*1.0; z=.16+(top-.16)*b/B
                p,n=hit(0,z,.0,yz=(sx,max(-D*.46,min(D*.44,y)))); puff=.03+.13*math.sin(math.pi*a/A)*math.sin(math.pi*min(1,b/B*.8+.1))
                pv.append((p.x+sx*puff,p.y,z))
        for b in range(B):
            for a in range(A): k=b*(A+1)+a; pf.append((k,k+1,k+A+2,k+A+1))
        sp=obj('spk',pv,pf,dark,uvs=lambda vi,p:((vi%(A+1))*.07,(vi//(A+1))*.075)); sp.modifiers.new('so','SOLIDIFY').thickness=.02
        tube('sb',[pv[B*(A+1)+a] for a in range(0,A+1,3)],.022,acc)
    # front stash pocket, inflated separately
    GW,GH=40,52; pw,pz0,pz1=1.86,.5,2.35
    pv=[];pf=[];pp={}
    for b in range(GH+1):
        for a in range(GW+1):
            u=a/GW*2-1; q=b/GH; z=pz0+(pz1-pz0)*q; ww=pw/2*(1-.06*q); x=u*ww
            # rounded lower corners
            if q<.18: x*=1-.12*(1-q/.18)**2
            p,n=hit(x,z,.02); e=min(1,(1-abs(u))*6)*min(1,q*7); pv.append((x,p.y-.05*e,z)); 
            if abs(u)>.97 or b<=1: pp[b*(GW+1)+a]=1
            elif b>=GH-1: pp[b*(GW+1)+a]=.55
    for b in range(GH):
        for a in range(GW): k=b*(GW+1)+a; pf.append((k,k+1,k+GW+2,k+GW+1))
    pk=obj('pocket',pv,pf,fab,uvs=lambda vi,p:((vi%(GW+1))*pw/GW,(vi//(GW+1))*(pz1-pz0)/GH)); sim(pk,pp,2.0,30,shrink=-.07,seed=seed+4); pk.modifiers.new('so','SOLIDIFY').thickness=.02
    pe=pk.data.vertices; idx=lambda a,b:b*(GW+1)+a
    tube('pbind',[pe[idx(a,GH)].co+Vector((0,-.01,0)) for a in range(0,GW+1,4)],.032,wb)
    side=[pe[idx(0,b)].co for b in range(GH,-1,-6)]+[pe[idx(a,0)].co for a in range(4,GW-3,6)]+[pe[idx(GW,b)].co for b in range(4,GH+1,6)]
    tube('ppipe',[s+Vector((0,-.012,0)) for s in side],.022,wb)
    # label
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); pev=BVHTree.FromObject(pk,dg)
    p,n,_i,_=pev.ray_cast(Vector((-.52,-6,1.98)),Vector((0,1,0)))
    lm=mat('label','#e6e3da',.7,bump=.2,bump_scale=200); lp=os.path.join(OUT,'_karsk.png'); from PIL import Image,ImageDraw,ImageFont
    im=Image.new('RGB',(900,300),(228,225,216)); d=ImageDraw.Draw(im); ft=ImageFont.truetype(os.environ['LOGOFONT2'],210); d.text((450,140),'KARSK',(20,22,24),font=ft,anchor='mm'); d.rectangle((10,10,889,289),outline=(120,118,112),width=5); im.save(lp)
    nt=lm.node_tree; ti=nt.nodes.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(lp); nt.links.new(ti.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    lw,lh=.66,.22; lv=[];lf=[]
    for b in range(5):
        for a in range(13):
            x=p.x-lw/2+lw*a/12; z=p.z-lh/2+lh*b/4; q,_a,_b,_c=pev.ray_cast(Vector((x,-6,z)),Vector((0,1,0))); lv.append((x,(q.y if q else p.y)-.014,z))
    for b in range(4):
        for a in range(12): k=b*13+a; lf.append((k,k+1,k+14,k+13))
    obj('label',lv,lf,lm,uvs=lambda vi,p:((vi%13)/12,(vi//13)/4)).modifiers.new('so','SOLIDIFY').thickness=.008
    # front webbing: centre daisy chain above pocket, compression strap across, bungee
    for xx in (-.62,.62):
        pts=[];nn=[]
        for k in range(28):
            z=2.3+k*(1.52/27); q,n=hit(xx,z,.012); pts.append(q); nn.append(n)
        strip('daisy',pts,nn,.17,.022,wb)
        for z in (2.62,2.9,3.18,3.46): 
            q,n=hit(xx,z,.035); o=box('tack',(.18,.02,.035),q,wb,.006)
    zz=[2.62,2.9,3.18,3.46]; path=[]
    for i,z in enumerate(zz):
        s=1 if i%2==0 else -1
        a,_=hit(.62*s,z,.075); path.append(a)
        if i<len(zz)-1:
            m1,_=hit(0,(z+zz[i+1])/2,.07); path.append(m1)
    tube('bungee',path,.024,acc)
    path=[]
    for i,z in enumerate(zz):
        s=-1 if i%2==0 else 1
        a,_=hit(.62*s,z,.075); path.append(a)
        if i<len(zz)-1:
            m1,_=hit(0,(z+zz[i+1])/2,.1); path.append(m1)
    tube('bungee2',path,.024,acc)
    # shoulder straps and haul loop at the back
    for sx in(-1,1):
        web('sh',[(sx*.45,D*.5,3.75),(sx*.72,D*.5+.42,3.5),(sx*.95,D*.5+.6,2.7),(sx*1.12,D*.5+.42,1.7),(sx*1.25,D*.5+.1,.7)],dark,.42,.12)
    web('haul',[(-.28,D*.36,3.75),(-.24,D*.4,4.3),(0,D*.42,4.5),(.24,D*.4,4.3),(.28,D*.36,3.75)],wb,.16,.04)
COL={'ochre':'#b9760f','moss':'#45502f','ink':'#26313b'}
if __name__=='__main__':
    cam=dict(loc=(-6.6,-14.2,4.3),target=(0,0,2.12),lens=112,w=1250,h=1700)
    for n,c in COL.items():
        if want('karsk-'+n): reset(); build(c); studio((0,0,2.1),.95,1.3); camera(**cam); render('karsk-'+n)
    if want('karsk-front'): reset(); build(COL['ochre']); studio((0,0,2.1),.95,1.3); camera((0,-15.8,3.4),(0,0,2.14),112,1050,1700); render('karsk-front')
    if want('karsk-macro'): reset(); build(COL['ochre']); backdrop('#b9b8b1',6); studio((0,0,2.4),.9); camera((-3.4,-6.2,3.9),(-.25,-.7,2.55),88,1350,1800,2.4,(-.3,-.95,2.5)); render('karsk-macro',False)
    if want('karsk-roll'): reset(); build(COL['ochre']); backdrop('#b9b8b1',6); studio((0,0,3.8),.9); camera((-4.6,-5.2,5.4),(-.75,0,3.95),95,1350,1800,2.4,(-1.1,-.1,4.0)); render('karsk-roll',False)
