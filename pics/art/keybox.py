import bpy,bmesh,math,sys,numpy as np
from mathutils import Vector
from scipy import ndimage as nd
what,out=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def img(n,a,cs='sRGB'):
    h,w=a.shape[:2]
    if a.ndim==2:a=np.dstack([a]*3)
    i=bpy.data.images.new(n,w,h);i.colorspace_settings.name=cs;i.pixels.foreach_set(np.dstack([a,np.ones((h,w))]).astype(np.float32).ravel());i.pack();return i
def mat(n,col=(1,1,1),me=0,ro=.4,tex=None,metal=None,rough=None,bump=None,bs=.1,coat=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    def lk(a,s,cs='Non-Color'):
        x=t.nodes.new('ShaderNodeTexImage');x.image=img(n+s,a,cs);return x.outputs[0]
    if tex is not None:t.links.new(lk(tex,'c','sRGB'),b.inputs['Base Color'])
    if metal is not None:t.links.new(lk(metal,'m'),b.inputs['Metallic'])
    if rough is not None:t.links.new(lk(rough,'r'),b.inputs['Roughness'])
    if bump is not None:
        q=t.nodes.new('ShaderNodeBump');q.inputs['Strength'].default_value=1;q.inputs['Distance'].default_value=bs;t.links.new(lk(bump,'b'),q.inputs['Height']);t.links.new(q.outputs[0],b.inputs['Normal'])
    return m
GOLD=(.83,.52,.16)
def add(me,m,smooth=True):
    o=bpy.data.objects.new('o',me);S.collection.objects.link(o);me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def box(x0,x1,y0,y1,z0,z1,m,bev=0):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(x1-x0,y1-y0,z1-z0),verts=bm.verts);bmesh.ops.translate(bm,vec=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),verts=bm.verts);uv=bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops:l[uv].uv=((l.vert.co.x+3)/6,(l.vert.co.z+3)/6)
    me=bpy.data.meshes.new('b');bm.to_mesh(me);o=add(me,m,False)
    if bev:k=o.modifiers.new('b','BEVEL');k.width=bev;k.segments=3
    return o
def tube(pts,r,m,cyc=False,res=6):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*q,1)
    s.use_cyclic_u=cyc;s.use_smooth=True;o=bpy.data.objects.new('t',c);S.collection.objects.link(o);c.materials.append(m);return o
def area(loc,e,sz,col=(1,1,1),tgt=(0,0,0)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=sz;l.color=col;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
def cam(loc,tgt,sc,w,h):
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=sc;o=bpy.data.objects.new('c',c);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o);S.camera=o;S.render.resolution_x=w;S.render.resolution_y=h
def world(s=.5):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;g=t.nodes.new('ShaderNodeTexGradient');tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,math.radians(70),math.radians(-50));mp.inputs['Location'].default_value=(.5,0,0);r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.25;e[0].color=(.05,.05,.07,1);e[1].position=.8;e[1].color=(1,.93,.82,1);t.links.new(tc.outputs['Generated'],mp.inputs[0]);t.links.new(mp.outputs[0],g.inputs[0]);t.links.new(g.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],t.nodes['Background'].inputs[0]);t.nodes['Background'].inputs[1].default_value=s
def noise(n,sx,sy,seed):return (lambda a:(a-a.mean())/a.std())(nd.gaussian_filter(np.random.default_rng(seed).standard_normal((n,n)),(sy,sx),mode='wrap'))
def wood(n,seed,dark=1):
    a=noise(n,90,2.2,seed)*.5+noise(n,160,9,seed+1)*.7+noise(n,40,.9,seed+2)*.25;a=1/(1+np.exp(-a));c=np.dstack([(.20+.20*a)*dark,(.095+.115*a)*dark,(.045+.06*a)*dark]);return np.clip(c,0,1),a
if what=='tree':
    N=2400;y,x=np.mgrid[0:N,0:N]/(N-1)*2.2-1.1;th=np.arctan2(y,x);
    sh=1+.035*np.sin(th*2+.6)+.022*np.sin(3*th+2)+.012*np.sin(5*th+1)+.006*np.sin(9*th);r=np.hypot(x+.03,y-.02)/sh;r=r+.004*noise(N,45,45,3)
    # months: growth in hundreds; minus = fell
    G=[.9,.5,1.5,.35,.8,-.5,1.1,.6,1.9,.45,1.2,.9];W=np.array([.35+abs(g) if g>0 else .5 for g in G]);R0=.13;e=R0+np.cumsum(W)/W.sum()*(.90-R0)
    fine=.5+.5*np.sin(r*210+noise(N,60,60,5)*.5);base=np.dstack([.50+.10*fine,.285+.07*fine,.135+.04*fine])*(1-.35*np.clip(r,0,1)[...,None]**2)
    ray=np.exp(-((((th*57+noise(N,8,8,7)*.25)%1)-.5)/.05)**2)*.06*(r<.93);base-=ray[...,None]
    me=np.zeros((N,N));ro=np.full((N,N),.33);bu=fine*.02
    for g,q,p in zip(G,e,np.r_[R0,e[:-1]]):
        w_=.0075 if g>0 else .012;k=np.clip(1-(np.abs(r-q)-w_)/.0015,0,1)
        col=np.array([.90,.62,.22]) if g>0 else np.array([.07,.035,.02]);base=base*(1-k[...,None])+col*k[...,None]
        if g>0:me=np.maximum(me,k);bu+=k*.10
        else:bu-=k*.15;ro=ro*(1-k)+.7*k
    k=np.clip(1-(r-.045)/.003,0,1);base=base*(1-k[...,None])+np.array([.90,.62,.22])*k[...,None];me=np.maximum(me,k);bu+=k*.1
    ro=ro*(1-me)+.2*me;m=mat('w',tex=base,metal=me,rough=ro,bump=bu,bs=.03,coat=.5)
    A=np.linspace(0,2*np.pi,360,endpoint=False);ou=lambda t:.955*(1+.035*np.sin(t*2+.6)+.022*np.sin(3*t+2)+.012*np.sin(5*t+1)+.006*np.sin(9*t))
    P=[(ou(t)*math.cos(t)-.03,ou(t)*math.sin(t)+.02) for t in A];bm=bmesh.new();uv=bm.loops.layers.uv.new();f=bm.faces.new([bm.verts.new((a,b,.0)) for a,b in P])
    for l in f.loops:l[uv].uv=((l.vert.co.x+1.1)/2.2,(l.vert.co.y+1.1)/2.2)
    me_=bpy.data.meshes.new('t');bm.to_mesh(me_);add(me_,m,False)
    bark=mat('bk',(.07,.038,.02),0,.85);rng=np.random.default_rng(2);bm=bmesh.new();H=14;V=[]
    rid=nd.gaussian_filter1d(rng.standard_normal(360),1.3,mode='wrap');rid/=rid.std()
    for j in range(H+1):
        z=.004-.26*j/H;jit=nd.gaussian_filter1d(rng.standard_normal(360),1.5,mode='wrap');jit/=jit.std();o_=.0 if j==0 else .032+.016*rid+.007*jit-(.02 if j==1 else 0);V.append([bm.verts.new((a*(1+(o_ if np.isscalar(o_) else o_[i])),b*(1+(o_ if np.isscalar(o_) else o_[i])),z)) for i,(a,b) in enumerate(P)])
    for j in range(H):
        for i in range(360):bm.faces.new([V[j][i],V[j+1][i],V[j+1][(i+1)%360],V[j][(i+1)%360]])
    me_=bpy.data.meshes.new('b');bm.to_mesh(me_);add(me_,bark)
    tube([(a*1.004,b*1.004,.006) for a,b in P],.011,mat('g',GOLD,1,.22),True)
    world(.55);area((-2.2,2.6,3.6),150,1.6,(1,.95,.88));area((2.6,-1.5,2.4),45,2.5,(.85,.9,1));cam((0,-3.4,4.2),(0,-.03,-.06),2.3,1200,960)
elif what[:4]=='load':
    # brass weights on a plank: load60,120,99,75  (0 = paid). The heavier the sum, the more the plank bends
    import json;from bpy_extras.object_utils import world_to_camera_view
    V=[float(q) for q in what[4:].split(',')];n=len(V);N=2048;c,a=wood(N,4,1.0);wd=mat('w',tex=np.clip(c*np.array([1.15,.84,.66]),0,1),rough=.26+.1*(1-a),bump=a,bs=.003,coat=1);g=mat('g',GOLD,1,.20);gs=mat('gs',(.80,.50,.16),1,.27);dk=mat('dk',(.22,.11,.03),1,.4)
    L=2.0;B=min(.17,.17*sum(V)/max(1,sum(abs(q) for q in V)+.001)) if 0 else min(.18,sum(V)/354*.15);yb=lambda x:-B*(1-(x/L)**2)
    nx=90;bm=bmesh.new();uv=bm.loops.layers.uv.new();D0,D1,T=-.34,.34,.10;G=[]
    for q in range(nx+1):
        x=-L+2*L*q/nx;z=yb(x);G.append([bm.verts.new(p) for p in((x,D0,z),(x,D1,z),(x,D1,z-T),(x,D0,z-T))])
    for q in range(nx):
        for k in range(4):
            f=bm.faces.new([G[q][k],G[q][(k+1)%4],G[q+1][(k+1)%4],G[q+1][k]]);f.smooth=False
            for l in f.loops:l[uv].uv=((l.vert.co.x+3)/6,(l.vert.co.y+l.vert.co.z*1.0+3)/6)
    bm.faces.new(G[0][::-1]);bm.faces.new(G[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('p');bm.to_mesh(me);o=add(me,wd,False);q=o.modifiers.new('b','BEVEL');q.width=.018;q.segments=3;q.limit_method='ANGLE';q.angle_limit=.8
    tube([(-L+2*L*q/60,D0-.004,yb(-L+2*L*q/60)-T*.5) for q in range(1,60)],.009,g)
    for sx in(-1,1):
        box(sx*(L-.10)-.13,sx*(L-.10)+.13,-.30,.30,-.30,-.085,gs,.03)
        box(sx*(L-.10)-.19,sx*(L-.10)+.19,-.36,.36,-.36,-.30,gs,.02)
    def lathe(x,z,pr,m,k):
        bm=bmesh.new();M=96;rs=[[bm.verts.new((x+r*k*math.cos(t/M*2*math.pi),r*k*math.sin(t/M*2*math.pi),z+h*k)) for t in range(M)] for r,h in pr]
        for u,v in zip(rs,rs[1:]):
            for t in range(M):bm.faces.new([u[t],u[(t+1)%M],v[(t+1)%M],v[t]])
        bm.faces.new(rs[0][::-1]);bm.faces.new(rs[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('l');bm.to_mesh(me);o=add(me,m);q=o.modifiers.new('e','EDGE_SPLIT');q.split_angle=.7
    PR=[(.30,0),(.33,.02),(.335,.05),(.335,.50),(.325,.53),(.30,.55),(.20,.575),(.115,.60),(.085,.64),(.080,.69),(.10,.72),(.145,.755),(.168,.80),(.170,.84),(.150,.885),(.105,.915),(.05,.93),(.005,.932)]
    from scipy.interpolate import PchipInterpolator as PC
    kn=PR[6:];tt=np.linspace(0,1,len(kn));f1,f2=PC(tt,[q[0] for q in kn]),PC(tt,[q[1] for q in kn]);PR=PR[:6]+[(max(.001,float(f1(t))),float(f2(t))) for t in np.linspace(0,1,60)]
    mx=max(V);P_=[]
    for q,v in enumerate(V):
        x=-L+.16+(2*L-.32)*(q+.5)/n;z=yb(x);k=(.62+.50*(v/mx)**.6)*min(1,4/n) if v else 0;P_.append((x,z,k))
        if v:
            lathe(x,z,PR,gs,k)
            for h in(.09,.46):tube([(x+.337*k*math.cos(t/90*2*math.pi),.337*k*math.sin(t/90*2*math.pi),z+h*k) for t in range(90)],.008*k,g,True)
    world(.62);area((-2.4,-3.6,3.4),250,1.3,(1,.95,.88));area((3,-3.5,1),70,2.5,(.85,.9,1));cam((0,-6,1.75),(0,0,.22),4.5,1400,520);bpy.context.view_layer.update()
    pj=lambda p:[round(100*t,2) for t in(lambda c:(c.x,1-c.y))(world_to_camera_view(S,S.camera,Vector(p)))]
    json.dump([{'n':pj((x,-.335*k,z+.275*k)),'f':pj((x,-.34,z)),'k':k} for x,z,k in P_],open(out.replace('.png','.json'),'w'))
elif what[:3] in('fol','poc','pap','clp'):
    from scipy.spatial import cKDTree
    def leather(n,sc,seed):
        r=np.random.default_rng(seed);p=r.uniform(0,n,(int((n/sc)**2),2));g=np.stack(np.mgrid[0:n,0:n],-1).reshape(-1,2);d,_=cKDTree(p).query(g,k=2);e=(d[:,1]-d[:,0]).reshape(n,n)/sc;return nd.gaussian_filter(np.clip(e*1.6,0,1)**.7,1.1)
    def slab(x0,x1,y0,y1,z0,z1,r,m,bev=.02,flat=False):
        pts=[];
        for cx,cy,a in((x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)):pts+=[(cx+r*math.cos(math.radians(a+t)),cy+r*math.sin(math.radians(a+t))) for t in range(0,91,9)]
        bm=bmesh.new();uv=bm.loops.layers.uv.new();f=bm.faces.new([bm.verts.new((x,y,z0)) for x,y in pts]);e=bmesh.ops.extrude_face_region(bm,geom=[f])['geom'];bmesh.ops.translate(bm,vec=(0,0,z1-z0),verts=[v for v in e if isinstance(v,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        for f in bm.faces:
            for l in f.loops:l[uv].uv=((l.vert.co.x+3)/6,(l.vert.co.y+3)/6)
        me=bpy.data.meshes.new('s');bm.to_mesh(me);o=add(me,m,False);q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=5;q.limit_method='ANGLE';q.angle_limit=.9;return o
    g=mat('g',GOLD,1,.20)
    if what=='pap':
        N=1200;rng=np.random.default_rng(1);f_=nd.gaussian_filter(rng.standard_normal((N,N)),1.2);f_/=f_.std();f2=nd.gaussian_filter(rng.standard_normal((N,N)),60);f2/=f2.std();c=np.array([.90,.85,.74])*(1+.012*f_+.02*f2)[...,None];m=mat('p',tex=np.clip(c,0,1),rough=np.full((8,8),.75),bump=f_*.5+.5,bs=.004)
        gx,gy=60,80;bm=bmesh.new();uv=bm.loops.layers.uv.new();vs=[bm.verts.new((-1+2*i/gx,-1.4+2.8*j/gy,.05+.05*((i/gx-.5)*2)**2+.02*math.sin(j/gy*5))) for j in range(gy+1) for i in range(gx+1)]
        for j in range(gy):
            for i in range(gx):
                q=[j*(gx+1)+i,j*(gx+1)+i+1,(j+1)*(gx+1)+i+1,(j+1)*(gx+1)+i];f=bm.faces.new([vs[t] for t in q])
                for l,t in zip(f.loops,q):l[uv].uv=((t%(gx+1))/gx,(t//(gx+1))/gy)
        me=bpy.data.meshes.new('pp');bm.to_mesh(me);add(me,m);world(.8);area((-3,3,4),170,2,(1,.96,.9));cam((0,0,5),(0,0,0),2.8,600,840);S.camera.rotation_euler=(0,0,0)
    elif what=='clp':
        # one gold clip on a piece of rail: the rail repeats sideways
        tube([(-2,0,.12),(2,0,.12)],.070,g,res=12)
        slab(-.20,.20,-.34,.02,.02,.07,.05,g,.015);tube([(-.13,-.17,.085),(.13,-.17,.085)],.012,g)
        world(.6);area((-2.5,3,4),210,1.2,(1,.95,.88));area((3,-2,3),60,2.5,(.85,.9,1));cam((0,0,5),(0,0,0),1.0,500,350);S.camera.rotation_euler=(0,0,0);S.camera.data.ortho_scale=1.0
    else:
        N=2000;b1=leather(N,9,3);tone=noise(N,70,70,9)*.06;col=np.clip(np.array([.150,.016,.026])*(1+tone+.55*(b1-.6))[...,None],0,1);lt=mat('l',tex=col,rough=.46-.08*b1,bump=b1,bs=.0035,coat=.15);b2=nd.gaussian_filter(np.random.default_rng(4).standard_normal((N,N)),1.0);b2=(b2-b2.min())/(b2.max()-b2.min());lin=mat('li',tex=np.clip(np.array([.085,.012,.018])*(1+.5*(b2-.5))[...,None],0,1),rough=.85-.1*b2,bump=b2,bs=.001)
        gs=mat('gs',(.80,.50,.16),1,.27);Hh=1.22
        def corner(sx,sy,x,y,z):
            R=.27;q_=.09;pts=[(x-sx*R,y)]+[(x-sx*(q_-q_*math.sin(t)),y-sy*(q_-q_*math.cos(t))) for t in np.linspace(0,math.pi/2,10)]+[(x,y-sy*R)]+[(x-sx*(R*(1-t)+.10*math.sin(math.pi*t)*-1*0+ .0),y-sy*(R*t)) for t in ()]
            bm=bmesh.new();f=bm.faces.new([bm.verts.new((a,b,z)) for a,b in pts]);e=bmesh.ops.extrude_face_region(bm,geom=[f])['geom'];bmesh.ops.translate(bm,vec=(0,0,.035),verts=[v for v in e if isinstance(v,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('c');bm.to_mesh(me);o=add(me,gs,False);q=o.modifiers.new('b','BEVEL');q.width=.014;q.segments=3;q.limit_method='ANGLE'
        if what=='fol':
            for sx in(-1,1):
                a,b=sorted((sx*.035,sx*2.0));slab(a,b,-Hh,Hh,-.06,.05,.09,lt,.035);slab(a+.07,b-.07,-Hh+.07,Hh-.07,.05,.065,.05,lin,.012)
                xx=[a+.07,b-.07];tube([(xx[0]+.02,-Hh+.09,.07),(xx[1]-.02,-Hh+.09,.07),(xx[1]-.02,Hh-.09,.07),(xx[0]+.02,Hh-.09,.07)],.006,g,True);corner(sx,1,sx*2.005,Hh+.005,.035)
            slab(-.06,.06,-Hh,Hh,-.09,.0,.02,lt,.03)
        else:
            for sx in(-1,1):
                a,b=sorted((sx*.075,sx*2.0));slab(a,b,-Hh,-.30,.10,.17,.07,lt,.03);tube([(a+.06,-.365,.175),(b-.06,-.365,.175)],.008,g);corner(sx,-1,sx*2.005,-Hh-.005,.15)
        world(.62);area((-2.6,3.0,4.2),300,1.6,(1,.95,.88));area((3.2,-2,3),80,2.5,(.85,.9,1));cam((0,0,6),(0,0,0),4.2,1500,930);S.camera.rotation_euler=(0,0,0)
elif what[:3]=='hng':
    # one key in one box; small red tags hang down from it on short threads. hng6 = six tags
    import json,mathutils;from bpy_extras.object_utils import world_to_camera_view
    n=int(what[3:]);RX=mathutils.Matrix.Rotation(math.pi/2,3,'X');N=2048;c,a=wood(N,4,1.0);wd=mat('w',tex=np.clip(c*np.array([1.0,.76,.60]),0,1),rough=.28+.1*(1-a),bump=a,bs=.003,coat=.8);c2,a2=wood(N,11,1);wi=mat('wi',tex=np.clip(c2*np.array([.52,.44,.42]),0,1),rough=.5+.1*(1-a2),bump=a2,bs=.003)
    g=mat('g',GOLD,1,.20);gs=mat('gs',(.80,.50,.16),1,.28);th=mat('th',(.42,.012,.03),0,.6);en=mat('en',(.33,.008,.022),0,.25,coat=1)
    X,Z=.84,1.22
    box(-X,X,.20,.30,-Z,Z,wi)
    for z0,z1 in((Z-.02,Z+.10),(-Z-.10,-Z+.02)):box(-X-.10,X+.10,-.05,.28,z0,z1,wd,.025)
    for x0,x1 in((-X-.10,-X+.02),(X-.02,X+.10)):box(x0,x1,-.045,.28,-Z+.02,Z-.02,wd,.02)
    tube([(-X+.10,.185,Z-.10),(X-.10,.185,Z-.10),(X-.10,.185,-Z+.10),(-X+.10,.185,-Z+.10)],.009,g,True)
    def cyl(x,y,z,r1,r2,d,m,sg=96,bev=0):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=sg,radius1=r1,radius2=r2,depth=d);bmesh.ops.rotate(bm,matrix=RX,verts=bm.verts);bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts);me=bpy.data.meshes.new('c');bm.to_mesh(me);o=add(me,m,False)
        if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE'
        return o
    ring=lambda x,y,z,R,r,m=g:tube([(x+R*math.cos(q/64*2*math.pi),y,z+R*math.sin(q/64*2*math.pi)) for q in range(64)],r,m,True)
    K=1.28;T=1.0;cyl(0,.17,T,.105,.09,.05,gs,bev=.01);tube([(0,.17,T),(0,.02,T),(0,-.06,T-.03),(0,-.08,T-.08),(0,-.06,T-.13)],.028,g)
    Y=-.03;cz=T-.44
    for t in(90,210,330):
        q=math.radians(t);ring(.115*K*math.cos(q),Y,cz+.115*K*math.sin(q),.105*K,.034*K)
    ring(0,Y-.01,cz+.27*K*1.05,.062*K,.014*K);tube([(0,Y,cz-.16*K),(0,Y,cz-1.22)],.043*K,g)
    for z_,w_ in((cz-.225*K,.050),(cz-.295*K,.042),(cz-1.225,.030)):ring(0,Y,z_,w_*.55*K,.026*K)
    for z0,z1,w_ in((-1.20,-1.09,.33),(-1.05,-.95,.24),(-1.10,-1.03,.14)):box(.015,w_,Y-.03,Y+.03,cz+z0,cz+z1,g,.010)
    # threads hang straight down by their weight; the outer ones are pushed a little aside by the inner ones
    R=.150;AX=.150;A_=cz-.20;L=[(-.235,.45),(-.350,.83),(-.245,1.20)];Q=[(.255,.37),(.375,.75),(.290,1.12)]
    SL={0:[],1:[L[0]],2:[L[0],Q[0]],3:[L[0],L[1],Q[0]],4:[L[0],L[1],Q[0],Q[1]],5:[L[0],L[1],L[2],Q[0],Q[1]],6:L+Q,7:L+Q}[n];P_=[]
    for k,(x,d) in enumerate(SL):
        sx=-1 if x<0 else 1;z=A_-d;f=-.16 if d<.6 else -.11 if d<1 else -.06;p0=(sx*AX,-.075,A_+.005);p1=(x,f+.0,z+R+.045);ring(x,f,z+R+.022,.026,.008);bow=.05*abs(x-p0[0])
        tube([(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]+.02-p0[1])*t,p0[2]+(p1[2]-p0[2])*t) for t in np.linspace(0,1,20)],.0095,th)
        cyl(x,f+.015,z,R,R,.035,en,bev=.007);ring(x,f,z,R,.0135);P_.append((x,z))
    for sx in(-1,1):
        if any((x<0)==(sx<0) for x,_ in SL):tube([(sx*AX+.040*math.cos(q/30*2*math.pi)*0,Y-.0+.055*math.cos(q/30*2*math.pi),A_+.038+.055*math.sin(q/30*2*math.pi)) for q in range(30)],.0125,th,True)
    world(.55);area((-2.3,-4,3.2),235,1.3,(1,.95,.87));area((3,-3.5,.3),60,2.5,(.85,.9,1));cam((0,-6,.25),(0,0,0),2.72,720,1000);bpy.context.view_layer.update()
    json.dump([[round(100*t,2) for t in(lambda c:(c.x,1-c.y))(world_to_camera_view(S,S.camera,Vector((x,.02,z))))] for x,z in P_],open(out.replace('.png','.json'),'w'))
elif what[:3]=='one':
    # one key on one board; every unpaid bill is a red tag on a thread. one6 = six tags
    import json,mathutils;from bpy_extras.object_utils import world_to_camera_view
    n=int(what[3:]);RX=mathutils.Matrix.Rotation(math.pi/2,3,'X');N=2048;c,a=wood(N,4,1.0);wd=mat('w',tex=np.clip(c*np.array([1.0,.76,.60]),0,1),rough=.28+.1*(1-a),bump=a,bs=.003,coat=.8);c2,a2=wood(N,11,1);wi=mat('wi',tex=np.clip(c2*np.array([.52,.44,.42]),0,1),rough=.5+.1*(1-a2),bump=a2,bs=.003)
    g=mat('g',GOLD,1,.20);gs=mat('gs',(.80,.50,.16),1,.28);th=mat('th',(.42,.012,.03),0,.6);en=mat('en',(.33,.008,.022),0,.25,coat=1)
    X,Z=2.02,1.13
    box(-X,X,.20,.30,-Z,Z,wi)
    for z0,z1 in((Z-.02,Z+.10),(-Z-.10,-Z+.02)):box(-X-.10,X+.10,-.05,.28,z0,z1,wd,.025)
    for x0,x1 in((-X-.10,-X+.02),(X-.02,X+.10)):box(x0,x1,-.045,.28,-Z+.02,Z-.02,wd,.02)
    tube([(-X+.10,.185,Z-.10),(X-.10,.185,Z-.10),(X-.10,.185,-Z+.10),(-X+.10,.185,-Z+.10)],.009,g,True)
    def cyl(x,y,z,r1,r2,d,m,sg=96,bev=0):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=sg,radius1=r1,radius2=r2,depth=d);bmesh.ops.rotate(bm,matrix=RX,verts=bm.verts);bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts);me=bpy.data.meshes.new('c');bm.to_mesh(me);o=add(me,m,False)
        if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE'
        return o
    ring=lambda x,y,z,R,r,m=g:tube([(x+R*math.cos(q/64*2*math.pi),y,z+R*math.sin(q/64*2*math.pi)) for q in range(64)],r,m,True)
    cyl(0,.17,.86,.10,.085,.05,gs,bev=.01);tube([(0,.17,.86),(0,.02,.86),(0,-.05,.83),(0,-.07,.78),(0,-.05,.735)],.026,g)
    Y=-.03;cz=.50
    for t in(90,210,330):
        q=math.radians(t);ring(.115*math.cos(q),Y,cz+.115*math.sin(q),.105,.032)
    ring(0,Y-.01,.725,.062,.014)
    tube([(0,Y,cz-.16),(0,Y,-.46)],.043,g)
    for z_,w_ in((cz-.225,.050),(cz-.295,.042),(-.465,.030)):ring(0,Y,z_,w_*.55,.026)
    for z0,z1,w_ in((-.44,-.35,.25),(-.315,-.24,.18),(-.35,-.30,.10)):box(.015,w_,Y-.026,Y+.026,z0,z1,g,.009)
    R=.265;SL={0:[],1:[(-.72,-.22)],2:[(-.78,-.25),(.84,-.25)],3:[(-.80,-.02),(-.62,-.72),(.86,-.25)],4:[(-.85,.02),(-.66,-.70),(.90,.02),(.72,-.70)],5:[(-1.38,.10),(-.72,-.18),(-1.12,-.70),(.95,.02),(.76,-.70)],6:[(-1.44,.22),(-1.24,-.50),(-.60,-.68),(1.44,.22),(1.24,-.50),(.64,-.70)],7:[(-1.45,.18),(-.78,.0),(-1.28,-.58),(-.60,-.74),(1.45,.10),(.82,-.06),(1.08,-.72)]}[n];P_=[]
    for k,(x,z) in enumerate(SL):
        sx=-1 if x<0 else 1;b=math.radians(210 if x<0 else 330);p0=(.115*math.cos(b)+sx*.02,-.06,cz+.115*math.sin(b)-.02);p1=(x-sx*.02,.03,z+R+.055);L_=math.hypot(p1[0]-p0[0],p1[2]-p0[2])
        tube([(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t-.02*math.sin(math.pi*t),p0[2]+(p1[2]-p0[2])*t-.10*L_*math.sin(math.pi*t)) for t in np.linspace(0,1,24)],.011,th)
        ring(x,.03,z+R+.03,.035,.011);cyl(x,.05,z,R,R,.045,en,bev=.008);ring(x,.03,z,R,.021);ring(x,.022,z,R-.05,.005)
        P_.append((x,z))
    world(.55);area((-2.3,-4,3.2),235,1.3,(1,.95,.87));area((3,-3.5,.3),60,2.5,(.85,.9,1));cam((0,-6,.25),(0,0,0),4.36,1400,810);bpy.context.view_layer.update()
    json.dump([[round(100*t,2) for t in(lambda c:(c.x,1-c.y))(world_to_camera_view(S,S.camera,Vector((x,.02,z))))] for x,z in P_],open(out.replace('.png','.json'),'w'))
elif what[:5]=='spike':
    # the brass spike of an old office: every paper on it is a bill
    n=int(what[5:]);g=mat('g',GOLD,1,.18);gs=mat('gs',(.80,.50,.16),1,.27);rng=np.random.default_rng(5)
    def lathe(pr,m):
        bm=bmesh.new();M=128;rs=[[bm.verts.new((r*math.cos(t/M*2*math.pi),r*math.sin(t/M*2*math.pi),h)) for t in range(M)] for r,h in pr]
        for u,v in zip(rs,rs[1:]):
            for t in range(M):bm.faces.new([u[t],u[(t+1)%M],v[(t+1)%M],v[t]])
        bm.faces.new(rs[0][::-1]);bm.faces.new(rs[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('l');bm.to_mesh(me);o=add(me,m);q=o.modifiers.new('e','EDGE_SPLIT');q.split_angle=.7
    lathe([(.62,0),(.66,.02),(.66,.06),(.60,.085),(.35,.11),(.12,.15),(.06,.20),(.045,.26)],gs);tube([(0,0,.2),(0,0,1.25)],.022,g);bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=40,radius1=.022,radius2=.001,depth=.22);bmesh.ops.translate(bm,vec=(0,0,1.36),verts=bm.verts);me=bpy.data.meshes.new('t');bm.to_mesh(me);add(me,g)
    for k in range(n):
        W,H=.62,.98;T=np.ones((780,500,3))*np.array([.93,.89,.80])*(1-.03*(k%3));T+=nd.gaussian_filter(rng.standard_normal((780,500)),3)[...,None]*.02
        ink=np.array([.16,.15,.17]);rw=lambda y0,y1,x0,x1:T.__setitem__((slice(780-y1,780-y0),slice(x0,x1)),ink)
        rw(60,84,60,300);rw(108,118,60,210)
        for r in range(7):rw(190+r*44,199+r*44,60,int(rng.integers(200,330)));rw(190+r*44,199+r*44,390,440)
        rw(530,534,60,440);rw(575,605,60,190);rw(575,605,330,440);m=mat('pp%d'%k,tex=np.clip(T,0,1),rough=np.full((8,8),.8))
        z=.30+.13*k+.0;an=rng.uniform(-.38,.38)+(.15 if k%2 else -.15);ux,uy=rng.uniform(-.06,.06),rng.uniform(-.02,.12);gx,gy=26,36;bm=bmesh.new();uv=bm.loops.layers.uv.new();vs=[]
        cu=rng.uniform(.03,.10);tw=rng.uniform(-.06,.06)
        for j in range(gy+1):
            for i_ in range(gx+1):
                u,v=i_/gx,j/gy;px,py=(u-.5)*W*1.5+ux,(v-.5)*H*1.5+uy;r=math.hypot(px,py);zz=z+.10*math.exp(-(r/.10)**2)+cu*(2*abs(v-.5))**2.2*(1 if k%2 else -.55)+tw*(u-.5)*(v-.5)*2;vs.append(bm.verts.new((px*math.cos(an)-py*math.sin(an),px*math.sin(an)+py*math.cos(an),zz)))
        for j in range(gy):
            for i_ in range(gx):
                q=[j*(gx+1)+i_,j*(gx+1)+i_+1,(j+1)*(gx+1)+i_+1,(j+1)*(gx+1)+i_];f=bm.faces.new([vs[t] for t in q])
                for l,t in zip(f.loops,q):l[uv].uv=((t%(gx+1))/gx,(t//(gx+1))/gy)
        me=bpy.data.meshes.new('pp');bm.to_mesh(me);add(me,m)
    world(.75);area((-2.4,-2.6,4),210,1.2,(1,.95,.88));area((3,-2.5,1.5),50,2.5,(.85,.9,1));cam((0,-4.6,3.3),(0,0,.55),2.5,1000,800)
elif what[:4] in('rail','bare'):
    # a slim rail with n hooks; simple keys hang free below it. rail5 = with keys, bare5 = hooks only
    n=int(what[4:]);N=2048;c,a=wood(N,4,1.0);wd=mat('w',tex=np.clip(c*np.array([1.05,.78,.62]),0,1),rough=.26+.1*(1-a),bump=a,bs=.003,coat=1);g=mat('g',GOLD,1,.20);gs=mat('gs',(.80,.50,.16),1,.30)
    import mathutils;RX=mathutils.Matrix.Rotation(math.pi/2,3,'X')
    def cyl(x,y,z,r1,r2,d,m,sg=96,bev=0):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=sg,radius1=r1,radius2=r2,depth=d);bmesh.ops.rotate(bm,matrix=RX,verts=bm.verts);bmesh.ops.translate(bm,vec=(x,y,z),verts=bm.verts);me=bpy.data.meshes.new('c');bm.to_mesh(me);o=add(me,m,False)
        if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3;q.limit_method='ANGLE'
        return o
    Hh=.17;L=2.02;R=.17
    pts=[(L-R+R*math.cos(t),R*math.sin(t)) for t in np.linspace(-math.pi/2,math.pi/2,24)]+[(-L+R+R*math.cos(t),R*math.sin(t)) for t in np.linspace(math.pi/2,1.5*math.pi,24)]
    bm=bmesh.new();uv=bm.loops.layers.uv.new();f=bm.faces.new([bm.verts.new((x,-.06,z)) for x,z in pts]);e=bmesh.ops.extrude_face_region(bm,geom=[f])['geom'];bmesh.ops.translate(bm,vec=(0,.14,0),verts=[v for v in e if isinstance(v,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces:
        for l in f.loops:l[uv].uv=((l.vert.co.x+3)/6,(l.vert.co.z+3)/6+.1)
    me=bpy.data.meshes.new('r');bm.to_mesh(me);o=add(me,wd,False);q=o.modifiers.new('b','BEVEL');q.width=.02;q.segments=4;q.limit_method='ANGLE'
    tube([(x*.984,-.062,z*.80) for x,z in pts],.0085,g,True)
    for i in range(n):
        x=-L+2*L*(i+.5)/n;cyl(x,-.07,0,.075,.066,.03,gs,bev=.006)
        tube([(x,-.06,.0),(x,-.15,.0),(x,-.185,-.012),(x,-.20,-.04),(x,-.19,-.072),(x,-.165,-.085)],.018,g)
        if what[:4]=='rail':
            Y=-.17;cz=-.36
            tube([(x+.052*math.cos(q/40*2*math.pi),Y,-.115+.052*math.sin(q/40*2*math.pi)) for q in range(40)],.011,g,True)
            # bow: a coin with a raised rim, the number is written on it in the app
            cyl(x,Y,cz,.205,.205,.034,gs,bev=.008);tube([(x+.195*math.cos(q/96*2*math.pi),Y-.012,cz+.195*math.sin(q/96*2*math.pi)) for q in range(96)],.019,g,True);tube([(x+.155*math.cos(q/96*2*math.pi),Y-.019,cz+.155*math.sin(q/96*2*math.pi)) for q in range(96)],.0045,g,True)
            tube([(x,Y,cz-.20),(x,Y,-1.06)],.033,g)
            for z_ in(cz-.235,cz-.285):cyl(x,Y,z_,.05,.05,.05,g) if 0 else tube([(x+.030*math.cos(q/30*2*math.pi),Y+.030*math.sin(q/30*2*math.pi),z_) for q in range(30)],.021,g,True)
            for z0,z1,w_ in((-1.045,-.975,.155),(-.945,-.885,.115),(-.98,-.94,.07)):box(x+.01,x+w_,Y-.019,Y+.019,z0,z1,g,.006)
    world(.62);area((-2.4,-4,3.2),240,1.3,(1,.95,.88));area((3,-3.5,-.5),70,2.5,(.85,.9,1));area((0,-5,-2.5),40,3);cam((0,-6,-.45),(0,0,-.45),4.16,1400,470)
elif what[:3] in('sil','gld'):
    # a moon: sil = the real one (stone, lit by a sun from the side), gld = dark glass with polished gold. Number = how full, 0..100
    F=float(what[3:])/100;bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=256,v_segments=128,radius=1);me=bpy.data.meshes.new('m');bm.to_mesh(me);uv=me.uv_layers.new()
    for l in me.loops:
        v=me.vertices[l.vertex_index].co;uv.data[l.index].uv=((v.x*.999+1)/2,(v.z*.999+1)/2)
    N=2000;yy,xx=np.mgrid[0:N,0:N]/(N-1)*2-1;rr=np.hypot(xx,yy);yz=-np.sqrt(np.clip(1-rr**2,0,1));P=np.stack([xx,yz,yy])
    def n3(fr,seed):
        v=np.random.default_rng(seed).standard_normal((48,48,48)).astype(np.float32);return nd.map_coordinates(v,[(P[i]*fr+24).ravel() for i in range(3)],order=3,mode='wrap').reshape(N,N)
    if what[:3]=='sil':
        rng=np.random.default_rng(12);H=sum(n3(f,s)*a for f,s,a in((6,2,.010),(14,3,.007),(23,4,.005)));br=np.zeros((N,N))
        for q in range(5200):
            v=rng.standard_normal(3);v/=np.linalg.norm(v)
            if v[1]>.1:continue
            R=min(.13,.006+rng.pareto(2.0)*.0060);x0,y0=(v[0]+1)/2*N,(v[2]+1)/2*N;w=int(R*N*.8)+3;a,b,c_,d_=max(0,int(y0)-w),min(N,int(y0)+w),max(0,int(x0)-w),min(N,int(x0)+w)
            if b<=a or d_<=c_:continue
            D=np.arccos(np.clip(P[0,a:b,c_:d_]*v[0]+P[1,a:b,c_:d_]*v[1]+P[2,a:b,c_:d_]*v[2],-1,1))/R;s_=min(1,R/.06)
            H[a:b,c_:d_]+=np.where(D<1,(D**2-1)*.42,0)*R+np.exp(-((D-1)/.22)**2)*R*.16
            if R>.05:H[a:b,c_:d_]+=np.exp(-(D/.16)**2)*R*.12
        for v,R in(((.25,-.75,-.60),.05),((-.45,-.80,.10),.04),((.55,-.72,.42),.03)):
            v=np.array(v)/np.linalg.norm(v);D=np.arccos(np.clip(np.tensordot(v,P,1),-1,1))/R;an=np.arctan2(yy-v[2],xx-v[0]);ra=np.abs(np.sin(an*7+1.3*np.sin(an*3)))**9;br+=np.exp(-D/5)*(.35+.65*ra)*(D>1)+(D<=1)*.5
        ma=1/(1+np.exp(-(n3(2.0,31)*2.6+.5*n3(5,32)-.5)));t=.80-.40*ma+.045*n3(12,33)+.03*n3(23,35)+.22*br;H-=ma*.02;t=np.clip(t,.1,1);m=mat('m',tex=np.dstack([t*1.0,t*.93,t*.80]),rough=np.full((N,N),.95),bump=H,bs=1.0);add(me,m)
        w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.25,.38,.75,1);w.node_tree.nodes['Background'].inputs[1].default_value=.10
        ang=math.acos(2*F-1);l=bpy.data.lights.new('s','SUN');l.energy=8.5 if F<.5 else 6.2;l.angle=.01;l.color=(1,.95,.86);o=bpy.data.objects.new('s',l);d=Vector((math.sin(ang),-math.cos(ang),.10 if F<.97 else .25));o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
    else:
        b=np.sqrt(np.clip(1-yy**2,0,1));ed=b*(1-2*F);k=np.clip((xx-ed)/.006+.5,0,1);rim=np.exp(-((xx-ed)/.012)**2);eng=.5+.5*np.sin(np.hypot(xx-.9,yy*1.0)*170);eng=np.clip((eng-.5)*6+.5,0,1)
        col=np.array([.90,.60,.20])*k[...,None]+np.array([.012,.03,.085])*(1-k[...,None]);m=mat('m',tex=col,metal=k,rough=.17*k+.10*(1-k),bump=k*.5+rim*.5-eng*k*.05,bs=.03,coat=1);add(me,m)
        world(.7);area((-2.4,-3.6,3),330,1.3,(1,.95,.87));area((3,-3,-1.5),90,2.5,(.8,.87,1))
    cam((0,-5,0),(0,0,0),2.04,760,760)
elif what in('moon','dark'):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=256,v_segments=128,radius=1);me=bpy.data.meshes.new('m');bm.to_mesh(me);uv=me.uv_layers.new()
    for l in me.loops:
        v=me.vertices[l.vertex_index].co;uv.data[l.index].uv=((v.x+1)/2,(v.z+1)/2)
    N=1600;rng=np.random.default_rng(8);H=noise(N,60,60,1)*.05+noise(N,14,14,2)*.018+noise(N,3,3,3)*.006;yy,xx=np.mgrid[0:N,0:N]
    for _ in range(190):
        cx,cy=rng.uniform(0,N,2);R=min(120,10+rng.pareto(2.1)*13);d=np.hypot(xx-cx,yy-cy)/R;H+=np.where(d<1,(d**2-1)*.10,0)*min(1,R/45)+np.exp(-((d-1)/.14)**2)*.05*min(1,R/45)
    mare=1/(1+np.exp(-(noise(N,120,120,21)*2.2-.6)));
    if what=='moon':m=mat('m',tex=np.dstack([.93-.20*mare,.66-.20*mare,.27-.10*mare]),me=.85,rough=.34+.16*mare,bump=H,bs=.16)
    else:m=mat('m',(.03,.045,.085),.3,.55,bump=H,bs=.12)
    add(me,m);world(.75 if what=='moon' else .35);area((-3,-4,3),420 if what=='moon' else 60,2,(1,.94,.84));area((3,-4,-1),70 if what=='moon' else 25,3);cam((0,-5,0),(0,0,0),2.1,900,900)
S.render.engine='CYCLES';S.cycles.samples=72 if what[:4] in('rail','bare','hng0','hng3','hng6','load','spik','one0','one3','one6') else 48;S.cycles.use_denoising=True;S.render.film_transparent=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.color_mode='RGBA';S.render.filepath=out;bpy.ops.render.render(write_still=True)
