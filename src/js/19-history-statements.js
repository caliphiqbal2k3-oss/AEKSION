/* ---------- v10: history, statements, category detail, your 8 categories ---------- */
S.gopen={};S.sopen={};S.sm=today().slice(0,7);S.stab='cat';S.cd=null;
/* --- helpers --- */
function xq(v){v=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}
function stSort(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)}
function signedBase(t){var v=locVal(t)||0;/* v142: in the currency of where you are */return t.kind==='income'?-v:v}
function itemGroups(items,kp){
  var g={},order=[];items.forEach(function(t){var k=((t.description||'').trim().toLowerCase())||('\u0000'+catLabel(t.category_id));if(!g[k]){g[k]={n:t.description&&t.description.trim()||catLabel(t.category_id),l:[],sum:0};order.push(k)}g[k].l.push(t);g[k].sum+=signedBase(t)});
  return order.map(function(k){return {k:kp+'|'+k,o:g[k]}}).sort(function(a,b){return b.o.sum-a.o.sum})}
function groupedHtml(items,kp){
  return '<div class="list">'+itemGroups(items,kp).map(function(x){var o=x.o;
    if(o.l.length===1)return txRow(o.l[0]);
    var op=!!S.gopen[x.k];
    return '<div><button class="row" data-act="grp-tog" data-k="'+esc(x.k)+'"><span class="r-main"><b>'+(op?'▾ ':'▸ ')+esc(o.n)+'</b><small>'+o.l.length+' times</small></span><span class="amt">'+money(r2(o.sum),alCur())+'</span></button>'+(op?'<div class="list" style="padding-left:12px">'+o.l.sort(stSort).map(txRow).join('')+'</div>':'')+'</div>'}).join('')+'</div>'}
function stData(m){
  var all=liveTx().filter(function(t){return txMonth(t)===m}).sort(stSort),up=all.filter(function(t){return t.date>today()}),rows=all.filter(function(t){return t.date<=today()}),cats={},inc=0,ref=0,exp=0,other=[],incItems=[],pk=[];
  rows.forEach(function(t){if(t.is_adjustment||t.kind==='transfer'||fmKept(t)){other.push(t);return}if(locVal(t)===null){pk.push(t);return}/* v142: the other currency, kept separate */
    var v=locVal(t)||0,tp=top(t.category_id),k=tp?tp.id:'none';
    if(t.kind==='income'&&!t.is_refund){inc+=v;incItems.push(t);return}
    var c=cats[k]||(cats[k]={id:k,name:tp?tp.name:'No category',items:[],sum:0});c.items.push(t);
    if(t.kind==='income'){ref+=v;c.sum-=v}else{exp+=v;c.sum+=v}});
  var list=Object.keys(cats).map(function(k){cats[k].sum=r2(cats[k].sum);return cats[k]}).sort(function(a,b){return b.sum-a.sum});
  return {up:up,rows:rows,cats:list,income:r2(inc),spent:r2(exp-ref),refunds:r2(ref),incItems:incItems,other:other,pk:pk,n:rows.length-other.length-pk.length}}
function catItems(id,s,e){return liveTx().filter(function(t){if(!txIn(t,s,e)||t.date>today()||t.is_adjustment||t.kind==='transfer'||locVal(t)===null)return false;/* v142: only the currency of where you are */if(t.kind==='income'&&!t.is_refund)return false;var tp=top(t.category_id);return (tp?tp.id:'none')===id}).sort(stSort)}

/* --- category detail sheet --- */
function openCatDetail(id,s,e){S.cd={id:id,s:s,e:e};var items=catItems(id,s,e),c=C(id),tot=r2(items.reduce(function(a,t){return a+signedBase(t)},0));
  var ed=new Date(+e.slice(0,4),+e.slice(5,7),0).getDate(),el=e.slice(0,8)+('0'+ed).slice(-2);if(el>today())el=today();
  showSheet('<h2>'+esc(c?c.name:'No category')+'</h2><p class="muted">'+fmtDay(s)+' to '+fmtDay(el)+'</p><div class="three"><div class="kpi k-out"><span>Total · '+esc(alCur())+'</span><b>'+plain(tot,2)+'</b></div><div class="kpi"><span>Entries</span><b>'+items.length+'</b></div><div class="kpi"><span>Average · '+esc(alCur())+'</span><b>'+plain(items.length?tot/items.length:0,2)+'</b></div></div>'+(items.length?groupedHtml(items,'cd'+id):'<p class="muted">Nothing here.</p>')+'<button class="btn" data-act="close">Close</button>')}

/* --- history: every year and month --- */
function vHistory(){
  var ms={},ys={};liveTx().forEach(function(t){if(t.is_adjustment||t.kind==='transfer'||fmKept(t))return;ms[txMonth(t)]=1});
  var months=Object.keys(ms).sort().reverse(),years=[];months.forEach(function(m){if(years.indexOf(m.slice(0,4))<0)years.push(m.slice(0,4))});
  var h='<div class="pagehead"><div><button class="linkbtn" data-go="reports">‹ Reports</button><h1>History</h1><p>Every month, every year. Tap a month to see every entry.</p><button class="linkbtn" data-act="bal-on">Balances on a date ›</button></div></div>'+(months.length?shelfCard():'')+histTags();
  if(!months.length)return h+'<div class="card"><p class="muted">Nothing recorded yet.</p></div>';
  years.forEach(function(y){var mm=months.filter(function(m){return m.slice(0,4)===y}),inc=0,sp=0,cat={};
    var stats=mm.map(function(m){var s=monthStats(m);inc+=s.income;sp+=s.spent;s.cats.forEach(function(c){cat[c.id]=(cat[c.id]||0)+c.amount});return {m:m,s:s,n:stData(m).n}});
    var cl=Object.keys(cat).map(function(k){return {id:k,v:r2(cat[k])}}).sort(function(a,b){return b.v-a.v});
    h+='<div class="card"><h2><span>'+y+'</span><button class="linkbtn" data-act="hy-csv" data-y="'+y+'">Download CSV</button></h2><div class="three'+kLong([inc,sp,r2(inc-sp)],0)+'"><div class="kpi k-inc"><span>Income<i class="kcur"> · '+esc(alCur())+'</i></span><b>'+plain(inc,0)+'</b></div><div class="kpi k-out"><span>Spent<i class="kcur"> · '+esc(alCur())+'</i></span><b>'+plain(sp,0)+'</b></div><div class="kpi k-left"><span>Saved<i class="kcur"> · '+esc(alCur())+'</i></span><b class="'+(inc-sp<0?'neg':'pos')+'">'+plain(r2(inc-sp),0)+'</b></div></div>'+
      '<div class="chips" style="margin:10px 0">'+cl.map(function(c){var cc=C(c.id);return '<span class="chip">'+esc(cc?cc.name:'No category')+' '+plain(c.v,0)+'</span>'}).join('')+'</div><div class="list">'+
      stats.map(function(x){return '<button class="row" data-act="sm-open" data-m="'+x.m+'"><span class="r-main"><b>'+esc(fmtMonth(x.m))+'</b><small>'+x.n+(x.n===1?' entry':' entries')+' · income '+plain(x.s.income,0)+'</small></span><span class="amt">'+plain(x.s.spent,0)+' <small class="muted">spent</small></span></button>'}).join('')+'</div></div>'});
  return h}

/* long amounts: shrink the numbers so they fit inside the three boxes */
function kLong(v,dp){return v.some(function(x){return plain(x,dp).length>9})?' klong':''}

/* --- month statement --- */
function vStatement(){
  var m=S.sm,d=stData(m),cur=today().slice(0,7),h='<div class="pagehead"><div><button class="linkbtn" data-go="history">‹ History</button><h1>Statement</h1></div><div class="mnav"><button class="icon-btn" data-act="sm-prev" aria-label="Previous month">‹</button><span>'+esc(fmtMonth(m))+'</span><button class="icon-btn" data-act="sm-next" aria-label="Next month"'+(m>=cur?' disabled':'')+'>›</button></div></div>';
  h+='<div class="three'+kLong([d.income,d.spent,r2(d.income-d.spent)],2)+'"><div class="kpi k-inc"><span>Income<i class="kcur"> · '+esc(alCur())+'</i></span><b>'+plain(d.income,2)+'</b></div><div class="kpi k-out"><span>Spent<i class="kcur"> · '+esc(alCur())+'</i></span><b>'+plain(d.spent,2)+'</b></div><div class="kpi k-left"><span>Saved<i class="kcur"> · '+esc(alCur())+'</i></span><b class="'+(d.income-d.spent<0?'neg':'pos')+'">'+plain(r2(d.income-d.spent),2)+'</b></div></div>';
  if(!d.rows.length&&!d.up.length)return h+'<div class="card"><p class="muted">Nothing was recorded in this month.</p></div>';
  h+='<div class="seg" role="group" aria-label="View">'+[['cat','By category'],['date','By date']].map(function(x){return '<button data-act="st-tab" data-v="'+x[0]+'" aria-pressed="'+(S.stab===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>';
  if(S.stab==='cat'){
    var tot=d.cats.reduce(function(s,c){return s+Math.max(0,c.sum)},0)||1;
    h+='<div class="actions"><button class="btn" data-act="st-all" data-v="1">Open all</button><button class="btn" data-act="st-all" data-v="0">Close all</button></div>';
    h+=d.cats.map(function(c){var k=m+c.id,op=!!S.sopen[k];
      return '<div class="card"><button class="row" data-act="st-cat" data-k="'+esc(k)+'" style="width:100%"><span class="r-main"><b>'+(op?'▾ ':'▸ ')+esc(c.name)+'</b><small>'+c.items.length+' item'+(c.items.length===1?'':'s')+' · '+Math.round(Math.max(0,c.sum)/tot*100)+'% of spending</small></span><span class="amt">'+plain(c.sum,2)+'</span></button>'+(op?groupedHtml(c.items,'st'+k):'')+'</div>'}).join('');
    if(d.refunds>0)h+='<p class="sm muted">Spent = category totals. Refunds of '+money(d.refunds,alCur())+' are already taken off the categories they belong to.</p>'}
  else h+='<div class="card">'+dayList(d.rows.filter(function(t){return !(t.is_adjustment||t.kind==='transfer')}).reverse())+'</div>';
  if(S.stab==='cat'&&d.incItems.length)h+='<div class="card"><h2>Money received · '+money(d.income,alCur())+'</h2><div class="list">'+d.incItems.map(txRow).join('')+'</div></div>';
  othCurs(d.pk).forEach(function(oc){var l=d.pk.filter(function(t){return cntCur(t)===oc}),pks=othPart(l),pki=r2(l.reduce(function(a,t){return a+(t.kind==='income'&&!t.is_refund?othVal(t)||0:0)},0));h+='<div class="card"><h2>In '+esc(oc)+' (kept separate)</h2><p class="sm muted">Entries that count in '+esc(oc)+'. They are not in the '+esc(alCur())+' totals above. Spent '+esc(money(pks,oc,0))+(pki?', received '+esc(money(pki,oc,0)):'')+'.</p><div class="list">'+l.map(txRow).join('')+'</div></div>'});
  var oth=pbHide(d.other);if(oth.length)h+='<div class="card"><h2>Not counted as spending or income</h2><p class="sm muted">Transfers between your accounts and balance fixes. They move money around but are not spending.</p><div class="list">'+oth.map(txRow).join('')+'</div></div>';
  if(d.up.length)h+='<div class="card"><h2>Upcoming, not counted yet</h2><p class="sm muted">These are dated after today. They are counted once their day arrives.</p><div class="list">'+d.up.map(txRow).join('')+'</div></div>';
  h+='<div class="actions"><button class="btn" data-act="sm-csv">Download CSV</button><button class="btn primary" data-act="sm-share">Share statement</button></div>';
  return h}
function dayList(rows){var days={},order=[];rows.forEach(function(t){if(!days[t.date]){days[t.date]=[];order.push(t.date)}days[t.date].push(t)});
  return order.map(function(dt){return '<div class="dayhead">'+fmtDay(dt)+'</div><div class="list">'+days[dt].map(txRow).join('')+'</div>'}).join('')}
function csvRange(s,e,name){var rows=liveTx().filter(function(t){return txIn(t,s,e)}).sort(stSort).map(function(t){var ac=acc(t.account_id),to=t.to_account_id&&acc(t.to_account_id);return [t.date,t.is_adjustment?'adjustment':t.is_refund?'refund':t.kind,catLabel(t.category_id),t.description,ac?ac.name:'',to?to.name:'',t.amount,ac?ac.currency:'',t.amount_base,t.notes].map(xq).join(',')});
  download(name+'.csv','﻿'+['Date','Type','Category','Description','Account','To account','Amount','Currency','Amount in '+base(),'Note'].map(xq).join(',')+'\n'+rows.join('\n'),'text/csv');toast('File downloaded')}
function stText(m){var d=stData(m),t='Statement for '+fmtMonth(m)+' ('+alCur()+')\n';
  t+='Income '+plain(d.income,2)+'  |  Spent '+plain(d.spent,2)+'  |  Saved '+plain(r2(d.income-d.spent),2)+'\n';
  d.cats.forEach(function(c){t+='\n'+c.name.toUpperCase()+'  '+plain(c.sum,2)+'\n';c.items.forEach(function(x){var a=acc(x.account_id);t+='  '+x.date.slice(8)+'/'+x.date.slice(5,7)+'  '+(x.description||catLabel(x.category_id))+(x.kind==='income'?' (refund)':'')+'  '+(x.kind==='income'?'-':'')+(inBase(x)?plain(x.to_amount,2)+' ('+a.currency+' '+plain(x.amount,2)+')':plain(x.amount,2)+(a&&a.currency!==base()?' '+a.currency:''))+'\n'})});
  if(d.incItems.length){t+='\nMONEY RECEIVED  '+plain(d.income,2)+'\n';d.incItems.forEach(function(x){t+='  '+x.date.slice(8)+'/'+x.date.slice(5,7)+'  '+(x.description||catLabel(x.category_id))+'  '+plain(x.amount,2)+'\n'})}
  return t}
async function stShare(){var m=S.sm,t=stText(m),title='Statement '+fmtMonth(m);
  try{if(navigator.share){await navigator.share({title:title,text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(t);toast('Copied. Paste it anywhere to send.')}catch(e){download('statement-'+m+'.txt',t,'text/plain');toast('File downloaded')}}

/* --- pace of spending --- */
function elapsedPct(){var n=new Date(),dim=new Date(n.getFullYear(),n.getMonth()+1,0).getDate();return n.getDate()/dim*100}

var YACT={
  history:function(){go('history')},
  'sm-open':function(t){S.sm=t.dataset.m;S.stab='cat';go('statement')},
  'sm-prev':function(){S.sm=shiftMonth(S.sm,-1);render()},'sm-next':function(){if(S.sm<today().slice(0,7)){S.sm=shiftMonth(S.sm,1);render()}},
  'st-tab':function(t){S.stab=t.dataset.v;render()},
  'st-cat':function(t){var y=window.scrollY;S.sopen[t.dataset.k]=!S.sopen[t.dataset.k];render();window.scrollTo(0,y)},
  'st-all':function(t){var d=stData(S.sm),on=t.dataset.v==='1';d.cats.forEach(function(c){S.sopen[S.sm+c.id]=on});render()},
  'grp-tog':function(t){var k=t.dataset.k;S.gopen[k]=!S.gopen[k];if(!$('#scrim').hidden&&S.cd){var st=$('#sheet').scrollTop;openCatDetail(S.cd.id,S.cd.s,S.cd.e);$('#sheet').scrollTop=st}else{var y=window.scrollY;render();window.scrollTo(0,y)}},
  'cat-detail':function(t){openCatDetail(t.dataset.id,t.dataset.s,t.dataset.e)},
  'sm-csv':function(){csvRange(S.sm+'-01',S.sm+'-31','statement-'+S.sm)},'sm-share':function(){stShare()},
  'hy-csv':function(t){csvRange(t.dataset.y+'-01-01',t.dataset.y+'-12-31','records-'+t.dataset.y)}
};


function histTags(){if(typeof tagsReady!=='function')return '';if(!tagsReady())return '<div class="card"><h2><span>Tags</span><button class="linkbtn" data-act="tags">Set up</button></h2><p class="sm muted">Group entries from different categories for a trip or an event, and see their total here.</p></div>';var gs=tagGroups();if(!gs.length)return '<div class="card"><h2>Tags</h2><p class="sm muted">No tags yet. Add a tag when you save an entry (for a trip or an event), and it shows here with its total.</p></div>';
  var top=gs.slice(0,5);return '<div class="card"><h2><span>Tags</span>'+'<button class="linkbtn" data-act="tags">'+(gs.length>5?'All '+gs.length+' tags':'All tickets')+'</button>'+'</h2><div class="list">'+top.map(function(g){return '<button class="row" data-act="tag-open" data-k="'+esc(g.k)+'"><span class="r-main"><b>'+esc(g.name)+'</b><small>'+g.items.length+(g.items.length===1?' entry':' entries')+'</small></span><span class="amt">'+tagAmt(g.items)+'</span></button>'}).join('')+'</div></div>'}
