/* ---------- v38: one total per person, person screen, tap-a-name, rename ---------- */
function nameClean(n){return String(n==null?'':n).replace(/\s+/g,' ').trim()}
function personKey(n){return nameClean(n).toLowerCase()}
function canonName(n){var c=nameClean(n),k=personKey(c);if(!k)return c;var best=null;S.loans.forEach(function(l){if(personKey(l.person)===k&&(!best||(l.created_at||l.date)>(best.created_at||best.date)))best=l});return best?nameClean(best.person):c}
function personGroups(dir){var m={},o=[];
  S.loans.filter(function(l){return l.direction===dir}).forEach(function(l){var k=personKey(l.person),g=m[k];
    if(!g){g=m[k]={key:k,dir:dir,name:nameClean(l.person),stamp:l.created_at||l.date,loans:[],left:0,open:0,total:0,paid:0,lent:0};o.push(g)}
    g.loans.push(l);var r=loanLeft(l);g.left=r2(g.left+r);g.total=r2(g.total+loanTotal(l));g.paid=r2(g.paid+loanPaid(l.id));g.lent=r2(g.lent+ +l.amount);if(r>0)g.open++;
    if((l.created_at||l.date)>g.stamp){g.stamp=l.created_at||l.date;g.name=nameClean(l.person)}});
  o.forEach(function(g){var ds=g.loans.filter(function(l){return loanLeft(l)>0}).map(dueInfo).sort(function(a,b){return a.days-b.days});g.due=ds[0]||{txt:'',cls:'',days:99999}});
  return o}
function openGroups(dir){return personGroups(dir).filter(function(g){return g.open>0}).sort(function(a,b){return a.due.days-b.due.days||(a.name<b.name?-1:1)})}
function doneGroups(){return personGroups('lent').concat(personGroups('borrowed')).filter(function(g){return g.open===0})}
function personRow(g){if(g.loans.length===1)return loanRow(g.loans[0]);
  return '<button class="row" data-act="person" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'"><span class="r-main"><b>'+esc(g.name)+'</b><small class="'+(g.due.cls==='bad'?'neg':'')+'">'+g.open+' loan'+(g.open===1?'':'s')+(g.due.txt?' · '+esc(g.due.txt):'')+'</small></span><span class="amt">'+money(g.left,base())+'</span></button>'}
function doneRow(g){var lent=g.dir==='lent';
  if(g.loans.length===1){var l=g.loans[0];return '<button class="row" data-act="loan" data-id="'+esc(l.id)+'"><span class="r-main"><b>'+esc(l.person)+'</b><small>'+(lent?'You lent':'You borrowed')+' '+plain(l.amount,0)+'</small></span><span class="pill">Paid</span></button>'}
  return '<button class="row" data-act="person" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'"><span class="r-main"><b>'+esc(g.name)+'</b><small>'+g.loans.length+' loans · '+(lent?'lent ':'borrowed ')+plain(g.total,0)+'</small></span><span class="pill">Paid</span></button>'}
function personBack(l){var g=personGroups(l.direction).find(function(x){return x.key===personKey(l.person)});
  if(!g)return '';var stm=(g.dir==='lent'&&g.left>0&&g.loans.length<2)?'<button class="btn" data-act="person-stmt" data-key="'+esc(g.key)+'">Send statement (PDF)</button>':'';return stm+(g.loans.length>1?'<button class="btn" data-act="person" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'">All of '+esc(g.name)+'\'s loans</button>':'<button class="btn" data-act="person-rename" data-dir="'+g.dir+'" data-key="'+esc(g.key)+'">Rename person</button>')}
function lChips(){var el=$('#l-chips');if(!el||!S.form)return;var dir=S.form.ldir,gs=personGroups(dir).sort(function(a,b){return a.stamp<b.stamp?1:-1}).slice(0,12);
  el.innerHTML=gs.length?'<small class="muted">Lent before? Tap the name to use the exact spelling:</small><div class="chiprow">'+gs.map(function(g){return '<button type="button" class="chip" data-act="l-pick" data-name="'+esc(g.name)+'">'+esc(g.name)+'</button>'}).join('')+'</div>':''}
function openPerson(dir,key){var g=personGroups(dir).find(function(x){return x.key===key});if(!g){closeSheet();return}S.form={pdir:dir,pkey:key};var lent=dir==='lent',ls=g.loans.slice().sort(function(a,b){return a.date<b.date?1:-1});
  showSheet('<h2>'+esc(g.name)+'</h2><div class="hero" style="padding:16px"><span class="eyebrow">'+(lent?'Still owes you':'You still owe')+'</span><div class="hero-num" style="font-size:36px">'+money(g.left,base())+'</div><p>'+g.loans.length+' loan'+(g.loans.length===1?'':'s')+' · '+(lent?'lent ':'borrowed ')+money(g.total,base())+' in total · paid back '+money(g.paid,base())+'</p></div>'+
   '<div class="card" style="box-shadow:none"><h2>Loans</h2><div class="list">'+ls.map(function(l){var left=loanLeft(l),di=dueInfo(l);
     return '<button class="row" data-act="loan" data-id="'+esc(l.id)+'"><span class="r-main"><b>'+esc(fmtDay(l.date))+' · '+money(l.amount,base())+'</b><small class="'+(left>0&&di.cls==='bad'?'neg':'')+'">'+(left>0?(left<loanTotal(l)?'Left '+money(left,base())+' · ':'')+esc(di.txt):'Paid back')+(l.note?' · '+esc(l.note):'')+'</small></span><span class="amt">'+money(left,base())+'</span></button>'}).join('')+'</div></div>'+
   '<button class="btn primary" data-act="person-pay" data-dir="'+dir+'" data-key="'+esc(key)+'">'+(lent?'Record payment from '+esc(g.name):'Record payment to '+esc(g.name))+'</button><div class="actions"><button class="btn" data-act="person-add" data-dir="'+dir+'" data-key="'+esc(key)+'">Add another loan</button><button class="btn" data-act="person-rename" data-dir="'+dir+'" data-key="'+esc(key)+'">Rename person</button></div>'+(lent&&g.left>0?'<button class="btn" data-act="person-stmt" data-key="'+esc(key)+'">Send statement (PDF)</button>':'')+'<button class="btn" data-act="close">Close</button>')}
function openRename(dir,key){var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return;S.form={pdir:dir,pkey:key,rename:true};
  showSheet('<h2>Rename person</h2><p class="sm muted">This changes the name on all '+g.loans.length+' loan'+(g.loans.length===1?'':'s')+' for '+esc(g.name)+'. Amounts, payments and receipts stay the same.</p><div class="field"><label for="rn-name">Name</label><input type="text" id="rn-name" maxlength="80" value="'+esc(g.name)+'"></div><div class="err" id="rn-err" role="alert"></div><div class="actions"><button class="btn" data-act="person" data-dir="'+dir+'" data-key="'+esc(key)+'">Cancel</button><button class="btn primary" data-act="rename-save">Save</button></div>');var i=$('#rn-name');if(i){i.focus();i.select()}}
async function renameSave(){var f=S.form,err=$('#rn-err');if(!f||!f.rename)return;var dir=f.pdir,key=f.pkey,g=personGroups(dir).find(function(x){return x.key===key});if(!g)return;
  var nn=nameClean($('#rn-name').value);if(!nn){err.textContent='Write the name.';return}
  var nk=personKey(nn),other=nk!==key?personGroups(dir).find(function(x){return x.key===nk}):null;
  if(other){if(f.rnArm!==nk){f.rnArm=nk;err.textContent='There is already a person called "'+other.name+'". Tap Save again to join them into one person.';return}nn=other.name}
  try{for(var i=0;i<g.loans.length;i++){var l=g.loans[i];if(nameClean(l.person)===nn)continue;var u=await updateRow('loans',l.id,{person:nn});S.loans=S.loans.map(function(x){return x.id===l.id?u:x})}
    render();openPerson(dir,personKey(nn));toast('Renamed')}catch(e){render();err.textContent=friendly(e)+' Some loans may have been renamed. Open the person and try again.'}}
Object.assign(ACT,{person:function(t){openPerson(t.dataset.dir,t.dataset.key)},'person-pay':function(t){openPersonPay(t.dataset.dir,t.dataset.key)},'person-add':function(t){var g=personGroups(t.dataset.dir).find(function(x){return x.key===t.dataset.key});if(g)openLoanForm(null,{person:g.name,dir:g.dir})},
  'person-rename':function(t){openRename(t.dataset.dir,t.dataset.key)},'rename-save':function(){renameSave()},
  'l-pick':function(t){var i=$('#l-person');if(i){i.value=t.dataset.name;i.focus()}}});
