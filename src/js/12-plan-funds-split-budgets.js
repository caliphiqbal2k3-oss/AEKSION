/* ---------- plan: funds, salary split, budgets ---------- */
var KINDS={savings:'Savings',emergency:'Emergency fund',sinking:'Planned expense',goal:'Goal'};
var activeFunds=function(){return S.funds.filter(function(f){return !f.archived})};
var fnd=function(id){return S.funds.find(function(f){return f.id===id})};
function fundBal(id){var s=0;S.fmoves.forEach(function(m){if(m.fund_id===id)s+=m.kind==='in'?+m.amount:-+m.amount});return r2(s)}
function fundsTotal(){return r2(activeFunds().reduce(function(s,f){return s+fundBal(f.id)},0))}
function freeMoney(){return r2(totalBase(balances()).sum-fundsTotal()-amanaHeld())}
function isEss(id){var c=C(id),t=top(id);return !!((c&&c.essential)||(t&&t.essential))}
function essSpent(month){var s=0;liveTx().forEach(function(t){if(t.date.slice(0,7)!==month||t.is_adjustment||t.kind==='transfer'||!isEss(t.category_id))return;var v=+t.amount_base||0;if(t.kind==='income'){if(t.is_refund)s-=v}else s+=v});return Math.max(0,r2(s))}
function essAvg(){var now=today().slice(0,7),vals=[1,2,3].map(function(n){return essSpent(shiftMonth(now,-n))}).filter(function(x){return x>0});
  if(vals.length)return r2(vals.reduce(function(a,b){return a+b},0)/vals.length);return essSpent(now)}
function emergency(){var fs=activeFunds().filter(function(f){return f.kind==='emergency'});if(!fs.length)return null;
  var bal=r2(fs.reduce(function(s,f){return s+fundBal(f.id)},0)),avg=essAvg(),goal=+(S.settings&&S.settings.emergency_months)||6;
  var tgt=r2(fs.reduce(function(s,f){return s+(+f.target_amount||0)},0));
  if(tgt>0&&avg>0)return {bal:bal,avg:avg,months:bal/avg,goal:Math.round(tgt/avg*10)/10,needed:tgt,fromFund:true};
  return {bal:bal,avg:avg,months:avg>0?bal/avg:null,goal:goal,needed:r2(avg*goal)}}
function monthsUntil(d){var p=d.split('-').map(Number),n=today().split('-').map(Number);return (p[0]-n[0])*12+(p[1]-n[1])}
function fundCard(f){var b=fundBal(f.id),t=+f.target_amount||0,p=t>0?Math.min(100,Math.max(0,b/t*100)):0,line='';
  if(t>0){line=money(b,base(),0)+' of '+money(t,base(),0);
    if(f.target_date){var m=monthsUntil(f.target_date);if(b>=t)line+=' · reached';else if(m<0)line+=' · deadline passed';else{var need=(t-b)/Math.max(1,m);line+=' · needs '+money(need,base(),0)+' a month'}}}
  else line='No target';
  return '<button class="card fcard" data-act="fund" data-id="'+esc(f.id)+'"><span class="fc-top"><b>'+esc(f.name)+'</b><span class="pill">'+esc(KINDS[f.kind]||f.kind)+'</span></span><span class="fc-num num">'+money(b,base())+'</span>'+(t>0?'<div class="bar"><i style="width:'+p.toFixed(0)+'%"></i></div>':'')+'<small class="muted">'+esc(line)+(f.target_date&&t>0&&b<t?' · by '+esc(fmtMonth(f.target_date.slice(0,7))):'')+'</small></button>'}
function amanaFundCard(){var held=S.loansOk?amanaHeld():0;if(!(held>0))return '';var gs=openGroups('amana'),g=gs[0],act=gs.length===1?(g.loans.length===1?'data-act="loan" data-id="'+esc(g.loans[0].id)+'"':'data-act="person" data-dir="amana" data-key="'+esc(g.key)+'"'):'data-act="wtab" data-v="loans"';
  return '<button class="card fcard" '+act+'><span class="fc-top"><b>Amana fund</b><span class="pill">Amana</span></span><span class="fc-num num">'+money(held,base())+'</span><small class="muted">Held for '+(gs.length===1?esc(g.name):gs.length+' people')+' · not your money</small></button>'}
function emergencyCard(){var e=emergency();if(!e)return '';
  var h='<div class="card stackf" id="emcard"><h2>Emergency fund</h2>';
  if(e.months==null)h+='<p class="sm muted">You have '+money(e.bal,base(),0)+' saved. To see how many months it covers, mark your must-pay categories as Essential (Settings → Categories) and record some spending.</p>';
  else h+='<div class="em-num"><b class="num">'+e.months.toFixed(1)+'</b><span> months covered · goal '+(e.fromFund?e.goal.toFixed(1):e.goal)+'</span></div><div class="bar"><i class="'+(e.months<1?'bad':e.months<e.goal/2?'warn':'')+'" style="width:'+Math.min(100,e.months/e.goal*100).toFixed(0)+'%"></i></div><p class="sm muted">Your essentials cost about '+money(e.avg,base(),0)+' a month. '+(e.bal>=e.needed?'Your target is covered.':(e.fromFund?'The fund target is ':'The target is ')+money(e.needed,base(),0)+'; '+money(e.needed-e.bal,base(),0)+' to go.')+'</p>';
  return h+'</div>'}
function vPlan(){var tabs=[['funds','Funds'],['budgets','Budgets'],['bills','Bills'],['split','Split']];
  return '<div class="pagehead"><div><h1>Plan</h1></div></div><div class="seg" role="group" aria-label="Section">'+tabs.map(function(t){return '<button data-act="ptab" data-v="'+t[0]+'" aria-pressed="'+(S.ptab===t[0])+'">'+si(t[0])+'<span>'+t[1]+'</span></button>'}).join('')+'</div>'+
   (S.ptab==='budgets'?budgetsBody():S.ptab==='split'?splitBody():S.ptab==='bills'?billsBody():fundsBody())}
function fundsBody(){var fs=activeFunds(),tot=fundsTotal(),h='';
  h+='<div class="card stackf"><h2>Set aside</h2><div class="two3"><div><small class="muted">In funds</small><b class="big num">'+money(tot,base(),0)+'</b></div><div><small class="muted">Free to spend</small><b class="big num '+(freeMoney()<0?'neg':'')+'">'+money(freeMoney(),base(),0)+'</b></div></div>'+(amanaHeld()>0?'<div class="two3" style="margin-top:4px"><div><small class="muted">Amana fund</small><b class="big num">'+money(amanaHeld(),base(),0)+'</b></div><div></div></div>':'')+'<p class="sm muted">Funds are labels on money you already have. Moving money into a fund is not spending and not income.</p></div>';
  h+=fs.length>1?'<button class="btn primary" data-act="xfer-open" style="width:100%">Move money between funds</button>':(fs.length===1?'<p class="sm muted">Create another fund (besides the amana fund) and you can move money between your funds here.</p>':'');
  h+=emergencyCard();
  h+=fs.length?fs.map(fundCard).join('')+amanaFundCard():amanaFundCard()+'<div class="card"><p class="muted sm">No funds yet. Create one for each purpose: emergency, travel, a car, school fees.</p></div>';
  h+='<div class="actions"><button class="btn primary" data-act="fund-add">New fund</button>'+(fs.length>1?'<button class="btn" data-act="xfer-open">Move between funds</button>':'')+'</div>';return h}
function fundHist(id){return S.fmoves.filter(function(m){return m.fund_id===id}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(a.created_at<b.created_at?1:-1)}).slice(0,40)}
function openFund(id){var f=fnd(id);if(!f)return;S.form={fundId:id};var b=fundBal(id),hist=fundHist(id);
  showSheet('<h2>'+esc(f.name)+'</h2>'+fundCard(f).replace('data-act="fund"','data-act="noop"')+
   '<div class="actions"><button class="btn primary" data-act="fm" data-v="in">Add money</button><button class="btn" data-act="fm" data-v="out">Take out</button>'+(activeFunds().length>1?'<button class="btn" data-act="fm" data-v="move">Move</button>':'')+'</div>'+
   '<div class="card" style="box-shadow:none"><h2>History</h2><div class="list">'+(hist.length?hist.map(function(m){return '<div class="row"><span class="r-main"><b>'+esc(m.note||(m.kind==='in'?'Added':'Taken out'))+'</b><small>'+esc(fmtDay(m.date))+'</small></span><span class="amt '+(m.kind==='in'?'income':'')+'">'+(m.kind==='in'?'+':'−')+money(m.amount,base())+'</span><button class="icon-btn" data-act="fmove-del" data-id="'+esc(m.id)+'" aria-label="Delete this entry">✕</button></div>'}).join(''):'<p class="muted sm">No movements yet.</p>')+'</div></div>'+
   '<div class="actions"><button class="btn" data-act="close">Close</button><button class="btn" data-act="fund-edit" data-id="'+esc(id)+'">Edit fund</button></div>')}
function openFundEdit(id){var f=id?fnd(id):null;S.form={fundEdit:id||null,kind:f?f.kind:'savings'};
  showSheet('<h2>'+(f?'Edit fund':'New fund')+'</h2><div class="field"><label for="fe-name">Name</label><input type="text" id="fe-name" maxlength="60" value="'+esc(f?f.name:'')+'" placeholder="e.g. Emergency, Travel, New phone"></div>'+
   '<div class="field"><label>Type</label><div class="chips">'+Object.keys(KINDS).map(function(k){return '<button type="button" class="chip" data-act="fe-kind" data-v="'+k+'" aria-pressed="'+(S.form.kind===k)+'">'+KINDS[k]+'</button>'}).join('')+'</div></div>'+
   '<div class="field"><label for="fe-target">Target amount ('+esc(base())+', optional)</label><input type="text" id="fe-target" inputmode="decimal" value="'+(f&&+f.target_amount?esc(+f.target_amount):'')+'"></div>'+
   '<div class="field"><label for="fe-date">Deadline (optional)</label><input type="date" id="fe-date" value="'+esc(f&&f.target_date||'')+'"></div>'+
   '<div class="field" id="fe-emw"'+(S.form.kind==='emergency'?'':' style="opacity:.45"')+'><label for="fe-months">Months of essential spending to aim for (Emergency fund only)</label><input type="text" id="fe-months" inputmode="numeric"'+(S.form.kind==='emergency'?'':' disabled')+' value="'+esc((S.settings&&S.settings.emergency_months)||6)+'"></div>'+
   '<div class="err" id="fe-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="fund-save">Save</button></div>'+(f?'<div class="actions"><button class="btn" data-act="fund-archive" data-id="'+esc(f.id)+'">Archive this fund</button><button class="btn danger" data-act="fund-del" data-id="'+esc(f.id)+'">Delete this fund</button></div>':''))}
async function saveFund(){var id=S.form.fundEdit,name=$('#fe-name').value.trim(),err=$('#fe-err'),kind=S.form.kind;
  if(!name){err.textContent='Give the fund a name.';return}
  var tv=$('#fe-target').value.trim(),target=tv===''?null:num(tv);if(tv!==''&&!(target>0)){err.textContent='Target must be more than zero, or leave it empty.';return}
  var dt=$('#fe-date').value||null;if(dt&&!/^\d{4}-\d{2}-\d{2}$/.test(dt)){err.textContent='Check the deadline date.';return}
  var row={name:name.slice(0,60),kind:kind,target_amount:target==null?null:r2(target),target_date:dt};
  try{if(kind==='emergency'){var mv=parseInt($('#fe-months').value,10);if(!(mv>=1&&mv<=36)){err.textContent='Months must be between 1 and 36.';return}if(mv!==S.settings.emergency_months)await saveSettings({emergency_months:mv})}
    var saved=id?await updateRow('funds',id,row):(await insertRows('funds',[row]))[0];
    S.funds=id?S.funds.map(function(x){return x.id===id?saved:x}):S.funds.concat(saved);closeSheet();render();toast('Saved')}catch(e){err.textContent=friendly(e)}}
async function archiveFund(id){if(fundBal(id)!==0){toast('Move or take out the money first');return}
  try{var u=await updateRow('funds',id,{archived:true});S.funds=S.funds.map(function(x){return x.id===id?u:x});closeSheet();render();toast('Fund archived')}catch(e){toast(friendly(e))}}
function openFundMove(mode){var id=S.form.fundId,f=fnd(id),b=fundBal(id);S.form={fundId:id,fm:mode};
  var others=activeFunds().filter(function(x){return x.id!==id});
  showSheet('<h2>'+(mode==='in'?'Add money to ':mode==='out'?'Take money out of ':'Move money from ')+esc(f.name)+'</h2><p class="sm muted">'+(mode==='in'?'Cash in hand: '+money(freeMoney(),base()):'In this fund: '+money(b,base()))+'. The money stays in your accounts. This only changes what it is set aside for.</p>'+
   '<div class="field"><label for="fm-amt">Amount ('+esc(base())+')</label><input type="text" id="fm-amt" class="bigamt" inputmode="decimal" placeholder="0"></div>'+
   (mode==='move'?'<div class="field"><label for="fm-to">Move to</label><select id="fm-to">'+others.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>'}).join('')+'</select></div>':'')+
   '<div class="field"><label for="fm-date">Date</label><input type="date" id="fm-date" value="'+today()+'"></div>'+
   '<div class="field"><label for="fm-note">Note (optional)</label><input type="text" id="fm-note" maxlength="80"></div>'+
   '<div class="err" id="fm-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="fm-save">Save</button></div>')}
async function saveFundMove(){var id=S.form.fundId,mode=S.form.fm,f=fnd(id),err=$('#fm-err'),amt=num($('#fm-amt').value),date=$('#fm-date').value,note=$('#fm-note').value.trim().slice(0,80);
  if(!(amt>0)){err.textContent='Enter an amount greater than zero.';return}amt=r2(amt);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){err.textContent='Choose a date.';return}
  if(mode==='in'&&amt>freeMoney()+0.001){err.textContent='That is more than your cash in hand ('+money(freeMoney(),base())+').';return}
  if(mode!=='in'&&amt>fundBal(id)+0.001){err.textContent='This fund only has '+money(fundBal(id),base())+'.';return}
  try{var rows;
    if(mode==='move'){var to=fnd($('#fm-to').value);if(!to){err.textContent='Choose where to move it.';return}var g=crypto.randomUUID();
      rows=[{fund_id:id,kind:'out',amount:amt,date:date,note:note||'Moved to '+to.name,transfer_group:g},{fund_id:to.id,kind:'in',amount:amt,date:date,note:note||'Moved from '+f.name,transfer_group:g}]}
    else rows=[{fund_id:id,kind:mode,amount:amt,date:date,note:note||null}];
    var saved=await insertRows('fund_moves',rows);S.fmoves=S.fmoves.concat(saved);render();openFund(id);toast('Saved')}catch(e){err.textContent=friendly(e)}}
async function delFundMove(mid,btn){if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='Sure?';return}
  var m=S.fmoves.find(function(x){return x.id===mid});if(!m)return;var ids=[mid];if(m.transfer_group&&!S.loans.some(function(l){return l.id===m.transfer_group})&&!S.lpay.some(function(p){return p.id===m.transfer_group}))S.fmoves.forEach(function(x){if(x.transfer_group===m.transfer_group&&x.id!==mid)ids.push(x.id)});
  try{for(var i=0;i<ids.length;i++)await deleteRow('fund_moves',ids[i]);S.fmoves=S.fmoves.filter(function(x){return ids.indexOf(x.id)<0});render();openFund(m.fund_id)}catch(e){toast(friendly(e))}}

/* salary split */
var activeRules=function(){return S.splits.filter(function(r){return r.active})};
function ruleAmt(r,salary){return r.mode==='percent'?r2(salary*(+r.value)/100):r2(+r.value)}
function splitBody(){var rs=S.splits.slice().sort(function(a,b){return a.sort-b.sort||(a.created_at<b.created_at?-1:1)}),pct=0,fix=0;
  rs.forEach(function(r){if(r.active&&fnd(r.fund_id)){if(r.mode==='percent')pct+=+r.value;else fix+=+r.value}});
  var h='<div class="card stackf"><h2>How your salary is shared</h2><p class="sm muted">When your salary arrives, add it with + as income. Then tap Split salary and the app sets money aside in each fund. Nothing leaves your accounts.</p>';
  h+='<div class="list">'+(rs.length?rs.map(function(r){var f=fnd(r.fund_id);return '<button class="row" data-act="rule" data-id="'+esc(r.id)+'"><span class="r-main"><b>'+esc(f?f.name:'Removed fund')+'</b><small>'+(r.active?'':'Paused')+'</small></span><span class="amt">'+(r.mode==='percent'?(+r.value)+'%':money(r.value,base()))+'</span></button>'}).join(''):'<p class="muted sm">No rules yet.</p>')+'</div>';
  if(rs.length)h+='<p class="sm '+(pct>100?'neg':'muted')+'">'+(pct?pct+'% of salary':'')+(pct&&fix?' + ':'')+(fix?money(fix,base())+' fixed':'')+(pct<=100?' · the rest stays free to spend':' · more than 100%, please fix')+'</p>';
  h+='<div class="actions"><button class="btn" data-act="rule-add"'+(activeFunds().length?'':' disabled')+'>Add rule</button><button class="btn primary" data-act="split-open"'+(activeRules().length?'':' disabled')+'>Split salary</button></div>';
  if(!activeFunds().length)h+='<p class="sm muted">Create a fund first, then add rules for it.</p>';return h+'</div>'}
function openRule(id){var r=id?S.splits.find(function(x){return x.id===id}):null;S.form={rule:id||null};var fs=activeFunds();
  showSheet('<h2>'+(r?'Edit rule':'New rule')+'</h2><div class="field"><label for="r-fund">Fund</label><select id="r-fund">'+fs.map(function(f){return '<option value="'+esc(f.id)+'"'+(r&&r.fund_id===f.id?' selected':'')+'>'+esc(f.name)+'</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="r-mode">Set aside</label><select id="r-mode"><option value="percent"'+(r&&r.mode==='fixed'?'':' selected')+'>A percent of the salary</option><option value="fixed"'+(r&&r.mode==='fixed'?' selected':'')+'>A fixed amount</option></select></div>'+
   '<div class="field"><label for="r-val">Value (% or '+esc(base())+')</label><input type="text" id="r-val" class="bigamt" inputmode="decimal" value="'+(r?esc(+r.value):'')+'"></div>'+
   (r?'<div class="field"><label class="chk"><input type="checkbox" id="r-active"'+(r.active?' checked':'')+'> Use this rule</label></div>':'')+
   '<div class="err" id="r-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="rule-save">Save</button></div>'+(r?'<button class="btn danger" data-act="rule-del">Delete rule</button>':''))}
async function saveRule(){var id=S.form.rule,err=$('#r-err'),fund=$('#r-fund').value,mode=$('#r-mode').value,v=num($('#r-val').value);
  if(!fund){err.textContent='Choose a fund.';return}if(!(v>0)){err.textContent='Enter a value greater than zero.';return}if(mode==='percent'&&v>100){err.textContent='A percent cannot be more than 100.';return}
  var row={fund_id:fund,mode:mode,value:r2(v)};if(id)row.active=$('#r-active').checked;
  try{var saved=id?await updateRow('salary_split',id,row):(await insertRows('salary_split',[row]))[0];
    S.splits=id?S.splits.map(function(x){return x.id===id?saved:x}):S.splits.concat(saved);closeSheet();render();toast('Saved')}catch(e){err.textContent=friendly(e)}}
async function delRule(){var id=S.form.rule;try{await deleteRow('salary_split',id);S.splits=S.splits.filter(function(x){return x.id!==id});closeSheet();render();toast('Deleted')}catch(e){toast(friendly(e))}}
function lastSalary(){var m=today().slice(0,7),sc=(S.cats||[]).filter(function(c){return c.kind==='income'&&/^salary$/i.test(String(c.name||'').trim())}).map(function(c){return c.id}),t=liveTx().filter(function(x){return x.kind==='income'&&!x.is_refund&&!x.is_adjustment&&!x.budget_only&&txMonth(x)===m&&sc.indexOf(x.category_id)>=0&&x.date<=today()}).sort(txSort)[0];return t?+t.amount_base:''}
function openApply(amount){S.form={split:true};var done=S.fmoves.some(function(m){return m.note==='Salary split'&&m.date.slice(0,7)===today().slice(0,7)});
  showSheet('<h2>Split salary</h2>'+(done?'<div class="note"><span>You already split a salary this month. Only continue if this is a second payment.</span></div>':'')+'<div class="field"><label for="sp-amt">Salary received ('+esc(base())+')</label><input type="text" id="sp-amt" class="bigamt" inputmode="decimal" value="'+esc(amount===undefined?lastSalary():amount)+'"></div>'+
   '<div class="field"><label for="sp-date">Date</label><input type="date" id="sp-date" value="'+today()+'"></div><div class="card" style="box-shadow:none" id="sp-prev"></div>'+
   '<div class="err" id="sp-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="split-save">Set money aside</button></div>');splitCalc()}
function splitPlan(sal){var items=[],tot=0;activeRules().forEach(function(r){var f=fnd(r.fund_id);if(!f||f.archived)return;var a=ruleAmt(r,sal);if(a>0){items.push({fund:f,amount:a});tot+=a}});return {items:items,total:r2(tot),rest:r2(sal-tot)}}
function splitCalc(){var el=$('#sp-prev');if(!el)return;var sal=num($('#sp-amt').value);if(!(sal>0)){el.innerHTML='<p class="muted sm">Enter the salary to see the split.</p>';return}
  var p=splitPlan(sal);el.innerHTML='<div class="list">'+p.items.map(function(i){return '<div class="row"><span class="r-main"><b>'+esc(i.fund.name)+'</b></span><span class="amt">'+money(i.amount,base())+'</span></div>'}).join('')+'<div class="row"><span class="r-main"><b>Stays free to spend</b></span><span class="amt '+(p.rest<0?'neg':'')+'">'+money(p.rest,base())+'</span></div></div>'}
async function saveSplit(){var err=$('#sp-err'),sal=num($('#sp-amt').value),date=$('#sp-date').value;
  if(!(sal>0)){err.textContent='Enter the salary amount.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){err.textContent='Choose a date.';return}
  var p=splitPlan(sal);if(!p.items.length){err.textContent='Nothing to set aside. Check your rules.';return}
  if(p.total>sal+0.001){err.textContent='Your rules add up to more than this salary.';return}
  if(p.total>freeMoney()+0.001){err.textContent='Add your salary first with +, then split it. You only have '+money(freeMoney(),base())+' free right now.';return}
  try{var saved=await insertRows('fund_moves',p.items.map(function(i){return {fund_id:i.fund.id,kind:'in',amount:i.amount,date:date,note:'Salary split'}}));S.fmoves=S.fmoves.concat(saved);closeSheet();render();toast('Set aside '+money(p.total,base(),0))}catch(e){err.textContent=friendly(e)}}

/* budgets */
function budgetRows(month){var m={};monthStats(month).cats.forEach(function(c){m[c.id]=c.amount});
  return budList().map(function(b){var lim=+b.monthly_limit,sp=m[b.category_id]||0;return {b:b,c:C(b.category_id),lim:lim,sp:r2(sp),pct:lim>0?sp/lim*100:(sp>0?999:0)}}).filter(function(x){return x.c&&!x.c.archived}).sort(function(a,b){return b.pct-a.pct})}
var bcls=function(p){return p>100?'bad':p>=80?'warn':''};
function budgetsBody(){var rows=budgetRows(S.month),lim=0,sp=0;rows.forEach(function(x){lim+=x.lim;sp+=x.sp});
  var cur=S.month===today().slice(0,7),h='<div class="pagehead">'+monthNav()+'</div>';
  if(rows.length){var left=r2(lim-sp),d=new Date(),dl=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate()+1;
    h+='<div class="card stackf"><h2>This month</h2><div class="two3"><div><small class="muted">Budgeted</small><b class="big num">'+money(lim,alCur(),0)+'</b></div><div><small class="muted">'+(left>=0?'Left':'Over by')+'</small><b class="big num '+(left<0?'neg':'')+'">'+money(Math.abs(left),alCur(),0)+'</b></div></div>'+(cur&&left>0?'<p class="sm muted">About '+money(left/dl,alCur(),0)+' a day for the rest of the month.</p>':'')+'</div>'}
  h+='<div class="card stackf"><h2>By category</h2>'+(rows.length?rows.map(function(x){return '<button class="brow" data-act="bud" data-id="'+esc(x.b.id)+'"><span class="b-top"><b>'+esc(x.c.name)+'</b><span class="num">'+money(x.sp,alCur(),0)+' / '+money(x.lim,alCur(),0)+'</span></span><div class="bar"><i class="'+bcls(x.pct)+'" style="width:'+Math.min(100,x.pct).toFixed(0)+'%"></i></div><small class="'+(x.pct>100?'neg':'muted')+'">'+(x.pct>100?'Over by '+money(x.sp-x.lim,alCur(),0):x.pct>=80?'Close to the limit · '+money(x.lim-x.sp,alCur(),0)+' left':money(x.lim-x.sp,alCur(),0)+' left')+'</small></button>'}).join(''):'<p class="muted sm">No budgets yet. Set a monthly limit for a category and the app warns you as you get close.</p>')+'<button class="btn primary" data-act="bud-add">Set a budget</button></div>'+pkSpendCard(S.month);return h}
function openBudget(id){var bl=budList(),b=id?bl.find(function(x){return x.id===id}):null;S.form={bud:id||null};
  var used=bl.map(function(x){return x.category_id}),cats=S.cats.filter(function(c){return !c.parent_id&&c.kind==='expense'&&!c.archived&&(b?c.id===b.category_id:used.indexOf(c.id)<0)});
  if(!cats.length){toast('Every category already has a budget');return}
  showSheet('<h2>'+(b?'Edit budget':'New budget')+'</h2><div class="field"><label for="b-cat">Category</label><select id="b-cat"'+(b?' disabled':'')+'>'+cats.slice().sort(function(x,y){return x.name.localeCompare(y.name)}).map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="b-lim">Monthly limit ('+esc(alCur())+')</label><input type="text" id="b-lim" class="bigamt" inputmode="decimal" value="'+(b?esc(+b.monthly_limit):'')+'"></div><p class="sm muted">Spending in its subcategories counts too. Refunds reduce it.'+(locPk()?' This is a PKR budget for Pakistan mode, kept apart from your AED budgets.':'')+'</p>'+
   '<div class="err" id="b-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="bud-save">Save</button></div>'+(b?'<button class="btn danger" data-act="bud-del">Remove budget</button>':''))}
async function saveBudget(){var id=S.form.bud,err=$('#b-err'),lim=num($('#b-lim').value);if(!(lim>0)){err.textContent='Enter a limit greater than zero.';return}
  if(locPk()){try{await pkBudSave(id?id.slice(3):$('#b-cat').value,lim);closeSheet();render();toast('Saved')}catch(e){err.textContent=friendly(e)}return}
  try{var saved;if(id)saved=await updateRow('budgets',id,{monthly_limit:r2(lim)});else saved=(await insertRows('budgets',[{category_id:$('#b-cat').value,monthly_limit:r2(lim)}]))[0];
    S.budgets=id?S.budgets.map(function(x){return x.id===id?saved:x}):S.budgets.concat(saved);closeSheet();render();toast('Saved')}catch(e){err.textContent=friendly(e)}}
async function delBudget(){var id=S.form.bud;if(locPk()){try{await pkBudSave(String(id).slice(3),0);closeSheet();render();toast('Budget removed')}catch(e){toast(friendly(e))}return}try{await deleteRow('budgets',id);S.budgets=S.budgets.filter(function(x){return x.id!==id});closeSheet();render();toast('Budget removed')}catch(e){toast(friendly(e))}}
function spentIn(topId,month){var c=monthStats(month).cats.find(function(x){return x.id===topId});return c?c.amount:0}
function budgetNote(row,before){var t=top(row.category_id);if(!t||locVal(row)===null)return '';var b=budList().find(function(x){return x.category_id===t.id});if(!b)return '';
  var lim=+b.monthly_limit,after=spentIn(t.id,txMonth(row));
  if(before<=lim&&after>lim)return t.name+' is over budget by '+money(after-lim,alCur(),0);
  if(before<lim*0.8&&after>=lim*0.8&&after<=lim)return t.name+' is at '+Math.round(after/lim*100)+'% of its budget';
  var el=elapsedPct();if(txMonth(row)===today().slice(0,7)&&after<lim*0.8&&after/lim*100>el+10&&before/lim*100<=el+10&&after/lim>=0.3)return t.name+' is going faster than the month: '+Math.round(after/lim*100)+'% used, '+Math.round(el)+'% of the month gone';return ''}
function homePlanBits(){var h='',em=emergency();
  var el=elapsedPct(),al=budgetRows(today().slice(0,7)).filter(function(x){return x.pct>=80||(x.pct>=30&&x.pct>el+10)});
  if(al.length)h+='<div class="note'+(al.some(function(x){return x.pct>100})?' bad':'')+'" id="budalert"><span class="tic t-'+(al.some(function(x){return x.pct>100})?'r':'a')+'">'+ico('alert',20)+'</span><span class="alt">'+al.slice(0,3).map(function(x){return x.pct>100?'<b>'+esc(x.c.name)+'</b> is over budget by '+money(x.sp-x.lim,alCur(),0):'<b>'+esc(x.c.name)+'</b> '+(x.pct>=80?'is at '+Math.round(x.pct)+'% of its budget':'is going faster than the month: '+Math.round(x.pct)+'% used, '+Math.round(el)+'% of the month gone')}).join('<br>')+'</span><button class="btn" data-act="goplan" data-v="budgets">View</button></div>';
  if(em&&em.months!=null)h+='<button class="card emcard" data-act="goplan" data-v="funds"><span class="emtop"><span class="tic t-g">'+ico('shield',20)+'</span><span class="r-main"><small>EMERGENCY FUND</small><b>'+(em.months>=em.goal?'Covers '+em.months.toFixed(1)+' months (goal '+em.goal+')':em.months.toFixed(1)+' of '+em.goal+' months covered')+'</b></span><span class="amt"><small>Saved</small>'+money(em.bal,base(),0)+'</span></span><span class="bar thin"><i style="width:'+Math.max(2,Math.min(100,em.months/Math.max(1,em.goal)*100)).toFixed(1)+'%"></i></span></button>';
  return h}
var PACT={
  ptab:function(t){S.ptab=t.dataset.v;render()},goplan:function(t){S.ptab=t.dataset.v;go('plan')},noop:function(){},
  'fund-add':function(){openFundEdit(null)},fund:function(t){openFund(t.dataset.id)},'fund-edit':function(t){openFundEdit(t.dataset.id)},'fund-save':function(){saveFund()},
  'fe-kind':function(t){S.form.kind=t.dataset.v;document.querySelectorAll('[data-act=fe-kind]').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});var em=t.dataset.v==='emergency';$('#fe-emw').style.opacity=em?'':'.45';$('#fe-months').disabled=!em},
  'fund-archive':function(t){archiveFund(t.dataset.id)},fm:function(t){openFundMove(t.dataset.v)},'fm-save':function(){saveFundMove()},'fmove-del':function(t){delFundMove(t.dataset.id,t)},
  'rule-add':function(){openRule(null)},rule:function(t){openRule(t.dataset.id)},'rule-save':function(){saveRule()},'rule-del':function(){delRule()},
  'split-open':function(){openApply()},'split-save':function(){saveSplit()},
  'bud-add':function(){openBudget(null)},bud:function(t){openBudget(t.dataset.id)},'bud-save':function(){saveBudget()},'bud-del':function(){delBudget()}
};

