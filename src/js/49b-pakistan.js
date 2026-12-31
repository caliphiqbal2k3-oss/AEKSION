/* v137: Pakistan mode and PKR kept separate.
   - PKR accounts (UBL, NayaPay, SadaPay…) never count in AED totals: no exchange rate is used.
     Their entries are saved with rate 0, so their AED value is 0 everywhere (needs database step 23).
   - "Where are you?" in Settings: in Pakistan the Monthly allowance and "Spent today" work in PKR
     and count only PKR spending; in the UAE they are AED and count only AED spending.
   - Net worth stays in AED, with a separate line "In Pakistan: PKR X" (PKR accounts and PKR loans).
   - Loans and amana can be in PKR: the currency follows the account (database step 23 adds loans.currency).
   The mode is kept with your settings (inside the allowance map, key "_loc"), so all your devices agree. */
/* v159: every currency other than AED is kept separate, the way PKR always was. Nothing has to be set up for a new one.
   Pakistan mode stays PKR only: the other currencies show in their own lines in both modes. */
function isSepCur(c){return !!c&&c!==base()}
function curSort(a,b){return a===b?0:a==='PKR'?-1:b==='PKR'?1:a<b?-1:1}
function uniqCurs(l){return l.filter(function(c,i){return l.indexOf(c)===i}).sort(curSort)}
/* the kept-separate currencies you really have: in an account, or in a loan that is still open */
function sepCurs(){return uniqCurs(sepAccs().map(function(a){return a.currency}).concat((S.loans||[]).filter(function(l){return loanLeft(l)>0.004}).map(lcur)).filter(isSepCur))}
/* every currency you have except the one the screen is in */
function otherCurs(){return (locPk()?[base()]:[]).concat(sepCurs()).filter(function(c){return c!==alCur()})}
function curPlace(c){return c==='PKR'?'Pakistan':c==='AED'?'the UAE':c}
function sepGroup(c){return c==='PKR'?'In Pakistan (PKR, not converted)':'In '+c+' (not converted)'}
function pkAccs(){return activeAccounts().filter(function(a){return a.currency==='PKR'})}
function accCur(id){var a=acc(id);return a?a.currency:base()}
function sepAccs(){return activeAccounts().filter(function(a){return isSepCur(a.currency)})}
function locPk(){return allowMap()._loc==='pk'}
function alCur(){return locPk()?'PKR':base()}
function alKey(m){return locPk()?'PKR:'+m:m}
/* rate for a new entry in this account: 1 for AED, 0 for a kept-separate currency, otherwise the saved rate */
function txRate(id,typed){var c=accCur(id);if(c===base())return 1;if(isSepCur(c))return 0;return typed}
/* spending in a kept-separate currency (amounts in that currency) */
function sepSpent(cur,inM){var s=0;liveTx().forEach(function(t){if(t.is_adjustment||t.kind==='transfer'||t.date>today()||cntCur(t)!==cur||!inM(t))return;
  if(t.kind==='expense')s+=+t.amount||0;else if(t.kind==='income'&&t.is_refund)s-=+t.amount||0});return r2(s)}
/* THE rule for "where you are": the value of an entry in the mode's currency. In Pakistan mode only PKR entries count (in rupees), in the UAE only AED ones (null = does not count here). monthStats, daySpent, reports, budgets, history and the forecast all use it. */
function curVal(t){return inBase(t)?+t.to_amount:isSepCur(accCur(t.account_id))?(+t.amount||0):(+t.amount_base||0)}/* v175: a PKR entry that counts in AED gives its AED value */
function locVal(t){return cntCur(t)===alCur()?curVal(t):null}
/* v142: the other side, kept separate: AED entries while in Pakistan mode, PKR entries in the UAE */
function othCurs(items){return uniqCurs((items||[]).map(cntCur).filter(function(c){return c!==alCur()}))}
function othVal(t){return cntCur(t)===alCur()?null:curVal(t)}
function othPart(items){var s=0;items.forEach(function(t){if((t.kind==='income'&&!t.is_refund)||t.kind==='transfer'||t.is_adjustment)return;var v=othVal(t);if(v===null)return;s+=(t.kind==='income'?-1:1)*v});return r2(s)}
/* v142: budgets in Pakistan mode are their own PKR limits, kept with your settings (allowance map, key "_pkb": category id -> limit) */
function budList(){if(!locPk())return S.budgets;var mp=allowMap()._pkb||{};return Object.keys(mp).filter(function(k){return +mp[k]>0}).map(function(k){return {id:'pk:'+k,category_id:k,monthly_limit:+mp[k],_pk:true}})}
async function pkBudSave(cat,lim){var mp=Object.assign({},allowMap()),b=Object.assign({},mp._pkb||{});if(lim>0)b[cat]=r2(lim);else delete b[cat];mp._pkb=b;await saveSettings({allowance:mp})}
/* loans */
function lcur(l){return (l&&l.currency)||base()}
function isBaseLoan(l){return lcur(l)===base()}
/* v151: "Held for others" total in each currency, e.g. AED 500 · PKR 28,015 */
function heldTotText(){var h=amanaHeld(),out=[];if(h>0.004)out.push(money(h,base(),0));uniqCurs((S.loans||[]).filter(isAmana).map(lcur)).filter(isSepCur).forEach(function(c){var x=sepLoanTotals(c).held;if(x>0.004)out.push(money(x,c,0))});return out.join(' · ')||money(0,base(),0)}
function heldAny(){return amanaHeld()>0.004||(S.loans||[]).some(function(l){return isAmana(l)&&!isBaseLoan(l)&&loanLeft(l)>0.004})}
function sepLoanTotals(cur){var a=0,b=0,h=0;(S.loans||[]).forEach(function(l){if(lcur(l)!==cur)return;var r=loanLeft(l);if(isAmana(l))h+=r;else if(l.direction==='lent')a+=r;else b+=r});return {owed:r2(a),owe:r2(b),held:r2(h)}}
/* loan totals of each kept-separate currency, one line each */
function sepLoanLines(held){return sepCurs().map(function(c){var p=sepLoanTotals(c);return p.owed>0.004||p.owe>0.004||(held&&p.held>0.004)?'<p class="sm muted pk-ltot">In '+esc(c)+' (kept separate): owed to you <b>'+money(p.owed,c,0)+'</b> · you owe <b>'+money(p.owe,c,0)+'</b>'+(held&&p.held>0.004?' · held for others <b>'+money(p.held,c,0)+'</b>':'')+'</p>':''}).join('')}
function pkReady(){return S.pkOk!==false}
/* net worth: the Pakistan line */
function sepWorth(cur){var b=balances(),acc=0,n=0;activeAccounts().forEach(function(a){if(a.currency===cur){acc+=b[a.id]||0;n++}});var lt=sepLoanTotals(cur);
  return {n:n,accounts:r2(acc),owed:lt.owed,owe:lt.owe,held:lt.held,total:r2(acc-lt.held+lt.owed-lt.owe)}}
/* v138: rupees that are yours to spend: PKR accounts minus PKR amana (Home card in Pakistan mode, and the wallet) */
function pkCash(){var w=sepWorth('PKR');return {n:w.n,accounts:w.accounts,held:w.held,safe:r2(w.accounts-w.held)}}
function pkWalletLine(){return sepCurs().map(function(k){var c=sepWorth(k);if(!c.n)return '';return '<div class="pk-wl"><span>'+(k==='PKR'?'Pakistan':esc(k))+', kept separate</span><b>'+money(r2(c.accounts-c.held),k)+'</b></div>'+(c.held>0?'<span class="pk-wln">'+esc(money(c.accounts,k))+' in '+esc(k)+' accounts, minus '+esc(money(c.held,k))+' held for others.</span>':'<span class="pk-wln">In your '+esc(k)+' accounts. Not converted, not in the AED total.</span>')}).join('')}
/* v138 (option A): budgets stay in AED. PKR spending gets its own simple list on the Budgets screen, by category, in rupees */
function pkSpendBy(m,cur){var by={},ord=[],tot=0;liveTx().forEach(function(t){if(t.is_adjustment||t.kind==='transfer'||t.date>today()||cntCur(t)!==cur||txMonth(t)!==m)return;
    var v=+t.amount||0;if(t.kind==='income'){if(!t.is_refund)return;v=-v}else if(t.kind!=='expense')return;var tp=top(t.category_id),k=tp?tp.id:'none';
    if(!by[k]){by[k]={n:tp?tp.name:'No category',v:0,c:0};ord.push(k)}by[k].v=r2(by[k].v+v);by[k].c++;tot=r2(tot+v)});
  return {rows:ord.map(function(k){return by[k]}).filter(function(x){return x.v!==0}).sort(function(a,b){return b.v-a.v}),total:tot}}
function pkSpendCard(m){if(locPk())return '';return uniqCurs(sepAccs().map(function(a){return a.currency})).map(function(c){return sepSpendCard(m,c)}).join('')}
function sepSpendCard(m,cur){var d=pkSpendBy(m,cur);if(cur!=='PKR'&&!d.rows.length)return '';
  return '<div class="card stackf pk-spend"><h2>Spent in '+esc(cur)+' · '+esc(monthName(m))+'</h2><p class="sm muted">Spending that counts in '+esc(cur)+' only, so it is not in the AED budgets above.</p>'+
    (d.rows.length?'<div class="list">'+d.rows.map(function(x){return '<div class="row"><span class="r-main"><b>'+esc(x.n)+'</b><small class="muted">'+x.c+(x.c===1?' entry':' entries')+'</small></span><span class="amt">'+money(x.v,cur,0)+'</span></div>'}).join('')+'</div><div class="row pk-stot"><span class="r-main"><b>Total</b></span><span class="amt"><b>'+money(d.total,cur,0)+'</b></span></div>':'<p class="muted sm">Nothing spent in '+esc(cur)+' this month.</p>')+'</div>'}
function pkWorthLine(){return sepCurs().map(function(c){var w=sepWorth(c),bits=[];if(!w.n&&!w.owed&&!w.owe)return '';
  if(w.owed)bits.push('owed to you '+money(w.owed,c,0));if(w.owe)bits.push('you owe '+money(w.owe,c,0));if(w.held)bits.push('held for others '+money(w.held,c,0));
  return '<span class="pk-line"><span><small>In '+esc(c==='PKR'?'Pakistan':c)+'</small><b>'+money(w.total,c,0)+'</b></span><em>Not converted. '+(w.n?esc(w.n+(w.n===1?' account':' accounts')):'No account')+(bits.length?' · '+esc(bits.join(' · ')):'')+'</em></span>'}).join('')}
/* Settings: Where are you? */
function locCard(){if(!allowReady())return '';var pk=locPk();
  return '<div class="card stackf" id="loccard"><h2>Where are you?</h2><p class="sm muted">In Pakistan, your Monthly allowance and "Spent today" switch to PKR and count only PKR spending. Back in the UAE, they are in AED again, and spending from a PKR account counts in AED too, at the rate of your transfer. You can change it on each entry. Each currency keeps its own allowance.</p>'+
    '<div class="seg" role="group" aria-label="Where are you?"><button data-act="loc-set" data-v="ae" aria-pressed="'+!pk+'">UAE · AED</button><button data-act="loc-set" data-v="pk" aria-pressed="'+pk+'">Pakistan · PKR</button></div>'+'<button class="linkbtn" data-act="tags">Your trips ›</button>'+
    (!pkReady()?'<div class="note"><span><b>One update is waiting for PKR.</b> It keeps PKR entries out of your AED totals and lets loans and amana be in PKR. Tap Copy setup script, then in Supabase open SQL Editor, New query, paste and Run. Then tap I did it.</span></div><div class="actions"><button class="btn" data-act="pk-copy">Copy setup script</button><button class="btn" data-act="pk-retry">I did it</button></div>':'')+'</div>'}
async function locSet(v){var mp=Object.assign({},allowMap());if(v==='pk')mp._loc='pk';else delete mp._loc;
  try{await saveSettings({allowance:mp});render();if(!trLocAsk(v==='pk'))toast(v==='pk'?'Pakistan. Your allowance and spending are in PKR now.':'UAE. Your allowance and spending are in AED again.')}catch(e){toast(friendly(e))}}
/* Home: spent in PKR while set to UAE */
/* v175: paper rupees spent today that counted in AED. Cards are used from the UAE too, cash is not, so only cash asks */
function pkCashInBase(){return liveTx().reduce(function(s,t){var a=acc(t.account_id);return s+(t.kind==='expense'&&t.date===today()&&inBase(t)&&a.kind==='cash'&&a.currency==='PKR'?+t.amount:0)},0)}
function pkBanner(){if(locPk()||!pkAccs().length)return '';var s=r2(sepSpent('PKR',function(t){return t.date===today()})+pkCashInBase());if(!(s>0))return '';
  try{if(localStorage.getItem('aek-pkq')===today())return ''}catch(e){}
  return '<div class="note info"><span>You spent '+esc(money(s,'PKR',0))+' in PKR today. <b>Are you in Pakistan?</b></span><button class="btn primary" data-act="loc-set" data-v="pk">Switch to Pakistan</button><button class="btn" data-act="pk-quiet">Not now</button></div>'}
/* database step 23 */
var PK_SQL="-- AEKSION v137: PKR kept separate. Run once in the Supabase SQL Editor.\n-- 1) Loans and amana get a currency (AED for all your old ones).\n-- 2) Entries in PKR accounts are saved with rate 0, so they never count in AED totals.\nalter table public.loans add column if not exists currency text not null default 'AED';\ndo $$ declare c text; begin\n  for c in select conname from pg_constraint where conrelid = 'public.transactions'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%rate > %' loop\n    execute 'alter table public.transactions drop constraint ' || quote_ident(c);\n  end loop;\nend $$;\nalter table public.transactions drop constraint if exists transactions_rate_nonneg;\nalter table public.transactions add constraint transactions_rate_nonneg check (rate >= 0);\nnotify pgrst, 'reload schema';\n";
async function pkCheck(){if(S.offline||!sb||!S.session){return}try{var r=await sb.from('loans').select('currency').limit(1);S.pkOk=!r.error}catch(e){S.pkOk=false}}
async function pkRetry(){await pkCheck();if(S.pkOk){render();toast('Done. PKR is ready.')}else toast('Not ready yet. Check that the script ran without a red error.')}
Object.assign(BACT,{'loc-set':function(t){locSet(t.dataset.v)},'pk-copy':function(){capCopy(PK_SQL,'Copied. Now paste it in Supabase.')},'pk-retry':function(){pkRetry()},
  'pk-quiet':function(){try{localStorage.setItem('aek-pkq',today())}catch(e){}render()}});
/* the currency of the loan being added: the chosen account's, or the Currency box when it already happened */
function lFormCur(){var f=S.form||{};if(f.lmode==='old'){var c=$('#l-cur');return c?c.value:base()}var a=$('#l-acct');return a&&a.value?accCur(a.value):base()}
document.addEventListener('change',function(e){var id=e.target&&e.target.id;if((id==='l-acct'||id==='l-cur')&&S.form&&S.form.ldir){try{lHelp()}catch(x){}}});
