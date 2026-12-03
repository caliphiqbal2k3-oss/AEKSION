/* ---------- v9: import, statement paste, afford, zakat numbers, restore ---------- */
function readFileText(f){return f.text?f.text():new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(String(r.result))};r.onerror=no;r.readAsText(f)})}
function parseCsv(t){t=String(t||'').replace(/^﻿/,'');var rows=[],row=[],cur='',q=false,i,c;
  for(i=0;i<t.length;i++){c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cur);cur='';if(row.length>1||row[0]!=='')rows.push(row);row=[]}
    else cur+=c}
  row.push(cur);if(row.length>1||row[0]!=='')rows.push(row);return rows}
function isoDate(s){s=String(s||'').trim();var m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/);if(m)return m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);return ''}
var IMP_NOTE='Imported from budget app';
function expTops(){return S.cats.filter(function(c){return c.kind==='expense'&&!c.archived}).sort(function(a,b){return catLabel(a.id)<catLabel(b.id)?-1:1})}
function xCatOpts(kind,sel,extra){var l=S.cats.filter(function(c){return c.kind===kind&&!c.archived}).sort(function(a,b){return catLabel(a.id)<catLabel(b.id)?-1:1});
  return (extra||'')+'<option value=""'+(!sel?' selected':'')+'>No category</option>'+l.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(catLabel(c.id))+'</option>'}).join('')}
function guessCat(name){var n=String(name).toLowerCase(),b=S.cats.find(function(c){return c.kind==='expense'&&!c.archived&&!c.parent_id&&c.name.toLowerCase()===n});
  if(!b)b=S.cats.find(function(c){return c.kind==='expense'&&!c.archived&&c.name.toLowerCase()===n});return b?b.id:''}
function existingKeys(){var m={};liveTx().forEach(function(t){var k=t.date+'|'+r2(t.amount)+'|'+String(t.description||'').toLowerCase()+'|'+t.account_id;m[k]=(m[k]||0)+1});return m}
function oneAccOpts(sel,baseOnly){return activeAccounts().filter(function(a){return !baseOnly||a.currency===base()}).map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===sel?' selected':'')+'>'+esc(a.name)+' ('+esc(a.currency)+')</option>'}).join('')}
async function insertChunks(t,rows){var out=[];for(var i=0;i<rows.length;i+=200)out=out.concat(await insertRows(t,rows.slice(i,i+200)));return out}

/* --- import from the budget app --- */
function openImport(){S.imp=null;
  showSheet('<h2>Import from budget app</h2><p class="sm muted">In the budget app, tap <b>Download my history</b>. Then choose that file here. Your past expenses are added as records, with categories you pick. Your account balance stays as it is.</p>'+
   '<div class="field"><label for="imp-file">Choose the file</label><input type="file" id="imp-file" accept=".csv,text/csv,text/plain" data-chg="imp-file"></div>'+
   '<div class="field"><label for="imp-text">Or paste the file contents here</label><textarea id="imp-text" rows="4" placeholder="Date,Person,Month,Category,..." style="width:100%"></textarea></div>'+
   '<div class="err" id="imp-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="imp-read">Read it</button></div>')}
function impParse(text){
  var rows=parseCsv(text);if(rows.length<2)return {err:'That file has no rows.'};
  var h=rows[0].map(function(x){return String(x).trim().toLowerCase()}),ix=function(re){for(var i=0;i<h.length;i++)if(re.test(h[i]))return i;return -1};
  var d=ix(/^date/),c=ix(/^category/),a=ix(/^amount/),n=ix(/^desc|^note/),m=ix(/^meal/),p=ix(/^person/);
  if(d<0||c<0||a<0)return {err:'This does not look like the budget app history file. It needs Date, Category and Amount columns.'};
  var out=[],bad=0,persons=[];
  rows.slice(1).forEach(function(r){var date=isoDate(r[d]),amt=num(r[a]);if(!date||!(amt>0)){bad++;return}
    var who=p>=0?String(r[p]||'').trim():'';if(who&&persons.indexOf(who)<0)persons.push(who);
    out.push({date:date,cat:String(r[c]||'Other').trim()||'Other',meal:m>=0?String(r[m]||'').trim():'',desc:n>=0?String(r[n]||'').trim():'',amt:r2(amt),who:who})});
  if(!out.length)return {err:'No usable rows were found.'};
  return {rows:out,bad:bad,persons:persons}}
async function impRead(){var err=$('#imp-err'),f=$('#imp-file').files&&$('#imp-file').files[0],t=$('#imp-text').value;
  try{if(f)t=await readFileText(f)}catch(e){err.textContent='Could not read that file.';return}
  if(!String(t||'').trim()){err.textContent='Choose the file or paste its contents first.';return}
  var r=impParse(t);if(r.err){err.textContent=r.err;return}
  r.person=r.persons.length>1?'':(r.persons[0]||'');S.imp=r;impReview()}
function impRows(){var r=S.imp;return r.rows.filter(function(x){return !r.person||x.who===r.person})}
function impReview(){var r=S.imp,rows=impRows(),keys=existingKeys(),acc0=activeAccounts().filter(function(a){return a.currency===base()});
  if(!acc0.length){showSheet('<h2>Import</h2><p class="muted">Add an account in '+esc(base())+' first. The budget app amounts are in '+esc(base())+'.</p><button class="btn" data-act="close">Close</button>');return}
  var need=r.persons.length>1&&!r.person;
  var h='<h2>Check before importing</h2>';
  if(r.persons.length>1)h+='<div class="field"><label for="imp-who">This file has several people. Whose expenses are yours?</label><select id="imp-who" data-chg="imp-who"><option value="">Choose…</option>'+r.persons.map(function(p){return '<option'+(p===r.person?' selected':'')+'>'+esc(p)+'</option>'}).join('')+'</select></div>';
  if(need){showSheet(h+'<div class="actions"><button class="btn" data-act="close">Cancel</button></div>');return}
  var groups={},dup=0,used={};rows.forEach(function(x){var g=groups[x.cat]||(groups[x.cat]={n:0,sum:0});g.n++;g.sum+=x.amt;
    var k=x.date+'|'+x.amt+'|'+(x.desc||x.cat+(x.meal?' – '+x.meal:'')).toLowerCase()+'|';var any=Object.keys(keys).some(function(kk){return kk.indexOf(k)===0&&(keys[kk]-(used[kk]||0))>0&&(used[kk]=(used[kk]||0)+1)});if(any)dup++});
  var dates=rows.map(function(x){return x.date}).sort(),total=r2(rows.reduce(function(s,x){return s+x.amt},0));
  h+='<p class="muted">'+rows.length+' expenses from '+fmtDay(dates[0])+' to '+fmtDay(dates[dates.length-1])+', total <b>'+money(total,base())+'</b>.'+(dup?' '+dup+' look like they are already in the app and will be skipped.':'')+(r.bad?' '+r.bad+' rows were unreadable and skipped.':'')+'</p>';
  h+='<div class="field"><label for="imp-acc">Add them to which account?</label><select id="imp-acc">'+oneAccOpts('',true)+'</select></div>';
  h+='<div class="lbl" style="margin:6px 0">Where should each budget app category go?</div><div class="stackf">'+Object.keys(groups).sort().map(function(k,i){var g=groups[k],gu=guessCat(k);
    return '<div class="field"><label for="imp-c'+i+'">'+esc(k)+' · '+g.n+' · '+money(g.sum,base(),0)+'</label><select id="imp-c'+i+'" data-cat="'+esc(k)+'">'+xCatOpts('expense',gu,'<option value="__new"'+(gu?'':' selected')+'>Create “'+esc(k)+'”</option><option value="__skip">Do not import these</option>').replace(/<option value="" selected>/,'<option value="">')+'</select></div>'}).join('')+'</div>';
  h+='<div class="seg" role="group" aria-label="Balance"><button data-act="imp-bal" data-v="keep" aria-pressed="'+(r.keep!==false)+'">Keep my balance as it is</button><button data-act="imp-bal" data-v="take" aria-pressed="'+(r.keep===false)+'">Take from balance</button></div>';
  h+='<p class="sm muted">'+(r.keep===false?'Your account balance will go down by the total, as if you spent it now.':'Recommended. These were spent in the past, so your balance already reflects them. A small balance-fix entry keeps the total unchanged.')+'</p>';
  h+='<div class="err" id="imp-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="imp-go" id="imp-go">Import '+(rows.length-dup)+'</button></div>';
  showSheet(h)}
async function impGo(){var r=S.imp,rows=impRows(),err=$('#imp-err'),btn=$('#imp-go'),accId=$('#imp-acc').value,map={},sels=document.querySelectorAll('#sheet select[data-cat]');
  sels.forEach(function(s){map[s.dataset.cat]=s.value});btn.disabled=true;btn.textContent='Importing…';
  try{
    var keys=existingKeys(),made={},list=[];
    for(var k in map){if(map[k]==='__new'&&rows.some(function(x){return x.cat===k})){var ex=S.cats.find(function(c){return c.kind==='expense'&&!c.parent_id&&c.name.toLowerCase()===k.toLowerCase()});
      if(ex)made[k]=ex.id;else{var ins=await insertRows('categories',[{name:k,kind:'expense',sort:S.cats.filter(function(c){return !c.parent_id&&c.kind==='expense'}).length}]);S.cats=S.cats.concat(ins);made[k]=ins[0].id}}}
    rows.forEach(function(x){var m=map[x.cat];if(m==='__skip')return;var cid=m==='__new'?made[x.cat]:(m||null);
      var desc=(x.desc||x.cat+(x.meal?' – '+x.meal:'')).slice(0,120),key=x.date+'|'+x.amt+'|'+desc.toLowerCase()+'|'+accId;
      if(keys[key]>0){keys[key]--;return}
      list.push({kind:'expense',account_id:accId,amount:x.amt,rate:1,date:x.date,description:desc,notes:IMP_NOTE+(x.meal&&x.desc?' · '+x.meal:''),is_refund:false,is_adjustment:false,to_account_id:null,to_amount:null,category_id:cid})});
    if(!list.length){err.textContent='Nothing new to import. Everything is already in the app.';btn.disabled=false;btn.textContent='Import';return}
    var saved=await insertChunks('transactions',list),total=r2(list.reduce(function(s,x){return s+x.amount},0));S.tx=S.tx.concat(saved);
    if(r.keep!==false){var fix=await insertRows('transactions',[{kind:'income',account_id:accId,amount:total,rate:1,date:today(),description:'Import balance fix',notes:'Keeps your balance unchanged after importing '+list.length+' past expenses',is_refund:false,is_adjustment:true}]);S.tx=S.tx.concat(fix)}
    S.imp=null;closeSheet();render();toast('Imported '+list.length+' expenses')}
  catch(e){err.textContent=friendly(e)+' If it stopped half way, run the import again. Repeats are skipped.';btn.disabled=false;btn.textContent='Try again'}}

/* --- paste bank statement lines --- */
var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function pad2(n){return ('0'+n).slice(-2)}
function fixYear(y,m,d){var t=today(),yy=y,s=yy+'-'+pad2(m)+'-'+pad2(d);if(s>t){var prev=(yy-1)+'-'+pad2(m)+'-'+pad2(d);var lim=new Date();lim.setDate(lim.getDate()+1);if(s>lim.toLocaleDateString('en-CA'))s=prev}return s}
function stmLine(line){
  var s=line.replace(/\b(AED|PKR|USD|EUR|GBP)\b/gi,' '),date='',m;
  if(m=s.match(/(\d{4})-(\d{2})-(\d{2})/)){date=m[0];s=s.replace(m[0],' ')}
  else if(m=s.match(/(^|[^\d.])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/)){var d=+m[2],mo=+m[3],y=m[4]?+m[4]:null;if(y&&y<100)y+=2000;if(mo>=1&&mo<=12&&d>=1&&d<=31){date=y?y+'-'+pad2(mo)+'-'+pad2(d):fixYear(new Date().getFullYear(),mo,d);s=s.replace(m[0],m[1]+' ')}}
  else if(m=s.match(/(^|[^\d.])(\d{1,2})[.\-](\d{1,2})[.\-](\d{4})(?!\d)/)){var d2=+m[2],mo2=+m[3];if(mo2>=1&&mo2<=12&&d2>=1&&d2<=31){date=m[4]+'-'+pad2(mo2)+'-'+pad2(d2);s=s.replace(m[0],m[1]+' ')}}
  if(!date&&(m=s.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?(?:\s+(\d{4}))?/))&&MON[m[2].toLowerCase()]){var y2=m[3]?+m[3]:null;date=y2?y2+'-'+pad2(MON[m[2].toLowerCase()])+'-'+pad2(+m[1]):fixYear(new Date().getFullYear(),MON[m[2].toLowerCase()],+m[1]);s=s.replace(m[0],' ')}
  if(!date)return null;
  var toks=[],re=/([-+(]?)\s?(\d[\d,]*(?:\.\d{1,2})?)\)?\s*(CR|DR)?/gi,t;
  while(t=re.exec(s))toks.push({raw:t[0],sign:t[1],val:num(t[2]),dec:/\./.test(t[2]),tag:(t[3]||'').toUpperCase()});
  var pick=toks.filter(function(x){return x.dec})[0]||toks[toks.length-1];if(!pick||!(pick.val>0))return null;
  var rest=s.replace(pick.raw,' ').replace(/\s+/g,' ').replace(/^[\s,;|\-–]+|[\s,;|\-–]+$/g,'').slice(0,120);
  if(/\b(opening|closing|balance|total)\b/i.test(rest)&&!/\w{4,}/.test(rest.replace(/balance|opening|closing|total/gi,'')))return null;
  var kind=(pick.tag==='CR'||pick.sign==='+')?'income':'expense';
  return {date:date,desc:rest||'Statement entry',amt:r2(pick.val),kind:kind}}
function openStatement(){S.stm=null;
  showSheet('<h2>Paste from bank statement</h2><p class="sm muted">Paste lines from your bank app or statement, one entry per line. For example: <i>12/11 CARREFOUR 45.50</i> or <i>2026-11-12, Salary, +9000</i>. Minus or no sign is spending. A plus sign or CR is money received. You check everything before it is saved.</p>'+
   '<div class="field"><label for="stm-acc">Account</label><select id="stm-acc">'+oneAccOpts('',false)+'</select></div>'+
   '<div class="field"><label for="stm-text">Lines</label><textarea id="stm-text" rows="8" style="width:100%"></textarea></div>'+
   '<div class="err" id="stm-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="stm-read">Read lines</button></div>')}
function stmRead(){var a=$('#stm-acc').value,t=$('#stm-text').value,err=$('#stm-err'),rows=[],skipped=0;
  t.split(/\r?\n/).forEach(function(l){if(!l.trim())return;var r=stmLine(l);if(r)rows.push(r);else skipped++});
  if(!rows.length){err.textContent='No lines could be read. Each line needs a date and an amount.';return}
  var hist={};liveTx().sort(function(x,y){return x.date<y.date?1:-1}).forEach(function(x){if(x.category_id&&x.description){var k=x.kind+'|'+x.description.toLowerCase();if(!hist[k])hist[k]=x.category_id}});
  var keys=existingKeys();
  rows.forEach(function(r){r.cat=hist[r.kind+'|'+r.desc.toLowerCase()]||'';var k=r.date+'|'+r.amt+'|'+r.desc.toLowerCase()+'|'+a;r.dup=keys[k]>0;if(r.dup)keys[k]--;r.on=!r.dup});
  S.stm={acc:a,rows:rows,skipped:skipped};stmReview()}
function stmRead2(){var q=S.stm;if(!q)return;document.querySelectorAll('#sheet [data-si]').forEach(function(e){var r=q.rows[+e.dataset.si];if(e.dataset.f==='on')r.on=e.checked;else if(e.dataset.f==='cat')r.cat=e.value})}
function stmReview(){var q=S.stm,a=acc(q.acc);
  var h='<h2>Check these entries</h2><p class="sm muted">'+q.rows.length+' lines read'+(q.skipped?', '+q.skipped+' could not be read':'')+'. Account: <b>'+esc(a.name)+'</b>. Untick any you do not want. Possible repeats are unticked.</p><div class="list">';
  q.rows.forEach(function(r,i){h+='<div class="row" style="align-items:flex-start;flex-wrap:wrap;gap:8px"><label style="display:flex;gap:10px;align-items:flex-start;flex:1;min-width:0"><input type="checkbox" data-si="'+i+'" data-f="on"'+(r.on?' checked':'')+' style="margin-top:4px"><span class="r-main"><b>'+esc(r.desc)+(r.dup?' <span class="pill">already added?</span>':'')+'</b><small>'+fmtDay(r.date)+'</small></span></label><span class="amt '+(r.kind==='income'?'pos':'')+'">'+(r.kind==='income'?'+':'−')+money(r.amt,a.currency)+'</span><select data-si="'+i+'" data-f="cat" aria-label="Category" style="flex-basis:100%">'+xCatOpts(r.kind,r.cat)+'</select><button class="chip" data-act="stm-kind" data-i="'+i+'">'+(r.kind==='income'?'Change to spending':'Change to money received')+'</button></div>'});
  h+='</div><div class="err" id="stm-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="stm-go" id="stm-go">Save the ticked entries</button></div>';
  showSheet(h)}
async function stmGo(){stmRead2();var q=S.stm,a=acc(q.acc),err=$('#stm-err'),btn=$('#stm-go'),rate=rateFor(a.currency);
  if(!rate){err.textContent='Set the '+a.currency+' exchange rate in Settings first.';return}
  var list=q.rows.filter(function(r){return r.on}).map(function(r){return {kind:r.kind,account_id:a.id,amount:r.amt,rate:rate,date:r.date,description:r.desc,notes:'Pasted from statement',is_refund:false,is_adjustment:false,to_account_id:null,to_amount:null,category_id:r.cat||null}});
  if(!list.length){err.textContent='Nothing is ticked.';return}
  btn.disabled=true;btn.textContent='Saving…';
  try{S.tx=S.tx.concat(await insertChunks('transactions',list));S.stm=null;closeSheet();render();toast('Saved '+list.length+(list.length===1?' entry':' entries'))}
  catch(e){err.textContent=friendly(e);btn.disabled=false;btn.textContent='Try again'}}

/* --- can I afford this? --- */
function daysLeftInMonth(){var d=new Date(),e=new Date(d.getFullYear(),d.getMonth()+1,0);return e.getDate()-d.getDate()+1}
function openAfford(){S.form={};
  showSheet('<h2>Can I afford this?</h2><p class="sm muted">Type the price. The app checks it against the money that is really free to spend: your accounts, minus your funds, minus bills still due this month.</p>'+
   '<div class="field"><label for="af-amt">Price ('+esc(base())+')</label><input type="text" id="af-amt" class="bigamt" inputmode="decimal" placeholder="0" autocomplete="off"></div><div id="af-out" class="stackf"></div>'+
   '<div class="actions"><button class="btn" data-act="close">Close</button><button class="btn primary" data-act="afford-add">Add as expense</button></div>');$('#af-amt').focus()}
function affordCalc(){var p=num($('#af-amt').value),o=$('#af-out'),tb=totalBase(balances()),ft=fundsTotal(),ub=upcomingBills(),safe=r2(tb.sum-ft-ub-amanaHeld());
  if(!(p>0)){o.innerHTML='<p class="muted">Cash in hand after bills: <b>'+money(safe,base(),0)+'</b></p>';return}
  var left=r2(safe-p),dl=daysLeftInMonth(),cls,msg;
  if(p>tb.sum-ub-amanaHeld()){cls='note bad';msg='<b>No.</b> This is more than you have, even if you used your funds. Your own money in accounts is '+money(r2(tb.sum-amanaHeld()),base(),0)+' and bills due this month are '+money(ub,base(),0)+'.'}
  else if(left<0){cls='note bad';msg='<b>Not without touching your funds.</b> It would use '+money(-left,base(),0)+' of money you set aside in funds.'}
  else if(left<safe*0.15||left<50){cls='note';msg='<b>Yes, but it is tight.</b> You would have '+money(left,base(),0)+' left to spend.'}
  else{cls='note good';msg='<b>Yes.</b> You would still have '+money(left,base(),0)+' left to spend.'}
  var per=left>0?'<p class="sm muted">That is about '+money(left/dl,base(),0)+' a day for the '+dl+' days left this month.</p>':'';
  o.innerHTML='<div class="'+cls+'"'+(cls==='note good'?' style="background:var(--accent-soft);border-color:var(--accent)"':'')+'><span>'+msg+'</span></div>'+per+'<p class="sm muted">Cash in hand after bills '+money(safe,base(),0)+'. After this '+money(left,base(),0)+'.</p>'}

/* --- zakat numbers --- */
function zakatData(){var b=balances(),w=worth(),rows=[];
  activeAccounts().forEach(function(a){var r=rateFor(a.currency);rows.push({g:'Money in accounts',n:a.name+(a.currency!==base()?' ('+a.currency+')':''),v:r2((b[a.id]||0)*(r||0))})});
  if(amanaHeld()>0)rows.push({g:'Money in accounts',n:'Held for others (not your money)',v:-r2(amanaHeld())});
  openInvs().forEach(function(v){rows.push({g:'Investments (current value)',n:v.name||v.symbol||'Investment',v:r2((+v.quantity||0)*(+v.current_price||0))})});
  S.assets.forEach(function(a){rows.push({g:'Other things you own',n:a.name,v:r2(+a.value||0)})});
  S.loans.filter(function(l){return l.direction==='lent'&&!isAmana(l)&&loanLeft(l)>0}).forEach(function(l){rows.push({g:'Owed to you',n:l.person||'Loan',v:r2(loanLeft(l))})});
  S.debts.forEach(function(d){rows.push({g:'Debts you owe',n:d.name,v:r2(+d.balance||0),neg:true})});
  S.loans.filter(function(l){return l.direction!=='lent'&&!isAmana(l)&&loanLeft(l)>0}).forEach(function(l){rows.push({g:'Debts you owe',n:l.person||'Loan',v:r2(loanLeft(l)),neg:true})});
  return {rows:rows,w:w}}
function openZakat(){var z=zakatData(),w=z.w,groups={},order=[];z.rows.forEach(function(r){if(!groups[r.g]){groups[r.g]=[];order.push(r.g)}groups[r.g].push(r)});
  var h='<h2>Zakat numbers</h2><p class="sm muted">As of '+fmtDay(today())+'. These are only your totals. The app does not decide what counts for Zakat. You work that out yourself.</p>';
  order.forEach(function(g){var l=groups[g],sum=r2(l.reduce(function(s,x){return s+x.v},0));h+='<div class="card"><h2>'+esc(g)+' · '+money(sum,base(),0)+'</h2><div class="list">'+l.map(function(x){return '<div class="row"><span class="r-main"><b>'+esc(x.n)+'</b></span><span class="amt">'+money(x.v,base(),0)+'</span></div>'}).join('')+'</div></div>'});
  h+='<div class="card"><div class="row"><span class="r-main"><b>All you own</b></span><span class="amt">'+money(w.assets,base(),0)+'</span></div><div class="row"><span class="r-main"><b>Debts</b></span><span class="amt">'+money(w.liab,base(),0)+'</span></div><div class="row"><span class="r-main"><b>Left after debts</b></span><span class="amt">'+money(w.netWorth,base(),0)+'</span></div></div>';
  if(S.funds.length)h+='<p class="sm muted">Money in your funds ('+money(fundsTotal(),base(),0)+') is already inside your account balances. It is not counted twice.</p>';
  h+='<div class="actions"><button class="btn" data-act="close">Close</button><button class="btn primary" data-act="zakat-copy">Copy numbers</button></div>';showSheet(h)}
function zakatText(){var z=zakatData(),w=z.w,t='Zakat numbers as of '+today()+' ('+base()+')\n';var last='';z.rows.forEach(function(r){if(r.g!==last){t+='\n'+r.g+'\n';last=r.g}t+='  '+r.n+': '+plain(r.v,0)+'\n'});
  return t+'\nAll you own: '+plain(w.assets,0)+'\nDebts: '+plain(w.liab,0)+'\nLeft after debts: '+plain(w.netWorth,0)}
async function zakatCopy(){var t=zakatText();try{await navigator.clipboard.writeText(t);toast('Copied')}catch(e){download('zakat-numbers-'+today()+'.txt',t,'text/plain');toast('File downloaded')}}

/* --- restore from backup (adds what is missing, never deletes) --- */
var RST=[['accounts','accounts'],['categories','categories'],['funds','funds'],['investments','investments'],['other_assets','assets'],['debts','liabilities'],['loans','loans'],['recurring','recurring'],['transactions','transactions'],['fund_moves','fund_moves'],['budgets','budgets'],['salary_split','salary_split'],['loan_payments','loan_payments'],['loan_extras','loan_extras'],['loan_receipts','loan_receipts'],['net_worth_history','net_worth_snapshots']];
function openRestore(){S.rst=null;showSheet('<h2>Restore from backup</h2><p class="sm muted">Choose a backup file you exported earlier. The app only <b>adds what is missing</b>. It never changes or deletes what you already have, so it is safe to run twice.</p><div class="field"><label for="rst-file">Backup file (.json)</label><input type="file" id="rst-file" accept=".json,application/json" data-chg="rst-file"></div><div class="err" id="rst-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button></div>')}
function rstHave(key){var m={accounts:S.accounts,categories:S.cats,funds:S.funds,investments:S.invs,other_assets:S.assets,debts:S.debts,loans:S.loans,recurring:S.recs,transactions:S.tx,fund_moves:S.fmoves,budgets:S.budgets,salary_split:S.splits,loan_payments:S.lpay,loan_extras:S.lex,loan_receipts:S.lrc,net_worth_history:S.snaps};return m[key]||[]}
async function rstRead(f){var err=$('#rst-err'),d;try{d=JSON.parse(await readFileText(f))}catch(e){err.textContent='That is not a readable backup file.';return}
  if(d&&(d.app==='aeksion'||d.app==='finance-control-centre')&&d.encrypted){S.rstEnc=d;showSheet('<h2>Restore from backup</h2><p class="sm muted">This backup is locked. Type the backup password you chose when you made it.</p><div class="field"><label for="rst-pw">Backup password</label><input type="password" id="rst-pw" autocomplete="current-password" autocapitalize="off" autocorrect="off"></div><div class="err" id="rst-err" role="alert"></div><div class="actions"><button class="btn primary" id="rst-dec" data-act="rst-dec">Unlock</button><button class="btn" data-act="close">Cancel</button></div>');return}
  rstShow(d)}
async function rstDec(){var o=S.rstEnc,err=$('#rst-err'),btn=$('#rst-dec'),pw=($('#rst-pw')||{}).value||'';if(!o)return;if(!pw){err.textContent='Type the password first.';return}
  btn.disabled=true;btn.textContent='Unlocking\u2026';var d;
  try{d=JSON.parse(await bkDecrypt(o,pw))}catch(e){err.textContent='Wrong password, or the file was changed. Try again.';btn.disabled=false;btn.textContent='Unlock';return}
  S.rstEnc=null;rstShow(d)}
function rstShow(d){var err=$('#rst-err');if(!d||d.app!=='aeksion'&&d.app!=='finance-control-centre'){err.textContent='This is not a backup from this app.';return}
  var plan=[],n=0;RST.forEach(function(p){var inFile=Array.isArray(d[p[0]])?d[p[0]]:[],have={};rstHave(p[0]).forEach(function(x){have[x.id]=1});var add=inFile.filter(function(x){return x&&x.id&&!have[x.id]});plan.push({key:p[0],table:p[1],total:inFile.length,add:add.length});n+=add.length});
  S.rst={d:d,plan:plan};
  var names={accounts:'accounts',categories:'categories',funds:'funds',investments:'investments',other_assets:'other assets',debts:'debts',loans:'loans',recurring:'recurring items',transactions:'entries',fund_moves:'fund moves',budgets:'budgets',salary_split:'salary split rows',loan_payments:'loan payments',loan_extras:'extra charges',loan_receipts:'receipt records',net_worth_history:'net worth months'};
  showSheet('<h2>Restore from backup</h2><p class="muted">Backup from '+esc(String(d.exported_at||'').slice(0,10))+'. '+(n?'It will add <b>'+n+'</b> missing items:':'Everything in this file is already in the app.')+'</p><div class="list">'+plan.filter(function(p){return p.total}).map(function(p){return '<div class="row"><span class="r-main"><b>'+names[p.key]+'</b></span><span class="amt">'+p.add+' of '+p.total+'</span></div>'}).join('')+'</div><div class="err" id="rst-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button>'+(n?'<button class="btn primary" data-act="rst-go" id="rst-go">Add missing data</button>':'')+'</div>')}
async function rstGo(){var d=S.rst.d,err=$('#rst-err'),btn=$('#rst-go');btn.disabled=true;btn.textContent='Restoring…';
  try{
    var map={};/* old id -> id in this app */
    var clean=function(r){var o=Object.assign({},r);delete o.user_id;delete o.amount_base;delete o.created_at;return o};
    var haveIds=function(key){var h={};rstHave(key).forEach(function(x){h[x.id]=1});return h};
    /* accounts: match by id, else by name+currency */
    var accIds=haveIds('accounts');(d.accounts||[]).forEach(function(a){if(accIds[a.id])map[a.id]=a.id;else{var m=S.accounts.find(function(x){return x.name===a.name&&x.currency===a.currency});if(m)map[a.id]=m.id}});
    var addA=(d.accounts||[]).filter(function(a){return !map[a.id]});if(addA.length){await insertChunks('accounts',addA.map(clean));addA.forEach(function(a){map[a.id]=a.id})}
    /* categories: parents first, match by id or name+kind */
    var catIds=haveIds('categories'),cats=d.categories||[];cats.forEach(function(c){if(catIds[c.id])map[c.id]=c.id});
    var pending=cats.filter(function(c){return !map[c.id]});
    for(var pass=0;pass<3&&pending.length;pass++){var ready=pending.filter(function(c){return !c.parent_id||map[c.parent_id]});var toAdd=[];
      ready.forEach(function(c){var par=c.parent_id?map[c.parent_id]:null,m=S.cats.find(function(x){return x.name===c.name&&x.kind===c.kind&&(x.parent_id||null)===par});if(m)map[c.id]=m.id;else toAdd.push(c)});
      if(toAdd.length){await insertChunks('categories',toAdd.map(function(c){var o=clean(c);o.parent_id=c.parent_id?map[c.parent_id]:null;return o}));toAdd.forEach(function(c){map[c.id]=c.id})}
      pending=pending.filter(function(c){return !map[c.id]})}
    var fk=function(r,cols){cols.forEach(function(k){if(r[k]&&map[r[k]])r[k]=map[r[k]]});return r};
    var step=async function(key,table,cols){var have=haveIds(key),rows=(d[key]||[]).filter(function(x){return x&&x.id&&!have[x.id]}).map(function(x){return fk(clean(x),cols)});if(table==='transactions'&&!S.loansOk)rows.forEach(function(r){delete r.loan_id});if(rows.length)await insertChunks(table,rows);rows.forEach(function(x){map[x.id]=x.id})};
    await step('funds','funds',[]);await step('investments','investments',[]);await step('other_assets','assets',[]);await step('debts','liabilities',[]);
    if(S.loansOk){await step('loans','loans',[])}
    if(S.recsOk){await step('recurring','recurring',['account_id','to_account_id','category_id'])}
    await step('transactions','transactions',['account_id','to_account_id','category_id']);
    await step('fund_moves','fund_moves',[]);
    var bud=(d.budgets||[]).filter(function(b){return !S.budgets.some(function(x){return x.id===b.id})}).map(function(b){return fk(clean(b),['category_id'])}).filter(function(b){return !S.budgets.some(function(x){return x.category_id===b.category_id})});if(bud.length)await insertChunks('budgets',bud);
    await step('salary_split','salary_split',[]);
    if(S.loansOk)await step('loan_payments','loan_payments',[]);if(S.xOk){await step('loan_extras','loan_extras',[]);await step('loan_receipts','loan_receipts',[])}
    var months={};S.snaps.forEach(function(s){months[s.month]=1});var sn=(d.net_worth_history||[]).filter(function(s){return !months[s.month]}).map(clean);if(sn.length)await insertChunks('net_worth_snapshots',sn);
    S.rst=null;closeSheet();await startApp();S.view='settings';render();toast('Backup restored')}
  catch(e){err.textContent=friendly(e)+' Nothing was deleted. You can run the restore again.';btn.disabled=false;btn.textContent='Try again'}}

var XACT={
  import:function(){openImport()},'imp-read':function(){impRead()},'imp-go':function(){impGo()},
  'imp-bal':function(t){S.imp.keep=t.dataset.v==='keep';var a=$('#imp-acc').value,m={};document.querySelectorAll('#sheet select[data-cat]').forEach(function(s){m[s.dataset.cat]=s.value});impReview();$('#imp-acc').value=a;document.querySelectorAll('#sheet select[data-cat]').forEach(function(s){if(m[s.dataset.cat]!=null)s.value=m[s.dataset.cat]})},
  statement:function(){openStatement()},'stm-read':function(){stmRead()},'stm-go':function(){stmGo()},
  'stm-kind':function(t){stmRead2();var r=S.stm.rows[+t.dataset.i];r.kind=r.kind==='income'?'expense':'income';r.cat='';var s=$('#sheet').scrollTop;stmReview();$('#sheet').scrollTop=s},
  afford:function(){openAfford()},'afford-add':function(){var v=$('#af-amt').value;closeSheet();if(!activeAccounts().length){toast('Add an account first');return}openTx(null);var el=$('#f-amount');if(el&&num(v)>0)el.value=String(num(v))},
  zakat:function(){openZakat()},'zakat-copy':function(){zakatCopy()},
  'restore-backup':function(){openRestore()},'rst-go':function(){rstGo()}
};
document.addEventListener('change',function(e){var t=e.target;if(!t||!t.dataset)return;
  if(t.dataset.chg==='imp-file'&&t.files&&t.files[0]){impRead()}
  else if(t.dataset.chg==='rst-file'&&t.files&&t.files[0]){rstRead(t.files[0])}
  else if(t.dataset.chg==='imp-who'){S.imp.person=t.value;impReview()}});
document.addEventListener('input',function(e){if(e.target&&e.target.id==='af-amt')affordCalc()});

