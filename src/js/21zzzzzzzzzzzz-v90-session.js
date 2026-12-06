/* v90: keep the sign-in fresh. iOS pauses the app in the background, so the hourly renewal can be missed.
   On return the app renews first; if a save or read is still refused, it renews and retries once by itself. */
function sessErr(e){var m=((e&&e.message)||'')+' '+((e&&e.code)||'');return /42501|permission denied|jwt|JWT|PGRST30[0-9]/.test(m)}
var sessBusy=null;
function sessRenew(){if(sessBusy)return sessBusy;
  sessBusy=(async function(){try{var r=await sb.auth.refreshSession();if(r&&!r.error&&r.data&&r.data.session){S.session=r.data.session;return true}}catch(e){}
    if(navigator.onLine!==false){S.sessDead=true;try{toast('Your sign-in has ended. Please sign in again.','Sign in',function(){signOut()})}catch(e){}}return false})();
  sessBusy.finally(function(){sessBusy=null});return sessBusy}
function sessWrap(b){if(!b||b.__sw||typeof b.then!=='function')return b;var raw=b.then.bind(b),run=function(){return new Promise(function(res,rej){raw(res,rej)})};b.__sw=1;
  b.then=function(a,c){return run().then(function(r){if(r&&r.error&&sessErr(r.error))return sessRenew().then(function(ok){return ok?run():r});return r}).then(a,c)};return b}
async function sessFresh(){if(!sb||!S.session||navigator.onLine===false)return;
  try{var g=await sb.auth.getSession(),ss=g&&g.data&&g.data.session;if(!ss){await sessRenew();return}
    var left=(ss.expires_at||0)*1000-Date.now();if(left<5*60*1000)await sessRenew()}catch(e){}}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')sessFresh()});
window.addEventListener('online',function(){sessFresh()});
