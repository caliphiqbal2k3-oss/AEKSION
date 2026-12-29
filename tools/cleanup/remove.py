import json,re,collections
dead=json.load(open('/tmp/cssclean/dead.json'))
agg={}
import glob
runs=[json.load(open(f))['used'] for f in glob.glob('/tmp/cssclean/cov_*.json')]
sel={}
for r in runs:
    for k,v in r.items(): sel[k]=v['sel']
byf=collections.defaultdict(list)
for k in dead:
    f,l,c=k.split('|');
    if f.startswith('14-'):continue
    byf[f].append((int(l),int(c),sel[k]))
rep=[]
for f,lst in byf.items():
    p='src/css/'+f;t=open(p).read();lines=t.split('\n');starts=[0]
    for ln in lines: starts.append(starts[-1]+len(ln)+1)
    cuts=[]
    for l,c,s in lst:
        off=starts[l]+c
        assert t[off-1]=='{',(f,l,c,t[off-10:off+10])
        # selector start
        i=off-2;
        while i>=0:
            if t[i] in '};{': break
            if t.startswith('*/',i-1): break
            i-=1
        a=i+1
        got=re.sub(r'\s+','',t[a:off-1])
        exp=re.sub(r'\s+','',s)
        assert got==exp,(f,got,exp)
        # end
        d=1;k=off
        while d:
            if t[k]=='{':d+=1
            elif t[k]=='}':d-=1
            k+=1
        cuts.append((a,k))
    for a,b in sorted(cuts,reverse=True): t=t[:a]+t[b:]
    t=re.sub(r'@media[^{};]*\{\s*\}','',t)
    t=re.sub(r'\n{3,}','\n\n',t)
    open(p,'w').write(t);rep.append((f,len(cuts)))
print(rep,sum(x[1] for x in rep))
