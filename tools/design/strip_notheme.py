# Removes selectors that only apply when no look is set (":root:not([data-theme=...])"). The app always sets one now.
import sys,re
def split_sel(sel):
    parts=[];d=0;cur=''
    for ch in sel:
        if ch in '([':d+=1
        elif ch in ')]':d-=1
        if ch==',' and d==0:parts.append(cur);cur=''
        else:cur+=ch
    parts.append(cur);return parts
def process(s):
    out=[];i=0;n=len(s);dropped=0
    while i<n:
        j=s.find('{',i)
        if j<0:out.append(s[i:]);break
        head=s[i:j]
        # find matching close
        d=0;k=j
        while k<n:
            if s[k]=='{':d+=1
            elif s[k]=='}':
                d-=1
                if d==0:break
            k+=1
        body=s[j+1:k]
        if head.strip().startswith('@'):
            if '{' in body:
                inner,dd=process(body);dropped+=dd;out.append(head+'{'+inner+'}')
            else:out.append(head+'{'+body+'}')
        else:
            lead=head[:len(head)-len(head.lstrip())];sels=split_sel(head.strip())
            keep=[x for x in sels if not re.search(r':not\(\[data-theme=["\']?(light|dark)["\']?\]\)',x)]
            dropped+=len(sels)-len(keep)
            if keep:out.append(lead+','.join(keep)+'{'+body+'}')
        i=k+1
    return ''.join(out),dropped
for p in sys.argv[1:]:
    s=open(p).read();t,dr=process(s);open(p,'w').write(t);print(p,'dropped',dr,'selectors',len(s)-len(t),'bytes')
