/* ---------- events ---------- */
function go(v){S.view=v;window.scrollTo(0,0);render()}
var ACT={
  retry:function(){startApp()},onboard:function(){doOnboard()},
  add:function(){if(!activeAccounts().length){toast('Add an account first');return}openTx(null)},
  edit:function(t){openTx(t.dataset.id)},dup:function(){openTx(S.form.id,true)},close:function(){closeSheet()},
  mprev:function(){S.month=shiftMonth(S.month,-1);render()},mnext:function(){if(S.month<today().slice(0,7)){S.month=shiftMonth(S.month,1);render()}},
  kind:function(t){S.kind=t.dataset.v;render()},
  'form-kind':function(t){readForm();S.form.kind=t.dataset.v;S.form.category_id='';S.form.refund=false;redrawForm()},
  'form-refund':function(t){readForm();S.form.refund=t.dataset.v==='true';S.form.category_id='';redrawForm()},
  'pick-cat':function(t){readForm();S.form.category_id=S.form.category_id===t.dataset.id?'':t.dataset.id;redrawForm()},
  quick:function(t){var o=S.tx.find(function(x){return x.id===t.dataset.id});if(!o)return;readForm();var f=S.form;f.kind=o.kind;f.amount=String(o.amount);f.account_id=o.account_id;f.category_id=o.category_id||'';f.desc=o.description||'';f.refund=!!o.is_refund;var a=acc(o.account_id);f.rate=a&&a.currency!==base()?String(rateFor(a.currency)||o.rate):'1';redrawForm()},
  'save-tx':function(){saveTx()},
  'del-tx':function(t){if(!t.classList.contains('armed')){t.classList.add('armed');t.textContent='Tap again to delete';return}softDelete(S.form.id)},
  'add-account':function(){openAccount(null)},acc:function(t){openAccount(t.dataset.id)},'save-acc':function(){saveAccount()},
  archive:async function(t){var a=acc(t.dataset.id);try{var u=await updateRow('accounts',a.id,{archived:!a.archived});S.accounts=S.accounts.map(function(x){return x.id===a.id?u:x});closeSheet();render()}catch(e){toast(friendly(e))}},
  reconcile:function(t){openReconcile(t.dataset.id)},'rec-save':function(t){saveRec(t.dataset.id)},
  textsize:function(t){try{localStorage.setItem('fcc-text',t.dataset.v)}catch(e){}applyText();render()},
  theme:function(t){try{localStorage.setItem('fcc-theme',t.dataset.v)}catch(e){}applyTheme();render()},
  'pin-set':function(){openPin()},'sw-open':function(){openSecret()},'sw-save':function(){saveSecret()},'pin-save':function(){savePin()},
  'pin-off':async function(){try{await saveSettings({pin_salt:null,pin_hash:null});S.offKey=null;saveSnap(true);render();toast('PIN removed')}catch(e){toast(friendly(e))}},
  'pin-signout':function(){signOut()},signout:function(){signOut()},
  cats:function(){openCats()},'cat-add':function(){catAdd()},
  'cat-ess':function(t){var c=C(t.dataset.id);catPatch(c.id,{essential:!c.essential})},'cat-arch':function(t){var c=C(t.dataset.id);catPatch(c.id,{archived:!c.archived})},
  deleted:function(){openDeleted()},'cat-edit':function(t){openCatEdit(t.dataset.id)},'ce-save':function(t){ceSave(t.dataset.id)},'ce-ess':function(t){var c=C(t.dataset.id);cePatch(c.id,{essential:!c.essential})},'ce-arch':function(t){var c=C(t.dataset.id);cePatch(c.id,{archived:!c.archived})},'ce-addsub':function(t){ceAddSub(t.dataset.id)},'cat-del':function(t){openCatDel(t.dataset.id)},'cat-del-go':function(t){delCat(t.dataset.id)},'fund-del':function(t){delFund(t.dataset.id,t)},
  restore:async function(t){try{var u=await updateRow('transactions',t.dataset.id,{deleted_at:null});S.tx=S.tx.map(function(x){return x.id===u.id?u:x});openDeleted();render()}catch(e){toast(friendly(e))}},
  purge:async function(t){if(!t.dataset.armed){t.dataset.armed='1';t.textContent='Tap again';return}try{await deleteRow('transactions',t.dataset.id);S.tx=S.tx.filter(function(x){return x.id!==t.dataset.id});openDeleted()}catch(e){toast(friendly(e))}},
  'export-json':exportJson,'export-csv':exportCsv
};
