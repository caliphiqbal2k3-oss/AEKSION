/* ---------- export ---------- */
function download(name,text,type){var b=new Blob([text],{type:type}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},3000)}
function exportJson(){backupNow()}
function exportCsv(){var q=function(v){v=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  var rows=[['Date','Type','Amount','Currency','Rate','Amount in '+base(),'Category','Description','Account','To account','Note']].concat(liveTx().sort(txSort).map(function(t){var a=acc(t.account_id),to=t.to_account_id&&acc(t.to_account_id);return [t.date,t.is_adjustment?'adjustment':t.is_refund?'refund':t.kind,t.amount,a?a.currency:'',t.rate,t.amount_base,t.kind==='transfer'?'':catLabel(t.category_id),t.description,a?a.name:'',to?to.name:'',t.notes]}));
  download('transactions-'+today()+'.csv','﻿'+rows.map(function(r){return r.map(q).join(',')}).join('\n'),'text/csv');toast('File downloaded')}

