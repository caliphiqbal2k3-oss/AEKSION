import bpy,bmesh,math,sys,numpy as np
from mathutils import Vector,Matrix
a=sys.argv[1:];out=a[0];K=dict(q.split('=') for q in a[1:]);g=lambda k,d:float(K.get(k,d))
mode=K.get('mode','glass');lev=g('lev',.5);W_=int(g('w',900));H_=int(g('h',480));spp=int(g('spp',64))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items():b.inputs[q].default_value=v
    return m
gold=mat('gold',**{'Base Color':(1.0,.60,.16,1),'Metallic':1,'Roughness':g('rough',.17)})
nt=gold.node_tree;no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=2.2;no.inputs['Detail'].default_value=3;bu=nt.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.05;bu.inputs['Distance'].default_value=.25;nt.links.new(no.outputs[0],bu.inputs['Height']);nt.links.new(bu.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
liq=mat('liq',**{'Base Color':(1.0,.60,.16,1),'Metallic':1,'Roughness':.08})
SV=(.80,.84,.90,1)
if K.get('met')=='silver':liq.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=SV
silver=gold.copy();silver.name='silver';silver.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=SV
glass=mat('glass',**{'Base Color':(1,1,1,1),'Roughness':0,'IOR':1.18,'Transmission Weight':1})
L,D,H,TX,TY=1.62,.72,.80,.17,.17
def ingot(n,ins,bev,m,flip=False,seg=8):
    bm=bmesh.new();v=[]
    for z,t in((0,0),(H,1)):
        for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)):v.append(bm.verts.new((sx*(L-ins-t*TX),sy*(D-ins-t*TY),ins if z==0 else H-ins)))
    for f in((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):bm.faces.new([v[i] for i in f])
    bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=bev,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
    if flip:bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
    me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
def solid(x,y,z,r=0,m=None):
    o=ingot('bar',0,.075,m or gold);o.modifiers.new('w','WEIGHTED_NORMAL');o.location=(x,y,z);o.rotation_euler[2]=r;return o
def clear(n,al,metal):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new
    tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');mx.inputs[0].default_value=al;o=N('ShaderNodeOutputMaterial')
    if metal:
        ad=N('ShaderNodeAddShader');b=N('ShaderNodeBsdfGlossy');b.inputs[0].default_value=(.95,.97,1,1);b.inputs['Roughness'].default_value=.22;e=N('ShaderNodeEmission');e.inputs[0].default_value=(.42,.52,.66,1);e.inputs[1].default_value=g('edge',.55);t.links.new(b.outputs[0],ad.inputs[0]);t.links.new(e.outputs[0],ad.inputs[1]);src=ad
    else:
        src=N('ShaderNodeEmission');src.inputs[0].default_value=(.52,.63,.78,1);src.inputs[1].default_value=.8
    t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(src.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);return m
def shell():
    o=ingot('shell',-.004,.085,clear('face',g('veil',.07),False),seg=6);o.data.materials.append(clear('edge',g('ea',.72),True))
    big=sorted(o.data.polygons,key=lambda p:-p.area)[:6]
    for p in o.data.polygons:p.material_index=1
    for p in big:p.material_index=0
    o.visible_shadow=False;o.visible_glossy=False;o.visible_transmission=False

def lathe(pts,m,seg=96,loc=(0,0,0)):
    V=[];F=[];n=len(pts)
    for k in range(seg):
        t=2*math.pi*k/seg
        for r,z in pts:V.append((r*math.cos(t)+loc[0],r*math.sin(t)+loc[1],z+loc[2]))
    for k in range(seg):
        for i in range(n-1):q=(k+1)%seg;F.append((k*n+i,q*n+i,q*n+i+1,k*n+i+1))
    me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new('l',me);C.objects.link(o);me.materials.append(m)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(38));return o
def rod(p,q,r,m,r2=None):
    p,q=Vector(p),Vector(q);d=q-p;bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=r2 or r,depth=d.length,location=(p+q)/2);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    return o
def orb(p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=r,location=p);o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(m)

clay=mat('clay',**{'Base Color':(.55,.55,.55,1),'Roughness':.42,'Coat Weight':.35,'Coat Roughness':.2})
dk=mat('dk',**{'Base Color':(.03,.03,.03,1),'Roughness':.25,'Coat Weight':.8})
mid=mat('mid',**{'Base Color':(.26,.26,.26,1),'Roughness':.35,'Coat Weight':.4})
lt=mat('lt',**{'Base Color':(.88,.88,.88,1),'Roughness':.5})
glow=bpy.data.materials.new('glow');glow.use_nodes=True;t_=glow.node_tree;t_.nodes.clear();e_=t_.nodes.new('ShaderNodeEmission');e_.inputs[1].default_value=1.3;o_=t_.nodes.new('ShaderNodeOutputMaterial');t_.links.new(e_.outputs[0],o_.inputs[0])
rs=np.random.RandomState(5)
def box(c,sz,bev,m,rot=(0,0,0),seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=rot);o=bpy.context.object;o.scale=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=seg;q.limit_method='ANGLE';o.modifiers.new('w','WEIGHTED_NORMAL')
        for f in o.data.polygons:f.use_smooth=True
    return o
def tube(P,r,m,cyc=False,flat=1):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';sp=cu.splines.new('NURBS' if len(P)>3 else 'POLY');sp.points.add(len(P)-1)
    for p,q in zip(sp.points,P):p.co=(*q,1)
    sp.use_cyclic_u=cyc;sp.use_endpoint_u=True;sp.order_u=4;cu.bevel_depth=r;cu.bevel_resolution=6;cu.resolution_u=12;o=bpy.data.objects.new('c',cu);C.objects.link(o);cu.materials.append(m);return o
def ring(c,R,r,m,ax='Y',seg=128):
    bpy.ops.mesh.primitive_torus_add(location=c,major_radius=R,minor_radius=r,major_segments=seg,minor_segments=16,rotation=(math.pi/2,0,0) if ax=='Y' else (0,0,0));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(m);return o
def grid(P,m,sub=2,mirror=False):
    # P: rows of points -> smooth surface
    n=len(P[0]);V=[p for r in P for p in r];F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(P)-1) for i in range(n-1)]
    me=bpy.data.meshes.new('g');me.from_pydata(V,[],F);me.update();bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('g',me);C.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    if mirror:q=o.modifiers.new('m','MIRROR');q.merge_threshold=.01
    if sub:q=o.modifiers.new('s','SUBSURF');q.render_levels=q.levels=sub
    return o
wh=K.get('what')
def smo(P,n=8):
    # a soft curve through the points
    P=[P[0]]+list(P)+[P[-1]];o=[]
    for i in range(1,len(P)-2):
        for k in range(n):
            t=k/n;a,b,c,d=(np.array(P[i+j]) for j in(-1,0,1,2));o.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return [(max(0,x),z) for x,z in o]+[P[-2]]
if wh=='wheel':
    c=(0,0,2.25);R=1.75
    for y in(-.16,.16):
        ring((0,y,c[2]),R,.040,clay);ring((0,y,c[2]),R*.80,.022,mid);ring((0,y,c[2]),R*.36,.022,mid)
        for k in range(20):
            a_=2*math.pi*k/20;rod((.10*math.cos(a_),y,c[2]+.10*math.sin(a_)),(R*math.cos(a_),y,c[2]+R*math.sin(a_)),.013,lt)
        for sx in(-1,1):rod((0,y*2.2,c[2]),(sx*1.0,y*3.4,0),.055,clay)
    for k in range(20):
        a_=2*math.pi*k/20;x,z=R*math.cos(a_),c[2]+R*math.sin(a_);rod((x,-.17,z),(x,.17,z),.02,mid);box((x,0,z-.17),(.21,.24,.22),.05,gold if k%2 else clay);box((x,-.122,z-.14),(.15,.01,.09),.004,glow)
    d=lathe([(0,-.3),(.22,-.3),(.26,-.2),(.26,.2),(.22,.3),(0,.3)],gold,48);d.rotation_euler=(math.pi/2,0,0);d.location=c
    # tents
    for x,y,r_,h_ in((1.72,-.7,.62,1.0),(-1.85,-.5,.5,.8)):
        lathe([(0,h_+.62),(.05,h_+.5),(r_*.45,h_+.22),(r_*1.08,h_),(r_*1.08,h_-.09),(0,h_-.09)],clay,12,(x,y,0));lathe([(0,h_-.05),(r_*.94,h_-.05),(r_*.94,0),(0,0)],mid,12,(x,y,0));orb((x,y,h_+.66),.05,gold)
    box((0,0,-.03),(4.8,1.6,.06),.02,mid)
elif wh in('gift','eid'):
    def gift(x,y,s,rz,hh=1.0):
        em=[];n0=set(bpy.data.objects);box((0,0,hh/2),(1.35,1.35,hh),.03,clay);box((0,0,hh+.13),(1.47,1.47,.27),.035,clay)
        for a_ in(0,1):
            box((0,0,hh/2),(1.36,.26,hh+.012) if a_ else (.26,1.36,hh+.012),.004,gold);box((0,0,hh+.13),(1.485,.27,.285) if a_ else (.27,1.485,.285),.006,gold)
        z=hh+.27
        for sx in(-1,1):
            for sy,b_ in((-1,.0),(1,.0)):
                P=[];n=22
                for i in range(n+1):
                    u=i/n*2*math.pi;r_=.52*math.sin(u/2)**.8;P.append(u)
            W_=.17
            rows=[]
            for i in range(25):
                u=i/24*2*math.pi;xx=sx*(.37-.37*math.cos(u));zz=z+.05+.30*math.sin(u)*(1 if True else 1)+.16*(1-math.cos(u))/2;tw=.09+.10*(1-math.cos(u))/2
                rows.append([(xx,-tw,zz),(xx,0,zz+.012),(xx,tw,zz)])
            o=grid(rows,gold,1);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.02
            rows=[]
            for i in range(12):
                u=i/11;rows.append([(sx*(.05+.62*u),-.10-.34*u-.09,z+.06+.10*math.sin(u*3.1)-.02*u),(sx*(.05+.62*u)+.02,-.10-.34*u+.09,z+.07+.10*math.sin(u*3.1))])
            o=grid(rows,gold,1);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.02
        orb((0,-.02,z+.10),.125,gold)
        bpy.context.view_layer.update();M=Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Scale(s,4)
        for o in list(bpy.data.objects):
            if o not in n0:o.matrix_world=M@o.matrix_world
    gift(.75,0,1.0,28)
    if wh=='gift':gift(-.75,.5,.72,-20,.8)
    else:
        def dome(x,y,s,m):
            lathe(smo([(0,2.0*s),(.02*s,1.76*s),(.10*s,1.60*s),(.42*s,1.36*s),(.60*s,1.05*s),(.56*s,.82*s),(.50*s,.72*s)])+[(.62*s,.70*s),(.62*s,0),(0,0)],m,64,(x,y,0))
        def mina(x,y,h_,r_,m):lathe([(0,h_+.55),(.02,h_+.36),(r_*.9,h_+.12),(r_*1.0,h_),(r_*1.7,h_-.03),(r_*1.7,h_-.12),(r_,h_-.16),(r_,h_*.6),(r_*1.5,h_*.58),(r_*1.5,h_*.54),(r_*1.05,h_*.5),(r_*1.15,0),(0,0)],m,32,(x,y,0))
        for x,s in((-1.35,1.12),(-2.25,.62),(-.42,.62)):dome(x,3.2,s,mid)
        for x,h_ in((-2.9,2.2),(.10,2.2),(1.85,2.9)):mina(x,3.4,h_,.10,mid)
        # crescent
        n=64;P=[]
        for i in range(n+1):a_=math.radians(50+260*i/n);P.append((math.cos(a_),math.sin(a_)))
        Q=[(.30+.80*math.cos(math.radians(a_)),.0+.80*math.sin(math.radians(a_))) for a_ in np.linspace(300,60,n+1)]
        V=[(x*.36+.0,3.0,z*.36+3.15) for x,z in P+Q];me=bpy.data.meshes.new('cr');me.from_pydata(V,[],[tuple(range(len(V)))]);o=bpy.data.objects.new('cr',me);C.objects.link(o);me.materials.append(gold);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.06;o.rotation_euler=(0,math.radians(-0),0)
elif wh=='car':
    # half body: stations from nose to tail; each: y, then (x,z) points from the sill up over the shoulder to the middle
    ST=[(-2.33,[(.0,.58),(.1,.58),(.18,.585),(.2,.60),(.18,.615),(.1,.62),(.0,.62)]),(-2.32,[(.0,.46),(.34,.46),(.52,.50),(.56,.60),(.50,.69),(.32,.735),(.0,.745)]),
        (-2.28,[(.0,.38),(.50,.38),(.72,.46),(.76,.62),(.70,.74),(.45,.80),(.0,.82)]),
        (-2.20,[(.0,.24),(.66,.25),(.86,.36),(.91,.60),(.84,.80),(.50,.88),(.0,.90)]),
        (-1.90,[(.0,.20),(.78,.21),(.94,.34),(.98,.62),(.90,.86),(.52,.96),(.0,.98)]),
        (-1.20,[(.0,.20),(.84,.21),(.97,.34),(1.0,.66),(.92,.94),(.54,1.06),(.0,1.09)]),
        (-.70,[(.0,.20),(.85,.21),(.97,.34),(1.0,.68),(.94,.99),(.62,1.10),(.0,1.13)]),
        (.60,[(.0,.20),(.85,.21),(.97,.34),(1.0,.70),(.95,1.01),(.70,1.10),(.0,1.12)]),
        (1.70,[(.0,.20),(.84,.21),(.96,.34),(1.0,.72),(.94,1.02),(.70,1.10),(.0,1.12)]),
        (2.25,[(.0,.30),(.70,.31),(.88,.42),(.92,.72),(.86,.96),(.55,1.02),(.0,1.03)]),(2.30,[(.0,.6),(.2,.6),(.4,.62),(.42,.7),(.4,.8),(.2,.82),(.0,.82)])]
    grid([[(x,y,z) for x,z in p] for y,p in ST],clay,3,True)
    GH=[(-.98,[(.78,1.02),(.70,1.05),(.0,1.08)]),(-.30,[(.83,1.04),(.68,1.36),(.0,1.42)]),(.10,[(.84,1.04),(.66,1.52),(.0,1.58)]),(.85,[(.84,1.05),(.65,1.54),(.0,1.60)]),(1.45,[(.82,1.05),(.62,1.36),(.0,1.42)]),(1.95,[(.76,1.05),(.62,1.08),(.0,1.10)])]
    grid([[(x,y,z) for x,z in p] for y,p in GH],dk,3,True)
    RF=[(-.02,[(.70,1.44),(.655,1.50),(.0,1.565)]),(.25,[(.72,1.46),(.67,1.55),(.0,1.615)]),(.85,[(.72,1.46),(.665,1.56),(.0,1.625)]),(1.35,[(.68,1.38),(.63,1.45),(.0,1.51)])]
    o=grid([[(x,y,z) for x,z in p] for y,p in RF],clay,3,True);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.03
    for sx in(-1,1):
        for y in(-1.42,1.42):
            w=lathe([(0,-.14),(.30,-.14),(.355,-.10),(.365,0),(.355,.10),(.30,.14),(0,.14)],dk,64);w.rotation_euler=(0,math.pi/2,0);w.location=(sx*.90,y,.36);w=lathe([(0,.0),(.24,.0),(.25,.02),(.22,.03),(0,.045)],lt,40);w.rotation_euler=(0,sx*math.pi/2,0);w.location=(sx*1.035,y,.36)
        # lamps, mirrors
        orb((0,0,0),1,glow);o=bpy.context.object;o.scale=(.20,.13,.062);o.location=(sx*.715,-2.165,.735);o.rotation_euler=(0,sx*math.radians(-10),sx*math.radians(28))
        box((sx*1.05,-.62,1.09),(.20,.10,.13),.045,clay);tube([(sx*.86,-.60,1.04),(sx*.95,-.60,1.06),(sx*1.02,-.60,1.07)],.02,dk)
        box((sx*.66,-2.225,.42),(.26,.05,.10),.03,dk)
    o=grid([[(-.40,-2.33,.63),(0,-2.352,.64),(.40,-2.33,.63)],[(-.46,-2.322,.53),(0,-2.35,.53),(.46,-2.322,.53)],[(-.36,-2.29,.42),(0,-2.32,.415),(.36,-2.29,.42)]],dk,2)
    for z in(.48,.54,.59):tube([(-.36,-2.345,z),(-.2,-2.365,z),(.2,-2.365,z),(.36,-2.345,z)],.007,lt)
    orb((0,-2.335,.715),.045,gold)
elif wh=='food':
    lathe([(0,.0),(1.45,.0),(1.62,.07),(1.66,.12),(1.60,.13),(1.35,.07),(0,.06)],lt,128);lathe([(1.60,.125),(1.66,.12),(1.67,.135),(1.62,.145)],gold,128)
    lathe(smo([(1.14,.17),(1.13,.42),(1.03,.72),(.81,1.00),(.48,1.18),(.16,1.26),(0,1.27)]),clay,128);lathe([(1.15,.09),(1.225,.10),(1.225,.165),(1.15,.18)],gold,128)
    lathe(smo([(.11,1.24),(.07,1.33),(.06,1.37),(.13,1.42),(.16,1.50),(.12,1.58),(0,1.62)]),gold,48)
    for sx,kn in((-1,0),(1,1)):
        x=sx*2.02;tube([(x,-.75,.05),(x,-.2,.05),(x,.25,.05),(x,.45,.05)],.045,gold)
        if kn:
            o=grid([[(x-.02,.40,.06),(x+.10,.42,.06)],[(x-.02,.9,.06),(x+.15,.9,.06)],[(x-.02,1.35,.06),(x+.11,1.30,.06)],[(x-.01,1.62,.06),(x+.01,1.60,.06)]],gold,2);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.03
        else:
            tube([(x-.12,.98,.05),(x-.11,.62,.05),(x,.47,.05),(x+.11,.62,.05),(x+.12,.98,.05)],.035,gold)
            for d_ in(-.12,-.04,.04,.12):rod((x+d_,.75,.05),(x+d_,1.42,.05),.026,gold)
    for k,(x,h_) in enumerate(((-.34,1.0),(.05,1.25),(.42,.95))):
        P=[(x+.10*math.sin(i*1.1+k),.1,1.85+h_*i/7) for i in range(8)];tube(P,.028,lt)
elif wh=='shop':
    def bag(x,y,w,d,h_,rz,m,hm):
        n0=set(bpy.data.objects);T=.02
        V=[(-w/2,-d/2,0),(w/2,-d/2,0),(w/2,d/2,0),(-w/2,d/2,0),(-w/2*1.03,-d/2,h_),(w/2*1.03,-d/2,h_),(w/2*1.03,d/2,h_),(-w/2*1.03,d/2,h_)]
        me=bpy.data.meshes.new('bg');me.from_pydata(V+[(-w/2*.99,-0,h_*.62),(w/2*.99,-0,h_*.62)],[],[(3,2,1,0),(0,1,5,4),(2,3,7,6),(1,2,9),(2,6,9),(6,5,9),(5,1,9),(3,0,8),(0,4,8),(4,7,8),(7,3,8)]);me.update();o=bpy.data.objects.new('bg',me);C.objects.link(o);me.materials.append(m);q=o.modifiers.new('t','SOLIDIFY');q.thickness=T
        for yy in(-d/2-.015,d/2+.015):tube([(-w*.22,yy,h_-.10),(-w*.22,yy-.01,h_+.16),(-w*.12,yy-.02,h_+.36),(w*.12,yy-.02,h_+.36),(w*.22,yy-.01,h_+.16),(w*.22,yy,h_-.10)],.026,hm)
        box((0,-d/2-.012,h_*.44),(w*.46,.012,w*.46),.004,hm,(0,math.pi/4,0));box((0,-d/2-.018,h_*.44),(w*.38,.014,w*.38),.004,m,(0,math.pi/4,0))
        bpy.context.view_layer.update();M=Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(rz),4,'Z')
        for o in list(bpy.data.objects):
            if o not in n0:o.matrix_world=M@o.matrix_world
    bag(.45,-.1,1.5,.72,1.95,18,clay,gold);bag(-1.0,.35,1.15,.6,1.4,-16,mid,gold)
elif wh=='study':
    z=0
    for i,(w,d,h_,rz,m) in enumerate(((2.5,1.75,.36,6,clay),(2.3,1.65,.30,-7,mid),(2.05,1.5,.34,10,clay))):
        n0=set(bpy.data.objects);box((.04,0,h_/2),(w-.10,d-.10,h_-.09),.01,lt)
        for zz in(.022,h_-.022):box((0,0,zz),(w,d,.045),.015,m)
        box((-w/2+.02,0,h_/2),(.06,d,h_),.025,m);box((-w/2+.0,0,h_/2),(.075,.10,h_+.004),.01,gold);box((0,-d/2+.02,h_-.022),(w*.5,.045,.05),.004,gold) if i==0 else None
        bpy.context.view_layer.update();M=Matrix.Translation((0,0,z))@Matrix.Rotation(math.radians(rz),4,'Z')
        for o in list(bpy.data.objects):
            if o not in n0:o.matrix_world=M@o.matrix_world
        z+=h_+.004
    lathe([(0,z),(.62,z),(.66,z+.05),(.60,z+.36),(0,z+.38)],mid,64);o=box((0,0,z+.43),(1.75,1.75,.06),.02,clay,(math.radians(4),0,math.radians(38)));orb((0,0,z+.50),.055,gold)
    tube([(0,0,z+.49),(.5,-.38,z+.475),(.86,-.66,z+.44),(.93,-.74,z+.30),(.94,-.76,z+.02)],.018,gold);lathe([(0,0),(.05,.0),(.085,-.34),(0,-.34)],gold,20,(.94,-.76,z+.05))
elif wh=='laser':
    # a hair removal handpiece: head with a window at the lower left, light falling on smooth skin with a few short hairs
    n0=set(bpy.data.objects)
    lathe(smo([(.0,0),(.40,0),(.46,.05),(.50,.22),(.47,.45),(.36,.72),(.27,1.0),(.25,1.35),(.27,1.9),(.25,2.35),(.15,2.55),(0,2.6)]),clay,96);ring((0,0,.50),.475,.028,gold,'Z');ring((0,0,1.02),.268,.022,gold,'Z')
    lathe([(0,-.06),(.34,-.06),(.38,0),(0,.02)],glow,64);box((0,-.262,1.45),(.16,.06,.34),.03,mid);orb((0,-.285,1.52),.045,gold)
    for k in range(3):box((0,-.262,1.86+k*.10),(.13,.03,.035),.01,glow)
    bpy.context.view_layer.update();M=Matrix.Translation((-.05,0,.86))@Matrix.Rotation(math.radians(40),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
    tube([(1.62,0,2.86),(1.95,.05,3.05),(2.25,.15,2.7),(2.3,.2,1.6),(2.6,.3,.9)],.055,mid)
    sk=[(x,1.55*0-.95+.42*math.cos(x*.62+.75)) for x in np.linspace(-3.0,2.7,26)]
    grid([[(x,y*.62,z-.05*y*y) for y in np.linspace(-1.3,1.3,7)] for x,z in sk],clay,2)
    for i in range(34):
        x=rs.uniform(.15,2.4);y=rs.uniform(-.75,.55);z=-.95+.42*math.cos(x*.62+.75)-.05*(y/.62)**2;tube([(x,y,z-.02),(x+.05,y,z+.10),(x+.13,y-.01,z+.19)],.011,dk)
    bm_=bpy.data.materials.new('beam');bm_.use_nodes=True;tt=bm_.node_tree;tt.nodes.clear();q1=tt.nodes.new('ShaderNodeBsdfTransparent');q2=tt.nodes.new('ShaderNodeEmission');q2.inputs[0].default_value=(1,.80,.42,1);q2.inputs[1].default_value=1.6;q3=tt.nodes.new('ShaderNodeMixShader');q3.inputs[0].default_value=.34;q4=tt.nodes.new('ShaderNodeOutputMaterial');tt.links.new(q1.outputs[0],q3.inputs[1]);tt.links.new(q2.outputs[0],q3.inputs[2]);tt.links.new(q3.outputs[0],q4.inputs[0])
    o=lathe([(.30,0),(.42,-1.42)],bm_,64);o.rotation_euler=(0,math.radians(40),0);o.location=(-.08,0,.82)
    o=lathe([(0,.0),(.40,.0),(.44,-.01)],glow,64);o.scale=(1.2,.75,1);o.rotation_euler=(0,math.radians(8),0);o.location=(-1.0,-.05,-.52)
elif wh=='home':
    box((0,0,.75),(2.3,1.7,1.5),.02,clay);box((0,0,.03),(2.7,2.1,.08),.02,mid)
    for sx in(-1,1):box((sx*.70,0,1.92),(1.80,2.06,.10),.02,mid,(0,sx*math.radians(38),0))
    me=bpy.data.meshes.new('gb');me.from_pydata([(-1.15,-.85,1.5),(1.15,-.85,1.5),(0,-.85,2.38),(-1.15,.85,1.5),(1.15,.85,1.5),(0,.85,2.38)],[],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)]);o=bpy.data.objects.new('gb',me);C.objects.link(o);me.materials.append(clay)
    box((.78,.35,2.25),(.30,.30,.9),.02,clay);box((.78,.35,2.72),(.38,.38,.09),.02,gold)
    box((0,-.87,.52),(.52,.05,1.0),.02,gold);orb((.17,-.92,.50),.035,dk);box((0,-1.02,.05),(.8,.35,.10),.02,clay)
    for x in(-.76,.76):
        box((x,-.865,.86),(.50,.04,.56),.01,lt);box((x,-.885,.86),(.43,.03,.49),.005,glow);box((x,-.905,.86),(.035,.02,.5),.002,lt);box((x,-.905,.86),(.44,.02,.035),.002,lt)
    o=lathe([(0,0),(.17,0),(.17,.03),(0,.03)],glow,40);o.rotation_euler=(math.pi/2,0,0);o.location=(0,-.86,1.88)
    for x,y,s_ in((-1.75,-.5,.9),(1.8,-.3,1.15)):lathe([(.05,0),(.05,.3*s_),(0,.3*s_)],mid,16,(x,y,0));lathe(smo([(.05,.25*s_),(.36*s_,.35*s_),(.42*s_,.7*s_),(.28*s_,1.15*s_),(0,1.45*s_)]),clay,24,(x,y,0))
elif wh=='health':
    # heart with a cross, and a stethoscope round it
    n=60;HP_=[(16*math.sin(t)**3/16*1.15,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16*1.15) for t in np.linspace(0,2*math.pi,n,endpoint=False)]
    me=bpy.data.meshes.new('ht');me.from_pydata([(x,0,z) for x,z in HP_],[],[tuple(range(n))]);o=bpy.data.objects.new('ht',me);C.objects.link(o);me.materials.append(clay);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.5;q.offset=0;q=o.modifiers.new('b','BEVEL');q.width=.17;q.segments=6;q.limit_method='ANGLE';q.angle_limit=math.radians(50)
    for p in me.polygons:p.use_smooth=True
    o.location=(0,0,1.45)
    for a_ in(0,1):box((0,-.27,1.55),(.74,.10,.24) if a_ else (.24,.092,.74),.012,gold)
    tube([(-.95,-.35,2.95),(-1.45,-.3,2.0),(-1.35,-.35,.7),(-.4,-.5,-.05),(.9,-.5,.0),(1.75,-.4,.55),(1.8,-.4,1.3)],.055,mid);d=lathe(smo([(0,.12),(.20,.12),(.27,.06),(.27,-.04),(.20,-.1),(0,-.1)]),gold,48);d.rotation_euler=(math.pi/2,0,0);d.location=(1.8,-.45,1.55)
elif wh=='phone':
    n0=set(bpy.data.objects);box((0,0,1.6),(1.5,.17,3.0),.16,clay,seg=8);box((0,-.082,1.6),(1.38,.02,2.88),.008,dk)
    for i in range(12):
        x,z=-.42+(i%3)*.42,2.45-(i//3)*.46;box((x,-.10,z),(.30,.03,.30),.013,(clay,mid,gold,clay,lt,mid,gold,clay,mid,clay,lt,clay)[i])
    box((0,-.10,.52),(1.10,.03,.36),.013,mid);box((0,-.10,2.88),(.42,.03,.09),.013,lt)
    bpy.context.view_layer.update();M=Matrix.Translation((.35,0,0))@Matrix.Rotation(math.radians(26),4,'Z')@Matrix.Rotation(math.radians(-6),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
    for sx in(-1,1):
        o=lathe(smo([(0,.12),(.13,.10),(.17,0),(.12,-.12),(.05,-.17),(0,-.18)]),lt,40);o.location=(-1.35+sx*.24,-.6,.52);tube([(-1.35+sx*.24,-.6,.45),(-1.35+sx*.25,-.6,.2),(-1.35+sx*.26,-.6,.02)],.055,lt)
elif wh=='gym':
    def dumb(x,y,z,rz,s_):
        n0=set(bpy.data.objects);rod((-.75,0,0),(.75,0,0),.075,lt)
        for sx in(-1,1):
            for r_,x0,w_,m_ in((.50,.62,.20,clay),(.40,.84,.16,mid),(.28,1.01,.13,clay)):
                o=lathe([(0,-w_/2),(r_-.04,-w_/2),(r_,-w_/2+.04),(r_,w_/2-.04),(r_-.04,w_/2),(0,w_/2)],m_,6 if r_>.45 else 48);o.rotation_euler=(0,math.pi/2,0);o.location=(sx*x0,0,0)
            o=lathe([(0,0),(.10,0),(.12,.03),(.10,.09),(0,.09)],gold,32);o.rotation_euler=(0,sx*math.pi/2,0);o.location=(sx*1.07,0,0)
        bpy.context.view_layer.update();M=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Scale(s_,4)
        for o in list(bpy.data.objects):
            if o not in n0:o.matrix_world=M@o.matrix_world
    dumb(.2,-.4,.5,24,1.15);dumb(-.35,1.0,.45,-28,1.0)
    lathe(smo([(0,0),(.27,0),(.29,.1),(.28,.7),(.29,1.1),(.22,1.3),(.13,1.38),(.13,1.45)]),clay,48,(1.75,.7,0));lathe([(.15,1.43),(.17,1.45),(.17,1.64),(.12,1.7),(0,1.7)],gold,48,(1.75,.7,0))
elif wh=='beauty':
    # scissors and a comb
    n0=set(bpy.data.objects)
    for sx in(-1,1):
        o=grid([[(sx*.03-.10,0,0),(sx*.03+.10,0,0)],[(sx*.12-.10,0,.9),(sx*.12+.09,0,.9)],[(sx*.26-.05,0,1.75),(sx*.26+.05,0,1.75)],[(sx*.33-.01,0,2.05),(sx*.33+.01,0,2.05)]],lt,2);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.05;o.location=(0,sx*.03,0)
        tube([(sx*-.02,sx*.03,.05),(-sx*.14,sx*.03,-.4),(-sx*.26,sx*.03,-.75)],.06,clay);o=ring((-sx*.44,sx*.03,-1.05),.30,.065,gold);o.scale=(.85,1.15,1)
    o=lathe([(0,-.09),(.08,-.09),(.08,.09),(0,.09)],gold,32);o.rotation_euler=(math.pi/2,0,0)
    bpy.context.view_layer.update();M=Matrix.Translation((-.55,0,1.45))@Matrix.Rotation(math.radians(-24),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
    n0=set(bpy.data.objects);box((0,0,.33),(2.5,.13,.34),.05,clay);box((-1.18,0,.02),(.14,.12,.62),.03,clay);box((1.18,0,.02),(.14,.12,.62),.03,clay)
    for i in range(26):box((-1.04+i*.0832,0,-.06),(.034,.09,.52),.008,clay)
    bpy.context.view_layer.update();M=Matrix.Translation((1.15,.2,1.4))@Matrix.Rotation(math.radians(66),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
elif wh=='party':
    for x,y,z,s_,m_ in((-1.05,.2,2.5,.62,clay),(.0,.4,2.95,.66,gold),(1.05,.1,2.45,.60,mid),(-.5,-.4,2.0,.52,mid),(.62,-.45,1.85,.52,clay)):
        o=lathe(smo([(0,-1.18),(.10,-1.12),(.55,-.72),(.92,-.05),(.86,.55),(.45,.98),(0,1.08)]),m_,64);o.scale=(s_,)*3;o.location=(x,y,z);o=lathe([(0,.0),(.09,-.10),(0,-.10)],m_,16);o.location=(x,y,z-1.13*s_)
        tube([(x,y,z-1.22*s_),(x*.7,y*.8,z*.45),(x*.25,y*.4,.35),(.0,0,.0)],.012,lt)
    box((0,0,-.12),(.55,.55,.32),.03,clay);box((0,0,-.12),(.12,.56,.33),.004,gold);box((0,0,-.12),(.56,.12,.33),.004,gold)
    for i in range(46):
        x,z=rs.uniform(-2.1,2.1),rs.uniform(.2,3.7);box((x,rs.uniform(-1.2,-.7),z),(.085,.012,.05),0,(gold,lt,clay)[i%3],tuple(rs.uniform(0,3,3)))
elif wh=='wedding':
    o=ring((-.55,0,1.25),1.0,.13,gold);o.rotation_euler=(math.radians(82),0,math.radians(20));o=ring((.62,-.15,1.15),.92,.105,lt);o.rotation_euler=(math.radians(78),0,math.radians(-26))
    n0=set(bpy.data.objects);lathe([(0,-.42),(.34,0),(.36,.03),(.24,.16),(0,.16)],lt,10);lathe([(.10,-.36),(.20,-.20),(.17,-.20),(.08,-.36)],gold,12)
    for k in range(6):a_=k*math.pi/3;rod((.17*math.cos(a_),.17*math.sin(a_),-.25),(.33*math.cos(a_),.33*math.sin(a_),.06),.022,gold)
    bpy.context.view_layer.update();M=Matrix.Translation((.72,-.25,2.45))@Matrix.Rotation(math.radians(6),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
    for sx,yy in((-1,.7),(1,.8)):
        for k in range(9):
            x,z=sx*(1.65+.10*k),.25+.27*k;o=grid([[(-.01,0,0),(.01,0,0)],[(-.11,.02,.2),(.11,.02,.2)],[(-.09,.0,.40),(.09,.0,.40)],[(-.005,0,.55),(.005,0,.55)]],clay if k%2 else mid,2);o.location=(x-sx*.02,yy,z);o.rotation_euler=(0,sx*math.radians(-38 if k%2 else 62),0)
elif wh=='baby':
    # a pram
    n0=set(bpy.data.objects)
    rows=[]
    for i in range(13):
        a_=math.pi*i/12;rows.append([(-1.05*math.cos(a_)*c_,y,1.55-.95*math.sin(a_)*c_**.3) for y,c_ in((-.58,.86),(-.50,1),(0,1.03),(.50,1),(.58,.86))])
    o=grid(rows,clay,2);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.05
    rows=[]
    for i in range(9):
        a_=math.pi*.5*i/8+math.pi*.5;rows.append([(-1.05*math.sin(b_+0)*0+1.08*math.cos(a_)*c_*-1,y,1.55+1.05*math.sin(a_)*c_) for y,c_,b_ in((-.60,.90,0),(-.50,1,0),(0,1.05,0),(.50,1,0),(.60,.90,0))])
    o=grid(rows,mid,2);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.05
    for y in(-.52,.52):me=bpy.data.meshes.new('sd');me.from_pydata([(-1.03*math.cos(math.pi*i/24),y,1.55-.93*math.sin(math.pi*i/24)) for i in range(25)],[],[tuple(range(25))]);o=bpy.data.objects.new('sd',me);C.objects.link(o);me.materials.append(clay);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.08;q.offset=0
    tube([(-1.05,-.58,1.57),(-.3,-.62,1.58),(.4,-.62,1.58),(1.05,-.58,1.57)],.045,gold);tube([(1.05,-.3,1.5),(1.45,-.3,1.9),(1.75,-.3,2.25),(2.0,-.3,2.25)],.05,mid);rod((1.98,-.42,2.25),(1.98,.42,2.25),.065,gold)
    for y in(-.52,.52):
        tube([(-.95,y,.42),(-.4,y,.75),(.3,y,.75),(.95,y,.42)],.045,mid)
        for x in(-.95,.95):
            ring((x,y,.40),.36,.055,dk);ring((x,y,.40),.30,.022,gold)
            for k in range(8):a_=k*math.pi/4;rod((x,y,.4),(x+.3*math.cos(a_),y,.4+.3*math.sin(a_)),.012,lt)
            orb((x,y,.4),.06,gold)
elif wh=='work':
    n0=set(bpy.data.objects);box((0,0,.95),(2.6,.75,1.8),.13,clay,seg=6);box((0,-.02,1.25),(2.63,.78,.05),.012,mid)
    tube([(-.42,0,1.8),(-.42,0,2.2),(-.25,0,2.32),(.25,0,2.32),(.42,0,2.2),(.42,0,1.8)],.075,mid)
    for x in(-.75,.75):box((x,-.395,1.24),(.30,.06,.30),.03,gold);box((x,-.43,1.19),(.12,.04,.12),.015,dk)
    for sx in(-1,1):
        for z in(.12,1.78):box((sx*1.25,0,z),(.18,.80,.18),.05,gold)
    bpy.context.view_layer.update();M=Matrix.Rotation(math.radians(20),4,'Z')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
elif wh=='charity':
    # an open box, a heart and coins falling in
    for c_,z_ in(((0,-.72,.65),(2.2,.08,1.3)),((0,.72,.65),(2.2,.08,1.3)),((-1.07,0,.65),(.08,1.5,1.3)),((1.07,0,.65),(.08,1.5,1.3)),((0,0,.05),(2.2,1.5,.08))):box(c_,z_,.02,clay)
    for y,r_ in((-.98,52),(.98,-52)):box((0,y,1.42),(2.2,.62,.05),.015,mid,(math.radians(r_),0,0))
    n=50;HP_=[(16*math.sin(t)**3/16*.42,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16*.42) for t in np.linspace(0,2*math.pi,n,endpoint=False)]
    me=bpy.data.meshes.new('ht');me.from_pydata([(x,0,z) for x,z in HP_],[],[tuple(range(n))]);o=bpy.data.objects.new('ht',me);C.objects.link(o);me.materials.append(gold);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.10;q.offset=0;o.location=(0,-.80,.62)
    for x,y,z,rx,ry in((-.5,0,1.95,60,20),(.35,-.1,2.35,75,-25),(-.1,.1,3.0,50,35),(.6,.2,1.7,20,10),(-.15,-.2,1.5,15,-12)):
        o=lathe([(0,0),(.27,0),(.30,.02),(.30,.08),(.27,.10),(.23,.10),(.22,.085),(0,.085)],gold,64);o.rotation_euler=(math.radians(rx),math.radians(ry),0);o.location=(x,y,z)
elif wh=='hills':
    def peak(x,y,r_,h_,m_,sd):
        q_=np.random.RandomState(sd);N_=44;K_=13;V=[];F=[];ph=q_.uniform(0,6,4)
        for j in range(K_):
            u=j/(K_-1);
            for i in range(N_):
                a_=2*math.pi*i/N_;rr=r_*(1-u)**1.12*(1+.20*math.sin(3*a_+ph[0])+.12*math.sin(7*a_+ph[1]+u*3)+.05*q_.uniform(-1,1));V.append((x+rr*math.cos(a_),y+rr*math.sin(a_),h_*u+.05*h_*(1-u)*u*q_.uniform(-1,1)))
        for j in range(K_-1):
            for i in range(N_):F.append((j*N_+i,j*N_+(i+1)%N_,(j+1)*N_+(i+1)%N_,(j+1)*N_+i))
        me=bpy.data.meshes.new('pk');me.from_pydata(V,[],F);me.materials.append(m_);me.materials.append(lt)
        for p in me.polygons:
            zc=p.center.z/h_;p.material_index=1 if zc>.62+.07*math.sin(p.center.x*9) else 0
        o=bpy.data.objects.new('pk',me);C.objects.link(o)
    peak(-1.2,1.6,1.7,2.6,mid,1);peak(.9,1.2,2.0,3.5,clay,2);peak(2.5,2.2,1.5,2.2,mid,3);peak(-.2,0,1.3,1.5,clay,4)
    for x,y,s_ in((-1.7,-.6,.8),(-1.3,-.9,1.0),(1.5,-.8,1.05),(1.95,-.6,.8),(1.1,-1.1,.75),(-.85,-1.2,.7)):
        rod((x,y,0),(x,y,.3*s_),.05,dk)
        for k in range(3):lathe([(.0,(.2+.28*k)*s_),((.40-.09*k)*s_,(.2+.28*k)*s_),(0,(.75+.28*k)*s_)],mid,14,(x,y,0))
    orb((-.75,3.4,3.35),.36,gold)
elif wh=='beach':
    box((0,0,-.05),(5.0,2.6,.12),.05,lt)
    P=[(-.9,0,0),(-.85,0,.9),(-.6,0,1.8),(-.15,0,2.6)];tube(P,.085,mid)
    for k in range(9):
        a_=2*math.pi*k/9+.2;rows=[]
        for i in range(9):
            u=i/8;L_=1.35*u;z=2.62+.42*math.sin(u*2.2)-1.05*u*u;w_=.20*math.sin(math.pi*min(1,u*.93+.07))**.7;dx,dy=math.cos(a_),math.sin(a_);rows.append([(-.15+L_*dx-w_*dy,L_*dy+w_*dx,z-.05),(-.15+L_*dx,L_*dy,z+.05),(-.15+L_*dx+w_*dy,L_*dy-w_*dx,z-.05)])
        grid(rows,clay if k%2 else mid,1)
    for d_ in((-.05,-.12),(.03,.1),(-.27,-.05)):orb((-.15+d_[0],d_[1],2.5),.10,gold)
    n0=set(bpy.data.objects);rod((0,0,0),(0,0,1.75),.04,lt)
    for k in range(10):
        a0,a1=2*math.pi*k/10,2*math.pi*(k+1)/10;R_=1.05;rows=[[(R_*math.sin(b_)*math.cos(a_),R_*math.sin(b_)*math.sin(a_),1.05+.75*math.cos(b_)) for a_ in(a0,(a0+a1)/2,a1)] for b_ in np.linspace(0.02,1.45,7)];grid(rows,gold if k%2 else lt,0)
    orb((0,0,1.84),.06,gold);bpy.context.view_layer.update();M=Matrix.Translation((1.35,.1,0))@Matrix.Rotation(math.radians(12),4,'Y')
    for o in list(bpy.data.objects):
        if o not in n0:o.matrix_world=M@o.matrix_world
    box((1.0,-.65,.12),(1.3,.5,.06),.02,clay,(0,0,.15));o=orb((-1.6,-.7,.28),.28,clay)
elif wh=='wing':
    # an airliner wing seen from a window seat, with clouds below
    A_=(-1.9,-.2,.35);rows=[]
    for i in range(9):
        u=i/8;x=-2.3+4.7*u;y=1.0*u*2.2-.2;ch=1.55*(1-u)+.42*u;zz=.12+1.05*u**1.5;th_=.17*(1-u)+.035*u
        rows.append([(x+ch*.75,y-ch*.55,zz-.01),(x+ch*.35,y-ch*.25,zz+th_*.9),(x-ch*.10,y+ch*.08,zz+th_),(x-ch*.34,y+ch*.26,zz+.02),(x-ch*.10,y+ch*.08,zz-th_*.5),(x+ch*.35,y-ch*.25,zz-th_*.4),(x+ch*.75,y-ch*.55,zz-.01)])
    grid(rows,lt,2)
    e_0=rows[-1];top_=[(p[0]+.20,p[1]+.16,p[2]+.62) for p in e_0];m1=[(p[0]+.06,p[1]+.05,p[2]+.10) for p in e_0];ce=(e_0[2][0]+.30,e_0[2][1],0);top_=[((p[0]-ce[0])*.45+ce[0]+.10,(p[1]-ce[1])*.45+ce[1],p[2]) for p in top_];grid([e_0,m1,top_],gold,2)
    for u in(.28,.52,.74):
        i=u*8;x=-2.3+4.7*u;y=2.2*u-.2;ch=1.55*(1-u)+.42*u;zz=.12+1.05*u**1.5;tube([(x+ch*.2,y-ch*.15,zz-.07),(x+ch*.55,y-ch*.40,zz-.10),(x+ch*.80,y-ch*.58,zz-.05),(x+ch*.92,y-ch*.67,zz)],.05*(1-u*.5),clay)
    for a0,b0 in((.04,.40),(.46,.86)):
        P=[]
        for u in np.linspace(a0,b0,6):x=-2.3+4.7*u;y=2.2*u-.2;ch=1.55*(1-u)+.42*u;zz=.12+1.05*u**1.5+.11*(1-u);P.append((x+ch*.47,y-ch*.34,zz+.01))
        tube(P,.008,dk)
elif wh=='cloud':
    m=mat('cl',**{'Base Color':(.95,.95,.95,1),'Roughness':1,'Subsurface Weight':.6,'Subsurface Radius':(.4,.4,.4)})
    mb=bpy.data.metaballs.new('mb');o=bpy.data.objects.new('mb',mb);C.objects.link(o);mb.resolution=.09;mb.render_resolution=.07;mb.materials.append(m)
    for k in range(150):
        x=rs.uniform(-4.2,4.2);h_=.35+.75*abs(math.sin(x*1.15+.8))*(.6+.4*math.sin(x*2.7));el=mb.elements.new();u=rs.rand();el.co=(x,rs.uniform(-.5,.5),h_*u);el.radius=rs.uniform(.30,.62)*(1.15-.55*u)
    tx=bpy.data.textures.new('n','CLOUDS');tx.noise_scale=.34;tx.noise_depth=3;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object;q=o.modifiers.new('s','SUBSURF');q.render_levels=q.levels=1;q=o.modifiers.new('d','DISPLACE');q.texture=tx;q.strength=.42;q.mid_level=.5
    for p in o.data.polygons:p.use_smooth=True
for loc,en,sz in(((-4,-5,6),g('l1',210),3),((5,-3,3),g('l2',35),3),((1.5,5,5),g('l3',230),2)):
    Ld=bpy.data.lights.new('a','AREA');Ld.size=sz;Ld.energy=en;lo=bpy.data.objects.new('a',Ld);C.objects.link(lo);lo.location=loc;lo.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def panel(loc,w,h,rad,col,tgt=(0,0,.4)):
    m=bpy.data.materials.new('p');m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=rad;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.scale=(w,h,1);p.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();p.data.materials.append(m);p.visible_camera=False;p.visible_shadow=False
def tilt(o,d):o.rotation_euler.rotate_axis('Z',math.radians(d))
def strip(x,y,z,w,h,rad,ang,col=(1,.94,.84)):
    panel((x,y,z),w,h,rad,col,(x,0,z));tilt(bpy.context.object,ang)
fz=g('fz',1.0)
strip(-1.5,-5,fz,.9,7,g('s1',2.0),-24);strip(-.35,-5,fz,.18,7,g('s1',2.0)*.8,-24);strip(2.3,-5,fz,1.5,7,g('s1',2.0)*.33,-24)
if g('s2',2.2)>.1:strip(1.0,6,2.6,1.6,8,g('s2',2.2),28);strip(-1.9,6,2.6,.5,8,g('s2',2.2)*.8,28)
w_,h_=1024,512;az=((np.arange(w_)+.5)/w_-.5)*2*np.pi;el=((np.arange(h_)+.5)/h_-.5)*np.pi;AZ,EL=np.meshgrid(az,el)
dx=np.cos(EL)*np.sin(AZ);dy=np.cos(EL)*np.cos(AZ);dz=np.sin(EL);sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
E=np.zeros((h_,w_,3))
def add(L_,c):
    global E;E+=L_[...,None]*np.array(c)
add(.05+.10*sst(-.2,1,dz),(1,.9,.8))
add(g('key',2.2)*sst(1.0,.1,np.abs(AZ+2.35))*sst(-.5,.15,EL)*sst(1.45,.7,EL),(1,.95,.88))
add(g('strip',2.6)*sst(.26,.12,np.abs(AZ-2.25))*sst(-.5,-.1,EL)*sst(1.0,.6,EL),(1,.93,.84))
add(g('top',.38)*sst(.2,.95,dz*.8+dy*.5),(1,.93,.84))
add(g('front',.13)*sst(-.2,.9,-dy)*sst(-.6,.3,EL),(1,.86,.66))
im=bpy.data.images.new('env',w_,h_,float_buffer=True);px=np.ones((h_,w_,4),np.float32);px[...,:3]=E;im.pixels.foreach_set(px.ravel());im.update()
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;wt=W.node_tree;et=wt.nodes.new('ShaderNodeTexEnvironment');et.image=im;mp=wt.nodes.new('ShaderNodeMapping');tc=wt.nodes.new('ShaderNodeTexCoord');wt.links.new(tc.outputs['Generated'],mp.inputs[0]);mp.inputs['Rotation'].default_value=(0,0,-math.pi/2);wt.links.new(mp.outputs[0],et.inputs[0]);wt.links.new(et.outputs[0],wt.nodes['Background'].inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co
co.location=(g('cx',0),-14,g('cz',4.4));cam.lens=g('lens',88);cam.sensor_width=36;co.rotation_euler=(Vector((g('tx',0),0,g('tz',1.72)))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.sample_clamp_indirect=6
S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.resolution_x=W_;S.render.resolution_y=H_;S.render.filepath=out;S.view_settings.view_transform=K.get('view','Khronos PBR Neutral');S.view_settings.exposure=g('exp',.2)
bpy.ops.render.render(write_still=True)
