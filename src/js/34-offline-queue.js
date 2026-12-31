/* v66: entries added with no internet are kept on the phone and uploaded when the internet is back. */
async function oqGet(){try{return (await idbGet('oq'))||[]}catch(e){return []}}
async function oqSet(a){try{await idbSet('oq',a)}catch(e){}S.oqN=a.length}
function oqStrip(r){var o=Object.assign({},r);delete o._tid;delete o._at;delete o._trp;return o}
async function oqAdd(row,tmp){var q=await oqGet();var r=Object.assign({},row,{_tid:'tmp-q-'+Date.now()+'-'+q.length,_at:new Date().toISOString()});q.push(r);await oqSet(q);return r._tid}
async function oqApply(force){var q=await oqGet();S.oqN=q.length;var had=S.tx.some(function(t){return String(t.id).indexOf('tmp-q-')===0});
  S.tx=S.tx.filter(function(t){return String(t.id).indexOf('tmp-q-')!==0});
  S.oqR=q.filter(function(r){return r._rec}).map(function(r){return r._rec});/* v189: written down on a trip, not an entry */
  q.forEach(function(r){if(r._rec)return;S.tx.push(Object.assign({id:r._tid,amount_base:r2(r.amount*r.rate),created_at:r._at,deleted_at:null},oqStrip(r)))});
  if((force||had||q.length)&&S.ready&&!S.form&&$('#scrim').hidden)render()}
var oqBusy=false;
async function oqFlush(){if(oqBusy||S.offline||navigator.onLine===false||!S.session||!sb)return;var q=await oqGet();if(!q.length){S.oqN=0;return}oqBusy=true;var done=0;
  try{for(var i=0;i<q.length;i++){var r=q[i];
    try{if(r._rec){var tg=trGet(r._rec.t);if(tg&&!(tg.r||[]).some(function(y){return y.i===r._rec.r.i}))await trPut(Object.assign({},tg,{r:(tg.r||[]).concat(r._rec.r)}))}
      else{var ins=await insertRows('transactions',[oqStrip(r)]);if(r._trp)await trpApply(r._trp,ins)}}catch(e){break}
    done++;var cur=await oqGet();await oqSet(cur.filter(function(x){return x._tid!==r._tid}))}
    if(done){try{await loadAll()}catch(e){}toast(done+' entr'+(done>1?'ies':'y')+' uploaded')}
    await oqApply(done>0)}finally{oqBusy=false}}
function oqBanner(){var n=S.oqN||0;if(!n)return '';return '<div class="note"><span><b>'+n+' entr'+(n>1?'ies':'y')+' waiting to upload.</b> Saved on this phone. They upload when you are online.</span><button class="btn" data-act="oq-sync">Try now</button></div>'}
window.addEventListener('online',function(){setTimeout(function(){oqFlush()},800)});
Object.assign(BACT,{'oq-sync':function(){if(navigator.onLine===false||S.offline){toast('Still offline');return}oqFlush()}});
