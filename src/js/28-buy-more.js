/* ---------- v44/v45: Buy more / Invest more, purchase list, undo ---------- */
var bmMode='unit';
var PURCH_SQL="create table if not exists public.investment_purchases (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  investment_id uuid not null references public.investments(id) on delete cascade,\n  date date not null,\n  quantity numeric(20,6) not null check (quantity > 0),\n  price numeric(20,6) not null check (price >= 0),\n  fees numeric(16,2) not null default 0,\n  tx_id uuid,\n  created_at timestamptz not null default now()\n);\nalter table public.investment_purchases enable row level security;\ndrop policy if exists \"owner only\" on public.investment_purchases;\ncreate policy \"owner only\" on public.investment_purchases for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\ngrant select, insert, update, delete on public.investment_purchases to authenticated;\ncreate index if not exists investment_purchases_inv_idx on public.investment_purchases (user_id, investment_id);\nalter table public.investments drop constraint if exists investments_type_check;\nalter table public.investments add constraint investments_type_check check (type in ('stock','etf','fund','gold','sukuk','bond','realestate','other'));";
function moreWord(v){return (v&&(v.type==='fund'||v.type==='other'||/fund/i.test(v.name||'')))?'Invest more':'Buy more'}
function purchOf(id){return (S.purch||[]).filter(function(p){return p.investment_id===id}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)})}
function purchSection(v){
  var open=v.status==='open';
  if(!S.purchOk)return open?'<div class="actions"><button class="btn" data-act="purch-setup">Show each purchase (one setup step)</button></div>':'';
  var items=purchOf(v.id);if(!items.length&&!open)return '';
  var Q=+v.quantity,sq=0,sc=0,sf=0;items.forEach(function(p){sq+=+p.quantity;sc+=(+p.quantity)*(+p.price);sf+=+p.fees||0});
  var bq=Math.round((Q-sq)*1e6)/1e6,rows='',cnt=0;
  var line=function(date,q,pr,fees,btn){cnt++;return '<div class="row"><span class="r-main"><b>'+esc(fmtDay(date))+'</b><small>'+esc(String(Math.round(q*1e6)/1e6))+(q==1?' unit at ':' units at ')+money(pr,base(),2)+(fees>0?' · fees '+money(fees,base(),2):'')+'</small></span><span class="amt">'+money(q*pr+fees,base())+(btn||'')+'</span></div>'};
  var sibs=open?S.invs.filter(function(x){return x.id!==v.id&&x.status==='sold'&&x.name===v.name&&x.buy_date===v.buy_date&&(x.platform||'')===(v.platform||'')}):[],sQ=0,sB=0,sF=0;
  sibs.forEach(function(x){sQ+=+x.quantity;sB+=(+x.quantity)*(+x.buy_price);sF+=+x.fees||0});
  if(sibs.length){var ob=Math.round((Q+sQ-sq)*1e6)/1e6;if(ob>1e-6){var obp=Math.max(0,(Q*(+v.buy_price)+sB-sc)/ob);rows+=line(v.buy_date,ob,obp,Math.max(0,(+v.fees||0)+sF-sf),'')}}
  else if(bq>1e-6&&open){var bp=Math.max(0,(Q*(+v.buy_price)-sc)/bq);rows+=line(v.buy_date,bq,bp,Math.max(0,(+v.fees||0)-sf),'')}
  items.forEach(function(p){rows+=line(p.date,+p.quantity,+p.price,+p.fees||0,open?'<small><button class="btn" data-act="purch-undo" data-id="'+esc(p.id)+'" style="padding:2px 10px;min-height:0">Undo</button></small>':'')});
  var held=r2(Q*(+v.buy_price)+(+v.fees||0)),soldCost=r2(sB+sF),sum=sibs.length?'<div class="list" style="margin-top:8px"><div class="row"><span class="r-main"><b>Sold so far</b><small>'+esc(String(Math.round(sQ*1e6)/1e6))+' units, at what they cost you</small></span><span class="amt">−'+money(soldCost,base())+'</span></div><div class="row"><span class="r-main"><b>Still held</b><small>'+esc(String(Math.round(Q*1e6)/1e6))+' units · this is your Total paid</small></span><span class="amt">'+money(held,base())+'</span></div></div>':'';
  var op2=!!(S.puOpen&&S.puOpen[v.id]),body='<div style="margin-top:8px">'+(sibs.length?'<p class="sm muted">Everything you bought, including the part you sold.</p>':'')+'<div class="list">'+rows+'</div>'+sum+(!sibs.length&&bq<-1e-6?'<p class="sm muted">Some of these units were sold, so the lines add up to more than you hold now.</p>':'')+'</div>';
  return '<div class="card"><button class="row" data-act="purch-tog" data-id="'+esc(v.id)+'" aria-expanded="'+op2+'" style="width:100%"><span class="r-main"><b>'+(op2?'▾ ':'▸ ')+'Purchases · '+cnt+'</b></span><span class="amt">'+money(held,base())+'</span></button>'+(op2?body:'')+'</div>'}
function openPurchSetup(){showSheet('<h2>One small step</h2><p class="sm muted">Listing each purchase, and the Mutual fund type, need one small change in your database. Tap <b>Copy setup script</b>. Open Supabase, then SQL Editor, then New query, paste it and tap Run. Then come back here and tap <b>I did it</b>.</p><div class="err" id="pu-err" role="alert"></div><div class="actions"><button class="btn primary" data-act="purch-copy">Copy setup script</button><button class="btn" data-act="purch-retry">I did it</button><button class="btn" data-act="close">Close</button></div>')}
function purchCopy(){var done=function(){toast('Copied. Now paste it in Supabase.')},fb=function(){showSheet('<h2>Setup script</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea id="sqlbox" readonly rows="6" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(PURCH_SQL)+'</textarea><button class="btn" data-act="close">Close</button>')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(PURCH_SQL).then(done,fb);else fb()}
async function purchRetry(){var er=$('#pu-err');try{await loadAll();render();if(S.purchOk){closeSheet();toast('Done. Each purchase will now be listed.')}else{openPurchSetup();var e2=$('#pu-err');if(e2)e2.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}}catch(e){if(er)er.textContent=friendly(e)}}
function openPurchUndo(pid){
  var p=(S.purch||[]).find(function(x){return x.id===pid});if(!p)return;var v=S.invs.find(function(x){return x.id===p.investment_id});if(!v)return;
  showSheet('<h2>Undo this purchase?</h2><p class="sm muted">'+esc(v.name)+' · '+esc(fmtDay(p.date))+' · '+esc(String(+p.quantity))+(+p.quantity==1?' unit at ':' units at ')+money(p.price,base(),2)+'</p><p class="sm">These units will be taken out of your holding and the average price worked out again.'+(p.tx_id?' The payment taken from your account will be removed too.':'')+'</p><div class="err" id="pu-err" role="alert"></div><div class="actions"><button class="btn" data-act="inv" data-id="'+esc(v.id)+'">Keep it</button><button class="btn danger" data-act="purch-undo-do" data-id="'+esc(pid)+'">Undo purchase</button></div>')}
async function doPurchUndo(pid){
  var err=$('#pu-err'),p=(S.purch||[]).find(function(x){return x.id===pid});if(!p)return;var v=S.invs.find(function(x){return x.id===p.investment_id});if(!v)return;
  var Q=+v.quantity,pq=+p.quantity,nq=Math.round((Q-pq)*1e6)/1e6;
  if(!(nq>1e-9)){err.textContent='These units were sold, or nothing would be left. Use Edit or Delete on the holding instead.';return}
  var avg=(Q*(+v.buy_price)-pq*(+p.price))/nq;if(!(avg>=0)){err.textContent='This would give a negative price. Use Edit on the holding instead.';return}
  try{
    var u=await updateRow('investments',v.id,{quantity:nq,buy_price:Math.round(avg*1e6)/1e6,fees:r2(Math.max(0,(+v.fees||0)-(+p.fees||0)))});
    await deleteRow('investment_purchases',pid);S.purch=S.purch.filter(function(x){return x.id!==pid});
    if(p.tx_id){try{var t=await updateRow('transactions',p.tx_id,{deleted_at:new Date().toISOString()});S.tx=S.tx.map(function(x){return x.id===t.id?t:x})}catch(e3){}}
    S.invs=S.invs.map(function(x){return x.id===v.id?u:x});closeSheet();render();toast('Purchase undone')}
  catch(e){if(err)err.textContent=friendly(e)}}
function bmNums(){
  var v=S.invs.find(function(x){return x.id===S.form.invId});if(!v)return null;
  var aq=gv('bm-qty'),raw=gv('bm-price'),ap=bmMode==='total'?(aq>0?raw/aq:NaN):raw;
  var f=$('#bm-fees').value.trim()===''?0:gv('bm-fees'),np=$('#bm-now').value.trim()===''?+v.current_price:gv('bm-now');
  return {v:v,aq:aq,ap:ap,f:f,np:np}}
function bmPrev(){
  var n=bmNums(),el=$('#bm-prev');if(!n||!el)return;
  if(!(n.aq>0)||!(n.ap>=0)||!isFinite(n.f)||!isFinite(n.np)){el.textContent='';return}
  var Q=+n.v.quantity,nq=Q+n.aq,avg=(Q*(+n.v.buy_price)+n.aq*n.ap)/nq,paid=r2(nq*avg+(+n.v.fees||0)+n.f),worth=r2(nq*n.np);
  el.textContent='You will hold '+String(Math.round(nq*1e6)/1e6)+' · average price '+money(avg,base(),2)+' · total paid '+money(paid,base())+' · worth today '+money(worth,base())+' · '+sgn(worth-paid,2)}
function openBuyMore(id){
  var v=S.invs.find(function(x){return x.id===id});if(!v)return;S.form={invId:id};bmMode='unit';var w=moreWord(v);PR={m:'unit',on:false,cur:'',keep:true};var px=pxBox(v,true);
  showSheet('<h2>'+w+'</h2><p class="muted sm">'+esc(v.name)+' · you hold '+String(+v.quantity)+' · average price '+money(v.buy_price,base(),2)+'</p><div data-prev="bm" class="stackf">'+
   '<div class="field"><label for="bm-qty">How many units are you adding?</label><input type="text" id="bm-qty" inputmode="decimal" placeholder="e.g. 0.6"></div>'+px+
   '<div class="field"><label><span>What you paid for these (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>)</span></label><div class="seg" role="group" style="margin-bottom:2px"><button type="button" data-act="bm-mode" data-v="unit" aria-pressed="true">Per unit</button><button type="button" data-act="bm-mode" data-v="total" aria-pressed="false">Whole amount</button></div><input type="text" id="bm-price" inputmode="decimal" placeholder="Price of one unit"></div>'+
   '<div class="two"><div class="field"><label for="bm-fees"><span>Fees (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>, optional)</span></label><input type="text" id="bm-fees" inputmode="decimal" placeholder="0"></div><div class="field"><label for="bm-date">Date</label><input type="date" id="bm-date" value="'+today()+'"></div></div>'+
   '<div class="field"><label for="bm-now"><span>Worth per unit today (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>, optional)</span></label><input type="text" id="bm-now" inputmode="decimal"></div>'+
   '<div class="field"><label for="bm-acct">Pay from</label><select id="bm-acct">'+accOptions((baseAccs()[0]||{}).id,'Do not take from an account')+'</select></div>'+
   '<div id="bm-prev" class="muted sm"></div></div><div class="err" id="bm-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="bm-save">Save</button></div></div>');pxPut($('#bm-now'),+v.current_price)}
async function saveBuyMore(){
  var err=$('#bm-err');if(!pxCheck(err))return;var n=bmNums();if(!n)return;var v=n.v;
  if(!(n.aq>0)){err.textContent='Enter how many units you are adding.';return}
  if(!(n.ap>=0)){err.textContent=bmMode==='total'?'Enter the total you paid.':'Enter the price you paid per unit.';return}
  if(!isFinite(n.f)||n.f<0){err.textContent='Fees must be a number, or empty.';return}
  if(!isFinite(n.np)||n.np<0){err.textContent='Check the price today. It must be a number, or empty.';return}
  var date=$('#bm-date').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  var acct=$('#bm-acct').value,Q=+v.quantity,nq=Math.round((Q+n.aq)*1e6)/1e6,avg=Math.round((Q*(+v.buy_price)+n.aq*n.ap)/nq*1e6)/1e6;
  var row={quantity:nq,buy_price:avg,fees:r2((+v.fees||0)+n.f)};
  if(n.np!==+v.current_price){row.current_price=Math.round(n.np*1e6)/1e6;row.price_updated_at=new Date().toISOString()}
  var btn=document.querySelector('[data-act="bm-save"]');btn.disabled=true;var t=null,pr=null;
  var undoTx=async function(){if(t){try{await deleteRow('transactions',t.id)}catch(e3){}}},undoPr=async function(){if(pr){try{await deleteRow('investment_purchases',pr.id)}catch(e3){}}};
  try{
    if(acct){var cost=r2(n.aq*n.ap+n.f);t=(await insertRows('transactions',[{kind:'expense',account_id:acct,amount:cost,rate:1,date:date,description:(moreWord(v)==='Invest more'?'Invested more in ':'Bought more ')+v.name,is_adjustment:true,investment_id:v.id}]))[0]}
    if(S.purchOk){try{pr=(await insertRows('investment_purchases',[{investment_id:v.id,date:date,quantity:n.aq,price:Math.round(n.ap*1e6)/1e6,fees:r2(n.f),tx_id:t?t.id:null}]))[0]}catch(e1){await undoTx();throw e1}}
    var u;try{u=await updateRow('investments',v.id,row)}catch(e2){await undoPr();await undoTx();throw e2}
    if(t)S.tx=S.tx.concat(t);if(pr)S.purch=(S.purch||[]).concat(pr);
    S.invs=S.invs.map(function(x){return x.id===v.id?u:x});
    await invCurKeep(v.id);closeSheet();render();toast('Saved')}
  catch(e){err.textContent=friendly(e);btn.disabled=false}}
Object.assign(ACT,{'inv-more':function(t){openBuyMore(t.dataset.id)},'bm-save':function(){saveBuyMore()},
  'bm-mode':function(t){bmMode=t.dataset.v;document.querySelectorAll('[data-act="bm-mode"]').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});$('#bm-price').placeholder=bmMode==='total'?'Total you paid for these units':'Price of one unit';bmPrev()},
  'purch-setup':function(){openPurchSetup()},'purch-copy':function(){purchCopy()},'purch-retry':function(){purchRetry()},
  'purch-undo':function(t){openPurchUndo(t.dataset.id)},'purch-undo-do':function(t){doPurchUndo(t.dataset.id)}});
