/* v41: Next 30 days forecast. Reads only. Uses recurring bills/income already set up, plus (separately) your usual day-to-day spending. */
var FC_DAYS=30;
function fcEvents(){var td=today(),end=new Date(td+'T00:00:00');end.setDate(end.getDate()+FC_DAYS);var ends=end.toLocaleDateString('en-CA'),ev=[],skipped=0;
  recAct().forEach(function(r){var a=acc(r.account_id);if(!a||a.archived||a.currency!==alCur())return;/* v142: only the place you are in */var rt=locPk()?1:rateFor(a.currency);if(rt==null){skipped++;return}
    var d=r.next_date<td?td:r.next_date,n=0;
    while(d<=ends&&(!r.end_date||d<=r.end_date)&&n<80){ev.push({date:d,name:r.description||catLabel(r.category_id)||'Recurring',amt:(r.kind==='income'?1:-1)*(+r.amount)*rt,kind:r.kind});d=addPeriod(d,r.frequency);n++}});
  liveTx().forEach(function(t){if(t.date<=td||t.date>ends||t.recurring_id||t.kind==='transfer'||t.is_adjustment)return;var a=acc(t.account_id);if(!a||a.archived||a.currency!==alCur())return;var v=locPk()?(+t.amount||0):(+t.amount_base||(a.currency===base()?+t.amount:0)||0);if(t.kind==='expense'&&!t.is_refund)v=-v;else if(t.kind!=='income')return;ev.push({date:t.date,name:t.description||catLabel(t.category_id)||'Entry',amt:v,kind:t.kind})});
  ev.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0});return {ev:ev,ends:ends,skipped:skipped}}
function fcUsual(){/* average daily spending that is NOT a recurring bill, from the last 60 days */
  var td=today(),cut=new Date(td+'T00:00:00');cut.setDate(cut.getDate()-60);var c=cut.toLocaleDateString('en-CA'),tx=liveTx();if(!tx.length)return 0;
  var first=tx.reduce(function(m,t){return t.date<m?t.date:m},td),from=first>c?first:c,days=Math.round((new Date(td+'T00:00:00')-new Date(from+'T00:00:00'))/86400000)+1;
  if(days<14)return 0;var s=0,rf=0,big=0;tx.forEach(function(t){if(t.date<from||t.date>td||t.is_adjustment||t.kind==='transfer'||t.recurring_id||inBase(t))return;/* v175: PKR that counts in AED left the AED cash on the transfer day, so it is not used up again */var v=locVal(t);if(v===null)return;if(t.kind==='expense'){s+=v;if(v>big)big=v}else if(t.kind==='income'&&t.is_refund)rf+=v});
  if(big>0&&big>(s-big))s-=big;/* one huge one-off purchase is left out of the daily average */
  return r2(Math.max(0,s-rf)/days)}
/* v143: bills and income of the other country in the next 30 days: listed, not in the balance line (different currency) */
function fcOther(){var td=today(),end=new Date(td+'T00:00:00');end.setDate(end.getDate()+FC_DAYS);var ends=end.toLocaleDateString('en-CA'),ev=[];
  recAct().forEach(function(r){var a=acc(r.account_id);if(!a||a.archived||a.currency===alCur())return;var d=r.next_date<td?td:r.next_date,n=0;
    while(d<=ends&&(!r.end_date||d<=r.end_date)&&n<80){ev.push({date:d,name:r.description||catLabel(r.category_id)||'Recurring',amt:(r.kind==='income'?1:-1)*(+r.amount),cur:a.currency});d=addPeriod(d,r.frequency);n++}});
  return ev.sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0})}
function fcModel(){var b=totalBase(balances()),start=locPk()?pkCash().safe:freeMoney(),f=fcEvents(),u=fcUsual(),td=today(),known=[],usual=[],run=start,i=0,ev=f.ev;
  for(var d=0;d<=FC_DAYS;d++){var dt=new Date(td+'T00:00:00');dt.setDate(dt.getDate()+d);var ds=dt.toLocaleDateString('en-CA');
    while(i<ev.length&&ev[i].date<=ds){run+=ev[i].amt;ev[i].after=run;i++}
    known.push({d:ds,v:r2(run)});usual.push({d:ds,v:r2(run-u*d)})}
  var low=function(a){return a.reduce(function(m,x){return x.v<m.v?x:m},a[0])},first0=function(a){return a.find(function(x){return x.v<0})};
  return {start:start,ev:ev,u:u,known:known,usual:usual,lowK:low(known),lowU:low(usual),negK:first0(known),negU:first0(usual),skipped:f.skipped,missing:b.missing}}
function fcSpark(m){var all=m.known.concat(m.usual),mn=Math.min.apply(null,all.map(function(x){return x.v})),mx=Math.max.apply(null,all.map(function(x){return x.v}));if(mx===mn){mx+=1;mn-=1}
  var W=300,H=64,P=4,X=function(i){return P+i*(W-2*P)/FC_DAYS},Y=function(v){return P+(mx-v)/(mx-mn)*(H-2*P)},pts=function(a){return a.map(function(x,i){return X(i).toFixed(1)+','+Y(x.v).toFixed(1)}).join(' ')};
  var zero=mn<0&&mx>0?'<line x1="0" x2="'+W+'" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="var(--bad)" stroke-width="1" stroke-dasharray="3 3"/>':'';
  return '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="64" role="img" aria-label="Projected balance over the next 30 days" preserveAspectRatio="none">'+zero+(m.u>0?'<polyline points="'+pts(m.usual)+'" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>':'')+'<polyline points="'+pts(m.known)+'" fill="none" stroke="var(--accent)" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>'}
function fcCard(){
  var m=fcModel(),hasRec=m.ev.length>0,oe=fcOther();
  if(!hasRec&&!(m.u>0)&&!oe.length)return '';
  var h='<div class="card gv-next"><h2>Next 30 days'+(hasRec?'<button class="linkbtn" data-act="fc-open">Every item</button>':'')+'</h2><div class="list">';
  h+='<div class="row"><span class="r-main"><b>Today</b><small>'+(locPk()?'Your PKR money, minus money held for others':'Cash in hand, outside your funds')+'</small></span><span class="amt">'+money(m.start,alCur(),0)+'</span></div>';
  if(hasRec){var endK=m.known[FC_DAYS].v;h+='<div class="row"><span class="r-main"><b>In 30 days</b><small>Bills, income and future entries</small></span><span class="amt'+(endK<0?' neg':'')+'">'+money(endK,alCur(),0)+'</span></div>'}
  if(m.u>0){var endU=m.usual[FC_DAYS].v;h+='<div class="row"><span class="r-main"><b>With your usual spending</b><small>About '+money(m.u,alCur(),0)+' a day on top</small></span><span class="amt'+(endU<0?' neg':'')+'">'+money(endU,alCur(),0)+'</span></div>'}
  h+='</div><div class="fcbox">'+fcSpark(m)+'<div class="fcax"><span>Today</span><span>In 30 days</span></div><div class="fcleg"><span><i class="s1"></i>Bills and income only</span>'+(m.u>0?'<span><i class="s2"></i>With usual spending</span>':'')+'</div></div>';
  var neg=m.u>0?m.negU:m.negK,warn='';
  if(m.start<0)warn='<div class="note bad"><span><b>Your cash in hand is already below zero today.</b> Check your balances and funds first; the forecast starts from there.</span></div>';
  else if(m.negK)warn='<div class="note bad"><span><b>Your accounts could run out around '+esc(fmtDay(m.negK.d))+'</b> from your bills alone.</span></div>';
  else if(m.negU)warn='<div class="note bad"><span><b>With your usual spending, your accounts could run out around '+esc(fmtDay(m.negU.d))+'.</b></span></div>';
  else{var lw=m.u>0?m.lowU:m.lowK;warn='<p class="sm muted" style="margin-top:6px">Lowest point: '+money(lw.v,alCur(),0)+' around '+esc(fmtDay(lw.d))+'.</p>'}
  if(oe.length)h+='<p class="sm muted" style="margin-top:8px">Also due in '+esc(uniqCurs(oe.map(function(e){return e.cur})).map(curPlace).join(', '))+' (not in the line above):</p><div class="list">'+oe.slice(0,6).map(function(e){return '<div class="row"><span class="r-main"><b>'+esc(e.name)+'</b><small>'+esc(fmtDay(e.date))+'</small></span><span class="amt"><span class="'+(e.amt<0?'neg':'pos')+'">'+(e.amt<0?'−':'+')+money(Math.abs(e.amt),e.cur,0)+'</span></span></div>'}).join('')+'</div>'+(oe.length>6?'<p class="sm muted">and '+(oe.length-6)+' more under Plan → Bills.</p>':'');
  h+=warn+'<p class="sm muted" style="margin-top:6px">A guide, not a promise. It knows the bills and income you set up under Plan, your future-dated entries, plus your average spending of the last 60 days (one very large one-off purchase is left out of that average). Money set aside in funds is not counted.'+(locPk()?' In Pakistan mode only your PKR accounts, bills and entries are used.':'')+'</p>'+(m.skipped||m.missing.length?'<p class="sm muted">Some items use a currency with no exchange rate set, so they are left out.</p>':'')+'</div>';
  return h}
function openForecast(){var m=fcModel(),rows=m.ev.map(function(e){return '<div class="row"><span class="r-main"><b>'+esc(e.name)+'</b><small>'+esc(fmtDay(e.date))+'</small></span><span class="amt"><span class="'+(e.amt<0?'neg':'pos')+'">'+(e.amt<0?'−':'+')+plain(Math.abs(e.amt),0)+'</span><small>Balance after '+money(e.after,alCur(),0)+'</small></span></div>'}).join('');
  showSheet('<h2>Next 30 days</h2><p class="sm muted">Every bill and income due, in date order, starting from '+money(m.start,alCur(),0)+' today. Day-to-day spending is not in this list.</p><div class="list">'+(rows||'<p class="muted sm">Nothing due in the next 30 days.</p>')+'</div><div class="actions"><button class="btn" data-act="close">Close</button></div>')}
Object.assign(ACT,{'fc-open':function(){openForecast()}});
