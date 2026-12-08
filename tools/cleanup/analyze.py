import json,glob,collections
runs=[json.load(open(f))['used'] for f in glob.glob('/tmp/cssclean/cov_*.json')]
keys=set().union(*[r.keys() for r in runs])
agg={}
for k in keys:
    m=sum(r.get(k,{}).get('m',0) for r in runs);w=sum(r.get(k,{}).get('w',0) for r in runs);bad=max(r.get(k,{}).get('bad',0) for r in runs)
    sel=next(r[k]['sel'] for r in runs if k in r)
    agg[k]=dict(m=m,w=w,bad=bad,sel=sel)
dead=[k for k,v in agg.items() if v['m']>0 and v['w']==0 and not v['bad']]
by=collections.Counter(k.split('|')[0] for k in dead)
tot=collections.Counter(k.split('|')[0] for k in agg)
for f in sorted(tot): print(f, 'matched-rules',tot[f],'overruled',by.get(f,0))
json.dump(dead,open('/tmp/cssclean/dead.json','w'))
print(len(dead))
