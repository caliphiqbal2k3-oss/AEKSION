/* v76: "He paid on my behalf" - records an expense with no cash movement; reduces what he owes you first, any extra becomes a new loan you owe him */
/* v150: payBehalf = only the "paid on my behalf" text; payNote = what to show beside a payment (that text and/or the payment's own note) */
function payTx(p){return p&&p.transaction_id?S.tx.find(function(x){return x.id===p.transaction_id}):null}
function payBehalf(p){var t=payTx(p);return t&&/^Paid on my behalf/.test(t.description||'')?t.description:''}
function payNote(p){var t=p&&p.transaction_id?S.tx.find(function(x){return x.id===p.transaction_id}):null;if(!t)return '';if(/^Paid on my behalf/.test(t.description||''))return t.description+(t.notes?' · '+t.notes:'');return t.notes||''/* v150: the payment's own note */}
function pfmOwed(name,cur){var k=personKey(name)+(cur&&cur!==base()?'|'+cur:'');/* v151: in the person's currency */return ppLoans('lent',k).slice().sort(function(a,b){return a.date<b.date?-1:(a.date>b.date?1:0)})}
/* v166: "paid on my behalf" saves the expense and, on the loan side, a matching +amount so the account does not change. Lists show one line:
   the expense, with who paid. hide = loan-side lines whose expense is in the list; by = expense -> person. If the two no longer add up
   (one was changed or deleted) nothing is hidden, so a difference is always visible. */
var PBM=null;
function pbMap(){if(PBM)return PBM;var m={hide:{},by:{},bad:{},close:{},skip:{}},re=/^Paid by (.+?),? (?:on my behalf|for me)\b/i,all=liveTx(),ex=all.filter(function(t){return t.kind==='expense'&&!t.is_adjustment&&re.test(t.notes||'')});
  if(ex.length){var ln={};S.loans.forEach(function(l){ln[l.id]=l});
    var ps=all.filter(function(t){return t.kind==='income'&&t.is_adjustment&&t.loan_id&&ln[t.loan_id]&&(/^Paid on my behalf/.test(t.description||'')||/^Paid on my behalf/.test(ln[t.loan_id].note||''))}),by=function(a,b){return (a.created_at||'')<(b.created_at||'')?-1:(a.created_at||'')>(b.created_at||'')?1:0};
    ps.sort(by);ex.sort(by);
    [true,false].forEach(function(exact){ex.forEach(function(e){if(m.by[e.id])return;var who=e.notes.match(re)[1],k=personKey(who),sum=0,use=[];
      ps.forEach(function(p){if(m.hide[p.id]||p.date!==e.date||p.account_id!==e.account_id||personKey(ln[p.loan_id].person)!==k||sum+ +p.amount>+e.amount+0.004)return;
        var d=/^Paid on my behalf/.test(p.description||'')?p.description:ln[p.loan_id].note;d=String(d).replace(/^Paid on my behalf:? ?/,'');if(exact&&d.slice(0,60)!==(e.description===('Paid by '+who)?'':String(e.description||'').slice(0,60)))return;
        sum=r2(sum+ +p.amount);use.push(p.id)});
      if(use.length&&Math.abs(sum-e.amount)<0.005){m.by[e.id]=who;use.forEach(function(i){m.hide[i]=1})}})})}
  /* v200: a bad loan. Nothing was ever paid: one line, the expense, stands for the money that left (the "Lent to" line and the closing line are zero together and hidden).
     A part was paid: every line stays, so they still add up to what moved. close = the closing lines, skip = hidden in lists only */
  all.forEach(function(t){if(t.loan_id&&!t.is_adjustment&&t.kind==='expense')m.bad[t.id]=t.loan_id});
  S.tx.forEach(function(t){if(t.loan_id&&t.is_adjustment&&t.kind==='income'&&BD_RE.test(t.description||'')){m.close[t.id]=1}});
  Object.keys(m.bad).forEach(function(k){var id=m.bad[k],e=all.find(function(t){return t.id===k}),mine=all.filter(function(t){return t.loan_id===id&&t.is_adjustment}),cl=mine.find(function(t){return m.close[t.id]}),out=mine.filter(function(t){return t.kind==='expense'});
    if(!cl||S.lpay.some(function(p){return p.loan_id===id&&p.transaction_id!==cl.id})||out.some(function(t){return t.account_id!==e.account_id||t.date!==e.date}))return;m.skip[cl.id]=1;out.forEach(function(t){m.skip[t.id]=1})});
  PBM=m;setTimeout(function(){PBM=null},0);return m}
function pbHide(l){var m=pbMap();return l.filter(function(t){return !m.hide[t.id]&&!m.skip[t.id]})}
/* v95: A to Z, each main category followed by its own subcategories */
function catAZ(a,b){var A=catLabel(a.id).toLowerCase(),B=catLabel(b.id).toLowerCase();return A<B?-1:A>B?1:0}
function pfmCats(sel){var cs=S.cats.filter(function(c){return c.kind==='expense'&&!c.archived}).sort(catAZ);return '<option value="">Choose a category</option>'+cs.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(catLabel(c.id))+'</option>'}).join('')}
function openPfm(name,cur){cur=cur||base();S.form={pfm:true,pfmName:name||'',pfmCur:cur};var chips='';
  if(!name){var seen={},names=[];['lent','borrowed'].forEach(function(d){personAll(d).forEach(function(g){if(!seen[g.key]){seen[g.key]=1;names.push(g.name)}})});chips=names.length?'<div class="chiprow">'+names.slice(0,12).map(function(n){return '<button type="button" class="chip" data-act="pfm-pick" data-name="'+esc(n)+'">'+esc(n)+'</button>'}).join('')+'</div>':''}
  showSheet('<h2>'+(name?esc(name)+' paid on my behalf':'He paid on my behalf')+'</h2><p class="sm muted">Use this when someone pays for you and you got no cash. It counts as your spending, your balances do not change, and it first reduces what they owe you. Anything extra becomes money you owe them.</p>'+
   '<div class="field"><label for="pf-person">Person</label><input type="text" id="pf-person" maxlength="80" value="'+esc(name||'')+'"'+(name?' readonly':'')+' placeholder="Name">'+chips+'</div>'+
   '<div class="field"><label for="pf-amt">Amount ('+esc(cur)+')</label><input type="text" id="pf-amt" class="bigamt" inputmode="decimal"></div>'+
   '<div class="field"><label for="pf-date">Date</label><input type="date" id="pf-date" value="'+today()+'"></div>'+
   '<div class="field"><label for="pf-cat">Category</label>'+catBox('<select id="pf-cat">'+pfmCats('')+'</select>')+'</div>'+
   '<div class="field"><label for="pf-note">What was it for?</label><input type="text" id="pf-note" maxlength="80" placeholder="e.g. lunch"></div>'+trpSeg(S.form)+pfmTag()+
   '<div class="field"><label for="pf-acct">Record it in</label><select id="pf-acct">'+accOptions(lastAccount(),null,cur)+'</select><small class="muted">Only used for the record. This account\'s balance does not change.</small></div><div id="cntb" data-w="pfm" hidden></div>'+
   '<div id="pf-prev" class="sm muted" role="status"></div>'+blBox('')+'<div class="err" id="pf-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="pfm-save">Save</button></div>');pfmPrev();cntLive(true)}
/* v189: the same tag box as on an entry */
function pfmTag(v){return tagField({kind:'expense',tag:v||''}).replace(/data-act="pick-tag"/g,'data-act="pfm-tag"').replace('id="f-tag"','id="pf-tag"')}
function pfmTagShow(){var v=tagClean(($('#pf-tag')||{}).value).toLowerCase();document.querySelectorAll('[data-act="pfm-tag"]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v.toLowerCase()===v))})}
Object.assign(BACT,{'pfm-tag':function(t){var i=$('#pf-tag');if(!i)return;i.value=tagClean(i.value).toLowerCase()===t.dataset.v.toLowerCase()?'':t.dataset.v;pfmTagShow()}});
document.addEventListener('input',function(e){if(e.target&&e.target.id==='pf-tag')pfmTagShow()});
function pfmPrev(){blBoxTick();var el=$('#pf-prev');if(!el||!S.form||!S.form.pfm)return;var nm=nameClean(($('#pf-person')||{}).value||''),amt=num(($('#pf-amt')||{}).value)||0;if(!nm||!(amt>0)){el.textContent='';return}
  var b=(S.form.pfmCur||base()),owed=r2(pfmOwed(nm,b).reduce(function(t,l){return t+loanLeft(l)},0));
  el.textContent=owed<=0.004?'You will owe '+nm+' '+money(amt,b,2)+'. Your cash does not change.':(amt<=owed+0.004?'This takes '+money(amt,b,2)+' off what '+nm+' owes you. They will owe you '+money(r2(owed-amt),b,2)+'. Your cash does not change.':'This clears the '+money(owed,b,2)+' '+nm+' owes you, and you will owe them the other '+money(r2(amt-owed),b,2)+'. Your cash does not change.')}
document.addEventListener('input',function(e){if(e.target&&(e.target.id==='pf-amt'||e.target.id==='pf-person'))pfmPrev()});
/* the debt side: first it lowers what the person owes me, the rest is a new loan I borrowed. Also used by the split (v203) */
async function pfmDebt(person,cur,amt,date,acct,note,made){var desc='Paid on my behalf'+(note?': '+note:''),rem=amt,parts=[];pfmOwed(person,cur).forEach(function(l){if(rem<=0.004)return;var p=Math.min(rem,loanLeft(l));parts.push({l:l,part:r2(p)});rem=r2(rem-p)});
    for(var i=0;i<parts.length;i++){var p=await payOne(parts[i].l,parts[i].part,date,acct,'cash');made.pay.push(p.id);if(p.transaction_id){made.tx.push(p.transaction_id);var u=await updateRow('transactions',p.transaction_id,{description:desc.slice(0,120)});S.tx=S.tx.map(function(x){return x.id===u.id?u:x})}}
    if(rem>0.004){var row={person:person,amount:r2(rem),date:date,due_date:null,note:desc.slice(0,200),direction:'borrowed'};if(cur!==base())row.currency=cur;var n=(await insertRows('loans',[row]))[0];made.loan.push(n.id);S.loans=S.loans.concat(n);
      var it=await insertRows('transactions',[{kind:'income',account_id:acct,amount:r2(rem),rate:txRate(acct,1),date:date,description:'Borrowed from '+person,is_adjustment:true,loan_id:n.id}]);S.tx=S.tx.concat(it);made.tx.push(it[0].id)}}
async function savePfm(){var f=S.form,err=$('#pf-err');if(!f||!f.pfm)return;
  var person=canonName($('#pf-person').value),amt=r2(num($('#pf-amt').value)),date=$('#pf-date').value,cat=$('#pf-cat').value,note=$('#pf-note').value.trim(),acct=$('#pf-acct').value,a=acc(acct);
  if(!person){err.textContent='Write the person\'s name.';return}if(!(amt>0)){err.textContent='Enter the amount.';return}if(amt>10000000){err.textContent='That amount looks too big. Check for an extra zero.';return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){err.textContent='Choose the date.';return}if(!cat){err.textContent='Choose a category so this shows up in the right place.';return}
  var tpo=top(cat);if(tpo&&tpo.name==='Other'&&!note){err.textContent='Write what it was for, so Other never hides anything.';return}
  if(!a){err.textContent='Choose an account to record it in.';return}var cur=f.pfmCur||base();if(a.currency!==cur){err.textContent='Choose an account in '+cur+'.';return}
  var prow={kind:'expense',account_id:acct,amount:amt,rate:txRate(acct,1),date:date,description:(note||('Paid by '+person)).slice(0,120),notes:('Paid by '+person+' on my behalf, no cash from me').slice(0,300),is_refund:false,is_adjustment:false,category_id:cat},tg=canonTag(($('#pf-tag')||{}).value);if(tg)prow.tag=tg;if(!cntApply(cntX('pfm'),prow)){err.textContent=cntErr(cur);return}
  var tch=trpChoice(f),btn=document.querySelector('[data-act="pfm-save"]'),made={tx:[],pay:[],loan:[]};btn.disabled=true;
  try{
    var t=(await insertRows('transactions',[prow]))[0];S.tx.push(t);made.tx.push(t.id);
    await pfmDebt(person,cur,amt,date,acct,note,made);
    await blMark(made.pay.concat(made.loan));var tok=await trpApply(tch,[t]);closeSheet();render();toast('Saved');if(!tok)trpFail()}
  catch(e){try{for(var k=made.pay.length-1;k>=0;k--)await deleteRow('loan_payments',made.pay[k]);for(var q=made.loan.length-1;q>=0;q--)await deleteRow('loans',made.loan[q]);for(var j=made.tx.length-1;j>=0;j--)await deleteRow('transactions',made.tx[j])}catch(e2){}
    try{await loadAll()}catch(e3){}render();showSheet('<h2>Not saved</h2><p class="sm">'+esc(friendly(e))+' Nothing was changed.</p><button class="btn" data-act="close">Close</button>')}}
Object.assign(ACT,{pfm:function(t){openPfm(t.dataset.name||'',t.dataset.cur||'')},'pfm-pick':function(t){var i=$('#pf-person');if(i){i.value=t.dataset.name;pfmPrev()}},'pfm-save':function(){savePfm()}});
