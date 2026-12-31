from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import math,glob,numpy as np
F=glob.glob('/usr/share/fonts/**/*.ttf',recursive=True);pick=lambda *k:next(f for w in k for f in F if w.lower() in f.lower())
SB=pick('LiberationSerif-Bold.','DejaVuSerif-Bold.');SS=pick('LiberationSans-Bold.','DejaVuSans-Bold.')
W,H=2000,900;rs=np.random.RandomState(3)
def note(n,num,word,base,tint,ink):
    x=np.linspace(0,1,W)[None,:,None];y=np.linspace(0,1,H)[:,None,None];b=np.array(base,float);t=np.array(tint,float)
    m=np.clip(.5+.5*np.cos((x-.36)*5.2)+.12*np.sin(y*5),0,1);im=b*(1-m)+t*m
    # fine engraved moire: two families of thin lines
    X,Y=np.meshgrid(np.arange(W),np.arange(H));ik=np.array(ink,float)
    def lines(ph,p,a):
        nonlocal im;k=np.clip(1-np.abs(((ph/p)%1)-.5)*2/.42,0,1)[...,None]*a;im=im*(1-k)+ik*k
    lines(Y+26*np.sin(X/83)+11*np.sin(X/31+Y/90),11,.34);lines(X*.35+Y+34*np.sin(Y/77)+18*np.sin(X/140),17,.16)
    for cx,cy,r,p in((W*.60,H*.52,300,12),(W*.60,H*.52,170,8),(W*.04,H*.02,240,9),(W*.98,H*1.0,300,10)):
        dx=X-cx;dy=Y-cy;R=np.hypot(dx,dy);A=np.arctan2(dy,dx);ph=R+22*np.sin(p*A)+9*np.sin(p*2*A+R/30);k=np.clip(1-np.abs(((ph/13)%1)-.5)*2/.5,0,1)*(1/(1+np.exp((R-r)/7)))*.62;im=im*(1-k[...,None])+ik*k[...,None]
    im+=rs.normal(0,3.2,(H,W,1));P=Image.fromarray(np.clip(im,0,255).astype('uint8')).convert('RGBA')
    # pale watermark field, left
    w=Image.new('L',(W,H),0);ImageDraw.Draw(w).ellipse([120,190,560,790],fill=190);w=w.filter(ImageFilter.GaussianBlur(46));P=Image.composite(Image.new('RGBA',(W,H),tuple(int(c*.5+248*.5) for c in base)+(255,)),P,w)
    d=ImageDraw.Draw(P);f=ImageFont.truetype(SB,250 if len(num)<4 else 210);g=ImageFont.truetype(SB,120);s=ImageFont.truetype(SS,40)
    d.text((W-90,70),num,font=f,fill=ink,anchor='ra');d.text((90,60),num,font=g,fill=ink);d.text((90,H-60),num,font=g,fill=ink,anchor='ls');d.text((W*.60,76),'A E K S I O N',font=s,fill=ink,anchor='ma');d.text((W*.60,H-104),word,font=s,fill=ink,anchor='ma')
    # security thread
    for yy in range(0,H,60):d.rectangle([640,yy,652,yy+38],fill=(150,156,158))
    d.rectangle([34,34,W-34,H-34],outline=ink,width=4)
    B=Image.new('RGB',(W,H),(236,232,220));B.paste(P.convert('RGB').crop((22,22,W-22,H-22)),(22,22));B.save(f'/tmp/bars/real-{n}.png')
N=[('a10','10','TEN DIRHAMS',(200,218,198),(136,182,146),(24,82,56)),('a20','20','TWENTY DIRHAMS',(196,212,224),(128,166,196),(24,62,104)),('a50','50','FIFTY DIRHAMS',(214,200,218),(172,142,182),(76,42,96)),
('p100','100','ONE HUNDRED RUPEES',(226,198,192),(198,130,130),(118,28,40)),('p500','500','FIVE HUNDRED RUPEES',(196,212,190),(120,160,126),(22,74,48)),('p1000','1000','ONE THOUSAND RUPEES',(200,208,222),(136,152,190),(36,46,98))]
for q in N:note(*q)
im=Image.new('RGB',(420,1200),(238,229,204));a=np.asarray(im).astype(float)+rs.normal(0,3,(1200,420,1));im=Image.fromarray(np.clip(a,0,255).astype('uint8'));d=ImageDraw.Draw(im)
for x in(26,394):d.line([(x,0),(x,1200)],fill=(150,112,40),width=9)
im.save('/tmp/bars/strap.png')
for t in('100','500','1,000','5,000','10,000'):
    lab=Image.new('RGB',(900,330),(240,232,208));d=ImageDraw.Draw(lab);d.rectangle([0,0,899,329],outline=(150,112,40),width=12);d.text((450,165),t,font=ImageFont.truetype(SB,236 if len(t)<6 else 196),fill=(92,62,14),anchor='mm');lab.save('/tmp/bars/lab-'+t.replace(',','')+'.png')
