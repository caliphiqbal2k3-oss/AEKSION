# one picture for every step of the moon: gold for the app, silver on a night sky for the widget
import sys;sys.path.insert(0,'/home/claude/keep/ideas/moon')
import numpy as np
from PIL import Image,ImageDraw
import moon as M
R='/home/claude/gh/AEKSION/'
def sky(w,h,n,seed):
    y,x=np.mgrid[0:h,0:w].astype(float);d=np.clip(np.hypot((x/w-.65)/1.2,(y/h)/.95),0,1)[...,None]
    c=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float);a=np.where(d<.48,c('#1B3566')+(c('#0B1A3A')-c('#1B3566'))*d/.48,c('#0B1A3A')+(c('#050B1B')-c('#0B1A3A'))*(d-.48)/.52)
    a+=np.random.RandomState(2).rand(h,w,1)*1.6-.8;im=Image.fromarray(a.clip(0,255).astype('uint8')).resize((w*3,h*3));o=Image.new('RGBA',im.size,(0,0,0,0));g=ImageDraw.Draw(o);r=np.random.RandomState(seed)
    for _ in range(n):X,Y=r.rand()*w*3,r.rand()*h*3;q=(.5+r.rand()*.9)*3*w/900*1.15;g.ellipse((X-q,Y-q,X+q,Y+q),fill=(255,255,255,int(50+150*r.rand())))
    im=im.convert('RGBA');im.alpha_composite(o);return im.resize((w,h),Image.LANCZOS).convert('RGB')
sky(900,420,70,5).save(R+'pics/moon/sky.webp',quality=82)
s0=sky(507,507,34,9);px=np.asarray(s0)
for n in range(0,101,2):
    for k in('gold','silver'):
        # at the very start there is no moon at all
        im=M.glow(M.disc(n/100,N=900,kind=k),S=800,kind=k) if n else Image.new('RGBA',(800,800),(0,0,0,0))
        if k=='gold':im.resize((420,420),Image.LANCZOS).save(R+f'pics/moon/g{n}.webp',quality=80,alpha_quality=90,method=6)
        else:
            b=s0.convert('RGBA');m=im.resize((525,525),Image.LANCZOS)
            # the dark part of the moon hides the stars behind it only where it is lit: the rest stays real sky
            l=Image.new('RGBA',b.size,(0,0,0,0));l.paste(m,(-9,-57));b.alpha_composite(l);b.convert('RGB').save(R+f'widget/moon/s{n}.jpg',quality=84,optimize=True)
