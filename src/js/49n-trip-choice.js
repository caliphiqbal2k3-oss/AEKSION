/* v189: while a trip is running, every form that adds spending shows two buttons: the trip, or General.
   x = the open form: x.trp = the chosen trip's id, '' = General, undefined = not touched yet (then the trip is chosen by itself).
   Paid in the trip's own currency without an account ("written down") = x.trW; it only goes on the trip (its "r" list). */
function trpRunning(){return trList().filter(function(t){return !trSoon(t)&&!trDone(t)}).sort(function(a,b){return a.s<b.s?1:-1})}
function trpHas(t,id){var e=S.tx.find(function(y){return y.id===id});return !!e&&trParts(t).in.some(function(y){return y.id===id})}
function trpDays(t,d){return d>=t.s&&(!t.e||d<=t.e)}
/* the running trips this form can go to. An old entry only shows them when it is from those days, or already on the trip */
function trpList(x){if(!x||x.adjustment||x.budgetOnly||!(x.pfm||x.capSplit||x.spends||x.kind==='expense'||(x.kind==='income'&&x.refund)))return [];
  var cx=x.capId||x.spends?capGet(x.capId||x.id):null,cd=cx?capDate(cx):'',l=cx?trList().filter(function(t){return !trSoon(t)&&(!trDone(t)||trpDays(t,cd))}).sort(function(a,b){return a.s<b.s?1:-1}):trpRunning();/* a payment accepted after the trip ended can still go to it */
  return x.id&&!x.spends?l.filter(function(t){return trpHas(t,x.id)||trpDays(t,(S.tx.find(function(e){return e.id===x.id})||{}).date||'')}):l}
function trpPick(x){var l=trpList(x);if(!l.length)return null;if(x.trp!==undefined)return l.find(function(t){return t.i===x.trp})||null;
  if(x.id&&!x.spends)return l.find(function(t){return trpHas(t,x.id)})||null;
  var c=x.capId||x.spends?capGet(x.capId||x.id):null,d=c?capDate(c):today(),k=c?capCurOf(c):typeof alCur==='function'?alCur():base();l=l.filter(function(t){return trpDays(t,d)});return l.find(function(t){return t.c===k})||l[0]||null}
/* can it be only written down? Only in a currency you have no account in */
function trpCanWrite(x){var t=trpPick(x);return t&&!x.id&&x.kind==='expense'&&!(x.extra&&x.extra.length)&&!activeAccounts().some(function(a){return a.currency===t.c})&&(!x.capId||capCurOf(capGet(x.capId))===t.c)?t:null}
function trpWrite(x){var t=trpCanWrite(x);return t&&x.trW!==false?t:null}
function trpSeg(x){var l=trpList(x);if(!l.length)return '';var p=trpPick(x);
  return '<div id="f-trp"><div class="lbl" style="margin-bottom:6px">Goes to</div><div class="seg trp" role="group" aria-label="Goes to">'+l.map(function(t){return [t.i,(l.length>1?'':'Trip to ')+t.n,1]}).concat([['','General']]).map(function(k){return '<button type="button" data-act="trp-set" data-v="'+esc(k[0])+'" aria-pressed="'+((p?p.i:'')===k[0])+'">'+(k[2]&&l.length<2?gvSvg('plane',17):'')+'<span>'+esc(k[1])+'</span></button>'}).join('')+'</div></div>'}
function trpNote(x){var t=trpWrite(x);return t?'<p class="sm muted">Only written down on your trip to '+esc(t.n)+'. No account, budget or allowance changes.</p>':trpLost(x)}
/* typed on the cash card in a currency with no trip and no account */
function trpLost(x){var c=x.capId&&capGet(x.capId),k=c?capCashCur(c):'',a=acc(x.account_id);return k&&(!a||a.currency!==k)&&!activeAccounts().some(function(y){return y.currency===k})?'<p class="sm muted">You typed '+esc(money(+c.amount,k))+' on the cash card. If you pay it from an account, change the amount to what it was in that currency.</p>':''}
/* a cash card payment that will only be written down on a trip */
function trpCap(c){return capCashCur(c)&&!capMatch(c)?trpWrite({kind:'expense',capId:c.id}):null}
function trpNow(){var f=S.form;return f?f.capSplit||f:null}
/* after saving: put these entries on the chosen trip, or keep them out of every running one. ch = {t:trip id or '',l:[trips that were on the form]} */
function trpChoice(x){var l=trpList(x);if(!l.length)return null;var p=trpPick(x);return {t:p?p.i:'',l:l.map(function(t){return t.i})}}
async function trpApply(ch,rows){if(!ch||!rows.length)return true;var was=JSON.stringify(trList()),l=JSON.parse(was);
  l.forEach(function(t){if(ch.l.indexOf(t.i)<0)return;var a=t.a||[],x=t.x||[];rows.forEach(function(e){a=a.filter(function(i){return i!==e.id});x=x.filter(function(i){return i!==e.id});var on=trpDays(t,e.date);
      if(t.i===ch.t){if(!on||cntCur(e)!==t.c)a.push(e.id)}else if(on)x.push(e.id)});if(a.length||t.a)t.a=a;if(x.length||t.x)t.x=x});
  if(JSON.stringify(l)===was)return true;
  try{await trSave(l);return true}catch(e){return false}}
function trpFail(){setTimeout(function(){toast('The entry is saved, but not its trip choice. Open the trip, then What counts.')},900)}
/* only written down. No internet: it waits on this phone like any other entry */
async function trpAddRec(id,r){try{if(S.offline||navigator.onLine===false)throw new Error('You are offline');var t=trGet(id);if(!t)throw new Error('This trip was deleted.');
    if(!(t.r||[]).some(function(y){return y.i===r.i}))await trPut(Object.assign({},t,{r:(t.r||[]).concat(r)}));return 'ok'}
  catch(e){if(isNetErr(e)||/^You are offline/.test((e&&e.message)||'')){await oqAdd({_rec:{t:id,r:r}});await oqApply();return 'wait'}throw e}}
function trpRec(d,n,a){return {i:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),d:d,n:n||'Expense',a:r2(a)}}
async function trpSave(f,t,btn,err){var a=num(f.amount);if(!(a>0&&a<1e12)){err.textContent='Enter an amount greater than zero.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(f.date||'')){err.textContent='Choose a date.';return}
  btn.disabled=true;btn.textContent='Saving…';
  try{var w=await trpAddRec(t.i,trpRec(f.date,String(f.desc||'').replace(/\s+/g,' ').trim().slice(0,60),a));if(f.capId)await capMark(f.capId,'accepted');if(S.form===f)closeSheet();render();toast(w==='wait'?'Written down on this phone. It uploads when you are online.':'Written down on your trip to '+t.n)}
  catch(e){btn.disabled=false;btn.textContent='Save';err.textContent=friendly(e)+' Nothing was saved.'}}
/* Home, on the last day of a trip */
function trpBanner(){var t=trpRunning().find(function(y){return y.e===today()});if(!t)return '';
  return '<div class="note info"><span><b>Is your trip to '+esc(t.n)+' finished?</b> Today is its last day. From tomorrow, new expenses do not go to it.</span><div class="actions"><button class="btn" style="white-space:nowrap" data-act="tr-edit" data-id="'+esc(t.i)+'">Not yet</button><button class="btn" style="white-space:nowrap" data-act="tr-end" data-id="'+esc(t.i)+'">Finish trip</button></div></div>'}
Object.assign(BACT,{'trp-set':function(b){var x=trpNow();if(!x)return;var f=S.form;
  if(f.capSplit)capSplitRead();else if(!f.pfm)readForm();x.trp=b.dataset.v;
  if(f.pfm||f.capSplit)b.parentNode.querySelectorAll('button').forEach(function(q){q.setAttribute('aria-pressed',String(q===b))});else redrawForm()}});
