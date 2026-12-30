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
function rateNum(cur,s){var r=num(s);return r>0?(curStrong(cur)?r:1/r):NaN}
function rateShow(cur,f){if(!(f>0))return '';var v=curStrong(cur)?f:1/f;return String(v>=10?r2(v):+v.toFixed(4))}
/* x = the open form: kind, refund, account_id, date, cnt ('aed' / 'own' when chosen), cr (a rate he typed), cf (the saved rate of an old entry) */
function cntShows(x){return !!x&&!x.adjustment&&(x.kind==='expense'||(x.kind==='income'&&!!x.refund))&&!!acc(x.account_id)&&isSepCur(accCur(x.account_id))}
function cntState(x){var cur=accCur(x.account_id);if(x.cc&&x.cc!==cur){delete x.cr;delete x.cf}x.cc=cur;
  var fx=fxFactor(cur,x.date),on=!locPk(),fac=fx?fx.f:NaN,src=fx?fx.src:'';
  /* a refund goes back to where the expense counted */
  if(x.refund){var am=r2(num(x.amount)||0),m=liveTx().filter(function(t){return t.kind==='expense'&&!t.is_adjustment&&t.account_id===x.account_id&&+t.amount===am&&t.date<=(x.date||today())}).sort(txSort)[0];if(m){on=inBase(m);if(on){fac=+m.to_amount/+m.amount;src='the expense it refunds'}}}
  if(x.cf>0){fac=x.cf;src='when you saved it'}
  if(x.cr!=null){fac=rateNum(cur,x.cr);src=''}
  if(x.cnt)on=x.cnt==='aed';return {on:on,fac:fac,src:src,cur:cur}}
function cntAed(am,fac){return Math.max(0.01,r2(am*fac))}
function cntAmts(x){return x.amts||[x.amount].concat((x.extra||[]).map(function(r){return r.amount}))}
function cntSum(x,s){var t=0;if(s.fac>0)cntAmts(x).forEach(function(a){var v=num(a);if(v>0)t+=cntAed(v,s.fac)});return t>0?money(r2(t),base()):'—'}
function cntNote(x,s){var c=s.cur;if(!s.on)return c+' only. It does not count in your '+base()+' totals.'+(c==='PKR'?' It comes off your PKR allowance.':'');
  if(!(s.fac>0))return x.cr!=null?'Type a rate greater than zero.':'No transfer from an '+base()+' account to '+c+' yet, so type the rate.';
  return (s.src?'Rate from '+s.src+'. You can change it. ':'')+'The '+c+' leaves this account, and the '+base()+' amount '+(x.refund?'goes back to':'comes off')+' your '+base()+' allowance.'}
function cntInner(x){if(!cntShows(x))return '';var s=cntState(x),h='<div class="lbl" style="margin-bottom:6px">Counts in</div><div class="seg" role="group" aria-label="Counts in">'+[['aed',base()],['own',s.cur]].map(function(k){return '<button type="button" data-act="cnt-set" data-v="'+k[0]+'" aria-pressed="'+(s.on===(k[0]==='aed'))+'">'+esc(k[1])+'</button>'}).join('')+'</div>';
  if(s.on)h+='<div class="two cnt-two"><div class="field"><label for="f-cr">'+esc(rateAsk(s.cur))+'</label><input type="text" id="f-cr" inputmode="decimal" placeholder="Rate" value="'+esc(x.cr!=null?x.cr:rateShow(s.cur,s.fac))+'" autocomplete="off"></div>'+(x.noSum?'':'<div class="field"><label>Counts as</label><div id="f-cbase" class="cnt-val">'+cntSum(x,s)+'</div></div>')+'</div>';
  return h+'<p class="sm muted" id="f-cnote" style="margin:6px 2px 0">'+esc(cntNote(x,s))+'</p>'}
/* w = which form it is on: f (new or edit entry), split (To review), pfm (paid on my behalf), stm (pasted statement) */
function cntBlock(x,w){return '<div id="cntb" data-w="'+w+'"'+(cntShows(x)?'':' hidden')+'>'+cntInner(x)+'</div>'}
function cntX(w){var f=S.form,x;if(w==='stm')return S.stm&&(S.stm.cx=S.stm.cx||{kind:'expense',account_id:S.stm.acc,noSum:true});if(!f)return null;
  if(w==='split'){var sp=f.capSplit;if(!sp)return null;x=sp.cx=sp.cx||{kind:'expense'};x.account_id=sp.acct;x.date=capDate(capGet(sp.id)||{});x.amts=sp.spends.map(function(r){return r.amount});return x}
  if(w==='pfm'){x=f.cx=f.cx||{kind:'expense'};var g=function(i){var e=document.getElementById(i);return e?e.value:''};x.account_id=g('pf-acct');x.date=g('pf-date');x.amts=[g('pf-amt')];return x}
  return f}
function cntLive(all){var b=document.getElementById('cntb');if(!b)return;var w=b.dataset.w;if(w==='f'&&S.form)readForm();if(w==='split')capSplitRead();var x=cntX(w);if(!x)return;
  if(all||document.activeElement!==document.getElementById('f-cr')){b.hidden=!cntShows(x);b.innerHTML=cntInner(x);return}
  var s=cntState(x),v=document.getElementById('f-cbase'),n=document.getElementById('f-cnote');if(v)v.textContent=cntSum(x,s);if(n)n.textContent=cntNote(x,s)}
/* put the AED value on a row that is about to be saved. false = the rate is missing */
function cntApply(x,row,date){if(!cntShows(x))return true;var s=cntState(date?Object.assign({},x,{date:date}):x);if(!s.on)return true;if(!(s.fac>0))return false;cntPut(row,s.fac);
  if(x.id&&x.cr==null&&x.cf>0){var o=S.tx.find(function(t){return t.id===x.id});if(inBase(o)&&+o.amount===+row.amount&&o.account_id===row.account_id)row.to_amount=+o.to_amount}return true}
function cntPut(row,fac){row.rate=Math.round(fac*1e8)/1e8;row.to_amount=cntAed(row.amount,fac);return row}
function cntErr(cur){return 'Type the rate, or choose '+cur+' under Counts in.'}
/* entries the app adds by itself (repeating bills): the mode decides, and with no known rate they stay in their own currency */
function cntAuto(row){var c=accCur(row.account_id),fx=row.kind==='expense'&&isSepCur(c)&&!locPk()?fxFactor(c,row.date):null;return fx?cntPut(row,fx.f):row}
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
