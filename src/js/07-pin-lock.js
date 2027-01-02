/* ---------- PIN lock ---------- */
async function hashPin(pin,saltB64){var enc=new TextEncoder();var key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
  var bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(saltB64),iterations:150000,hash:'SHA-256'},key,256);return b64e(new Uint8Array(bits))}
var HASH_IT=300000;
async function hashV2(pin,saltB64){var enc=new TextEncoder();var key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
  var bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(saltB64),iterations:HASH_IT,hash:'SHA-256'},key,256);return 'v2:'+HASH_IT+':'+b64e(new Uint8Array(bits))}
async function verifyHash(pin,saltB64,stored){if(!stored)return false;
  if(String(stored).indexOf('v2:')===0){var pr=String(stored).split(':'),it=+pr[1]||HASH_IT;var enc=new TextEncoder();var key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
    var bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(saltB64),iterations:it,hash:'SHA-256'},key,256);return b64e(new Uint8Array(bits))===pr.slice(2).join(':')}
  return (await hashPin(pin,saltB64))===stored}
var lockBuf='',hiddenAt=0;
function lockNow(){if(!S.settings||!S.settings.pin_hash)return;S.gmAsk=false;lockBuf='';drawLock('');$('#lock').hidden=false}
var lockPrev=0;
/* v204: the PIN page is there at once, the records load while he types. aek-pin = this phone knows that there is a PIN (never the PIN itself).
   S.early = the page is up but the records (with the PIN's fingerprint) have not arrived. S.pinWait = OK was pressed and waits for them */
function pinFlag(){try{if(S.settings&&S.settings.pin_hash)localStorage.setItem('aek-pin','1');else localStorage.removeItem('aek-pin')}catch(e){}}
function earlyLock(){var p=false,t=false;try{p=localStorage.getItem('aek-pin')==='1'&&localStorage.getItem('fcc-recovering')!=='1';for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))t=true}catch(e){}
  if(!p||!t)return;S.early=true;S.pinWait=false;S.gmAsk=false;lockBuf='';drawLock('');$('#lock').hidden=false}
function earlyOff(){if(!S.early)return;S.early=S.pinWait=S.slow=false;lockBuf='';vdEnd();$('#lock').hidden=true}
/* the records are here: what he typed stays, and an OK that was waiting is checked now */
function lockStart(){if(!isLocked()){lockNow();return}var w=S.pinWait,sl=S.slow;S.early=S.pinWait=S.slow=false;if(w||sl)drawLock('');if(w)setTimeout(function(){pinKey('go')},0)}
/* Home is drawn behind the PIN page in a moment without typing, or when it opens */
var lastKey=0;
function quietDraw(){S.drawn=true;afterUnlock('draw',render);var q=function(){if(!isLocked()||!lateJobs.draw||S.encSnap)return;if(Date.now()-lastKey<700){setTimeout(q,150);return}delete lateJobs.draw;S.drawn=false;render()};setTimeout(q,250)}
/* v160: nothing heavy runs behind the PIN page, so every key answers at once. Refreshes, redraws and the phone copy wait here (each name once, the newest wins) and run right after it opens */
var lateJobs={};
function isLocked(){var l=$('#lock');return !!l&&!l.hidden&&!l.classList.contains('go')/* go = the right PIN was given, it is only fading */}
function afterUnlock(name,fn){if(isLocked())lateJobs[name]=fn;else fn()}
function openLock(door){lockBuf='';if(!(door&&vdGo())){vdEnd();$('#lock').hidden=true}var j=lateJobs;lateJobs={};
  requestAnimationFrame(function(){setTimeout(function(){['draw','checks','refresh','start','budget','snap'].forEach(function(k){if(j[k])try{afterUnlock(k,j[k])}catch(e){}})},0)})}
var LKW='<svg class="lk-wave tr" viewBox="0 0 220 200" aria-hidden="true"><defs><linearGradient id="lkv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="lkm" maskUnits="userSpaceOnUse" x="0" y="0" width="150" height="86"><rect width="150" height="86" fill="url(#lkv)"/></mask><linearGradient id="lkg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD875" stop-opacity="0"/><stop offset=".55" stop-color="#FFD875" stop-opacity=".95"/><stop offset="1" stop-color="#E8B84F" stop-opacity=".15"/></linearGradient></defs><path d="M20 0C70 20 90 90 140 110S200 120 220 118" fill="none" stroke="url(#lkg1)" stroke-width="1.6"/><path d="M40 0C90 25 105 80 150 100S205 100 220 98" fill="none" stroke="url(#lkg1)" stroke-width="1" opacity=".7"/><path d="M60 0C108 30 120 75 160 90S210 84 220 82" fill="none" stroke="url(#lkg1)" stroke-width="1" opacity=".45"/><path d="M0 8C60 30 90 110 150 130S205 150 220 152" fill="none" stroke="url(#lkg1)" stroke-width="1" opacity=".5"/></svg>';
var LKI={back:'<svg viewBox="0 0 28 22" width="28" height="22" fill="none" stroke="#F5F7FA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H9L2 11z"/><path d="M13 8l6 6M19 8l-6 6"/></svg>',
 out:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M14 8l4 4-4 4M18 12H9"/></svg>',
 lock:'<svg viewBox="0 0 150 86" width="150" height="86" aria-hidden="true"><defs><linearGradient id="lkg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD875"/><stop offset="1" stop-color="#B8862B"/></linearGradient><radialGradient id="lkg5" cx="75" cy="86" r="62" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#E8B84F" stop-opacity=".03"/><stop offset=".6" stop-color="#E8B84F" stop-opacity=".05"/><stop offset=".9" stop-color="#E8B84F" stop-opacity=".2"/><stop offset="1" stop-color="#FFD875" stop-opacity=".3"/></radialGradient><radialGradient id="lkg3" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#E8B84F" stop-opacity=".13"/><stop offset="1" stop-color="#E8B84F" stop-opacity="0"/></radialGradient><linearGradient id="lkg4" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E8B84F" stop-opacity="0"/><stop offset=".5" stop-color="#FFD875"/><stop offset="1" stop-color="#E8B84F" stop-opacity="0"/></linearGradient></defs><path d="M14 86A61 61 0 0 1 136 86Z" fill="url(#lkg5)" mask="url(#lkm)"/><path d="M14 86A61 61 0 0 1 136 86" fill="none" stroke="#E8B84F" stroke-opacity=".10" stroke-width="7"/><path d="M14 86A61 61 0 0 1 136 86" fill="none" stroke="#FFD875" stroke-opacity=".18" stroke-width="3.2"/><path d="M14 86A61 61 0 0 1 136 86" fill="none" stroke="url(#lkg4)" stroke-width="1.5"/><g transform="translate(7.5 20) scale(.9)"><path d="M63 40v-8a12 12 0 0 1 24 0v8" fill="none" stroke="url(#lkg2)" stroke-width="5" stroke-linecap="round"/><rect x="56" y="38" width="38" height="31" rx="5" fill="url(#lkg2)"/><circle cx="75" cy="51" r="4" fill="#3a2705"/><rect x="73" y="52" width="4" height="9" rx="2" fill="#3a2705"/></g></svg>'};
function drawLock(msg){$('#lock').classList.remove('go');if(S.gmAsk)vdEnd();else vdLoad();
  var isNew=lockBuf.length>lockPrev;lockPrev=lockBuf.length;var bad=/^Wrong/.test(msg||'');
  $('#lock').innerHTML=LKW+LKW.replace('lk-wave tr','lk-wave bl').replace(/lkg1/g,'lkg1b')+'<div class="lk-logo">'+LOGO(50)+'</div><div class="lk-lock">'+LKI.lock+'</div><h1>'+(S.gmAsk?'Guest mode':'Welcome back')+'</h1><p class="lk-sub" role="status">'+(S.pinWait?'Opening…':S.slow?'Slow connection. Your records are still loading.':'Enter your PIN to '+(S.gmAsk?'show your numbers':'access your finances'))+'</p><div class="dots'+(bad?' shake':'')+'">'+[0,1,2,3,4,5].map(function(i){return '<i class="'+(i<lockBuf.length?'on':'')+(isNew&&i===lockBuf.length-1?' pop':'')+'"></i>'}).join('')+'</div><div class="err" role="alert">'+esc(msg||'')+'</div>'+
  '<div class="pad">'+[1,2,3,4,5,6,7,8,9].map(function(n){return '<button data-pin="'+n+'" aria-label="'+n+'">'+n+'</button>'}).join('')+'<button data-pin="back" aria-label="Delete">'+LKI.back+'</button><button data-pin="0" aria-label="0">0</button><button data-pin="go" aria-label="Unlock" class="ok">OK</button></div>'+
  (S.gmAsk?'<button class="linkbtn so" data-act="gm-back"><span>Stay in Guest mode</span></button>':(S.slow?'<button class="linkbtn so" data-act="open-saved"><span>Open saved copy</span></button>':'')+'<button class="linkbtn so" data-act="pin-signout">'+LKI.out+'<span>Sign out instead</span></button>')}
/* v149: a key press only updates the six dots (the screen is not rebuilt) */
function pinDots(){var d=document.querySelector('#lock .dots');if(!d||$('#lock').hidden)return false;var isNew=lockBuf.length>lockPrev;lockPrev=lockBuf.length;d.classList.remove('shake');
  Array.prototype.forEach.call(d.children,function(el,i){el.className=(i<lockBuf.length?'on':'')+(isNew&&i===lockBuf.length-1?' pop':'')});var er=document.querySelector('#lock .err');if(er)er.textContent='';return true}
async function pinKey(k){if(!isLocked())return;lastKey=Date.now();
  if(S.pinWait){if(k==='back'){S.pinWait=false;drawLock('')}return}
  if(k==='back'){lockBuf=lockBuf.slice(0,-1);if(!pinDots())drawLock('');return}
  if(k==='go'){if(lockBuf.length<4){drawLock('Enter at least 4 digits.');return}
    if(S.early){S.pinWait=true;drawLock('');return}
    if(S.encSnap){var es=S.encSnap;try{var dr=await decSnap(es,lockBuf);if(S.encSnap!==es){pinKey('go');return}/* the records came meanwhile */S.savedAt=Date.now();S.offKey=dr.key;S.offSalt=dr.salt;applySnap(dr.sn);S.encSnap=null;S.ready=true;S.err=null;S.failedPins=0;lateJobs={};openLock(true);render();return}
      catch(e){if(S.encSnap!==es){pinKey('go');return}S.failedPins++;lockBuf='';if(S.failedPins>=5){S.failedPins=0;S.encSnap=null;await signOut();return}drawLock('Wrong PIN. '+(5-S.failedPins)+' tries left.');return}}
    var okp=await verifyHash(lockBuf,S.settings.pin_salt,S.settings.pin_hash);
    if(okp){var pin=lockBuf,ask=S.gmAsk;S.failedPins=0;S.gmAsk=false;openLock(!ask);if(ask)gmSet(false);/* v149: open at once; the offline copy's key is made in the background */
      (async function(){if(String(S.settings.pin_hash).indexOf('v2:')!==0){try{var ns=b64e(crypto.getRandomValues(new Uint8Array(16)));var nh=await hashV2(pin,ns);await saveSettings({pin_salt:ns,pin_hash:nh})}catch(e){}}
        try{await offKeyFor(pin)}catch(e){}saveSnap(true)})();return}
    S.failedPins++;lockBuf='';if(S.failedPins>=5){S.failedPins=0;await signOut();return}drawLock('Wrong PIN. '+(5-S.failedPins)+' tries left.');return}
  if(lockBuf.length<6){lockBuf+=k;if(!pinDots())drawLock('')}}
document.addEventListener('visibilitychange',function(){if(document.hidden){hiddenAt=Date.now();if(S.pinWait){S.pinWait=false;lockBuf='';drawLock('')}/* never opens by itself while he is away */}else{var away=hiddenAt?Date.now()-hiddenAt:0;if(hiddenAt&&away>lockMs()&&S.ready)lockNow();if(S.ready){afterUnlock('checks',function(){checkUpdate(false);processRecurring()});if(away>30000)afterUnlock('refresh',softRefresh)}}});
var refreshing=false;
async function softRefresh(){if(refreshing||!S.ready||S.offline||S.form||!$('#scrim').hidden)return;refreshing=true;
  try{var y=window.scrollY;await loadAll();try{await capLoad()}catch(e){}if($('#scrim').hidden&&!S.form){render();window.scrollTo(0,y)}}catch(e){}refreshing=false}

