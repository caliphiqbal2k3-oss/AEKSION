# cuts the PIN screen's own vault picture into moving parts: frame (with a hole), door, wheel
import numpy as np,cv2
I=cv2.imread('/home/claude/gh/AEKSION/vault-bg.jpg').astype(np.float32);H,W=I.shape[:2];XW=1140
CX,CY,R=570,835,371
def draw(f,w=W):
    S=4;m=np.zeros((H*S,w*S),np.uint8);f(m,S);return cv2.resize(m,(w,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
P=lambda l,S:(np.array(l,float)*S).round().astype(np.int32)
def circ(x,y,r):return lambda m,S:cv2.circle(m,(int(x*S),int(y*S)),int(r*S),255,-1)
def arms(m,S):
    cv2.fillPoly(m,[P([(150,599),(296,591),(330,640),(260,699),(150,697)],S)],255);cv2.fillPoly(m,[P([(150,1007),(232,1006),(330,1060),(302,1110),(150,1106)],S)],255)
def caps(m,S):
    for a,b in((446,576),(1090,1220)):cv2.rectangle(m,(int(501*S),int(a*S)),(int(579*S),int(b*S)),255,-1)
    for y in(446,1220,576,1090):cv2.ellipse(m,(int(540*S),int(y*S)),(int(39*S),int(8*S)),0,0,360,255,-1)
def wheel(m,S):
    cv2.ellipse(m,(int(504*S),int(835*S)),(int(146*S),int(151*S)),0,0,360,255,-1);cv2.ellipse(m,(int(504*S),int(835*S)),(int(126*S),int(132*S)),0,0,360,0,-1)
    L=lambda a,b,t:cv2.line(m,tuple(P(a,S)),tuple(P(b,S)),255,int(t*S))
    for q in((499,705),(499,965),(604,761),(604,903)):L((497,834),q,19)
    L((350,734),(497,834),20);L((344,732),(352,738),34);L((352,938),(497,834),20);L((346,943),(354,937),34);L((294,846),(372,846),27)
    cv2.circle(m,(int(497*S),int(834*S)),int(47*S),255,-1)
yy,xx=np.mgrid[0:H,0:XW].astype(np.float32);rr=np.hypot(xx-CX,yy-CY);aa=np.arctan2(yy-CY,xx-CX)
def polarfill(img,bad,rmax,na=2880):
    # every hidden place gets the colour of the same ring further along: the picture is made of rings
    nr=int(rmax);t=(np.arange(na)/na*2*np.pi-np.pi).astype(np.float32);r=np.arange(nr,dtype=np.float32);T,Q=np.meshgrid(t,r);mx,my=CX+Q*np.cos(T),CY+Q*np.sin(T)
    po=cv2.remap(img,mx,my,cv2.INTER_LINEAR);b=(cv2.remap(bad.astype(np.float32),mx,my,cv2.INTER_LINEAR,borderValue=1)>.02)|(mx<0)|(my<0)|(my>=H-1)
    for i in range(nr):
        g=np.where(~b[i])[0]
        if len(g)<20 or len(g)==na:continue
        for c in range(3):po[i,:,c]=np.interp(np.arange(na),np.r_[g-na,g,g+na],np.r_[po[i,g,c]]*1 if 0 else np.tile(po[i,g,c],3))
    po=np.concatenate([po,po[:,:1]],1);return cv2.remap(po,((aa+np.pi)/(2*np.pi)*na).astype(np.float32),rr,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
ext=np.zeros((H,XW,3),np.float32);ext[:,:W]=I;out=np.zeros((H,XW),np.float32);out[:,W:]=1
pad=lambda m:np.pad(m,((0,0),(0,XW-W)))
mA,mC,mW,mD=pad(draw(arms)),pad(draw(caps)),pad(draw(wheel)),draw(circ(CX,CY,R),XW)
dil=lambda m,k:cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))
blend=lambda a,b,m:a*(1-m[...,None])+b*m[...,None]
# the frame behind the door
bad=np.maximum.reduce([dil(mA,23),dil(mC,25),out]);
BO=[(838,467),(705,375),(550,349),(416,384),(300,458),(821,1189),(672,1282)]
bm=np.zeros((H,XW),np.float32)
for x,y in BO:cv2.circle(bm,(x,y),27,1,-1)
bar=ext[:,96:118][:,::-1].copy()
ring=polarfill(ext,np.maximum(bad,bm),760)
def bolt(img,x,y):
    sp=ext[375-30:375+31,705-30:705+31];q=np.hypot(*np.mgrid[-30:31,-30:31]);m=np.clip(25-q,0,4)[...,None]/4;a=img[y-30:y+31,x-30:x+31];img[y-30:y+31,x-30:x+31]=a*(1-m)+sp*m
for a in(-33,-15,3,21):bolt(ring,int(CX+481*np.cos(np.radians(a))),int(CY+481*np.sin(np.radians(a))));use=np.maximum(cv2.GaussianBlur(np.maximum(dil(mA,19),dil(mC,21))*(rr<505),(0,0),2),out);use*=(xx>171)
frame=blend(ext,ring,np.clip(use,0,1))
x=np.arange(W,XW);k=np.clip((x-W)/40,0,1)[None,:,None];frame[:,W:]=frame[:,W:]*k+ext[:,W-1:W]*(1-k) if 0 else frame[:,W:]
for a,b in((590,702),(998,1114)):
    q=np.clip(np.minimum(np.arange(a,b)-a,b-1-np.arange(a,b))/5,0,1)[:,None,None];frame[a:b,148:170]=frame[a:b,148:170]*(1-q)+bar[a:b]*q
# the door without the wheel
mw=dil(mW,27);rod=(np.abs(xx-533.5)<24)&(rr<330);bad=np.maximum.reduce([mw,(rod).astype(np.float32),out,mC,mA*(rr>340)])
pl=polarfill(ext,bad,380);door=blend(ext,pl,np.clip(np.maximum(cv2.GaussianBlur(mw,(0,0),2.5),out),0,1))
c8=door.clip(0,255).astype(np.uint8);hm=((np.hypot(xx-510,yy-835)<112)&(mw<2)).astype(np.uint8)*255;hm[(rr>62)&(np.hypot(xx-510,yy-835)>70)]=0
ip=cv2.GaussianBlur(cv2.inpaint(c8,hm,5,cv2.INPAINT_TELEA).astype(np.float32),(0,0),3);hb=cv2.GaussianBlur((hm>0).astype(np.float32),(0,0),4);door=blend(door,ip,hb)
ri=(rr>84)&(rr<100)&(np.abs(xx-533)>34);dc=np.median(door[ri],0)*.8;hz=cv2.GaussianBlur((np.hypot(xx-548,yy-835)<64).astype(np.float32),(0,0),9);door=blend(door,np.broadcast_to(dc,door.shape).astype(np.float32),hz)
st=ext[590:676,508:560].copy();n=int(np.ceil(330/86));tile=np.concatenate([st if k%2==0 else st[::-1] for k in range(n+1)])[:330];y0=672
fade=np.clip(1-np.abs(np.arange(52)-25.5)/26*1.0,0,1)**.35;seg=door[y0:y0+330,508:560];door[y0:y0+330,508:560]=seg*(1-fade[None,:,None])+tile*fade[None,:,None]
aD=np.maximum.reduce([mD,mA*(xx>150),mC])
sh=cv2.GaussianBlur(mW,(0,0),9);sh=np.roll(sh,(12,8),(0,1));door=door*(1-.45*sh[...,None])
np.savez('parts.npz',frame=frame,door=door,aD=aD,wheel=ext,aW=mW,mC=mC,mD=mD)
t=np.concatenate([frame*(1-mD[...,None]),door*aD[...,None]+np.array([90,70,160])*(1-aD[...,None]),ext*mW[...,None]+np.array([90,70,160])*(1-mW[...,None])],1)
cv2.imwrite('/tmp/p.jpg',cv2.resize(t.clip(0,255).astype(np.uint8),None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
