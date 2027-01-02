/* v175: spending from a PKR (or any other currency) account can count in AED.
   In the UAE it starts on AED, in Pakistan mode on PKR, and he can change it on every form. The choice is saved with the entry, so switching modes later never moves an old one.
   How it is saved: the account still loses the rupees (amount). The AED value is kept in to_amount, which only transfers used before, and rate = AED for 1 rupee.
   So "a normal entry with a to_amount" means "counts in AED". Entries without it keep counting in their own currency. No database step is needed. */
function inBase(t){return !!t&&t.kind!=='transfer'&&!t.is_adjustment&&+t.to_amount>0&&isSepCur(accCur(t.account_id))}
/* the currency an entry counts in (allowance, budgets, reports). Balances always use the account's own currency */
function cntCur(t){return inBase(t)?base():accCur(t.account_id)}
/* AED for 1 unit of a currency, from his own transfers: the last one on or before the day, else the first one after it, else the last rate he used on an entry */
function fxFactor(cur,date){var d=date||today(),ts=liveTx().filter(function(t){return t.kind==='transfer'&&+t.amount>0&&+t.to_amount>0&&accCur(t.account_id)===base()&&accCur(t.to_account_id)===cur}).sort(txSort),h=ts.find(function(t){return t.date<=d})||ts[ts.length-1];
  if(h)return {f:+h.amount/+h.to_amount,src:'your transfer on '+fmtDay(h.date)};
  var e=liveTx().filter(function(t){return inBase(t)&&+t.rate>0&&accCur(t.account_id)===cur}).sort(txSort)[0];return e?{f:+e.rate,src:'your last entry in '+cur}:null}
/* v177: oldest rupees first. Every transfer from AED is a parcel of rupees with its own rate. Spending that counts in AED uses up the oldest parcel first, whichever account the rupees are in.
   Rupees that did not come from AED (opening balances, income, loans) have no rate: PKR-only spending, loans and money sent away use those first, and AED spending uses them last, at the last transfer's rate.
   Nothing extra is saved: the parcels are worked out from the entries each time, so an edited or deleted entry corrects them.
   ex = the entry being edited (left out), prev = rows of the same save that are not in the list yet */
var FXC=null;
function fxRows(cur){if(FXC&&FXC.tx===S.tx&&FXC.n===S.tx.length&&FXC.cur===cur)return FXC.l;var ids={},pb=pbMap();S.accounts.forEach(function(a){if(a.currency===cur)ids[a.id]=1});
  var l=liveTx().filter(function(t){return (ids[t.account_id]||ids[t.to_account_id])&&!t.budget_only&&!pb.by[t.id]&&!pb.hide[t.id]&&!pb.bad[t.id]&&!pb.close[t.id]}).sort(stSort);FXC={tx:S.tx,n:S.tx.length,cur:cur,l:l};setTimeout(function(){FXC=null},0);return l}
function fxParcels(cur,ex,prev){var ps=[],oth=0,debt=0;S.accounts.forEach(function(a){if(a.currency===cur)oth+=+a.opening_balance||0});
  var eat=function(n){while(n>0.004&&ps.length){var q=Math.min(n,ps[0].left);ps[0].left=r2(ps[0].left-q);n=r2(n-q);if(ps[0].left<0.005)ps.shift()}return n},spare=function(n){var q=Math.min(n,Math.max(0,oth));oth=r2(oth-q);return r2(n-q)};
  fxRows(cur).concat(prev||[]).forEach(function(t){if(ex&&t.id===ex)return;var a=+t.amount||0;
    if(t.kind==='transfer'){var fr=accCur(t.account_id),to=accCur(t.to_account_id),got=+t.to_amount||0;if(fr===to)return;
      if(to===cur){if(fr!==base()||!(a>0)||!(got>0)){oth=r2(oth+got);return}var d=Math.min(debt,got);debt=r2(debt-d);if(got-d>0.004)ps.push({left:r2(got-d),f:a/got,date:t.date})}else eat(spare(a));return}
    if(t.kind==='income'){if(inBase(t))ps.unshift({left:a,f:+t.to_amount/a,date:t.date,back:true});else oth=r2(oth+a);return}
    if(inBase(t))debt=r2(debt+spare(eat(a)));/* spent before its transfer was written down */else eat(spare(a))});return ps}
/* what an amount is worth: which parcels it uses. null = no rate is known at all */
function fxTake(cur,date,am,ex,prev){var d=date||today(),last=fxFactor(cur,d),ps=fxParcels(cur,ex,prev).filter(function(q){return q.date<=d}),out=[],n=am,aed=0;
  ps.forEach(function(q){if(n<=0.004)return;var k=Math.min(n,q.left),o=out[out.length-1];if(o&&Math.abs(o.f-q.f)<1e-9)o.n=r2(o.n+k);else out.push({n:k,f:q.f,date:q.date,back:q.back});aed+=k*q.f;n=r2(n-k)});
  if(n>0.004){if(!last){if(!out.length)return null;last={f:out[out.length-1].f}}out.push({n:n,f:last.f,over:true});aed+=n*last.f}return {aed:aed,parts:out,first:ps[0]||null}}
function rateNum(cur,s){var r=num(s);return r>0?(curStrong(cur)?r:1/r):NaN}
function rateShow(cur,f){if(!(f>0))return '';var v=curStrong(cur)?f:1/f;return String(v>=10?r2(v):+v.toFixed(4))}
/* x = the open form: kind, refund, account_id, date, cnt ('aed' / 'own' when chosen), cr (a rate he typed), cf (the saved rate of an old entry) */
function cntShows(x){return !!x&&!x.adjustment&&(x.kind==='expense'||(x.kind==='income'&&!!x.refund))&&!!acc(x.account_id)&&isSepCur(accCur(x.account_id))}
function cntState(x){var cur=accCur(x.account_id);if(x.cc&&x.cc!==cur){delete x.cr;delete x.cf}x.cc=cur;
  var fx=fxFactor(cur,x.date),on=!locPk(),fac=fx?fx.f:NaN,src=fx?fx.src:'',fixed=!!x.refund||!!x.noTake||!!x.budgetOnly;
  /* a refund goes back to where the expense counted */
  if(x.refund){var am=r2(num(x.amount)||0),m=liveTx().filter(function(t){return t.kind==='expense'&&!t.is_adjustment&&t.account_id===x.account_id&&+t.amount===am&&t.date<=(x.date||today())}).sort(txSort)[0];if(m){on=inBase(m);if(on){fac=+m.to_amount/+m.amount;src='the expense it refunds'}}}
  if(x.cf>0){fac=x.cf;src='when you saved it';fixed=true}
  if(x.cr!=null){fac=rateNum(cur,x.cr);src='';fixed=true}
  if(x.cnt)on=x.cnt==='aed';var s={on:on,fac:fac,src:src,cur:cur,fixed:fixed,parts:null};
  /* oldest rupees first: the rate shown is the mix for everything typed on the form */
  if(!fixed&&on&&fac>0){var tot=0;(x.noSum?[]:cntAmts(x)).forEach(function(a){var v=num(a);if(v>0)tot+=v});tot=r2(tot);var k=fxTake(cur,x.date,tot>0?tot:1,x.id);if(k){s.parts=tot>0?k.parts:k.parts.slice(0,1);s.fac=k.aed/(tot>0?tot:1);s.empty=!(tot>0)}}
  return s}
/* the AED value of one row. prev = rows before it in the same save */
function cntVal(x,s,am,prev){if(s.fixed)return am*s.fac;var k=fxTake(s.cur,x.date,am,x.id,prev);return k?k.aed:NaN}
function cntAmts(x){return x.amts||[x.amount].concat((x.extra||[]).map(function(r){return r.amount}))}
function cntSum(x,s){var t=0,pv=[];if(s.fac>0)cntAmts(x).forEach(function(a){var v=num(a);if(!(v>0))return;var r=cntPut({kind:'expense',account_id:x.account_id,amount:r2(v),date:x.date||today()},cntVal(x,s,r2(v),pv));pv.push(r);t+=r.to_amount});return t>0?money(r2(t),base()):'—'}
function rateTxt(c,f){return curStrong(c)?rateShow(c,f)+' '+base()+' each':rateShow(c,f)}
function cntParts(s){var c=s.cur,ps=s.parts;if(!ps||!ps.length)return '';var one=ps[0];
  if(s.empty||ps.length===1)return one.over?'Rate from your last transfer. ':one.back?'Rate of the '+c+' that came back as a refund. ':'Rate from your transfer on '+fmtDay(one.date)+', your oldest '+c+' left. ';
  return 'Oldest '+c+' first: '+ps.map(function(q){return money(q.n,c)+' at '+rateTxt(c,q.f)+(q.over?' (last rate)':'')}).join(' + ')+'. '}
function cntNote(x,s){var c=s.cur;if(!s.on)return c+' only. It does not count in your '+base()+' totals.'+(c==='PKR'?' It comes off your PKR allowance.':'');
  if(!(s.fac>0))return x.cr!=null?'Type a rate greater than zero.':'No transfer from an '+base()+' account to '+c+' yet, so type the rate.';
  return (s.parts?cntParts(s)+'You can change it. ':s.src?'Rate from '+s.src+'. You can change it. ':'')+'The '+c+' leaves this account, and the '+base()+' amount '+(x.refund?'goes back to':'comes off')+' your '+base()+' allowance.'}
/* the rupees left from each transfer, folded under the note */
function cntLeft(x,s){if(!s.on||x.refund)return '';var ps=fxParcels(s.cur,x.id);if(!ps.length)return '';var t=0;ps.forEach(function(q){t=r2(t+q.left)});
  return '<details class="gv-fold" id="f-cleft"><summary><span>'+esc(s.cur)+' left from your transfers</span><small>'+money(t,s.cur)+', oldest first</small></summary><div class="list">'+ps.map(function(q){return '<div class="row"><span class="r-main"><b>'+money(q.left,s.cur)+'</b><small>'+(q.back?'Refund, ':'Sent ')+esc(fmtDay(q.date))+'</small></span><span class="amt">'+esc(rateTxt(s.cur,q.f))+'<small>worth '+money(r2(q.left*q.f),base())+'</small></span></div>'}).join('')+'</div></details>'}
function cntInner(x){if(!cntShows(x))return '';var s=cntState(x),h='<div class="lbl" style="margin-bottom:6px">Counts in</div><div class="seg" role="group" aria-label="Counts in">'+[['aed',base()],['own',s.cur]].map(function(k){return '<button type="button" data-act="cnt-set" data-v="'+k[0]+'" aria-pressed="'+(s.on===(k[0]==='aed'))+'">'+esc(k[1])+'</button>'}).join('')+'</div>';
  if(s.on)h+='<div class="two cnt-two"><div class="field"><label for="f-cr">'+esc(rateAsk(s.cur))+'</label><input type="text" id="f-cr" inputmode="decimal" placeholder="Rate" value="'+esc(x.cr!=null?x.cr:rateShow(s.cur,s.fac))+'" autocomplete="off"></div>'+(x.noSum?'':'<div class="field"><label>Counts as</label><div id="f-cbase" class="cnt-val">'+cntSum(x,s)+'</div></div>')+'</div>';
  return h+'<p class="sm muted" id="f-cnote" style="margin:6px 2px 0">'+esc(cntNote(x,s))+'</p>'+cntLeft(x,s)}
/* w = which form it is on: f (new or edit entry), split (To review), pfm (paid on my behalf), stm (pasted statement) */
function cntBlock(x,w){return '<div id="cntb" data-w="'+w+'"'+(cntShows(x)?'':' hidden')+'>'+cntInner(x)+'</div>'}
function cntX(w){var f=S.form,x;if(w==='stm')return S.stm&&(S.stm.cx=S.stm.cx||{kind:'expense',account_id:S.stm.acc,noSum:true});if(!f)return null;
  if(w==='split'){var sp=f.capSplit;if(!sp)return null;x=sp.cx=sp.cx||{kind:'expense'};x.account_id=sp.acct;x.date=capDate(capGet(sp.id)||{});x.amts=sp.spends.map(function(r){return r.amount});return x}
  if(w==='bad'){var bl=S.loans.find(function(l){return l.id===f.loanId});if(!bl||!f.bdAcct)return null;x=f.cx=f.cx||{kind:'expense',noTake:true};x.account_id=f.bdAcct;x.date=bl.date;x.amts=[String(badRest(bl))];return x}
  if(w==='pfm'){x=f.cx=f.cx||{kind:'expense',noTake:true};var g=function(i){var e=document.getElementById(i);return e?e.value:''};x.account_id=g('pf-acct');x.date=g('pf-date');x.amts=[g('pf-amt')];return x}
  return f}
function cntLive(all){var b=document.getElementById('cntb');if(!b)return;var w=b.dataset.w;if(w==='f'&&S.form)readForm();if(w==='split')capSplitRead();var x=cntX(w);if(!x)return;
  if(all||document.activeElement!==document.getElementById('f-cr')){var op=b.querySelector('details'),was=op&&op.open;b.hidden=!cntShows(x);b.innerHTML=cntInner(x);op=b.querySelector('details');if(op&&was)op.open=true;return}
  var s=cntState(x),v=document.getElementById('f-cbase'),n=document.getElementById('f-cnote');if(v)v.textContent=cntSum(x,s);if(n)n.textContent=cntNote(x,s)}
/* put the AED value on a row that is about to be saved. false = the rate is missing */
function cntApply(x,row,date,prev){if(!cntShows(x))return true;var y=date?Object.assign({},x,{date:date}):x,s=cntState(y);if(!s.on)return true;if(!(s.fac>0))return false;cntPut(row,cntVal(y,s,row.amount,prev));
  if(x.id&&x.cr==null&&x.cf>0){var o=S.tx.find(function(t){return t.id===x.id});if(inBase(o)&&+o.amount===+row.amount&&o.account_id===row.account_id)row.to_amount=+o.to_amount}return true}
function cntPut(row,aed){row.to_amount=Math.max(0.01,r2(aed));row.rate=Math.round(aed/row.amount*1e8)/1e8;return row}
function cntErr(cur){return 'Type the rate, or choose '+cur+' under Counts in.'}
/* entries the app adds by itself (repeating bills): the mode decides, and with no known rate they stay in their own currency */
function cntAuto(row){var c=accCur(row.account_id),fx=row.kind==='expense'&&isSepCur(c)&&!locPk()?fxTake(c,row.date,+row.amount):null;return fx?cntPut(row,fx.aed):row}
/* ---- the transfer form: AED out, rupees in, and the rate between them. Typing one fills the other ---- */
function trFx(f){var a=accCur(f.account_id),c=accCur(f.to_account_id);return f.kind==='transfer'&&acc(f.account_id)&&acc(f.to_account_id)&&a===base()&&isSepCur(c)?c:''}
function trRate(f,c){if(f.trv!=null)return f.trv;var a=num(f.amount),b=num(f.to_amount);return a>0&&b>0?rateShow(c,a/b):''}
function trField(f,c){return '<div class="two cnt-two"><div class="field"><label for="f-toamt">Amount received ('+esc(c)+')</label><input type="text" id="f-toamt" inputmode="decimal" value="'+esc(f.to_amount)+'" autocomplete="off"></div><div class="field"><label for="f-trate">'+esc(rateAsk(c))+'</label><input type="text" id="f-trate" inputmode="decimal" placeholder="Rate" value="'+esc(trRate(f,c))+'" autocomplete="off"></div></div>'+
  '<p class="sm muted" style="margin:0 2px">Type the amount received or the rate, and the other one fills in. While you are in the UAE, spending this '+esc(c)+' counts in '+esc(base())+' at this rate.</p>'}
function trLive(id){var f=S.form,c=f&&trFx(f),r=$('#f-trate'),t=$('#f-toamt');if(!c||!r||!t)return;if(id==='f-trate')f.trv=r.value.trim()?r.value:null;if(id==='f-toamt')f.trv=null;readForm();
  if(f.trv!=null){var a=num(f.amount),x=rateNum(c,f.trv);f.to_amount=a>0&&x>0?String(r2(a/x)):'';t.value=f.to_amount}else if(id!=='f-trate')r.value=trRate(f,c)}
/* a text says one amount only: when the two accounts have different currencies, it belongs to one side and the other side is empty */
function trCapFix(f){var c=f.capId&&f.kind==='transfer'&&capGet(f.capId),a=acc(f.account_id),b=acc(f.to_account_id);if(!c||!a||!b||a.currency===b.currency||String(f.amount)!==String(f.to_amount))return;var out=capCurOf(c)===a.currency,e=document.getElementById(out?'f-toamt':'f-amount');if(out)f.to_amount='';else f.amount='';if(e)e.value=''}
document.addEventListener('input',function(e){var id=e.target&&e.target.id||'';
  if(id==='f-cr'){var b=document.getElementById('cntb'),x=b&&cntX(b.dataset.w);if(x){x.cr=e.target.value;cntLive()}}
  else if(id==='f-amount'||/^f-xa\d+$/.test(id)||/^cs-spend/.test(id)||id==='pf-amt')cntLive();
  if(id==='f-amount'||id==='f-toamt'||id==='f-trate')trLive(id)});
document.addEventListener('change',function(e){var id=e.target&&e.target.id||'';if(id==='f-date'||id==='cs-acct'||id==='pf-acct'||id==='pf-date')cntLive(true)});
Object.assign(BACT,{'cnt-set':function(t){var b=document.getElementById('cntb');if(!b)return;var x=cntX(b.dataset.w);if(!x)return;x.cnt=t.dataset.v;cntLive(true);var p=document.querySelector('#cntb [data-v="'+t.dataset.v+'"]');if(p)p.focus({preventScroll:true})}});
/* ---- transfer fee: a new transfer can carry its fee. It is saved as its own expense from the account that paid it, so the rate stays clean and the fee counts as spending ---- */
function trFeeShows(f){return !!f&&!f.id&&f.kind==='transfer'&&!!acc(f.account_id)}
function trIsFee(t){return t.kind==='expense'&&!t.is_adjustment&&/\bfees?\b|\bcharges?\b/i.test(t.description||'')}
/* the category he used for a fee last time, else one named for bank fees or charges, else he chooses */
function trFeeCat(){var ok=function(id){var c=C(id);return c&&c.kind==='expense'&&!c.archived},l=liveTx().filter(function(t){return trIsFee(t)&&/^(transfer|bank) fee/i.test(t.description)&&ok(t.category_id)}).sort(txSort)[0];if(l)return l.category_id;
  var c=S.cats.find(function(c){return c.kind==='expense'&&!c.archived&&/bank (fee|charge)|transfer fee|fees? ?(&|and) ?charges?/i.test(c.name)});return c?c.id:''}
function trFeeRow(f,row){var to=acc(f.to_account_id);return cntAuto(Object.assign({},row,{kind:'expense',amount:r2(num(f.fee)),rate:txRate(f.account_id,row.rate),to_account_id:null,to_amount:null,category_id:f.feeCat||null,description:('Transfer fee'+(to?' to '+to.name:'')).slice(0,120),notes:''}))}
function trFeeNote(f){var v=num(f.fee),c=accCur(f.account_id);if(!(v>0))return 'Leave it empty if there was no fee.';var r=trFeeRow(f,{account_id:f.account_id,rate:1,date:f.date});
  return 'Saved as its own expense: '+money(v,c,2)+(inBase(r)?', counts as '+money(r.to_amount,base()):'')+'. In all, '+money(r2((num(f.amount)||0)+v),c,2)+' leaves '+acc(f.account_id).name+'.'}
function trFeeField(f){if(!trFeeShows(f))return '';var on=num(f.fee)>0;if(!f.feeCat)f.feeCat=trFeeCat();
  return '<div class="field"><label for="f-fee">Fee, optional ('+esc(accCur(f.account_id))+')</label><input type="text" id="f-fee" inputmode="decimal" placeholder="0" value="'+esc(f.fee||'')+'" autocomplete="off"></div><div class="field" id="f-feecw"'+(on?'':' hidden')+'><label for="f-feecat">Category of the fee</label>'+catBox('<select id="f-feecat">'+pfmCats(f.feeCat).replace('Choose a category','Choose')+'</select>')+'</div><p class="sm muted" id="f-feen" style="margin:0 2px">'+esc(trFeeNote(f))+'</p>'}
function trFeeLive(){var f=S.form,n=$('#f-feen'),w=$('#f-feecw');if(!n||!f)return;readForm();n.textContent=trFeeNote(f);if(w)w.hidden=!(num(f.fee)>0)}
/* the same fee already waiting in To review, or already saved. Same account, same amount, at most 3 days apart */
function trFeeNear(d1,d2){return Math.abs(new Date(d1+'T12:00:00')-new Date(d2+'T12:00:00'))<=3*864e5}
function trFeeWait(f){var v=r2(num(f.fee));return (S.cap||[]).find(function(c){if((c.hint!=='fee'&&c.hint!=='charge')||+c.amount!==v||capDir(c)!=='out'||capCurOf(c)!==accCur(f.account_id)||!trFeeNear(capDate(c),f.date))return false;var a=capMatch(c);return !a||a===f.account_id})||null}
function trFeeSaved(acct,v,date){return liveTx().find(function(t){return trIsFee(t)&&t.account_id===acct&&+t.amount===v&&trFeeNear(t.date,date)})||null}
/* a fee text whose fee is already saved */
function capFeeDone(c){if(c.amount==null||(c.hint!=='fee'&&c.hint!=='charge')||capDir(c)!=='out')return null;var a=capMatch(c);return a?trFeeSaved(a,+c.amount,capDate(c)):null}
/* checks the fee before saving. null = something to fix or confirm, [] = no fee, [row] = save it with the transfer */
function trFeeRows(f,row,err){if(!trFeeShows(f)||!String(f.fee||'').trim())return [];var v=num(f.fee);if(v===0)return [];if(!(v>0)||v>10000000){err.textContent='The fee must be a number, or empty.';return null}
  if(v<0.005)return [];if(!f.feeCat){err.textContent='Choose a category for the fee.';return null}
  var tp=top(f.feeCat),k=r2(v)+'|'+f.account_id+'|'+f.date;if(f.feeOk!==k){var m=money(r2(v),accCur(f.account_id),2),w=trFeeWait(f),s=w?null:trFeeSaved(f.account_id,r2(v),f.date);
    if(w||s){f.feeOk=k;err.textContent=w?'A fee of '+m+' is already waiting in To review. If it is the same one, leave the fee empty here and accept it there. If it is another fee, tap Save again.':'A fee of '+m+' is already saved on '+fmtDay(s.date)+'. If it is the same one, leave the fee empty. If it is another fee, tap Save again.';try{err.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}return null}}
  return [trFeeRow(f,row)]}
document.addEventListener('input',function(e){var id=e.target&&e.target.id||'';if(id==='f-fee'||id==='f-amount')trFeeLive()});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='f-date')trFeeLive()});
