/* ---------- formatting ---------- */
function money(n,cur,dec,whole){cur=cur||base();if(dec===0&&wholeBig())whole=true;var d=dec!=null?dec:(cur==='PKR'?0:2);if(d===0&&cur!=='PKR'&&!whole)d=2;
  try{return new Intl.NumberFormat('en-US',{style:'currency',currency:cur,currencyDisplay:'code',minimumFractionDigits:d,maximumFractionDigits:d}).format(n||0)}catch(e){return cur+' '+(+n||0).toFixed(d)}}
function plain(n,d,whole){if(d===0&&wholeBig())whole=true;if(d===0&&!whole)d=2;return new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n||0)}
function rateFor(cur){if(cur===base())return 1;if(typeof isSepCur==='function'&&isSepCur(cur))return null;/* v138: PKR is never converted */var r=S.settings&&S.settings.rates&&+S.settings.rates[cur];return r>0?r:null}
var C=function(id){return S.cats.find(function(c){return c.id===id})};
var top=function(id){var c=C(id);return c&&c.parent_id?C(c.parent_id):c};
function catLabel(id){var c=C(id);if(!c)return 'No category';return c.parent_id&&C(c.parent_id)?C(c.parent_id).name+' › '+c.name:c.name}
var acc=function(id){return S.accounts.find(function(a){return a.id===id})};
var activeAccounts=function(){return S.accounts.filter(function(a){return !a.archived})};
var liveTx=function(){return S.tx.filter(function(t){return !t.deleted_at})};
var COLORS=['--p1','--p2','--p3','--p4','--p5','--p6','--p7','--p8','--p9'];
function topColor(id){var t=top(id);if(!t)return 'var(--muted)';var tops=S.cats.filter(function(c){return !c.parent_id&&c.kind===t.kind}).sort(function(a,b){return a.sort-b.sort});return 'var('+COLORS[Math.max(0,tops.findIndex(function(c){return c.id===t.id}))%COLORS.length]+')'}


function wholeBig(){return lsGet('fcc_whole')==='1'}
function moneyBig(n){return money(n,base(),0,wholeBig())}
