/* ---------- updates ---------- */
var lastCheck=0;
function baseUrl(){return location.origin+location.pathname}
async function checkUpdate(manual){
  if(!/^https?:$/.test(location.protocol)){if(manual)toast('Updates work from the website, not a local file');return}
  if(!manual&&Date.now()-lastCheck<60000)return;lastCheck=Date.now();
  try{var r=await fetch(baseUrl()+'?c='+Date.now(),{cache:'no-store'});var t=await r.text();var m=t.match(/APP_VERSION\s*=\s*'([^']+)'/);
    if(m&&m[1]!==APP_VERSION){S.updateReady=m[1];render()}else if(manual)toast('You have the latest version')}
  catch(e){if(manual)toast('Could not check. Check your internet.')}}
async function applyUpdate(){var b=document.querySelector('[data-act="apply-update"]');if(b){b.disabled=true;b.textContent='Updating…'}
  /* the phone opens from its own copy, so the new version must really be here before the page is opened again */
  try{var r=await fetch(baseUrl(),{cache:'reload'});if(!r.ok)throw 0;await r.text()}catch(e){if(b){b.disabled=false;b.textContent='Update'}toast('The new version could not be downloaded. Check your internet and try again.');return}location.reload()}
var WACT={
  wtab:function(t){closeSheet();S.view='wealth';S.wtab=t.dataset.v;window.scrollTo(0,0);render()},
  'inv-add':function(){openInvForm(null)},'inv-edit':function(t){openInvForm(t.dataset.id)},inv:function(t){openInv(t.dataset.id)},
  'inv-mode':function(t){S.imode=t.dataset.v;document.querySelectorAll('[data-act="inv-mode"]').forEach(function(b){b.setAttribute('aria-pressed',String(b===t))});$('#pay-wrap').hidden=S.imode!=='buy';
    $('#mode-help').textContent=S.imode==='buy'?'The cost will be taken out of the account you choose. It is not counted as spending.':'It will not change any account balance. Use this for things you bought before using the app.'},
  'inv-save':function(){saveInv()},'inv-price':function(t){openPrice(t.dataset.id)},'price-save':function(){savePrice()},
  'prices-all':function(){openPricesAll()},'prices-save':function(){savePricesAll()},'pr-m':function(b){prMode(b.dataset.v)},'pr-c':function(b){pxTo(b.dataset.v)},
  'inv-div':function(t){openDividend(t.dataset.id)},'div-save':function(){saveDividend()},
  'inv-sell':function(t){openSell(t.dataset.id)},'sell-save':function(){saveSell()},
  'inv-del':function(t){if(!t.classList.contains('armed')){t.classList.add('armed');t.textContent='Tap again to delete';return}deleteInv(t.dataset.id)},
  simple:function(t){openSimple(t.dataset.k,t.dataset.id||null)},'simple-save':function(){saveSimple()},
  'simple-del':function(t){if(!t.classList.contains('armed')){t.classList.add('armed');t.textContent='Tap again to delete';return}deleteSimple()},
  'apply-update':function(){applyUpdate()},'check-update':function(){checkUpdate(true)},
  'pin-later':function(){try{localStorage.setItem('fcc-pin-asked','1')}catch(e){}closeSheet()},
  lockdelay:function(t){try{localStorage.setItem('fcc-lock',t.dataset.v)}catch(e){}render()}
};
function offerPin(){
  var asked=false;try{asked=!!localStorage.getItem('fcc-pin-asked')}catch(e){}
  if(asked||!S.settings||S.settings.pin_hash)return;
  showSheet('<h2>Set a PIN?</h2><p class="muted">With a PIN, next time you open the app you only enter 4 to 6 digits. You will not need your email and password again on this phone.</p><div class="actions"><button class="btn" data-act="pin-later">Not now</button><button class="btn primary" data-act="pin-set">Set PIN</button></div>')}
function lockSeg(){var v='1';try{v=localStorage.getItem('fcc-lock')||'1'}catch(e){}return '<div class="field"><label>Lock the app</label><div class="seg" role="group" aria-label="Lock after">'+[['now','Each time I leave'],['1','After 1 min'],['5','After 5 min']].map(function(o){return '<button data-act="lockdelay" data-v="'+o[0]+'" aria-pressed="'+(v===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
function lockMs(){var v='1';try{v=localStorage.getItem('fcc-lock')||'1'}catch(e){}return v==='now'?3000:v==='5'?300000:60000}

