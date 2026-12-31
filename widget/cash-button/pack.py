# Puts a drawing on the emerald and the ivory background with the same shadow and reflection as the allowance glass (widget/art/pack.py)
import sys,numpy as np
from PIL import Image,ImageFilter
N=510;Y,X=np.mgrid[0:N,0:N]/N;g=lambda x,w:np.exp(-(x/w)**2);BG=sys.argv[1]
# usage: python3 pack.py ../v1 card=out.png
WD=dict(card=.24)
SZ={}
for q in sys.argv[2:]:
    name,src=q.split('=');wd=WD[name]
    k=round(N*SZ.get(name,1));C=Image.new('RGBa',(N,N));C.paste(Image.open(src).convert('RGBa').resize((k,k),Image.LANCZOS),((N-k)//2,(N-k)//2));A=np.asarray(C).astype(float)/255;al=A[...,3];bot=np.where(al.max(1)>.15)[0][-1];print(name,'top',np.where(al.max(1)>.15)[0][0],'bottom',bot)
    # stand everything on the same line as the glass ball (row 383)
    d=383-bot;A=np.roll(A,d,0);al=A[...,3];C=Image.fromarray((A*255+.5).astype('uint8'),'RGBa');bot=383;by=bot/N
    m=Image.new('RGBa',(N,N));m.paste(C.transpose(Image.FLIP_TOP_BOTTOM),(0,2*bot-N+8));m=np.asarray(m.filter(ImageFilter.GaussianBlur(8))).astype(float)/255
    w=np.exp(-np.clip(Y-by,0,1)/.10)*.26*(Y>by-.03);s=g(X-.5,wd)*g(Y-by-.012,.013)*.62+g(X-.5,.30)*g(Y-by-.022,.040)*.30
    c=m[...,:3]*(w*(1-s))[...,None];a=1-(1-m[...,3]*w)*(1-s);c=c*(1-al[...,None])+A[...,:3];a=a*(1-al)+al
    for look in('emerald','ivory'):
        b=np.asarray(Image.open(f'{BG}/{look}.jpg').convert('RGB')).astype(float)/255
        r=c+b*(1-a[...,None]);Image.fromarray((np.clip(r,0,1)*255+.5).astype('uint8')).save(f'{name}-{look}.jpg',quality=92,subsampling=0)
