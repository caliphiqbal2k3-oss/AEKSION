/* ---------- wealth: investments, other assets, debts, net worth ---------- */
function coinIcon(z){return '<svg viewBox="0 0 24 24" width="'+z+'" height="'+z+'" aria-hidden="true" style="flex:none"><circle cx="12" cy="13" r="9.5" fill="#9a6f1c" opacity=".35"/><circle cx="12" cy="12" r="10" fill="#e8b94a" stroke="#b98a2e" stroke-width="1.2"/><circle cx="12" cy="12" r="7.2" fill="#f6d67a" stroke="#c99a35" stroke-width="1"/><path d="M12 7.6v8.8M14.6 9.6c-.5-.9-1.5-1.3-2.6-1.3-1.5 0-2.6.7-2.6 1.9 0 2.6 5.4 1.2 5.4 3.8 0 1.2-1.2 1.9-2.8 1.9-1.2 0-2.2-.5-2.8-1.4" fill="none" stroke="#8a6414" stroke-width="1.5" stroke-linecap="round"/><path d="M6.6 8.4a6.6 6.6 0 0 1 3.2-2.8" fill="none" stroke="#fff6d6" stroke-width="1.3" stroke-linecap="round" opacity=".9"/></svg>'}
var TYPES={stock:'Stock',etf:'ETF',fund:'Mutual fund',gold:'Gold',sukuk:'Sukuk',bond:'Bond',realestate:'Real estate',other:'Other'};
var openInvs=function(){return S.invs.filter(function(v){return v.status==='open'})};
var ageDays=function(iso){return Math.floor((Date.now()-new Date(iso).getTime())/86400000)};
var ageText=function(iso){var d=ageDays(iso);return d<=0?'today':d===1?'yesterday':d+' days ago'};
var sgn=function(n,d){return (n>=0?'+':'−')+money(Math.abs(n),base(),d==null?0:d)};
var pctTxt=function(x){return (x>=0?'+':'−')+(Math.abs(x)*100).toFixed(1)+'%'};
var mShort=function(m){var p=m.split('-');return new Date(+p[0],+p[1]-1,1).toLocaleDateString('en-GB',{month:'short'})};
function invCalc(v){
  var q=+v.quantity||0,cost=r2(q*(+v.buy_price||0)+(+v.fees||0));
  var divs=r2(liveTx().filter(function(t){return t.investment_id===v.id&&t.kind==='income'&&!t.is_adjustment}).reduce(function(s,t){return s+(+t.amount_base||0)},0));
  if(v.status==='sold'){var pr=r2(q*(+v.sold_price||0)-(+v.sale_fees||0));return {cost:cost,value:0,proceeds:pr,pl:r2(pr-cost),pct:cost?(pr-cost)/cost:0,divs:divs}}
  var val=r2(q*(+v.current_price||0));return {cost:cost,value:val,pl:r2(val-cost),pct:cost?(val-cost)/cost:0,divs:divs}}
function worth(){
  var b=balances(),tb=totalBase(b);
  var inv=r2(openInvs().reduce(function(s,v){return s+(+v.quantity||0)*(+v.current_price||0)},0));
  var other=r2(S.assets.reduce(function(s,a){return s+(+a.value||0)},0)),debt=r2(S.debts.reduce(function(s,d){return s+(+d.balance||0)},0));
  var lt=loanTotals(),assets=r2(tb.sum+inv+other+lt.owed),liab=r2(debt+lt.owe);
  return {cash:tb.sum,inv:inv,other:other,owed:lt.owed,owe:lt.owe,assets:assets,liab:liab,netWorth:r2(assets-liab),missing:tb.missing}}
function realMoney(w){return r2(w.cash+w.owed-w.liab)}
function realLine(w){return '<span class="nw-real"><span>Cash and money lent'+(w.liab>0?', after debts':'')+'</span><b>'+money(realMoney(w),base(),0)+'</b></span>'}
var snapT=0;
async function maybeSnapshot(){
  if(!S.ready||!S.settings||!S.accounts.length||!S.session)return;
  var w=worth();if(w.missing.length)return;
  var month=today().slice(0,7)+'-01',ex=S.snaps.find(function(s){return s.month===month});
  if(ex&&r2(ex.net_worth)===w.netWorth&&r2(ex.assets)===w.assets&&r2(ex.liabilities)===w.liab)return;
  try{var r=await sb.from('net_worth_snapshots').upsert({user_id:S.session.user.id,month:month,assets:w.assets,liabilities:w.liab,net_worth:w.netWorth,details:{cash:w.cash,investments:w.inv,other:w.other}},{onConflict:'user_id,month'}).select();
    if(r.error)throw r.error;S.snaps=S.snaps.filter(function(s){return s.month!==month}).concat(r.data[0])}catch(e){}}
function spark(points){
  if(points.length<2)return '<p class="muted sm">History builds up month by month. Today is the first point.</p>';
  var W=320,H=120,pl=10,pr=10,pt=14,pb=24,vals=points.map(function(p){return p.v}),mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);if(mx===mn){mx+=1;mn-=1}
  var X=function(i){return pl+i*(W-pl-pr)/(points.length-1)},Y=function(v){return pt+(mx-v)*(H-pt-pb)/(mx-mn)},last=points.length-1;
  var line=points.map(function(p,i){return (i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)}).join(' ');
  var area=line+' L'+X(last).toFixed(1)+' '+(H-pb)+' L'+X(0).toFixed(1)+' '+(H-pb)+' Z';
  var labels=points.map(function(p,i){return (points.length<=6||(last-i)%2===0)?'<text x="'+X(i).toFixed(1)+'" y="'+(H-7)+'" text-anchor="middle" style="fill:var(--muted);font-size:10px">'+esc(p.l)+'</text>':''}).join('');
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Net worth by month" style="display:block"><path d="'+area+'" style="fill:var(--accent-soft);stroke:none"/><path d="'+line+'" style="fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round"/><circle cx="'+X(last).toFixed(1)+'" cy="'+Y(vals[last]).toFixed(1)+'" r="4" style="fill:var(--accent)"/>'+labels+'</svg>'}
function vWealth(){
  var tabs=[['networth','Net worth'],['accounts','Accounts'],['investments','Investments'],['loans','Loans']];
  return '<div class="pagehead"><div><h1>Wealth</h1></div></div><div class="seg" role="group" aria-label="Section">'+tabs.map(function(t){return '<button data-act="wtab" data-v="'+t[0]+'" aria-pressed="'+(S.wtab===t[0])+'">'+si(t[0])+'<span>'+t[1]+'</span></button>'}).join('')+'</div>'+
    (S.wtab==='accounts'?accountsBody():S.wtab==='investments'?invBody():S.wtab==='loans'?loansBody():nwBody())}
function nwBody(){
  var w=worth(),h='';
  if(w.missing.length)h+='<div class="note"><span>Set the '+esc(w.missing.join(', '))+' exchange rate in Settings so those balances count.</span></div>';
  var snaps=S.snaps.slice().sort(function(a,b){return a.month<b.month?-1:1}).slice(-12),prev=snaps.filter(function(s){return s.month<today().slice(0,7)+'-01'}).pop();
  h+='<section class="hero"><span class="eyebrow">Net worth</span><div class="hero-num">'+money(w.netWorth,base(),0)+'</div><div style="display:flex;gap:28px;flex-wrap:wrap;margin-top:6px"><div><span class="sm" style="color:var(--hero-mute)">Assets</span><br><b>'+money(w.assets,base(),0)+'</b></div><div><span class="sm" style="color:var(--hero-mute)">Debts</span><br><b>'+money(w.liab,base(),0)+'</b></div></div>'+realLine(w)+
    (prev?'<p>'+sgn(w.netWorth-prev.net_worth)+' since '+mShort(prev.month.slice(0,7))+'</p>':'')+'</section>';
  h+='<div class="card"><h2>History</h2>'+spark(snaps.map(function(s){return {l:mShort(s.month.slice(0,7)),v:+s.net_worth}}))+'</div>';
  h+='<div class="card"><h2>What you own<button class="linkbtn" data-act="simple" data-k="assets">Add other asset</button></h2><div class="list">'+
    '<button class="row" data-act="wtab" data-v="accounts"><span class="r-main"><b>Cash and accounts</b><small>'+activeAccounts().length+' accounts</small></span><span class="amt">'+money(w.cash,base(),0)+'</span></button>'+
    '<button class="row" data-act="wtab" data-v="investments"><span class="r-main"><b>Investments</b><small>'+openInvs().length+' holdings, at today\'s value</small></span><span class="amt">'+money(w.inv,base(),0)+'</span></button>'+
    (w.owed>0?'<button class="row" data-act="wtab" data-v="loans"><span class="r-main"><b>Owed to you</b><small>Money you lent</small></span><span class="amt">'+money(w.owed,base(),0)+'</span></button>':'')+
    S.assets.map(function(a){return '<button class="row" data-act="simple" data-k="assets" data-id="'+esc(a.id)+'"><span class="r-main"><b>'+esc(a.name)+'</b><small>Other asset</small></span><span class="amt">'+money(a.value,base(),0)+'</span></button>'}).join('')+'</div></div>';
  h+='<div class="card"><h2>What you owe<button class="linkbtn" data-act="simple" data-k="liabilities">Add debt</button></h2>'+(S.debts.length||w.owe>0?'<div class="list">'+(w.owe>0?'<button class="row" data-act="wtab" data-v="loans"><span class="r-main"><b>Borrowed from people</b><small>Money you owe</small></span><span class="amt">'+money(w.owe,base(),0)+'</span></button>':'')+S.debts.map(function(d){return '<button class="row" data-act="simple" data-k="liabilities" data-id="'+esc(d.id)+'"><span class="r-main"><b>'+esc(d.name)+'</b>'+(+d.min_payment>0?'<small>Pays '+money(d.min_payment,base(),0)+' a month</small>':'')+'</span><span class="amt">'+money(d.balance,base(),0)+'</span></button>'}).join('')+'</div>':'<p class="muted sm">No debts recorded.</p>')+'</div>';
  h+='<p class="sm muted">Money set aside in funds is not added on top. It already sits inside your accounts and investments.</p>';
  return h}
function invBody(){
  var all=S.invs.map(function(v){return Object.assign({v:v},invCalc(v))}),open=all.filter(function(x){return x.v.status==='open'}).sort(function(a,b){return b.value-a.value}),sold=all.filter(function(x){return x.v.status==='sold'});
  var tv=r2(open.reduce(function(s,x){return s+x.value},0)),tc=r2(open.reduce(function(s,x){return s+x.cost},0)),tp=r2(tv-tc),td=r2(all.reduce(function(s,x){return s+x.divs},0));
  var h='<div class="actions"><button class="btn primary" data-act="inv-add">Add investment</button>'+(open.length?'<button class="btn" data-act="prices-all">Update prices</button>':'')+'</div>';
  if(!all.length)return h+'<div class="card"><h2>Your investments</h2><p class="muted">Nothing here yet. Tap Add investment and choose "I already own it". Enter what you paid and what it is worth today. Your account balances will not change.</p></div>';
  h+='<section class="hero"><span class="eyebrow">Worth today</span><div class="hero-num">'+money(tv,base(),0)+'</div><p>Paid '+money(tc,base(),0)+' · '+sgn(tp)+' ('+pctTxt(tc?tp/tc:0)+')</p></section>';
  h+='<div class="three"><div class="kpi"><span>Paid ('+esc(base())+')</span><b>'+plain(tc,0)+'</b></div><div class="kpi"><span>Profit or loss</span><b class="'+(tp<0?'neg':'pos')+'">'+plain(tp,0)+'</b></div><div class="kpi"><span>Dividends</span><b>'+plain(td,0)+'</b></div></div>';
  if(open.length){
    h+='<div class="card"><h2>Holdings</h2><p class="sm muted" style="display:flex;align-items:center;gap:4px;margin:0 0 4px">'+coinIcon(16)+' = money you put in. The arrow is green if it earned, red if it lost.</p><div class="list">'+open.map(function(x){var v=x.v,old=ageDays(v.price_updated_at)>30;
      return '<button class="row" data-act="inv" data-id="'+esc(v.id)+'"><span class="r-main"><b>'+esc(v.name)+'</b><small style="white-space:normal">'+esc(TYPES[v.type]||'Other')+(v.platform?' · '+esc(v.platform):'')+' · price '+ageText(v.price_updated_at)+(old?' (old)':'')+'</small></span><span class="amt"><span style="display:flex;align-items:center;justify-content:flex-end;gap:7px"><span class="putin" aria-label="Money you put in" style="display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:500;color:var(--muted,#6b7a90)">'+coinIcon(19)+plain(x.cost,0)+'</span><span class="'+(x.pl<0?'neg':x.pl>0?'pos':'muted')+'" style="display:inline-flex" aria-label="'+(x.pl<0?'Lost':x.pl>0?'Earned':'No change')+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span><span>'+money(x.value,base(),0)+'</span></span><small class="'+(x.pl<0?'neg':'pos')+'">'+sgn(x.pl)+' · '+pctTxt(x.pct)+'</small></span></button>'}).join('')+'</div></div>';
    var plat={};open.forEach(function(x){var k=x.v.platform||'Not recorded';plat[k]=r2((plat[k]||0)+x.value)});
    var ty={};open.forEach(function(x){var k=TYPES[x.v.type]||'Other';ty[k]=r2((ty[k]||0)+x.value)});
    var grp=function(o){return Object.keys(o).sort(function(a,b){return o[b]-o[a]}).map(function(k){return '<div class="row"><span class="r-main"><b>'+esc(k)+'</b></span><span class="amt">'+money(o[k],base(),0)+'<small>'+(tv?(o[k]/tv*100).toFixed(0):0)+'%</small></span></div>'}).join('')};
    h+='<div class="card"><h2>Where it is held</h2><div class="list">'+grp(plat)+'</div></div><div class="card"><h2>By type</h2><div class="list">'+grp(ty)+'</div></div>'}
  if(sold.length)h+='<div class="card"><h2>Sold</h2><div class="list">'+sold.map(function(x){var v=x.v;return '<button class="row" data-act="inv" data-id="'+esc(v.id)+'"><span class="r-main"><b>'+esc(v.name)+'</b><small>Sold '+fmtDay(v.sold_date)+'</small></span><span class="amt">'+money(x.proceeds,base(),0)+'<small class="'+(x.pl<0?'neg':'pos')+'">'+sgn(x.pl)+' made</small></span></button>'}).join('')+'</div></div>';
  return h}
var baseAccs=function(){return activeAccounts().filter(function(a){return a.currency===base()})};
var accOptions=function(sel,none){return (none?'<option value="">'+none+'</option>':'')+baseAccs().map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===sel?' selected':'')+'>'+esc(a.name)+'</option>'}).join('')};
function openInvForm(id){
  var v=id?S.invs.find(function(x){return x.id===id}):null;S.imode='own';S.pm='unit';S.cm='unit';S.form={invId:id||null};
  var plats=[];S.invs.forEach(function(x){if(x.platform&&plats.indexOf(x.platform)<0)plats.push(x.platform)});
  showSheet('<h2>'+(v?'Edit investment':'Add investment')+'</h2><div id="invform" data-prev="inv" class="stackf">'+
   (!v?'<div class="seg" role="group" aria-label="How"><button data-act="inv-mode" data-v="own" aria-pressed="true">I already own it</button><button data-act="inv-mode" data-v="buy" aria-pressed="false">I am buying it now</button></div><p class="sm muted" id="mode-help">It will not change any account balance. Use this for things you bought before using the app.</p>':'')+
   '<div class="field"><label for="i-name">Name</label><input type="text" id="i-name" maxlength="80" value="'+esc(v?v.name:'')+'" placeholder="e.g. US stock ETF"></div>'+
   '<div class="two"><div class="field"><label for="i-type">Type</label><select id="i-type">'+Object.keys(TYPES).filter(function(k){return k!=='fund'||S.purchOk||(v&&v.type==='fund')}).map(function(k){return '<option value="'+k+'"'+(v&&v.type===k?' selected':'')+'>'+TYPES[k]+'</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="i-plat">Held at</label><input type="text" id="i-plat" list="plats" maxlength="60" value="'+esc(v?v.platform||'':'')+'" placeholder="Broker, bank, home"><datalist id="plats">'+plats.map(function(p){return '<option value="'+esc(p)+'">'}).join('')+'</datalist></div></div>'+
   '<div class="field"><label for="i-qty">Quantity (units, shares, grams)</label><input type="text" id="i-qty" inputmode="decimal" value="'+(v?esc(+v.quantity):'')+'" placeholder="e.g. 1.04"></div>'+
   '<div class="field"><label>What you paid ('+esc(base())+')</label>'+amtSeg('inv-pm','pm')+'<input type="text" id="i-bp" inputmode="decimal" value="'+(v?esc(+v.buy_price):'')+'" placeholder="Price of one unit"><input type="text" id="i-btot" inputmode="decimal" placeholder="Total you paid for all of it" hidden></div>'+
   '<div class="two"><div class="field"><label for="i-fees">Fees paid (optional)</label><input type="text" id="i-fees" inputmode="decimal" value="'+(v&&+v.fees?esc(+v.fees):'')+'" placeholder="0"></div>'+
   '<div class="field"><label for="i-date">Date bought</label><input type="date" id="i-date" value="'+esc(v?v.buy_date:today())+'"></div></div>'+
   '<div class="field"><label>Worth today ('+esc(base())+')</label>'+amtSeg('inv-cm','cm')+'<input type="text" id="i-cp" inputmode="decimal" value="'+(v?esc(+v.current_price):'')+'" placeholder="Same as paid if you leave it empty"><input type="text" id="i-ctot" inputmode="decimal" placeholder="Total it is worth now. Empty = same as paid" hidden></div>'+
   '<div class="field" id="pay-wrap" hidden><label for="i-acct">Pay from</label><select id="i-acct">'+accOptions('')+'</select></div>'+
   '<div class="field"><label for="i-notes">Note (optional)</label><input type="text" id="i-notes" maxlength="300" value="'+esc(v?v.notes||'':'')+'"></div>'+
   '<div id="i-prev" class="muted sm"></div></div><div class="err" id="i-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="inv-save">Save</button></div></div>');
  prevCalc('inv')}
function amtSeg(act,key){return '<div class="seg" role="group" style="margin-bottom:2px"><button type="button" data-act="'+act+'" data-v="unit" aria-pressed="'+(S[key]==='unit')+'">Per unit</button><button type="button" data-act="'+act+'" data-v="total" aria-pressed="'+(S[key]==='total')+'">Whole amount</button></div>'}
function gv(i){var e=document.getElementById(i);return e?num(e.value):NaN}
function invPaid(){var q=gv('i-qty');return S.pm==='total'?(q>0?gv('i-btot')/q:NaN):gv('i-bp')}
function invWorth(){var bp=invPaid(),q=gv('i-qty');if(S.cm==='total'){var t=$('#i-ctot').value.trim();return t===''?bp:(q>0?num(t)/q:NaN)}var r=$('#i-cp').value.trim();return r===''?bp:num(r)}
function invSwitch(which,to){var q=gv('i-qty'),u=which==='pm'?'i-bp':'i-cp',t=which==='pm'?'i-btot':'i-ctot',cur=S[which];if(cur===to)return;
  var fix=function(x){return isFinite(x)?String(Math.round(x*100)/100):''};
  if(to==='total'){var uv=gv(u);$(('#'+t)).value=(q>0&&uv>=0)?fix(q*uv):''}
  else{var tv=gv(t);$(('#'+u)).value=(q>0&&tv>=0)?String(Math.round(tv/q*1e6)/1e6):''}
  S[which]=to;$('#'+u).hidden=to==='total';$('#'+t).hidden=to!=='total';
  document.querySelectorAll('[data-act='+(which==='pm'?'inv-pm':'inv-cm')+']').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===to))});prevCalc('inv')}
function prevCalc(k){
  var g=function(i){var e=document.getElementById(i);return e?num(e.value):NaN};
  if(k==='inv'){var q=g('i-qty'),bp=invPaid(),f=$('#i-fees')&&$('#i-fees').value.trim()===''?0:g('i-fees'),cp=invWorth(),el=$('#i-prev');if(!el)return;
    if(q>0&&bp>=0){var cost=r2(q*bp+(isFinite(f)?f:0)),val=r2(q*(isFinite(cp)?cp:bp));el.textContent='One unit: paid '+money(bp,base(),2)+' · worth '+money(isFinite(cp)?cp:bp,base(),2)+'. '+'Total paid '+money(cost,base())+' · Worth today '+money(val,base())+' · '+sgn(val-cost,2)}else el.textContent=''}
  else if(k==='sell'){var v=S.invs.find(function(x){return x.id===S.form.invId}),sq=g('s-qty'),sp=g('s-price'),sf=$('#s-fees').value.trim()===''?0:g('s-fees'),el2=$('#s-prev');
    if(v&&sq>0&&sp>=0){var pr=r2(sq*sp-(isFinite(sf)?sf:0)),cs=r2((+v.quantity>0?sq/+v.quantity:0)*invCalc(v).cost);el2.textContent='You receive '+money(pr,base())+' · Profit on this sale '+sgn(pr-cs,2)}else el2.textContent=''}
  else if(k==='bm'){bmPrev()}
  else if(k==='price'){var v2=S.invs.find(function(x){return x.id===S.form.invId}),np=g('p-price'),el3=$('#p-prev');if(v2&&np>=0)el3.textContent='New value '+money(r2(+v2.quantity*np),base())+' · '+sgn(r2(+v2.quantity*np)-invCalc(v2).cost,2)+' against what you paid';else el3.textContent=''}}
async function saveInv(){
  var err=$('#i-err'),id=S.form.invId,old=id?S.invs.find(function(x){return x.id===id}):null,mode=S.imode;
  var name=$('#i-name').value.trim(),q=num($('#i-qty').value),bp=invPaid(),fees=$('#i-fees').value.trim()===''?0:num($('#i-fees').value),date=$('#i-date').value,cp=invWorth();
  if(!name){err.textContent='Give it a name.';return}if(!(q>0)){err.textContent='Enter the quantity.';return}if(!(bp>=0)){err.textContent=S.pm==='total'?'Enter the total you paid.':'Enter the price you paid per unit.';return}
  if(!isFinite(fees)||fees<0){err.textContent='Fees must be a number, or empty.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}if(!(cp>=0)){err.textContent='Enter what it is worth today.';return}
  var row={name:name,type:$('#i-type').value,platform:$('#i-plat').value.trim()||null,currency:base(),quantity:q,buy_price:Math.round(bp*1e6)/1e6,fees:r2(fees),buy_date:date,current_price:Math.round(cp*1e6)/1e6,notes:$('#i-notes').value.trim()||null};
  var accId=$('#i-acct')?$('#i-acct').value:'';if(!id&&mode==='buy'&&!accId){err.textContent='Choose the account to pay from.';return}
  var btn=document.querySelector('[data-act="inv-save"]');btn.disabled=true;
  try{
    if(id){if(+old.current_price!==cp)row.price_updated_at=new Date().toISOString();var u=await updateRow('investments',id,row);S.invs=S.invs.map(function(x){return x.id===id?u:x})}
    else{row.price_updated_at=new Date().toISOString();row.status='open';var n=(await insertRows('investments',[row]))[0];
      if(mode==='buy'){try{var cost=r2(q*bp+fees);var t=await insertRows('transactions',[{kind:'expense',account_id:accId,amount:cost,rate:1,date:date,description:'Bought '+name,is_adjustment:true,investment_id:n.id}]);S.tx=S.tx.concat(t)}
        catch(e2){try{await deleteRow('investments',n.id)}catch(e3){}throw e2}}
      S.invs=S.invs.concat(n)}
    closeSheet();render();toast('Saved')}
  catch(e){err.textContent=friendly(e);btn.disabled=false}}
function openInv(id){
  var v=S.invs.find(function(x){return x.id===id});if(!v)return;var c=invCalc(v),open=v.status==='open';
  var row=function(l,val,cls){return '<div class="row"><span class="r-main"><b class="muted" style="font-weight:400">'+l+'</b></span><span class="amt '+(cls||'')+'">'+val+'</span></div>'};
  var pl=open?row('Profit or loss',sgn(c.pl,2)+' ('+pctTxt(c.pct)+')',c.pl<0?'neg':'pos'):row('Profit made on the sale',sgn(c.pl,2)+' ('+pctTxt(c.pct)+')',c.pl<0?'neg':'pos');
  showSheet('<h2>'+esc(v.name)+'</h2><p class="muted sm">'+esc(TYPES[v.type]||'Other')+(v.platform?' · '+esc(v.platform):'')+'</p><div class="list">'+
    row('Quantity',String(+v.quantity))+row('Bought',fmtDay(v.buy_date))+row('Paid per unit',money(v.buy_price,base()))+row('Fees',money(v.fees,base()))+row('Total paid',money(c.cost,base()))+
    (open?row('Price per unit now',money(v.current_price,base())+'<small>updated '+ageText(v.price_updated_at)+'</small>')+row('Worth today',money(c.value,base())):row('Sold',fmtDay(v.sold_date))+row('Sale price per unit',money(v.sold_price,base()))+row('Received after fees',money(c.proceeds,base())))+
    pl+row('Dividends received',money(c.divs,base()))+row('Total return incl. dividends',sgn(r2(c.pl+c.divs),2),(c.pl+c.divs)<0?'neg':'pos')+'</div>'+purchSection(v)+(v.notes?'<p class="sm muted">'+esc(v.notes)+'</p>':'')+
    (open?'<div class="actions"><button class="btn primary" data-act="inv-more" data-id="'+esc(id)+'">'+moreWord(v)+'</button></div><div class="actions"><button class="btn" data-act="inv-price" data-id="'+esc(id)+'">Update price</button><button class="btn" data-act="inv-div" data-id="'+esc(id)+'">Record dividend</button></div><div class="actions"><button class="btn" data-act="inv-sell" data-id="'+esc(id)+'">Sell</button><button class="btn" data-act="inv-edit" data-id="'+esc(id)+'">Edit</button></div>':'')+
    '<div class="actions"><button class="btn" data-act="close">Close</button><button class="btn danger" data-act="inv-del" data-id="'+esc(id)+'">Delete</button></div>')}
function openPrice(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};
  showSheet('<h2>Update price</h2><p class="muted">'+esc(v.name)+' · '+String(+v.quantity)+' units</p><div data-prev="price"><div class="field"><label for="p-price">Worth per unit now ('+esc(base())+')</label><input type="text" id="p-price" class="bigamt" inputmode="decimal" value="'+esc(+v.current_price)+'"></div><div id="p-prev" class="muted sm" style="margin-top:8px"></div></div><div class="err" id="p-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="price-save">Save</button></div>');prevCalc('price')}
async function savePrice(){var id=S.form.invId,p=num($('#p-price').value);if(!(p>=0)){$('#p-err').textContent='Enter the price.';return}
  try{var u=await updateRow('investments',id,{current_price:p,price_updated_at:new Date().toISOString()});S.invs=S.invs.map(function(x){return x.id===id?u:x});closeSheet();render();toast('Price updated')}catch(e){$('#p-err').textContent=friendly(e)}}
function openPricesAll(){
  var l=openInvs().sort(function(a,b){return a.name<b.name?-1:1});
  showSheet('<h2>Update prices</h2><p class="sm muted">Enter what one unit is worth today. Leave a price as it is if nothing changed.</p><div class="stackf">'+l.map(function(v){return '<div class="field"><label for="pp-'+esc(v.id)+'">'+esc(v.name)+' (updated '+ageText(v.price_updated_at)+')</label><input type="text" id="pp-'+esc(v.id)+'" inputmode="decimal" data-id="'+esc(v.id)+'" data-old="'+esc(+v.current_price)+'" value="'+esc(+v.current_price)+'"></div>'}).join('')+'</div><div class="err" id="pp-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="prices-save">Save prices</button></div></div>')}
async function savePricesAll(){
  var inputs=[].slice.call(document.querySelectorAll('[id^="pp-"][data-id]')),jobs=[];
  for(var i=0;i<inputs.length;i++){var p=num(inputs[i].value);if(!(p>=0)){$('#pp-err').textContent='Check the prices. Each must be a number.';return}if(p!==+inputs[i].dataset.old)jobs.push({id:inputs[i].dataset.id,p:p})}
  try{for(var j=0;j<jobs.length;j++){var u=await updateRow('investments',jobs[j].id,{current_price:jobs[j].p,price_updated_at:new Date().toISOString()});S.invs=S.invs.map(function(x){return x.id===u.id?u:x})}
    closeSheet();render();toast(jobs.length?jobs.length+' prices updated':'No changes')}catch(e){$('#pp-err').textContent=friendly(e);render()}}
function openDividend(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};
  showSheet('<h2>Record dividend</h2><p class="muted">'+esc(v.name)+'</p><div class="field"><label for="d-amt">Amount received ('+esc(base())+')</label><input type="text" id="d-amt" class="bigamt" inputmode="decimal"></div><div class="two"><div class="field"><label for="d-date">Date</label><input type="date" id="d-date" value="'+today()+'"></div><div class="field"><label for="d-acct">Received in</label><select id="d-acct">'+accOptions('')+'</select></div></div><p class="sm muted">This counts as income this month.</p><div class="err" id="d-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="div-save">Save</button></div>')}
async function saveDividend(){
  var id=S.form.invId,v=S.invs.find(function(x){return x.id===id}),amt=num($('#d-amt').value),date=$('#d-date').value,acct=$('#d-acct').value,err=$('#d-err');
  if(!(amt>0)){err.textContent='Enter the amount.';return}if(!acct){err.textContent='Choose the account it was paid into.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  var dc=S.cats.find(function(c){return c.kind==='income'&&c.name==='Dividends'})||S.cats.find(function(c){return c.kind==='income'&&c.name==='Investment income'});
  try{var t=await insertRows('transactions',[{kind:'income',account_id:acct,amount:r2(amt),rate:1,date:date,description:'Dividend from '+v.name,category_id:dc?dc.id:null,investment_id:id}]);S.tx=S.tx.concat(t);closeSheet();render();toast('Dividend recorded')}catch(e){err.textContent=friendly(e)}}
function openSell(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};
  showSheet('<h2>Sell</h2><p class="muted">'+esc(v.name)+' · you hold '+String(+v.quantity)+'</p><div data-prev="sell" class="stackf"><div class="two"><div class="field"><label for="s-qty">Quantity sold</label><input type="text" id="s-qty" inputmode="decimal" value="'+esc(+v.quantity)+'"></div><div class="field"><label for="s-price">Sale price per unit</label><input type="text" id="s-price" inputmode="decimal" value="'+esc(+v.current_price)+'"></div></div>'+
   '<div class="two"><div class="field"><label for="s-fees">Fees (optional)</label><input type="text" id="s-fees" inputmode="decimal" placeholder="0"></div><div class="field"><label for="s-date">Date</label><input type="date" id="s-date" value="'+today()+'"></div></div>'+
   '<div class="field"><label for="s-acct">Money goes into</label><select id="s-acct">'+accOptions('','Do not record in an account')+'</select></div><div id="s-prev" class="muted sm"></div></div><div class="err" id="s-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="sell-save">Confirm sale</button></div>');prevCalc('sell')}
async function saveSell(){
  var id=S.form.invId,v=S.invs.find(function(x){return x.id===id}),Q=+v.quantity,q=num($('#s-qty').value),p=num($('#s-price').value),fees=$('#s-fees').value.trim()===''?0:num($('#s-fees').value),date=$('#s-date').value,acct=$('#s-acct').value,err=$('#s-err');
  if(!(q>0)||q>Q+1e-9){err.textContent='Quantity must be between 0 and '+Q+'.';return}if(!(p>=0)){err.textContent='Enter the sale price per unit.';return}if(!isFinite(fees)||fees<0){err.textContent='Fees must be a number, or empty.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  var proceeds=r2(q*p-fees),soldId=id;
  try{
    if(Math.abs(q-Q)<1e-9){var u=await updateRow('investments',id,{status:'sold',sold_date:date,sold_price:p,sale_fees:r2(fees)});S.invs=S.invs.map(function(x){return x.id===id?u:x})}
    else{var ratio=q/Q,fs=r2((+v.fees||0)*ratio);
      var ins=(await insertRows('investments',[{name:v.name,type:v.type,platform:v.platform,currency:v.currency,quantity:q,buy_price:v.buy_price,fees:fs,buy_date:v.buy_date,current_price:v.current_price,price_updated_at:v.price_updated_at,status:'sold',sold_date:date,sold_price:p,sale_fees:r2(fees),notes:v.notes}]))[0];soldId=ins.id;
      var rest=await updateRow('investments',id,{quantity:Math.round((Q-q)*1e6)/1e6,fees:r2((+v.fees||0)-fs)});
      S.invs=S.invs.map(function(x){return x.id===id?rest:x}).concat(ins)}
    if(acct&&proceeds>0){var t=await insertRows('transactions',[{kind:'income',account_id:acct,amount:proceeds,rate:1,date:date,description:'Sold '+v.name,is_adjustment:true,investment_id:soldId}]);S.tx=S.tx.concat(t)}
    closeSheet();render();toast('Sale recorded')}
  catch(e){err.textContent=friendly(e)}}
async function deleteInv(id){try{await deleteRow('investments',id);S.invs=S.invs.filter(function(x){return x.id!==id});S.purch=(S.purch||[]).filter(function(p){return p.investment_id!==id});S.tx=S.tx.map(function(t){return t.investment_id===id?Object.assign({},t,{investment_id:null}):t});closeSheet();render();toast('Deleted')}catch(e){toast(friendly(e))}}
/* other assets and debts */
function openSimple(k,id){
  var isA=k==='assets',list=isA?S.assets:S.debts,it=id?list.find(function(x){return x.id===id}):null;S.form={simple:k,id:id||null};
  showSheet('<h2>'+(it?'Edit':'Add')+(isA?' other asset':' debt')+'</h2><div class="field"><label for="x-name">Name</label><input type="text" id="x-name" maxlength="80" value="'+esc(it?it.name:'')+'" placeholder="'+(isA?'e.g. Car, gold jewellery':'e.g. Car loan')+'"></div>'+
   '<div class="field"><label for="x-amt">'+(isA?'Worth today':'Amount still owed')+' ('+esc(base())+')</label><input type="text" id="x-amt" class="bigamt" inputmode="decimal" value="'+(it?esc(+(isA?it.value:it.balance)):'')+'"></div>'+
   (isA?'<p class="sm muted">Use a cautious value, what you could realistically sell it for.</p>':'<div class="field"><label for="x-pay">Monthly payment (optional)</label><input type="text" id="x-pay" inputmode="decimal" value="'+(it&&+it.min_payment?esc(+it.min_payment):'')+'"></div>')+
   '<div class="err" id="x-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="simple-save">Save</button></div>'+(it?'<button class="btn danger" data-act="simple-del">Delete</button>':''))}
async function saveSimple(){
  var k=S.form.simple,id=S.form.id,isA=k==='assets',name=$('#x-name').value.trim(),amt=num($('#x-amt').value),err=$('#x-err');
  if(!name){err.textContent='Give it a name.';return}if(!(amt>=0)){err.textContent='Enter the amount.';return}
  var row=isA?{name:name,value:r2(amt),updated_at:new Date().toISOString()}:{name:name,balance:r2(amt),min_payment:$('#x-pay').value.trim()===''?0:Math.max(0,r2(num($('#x-pay').value)||0)),updated_at:new Date().toISOString()};
  try{var saved=id?await updateRow(k,id,row):(await insertRows(k,[row]))[0];
    if(isA)S.assets=id?S.assets.map(function(x){return x.id===id?saved:x}):S.assets.concat(saved);else S.debts=id?S.debts.map(function(x){return x.id===id?saved:x}):S.debts.concat(saved);
    closeSheet();render();toast('Saved')}catch(e){err.textContent=friendly(e)}}
async function deleteSimple(){var k=S.form.simple,id=S.form.id;try{await deleteRow(k,id);if(k==='assets')S.assets=S.assets.filter(function(x){return x.id!==id});else S.debts=S.debts.filter(function(x){return x.id!==id});closeSheet();render();toast('Deleted')}catch(e){toast(friendly(e))}}

