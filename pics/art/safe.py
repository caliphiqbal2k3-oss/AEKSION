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

brass=mat('brass',**{'Base Color':(1.0,.60,.19,1),'Metallic':1,'Roughness':.17})
dark=mat('dark',**{'Base Color':(.004,.004,.005,1),'Roughness':.6})
vel=mat('vel',**{'Base Color':(.16,.008,.020,1),'Roughness':.8,'Sheen Weight':1.0,'Sheen Roughness':.35,'Sheen Tint':(1,.4,.45,1)})
wd=mat('wd',**{'Roughness':.24,'Coat Weight':.8,'Coat Roughness':.05})
t=wd.node_tree;N=t.nodes.new;tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.55,3.2,5.5);n1=N('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=2.4;n1.inputs['Detail'].default_value=9;n1.inputs['Distortion'].default_value=1.6;cr=N('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.30;e[0].color=(.045,.011,.004,1);e[1].position=.72;e[1].color=(.30,.090,.028,1)
t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],n1.inputs['Vector']);t.links.new(n1.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
steel=mat('steel',**{'Base Color':(.035,.055,.105,1),'Metallic':.55,'Roughness':.30,'Coat Weight':.7,'Coat Roughness':.08})
steel2=mat('steel2',**{'Base Color':(.060,.090,.165,1),'Metallic':.6,'Roughness':.26,'Coat Weight':.7,'Coat Roughness':.08})
def box(c,sz,bev,m,seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.scale=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=seg;q.limit_method='ANGLE';o.modifiers.new('w','WEIGHTED_NORMAL')
        for f in o.data.polygons:f.use_smooth=True
    return o
def prof(P,x0,x1,m,bev=.0,thick=None):
    # a closed outline in (y,z) pulled along x
    n=len(P);V=[(x0,y,z) for y,z in P]+[(x1,y,z) for y,z in P];F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    me=bpy.data.meshes.new('pr');me.from_pydata(V,[],F);me.update();bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('pr',me);C.objects.link(o);me.materials.append(m)
    for f in me.polygons:f.use_smooth=len(f.vertices)==4
    me.set_sharp_from_angle(angle=math.radians(35))
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE';q.angle_limit=math.radians(50);o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def turn(objs,piv,ax,deg):
    M=Matrix.Translation(piv)@Matrix.Rotation(math.radians(deg),4,ax)@Matrix.Translation(-Vector(piv))
    bpy.context.view_layer.update()
    for o in objs:o.matrix_world=M@o.matrix_world
def disc(r,h,m,loc,rot=(math.pi/2,0,0),bev=.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=h,location=loc,rotation=rot);o=bpy.context.object;o.data.materials.append(m)
    q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=4;q.limit_method='ANGLE';o.modifiers.new('w','WEIGHTED_NORMAL')
    for f in o.data.polygons:f.use_smooth=True
    return o
op=g('open',0)
if K.get('what')=='chest':
    W,Dp,Hb=1.55,.92,1.12
    def arch(gr,flat=.62,nn=40,y0=None):
        r=Dp+gr;return [(-r*math.cos(math.pi*i/nn),Hb+.02+(r*flat+.10)*math.sin(math.pi*i/nn)**.9) for i in range(nn+1)]
    # body as four walls and a floor, so it can stand open
    th_=.10
    for c,z in(((0,-Dp+th_/2,Hb/2+.10),(2*W,th_,Hb-.10)),((0,Dp-th_/2,Hb/2+.10),(2*W,th_,Hb-.10)),((-W+th_/2,0,Hb/2+.10),(th_,2*Dp,Hb-.10)),((W-th_/2,0,Hb/2+.10),(th_,2*Dp,Hb-.10)),((0,0,.17),(2*W,2*Dp,.10))):box(c,z,.02,wd)
    box((0,0,.62),(2*W-.22,2*Dp-.22,.06),0,vel)
    for c,z in(((0,Dp-.125,.85),(2*W-.2,.05,.52)),((-W+.125,0,.85),(.05,2*Dp-.2,.52)),((W-.125,0,.85),(.05,2*Dp-.2,.52))):box(c,z,.02,vel)
    # gold: base frame, upper rim, corners, straps, feet
    box((0,0,.12),(2*W+.10,2*Dp+.10,.13),.03,brass)
    for y in(-Dp-.012,Dp+.012):box((0,y,Hb-.0),(2*W+.05,.05,.10),.016,brass)
    for x in(-W-.012,W+.012):box((x,0,Hb-.0),(.05,2*Dp+.05,.10),.016,brass)
    for x in(-W,W):
        for y in(-Dp,Dp):box((x*1.004,y*1.006,.60),(.17,.17,.98),.03,brass);orb((x*.97,y*.95,.03),.12,brass)
    for x in(-.88,.88):box((x,-Dp-.018,.60),(.17,.05,.96),.016,brass)
    for x in(-.88,.88,-W+.02,W-.02):
        for z in(.34,.90):orb((x,-Dp-.055 if abs(x)<1 else -Dp-.09,z),.030,brass)
    box((0,-Dp-.020,.40),(1.12,.05,.31),.02,brass);  # name plate
    for x in(-.50,.50):orb((x,-Dp-.045,.40),.020,dark)
    lid=[]
    A=arch(0);A2=arch(-.09)
    if op:lid.append(prof(A+A2[::-1],-W+.02,W-.02,wd,.0));lid.append(prof([(y*.995,z-.012) for y,z in A2]+[(y*.95,z-.05) for y,z in A2][::-1],-W+.10,W-.10,vel))
    else:lid.append(prof(A,-W+.02,W-.02,wd,.0))
    for x0,x1 in((-W-.02,-W+.15),(W-.15,W+.02),(-.965,-.795),(.795,.965)):lid.append(prof(arch(.028)+(arch(-.11)[::-1] if op else []),x0,x1,brass,.012))
    if op:
        for sx in(-1,1):lid.append(prof(arch(-.02),sx*(W-.035)-.03,sx*(W-.035)+.03,wd))
    for y in(-Dp-.012,Dp+.012):lid.append(box((0,y,Hb+.095),(2*W+.05,.05,.085),.014,brass))
    for x in(-W-.012,W+.012):lid.append(box((x,0,Hb+.095),(.05,2*Dp+.05,.085),.014,brass))
    lid.append(box((0,-Dp-.055,Hb+.02+.02),(.30,.045,.34),.02,brass)) if op else None
    if not op:
        box((0,-Dp-.045,Hb-.03),(.46,.06,.46),.05,brass);k=disc(.055,.03,dark,(0,-Dp-.075,Hb-.0),bev=.004);box((0,-Dp-.076,Hb-.09),(.045,.03,.15),.006,dark)
    else:box((0,-Dp-.045,Hb-.16),(.46,.06,.30),.05,brass)
    if op:turn(lid,(0,Dp,Hb+.05),'X',-68)
else:
    W=1.25;Hs=2.35;D2=.95;t_=.17
    for c,z in(((0,.0,t_/2+.10),(2*W,2*D2,t_)),((0,0,Hs+.10-t_/2),(2*W,2*D2,t_)),((-W+t_/2,0,Hs/2+.10),(t_,2*D2,Hs)),((W-t_/2,0,Hs/2+.10),(t_,2*D2,Hs)),((0,D2-t_/2,Hs/2+.10),(2*W,t_,Hs))):box(c,z,.055,steel)
    if op:
        for c,z in(((0,.1,.10+t_+.03),(2*W-2*t_,1.6,.05)),((0,D2-t_-.03,Hs/2+.1),(2*W-2*t_,.05,Hs-2*t_)),((-W+t_+.03,.1,Hs/2+.1),(.05,1.6,Hs-2*t_)),((W-t_-.03,.1,Hs/2+.1),(.05,1.6,Hs-2*t_)),((0,.1,Hs+.1-t_-.03),(2*W-2*t_,1.6,.05))):box(c,z,0,vel)
    if op and K.get('shelf'):
        sz=g('shelf',1.27);box((0,.1,sz-.035),(2*W-2*t_,1.6,.07),.008,steel2);box((0,.1,sz+.012),(2*W-2*t_-.02,1.58,.03),0,vel);box((0,-.71,sz-.02),(2*W-2*t_,.035,.10),.010,brass)
        Lq=bpy.data.lights.new('in2','AREA');Lq.size=1.2;Lq.energy=11;Lq.color=(1,.90,.76);lq=bpy.data.objects.new('in2',Lq);C.objects.link(lq);lq.location=(0,-.25,sz-.12)
    if op and K.get('cash'):
        note=mat('note',**{'Base Color':(.13,.30,.22,1),'Roughness':.6});paper=mat('paper',**{'Base Color':(.62,.66,.56,1),'Roughness':.8})
        silv=silver;fl=.10+t_+.055
        def coins(x,y,n,m,sd):
            q=np.random.RandomState(sd)
            for i in range(n):
                o=lathe([(0,0),(.185,0),(.20,.01),(.20,.047),(.185,.058),(.16,.058),(.155,.05),(0,.05)],m,64);o.location=(x+q.uniform(-.014,.014),y+q.uniform(-.014,.014),fl+i*.062)
        def tex(fn,sat=1,val=.86,rough=.62):
            m=bpy.data.materials.new(fn);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load('/home/claude/art/'+fn+'.png');h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=val;t.links.new(i.outputs[0],h.inputs['Color']);t.links.new(h.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough;return m
        pk=K.get('cur')=='pkr';it=K.get('item','');iv=[int(v) for v in K.get('v','0').split(',')]
        T1,T2,T3=[tex('real-'+n) for n in (('n1000','n500','n100') if pk else ('d100','d50','d10'))];ST=tex('strap',1,.9,.7);G1,G2,G3=[tex('lab-'+n,1,.92,.7) for n in (('10000','5000','1000') if pk else ('1000','500','100'))]
        TL=T2
        P1=mat('p1',**{'Base Color':(.60,.55,.46,1),'Roughness':.9});P2=mat('p2',**{'Base Color':(.37,.35,.35,1),'Roughness':.9})
        q=np.random.RandomState(11);j=lambda v:q.uniform(-v,v)
        def quad(V,m,uv4=((0,0),(1,0),(1,1),(0,1))):
            me=bpy.data.meshes.new('q');me.from_pydata([tuple(v) for v in V],[],[(0,1,2,3)]);uv=me.uv_layers.new();me.update()
            for k_,u_ in enumerate(uv4):uv.data[k_].uv=u_
            o=bpy.data.objects.new('q',me);C.objects.link(o);me.materials.append(m);return o
        def bundle(x,y,z,rz,NF,LB,bt=.150,N_=26):
            bw,bh=.88,.396;V=[];F=[];mi=[]
            for i in range(N_):
                z0=bt*i/N_;z1=z0+bt/N_*.80;dx,dy=j(.0045),j(.0045);e=len(V);w2,h2=bw/2+j(.002),bh/2+j(.002)
                for zz in(z0,z1):V+=[(-w2+dx,-h2+dy,zz),(w2+dx,-h2+dy,zz),(w2+dx,h2+dy,zz),(-w2+dx,h2+dy,zz)]
                for f in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)):F.append(tuple(e+k for k in f));mi.append(0 if q.rand()<.62 else 1)
            me=bpy.data.meshes.new('b');me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new('b',me);C.objects.link(o);me.materials.append(P1);me.materials.append(P2)
            for p_,k in zip(me.polygons,mi):p_.material_index=k
            L_=[o,quad([(-bw/2,-bh/2,bt+.001),(bw/2,-bh/2,bt+.001),(bw/2,bh/2,bt+.001),(-bw/2,bh/2,bt+.001)],NF)]
            sw=.125;ex=.007
            c_=box((0,0,bt/2),(sw*2,bh+2*ex,bt+2*ex),.004,ST,3);L_.append(c_)
            L_.append(quad([(-sw*.93,-bh/2-ex-.0025,bt*.13),(sw*.93,-bh/2-ex-.0025,bt*.13),(sw*.93,-bh/2-ex-.0025,bt*.87),(-sw*.93,-bh/2-ex-.0025,bt*.87)],LB))
            M=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z');bpy.context.view_layer.update()
            for o in L_:o.matrix_world=M@o.matrix_world
        def sheet(x,y,z,rz,cv=.03,NF=None):
            n_=24;bw,bh=.84,.378;V=[];F=[];p0=j(1)
            for i in range(n_+1):
                u=i/n_
                for k in range(5):v=k/4;V.append(((u-.5)*bw,(v-.5)*bh,cv*(math.sin(u*math.pi*1.3+p0)+1.0)*.5+.010*math.sin(u*5+v*3+p0)))
            for i in range(n_):
                for k in range(4):F.append((i*5+k,(i+1)*5+k,(i+1)*5+k+1,i*5+k+1))
            me=bpy.data.meshes.new('s');me.from_pydata(V,[],F);uv=me.uv_layers.new();me.update()
            for p_ in me.polygons:
                p_.use_smooth=True
                for li in p_.loop_indices:vi=me.loops[li].vertex_index;uv.data[li].uv=((vi//5)/n_,(vi%5)/4)
            o=bpy.data.objects.new('s',me);C.objects.link(o);me.materials.append(NF);o.modifiers.new('t','SOLIDIFY').thickness=.003;o.location=(x,y,z);o.rotation_euler[2]=math.radians(rz)
        def pile(x,y,items):
            z=fl-.005
            for nf,lb,bt,N_ in items:bundle(x+j(.018),y+j(.012),z,j(3),nf,lb,bt,N_);z+=bt+.016
        big=(T1,G1,.150,26);sm=lambda a,b:[(T2,G2,.128,22)]*a+[(T3,G3,.102,17)]*b
        PRE=set(bpy.data.objects)
        if it=='A':pile(-.50,.40,[big]*iv[0])
        if it=='A6':pile(-.50,.44,[big]*6)
        if it=='B':pile(.47,.46,[big]*iv[0])
        if it=='R':pile(.47,.42,sm(*iv))
        mid=(T2,G2,.140,24);low_=(T3,G3,.112,19)
        if it=='M':pile(.47,.46,[mid]*iv[0])
        if it=='K':pile(-.50,.40,[low_]*iv[0])
        if it=='L':pile(-.50,-.06,[low_]*iv[0])
        if it=='F':
            n_=iv[0]
            for i in range(n_):u_=i-(n_-1)/2;sheet(-.46+.055*u_,-.55-.030*u_,fl+.012+.007*i,-4-7.5*u_,.016,T3)
        if it=='C':pile(-.50,-.06,sm(*iv))
        if it=='N':sheet(-.42,-.60,fl+.012,-5,.030,TL)
        if it=='g':coins(.02,-.12,iv[0],gold,3)
        for k in range(4):
            if it=='s' and iv[0]>3*k:coins(*[(.40,-.64),(.66,-.58),(.91,-.64),(.17,-.52)][k],min(3,iv[0]-3*k),silv,6+k)
            if it=='G' and iv[0]>3*k:coins(*[(-.60,.28),(-.06,.34),(.48,.28),(0,0)][k],min(3,iv[0]-3*k),gold,3+k)
            if it=='S' and iv[0]>3*k:coins(*[(-.34,-.44),(.20,-.38),(.74,-.44),(0,0)][k],min(3,iv[0]-3*k),silv,6+k)
        def fan(x,y,z,NF,n=10,sp=112,k=1.16):
            bw,bh=.84*k,.378*k
            for i in range(n):
                t=math.radians(-sp/2+sp*i/(n-1));V=[]
                for u,v in((0,-.5),(1,-.5),(1,.5),(0,.5)):
                    r=.10+u*bw;w=-v*bh;px=r*math.sin(t)+w*math.cos(t);pz=r*math.cos(t)-w*math.sin(t);V.append((x+px,y+pz*.20-i*.006,z+pz))
                quad(V,NF)
        if it=='SHOW':
            fan(0,.62,fl+.06,T1);pile(-.53,.30,[big]*3);pile(.50,.30,sm(1,2));coins(-.05,-.10,4,gold,3);coins(.22,-.40,3,silv,6);coins(.48,-.46,2,silv,7)
        ITEMS=[o for o in bpy.data.objects if o not in PRE];orb_=None
        for loc,e_ in(((0,-.2,Hs-.35),26),):
            Ld=bpy.data.lights.new('in','AREA');Ld.size=1.4;Ld.energy=e_;Ld.color=(1,.90,.76);lo=bpy.data.objects.new('in',Ld);C.objects.link(lo);lo.location=loc
    for x in(-.95,.95):
        for y in(-.65,.65):disc(.13,.12,brass,(x,y,.05),(0,0,0))
    yf=-D2;dw=W-t_+.05;zc=Hs/2+.10;dh=Hs/2-t_+.05
    fr=[];
    for c,z in(((0,yf-.012,zc+dh+.02),(2*dw+.13,.05,.055)),((0,yf-.012,zc-dh-.02),(2*dw+.13,.05,.055)),((-dw-.04,yf-.012,zc),(.055,.05,2*dh+.09)),((dw+.04,yf-.012,zc),(.055,.05,2*dh+.09))):box(c,z,.018,brass)
    HO=list(bpy.data.objects)
    d=[box((0,yf-.03,zc),(2*dw,.16,2*dh),.045,steel2)]
    y0=yf-.115
    for c,z in(((0,y0,zc+dh-.13),(2*dw-.24,.025,.022)),((0,y0,zc-dh+.13),(2*dw-.24,.025,.022)),((-dw+.13,y0,zc),(.022,.025,2*dh-.24)),((dw-.13,y0,zc),(.022,.025,2*dh-.24))):d.append(box(c,z,.006,brass))
    d.append(box((0,y0-.015,zc+dh-.40),(1.30,.05,.34),.03,brass))
    zc2=zc-.26
    d.append(disc(.47,.05,brass,(0,y0-.01,zc2)));d.append(disc(.405,.055,steel,(0,y0-.02,zc2)));d.append(disc(.13,.20,brass,(0,y0-.10,zc2),bev=.04))
    for k in range(5):
        a_=math.radians(g('wheel',0))+math.pi/2+2*math.pi*k/5;p=(0,y0-.15,zc2);q=(.50*math.cos(a_),y0-.15,zc2+.50*math.sin(a_));d.append(rod(p,q,.036,brass));orb(q,.075,brass);d.append(bpy.context.object)
    for z in(zc-.72,zc+.72):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.06,depth=.34,location=(-dw-.09,yf-.10,z));h=bpy.context.object;h.data.materials.append(brass)
        for f in h.data.polygons:f.use_smooth=True
        h.data.set_sharp_from_angle(angle=math.radians(40))
    if op:turn(d,(-dw-.05,yf-.05,0),'Z',-g('deg',112))
    if K.get('part')=='nodoor':
        for o in d:o.hide_render=True
    if K.get('part')=='mask':# only the outline of the money, the safe in front of it cuts it off
        for o in d:o.hide_render=True
        for o in HO:
            if o.type=='MESH' and o not in ITEMS:o.is_holdout=True
    if K.get('part')=='door':
        for o in HO:
            if o.type=='MESH' and o.visible_camera:o.is_holdout=False;o.visible_camera=False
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
co.location=(g('cx',0),-14,g('cz',4.4));cam.lens=g('lens',100);cam.sensor_width=36;co.rotation_euler=(Vector((g('tx',0),0,g('tz',1.0)))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.sample_clamp_indirect=6
S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.resolution_x=W_;S.render.resolution_y=H_;S.render.filepath=out;S.view_settings.view_transform=K.get('view','Khronos PBR Neutral');S.view_settings.exposure=g('exp',.2)
if K.get('bx'):
    x0,y0,x1,y1=[float(v) for v in K['bx'].split(',')];S.render.use_border=True;S.render.use_crop_to_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=x0,x1,1-y1,1-y0
if K.get('part')=='mask':c.use_denoising=False;c.max_bounces=0;c.use_adaptive_sampling=False
bpy.ops.render.render(write_still=True)
