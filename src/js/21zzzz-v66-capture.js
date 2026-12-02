/* v66: captured payments. A Shortcut (or a file) adds payments to a To review list; he accepts, declines or splits them. */
var CAP_SQL="-- Finance Control Centre: captured payments (run once in Supabase SQL Editor)\n-- A review list for payments caught by an iPhone Shortcut, plus a secret code the Shortcut uses.\ncreate table if not exists public.captured_payments (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  amount numeric(14,2) not null check (amount > 0 and amount < 10000000),\n  merchant text,\n  card text,\n  paid_at timestamptz not null default now(),\n  source text not null default 'shortcut',\n  ref text,\n  status text not null default 'new' check (status in ('new','accepted','declined')),\n  created_at timestamptz not null default now(),\n  unique (user_id, ref)\n);\ncreate table if not exists public.capture_codes (\n  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,\n  code text not null unique\n);\nalter table public.captured_payments enable row level security;\nalter table public.capture_codes enable row level security;\ndrop policy if exists \"own captured\" on public.captured_payments;\ncreate policy \"own captured\" on public.captured_payments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);\ndrop policy if exists \"own code\" on public.capture_codes;\ncreate policy \"own code\" on public.capture_codes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);\ncreate or replace function public.capture_payment(p_code text, p_amount numeric, p_merchant text, p_card text, p_paid_at timestamptz, p_ref text)\nreturns text language plpgsql security definer set search_path = public as $$\ndeclare u uuid;\nbegin\n  select user_id into u from public.capture_codes where code = p_code;\n  if u is null then return 'bad code'; end if;\n  if p_amount is null or p_amount <= 0 or p_amount >= 10000000 then return 'bad amount'; end if;\n  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref)\n  values (u, round(p_amount, 2), left(coalesce(p_merchant, ''), 120), left(coalesce(p_card, ''), 60), coalesce(p_paid_at, now()), 'shortcut', left(p_ref, 300))\n  on conflict (user_id, ref) do nothing;\n  return 'ok';\nend $$;\nrevoke all on function public.capture_payment(text, numeric, text, text, timestamptz, text) from public;\ngrant execute on function public.capture_payment(text, numeric, text, text, timestamptz, text) to anon, authenticated;\ngrant select, insert, update, delete on public.captured_payments to authenticated;\ngrant select, insert, update, delete on public.capture_codes to authenticated;\nnotify pgrst, 'reload schema';\n";
function capNames(){var seen={},o=[];personGroups('lent').forEach(function(g){if(!seen[g.key]){seen[g.key]=1;o.push(g.name)}});return o}
async function capLoad(){if(S.offline||!sb||!S.session)return;
  try{var r=await sb.from('captured_payments').select('*').eq('status','new').order('paid_at',{ascending:false}).limit(200);
    if(r.error){S.capOk=false;S.cap=[];return}S.capOk=true;S.cap=r.data||[]}catch(e){}}
function capBanner(){var n=(S.cap||[]).length;if(!S.capOk||!n)return '';
  return '<div class="note info"><span><b>'+n+' payment'+(n>1?'s':'')+' to review.</b> Caught from Apple Pay. Accept, split or decline each one.</span><button class="btn" data-act="cap-open">Review</button></div>'}
function capDate(c){try{return new Date(c.paid_at).toLocaleDateString('en-CA')}catch(e){return today()}}
function capTime(c){try{return new Date(c.paid_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function capGuess(c){var w=String(c.card||'').toLowerCase().split(/[^a-z0-9]+/).filter(function(x){return x.length>=3&&!/^(visa|master|mastercard|card|debit|credit|apple|pay)$/.test(x)}),hit=null;
  baseAccs().forEach(function(a){if(!hit&&w.some(function(x){return a.name.toLowerCase().indexOf(x)>=0}))hit=a.id});return hit||lastAccount()}
function openCap(){
  if(!S.capOk){openCapSetup();return}
  var l=S.cap||[];S.form=null;
  showSheet('<h2>Payments to review</h2>'+(l.length?'<p class="sm muted">Each one is only a note until you accept it. Nothing changes your balances before that.</p><div class="list">'+l.map(function(c){return '<div class="card" style="box-shadow:none;padding:12px"><div style="display:flex;justify-content:space-between;gap:10px"><b>'+esc(c.merchant||'Unknown shop')+'</b><b>'+money(+c.amount,base())+'</b></div><p class="sm muted" style="margin:2px 0 8px">'+esc(fmtDay(capDate(c)))+' '+esc(capTime(c))+(c.card?' · '+esc(c.card):'')+'</p><div class="actions" style="margin:0"><button class="btn primary" data-act="cap-accept" data-id="'+esc(c.id)+'">Accept</button><button class="btn" data-act="cap-split" data-id="'+esc(c.id)+'">Split</button><button class="btn" data-act="cap-decline" data-id="'+esc(c.id)+'">Decline</button></div></div>'}).join('')+'</div>':'<p class="muted">Nothing to review. New payments show up here after they are caught.</p>')+
   '<div class="actions"><button class="btn" data-act="cap-setup">Shortcut and import</button><button class="btn" data-act="close">Close</button></div>')}
async function capMark(id,st){try{var r=await sb.from('captured_payments').update({status:st}).eq('id',id).select();if(r.error)throw r.error}catch(e){return false}S.cap=(S.cap||[]).filter(function(c){return c.id!==id});return true}
function capGet(id){return (S.cap||[]).find(function(c){return c.id===id})}
function capAccept(id){var c=capGet(id);if(!c)return;openTx();var f=S.form;f.kind='expense';f.amount=String(c.amount);f.account_id=capGuess(c);f.date=capDate(c);f.desc=String(c.merchant||'').slice(0,120);f.capId=c.id;f.rate='1';showSheet(txHtml())}
async function capDecline(id,t){if(t)t.disabled=true;var ok=await capMark(id,'declined');if(!ok){toast('Could not decline. Check your internet.');if(t)t.disabled=false;return}openCap();render();toast('Declined')}
/* ---- split ---- */
function capSplitHtml(){var sp=S.form.capSplit,c=capGet(sp.id);if(!c)return '';
  var tops=S.cats.filter(function(x){return !x.parent_id&&x.kind==='expense'&&!x.archived}).sort(function(a,b){return a.sort-b.sort}),names=capNames();
  return '<h2>Split this payment</h2><p class="sm muted"><b>'+esc(c.merchant||'Unknown shop')+'</b> · '+money(+c.amount,base())+'. Type how much goes where. It does not have to be half.</p>'+
   '<div class="field"><label for="cs-acct">Paid from</label><select id="cs-acct">'+accOptions(sp.acct)+'</select></div>'+
   '<div class="card" style="box-shadow:none;padding:12px"><h2 style="margin-top:0">My spending</h2><div class="two"><div class="field"><label for="cs-spend">Amount</label><input type="text" id="cs-spend" inputmode="decimal" value="'+esc(sp.spend)+'" placeholder="0"></div>'+
   '<div class="field"><label for="cs-cat">Category</label><select id="cs-cat"><option value="">Choose</option>'+tops.map(function(x){return '<option value="'+esc(x.id)+'"'+(sp.cat===x.id?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select></div></div>'+
   '<div class="field"><label for="cs-note">What was it</label><input type="text" id="cs-note" maxlength="120" value="'+esc(sp.note)+'"></div></div>'+
   sp.loans.map(function(l,i){return '<div class="card" style="box-shadow:none;padding:12px"><h2 style="margin-top:0">Lend to someone</h2><div class="two"><div class="field"><label for="cs-p'+i+'">Who</label><input type="text" id="cs-p'+i+'" maxlength="60" list="cs-names" value="'+esc(l.person)+'" placeholder="Name"></div>'+
     '<div class="field"><label for="cs-a'+i+'">Amount</label><input type="text" id="cs-a'+i+'" inputmode="decimal" value="'+esc(l.amount)+'" placeholder="0"></div></div></div>'}).join('')+
   '<datalist id="cs-names">'+names.map(function(n){return '<option value="'+esc(n)+'"></option>'}).join('')+'</datalist>'+
   '<div class="actions"><button class="btn" data-act="cs-addperson">Add another person</button></div>'+
   '<p class="sm" id="cs-left" aria-live="polite"></p><div class="err" id="cs-err" role="alert"></div>'+
   '<div class="actions"><button class="btn" data-act="cap-open">Back</button><button class="btn primary" data-act="cs-save" id="cs-save">Save split</button></div>'}
function capSplitRead(){var sp=S.form&&S.form.capSplit;if(!sp)return;var g=function(i){var e=document.getElementById(i);return e?e.value:null},v;
  if((v=g('cs-acct'))!=null)sp.acct=v;if((v=g('cs-spend'))!=null)sp.spend=v;if((v=g('cs-cat'))!=null)sp.cat=v;if((v=g('cs-note'))!=null)sp.note=v;
  sp.loans.forEach(function(l,i){if((v=g('cs-p'+i))!=null)l.person=v;if((v=g('cs-a'+i))!=null)l.amount=v})}
function capLeft(){var sp=S.form&&S.form.capSplit,c=sp&&capGet(sp.id);if(!c)return 0;var t=num(sp.spend)||0;sp.loans.forEach(function(l){t+=num(l.amount)||0});return r2(+c.amount-t)}
function capLeftShow(){capSplitRead();var el=$('#cs-left');if(!el)return;var l=capLeft();el.textContent=l>0.004?'Left over: '+money(l,base())+'. It will not be recorded anywhere.':(l<-0.004?'Too much by '+money(-l,base())+'.':'Everything is placed.');el.style.color=l<-0.004?'var(--bad)':''}
function capSplit(id){var c=capGet(id);if(!c)return;S.form={capSplit:{id:id,acct:capGuess(c),spend:'',cat:'',note:String(c.merchant||''),loans:[{person:'',amount:''}]}};showSheet(capSplitHtml());capLeftShow()}
async function capSplitSave(){capSplitRead();var sp=S.form.capSplit,c=capGet(sp.id),er=$('#cs-err');if(!c)return;er.textContent='';
  var a=acc(sp.acct);if(!a){er.textContent='Choose the account.';return}
  var spend=r2(num(sp.spend)||0),loans=[];
  for(var i=0;i<sp.loans.length;i++){var l=sp.loans[i],am=r2(num(l.amount)||0),pn=canonName(l.person||'');if(!pn&&!(am>0))continue;if(!pn){er.textContent='Write the name of who you lent to.';return}if(!(am>0)){er.textContent='Enter the amount for '+pn+'.';return}loans.push({person:pn,amount:am})}
  var tot=spend;loans.forEach(function(l){tot=r2(tot+l.amount)});
  if(!(tot>0)){er.textContent='Place some of the amount first.';return}
  if(tot>+c.amount+0.004){er.textContent='The parts add up to '+money(tot,base())+', more than the payment ('+money(+c.amount,base())+').';return}
  if(spend>0&&!sp.cat){er.textContent='Choose a category for your spending.';return}
  var left=r2(+c.amount-tot);if(left>0.004&&!sp.leftOk){sp.leftOk=true;er.textContent=money(left,base())+' will not be recorded anywhere, so this account will be higher than your bank by that much. Tap Save split again to continue.';return}
  var btn=$('#cs-save');btn.disabled=true;btn.textContent='Saving…';var date=capDate(c),madeTx=[],madeLoans=[];
  try{
    if(spend>0){var t1=(await insertRows('transactions',[{kind:'expense',account_id:a.id,amount:spend,rate:1,date:date,description:(sp.note||c.merchant||'').trim().slice(0,120),notes:'From Apple Pay capture',is_refund:false,is_adjustment:false,category_id:sp.cat}]))[0];madeTx.push(t1)}
    for(var k=0;k<loans.length;k++){var L=loans[k],ln=(await insertRows('loans',[{person:L.person,amount:L.amount,date:date,due_date:null,note:'From a card payment'+(c.merchant?' at '+c.merchant:''),direction:'lent'}]))[0];madeLoans.push(ln);
      var tl=(await insertRows('transactions',[{kind:'expense',account_id:a.id,amount:L.amount,rate:1,date:date,description:'Lent to '+L.person,is_adjustment:true,loan_id:ln.id}]))[0];madeTx.push(tl)}
    var ok=await capMark(c.id,'accepted');if(!ok)throw new Error('Could not mark the payment as done.');
    S.tx=S.tx.concat(madeTx);S.loans=S.loans.concat(madeLoans);S.form=null;closeSheet();render();toast('Saved. '+(madeLoans.length?'Loan'+(madeLoans.length>1?'s':'')+' added.':'')) ;if((S.cap||[]).length)setTimeout(openCap,400)}
  catch(e){for(var z=madeTx.length-1;z>=0;z--){try{await deleteRow('transactions',madeTx[z].id)}catch(x){}}for(var y=madeLoans.length-1;y>=0;y--){try{await deleteRow('loans',madeLoans[y].id)}catch(x){}}
    btn.disabled=false;btn.textContent='Save split';er.textContent=friendly(e)+' Nothing was saved.'}}
/* ---- setup, code, import ---- */
function openCapSetup(){
  if(!S.capOk){showSheet('<h2>One small step</h2><p class="sm muted">Captured payments need one change in your database. Tap <b>Copy setup script</b>. Open Supabase, then SQL Editor, then New query, paste it and tap Run. Then come back here and tap <b>I did it</b>.</p><div class="err" id="cp-err" role="alert"></div><div class="actions"><button class="btn primary" data-act="cap-copy-sql">Copy setup script</button><button class="btn" data-act="cap-retry">I did it</button><button class="btn" data-act="close">Close</button></div>');return}
  capShowSetup()}
function capCopy(txt,msg){var fb=function(){showSheet('<h2>Copy this</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea id="sqlbox" readonly rows="5" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(txt)+'</textarea><button class="btn" data-act="cap-setup">Back</button>')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){toast(msg||'Copied')},fb);else fb()}
async function capRetry(){var er=$('#cp-err');await capLoad();if(S.capOk){render();openCap();return}if(er)er.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}
async function capCode(make){try{var r=await sb.from('capture_codes').select('code').limit(1);if(r.error)throw r.error;var c=r.data&&r.data[0]&&r.data[0].code;
    if(!c||make){var a=new Uint8Array(24);crypto.getRandomValues(a);c=Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
      var w=await sb.from('capture_codes').upsert({user_id:S.session.user.id,code:c},{onConflict:'user_id'});if(w.error)throw w.error}return c}catch(e){return null}}
async function capShowSetup(make){
  showSheet('<h2>Shortcut and import</h2><p class="sm muted">Getting your code…</p>');var code=await capCode(!!make);
  if(!code){showSheet('<h2>Shortcut and import</h2><p class="err">Could not get your code. Check your internet and try again.</p><div class="actions"><button class="btn" data-act="close">Close</button></div>');return}
  S.capCodeVal=code;
  showSheet('<h2>Shortcut and import</h2><p class="sm muted">Set up once on your iPhone. Then Apple Pay payments reach the To review list by themselves.</p>'+
   '<div class="card" style="box-shadow:none;padding:12px"><b>Your secret code</b><p class="sm" style="word-break:break-all;margin:6px 0"><code>'+esc(code)+'</code></p><div class="actions" style="margin:0"><button class="btn" data-act="cap-copy-code">Copy code</button><button class="btn" data-act="cap-copy-url">Copy web address</button><button class="btn" data-act="cap-copy-key">Copy key</button></div><p class="sm muted">Keep the code private. Anyone with it can only add notes to your review list. They cannot touch your real entries. Tap <b>New code</b> if you ever share it by mistake.</p></div>'+
   '<h2>Steps in the Shortcuts app</h2><ol class="sm" style="padding-left:18px;line-height:1.5"><li>Shortcuts, Automation, +, choose <b>Wallet</b> (older iOS: <b>Transaction</b>). Pick your cards. Choose <b>Run Immediately</b>.</li>'+
   '<li>Add the action <b>Text</b>. Write: Current Date (format ISO 8601), then |, Amount, then |, Merchant, then |, Card name. This line is the payment note.</li>'+
   '<li>Add <b>Append to File</b>: file <b>Finance/payments.txt</b> in Files, add the Text. (This keeps a copy even with no signal.)</li>'+
   '<li>Add <b>Get Contents of URL</b>: paste the web address, Method <b>POST</b>. Headers: <b>apikey</b> = the key, <b>Content-Type</b> = application/json. Request body JSON with: <b>p_code</b> = your code, <b>p_amount</b> = Amount, <b>p_merchant</b> = Merchant, <b>p_card</b> = Card name, <b>p_paid_at</b> = Current Date (ISO 8601), <b>p_ref</b> = the Text.</li></ol>'+
   '<p class="sm muted">The same payment sent twice is only added once. If a payment did not arrive, use <b>Import file</b> below to pick payments.txt.</p>'+
   '<div class="actions"><button class="btn" data-act="cap-import">Import file (payments.txt)</button><button class="btn" data-act="cap-newcode">New code</button></div><input type="file" id="cap-file" accept=".txt,.csv,text/plain" hidden>'+
   '<div class="actions"><button class="btn" data-act="cap-open">Back to review</button><button class="btn" data-act="close">Close</button></div>')}
function capParse(text){var rows=[],bad=0;String(text||'').split(/\r?\n/).forEach(function(line){line=line.trim();if(!line)return;var p=line.split('|');if(p.length<2){bad++;return}
    var d=new Date(p[0].trim()),am=num(String(p[1]).replace(/[^0-9.,\-]/g,''));if(isNaN(d.getTime())||!(am>0)||am>=10000000){bad++;return}
    rows.push({user_id:S.session.user.id,amount:r2(am),merchant:(p[2]||'').trim().slice(0,120),card:(p[3]||'').trim().slice(0,60),paid_at:d.toISOString(),source:'file',ref:line.slice(0,300)})});return {rows:rows,bad:bad}}
async function capImport(file){if(!file)return;var txt;try{txt=await file.text()}catch(e){toast('Could not read that file');return}
  var o=capParse(txt);if(!o.rows.length){toast(o.bad?'No payments found in that file':'The file is empty');return}
  try{var before=(S.cap||[]).length;var r=await sb.from('captured_payments').upsert(o.rows,{onConflict:'user_id,ref',ignoreDuplicates:true}).select();if(r.error)throw r.error;
    await capLoad();var added=r.data?r.data.length:0;render();openCap();toast(added+' new, '+(o.rows.length-added)+' already there'+(o.bad?', '+o.bad+' lines skipped':''))}catch(e){toast(friendly(e))}}
function capCard(){if(S.offline)return '';
  if(!S.capOk)return '<div class="card stackf"><h2>Captured payments</h2><p class="sm muted">Catch Apple Pay payments in a review list where you accept, split or decline each one.</p><button class="btn" data-act="cap-setup">Set up</button></div>';
  var n=(S.cap||[]).length;return '<div class="card stackf"><h2>Captured payments</h2><p class="sm muted">'+(n?n+' waiting for your review.':'Nothing waiting.')+'</p><div class="actions"><button class="btn'+(n?' primary':'')+'" data-act="cap-open">To review</button><button class="btn" data-act="cap-setup">Shortcut and import</button></div></div>'}
document.addEventListener('input',function(e){if(e.target&&/^cs-/.test(e.target.id||''))capLeftShow()});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='cap-file'){capImport(e.target.files&&e.target.files[0])}if(e.target&&/^cs-(acct|cat)$/.test(e.target.id||''))capLeftShow()});
Object.assign(BACT,{'cap-open':function(){openCap()},'cap-accept':function(t){capAccept(t.dataset.id)},'cap-decline':function(t){capDecline(t.dataset.id,t)},'cap-split':function(t){capSplit(t.dataset.id)},
 'cs-addperson':function(){capSplitRead();var sp=S.form.capSplit;if(sp.loans.length<5)sp.loans.push({person:'',amount:''});showSheet(capSplitHtml());capLeftShow()},'cs-save':function(){capSplitSave()},
 'cap-setup':function(){openCapSetup()},'cap-copy-sql':function(){capCopy(CAP_SQL,'Copied. Now paste it in Supabase.')},'cap-retry':function(){capRetry()},
 'cap-copy-code':function(){capCopy(S.capCodeVal||'','Code copied')},'cap-copy-url':function(){capCopy(SUPABASE_URL+'/rest/v1/rpc/capture_payment','Web address copied')},'cap-copy-key':function(){capCopy(SUPABASE_KEY,'Key copied')},
 'cap-newcode':function(){capShowSetup(true)},'cap-import':function(){var f=$('#cap-file');if(f)f.click()}});
