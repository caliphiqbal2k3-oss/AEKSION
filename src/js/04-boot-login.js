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
  try{var t0=Date.now();await loadAll();clearTimeout(slowT);S.loadMs=Date.now()-t0;S.offline=false;S.ready=true;S.err=null;saveSnap();setTimeout(function(){var kk=function(){return (S.cap||[]).length+':'+!!S.capOk},k0=kk();capLoad().then(function(){if(kk()!==k0&&$('#scrim').hidden&&!S.form)render()});oqFlush()},700);setTimeout(processRecurring,600);setTimeout(function(){try{bkPull()}catch(e){}},900)}catch(e){clearTimeout(slowT);if(await offlineStart(e))return;S.err=friendly(e);$('#app').innerHTML='<div class="center"><h1>Cannot load</h1><p class="muted">'+esc(S.err)+'</p><p class="sm muted">Details: '+esc((e&&(e.message||e.code))||'unknown')+'</p><button class="btn primary" data-act="retry">Try again</button><button class="btn" data-act="signout">Sign out</button></div>';return}
  if(S.settings&&S.settings.pin_hash){lockNow()}
  render();checkUpdate(false);offerPin();registerSW();try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}}
function showLogin(msg){
  $('#tabbar').hidden=true;document.body.classList.remove('side');
  $('#app').innerHTML='<form class="center" id="loginform" autocomplete="on">'+LOGO(72)+'<h1>Finance Control Centre</h1><p class="muted">Private to you. Sign in to continue.</p>'+
    '<div class="field"><label for="em">Email</label><input type="email" id="em" name="email" autocomplete="username" inputmode="email" required></div>'+
    '<div class="field"><label for="pw">Password</label><input type="password" id="pw" name="password" autocomplete="current-password" required></div>'+
    '<div class="err" id="lerr" role="alert">'+esc(msg||'')+'</div><button class="btn primary" type="submit" id="lbtn">Sign in</button><button class="linkbtn" type="button" id="fpw">Forgot password?</button></form>';
  $('#fpw').addEventListener('click',function(){showForgot($('#em').value.trim())});
  $('#loginform').addEventListener('submit',async function(e){e.preventDefault();var b=$('#lbtn');b.disabled=true;b.textContent='Signing in…';
    try{var r=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});
      if(r.error){$('#lerr').textContent='That email or password is not right.';b.disabled=false;b.textContent='Sign in';return}
      S.session=r.data.session;await startApp()}
    catch(x){$('#lerr').textContent=friendly(x);b.disabled=false;b.textContent='Sign in'}})}
async function signOut(){try{await idbDel('snap')}catch(e){}S.offline=false;try{await sb.auth.signOut()}catch(e){}S.session=null;S.settings=null;S.accounts=[];S.cats=[];S.tx=[];S.invs=[];S.assets=[];S.debts=[];S.snaps=[];S.funds=[];S.fmoves=[];S.budgets=[];S.splits=[];S.loans=[];S.lpay=[];S.lex=[];S.lrc=[];S.recs=[];S.updateReady=null;S.ready=false;closeSheet();$('#lock').hidden=true;showLogin()}


