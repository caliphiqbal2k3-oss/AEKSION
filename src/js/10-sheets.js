/* ---------- sheets ---------- */
function showSheet(html){$('#sheet').innerHTML=html;try{if(typeof gvSheet==='function')gvSheet()}catch(e){}$('#scrim').hidden=false;$('#sheet').scrollTop=0;try{[].forEach.call(document.querySelectorAll('#sheet input:not([type=password])'),function(i){i.setAttribute('autocomplete','off')})}catch(e){}try{if(window.matchMedia('(pointer:fine)').matches){var fa=(function(){var st=typeof shStops==='function'?shStops(document.getElementById('sheet')):[];return st[0]&&st[0].g&&st[0].g.classList.contains('seg')?st[0].rep:null})()||document.getElementById('f-amount')||document.getElementById('fm-amt')||document.querySelector('#sheet input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([disabled]),#sheet textarea');if(fa)fa.focus({preventScroll:true})}}catch(e){}}
function closeSheet(){try{cpClose();ciClose()}catch(e){}if(S.accDraft&&!$('#a-name')){accBack();return}/* v162: an account being typed waits while the Card library is open */S.accDraft=null;S.capPend=null;$('#scrim').hidden=true;$('#sheet').innerHTML='';S.form=null}
function toast(msg,action,fn){var t=$('#toast');t.innerHTML='<span>'+esc(msg)+'</span>'+(action?'<button id="tact">'+esc(action)+'</button>':'');t.hidden=false;
  if(action)$('#tact').onclick=function(){t.hidden=true;fn()};clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},action?7000:(msg.length>40?6000:2800))}

/* --- entry form --- */
/* v139: forms start on the account you used last in the place you are: a PKR account in Pakistan mode, an AED one in the UAE */
function lastAccount(){var w=typeof alCur==='function'?alCur():base(),any=activeAccounts().some(function(a){return a.currency===w}),fit=function(a){return a&&!a.archived&&(!any||a.currency===w)};
  var t=liveTx().sort(txSort).find(function(x){return fit(acc(x.account_id))});if(t)return t.account_id;
  var f=activeAccounts().find(fit);if(f)return f.id;var t0=liveTx().sort(txSort)[0],a=t0&&acc(t0.account_id);return a&&!a.archived?a.id:(activeAccounts()[0]||{}).id||''}
function openTx(id,dup,o){
  if(id&&String(id).indexOf('tmp-q-')===0){toast('Waiting to upload. You can change it after it uploads.');return}
  if(id&&String(id).indexOf('tmp-')===0){toast('Still saving, one moment');return}
  var f,t=id?S.tx.find(function(x){return x.id===id}):null;
  if(t&&(t.investment_id||t.loan_id)&&t.is_adjustment){toast(t.loan_id?'Change this from Wealth, Loans':'Change this from the Investments page');return}
  if(t&&t.loan_id&&!dup&&badPay(t.loan_id)){openLoan(t.loan_id);return}/* v200: the expense of a bad loan is changed on its loan page */
  if(t){f={id:dup?null:t.id,kind:t.kind,amount:String(t.amount),account_id:t.account_id,to_account_id:t.to_account_id||'',to_amount:t.kind==='transfer'&&t.to_amount!=null?String(t.to_amount):'',category_id:t.category_id||'',date:dup?today():t.date,desc:t.description||'',notes:t.notes||'',tag:t.tag||'',rate:String(t.rate),refund:!!t.is_refund,adjustment:!dup&&!!t.is_adjustment,forNext:!!(t.for_month&&t.for_month!==t.date.slice(0,7)),forTouched:!dup,budgetOnly:!!t.budget_only};
    if(!dup&&cntShows(f)){f.cnt=inBase(t)?'aed':'own';if(inBase(t))f.cf=+t.rate}/* v175: an old entry keeps counting where it counted */
    if(dup){f.adjustment=false;var a0=acc(f.account_id);f.rate=a0&&a0.currency!==base()?String(rateFor(a0.currency)||t.rate):'1'}}
  else{var ai=o&&acc(o.account_id)?o.account_id:lastAccount(),a1=acc(ai);/* o: opened from an account's page */f={id:null,kind:o&&o.kind||'expense',amount:'',account_id:ai,to_account_id:'',to_amount:'',category_id:'',date:today(),desc:'',notes:'',tag:'',rate:a1&&a1.currency!==base()?String(rateFor(a1.currency)||''):'1',refund:false,adjustment:false}}
  S.form=f;showSheet(txHtml());var el=$('#f-amount');if(el&&!id){var fine=false;try{fine=window.matchMedia('(pointer:fine)').matches}catch(e){}var sgb=fine&&document.querySelector('#sheet .seg button[aria-pressed="true"],#sheet .seg button.on');if(sgb)sgb.focus({preventScroll:true});else el.focus()}}
function catFreq(){var cut=new Date();cut.setDate(cut.getDate()-90);var c=cut.toLocaleDateString('en-CA'),m={};liveTx().forEach(function(t){if(t.date>=c&&t.category_id){var tp=top(t.category_id);if(tp)m[tp.id]=(m[tp.id]||0)+1}});return m}
function quickChips(){
  var cut=new Date();cut.setDate(cut.getDate()-120);var c=cut.toLocaleDateString('en-CA'),g={};
  liveTx().sort(txSort).forEach(function(t){if(t.date<c||t.kind==='transfer'||t.is_adjustment||!t.description)return;var k=t.description.toLowerCase()+'|'+t.kind+'|'+t.account_id;if(!g[k])g[k]={n:0,t:t};g[k].n++});
  return Object.keys(g).map(function(k){return g[k]}).filter(function(x){return x.n>=2}).sort(function(a,b){return b.n-a.n}).slice(0,4).map(function(x){return x.t})}
function txHtml(){
  var f=S.form,ed=!!f.id,kind=f.kind,tr=kind==='transfer',a=acc(f.account_id),wr=trpWrite(f),cur=wr?wr.c:a?a.currency:base(),b=base();
  var accOpts=function(sel,exclude){return activeAccounts().concat(S.accounts.filter(function(x){return x.archived&&x.id===sel})).filter(function(x){return x.id!==exclude}).map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===sel?' selected':'')+'>'+esc(x.name)+' ('+esc(x.currency)+')</option>'}).join('')};
  var h='<h2>'+(ed?'Edit entry':'New entry')+'</h2>';
  if(!f.adjustment)h+='<div class="seg" role="group" aria-label="Type">'+[['expense','Expense'],['income','Income'],['transfer','Transfer']].map(function(k){return '<button data-act="form-kind" data-v="'+k[0]+'" aria-pressed="'+(kind===k[0])+'">'+si(k[0])+k[1]+'</button>'}).join('')+'</div>';
  h+=trpSeg(f);
  if(!ed&&!tr){var q=quickChips();if(q.length)h+='<div><div class="lbl" style="margin-bottom:6px">Repeat</div><div class="chips">'+q.map(function(t,i){return '<button class="chip quick" data-act="quick" data-id="'+esc(t.id)+'">'+esc(t.description)+' · '+num(t.amount)+'</button>'}).join('')+'</div></div>'}
  h+='<div class="field"><label for="f-amount">Amount ('+esc(cur)+')</label><input type="text" id="f-amount" class="bigamt" inputmode="decimal" placeholder="0" value="'+esc(f.amount)+'" autocomplete="off"></div>';
  var pbn=ed&&pbMap().by[f.id];if(pbn)h+='<p class="sm muted">'+esc(pbn)+' paid this for you, so no cash left your account. It is also in Wealth, Loans. If you change the amount or delete it here, change it there too.</p>';
  if(wr){}
  else if(cur!==b&&isSepCur(cur)&&!cntShows(f)&&!tr)h+='<p class="sm muted">'+esc(cur)+' is kept separate. It is not converted and does not count in your '+esc(b)+' totals.</p>';
  else if(cur!==b&&!isSepCur(cur)){var rt=num(f.rate),am=num(f.amount);h+='<div class="two"><div class="field"><label for="f-rate">Rate (1 '+esc(cur)+' = ? '+esc(b)+')</label><input type="text" id="f-rate" inputmode="decimal" value="'+esc(f.rate)+'" data-chg="form-rate"></div><div class="field"><label>In '+esc(b)+'</label><div id="f-base" style="min-height:46px;display:flex;align-items:center;font-weight:500">'+(rt>0&&am>0?money(am*rt,b):'—')+'</div></div></div>'}
  h+='<div class="field"><label for="f-acct">'+(tr?'From account':trpCanWrite(f)?'Paid from':'Account')+'</label><select id="f-acct" data-chg="form-acct">'+(trpCanWrite(f)?'<option value="@trip"'+(wr?' selected':'')+'>No account, only write it down ('+esc(trpCanWrite(f).c)+')</option>':'')+(f.capId&&!wr&&!acc(f.account_id)?'<option value="" selected>Choose account</option>':'')+accOpts(wr?'':f.account_id)+'</select></div>'+trpNote(f);
  if(!tr&&!wr)h+=cntBlock(f,'f');
  if(tr){var ta=acc(f.to_account_id),dif=ta&&ta.currency!==cur;
    h+='<div class="field"><label for="f-to">To account</label><select id="f-to" data-chg="form-to"><option value="">Choose…</option>'+accOpts(f.to_account_id,f.account_id)+'</select></div>';
    if(trFx(f))h+=trField(f,ta.currency);
    else if(dif)h+='<div class="field"><label for="f-toamt">Amount received ('+esc(ta.currency)+')</label><input type="text" id="f-toamt" inputmode="decimal" value="'+esc(f.to_amount)+'"></div>';
    h+=trFeeField(f)}
  else{
    if(kind==='income'&&!f.adjustment)h+='<div class="seg" role="group" aria-label="Income type">'+[[false,'Money received'],[true,'Refund']].map(function(k){return '<button data-act="form-refund" data-v="'+k[0]+'" aria-pressed="'+(f.refund===k[0])+'">'+k[1]+'</button>'}).join('')+'</div>';
    if(!f.adjustment&&!wr){
      var ck=(kind==='expense'||f.refund)?'expense':'income',freq=catFreq();
      var tops=S.cats.filter(function(c){return !c.parent_id&&c.kind===ck&&!c.archived}).sort(function(x,y){return (freq[y.id]||0)-(freq[x.id]||0)||x.sort-y.sort});
      var sel=top(f.category_id),subs=sel?S.cats.filter(function(c){return c.parent_id===sel.id&&!c.archived}).sort(function(x,y){return x.sort-y.sort}):[];
      h+='<div><div class="cp-lab"><div class="lbl">Category'+(f.refund?' (what was refunded)':'')+'</div><button type="button" class="linkbtn" data-act="cp-form" aria-label="Search categories">Search</button></div><div class="chips">'+tops.map(function(c){return '<button class="chip" data-act="pick-cat" data-id="'+esc(c.id)+'" aria-pressed="'+(sel&&sel.id===c.id)+'">'+esc(c.name)+'</button>'}).join('')+'</div></div>';
      if(subs.length)h+='<div><div class="lbl" style="margin-bottom:6px">'+esc(sel.name)+' type (optional)</div><div class="chips subchips">'+subs.map(function(c){return '<button class="chip" data-act="pick-cat" data-id="'+esc(c.id)+'" aria-pressed="'+(f.category_id===c.id)+'">'+esc(c.name)+'</button>'}).join('')+'</div></div>'}}
  h+='<div class="field"><label for="f-desc">'+esc(descLabel(f)[0])+'</label><input type="text" id="f-desc" maxlength="120" value="'+esc(f.desc)+'" data-chg="form-desc" autocomplete="off" placeholder="'+esc(descLabel(f)[1])+'" list="f-desc-list"><datalist id="f-desc-list">'+descSuggest(f)+'</datalist></div><div class="field"><label for="f-date">Date</label><input type="date" id="f-date" value="'+esc(f.date)+'"></div>';
  if(wr){}
  else if(f.kind!=='transfer'&&!f.notes&&!f.showNote)h+='<button type="button" class="btn linkbtn" data-act="show-note">+ Add a longer note</button>';
  else if(f.kind!=='transfer')h+='<div class="field"><label for="f-notes">Longer note (optional)</label><input type="text" id="f-notes" maxlength="300" value="'+esc(f.notes)+'"></div>';
  if(!wr){h+=fmField(f);h+=tagField(f)}
  if(mxOn(f))h+=mxHtml(f);
  if(ed)h+='<div class="actions sm2">'+(S.histOk?'<button class="btn" data-act="tx-hist">History</button>':'')+'<button class="btn" data-act="dup">Duplicate</button><button class="btn danger" data-act="del-tx">Delete</button></div>';
  h+='<div class="err" id="f-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="save-tx" id="f-save">Save</button></div></div>';
  return h}
function descLabel(f){
  if(f.kind==='transfer')return ['Note','e.g. Moving to savings'];
  if(f.kind==='income'&&!f.refund)return ['Where did it come from?','e.g. Salary, gift, freelance job'];
  var tp=top(f.category_id),n=tp?tp.name.toLowerCase():'';
  if(/food|grocer|restaurant|dining/.test(n))return ['What did you eat?','e.g. Chicken biryani, coffee, groceries'];
  if(/essential|housing|health|clothing|shopping|family/.test(n))return ['What did you buy?','e.g. Soap, shirt, medicine'];
  if(/transport/.test(n))return ['What was it for?','e.g. Taxi to university, fuel'];
  if(/subscription/.test(n))return ['Which subscription?','e.g. Netflix, iCloud'];
  if(/entertain/.test(n))return ['What was it?','e.g. Cinema, game'];
  if(/educ/.test(n))return ['What was it for?','e.g. Book, course fee'];
  if(/charity/.test(n))return ['Who or what for?','e.g. Mosque, sadaqah'];
  if(/other/.test(n))return ['What was it for? (required)','Write what it was'];
  return ['Description','What was it for?']}
function descSuggest(f){if(f.kind==='transfer')return '';var tp=top(f.category_id),m={};
  liveTx().forEach(function(t){if(!t.description||t.is_adjustment||t.kind!==(f.kind==='income'&&f.refund?'income':f.kind))return;var x=top(t.category_id);if((tp?(x&&x.id===tp.id):!x)){m[t.description]=(m[t.description]||0)+1}});
  return Object.keys(m).sort(function(a,b){return m[b]-m[a]}).slice(0,12).map(function(d){return '<option value="'+esc(d)+'"></option>'}).join('')}
function readForm(){var f=S.form,g=function(i){var e=document.getElementById(i);return e?e.value:null},v;
  if((v=g('f-amount'))!=null)f.amount=v;if((v=g('f-rate'))!=null)f.rate=v;if((v=g('f-acct'))!=null){var hw=document.querySelector('#f-acct option[value="@trip"]');if(hw)f.trW=v==='@trip';if(v!=='@trip')f.account_id=v}if((v=g('f-to'))!=null)f.to_account_id=v;if((v=g('f-toamt'))!=null)f.to_amount=v;if((v=g('f-fee'))!=null)f.fee=v;if((v=g('f-feecat'))!=null)f.feeCat=v;
  if((v=g('f-desc'))!=null)f.desc=v;if((v=g('f-date'))!=null)f.date=v;if((v=g('f-notes'))!=null)f.notes=v;if((v=g('f-tag'))!=null)f.tag=v;(f.extra||[]).forEach(function(r,i){if((v=g('f-xa'+i))!=null)r.amount=v;if((v=g('f-xc'+i))!=null)r.cat=v;if((v=g('f-xd'+i))!=null)r.desc=v})}
function redrawForm(){readForm();var s=$('#sheet').scrollTop;showSheet(txHtml());$('#sheet').scrollTop=s}
async function saveTx(){
  readForm();var f=S.form,err=$('#f-err'),btn=$('#f-save'),a=acc(f.account_id);
  var wr=trpWrite(f);if(wr){await trpSave(f,wr,btn,err);return}var tch=trpChoice(f),tok=true;
  var amt=num(f.amount);if(!(amt>0)){err.textContent='Enter an amount greater than zero.';return}
  if(amt>10000000){err.textContent='That amount looks too big. The most you can enter is 10,000,000. Check for an extra zero.';return}
  if(!a){err.textContent='Choose an account.';return}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date||'')){err.textContent='Choose a date.';return}
  if(!f.bmOk){var bmh=bmFormHit();if(bmh){f.bmOk=true;err.textContent='This changes a balance you already matched with your bank ('+monthName(bmh.month.slice(0,7))+'). That month will show "Changed after matching". Tap Save again to go ahead.';return}}
  if(f.kind==='expense'&&!f.adjustment){var tpo=top(f.category_id);if(tpo&&tpo.name==='Other'&&!f.desc.trim()&&!f.notes.trim()){err.textContent='Write what it was for in Description, so Other never hides anything.';return}}
  var rate=1;if(isSepCur(a.currency)){if(!pkReady()){err.textContent='One setup step is needed for '+a.currency+': Settings → Where are you? → Copy setup script.';return}rate=0}
  else if(a.currency!==base()){rate=num(f.rate);if(!(rate>0)){err.textContent='Enter the exchange rate for '+a.currency+'.';return}}
  var row={kind:f.kind,account_id:a.id,amount:r2(amt),rate:rate,date:f.date,description:f.desc.trim().slice(0,120),notes:f.notes.trim().slice(0,300),is_refund:f.kind==='income'&&!!f.refund,is_adjustment:!!f.adjustment,to_account_id:null,to_amount:null,category_id:null};
  if(tagsReady()&&f.kind!=='transfer'&&!f.adjustment)row.tag=canonTag(f.tag);
  fmApply(f,row);if(!cntApply(f,row)){err.textContent=cntErr(a.currency);return}
  if(f.kind==='transfer'){var ta=acc(f.to_account_id);if(!ta){err.textContent='Choose the account it goes to.';return}
    var ta2=ta.currency===a.currency?amt:num(f.to_amount);if(!(ta2>0)){err.textContent='Enter the amount received in '+ta.currency+'.';return}
    row.to_account_id=ta.id;row.to_amount=r2(ta2);
    var fr=trFeeRows(f,row,err);if(!fr)return;if(fr.length){await mxSave(f,[row].concat(fr),btn,err);return}}
  else if(!f.adjustment){if(f.kind==='expense'&&!f.category_id){err.textContent='Choose a category so this shows up in the right place.';return}if(f.refund&&!f.category_id){err.textContent='Choose what was refunded.';return}row.category_id=f.category_id||null}
  if(!f.id&&f.kind==='expense'&&!f.adjustment&&amanaHeld()>0&&!f.amnOk){var aft=r2(totalBase(balances()).sum-r2(amt*rate));if(aft<amanaHeld()){f.amnOk=true;err.textContent='This would use money you hold for others ('+money(amanaHeld(),base(),0)+'). Tap Save again only if you really want to.';try{err.scrollIntoView({block:'center',behavior:'smooth'})}catch(e9){}return}}
  if(mxOn(f)&&(f.extra||[]).length){var xr=mxRows(f,row,err);if(!xr)return;if(xr.length>1){await mxSave(f,xr,btn,err);return}}
  btn.disabled=true;btn.textContent='Saving…';
  try{
    var isNew=!f.id,pre=0,freeBefore=freeMoney();if(isNew&&row.kind==='expense'&&!row.is_adjustment&&row.category_id){var tp0=top(row.category_id);pre=tp0?spentIn(tp0.id,txMonth(row)):0}
    var saved;
    if(f.id){saved=await updateRow('transactions',f.id,row);S.tx=S.tx.map(function(t){return t.id===saved.id?saved:t});tok=await trpApply(tch,[saved])}
    else{
      var keep=Object.assign({},f),tmp=Object.assign({id:'tmp-'+Date.now(),amount_base:r2(row.amount*row.rate),created_at:new Date().toISOString(),deleted_at:null},row);
      S.tx.push(tmp);closeSheet();render();toast('Saved');
      try{if(S.offline||navigator.onLine===false)throw new Error('You are offline');saved=(await insertRows('transactions',[row]))[0];S.tx=S.tx.map(function(t){return t.id===tmp.id?saved:t});tok=await trpApply(tch,[saved]);if(keep.capId)capMark(keep.capId,'accepted').then(function(){if($('#scrim').hidden)render()})}
      catch(e2){S.tx=S.tx.filter(function(t){return t.id!==tmp.id});if(!keep.capId&&(isNetErr(e2)||/^You are offline/.test((e2&&e2.message)||''))){try{await oqAdd(tch?Object.assign({_trp:tch},row):row,tmp);await oqApply();toast('Saved on this phone. It uploads when you are online.')}catch(e3){S.form=keep;render();showSheet(txHtml());var er3=$('#f-err');if(er3)er3.textContent='Could not save on this phone.'}return}S.form=keep;render();showSheet(txHtml());var er=$('#f-err');if(er)er.textContent=friendly(e2)+' Your entry was not saved.';return}}
    if(a.currency!==base()&&!isSepCur(a.currency)&&!rateFor(a.currency)){await saveSettings({rates:Object.assign({},S.settings.rates,(function(o){o[a.currency]=rate;return o})({}))});}
    if(f.id)closeSheet();render();
    var bn=isNew&&row.kind==='expense'&&!row.is_adjustment&&row.category_id?budgetNote(row,pre):'';
    var fa=freeMoney(),ow=isNew&&row.kind==='expense'&&!row.is_adjustment&&fa<0&&fa<freeBefore?'Your cash in hand is now '+money(fa,base(),0)+'. This uses money you set aside in funds.':'';
    if(ow){var anyF=activeFunds().some(function(f){return fundBal(f.id)>0});if(anyF&&freeBefore>=0){if(bn)toast(bn);setTimeout(function(){openCover(-fa)},350)}else toast(bn?ow+' '+bn:ow,anyF?'Cover from a fund':undefined,function(){openCover(-fa)})}
    else if(bn)toast(bn);
    else if(isNew&&row.kind==='income'&&!row.is_refund&&!row.is_adjustment&&!row.budget_only&&activeRules().length&&activeFunds().length)toast('Saved','Split salary',function(){openApply(r2(row.amount*row.rate))});
    else toast('Saved');if(!tok)trpFail()}
  catch(e){err.textContent=friendly(e);btn.disabled=false;btn.textContent='Save'}}
async function softDelete(id){
  var o=S.tx.find(function(t){return t.id===id}),fee=o&&o.kind==='transfer'&&liveTx().find(function(t){return /^Transfer fee/.test(t.description||'')&&t.account_id===o.account_id&&t.date===o.date});/* v175: the fee is its own entry */
  try{var u=await updateRow('transactions',id,{deleted_at:new Date().toISOString()});S.tx=S.tx.map(function(t){return t.id===id?u:t});closeSheet();render();
    toast(fee?'Transfer deleted. Its fee of '+money(fee.amount,accCur(fee.account_id),2)+' is a separate entry, delete it too if needed.':'Deleted','Undo',async function(){try{var r=await updateRow('transactions',id,{deleted_at:null});S.tx=S.tx.map(function(t){return t.id===id?r:t});render()}catch(e){toast(friendly(e))}})}
  catch(e){toast(friendly(e))}}

/* --- accounts --- */
function openAccount(id){
  var a=id?acc(id):null,used=a&&S.tx.some(function(t){return t.account_id===a.id||t.to_account_id===a.id});
  S.form={accId:id||null};
  showSheet('<h2>'+(a?'Account':'New account')+'</h2><div class="field"><label for="a-name">Name</label><input type="text" id="a-name" maxlength="60" value="'+esc(a?a.name:'')+'"></div>'+
   '<div class="field"><label for="a-cur">Currency</label><select id="a-cur"'+(used?' disabled':'')+'>'+curOpts(a?a.currency:base())+'</select></div>'+
   '<div class="field"><label for="a-kind">Type</label><select id="a-kind">'+[['bank','Bank'],['cash','Cash'],['wallet','Wallet']].map(function(k){return '<option value="'+k[0]+'"'+(a&&a.kind===k[0]?' selected':'')+'>'+k[1]+'</option>'}).join('')+'</select></div>'+
   '<p class="sm muted">Any currency other than '+base()+' is kept separate: it is never converted and has its own totals. It cannot be changed after the first entry.</p><p class="sm muted">Type: <b>Cash</b> is money in your pocket. ATM withdrawals move money into the Cash account of the same currency, and it is left out of the monthly bank match. <b>Bank</b> and <b>Wallet</b> (like NayaPay or e&amp; money) are in the bank match.</p>'+
   '<div class="field"><label for="a-open">'+(a?'Opening balance (before your first entry)':'Balance today')+'</label><input type="text" id="a-open" inputmode="decimal" value="'+(a?esc(a.opening_balance):'')+'" placeholder="0"></div>'+
   (used?'<p class="sm muted">Currency is locked because this account has entries.</p>':'')+
   '<div class="err" id="a-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="save-acc">Save</button></div>'+
   (a?'<div class="actions"><button class="btn" data-act="reconcile" data-id="'+esc(a.id)+'">Check balance</button><button class="btn" data-act="archive" data-id="'+esc(a.id)+'">'+(a.archived?'Restore':'Archive')+'</button></div>':''));
  try{wlAccFields(id)}catch(e){}}
/* v162: opening the Card library from the account form keeps what was typed; closing it comes back here */
function accKeep(){var v=function(i){var e=document.getElementById(i);return e?e.value:''};if(!$('#a-name')||!S.form)return;S.accDraft={id:S.form.accId||null,name:v('a-name'),cur:v('a-cur'),kind:v('a-kind'),open:v('a-open'),card:v('a-card'),l4:v('a-l4')}}
function accBack(){var d=S.accDraft;S.accDraft=null;if(!d)return;var oc=document.getElementById('wl-crop');if(oc)oc.remove();openAccount(d.id);[['a-name',d.name],['a-cur',d.cur],['a-kind',d.kind],['a-open',d.open],['a-card',d.card],['a-l4',d.l4]].forEach(function(x){var e=document.getElementById(x[0]);if(!e)return;if(e.tagName!=='SELECT'||[].some.call(e.options,function(o){return o.value===x[1]}))e.value=x[1]});
  wlAccPrev();var c=$('#a-card');if(c&&c.scrollIntoView)c.scrollIntoView({block:'center'})}
function accDraftName(){var d=S.accDraft;return (d.name.trim()||(d.id?'This account':'New account'))+(d.id?' (you are editing it)':' (the account you are adding)')}
async function saveAccount(){
  var id=S.form&&S.form.accId,name=$('#a-name').value.trim(),cur=$('#a-cur').value,kind=$('#a-kind').value,ov=$('#a-open').value.trim(),open=ov===''?0:num(ov),err=$('#a-err');
  if(!name){err.textContent='Give the account a name.';return}if(!isFinite(open)){err.textContent='Enter the balance as a number.';return}
  /* card design and last digits (only when the Card library is set up) */
  var cs=$('#a-card'),cl=$('#a-l4'),card={};if(cs&&S.cardsOk){var l4=(cl&&cl.value||'').replace(/\s/g,'').replace(/,/g,', ');if(l4&&!/^[0-9]{3,4}(, [0-9]{3,4})*$/.test(l4)){err.textContent='Last digits: type 3 or 4 numbers. For a card and an account number, separate them with a comma, e.g. 1234, 5678.';return}card={card_design:cs.value||null,card_last4:l4||null}}
  try{
    if(id){var u=await updateRow('accounts',id,Object.assign({name:name,kind:kind,currency:cur,opening_balance:r2(open)},card));S.accounts=S.accounts.map(function(a){return a.id===id?u:a})}
    else{var n=await insertRows('accounts',[Object.assign({name:name,kind:kind,currency:cur,opening_balance:r2(open),sort:S.accounts.length},card)]);S.accounts=S.accounts.concat(n)}
    closeSheet();render();toast('Saved');
    if(cur!==base()&&!isSepCur(cur)&&!rateFor(cur)){S.view='settings';render();toast('Set the '+cur+' exchange rate here')}}
  catch(e){err.textContent=friendly(e)}}
function openReconcile(id){
  var a=acc(id),bal=balances()[id];
  showSheet('<h2>Check balance</h2><p class="muted">'+esc(a.name)+' shows <b>'+money(bal,a.currency)+'</b> in this app. What does your bank or wallet show right now?</p>'+
   '<div class="field"><label for="c-real">Actual balance ('+esc(a.currency)+')</label><input type="text" id="c-real" class="bigamt" inputmode="decimal" data-chg="rec" data-id="'+esc(id)+'" autocomplete="off"></div><div id="c-diff" class="muted"></div>'+
   '<div class="err" id="c-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="rec-save" data-id="'+esc(id)+'" id="c-save" disabled>Record difference</button></div>');
  $('#c-real').focus()}
function recCalc(id){var a=acc(id),bal=balances()[id],v=num($('#c-real').value),d=$('#c-diff'),b=$('#c-save');
  if(!isFinite(v)){d.textContent='';b.disabled=true;return}
  var diff=r2(v-bal);if(diff===0){d.innerHTML='<span class="pos">It matches. Nothing to record.</span>';b.disabled=true}
  else{d.innerHTML='Difference: <b class="'+(diff>0?'pos':'neg')+'">'+(diff>0?'+':'−')+money(Math.abs(diff),a.currency)+'</b>. It will be recorded as a balance adjustment and kept out of your income and spending.';b.disabled=false}}
async function saveRec(id){
  var a=acc(id),bal=balances()[id],v=num($('#c-real').value),diff=r2(v-bal);if(!isFinite(v)||diff===0)return;
  try{var r=isSepCur(a.currency)?0:(rateFor(a.currency)||1);var row=await insertRows('transactions',[{kind:diff>0?'income':'expense',account_id:id,amount:Math.abs(diff),rate:r,date:today(),description:'Balance adjustment',is_adjustment:true}]);
    S.tx=S.tx.concat(row);closeSheet();render();toast('Balance adjusted')}
  catch(e){$('#c-err').textContent=friendly(e)}}

/* --- PIN, categories, deleted --- */
function openPin(){showSheet('<h2>'+(S.settings.pin_hash?'Change PIN':'Set PIN')+'</h2><div class="field"><label for="n-pin">New PIN (4 to 6 digits)</label><input type="password" id="n-pin" inputmode="numeric" maxlength="6" autocomplete="off"></div><div class="field"><label for="n-pin2">Repeat PIN</label><input type="password" id="n-pin2" inputmode="numeric" maxlength="6" autocomplete="off"></div><p class="sm muted">This locks the app on this device. Your login protects your data online.</p><div class="err" id="n-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="pin-save">Save PIN</button></div>')}
async function savePin(){
  var p=$('#n-pin').value,p2=$('#n-pin2').value,e=$('#n-err');
  if(!/^\d{4,6}$/.test(p)){e.textContent='Use 4 to 6 digits.';return}if(p!==p2){e.textContent='The two PINs do not match.';return}
  try{var salt=b64e(crypto.getRandomValues(new Uint8Array(16)));var h=await hashV2(p,salt);await saveSettings({pin_salt:salt,pin_hash:h});try{await offKeyFor(p)}catch(e){}saveSnap(true);closeSheet();render();toast('PIN saved')}catch(x){e.textContent=friendly(x)}}
function openCats(){S.ciNew={};
  var tag=function(c){var t=[];if(c.essential)t.push('Essential');if(c.archived)t.push('Hidden');return t.join(' · ')};
  var rows=function(kind){return S.cats.filter(function(c){return !c.parent_id&&c.kind===kind}).sort(function(a,b){return a.sort-b.sort}).map(function(c){
    var subs=S.cats.filter(function(x){return x.parent_id===c.id}).sort(function(a,b){return a.sort-b.sort});
    return '<div class="catgroup"><button class="row" data-act="cat-edit" data-id="'+esc(c.id)+'">'+ciTile(ciIcon(c))+'<span class="r-main"><b>'+esc(c.name)+'</b><small>'+esc([tag(c),subs.length?subs.length+' inside':''].filter(Boolean).join(' · '))+'</small></span><span class="chev" aria-hidden="true">›</span></button>'+
     subs.map(function(x){return '<button class="row sub" data-act="cat-edit" data-id="'+esc(x.id)+'">'+ciTile(ciIcon(x))+'<span class="r-main"><span>'+esc(x.name)+'</span>'+(tag(x)?'<small>'+esc(tag(x))+'</small>':'')+'</span><span class="chev" aria-hidden="true">›</span></button>'}).join('')+'</div>'}).join('')};
  var pars=S.cats.filter(function(c){return !c.parent_id}).sort(function(a,b){return a.kind<b.kind?1:-1});
  showSheet('<h2>Categories</h2><p class="sm muted">Tap a category to change its name or icon, hide or delete it, or add something inside it.</p><div class="card"><h2>Expenses</h2>'+rows('expense')+'</div><div class="card"><h2>Income</h2>'+rows('income')+'</div>'+
   '<div class="card stackf"><h2>Add a category</h2><div class="field"><label for="k-name">Name</label><input type="text" id="k-name" maxlength="40"></div><div class="field"><label for="k-parent">Inside</label>'+catBox('<select id="k-parent"><option value="expense">New expense category</option><option value="income">New income category</option>'+pars.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.name)+' ('+c.kind+')</option>'}).join('')+'</select>')+'</div>'+ciField('new')+'<div class="err" id="k-err" role="alert"></div><button class="btn primary" data-act="cat-add">Add</button></div><button class="btn" data-act="close">Done</button>')}
function catsBack(){openCats();var sh=$('#sheet');if(sh&&S.catScroll)sh.scrollTop=S.catScroll}
function openCatEdit(id){var c=C(id);if(!c){openCats();return}S.ciNew={};var isTop=!c.parent_id,subs=S.cats.filter(function(x){return x.parent_id===id});
  showSheet('<h2>'+esc(c.name)+'</h2><p class="sm muted">'+(isTop?'Main category':'Inside '+esc(C(c.parent_id)?C(c.parent_id).name:''))+' · '+(c.kind==='income'?'Income':'Expense')+'</p>'+
   '<div class="field"><label for="kc-name">Name</label><input type="text" id="kc-name" maxlength="40" value="'+esc(c.name)+'"></div><div class="err" id="kc-err" role="alert"></div>'+
   '<div class="actions"><button class="btn primary" data-act="ce-save" data-id="'+esc(id)+'">Save name</button></div>'+ciField('edit',id)+
   '<div class="card stackf" style="box-shadow:none"><div class="actions">'+(c.kind==='expense'?'<button class="chip" data-act="ce-ess" data-id="'+esc(id)+'" aria-pressed="'+!!c.essential+'">Essential</button>':'')+'<button class="chip" data-act="ce-arch" data-id="'+esc(id)+'">'+(c.archived?'Show again':'Hide')+'</button></div>'+
   (c.kind==='expense'?'<p class="sm muted">Essential means it counts toward your emergency fund target. Hide keeps old entries but removes it from the picker.</p>':'<p class="sm muted">Hide keeps old entries but removes it from the picker.</p>')+'</div>'+
   (isTop?'<div class="card stackf" style="box-shadow:none"><div class="field"><label for="kc-sub">Add something inside '+esc(c.name)+'</label><input type="text" id="kc-sub" maxlength="40" placeholder="e.g. Groceries"></div>'+ciField('sub',id)+'<button class="btn" data-act="ce-addsub" data-id="'+esc(id)+'">Add inside</button></div>':'')+
   '<div class="actions"><button class="btn" data-act="cats-back">Back</button><button class="btn danger" data-act="cat-del" data-id="'+esc(id)+'">Delete</button></div>')}
async function ceSave(id){var n=$('#kc-name').value.trim();if(!n){$('#kc-err').textContent='Enter a name.';return}try{var u=await updateRow('categories',id,{name:n.slice(0,40)});S.cats=S.cats.map(function(c){return c.id===id?u:c});openCatEdit(id);render();toast('Saved')}catch(e){$('#kc-err').textContent=friendly(e)}}
async function cePatch(id,p){try{var u=await updateRow('categories',id,p);S.cats=S.cats.map(function(c){return c.id===id?u:c});var sh=$('#sheet'),st=sh?sh.scrollTop:0;openCatEdit(id);if(sh)sh.scrollTop=st}catch(e){toast(friendly(e))}}
async function ceAddSub(id){var n=$('#kc-sub').value.trim();if(!n){$('#kc-err').textContent='Enter a name.';return}var c=C(id);try{var ins=await insertRows('categories',[{name:n.slice(0,40),kind:c.kind,parent_id:id,sort:S.cats.filter(function(x){return x.parent_id===id}).length}]);S.cats=S.cats.concat(ins);await ciAdded(ins[0],'sub');catsBack();render()}catch(e){$('#kc-err').textContent=friendly(e)}}
function catFamily(id){var ids=[id];S.cats.forEach(function(c){if(c.parent_id===id)ids.push(c.id)});return ids}
function openCatDel(id){var c=C(id),fam=catFamily(id),nTx=S.tx.filter(function(t){return fam.indexOf(t.category_id)>=0}).length,nRec=S.recs.filter(function(r){return fam.indexOf(r.category_id)>=0}).length,nBud=S.budgets.filter(function(b){return fam.indexOf(b.category_id)>=0}).length,nSub=fam.length-1;
  var opts=S.cats.filter(function(x){return x.kind===c.kind&&fam.indexOf(x.id)<0&&!x.archived}).sort(function(a,b){return catLabel(a.id)<catLabel(b.id)?-1:1});
  showSheet('<h2>Delete “'+esc(c.name)+'”?</h2><p class="muted">'+(nSub?nSub+' sub-categor'+(nSub===1?'y':'ies')+' inside it will be deleted too. ':'')+(nTx?nTx+' entr'+(nTx===1?'y uses':'ies use')+' it. ':'No entries use it. ')+(nRec?nRec+' recurring item'+(nRec===1?'':'s')+'. ':'')+(nBud?'Its budget will be removed. ':'')+'</p>'+
   (nTx||nRec?'<div class="field"><label for="kd-to">Move those entries to</label>'+catBox('<select id="kd-to"><option value="">No category</option>'+opts.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(catLabel(x.id))+'</option>'}).join('')+'</select>')+'</div>':'')+
   '<div class="err" id="kd-err" role="alert"></div><div class="actions"><button class="btn" data-act="cat-edit" data-id="'+esc(id)+'">Keep it</button><button class="btn danger" data-act="cat-del-go" data-id="'+esc(id)+'">Delete</button></div>')}
async function delCat(id){var fam=catFamily(id),sel=$('#kd-to'),to=sel&&sel.value||null,err=$('#kd-err');
  try{
    for(var i=0;i<fam.length;i++){var r=await sb.from('transactions').update({category_id:to}).eq('category_id',fam[i]);if(r.error)throw r.error;
      if(S.recsOk){var r2_=await sb.from('recurring').update({category_id:to}).eq('category_id',fam[i]);if(r2_.error)throw r2_.error}}
    await deleteRow('categories',id);
    S.tx=S.tx.map(function(t){return fam.indexOf(t.category_id)>=0?Object.assign({},t,{category_id:to}):t});
    S.recs=S.recs.map(function(r){return fam.indexOf(r.category_id)>=0?Object.assign({},r,{category_id:to}):r});
    S.budgets=S.budgets.filter(function(b){return fam.indexOf(b.category_id)<0});S.cats=S.cats.filter(function(c){return fam.indexOf(c.id)<0});try{await ciDrop(fam)}catch(x){}
    openCats();render();toast('Category deleted')}
  catch(e){if(err)err.textContent=friendly(e)}}
async function delFund(id,t){var f=fnd(id),b=fundBal(id);
  if(!t.dataset.armed){t.dataset.armed='1';t.textContent=b>0?'Tap again. '+money(b,base(),0)+' goes back to your cash in hand':'Tap again to delete';return}
  try{await deleteRow('funds',id);S.funds=S.funds.filter(function(x){return x.id!==id});S.fmoves=S.fmoves.filter(function(m){return m.fund_id!==id});S.splits=S.splits.filter(function(s){return s.fund_id!==id});closeSheet();render();toast('Fund deleted')}
  catch(e){toast(friendly(e))}}
async function catAdd(){
  var name=$('#k-name').value.trim(),p=$('#k-parent').value,e=$('#k-err');if(!name){e.textContent='Enter a name.';return}
  var row=p==='expense'||p==='income'?{name:name,kind:p,sort:S.cats.filter(function(c){return !c.parent_id&&c.kind===p}).length}:{name:name,kind:C(p).kind,parent_id:p,sort:S.cats.filter(function(c){return c.parent_id===p}).length};
  try{var ins=await insertRows('categories',[row]);S.cats=S.cats.concat(ins);await ciAdded(ins[0],'new');openCats();render()}catch(x){e.textContent=friendly(x)}}
async function catPatch(id,patch){try{var u=await updateRow('categories',id,patch);S.cats=S.cats.map(function(c){return c.id===id?u:c});openCats()}catch(e){toast(friendly(e))}}
function openDeleted(){
  var d=S.tx.filter(function(t){return t.deleted_at}).sort(function(a,b){return a.deleted_at<b.deleted_at?1:-1});
  showSheet('<h2>Recently deleted</h2>'+(d.length?'<div class="list">'+d.map(function(t){var a=acc(t.account_id);return '<div class="row"><span class="r-main"><b>'+esc(t.description||catLabel(t.category_id))+'</b><small>'+fmtDay(t.date)+' · '+money(t.amount,a?a.currency:base())+'</small></span><button class="chip" data-act="restore" data-id="'+esc(t.id)+'">Restore</button><button class="chip" data-act="purge" data-id="'+esc(t.id)+'">Delete forever</button></div>'}).join('')+'</div>':'<p class="muted">Nothing deleted.</p>')+'<button class="btn" data-act="close">Done</button>')}

