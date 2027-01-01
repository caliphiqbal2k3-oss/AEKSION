/* ---------- formatting ---------- */
function money(n,cur,dec,whole){cur=cur||base();if(gmHide())return cur+'\u00a0'+GM_D;if(dec===0&&wholeBig())whole=true;var d=dec!=null?dec:(cur==='PKR'?0:2);if(d===0&&cur!=='PKR'&&!whole)d=2;
  try{return new Intl.NumberFormat('en-US',{style:'currency',currency:cur,currencyDisplay:'code',minimumFractionDigits:d,maximumFractionDigits:d}).format(n||0)}catch(e){return cur+' '+(+n||0).toFixed(d)}}
function plain(n,d,whole){if(gmHide())return GM_D;if(d===0&&wholeBig())whole=true;if(d===0&&!whole)d=2;return new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n||0)}
function rateFor(cur){if(cur===base())return 1;if(typeof isSepCur==='function'&&isSepCur(cur))return null;/* no currency is ever converted (v159) */var r=S.settings&&S.settings.rates&&+S.settings.rates[cur];return r>0?r:null}
var CUR_NM=null;
function curName(c){try{if(!CUR_NM)CUR_NM=new Intl.DisplayNames(['en'],{type:'currency'});var n=CUR_NM.of(c);return n&&n!==c?n:''}catch(e){return ''}}
/* the currency list: common ones first (always including the one chosen), then all */
function curOpts(sel){var o=function(c){var n=curName(c);return '<option value="'+c+'"'+(c===sel?' selected':'')+'>'+c+(n?' · '+esc(n):'')+'</option>'},t=CURRENCIES.slice(0,CUR_TOP),r=CURRENCIES.slice(CUR_TOP);if(sel&&CURRENCIES.indexOf(sel)<0)t.push(sel);
  return '<optgroup label="Common">'+t.map(o).join('')+'</optgroup><optgroup label="All currencies">'+r.map(o).join('')+'</optgroup>'}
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
/* how a rate is asked: strong currencies as 1 USD = 3.67 AED, the others as 1 AED = 75.7 PKR */
function curStrong(c){return ['USD','EUR','GBP','CHF','CAD','AUD','NZD','SGD','KWD','BHD','OMR','JOD','SAR','QAR'].indexOf(c)>=0}
function rateAsk(c){return curStrong(c)?'1 '+c+' = how many '+base()+'?':'1 '+base()+' = how many '+c+'?'}
