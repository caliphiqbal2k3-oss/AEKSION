import numpy as np
from PIL import Image,ImageDraw
from svgpathtools import parse_path
from scipy import ndimage as nd
P=[("M159 262 L159 212 Q161 186 192 165 Q216 151 262 135 Q322 114 345 90 L342 168 Q340 192 306 211 Q262 228 220 243 Q186 253 159 262Z",.86),
("M159 290 Q196 276 240 266 Q228 285 227 318 L227 371 Q192 390 158 428Z",.66),
("M229 428 L229 322 Q231 296 262 279 Q292 268 328 259 Q368 250 389 234 L389 300 Q386 334 350 352 Q300 368 265 389 Q246 402 229 428Z",1.0),
("M156 374 Q74 372 72 329 Q76 288 158 264 Q216 251 286 236 Q338 221 370 206 Q404 189 411 170 Q414 152 395 144 Q431 149 430 181 Q424 210 372 231 Q310 250 250 259 Q176 274 133 291 Q96 312 106 340 Q119 366 156 374Z",.95),
("M396 64 Q400 101 437 107 Q401 112 397 149 Q392 112 356 107 Q392 101 396 64Z",1.0)]
S=4;H=np.zeros((2048,2048))
for d,v in P:
    p=parse_path(d);pts=[]
    for s in p:
        k=1 if type(s).__name__=='Line' else 40
        pts+=[(s.point(i/k).real*S,s.point(i/k).imag*S) for i in range(k)]
    im=Image.new('L',(2048,2048));ImageDraw.Draw(im).polygon(pts,fill=255);m=np.asarray(im)>0
    H[nd.binary_dilation(m,iterations=9)]=0;H[m]=v
h=np.asarray(Image.fromarray(nd.gaussian_filter(H,4)).resize((512,512),Image.BOX));np.save('logo_h.npy',h)
L=Image.open('/home/claude/gh/AEKSION/aeksion-logo.png').convert('RGB');c=Image.new('RGB',(1536,512));c.paste(L,(0,0));g=Image.fromarray((h*255).clip(0,255).astype('uint8')).convert('RGB');c.paste(g,(512,0));c.paste(Image.blend(L,g,.5),(1024,0));c.save('/tmp/a.png')
