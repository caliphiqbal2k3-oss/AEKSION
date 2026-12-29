/* ---------- boot, login ---------- */
async function boot(){
  applyTheme();applyText();
  if(!window.supabase){$('#app').innerHTML='<div class="center"><h1>Cannot start</h1><p class="muted">A required file did not load. Check your internet connection and reload.</p></div>';return}
  var recLink=/(^|[#&?])type=recovery/.test(location.hash+location.search),recBad=/error_code=|error=access_denied/.test(location.hash+location.search);
  if(recLink){try{localStorage.setItem('fcc-recovering','1')}catch(e){}}
  sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);guardWrites();
  try{var r=await Promise.race([sb.auth.getSession(),new Promise(function(res){setTimeout(function(){res({timedOut:true})},5000)})]);S.session=r&&r.data&&r.data.session||null}catch(e){S.session=null}
  var recOn=false;try{recOn=localStorage.getItem('fcc-recovering')==='1'}catch(e){}
  if(recOn){if(S.session){showRecovery();return}try{localStorage.removeItem('fcc-recovering')}catch(e){}if(recLink||recBad){try{history.replaceState(null,'',location.pathname)}catch(e){}showLogin('That reset link did not work or has expired. Ask for a new one.');return}}
  if(!S.session){if(await offlineBoot())return;showLogin();return}
  await startApp()}
async function startApp(){
  $('#app').innerHTML='<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  var slowT=setTimeout(function(){if(!S.ready&&!S.offline&&$('#app')&&$('#app').querySelector('.skel')){$('#app').insertAdjacentHTML('afterbegin','<div class="note" id="slownote"><span><b>Slow connection.</b> Your records are taking a long time to load.</span><button class="btn" data-act="open-saved">Open saved copy</button></div>')}},8000);
  try{var t0=Date.now();await loadAll();clearTimeout(slowT);S.loadMs=Date.now()-t0;S.offline=false;S.ready=true;S.err=null;saveSnap();setTimeout(function(){afterUnlock('start',function(){var kk=function(){return (S.cap||[]).length+':'+!!S.capOk+':'+!!S.matchOk+':'+!!S.histOk+':'+!!capQuiet()},k0=kk();capLoad().then(function(){if(kk()!==k0&&$('#scrim').hidden&&!S.form)render()});oqFlush()})},700);setTimeout(function(){afterUnlock('checks',processRecurring)},600);setTimeout(function(){try{bkPull()}catch(e){}},900)}catch(e){clearTimeout(slowT);if(await offlineStart(e))return;S.err=friendly(e);$('#app').innerHTML='<div class="center"><h1>Cannot load</h1><p class="muted">'+esc(S.err)+'</p><p class="sm muted">Details: '+esc((e&&(e.message||e.code))||'unknown')+'</p><button class="btn primary" data-act="retry">Try again</button><button class="btn" data-act="signout">Sign out</button></div>';return}
  S.drawn=false;/* the first drawing is done before the PIN page is shown */
  if(S.settings&&S.settings.pin_hash){lockNow()}
  render();checkUpdate(false);offerPin();registerSW();try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}}
var LGART='<div class="lg-art" aria-hidden="true"><svg class="tr" viewBox="0 0 220 190"><defs><linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A5A12"/><stop offset=".35" stop-color="#F8DC86"/><stop offset=".7" stop-color="#D49A28"/><stop offset="1" stop-color="#FFE9A8"/></linearGradient><filter id="lgG"><feGaussianBlur stdDeviation="3"/></filter></defs><path d="M60 0H78C128 52 176 84 220 88V100C160 98 104 60 60 0Z" fill="url(#lgA)"/><path d="M60 0H78C128 52 176 84 220 88V100C160 98 104 60 60 0Z" fill="#FFD36A" opacity=".35" filter="url(#lgG)"/><path d="M220 126C186 122 150 100 122 58" fill="none" stroke="url(#lgA)" stroke-width="3.2" stroke-linecap="round"/><path d="M220 140C176 134 136 108 108 64" fill="none" stroke="#F3CE70" stroke-opacity=".5" stroke-width="1.2"/></svg><svg class="bl" viewBox="0 0 390 170"><defs><linearGradient id="lgB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".4" stop-color="#D49A28"/><stop offset="1" stop-color="#8A5A12"/></linearGradient><filter id="lgH"><feGaussianBlur stdDeviation="3"/></filter></defs><path class="navy" d="M0 36C80 92 168 122 268 128C326 132 366 148 390 170H0Z" fill="#071A35"/><path d="M0 22C78 78 160 110 268 116C330 120 368 140 390 164V172C360 150 330 134 266 130C160 124 76 92 0 36Z" fill="url(#lgB)"/><path d="M0 22C78 78 160 110 268 116C330 120 368 140 390 164V172C360 150 330 134 266 130C160 124 76 92 0 36Z" fill="#FFD36A" opacity=".3" filter="url(#lgH)"/><path d="M0 120C90 126 210 146 330 170" fill="none" stroke="url(#lgB)" stroke-width="2.6" stroke-linecap="round"/><path d="M0 134C100 138 220 156 300 170" fill="none" stroke="#F3CE70" stroke-opacity=".5" stroke-width="1.1"/></svg></div>';
function showLogin(msg){
  $('#tabbar').hidden=true;document.body.classList.remove('side');
  $('#app').innerHTML='<form class="center lgn" id="loginform" autocomplete="on">'+LGART+''+LOGO(118)+'<div class="lg-word">AEKSION</div><div class="lg-tag">THE ART OF MANAGING WEALTH</div><h1>Finance Control Centre</h1><p class="muted">Private to you. Sign in to continue.</p>'+
    '<div class="field"><label for="em">Email</label><div class="lg-in">'+ic('mail',20)+'<input type="email" id="em" name="email" autocomplete="username" inputmode="email" placeholder="Enter your email" required></div></div>'+
    '<div class="field"><label for="pw">Password</label><div class="lg-in">'+ic('lockic',20)+'<input type="password" id="pw" name="password" autocomplete="current-password" placeholder="Enter your password" required><button type="button" class="lg-eye" id="pweye" aria-label="Show password">'+ic('eye',20)+'</button></div></div>'+
    '<div class="err" id="lerr" role="alert">'+esc(msg||'')+'</div><button class="btn primary lg-go" type="submit" id="lbtn">Sign In</button><button class="linkbtn" type="button" id="fpw">Forgot password?</button></form>';
  $('#pweye').addEventListener('click',function(){var f=$('#pw'),sh=f.type==='password';f.type=sh?'text':'password';this.setAttribute('aria-label',sh?'Hide password':'Show password')});
  $('#fpw').addEventListener('click',function(){showForgot($('#em').value.trim())});
  $('#loginform').addEventListener('submit',async function(e){e.preventDefault();var b=$('#lbtn');b.disabled=true;b.textContent='Signing in…';
    try{var r=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});
      if(r.error){$('#lerr').textContent='That email or password is not right.';b.disabled=false;b.textContent='Sign In';return}
      S.session=r.data.session;await startApp()}
    catch(x){$('#lerr').textContent=friendly(x);b.disabled=false;b.textContent='Sign In'}})}
async function signOut(){lateJobs={};S.accDraft=null;S.cards=[];S.cardsOk=false;try{await idbDel('snap')}catch(e){}S.offline=false;try{await sb.auth.signOut()}catch(e){}S.session=null;S.settings=null;S.accounts=[];S.cats=[];S.tx=[];S.invs=[];S.assets=[];S.debts=[];S.snaps=[];S.funds=[];S.fmoves=[];S.budgets=[];S.splits=[];S.loans=[];S.lpay=[];S.lex=[];S.lrc=[];S.recs=[];S.updateReady=null;S.ready=false;closeSheet();$('#lock').hidden=true;showLogin()}


