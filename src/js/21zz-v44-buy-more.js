/* ---------- v44: Buy more / Invest more on an investment you already hold ---------- */
var bmMode='unit';
function moreWord(v){return (v&&(v.type==='other'||/fund/i.test(v.name||'')))?'Invest more':'Buy more'}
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
  var v=S.invs.find(function(x){return x.id===id});if(!v)return;S.form={invId:id};bmMode='unit';var w=moreWord(v);
  showSheet('<h2>'+w+'</h2><p class="muted sm">'+esc(v.name)+' · you hold '+String(+v.quantity)+' · average price '+money(v.buy_price,base(),2)+'</p><div data-prev="bm" class="stackf">'+
   '<div class="field"><label for="bm-qty">How many units are you adding?</label><input type="text" id="bm-qty" inputmode="decimal" placeholder="e.g. 0.6"></div>'+
   '<div class="field"><label>What you paid for these ('+esc(base())+')</label><div class="seg" role="group" style="margin-bottom:2px"><button type="button" data-act="bm-mode" data-v="unit" aria-pressed="true">Per unit</button><button type="button" data-act="bm-mode" data-v="total" aria-pressed="false">Whole amount</button></div><input type="text" id="bm-price" inputmode="decimal" placeholder="Price of one unit"></div>'+
   '<div class="two"><div class="field"><label for="bm-fees">Fees (optional)</label><input type="text" id="bm-fees" inputmode="decimal" placeholder="0"></div><div class="field"><label for="bm-date">Date</label><input type="date" id="bm-date" value="'+today()+'"></div></div>'+
   '<div class="field"><label for="bm-now">Worth per unit today (optional)</label><input type="text" id="bm-now" inputmode="decimal" value="'+esc(+v.current_price)+'"></div>'+
   '<div class="field"><label for="bm-acct">Pay from</label><select id="bm-acct">'+accOptions('','Do not take from an account')+'</select></div>'+
   '<div id="bm-prev" class="muted sm"></div></div><div class="err" id="bm-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="bm-save">Save</button></div></div>')}
async function saveBuyMore(){
  var err=$('#bm-err'),n=bmNums();if(!n)return;var v=n.v;
  if(!(n.aq>0)){err.textContent='Enter how many units you are adding.';return}
  if(!(n.ap>=0)){err.textContent=bmMode==='total'?'Enter the total you paid.':'Enter the price you paid per unit.';return}
  if(!isFinite(n.f)||n.f<0){err.textContent='Fees must be a number, or empty.';return}
  if(!isFinite(n.np)||n.np<0){err.textContent='Check the price today. It must be a number, or empty.';return}
  var date=$('#bm-date').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  var acct=$('#bm-acct').value,Q=+v.quantity,nq=Math.round((Q+n.aq)*1e6)/1e6,avg=Math.round((Q*(+v.buy_price)+n.aq*n.ap)/nq*1e6)/1e6;
  var row={quantity:nq,buy_price:avg,fees:r2((+v.fees||0)+n.f)};
  if(n.np!==+v.current_price){row.current_price=Math.round(n.np*1e6)/1e6;row.price_updated_at=new Date().toISOString()}
  var btn=document.querySelector('[data-act="bm-save"]');btn.disabled=true;var t=null;
  try{
    if(acct){var cost=r2(n.aq*n.ap+n.f);t=(await insertRows('transactions',[{kind:'expense',account_id:acct,amount:cost,rate:1,date:date,description:(moreWord(v)==='Invest more'?'Invested more in ':'Bought more ')+v.name,is_adjustment:true,investment_id:v.id}]))[0]}
    var u;try{u=await updateRow('investments',v.id,row)}catch(e2){if(t){try{await deleteRow('transactions',t.id)}catch(e3){}}throw e2}
    if(t)S.tx=S.tx.concat(t);
    S.invs=S.invs.map(function(x){return x.id===v.id?u:x});
    closeSheet();render();toast('Saved')}
  catch(e){err.textContent=friendly(e);btn.disabled=false}}
Object.assign(ACT,{'inv-more':function(t){openBuyMore(t.dataset.id)},'bm-save':function(){saveBuyMore()},
  'bm-mode':function(t){bmMode=t.dataset.v;document.querySelectorAll('[data-act="bm-mode"]').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});$('#bm-price').placeholder=bmMode==='total'?'Total you paid for these units':'Price of one unit';bmPrev()}});
