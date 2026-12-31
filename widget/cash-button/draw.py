# Draws the picture of the Cash Card button with Blender (pip install bpy). Usage: python3 draw.py card out.png 1020 160
import bpy,bmesh,math,sys,os,random,base64,time,numpy as np
from mathutils import Vector,Matrix,Euler
what,out,res,spp=sys.argv[1],os.path.abspath(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);K=dict(q.split('=') for q in sys.argv[5:]);g=lambda k,d:float(K.get(k,d))
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items():b.inputs[q].default_value=v
    return m
GOLD=(1.0,.565,.14,1);SILV=(.86,.885,.92,1)
gold=mat('gold',**{'Base Color':GOLD,'Metallic':1,'Roughness':.13})
silver=mat('silver',**{'Base Color':SILV,'Metallic':1,'Roughness':.13})
glass=mat('glass',**{'Base Color':(1,1,1,1),'Roughness':0,'IOR':g('ior',1.22),'Transmission Weight':1})
def add(n,me,m,smooth=40):
    o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(smooth));return o
def lathe(n,pts,m,seg=128,smooth=40):
    if n=='bell':
        P_=pts+[];Q=[]
        for i in range(len(P_)-1):
            a,b,c_,d=[np.array(P_[max(0,min(len(P_)-1,i+k))],float) for k in(-1,0,1,2)]
            for t in np.linspace(0,1,6)[:-1]:q=.5*((2*b)+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(-a+3*b-3*c_+d)*t**3);Q.append((max(0,q[0]),q[1]))
        pts=Q+[P_[-1]]
    V=[];F=[];N=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in pts:V.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(N-1):F.append((i*N+k,j*N+k,j*N+k+1,i*N+k+1))
    me=bpy.data.meshes.new(n);me.from_pydata(V,[],F);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
    return add(n,me,m,smooth)
def rod(p,q,r,m,r2=None):
    p,q=Vector(p),Vector(q);d=q-p;bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(p+q)/2);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
    for f in o.data.polygons:f.use_smooth=True
    o.data.set_sharp_from_angle(angle=math.radians(40));return o
def orb(p,r,m,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=p);o=bpy.context.object;o.scale=s;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o

if what=='card':
    def rrect(w,h,r,n=14):
        P=[]
        for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
            for i in range(n+1):a=math.radians(a0+90*i/n);P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        return P
    def slab(n,pts,t,m,bev=.008,seg=3):
        # a flat shape in x,y with thickness t (z 0..t) and soft edges
        me=bpy.data.meshes.new(n);bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in pts]);e=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,vec=(0,0,t),verts=[x for x in e['geom'] if isinstance(x,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        if bev:
            ed=[x for x in bm.edges if len(x.link_faces)==2 and x.calc_face_angle(0)>math.radians(35)];bmesh.ops.bevel(bm,geom=ed,offset=bev,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
        bm.to_mesh(me);bm.free();return add(n,me,m)
    def stand(objs,loc,rot):
        e=bpy.data.objects.new('e',None);C.objects.link(e)
        for o in objs:o.parent=e
        e.location=loc;e.rotation_euler=[math.radians(q) for q in rot];return e
if what=='card':
    w,h=1.74,1.04
    def card(pic,loc,rot):
        im=bpy.data.images.load(os.path.join(HERE,pic));m=mat('face',**{'Roughness':.45,'Coat Weight':g('coat',.35),'Coat Roughness':.10,'Specular IOR Level':g('spec',.12)});t=m.node_tree;N=t.nodes.new;L=t.links.new
        tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.985/w,.985/h,1);mp.inputs['Location'].default_value=(.5,.5,0);L(tc.outputs['Object'],mp.inputs[0]);tx=N('ShaderNodeTexImage');tx.image=im;tx.extension='EXTEND';L(mp.outputs[0],tx.inputs[0]);b=t.nodes['Principled BSDF'];L(tx.outputs[0],b.inputs['Base Color']);L(tx.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=g('glow',.1)
        bodyc=slab('b',rrect(w,h,.115),.036,gold,.012);fc=slab('f',rrect(w-.034,h-.034,.10),.004,m,0);fc.location.z=.0345;stand([bodyc,fc],loc,rot)
    tl=g('tilt',80)
    card('card-pkr.png',(.0,.20,g('bz',.36)),(tl,0,0));card('card-aed.png',(0,-.02,g('fz',-.32)),(tl,0,0))
    # a gold stand
    st=slab('st',rrect(1.16,.56,.09),.17,gold,.03,5);st.location=(0,.06,-1.0)
    P2=bpy.data.objects.new('P2',None);C.objects.link(P2)
    for o in list(C.objects):
        if o.parent is None and o is not P2:o.parent=P2
    P2.rotation_euler=(0,0,math.radians(g('turn',-10)));ZOOM=1
# ---- the light: the same studio as widget/art/render.py
def panel(loc,w,h,rad,col=(1,1,1),edge=.55,tgt=(0,0,-.1)):
    m=bpy.data.materials.new('p');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    e=N('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=rad;o=N('ShaderNodeOutputMaterial');L(e.outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.scale=(w,h,1);p.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();p.data.materials.append(m);p.visible_camera=False;p.visible_shadow=False
w_,h_=1024,512;az=((np.arange(w_)+.5)/w_-.5)*2*np.pi;el=((np.arange(h_)+.5)/h_-.5)*np.pi;AZ,EL=np.meshgrid(az,el)
dx_=np.cos(EL)*np.sin(AZ);dy_=np.cos(EL)*np.cos(AZ);dz_=np.sin(EL)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));ga=lambda x,w:np.exp(-(x/w)**2)
def spot(v,a,b):
    v=np.array(v)/np.linalg.norm(v);return sst(a,b,dx_*v[0]+dy_*v[1]+dz_*v[2])
azr=AZ;E_=np.zeros((h_,w_,3))
def lit(L,c):
    global E_
    E_=E_+L[...,None]*np.array(c)
lit(g('dim',1)*(.05+.16*sst(-.1,1,dz_)),(1,.95,.88))
lit(g('key',4.2)*(.35+.65*sst(-.15,1.0,EL))*sst(.78,.12,np.abs(azr+2.30))*sst(-.95,-.10,EL)*sst(1.5,.8,EL),(1,.95,.88))
lit(g('strip',4.0)*sst(.17,.09,np.abs(azr-2.22))*sst(-.75,-.45,EL)*sst(1.0,.6,EL),(1,.93,.84))
lit(g('back',.5)*spot((.15,.80,.62),.62,.93),(1,.95,.88))
lit(g('topl',.9)*spot((0,-.15,1),.80,.97),(1,.95,.88))
lit(g('low',1.5)*(.085*sst(.05,-.4,dz_)+ga(dz_+.46,.24)*np.clip(.30-.34*dy_+.12*dx_,0,1)),(1,.76,.48));lit(.42*sst(.28,.88,dy_)*sst(.12,-.22,dz_),(1,.74,.44))
im_=bpy.data.images.new('env',w_,h_,float_buffer=True);px=np.ones((h_,w_,4),np.float32);px[...,:3]=E_;im_.pixels.foreach_set(px.ravel());im_.update()
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;wt=W.node_tree;et=wt.nodes.new('ShaderNodeTexEnvironment');et.image=im_
mp=wt.nodes.new('ShaderNodeMapping');tc=wt.nodes.new('ShaderNodeTexCoord');wt.links.new(tc.outputs['Generated'],mp.inputs[0]);mp.inputs['Rotation'].default_value=(0,0,-math.pi/2);wt.links.new(mp.outputs[0],et.inputs[0]);wt.links.new(et.outputs[0],wt.nodes['Background'].inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co
co.location=(0,-9.2,g('cz',1.5));cam.lens=g('lens',118);cam.sensor_width=36
co.rotation_euler=(Vector((0,0,g('tz',-.29)))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.max_bounces=16;c.transmission_bounces=12;c.glossy_bounces=8;c.blur_glossy=.2;c.sample_clamp_indirect=6
S.render.film_transparent=True;c.film_transparent_glass=True;S.render.image_settings.color_mode='RGBA'
S.render.resolution_x=S.render.resolution_y=res;S.render.filepath=out;S.render.image_settings.file_format='PNG';S.view_settings.view_transform='AgX';S.view_settings.exposure=g('exp',.2)
t=time.time();bpy.ops.render.render(write_still=True);print('time',round(time.time()-t))
