/* v99: savings rate card on Home, edit history, monthly bank match, Find a feature. */
/* ---- savings rate: (income - spending) / income for a month. Uses the same month rules as Activity (salary "for next month" counts there). ---- */
function svRate(m){var ms=monthStats(m);return ms.income>0?{m:m,rate:ms.net/ms.income*100,inc:ms.income,net:ms.net}:{m:m,rate:null,inc:0,net:ms.net}}
function svFmt(v){return v==null?'—':(v<0?'−':'')+Math.abs(Math.round(v))+'%'}
function savingsCard(){var now=today().slice(0,7),ms=[];for(var i=5;i>=0;i--)ms.push(svRate(shiftMonth(now,-i)));
  if(!ms.some(function(x){return x.rate!=null}))return '';
  var cur=ms[5],last=ms[4],past=ms.slice(0,5).filter(function(x){return x.rate!=null}),avg=past.length?past.reduce(function(s,x){return s+x.rate},0)/past.length:null;
  var mx=Math.max(20,Math.max.apply(null,ms.map(function(x){return Math.abs(x.rate||0)})));mx=Math.min(mx,100);
  var bars=ms.map(function(x,i){var v=x.rate,h=v==null?0:Math.min(100,Math.abs(v)/mx*100);return '<span class="sv-col'+(i===5?' cur':'')+(v==null?' none':'')+'"><span class="sv-bar"><i class="'+(v!=null&&v<0?'neg':'')+'" style="height:'+(v==null?0:Math.max(3,h)).toFixed(0)+'%"></i></span><small>'+esc(monthName(x.m).slice(0,3))+'</small><b>'+svFmt(v)+'</b></span>'}).join('');
  var head=cur.rate==null?'<b class="sv-big">—</b><span class="sv-sub">No income recorded for '+esc(monthName(now))+' yet</span>':'<b class="sv-big'+(cur.rate<0?' neg':'')+'">'+svFmt(cur.rate)+'</b><span class="sv-sub">of your income kept in '+esc(monthName(now))+' so far</span>';
  return '<div class="card sv-card" id="svcard"><h2>Savings rate</h2><div class="sv-top">'+head+'</div>'+
   '<div class="sv-cmp"><span>Last month <b>'+svFmt(last.rate)+'</b></span><span>5-month average <b>'+svFmt(avg)+'</b></span></div>'+
   '<div class="sv-bars" role="img" aria-label="Savings rate for the last 6 months">'+bars+'</div>'+
   '<p class="sm muted">Income minus spending, divided by income. Loans, amana and moves between funds are left out.</p></div>'}

/* ---- shared setup step (one script for edit history and bank match) ---- */
var V99_SQL="-- AEKSION v99: edit history and monthly bank match (run once in Supabase SQL Editor; safe to run again)\n-- 1) Edit history: the database itself records every change and delete, so nothing can be lost silently.\ncreate table if not exists public.entry_history (\n  id bigint generated always as identity primary key,\n  user_id uuid not null references auth.users(id) on delete cascade,\n  tbl text not null,\n  row_id text not null,\n  action text not null,\n  old_row jsonb,\n  new_row jsonb,\n  changed_at timestamptz not null default now()\n);\ncreate index if not exists entry_history_row on public.entry_history (user_id, row_id);\ncreate index if not exists entry_history_time on public.entry_history (user_id, changed_at desc);\nalter table public.entry_history enable row level security;\ndrop policy if exists \"own history\" on public.entry_history;\ncreate policy \"own history\" on public.entry_history for select to authenticated using (user_id = auth.uid());\nrevoke all on public.entry_history from anon, authenticated;\ngrant select on public.entry_history to authenticated;\n\ncreate or replace function public.aek_log_change() returns trigger\nlanguage plpgsql security definer set search_path = public as $$\ndeclare o jsonb; n jsonb; act text;\nbegin\n  o := to_jsonb(old);\n  if tg_op = 'DELETE' then\n    insert into public.entry_history (user_id, tbl, row_id, action, old_row)\n    values ((o->>'user_id')::uuid, tg_table_name, o->>'id', 'delete', o);\n    return old;\n  end if;\n  n := to_jsonb(new);\n  if n = o then return new; end if;\n  act := case\n    when (o->>'deleted_at') is null and (n->>'deleted_at') is not null then 'deleted'\n    when (o->>'deleted_at') is not null and (n->>'deleted_at') is null then 'restored'\n    else 'edit' end;\n  insert into public.entry_history (user_id, tbl, row_id, action, old_row, new_row)\n  values ((n->>'user_id')::uuid, tg_table_name, n->>'id', act, o, n);\n  return new;\nend $$;\nrevoke all on function public.aek_log_change() from public, anon, authenticated;\n\ndo $$\ndeclare t text;\nbegin\n  foreach t in array array['transactions','loans','loan_payments','loan_extras','fund_moves','funds','accounts','investments','investment_purchases']\n  loop\n    if to_regclass('public.' || t) is not null then\n      execute format('drop trigger if exists aek_history on public.%I', t);\n      execute format('create trigger aek_history after update or delete on public.%I for each row execute function public.aek_log_change()', t);\n    end if;\n  end loop;\nend $$;\n\n-- 2) Monthly bank match: what the bank showed at the end of a month, per account.\ncreate table if not exists public.bank_matches (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  account_id uuid not null references public.accounts(id) on delete cascade,\n  month date not null,\n  bank_balance numeric(16,2) not null,\n  app_balance numeric(16,2) not null,\n  matched_at timestamptz not null default now(),\n  unique (user_id, account_id, month)\n);\nalter table public.bank_matches enable row level security;\ndrop policy if exists \"owner only\" on public.bank_matches;\ncreate policy \"owner only\" on public.bank_matches for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\nrevoke all on public.bank_matches from anon;\ngrant select, insert, update, delete on public.bank_matches to authenticated;\nnotify pgrst, 'reload schema';\n";
async function v99Load(){if(S.offline||!sb||!S.session)return;
  try{var m=await sb.from('bank_matches').select('*');if(m.error){S.matchOk=false;S.matches=[]}else{S.matchOk=true;S.matches=m.data||[]}}catch(e){S.matchOk=false;S.matches=[]}
  try{var h=await sb.from('entry_history').select('id').limit(1);S.histOk=!h.error}catch(e){S.histOk=false}}
function v99Setup(){showSheet('<h2>One small step</h2><p class="sm muted">Edit history and the monthly bank match need one change in your database. It takes about a minute and is safe to run again.</p><ol class="sm" style="padding-left:18px;line-height:1.6"><li>Tap <b>Copy setup script</b>.</li><li>In Supabase open <b>SQL Editor</b>, then <b>New query</b>, paste it and tap <b>Run</b>.</li><li>Come back here and tap <b>I did it</b>.</li></ol><div class="err" id="v9-err" role="alert"></div><div class="actions"><button class="btn primary" data-act="v99-copy">Copy setup script</button><button class="btn" data-act="v99-retry">I did it</button><button class="btn" data-act="close">Close</button></div>')}
async function v99Retry(){await v99Load();if(S.matchOk&&S.histOk){closeSheet();render();toast('Done. Edit history and bank match are on.')}else{var e=$('#v9-err');if(e)e.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}}

/* ---- edit history ---- */
var HX_F=[['kind','Type'],['amount','Amount'],['to_amount','Amount received'],['date','Date'],['account_id','Account'],['to_account_id','To account'],['category_id','Category'],['description','Description'],['notes','Notes'],['tag','Tag'],['for_month','For month'],['budget_only','Record only'],['rate','Rate'],['person','Person'],['due_date','Due date'],['name','Name'],['target_amount','Target'],['target_date','Target date'],['opening_balance','Opening balance'],['units','Units'],['price','Price'],['fees','Fees'],['value','Value'],['quantity','Quantity'],['archived','Archived']];
var HX_T={transactions:'Entry',loans:'Loan',loan_payments:'Loan payment',loan_extras:'Extra charge',fund_moves:'Fund move',funds:'Fund',accounts:'Account',investments:'Investment',investment_purchases:'Purchase'};
function hxVal(k,v){if(v==null||v==='')return 'empty';if(k==='account_id'||k==='to_account_id'){var a=acc(v);return a?a.name:'another account'}if(k==='category_id')return catLabel(v)||'no category';
  if(k==='date'||k==='due_date'||k==='target_date')return fmtDay(String(v).slice(0,10));if(k==='for_month')return monthName(v);if(v===true)return 'yes';if(v===false)return 'no';
  if(/amount|balance|price|fees|value/.test(k)&&isFinite(+v))return plain(+v,2);return String(v).slice(0,60)}
function hxDiff(o,n){var out=[];HX_F.forEach(function(f){var k=f[0];if(!o||!n||!(k in o||k in n))return;var a=o[k],b=n[k],ce=k==='to_amount'&&n.kind!=='transfer';if(k==='rate'&&n.kind!=='transfer'&&(o.to_amount!=null||n.to_amount!=null))return;/* v175: the AED value says it */if(String(a==null?'':a)===String(b==null?'':b))return;if(k==='description'&&/^Payment from /.test(a||'')&&/^Paid on my behalf/.test(b||''))return;
    if(/amount|balance|price|fees|value|rate|units|quantity/.test(k)&&+a===+b)return;out.push('<b>'+(ce?'Counts in '+base()+' as':f[1])+'</b>: '+esc(ce&&a==null?'no':hxVal(k,a))+' → '+esc(ce&&b==null?'no':hxVal(k,b)))});return out}
function hxWhen(ts){var d=new Date(ts);return fmtDay(d.toLocaleDateString('en-CA'))+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function hxLine(h){var w='<small class="muted">'+esc(hxWhen(h.changed_at))+'</small>';
  if(h.action==='deleted')return w+'<div>Deleted (moved to Recently deleted)</div>';if(h.action==='restored')return w+'<div>Restored</div>';if(h.action==='delete')return w+'<div>Deleted for good</div>';
  var d=hxDiff(h.old_row,h.new_row);return w+'<div>'+(d.length?d.join('<br>'):'Saved with no visible change')+'</div>'}
async function openTxHist(id){var t=S.tx.find(function(x){return x.id===id});showSheet('<h2>History</h2><p class="sm muted">Loading…</p>');
  try{var r=await sb.from('entry_history').select('*').eq('row_id',id).order('changed_at',{ascending:false}).limit(100);if(r.error)throw r.error;var l=r.data||[];
    showSheet('<h2>History</h2><p class="sm muted">'+esc(t?(t.description||catLabel(t.category_id)||'Entry'):'Entry')+'. Every change is saved by the database and cannot be edited.</p><div class="list hx">'+l.map(function(h){return '<div class="row hx-row"><span class="r-main">'+hxLine(h)+'</span></div>'}).join('')+
     (t?'<div class="row hx-row"><span class="r-main"><small class="muted">'+esc(hxWhen(t.created_at))+'</small><div>Created</div></span></div>':'')+'</div>'+(l.length?'':'<p class="sm muted">No changes since it was created.</p>')+
     '<div class="actions">'+(t&&!t.deleted_at?'<button class="btn" data-act="hx-back" data-id="'+esc(id)+'">Back to entry</button>':'')+'<button class="btn" data-act="close">Close</button></div>')}
  catch(e){showSheet('<h2>History</h2><p class="err">'+esc(friendly(e))+'</p><button class="btn" data-act="close">Close</button>')}}
function hxName(h){var r=h.new_row||h.old_row||{};if(h.tbl==='transactions')return r.description||catLabel(r.category_id)||'Entry';return r.name||r.person||r.description||''}
async function openHistAll(){if(!S.histOk){v99Setup();return}showSheet('<h2>Change history</h2><p class="sm muted">Loading…</p>');
  try{var r=await sb.from('entry_history').select('*').order('changed_at',{ascending:false}).limit(100);if(r.error)throw r.error;var l=r.data||[];
    showSheet('<h2>Change history</h2><p class="sm muted">The last 100 edits and deletes, newest first. Recorded by the database, so they cannot be changed. Tap an entry to open it.</p>'+(l.length?'<div class="list hx">'+l.map(function(h){var live=h.tbl==='transactions'&&S.tx.some(function(x){return x.id===h.row_id&&!x.deleted_at});
      return '<'+(live?'button data-act="hx-open" data-id="'+esc(h.row_id)+'"':'div')+' class="row hx-row"><span class="r-main"><b>'+esc(HX_T[h.tbl]||h.tbl)+(hxName(h)?': '+esc(String(hxName(h)).slice(0,50)):'')+'</b>'+hxLine(h)+'</span></'+(live?'button':'div')+'>'}).join('')+'</div>':'<p class="muted">No changes yet. From now on, every edit and delete shows here.</p>')+'<button class="btn" data-act="close">Close</button>')}
  catch(e){showSheet('<h2>Change history</h2><p class="err">'+esc(friendly(e))+'</p><button class="btn" data-act="close">Close</button>')}}

/* ---- monthly bank match ---- */
function bmLastDay(m){var d=new Date(+m.slice(0,4),+m.slice(5,7),0);return d.toLocaleDateString('en-CA')}
function bmDefault(){var now=today().slice(0,7);return shiftMonth(now,-1)}
function bmAccs(m){var end=bmLastDay(m);return S.accounts.filter(function(a){return (a.kind!=='cash'||S.matches.some(function(x){return x.account_id===a.id&&x.month.slice(0,7)===m}))/* v144: cash has no bank statement */&&(!a.archived||S.matches.some(function(x){return x.account_id===a.id&&x.month.slice(0,7)===m}))&&String(a.created_at||'').slice(0,10)<=end})}
/* v135: months you chose to skip (e.g. before your accounts were fully set up). Kept with your settings, inside the allowance map
   under the key "_bm_skip" (a list of months), so it syncs between devices without a database step. */
function bmSkips(){var a=allowMap()._bm_skip;return Array.isArray(a)?a:[]}
async function bmSkip(m,on){var mp=Object.assign({},allowMap()),l=bmSkips().filter(function(x){return x!==m});if(on)l.push(m);mp._bm_skip=l.sort();
  try{await saveSettings({allowance:mp});render();toast(on?monthName(m)+' skipped.':monthName(m)+' is back to match.')}catch(e){toast(friendly(e))}}
function bmRow(aid,m){return (S.matches||[]).find(function(x){return x.account_id===aid&&x.month.slice(0,7)===m})}
function bmStatus(m){var b=balancesAt(bmLastDay(m)),as=bmAccs(m);if(!as.length)return {state:'none',n:0};var done=0,changed=0;
  var diff=0;as.forEach(function(a){var r=bmRow(a.id,m);if(!r)return;var k=bmRowState(r,b[a.id]||0);if(k==='ok')done++;else if(k==='changed')changed++;else diff++});
  return {state:done===as.length?'matched':bmSkips().indexOf(m)>=0?'skipped':changed?'changed':diff?'diff':done?'part':'open',n:as.length,done:done,changed:changed,diff:diff}}
function bmRowState(r,app){if(r2(+r.bank_balance)===r2(app))return 'ok';if(r2(+r.bank_balance)===r2(+r.app_balance))return 'changed';return 'diff'}
function bmLabel(st){return st.state==='matched'?'Matched ✓':st.state==='skipped'?'Skipped':st.state==='changed'?'Changed after matching':st.state==='diff'?'Difference to check':st.state==='part'?st.done+' of '+st.n+' accounts matched':st.n===0?'Nothing to match':'Not matched yet'}
function bmCard(){if(S.offline)return '';var m=bmDefault();
  if(!S.matchOk)return '<div class="card stackf" id="bmcard"><h2>Monthly bank match</h2><p class="sm muted">Once a month, type what each bank showed on the last day. AEKSION checks it against your entries and marks the month as matched.</p><div class="actions"><button class="btn" data-act="v99-setup">Set up</button></div></div>';
  var st=bmStatus(m);return '<div class="card stackf" id="bmcard"><h2>Monthly bank match</h2><p class="sm"><b>'+esc(monthName(m))+'</b>: <span class="'+(st.state==='matched'?'pos':st.state==='changed'||st.state==='diff'?'neg':'')+'">'+esc(bmLabel(st))+'</span></p><p class="sm muted">Type what each bank showed on the last day of the month. If an old entry changes later, the month shows "Changed after matching".</p><div class="actions"><button class="btn" data-act="mt-open" data-m="'+m+'">'+(st.state==='matched'?'View':'Match '+esc(monthName(m)))+'</button>'+
    (st.state==='matched'||!allowReady()?'':st.state==='skipped'?'<button class="btn" data-act="mt-unskip" data-m="'+m+'">Undo skip</button>':'<button class="btn" data-act="mt-skip" data-m="'+m+'">Skip this month</button>')+'</div></div>'}
function openBm(m){if(!S.matchOk){v99Setup();return}S.bmMonth=m=m||S.bmMonth||bmDefault();var end=bmLastDay(m),b=balancesAt(end),as=bmAccs(m),st=bmStatus(m),nxt=shiftMonth(m,1);
  var h='<h2>Bank match</h2><div class="mnav mt-nav"><button class="icon-btn" data-act="mt-open" data-m="'+shiftMonth(m,-1)+'" aria-label="Previous month">‹</button><b>'+esc(fmtMonth(m))+'</b><button class="icon-btn" data-act="mt-open" data-m="'+nxt+'" aria-label="Next month"'+(nxt>=today().slice(0,7)?' disabled':'')+'>›</button></div>'+
   '<p class="sm muted">For each account, type the balance your bank app showed at the end of <b>'+esc(fmtDay(end))+'</b>.'+(S.accounts.some(function(a){return a.kind==='cash'&&!a.archived})?' Cash accounts are not here, because there is no bank statement for cash: count your cash and use Check balance on the account instead.':'')+'</p><p class="sm" id="mt-st"><b>'+esc(bmLabel(st))+'</b></p>';
  if(!as.length)h+='<p class="muted">No accounts existed in this month.</p>';
  h+=as.map(function(a){var r=bmRow(a.id,m),app=r2(b[a.id]||0),v=r?String(+r.bank_balance):'';var rs=r?bmRowState(r,app):'',ok=rs==='ok';
    return '<div class="card mt-acc" style="box-shadow:none;padding:12px"><div class="b-top" style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(a.name)+'</b><span class="pill '+(ok?'ok':r?'bad':'')+'">'+(ok?'Matched ✓':rs==='changed'?'Changed after matching':r?'Difference':'Open')+'</span></div>'+
     '<p class="sm muted" style="margin:4px 0">In AEKSION on that day: <b class="num">'+money(app,a.currency)+'</b></p><div class="field"><label for="mt-v-'+esc(a.id)+'">Bank showed ('+esc(a.currency)+')</label><input type="text" id="mt-v-'+esc(a.id)+'" inputmode="decimal" data-mt="'+esc(a.id)+'" value="'+esc(v)+'" autocomplete="off"></div><div class="sm" id="mt-d-'+esc(a.id)+'">'+bmDiffText(a.id,m,v)+'</div>'+
     '<div class="actions"><button class="btn primary" data-act="mt-save" data-id="'+esc(a.id)+'">Save</button><button class="btn" data-act="mt-fix" data-id="'+esc(a.id)+'" id="mt-f-'+esc(a.id)+'"'+(bmDiff(a.id,m,v)?'':' hidden')+'>Record difference</button></div>'+(r?'<p class="sm muted" style="margin:0">Saved '+esc(hxWhen(r.matched_at))+'</p>':'')+'</div>'}).join('');
  h+='<div class="err" id="mt-err" role="alert"></div><button class="btn" data-act="close">Done</button>';showSheet(h)}
function bmDiff(aid,m,v){var x=num(v);if(String(v).trim()===''||!isFinite(x))return 0;return r2(x-(balancesAt(bmLastDay(m))[aid]||0))}
function bmDiffText(aid,m,v){if(String(v).trim()===''||!isFinite(num(v)))return '';var d=bmDiff(aid,m,v),a=acc(aid);if(d===0)return '<span class="pos">It matches.</span>';
  return 'Difference: <b class="'+(d>0?'pos':'neg')+'">'+(d>0?'+':'−')+money(Math.abs(d),a?a.currency:base())+'</b>. Find the missing entry, or tap Record difference to add a balance adjustment on '+esc(fmtDay(bmLastDay(m)))+'.'}
async function bmSave(aid,quiet){var m=S.bmMonth,inp=document.getElementById('mt-v-'+aid),v=inp?inp.value:'',x=num(v),err=$('#mt-err');if(String(v).trim()===''||!isFinite(x)){if(err)err.textContent='Type the balance the bank showed.';return false}
  var app=r2(balancesAt(bmLastDay(m))[aid]||0),row={account_id:aid,month:m+'-01',bank_balance:r2(x),app_balance:app,matched_at:new Date().toISOString()};
  try{var r=await sb.from('bank_matches').upsert(row,{onConflict:'user_id,account_id,month'}).select();if(r.error)throw r.error;var saved=(r.data&&r.data[0])||row;
    S.matches=(S.matches||[]).filter(function(y){return !(y.account_id===aid&&y.month.slice(0,7)===m)}).concat([saved]);if(!quiet){openBm(m);render();toast(r2(x)===app?'Matched':'Saved. There is a difference to check.')}return true}
  catch(e){if(err)err.textContent=friendly(e);return false}}
async function bmFix(aid){var m=S.bmMonth,inp=document.getElementById('mt-v-'+aid),d=bmDiff(aid,m,inp?inp.value:''),a=acc(aid);if(!d||!a)return;
  try{var row=await insertRows('transactions',[{kind:d>0?'income':'expense',account_id:aid,amount:Math.abs(d),rate:txRate(a.id,rateFor(a.currency)||1),date:bmLastDay(m),description:'Balance adjustment',notes:'Bank match '+fmtMonth(m),is_adjustment:true}]);
    S.tx=S.tx.concat(row);await bmSave(aid,true);openBm(m);render();toast('Difference recorded. '+monthName(m)+' matches now.')}catch(e){var er=$('#mt-err');if(er)er.textContent=friendly(e)}}
/* warn before changing an entry that a saved bank match already counted */
function bmHit(pairs){if(!S.matchOk||!(S.matches||[]).length)return null;var hit=null;pairs.forEach(function(p){if(hit||!p[0]||!p[1])return;(S.matches||[]).forEach(function(x){if(!hit&&x.account_id===p[1]&&bmLastDay(x.month.slice(0,7))>=p[0])hit=x})});return hit}
function bmTxPairs(t){if(!t||t.budget_only)return [];return [[t.date,t.account_id],[t.date,t.to_account_id]]}
function bmFormHit(){var f=S.form;if(!f)return null;var old=f.id?S.tx.find(function(x){return x.id===f.id}):null;return bmHit(bmTxPairs(old).concat(f.budgetOnly?[]:[[f.date,f.account_id],[f.date,f.kind==='transfer'?f.to_account_id:null]]))}

/* ---- Find a feature ---- */
/* v162: 'card' scrolls to that Settings card. Buttons and cards on the Settings page that are missing here are found anyway (ffAuto) */
var FF=[
 ['Wallet: card library','wallet cards card designs library picture photo of my card add','Settings → Wallet',['wl-lib']],
 ['Wallet on Home','wallet cards accounts balances home gold','Home → the gold wallet',['go','home']],
 ['Where are you? (UAE or Pakistan)','pakistan mode uae location travel pkr aed switch country where are you','Settings → Where are you?',['card','Where are you?']],
 ['Bank emails','bank email emails mail gmail capture','Settings → Captured payments',['ml-setup']],
 ['Turn capture on or off','capture pause off on stop apple pay','Settings → Captured payments',['card','Captured payments']],
 ['Accounts','accounts add new bank account cash currency','Wealth → Accounts',['wtab','accounts']],
 ['Account colours and icons','account colour color icon look picture logo bar design','Wealth → Accounts → tap an account → Change colour or icon',['wtab','accounts']],
 ['Balances on a date','balances on a date past old day net worth on a date','Wealth → Accounts',['bal-on']],
 ['Update investment prices','update prices price investment units worth usd pkr','Wealth → Investments',['prices-all']],
 ['Other assets and debts','assets debts car house property liabilities','Wealth → Net worth',['wtab','networth']],
 ['Next 30 days','forecast next 30 days upcoming coming cash flow','Home → Next 30 days',['go','home']],
 ['Your photo and name','profile photo picture name signature','Settings → your name at the top',['profile']],
 ['Count PKR spending in AED','count pkr in aed rate exchange transfer rupees allowance subscription ubl sadapay nayapay counts in','The + form, with a PKR account',['add']],
 ['Transfer fee','fee fees charge transfer bank cost ibft','The + form, Transfer',['add']],
 ['Currencies','currency currencies usd pkr sar exchange rate foreign','Wealth → Accounts → Add account',['wtab','accounts']],
 ['Sign out','sign out log out logout account email','Settings → Account',['card','Account']],
 ['Check balance','balance match bank reconcile account wrong','Wealth → Accounts → tap an account',['wtab','accounts']],
 ['Monthly bank match','bank match reconcile month statement balance','Settings → Monthly bank match',['mt-open']],
 ['Change history','edit history changes log audit who changed','Settings → Your data',['hist-all']],
 ['Recently deleted','deleted restore undo trash bin','Settings → Your data',['deleted']],
 ['Can I afford something?','afford buy purchase can i','Home, under Cash in hand',['afford']],
 ['This month\'s statement','statement month pdf share report','Home → Spending and income',['sm-open']],
 ['Guest mode','guest hide numbers amounts money eye privacy show design friend','The eye at the top of every screen',['go','home']],
 ['Reports and History','reports history year past months charts','Home → bars button at the top',['go','reports']],
 ['Share a tag as PDF','tag pdf share send record home house groceries list print father mother','Activity → # Tags → a tag → Share as PDF',['tags']],
 ['Tags','tags tag label ticket tickets','Activity → # Tags',['tags']],
 ['Trips','trip trips boarding pass travel ticket pakistan budget','Activity → # Tags → New trip',['tags']],
 ['Worth in AED on a ticket','dirham value rupees rate inflation ticket trip tag worth','Activity → # Tags → a ticket in another currency',['tags']],
 ['Search every month','search find old entry last time when paid every month','Activity → Search',['go','activity']],
 ['Categories','categories category add rename hide essential','Settings → Your data',['cats']],
 ['Back up now','backup save export file password','Settings → Backup',['export-json']],
 ['Restore from backup','restore backup import file','Settings → Your data',['restore-backup']],
 ['Export transactions','export csv excel download','Settings → Your data',['export-csv']],
 ['Google Sheet copy','google sheet spreadsheet copy','Settings → Your data',['gsheet']],
 ['Budget app (copy loans)','budget app copy loans friend connect financial independence share','Settings → Your data',['bl-open']],
 ['Zakat date and moon widget','zakat date islamic hijri ramadan moon widget crescent','Zakat numbers, at the top',['zakat']],
 ['Vault door','vault door open opening animation pin lock off slow','Settings → Lock',['card','Lock']],
 ['Split a bill','split bill share friends equal divide calculate calculator restaurant karak items menu delivery','+ → Split with someone, or To review → Split',['add']],
 ['Key box','key box bills tags unpaid paid this month','Plan → Bills',['goplan','bills']],
 ['Zakat numbers','zakat nisab','Settings → Your data',['zakat']],
 ['Paste from bank statement','paste statement bank lines import','Settings → Bring in entries',['statement']],
 ['Payments to review','apple pay captured review shortcut','Settings → Captured payments',['cap-open']],
 ['Shortcut and import','shortcut iphone setup code capture wallet','Settings → Captured payments',['cap-setup']],
 ['Cash card','cash card pay notes rupees dirhams back tap triple scriptable lock screen','Settings → Captured payments → Cash card',['cc-open']],
 ['Allowance widget','widget allowance gold glass orb iphone home screen scriptable today view','Settings → Allowance widget',['wg-open']],
 ['Read bank texts with AI','gemini ai key bank texts unclear pkr','Settings → Captured payments → Read with AI',['ai-set']],
 ['Import payments file','payments.txt import file shortcut','Settings → Captured payments → Shortcut and import',['cap-setup']],
 ['Reminders','reminders notifications push alerts bills','Settings → Reminders',['reminders']],
 ['PIN lock','pin lock code','Settings → Lock',['pin-set']],
 ['Secret word','secret word forgot password reset','Settings → Secret word',['sw-open']],
 ['Look, text size and fils','look navy white dark light text size fils dirham display','Settings → Display',['card','Display']],
 ['Health check','health check problems tables','Settings → App',['health']],
 ['Check for updates','update version new','Settings → top (Version · Check)',['check-update']],
 ['Funds','funds savings goals set aside move between funds','Plan → Funds',['goplan','funds']],
 ['Emergency fund months','emergency fund months essential','Plan → Funds (a fund of type Emergency fund)',['goplan','funds']],
 ['Budgets','budget budgets limit category','Plan → Budgets',['goplan','budgets']],
 ['Bills and salary','bills recurring subscriptions salary repeating','Plan → Bills',['goplan','bills']],
 ['Salary split','salary split percent allocate','Plan → Split',['goplan','split']],
 ['Year books','year book yearly whole year csv download categories months cover','Reports → History',['go','history']],
 ['Your months','shelf months year glass glasses allowance over left history','Reports → History',['go','history']],
 ['Monthly allowance','allowance monthly limit new month','Home, top card',['go','home']],
 ['Savings rate','savings rate kept percent','Home → Savings rate',['go','home']],
 ['Net worth','net worth assets debts','Wealth → Net worth',['wtab','networth']],
 ['Investments','investments stocks funds buy more dividends','Wealth → Investments',['wtab','investments']],
 ['Safe for amana','safe wheel cash inside amana spin open','Wealth → Loans → a person whose money you hold',['wtab','loans']],
 ['Scale','scale balance coins friend owes you owe','Wealth → Loans → a person',['wtab','loans']],
 ['Gold bars','gold silver bars glass fund savings','Plan → Funds',['goplan','funds']],
 ['Loans and people','loans lent borrowed owed friend person statement pdf','Wealth → Loans',['wtab','loans']],
 ['Bad loans','bad loan not coming back never paid did not pay write off expense record finished','Wealth → Loans → a loan → Not coming back',['wtab','loans']],
 ['Amana (held for others)','amana held for others trust safekeeping','Wealth → Loans',['wtab','loans']],
 ['He paid on my behalf','paid on my behalf friend paid for me','Wealth → Loans → a person',['wtab','loans']],
 ['Add an entry','add new expense income transfer entry','The + button',['add']]];
function ffHtml(){return '<div class="field ff"><label for="ff-q">Find a feature</label><input type="search" id="ff-q" placeholder="e.g. balance, backup, tags" autocomplete="off" aria-label="Find a feature"></div><div id="ff-res" class="list"></div>'}
/* what is on the Settings page but not in the list */
function ffAuto(){var out=[],acts={},more={},cards={};FF.forEach(function(f){acts[f[3][0]]=1;if(f[3][0]==='card')acts['card:'+f[3][1]]=1});
  document.querySelectorAll('#app .card').forEach(function(c){var h=c.querySelector('h2'),t=h?h.textContent.trim():'';if(!t)return;cards[t]=1;var known=false,help=[].map.call(c.querySelectorAll('p'),function(p){return p.textContent}).join(' ');
    [].forEach.call(c.querySelectorAll('.btn[data-act]'),function(b){if(b.closest('.seg'))return;var n=b.cloneNode(true);n.querySelectorAll('.gv-ri,.gv-rc').forEach(function(x){x.remove()});
      if(acts[b.dataset.act]){known=true;more[b.dataset.act]=(more[b.dataset.act]||'')+' '+n.textContent.trim()+' '+t;return}acts[b.dataset.act]=1;out.push([n.textContent.trim(),t,'Settings → '+t,['card',t]])});
    if(!acts['card:'+t]&&!known){acts['card:'+t]=1;out.push([t,help,'Settings → '+t,['card',t]])}});
  /* the words on the button itself also find it; a card that is not on the page is left out */
  return FF.filter(function(f){return f[3][0]!=='card'||cards[f[3][1]]}).map(function(f){return more[f[3][0]]?[f[0],f[1]+more[f[3][0]],f[2],f[3]]:f}).concat(out)}
var ffNow=[];
function ffSearch(q){var box=$('#ff-res');if(!box)return;q=String(q||'').trim().toLowerCase();if(!q){box.innerHTML='';return}var w=q.split(/\s+/);
  ffNow=ffAuto();
  /* every word must match; a word in the name counts most, then the start of a search word */
  var l=ffNow.map(function(f,i){var nm=f[0].toLowerCase(),kw=f[1].toLowerCase(),ok=true,sc=0;w.forEach(function(x){var a=nm.indexOf(x),b=(' '+kw).indexOf(' '+x);if(a<0&&kw.indexOf(x)<0){ok=false;return}sc+=a===0?6:(' '+nm).indexOf(' '+x)>=0?5:a>0?4:b>=0?2:1});return {i:i,sc:ok?sc:0}}).filter(function(x){return x.sc>0}).sort(function(a,b){return b.sc-a.sc||a.i-b.i}).slice(0,6);
  box.innerHTML=l.length?l.map(function(x){var f=ffNow[x.i];return '<button class="row ff-row" data-act="ff-go" data-i="'+x.i+'"><span class="r-main"><b>'+esc(f[0])+'</b><small>'+esc(f[2])+'</small></span><span aria-hidden="true">›</span></button>'}).join(''):'<p class="sm muted">Nothing found. Try another word.</p>'}
function ffGo(i){var f=ffNow[+i];if(!f)return;var a=f[3],k=a[0];closeSheet();
  if(k==='card'){if(S.view!=='settings')go('settings');var hs=[].filter.call(document.querySelectorAll('#app .card h2'),function(h){return h.textContent.trim()===a[1]}),cd=hs[0]&&hs[0].closest('.card');if(document.activeElement)document.activeElement.blur();if(cd){window.scrollTo(0,Math.max(0,cd.getBoundingClientRect().top+window.scrollY-90));cd.classList.add('ff-hit');setTimeout(function(){cd.classList.remove('ff-hit')},1800)}return}
  if(k==='go'){go(a[1]);return}if(k==='sm-open'){var e=document.createElement('button');e.dataset.act='sm-open';e.dataset.m=today().slice(0,7);ACT['sm-open'](e);return}
  if(k==='mt-open'){go('settings');openBm(bmDefault());return}
  var el=document.createElement('button');el.dataset.act=k;if(a[1])el.dataset.v=a[1];if(k==='cap-import2'||k==='export-json'||k==='health'||k==='check-update'||k==='reminders')go('settings');if(ACT[k])ACT[k](el)}
document.addEventListener('input',function(e){var t=e.target;if(!t)return;if(t.id==='ff-q')ffSearch(t.value);
  if(t.dataset&&t.dataset.mt){var aid=t.dataset.mt,d=document.getElementById('mt-d-'+aid),fx=document.getElementById('mt-f-'+aid);if(d)d.innerHTML=bmDiffText(aid,S.bmMonth,t.value);if(fx)fx.hidden=!bmDiff(aid,S.bmMonth,t.value)}});
Object.assign(BACT,{'v99-setup':function(){v99Setup()},'v99-copy':function(){capCopy(V99_SQL,'Copied. Now paste it in Supabase.')},'v99-retry':function(){v99Retry()},
 'tx-hist':function(){if(S.form&&S.form.id)openTxHist(S.form.id)},'hx-back':function(t){openTx(t.dataset.id)},'hx-open':function(t){openTx(t.dataset.id)},'hist-all':function(){openHistAll()},
 'mt-open':function(t){openBm(t&&t.dataset&&t.dataset.m)},'mt-skip':function(t){bmSkip(t.dataset.m,true)},'mt-unskip':function(t){bmSkip(t.dataset.m,false)},'mt-save':function(t){bmSave(t.dataset.id)},'mt-fix':function(t){bmFix(t.dataset.id)},'ff-go':function(t){ffGo(t.dataset.i)}});
/* v102: older amana entries were saved as "Borrowed from"; show them as amana */
