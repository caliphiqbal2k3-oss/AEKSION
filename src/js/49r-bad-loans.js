/* v200: bad loans. A loan that is never paid back becomes an expense in the month of the loan, and stays in Loans as a record.
   How it is saved, without any new table: an expense that carries the loan's id, and on the loan side a closing payment with a matching +amount
   ("Not paid back by ..."), both in the same account on the day of the loan. Together they are zero, so no balance changes: the money already left when it was lent.
   That closing payment is what makes a loan a bad one. It is never shown or added up as money paid back. */
var BD_RE=/^Not paid back by /;
function isBadPay(p){if(!p||!p.transaction_id)return false;var t=pbMap().close[p.transaction_id];return !!t}
function badPay(id){return S.lpay.find(function(p){return p.loan_id===id&&isBadPay(p)})||null}
function badTx(id){return liveTx().find(function(t){return t.loan_id===id&&!t.is_adjustment&&t.kind==='expense'})||null}
/* what it cost: the expense, in the loan's currency */
function badAmt(id){var t=badTx(id),p=t?null:badPay(id);return t?+t.amount:p?+p.amount:0}
/* the payments that really came */
function realPays(id){return S.lpay.filter(function(p){return p.loan_id===id&&!isBadPay(p)})}
/* what was lent and not returned. Extra charges are left out: they never left an account as part of the loan */
function badRest(l){return r2(Math.min(loanLeft(l),Math.max(0,+l.amount-loanPaid(l.id))))}
function badNote(l){return lnote(l).replace(/^From a (card|cash) payment( at |: )?/,'').trim()}
/* the category he used last for the same words, else one whose name is in the note */
function badGuess(l){var n=badNote(l).toLowerCase();if(!n)return '';var ok=function(id){var c=id&&C_(id);return c&&c.kind==='expense'&&!c.archived},ts=liveTx().filter(function(t){return t.kind==='expense'&&!t.is_adjustment&&ok(t.category_id)&&t.description}).sort(txSort),
    h=ts.find(function(t){return t.description.toLowerCase().trim()===n})||ts.find(function(t){return t.description.length>2&&(' '+n+' ').indexOf(' '+t.description.toLowerCase().trim()+' ')>=0});if(h)return h.category_id;
  var c=S.cats.filter(function(x){return ok(x.id)}).sort(function(a,b){return (b.parent_id?1:0)-(a.parent_id?1:0)}).find(function(x){return x.name.length>2&&(' '+n+' ').indexOf(' '+x.name.toLowerCase()+' ')>=0});return c?c.id:''}
function badAccs(cur){return S.accounts.filter(function(a){return a.currency===cur}).sort(function(a,b){return (a.archived?1:0)-(b.archived?1:0)})}
function openBad(id){var l=S.loans.find(function(x){return x.id===id});if(!l||l.direction!=='lent'||loanLeft(l)<0.005)return;var c=lcur(l),am=badRest(l),pd=loanPaid(id),n=esc(nameClean(l.person)),a=acc(loanOrigAcct(id))||badAccs(c)[0];
  S.form={bad:true,loanId:id,bdAcct:a?a.id:''};
  if(!(am>0.004)){showSheet('<h2>Not coming back</h2><p class="sm">'+n+' paid back everything you lent. Only extra charges of '+money(loanLeft(l),c)+' are left, and those were never counted as money you spent here. Delete the extra charge on the loan to close it.</p><div class="actions"><button class="btn primary" data-act="loan" data-id="'+esc(id)+'">Back to the loan</button></div>');return}
  showSheet('<h2>Not coming back</h2><p class="sm muted">This loan becomes an expense. '+n+' no longer owes you this money, and the loan stays in your record as a bad loan.</p>'+
   '<div class="hero" style="padding:16px"><span class="eyebrow">'+n+' did not pay back</span><div class="hero-num" style="font-size:36px">'+money(am,c)+'</div><p>'+(lnote(l)?esc(lnote(l))+' · ':'')+esc(fmtDay(l.date))+(pd>0.004?' · '+money(pd,c)+' of '+money(loanTotal(l),c)+' was paid':'')+'</p></div>'+
   (a?'':'<p class="sm neg">Add an account in '+esc(c)+' first. The expense needs one for the record.</p>')+
   '<div class="field"><label for="bd-cat">Category</label>'+catBox('<select id="bd-cat">'+pfmCats(badGuess(l))+'</select>')+'</div>'+pfmTag()+'<div id="cntb" data-w="bad" hidden></div>'+
   '<div class="note"><span>It counts in <b>'+esc(fmtMonth(l.date.slice(0,7)))+'</b>, the month of this loan. Your account balance does not change, because the money already left.</span></div>'+
   (loanLeft(l)-am>0.004?'<p class="sm muted">The extra charges of '+money(r2(loanLeft(l)-am),c)+' are closed too. They are not part of the expense.</p>':'')+
   (blCard(l.person,c)?'<p class="sm muted">In the budget app the loan is closed too, with the note "Loan closed".</p>':'')+blBox(l.person,c)+
   '<div class="err" id="bd-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="loan" data-id="'+esc(id)+'">Cancel</button><button class="btn primary" data-act="bad-save" id="bd-save">Make it an expense</button></div></div>');cntLive(true);blBoxTick()}
/* both entries are saved in one go, then the closing payment. x = {acct, cat, tag, to, rate}: to and rate when rupees count in AED */
async function badMake(l,x){var am=badRest(l),left=loanLeft(l),b={account_id:x.acct,amount:am,date:l.date,loan_id:l.id,notes:null},made=[];if(tagsReady())b.tag=null;
  try{made=await insertRows('transactions',[Object.assign({},b,{kind:'income',rate:txRate(x.acct,1),to_amount:null,description:('Not paid back by '+nameClean(l.person)).slice(0,120),is_adjustment:true,category_id:null}),
      Object.assign({},b,{kind:'expense',rate:x.to?x.rate:txRate(x.acct,1),to_amount:x.to||null,description:(badNote(l)||'Lent to '+nameClean(l.person)).slice(0,120),is_adjustment:false,category_id:x.cat},tagsReady()?{tag:x.tag||null}:{})]);
    var ct=made.find(function(t){return t.is_adjustment}),p=(await insertRows('loan_payments',[{loan_id:l.id,amount:left,date:l.date,transaction_id:ct.id}]))[0];
    S.tx=S.tx.concat(made);S.lpay=S.lpay.concat(p);PBM=null;return p}
  catch(e){for(var i=0;i<made.length;i++){try{await deleteRow('transactions',made[i].id)}catch(e2){}}throw e}}
/* the payment goes last: if the connection drops halfway, the loan page still shows a payment that can be removed, and the account is never wrong */
async function badUndo(id){var p=badPay(id),t=badTx(id);if(!p)return;
  if(t){await deleteRow('transactions',t.id);S.tx=S.tx.filter(function(x){return x.id!==t.id});PBM=null}
  await deleteRow('transactions',p.transaction_id);S.tx=S.tx.filter(function(x){return x.id!==p.transaction_id});PBM=null;
  await deleteRow('loan_payments',p.id);S.lpay=S.lpay.filter(function(x){return x.id!==p.id})}
async function saveBad(){var f=S.form,err=$('#bd-err'),btn=$('#bd-save');if(!f||!f.bad)return;var l=S.loans.find(function(x){return x.id===f.loanId}),cat=$('#bd-cat').value;if(!l)return;
  if(!f.bdAcct){err.textContent='Add an account in '+lcur(l)+' first.';return}if(!cat){err.textContent='Choose a category so this shows up in the right place.';return}
  var row={kind:'expense',account_id:f.bdAcct,amount:badRest(l),date:l.date};if(!cntApply(cntX('bad'),row)){err.textContent=cntErr(lcur(l));return}
  btn.disabled=true;try{var p=await badMake(l,{acct:f.bdAcct,cat:cat,tag:canonTag(($('#pf-tag')||{}).value),to:row.to_amount,rate:row.rate});await blMark([p.id]);render();openLoan(l.id);toast('Saved as an expense in '+fmtMonth(l.date.slice(0,7)))}catch(e){err.textContent=friendly(e);btn.disabled=false}}
/* the page of a bad loan (openLoan sends it here) */
function openBadLoan(l){var id=l.id,c=lcur(l),t=badTx(id),ps=realPays(id).sort(function(a,b){return a.date<b.date?1:-1}),pd=r2(ps.reduce(function(s,p){return s+ +p.amount},0)),g=personOf('lent',loanPKey(l)),n=esc(nameClean(l.person));S.form={loanId:id};
  showSheet('<h2>'+n+'</h2><div class="hero" style="padding:16px"><span class="eyebrow">Bad loan</span><div class="hero-num" style="font-size:36px">'+money(badAmt(id),c)+'</div><p>You lent '+money(l.amount,c)+' on '+esc(fmtDay(l.date))+' · '+(pd>0.004?money(pd,c)+' was paid back':'never paid back')+'</p></div>'+
   (lnote(l)?'<p class="sm muted">'+esc(lnote(l))+'</p>':'')+
   '<div class="note"><span>'+(t?'Counted as <b>'+esc(catLabel(t.category_id))+'</b> in '+esc(fmtMonth(txMonth(t)))+(inBase(t)?', as '+money(t.to_amount,base()):'')+(t.tag?', with the tag <b>'+esc(t.tag)+'</b>':'')+'.':'The expense is missing. Tap Undo, then Not coming back again.')+'</span></div>'+
   '<div class="actions"><button class="btn primary" data-act="bad-paid">They paid after all</button><button class="btn" data-act="bad-undo">Undo</button></div>'+(t?'<button class="btn" data-act="bad-cat">'+(tagsReady()?'Change category or tag':'Change the category')+'</button>':'')+
   (ps.length?'<div class="card" style="box-shadow:none"><h2>Payments</h2><div class="list">'+ps.map(function(p){return '<div class="row"><span class="r-main"><b>'+money(p.amount,c)+'</b><small>'+esc(fmtDay(p.date))+(payNote(p)?' · '+esc(payNote(p)):'')+'</small></span>'+rcpBtn('payment',p.id)+'</div>'}).join('')+'</div></div>':'')+
   (rcpFor('loan',id).length?rcpBtn('loan',id,true):'')+(g&&g.loans.length>1?'<button class="btn" data-act="person" data-dir="lent" data-key="'+esc(g.key)+'">All of '+esc(g.name)+'\'s loans</button>':'')+
   '<button class="btn" data-act="close">Close</button>')}
function openBadCat(){var id=S.form&&S.form.loanId,t=id&&badTx(id);if(!t)return;S.form={loanId:id,badCat:true};
  showSheet('<h2>'+(tagsReady()?'Category and tag':'Change the category')+'</h2><div class="field"><label for="bd-cat">Category</label>'+catBox('<select id="bd-cat">'+pfmCats(t.category_id)+'</select>')+'</div>'+pfmTag(t.tag)+'<div class="err" id="bd-err" role="alert"></div><div class="actions"><button class="btn" data-act="loan" data-id="'+esc(id)+'">Cancel</button><button class="btn primary" data-act="bad-cat-save">Save</button></div>')}
async function saveBadCat(){var id=S.form.loanId,t=badTx(id),v=$('#bd-cat').value;if(!v){$('#bd-err').textContent='Choose a category so this shows up in the right place.';return}
  try{var u=await updateRow('transactions',t.id,Object.assign({category_id:v},$('#pf-tag')?{tag:canonTag($('#pf-tag').value)}:{}));S.tx=S.tx.map(function(x){return x.id===u.id?u:x});render();openLoan(id);toast('Saved')}catch(e){$('#bd-err').textContent=friendly(e)}}
async function undoBad(btn){var id=S.form.loanId;if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Tap again to undo';return}btn.disabled=true;
  try{await badUndo(id);render();openLoan(id);toast('The loan is open again')}catch(e){render();openLoan(id);toast(friendly(e))}}
/* they paid after all: the expense goes, the payment comes in, and what is still missing stays a bad loan with the same category. Used by savePay */
async function badPaid(l,amt,date,acct,dest,note){var t=badTx(l.id),op=badPay(l.id),skip=blOn()&&(blCfg().skip||[]).indexOf(op&&op.id)>=0,x=t?{acct:t.account_id,cat:t.category_id,tag:t.tag||null,to:inBase(t)?+t.to_amount/+t.amount:0,rate:+t.rate}:null,p;
  await badUndo(l.id);
  try{p=await payOne(l,amt,date,acct,dest,note)}catch(e){render();e.say='The payment was not saved, and the loan is open again. Check your internet and tap Save again.';throw e}
  if(x&&badRest(l)>0.004){if(x.to)x.to=Math.max(.01,r2(x.to*badRest(l)));try{var q=await badMake(l,x);if(skip)await blSkip([q.id],true)}catch(e2){toast('The payment is saved. The rest is an open loan again.')}}return p}

/* ---------- Finished: every loan that is closed, each with what it was for ---------- */
function finLists(){var o={paid:[],bad:[]};S.loans.forEach(function(l){if(isAmana(l)||loanLeft(l)>0.004)return;var b=badPay(l.id),ps=realPays(l.id),d=ps.reduce(function(m,p){return p.date>m?p.date:m},'');(b?o.bad:o.paid).push({l:l,d:b?l.date:d||l.date,pd:d})});
  var by=function(a,b){return a.d<b.d?1:a.d>b.d?-1:((a.l.created_at||'')<(b.l.created_at||'')?1:-1)};o.paid.sort(by);o.bad.sort(by);return o}
function finRow(x,bad,i){var l=x.l,c=lcur(l),t=bad?badTx(l.id):null,tp=t&&top(t.category_id),pd=bad?r2(realPays(l.id).reduce(function(s,p){return s+ +p.amount},0)):0,nt=esc(lnote(l));
  return '<button class="row" data-act="loan" data-id="'+esc(l.id)+'"'+(i>=6?' hidden':'')+'><span class="r-main"><b>'+esc(nameClean(l.person))+'</b><small>'+(l.direction==='lent'?'':'You borrowed · ')+(nt?nt+' · ':'')+esc(fmtDay(l.date))+(bad?(pd>0.004?' · '+money(pd,c)+' of '+money(loanTotal(l),c)+' paid':''):x.pd?' · paid '+esc(fmtDay(x.pd)):'')+'</small></span><span class="amt">'+money(bad?badAmt(l.id):loanTotal(l),c)+(bad&&tp?'<small>now '+esc(tp.name)+'</small>':'')+'</span></button>'}
function finCard(){var o=finLists(),bad=o.bad.length>0&&(S.finTab==='bad'||!o.paid.length),ls=bad?o.bad:o.paid;if(!ls.length)return '';
  var tot={},b=function(k,t,n){return '<button data-act="fin-tab" data-v="'+k+'" aria-pressed="'+((k==='bad')===bad)+'">'+t+' ('+n+')</button>'};o.bad.forEach(function(x){var c=lcur(x.l);tot[c]=r2((tot[c]||0)+badAmt(x.l.id))});
  return '<div class="card" id="fin"><h2>Finished</h2>'+(o.bad.length?'<div class="seg" role="group" aria-label="Finished loans">'+b('paid','Paid back',o.paid.length)+b('bad','Bad loans',o.bad.length)+'</div>':'')+
   '<div class="list">'+ls.map(function(x,i){return finRow(x,bad,i)}).join('')+(ls.length>6?'<button class="btn" data-act="person-more">Show all '+ls.length+'</button>':'')+'</div>'+
   (bad?'<div class="row fin-t"><span class="r-main"><b>Never came back</b><small>'+o.bad.length+' of the '+S.loans.filter(function(l){return l.direction==='lent'}).length+' loans you gave</small></span><span class="amt">'+Object.keys(tot).sort(function(a,b){return a===base()?-1:b===base()?1:curSort(a,b)}).map(function(c){return '<span class="pc">'+money(tot[c],c)+'</span>'}).join('')+'</span></div>':'')+'</div>'}
Object.assign(ACT,{'bad-open':function(){openBad(S.form&&S.form.loanId)},'bad-save':function(){saveBad()},'bad-undo':function(t){undoBad(t)},'bad-paid':function(){openLoanPay()},'bad-cat':function(){openBadCat()},'bad-cat-save':function(){saveBadCat()},
  'fin-tab':function(t){S.finTab=t.dataset.v;render()}});
function badWho(t){var l=S.loans.find(function(x){return x.id===t.loan_id});return l?nameClean(l.person):'Loan'}
