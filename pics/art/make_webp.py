# turns the Blender PNGs (folder given as 1st argument, with bars/ scale/ safe/) into the small see-through pictures the app uses,
# and writes their sizes and places into src/js/49l and 49m
import sys,re,json,os,numpy as np
from PIL import Image,ImageFilter
A=sys.argv[1];R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));want=sys.argv[2:] or ['bars','scale','safe']
op=lambda k,n:Image.open(f'{A}/{k}/{n}.png').convert('RGBA');has=lambda k,n:os.path.exists(f'{A}/{k}/{n}.png')
bb=lambda im,t=8:im.split()[3].point(lambda a:255*(a>t)).getbbox()
def put(im,k,n,w=None,q=84):
    os.makedirs(f'{R}/pics/{k}',exist_ok=True)
    if w and im.width>w:im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(f'{R}/pics/{k}/{n}.webp',quality=q,alpha_quality=90,method=6)
def setjs(f,mark,v):
    p=f'{R}/src/js/{f}';s=open(p).read();s,c=re.subn(r'(?:\{[^\n]*?\})(/\*'+mark+r'\*/)',lambda m:json.dumps(v,separators=(',',':'))+m.group(1),s,count=1);assert c==1;open(p,'w').write(s)
if 'bars' in want:
    # the glass comes from b3 (a standing block, so the level reads as height and it never looks like a finished bar). A blue tint goes behind the liquid and a darker line round the edge, so the empty part is easy to see on both looks
    from scipy import ndimage as nd
    e=np.asarray(op('b3','e')).astype(float)/255;sil=nd.binary_fill_holes(nd.binary_closing(e[...,3]>.02,iterations=2))
    S=nd.gaussian_filter(sil.astype(float),.9);dist=nd.distance_transform_edt(sil)
    def tint(im,T=(150,182,218),ta=.42,E=(58,78,108),ew=2.6,ea=.75):
        im=np.asarray(im).astype(float)/255;c,al=im[...,:3],im[...,3];t=S*ta;o=al+(1-al)*t;cc=(c*al[...,None]+np.array(T)/255*((1-al)*t)[...,None])/np.maximum(o,1e-4)[...,None]
        k=np.clip(1-np.abs(dist-ew*.6)/ew,0,1)*ea*S;fa=k+(1-k)*o;fc=(np.array(E)/255*k[...,None]+cc*((1-k)*o)[...,None])/np.maximum(fa,1e-4)[...,None]
        return Image.fromarray((np.clip(np.dstack([fc,fa]),0,1)*255).astype('uint8'))
    box=bb(tint(op('b3','e')));L=[f'{i:02d}' for i in range(5,100,5)]
    for n in ['e']+['g'+l for l in L]+['s'+l for l in L]:put(tint(op('b3',n)).crop(box),'bars',n,330)
    im=op('bars','bar');put(im.crop(bb(im)),'bars','bar',840)
    # crop every pile; one scale for all, so a bar is always the same size (px in the app)
    B={k+str(i):bb(op('bars',k+str(i))) for k in 'pq' for i in range(1,11)};k=30/ (B['p1'][2]-B['p1'][0]);pw={}
    for n,b in B.items():put(op('bars',n).crop(b),'bars',n,460);pw[n]=round((b[2]-b[0])*k)
    print(pw,{n:round((b[3]-b[1])*k) for n,b in B.items()});setjs('49l-gold-bars.js','GBW',pw)
if 'scale' in want:
    # sc3/<tilt>-<coins>.png has the same heap on both sides; each is cut into a left and a right half, so any two heaps can stand together. The shade is part of the picture
    ks=[f'{t}-{k}' for t in (0,5,9,13) for k in range(8)];im={n:op('sc3',n) for n in ks};bs=[bb(i) for i in im.values()];W=im['0-0'].width
    m=min(min(b[0] for b in bs),W-max(b[2] for b in bs))-6;box=(m,min(b[1] for b in bs)-4,W-m,max(b[3] for b in bs)+34);w,h=box[2]-box[0],box[3]-box[1];ov=14;hw=w//2+ov
    print('css scale: aspect-ratio',w,'/',h,'half',round(hw/w*100,3),'%')
    for f in os.listdir(f'{R}/pics/scale'):os.remove(f'{R}/pics/scale/{f}')
    g=np.clip((np.arange(hw))/(2*ov),0,1)
    for n,i in im.items():
        sh=Image.new('RGBA',i.size);a=Image.new('L',i.size);a.paste(i.split()[3],(0,9));sh.putalpha(a.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.30)));c=Image.alpha_composite(sh,i).crop(box)
        l=np.asarray(c.crop((0,0,hw,h))).astype(float).copy();soft=np.clip((200-l[...,3])/60,0,1)[:,-2*ov:];l[:,-2*ov:,3]*=1-soft*(np.arange(2*ov)/(2*ov))[None,:];put(Image.fromarray(l.astype('uint8')),'scale','L'+n);r=np.asarray(c.crop((w-hw,0,w,h))).astype(float).copy();r[...,3]*=g[None,:];put(Image.fromarray(r.astype('uint8')),'scale','R'+n)
if 'safe' in want:
    w=[op('safe',f'w{i}') for i in range(8)];d=[op('safe',f'd{i}') for i in range(10)];bx=op('safe','box');P={}
    bs=[bb(i) for i in w+d+[bx]];box=(min(b[0] for b in bs),min(b[1] for b in bs),max(b[2] for b in bs),max(b[3] for b in bs));c=bb(w[0]);box=(box[0],box[1],round(c[0]+c[2]-box[0]),box[3]);W,H=box[2]-box[0],box[3]-box[1]  # the closed safe is in the middle, the door opens to the left
    pl=(446,298,694,360);print('css: aspect-ratio',W,'/',H,'body',(c[2]-c[0])/W,'below',(box[3]-c[3])/W,'plate',[round((pl[0]-box[0])/W*100,1),round((pl[2]-pl[0])/W*100,1),round((pl[1]-box[1])/H*100,1),round((pl[3]-pl[1])/H*100,1)])
    def tile(im,n,full=None,q=84):
        b=bb(im,3)
        if not b:return
        P[n]=[round((b[0]-box[0])/W*100,2),round((b[1]-box[1])/H*100,2),round((b[2]-b[0])/W*100,2)];put(im.crop(b),'safe',n,None,q)
    def diff(im,base,t=9):
        a=np.asarray(im).astype(int);b=np.asarray(base).astype(int);m=(np.abs(a[...,:3]*(a[...,3:]/255)-b[...,:3]*(b[...,3:]/255)).max(-1)>t)
        M=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))
        o=im.copy();o.putalpha(Image.fromarray((np.asarray(M).astype(float)*np.asarray(im)[...,3]/255).astype('uint8')));return o
    tile(w[0],'w0');tile(bx,'box');tile(op('safe','shelf'),'shelf')
    ws=[diff(i,w[0]) for i in w[1:]];g=[bb(i,3) for i in ws];g=(min(b[0] for b in g),min(b[1] for b in g),max(b[2] for b in g),max(b[3] for b in g));print('wheel',g,'box',box,W/H)
    P['wheel']=[round(((g[0]+g[2])/2-box[0])/W*100,2),round(((g[1]+g[3])/2-box[1])/H*100,2),round((g[2]-g[0])/2/W*100,2)]
    for i,x in enumerate(ws):tile(x,f'w{i+1}')
    for i,x in enumerate(d):tile(x,f'd{i}')
    i0=op('safe','i0')
    # the money itself is kept as it is; the shade it throws on the red wall and floor becomes see-through black, so tiles can lie over each other
    from scipy import ndimage as nd
    def money(im,mask,base,size):
        a=np.asarray(im)[...,:3].astype(float);b=np.asarray(base)[...,:3].astype(float);k=np.clip(a.sum(-1)/(b.sum(-1)+1e-3),0,1)
        ca=np.asarray(mask)[...,3].astype(float)/255;sh=np.where(ca>0,0,1-k);w=nd.gaussian_filter((ca==0).astype(float),1.6);sh=nd.gaussian_filter(sh,1.6)/np.maximum(w,.05);sh=np.clip(sh,0,.85);sh[sh<.03]=0;sh[430:]=0;sh[:,:40]=0;sh[:,416:]=0  # only on the red floor and walls, not on the frame
        al=ca+(1-ca)*sh;o=np.zeros(a.shape[:2]+(4,));o[...,:3]=a*np.minimum(1,ca/np.maximum(al,1e-3))[...,None];o[...,3]=al*255
        full=Image.new('RGBA',size);full.paste(Image.fromarray(np.clip(o,0,255).astype('uint8')),(342,168));r=(372,262,790,622);k2=Image.new('RGBA',size);k2.paste(full.crop(r),r[:2]);return k2
    for f in sorted(os.listdir(A+'/safe')):
        n=f[:-4]
        if re.match(r'(aed|pkr|g\d|[sGS]-)',n):
            tile(money(op('safe',n),op('mask',n),i0,w[0].size),n)
    setjs('49m-scale-and-safe.js','SFP',P);print(len(P))
if 'tix' in want:
    # every ticket picture in every ticket colour: grey becomes the colour of the ticket, gold stays gold
    COL={'red':((104,28,42),(52,10,20)),'green':((16,82,64),(6,40,31)),'plum':((74,36,104),(33,14,48)),'bronze':((98,62,24),(44,27,8)),'slate':((52,56,63),(20,21,25)),'teal':((18,86,95),(7,38,45)),'blue':((22,58,107),(10,29,59))}
    def tone(im,c,al=1,gain=.36):
        a=np.asarray(im).astype(float)/255;rgb=a[...,:3];L=rgb@np.array([.3,.59,.11]);g=np.clip((rgb[...,0]-rgb[...,2]-.10)/.18,0,1)[...,None];base=np.array(COL[c][0])/255;dark=np.array(COL[c][1])/255*.7;lite=np.clip(base*1.05+gain*np.array([1,.92,.80]),0,1);t=np.clip(L,0,1)[...,None]
        m=np.where(t<.5,dark+(base*1.3-dark)*t*2,base*1.3+(lite-base*1.3)*(t*2-1));o=m*(1-g)+rgb*np.array([.97,.90,.80])*g;return Image.fromarray((np.clip(np.dstack([o,a[...,3]*al]),0,1)*255).astype('uint8'))
    for n in ('car','wheel','gift','eid','food','shop','study','laser','home','health','phone','gym','beauty','party','wedding','baby','work','charity','hills','beach','fly'):
        i=op('tix','wing' if n=='fly' else n);i=i.crop(bb(i))
        for c in COL:
            if c!='blue':put(tone(i,c),'tix',n+'-'+c,360)
    # the wing over the clouds, for trips
    w=tone(op('tix','wing'),'blue',1,.62);cl=tone(op('tix','cloud'),'blue',1,.55).resize((900,755));cl=cl.crop(bb(cl)).filter(ImageFilter.GaussianBlur(3.2));H=300;C_=Image.new('RGBA',(620,H));w=w.crop(bb(w));w=w.resize((470,round(w.height*470/w.width)))
    f=lambda im,k:Image.merge('RGBA',im.split()[:3]+(im.split()[3].point(lambda v:int(v*k)),))
    b=cl.resize((760,round(cl.height*760/cl.width)));C_.alpha_composite(f(b.filter(ImageFilter.GaussianBlur(4)),.35),(0,118),(90,0));C_.alpha_composite(f(w,.95),(150,22));d=cl.resize((900,round(cl.height*900/cl.width)));C_.alpha_composite(f(d,.55),(0,150),(200,0))
    a=np.asarray(C_).astype(float).copy();y=np.arange(H)[:,None]/H;a[...,3]*=np.clip((1-y)/.30,0,1);put(Image.fromarray(a.astype('uint8')),'tix','trip-blue')

