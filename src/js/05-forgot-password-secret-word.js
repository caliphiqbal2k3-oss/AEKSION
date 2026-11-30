/* ---------- forgot password + secret word ---------- */
var recMeta=function(){return (S.session&&S.session.user&&S.session.user.user_metadata)||{}};
var recWord=function(w){return String(w||'').trim().toLowerCase()};
function showForgot(email,msg,ok){
  $('#tabbar').hidden=true;
  $('#app').innerHTML='<form class="center" id="fpform">'+LOGO(72)+'<h1>Reset password</h1><p class="muted">Enter your email. If it matches your account, we send a reset link. You will also need your secret word.</p>'+
   '<div class="field"><label for="fp-em">Email</label><input type="email" id="fp-em" autocomplete="username" inputmode="email" required value="'+esc(email||'')+'"></div>'+
   '<div class="err" id="fp-err" role="alert"'+(ok?' style="color:var(--accent)"':'')+'>'+esc(msg||'')+'</div><button class="btn primary" type="submit" id="fp-btn">Send reset link</button><button class="linkbtn" type="button" id="fp-back">Back to sign in</button></form>';
  $('#fp-back').addEventListener('click',function(){showLogin()});
  $('#fpform').addEventListener('submit',async function(e){e.preventDefault();var b=$('#fp-btn');b.disabled=true;b.textContent='Sending…';
    try{await sb.auth.resetPasswordForEmail($('#fp-em').value.trim(),{redirectTo:location.origin+location.pathname});
      showForgot($('#fp-em').value.trim(),'If that email has an account, a reset link is on its way. Open it on this phone.',true)}
    catch(x){$('#fp-err').textContent=friendly(x);b.disabled=false;b.textContent='Send reset link'}})}
function recFails(){try{return JSON.parse(localStorage.getItem('fcc-rec-fail')||'{}')}catch(e){return {}}}
function showRecovery(msg){
  $('#tabbar').hidden=true;document.body.classList.remove('side');$('#lock').hidden=true;
  var m=recMeta(),need=!!m.rec_hash;
  if(need&&!S.recOk){
    $('#app').innerHTML='<form class="center" id="recform">'+LOGO(72)+'<h1>Secret word</h1><p class="muted">Enter your secret word to continue.</p>'+
     '<div class="field"><label for="rc-word">Secret word</label><input type="password" id="rc-word" autocomplete="off" autocapitalize="none" required></div>'+
     '<div class="err" id="rc-err" role="alert">'+esc(msg||'')+'</div><button class="btn primary" type="submit" id="rc-btn">Continue</button><button class="linkbtn" type="button" id="rc-cancel">Cancel</button></form>';
    $('#rc-cancel').addEventListener('click',cancelRecovery);
    $('#recform').addEventListener('submit',async function(e){e.preventDefault();var f=recFails(),now=Date.now();
      if(f.until&&now<f.until){$('#rc-err').textContent='Too many tries. Try again in '+Math.ceil((f.until-now)/60000)+' minutes.';return}
      var okw=await verifyHash(recWord($('#rc-word').value),m.rec_salt,m.rec_hash);
      if(okw){try{localStorage.removeItem('fcc-rec-fail')}catch(x){}S.recOk=true;showRecovery();return}
      var n=(f.n||0)+1,o={n:n};if(n>=5){o={n:0,until:now+15*60000}}try{localStorage.setItem('fcc-rec-fail',JSON.stringify(o))}catch(x){}
      $('#rc-err').textContent=n>=5?'Too many tries. Try again in 15 minutes.':'That is not the secret word. '+(5-n)+' tries left.'});return}
  $('#app').innerHTML='<form class="center" id="recform">'+LOGO(72)+'<h1>New password</h1><p class="muted">'+(need?'Choose a new password.':'No secret word was set on this account. Choose a new password.')+'</p>'+
   '<div class="field"><label for="rc-p1">New password (at least 8 characters)</label><input type="password" id="rc-p1" autocomplete="new-password" required></div>'+
   '<div class="field"><label for="rc-p2">Repeat new password</label><input type="password" id="rc-p2" autocomplete="new-password" required></div>'+
   '<div class="err" id="rc-err" role="alert">'+esc(msg||'')+'</div><button class="btn primary" type="submit" id="rc-btn">Save new password</button><button class="linkbtn" type="button" id="rc-cancel">Cancel</button></form>';
  $('#rc-cancel').addEventListener('click',cancelRecovery);
  $('#recform').addEventListener('submit',async function(e){e.preventDefault();var p1=$('#rc-p1').value,p2=$('#rc-p2').value,er=$('#rc-err');
    if(p1.length<8){er.textContent='Use at least 8 characters.';return}if(p1!==p2){er.textContent='The two passwords do not match.';return}
    var b=$('#rc-btn');b.disabled=true;b.textContent='Saving…';
    try{var r=await sb.auth.updateUser({password:p1});if(r&&r.error){er.textContent=friendly(r.error);b.disabled=false;b.textContent='Save new password';return}
      try{localStorage.removeItem('fcc-recovering')}catch(x){}S.recOk=false;try{await sb.auth.signOut()}catch(x){}S.session=null;try{history.replaceState(null,'',location.pathname)}catch(x){}
      showLogin('Password changed. Sign in with your new password.')}
    catch(x){er.textContent=friendly(x);b.disabled=false;b.textContent='Save new password'}})}
async function cancelRecovery(){try{localStorage.removeItem('fcc-recovering')}catch(e){}S.recOk=false;try{await sb.auth.signOut()}catch(e){}S.session=null;try{history.replaceState(null,'',location.pathname)}catch(e){}showLogin()}
function openSecret(){var has=!!recMeta().rec_hash;
  showSheet('<h2>'+(has?'Change secret word':'Set secret word')+'</h2><p class="sm muted">If you ever reset your password, the app asks for this word first. Pick something only you know and can remember. Not a name or birthday.</p>'+(has?'<div class="field"><label for="sw-0">Current secret word</label><input type="password" id="sw-0" autocomplete="off" autocapitalize="none"></div>':'')+'<div class="field"><label for="sw-pw">Your account password</label><input type="password" id="sw-pw" autocomplete="current-password"></div><div class="field"><label for="sw-1">New secret word</label><input type="password" id="sw-1" autocomplete="off" autocapitalize="none"></div><div class="field"><label for="sw-2">Repeat secret word</label><input type="password" id="sw-2" autocomplete="off" autocapitalize="none"></div><div class="err" id="sw-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="sw-save">Save</button></div>')}
async function saveSecret(){var a=recWord($('#sw-1').value),b=recWord($('#sw-2').value),e=$('#sw-err'),m0=recMeta();
  if(m0.rec_hash){var cur=$('#sw-0');if(!cur||!(await verifyHash(recWord(cur.value),m0.rec_salt,m0.rec_hash))){e.textContent='The current secret word is not right.';return}}
  var pw=$('#sw-pw').value;if(!pw){e.textContent='Enter your account password.';return}
  if(a.length<4){e.textContent='Use at least 4 characters.';return}if(a!==b){e.textContent='The two words do not match.';return}
  try{var ra=await sb.auth.signInWithPassword({email:S.session.user.email,password:pw});if(ra.error){e.textContent='That account password is not right.';return}
    if(ra.data&&ra.data.session){S.session=ra.data.session}
    var salt=b64e(crypto.getRandomValues(new Uint8Array(16)));var h=await hashV2(a,salt);var r=await sb.auth.updateUser({data:{rec_salt:salt,rec_hash:h}});
    if(r&&r.error){e.textContent=friendly(r.error);return}if(r&&r.data&&r.data.user)S.session.user=r.data.user;else S.session.user.user_metadata=Object.assign({},recMeta(),{rec_salt:salt,rec_hash:h});
    closeSheet();render();toast('Secret word saved')}catch(x){e.textContent=friendly(x)}}

