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
        ad=N('ShaderNodeAddShader');b=N('ShaderNodeBsdfGlossy');b.inputs[0].default_value=(.95,.97,1,1);b.inputs['Roughness'].default_value=.22;e=N('ShaderNodeEmission');e.inputs[0].default_value=(.20,.28,.40,1) if mode=='tall' else (.42,.52,.66,1);e.inputs[1].default_value=g('edge',.55);t.links.new(b.outputs[0],ad.inputs[0]);t.links.new(e.outputs[0],ad.inputs[1]);src=ad
    else:
        src=N('ShaderNodeEmission');src.inputs[0].default_value=(.52,.63,.78,1);src.inputs[1].default_value=.8
    t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(src.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);return m
def shell():
    o=ingot('shell',-.004,.085,clear('face',g('veil',.07),False),seg=6);o.data.materials.append(clear('edge',g('ea',.72),True))
    big=sorted(o.data.polygons,key=lambda p:-p.area)[:6]
    for p in o.data.polygons:p.material_index=1
    for p in big:p.material_index=0
    o.visible_shadow=False;o.visible_glossy=False;o.visible_transmission=False
if mode=='glass':
    shell()
    ingot('outer',0,.11,glass);ingot('inner',.055,.075,glass,True)
    if lev>0:
        q=ingot('liq',.0535,.075,liq);z=.055+(H-.11)*lev;N,M=180,80
        xs=np.linspace(-2,2,N);ys=np.linspace(-1,1,M);V=[];F=[]
        f=lambda x,y:z+.022*x*.6+.016*math.sin(2.6*x+1.8*y+.5)+.007*math.sin(5.1*x-3*y+1.2)
        if lev>=1:f=lambda x,y:2
        for y in ys:
            for x in xs:V.append((x,y,f(x,y)))
        n=len(V)
        for y in ys:
            for x in xs:V.append((x,y,-1))
        i=lambda r,c,o=0:o+r*N+c
        for r in range(M-1):
            for c in range(N-1):F+=[(i(r,c),i(r,c+1),i(r+1,c+1),i(r+1,c)),(i(r,c,n),i(r+1,c,n),i(r+1,c+1,n),i(r,c+1,n))]
        for c in range(N-1):F+=[(i(0,c),i(0,c,n),i(0,c+1,n),i(0,c+1)),(i(M-1,c),i(M-1,c+1),i(M-1,c+1,n),i(M-1,c,n))]
        for r in range(M-1):F+=[(i(r,0),i(r+1,0),i(r+1,0,n),i(r,0,n)),(i(r,N-1),i(r,N-1,n),i(r+1,N-1,n),i(r+1,N-1))]
        me=bpy.data.meshes.new('cut');me.from_pydata(V,[],F);me.update();c=bpy.data.objects.new('cut',me);C.objects.link(c);c.hide_render=True
        b=q.modifiers.new('b','BOOLEAN');b.operation='INTERSECT';b.object=c;b.solver='EXACT'
        dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(q.evaluated_get(dg));q.modifiers.clear();q.data=me2;me2.materials.clear();me2.materials.append(liq);print('liq verts',len(me2.vertices))
        me2.set_sharp_from_angle(angle=math.radians(40))
elif mode=='tall':
    nq=liq.node_tree;b_=nq.nodes['Principled BSDF'];b_.inputs['Roughness'].default_value=.13;n_=nq.nodes.new('ShaderNodeTexNoise');n_.inputs['Scale'].default_value=.95;n_.inputs['Detail'].default_value=1;u_=nq.nodes.new('ShaderNodeBump');u_.inputs['Strength'].default_value=g('wave',.35);u_.inputs['Distance'].default_value=.5;nq.links.new(n_.outputs[0],u_.inputs['Height']);nq.links.new(u_.outputs[0],b_.inputs['Normal'])
    # a standing glass block: thick clear walls, slate edges, liquid metal inside
    X,Y,Z,wl=.55,.55,3.0,.05;rot=math.radians(g('rot',33))
    def blk(n,x,y,z0,z1,bev,m,flip=False):
        bm=bmesh.new();v=[bm.verts.new((sx*x,sy*y,z)) for z in(z0,z1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
        for f in((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):bm.faces.new([v[i] for i in f])
        bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=bev,segments=5,profile=.5,affect='EDGES',clamp_overlap=True)
        if flip:bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
        me=bpy.data.meshes.new(n);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m);o.rotation_euler[2]=rot
        for p in me.polygons:p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(40));return o
    o=blk('shell',X+.004,Y+.004,-.004,Z+.004,.05,clear('face',.05,False));o.data.materials.append(clear('edge',g('ea',.9),True))
    big=set(p.index for p in sorted(o.data.polygons,key=lambda p:-p.area)[:6])
    for p in o.data.polygons:p.material_index=0 if p.index in big else 1
    o.visible_shadow=False;o.visible_glossy=False;o.visible_transmission=False
    q=blk('in',X-wl,Y-wl,wl*1.4,Z-wl,.022,clear('face2',.04,False));q.data.materials.append(clear('edge2',.42,True));big=set(p.index for p in sorted(q.data.polygons,key=lambda p:-p.area)[:6])
    for p in q.data.polygons:p.material_index=0 if p.index in big else 1
    q.visible_shadow=False;q.visible_glossy=False
    if lev>0:
        z0=wl*1.4+.004;z1=z0+(Z-wl-z0)*lev;N=40;r=X-wl-.004;P=np.linspace(-r,r,N);V=[(x,y,z1+.018*math.sin(3.2*x+2*y)+.012*math.sin(5*y-2*x)) for y in P for x in P];F=[(j*N+i,j*N+i+1,(j+1)*N+i+1,(j+1)*N+i) for j in range(N-1) for i in range(N-1)]
        ring=[i for i in range(N)]+[j*N+N-1 for j in range(1,N)]+[(N-1)*N+i for i in range(N-2,-1,-1)]+[j*N for j in range(N-2,0,-1)];b0=len(V);V+=[(V[k][0],V[k][1],z0) for k in ring];m_=len(ring)
        F+=[(ring[k],b0+k,b0+(k+1)%m_,ring[(k+1)%m_]) for k in range(m_)]+[tuple(b0+k for k in range(m_))[::-1]]
        me=bpy.data.meshes.new('lq');me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new('lq',me);C.objects.link(o);me.materials.append(liq);o.rotation_euler[2]=rot
        for p in me.polygons:p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(40))
elif mode=='bar':solid(0,0,0)
else:
    # pile seen from the short side fan: rows of 3,2,1 along depth
    n=int(g('n',5));gapx=3.34;pos=[]
    rows=[(4,0),(3,1),(2,2),(1,3)] if n>6 else [(3,0),(2,1),(1,2)]
    for c,l in rows:
        for k in range(c):pos.append(((k-(c-1)/2)*1.52,l*(H+.004)))
    rs=np.random.RandomState(3)
    for i,(y,z) in enumerate(pos[:n]):solid(y,rs.uniform(-.05,.05),z,math.pi/2+rs.uniform(-.02,.02),silver if K.get('sil') and i==n-1 else None)
def panel(loc,w,h,rad,col,tgt=(0,0,.4)):
    m=bpy.data.materials.new('p');m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=rad;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.scale=(w,h,1);p.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();p.data.materials.append(m);p.visible_camera=False;p.visible_shadow=False
def tilt(o,d):o.rotation_euler.rotate_axis('Z',math.radians(d))
def strip(x,y,z,w,h,rad,ang,col=(1,.94,.84)):
    panel((x,y,z),w,h,rad,col,(x,0,z));tilt(bpy.context.object,ang)
fz=g('fz',1.0)
if mode=='tall':
    n1=Vector((-math.sin(math.radians(90-g('rot',33))),-math.sin(math.radians(g('rot',33))),0));n2=Vector((math.sin(math.radians(g('rot',33))),-math.cos(math.radians(g('rot',33))),0));v=Vector((0,-1,.08))
    for nn,w,b,off in((n1,.75,1.15,-.35),(n1,.16,1.7,.45),(n2,1.05,1.25,-.75),(n2,.2,2.1,.25),(n2,.5,.45,1.0)):
        d=(2*nn.dot(v)*nn-v).normalized();c0=Vector((0,0,1.4))+d*6;side=Vector((-d.y,d.x,0)).normalized();panel(c0+side*off,w,9,b,(1,.94,.84),(0,0,1.4));bpy.context.object.rotation_euler.rotate_axis('Z',math.radians(g('slant',24)))
else:strip(-1.5,-5,fz,.9,7,g('s1',2.0),-24);strip(-.35,-5,fz,.18,7,g('s1',2.0)*.8,-24);strip(2.3,-5,fz,1.5,7,g('s1',2.0)*.33,-24)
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
co.location=(0,-12,g('cz',4.6));cam.lens=g('lens',115);cam.sensor_width=36;co.rotation_euler=(Vector((0,0,g('tz',.36)))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.sample_clamp_indirect=6
S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.resolution_x=W_;S.render.resolution_y=H_;S.render.filepath=out;S.view_settings.view_transform=K.get('view','Khronos PBR Neutral');S.view_settings.exposure=g('exp',.2)
bpy.ops.render.render(write_still=True)
