/* ---------- v154: balances on a date (what every account had on any day) ---------- */
function dayBefore(d){var p=d.split('-').map(Number),x=new Date(p[0],p[1]-1,p[2]-1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function boKind(a){return a.kind==='cash'?'Cash':a.kind==='wallet'?'Wallet':'Bank'}
function boBody(){var d=S.boDay,st=S.boWhen==='start',end=st?dayBefore(d):d,b=balancesAt(end);
  var as=S.accounts.filter(function(a){return String(a.created_at||'').slice(0,10)<=d&&(!a.archived||r2(b[a.id]||0)!==0)}),curs=[];
  as.forEach(function(a){if(curs.indexOf(a.currency)<0)curs.push(a.currency)});curs.sort(function(x,y){return x===base()?-1:y===base()?1:x<y?-1:1});
  if(!as.length)return '<p class="muted">You had no accounts in AEKSION on this day.</p>';
  var h=curs.map(function(c){var l=as.filter(function(a){return a.currency===c}).sort(function(x,y){return (x.kind==='cash')-(y.kind==='cash')||(x.sort||0)-(y.sort||0)}),tot=0,cash=0;
    l.forEach(function(a){tot+=b[a.id]||0;if(a.kind==='cash')cash+=b[a.id]||0});tot=r2(tot);cash=r2(cash);
    return '<div class="card bo-cur" style="box-shadow:none;padding:12px"><h2 style="margin-bottom:6px"><span>'+esc(c)+'</span></h2><div class="list">'+l.map(function(a){return '<div class="row"><span class="r-main"><b>'+esc(a.name)+'</b><small>'+boKind(a)+(a.archived?' · archived':'')+'</small></span><span class="amt num">'+money(b[a.id]||0,c)+'</span></div>'}).join('')+'</div>'+
      '<div class="sm bo-tot" style="margin:10px 0 0;display:flex;justify-content:space-between;gap:8px"><b>Total in '+esc(c)+'</b><b class="num">'+money(tot,c)+'</b></div>'+(cash&&cash!==tot?'<div class="sm bo-sub" style="margin:2px 0 0;display:flex;justify-content:space-between;gap:8px;color:var(--muted)"><span>In banks and wallets</span><span class="num">'+money(r2(tot-cash),c)+'</span></div>':'')+'</div>'}).join('');
  var later=S.accounts.filter(function(a){return !a.archived&&String(a.created_at||'').slice(0,10)>d}).length;
  h+=nwCard(d,end);
  return h+'<p class="sm muted">'+(st?'Balances when '+esc(fmtDay(d))+' began, before anything that day.':'Balances at the end of '+esc(fmtDay(d))+', after everything that day.')+' Money you were holding for others is inside these account balances. Other currencies are kept separate, so they are not in net worth.'+(later?' '+later+(later===1?' account was':' accounts were')+' added after this day, so '+(later===1?'it is':'they are')+' not listed.':'')+'</p>'}
function openBalOn(){if(!S.boDay)S.boDay=today().slice(0,8)+'01';if(!S.boWhen||S.boDay>=today())S.boWhen=S.boDay>=today()?'end':'start';
  showSheet('<h2>Balances on a date</h2><p class="sm muted">What each account had on any day, from your entries in AEKSION.</p><div class="stackf"><div class="field"><label for="bo-day">Day</label><input type="date" id="bo-day" value="'+esc(S.boDay)+'" max="'+today()+'"></div>'+
   '<div class="seg" role="group" aria-label="Time of day"><button type="button" data-act="bo-when" data-v="start" aria-pressed="'+(S.boWhen==='start')+'">Start of the day</button><button type="button" data-act="bo-when" data-v="end" aria-pressed="'+(S.boWhen==='end')+'">End of the day</button></div>'+
   '<div id="bo-out">'+boBody()+'</div></div><div class="actions"><button class="btn" data-act="close">Close</button></div>')}
function boRefresh(){var o=$('#bo-out');if(o)o.innerHTML=gmSee(boBody)}
Object.assign(ACT,{'bal-on':function(){openBalOn()},'bo-when':function(t){S.boWhen=t.dataset.v;document.querySelectorAll('[data-act="bo-when"]').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});boRefresh()}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='bo-day'&&/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)){S.boDay=e.target.value>today()?today():e.target.value;if(S.boDay===today()){S.boWhen='end';document.querySelectorAll('[data-act="bo-when"]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v==='end'))})}boRefresh()}});

/* ---------- v154: net worth on a date ----------
   Accounts, cash and loans are worked out for that exact day from your entries.
   Investments, other assets and debts come from a small record saved once a day (nw_days), so they are their value on that day.
   Days before that record started show the net worth saved for the month instead. */
var NWD_SQL="create table if not exists public.nw_days (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  day date not null,\n  inv numeric(16,2) not null default 0,\n  other numeric(16,2) not null default 0,\n  debt numeric(16,2) not null default 0,\n  created_at timestamptz not null default now(),\n  unique (user_id, day)\n);\nalter table public.nw_days enable row level security;\ndrop policy if exists \"owner only\" on public.nw_days;\ncreate policy \"owner only\" on public.nw_days for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\ngrant select, insert, update, delete on public.nw_days to authenticated;";
async function nwDaySave(w){if(S.gmIn||!S.daysOk||!S.session||!w)return;var d=today(),ex=(S.nwDays||[]).find(function(x){return x.day===d});
  if(ex&&r2(+ex.inv)===r2(w.inv)&&r2(+ex.other)===r2(w.other)&&r2(+ex.debt)===r2(w.liab-w.owe))return;
  try{var r=await sb.from('nw_days').upsert({user_id:S.session.user.id,day:d,inv:r2(w.inv),other:r2(w.other),debt:r2(w.liab-w.owe)},{onConflict:'user_id,day'}).select();if(r.error)throw r.error;
    S.nwDays=(S.nwDays||[]).filter(function(x){return x.day!==d}).concat(r.data[0])}catch(e){}}
/* what was left of each loan at the end of a day */
function loanLeftAt(l,end){if(String(l.date||'')>end)return 0;var on=function(x){return String(x.date||'')<=end};
  var add=(S.lex||[]).filter(function(x){return x.loan_id===l.id&&on(x)}).reduce(function(s,x){return s+(+x.amount)},0),paid=(S.lpay||[]).filter(function(p){return p.loan_id===l.id&&on(p)}).reduce(function(s,p){return s+(+p.amount)},0);
  return Math.max(0,r2(+l.amount+add-paid))}
function nwAt(end){var tb=totalBase(balancesAt(end)),am=0,owed=0,owe=0;
  S.loans.forEach(function(l){if(!isBaseLoan(l))return;var r=loanLeftAt(l,end);if(isAmana(l))am+=r;else if(l.direction==='lent')owed+=r;else owe+=r});
  var cash=r2(tb.sum-am),src=null,inv,other,debt;
  if(end>=today()){var w=worth();inv=w.inv;other=w.other;debt=r2(w.liab-w.owe);src='live'}
  else{var row=(S.nwDays||[]).filter(function(x){return x.day<=end}).sort(function(a,b){return a.day<b.day?1:-1})[0];if(row){inv=+row.inv;other=+row.other;debt=+row.debt;src=row.day}}
  if(!src)return null;return {cash:cash,owed:r2(owed),owe:r2(owe),inv:r2(inv),other:r2(other),debt:r2(debt),net:r2(cash+owed+inv+other-owe-debt),src:src,missing:tb.missing}}
function nwCard(d,end){var B=base(),n=nwAt(end),line=function(l,v,neg){return '<div class="row"><span class="r-main"><b>'+l+'</b></span><span class="amt num">'+(neg&&v?'−':'')+money(v,B)+'</span></div>'};
  var h='<div class="card bo-nw" style="box-shadow:none;padding:12px"><h2 style="margin-bottom:6px"><span>Net worth · '+esc(B)+'</span></h2>';
  if(n){h+='<div class="list">'+line('Accounts and cash',n.cash)+line('Investments',n.inv)+(n.other?line('Other assets',n.other):'')+(n.owed?line('Money you lent',n.owed):'')+(n.owe?line('Money you borrowed',n.owe,1):'')+(n.debt?line('Debts',n.debt,1):'')+'</div>'+
    '<div class="sm bo-tot" style="margin:10px 0 0;display:flex;justify-content:space-between;gap:8px"><b>Net worth</b><b class="num">'+money(n.net,B)+'</b></div>'+
    '<div class="sm" style="margin-top:6px;color:var(--muted)">'+(n.src==='live'?'Investments at their value now.':n.src===end?'Investments at their value on that day.':'Investments as last saved on '+esc(fmtDay(n.src))+'.')+' Money you hold for others is left out.</div>'}
  else{var em=end.slice(0,7),last=bmLastDay?bmLastDay(em):'';var mk=end===last?em:shiftMonth(em,-1),sn=(S.snaps||[]).find(function(s){return String(s.month).slice(0,7)===mk});
    h+=sn?'<div class="sm bo-tot" style="display:flex;justify-content:space-between;gap:8px"><b>End of '+esc(fmtMonth(mk))+' (saved)</b><b class="num">'+money(+sn.net_worth,B)+'</b></div><div class="sm" style="margin-top:6px;color:var(--muted)">The exact net worth of this day is not known, because the value of your investments on it was not saved. This is the net worth AEKSION saved for '+esc(fmtMonth(mk))+'.</div>':'<div class="sm" style="color:var(--muted)">The net worth of this day is not known. No net worth was saved for '+esc(fmtMonth(mk))+'.</div>'}
  if(!S.daysOk)h+='<div class="actions" style="margin-top:10px"><button class="btn" data-act="nwd-setup">Keep net worth for every day</button></div>';
  else if(!n&&(S.nwDays||[]).length){var f=(S.nwDays||[]).map(function(x){return x.day}).sort()[0];h+='<div class="sm" style="margin-top:6px;color:var(--muted)">Exact net worth is kept from '+esc(fmtDay(f))+'.</div>'}
  return h+'</div>'}
function openNwdSetup(){showSheet('<h2>One small step</h2><p class="sm muted">To know your net worth on any day from now on, AEKSION needs to save the value of your investments once a day. That needs one small change in your database. Tap <b>Copy setup script</b>. Open Supabase, then SQL Editor, then New query, paste it and tap Run. Then come back here and tap <b>I did it</b>.</p><div class="err" id="nwd-err" role="alert"></div><div class="actions"><button class="btn primary" data-act="nwd-copy">Copy setup script</button><button class="btn" data-act="nwd-retry">I did it</button><button class="btn" data-act="close">Close</button></div>')}
function nwdCopy(){var done=function(){toast('Copied. Now paste it in Supabase.')},fb=function(){showSheet('<h2>Setup script</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea id="sqlbox" readonly rows="6" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(NWD_SQL)+'</textarea><button class="btn" data-act="close">Close</button>')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(NWD_SQL).then(done,fb);else fb()}
async function nwdRetry(){try{await loadAll();render();if(S.daysOk){await nwDaySave(worth());closeSheet();toast('Done. Your net worth will be kept for every day from today.')}else{openNwdSetup();var e2=$('#nwd-err');if(e2)e2.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}}catch(e){var e3=$('#nwd-err');if(e3)e3.textContent=friendly(e)}}
Object.assign(ACT,{'nwd-setup':function(){openNwdSetup()},'nwd-copy':function(){nwdCopy()},'nwd-retry':function(){nwdRetry()}});
