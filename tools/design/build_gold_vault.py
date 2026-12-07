# Builds src/css/14-v91-gold-vault.css from the two readable design files in this folder.
#   gold-vault-navy.css  : rules start with ".G "  -> apply in both looks (Navy and White)
#   gold-vault-white.css : rules start with ".L "  -> White look only
# Then removes declarations that a later rule with the exact same selector already replaces (same place, not inside a different @media).
# Run: python3 tools/design/build_gold_vault.py && node tools/build.js
import re,os
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(os.path.dirname(here))
G='html[data-theme] body.gv ';L='html[data-theme=light][data-theme] body.gv '
navy=open(os.path.join(here,'gold-vault-navy.css')).read().replace('.G ',G)
white=open(os.path.join(here,'gold-vault-white.css')).read().replace('.L ',L)
css=navy+white
def blocks(s):
    i=0;n=len(s);res=[]
    while i<n:
        j=s.find('{',i)
        if j<0:res.append(('raw',s[i:]));break
        pre=s[i:j];k=j;d=0
        while k<n:
            if s[k]=='{':d+=1
            elif s[k]=='}':
                d-=1
                if d==0:break
            k+=1
        # keep comments as raw
        m=re.match(r'(\s*(?:/\*.*?\*/\s*)*)(.*)$',pre,re.S)
        res.append(('raw',m.group(1)));res.append(('rule',m.group(2).strip(),s[j+1:k]))
        i=k+1
    return res
def decls(body):
    out=[];d=0;cur=''
    for ch in body:
        if ch=='(':d+=1
        elif ch==')':d-=1
        if ch==';' and d==0:
            if cur.strip():out.append(cur.strip())
            cur=''
        else:cur+=ch
    if cur.strip():out.append(cur.strip())
    return out
bl=blocks(css)
# last occurrence of selector+property (top level only, keyframes/media left alone)
last={}
for idx,b in enumerate(bl):
    if b[0]=='rule' and not b[1].startswith('@'):
        for dcl in decls(b[2]):
            prop=dcl.split(':',1)[0].strip()
            last[(b[1],prop)]=(idx,'!important' in dcl)
out=[];removed=0
for idx,b in enumerate(bl):
    if b[0]=='raw':out.append(b[1]);continue
    if b[1].startswith('@'):out.append(b[1]+'{'+b[2]+'}');continue
    keep=[]
    for dcl in decls(b[2]):
        prop=dcl.split(':',1)[0].strip();li,limp=last[(b[1],prop)]
        if li!=idx and (limp or '!important' not in dcl):removed+=1;continue
        keep.append(dcl)
    if keep:out.append(b[1]+'{'+';'.join(keep)+'}')
res='/* Built by tools/design/build_gold_vault.py from gold-vault-navy.css and gold-vault-white.css. Edit those, not this file. */\n'+''.join(out)
open(os.path.join(root,'src','css','14-v91-gold-vault.css'),'w').write(res)
print('removed',removed,'replaced declarations; size',len(res))
