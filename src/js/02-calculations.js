/* ---------- calculations ---------- */
function balances(){return balancesAt(today())}
/* v99: balance of every account at the end of a given day (used by the monthly bank match) */
function balancesAt(td0){
  var m={};S.accounts.forEach(function(a){m[a.id]=+a.opening_balance||0});
  liveTx().forEach(function(t){
    if(t.date>td0||t.budget_only)return;
    if(t.kind==='income')m[t.account_id]=(m[t.account_id]||0)+ +t.amount;
    else if(t.kind==='expense')m[t.account_id]=(m[t.account_id]||0)- +t.amount;
    else{m[t.account_id]=(m[t.account_id]||0)- +t.amount;m[t.to_account_id]=(m[t.to_account_id]||0)+ +t.to_amount}});
  Object.keys(m).forEach(function(k){m[k]=r2(m[k])});return m}
function totalBase(b){var sum=0,missing=[];activeAccounts().forEach(function(a){if(isSepCur(a.currency))return;var r=rateFor(a.currency);if(r==null){if(missing.indexOf(a.currency)<0)missing.push(a.currency)}else sum+=(b[a.id]||0)*r});return {sum:r2(sum),missing:missing}}
function monthStats(month){
  var income=0,spent=0,refunds=0,cat={};
  liveTx().forEach(function(t){if(txMonth(t)!==month||fmKept(t)||t.date>today()||t.is_adjustment||t.kind==='transfer')return;var v=locVal(t);if(v===null)return;/* v142: in Pakistan mode only PKR entries, in rupees */var tp=top(t.category_id);var k=tp?tp.id:'none';
    if(t.kind==='income'){if(t.is_refund){refunds+=v;cat[k]=(cat[k]||0)-v}else income+=v}
    else{spent+=v;cat[k]=(cat[k]||0)+v}});
  var list=Object.keys(cat).map(function(k){return {id:k,amount:r2(cat[k])}}).filter(function(x){return x.amount>0}).sort(function(a,b){return b.amount-a.amount});
  var sp=r2(spent-refunds);return {income:r2(income),spent:sp,net:r2(income-sp),cats:list}}

function daySpent(d){var s=0,rf=0;liveTx().forEach(function(t){if(t.date!==d||t.is_adjustment||t.kind==='transfer')return;var v=locVal(t);if(v===null)return;/* follows where you are, like monthStats */if(t.kind==='income'){if(t.is_refund)rf+=v}else s+=v});return r2(Math.max(0,s-rf))}
function monthName(m){return new Date(+m.slice(0,4),+m.slice(5,7)-1,1).toLocaleDateString('en-GB',{month:'long'})}
