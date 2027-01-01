/* v87: "Which month is it for?" on income. v128: also on expenses (spent now, counts in next month's allowance and budgets). Salary that arrives at the end of a month can count for next month's plan.
   Balance always uses the real date. "Budget only" income counts for the month's plan but never changes a balance. */
var FM_SQL="alter table public.transactions add column if not exists for_month text;\nalter table public.transactions add column if not exists budget_only boolean not null default false;\nnotify pgrst, 'reload schema';";
function fmReady(){return S.fmCol===true||S.tx.some(function(t){return 'for_month' in t})}
function fmIsPlan(t){return (t.kind==='income'&&!t.is_refund||t.kind==='expense')&&!t.is_adjustment}
function txMonth(t){return fmIsPlan(t)&&t.for_month&&/^\d{4}-\d{2}$/.test(t.for_month)?t.for_month:t.date.slice(0,7)}
function fmMoved(t){return fmIsPlan(t)&&!!t.for_month&&t.for_month!==t.date.slice(0,7)}
/* v191: does an entry belong to these whole months? One paid in December but for January belongs to January, like in the totals */
function txIn(t,s,e){var d=fmMoved(t)?t.for_month+'-01':t.date;return d>=s&&d<=e}
/* v191: Activity: entries from the month before that count in this one, in their own group on top. A tap closes it (this phone remembers) */
function fmShut(){try{return localStorage.getItem('aek-fmg')==='0'}catch(e){return !!S.fmgShut}}
function fmGroup(rows){if(!rows.length)return '';var shut=fmShut(),pm=rows.every(function(t){return t.date.slice(0,7)===rows[0].date.slice(0,7)})?monthName(rows[0].date.slice(0,7)):'another month',ex=rows.every(function(t){return t.kind==='expense'}),inc=0,sp=0,nIn=0,nSp=0;
  rows.forEach(function(t){var v=locVal(t);if(v===null||fmKept(t)||t.date>today())return;if(t.kind==='income'){inc+=v;nIn++}else{sp+=v;nSp++}});
  var tot=(nIn?['+'+money(r2(inc),alCur())]:[]).concat(nSp?['−'+money(r2(sp),alCur())]:[]).join(' · ');
  return '<section class="fmg"><button type="button" class="fmg-h" data-act="fmg-tog" aria-expanded="'+!shut+'"><span><b>'+(ex?'Paid in ':'From ')+esc(pm)+', counts for '+esc(monthName(S.month))+'</b><small>'+rows.length+' entr'+(rows.length===1?'y':'ies')+(tot?' · '+tot:'')+'</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+(shut?'':dayList(rows))+'</section>'}
function fmKept(t){return t.kind==='income'&&!!t.investment_id&&!!t.budget_only&&!t.is_adjustment}
function fmKeptTotal(){var ids={};openInvs().forEach(function(v){ids[v.id]=1});return r2(liveTx().filter(function(t){return fmKept(t)&&ids[t.investment_id]}).reduce(function(s,t){return s+(+t.amount_base||0)},0))}
function fmBadge(t){var b=[];if(fmMoved(t))b.push('For '+esc(monthName(t.for_month)));if(fmKept(t))b.push('Kept at broker');else if(t.budget_only)b.push('Record only');return b.length?b.join(' · ')+' · ':''}
function fmAuto(d){return /^\d{4}-\d{2}-\d{2}$/.test(d||'')&&+d.slice(8,10)>=25}
function fmShows(f){return !!f&&(f.kind==='income'&&!f.refund||f.kind==='expense')&&!f.adjustment}
function fmRoShows(f){return f&&(f.kind==='income'||f.kind==='expense')&&!f.adjustment}
function fmRoHtml(f){return '<button type="button" class="chip" style="margin-top:10px" data-act="fm-budget" aria-pressed="'+!!f.budgetOnly+'">'+(f.budgetOnly?'✓ ':'')+'Record only</button>'+
   '<p class="sm muted" style="margin:6px 2px 0">'+(f.budgetOnly?'Counts in that month’s '+(f.kind==='expense'?'spending':'plan')+', statement and sheet, but does not change any balance.':'Turn on only for old money that is already reflected in your balance.')+'</p>'}
function fmField(f){if(!fmRoShows(f))return '';
  if(!fmReady())return fmShows(f)&&S.tx.length?'<button type="button" class="btn linkbtn" data-act="fm-setup">+ Choose which month this is for (one-time setup)</button>':'';
  var h='<div>';
  if(fmShows(f)){var d=/^\d{4}-\d{2}-\d{2}$/.test(f.date||'')?f.date:today(),m=d.slice(0,7),n=shiftMonth(m,1);
    if(!f.forTouched)f.forNext=f.kind==='income'&&fmAuto(d);
    h+='<div class="lbl" style="margin-bottom:6px">Which month is it for?</div><div class="seg" role="group" aria-label="Which month is it for">'+[[false,'This month · '+monthName(m)],[true,'Next month · '+monthName(n)]].map(function(k){return '<button type="button" data-act="fm-pick" data-v="'+k[0]+'" aria-pressed="'+(!!f.forNext===k[0])+'">'+esc(k[1])+'</button>'}).join('')+'</div>'+
     (!f.forTouched&&f.forNext?'<p class="sm muted" style="margin:6px 2px 0">Suggested because it is late in the month. Tap to change.</p>':
      f.kind==='expense'&&f.forNext?'<p class="sm muted" style="margin:6px 2px 0">Comes off your account on its real date. Counts in '+esc(monthName(n))+'’s allowance and budgets.</p>':'')}
  return h+fmRoHtml(f)+'</div>'}
function fmApply(f,row){if(!fmReady())return;
  row.for_month=fmShows(f)&&f.forNext?shiftMonth(row.date.slice(0,7),1):null;row.budget_only=fmRoShows(f)&&!!f.budgetOnly}
function openFmSetup(){readForm();S.fmKeep=Object.assign({},S.form);
  showSheet('<h2>Which month is it for?</h2><p class="sm muted">One small step in Supabase lets income count for next month’s plan (salary that comes on the 30th) and lets you add past salary as “budget only”. Nothing else changes.</p>'+
   '<ol class="sm" style="padding-left:20px;line-height:1.6"><li>Tap <b>Copy setup script</b>.</li><li>In Supabase, open <b>SQL Editor</b>, paste it and tap <b>Run</b>.</li><li>Come back and tap <b>I ran it</b>.</li></ol>'+
   '<div class="err" id="fm-err" role="alert"></div><div class="actions"><button class="btn" data-act="fm-copy">Copy setup script</button><button class="btn primary" data-act="fm-retry">I ran it</button></div><button class="btn linkbtn" data-act="fm-back">Back to the entry</button>')}
function fmBack(){if(S.fmKeep){S.form=S.fmKeep;S.fmKeep=null;showSheet(txHtml())}else closeSheet()}
function fmCopy(){var done=function(){toast('Copied. Now paste it in Supabase.')},fb=function(){showSheet('<h2>Setup script</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea readonly rows="4" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(FM_SQL)+'</textarea><button class="btn" data-act="fm-setup-again">Back</button>')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(FM_SQL).then(done,fb);else fb()}
async function fmRetry(){var er=$('#fm-err'),keep=S.fmKeep;try{await loadAll();render();if(fmReady()){S.fmKeep=null;S.form=keep||S.form;showSheet(txHtml());toast('Ready')}else{if(er)er.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}}catch(e){if(er)er.textContent=friendly(e)}}
Object.assign(BACT,{
  'div-where':function(t){var v=t.dataset.v;S.form.divWhere=v;document.querySelectorAll('[data-act=div-where]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===v))});var f=$('#d-acct-f');if(f)f.hidden=v!=='bank';var n=$('#d-where-note');if(n)n.textContent=v==='bank'?'Counts as income this month and goes into the account you choose.':'Added to this holding only. Counts in Investments and Net worth, not in your bank balance or monthly income.'},
  'fm-pick':function(t){readForm();S.form.forNext=t.dataset.v==='true';S.form.forTouched=true;redrawForm()},
  'fm-budget':function(){readForm();S.form.budgetOnly=!S.form.budgetOnly;redrawForm()},
  'fmg-tog':function(){var v=fmShut();S.fmgShut=!v;try{localStorage.setItem('aek-fmg',v?'1':'0')}catch(e){}var y=window.scrollY;render();window.scrollTo(0,y)},
  'fm-setup':function(){openFmSetup()},
  'fm-setup-again':function(){var k=S.fmKeep;openFmSetup();if(k)S.fmKeep=k},
  'fm-copy':function(){fmCopy()},
  'fm-retry':function(){fmRetry()},
  'fm-back':function(){fmBack()}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='f-date'&&S.form&&fmShows(S.form)&&!S.form.forTouched&&fmReady())redrawForm()});
/* v129: the latest month Activity can open: this month, or a later month an entry was moved to (e.g. spent now, for January). */
function fmLastMonth(){var m=today().slice(0,7);(S.tx||[]).forEach(function(t){if(!t.deleted_at&&fmMoved(t)){var x=txMonth(t);if(x>m)m=x}});return m}
