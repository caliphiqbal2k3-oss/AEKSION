/* ---------- wealth: investments, other assets, debts, net worth ---------- */
var TYPES={stock:'Stock',etf:'ETF',fund:'Mutual fund',gold:'Gold',sukuk:'Sukuk',bond:'Bond',realestate:'Real estate',other:'Other'};
var openInvs=function(){return S.invs.filter(function(v){return v.status==='open'})};
var ageDays=function(iso){return Math.floor((Date.now()-new Date(iso).getTime())/86400000)};
var ageText=function(iso){var d=ageDays(iso);return d<=0?'today':d===1?'yesterday':d+' days ago'};
var sgn=function(n,d){return (n>=0?'+':'−')+money(Math.abs(n),base(),d==null?0:d)};
var pctTxt=function(x){if(gmHide())return GM_D;return (x>=0?'+':'−')+(Math.abs(x)*100).toFixed(1)+'%'};
var mShort=function(m){var p=m.split('-');return new Date(+p[0],+p[1]-1,1).toLocaleDateString('en-GB',{month:'short'})};
function invCalc(v){
  var q=+v.quantity||0,cost=r2(q*(+v.buy_price||0)+(+v.fees||0));
  var divs=r2(liveTx().filter(function(t){return t.investment_id===v.id&&t.kind==='income'&&!t.is_adjustment}).reduce(function(s,t){return s+(+t.amount_base||0)},0));
  if(v.status==='sold'){var pr=r2(q*(+v.sold_price||0)-(+v.sale_fees||0));return {cost:cost,value:0,proceeds:pr,pl:r2(pr-cost),pct:cost?(pr-cost)/cost:0,divs:divs}}
  var val=r2(q*(+v.current_price||0));return {cost:cost,value:val,pl:r2(val-cost),pct:cost?(val-cost)/cost:0,divs:divs}}
function worth(){
  var b=balances(),tb=totalBase(b);tb=Object.assign({},tb,{sum:r2(tb.sum-amanaHeld())});
  var inv=r2(openInvs().reduce(function(s,v){return s+(+v.quantity||0)*(+v.current_price||0)},0)+(typeof fmKeptTotal==='function'?fmKeptTotal():0));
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
    if(r.error)throw r.error;S.snaps=S.snaps.filter(function(s){return s.month!==month}).concat(r.data[0])}catch(e){}
  nwDaySave(w)}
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
    (S.wtab==='accounts'?accountsBody():S.wtab==='investments'?invScreen():S.wtab==='loans'?loansScreen():nwBody())}
function nwBody(){
  var w=worth(),h='';
  if(w.missing.length)h+='<div class="note"><span>Set the '+esc(w.missing.join(', '))+' exchange rate in Settings so those balances count.</span></div>';
  var snaps=S.snaps.slice().sort(function(a,b){return a.month<b.month?-1:1}).slice(-12),prev=snaps.filter(function(s){return s.month<today().slice(0,7)+'-01'}).pop();
  h+='<section class="hero"><span class="eyebrow">Net worth</span><div class="hero-num">'+money(w.netWorth,base(),0)+'</div><div style="display:flex;gap:28px;flex-wrap:wrap;margin-top:6px"><div><span class="sm" style="color:var(--hero-mute)">Assets</span><br><b>'+moneyBig(w.assets)+'</b></div><div><span class="sm" style="color:var(--hero-mute)">Debts</span><br><b>'+moneyBig(w.liab)+'</b></div></div>'+realLine(w)+pkWorthLine()+
    (prev?'<p>'+(function(d){return d===0?'No change':(d>0?'Up ':'Down ')+money(Math.abs(d),base(),0)})(w.netWorth-prev.net_worth)+' since '+mShort(prev.month.slice(0,7))+'</p>':'')+'</section>';
  var seg=[['In accounts',Math.max(0,w.cash),'var(--p1)'],['Investments',w.inv,'#A3E635'],['Other assets',w.other,'var(--p3)'],['Owed to you',w.owed,'var(--p5)'],['Debts',w.liab,'var(--bad)']],tot=Math.max(1,seg.reduce(function(a,x){return a+Math.max(0,x[1])},0));
  h+='<div class="card dist"><h2>Asset distribution</h2><span class="stack" role="img" aria-label="Assets by type, and debts">'+seg.map(function(x){return '<i style="width:'+Math.max(0,x[1]/tot*100).toFixed(1)+'%;background:'+x[2]+'"></i>'}).join('')+'</span><div class="dleg">'+seg.filter(function(x){return x[1]>0}).map(function(x){return '<div><i style="background:'+x[2]+'"></i><span>'+x[0]+'</span><b>'+(x[1]/tot*100).toFixed(1)+'%</b></div>'}).join('')+'</div></div>';
  h+='<div class="card"><h2>History</h2>'+spark(snaps.map(function(s){return {l:mShort(s.month.slice(0,7)),v:+s.net_worth}}))+'</div>';
  var trow=function(ic,tone,t,sub,amt,at){return '<button class="row trow" '+at+'><span class="tic t-'+tone+'">'+ico(ic,20)+'</span><span class="r-main"><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span class="amt">'+amt+'</span></button>'};
  h+='<div class="card"><h2>What you own<span class="ctot">Total: <b class="pos">'+money(w.assets,base(),0)+'</b></span></h2><div class="list">'+
    trow('wallet','g','Cash and accounts',activeAccounts().length+(activeAccounts().length===1?' account':' accounts')+(amanaHeld()>0?' · not counting '+money(amanaHeld(),base(),0)+' held for others':''),money(w.cash,base(),0),'data-act="wtab" data-v="accounts"')+
    trow('trend','b','Investments',openInvs().length+(openInvs().length===1?' holding':' holdings')+', at today\'s value',money(w.inv,base(),0),'data-act="wtab" data-v="investments"')+
    (w.owed>0?trow('pin','p','Owed to you','Money you lent',money(w.owed,base(),0),'data-act="wtab" data-v="loans"'):'')+
    S.assets.map(function(a){return trow('layers','a',esc(a.name),'Other asset',money(a.value,base(),0),'data-act="simple" data-k="assets" data-id="'+esc(a.id)+'"')}).join('')+'</div><button class="btn softadd" data-act="simple" data-k="assets">Add other asset</button></div>';
  h+='<div class="card"><h2>What you owe<span class="ctot">Total: <b class="neg">'+money(w.liab,base(),0)+'</b></span></h2>'+(S.debts.length||w.owe>0?'<div class="list">'+(w.owe>0?trow('pout','p','Borrowed from people','Money you owe',money(w.owe,base(),0),'data-act="wtab" data-v="loans"'):'')+S.debts.map(function(d){return trow('db','r',esc(d.name),+d.min_payment>0?'Pays '+money(d.min_payment,base(),0)+' a month':'',money(d.balance,base(),0),'data-act="simple" data-k="liabilities" data-id="'+esc(d.id)+'"')}).join('')+'</div>':'<p class="muted sm">No debts recorded.</p>')+'<button class="btn softadd" data-act="simple" data-k="liabilities">Add debt</button></div>';
  h+='<p class="sm muted">Money set aside in funds is not added on top. It already sits inside your accounts and investments.</p>';
  return h}
var baseAccs=function(){return activeAccounts().filter(function(a){return a.currency===base()})};
var accOptions=function(sel,none,cur){return (none?'<option value="">'+none+'</option>':'')+(cur==='*'?activeAccounts():cur?activeAccounts().filter(function(a){return a.currency===cur}):baseAccs()).map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===sel?' selected':'')+'>'+esc(a.name)+(a.currency!==base()?' ('+esc(a.currency)+')':'')+'</option>'}).join('')};
function openInvForm(id){
  var v=id?S.invs.find(function(x){return x.id===id}):null;S.imode='own';S.pm='unit';S.cm='unit';S.form={invId:id||null};PR={m:'unit',on:false,cur:'',keep:true};var px=pxBox(v,false);
  var plats=[];S.invs.forEach(function(x){if(x.platform&&plats.indexOf(x.platform)<0)plats.push(x.platform)});
  showSheet('<h2>'+(v?'Edit investment':'Add investment')+'</h2><div id="invform" data-prev="inv" class="stackf">'+
   (!v?'<div class="seg" role="group" aria-label="How"><button data-act="inv-mode" data-v="own" aria-pressed="true">I already own it</button><button data-act="inv-mode" data-v="buy" aria-pressed="false">I am buying it now</button></div><p class="sm muted" id="mode-help">It will not change any account balance. Use this for things you bought before using the app.</p>':'')+
   logoField(v)+'<div class="field"><label for="i-name">Name</label><input type="text" id="i-name" maxlength="80" value="'+esc(v?v.name:'')+'" placeholder="e.g. US stock ETF"></div>'+
   '<div class="two"><div class="field"><label for="i-type">Type</label><select id="i-type">'+Object.keys(TYPES).filter(function(k){return k!=='fund'||S.purchOk||(v&&v.type==='fund')}).map(function(k){return '<option value="'+k+'"'+(v&&v.type===k?' selected':'')+'>'+TYPES[k]+'</option>'}).join('')+'</select></div>'+
   '<div class="field"><label for="i-plat">Held at</label><input type="text" id="i-plat" list="plats" maxlength="60" value="'+esc(v?v.platform||'':'')+'" placeholder="Broker, bank, home"><datalist id="plats">'+plats.map(function(p){return '<option value="'+esc(p)+'">'}).join('')+'</datalist></div></div>'+
   '<div class="field"><label for="i-qty">Quantity (units, shares, grams)</label><input type="text" id="i-qty" inputmode="decimal" value="'+(v?esc(+v.quantity):'')+'" placeholder="e.g. 1.04"></div>'+
   px+'<div class="field"><label><span>What you paid (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>)</span></label>'+amtSeg('inv-pm','pm')+'<input type="text" id="i-bp" inputmode="decimal" value="'+(v?esc(+v.buy_price):'')+'" placeholder="Price of one unit"><input type="text" id="i-btot" inputmode="decimal" placeholder="Total you paid for all of it" hidden></div>'+
   '<div class="two"><div class="field"><label for="i-fees"><span>Fees paid (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>, optional)</span></label><input type="text" id="i-fees" inputmode="decimal" value="'+(v&&+v.fees?esc(+v.fees):'')+'" placeholder="0"></div>'+
   '<div class="field"><label for="i-date">Date bought</label><input type="date" id="i-date" value="'+esc(v?v.buy_date:today())+'"></div></div>'+
   '<div class="field"><label><span>Worth today (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>)</span></label>'+amtSeg('inv-cm','cm')+'<input type="text" id="i-cp" inputmode="decimal" value="'+(v?esc(+v.current_price):'')+'" placeholder="Same as paid if you leave it empty"><input type="text" id="i-ctot" inputmode="decimal" placeholder="Total it is worth now. Empty = same as paid" hidden></div>'+
   '<div class="field" id="pay-wrap" hidden><label for="i-acct">Pay from</label><select id="i-acct">'+accOptions('')+'</select></div>'+
   '<div class="field"><label for="i-notes">Note (optional)</label><input type="text" id="i-notes" maxlength="300" value="'+esc(v?v.notes||'':'')+'"></div>'+
   '<div id="i-prev" class="muted sm"></div></div><div class="err" id="i-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="inv-save">Save</button></div></div>');
  prevCalc('inv')}
function amtSeg(act,key){return '<div class="seg" role="group" style="margin-bottom:2px"><button type="button" data-act="'+act+'" data-v="unit" aria-pressed="'+(S[key]==='unit')+'">Per unit</button><button type="button" data-act="'+act+'" data-v="total" aria-pressed="'+(S[key]==='total')+'">Whole amount</button></div>'}
function gv(i){var e=document.getElementById(i);return !e?NaN:PXI.indexOf(i)>=0?pxGet(e):num(e.value)}
function invPaid(){var q=gv('i-qty');return S.pm==='total'?(q>0?gv('i-btot')/q:NaN):gv('i-bp')}
function invWorth(){var bp=invPaid(),q=gv('i-qty');if(S.cm==='total'){var t=$('#i-ctot').value.trim();return t===''?bp:(q>0?gv('i-ctot')/q:NaN)}var r=$('#i-cp').value.trim();return r===''?bp:gv('i-cp')}
function invSwitch(which,to){var q=gv('i-qty'),u=which==='pm'?'i-bp':'i-cp',t=which==='pm'?'i-btot':'i-ctot',cur=S[which];if(cur===to)return;
  if(to==='total'){var uv=gv(u);pxPut($('#'+t),(q>0&&uv>=0)?q*uv:NaN,(q>0&&uv>=0)?String(r2(q*uv)):'')}
  else{var tv=gv(t);pxPut($('#'+u),(q>0&&tv>=0)?tv/q:NaN)}
  S[which]=to;$('#'+u).hidden=to==='total';$('#'+t).hidden=to!=='total';
  document.querySelectorAll('[data-act='+(which==='pm'?'inv-pm':'inv-cm')+']').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===to))});prevCalc('inv')}
function prevCalc(k){
  var g=gv;
  if(k==='inv'){var q=g('i-qty'),bp=invPaid(),f=$('#i-fees')&&$('#i-fees').value.trim()===''?0:g('i-fees'),cp=invWorth(),el=$('#i-prev');if(!el)return;
    if(q>0&&bp>=0){var cost=r2(q*bp+(isFinite(f)?f:0)),val=r2(q*(isFinite(cp)?cp:bp));el.textContent='One unit: paid '+money(bp,base(),2)+' · worth '+money(isFinite(cp)?cp:bp,base(),2)+'. '+'Total paid '+money(cost,base())+' · Worth today '+money(val,base())+' · '+sgn(val-cost,2)}else el.textContent=''}
  else if(k==='sell'){var v=S.invs.find(function(x){return x.id===S.form.invId}),sq=g('s-qty'),sp=g('s-price'),sf=$('#s-fees').value.trim()===''?0:g('s-fees'),el2=$('#s-prev');
    if(v&&sq>0&&sp>=0){var pr=r2(sq*sp-(isFinite(sf)?sf:0)),cs=r2((+v.quantity>0?sq/+v.quantity:0)*invCalc(v).cost);el2.textContent='You receive '+money(pr,base())+' · Profit on this sale '+sgn(pr-cs,2)}else el2.textContent=''}
  else if(k==='bm'){bmPrev()}
  else if(k==='price'){var v2=S.invs.find(function(x){return x.id===S.form.invId}),el3=$('#p-prev'),pe=$('#p-price');if(!v2||!el3)return;var np=pe.value.trim()?prUnit(v2,pe):NaN;
    if(PR.on&&!(pxF(PR.cur)>0)){el3.textContent='Type the rate first.';return}
    el3.textContent=np>=0?(prPlain()?'':'One unit = '+money(np,base(),4)+' · ')+'New value '+money(r2(+v2.quantity*np),base())+' · '+sgn(r2(+v2.quantity*np)-invCalc(v2).cost,2)+' against what you paid':''}
  else if(k==='pall'){document.querySelectorAll('.pxl').forEach(function(x){x.textContent=PR.on?' · '+x.dataset.c:''});openInvs().forEach(function(v){var e=document.getElementById('pp-v-'+v.id),b=document.getElementById('pp-'+v.id);if(!e||!b)return;var np=b.value.trim()?prUnit(v,b):NaN;e.textContent=prPlain()||!(np>=0)?'':'One unit = '+money(np,base(),4)+' · worth '+money(r2(+v.quantity*np),base())})}}
async function saveInv(){
  var err=$('#i-err'),id=S.form.invId,old=id?S.invs.find(function(x){return x.id===id}):null,mode=S.imode;
  var name=$('#i-name').value.trim(),q=num($('#i-qty').value),bp=invPaid(),fees=$('#i-fees').value.trim()===''?0:gv('i-fees'),date=$('#i-date').value,cp=invWorth();
  if(!name){err.textContent='Give it a name.';return}if(!pxCheck(err))return;if(!(q>0)){err.textContent='Enter the quantity.';return}if(!(bp>=0)){err.textContent=S.pm==='total'?'Enter the total you paid.':'Enter the price you paid per unit.';return}
  if(!isFinite(fees)||fees<0){err.textContent='Fees must be a number, or empty.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}if(!(cp>=0)){err.textContent='Enter what it is worth today.';return}
  var row={name:name,type:$('#i-type').value,platform:$('#i-plat').value.trim()||null,currency:base(),quantity:q,buy_price:Math.round(bp*1e6)/1e6,fees:r2(fees),buy_date:date,current_price:Math.round(cp*1e6)/1e6,notes:$('#i-notes').value.trim()||null};if(S.logoOk&&S.form.logoSet)row.logo=S.form.logo||null;
  var accId=$('#i-acct')?$('#i-acct').value:'';if(!id&&mode==='buy'&&!accId){err.textContent='Choose the account to pay from.';return}
  var btn=document.querySelector('[data-act="inv-save"]');btn.disabled=true;
  try{
    if(id){if(+old.current_price!==cp)row.price_updated_at=new Date().toISOString();var u=await updateRow('investments',id,row);S.invs=S.invs.map(function(x){return x.id===id?u:x})}
    else{row.price_updated_at=new Date().toISOString();row.status='open';var n=(await insertRows('investments',[row]))[0];
      if(mode==='buy'){try{var cost=r2(q*bp+fees);var t=await insertRows('transactions',[{kind:'expense',account_id:accId,amount:cost,rate:1,date:date,description:'Bought '+name,is_adjustment:true,investment_id:n.id}]);S.tx=S.tx.concat(t)}
        catch(e2){try{await deleteRow('investments',n.id)}catch(e3){}throw e2}}
      S.invs=S.invs.concat(n);id=n.id}
    await invCurKeep(id);closeSheet();render();toast('Saved')}
  catch(e){err.textContent=friendly(e);btn.disabled=false}}
function openInv(id){
  var v=S.invs.find(function(x){return x.id===id});if(!v)return;var c=invCalc(v),open=v.status==='open';
  var row=function(l,val,cls){return '<div class="row"><span class="r-main"><b class="muted" style="font-weight:400">'+l+'</b></span><span class="amt '+(cls||'')+'">'+val+'</span></div>'};
  var pl=open?row('Profit or loss',sgn(c.pl,2)+' ('+pctTxt(c.pct)+')',c.pl<0?'neg':'pos'):row('Profit made on the sale',sgn(c.pl,2)+' ('+pctTxt(c.pct)+')',c.pl<0?'neg':'pos');
  showSheet('<h2>'+esc(v.name)+'</h2><p class="muted sm">'+esc(TYPES[v.type]||'Other')+(v.platform?' · '+esc(v.platform):'')+'</p><div class="list">'+
    row('Quantity',String(+v.quantity))+row('Bought',fmtDay(v.buy_date))+row('Paid per unit',money(v.buy_price,base()))+row('Fees',money(v.fees,base()))+row('Total paid',money(c.cost,base()))+
    (open?row('Price per unit now',money(v.current_price,base())+'<small>updated '+ageText(v.price_updated_at)+'</small>')+row('Worth today',money(c.value,base())):row('Sold',fmtDay(v.sold_date))+row('Sale price per unit',money(v.sold_price,base()))+row('Received after fees',money(c.proceeds,base())))+
    pl+row('Dividends received',money(c.divs,base()))+(function(){var dl=liveTx().filter(function(t){return t.investment_id===v.id&&t.kind==='income'&&!t.is_adjustment}).map(function(t){return t.date}).sort().pop();return row('Dividends recorded up to',dl?new Date(dl+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'None yet')})()+row('Total return incl. dividends',sgn(r2(c.pl+c.divs),2),(c.pl+c.divs)<0?'neg':'pos')+'</div>'+purchSection(v)+(v.notes?'<p class="sm muted">'+esc(v.notes)+'</p>':'')+
    (open?'<div class="actions"><button class="btn primary" data-act="inv-more" data-id="'+esc(id)+'">'+moreWord(v)+'</button></div><div class="actions"><button class="btn" data-act="inv-price" data-id="'+esc(id)+'">Update price</button><button class="btn" data-act="inv-div" data-id="'+esc(id)+'">Record dividend</button></div><div class="actions"><button class="btn" data-act="inv-sell" data-id="'+esc(id)+'">Sell</button><button class="btn" data-act="inv-edit" data-id="'+esc(id)+'">Edit</button></div>':'')+
    '<div class="actions"><button class="btn" data-act="close">Close</button><button class="btn danger" data-act="inv-del" data-id="'+esc(id)+'">Delete</button></div>')}
/* v154/v162: every investment form can be typed in AED or in the investment's own currency (USD for Apple, PKR for Meezan), with a rate. Everything is still saved in AED.
   PR: m = one unit or the whole amount (price sheets) · on = typing in the other currency · cur = that currency · keep = a new rate keeps the AED value of boxes he did not touch */
var PR={m:'unit',on:false,cur:'',keep:false};
/* the investment's own currency: what he chose, else a guess from its name and where it is held, else '' */
function invCur(v){if(!v)return '';var c=(allowMap()._ic||{})[v.id];if(c)return c;var t=(v.name||'')+' '+(v.platform||'');
  if(/meezan|\bmbf\b|\bmif\b|pakistan|\bpsx\b|\bubl\b|al ameen/i.test(t))return 'PKR';if(/\bapple\b|\busa?\b|nasdaq|nyse|s&p|sarwa|xcube/i.test(t))return 'USD';return ''}
async function invCurKeep(id){if(!PR.on||!id||(allowMap()._ic||{})[id]===PR.cur)return;var mp=Object.assign({},allowMap()),x=Object.assign({},mp._ic||{});x[id]=PR.cur;mp._ic=x;try{await saveSettings({allowance:mp})}catch(e){}}
var rateKey=function(c){return c==='PKR'?'aek-pkr-rate':'aek-rate-'+c};
function rateSaved(c){try{var r=+localStorage.getItem(rateKey(c));if(r>0)return r}catch(e){}return c==='USD'?3.6725:''}
function rateEl(c){return document.getElementById('pr-rate-'+c)||$('#pr-rate')}
/* AED for 1 of this currency, NaN without a rate */
function pxF(c){if(!c||c===base())return 1;var e=rateEl(c),r=e?num(e.value):NaN;return r>0?(curStrong(c)?r:1/r):NaN}
function pxCurOf(e){return PR.on?(e&&e.dataset.cur!=null?e.dataset.cur||base():PR.cur):base()}
/* a money box -> AED. A box he did not touch gives back its exact AED value */
function pxGet(e){var c=pxCurOf(e),f=pxF(c);if(e.dataset.sh!=null&&e.value===e.dataset.sh&&e.dataset.sh!==''&&e.dataset.f===c+f)return +e.dataset.aed;return num(e.value)*f}
function pxFmt(x){return String(x>=1||x===0?r2(x):+x.toPrecision(5))}
function pxPut(e,aed,plainTxt){var c=pxCurOf(e),f=pxF(c),ok=isFinite(aed)&&f>0;e.value=!ok?'':c===base()?(plainTxt||String(Math.round(aed*1e6)/1e6)):pxFmt(aed/f);
  if(isFinite(aed)){e.dataset.sh=e.value;e.dataset.aed=String(aed);e.dataset.f=c+f}else{delete e.dataset.sh;delete e.dataset.aed}}
/* the box itself. start: open in the investment's own currency when its rate is known */
function pxBox(v,start){var c=invCur(v);PR.cur=c||'USD';PR.on=!!(start&&c&&rateSaved(c)>0);
  return '<div class="seg" role="group" aria-label="Currency"><button type="button" data-act="pr-c" data-v="'+esc(base())+'" aria-pressed="'+!PR.on+'">In '+esc(base())+'</button><button type="button" data-act="pr-c" data-v="'+esc(PR.cur)+'" id="pr-own" aria-pressed="'+PR.on+'">'+(c?'In '+esc(c):'Other currency')+'</button></div>'+
   '<div class="two" id="pr-ratef"'+(PR.on?'':' hidden')+'><div class="field"><label for="pr-cur">Currency</label><select id="pr-cur">'+curOpts(PR.cur).replace(/<option value="AED"[^>]*>[^<]*<\/option>/g,'')+'</select></div><div class="field"><label for="pr-rate" id="pr-ratel">'+esc(rateAsk(PR.cur))+'</label><input type="text" id="pr-rate" inputmode="decimal" placeholder="Rate" value="'+esc(rateSaved(PR.cur))+'" autocomplete="off"></div></div>'}
/* the money boxes on the open form (price sheets have their own, because of "whole amount") */
var PXI=['i-bp','i-btot','i-fees','i-cp','i-ctot','bm-price','bm-fees','bm-now','s-price','s-fees','d-amt'];
function pxEls(){return PXI.map(function(i){return document.getElementById(i)}).filter(Boolean)}
function pxLabels(){document.querySelectorAll('#sheet .pxc').forEach(function(e){e.textContent=PR.on?PR.cur:base()})}
function pxDraw(){var f=$('#pr-ratef');if(f)f.hidden=!PR.on;document.querySelectorAll('[data-act="pr-c"]').forEach(function(b){b.setAttribute('aria-pressed',String((b.dataset.v!==base())===PR.on))});pxLabels()}
function pxPrev(){var h=document.querySelector('#sheet [data-prev]');if(h)prevCalc(h.dataset.prev);var q=$('#px-eq');if(q){var e=$('#d-amt'),a=e.value.trim()?pxGet(e):NaN;q.textContent=PR.on?(a>=0?'= '+money(a,base(),2)+', saved in '+base():pxF(PR.cur)>0?'':'Type the rate first.'):''}}
/* fn changes the currency; every box is then refilled so it means the same money */
function pxTurn(fn){var es=pxEls(),vals=es.map(function(e){if(!e.value.trim()&&!(e.dataset.sh===''&&e.dataset.aed))return null;return e.value===''?+e.dataset.aed:pxGet(e)});var ps=prEls(),us=ps.map(function(e){return prUnit(prInv(e),e)});
  fn();pxDraw();es.forEach(function(e,i){if(vals[i]===null)return;if(isFinite(vals[i]))pxPut(e,vals[i])});ps.forEach(function(e,i){prPut(e,us[i])});pxPrev()}
function pxTo(v){var on=v!==base();if(on===PR.on)return;pxTurn(function(){PR.on=on})}
function pxCurTo(c){pxTurn(function(){PR.cur=c;$('#pr-rate').value=rateSaved(c);$('#pr-ratel').textContent=rateAsk(c);var b=$('#pr-own');b.dataset.v=c;b.textContent='In '+c})}
/* a new rate: boxes left empty for want of a rate are filled; on forms that keep AED, untouched boxes are redrawn */
function pxRate(){pxEls().forEach(function(e){if(e.dataset.sh!=null&&e.value===e.dataset.sh&&(PR.keep||e.value===''))pxPut(e,+e.dataset.aed)});prEls().forEach(function(e){if(e.dataset.sh===''&&e.value==='')prPut(e,+e.dataset.aed)});pxPrev()}
document.addEventListener('input',function(e){if(e.target&&/^pr-rate/.test(e.target.id||''))pxRate();else if(e.target&&e.target.id==='d-amt')pxPrev()});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='pr-cur')pxCurTo(e.target.value)});
/* before saving: the rate must be there; it is remembered on this phone */
function pxCheck(err){if(!PR.on)return true;var cs=PR.all?PR.all:[PR.cur];for(var i=0;i<cs.length;i++){var e=rateEl(cs[i]),r=e?num(e.value):NaN;if(!(r>0)){err.textContent='Type the rate: '+rateAsk(cs[i]);return false}}
  cs.forEach(function(c){try{localStorage.setItem(rateKey(c),String(num(rateEl(c).value)))}catch(e){}});return true}
/* --- price sheets --- */
function prPlain(){return PR.m==='unit'&&!PR.on}
function prEls(){return [].slice.call(document.querySelectorAll('#p-price,[id^="pp-"][data-id]'))}
function prInv(e){var id=e.dataset.id||S.form.invId;return S.invs.find(function(x){return x.id===id})}
/* what is in the box -> AED for one unit (NaN if it can't be worked out) */
function prUnit(v,e){if(e.dataset.sh==='' &&e.value===''&&e.dataset.aed)return +e.dataset.aed;var c=pxCurOf(e),f=pxF(c);if(e.dataset.sh&&e.value===e.dataset.sh&&e.dataset.f===c+f+PR.m)return +e.dataset.aed;
  var x=num(e.value)*f;if(!(x>=0))return NaN;if(PR.m==='total'){var q=+v.quantity;if(!(q>0))return NaN;x=x/q}return Math.round(x*1e6)/1e6}
function prPut(e,u){var v=prInv(e);if(!(u>=0))u=+v.current_price;var c=pxCurOf(e),f=pxF(c),x=(PR.m==='total'?u*(+v.quantity):u)/f;e.value=!(x>=0)?'':PR.m==='total'?String(r2(x)):c!==base()?pxFmt(x):String(+u);
  e.dataset.sh=e.value;e.dataset.aed=String(u);e.dataset.f=c+f+PR.m;e.placeholder=e.value?'':'Type the rate first';var lb=document.querySelector('label[for="'+e.id+'"]');if(lb&&e.id==='p-price')lb.textContent=prLab()}
function prLab(){return (PR.m==='unit'?'Worth per unit now':'Worth of all your units now')+' ('+(PR.on?PR.cur:base())+')'}
function prModeSeg(){return '<div class="seg" role="group" aria-label="How you type it"><button type="button" data-act="pr-m" data-v="unit" aria-pressed="'+(PR.m==='unit')+'">Per unit</button><button type="button" data-act="pr-m" data-v="total" aria-pressed="'+(PR.m==='total')+'">Whole amount</button></div>'}
function prMode(m){if(m===PR.m)return;pxTurn(function(){PR.m=m;document.querySelectorAll('[data-act="pr-m"]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.v===m))})});var n=$('#pp-how');if(n)n.textContent=prHow()}
function prHow(){return (PR.m==='unit'?'Enter what one unit is worth today':'Enter what all the units of each one are worth today')+(PR.on?', each in its own currency':'')+'. Leave it as it is if nothing changed.'}
function openPrice(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};PR={m:'unit',on:false,cur:'',keep:false};
  showSheet('<h2>Update price</h2><p class="muted">'+esc(v.name)+' · '+String(+v.quantity)+' units</p><div data-prev="price" class="stackf">'+prModeSeg()+pxBox(v,true)+'<div class="field"><label for="p-price">'+prLab()+'</label><input type="text" id="p-price" class="bigamt" inputmode="decimal"></div><div id="p-prev" class="muted sm"></div></div><div class="err" id="p-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="price-save">Save</button></div>');prPut($('#p-price'),+v.current_price);prevCalc('price')}
async function savePrice(){var id=S.form.invId,v=S.invs.find(function(x){return x.id===id}),err=$('#p-err');if(!pxCheck(err))return;var p=$('#p-price').value.trim()?prUnit(v,$('#p-price')):NaN;if(!(p>=0)){err.textContent=PR.m==='total'?'Enter what all your units are worth.':'Enter the price.';return}
  try{var u=await updateRow('investments',id,{current_price:p,price_updated_at:new Date().toISOString()});S.invs=S.invs.map(function(x){return x.id===id?u:x});await invCurKeep(id);closeSheet();render();toast('Price updated')}catch(e){err.textContent=friendly(e)}}
function openPricesAll(){
  var l=openInvs().sort(function(a,b){return a.name<b.name?-1:1}),cs=uniqCurs(l.map(invCur).filter(function(c){return c&&c!==base()}));S.form={allPrices:true};PR={m:'unit',cur:cs[0]||'',keep:false,all:cs,on:!!cs.length&&cs.every(function(c){return rateSaved(c)>0})};
  showSheet('<h2>Update prices</h2><div data-prev="pall" class="stackf">'+prModeSeg()+
   (cs.length?'<div class="seg" role="group" aria-label="Currency"><button type="button" data-act="pr-c" data-v="'+esc(base())+'" aria-pressed="'+!PR.on+'">All in '+esc(base())+'</button><button type="button" data-act="pr-c" data-v="own" aria-pressed="'+PR.on+'">'+(cs.length===1?'In '+esc(cs[0]):'Own currency')+'</button></div><div class="'+(cs.length>1?'two':'')+'" id="pr-ratef"'+(PR.on?'':' hidden')+'>'+cs.map(function(c){return '<div class="field"><label for="pr-rate-'+esc(c)+'">'+esc(rateAsk(c))+'</label><input type="text" id="pr-rate-'+esc(c)+'" inputmode="decimal" placeholder="Rate" value="'+esc(rateSaved(c))+'" autocomplete="off"></div>'}).join('')+'</div>':'')+
   '<p class="sm muted" id="pp-how">'+prHow()+'</p><div class="stackf">'+l.map(function(v){var c=invCur(v);return '<div class="field"><label for="pp-'+esc(v.id)+'">'+esc(v.name)+' · '+String(+v.quantity)+' units (updated '+ageText(v.price_updated_at)+')<span class="pxl" data-c="'+esc(c||base())+'"></span></label><input type="text" id="pp-'+esc(v.id)+'" inputmode="decimal" data-id="'+esc(v.id)+'" data-cur="'+esc(c)+'" data-old="'+esc(+v.current_price)+'"><div class="sm muted" id="pp-v-'+esc(v.id)+'"></div></div>'}).join('')+'</div></div><div class="err" id="pp-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="prices-save">Save prices</button></div></div>');
  l.forEach(function(v){prPut(document.getElementById('pp-'+v.id),+v.current_price)});prevCalc('pall')}
async function savePricesAll(){
  var inputs=prEls(),jobs=[],err=$('#pp-err');if(!pxCheck(err))return;
  for(var i=0;i<inputs.length;i++){if(!inputs[i].value.trim())continue;var v=prInv(inputs[i]),p=prUnit(v,inputs[i]);if(!(p>=0)){err.textContent='Check the prices. Each must be a number.';return}
    if(Math.abs(p-(+inputs[i].dataset.old))>(prPlain()?0:Math.max(1e-6,Math.abs(+inputs[i].dataset.old)*1e-4)))jobs.push({id:inputs[i].dataset.id,p:p})}
  try{for(var j=0;j<jobs.length;j++){var u=await updateRow('investments',jobs[j].id,{current_price:jobs[j].p,price_updated_at:new Date().toISOString()});S.invs=S.invs.map(function(x){return x.id===u.id?u:x})}
    closeSheet();render();toast(jobs.length?jobs.length+' prices updated':'No changes')}catch(e){err.textContent=friendly(e);render()}}
function openDividend(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};PR={m:'unit',on:false,cur:'',keep:true};var px=pxBox(v,true);
  showSheet('<h2>Record dividend</h2><p class="muted">'+esc(v.name)+'</p><div class="stackf">'+px+'<div class="field"><label for="d-amt"><span>Amount received (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>)</span></label><input type="text" id="d-amt" class="bigamt" inputmode="decimal"><small class="muted" id="px-eq"></small></div></div><div class="two"><div class="field"><label for="d-date">Date</label><input type="date" id="d-date" value="'+today()+'"></div><div class="field" id="d-acct-f"'+(typeof fmReady==='function'&&fmReady()?' hidden':'')+'><label for="d-acct">Received in</label><select id="d-acct">'+accOptions('')+'</select></div></div>'+(typeof fmReady==='function'&&fmReady()?'':'<p class="sm muted">This counts as income this month.</p>')+''+(typeof fmReady==='function'&&fmReady()?'<div class="seg" role="group" aria-label="Where is the dividend" style="margin-top:4px"><button type="button" data-act="div-where" data-v="broker" aria-pressed="true">Kept at broker</button><button type="button" data-act="div-where" data-v="bank" aria-pressed="false">Paid to my bank</button></div><p class="sm muted" id="d-where-note" style="margin:6px 2px 0">Added to this holding only. Counts in Investments and Net worth, not in your bank balance or monthly income.</p>':'')+'<div class="err" id="d-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="div-save">Save</button></div>')}
async function saveDividend(){
  var id=S.form.invId,v=S.invs.find(function(x){return x.id===id}),amt=r2(gv('d-amt')),date=$('#d-date').value,acct=$('#d-acct').value,err=$('#d-err');
  if(!pxCheck(err))return;if(!(amt>0)){err.textContent='Enter the amount.';return}var kept=typeof fmReady==='function'&&fmReady()&&S.form.divWhere!=='bank';if(kept&&!acct)acct=(activeAccounts()[0]||{}).id;if(!acct){err.textContent='Choose the account it was paid into.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  var dc=S.cats.find(function(c){return c.kind==='income'&&c.name==='Dividends'})||S.cats.find(function(c){return c.kind==='income'&&c.name==='Investment income'});
  try{var t=await insertRows('transactions',[Object.assign({kind:'income',account_id:acct,amount:r2(amt),rate:1,date:date,description:'Dividend from '+v.name,category_id:dc?dc.id:null,investment_id:id},(kept?{budget_only:true}:{}))]);S.tx=S.tx.concat(t);await invCurKeep(id);closeSheet();render();toast(kept?'Dividend added to the holding':'Dividend recorded')}catch(e){err.textContent=friendly(e)}}
function openSell(id){
  var v=S.invs.find(function(x){return x.id===id});S.form={invId:id};PR={m:'unit',on:false,cur:'',keep:true};var px=pxBox(v,true);
  showSheet('<h2>Sell</h2><p class="muted">'+esc(v.name)+' · you hold '+String(+v.quantity)+'</p><div data-prev="sell" class="stackf">'+px+'<div class="two"><div class="field"><label for="s-qty">Quantity sold</label><input type="text" id="s-qty" inputmode="decimal" value="'+esc(+v.quantity)+'"></div><div class="field"><label for="s-price"><span>Price per unit (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>)</span></label><input type="text" id="s-price" inputmode="decimal"></div></div>'+
   '<div class="two"><div class="field"><label for="s-fees"><span>Fees (<span class="pxc">'+esc(PR.on?PR.cur:base())+'</span>, optional)</span></label><input type="text" id="s-fees" inputmode="decimal" placeholder="0"></div><div class="field"><label for="s-date">Date</label><input type="date" id="s-date" value="'+today()+'"></div></div>'+
   '<div class="field"><label for="s-acct">Money goes into</label><select id="s-acct">'+accOptions((baseAccs()[0]||{}).id,'Do not record in an account')+'</select></div><div id="s-prev" class="muted sm"></div></div><div class="err" id="s-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="sell-save">Confirm sale</button></div>');pxPut($('#s-price'),+v.current_price);prevCalc('sell')}
async function saveSell(){
  var id=S.form.invId,v=S.invs.find(function(x){return x.id===id}),Q=+v.quantity,q=num($('#s-qty').value),p=gv('s-price'),fees=$('#s-fees').value.trim()===''?0:gv('s-fees'),date=$('#s-date').value,acct=$('#s-acct').value,err=$('#s-err');
  if(!(q>0)||q>Q+1e-9){err.textContent='Quantity must be between 0 and '+Q+'.';return}if(!(p>=0)){if(pxCheck(err))err.textContent='Enter the sale price per unit.';return}if(!isFinite(fees)||fees<0){err.textContent='Fees must be a number, or empty.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){err.textContent='Choose the date.';return}
  if(!pxCheck(err))return;p=Math.round(p*1e6)/1e6;var proceeds=r2(q*p-fees),soldId=id;
  try{
    if(Math.abs(q-Q)<1e-9){var u=await updateRow('investments',id,{status:'sold',sold_date:date,sold_price:p,sale_fees:r2(fees)});S.invs=S.invs.map(function(x){return x.id===id?u:x})}
    else{var ratio=q/Q,fs=r2((+v.fees||0)*ratio);
      var ins=(await insertRows('investments',[{name:v.name,type:v.type,platform:v.platform,currency:v.currency,quantity:q,buy_price:v.buy_price,fees:fs,buy_date:v.buy_date,current_price:v.current_price,price_updated_at:v.price_updated_at,status:'sold',sold_date:date,sold_price:p,sale_fees:r2(fees),notes:v.notes}]))[0];soldId=ins.id;
      var rest=await updateRow('investments',id,{quantity:Math.round((Q-q)*1e6)/1e6,fees:r2((+v.fees||0)-fs)});
      S.invs=S.invs.map(function(x){return x.id===id?rest:x}).concat(ins)}
    if(acct&&proceeds>0){var t=await insertRows('transactions',[{kind:'income',account_id:acct,amount:proceeds,rate:1,date:date,description:'Sold '+v.name,is_adjustment:true,investment_id:soldId}]);S.tx=S.tx.concat(t)}
    await invCurKeep(id);closeSheet();render();toast('Sale recorded')}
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

