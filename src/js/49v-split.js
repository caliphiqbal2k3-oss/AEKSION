/* v203: the split that calculates. In To review (Split) and in the + form (Split with someone).
   splitBill is one rule for every bill and knows nothing about the app. The form below it keeps who shares, what was on the bill and who paid,
   and turns the answer into: my part = expense, the others = loans, and what somebody paid for me = Paid on my behalf. */
/* One rule for every bill.
 pay = what left my account. o.paid = {person index: what somebody else paid}. The whole bill = pay + that.
 people[i] = {n, k, v}: k 'eq' (share), 'plus' (share + v), 'less' (share - v), 'part' (v shares), 'exact' (v, all in), 'pct' (v % of the bill, all in), menu prices: v = own price. treat:true = I pay it for them. people[0] is me (me:false when I take no part).
 'own' = only the items he had, nothing of the rest.
 items = [{a, who:[indexes]}]: something only for some people. The same index twice = he had two of them.  o.menu: prices are from the menu, tax, delivery and discount follow them.  o.round: 0, .25, .5 or 1.  o.dec: 2 or 0 (rupees) */
function splitBill(pay,people,items,o){o=o||{};items=items||[];var U=Math.pow(10,o.dec==null?2:o.dec),c=function(x){return Math.round((+x||0)*U+(x<0?-1e-7:1e-7))},pd=o.paid||{},T=c(pay),n=people.length,i;
  Object.keys(pd).forEach(function(k){T+=c(pd[k])});var bad=function(m,x){return {err:m,by:x/U}};
  var it=people.map(function(){return 0}),itS=0;items.forEach(function(q){if(!(q.a>0)||!q.who.length)return;q.who.forEach(function(k){it[k]+=q.a*U/q.who.length});itS+=q.a*U});
  var fix=function(p){return p.k==='exact'||p.k==='pct'},part=[],on=people.map(function(p,k){return !(k===0&&p.me===false)});
  if(o.menu){var s=0;people.forEach(function(p,k){part[k]=on[k]?(+p.v||0)*U+it[k]:0;s+=part[k]});if(!(s>0))return bad('none',T);part=part.map(function(x){return x*T/s})}
  else{var rest=T,w=0;people.forEach(function(p,k){if(!on[k]){part[k]=0;return}if(fix(p)){part[k]=p.k==='pct'?T*(+p.v||0)/100:(+p.v||0)*U;rest-=part[k];return}part[k]=it[k]+(p.k==='plus'?(+p.v||0)*U:p.k==='less'?-(+p.v||0)*U:0);rest-=part[k];w+=p.k==='own'?0:p.k==='part'?(+p.v||1):1});
    if(rest<-.5)return bad('much',-rest);if(!w&&rest>.5)return bad('left',rest);
    people.forEach(function(p,k){if(on[k]&&!fix(p)&&w)part[k]+=rest*(p.k==='own'?0:p.k==='part'?(+p.v||1):1)/w})}
  /* rounding: everybody else first, what remains is for me; if I take no part, for the biggest part that is not exact */
  var st=Math.max(1,Math.round((o.round||0)*U)),a=part.map(function(x,k){var z=people[k].k==='exact'&&!o.menu?1:st;return Math.round(x/z+1e-7)*z}),h=on[0]&&!(fix(people[0])&&!o.menu)?0:-1;if(h<0)part.forEach(function(x,k){if(on[k]&&(o.menu||!fix(people[k]))&&(h<0||x>part[h]))h=k});if(h<0)h=on[0]?0:1;
  a[h]=T-a.reduce(function(s,x,k){return k===h?s:s+x},0);for(i=0;i<n;i++)if(a[i]<0)return bad('minus',-a[i]);
  /* who owes whom. What I treat is my own spending */
  var mine=0,bal=a.map(function(x,k){if(k===0||people[k].treat){mine+=x;return c(pd[k]||0)}return c(pd[k]||0)-x}),b=c(pay)-mine,loans=[],borrowed=[],other=[];
  var de=[],cr=[];for(i=1;i<n;i++){if(bal[i]<0)de.push([i,-bal[i]]);if(bal[i]>0)cr.push([i,bal[i]])}
  if(b>0)de.forEach(function(d){var x=Math.min(b,d[1]);if(x>0){loans.push({i:d[0],a:x/U});d[1]-=x;b-=x}});else if(b<0)cr.forEach(function(d){var x=Math.min(-b,d[1]);if(x>0){borrowed.push({i:d[0],a:x/U});d[1]-=x;b+=x}});
  de.forEach(function(d){cr.forEach(function(q){var x=Math.min(d[1],q[1]);if(x>0){other.push({from:d[0],to:q[0],a:x/U});d[1]-=x;q[1]-=x}})});
  return {total:T/U,rest:(o.menu?0:Math.round(rest))/U,w:o.menu?0:w,part:a.map(function(x){return x/U}),mine:mine/U,loans:loans,borrowed:borrowed,other:other}}
/* ---------- the form ---------- */
function spCur(sp){var c=capGet(sp.id);return acc(sp.acct)?accCur(sp.acct):c?capCurOf(c):base()}
function spTot(sp){var c=capGet(sp.id);return c?+c.amount:0}
function spM(sp,x){return money(x,spCur(sp),x%1?2:null)}
function spInit(sp){sp.me=sp.me||{on:true,k:'eq',v:''};sp.who=sp.who||[];sp.items=sp.items||[];sp.loans=[];return sp}
function spAll(sp){return [sp.me].concat(sp.who)}
function spNm(sp,i){return i?sp.who[i-1].n:'You'}
function spKey(sp,i){return i?personKey(sp.who[i-1].n):'@me'}
function spItems(sp){var keys=spAll(sp).map(function(p,i){return spKey(sp,i)});return sp.items.map(function(q){var w=[];keys.forEach(function(k,i){if(i||sp.me.on)for(var n=0;n<(q.who[k]||0);n++)w.push(i)});return {a:num(q.a)||0,n:q.n,who:w}})}
function spCalc(sp){var t=spTot(sp),cur=spCur(sp),any=function(x){return (num(x)||0)%1>0},its=spItems(sp),all=spAll(sp),pd={};
  var ps=all.map(function(p,i){return {k:p.k==='own'&&!its.length?'eq':p.k,v:num(p.v)||0,treat:!!(i&&p.treat),me:i?undefined:p.on}});if(sp.paidOn)sp.who.forEach(function(p,i){var v=num(p.paid)||0;if(v>0)pd[i+1]=v});
  var dec=cur==='PKR'&&!any(t)&&!all.some(function(p){return any(p.v)||any(p.paid)})&&!sp.items.some(function(q){return any(q.a)})?0:2;
  return splitBill(t,ps,its,{menu:sp.menu,round:sp.whole?1:0,paid:pd,dec:dec})}
/* what one person had: his items, and his share of the rest */
function spHad(sp,i,r,plainTxt){var out=[],s=0;spItems(sp).forEach(function(q){var n=q.who.filter(function(x){return x===i}).length;if(!n)return;var v=r2(q.a*n/q.who.length);s+=v;out.push((n>1?n+' ':'')+(q.n||'Item')+(sp.menu?'':' '+plain(v,v%1?2:0,true)))});
  var p=spAll(sp)[i];if(!out.length||p.k==='exact'||p.k==='pct')return plainTxt?'':out.join(', ');var rest=r&&!r.err&&!sp.menu?r2(r.part[i]-s):0;if(rest>0.02)out.push((r.w===1?'the rest ':'shared part ')+plain(rest,rest%1?2:0,true));return out.join(', ')}
var SP_K=[['eq','Equal'],['plus','+ Extra'],['less','− Less'],['exact','Exact'],['part','Parts'],['pct','%']];
function spSub(sp,i,r){var p=spAll(sp)[i],v=esc(String(p.v||'0')),had=esc(spHad(sp,i,r)),k=sp.menu?'Menu price '+v:{eq:'Equal part',plus:'Equal part + '+v,less:'Equal part − '+v,part:v+' parts',exact:'Exact amount',pct:v+'% of the bill',own:'Only his items'}[p.k]||'';
  if(p.k==='own'&&i===0)k='Only your items';if(had)k=p.k==='own'||(p.k==='eq'&&!sp.menu)?had:k+' · '+had;return (i&&p.treat?'Your treat · ':'')+k}
/* the sum in words */
function spSay(sp,r){var m=function(x){return esc(plain(x,x%1?2:0,true))};
  if(r.err==='much')return '<b class="neg">'+spM(sp,r.by)+' too much.</b> <span class="neg">Make an amount smaller.</span>';
  if(r.err==='left')return '<b class="neg">'+spM(sp,r.by)+' is left.</b> <span class="neg">Make one of you Equal, or change an amount.</span>';
  if(r.err==='none')return 'Tap each name and type his menu price.';
  if(r.err)return '<span class="neg">Someone would pay less than nothing. Check the amounts.</span>';
  var o=[],T=r.total;if(T>spTot(sp)+.004)o.push('The whole bill was '+m(T)+'.');
  if(sp.menu){var s=0;spAll(sp).forEach(function(p,i){if(i||sp.me.on)s+=num(p.v)||0});sp.items.forEach(function(q){s+=num(q.a)||0});s=r2(s);o.push('The menu prices make '+m(s)+', the bill was '+m(T)+'.'+(Math.abs(T-s)>.004?' The '+(T>s?'':'discount of ')+m(Math.abs(T-s))+(T>s?' more':'')+' is shared by what each one ordered.':''))}
  else if(r.w>0&&r.rest>.004){var k=r2(T-r.rest),c=r.w===1?[]:[1];o.push((k>.004?m(T)+' − '+m(k)+' = '+m(r.rest)+(c.length?', then ':'.'):'')+(c.length?m(r.rest)+' ÷ '+r.w+(spAll(sp).some(function(p){return p.k==='part'})?' parts':'')+' = <b>'+m(r2(r.rest/r.w))+' each</b>.':''))}
  var tr=r2(sp.who.reduce(function(s,p,i){return s+(p.treat?r.part[i+1]:0)},0));if(tr>0)o.push('With your treat, <b>'+m(r.mine)+'</b> is your expense.');
  r.borrowed.forEach(function(b){o.push('You owe '+esc(spNm(sp,b.i))+' '+m(b.a)+'. It is saved as Paid on my behalf.')});
  if(sp.paidOn)r.loans.forEach(function(b){o.push(esc(spNm(sp,b.i))+' owes you '+m(b.a)+'.')});
  r.other.forEach(function(b){o.push(esc(spNm(sp,b.from))+' owes '+esc(spNm(sp,b.to))+' '+m(b.a)+'. That is not your money, so it is not saved.')});
  if(sp.items.length)o.push('Together <b>'+m(T)+'</b>, the whole bill.');return o.join(' ')}
function spPeople(sp){var seen={},o=[];sp.who.forEach(function(p){seen[personKey(p.n)]=1});['lent','borrowed'].forEach(function(d){personAll(d).slice().sort(function(a,b){return a.stamp<b.stamp?1:-1}).forEach(function(g){var k=personKey(g.name);if(!seen[k]){seen[k]=1;o.push(g.name)}})});return o}
function spChip(act,t,on,x){return '<button type="button" class="chip" data-act="'+act+'" '+(x||'')+' aria-pressed="'+!!on+'">'+esc(t)+'</button>'}
function spRow(sp,i,r){var p=spAll(sp)[i],op=sp.open===i,ks=SP_K.slice();if(sp.items.length)ks.push(['own',i?'Only his items':'Only my items']);
  var h='<div class="sp-r"><button type="button" class="sp-h" data-act="cs-row" data-i="'+i+'" aria-expanded="'+op+'"><span><b>'+esc(spNm(sp,i))+'</b><small id="cs-t'+i+'">'+spSub(sp,i,r)+'</small></span><strong id="cs-r'+i+'">'+(r.err?'…':spM(sp,r.part[i]))+'</strong><i aria-hidden="true">'+(op?'⌃':'⌄')+'</i></button>';
  if(sp.menu)h+='<div class="sp-v"><label for="cs-v'+i+'">Menu price</label><input type="text" id="cs-v'+i+'" inputmode="decimal" placeholder="0" value="'+esc(p.v)+'"></div>';
  if(op){if(!sp.menu){h+='<div class="chips sp-k">'+ks.map(function(k){return spChip('cs-kind',k[1],p.k===k[0],'data-i="'+i+'" data-v="'+k[0]+'"')}).join('')+'</div>';
      if(p.k!=='eq'&&p.k!=='own')h+='<div class="sp-v"><label for="cs-v'+i+'">'+{plus:'More than an equal part',less:'Less than an equal part',exact:i?'He pays, in all':'You pay, in all',part:'How many parts? 2 if he brought a friend',pct:'Percent of the bill'}[p.k]+'</label><input type="text" id="cs-v'+i+'" inputmode="decimal" placeholder="0" value="'+esc(p.v)+'"></div>'}
    if(i){h+='<div class="chips sp-k">'+spChip('cs-treat','My treat',p.treat,'data-i="'+i+'"')+'</div>';
      if(!p.treat)h+='<div class="field"><label for="cs-n'+i+'">Note on the loan</label><input type="text" id="cs-n'+i+'" maxlength="200" value="'+esc(p.note||'')+'" placeholder="'+esc(spNote(sp,i,r))+'"></div>'+(blOn()?'<div class="amn-wrap" id="cs-bw'+i+'" hidden><div class="amn-row"><label class="chk amn-chk"><input type="checkbox" id="cs-b'+i+'"'+(p.skip?' checked':'')+'><span>Already in the budget app</span></label></div><p class="sm muted" id="cs-bh'+i+'"></p></div>':'')}}
  return h+'</div>'}
function spNote(sp,i,r){var c=capGet(sp.id)||{},had=spHad(sp,i,r,true),mr=String(c.merchant||'').trim();if(had)return ((mr?mr+': ':'')+had).slice(0,200);
  if(sp.typed)return (mr||'Shared bill').slice(0,200);return (capCashCur(c)?'From a cash payment'+(mr?': '+mr:''):'From a card payment'+(mr?' at '+mr:'')).slice(0,200)}
function spRest(sp,r){return !r.err&&!sp.menu&&r.rest>.004?r.rest:0}
function spRestWho(sp){var a=spAll(sp).map(function(p,i){return (i||sp.me.on)&&['eq','plus','less','part'].indexOf(p.k)>=0?spNm(sp,i):''}).filter(Boolean),n=spAll(sp).filter(function(p,i){return i||sp.me.on}).length;return a.length===1?'Only '+(a[0]==='You'?'you':a[0]):a.length===n?'Shared by all':a.join(', ')}
function spBill(sp,r){var rs=spRest(sp,r);return '<div class="card sp-c"><h2>What was on the bill?</h2><div class="list">'+sp.items.map(function(q,k){var w=spAll(sp).map(function(p,i){var n=q.who[spKey(sp,i)]||0;return n&&(i||sp.me.on)?spNm(sp,i)+(n>1?' ×'+n:''):''}).filter(Boolean).join(', ');
    return '<button type="button" class="row" data-act="cs-item" data-i="'+k+'"><span class="r-main"><b>'+esc(q.n||'Item '+(k+1))+'</b><small>'+esc(w)+'</small></span><span class="amt">'+spM(sp,num(q.a)||0)+'</span></button>'}).join('')+
    '<button type="button" class="row" data-act="cs-rest" id="cs-rest"'+(rs?'':' hidden')+'><span class="r-main"><b>The rest</b><small>'+esc(spRestWho(sp))+'</small></span><span class="amt" id="cs-restv">'+(rs?spM(sp,rs):'')+'</span></button></div><button type="button" class="btn" data-act="cs-item" data-i="-1">Add an item</button></div>'}
function spSw(id,t,s,on,x){return '<button type="button" class="sp-sw" role="switch" aria-checked="'+!!on+'" data-act="cs-sw" data-v="'+id+'"><span><b>'+t+'</b><small>'+s+'</small></span><i></i></button>'+(x||'')}
function spMore(sp){return '<div class="card sp-c"><h2>More</h2>'+spSw('paidOn','Someone else paid a part','The bill was bigger than your payment',sp.paidOn,sp.paidOn?sp.who.map(function(p,i){return '<div class="sp-v"><label for="cs-pay'+(i+1)+'">'+esc(p.n)+' paid</label><input type="text" id="cs-pay'+(i+1)+'" inputmode="decimal" placeholder="0" value="'+esc(p.paid||'')+'"></div>'}).join(''):'')+
   spSw('menu','Prices from the menu','Delivery, tax or a discount is shared by what each one ordered',sp.menu)+spSw('whole','Whole '+(spCur(sp)==='AED'?'dirhams':spCur(sp)==='PKR'?'rupees':'amounts'),'No small change for the others',sp.whole)+'</div>'}
function spEdit(sp){var e=sp.ed,r=spCalc(sp),hd,b;
  if(e.rest){b=spAll(sp).map(function(p,i){return !i&&!sp.me.on?'':['eq','own'].indexOf(p.k)<0?'':spChip('cs-restw',spNm(sp,i),p.k==='eq','data-i="'+i+'"')}).join('');
    return '<h2>The rest</h2><p class="sm muted">'+(spRest(sp,r)?spM(sp,spRest(sp,r))+' of the bill is left after the items. ':'')+'Who had it? It is shared equally by the names you choose.</p><div class="chips">'+b+'</div><div class="err" id="cs-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn primary" data-act="cs-ed-ok">Done</button></div></div>'}
  b=spAll(sp).map(function(p,i){if(!i&&!sp.me.on)return '';var n=e.who[spKey(sp,i)]||0;return spChip('cs-iw',spNm(sp,i)+(n>1?' ×'+n:''),n,'data-i="'+i+'"')}).join('');
  return '<h2>'+(e.i<0?'Add an item':'Change this item')+'</h2><div class="two"><div class="field"><label for="cs-in">What was it (optional)</label><input type="text" id="cs-in" maxlength="40" value="'+esc(e.n)+'" placeholder="e.g. Karak"></div><div class="field"><label for="cs-ia">Price of all of them</label><input type="text" id="cs-ia" inputmode="decimal" value="'+esc(e.a)+'" placeholder="0"></div></div>'+
   '<div class="card sp-c"><h2>Who had it?</h2><div class="chips">'+b+(Object.keys(e.who).length?'<button type="button" class="linkbtn" data-act="cs-iw0">Clear</button>':'')+'</div><p class="sm muted">Tap a name again if he had two.</p><p class="sm" id="cs-isay">'+spItSay(sp)+'</p></div><div class="err" id="cs-err" role="alert"></div>'+
   (e.i<0?'':'<button type="button" class="btn danger" data-act="cs-idel">Remove this item</button>')+'<div class="savebar"><div class="actions"><button class="btn" data-act="cs-ed-no">Cancel</button><button class="btn primary" data-act="cs-ed-ok">'+(e.i<0?'Add':'Save')+'</button></div></div>'}
function spItSay(sp){var e=sp.ed,a=num(e.a)||0,n=0;Object.keys(e.who).forEach(function(k){n+=e.who[k]});if(!(a>0)||!n)return '';return n===1?'':esc(plain(a,a%1?2:0,true)+' ÷ '+n+' = ')+'<b>'+esc(plain(r2(a/n),r2(a/n)%1?2:0,true))+' each</b>'}
function capSplitHtml(){var sp=spInit(S.form.capSplit),c=capGet(sp.id);if(!c)return '';if(sp.ed)return spEdit(sp);spSync(sp);var r=spCalc(sp),sug=spPeople(sp).slice(0,sp.allP?40:6),more=spPeople(sp).length>6&&!sp.allP;
  return '<h2>Split '+(sp.typed?'with someone':'this payment')+'</h2><p class="sm muted"><b>'+esc(c.merchant||(sp.typed?'This expense':'Unknown shop'))+'</b> · '+money(+c.amount,capCurOf(c))+'. Tap who shares it. Everyone starts equal.</p>'+
   (sp.typed?'':'<div class="field"><label for="cs-acct">Paid from</label><select id="cs-acct">'+(!acc(sp.acct)?'<option value="" selected>Choose account</option>':'')+accOptions(sp.acct,null,capCurOf(c))+'</select></div>')+
   (sp.items.length?spBill(sp,r):'')+
   '<div class="card sp-c"><h2>Who shares it?</h2><div class="chips">'+spChip('cs-me','You',sp.me.on)+sp.who.map(function(p,i){return spChip('cs-who',p.n,true,'data-i="'+i+'"')}).join('')+sug.map(function(n){return spChip('cs-add',n,false,'data-name="'+esc(n)+'"')}).join('')+(more?'<button type="button" class="chip" data-act="cs-allp">More names</button>':'')+'<button type="button" class="chip" data-act="cs-newp" aria-label="Add a new name">+</button></div>'+
   (sp.newP?'<div class="sp-v sp-new"><input type="text" id="cs-new" maxlength="60" placeholder="New name" aria-label="New name"><button type="button" class="btn" data-act="cs-addnew">Add</button></div>':'')+
   '<div>'+spAll(sp).map(function(p,i){return i||sp.me.on?spRow(sp,i,r):''}).join('')+'</div><p class="sm sp-say" id="cs-say" aria-live="polite">'+spSay(sp,r)+'</p></div>'+
   (sp.more?spMore(sp):'')+'<div class="actions">'+(sp.items.length?'':'<button type="button" class="btn" data-act="cs-item" data-i="-1">Only for some of you</button>')+(sp.more?'':'<button type="button" class="btn" data-act="cs-more">More</button>')+'</div>'+
   '<div id="cs-mine"'+(r.err||r.mine>0?'':' hidden')+'>'+sp.spends.map(function(q,i){var sx=i?String(i):'';return '<div class="card sp-c"><h2>'+(i?'Another category':'Your part')+(i?'':' <span id="cs-minev">'+spM(sp,num(sp.spends[0].amount)||0)+'</span>')+'</h2>'+(i?'<div class="two"><div class="field"><label for="cs-spend'+sx+'">Amount</label><input type="text" id="cs-spend'+sx+'" inputmode="decimal" value="'+esc(q.amount)+'" placeholder="0"></div>':'<div class="two">')+
     '<div class="field"><label for="cs-cat'+sx+'">Category</label>'+catBox('<select id="cs-cat'+sx+'">'+pfmCats(q.cat).replace('Choose a category','Choose')+'</select>')+'</div>'+(i?'</div>':'')+'<div class="field"><label for="cs-note'+sx+'">What was it</label><input type="text" id="cs-note'+sx+'" maxlength="120" value="'+esc(q.note)+'"></div>'+(i?'':'</div>')+(i?'<button type="button" class="btn" data-act="cs-delspend" data-i="'+i+'">Remove this part</button>':'')+'</div>'}).join('')+
   '<div class="actions"><button type="button" class="btn" data-act="cs-addspend">Add another category</button></div>'+trpSeg(sp)+cntBlock(cntX('split'),'split')+(tagsReady()?pfmTag(sp.tag):'')+'</div>'+
   '<div class="err" id="cs-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="'+(sp.typed?'cs-back':'cap-open')+'">Back</button><button class="btn primary" data-act="cs-save" id="cs-save">Save split</button></div></div>'}
/* my first category gets what the other ones leave */
function spSync(sp){var r=spCalc(sp),t=r.err?0:r.mine;sp.spends.forEach(function(q,i){if(i)t=r2(t-(num(q.amount)||0))});sp.spends[0].amount=String(t);return r}
function capSplitRead(){var sp=S.form&&S.form.capSplit;if(!sp)return;spInit(sp);var g=function(i){var e=document.getElementById(i);return e?e.value:null},v;
  if((v=g('cs-acct'))!=null)sp.acct=v;if((v=g('pf-tag'))!=null)sp.tag=v;spAll(sp).forEach(function(p,i){if((v=g('cs-v'+i))!=null)p.v=v;if(i){if((v=g('cs-n'+i))!=null)p.note=v;if((v=g('cs-pay'+i))!=null)p.paid=v;var b=document.getElementById('cs-b'+i);if(b)p.skip=b.checked}});
  if(sp.ed&&!sp.ed.rest){if((v=g('cs-in'))!=null)sp.ed.n=v;if((v=g('cs-ia'))!=null)sp.ed.a=v}
  sp.spends.forEach(function(q,i){var sx=i?String(i):'';if(i&&(v=g('cs-spend'+sx))!=null)q.amount=v;if((v=g('cs-cat'+sx))!=null)q.cat=v;if((v=g('cs-note'+sx))!=null)q.note=v});spSync(sp)}
/* the budget app box shows only for a connected person while copying is on */
function spBl(sp,p){if(!blOn()||blCfg().paused||!blCurOk(spCur(sp)))return null;return blFriend(p.n)}
function capLeftShow(){capSplitRead();var sp=S.form&&S.form.capSplit;if(!sp)return;var q=$('#cs-isay');if(q)q.innerHTML=spItSay(sp);if(!$('#cs-say'))return;var r=spCalc(sp);
  spAll(sp).forEach(function(p,i){var a=document.getElementById('cs-r'+i),t=document.getElementById('cs-t'+i),n=document.getElementById('cs-n'+i),w=document.getElementById('cs-bw'+i);if(a)a.textContent=r.err?'…':spM(sp,r.part[i]);if(t)t.innerHTML=spSub(sp,i,r);if(n)n.placeholder=spNote(sp,i,r);
    if(w){var id=spBl(sp,p);w.hidden=!id;if(id)document.getElementById('cs-bh'+i).textContent='If this is off, '+blPpl()[id].name+' gets a copy with the amount, date and note. Turn it on if it is already there, so it does not count twice.'}});
  $('#cs-say').innerHTML=spSay(sp,r);var mv=$('#cs-minev'),mb=$('#cs-mine'),rs=$('#cs-rest');if(mv)mv.textContent=spM(sp,num(sp.spends[0].amount)||0);if(mb)mb.hidden=!r.err&&!(r.mine>0);if(rs){rs.hidden=!spRest(sp,r);$('#cs-restv').textContent=spRest(sp,r)?spM(sp,spRest(sp,r)):''}cntLive()}
function spDraw(top){capSplitRead();var s=$('#sheet').scrollTop;showSheet(capSplitHtml());$('#sheet').scrollTop=top?0:s;capLeftShow()}
function capSplit(id){var c=capGet(id);if(!c||c.amount==null)return;S.form={capSplit:{id:id,cap:c,acct:capGuess(c),spends:[{amount:'',cat:ccCatFor(c),note:String(c.merchant||'')}]}};showSheet(capSplitHtml());capLeftShow()}
/* from the + form: the same split for an expense that is being typed */
function splitTyped(){readForm();var f=S.form,er=$('#f-err'),a=acc(f.account_id),am=num(f.amount);if(!(am>0)){er.textContent='Type the amount first.';return}if(am>10000000){er.textContent='That amount looks too big. Check for an extra zero.';return}if(!a){er.textContent='Choose an account.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date||'')){er.textContent='Choose a date.';return}
  S.form={capSplit:{id:'@typed',back:f,acct:a.id,tag:f.tag||'',trp:f.trp,cx:{kind:'expense',cnt:f.cnt,cr:f.cr},typed:{id:'@typed',amount:r2(am),currency:a.currency,merchant:String(f.desc||'').trim(),card:'',source:'typed',paid_at:f.date+'T12:00:00'},spends:[{amount:'',cat:f.category_id||'',note:String(f.desc||'').trim()}]}};showSheet(capSplitHtml());capLeftShow()}
async function capSplitSave(){capSplitRead();var sp=S.form.capSplit,c=capGet(sp.id),er=$('#cs-err');if(!c)return;er.textContent='';
  var a=acc(sp.acct);if(!a){er.textContent='Choose the account.';return}var r=spCalc(sp),M=function(x){return spM(sp,x)};
  if(r.err){er.textContent={much:M(r.by||0)+' too much. Make an amount smaller.',left:M(r.by||0)+' is left. Make one of you Equal, or change an amount.',none:'Type the menu prices first.',minus:'Someone would pay less than nothing. Check the amounts.'}[r.err];return}
  if(sp.paidOn&&!sp.who.some(function(p){return num(p.paid)>0})){er.textContent='Type what the other person paid, or turn that switch off.';return}
  var sl=[],j;if(r.mine>0)for(j=0;j<sp.spends.length;j++){var R=sp.spends[j],am0=r2(num(R.amount)||0);if(j&&!(am0>0)&&!R.cat)continue;if(!(am0>0)){if(!j&&am0===0&&sp.spends.length>1)continue;er.textContent=j?'Enter the amount for spending part '+(j+1)+'.':'The other categories are more than your part ('+M(r.mine)+').';return}
    if(!R.cat){er.textContent=sp.spends.length>1?'Choose a category for spending part '+(j+1)+'.':'Choose a category for your part.';return}var tp=top(R.cat);if(tp&&tp.name==='Other'&&!String(R.note||'').trim()){er.textContent='Write what it was, so Other never hides anything.';return}sl.push({amount:am0,cat:R.cat,note:String(R.note||'').trim()})}
  var lcu=accCur(a.id);if(isSepCur(lcu)&&!pkReady()){er.textContent='One setup step is needed for '+lcu+': Settings → Where are you? → Copy setup script.';return}
  if(sl.length&&!cntApply(cntX('split'),{amount:1})){er.textContent=cntErr(lcu);return}
  if(amanaHeld()>0&&!sp.amnOk&&!isSepCur(lcu)&&r2(totalBase(balances()).sum-r2(+c.amount*txRate(a.id,1)))<amanaHeld()){sp.amnOk=true;er.textContent='This would use money you hold for others ('+money(amanaHeld(),base(),0)+'). Tap Save split again only if you really want to.';return}
  /* where my part came from: my own payment first, then what others paid for me */
  var src=[{a:r2(r.mine-r.borrowed.reduce(function(s,b){return s+b.a},0))}].concat(r.borrowed.map(function(b){return {a:b.a,who:canonName(spNm(sp,b.i))}})),parts=[],q=0;
  sl.forEach(function(s){var need=s.amount;while(need>0.004&&q<src.length){var x=r2(Math.min(need,src[q].a));if(x>0.004)parts.push({amount:x,cat:s.cat,note:s.note,who:src[q].who});need=r2(need-x);src[q].a=r2(src[q].a-x);if(src[q].a<0.005)q++}});
  var loans=r.loans.map(function(b){var p=sp.who[b.i-1];return {person:canonName(p.n),amount:b.a,skip:!!(p.skip&&spBl(sp,p)),note:(String(p.note||'').trim()||spNote(sp,b.i,r)).slice(0,200)}});
  var own=parts.filter(function(p){return !p.who}).length,had=sp.me.on?spHad(sp,0,r,true):'',src0=sp.typed?'':capCashCur(c)?'From the cash card':'From Apple Pay capture',tg=tagsReady()?canonTag(sp.tag):null,cxs=cntX('split'),btn=$('#cs-save'),tch=trpChoice(sp),spd=[],made={tx:[],pay:[],loan:[]},date=capDate(c);btn.disabled=true;btn.textContent='Saving…';
  try{if(S.offline||navigator.onLine===false)throw new Error('You are offline');var n=0;
    for(var i=0;i<parts.length;i++){var P=parts[i];if(!P.who)n++;var row={kind:'expense',account_id:a.id,amount:P.amount,rate:txRate(a.id,1),date:date,description:(P.note||c.merchant||(P.who?'Paid by '+P.who:'')).trim().slice(0,120),notes:(P.who?'Paid by '+P.who+' on my behalf, no cash from me':[src0+(own>1?(src0?' ':'')+'(part '+n+' of '+own+')':''),had].filter(Boolean).join(' · ')).slice(0,300),is_refund:false,is_adjustment:false,category_id:P.cat};if(tg)row.tag=tg;cntApply(cxs,row);/* the rows before this one are already in S.tx */
      var t=(await insertRows('transactions',[row]))[0];made.tx.push(t.id);S.tx=S.tx.concat(t);spd.push(t);if(P.who)await pfmDebt(P.who,lcu,P.amount,date,a.id,(P.note||c.merchant||'').trim(),made)}
    var nl=[];for(var k=0;k<loans.length;k++){var L=loans[k],ln=(await insertRows('loans',[Object.assign({person:L.person,amount:L.amount,date:date,due_date:null,note:L.note,direction:'lent'},lcu!==base()?{currency:lcu}:{})]))[0];made.loan.push(ln.id);nl.push(ln);S.loans=S.loans.concat(ln);
      var tl=(await insertRows('transactions',[{kind:'expense',account_id:a.id,amount:L.amount,rate:txRate(a.id,1),date:date,description:'Lent to '+L.person,is_adjustment:true,loan_id:ln.id}]))[0];made.tx.push(tl.id);S.tx=S.tx.concat(tl)}
    if(!sp.typed&&!(await capMark(c.id,'accepted')))throw new Error('Could not mark the payment as done.');
    if(!(await trpApply(tch,spd)))trpFail();var sk=nl.filter(function(x,z){return loans[z].skip}).map(function(x){return x.id});if(sk.length)await blSkip(sk,true);var again=!sp.typed&&(S.cap||[]).length;S.form=null;closeSheet();render();toast('Saved. '+(nl.length?'Loan'+(nl.length>1?'s':'')+' added.':''));if(again)setTimeout(openCap,400)}
  catch(e){var z;for(z=made.pay.length-1;z>=0;z--){try{await deleteRow('loan_payments',made.pay[z]);S.lpay=S.lpay.filter(function(x){return x.id!==made.pay[z]})}catch(x){}}for(z=made.tx.length-1;z>=0;z--){try{await deleteRow('transactions',made.tx[z])}catch(x){}}for(z=made.loan.length-1;z>=0;z--){try{await deleteRow('loans',made.loan[z])}catch(x){}}
    S.tx=S.tx.filter(function(x){return made.tx.indexOf(x.id)<0});S.loans=S.loans.filter(function(x){return made.loan.indexOf(x.id)<0});btn.disabled=false;btn.textContent='Save split';er.textContent=friendly(e)+' Nothing was saved.'}}
function spAdd(sp,n){n=canonName(n);if(!n)return;if(sp.who.length>=14){toast('That is the most people for one bill.');return}if(personKey(n)==='you'||sp.who.some(function(p){return personKey(p.n)===personKey(n)})){toast(n+' is already there.');return}sp.who.push({n:n,k:sp.items.length&&!spAll(sp).some(function(p){return p.k==='eq'})?'own':'eq',v:''})}
function spF(){capSplitRead();return S.form&&S.form.capSplit}
Object.assign(BACT,{'cs-typed':function(){splitTyped()},'cs-back':function(){var f=S.form.capSplit.back;S.form=f;showSheet(txHtml())},'cs-save':function(){capSplitSave()},
  'cs-me':function(){var sp=spF();if(sp.me.on&&!sp.who.length){toast('Choose who shares it first.');return}sp.me.on=!sp.me.on;if(sp.open===0)sp.open=null;spDraw()},
  'cs-add':function(t){var sp=spF();spAdd(sp,t.dataset.name);spDraw()},'cs-who':function(t){var sp=spF(),i=+t.dataset.i,k=personKey(sp.who[i].n);sp.who.splice(i,1);sp.open=null;sp.items.forEach(function(q){delete q.who[k]});sp.items=sp.items.filter(function(q){return Object.keys(q.who).length});if(!sp.who.length)sp.me.on=true;spDraw()},
  'cs-allp':function(){var sp=spF();sp.allP=true;spDraw()},'cs-newp':function(){var sp=spF();sp.newP=!sp.newP;spDraw();var e=$('#cs-new');if(e)e.focus()},'cs-addnew':function(){var sp=spF(),n=nameClean($('#cs-new').value);if(!n){$('#cs-new').focus();return}spAdd(sp,n);sp.newP=false;spDraw()},
  'cs-row':function(t){var sp=spF(),i=+t.dataset.i;sp.open=sp.open===i?null:i;spDraw()},'cs-kind':function(t){var sp=spF(),i=+t.dataset.i,p=spAll(sp)[i],v=t.dataset.v;if(p.k!==v){p.v=v==='part'?'2':'';p.k=v}spDraw();var e=document.getElementById('cs-v'+i);if(e&&!e.value)e.focus()},
  'cs-treat':function(t){var sp=spF(),p=sp.who[+t.dataset.i-1];p.treat=!p.treat;spDraw()},'cs-more':function(){var sp=spF();sp.more=true;spDraw()},
  'cs-sw':function(t){var sp=spF(),v=t.dataset.v;if(v==='paidOn'&&!sp.who.length){toast('Choose who shares it first.');return}sp[v]=!sp[v];if(v==='menu')spAll(sp).forEach(function(p){p.v='';if(p.k!=='own')p.k='eq'});spDraw();if(v==='paidOn'&&sp.paidOn&&$('#cs-pay1'))$('#cs-pay1').focus()},
  'cs-item':function(t){var sp=spF(),i=+t.dataset.i;if(!sp.who.length){toast('Choose who shares it first.');return}if(i<0&&sp.items.length>=30){toast('That is the most items for one bill.');return}var q=sp.items[i];sp.ed=q?{i:i,n:q.n,a:q.a,who:Object.assign({},q.who)}:{i:-1,n:'',a:'',who:{}};sp.top=$('#sheet').scrollTop;spDraw(true)},
  'cs-rest':function(){var sp=spF();sp.ed={rest:true};sp.top=$('#sheet').scrollTop;spDraw(true)},'cs-restw':function(t){var sp=spF(),p=spAll(sp)[+t.dataset.i];if(p.k==='eq'&&spAll(sp).filter(function(x,i){return (i||sp.me.on)&&['eq','plus','less','part'].indexOf(x.k)>=0}).length<2){toast('Someone must have it. Tap the other name first.');return}p.k=p.k==='eq'?'own':'eq';p.v='';spDraw()},
  'cs-iw':function(t){var sp=spF(),k=spKey(sp,+t.dataset.i),w=sp.ed.who;w[k]=Math.min(20,(w[k]||0)+1);spDraw()},'cs-iw0':function(){var sp=spF();sp.ed.who={};spDraw()},
  'cs-ed-no':function(){var sp=spF();sp.ed=null;spDraw();$('#sheet').scrollTop=sp.top||0},'cs-idel':function(){var sp=spF();sp.items.splice(sp.ed.i,1);sp.ed=null;if(!sp.items.length)spAll(sp).forEach(function(p){if(p.k==='own')p.k='eq'});spDraw();$('#sheet').scrollTop=sp.top||0},
  'cs-ed-ok':function(){var sp=spF(),e=sp.ed;if(!e.rest){if(!(num(e.a)>0)){$('#cs-err').textContent='Type the price.';return}if(!Object.keys(e.who).length){$('#cs-err').textContent='Tap who had it.';return}var q={n:String(e.n||'').trim(),a:e.a,who:e.who};if(e.i<0)sp.items.push(q);else sp.items[e.i]=q}sp.ed=null;spDraw();$('#sheet').scrollTop=sp.top||0},
  'cs-addspend':function(){var sp=spF();if(sp.spends.length<8)sp.spends.push({amount:'',cat:'',note:''});spDraw();var e=document.getElementById('cs-spend'+(sp.spends.length-1));if(e)e.focus()},'cs-delspend':function(t){var sp=spF(),i=+t.dataset.i;if(i>0)sp.spends.splice(i,1);spDraw()}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='cs-new'){e.preventDefault();BACT['cs-addnew']()}});
