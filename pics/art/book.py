import bpy,bmesh,math,sys
from mathutils import Vector
a=sys.argv[1:];out=a[0];K=dict(q.split('=') for q in a[1:]);g=lambda k,d:float(K.get(k,d))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items():b.inputs[q].default_value=v
    return m
COL={'wine':(.085,.006,.012,1),'navy':(.006,.016,.055,1),'green':(.008,.075,.045,1),'tan':(.25,.10,.03,1)}[K.get('col','wine')]
lea=mat('lea',**{'Base Color':COL,'Roughness':.42,'Specular IOR Level':.55});nt=lea.node_tree;N=nt.nodes.new;L=nt.links.new;B=nt.nodes['Principled BSDF']
tc=N('ShaderNodeTexCoord');vo=N('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=g('grain',62);L(tc.outputs['Object'],vo.inputs['Vector']);no=N('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5;no.inputs['Detail'].default_value=6;L(tc.outputs['Object'],no.inputs['Vector'])
bu=N('ShaderNodeBump');bu.inputs['Strength'].default_value=.22;bu.inputs['Distance'].default_value=.012;L(vo.outputs['Distance'],bu.inputs['Height']);L(bu.outputs[0],B.inputs['Normal'])
mx=N('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=tuple(c*.55 for c in COL[:3])+(1,);mx.inputs[7].default_value=tuple(min(1,c*1.5) for c in COL[:3])+(1,);L(no.outputs[0],mx.inputs[0]);L(mx.outputs[2],B.inputs['Base Color'])
gold=mat('gold',**{'Base Color':(1,.62,.19,1),'Metallic':1,'Roughness':.24})
pap=mat('pap',**{'Base Color':(.86,.77,.60,1),'Roughness':.85});nt=pap.node_tree;w=nt.nodes.new('ShaderNodeTexWave');w.bands_direction=K.get('band','X');w.inputs['Scale'].default_value=14;w.inputs['Distortion'].default_value=.6;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],w.inputs['Vector']);b2=nt.nodes.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.35;b2.inputs['Distance'].default_value=.01;nt.links.new(w.outputs[0],b2.inputs['Height']);nt.links.new(b2.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
def obj(n,bm,m,bev=0,sm=True):
    me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=4;q.limit_method='ANGLE'
    if sm:
        for p in me.polygons:p.use_smooth=True
        o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def prism(pts,z0,z1,m,bev=0):
    bm=bmesh.new();lo=[bm.verts.new((x,y,z0)) for x,y in pts];hi=[bm.verts.new((x,y,z1)) for x,y in pts];n=len(pts)
    bm.faces.new(lo[::-1]);bm.faces.new(hi)
    for i in range(n):bm.faces.new((lo[i],lo[(i+1)%n],hi[(i+1)%n],hi[i]))
    return obj('p',bm,m,bev)
def box(x0,x1,y0,y1,z0,z1,m,bev=0):return prism([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,m,bev)
def tube(pts,r,m,cyc=False):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts):p.co=(*q,1)
    sp.use_cyclic_u=cyc;cu.bevel_depth=r;cu.bevel_resolution=4;o=bpy.data.objects.new('c',cu);C.objects.link(o);cu.materials.append(m);return o
def sun(loc,e,size,col=(1,1,1),tgt=(0,0,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new('l',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.type='ORTHO'
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.75,1);W.node_tree.nodes['Background'].inputs[1].default_value=.45
if K.get('mode','spine')=='spine':
    T,H,D=g('t',.74),2.3,.62;R=T*.5;bul=.17
    ay=lambda x,e=0:-math.sqrt(max(0,1-(x/(R+e*.6))**2))*(bul+e)
    arc=lambda e,n=40:[(x,ay(x,e)) for x in [-(R+e*.6)*math.cos(math.pi*i/n) for i in range(n+1)]]
    prism(arc(0)+[(R,.02),(R,D),(R-.06,D),(R-.06,.05),(-R+.06,.05),(-R+.06,D),(-R,D),(-R,.02)],0,H,lea,.018)
    box(-R+.06,R-.06,.02,D-.07,.05,H-.02,pap)
    for z in (.40,.86,1.50,1.94):
        prism(arc(.035)+[(R,.03),(-R,.03)],z-.045,z+.045,lea,.03)
        for dz in(-.085,.085):tube([(x,y,z+dz) for x,y in arc(.004)],.008,gold)
    for z in(.10,.15,H-.10,H-.15):tube([(x,y,z) for x,y in arc(.004)],.007 if z in(.15,H-.15) else .012,gold)
    fo=bpy.data.fonts.load('/home/claude/art/pf.ttf')
    def text(s,z,size,ex=.006):
        cu=bpy.data.curves.new('t','FONT');cu.body=s;cu.font=fo;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.resolution_u=8;o=bpy.data.objects.new('t',cu);C.objects.link(o);bpy.context.view_layer.update()
        me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.03],cuts=4);bmesh.ops.triangulate(bm,faces=bm.faces)
        r=bmesh.ops.extrude_face_region(bm,geom=bm.faces[:]);ext=set(v for v in r['geom'] if isinstance(v,bmesh.types.BMVert))
        for v in bm.verts:
            x,y=v.co.x,v.co.y;v.co=(x,ay(x)-(ex if v in ext else -.01),z+y)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces);obj('t',bm,gold,sm=False)
    text(K['y'],1.18,.255);text('AEKSION',1.72,.088)
    for z in(.63,2.05 if False else .63):
        for s in(.11,.06):tube([(0,ay(0)-.004,z+s),(s,ay(s)-.004,z),(0,ay(0)-.004,z-s),(-s,ay(s)-.004,z)],.007,gold,True)
    co.location=(0,-8,2.45);tg=(0,0,1.13);cam.ortho_scale=2.5;S.render.resolution_x,S.render.resolution_y=420,1000
    cam.sensor_fit='VERTICAL'
    sun((-3.5,-4,4.5),330,2.2,(1,.93,.82));sun((4,-3,2),110,1.5,(.75,.85,1));sun((0,-5,7),120,4);sun((.3,-7,.9),150,1.2,(1,.9,.7))
elif K['mode']=='cover':
    PW,PH=2.0,2.75
    box(0,PW,0,PH,-.34,-.27,lea,.03);box(.05,PW-.06,.06,PH-.06,-.27,-.02,pap);box(0,PW,0,PH,-.02,.06,lea,.035);box(-.09,.16,0,PH,-.30,.05,lea,.10)
    Z=.062;cx,cy=PW/2+.07,PH/2+.02
    def rect(x0,y0,x1,y1,r,w=.008):
        p=[]
        for ax,ay,a0 in((x1,y1,180),(x0,y1,270),(x0,y0,0),(x1,y0,90)):
            q=[(ax+r*math.cos(math.radians(a0+(90*(k/10)))),ay+r*math.sin(math.radians(a0+90*(k/10))),Z) for k in range(11)];p+=q[::-1]
        tube(p,w,gold,True)
    rect(.27,.11,PW-.10,PH-.11,.11,.013);rect(.31,.15,PW-.14,PH-.15,.11,.005)
    def star(r,n,k,w,rot=0,x=cx,y=cy):
        P=[(x+r*math.cos(2*math.pi*i/n+rot),y+r*math.sin(2*math.pi*i/n+rot),Z) for i in range(n)]
        for s in range(math.gcd(n,k)):
            q=[];j=s
            while True:
                q.append(P[j]);j=(j+k)%n
                if j==s:break
            tube(q,w,gold,True)
    def ring(r,w,x=cx,y=cy):tube([(x+r*math.cos(t/48*math.pi),y+r*math.sin(t/48*math.pi),Z) for t in range(96)],w,gold,True)
    ring(.56,.013);ring(.525,.005);star(.525,16,5,.006);star(.525,16,6,.005);ring(.20,.007);star(.20,8,3,.005)
    for sx in(-1,1):
        for sy in(-1,1):
            X,Y=cx+sx*.55,PH/2+sy*1.0;ring(.10,.006,X,Y);star(.10,8,3,.005,math.pi/8,X,Y)
    fo=bpy.data.fonts.load('/home/claude/art/pf.ttf')
    def flat(s,x,y,size):
        cu=bpy.data.curves.new('t','FONT');cu.body=s;cu.font=fo;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.006;cu.bevel_depth=.002;o=bpy.data.objects.new('t',cu);C.objects.link(o);o.location=(x,y,Z-.002);cu.materials.append(gold)
    flat(K['y'],cx,PH/2+.83,.34);flat('AEKSION',cx,PH/2-.82,.115)
    co.location=(PW/2-.02,-1.6,9);tg=(PW/2-.02,PH/2-.05,-.1);S.render.resolution_x,S.render.resolution_y=856,1160;cam.sensor_fit='HORIZONTAL';cam.ortho_scale=2.3
    sun((-2.2,PH+1.5,3.2),260,1.2,(1,.93,.82),(1,PH/2,0));sun((4,0,5),110,3,(.9,.95,1),(1,PH/2,0));sun((1,PH+4,5),170,2.4,(1,.9,.7),(1,PH/2,0))
elif K['mode']=='seal':
    wax=mat('wax',**{'Base Color':{'red':(.33,.006,.012,1),'gold':(.52,.27,.045,1)}[K['wax']],'Roughness':.3,'Subsurface Weight':.15,'Coat Weight':.6,'Metallic':.35 if K['wax']=='gold' else 0})
    bm=bmesh.new();n=160;R=[0,.3,.55,.62,.68,.74,.84,.93,.985,1];H=[.07,.07,.07,.07,.10,.155,.16,.135,.07,0];P=[]
    for j,(r,h) in enumerate(zip(R,H)):
        P.append([bm.verts.new((r*(1+(.05*math.sin(3*t+1)+.035*math.sin(7*t)+.02*math.sin(11*t+2))*(r**4))*math.cos(t),r*(1+(.05*math.sin(3*t+1)+.035*math.sin(7*t)+.02*math.sin(11*t+2))*(r**4))*math.sin(t),h)) for t in [2*math.pi*i/n for i in range(n)]])
    for j in range(len(R)-1):
        for i in range(n):bm.faces.new((P[j][i],P[j][(i+1)%n],P[j+1][(i+1)%n],P[j+1][i])[::-1])
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);o=obj('w',bm,wax);o.modifiers.clear();o.modifiers.new('s','SUBSURF').render_levels=2
    import numpy as np
    from scipy import ndimage as nd
    h=np.load('/home/claude/art/logo_h.npy')[40:458,62:442];hh_,ww_=h.shape;bm=bmesh.new();N=260;q=[];sc=1.0/max(hh_,ww_)
    for b in range(N):
        for c_ in range(N):
            v=nd.map_coordinates(h,[[b/(N-1)*(hh_-1)],[c_/(N-1)*(ww_-1)]],order=1)[0];q.append(bm.verts.new(((c_/(N-1)-.5)*ww_*sc+.01,-(b/(N-1)-.5)*hh_*sc,.058+.085*v)))
    for b in range(N-1):
        for c_ in range(N-1):bm.faces.new((q[b*N+c_],q[(b+1)*N+c_],q[(b+1)*N+c_+1],q[b*N+c_+1])).smooth=True
    me=bpy.data.meshes.new('lg');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('lg',me);C.objects.link(o);me.materials.append(wax)
    tube([(.56*math.cos(t/40*math.pi),.56*math.sin(t/40*math.pi),.075) for t in range(80)],.014,wax,True)
    co.location=(0,0,6);tg=None;cam.ortho_scale=2.2;S.render.resolution_x=S.render.resolution_y=320
    sun((-2.4,2.6,2.6),120,1,(1,.95,.88),(0,0,0));sun((3,-2,3),30,2,(.9,.95,1),(0,0,0))
else:
    PW,PH=2.0,g('ph',3.05)
    box(-.10,PW+.13,-.13,PH+.13,-.16,-.02,lea,.05)
    for e in(.055,.085):tube([(-.09,-e,-.018),(PW+e,-e,-.018),(PW+e,PH+e,-.018),(-.09,PH+e,-.018)],.007,gold)
    pg=mat('pg',**{'Base Color':(.93,.85,.68,1),'Roughness':.9});nt=pg.node_tree;no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=90;no.inputs['Detail'].default_value=8;bu=nt.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.10;bu.inputs['Distance'].default_value=.01;nt.links.new(no.outputs[0],bu.inputs['Height']);nt.links.new(bu.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal']);n9=nt.nodes.new('ShaderNodeTexNoise');n9.inputs['Scale'].default_value=1.7;n9.inputs['Detail'].default_value=7;r9=nt.nodes.new('ShaderNodeValToRGB');r9.color_ramp.elements[0].position=.3;r9.color_ramp.elements[0].color=(.80,.66,.44,1);r9.color_ramp.elements[1].position=.62;r9.color_ramp.elements[1].color=(.94,.86,.70,1);nt.links.new(n9.outputs[0],r9.inputs[0]);nt.links.new(r9.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    def sheet(k,top):
        dx=.011*k;z0=.20-.018*k;bm=bmesh.new();n=300;P=[]
        for i in range(n+1):
            x=(PW-.05+dx)*i/n;z=z0-.30*math.exp(-x*9)+.02*math.sin(x/PW*3.1);P.append((bm.verts.new((x,.03-dx*.45,z)),bm.verts.new((x,PH-.03+dx*.45,z))))
        for i in range(n):bm.faces.new((P[i][0],P[i+1][0],P[i+1][1],P[i][1]))
        o=obj('s',bm,pg);o.modifiers.clear();q=o.modifiers.new('s','SOLIDIFY');q.thickness=.007
    for k in range(9):sheet(k,k==0)
    rib=mat('rib',**{'Base Color':(.30,.015,.03,1),'Roughness':.35});bm=bmesh.new();P=[]
    for i in range(41):
        y=PH-.02-(PH+.22)*i/40;x=.30+.03*math.sin(i/7);z=.235 if y>-.02 else .235-.25*min(1,(-.02-y)/.12);P.append((bm.verts.new((x,y,z)),bm.verts.new((x+.075,y,z))))
    if K.get('rib')=='1':
        for i in range(40):bm.faces.new((P[i][0],P[i][1],P[i+1][1],P[i+1][0]))
        o=obj('r',bm,rib);o.modifiers.clear();o.modifiers.new('s','SOLIDIFY').thickness=.006
    co.location=(PW/2+.015,PH/2-.02,6);tg=None;S.render.resolution_x,S.render.resolution_y=856,int(856*(PH+.34)/(PW+.28));cam.sensor_fit='HORIZONTAL';cam.ortho_scale=PW+.28
    sun((-1.5,PH+2,4.5),210,1.6,(1,.94,.84),(1,PH/2,0));sun((4,0,5),90,3,(.9,.95,1),(1,PH/2,0));sun((1,-1.5,6),190,4,(1,.96,.88),(1,.6,0))
if tg:co.rotation_euler=(Vector(tg)-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=int(g('spp',64));c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True
S.render.film_transparent=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.filepath=out;S.view_settings.view_transform='Khronos PBR Neutral';S.view_settings.exposure=g('exp',.1);S.render.resolution_percentage=int(g('pct',100))
bpy.ops.render.render(write_still=True)
