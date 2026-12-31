import sys,os,glob,io,numpy as np,imagequant
from PIL import Image,ImageFilter
N=510;O='../v1/';os.makedirs(O,exist_ok=True)
Y,X=np.mgrid[0:N,0:N]/N;g=lambda x,w:np.exp(-(x/w)**2);H=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
for n,a,b,k in(('emerald','#0F5A43','#052A20',.05),('ivory','#FBF7EE','#E9E0CF',.0)):
    im=H(a)*(1-Y[...,None])+H(b)*Y[...,None]+(np.exp(-(((X-.5)/.55)**2+((Y-.36)/.45)**2))*k)[...,None]+(np.random.RandomState(1).rand(N,N,1)-.5)/160
    Image.fromarray((np.clip(im,0,1)*255).astype('uint8')).save(O+n+'.jpg',quality=93)
for f in sorted(glob.glob('lv/*.png')):
    o=O+os.path.basename(f)
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f):continue
    try:C=Image.open(f).convert('RGBa').resize((N,N),Image.LANCZOS)
    except Exception:continue
    A=np.asarray(C).astype(float)/255;al=A[...,3];bot=np.where(al.max(1)>.15)[0][-1];by=bot/N
    m=Image.new('RGBa',(N,N));m.paste(C.transpose(Image.FLIP_TOP_BOTTOM),(0,2*bot-N+8));m=np.asarray(m.filter(ImageFilter.GaussianBlur(8))).astype(float)/255
    w=np.exp(-np.clip(Y-by,0,1)/.10)*.26*(Y>by-.03);s=g(X-.5,.16)*g(Y-by-.012,.013)*.62+g(X-.5,.30)*g(Y-by-.022,.040)*.30
    c=m[...,:3]*(w*(1-s))[...,None];a=1-(1-m[...,3]*w)*(1-s)
    c=c*(1-al[...,None])+A[...,:3];a=a*(1-al)+al
    r=np.dstack([np.where(a[...,None]>0,c/np.maximum(a,1e-4)[...,None],0),a]);r=Image.fromarray((np.clip(r,0,1)*255+.5).astype('uint8'),'RGBA')
    q=imagequant.quantize_pil_image(r,dithering_level=1.0,max_colors=256,min_quality=60,max_quality=100);q.save(o,optimize=True);print(os.path.basename(o),os.path.getsize(o)//1024,'KB')
