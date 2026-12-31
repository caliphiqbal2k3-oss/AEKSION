# Draws the glass ball with Blender (pip install bpy). Usage: python3 render.py out.png level metal size samples waves key=value... See levels.py
import bpy,math,sys,numpy as np,time
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
out,level,metal,res,spp=a[0],float(a[1]),a[2],int(a[3]),int(a[4]);waves=float(a[5]) if len(a)>5 else 1
K0=dict(q.split('=') for q in a[6:])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items():b.inputs[q].default_value=v
    return m
def mesh(n,V,F,m):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(map(float,v)) for v in V],[],F);me.update();o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    return o
METAL={'gold':(1.0,.60,.17),'copper':(.90,.33,.15),'red':(.70,.012,.022),'silver':(.86,.885,.92)}
liq=mat('liq',**{'Base Color':(*METAL[metal],1),'Metallic':1,'Roughness':.07})
glass=mat('glass',**{'Base Color':(1,1,1,1),'Roughness':0,'IOR':float(K0.get('ior',1.16)),'Transmission Weight':1})
floor=mat('floor',**{'Base Color':(.0035,.0048,.0068,1),'Roughness':.30,'Specular IOR Level':.10})
ft=floor.node_tree;ft.nodes.clear();_d=ft.nodes.new('ShaderNodeBsdfDiffuse');_d.inputs[0].default_value=(.0045,.006,.0085,1);_g=ft.nodes.new('ShaderNodeBsdfGlossy');_g.inputs[0].default_value=(1,1,1,1);_g.inputs['Roughness'].default_value=.22;_m=ft.nodes.new('ShaderNodeMixShader');_m.inputs[0].default_value=.05;_ge=ft.nodes.new('ShaderNodeNewGeometry');_sx=ft.nodes.new('ShaderNodeSeparateXYZ');_mr=ft.nodes.new('ShaderNodeMapRange');ft.links.new(_ge.outputs['Position'],_sx.inputs[0]);ft.links.new(_sx.outputs[1],_mr.inputs[0]);_mr.inputs[1].default_value=-.2;_mr.inputs[2].default_value=1.8;_mr.inputs[3].default_value=.035;_mr.inputs[4].default_value=0;ft.links.new(_mr.outputs[0],_m.inputs[0]);ft.links.new(_d.outputs[0],_m.inputs[1]);ft.links.new(_g.outputs[0],_m.inputs[2]);_o=ft.nodes.new('ShaderNodeOutputMaterial');ft.links.new(_m.outputs[0],_o.inputs[0])
def ball(r,flip,n):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160,ring_count=80,radius=r);o=bpy.context.object;o.name=n;bpy.ops.object.shade_smooth()
    if flip:o.data.flip_normals()
    o.data.materials.append(glass);return o
ball(1,False,'outer');ball(float(K0.get('wall',.945)),True,'inner')
# the liquid: follows the glass, with a slow slosh and a raised edge where it touches the glass
r=.9468;zl=-r+2*r*level;NP=256;NB=70;NT=110
lim=math.sqrt(max(r*r-zl*zl,1e-4));amp=waves*min(1,lim/.7)
def surf(x,y):
    return amp*(.034*x+.020*np.sin(2.3*x+1.7*y+.5)+.010*np.sin(4.6*x-3.1*y+1.2)+.003*np.sin(7.5*y+3.7*x+.3))
ph=np.linspace(0,2*np.pi,NP,endpoint=False);cx,sy=np.cos(ph),np.sin(ph)
rim=np.full(NP,lim);
for _ in range(6):
    zr=np.clip(zl+surf(rim*cx,rim*sy)+.016,-r*.999,r*.999);rim=np.sqrt(r*r-zr*zr)
V=[(0,0,-r)];F=[]
th=np.arccos(np.clip(-zr/r,-1,1))
for i in range(1,NB+1):
    t=th*i/NB;V+=list(zip(r*np.sin(t)*cx,r*np.sin(t)*sy,-r*np.cos(t)))
for i in range(1,NT):
    f=1-(i/NT)**1.0;R=rim*f;x,y=R*cx,R*sy;V+=list(zip(x,y,zl+surf(x,y)+.016*np.exp(-(rim-R)/.030)))
V.append((0,0,zl+float(surf(np.array(0.),np.array(0.)))));last=len(V)-1
idx=lambda ring,k:1+ring*NP+k%NP
for k in range(NP):F.append((0,idx(0,k+1),idx(0,k)))
for g in range(NB+NT-2):
    for k in range(NP):F.append((idx(g,k),idx(g,k+1),idx(g+1,k+1),idx(g+1,k)))
for k in range(NP):F.append((idx(NB+NT-2,k),idx(NB+NT-2,k+1),last))
if level>0:mesh('liquid',V,F,liq)
# floor that curves up behind
P=[];ys=[(-9,-1.0),(2.2,-1.0)]+[(2.2+3*math.sin(t),-1+3-3*math.cos(t)) for t in np.linspace(.1,math.pi/2,14)]+[(5.2,12)]
for y,z in ys:P+=[(-14,y,z),(14,y,z)]
mesh('floor',P,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(ys)-1)],floor)
def soft(loc,size,power,col=(1,1,1),sy=None,tgt=(0,0,-.05)):
    L=bpy.data.lights.new('l','AREA');L.shape='RECTANGLE';L.size=size;L.size_y=sy or size;L.energy=power;L.color=col;o=bpy.data.objects.new('l',L);C.objects.link(o);o.location=loc
    from mathutils import Vector
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
from mathutils import Vector
def panel(loc,w,h,rad,col=(1,1,1),edge=.55,tgt=(0,0,-.1)):
    m=bpy.data.materials.new('p');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    tc=N('ShaderNodeTexCoord');sep=N('ShaderNodeSeparateXYZ');L(tc.outputs['UV'],sep.inputs[0])
    def side(ax):
        a=N('ShaderNodeMath');a.operation='SUBTRACT';L(sep.outputs[ax],a.inputs[0]);a.inputs[1].default_value=.5
        b=N('ShaderNodeMath');b.operation='ABSOLUTE';L(a.outputs[0],b.inputs[0])
        r=N('ShaderNodeMapRange');r.interpolation_type='SMOOTHSTEP';L(b.outputs[0],r.inputs[0]);r.inputs[1].default_value=.5*(1-edge);r.inputs[2].default_value=.5;r.inputs[3].default_value=1;r.inputs[4].default_value=0;return r
    mu=N('ShaderNodeMath');mu.operation='MULTIPLY';L(side(0).outputs[0],mu.inputs[0]);L(side(1).outputs[0],mu.inputs[1])
    st=N('ShaderNodeMath');st.operation='MULTIPLY';L(mu.outputs[0],st.inputs[0]);st.inputs[1].default_value=rad
    e=N('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);L(st.outputs[0],e.inputs[1])
    tr=N('ShaderNodeBsdfTransparent');ad=N('ShaderNodeAddShader');L(e.outputs[0],ad.inputs[0]);L(tr.outputs[0],ad.inputs[1]);o=N('ShaderNodeOutputMaterial');L(ad.outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.scale=(w,h,1);p.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();p.data.materials.append(m);p.visible_camera=False;p.visible_shadow=False
K=dict(a.split('=') for a in a[6:]);g=lambda k,d:float(K.get(k,d))
bpy.data.objects['floor'].visible_glossy=False;bpy.data.objects['floor'].visible_transmission=False
panel((.2,3.9,g('pz',1.75)),g('sw',4.2),2.2,g('surf',1.9),((.93,.98,1.08) if g('cool',0) else (1.5,.22,.20) if g('redrim',0) else (1,.95,.86)),.95,(0,0,.2))
# a studio painted as light all around the ball: large soft windows with dark gaps between them, as in product photos
w_,h_=1024,512;az=((np.arange(w_)+.5)/w_-.5)*2*np.pi;el=((np.arange(h_)+.5)/h_-.5)*np.pi;AZ,EL=np.meshgrid(az,el)
dx_=np.cos(EL)*np.sin(AZ);dy_=np.cos(EL)*np.cos(AZ);dz_=np.sin(EL) # az 0 = behind the ball, +-pi = the camera
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def spot(v,a,b):
    v=np.array(v)/np.linalg.norm(v);return sst(a,b,dx_*v[0]+dy_*v[1]+dz_*v[2])
ga=lambda x,w:np.exp(-(x/w)**2)
azr=(AZ+np.pi)%(2*np.pi)-np.pi
E_=np.zeros((h_,w_,3))
def add(L,c):
    global E_
    E_+=L[...,None]*np.array(c)
add(g('dim',1)*(.05+.16*sst(-.1,1,dz_)),(1,.95,.88))
add(g('key',4.2)*(.35+.65*sst(-.15,1.0,EL))*sst(.78,.12,np.abs(azr+2.30))*sst(-.95,-.10,EL)*sst(1.5,.8,EL),(1,.95,.88))                      # big window
add(g('strip',4.0)*sst(.17,.09,np.abs(azr-2.22))*sst(-.75,-.45,EL)*sst(1.0,.6,EL),(1,.93,.84))   # tall strip, right
add(g('back',.45)*spot((.15,.80,.62),.62,.93),(1,.95,.88))                       # behind and above, for the surface
add(g('low',1.5)*(.085*sst(.05,-.4,dz_)+ga(dz_+.46,.24)*np.clip(.30-.34*dy_+.12*dx_,0,1)),(1,.76,.48));add(g('rim',.42)*sst(.28,.88,dy_)*sst(.12,-.22,dz_),(1,.74,.44))
if g('cool',0):
    lum=E_.mean(-1,keepdims=True);E_=lum*np.array([.90,.985,1.10])
if g('ruby',0):
    back=sst(-.1,.6,dy_)[...,None];lum=E_.mean(-1,keepdims=True);E_=E_*(1-back)+lum*np.array([1.30,.60,.58])*back
if g('redrim',0):
    lum=E_.mean(-1,keepdims=True);hot=sst(1.3,3.2,lum);E_=lum*(np.array([1.9,.10,.09])*(1-hot)+np.array([1.25,1.12,1.10])*hot)
im_=bpy.data.images.new('env',w_,h_,float_buffer=True);px=np.ones((h_,w_,4),np.float32);px[...,:3]=E_;im_.pixels.foreach_set(px.ravel());im_.update()
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;wt=W.node_tree;et=wt.nodes.new('ShaderNodeTexEnvironment');et.image=im_
mp=wt.nodes.new('ShaderNodeMapping');tc=wt.nodes.new('ShaderNodeTexCoord');wt.links.new(tc.outputs['Generated'],mp.inputs[0]);mp.inputs['Rotation'].default_value=(0,0,g('rot',-90)*math.pi/180);wt.links.new(mp.outputs[0],et.inputs[0]);wt.links.new(et.outputs[0],wt.nodes['Background'].inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co
co.location=(0,-9.2,2.35);cam.lens=118;cam.sensor_width=36
co.rotation_euler=(Vector((0,0,-.29))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.glossy_bounces=8;c.caustics_reflective=True;c.caustics_refractive=True;c.blur_glossy=0;c.sample_clamp_indirect=6
bpy.data.objects.remove(bpy.data.objects['floor']);S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.color_mode='RGBA'
S.render.resolution_x=S.render.resolution_y=res;S.render.filepath=out;S.render.image_settings.file_format='PNG';S.view_settings.view_transform=K.get('view','AgX');S.view_settings.exposure=g('exp',.2)
t=time.time();bpy.ops.render.render(write_still=True);print('time',round(time.time()-t))
