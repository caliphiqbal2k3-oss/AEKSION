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
brass=mat('brass',**{'Base Color':(.98,.60,.20,1),'Metallic':1,'Roughness':.16})
wood=mat('wood',**{'Base Color':(.012,.020,.045,1),'Roughness':.18,'Coat Weight':1.0})
th=math.radians(g('tilt',0));top=3.0;hl=1.72
lathe([(0,0),(1.05,0),(1.10,.05),(1.10,.16),(1.03,.23),(0,.23)],wood)
lathe([(0,.23),(.80,.23),(.80,.29),(.62,.33),(.40,.40),(.20,.55),(.12,.80),(.15,.88),(.12,.96),(.085,1.2),(.075,2.3),(.11,2.45),(.15,2.53),(.11,2.61),(.07,2.7),(.07,top),(0,top)],brass)
orb((0,-.02,top),.15,brass);lathe([(0,.16),(.05,.17),(.05,.26),(.11,.34),(.10,.42),(.03,.52),(0,.62)],brass,48,(0,0,top-.05))
N=26;prev=None
for sd in(-1,1):
    prev=None
    for i in range(N+1):
        u=i/N;x=sd*hl*u;z=.10*math.sin(math.pi*u)-.02;x2,z2=x*math.cos(th)+z*math.sin(th),-x*math.sin(th)+z*math.cos(th)
        P=(x2,0,top+z2)
        if prev:rod(prev,P,.075-.04*(i-1)/N,brass,.075-.04*i/N)
        prev=P
    e=Vector(prev);orb(e,.07,brass);hang=e+Vector((0,0,-.10));orb(hang,.045,brass)
    R=.80;pz=hang.z-1.35
    for k in range(3):
        t=2*math.pi*k/3+(math.pi/2);rod(hang,(hang.x+R*.96*math.cos(t),R*.96*math.sin(t),pz),.011,brass)
    lathe([(0,-.20),(.25,-.19),(.5,-.13),(.70,-.045),(R,.01),(R+.015,.03),(R-.01,.035),(.68,-.015),(.48,-.10),(.24,-.155),(0,-.165)],brass,96,(hang.x,0,pz))
    # heaps of coins, high enough to stand clear above the edge of the pan. (x, y, metal, how many)
    P0=[(-.33,.20),(.33,.22),(.0,.10),(-.40,-.18),(.42,-.16),(.02,-.36)]
    ST={0:[],1:[(2,'s',3),(3,'s',2),(4,'s',2),(5,'s',2)],2:[(2,'g',4),(3,'s',3),(4,'g',3),(5,'s',2)],3:[(0,'g',3),(1,'g',3),(2,'g',5),(3,'s',3),(4,'g',2),(5,'s',2)],
        4:[(0,'g',4),(1,'g',5),(2,'g',6),(3,'g',4),(4,'s',3),(5,'s',3)],5:[(0,'g',6),(1,'g',5),(2,'g',8),(3,'s',4),(4,'g',5),(5,'s',3)],
        6:[(0,'g',7),(1,'g',8),(2,'g',10),(3,'g',6),(4,'s',5),(5,'g',4)],7:[(0,'g',10),(1,'g',9),(2,'g',12),(3,'g',7),(4,'g',6),(5,'s',5)]}[int(g('L' if sd<0 else 'R',0))]
    rs=np.random.RandomState(4)
    for i_,m_,n_ in ST:
        x_,y_=P0[i_]
        for c_ in range(n_):
            o=lathe([(0,0),(.232,0),(.25,.014),(.25,.066),(.232,.080),(.200,.080),(.194,.068),(0,.068)],gold if m_=='g' else silver,64);o.location=(hang.x+x_+rs.uniform(-.018,.018),y_+rs.uniform(-.018,.018),pz-.035+c_*.084)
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
co.location=(0,-14,g('cz',4.4));cam.lens=g('lens',88);cam.sensor_width=36;co.rotation_euler=(Vector((0,0,g('tz',1.72)))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.sample_clamp_indirect=6
S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.resolution_x=W_;S.render.resolution_y=H_;S.render.filepath=out;S.view_settings.view_transform=K.get('view','Khronos PBR Neutral');S.view_settings.exposure=g('exp',.2)
bpy.ops.render.render(write_still=True)
