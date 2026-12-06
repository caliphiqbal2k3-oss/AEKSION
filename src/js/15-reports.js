/* ---------- reports ---------- */
var pad2=function(n){return String(n).padStart(2,'0')};
function rpStart(a,rp){var y=+a.slice(0,4),m=+a.slice(5);if(rp==='year')return y+'-01';if(rp==='quarter')return y+'-'+pad2(Math.floor((m-1)/3)*3+1);return a}
function rpStep(rp){return rp==='year'?12:rp==='quarter'?3:1}
function rpRange(a,rp){var st=rpStart(a,rp),n=rp==='year'?12:rp==='quarter'?3:1,ms=[];for(var i=0;i<n;i++)ms.push(shiftMonth(st,i));return {ms:ms,s:ms[0]+'-01',e:ms[ms.length-1]+'-31',start:st}}
function rpTitle(a,rp){var st=rpStart(a,rp);if(rp==='year')return st.slice(0,4);if(rp==='quarter')return 'Q'+(Math.floor((+st.slice(5)-1)/3)+1)+' '+st.slice(0,4);return fmtMonth(st)}
function rpStatsPrev(a,rp,st){var pa=shiftMonth(a,-rpStep(rp)),r=rpRange(a,rp),td=today();
  if(td>=r.s&&td<r.e){var pr=rpRange(pa,rp),n=Math.round((new Date(td+'T00:00:00')-new Date(r.s+'T00:00:00'))/864e5),d=new Date(pr.s+'T00:00:00');d.setDate(d.getDate()+n);
    var lim=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(lim>pr.e)lim=pr.e;var o=rpStats(pa,rp,lim);o.partial=true;return o}
  return rpStats(pa,rp)}
function rpStats(a,rp,lim){var r=rpRange(a,rp),inc=0,ref=0,exp=0,cat={},big=[],div=0,buckets={},order=[];
  if(rp==='month'){var dim=new Date(+a.slice(0,4),+a.slice(5),0).getDate();for(var w=0;w*7<dim;w++){var k='w'+w;order.push(k);buckets[k]={l:(w*7+1)+'–'+Math.min(dim,w*7+7),inc:0,sp:0}}}
  else r.ms.forEach(function(m){order.push(m);buckets[m]={l:mShort(m),inc:0,sp:0}});
  var rows=liveTx().filter(function(t){if(t.date>today()||(lim&&t.date>lim))return false;if(fmMoved(t))return r.ms.indexOf(txMonth(t))>=0;return t.date>=r.s&&t.date<=r.e});
  rows.forEach(function(t){var v=+t.amount_base||0;
    if(t.investment_id&&t.kind==='income'&&!t.is_adjustment)div+=v;
    if(t.is_adjustment||t.kind==='transfer'||fmKept(t))return;
    var bk=fmMoved(t)?(rp==='month'?'w0':txMonth(t)):rp==='month'?'w'+Math.floor((+t.date.slice(8)-1)/7):t.date.slice(0,7),tp=top(t.category_id),ck=tp?tp.id:'none';
    if(t.kind==='income'){if(t.is_refund){ref+=v;cat[ck]=(cat[ck]||0)-v;if(buckets[bk])buckets[bk].sp-=v}else{inc+=v;if(buckets[bk])buckets[bk].inc+=v}}
    else{exp+=v;cat[ck]=(cat[ck]||0)+v;if(buckets[bk])buckets[bk].sp+=v;big.push(t)}});
  var cats=Object.keys(cat).map(function(k){return {id:k,amount:r2(cat[k])}}).filter(function(x){return x.amount>0}).sort(function(a,b){return b.amount-a.amount}),sp=r2(exp-ref);
  big.sort(function(a,b){return (+b.amount_base)-(+a.amount_base)});
  var lm=r.ms[r.ms.length-1],endD=new Date(+lm.slice(0,4),+lm.slice(5),0),nowD=new Date(today()+'T00:00:00'),stD=new Date(r.s+'T00:00:00'),days=Math.max(1,Math.round((Math.min(endD,nowD)-stD)/86400000)+1);
  return {r:r,income:r2(inc),spent:sp,net:r2(inc-sp),rate:inc>0?(inc-sp)/inc:0,cats:cats,big:big.slice(0,5),div:r2(div),buckets:order.map(function(k){var b=buckets[k];return {l:b.l,inc:r2(b.inc),sp:r2(Math.max(0,b.sp))}}),perDay:days>0?r2(sp/days):0,count:rows.filter(function(t){return !t.is_adjustment&&t.kind!=='transfer'}).length}}
function barsSvg(data){
  var max=Math.max.apply(null,data.map(function(d){return Math.max(d.inc,d.sp)}).concat([1]));
  if(data.every(function(d){return d.inc===0&&d.sp===0}))return '<p class="muted sm">Nothing recorded in this period.</p>';
  var mag=Math.pow(10,Math.floor(Math.log10(max))),unit=mag/2,top=Math.ceil(max/unit)*unit,W=340,H=180,pl=38,pb=24,pt=8,ph=H-pb-pt,n=data.length,gw=(W-pl)/n,bw=Math.min(16,gw*0.32);
  var yv=function(v){return pt+ph-v/top*ph},kf=function(v){return v>=1000?(Math.round(v/100)/10)+'k':String(v)},o='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="Income and spending">';
  [0,.5,1].forEach(function(f){var y=yv(top*f);o+='<line x1="'+pl+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" class="grid"/><text x="'+(pl-6)+'" y="'+(y+4)+'" text-anchor="end" class="axis">'+kf(top*f)+'</text>'});
  data.forEach(function(d,i){var cx=pl+gw*i+gw/2;
    o+='<rect x="'+(cx-bw-1)+'" y="'+yv(d.inc)+'" width="'+bw+'" height="'+Math.max(0,pt+ph-yv(d.inc))+'" rx="3" style="fill:var(--p2)"><title>Income '+plain(d.inc,0)+'</title></rect><rect x="'+(cx+1)+'" y="'+yv(d.sp)+'" width="'+bw+'" height="'+Math.max(0,pt+ph-yv(d.sp))+'" rx="3" style="fill:var(--p1)"><title>Spent '+plain(d.sp,0)+'</title></rect><text x="'+cx+'" y="'+(H-7)+'" text-anchor="middle" class="axis">'+esc(d.l)+'</text>'});
  return o+'</svg><div class="legend2"><span><i style="background:var(--p2)"></i>Income</span><span><i style="background:var(--p1)"></i>Spent</span></div>'}
function vReports(){
  var rp=S.rp,a=rpStart(S.ra,rp),st=rpStats(a,rp),pv=rpStatsPrev(a,rp,st),canNext=shiftMonth(a,rpStep(rp))<=today().slice(0,7);
  var delta=function(cur,prev){if(!(prev>0))return '';var d=(cur-prev)/prev*100;return ' <small class="'+(d>0?'neg':'pos')+'">'+(d>0?'▲ ':'▼ ')+Math.abs(Math.round(d))+'%</small>'};
  var h='<div class="pagehead"><div><h1>Reports</h1></div></div><button class="btn" data-go="history" style="width:100%">History: every month and year, every entry</button><button class="btn" data-act="tags" style="width:100%">Tags: total for a trip or event</button><div class="seg" role="group" aria-label="Period">'+[['month','Month'],['quarter','Quarter'],['year','Year']].map(function(x){return '<button data-act="rperiod" data-v="'+x[0]+'" aria-pressed="'+(rp===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
   '<div class="mnav"><button class="icon-btn" data-act="rprev" aria-label="Previous">‹</button><span>'+esc(rpTitle(a,rp))+'</span><button class="icon-btn" data-act="rnext" aria-label="Next"'+(canNext?'':' disabled')+'>›</button></div>';
  h+='<div class="three"><div class="kpi k-inc"><span>Income</span><b>'+plain(st.income,0)+'</b></div><div class="kpi k-out"><span>Spent</span><b>'+plain(st.spent,0)+'</b></div><div class="kpi k-left"><span>Saved</span><b class="'+(st.net<0?'neg':'pos')+'">'+plain(st.net,0)+'</b></div></div>';
  h+='<div class="card"><h2>At a glance</h2><div class="list"><div class="row"><span class="r-main"><b>Savings rate</b><small>Saved ÷ income</small></span><span class="amt">'+(st.income>0?Math.round(st.rate*100)+'%':'—')+'</span></div><div class="row"><span class="r-main"><b>Spent per day</b></span><span class="amt">'+money(st.perDay,base(),0)+'</span></div><div class="row"><span class="r-main"><b>Compared with the last '+rp+'</b><small>Spending '+money(pv.spent,base(),0)+' before</small></span><span class="amt">'+(pv.spent>0?delta(st.spent,pv.spent):'—')+'</span></div><div class="row"><span class="r-main"><b>Entries</b></span><span class="amt">'+st.count+'</span></div></div></div>';
  h+='<div class="card"><h2>Income and spending</h2>'+barsSvg(st.buckets)+'</div>';
  var tot=st.cats.reduce(function(s,x){return s+x.amount},0),pc={};pv.cats.forEach(function(x){pc[x.id]=x.amount});
  h+='<div class="card"><h2>Where the money went</h2>'+(st.cats.length?donut(st.cats,tot)+'<div class="list" style="margin-top:8px">'+st.cats.map(function(x){var c=C(x.id);return '<button class="row" data-act="cat-detail" data-id="'+esc(x.id)+'" data-s="'+st.r.s+'" data-e="'+st.r.e+'"><span class="r-main"><b>'+esc(c?c.name:'No category')+'</b><small>'+Math.round(x.amount/tot*100)+'% of spending · tap to see every entry</small></span><span class="amt">'+plain(x.amount,0)+delta(x.amount,pc[x.id])+'</span></button>'}).join('')+'</div>':'<p class="muted sm">No spending in this period.</p>')+'</div>';
  h+=rpExtra(a,rp,st,pv);
  if(st.big.length)h+='<div class="card"><h2>Biggest expenses</h2><div class="list">'+st.big.map(txRow).join('')+'</div></div>';
  var fm={};S.fmoves.filter(function(m){return m.date>=st.r.s&&m.date<=st.r.e}).forEach(function(m){fm[m.fund_id]=(fm[m.fund_id]||0)+(m.kind==='in'?+m.amount:-m.amount)});
  var fl=Object.keys(fm).filter(function(k){return fnd(k)&&Math.abs(fm[k])>0.004});
  h+='<div class="card"><h2>Set aside in funds</h2>'+(fl.length?'<div class="list">'+fl.map(function(k){return '<div class="row"><span class="r-main"><b>'+esc(fnd(k).name)+'</b></span><span class="amt">'+sgn(r2(fm[k]),0)+'</span></div>'}).join('')+'</div>':'<p class="muted sm">No money moved in or out of funds.</p>')+'</div>';
  var w=worth(),inv=openInvs().reduce(function(s,v){var c=invCalc(v);return s+c.pl},0);
  h+='<div class="card"><h2>Investments and net worth</h2><div class="list"><div class="row"><span class="r-main"><b>Dividends received</b></span><span class="amt">'+money(st.div,base(),0)+'</span></div><div class="row"><span class="r-main"><b>Investments today</b><small>Profit or loss so far '+sgn(r2(inv),0)+'</small></span><span class="amt">'+money(w.inv,base(),0)+'</span></div><div class="row"><span class="r-main"><b>Net worth today</b></span><span class="amt">'+money(w.netWorth,base(),0)+'</span></div></div>';
  var sp=S.snaps.filter(function(x){var m=x.month.slice(0,7);return m>=st.r.ms[0]&&m<=st.r.ms[st.r.ms.length-1]}).sort(function(x,y){return x.month<y.month?-1:1});
  if(sp.length>1)h+=spark(sp.map(function(x){return {l:mShort(x.month.slice(0,7)),v:+x.net_worth}}))+'<p class="sm muted">Net worth went from '+money(sp[0].net_worth,base(),0)+' to '+money(sp[sp.length-1].net_worth,base(),0)+' (month-end snapshots).</p>';
  h+='</div><button class="btn" data-act="rp-csv">Download this '+rp+' as CSV</button>';
  return h}
function rpCsv(){var a=rpStart(S.ra,S.rp),r=rpRange(a,S.rp),q=function(v){v=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  var rows=liveTx().filter(function(t){return t.date>=r.s&&t.date<=r.e}).sort(function(x,y){return x.date<y.date?-1:1}).map(function(t){var ac=acc(t.account_id);return [t.date,t.kind,t.is_adjustment?'adjustment':t.is_refund?'refund':'',catLabel(t.category_id),t.description,ac?ac.name:'',t.amount,ac?ac.currency:'',t.amount_base].map(q).join(',')});
  download('report-'+rpTitle(a,S.rp).replace(/\s+/g,'-')+'.csv',['Date','Type','Note','Category','Description','Account','Amount','Currency','Amount in '+base()].map(q).join(',')+'\n'+rows.join('\n'),'text/csv');toast('Report downloaded')}
/* move money between any two funds */
function openFundXfer(){var fs=activeFunds();if(fs.length<2){toast('Create two funds first');return}S.form={xfer:true};
  var op=function(sel){return fs.map(function(f){return '<option value="'+esc(f.id)+'"'+(f.id===sel?' selected':'')+'>'+esc(f.name)+' ('+money(fundBal(f.id),base(),0)+')</option>'}).join('')};
  showSheet('<h2>Move between funds</h2><p class="sm muted">The money stays in your accounts. Only the labels change.</p><div class="field"><label for="x-from">From</label><select id="x-from">'+op(fs[0].id)+'</select></div><div class="field"><label for="x-to">To</label><select id="x-to">'+op(fs[1].id)+'</select></div>'+
   '<div class="field"><label for="x-amt">Amount ('+esc(base())+')</label><input type="text" id="x-amt" class="bigamt" inputmode="decimal" placeholder="0"></div><div class="field"><label for="x-date">Date</label><input type="date" id="x-date" value="'+today()+'"></div><div class="field"><label for="x-note">Note (optional)</label><input type="text" id="x-note" maxlength="80"></div>'+
   '<div class="err" id="x-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="xfer-save">Move</button></div>')}
async function saveFundXfer(){var err=$('#x-err'),from=fnd($('#x-from').value),to=fnd($('#x-to').value),amt=num($('#x-amt').value),date=$('#x-date').value,note=$('#x-note').value.trim().slice(0,80);
  if(!from||!to||from.id===to.id){err.textContent='Choose two different funds.';return}if(!(amt>0)){err.textContent='Enter an amount greater than zero.';return}amt=r2(amt);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){err.textContent='Choose a date.';return}
  if(amt>fundBal(from.id)+0.001){err.textContent=from.name+' only has '+money(fundBal(from.id),base())+'.';return}
  try{var g=crypto.randomUUID(),saved=await insertRows('fund_moves',[{fund_id:from.id,kind:'out',amount:amt,date:date,note:note||'Moved to '+to.name,transfer_group:g},{fund_id:to.id,kind:'in',amount:amt,date:date,note:note||'Moved from '+from.name,transfer_group:g}]);S.fmoves=S.fmoves.concat(saved);closeSheet();render();toast('Moved '+money(amt,base(),0)+' to '+to.name)}catch(e){err.textContent=friendly(e)}}
var RACT={rperiod:function(t){S.rp=t.dataset.v;render()},rprev:function(){S.ra=shiftMonth(rpStart(S.ra,S.rp),-rpStep(S.rp));render()},rnext:function(){var n=shiftMonth(rpStart(S.ra,S.rp),rpStep(S.rp));if(n<=today().slice(0,7)){S.ra=n;render()}},'rp-csv':function(){rpCsv()},'xfer-open':function(){openFundXfer()},'xfer-save':function(){saveFundXfer()}};

