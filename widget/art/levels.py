import subprocess,math,os
V='view=Khronos PBR Neutral'
P={'gold':'key=3.4 strip=3.4 surf=1.7 low=1.8 rim=.36 pz=2.1','silver':'key=5 strip=5 cool=1 surf=2.5 low=2.1 sw=1.8 pz=1.4 rim=.36 dim=.55 back=.16','red':'key=6.5 strip=6.5 cool=1 dim=.62 back=.17 surf=2.7 sw=2.0 pz=1.5 low=2.9 rim=.40'}
J=[('gold',f) for f in range(100,23,-4)]+[('silver',f) for f in (20,17,14,11,8,5,3)]+[('red',f) for f in (3,6,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100)]
J=[('silver',0)]+sorted(J,key=lambda j:(j[1]%20!=0,j[0]))
os.makedirs('lv',exist_ok=True)
for m,f in J:
    o=f'lv/{m}-{f}.png'
    if os.path.exists(o):continue
    x=f/100;l=0 if f==0 else max(.06,.02+.965*x);w=1+.85*math.sin(math.pi*min(1,x+.08)) 
    subprocess.run(['python3','render.py',o,str(l),m,'600','72',f'{w:.2f}',V]+P[m].split(),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
open('lv/done','w').write('1')
