/* ---------- v38: one total per person, person screen, tap-a-name, rename ---------- */
function nameClean(n){return String(n==null?'':n).replace(/\s+/g,' ').trim()}
function personKey(n){return nameClean(n).toLowerCase()}
/* v151: the person a loan belongs to, in its currency (PKR people are kept apart from AED ones) */
function loanPKey(l){return personKey(l.person)+(isBaseLoan(l)?'':'|'+lcur(l))}
function keyCurPart(k){var i=String(k||'').indexOf('|');return i<0?'':String(k).slice(i)}
function canonName(n){var c=nameClean(n),k=personKey(c);if(!k)return c;var best=null;S.loans.forEach(function(l){if(personKey(l.person)===k&&(!best||(l.created_at||l.date)>(best.created_at||best.date)))best=l});return best?nameClean(best.person):c}
function personGroups(dir){var m={},o=[];
  S.loans.filter(function(l){return ldir(l)===dir}).forEach(function(l){var k=loanPKey(l),g=m[k];
    if(!g){g=m[k]={key:k,dir:dir,cur:lcur(l),name:nameClean(l.person),stamp:l.created_at||l.date,loans:[],left:0,open:0,total:0,paid:0,lent:0};o.push(g)}
    g.loans.push(l);var r=loanLeft(l);g.left=r2(g.left+r);g.total=r2(g.total+loanTotal(l));g.paid=r2(g.paid+loanPaid(l.id));g.lent=r2(g.lent+ +l.amount);if(r>0)g.open++;
    if((l.created_at||l.date)>g.stamp){g.stamp=l.created_at||l.date;g.name=nameClean(l.person)}});
  o.forEach(function(g){var ds=g.loans.filter(function(l){return loanLeft(l)>0}).map(dueInfo).sort(function(a,b){return a.days-b.days});g.due=ds[0]||{txt:'',cls:'',days:99999}});
  return o}
/* v160: one person = one row. personGroups keeps each currency's sums apart; personAll puts a person's currencies side by side (never added together). show = the currencies still open, or all when everything is paid */
function keyName(k){var i=String(k||'').indexOf('|');return i<0?String(k||''):String(k).slice(0,i)}
function personAll(dir){var m={},o=[];personGroups(dir).forEach(function(g){var k=keyName(g.key),p=m[k];
    if(!p){p=m[k]={key:k,dir:dir,name:g.name,stamp:g.stamp,parts:[],loans:[],open:0};o.push(p)}
    p.parts.push(g);p.loans=p.loans.concat(g.loans);p.open+=g.open;if(g.stamp>p.stamp){p.stamp=g.stamp;p.name=g.name}});
  o.forEach(function(p){p.parts.forEach(function(g){g.name=p.name});p.parts.sort(function(a,b){if(!a.open!==!b.open)return a.open?-1:1;/* v188: what is finished goes below, as a record */return a.cur===base()?-1:b.cur===base()?1:curSort(a.cur,b.cur)});var op=p.parts.filter(function(g){return g.open>0});p.show=op.length?op:p.parts;
    p.due=op.map(function(g){return g.due}).sort(function(a,b){return a.days-b.days})[0]||{txt:'',cls:'',days:99999}});
  return o}
function personOf(dir,key){return personAll(dir).find(function(x){return x.key===keyName(key)})}
/* what tapping a person opens: the loan itself when there is only one, else their screen */
function personAct(p){return p.loans.length===1?'data-act="loan" data-id="'+esc(p.loans[0].id)+'"':'data-act="person" data-dir="'+p.dir+'" data-key="'+esc(p.key)+'"'}
function perCur(p,f){return p.show.map(function(g){return '<span class="pc">'+f(g)+'</span>'}).join('')}
function openGroups(dir){return personAll(dir).filter(function(g){return g.open>0}).sort(function(a,b){return a.due.days-b.due.days||(a.name<b.name?-1:1)})}
function doneGroups(){return personAll('lent').concat(personAll('borrowed')).filter(function(g){return g.open===0})}
function doneRow(g){var lent=g.dir==='lent',n=g.loans.length,v=function(p){return p.cur===base()&&g.parts.length===1?plain(p.total,0):money(p.total,p.cur,0)};
  return '<button class="row" '+personAct(g)+'><span class="r-main"><b>'+esc(g.name)+'</b><small>'+(n===1?(lent?'You lent ':'You borrowed '):n+' loans · '+(lent?'lent ':'borrowed '))+g.parts.map(v).join(' + ')+'</small></span><span class="pill">Paid</span></button>'}
function personBack(l){var g=personOf(ldir(l),loanPKey(l));
  if(!g)return '';var stm='<button class="btn" data-act="person-stmt" data-key="'+esc(g.key)+'" data-dir="'+g.dir+'">Send statement (PDF)</button>';return stm+(g.dir==='amana'?'':'<button class="btn" data-act="pfm" data-name="'+esc(g.name)+'" data-cur="'+esc(lcur(l))+'">'+esc(g.name)+' paid on my behalf</button>')+(g.loans.length<2?'<button class="btn" data-act="person-add" data-dir="'+g.dir+'" data-key="'+esc(loanPKey(l))+'">'+(g.dir==='amana'?'Add more':'Add another loan')+'</button>':'')+(g.loans.length>1?'<button class="btn" data-act="person" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'">All of '+esc(g.name)+(g.dir==='amana'?'\'s amana':'\'s loans')+'</button>':'<button class="btn" data-act="person-rename" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'">Rename person</button>')}
/* v157: one name button per person, even with loans in two currencies */
function onePer(gs){var seen={};return gs.filter(function(g){var k=personKey(g.name);if(seen[k])return false;seen[k]=1;return true})}
function lChips(){var el=$('#l-chips');if(!el||!S.form)return;var ck=$('#l-amana'),dir=ck&&ck.checked&&S.form.ldir==='borrowed'?'amana':S.form.ldir,gs=personGroups(dir).sort(function(a,b){return a.stamp<b.stamp?1:-1}).slice(0,12);
  gs=onePer(gs);el.innerHTML=gs.length?'<small class="muted">Lent before? Tap the name to use the exact spelling:</small><div class="chiprow">'+gs.map(function(g){return '<button type="button" class="chip" data-act="l-pick" data-name="'+esc(g.name)+'">'+esc(g.name)+'</button>'}).join('')+'</div>':''}
/* one currency of a person: its loans, payments and buttons. many = the person has other currencies too, so each one gets its own titled part and long lists start short */
function personPart(g,many){var dir=g.dir,lent=dir==='lent',am=dir==='amana',at=' data-dir="'+dir+'" data-key="'+esc(g.key)+'"',ls=g.loans.slice().sort(function(a,b){return a.date!==b.date?(a.date<b.date?1:-1):((a.created_at||'')<(b.created_at||'')?1:-1)});/* same day: newest saved on top */
  var ids=g.loans.map(function(l){return l.id}),n=S.lpay.filter(function(p){return ids.indexOf(p.loan_id)>=0}).length,cap=many&&ls.length>5?4:ls.length,sums=(am?'Received ':lent?'Lent ':'Borrowed ')+money(g.total,g.cur)+' · '+(am?'given back ':'paid back ')+money(g.paid,g.cur);
  var rows=ls.map(function(l,i){var left=loanLeft(l),di=dueInfo(l);
     return '<button class="row" data-act="loan" data-id="'+esc(l.id)+'"'+(i>=cap?' hidden':'')+'><span class="r-main"><b>'+esc(fmtDay(l.date))+' · '+money(l.amount,lcur(l))+'</b><small class="'+(left>0&&di.cls==='bad'?'neg':'')+'">'+(am?(left>0?(left<loanTotal(l)?'Still holding '+money(left,lcur(l))+' · given back '+money(loanPaid(l.id),lcur(l)):'Holding all of it'):'All given back'):(left>0?(left<loanTotal(l)?'Left '+money(left,lcur(l))+' · ':'')+esc(di.txt):'Paid back'))+(lnote(l)?' · '+esc(lnote(l)):'')+'</small></span><span class="amt">'+money(left,lcur(l))+'</span></button>'}).join('')+(cap<ls.length?'<button class="btn" data-act="person-more">Show all '+ls.length+(am?' deposits':' loans')+'</button>':'');
  var card=am?'':blCard(g.name,g.cur),pays=n?'<button class="btn gv-paysbtn" data-act="person-pays"'+at+'>'+(am?'Given back':'Payments')+' ('+n+') · '+money(g.paid,g.cur)+'</button>':'',
    pay='<button class="btn primary" data-act="person-pay"'+at+'>'+(lent?'Record payment from '+esc(g.name):(am?'Give back to '+esc(g.name):'Record payment to '+esc(g.name)))+(many?' in '+esc(g.cur):'')+'</button>',
    add='<button class="btn" data-act="person-add"'+at+'>'+(am?'Add more':'Add another loan')+'</button>',pfm=am?'':'<button class="btn" data-act="pfm" data-name="'+esc(g.name)+'" data-cur="'+esc(g.cur||base())+'">'+(many?'Paid on my behalf':esc(g.name)+' paid on my behalf')+'</button>';
  if(!many)return card+'<div class="card" style="box-shadow:none"><h2>'+(am?'Money received':'Loans')+'</h2><div class="list">'+rows+'</div></div>'+pays+pay+'<div class="actions">'+add+'<button class="btn" data-act="person-rename"'+at+'>Rename person</button></div>'+pfm;
  return '<section class="p-part" data-part="'+esc(g.cur)+'"><h2>In '+esc(g.cur)+'<span class="num">'+(g.open?money(g.left,g.cur):(am?'All given back':'All paid back'))+'</span></h2>'+(am||(!g.open&&!scSum(lent?'borrowed':'lent',g.name,g.cur))?'':scHtml(g.name,g.cur,g.left))+'<p class="sm p-sums">'+sums+'</p>'+card+'<div class="card" style="box-shadow:none"><div class="list">'+rows+'</div></div>'+pays+(g.open?pay:'')+'<div class="actions">'+add+pfm+'</div></section>'}
function openPerson(dir,key){var p=personOf(dir,key);if(!p){closeSheet();return}var many=p.parts.length>1,one=p.parts[0],lent=dir==='lent',am=dir==='amana',n=p.loans.length;S.form={pdir:dir,pkey:many?p.key:one.key};
  var cnt=n+(am?' deposit':' loan')+(n===1?'':'s');
  showSheet('<h2>'+esc(p.name)+'</h2>'+(am?sfHtml(p.name,p.parts.map(function(g){return [g.left,g.cur]})):many?'':scHtml(p.name,one.cur,one.left))+'<div class="hero" style="padding:16px"><span class="eyebrow">'+(lent?'Still owes you':(am?'You still hold for them':'You still owe'))+'</span><div class="hero-num" style="font-size:'+(many?28:36)+'px">'+(many?perCur(p,function(g){return money(g.left,g.cur)}):money(one.left,one.cur))+'</div><p>'+cnt+(many?' · each currency is kept separate':(am?' · received ':' · '+(lent?'lent ':'borrowed '))+money(one.total,one.cur)+' in total · '+(am?'given back ':'paid back ')+money(one.paid,one.cur))+'</p></div>'+
   p.parts.map(function(g){return personPart(g,many)}).join('')+(many?'<button class="btn" data-act="person-rename" data-dir="'+dir+'" data-key="'+esc(p.key)+'">Rename person</button>':'')+
   '<button class="btn" data-act="person-stmt" data-key="'+esc(p.key)+'" data-dir="'+dir+'">Send statement (PDF)</button><button class="btn" data-act="close">Close</button>');
  /* coming back from a payment in one currency: show that part */
  var c=keyCurPart(key).slice(1),el=many&&c?document.querySelector('#sheet .p-part[data-part="'+c+'"]'):null;if(el)el.scrollIntoView({block:'start'})}
function personAdd(dir,key){var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return;openLoanForm(null,{person:g.name,dir:g.dir});
  /* start in the same currency as the part it was tapped in */
  var a=$('#l-acct'),has=function(id){var x=acc(id);return x&&x.currency===g.cur&&[].some.call(a.options,function(o){return o.value===id})};if(!a||has(a.value))return;
  var ids=g.loans.slice().reverse().map(function(l){return loanOrigAcct(l.id)}).concat([].map.call(a.options,function(o){return o.value})),id=ids.find(has);
  if(id){a.value=id;lHelp();lsAuto();return}
  var b=document.querySelector('#sheet [data-act=l-mode][data-v=old]'),c=$('#l-cur');if(b&&c){b.click();c.value=g.cur;lHelp()}}
function openRename(dir,key){var g=personOf(dir,key);if(!g)return;S.form={pdir:dir,pkey:g.key,rename:true};
  showSheet('<h2>Rename person</h2><p class="sm muted">This changes the name on all '+g.loans.length+' loan'+(g.loans.length===1?'':'s')+' for '+esc(g.name)+(g.parts.length>1?', in every currency':'')+'. Amounts, payments and receipts stay the same.</p><div class="field"><label for="rn-name">Name</label><input type="text" id="rn-name" maxlength="80" value="'+esc(g.name)+'"></div><div class="err" id="rn-err" role="alert"></div><div class="actions"><button class="btn" data-act="person" data-dir="'+dir+'" data-key="'+esc(g.key)+'">Cancel</button><button class="btn primary" data-act="rename-save">Save</button></div>');var i=$('#rn-name');if(i){i.focus();i.select()}}
async function renameSave(){var f=S.form,err=$('#rn-err');if(!f||!f.rename)return;var dir=f.pdir,key=f.pkey,g=personOf(dir,key);if(!g)return;
  var nn=nameClean($('#rn-name').value);if(!nn){err.textContent='Write the name.';return}
  var nk=personKey(nn),other=nk!==key?personOf(dir,nk):null;
  if(other){if(f.rnArm!==nk){f.rnArm=nk;err.textContent='There is already a person called "'+other.name+'". Tap Save again to join them into one person.';return}nn=other.name}
  var bc=dir!=='amana';if(bc&&blClash(g.name,nn)){err.textContent='Both people are connected to the budget app. Disconnect one first (Settings → Budget app).';return}
  try{for(var i=0;i<g.loans.length;i++){var l=g.loans[i];if(nameClean(l.person)===nn)continue;var u=await updateRow('loans',l.id,{person:nn});S.loans=S.loans.map(function(x){return x.id===l.id?u:x})}
    if(bc)await blMoved(g.name,nn,true);render();openPerson(dir,nk);toast('Renamed')}catch(e){render();err.textContent=friendly(e)+' Some loans may have been renamed. Open the person and try again.'}}
Object.assign(ACT,{person:function(t){openPerson(t.dataset.dir,t.dataset.key)},'person-pay':function(t){openPersonPay(t.dataset.dir,t.dataset.key)},'person-add':function(t){personAdd(t.dataset.dir,t.dataset.key)},'person-more':function(t){t.parentNode.querySelectorAll('.row[hidden]').forEach(function(r){r.hidden=false});t.remove()},
  'person-rename':function(t){openRename(t.dataset.dir,t.dataset.key)},'rename-save':function(){renameSave()},
  'l-pick':function(t){var i=$('#l-person');if(i){i.value=t.dataset.name;blBoxTick();i.focus()}}});
