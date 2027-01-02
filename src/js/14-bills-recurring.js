/* ---------- recurring bills, subscriptions and income ---------- */
var FREQ={weekly:'Every week',monthly:'Every month',yearly:'Every year'};
function addPeriod(d,fr){var p=d.split('-').map(Number),dt;
  if(fr==='weekly')dt=new Date(p[0],p[1]-1,p[2]+7);
  else if(fr==='yearly'){var l=new Date(p[0]+1,p[1],0).getDate();dt=new Date(p[0]+1,p[1]-1,Math.min(p[2],l))}
  else{var l2=new Date(p[0],p[1]+1,0).getDate();dt=new Date(p[0],p[1],Math.min(p[2],l2))}
  return dt.toLocaleDateString('en-CA')}
var daysTo=function(d){return Math.round((new Date(d+'T00:00:00')-new Date(today()+'T00:00:00'))/86400000)};
var recAct=function(){return S.recs.filter(function(r){return r.active})};
var monthEnd=function(){var d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,0).toLocaleDateString('en-CA')};
/* v143: other=true gives the bills of the other country (shown too, never hidden) */
/* v151: a bill's currency is its account's */
function recCur(r){return accCur(r.account_id)||base()}
function upcomingBills(cur){var me=monthEnd(),sum=0;cur=cur||alCur();recAct().forEach(function(r){if(r.kind!=='expense')return;var a=acc(r.account_id);if(a&&a.currency!==cur)return;/* only bills in this currency */var d=r.next_date,n=0;while(d<=me&&(!r.end_date||d<=r.end_date)&&n<40){sum+=+r.amount;d=addPeriod(d,r.frequency);n++}});return r2(sum)}
function monthlyCost(r){var a=+r.amount;return r.frequency==='weekly'?a*52/12:r.frequency==='yearly'?a/12:a}
function dueText(r){var d=daysTo(r.next_date);return d<0?{t:'Overdue by '+(-d)+' day'+(d===-1?'':'s'),c:'bad'}:d===0?{t:'Due today',c:'warn'}:d<=7?{t:'Due in '+d+' day'+(d===1?'':'s'),c:d<=(+r.remind_days_before||0)?'warn':''}:{t:'Due '+fmtDay(r.next_date),c:''}}
async function postRec(r,date,skip){
  var nx=addPeriod(date,r.frequency),patch={next_date:nx};if(r.end_date&&nx>r.end_date)patch.active=false;
  var u=await sb.from('recurring').update(patch).eq('id',r.id).eq('next_date',date).select();if(u.error)throw u.error;if(!u.data.length)return false;
  if(!skip){try{var t=await insertRows('transactions',[cntAuto({kind:r.kind,account_id:r.account_id,amount:+r.amount,rate:txRate(r.account_id,1),date:date,description:r.description||'',category_id:r.category_id||null,recurring_id:r.id})]);S.tx=S.tx.concat(t)}
    catch(e){await sb.from('recurring').update({next_date:date,active:r.active}).eq('id',r.id);throw e}}
  S.recs=S.recs.map(function(x){return x.id===r.id?Object.assign({},x,u.data[0]):x});return true}
var procBusy=false;
async function processRecurring(){
  if(procBusy||!S.session||!S.settings||!S.recsOk)return;procBusy=true;var n=0,inc=0,amt=0;
  try{var ids=S.recs.filter(function(r){return r.active&&r.auto_post&&r.next_date<=today()}).map(function(r){return r.id});
    for(var i=0;i<ids.length;i++){for(var k=0;k<36;k++){var r=S.recs.find(function(x){return x.id===ids[i]});if(!r||!r.active||r.next_date>today())break;
      var ok=await postRec(r,r.next_date);if(!ok)break;n++;if(r.kind==='income'&&recCur(r)===base()){inc++;amt+=+r.amount}}}
    if(n){render();if(inc&&activeRules().length&&activeFunds().length)toast('Added '+n+' recurring '+(n===1?'entry':'entries'),'Split salary',function(){openApply(r2(amt))});else toast('Added '+n+' recurring '+(n===1?'entry':'entries'))}}
  catch(e){toast(friendly(e))}finally{procBusy=false}}
function dueNow(){return recAct().filter(function(r){return !r.auto_post&&r.next_date<=today()})}
function dueSoon(){return recAct().filter(function(r){var d=daysTo(r.next_date);return d<=(+r.remind_days_before||0)&&(!r.auto_post||d>0)}).sort(function(a,b){return a.next_date<b.next_date?-1:1})}
function recRow(r){var dt=dueText(r),exp=r.kind==='expense';
  return '<button class="row" data-act="rec-open" data-id="'+esc(r.id)+'"><span class="dot"'+(r.category_id?' data-cat="'+esc(r.category_id)+'"':'')+' style="background:'+(exp?topColor(r.category_id):'var(--accent)')+'"></span><span class="r-main"><b>'+esc(r.description||catLabel(r.category_id))+(r.active?'':' <span class="pill">paused</span>')+'</b><small class="'+(dt.c==='bad'?'neg':'')+'">'+esc(FREQ[r.frequency]||'')+' · '+esc(dt.t)+(r.auto_post?'':' · you add it')+'</small></span><span class="amt '+(exp?'':'income')+'">'+(exp?'−':'+')+money(r.amount,recCur(r))+'</span></button>'}
function billsBody(){
  var h='',now=dueNow(),act=recAct(),subs=S.recs.filter(function(r){return r.is_subscription&&r.kind==='expense'&&r.active});
  h+=kbCard();
  if(now.length)h+='<div class="card"><h2>Due now</h2>'+now.map(function(r){return '<div class="bmini"><div class="b-top"><b>'+esc(r.description||catLabel(r.category_id))+'</b><span class="num">'+money(r.amount,recCur(r))+'</span></div><small class="muted">'+esc(dueText(r).t)+'</small><div class="actions"><button class="btn primary" data-act="rec-post" data-id="'+esc(r.id)+'">'+(r.kind==='income'?'Add it':'I paid it')+'</button><button class="btn" data-act="rec-skip" data-id="'+esc(r.id)+'">Skip this time</button></div></div>'}).join('')+'</div>';
  var up=act.filter(function(r){return r.next_date>today()}).sort(function(a,b){return a.next_date<b.next_date?-1:1});
  h+='<div class="card"><h2>Coming up</h2><div class="list">'+(up.length?up.slice(0,8).map(recRow).join(''):'<p class="muted sm">Nothing scheduled. Add your rent, subscriptions and salary here.</p>')+'</div></div>';
  if(subs.length){var m=subs.reduce(function(s,r){return isSepCur(recCur(r))?s:s+monthlyCost(r)},0),mo={};subs.forEach(function(r){var c=recCur(r);if(isSepCur(c))mo[c]=(mo[c]||0)+monthlyCost(r)});/* v151: PKR subscriptions on their own line */h+='<div class="card"><h2>Subscriptions</h2><div class="two3"><div><small class="muted">Per month</small><b class="big num">'+money(r2(m),base(),0)+'</b></div><div><small class="muted">Per year</small><b class="big num">'+money(r2(m*12),base(),0)+'</b></div></div>'+Object.keys(mo).sort(curSort).map(function(c){return mo[c]>0.004?'<p class="sm muted pk-ltot">In '+esc(c)+' (kept separate): '+money(r2(mo[c]),c,0)+' a month · '+money(r2(mo[c]*12),c,0)+' a year</p>':''}).join('')+'<div class="list" style="margin-top:8px">'+subs.sort(function(a,b){return monthlyCost(b)-monthlyCost(a)}).map(recRow).join('')+'</div></div>'}
  var oth=S.recs.filter(function(r){return !(r.is_subscription&&r.kind==='expense'&&r.active)&&!(r.active&&r.next_date>today())&&!(r.active&&!r.auto_post&&r.next_date<=today())});
  if(oth.length)h+='<div class="card"><h2>Other recurring</h2><div class="list">'+oth.map(recRow).join('')+'</div></div>';
  h+='<button class="btn primary" data-act="rec-add">Add recurring item</button>';return h}
function catOptions(sel){return ['expense','income'].map(function(k){var cs=S.cats.filter(function(c){return c.kind===k&&!c.archived}).sort(catAZ);
  return '<optgroup label="'+(k==='expense'?'Expenses':'Income')+'">'+cs.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(catLabel(c.id))+'</option>'}).join('')+'</optgroup>'}).join('')}
function openRec(id){var r=id?S.recs.find(function(x){return x.id===id}):null;S.form={recEdit:id||null};var v=r||S.recPre||null;S.recPre=null;
  var rem=[0,1,2,3,7];
  showSheet('<h2>'+(r?'Edit recurring item':'New recurring item')+'</h2><div class="field"><label for="rc-name">Name</label><input type="text" id="rc-name" maxlength="80" value="'+esc(v?v.description||'':'')+'" placeholder="e.g. Rent, Netflix, Salary"></div>'+
   '<div class="field"><label for="rc-amt">Amount ('+esc(base())+')</label><input type="text" id="rc-amt" class="bigamt" inputmode="decimal" value="'+(v?esc(+v.amount):'')+'"></div>'+
   '<div class="field"><label for="rc-cat">Category</label>'+catBox('<select id="rc-cat">'+catOptions(v&&v.category_id)+'</select>')+'</div>'+
   '<div class="two"><div class="field"><label for="rc-acct">Account</label><select id="rc-acct">'+accOptions(v?v.account_id:lastAccount())+'</select></div><div class="field"><label for="rc-freq">Repeats</label><select id="rc-freq">'+Object.keys(FREQ).map(function(k){return '<option value="'+k+'"'+((v?v.frequency:'monthly')===k?' selected':'')+'>'+FREQ[k]+'</option>'}).join('')+'</select></div></div>'+
   '<div class="two"><div class="field"><label for="rc-next">Next date</label><input type="date" id="rc-next" value="'+esc(v?v.next_date:today())+'"></div><div class="field"><label for="rc-end">Stops on (optional)</label><input type="date" id="rc-end" value="'+esc(r&&r.end_date||'')+'"></div></div>'+
   '<div class="field"><label for="rc-auto">When it is due</label><select id="rc-auto"><option value="1"'+(r&&!r.auto_post?'':' selected')+'>Add it for me automatically</option><option value="0"'+(r&&!r.auto_post?' selected':'')+'>Remind me, and I add it</option></select></div>'+
   '<div class="field"><label for="rc-rem">Remind me before</label><select id="rc-rem">'+rem.map(function(n){return '<option value="'+n+'"'+((r?+r.remind_days_before:2)===n?' selected':'')+'>'+(n===0?'On the day':n+' day'+(n===1?'':'s'))+'</option>'}).join('')+'</select></div>'+
   '<label class="chk"><input type="checkbox" id="rc-sub"'+(r&&r.is_subscription?' checked':'')+'> This is a subscription</label>'+
   '<div class="err" id="rc-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="recur-save">Save</button></div>'+
   (r?'<div class="actions"><button class="btn" data-act="rec-toggle" data-id="'+esc(r.id)+'">'+(r.active?'Pause':'Resume')+'</button><button class="btn danger" data-act="rec-del" data-id="'+esc(r.id)+'">Delete</button></div><p class="sm muted">Deleting keeps the entries already added.</p>':''))}
async function saveRecur(){var id=S.form.recEdit,err=$('#rc-err'),name=$('#rc-name').value.trim(),amt=num($('#rc-amt').value),cat=$('#rc-cat').value,c=C(cat),next=$('#rc-next').value,end=$('#rc-end').value||null;
  if(!name){err.textContent='Give it a name.';return}if(!(amt>0)){err.textContent='Enter the amount.';return}if(!c){err.textContent='Choose a category.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(next)){err.textContent='Choose the next date.';return}if(end&&end<next){err.textContent='The stop date is before the next date.';return}
  var row={kind:c.kind,account_id:$('#rc-acct').value,category_id:cat,amount:r2(amt),description:name.slice(0,80),frequency:$('#rc-freq').value,next_date:next,end_date:end,auto_post:$('#rc-auto').value==='1',remind_days_before:+$('#rc-rem').value,is_subscription:c.kind==='expense'&&$('#rc-sub').checked};
  if(!row.account_id){err.textContent='Choose an account.';return}
  try{var saved=id?await updateRow('recurring',id,row):(await insertRows('recurring',[Object.assign({active:true},row)]))[0];
    S.recs=id?S.recs.map(function(x){return x.id===id?saved:x}):S.recs.concat(saved);closeSheet();render();toast('Saved');processRecurring()}catch(e){err.textContent=friendly(e)}}
async function delRec(id,btn){if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Tap again to delete';return}
  try{await deleteRow('recurring',id);S.recs=S.recs.filter(function(x){return x.id!==id});S.tx=S.tx.map(function(t){return t.recurring_id===id?Object.assign({},t,{recurring_id:null}):t});closeSheet();render();toast('Deleted')}catch(e){toast(friendly(e))}}
async function toggleRec(id){var r=S.recs.find(function(x){return x.id===id});try{var u=await updateRow('recurring',id,{active:!r.active});S.recs=S.recs.map(function(x){return x.id===id?u:x});closeSheet();render();toast(u.active?'Resumed':'Paused');processRecurring()}catch(e){toast(friendly(e))}}
async function recNow(id,skip){var r=S.recs.find(function(x){return x.id===id});if(!r)return;try{var ok=await postRec(r,r.next_date,skip);render();toast(ok?(skip?'Skipped':'Added'):'Already handled on another device')}catch(e){toast(friendly(e))}}
function homeBills(){var ds=dueSoon();if(!ds.length)return '';
  return '<div class="card"><h2>Coming up<button class="linkbtn" data-act="goplan" data-v="bills">All</button></h2><div class="list">'+ds.slice(0,4).map(function(r){var dt=dueText(r),exp=r.kind==='expense';return '<button class="row trow" data-act="goplan" data-v="bills"><span class="tic t-'+(exp?'a':'g')+'">'+ico(r.auto_post?'refresh':'cal',20)+'</span><span class="r-main"><b>'+esc(r.description||catLabel(r.category_id))+'</b><small>'+(r.auto_post?'Added automatically':'You add it')+'</small></span><span class="amt">'+(exp?'−':'+')+plain(r.amount,2)+'<small><span class="pill '+dt.c+'">'+esc(dt.t)+'</span></small></span></button>'}).join('')+'</div></div>'}
/* cover an overspend from a fund */
function openCover(short){var fs=activeFunds().filter(function(f){return fundBal(f.id)>0});if(!fs.length){toast('No fund has money to use');return}S.form={cover:true};
  showSheet('<h2>Cover from a fund</h2><p class="sm muted">Your cash in hand is '+money(short,base())+' below zero. Choose which fund covers it. The money stays in your accounts. Only what it is set aside for changes.</p><div class="field"><label for="cv-fund">Take from</label><select id="cv-fund">'+fs.map(function(f){return '<option value="'+esc(f.id)+'">'+esc(f.name)+' ('+money(fundBal(f.id),base(),0)+')</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="cv-amt">Amount ('+esc(base())+')</label><input type="text" id="cv-amt" class="bigamt" inputmode="decimal" value="'+esc(short)+'"></div><div class="err" id="cv-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Not now</button><button class="btn primary" data-act="cover-save">Take it</button></div>')}
async function saveCover(){var f=fnd($('#cv-fund').value),amt=num($('#cv-amt').value),err=$('#cv-err');if(!f)return;if(!(amt>0)){err.textContent='Enter the amount.';return}if(amt>fundBal(f.id)+0.001){err.textContent='This fund only has '+money(fundBal(f.id),base())+'.';return}
  try{var saved=await insertRows('fund_moves',[{fund_id:f.id,kind:'out',amount:r2(amt),date:today(),note:'Covered overspending'}]);S.fmoves=S.fmoves.concat(saved);closeSheet();render();toast('Taken from '+f.name)}catch(e){err.textContent=friendly(e)}}
var BACT={'rec-add':function(){openRec(null)},'rec-open':function(t){openRec(t.dataset.id)},'recur-save':function(){saveRecur()},'rec-del':function(t){delRec(t.dataset.id,t)},'rec-toggle':function(t){toggleRec(t.dataset.id)},'rec-post':function(t){recNow(t.dataset.id,false)},'rec-skip':function(t){recNow(t.dataset.id,true)},'cover-save':function(){saveCover()}};


/* v55: suggest making a repeating income or bill when the same entry came 3 months in a row */
function recSuggest(){
  try{var dis=JSON.parse(localStorage.getItem('fcc_recdis')||'[]')}catch(e){var dis=[]}
  var td=today(),m0=td.slice(0,7),ms=[shiftMonth(m0,-1),shiftMonth(m0,-2),shiftMonth(m0,-3)],g={};
  var have=S.recs.map(function(r){return String(r.description||'').trim().toLowerCase()});
  liveTx().forEach(function(t){if(t.recurring_id||t.is_adjustment||t.is_refund||t.kind==='transfer'||!t.description)return;
    var mm=t.date.slice(0,7);if(ms.indexOf(mm)<0)return;var k=t.kind+'|'+String(t.description).trim().toLowerCase();var o=g[k]||(g[k]={t:t,n:{},a:[]});o.n[mm]=(o.n[mm]||0)+1;o.a.push(+t.amount);if(t.date>o.t.date)o.t=t});
  var best=null;Object.keys(g).forEach(function(k){var o=g[k];if(Object.keys(o.n).length<3)return;if(Object.keys(o.n).some(function(x){return o.n[x]>1}))return;
    var lo=Math.min.apply(null,o.a),hi=Math.max.apply(null,o.a);if(!(lo>0)||hi>lo*1.05)return;
    var nm=k.split('|')[1];if(have.indexOf(nm)>=0||dis.indexOf(k)>=0)return;
    if(!best||hi>best.amt)best={key:k,t:o.t,amt:o.t.amount,kind:k.split('|')[0]}});
  return best}
function recSuggestCard(){var s=recSuggest();if(!s)return '';var t=s.t,inc=s.kind==='income';
  return '<div class="card"><h2>Make it repeating?</h2><p class="sm muted"><b>'+esc(t.description)+'</b> '+(inc?'arrived':'was paid')+' every month for 3 months (about '+money(t.amount,accCur(t.account_id)||base(),0)+'). Repeating items are added for you and the forecast counts them.</p><div class="actions"><button class="btn" data-act="recsug-no" data-k="'+esc(s.key)+'">No thanks</button><button class="btn primary" data-act="recsug-yes" data-k="'+esc(s.key)+'">Set it up</button></div></div>'}
Object.assign(BACT,{'recsug-no':function(t){try{var d=JSON.parse(localStorage.getItem('fcc_recdis')||'[]');d.push(t.dataset.k);localStorage.setItem('fcc_recdis',JSON.stringify(d))}catch(e){}render()},
  'recsug-yes':function(t){var s=recSuggest();if(!s||s.key!==t.dataset.k){render();return}var x=s.t,d=new Date(x.date+'T00:00:00');d.setMonth(d.getMonth()+1);while(d.toLocaleDateString('en-CA')<=today())d.setMonth(d.getMonth()+1);
    S.recPre={description:x.description,amount:x.amount,category_id:x.category_id,account_id:x.account_id,frequency:'monthly',next_date:d.toLocaleDateString('en-CA')};openRec(null)}});
