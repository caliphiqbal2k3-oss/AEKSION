/* ---------- data layer ---------- */
function friendly(e){var m=(e&&e.message)||'';if(/^You are offline/.test(m))return m;if(/JWT|auth|not authenticated/i.test(m))return 'Your session ended. Please sign in again.';if(/permission denied|42501/i.test(m+((e&&e.code)||'')))return 'The database did not accept this. Usually your sign-in has expired: close the app fully and open it again, or sign out and sign in. Your data is safe.';if(/fetch|network|Failed/i.test(m))return 'No connection. Check your internet and try again.';return 'Something went wrong. Please try again.'}
async function fetchAll(t){var out=[];for(var i=0;;i+=1000){var r=await sb.from(t).select('*').order('id').range(i,i+999);if(r.error)throw r.error;out=out.concat(r.data);if(r.data.length<1000)break}return out}
async function insertRows(t,rows){gmStop();var r=await sb.from(t).insert(rows).select();if(r.error)throw r.error;
  /* saving a loan or entry opened from To review marks that text done */
  if(S.capPend&&(t==='loans'||t==='loan_payments'||t==='transactions')){var id=S.capPend;S.capPend=null;try{await capMark(id,'accepted')}catch(e){}}
  return r.data}
async function updateRow(t,id,patch){gmStop();var r=await sb.from(t).update(patch).eq('id',id).select();if(r.error)throw r.error;if(!r.data||!r.data.length)throw new Error('not saved');return r.data[0]}
async function deleteRow(t,id){gmStop();var r=await sb.from(t).delete().eq('id',id);if(r.error)throw r.error}
async function saveSettings(patch){gmStop();
  var row=Object.assign({user_id:S.session.user.id},patch);
  var r=await sb.from('settings').upsert(row).select();if(r.error)throw r.error;
  S.settings=Object.assign({},S.settings||{},r.data[0]);pinFlag()}
async function loadAll(){
  var res=await Promise.all([fetchAll('accounts'),fetchAll('categories'),fetchAll('transactions'),sb.from('settings').select('*'),fetchAll('investments'),fetchAll('assets'),fetchAll('liabilities'),fetchAll('net_worth_snapshots'),fetchAll('funds'),fetchAll('fund_moves'),fetchAll('budgets'),fetchAll('salary_split'),fetchAll('loans').catch(function(){return null}),fetchAll('loan_payments').catch(function(){return null}),fetchAll('recurring').catch(function(){return null}),fetchAll('loan_extras').catch(function(){return null}),fetchAll('loan_receipts').catch(function(){return null}),fetchAll('investment_purchases').catch(function(){return null}),fetchAll('nw_days').catch(function(){return null}),Promise.resolve((function(){var q=sb.from('investments').select('logo');return q.limit?q.limit(1):q})()).then(function(r){return !r.error}).catch(function(){return false})]);
  S.accounts=res[0].sort(function(a,b){return a.sort-b.sort||(a.created_at<b.created_at?-1:1)});S.cats=res[1];S.tx=res[2];S.tx.forEach(function(t){if(t.account_id&&isSepCur(accCur(t.account_id)))t.amount_base=inBase(t)?+t.to_amount:0});/* v159: old entries saved with a rate no longer count in AED. v175: unless he chose Counts in AED (inBase) */
  if(res[3].error)throw res[3].error;S.settings=res[3].data&&res[3].data[0]||null;S.invs=res[4];S.assets=res[5];S.debts=res[6];S.snaps=res[7];S.funds=res[8];S.fmoves=res[9];S.budgets=res[10];S.splits=res[11];S.loansOk=res[12]!==null&&res[13]!==null;S.loans=res[12]||[];S.pkOk=S.loans.length?Object.prototype.hasOwnProperty.call(S.loans[0],'currency'):S.pkOk;if(!S.loans.length&&S.pkOk==null)setTimeout(function(){pkCheck().then(function(){if(S.pkOk===false)render()})},0);S.lpay=res[13]||[];S.recsOk=res[14]!==null;S.recs=res[14]||[];S.xOk=res[15]!==null&&res[16]!==null&&S.loansOk;S.lex=res[15]||[];S.lrc=res[16]||[];S.purchOk=res[17]!==null&&res[17]!==undefined;S.purch=res[17]||[];S.daysOk=res[18]!==null&&res[18]!==undefined;S.nwDays=res[18]||[];S.logoOk=res[19]===true;
  /* an amana shows as "Amana from …", not "Borrowed from …" */
  try{S.tx.forEach(function(t){if(t.loan_id&&/^Borrowed from /.test(t.description||'')){var l=S.loans.find(function(x){return x.id===t.loan_id});if(l&&isAmana(l))t.description=t.description.replace(/^Borrowed from /,'Amana from ')}})}catch(e){}
  await wlLoad();S.loadedAt=Date.now()}

