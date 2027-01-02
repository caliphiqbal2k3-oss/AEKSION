/* v198: Guest mode. The eye in the header hides the money, so the design can be shown to someone. The PIN brings it back.
   Two walls:
   1. gmSee(f): while a screen is being drawn, S holds a made-up copy of the records (gmCopy): the same accounts, dates, categories and shops, but every month half spent,
      every loan the same and every friend "Friend 1, 2, 3". So glasses, bars, charts, the safe and every message come from invented numbers, and nothing real can show through a shape or a colour.
   2. money() and plain() write dots, so no number is read at all.
   The real records come back the moment the drawing is done. Nothing can be saved meanwhile (gmStop in the data layer), and only the buttons in GM_OK work.
   It is kept on this phone only (aek-guest), also after the app is closed. */
var GM_D='••••',GM_ON=null;
function gmOn(){if(GM_ON===null)try{GM_ON=localStorage.getItem('aek-guest')==='1'}catch(e){GM_ON=false}return GM_ON}
/* dots on the screen; the Google Sheet copy asks for the real numbers (S.gmReal) */
function gmHide(){return gmOn()&&!S.gmReal}
function gmStop(){if(S.gmIn)throw new Error('Guest mode is on')}
var GM_OK=('close wtab ptab kind tags goplan tag-open tr-open person person-more fin-tab acv acv-all acv-more loan loan-feed fund inv inv-all inv-mode inv-sort grp-tog fmg-tog purch-tog sm-open sm-prev sm-next st-tab st-cat cat-detail sq-more '+
 'rprev rnext rperiod mprev mnext home-tab hero-info amn-info fc-open sh-y sh-fold yb-open yb-close yb-p yb-m bal-on bo-when wl-open wl-tab rec-open noop pin-signout open-saved go-online retry apply-update').split(' ');
function gmTap(t){var a=t.dataset.act,g=t.dataset.go;
  if(a==='gm-eye'||a==='gm-back'){ACT[a](t);return}
  if(a&&ACT[a]){if(GM_OK.indexOf(a)<0)gmNo();else if(/^(pin-signout|open-saved|go-online|retry|apply-update)$/.test(a))ACT[a](t);else gmSee(function(){ACT[a](t)})}
  else if(g){if(/^(home|activity|plan|wealth|reports|history|statement)$/.test(g)){closeSheet();go(g)}else gmNo()}}
function gmNo(){toast('Guest mode is on. Tap the eye at the top and enter your PIN first.')}

var GM_KEYS=['settings','accounts','tx','invs','assets','debts','snaps','nwDays','funds','fmoves','budgets','splits','loans','lpay','lex','lrc','purch','recs','matches','cap','capLast','bl'];
function gmSee(f){if(!gmOn()||S.gmIn||!S.settings)return f();
  var c;try{c=gmCopy()}catch(e){c=null}if(!c){/* never fall back to the real numbers */c={};GM_KEYS.forEach(function(k){c[k]=k==='settings'?{pin_hash:S.settings.pin_hash,pin_salt:S.settings.pin_salt,base_currency:S.settings.base_currency,allowance:{}}:k==='accounts'?S.accounts.map(function(a){return Object.assign({},a,{opening_balance:0})}):k==='capLast'||k==='bl'?null:[]})}
  var real={};GM_KEYS.forEach(function(k){real[k]=S[k];S[k]=c[k]});S.gmIn=true;PBM=null;FXC=null;
  try{return f()}finally{GM_KEYS.forEach(function(k){S[k]=real[k]});S.gmIn=false;PBM=null;FXC=null;try{gmDots()}catch(e){}}}
/* what is left are shares and counts of the made-up records. Nobody should take them for real, so they become dots too */
function gmDots(){['#app','#sheet'].forEach(function(q){var e=$(q);if(!e)return;var w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT,null),n,v;
  while((n=w.nextNode())){v=n.nodeValue;if(!/\d/.test(v))continue;var p=n.parentNode,x=v.replace(/\d[\d.,]*\s?%/g,GM_D).replace(/\d[\d.]* of \d+(?= (finished )?months?)/g,GM_D).replace(/\d+(\.\d+)? months covered/,GM_D+' months covered').replace(/goal \d+(\.\d+)?$/,'goal '+GM_D);
    if(/^\s*[\d.,]+k?\s*$/.test(v)&&(p.getAttribute('text-anchor')==='end'||p.closest('.em-num,.gm-n')))x=GM_D;if(x!==v)n.nodeValue=x}
  e.querySelectorAll('[aria-label*="%"]').forEach(function(b){b.setAttribute('aria-label',b.getAttribute('aria-label').replace(/\d[\d.,]*\s?%/g,'Hidden'))})})}

/* friends: one number for each person, in the order of the loans */
function gmNames(){var n={},l=[];S.loans.forEach(function(x){var k=personKey(x.person);if(k&&!n[k]){n[k]='Friend '+(l.length+1);l.push(nameClean(x.person))}});
  S.tx.forEach(function(t){var m=/^Paid by (.+?),? (?:on my behalf|for me)\b/i.exec(t.notes||'');if(m){var k=personKey(m[1]);if(k&&!n[k]){n[k]='Friend '+(l.length+1);l.push(nameClean(m[1]))}}});
  /* whole names first, then first names, so "Salman" in a note is hidden too */
  var w=[];l.forEach(function(p){w.push([p,n[personKey(p)]])});l.forEach(function(p){var f=p.split(/\s+/);if(f.length>1)f.forEach(function(q){if(q.length>2)w.push([q,n[personKey(p)]])})});w.sort(function(a,b){return b[0].length-a[0].length});
  var m={};w.forEach(function(x){var k=x[0].toLowerCase();if(!m[k])m[k]=x[1]});
  var re=w.length?new RegExp('(^|[^\\p{L}\\p{N}])('+Object.keys(m).map(function(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|')+')(?![\\p{L}\\p{N}])','giu'):null;
  return {of:function(p){return n[personKey(p)]||'Friend'},txt:function(s){return s&&re?String(s).replace(re,function(a,b,c){return b+m[c.toLowerCase()]}):s}}}
/* what you owe is smaller than what friends owe you, so no total is below zero */
function gmLoan(l){return !l?0:l.direction==='lent'||isAmana(l)?1000:200}
function gmDim(m){return new Date(+m.slice(0,4),+m.slice(5,7),0).getDate()}
function gmCopy(){var N=gmNames(),td=today(),now=td.slice(0,7),out={},as=function(r,o){return Object.assign({},r,o)},cnt=function(l,k){var c={};l.forEach(function(x){c[k(x)]=(c[k(x)]||0)+1});return c};
  /* entries: each month adds up to 500 of an allowance of 1,000 (this month follows the day), shared equally by its entries */
  var curOf=function(t){return inBase(t)?base():accCur(t.account_id)},key=function(t){return (t.kind==='income'?(t.is_refund?'r':'i'):'e')+txMonth(t)+curOf(t)},
    plan=function(t){return !t.deleted_at&&!t.is_adjustment&&t.kind!=='transfer'},c=cnt(S.tx.filter(function(t){return plan(t)&&t.date<=td}),key);
  out.tx=S.tx.map(function(t){var k=key(t),m=txMonth(t),v=!plan(t)?1:t.kind==='income'?(t.is_refund?.01:1000/(c[k]||1)):t.date>td?5:(m===now?900*Math.max(1,+td.slice(8))/gmDim(m):500)/(c[k]||1),own=inBase(t),sep=isSepCur(accCur(t.account_id));v=Math.max(.01,r2(v));
    return as(t,{amount:v,rate:1,amount_base:own?v:sep?0:v,to_amount:t.kind==='transfer'||own?v:null,description:N.txt(t.description),notes:N.txt(t.notes),tag:t.tag})});
  /* settings: every allowance that was set is 1,000; the numbers on tickets go, the looks stay */
  var al={},a0=allowMap();Object.keys(a0).forEach(function(k){al[k]=/^(PKR:)?\d{4}-\d{2}$/.test(k)?(+a0[k]>0?1000:a0[k]):a0[k]});delete al._tv;delete al._bm_skip;
  if(Array.isArray(al._trips))al._trips=al._trips.map(function(t){var x=as(t,{n:N.txt(t.n)});if(+t.b>0)x.b=5000;if(Array.isArray(t.r))x.r=t.r.map(function(q){return q&&typeof q==='object'?as(q,+q.a?{a:10}:{}):q});return x});
  out.settings=as(S.settings,{allowance:al,widget:null});
  out.funds=S.funds.map(function(f){return as(f,{target_amount:+f.target_amount>0?1000:f.target_amount,monthly_plan:+f.monthly_plan>0?100:f.monthly_plan,name:N.txt(f.name)})});
  var fs={};out.fmoves=S.fmoves.map(function(m){var v=0;if(m.kind==='in'&&!fs[m.fund_id]){fs[m.fund_id]=1;v=500}return as(m,{amount:v,note:N.txt(m.note)})});S.funds.forEach(function(f){if(!fs[f.id])out.fmoves.push({id:'gm'+f.id,fund_id:f.id,kind:'in',amount:500,date:td,created_at:td})});
  /* every loan is the same: paid back in full, half or not at all, like the real one */
  out.loans=S.loans.map(function(l){return as(l,{person:N.of(l.person),amount:gmLoan(l)-10*(S.lex||[]).filter(function(x){return x.loan_id===l.id}).length,note:N.txt(l.note)})});
  out.lex=(S.lex||[]).map(function(x){return as(x,{amount:10,note:N.txt(x.note)})});
  var done={},lc=cnt(S.lpay,function(p){return p.loan_id}),seen={},byId={};S.loans.forEach(function(l){done[l.id]=loanLeft(l)<=0;byId[l.id]=l});
  out.lpay=S.lpay.map(function(p){var n=lc[p.loan_id],t=(gmLoan(byId[p.loan_id])||1000)/(done[p.loan_id]?1:2),i=seen[p.loan_id]=(seen[p.loan_id]||0)+1,e=r2(t/n);return as(p,{amount:i===n?r2(t-e*(n-1)):e,note:N.txt(p.note)})});
  var pc=cnt(S.purch||[],function(p){return p.investment_id});
  out.invs=S.invs.map(function(v){return as(v,{quantity:10,buy_price:90,current_price:100,fees:0,sale_fees:0,sold_price:v.sold_price==null?null:100,notes:N.txt(v.notes)})});
  out.purch=(S.purch||[]).map(function(p){return as(p,{quantity:10/pc[p.investment_id],price:90,fees:0})});
  out.assets=S.assets.map(function(x){return as(x,{value:1000,name:N.txt(x.name)})});out.debts=S.debts.map(function(x){return as(x,{balance:300,min_payment:+x.min_payment>0?10:0,name:N.txt(x.name)})});
  var sn=S.snaps.slice().sort(function(a,b){return a.month<b.month?-1:1}),ix={};sn.forEach(function(x,i){ix[x.id]=i});
  out.snaps=S.snaps.map(function(x){var v=10000+500*ix[x.id];return as(x,{assets:v+300,liabilities:300,net_worth:v,details:{}})});
  out.nwDays=(S.nwDays||[]).map(function(x){return as(x,{inv:1000,other:1000,debt:300})});
  out.budgets=S.budgets.map(function(b){return as(b,{monthly_limit:1000})});out.splits=S.splits.map(function(x){return as(x,{value:x.mode==='percent'?10:100})});
  out.recs=S.recs.map(function(r){return as(r,{amount:10,description:N.txt(r.description)})});
  out.lrc=[];out.matches=[];out.cap=[];out.capLast=null;out.bl=null;
  /* every account of a currency holds the same today */
  out.accounts=S.accounts.map(function(a){return as(a,{opening_balance:0,card_last4:a.card_last4?'0000':a.card_last4,name:N.txt(a.name)})});
  var ra=S.accounts,rt=S.tx,b;S.accounts=out.accounts;S.tx=out.tx;try{b=balances()}finally{S.accounts=ra;S.tx=rt}
  /* enough for every fund and everything held for others, so cash in hand stays above zero */
  var each=2000+500*S.funds.length+1000*S.loans.filter(isAmana).length;out.accounts.forEach(function(a){a.opening_balance=r2(each-(b[a.id]||0))});
  return out}

/* the eye in the header */
var GM_EYE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12c1.7-3.4 5.2-7 10-7s8.3 3.6 10 7c-1.7 3.4-5.2 7-10 7S3.7 15.4 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  GM_SH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.100A10.4 10.4 0 0 1 12 5c4.8 0 8.3 3.6 10 7a17 17 0 0 1-3 4M6.5 6.600A16 16 0 0 0 2 12c1.7 3.4 5.2 7 10 7 1.9 0 3.6-.6 5-1.400M9.9 9.900a3 3 0 0 0 4.2 4.2"/></svg>';
function gmBtn(){var o=gmOn();return '<button class="icon-btn gmeye'+(o?' on':'')+'" data-act="gm-eye" aria-pressed="'+o+'" aria-label="'+(o?'Guest mode is on. Show my numbers':'Guest mode: hide my numbers')+'">'+(o?GM_SH:GM_EYE)+'</button>'}
function gmEye(){if(S.view==='settings')return;var ph=document.querySelector('#app .pagehead');if(!ph||ph.querySelector('.gmeye'))return;var s=document.createElement('span');s.innerHTML=gmBtn();
  var at=ph.querySelector(':scope>.repbtn')||ph.querySelector(':scope>.avabtn')||ph.querySelector(':scope>.mrow')||ph.querySelector(':scope>.mnav');ph.insertBefore(s.firstChild,at);ph.classList.add('gmh')}
function gmSet(v){GM_ON=!!v;try{if(v)localStorage.setItem('aek-guest','1');else localStorage.removeItem('aek-guest')}catch(e){}
  S.yb=null;S.q='';S.sopen={};closeSheet();if(S.view==='settings')S.view='home';render()}
Object.assign(ACT,{'gm-eye':function(){
  if(!gmOn()){if(!S.settings||!S.settings.pin_hash){toast('Set a PIN first: Settings, Lock. It brings your numbers back.');return}gmSet(true);window.scrollTo(0,0);toast('Guest mode is on. Your money and your friends’ names are hidden.');return}
  if(!S.settings||!S.settings.pin_hash){gmSet(false);return}
  lockNow();S.gmAsk=true;drawLock('')},
 'gm-back':function(){if(!S.gmAsk)return;S.gmAsk=false;openLock()}});
/* boxes do nothing in Guest mode, only the search and the day in Balances on a date */
['input','change'].forEach(function(ev){document.addEventListener(ev,function(e){if(!gmOn()||!S.ready||!e.target||/^(q|bo-day|em|pw)$/.test(e.target.id||'')||!e.target.closest('#app,#sheet'))return;e.stopImmediatePropagation();e.preventDefault()},true)});
