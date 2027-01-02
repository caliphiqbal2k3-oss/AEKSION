# the real moon: NASA's map of its surface, seen from the Earth, lit by the sun exactly as in a real month.
# t = 0 new moon, .5 half (first quarter), 1 full
import numpy as np,sys
from PIL import Image,ImageFilter
from scipy import ndimage as nd
D='/home/claude/art/moon/package/example/moon-landing-sites/'
A=np.asarray(Image.open(D+'lunar_surface.jpg').convert('RGB')).astype(np.float32)/255;B=np.asarray(Image.open(D+'lunar_bumpmap.jpg').convert('L')).astype(np.float32)/255
def disc(t,N=1000,kind='silver',relief=10.):
    y,x=np.mgrid[0:N,0:N].astype(np.float32);R=N/2-3;x=(x-N/2+.5)/R;y=-(y-N/2+.5)/R;r2=x*x+y*y;z=np.sqrt(np.clip(1-r2,0,1));lat=np.arcsin(np.clip(y,-1,1));lon=np.arctan2(x,z)
    H,W=B.shape;h,w=A.shape[:2];s=lambda M,sh:nd.map_coordinates(M,[(0.5-lat/np.pi)*sh[0]-.5,(lon/(2*np.pi)+.5)*sh[1]-.5],order=1,mode='nearest')
    c=np.dstack([s(A[...,k],(h,w)) for k in range(3)]);b=nd.gaussian_filter(s(B,(H,W)),.8);gy,gx=np.gradient(b);q=relief*N/1000*1.0
    n=np.dstack([x-gx*q,y+gy*q,z]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    a=np.pi*(1-t);sun=np.array([np.sin(a),0,np.cos(a)]);mu0=(n*sun).sum(2);g0=x*sun[0]+z*sun[2];soft=np.clip((g0+.035)/.09,0,1);mu0=np.clip(mu0,0,1)*soft
    # the moon is not a smooth ball: its full face is evenly bright (Lommel-Seeliger law)
    br=mu0/(mu0+np.clip(z,.06,1)+1e-4)*2;br=np.clip(br,0,1.5)**.85;l=c.mean(2,keepdims=True);m=l.mean();lum=np.clip((l-.0)/max(1e-3,np.percentile(l[r2<1],99)),0,1)**1.15
    v=lum[...,0]*br*(1.0 if t>.9 else 1.12);edge=np.clip((1-np.sqrt(r2))*R+.5,0,1);al=np.clip(br*3.2-.10,0,1)*edge
    if kind=='gold':
        xs=[0,.25,.5,.75,1];C=np.array([[.20,.11,.03],[.55,.35,.12],[.86,.62,.25],[1,.84,.46],[1,.96,.78]]);rgb=np.dstack([np.interp(np.clip(v*1.08,0,1),xs,C[:,k]) for k in range(3)])
    else:rgb=np.clip(v[...,None]*1.08*np.array([1,.985,.95]),0,1)
    return Image.fromarray((np.dstack([rgb,al])*255).clip(0,255).astype('uint8'))
def glow(m,S=800,kind='silver'):
    N=m.width;k=int(N*1120/760);o=Image.new('RGBA',(k,k),(0,0,0,0));lit=Image.new('RGBA',(k,k),(0,0,0,0));p=(k-N)//2;col=(255,214,130) if kind=='gold' else (214,226,255);a=np.asarray(m).astype(float);al=a[...,3]*np.clip(a[...,:3].mean(2)/170,0,1);t=Image.new('RGBA',(N,N),col+(0,));t.putalpha(Image.fromarray(al.astype('uint8')));lit.paste(t,(p,p),t)
    for r,g in((N*.10,.42),(N*.03,.38)):
        b=lit.filter(ImageFilter.GaussianBlur(r));b.putalpha(b.split()[3].point(lambda v:int(v*g)));o.alpha_composite(b)
    o.alpha_composite(m,(p,p));return o.resize((S,S),Image.LANCZOS)
if __name__=='__main__':
    P='/home/claude/art/out/n/'
    for d in(354,325,295,236,177,118,59,30,10,0):
        for k in('silver','gold'):glow(disc(1-d/354,kind=k),kind=k).save(f'{P}r{k}{d}.png')
    c=Image.new('RGB',(5*330,4*330),(8,20,44))
    for r,k in enumerate(['silver','gold']):
        for j,d in enumerate((354,325,295,236,177,118,59,30,10,0)):i=Image.open(f'{P}r{k}{d}.png').resize((330,330));c.paste(i,(j%5*330,(r*2+j//5)*330),i)
    c.save('/tmp/n.png')
