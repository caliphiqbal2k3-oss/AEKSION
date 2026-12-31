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
    box=bb(op('bars','e'));L=[f'{i:02d}' for i in range(5,100,5)]
    for n in ['e']+['g'+l for l in L]+['s'+l for l in L]:put(op('bars',n).crop(box),'bars',n,600)
    im=op('bars','bar');put(im.crop(bb(im)),'bars','bar',840)
    # crop every pile; one scale for all, so a bar is always the same size (px in the app)
    B={k+str(i):bb(op('bars',k+str(i))) for k in 'pq' for i in range(1,11)};k=30/ (B['p1'][2]-B['p1'][0]);pw={}
    for n,b in B.items():put(op('bars',n).crop(b),'bars',n,460);pw[n]=round((b[2]-b[0])*k)
    print(pw,{n:round((b[3]-b[1])*k) for n,b in B.items()});setjs('49l-gold-bars.js','GBW',pw)
if 'scale' in want:
    N=['00','11','22','33','01','02','03','12','13','23','t1','t2','t3'];bs=[bb(op('scale',n)) for n in N];x0=min(b[0] for b in bs);x1=max(b[2] for b in bs);W=op('scale','00').width
    m=min(x0,W-x1);box=(m,min(b[1] for b in bs),W-m,max(b[3] for b in bs));print('scale',box,(box[2]-box[0])/(box[3]-box[1]))
    for n in N:put(op('scale',n).crop(box),'scale',n,640)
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
    tile(w[0],'w0');tile(bx,'box')
    ws=[diff(i,w[0]) for i in w[1:]];g=[bb(i,3) for i in ws];g=(min(b[0] for b in g),min(b[1] for b in g),max(b[2] for b in g),max(b[3] for b in g));print('wheel',g,'box',box,W/H)
    P['wheel']=[round(((g[0]+g[2])/2-box[0])/W*100,2),round(((g[1]+g[3])/2-box[1])/H*100,2),round((g[2]-g[0])/2/W*100,2)]
    for i,x in enumerate(ws):tile(x,f'w{i+1}')
    for i,x in enumerate(d):tile(x,f'd{i}')
    i0=op('safe','i0')
    # the money itself is kept as it is; the shade it throws on the red wall and floor becomes see-through black, so tiles can lie over each other
    from scipy import ndimage as nd
    def money(im,mask,base,size):
        a=np.asarray(im)[...,:3].astype(float);b=np.asarray(base)[...,:3].astype(float);k=np.clip(a.sum(-1)/(b.sum(-1)+1e-3),0,1)
        ca=np.asarray(mask)[...,3].astype(float)/255;sh=np.where(ca>0,0,1-k);w=nd.gaussian_filter((ca==0).astype(float),1.6);sh=nd.gaussian_filter(sh,1.6)/np.maximum(w,.05);sh=np.clip(sh,0,.85);sh[sh<.03]=0
        al=ca+(1-ca)*sh;o=np.zeros(a.shape[:2]+(4,));o[...,:3]=a*np.minimum(1,ca/np.maximum(al,1e-3))[...,None];o[...,3]=al*255
        full=Image.new('RGBA',size);full.paste(Image.fromarray(np.clip(o,0,255).astype('uint8')),(342,168));r=(372,262,766,622);k2=Image.new('RGBA',size);k2.paste(full.crop(r),r[:2]);return k2
    for f in sorted(os.listdir(A+'/safe')):
        n=f[:-4]
        if re.match(r'(aed|pkr|g\d|[sGS]-)',n):
            tile(money(op('safe',n),op('mask',n),i0,w[0].size),n)
    setjs('49m-scale-and-safe.js','SFP',P);print(len(P))
