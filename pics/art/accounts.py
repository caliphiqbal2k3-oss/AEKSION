import bpy,bmesh,math,sys,random,numpy as np
from mathutils import Vector
LT=sys.argv[4] if len(sys.argv)>4 else 'A'
out,name,HH=sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else .70
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=bpy.context.collection;random.seed(3);rs=np.random.RandomState(3)
WW=3.66;hw,hh=WW/2-.02,HH/2-.02;big=HH>1;LX=-1.47 if not big else -1.38;LY=0 if not big else hh-.42
if name[:2]=='ic':LX=LY=0
def M(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    for q,v in k.items():b.inputs[q].default_value=v
    return m
def met(c,r):return M('m',**{'Base Color':(*c,1),'Metallic':1,'Roughness':r})
gold=met((1,.64,.22),.27);silver=met((.78,.80,.84),.2)
def rr(w,h,r,k=14):
    o=[]
    for cx,cy,a in((w-r,h-r,0),(r-w,h-r,90),(r-w,r-h,180),(w-r,r-h,270)):
        for i in range(k+1):t=math.radians(a+90*i/k);o.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return o
def cur(P,cyc,z,m,ex=0,bev=0,fill=False,rot=0,dx=0,dy=0):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='2D' if fill else '3D';sp=cu.splines.new('POLY');sp.points.add(len(P)-1)
    for q,a in zip(sp.points,P):q.co=(a[0],a[1],a[2] if len(a)>2 else 0,1)
    sp.use_cyclic_u=cyc;cu.bevel_depth=bev;cu.bevel_resolution=5
    if fill:cu.fill_mode='BOTH';cu.extrude=ex
    o=bpy.data.objects.new('c',cu);C.objects.link(o);o.location=(dx,dy,z);o.rotation_euler[2]=rot;cu.materials.append(m);return o
NX=1464;NY=int(NX*HH/WW);yy,xx=np.mgrid[0:NY,0:NX];X=((xx+.5)/NX-.5)*WW;Y=((yy+.5)/NY-.5)*HH;R=np.hypot(X-LX,Y-LY);T=np.arctan2(Y-LY,X-LX)
def tex(m,a,sock,cs,bump=None):
    t=m.node_tree;i=bpy.data.images.new('i',NX,NY,float_buffer=True);i.colorspace_settings.name=cs;p=np.ones((NY,NX,4),np.float32);p[...,:3]=a if a.ndim==3 else a[...,None];i.pixels.foreach_set(p.ravel());i.update()
    n=t.nodes.new('ShaderNodeTexImage');n.image=i;n.extension='EXTEND';tc=t.nodes.new('ShaderNodeTexCoord');g=t.nodes.new('ShaderNodeNewGeometry');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/WW,1/HH,1);mp.inputs['Location'].default_value=(.5,.5,0);t.links.new(g.outputs['Position'],mp.inputs[0]);t.links.new(mp.outputs[0],n.inputs[0]);B=t.nodes['Principled BSDF']
    if bump:
        b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.02;t.links.new(n.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],B.inputs['Normal'])
    else:t.links.new(n.outputs[0],B.inputs[sock])
def blur(a,sx,sy):
    fx=np.fft.fftfreq(a.shape[1]);fy=np.fft.fftfreq(a.shape[0]);return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*((fx*sx)**2+(fy[:,None]*sy)**2))))
def noise(sx,sy):
    a=blur(rs.normal(0,1,(NY,NX)),sx,sy);return (a-a.mean())/a.std()
def letter(ch,m,sz=.52):
    c=bpy.data.curves.new('t','FONT');c.body=ch;c.font=bpy.data.fonts.load('/home/claude/art/pf.ttf');c.size=sz;c.align_x='CENTER';c.extrude=.010;c.bevel_depth=.013;c.bevel_resolution=3;o=bpy.data.objects.new('t',c);C.objects.link(o);c.materials.append(m);bpy.context.view_layer.update();b=[Vector(v) for v in o.bound_box];cx=(b[0].x+b[6].x)/2;cy=(b[0].y+b[6].y)/2;o.location=(LX-cx,LY-cy,.135)
def circle(r,k=72):return [(r*math.cos(2*math.pi*i/k),r*math.sin(2*math.pi*i/k)) for i in range(k)]
rad=.19 if not big else .24
def plate(col,h,rim,met_=.5,rough=.28,bump=.35,shade=(.6,.55)):
    m=M('e',**{'Base Color':(*col,1),'Metallic':met_,'Roughness':rough,'Coat Weight':1,'Coat Roughness':.03});v=1-.35*np.clip((X+.2)/2.4,0,1);tex(m,((shade[0]+shade[1]*h)*v)[...,None]*np.array(col),'Base Color','Linear Rec.709');tex(m,h,0,'Non-Color',bump)
    cur(rr(hw-.02,hh-.02,rad-.02),True,.05,m,.05,.005,True);cur(rr(hw-.015,hh-.015,rad-.015),True,.10,rim,0,.019)
    cur(rr(hw-.065,hh-.065,rad-.06),True,.108,rim,0,.0045)
def inlay(f,m,w=.006):
    P=[(f(y),y) for y in np.linspace(-hh+.07,hh-.07,40)];cur(P,False,.108,m,0,w)
fade=np.clip(1.15-R/1.5,.10,1)
from scipy.spatial import cKDTree
def cells(px,py,P):
    d,_=cKDTree(P).query(np.stack([px.ravel(),py.ravel()],1),k=2);return (d[:,1]-d[:,0]).reshape(px.shape)
def leather(col,pad=.05):
    col=np.array(col);k=NX/WW;n1=noise(.05*k,.05*k);n2=noise(.05*k,.05*k);big1=noise(.16*k,.16*k);big2=noise(.16*k,.16*k);low=noise(.35*k,.25*k);fine=noise(1.1,1.1)
    qx=np.abs(X)-(hw-rad);qy=np.abs(Y)-(hh-rad);de=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad);edge=np.exp(-np.clip(de,0,9)/.055)
    def grid(sx,sy,jit,br=0):
        o=[]
        for a,y in enumerate(np.arange(-HH/2-sy,HH/2+2*sy,sy)):
            for x in np.arange(-WW/2-sx,WW/2+2*sx,sx):o.append((x+(a%2)*sx*.5+rs.uniform(-jit,jit)*sx,y+rs.uniform(-jit,jit)*sy))
        return np.array(o)
    if LT=='A':
        g=cells(X+.006*n1,Y+.006*n2,grid(.034,.030,.45));h=np.clip(g/.013,0,1)**.7
        w=cells(X+.09*big1,Y*.8+.09*big2,grid(.62,.20,.5));mk=np.clip(noise(.22*k,.10*k)*.9-.15,0,1);cr=np.exp(-(w/.007)**2)*mk*.55;soft=np.exp(-(w/.045)**2)*mk
        H=.55*h+.05*fine-.45*cr-.30*soft+.12*big1;tone=(.66+.46*h)*(1+.20*low+.13*n1+.05*big2)*(1-.30*cr-.14*soft)*(1-.52*edge)*(1+.10*np.clip(-low,0,1));bump,ro,coat=.95,.50,.12
    elif LT=='B':
        g=cells(X+.012*n1+.02*big1,Y+.007*n2+.012*big2,grid(.215,.142,.085));h=1-np.exp(-g/.024);rid=.5+.5*np.sin(X*70+3*n1)
        H=h+.03*rid*h+.05*n1;tone=(.34+.84*h)*(1+.12*low)*(1-.45*edge);bump,ro,coat=.62,.34,.5
    else:
        u=(X+Y)*.7071+.0016*n1;v=(X-Y)*.7071+.0016*n2;a=np.abs(np.sin(u*np.pi/.021));b=np.abs(np.sin(v*np.pi/.021));brk=np.clip(.6+.6*noise(3,3),0,1)
        H=np.maximum(a**.8,b**.8*brk)+.05*fine;tone=(.68+.62*H)*(1+.10*low+.05*n1)*(1-.40*edge);bump,ro,coat=.9,.38,.25
    H=(H-H.min())/(H.max()-H.min());m=M('l',**{'Roughness':ro,'Specular IOR Level':.5,'Coat Weight':coat,'Coat Roughness':.22});tex(m,np.clip(tone,0.05,2)[...,None]*col,'Base Color','Linear Rec.709');tex(m,H,0,'Non-Color',bump);return m
def metalbar(col,kind):
    # coloured metal, every wallet its own finish
    col=np.array(col);low=noise(70,50);fine=noise(1,1);ro=.30;bump=.6;streak=noise(70,.7)
    qx=np.abs(X)-(hw-rad);qy=np.abs(Y)-(hh-rad);de=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad);edge=np.exp(-np.clip(de,0,9)/.07)
    def pts(sp,jit):return np.array([(x+(a%2)*sp*.5+rs.uniform(-jit,jit)*sp,y+rs.uniform(-jit,jit)*sp) for a,y in enumerate(np.arange(-HH/2-sp,HH/2+2*sp,sp*.866)) for x in np.arange(-WW/2-sp,WW/2+2*sp,sp)])
    if kind=='hammer':
        d,_=cKDTree(pts(.088,.28)).query(np.stack([X.ravel(),Y.ravel()],1),k=1);d=d.reshape(X.shape);H=blur(np.clip((d/.062)**2,0,1.35),3,3);tone=.80+.24*np.clip(H,0,1);ro=.33;bump=.50
    elif kind=='perl':
        sp=.118;tone=np.ones_like(X);H=np.zeros_like(X)
        for a,y in enumerate(np.arange(HH/2+sp,-HH/2-sp,-sp*.74)):
            for x in np.arange(-WW/2-sp,WW/2+sp,sp*.74):
                x0,x1=np.searchsorted(X[0],[x-sp*.62,x+sp*.62]);y0,y1=np.searchsorted(Y[:,0],[y-sp*.62,y+sp*.62])
                if x1<=x0 or y1<=y0:continue
                dx=X[y0:y1,x0:x1]-x;dy=Y[y0:y1,x0:x1]-y;r_=np.hypot(dx,dy)/(sp*.60);k_=r_<1;t_=np.arctan2(dy,dx);sh=.80+.28*np.abs(np.cos(t_-.9))**3+.05*np.sin(r_*34)-.35*np.clip(r_-.90,0,1)*10*.5
                tone[y0:y1,x0:x1][k_]=sh[k_];H[y0:y1,x0:x1][k_]=(.5+.5*np.sin(r_*34))[k_]*.35+.5*(1-r_[k_]**6)
        tone=.98+(tone-1)*1.05;bump=.24;ro=.34
    elif kind=='damask':
        w1=noise(95,30);w2=noise(38,16);u=Y*40+2.4*w1+.75*w2;r_=.5+.5*np.sin(u*2.6);H=1/(1+np.exp(-(r_-.5)*5));tone=.60+.66*H+.04*streak;bump=.20;ro=.36
    elif kind=='stud':
        sp=.040;a=(X+Y)*.7071/sp;b=(X-Y)*.7071/sp;fa=np.abs(a-np.round(a))*2;fb=np.abs(b-np.round(b))*2;H=1-np.maximum(fa,fb);tone=.68+.52*H;bump=.52;ro=.34
    elif kind=='sun':
        T_=np.arctan2(Y+.05,X+.45);R_=np.hypot(X+.45,Y+.05);H=.5+.5*blur(rs.normal(0,1,(1,4096)),2.2,.1).ravel()[((T_+np.pi)/(2*np.pi)*4095).astype(int)]*2.2;H=np.clip(H,0,1);tone=.70+.45*np.abs(np.cos(T_*1.5))**2*np.clip(R_*2,0,1)+.22*(H-.5);bump=.14;ro=.30
    else:
        sc=np.clip(noise(26,.6)-1.6,0,1);H=np.clip(.5+.20*streak+.5*sc,0,1);tone=(.86+.075*streak+.05*noise(200,.5)+.05*low+.10*sc);bump=.13;ro=.36
    tone=np.clip(tone*(1+.07*low)*(1-.42*edge),.06,1.7);H=(H-H.min())/(H.max()-H.min())
    m=M('wm',**{'Metallic':.92,'Roughness':ro,'Coat Weight':.25,'Coat Roughness':.12});tex(m,np.clip(tone[...,None]*col,0,1),'Base Color','Linear Rec.709');tex(m,H,0,'Non-Color',bump)
    cur(rr(hw-.02,hh-.02,rad-.02),True,.05,m,.05,.012,True);cur(rr(hw-.014,hh-.014,rad-.012),True,.10,gold,0,.016)
def stitch(P,cyc,z,m,*a):pass
def body(m):
    cur(rr(hw-.055,hh-.055,rad-.05),True,.05,m,.012,.05,True)
    c=(.05,.02,.01,1)
    dk=M('dk',**{'Base Color':(c[0]*.25,c[1]*.25,c[2]*.25,1),'Roughness':.5})
    cur(rr(hw-.012,hh-.012,rad-.01),True,.055,gold,0,.015)
    cur(rr(hw-.082,hh-.082,rad-.07),True,.104,gold,0,.0042)
def disc(x,y,z,r,m,prof=None):
    prof=prof or [(.001,.02),(.55,.02),(.62,.012),(.72,.03),(.86,.03),(.97,.018),(1,0)];n=72;bm=bmesh.new();V=[[bm.verts.new((x+a*r*math.cos(2*math.pi*k/n),y+a*r*math.sin(2*math.pi*k/n),z+b)) for a,b in prof] for k in range(n)]
    for k in range(n):
        for i in range(len(prof)-1):bm.faces.new((V[k][i],V[(k+1)%n][i],V[(k+1)%n][i+1],V[k][i+1])).smooth=True
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=bpy.data.meshes.new('d');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('d',me);C.objects.link(o);me.materials.append(m)
thr=M('th',**{'Base Color':(.88,.66,.34,1),'Roughness':.6})
from svgpathtools import parse_path
circ=lambda x,y,r:f"M{x-r} {y} A{r} {r} 0 1 1 {x+r} {y} A{r} {r} 0 1 1 {x-r} {y}Z"
def rect(x,y,w,h,r,a=0):
    P=[(px+x+w/2,py+y+h/2) for px,py in rr(w/2,h/2,r,8)];c=(x+w/2,y+h/2);t=math.radians(a);return [(c[0]+(p-c[0])*math.cos(t)-(q-c[1])*math.sin(t),c[1]+(p-c[0])*math.sin(t)+(q-c[1])*math.cos(t)) for p,q in P]
def pt(d):
    if isinstance(d,list):return d
    o=[]
    for g in parse_path(d):
        k=1 if type(g).__name__=='Line' else 24
        o+=[(g.point(i/k).real,g.point(i/k).imag) for i in range(k)]
    o.append((g.end.real,g.end.imag));return o
ICON={
'falcon':[('f',"M22 90 Q18 62 28 42 Q38 18 60 18 Q74 19 79 31 Q92 36 89 53 Q82 46 75 50 Q67 55 67 65 Q68 78 78 90Z",0),('f',"M45 90 Q43 68 55 57 Q64 52 67 65 Q68 78 78 90Z",1),('f',"M79 31 Q92 36 89 53 Q82 46 75 49 Q73 39 79 31Z",1),('h',circ(64,35,3.6),1),('l',"M33 50 Q27 68 30 88",0),('l',"M42 46 Q34 62 37 88",0)],
'phone':[('f',rect(27,8,46,84,9),0),('h',rect(33,19,34,56,2),1),('f',circ(50,84,3.4),1),('f',rect(39,31,22,15,2.5),0),('l2',"M39 56 L61 56",0),('l2',"M39 64 L54 64",0),('h',rect(44,12.2,12,2.6,1.2),1)],
'book':[('f',"M50 32 Q32 18 9 25 L9 72 Q32 65 50 79Z",0),('f',"M50 32 Q68 18 91 25 L91 72 Q68 65 50 79Z",0)]+[('h2',f"M{a} {y} Q{b} {y-2} {c} {y+5}",1) for y in(36,46,56) for a,b,c in((18,30,42),)]+[('h2',f"M82 {y} Q70 {y-2} 58 {y+5}",1) for y in(36,46,56)]+[('l2',"M12 80 Q34 73 50 86 Q66 73 88 80",0)],
'notes':[('f',rect(12,20,74,38,4,-16),0),('f',rect(10,38,80,42,4,0),1),('h3',rect(15.5,43.5,69,31,2,0),2),('f',circ(50,59,10),2),('h3',circ(50,59,6),3),('f',circ(23,59,2.8),2),('f',circ(77,59,2.8),2)],
'pouch':[('f',"M38 36 Q10 58 17 78 Q22 92 50 92 Q78 92 83 78 Q90 58 62 36Z",0),('f',"M36 32 Q28 16 34 10 Q42 16 50 9 Q58 16 66 10 Q72 16 64 32Z",0),('f',rect(33,30,34,8,4),1),('l2',"M44 46 Q36 54 33 64",0),('l2',"M56 46 Q64 54 67 64",0),('f',circ(50,70,11),1),('h3',circ(50,70,7.5),2)],
'mountain':[('f',"M42 82 L69 34 L96 82Z",0),('f',"M4 82 L37 20 L70 82Z",1),('h2',"M25 43 L31 50 L37 41 L43 50 L49.5 43",2),('f',circ(76,18,7),0)],
'plane':[('f',"M6 50 L94 12 L66 86 L44 62Z",0),('h2',"M94 12 L44 62",1),('f',"M44 62 L42 88 L55 74Z",1),('l2',"M8 70 L24 64",0),('l2',"M14 86 L32 74",0)],
'tap':[('f',rect(8,36,54,38,5,0),0),('h',rect(8,45,54,8,.5),1),('f',rect(15,60,16,6,1.5),1)]+[('l3',f"M{68+d} {55-r} Q{68+d+r*.62} 55 {68+d} {55+r}",0) for d,r in((0,10),(7,18),(14,26))],
'bolt':[('f',"M60 6 L20 55 L46 55 L36 94 L80 40 L53 40Z",0)],
'key':[('f',circ(30,32,22),0),('hole',circ(30,32,9),1),('f',"M42 50 L50 42 L90 82 L90 92 L80 92 L74 86 L74 78 L66 78 L66 70 L62 70Z",0)],
}
def _star(x,y,r,n=5,k=.42):
    return [(x+(r if i%2==0 else r*k)*math.sin(math.pi*i/n),y-(r if i%2==0 else r*k)*math.cos(math.pi*i/n)) for i in range(2*n)]
ICON.update({
'star':[('f',_star(50,54,46),0),('h3',_star(50,54,31),1)],
'home':[('f',"M50 10 L94 48 L82 48 L82 90 L18 90 L18 48 L6 48Z",0),('h',rect(41,60,18,30,2),1),('h',rect(25,55,11,12,1),1),('h',rect(64,55,11,12,1),1)],
'coins':[('f',rect(10,y,46,13,5),0) for y in(78,64,50)]+[('f',rect(44,y,46,13,5),1) for y in(78,64,50,36,22)],
'globe':[('f',circ(50,50,42),0),('h3',circ(50,50,37),1),('h2',"M14 50 L86 50",1),('h2',"M50 14 L50 86",1),('h2',"M50 13 Q20 50 50 87",1),('h2',"M50 13 Q80 50 50 87",1),('h2',"M20 31 Q50 42 80 31",1),('h2',"M20 69 Q50 58 80 69",1)],
})
def icon(n,cn,sz=.44):
    src=cn;cn=M('ig',**{'Base Color':((1,.66,.24,1) if src==gold else (.86,.88,.92,1)),'Metallic':1,'Roughness':.34,'Emission Color':((.95,.52,.13,1) if src==gold else (.62,.65,.70,1)),'Emission Strength':.34});k=sz/100;dark=M('dk2',**{'Base Color':((.16,.075,.012,1) if src==gold else (.05,.055,.065,1)),'Metallic':.7,'Roughness':.45});cv=lambda d:[(LX+(a-50)*k,LY-(b-50)*k) for a,b in pt(d)]
    for t,d,L in ICON[n]:
        z=.135+.013*L;P=cv(d)
        if t in('f','h','hole','h3'):
            if math.dist(P[0],P[-1])<1e-6:P=P[:-1]
        if t=='f':cur(P,True,z,cn,.008,.008,True)
        elif t in('h','hole'):cur(P,True,z+.006,dark,.004,.001,True)
        elif t=='h3':cur(P,True,z+.005,dark,0,.0032)
        elif t=='h2':cur(P,False,z+.006,dark,0,.0048)
        elif t=='l3':cur(P,False,z+.006,cn,0,.0125)
        elif t=='l2':cur(P,False,z+.006,cn,0,.0085)
        else:cur(P,False,z+.018,dark,0,.0036)
kind,mat=name.split('-')[:2]
if kind=='ic':icon(mat,gold if name.endswith('-g') else silver,.5)
elif mat=='navy':
    plate((.008,.045,.24),.5+(.5*np.sin(72*T+2.2*np.sin(R*17)))*fade,gold)
    for k in range(3 if not big else 0):inlay(lambda y,k=k:.10+.05*k+.30*((y+hh)/(2*hh))**2,gold,.006-.0008*k)
elif mat=='green':
    plate((.004,.15,.065),.5+(.5*np.sin(R*62+.8*np.sin(8*T)))*fade,gold)
    for k in range(2 if not big else 0):inlay(lambda y,k=k:.28+.05*k+.10*math.sin(y/hh*2.6),gold)
elif mat=='copper':
    plate((.30,.085,.028),.5+(.5*np.sin(60*T)*np.sin(R*30))*fade,gold,.7)
    if not big:inlay(lambda y:.24-.22*(y/hh)**2,gold);inlay(lambda y:.31-.22*(y/hh)**2,gold)
elif mat=='steel':
    h=.5+.16*noise(60,.7);plate((.34,.40,.48),np.clip(h,0,1),silver,1,.3,.16,(.55,.9))
    for k in range(3 if not big else 0):inlay(lambda y,k=k:.16+.05*k+.55*y,silver,.005)
elif mat in('plum','onyx'):
    A=mat=='plum';cn=gold if A else silver;col=(.068,.009,.085) if A else (.011,.013,.018)
    # banknote engraving: fine crossing wave lines, fading towards the numbers
    g=np.zeros((NY,NX))
    for k in range(9):
        a=.13*np.sin(X*2.6+k*.70)+.05*np.sin(X*6+k);d=Y-a*(HH/.7);g=np.maximum(g,np.exp(-(d/.0045)**2))
    for k in range(9):
        a=.13*np.sin(-X*2.6+k*.70+1)+.05*np.sin(X*6-k);d=Y-a*(HH/.7);g=np.maximum(g,np.exp(-(d/.0045)**2))
    f=np.clip(1.25-np.abs(X+.1)/1.15,.0,1);g=g*f
    m=M('e',**{'Base Color':(*col,1),'Metallic':.45,'Roughness':.28,'Coat Weight':1,'Coat Roughness':.03});line=np.array((.55,.30,.09) if A else (.42,.42,.36));v=(1.05-.35*np.clip((X+.2)/2.4,0,1))[...,None]
    tex(m,np.array(col)*v*(1-.24*g[...,None])+line*.24*g[...,None],'Base Color','Linear Rec.709');tex(m,g,0,'Non-Color',.14)
    cur(rr(hw-.02,hh-.02,rad-.02),True,.05,m,.05,.005,True);cur(rr(hw-.015,hh-.015,rad-.015),True,.10,cn,0,.019);cur(rr(hw-.065,hh-.065,rad-.06),True,.108,cn,0,.0045)
else:
    metalbar(*{'wine':((.235,.010,.028),'damask'),'sand':((.265,.215,.155),'brush'),'tan':((.42,.135,.038),'hammer'),'teal':((.008,.155,.17),'perl'),'indigo':((.055,.047,.30),'stud'),'rose':((.42,.12,.16),'sun'),'slate':((.11,.145,.195),'damask'),'char':((.085,.092,.105),'hammer'),'forest':((.016,.105,.045),'stud'),'rosegold':((.37,.135,.115),'stud')}[mat])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.type='ORTHO';cam.ortho_scale=WW;co.location=(0,0,5)
if kind=='ic':cam.ortho_scale=.54;co.location=(0,0,5)
def area(loc,e,sx,sy,c,tg=(0,0,0)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.color=c;o=bpy.data.objects.new('l',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-2.2,2.6,2.2),120,2.2,.8,(1,.94,.86),(-.6,0,0));area((2.6,-2.2,2.0),30,2,1,(.82,.9,1));area((0,3.2,3.6),60,5,.4,(1,.97,.93))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;g=t.nodes.new('ShaderNodeTexGradient');tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,math.radians(-60));mp.inputs['Location'].default_value=(.5,0,0);r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.2;e[0].color=(1,.94,.85,1);e[1].position=.8;e[1].color=(.08,.08,.11,1);t.links.new(tc.outputs['Generated'],mp.inputs[0]);t.links.new(mp.outputs[0],g.inputs[0]);t.links.new(g.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],t.nodes['Background'].inputs[0]);t.nodes['Background'].inputs[1].default_value=.55
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=72;c.use_denoising=True;c.use_adaptive_sampling=True;S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA';S.render.resolution_x=1098 if kind!='ic' else 168;S.render.resolution_y=round(1098*HH/WW) if kind!='ic' else 168;S.render.filepath=out;S.view_settings.view_transform='Khronos PBR Neutral'
bpy.ops.render.render(write_still=True)
