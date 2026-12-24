/* v137: Pakistan mode and PKR kept separate.
   - PKR accounts (UBL, NayaPay, SadaPay…) never count in AED totals: no exchange rate is used.
     Their entries are saved with rate 0, so their AED value is 0 everywhere (needs database step 23).
   - "Where are you?" in Settings: in Pakistan the Monthly allowance and "Spent today" work in PKR
     and count only PKR spending; in the UAE they are AED and count only AED spending.
   - Net worth stays in AED, with a separate line "In Pakistan: PKR X" (PKR accounts and PKR loans).
   - Loans and amana can be in PKR: the currency follows the account (database step 23 adds loans.currency).
   The mode is kept with your settings (inside the allowance map, key "_loc"), so all your devices agree. */
var SEP_CUR=['PKR'];
function isSepCur(c){return SEP_CUR.indexOf(c)>=0&&c!==base()}
function accCur(id){var a=acc(id);return a?a.currency:base()}
function sepAccs(){return activeAccounts().filter(function(a){return isSepCur(a.currency)})}
function locPk(){return allowMap()._loc==='pk'}
function alCur(){return locPk()?'PKR':base()}
function alKey(m){return locPk()?'PKR:'+m:m}
/* rate for a new entry in this account: 1 for AED, 0 for a kept-separate currency, otherwise the saved rate */
function txRate(id,typed){var c=accCur(id);if(c===base())return 1;if(isSepCur(c))return 0;return typed}
/* spending in a kept-separate currency (amounts in that currency) */
function sepSpent(cur,inM){var s=0;liveTx().forEach(function(t){if(t.is_adjustment||t.kind==='transfer'||t.date>today()||accCur(t.account_id)!==cur||!inM(t))return;
  if(t.kind==='expense')s+=+t.amount||0;else if(t.kind==='income'&&t.is_refund)s-=+t.amount||0});return r2(s)}
function alSpent(m){return locPk()?sepSpent('PKR',function(t){return txMonth(t)===m}):monthStats(m).spent}
function daySpentLoc(d){return locPk()?sepSpent('PKR',function(t){return t.date===d}):daySpent(d)}
/* loans */
function lcur(l){return (l&&l.currency)||base()}
function isBaseLoan(l){return lcur(l)===base()}
function sepLoanTotals(cur){var a=0,b=0,h=0;(S.loans||[]).forEach(function(l){if(lcur(l)!==cur)return;var r=loanLeft(l);if(isAmana(l))h+=r;else if(l.direction==='lent')a+=r;else b+=r});return {owed:r2(a),owe:r2(b),held:r2(h)}}
function pkReady(){return S.pkOk!==false}
/* net worth: the Pakistan line */
function sepWorth(cur){var b=balances(),acc=0,n=0;activeAccounts().forEach(function(a){if(a.currency===cur){acc+=b[a.id]||0;n++}});var lt=sepLoanTotals(cur);
  return {n:n,accounts:r2(acc),owed:lt.owed,owe:lt.owe,held:lt.held,total:r2(acc-lt.held+lt.owed-lt.owe)}}
function pkWorthLine(){var w=sepWorth('PKR');if(!w.n&&!w.owed&&!w.owe)return '';
  var bits=[];if(w.owed)bits.push('owed to you '+money(w.owed,'PKR',0));if(w.owe)bits.push('you owe '+money(w.owe,'PKR',0));if(w.held)bits.push('held for others '+money(w.held,'PKR',0));
  return '<span class="pk-line"><span><small>In Pakistan</small><b>'+money(w.total,'PKR',0)+'</b></span><em>Not converted. '+esc(w.n+(w.n===1?' account':' accounts'))+(bits.length?' · '+esc(bits.join(' · ')):'')+'</em></span>'}
/* Settings: Where are you? */
function locCard(){if(!allowReady())return '';var pk=locPk();
  return '<div class="card stackf" id="loccard"><h2>Where are you?</h2><p class="sm muted">In Pakistan, your Monthly allowance and "Spent today" switch to PKR and count only PKR spending. Back in the UAE, they are in AED again. Each currency keeps its own allowance.</p>'+
    '<div class="seg" role="group" aria-label="Where are you?"><button data-act="loc-set" data-v="ae" aria-pressed="'+!pk+'">UAE · AED</button><button data-act="loc-set" data-v="pk" aria-pressed="'+pk+'">Pakistan · PKR</button></div>'+
    (!pkReady()?'<div class="note"><span><b>One update is waiting for PKR.</b> It keeps PKR entries out of your AED totals and lets loans and amana be in PKR. Tap Copy setup script, then in Supabase open SQL Editor, New query, paste and Run. Then tap I did it.</span></div><div class="actions"><button class="btn" data-act="pk-copy">Copy setup script</button><button class="btn" data-act="pk-retry">I did it</button></div>':'')+'</div>'}
async function locSet(v){var mp=Object.assign({},allowMap());if(v==='pk')mp._loc='pk';else delete mp._loc;
  try{await saveSettings({allowance:mp});render();toast(v==='pk'?'Pakistan. Your allowance and spending are in PKR now.':'UAE. Your allowance and spending are in AED again.')}catch(e){toast(friendly(e))}}
/* Home: spent in PKR while set to UAE */
function pkBanner(){if(locPk()||!sepAccs().length)return '';var s=sepSpent('PKR',function(t){return t.date===today()});if(!(s>0))return '';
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
