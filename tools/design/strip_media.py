# Removes top-level @media (prefers-color-scheme: ...) blocks. The app always sets data-theme, so these blocks only repeat rules.
import sys,re
def strip(s):
    out=[];i=0;n=len(s);removed=0
    while i<n:
        m=re.compile(r'@media[^{]*prefers-color-scheme[^{]*\{').search(s,i)
        if not m: out.append(s[i:]);break
        out.append(s[i:m.start()]);d=0;j=m.end()-1
        while j<n:
            if s[j]=='{':d+=1
            elif s[j]=='}':
                d-=1
                if d==0:break
            j+=1
        i=j+1;removed+=1
    return ''.join(out),removed
for p in sys.argv[1:]:
    s=open(p).read();t,r=strip(s);open(p,'w').write(t);print(p,'removed',r,'blocks',len(s)-len(t),'bytes')
