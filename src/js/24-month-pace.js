/* v40: "How this month is going" card on Home - pace, projection, biggest category change. Reads only; changes no data. */
function goingNums(m,upto){var s=0,rf=0,cat={};
  liveTx().forEach(function(t){if(txMonth(t)!==m||(fmMoved(t)?1:+t.date.slice(8,10))>upto||t.is_adjustment||t.kind==='transfer')return;var v=+t.amount_base||0,tp=top(t.category_id),k=tp?tp.id:'none';
    if(t.kind==='income'){if(t.is_refund){rf+=v;cat[k]=(cat[k]||0)-v}}else{s+=v;cat[k]=(cat[k]||0)+v}});
  return {spent:r2(Math.max(0,s-rf)),cat:cat}}
function goingDim(m){return new Date(+m.slice(0,4),+m.slice(5,7),0).getDate()}
function goingCard(){
  var td=today(),m=td.slice(0,7),d=+td.slice(8,10),dim=goingDim(m);
  var py=+m.slice(0,4),pmn=+m.slice(5,7)-1;if(pmn<1){pmn=12;py--}var pm=py+'-'+String(pmn).padStart(2,'0'),pd=Math.min(d,goingDim(pm));
  var cur=goingNums(m,d);
  if(d<5||cur.spent<=0)return '<div class="card gv-pace"><h2>How this month is going</h2><p class="sm muted">'+(cur.spent<=0?'Nothing spent yet this month.':'Too early to tell. This card starts on the 5th, when there is enough to compare.')+'</p></div>';
  var prev=goingNums(pm,pd),rows='',dl=function(x){return '<small class="'+(x>0?'neg':'pos')+'">'+(x>0?'+':'−')+money(Math.abs(x),base(),0)+'</small>'};
  rows+='<div class="row"><span class="r-main"><b>Spent so far</b><small>'+(prev.spent>=50?'Last month: '+money(prev.spent,base(),0):'Not enough last month to compare')+'</small></span><span class="amt">'+money(cur.spent,base(),0)+(prev.spent>=50?dl(r2(cur.spent-prev.spent)):'')+'</span></div>';
  var proj=r2(cur.spent/d*dim),al=allowFor(m),pnote='Compared with the same point last month (day '+pd+'). The pace is a guess from spending so far, and rent or bills can make it swing.';
  rows+='<div class="row"><span class="r-main"><b>At this pace</b><small>'+(al>0?(proj>al?'About '+money(proj-al,base(),0)+' over your allowance':'About '+money(al-proj,base(),0)+' under your allowance'):'Set a monthly allowance to compare')+'</small></span><span class="amt">'+money(proj,base(),0)+'<small>by month end</small></span></div>';
  var ids=Object.keys(cur.cat).concat(Object.keys(prev.cat).filter(function(k){return !(k in cur.cat)})),ch=ids.map(function(k){return {k:k,c:cur.cat[k]||0,p:prev.cat[k]||0,x:r2((cur.cat[k]||0)-(prev.cat[k]||0))}}),min=Math.max(50,cur.spent*0.08);
  var up=ch.filter(function(x){return x.x>=min}).sort(function(a,b){return b.x-a.x})[0],dn=ch.filter(function(x){return x.x<=-min}).sort(function(a,b){return a.x-b.x})[0];
  var nm=function(k){var c=k==='none'?null:C(k);return c?c.name:'No category'};
  if(up)rows+='<div class="row"><span class="r-main"><b>Up most: '+esc(nm(up.k))+'</b><small>Last month: '+money(up.p,base(),0)+'</small></span><span class="amt">'+money(up.c,base(),0)+dl(up.x)+'</span></div>';
  if(dn)rows+='<div class="row"><span class="r-main"><b>Down most: '+esc(nm(dn.k))+'</b><small>Last month: '+money(dn.p,base(),0)+'</small></span><span class="amt">'+money(dn.c,base(),0)+dl(dn.x)+'</span></div>';
  return '<div class="card gv-pace"><h2>How this month is going</h2><div class="list">'+rows+'</div><p class="sm muted" style="margin-top:8px">'+pnote+'</p></div>'}
