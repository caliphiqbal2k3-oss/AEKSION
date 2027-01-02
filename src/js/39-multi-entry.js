/* v81: add several expenses at once from the + form. Each extra entry has its own amount, category and description; account, date and tag are shared. */
function mxOn(f){return !!f&&!f.id&&f.kind==='expense'&&!f.adjustment&&!f.capId&&!trpWrite(f)}
function mxCatOpts(sel){var freq=catFreq(),tops=S.cats.filter(function(c){return !c.parent_id&&c.kind==='expense'&&!c.archived}).sort(function(x,y){return (freq[y.id]||0)-(freq[x.id]||0)||x.sort-y.sort}),o='';
  tops.forEach(function(t){o+='<option value="'+esc(t.id)+'"'+(sel===t.id?' selected':'')+'>'+esc(t.name)+'</option>';S.cats.filter(function(c){return c.parent_id===t.id&&!c.archived}).sort(function(x,y){return x.sort-y.sort}).forEach(function(c){o+='<option value="'+esc(c.id)+'"'+(sel===c.id?' selected':'')+'>'+esc(t.name+' › '+c.name)+'</option>'})});return o}
function mxHtml(f){var x=f.extra||[],h='';
  if(x.length)h+='<p class="sm muted" style="margin:4px 0 0">The account, date and tag above are used for every entry.</p>';
  x.forEach(function(r,i){h+='<div class="card" style="box-shadow:none;padding:12px"><h2 style="margin-top:0">Entry '+(i+2)+'</h2><div class="field"><label for="f-xa'+i+'">Amount</label><input type="text" id="f-xa'+i+'" inputmode="decimal" placeholder="0" value="'+esc(r.amount)+'" autocomplete="off"></div>'+
    '<div class="field"><label for="f-xc'+i+'">Category</label>'+catBox('<select id="f-xc'+i+'"><option value="">Choose</option>'+mxCatOpts(r.cat)+'</select>')+'</div>'+
    '<div class="field"><label for="f-xd'+i+'">What was it</label><input type="text" id="f-xd'+i+'" maxlength="120" value="'+esc(r.desc)+'" autocomplete="off"></div>'+
    '<div class="actions" style="margin-top:10px"><button class="btn" data-act="mx-del" data-i="'+i+'">Remove this entry</button></div></div>'});
  h+='<div class="actions"><button class="btn" data-act="mx-add">Add another entry</button>'+(x.length?'':'<button class="btn" data-act="cs-typed">Split with someone</button>')+'</div>';
  if(x.length)h+='<p class="sm" id="f-total" aria-live="polite" style="font-weight:600">'+esc(mxTotalText(f))+'</p>';
  return h}
function mxTotalText(f){var a=acc(f.account_id),cur=a?a.currency:base(),t=num(f.amount)||0,n=num(f.amount)>0?1:0;(f.extra||[]).forEach(function(r){var v=num(r.amount);if(v>0){t+=v;n++}});return 'Total: '+money(r2(t),cur)+' ('+n+' entr'+(n===1?'y':'ies')+')'}
function mxTotalShow(){var el=document.getElementById('f-total');if(!el||!S.form)return;readForm();el.textContent=mxTotalText(S.form)}
function mxRows(f,row,err){var rows=[row],tot=row.amount;
  for(var i=0;i<f.extra.length;i++){var r=f.extra[i],am=num(r.amount),d=String(r.desc||'').trim();
    if(!(am>0)&&!r.cat&&!d)continue;
    if(!(am>0)){err.textContent='Enter the amount for entry '+(i+2)+'.';return null}
    if(am>10000000){err.textContent='Entry '+(i+2)+' looks too big. Check for an extra zero.';return null}
    if(!r.cat){err.textContent='Choose a category for entry '+(i+2)+'.';return null}
    var tp=top(r.cat);if(tp&&tp.name==='Other'&&!d){err.textContent='Write what entry '+(i+2)+' was for, so Other never hides anything.';return null}
    var o=Object.assign({},row,{amount:r2(am),category_id:r.cat,description:d.slice(0,120),notes:''});if(inBase(row))cntApply(f,o,null,rows.slice());rows.push(o);tot=r2(tot+o.amount)}
  if(rows.length>1&&amanaHeld()>0&&!f.amnOk2){var aft=r2(totalBase(balances()).sum-r2(isSepCur(accCur(row.account_id))?0:tot*row.rate));if(aft<amanaHeld()){f.amnOk2=true;err.textContent='These entries would use money you hold for others ('+money(amanaHeld(),base(),0)+'). Tap Save again only if you really want to.';return null}}
  return rows}
async function mxSave(f,rows,btn,err){btn.disabled=true;btn.textContent='Saving…';var keep=Object.assign({},f),tch=trpChoice(f),n=rows.length,a=acc(rows[0].account_id);
  try{if(S.offline||navigator.onLine===false)throw new Error('You are offline');
    var saved=await insertRows('transactions',rows);S.tx=S.tx.concat(saved);var tok=await trpApply(tch,saved);
    if(a&&!isSepCur(a.currency)&&a.currency!==base()&&!rateFor(a.currency)){var o={};o[a.currency]=rows[0].rate;await saveSettings({rates:Object.assign({},S.settings.rates,o)})}
    S.form=null;closeSheet();render();toast(f.kind==='transfer'?'Transfer and fee saved':'Saved '+n+' entries');if(!tok)trpFail();if(keep.capId)capMark(keep.capId,'accepted').then(function(){if($('#scrim').hidden)render()})}
  catch(e){if(!keep.capId&&(isNetErr(e)||/^You are offline/.test((e&&e.message)||''))){try{for(var i=0;i<rows.length;i++)await oqAdd(tch?Object.assign({_trp:tch},rows[i]):rows[i]);S.form=null;closeSheet();await oqApply(true);toast('Saved '+n+' entries on this phone. They upload when you are online.');return}catch(e3){}}
    S.form=keep;showSheet(txHtml());var er=$('#f-err');if(er)er.textContent=friendly(e)+(f.kind==='transfer'?' Nothing was saved.':' None of the entries were saved.')}}
document.addEventListener('input',function(e){var id=e.target&&e.target.id||'';if(id==='f-amount'||/^f-xa\d+$/.test(id))mxTotalShow()});
Object.assign(BACT,{'mx-add':function(){readForm();var f=S.form;f.extra=f.extra||[];if(f.extra.length>=15){toast('That is the most at once. Save these first.');return}f.extra.push({amount:'',cat:'',desc:''});redrawForm();var e=document.getElementById('f-xa'+(f.extra.length-1));if(e){e.focus();try{e.scrollIntoView({block:'center'})}catch(x){}}},
  'mx-del':function(t){readForm();var f=S.form,i=+t.dataset.i;if(f.extra&&i>=0)f.extra.splice(i,1);redrawForm()}});
