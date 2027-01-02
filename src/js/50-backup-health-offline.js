/* ---------- v17: backup, health check, offline viewing, more charts ---------- */
function lbKey(){var u=S.session&&S.session.user?S.session.user.id:(lbKey.u||'');if(u)lbKey.u=u;return 'fcc-lastbackup'+(u?'-'+u:'')}
try{window.__lbKey=lbKey}catch(e){}
var BK_LATER='fcc-bk-later';
function lsGet(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function daysSince(d){if(!d)return null;return Math.round((new Date(today()+'T00:00:00')-new Date(d+'T00:00:00'))/86400000)}
function niceDate(d){var p=d.slice(0,10).split('-');return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
function backupText(){var s=Object.assign({},S.settings);delete s.pin_hash;delete s.pin_salt;delete s.widget;delete s.widget_seen;if(s.budget_app){s.budget_app=Object.assign({},s.budget_app);delete s.budget_app.code}
  return JSON.stringify({app:'aeksion',exported_at:new Date().toISOString(),settings:s,accounts:S.accounts,categories:S.cats,transactions:S.tx,investments:S.invs,other_assets:S.assets,debts:S.debts,net_worth_history:S.snaps,funds:S.funds,fund_moves:S.fmoves,budgets:S.budgets,salary_split:S.splits,loans:S.loans,loan_payments:S.lpay,loan_extras:S.lex,loan_receipts:S.lrc,recurring:S.recs},null,2)}
function b64e(u){var s='';for(var i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function b64d(s){var r=atob(s),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
async function bkKey(pw,salt,it){var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:it,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function bkEncrypt(txt,pw){var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),it=200000,k=await bkKey(pw,salt,it),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(txt));
  return JSON.stringify({app:'aeksion',encrypted:true,v:1,kdf:'PBKDF2-SHA256',iterations:it,salt:b64e(salt),iv:b64e(iv),data:b64e(new Uint8Array(ct))})}
async function bkDecrypt(o,pw){var k=await bkKey(pw,b64d(o.salt),o.iterations),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(o.iv)},k,b64d(o.data));return new TextDecoder().decode(pt)}
function bkMark(){var t=today();lsSet(lbKey(),t);try{if(S.session&&!S.offline){var uid=S.session.user.id;sb.from('push_prefs').update({last_backup:t}).eq('user_id',uid).select().then(function(r){if(!r.error&&(!r.data||!r.data.length))sb.from('push_prefs').upsert({user_id:uid,last_backup:t}).then(function(){},function(){})},function(){})}}catch(e){}}
async function bkPull(){/* other devices: learn the last backup day from the server, so the banner clears everywhere */
  if(!S.session||S.offline)return;try{var r=await sb.from('push_prefs').select('last_backup').eq('user_id',S.session.user.id);if(r.error||!r.data||!r.data[0])return;var sv=r.data[0].last_backup,lb=lsGet(lbKey());if(sv&&/^\d{4}-\d{2}-\d{2}$/.test(sv)&&(!lb||sv>lb)){lsSet(lbKey(),sv);render()}}catch(e){}}
function bkDone(msg){bkMark();closeSheet();toast(msg);render()}
function openBackup(){if(S.offline){toast('You are offline. Try again when you have internet.');return}
  showSheet('<h2>Back up now</h2><p class="sm muted">Choose a backup password. The file is scrambled with it, so nobody who opens it in Files can read your money.</p>'+
   '<p class="sm muted">It is saved as <b>'+bkName()+'</b>. If your phone says it is already there, tap <b>Replace</b>.</p>'+
   '<div class="field"><label for="bk-pw">Backup password</label><input type="password" id="bk-pw" autocomplete="new-password" autocapitalize="off" autocorrect="off"></div>'+
   '<div class="field"><label for="bk-pw2">Type it again</label><input type="password" id="bk-pw2" autocomplete="new-password" autocapitalize="off" autocorrect="off"></div>'+
   '<div class="note"><span><b>Do not forget it.</b> If you forget this password, nobody can open the backup, not even me. Use one password every time and keep it somewhere safe. Do not use your PIN.</span></div>'+
   '<div class="err" id="bk-err" role="alert"></div>'+
   '<div class="actions"><button class="btn primary" id="bk-go" data-act="bk-go">Save encrypted backup</button><button class="btn" data-act="close">Cancel</button></div>'+
   '<p class="sm"><button class="btn" data-act="bk-plain">Save without a password</button></p>')}
/* v180: two names that take turns by backup month, so a new backup replaces the older one and the last one stays as a spare.
   No title when sharing a file: the iPhone saves a title as an extra "text" file. */
function bkName(){return 'aeksion-backup-'+(+bkDue().ym.slice(5)%2?'A':'B')+'.json'}
async function bkSend(file,name,txt){
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});bkDone('Backup saved');return}}
  catch(e){if(e&&e.name==='AbortError'){var b=$('#bk-go');if(b){b.disabled=false;b.textContent='Save encrypted backup'}return}
    S.bk={file:file,name:name,txt:txt};showSheet('<h2>Your backup is ready</h2><p class="sm muted">Tap the button to choose where to save it. Pick your <b>AEKSION Backups</b> folder in Files or Google Drive. If your phone says <b>'+esc(name)+'</b> is already there, tap <b>Replace</b>.</p><div class="actions"><button class="btn primary" data-act="bk-save">Choose where to save</button><button class="btn" data-act="bk-dl">Download instead</button></div>');return}
  download(name,txt,'application/json');bkDone('Backup downloaded. Put it in your AEKSION Backups folder.')}
async function bkGo(){var pw=($('#bk-pw')||{}).value||'',pw2=($('#bk-pw2')||{}).value||'',err=$('#bk-err'),btn=$('#bk-go');
  if(pw.length<6){err.textContent='Use at least 6 characters.';return}
  if(pw!==pw2){err.textContent='The two passwords are not the same.';return}
  if(!(window.crypto&&crypto.subtle)){err.textContent='This browser cannot encrypt. Use Save without a password.';return}
  err.textContent='';btn.disabled=true;btn.textContent='Scrambling\u2026';
  var txt;try{txt=await bkEncrypt(backupText(),pw)}catch(e){err.textContent='Could not encrypt the backup.';btn.disabled=false;btn.textContent='Save encrypted backup';return}
  var name=bkName();await bkSend(new File([txt],name,{type:'application/json'}),name,txt)}
async function bkPlain(){var name=bkName(),txt=backupText();await bkSend(new File([txt],name,{type:'application/json'}),name,txt)}
async function bkSave(){var b=S.bk;if(!b)return;try{await navigator.share({files:[b.file]});bkDone('Backup saved')}catch(e){if(e&&e.name==='AbortError')return;download(b.name,b.txt,'application/json');bkDone('Backup downloaded. Put it in your AEKSION Backups folder.')}}
function bkDl(){var b=S.bk;if(!b)return;download(b.name,b.txt,'application/json');bkDone('Backup downloaded. Put it in your AEKSION Backups folder.')}
async function backupNow(){openBackup()}
function lastDayOf(y,m){return new Date(y,m,0).getDate()}
function bkDue(){var q=today().split('-'),y=+q[0],m=+q[1],d=+q[2];if(d!==lastDayOf(y,m)){m--;if(m<1){m=12;y--}}return {ym:y+'-'+pad2(m),date:y+'-'+pad2(m)+'-'+pad2(lastDayOf(y,m))}}
function bkNext(){var q=today().split('-'),y=+q[0],m=+q[1];return y+'-'+pad2(m)+'-'+pad2(lastDayOf(y,m))}
function backupCard(){var lb=lsGet(lbKey()),d=daysSince(lb);
  return '<div class="card stackf"><h2>Backup</h2><p class="sm"><b>'+(lb?'Last backup: '+esc(niceDate(lb))+(d>0?' ('+d+' day'+(d===1?'':'s')+' ago)':' (today)'):'No backup made on this phone yet')+'</b></p>'+
   '<p class="sm muted">Make one on the last day of every month (or after it, if you were busy). The file is locked with a password you choose. Save each one in the same place: your <b>AEKSION Backups</b> folder in Files, iCloud Drive or Google Drive. Two files take turns, <b>A</b> and <b>B</b>: the new one replaces the older one, so you keep the latest and one spare. In Google Drive, delete the older one yourself.</p>'+
   '<p class="sm muted">Next backup day: <b>'+esc(niceDate(bkNext()))+'</b>.</p>'+
   '<div class="actions"><button class="btn primary" data-act="export-json">Back up now</button></div></div>'}
function backupNudge(){if(S.offline||S.tx.length<10)return '';var lb=lsGet(lbKey()),m=bkDue();try{var sb2=typeof RM!=='undefined'&&RM.prefs&&RM.prefs.last_backup;if(sb2&&(!lb||sb2>lb))lb=sb2}catch(e){}if(lb&&lb>=m.date)return '';
  var mn=new Date(+m.ym.slice(0,4),+m.ym.slice(5,7)-1,1).toLocaleDateString('en-GB',{month:'long'});
  return '<div class="note"><span><b>Monthly backup.</b> Your '+mn+' backup is not made yet'+(lb?' (last one: '+esc(niceDate(lb))+')':'')+'. This stays here until you do it.</span><span class="actions" style="flex:none"><button class="btn primary" data-act="export-json">Back up now</button></span></div>'}

/* ----- offline copy (IndexedDB) ----- */
function idbOpen(){return new Promise(function(res,rej){if(!window.indexedDB){rej(new Error('no idb'));return}var r=indexedDB.open('fcc',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function idbGet(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})})}
function idbSet(k,v){return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=function(){res()};t.onerror=function(){rej(t.error)}})})}
function idbDel(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=function(){res()};t.onerror=function(){rej(t.error)}})})}
function snapData(){return {uid:S.session&&S.session.user&&S.session.user.id,email:S.session&&S.session.user&&S.session.user.email||'',saved_at:new Date().toISOString(),n:S.tx.length,d:{settings:S.settings,accounts:S.accounts,cats:S.cats,tx:S.tx,invs:S.invs,assets:S.assets,debts:S.debts,snaps:S.snaps,funds:S.funds,fmoves:S.fmoves,budgets:S.budgets,splits:S.splits,loans:S.loans,lpay:S.lpay,lex:S.lex,lrc:S.lrc,xOk:S.xOk,recs:S.recs,loansOk:S.loansOk,recsOk:S.recsOk,cards:S.cards,cardsOk:S.cardsOk}}}
var snapTimer=null;
async function offDerive(pin,saltB64){var enc=new TextEncoder();var base=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:b64d(saltB64),iterations:200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function offKeyFor(pin){var sl=b64e(crypto.getRandomValues(new Uint8Array(16)));S.offKey=await offDerive(pin,sl);S.offSalt=sl}
async function encSnap(sd){var iv=crypto.getRandomValues(new Uint8Array(12));var ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},S.offKey,new TextEncoder().encode(JSON.stringify(sd.d)));
  return {uid:sd.uid,email:sd.email,saved_at:sd.saved_at,n:sd.n,enc:{salt:S.offSalt,iv:b64e(iv),ct:b64e(new Uint8Array(ct))}}}
async function decSnap(sn,pin){var key=await offDerive(pin,sn.enc.salt);var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(sn.enc.iv)},key,b64d(sn.enc.ct));
  var o=Object.assign({},sn);o.d=JSON.parse(new TextDecoder().decode(pt));delete o.enc;return {sn:o,key:key,salt:sn.enc.salt}}
function saveSnap(now){if(S.offline||!S.ready||!S.session)return;clearTimeout(snapTimer);var go=function(){if(S.offline)return;if(isLocked()&&!document.hidden){afterUnlock('snap',function(){saveSnap(true)});return}
  var sd=snapData(),pr;if(S.settings&&S.settings.pin_hash){if(!S.offKey)return;pr=encSnap(sd)}else pr=Promise.resolve(sd);
  pr.then(function(x){return idbSet('snap',x)}).catch(function(e){try{console.warn('offline copy not saved',e&&e.name,e&&e.message)}catch(x){}})};if(now)go();else snapTimer=setTimeout(go,1500)}
function applySnap(sn){var d=sn.d;S.settings=d.settings;S.accounts=d.accounts;S.cats=d.cats;S.tx=d.tx;S.invs=d.invs;S.assets=d.assets;S.debts=d.debts;S.snaps=d.snaps;S.funds=d.funds;S.fmoves=d.fmoves;S.budgets=d.budgets;S.splits=d.splits;S.loans=d.loans;S.lpay=d.lpay;S.lex=d.lex||[];S.lrc=d.lrc||[];S.xOk=d.xOk!==false&&!!d.lex;S.recs=d.recs;S.loansOk=d.loansOk;S.recsOk=d.recsOk;S.offline=true;S.snapAt=sn.saved_at;try{oqApply()}catch(e){}S.cards=d.cards||[];S.cardsOk=!!d.cardsOk}
function isNetErr(e){var m=(e&&e.message)||'';return navigator.onLine===false||/Failed to fetch|NetworkError|Load failed|network/i.test(m)}
async function offlineStart(e){
  if(!isNetErr(e))return false;
  try{var sn=await idbGet('snap');if(!sn||!S.session||sn.uid!==S.session.user.id)return false;if(sn.enc){S.encSnap=sn;lockEnc();return true}applySnap(sn);S.ready=true;S.err=null;if(S.settings&&S.settings.pin_hash)lockStart();else earlyOff();render();return true}catch(x){return false}}
async function offlineBoot(){
  var tok=false;try{for(var i=0;i<localStorage.length;i++){if(/^sb-.*-auth-token$/.test(localStorage.key(i))){tok=true;break}}}catch(e){}
  if(!tok)return false;
  try{var sn=await idbGet('snap');if(!sn||!sn.uid)return false;S.session={user:{id:sn.uid,email:sn.email||''}};if(sn.enc){S.encSnap=sn;lockEnc();return true}applySnap(sn);S.ready=true;S.err=null;if(S.settings&&S.settings.pin_hash)lockStart();else earlyOff();render();return true}catch(x){S.session=null;return false}}
function lockEnc(){$('#tabbar').hidden=true;$('#app').innerHTML='';if(isLocked()){lockStart();return}lockBuf='';drawLock('');$('#lock').hidden=false}
function offBanner(){return '<div class="note"><span><b>Offline.</b> Showing your records as saved on '+esc(niceDate(S.snapAt||today()))+'. You can still add entries. They upload when you are online.</span><button class="btn" data-act="go-online">Try again</button></div>'}
function guardWrites(){var orig=sb.from.bind(sb);
  sb.from=function(t){var q=orig(t);if(!S.offline){['select','insert','update','upsert','delete'].forEach(function(k){var m=q[k];if(typeof m==='function')q[k]=function(){return sessWrap(m.apply(q,arguments))}});return q}
    var blocked=function(){var r={data:null,error:{message:'You are offline. Changes need internet.'}},th={then:function(a,b){return Promise.resolve(r).then(a,b)}};['select','eq','order','range'].forEach(function(k){th[k]=function(){return th}});return th};
    ['insert','update','upsert','delete'].forEach(function(k){q[k]=blocked});return q}}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveSnap(true)});

/* ----- health check ----- */
async function runHealth(){
  var rows=[],add=function(st,t,d){rows.push({st:st,t:t,d:d||''})};
  add('ok','App',APP_VERSION+(isStandalone()?'. Opened from the Home Screen.':'. Opened in the browser.'));
  if(S.offline){add('warn','Connection','You are offline. Showing the copy saved on '+niceDate(S.snapAt||today())+'.')}
  else{
    var t0=Date.now();
    try{var r=await sb.from('settings').select('user_id').range(0,0);if(r.error)throw r.error;add('ok','Connection to your database','Working ('+(Date.now()-t0)+' ms).')}catch(e){add('bad','Connection to your database',friendly(e))}
    var tabs=['accounts','categories','transactions','funds','fund_moves','budgets','recurring','loans','loan_payments','loan_extras','loan_receipts','investments','assets','liabilities','net_worth_snapshots','salary_split','push_prefs','push_subscriptions'],bad=[],miss=[];
    await Promise.all(tabs.map(async function(t){try{var q=await sb.from(t).select('id').range(0,0);if(q.error){(q.error.code==='42P01'?miss:bad).push(t)}}catch(e){bad.push(t)}}));
    if(!bad.length&&!miss.length)add('ok','Your data tables','All '+tabs.length+' can be read.');
    else{if(miss.length)add('bad','Missing tables',miss.join(', ')+'. The setup script for these has not been run.');if(bad.length)add('bad','Tables that cannot be read',bad.join(', ')+'. This is usually a permission problem in Supabase.')}}
  add('ok','Your records',S.tx.length+' entries in '+S.accounts.length+' account'+(S.accounts.length===1?'':'s')+(S.loadMs?'. Loaded in '+S.loadMs+' ms.':'.'));
  if(!pushSupported()){add('warn','Reminders on this device',isIos()&&!isStandalone()?'Open the app from the Home Screen icon to use reminders.':'This browser cannot show reminders.')}
  else if(window.Notification.permission==='denied')add('bad','Reminders on this device','Notifications are blocked in your phone settings.');
  else if(window.Notification.permission!=='granted')add('warn','Reminders on this device','Optional, and not turned on yet. Open Settings, Reminders if you want them.');
  else{var sub=null;try{var reg=await navigator.serviceWorker.getRegistration();sub=reg?await reg.pushManager.getSubscription():null}catch(e){}
    if(!sub)add('warn','Reminders on this device','Allowed, but this device is not signed up. Open Reminders and tap Turn on.');
    else if(S.offline)add('ok','Reminders on this device','Signed up on this device.');
    else{try{var q2=await sb.from('push_subscriptions').select('endpoint').eq('endpoint',sub.endpoint);if(q2.error)throw q2.error;
        if(q2.data&&q2.data.length)add('ok','Reminders on this device','Signed up and saved in your database.');else add('bad','Reminders on this device','Allowed, but not saved in your database. Turn reminders off and on again.')}
      catch(e){add('warn','Reminders on this device','Could not check: '+friendly(e))}}}
  if(!S.offline){
    try{var tok=(await sb.auth.getSession()).data.session.access_token;
      var fr=await fetch(SUPABASE_URL+'/functions/v1/send-reminders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok,apikey:SUPABASE_KEY},body:'{}'});
      if(fr.status===400)add('ok','Reminder function','Reachable and answering.');
      else if(fr.status===404)add('bad','Reminder function','Not found in Supabase. It has to be named send-reminders.');
      else if(fr.status===401)add('bad','Reminder function','It refused the request. Check that Verify JWT is switched off for it.');
      else add('warn','Reminder function','Answered with code '+fr.status+'.')}
    catch(e){add('warn','Reminder function','Could not reach it. Check your internet.')}}
  try{var sn=await idbGet('snap');add(sn?'ok':'warn','Offline copy',sn?'Saved on '+niceDate(sn.saved_at)+' ('+sn.n+' entries). Updated whenever you leave the app.'+(sn.enc?' Locked with your PIN.':(S.settings&&S.settings.pin_hash?'':' Not locked: set a PIN to lock it.')):'Not saved yet. It is saved when you open the app online.')}catch(e){add('warn','Offline copy','This browser cannot keep an offline copy.')}
  add(window.__libHasCopy&&window.__libHasCopy()?'ok':'warn','Database library for offline start',window.__libHasCopy&&window.__libHasCopy()?'Saved on this device, so the app starts even with no signal.':'Not saved yet. Open the app once with internet and wait a few seconds.');
  if(navigator.serviceWorker){add(navigator.serviceWorker.controller?'ok':'warn','App files for offline use',navigator.serviceWorker.controller?'Saved on this device.':'Not saved yet. Close and open the app once more.')}
  var lb=lsGet(lbKey()),dd=daysSince(lb);add(!lb?'warn':dd>35?'warn':'ok','Backup',!lb?'No backup made on this device yet.':'Last backup '+niceDate(lb)+' ('+dd+' day'+(dd===1?'':'s')+' ago).');
  return rows}
async function openHealth(){
  showSheet('<h2>Health check</h2><p class="muted">Checking…</p>');
  var rows=await runHealth();S.health=rows;
  var bad=rows.filter(function(r){return r.st==='bad'}).length,warn=rows.filter(function(r){return r.st==='warn'}).length;
  showSheet('<h2>Health check</h2><div class="note'+(bad?' bad':warn?'':' info')+'"><span><b>'+(bad?bad+' thing'+(bad===1?'':'s')+' need fixing':warn?'Working, with '+warn+' to look at':'Everything is working')+'</b></span></div><div class="list">'+
    rows.map(function(r){return '<div class="row"><span class="r-main"><b>'+esc(r.t)+'</b><small>'+esc(r.d)+'</small></span><span class="hc-s '+r.st+'" aria-label="'+r.st+'">'+(r.st==='ok'?'✓':r.st==='warn'?'!':'✕')+'</span></div>'}).join('')+'</div>'+
    '<div class="actions"><button class="btn" data-act="hc-copy">Copy report</button><button class="btn" data-act="hc-run">Check again</button><button class="btn" data-act="close">Close</button></div>')}
function hcCopy(){var t='AEKSION health check, '+new Date().toLocaleString('en-GB')+'\n'+(S.health||[]).map(function(r){return (r.st==='ok'?'OK   ':r.st==='warn'?'WARN ':'FAIL ')+r.t+': '+r.d}).join('\n');
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast('Copied')},function(){toast('Could not copy')});else toast('Could not copy')}

/* ----- more charts for Reports ----- */
var kf2=function(v){return v>=1000?(Math.round(v/100)/10)+'k':String(Math.round(v))};
function spendBy(s,e,keyFn){var o={};liveTx().forEach(function(t){if(t.date<s||t.date>e||t.is_adjustment||t.kind==='transfer')return;var v=locVal(t);if(v===null)return;/* v142 */if(t.kind==='income'){if(!t.is_refund)return;v=-v}var k=keyFn(t);o[k]=(o[k]||0)+v});return o}
function dim2(ym){return new Date(+ym.slice(0,4),+ym.slice(5),0).getDate()}
function niceTop(max){max=Math.max(max,1);var mag=Math.pow(10,Math.floor(Math.log10(max))),u=mag/2;return Math.ceil(max/u)*u}
function compareCard(st,pv,rp){
  var cur={},prv={};st.cats.forEach(function(x){cur[x.id]=x.amount});pv.cats.forEach(function(x){prv[x.id]=x.amount});
  if(!(pv.spent>0)||!(st.spent>0))return '';
  var ids=Object.keys(Object.assign({},cur,prv)).sort(function(x,y){return Math.max(cur[y]||0,prv[y]||0)-Math.max(cur[x]||0,prv[x]||0)}).slice(0,6);
  var mx=Math.max.apply(null,ids.map(function(k){return Math.max(cur[k]||0,prv[k]||0)}).concat([1])),w=rp==='month'?'last month':rp==='quarter'?'last quarter':'last year';
  return '<div class="card"><h2>Compared with '+(pv.partial?'the same days of '+w:w)+'</h2>'+ids.map(function(k){var c=cur[k]||0,p=prv[k]||0,cat=C(k),d=p>0?Math.round((c-p)/p*100):null;
    return '<div class="cmp"><div class="cmp-h"><b>'+esc(cat?cat.name:'No category')+'</b><span>'+money(c,alCur(),0)+' <small class="muted">vs '+money(p,alCur(),0)+'</small>'+(d!==null&&d!==0?' <small class="'+(d>0?'neg':'pos')+'">'+(d>0?'▲ ':'▼ ')+Math.abs(d)+'%</small>':'')+'</span></div><div class="bar"><i style="width:'+(c/mx*100)+'%;background:var(--p1)"></i></div><div class="bar"><i style="width:'+(p/mx*100)+'%;background:var(--p8);opacity:.55"></i></div></div>'}).join('')+
    '<div class="legend2"><span><i style="background:var(--p1)"></i>This '+(rp==='month'?'month':rp)+'</span><span><i style="background:var(--p8);opacity:.55"></i>'+w.charAt(0).toUpperCase()+w.slice(1)+'</span></div></div>'}
function weekdayCard(st){
  var m=spendBy(st.r.s,st.r.e,function(t){return (new Date(t.date+'T00:00:00').getDay()+6)%7}),names=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],cnt=[0,0,0,0,0,0,0];
  var d0=new Date(st.r.s+'T00:00:00'),d1=new Date(Math.min(new Date(st.r.e.slice(0,7)+'-'+dim2(st.r.e.slice(0,7))+'T00:00:00').getTime(),new Date(today()+'T00:00:00').getTime()));
  for(var d=new Date(d0);d<=d1;d.setDate(d.getDate()+1))cnt[(d.getDay()+6)%7]++;
  var vals=names.map(function(n,i){return cnt[i]?r2((m[i]||0)/cnt[i]):0});
  if(vals.every(function(v){return v<=0}))return '';
  var mx=Math.max.apply(null,vals),top=niceTop(mx),W=340,H=150,pl=38,pb=22,pt=8,ph=H-pb-pt,gw=(W-pl)/7,bw=Math.min(22,gw*.55),hi=vals.indexOf(mx),yv=function(v){return pt+ph-v/top*ph};
  var o='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="Average spending by weekday">';
  [0,.5,1].forEach(function(f){var y=yv(top*f);o+='<line x1="'+pl+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" class="grid"/><text x="'+(pl-6)+'" y="'+(y+4)+'" text-anchor="end" class="axis">'+kf2(top*f)+'</text>'});
  vals.forEach(function(v,i){var cx=pl+gw*i+gw/2;o+='<rect x="'+(cx-bw/2)+'" y="'+yv(v)+'" width="'+bw+'" height="'+Math.max(0,pt+ph-yv(v))+'" rx="3" style="fill:var(--p1);opacity:'+(i===hi?1:.5)+'"><title>'+names[i]+' '+plain(v,0)+'</title></rect><text x="'+cx+'" y="'+(H-6)+'" text-anchor="middle" class="axis">'+names[i]+'</text>'});
  return '<div class="card"><h2>Spending by weekday</h2>'+o+'</svg><p class="sm muted">Average per day. You spend the most on <b>'+['Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays','Sundays'][hi]+'</b> ('+money(mx,alCur(),0)+' on average).</p></div>'}
function trendCard(){
  var end=today().slice(0,7),ms=[],i;for(i=11;i>=0;i--)ms.push(shiftMonth(end,-i));
  var sp=spendBy(shiftMonth(ms[0],-1)+'-01',end+'-31',function(t){return txMonth(t)}),vals=ms.map(function(m){return r2(Math.max(0,sp[m]||0))}),f=0;
  while(f<vals.length&&vals[f]<=0)f++;
  if(vals.length-f<2)return '';
  ms=ms.slice(f);vals=vals.slice(f);
  var done=vals.slice(0,-1),avg=done.length?r2(done.reduce(function(a,b){return a+b},0)/done.length):0,mx=Math.max.apply(null,vals.concat([avg,1])),top=niceTop(mx),W=340,H=170,pl=38,pb=24,pt=8,ph=H-pb-pt,n=ms.length,gw=(W-pl)/n,bw=Math.min(20,gw*.6),yv=function(v){return pt+ph-v/top*ph};
  var o='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="Spending in the last months">';
  [0,.5,1].forEach(function(f2){var y=yv(top*f2);o+='<line x1="'+pl+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" class="grid"/><text x="'+(pl-6)+'" y="'+(y+4)+'" text-anchor="end" class="axis">'+kf2(top*f2)+'</text>'});
  vals.forEach(function(v,i2){var cx=pl+gw*i2+gw/2,last=i2===n-1;o+='<rect x="'+(cx-bw/2)+'" y="'+yv(v)+'" width="'+bw+'" height="'+Math.max(0,pt+ph-yv(v))+'" rx="3" style="fill:var(--p1);opacity:'+(last?.5:1)+'"><title>'+mShort(ms[i2])+' '+plain(v,0)+(last?' so far':'')+'</title></rect>';if(n<=7||i2%2===(n-1)%2)o+='<text x="'+cx+'" y="'+(H-7)+'" text-anchor="middle" class="axis">'+mShort(ms[i2])+'</text>'});
  if(done.length)o+='<line x1="'+pl+'" x2="'+W+'" y1="'+yv(avg)+'" y2="'+yv(avg)+'" style="stroke:var(--p3);stroke-width:1.5;stroke-dasharray:4 3"/>';
  return '<div class="card"><h2>Spending, last '+n+' months</h2>'+o+'</svg><div class="legend2"><span><i style="background:var(--p1)"></i>Spent</span>'+(done.length?'<span><i style="background:var(--p3)"></i>Average '+money(avg,alCur(),0)+' a month</span>':'')+'</div><p class="sm muted">The lighter bar is this month so far.</p></div>'}
function paceCard(a){
  var cm=a,pm=shiftMonth(a,-1),isCur=cm===today().slice(0,7),dc=dim2(cm),dp=dim2(pm),upto=isCur?+today().slice(8):dc;
  var by=function(m){return spendBy(shiftMonth(m,-1)+'-01',m+'-31',function(t){return txMonth(t)!==m?'x':fmMoved(t)?1:+t.date.slice(8)})},c=by(cm),p=by(pm);/* v191: paid last month but for this one counts from day 1 */
  var ca=[],pa=[],s=0,d;for(d=1;d<=upto;d++){s+=c[d]||0;ca.push(r2(s))}s=0;for(d=1;d<=dp;d++){s+=p[d]||0;pa.push(r2(s))}
  if(!(ca[ca.length-1]>0)&&!(pa[pa.length-1]>0))return '';
  var days=Math.max(dc,dp),mx=Math.max.apply(null,ca.concat(pa).concat([1])),top=niceTop(mx),W=340,H=170,pl=38,pb=22,pt=8,pr=8,pw=W-pl-pr,ph=H-pb-pt,xv=function(day){return pl+(day-1)/(days-1)*pw},yv=function(v){return pt+ph-v/top*ph};
  var pts=function(arr){return arr.map(function(v,i){return xv(i+1).toFixed(1)+','+yv(v).toFixed(1)}).join(' ')};
  var o='<svg viewBox="0 0 '+W+' '+H+'" class="chart" role="img" aria-label="Total spent so far, this month and last month">';
  [0,.5,1].forEach(function(f2){var y=yv(top*f2);o+='<line x1="'+pl+'" x2="'+W+'" y1="'+y+'" y2="'+y+'" class="grid"/><text x="'+(pl-6)+'" y="'+(y+4)+'" text-anchor="end" class="axis">'+kf2(top*f2)+'</text>'});
  [1,8,15,22,days].forEach(function(day){o+='<text x="'+xv(day)+'" y="'+(H-6)+'" text-anchor="middle" class="axis">'+day+'</text>'});
  o+='<polyline points="'+pts(pa)+'" fill="none" style="stroke:var(--p8);stroke-width:2;stroke-dasharray:5 4;opacity:.8"/>';
  if(ca.length)o+='<polyline points="'+pts(ca)+'" fill="none" style="stroke:var(--p1);stroke-width:2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="'+xv(ca.length)+'" cy="'+yv(ca[ca.length-1])+'" r="4" style="fill:var(--p1)"/>';
  var pAt=pa[Math.min(upto,dp)-1]||0,cNow=ca[ca.length-1]||0;
  return '<div class="card"><h2>Spending day by day</h2>'+o+'</svg><div class="legend2"><span><i style="background:var(--p1)"></i>'+(isCur?'This month':esc(fmtMonth(cm)))+'</span><span><i style="background:var(--p8);opacity:.7"></i>'+esc(fmtMonth(pm))+'</span></div><p class="sm muted">By day '+upto+', you had spent <b>'+money(cNow,alCur(),0)+'</b>. Last month, by the same day: <b>'+money(pAt,alCur(),0)+'</b>.</p></div>'}
function rpExtra(a,rp,st,pv){return (rp==='month'?paceCard(a):'')+compareCard(st,pv,rp)+weekdayCard(st)+trendCard()}
var ZACT2={'open-saved':function(){offlineStart({message:'Failed to fetch'}).then(function(ok){if(!ok)toast('No saved copy yet. Connect once and open the app.')})},'allow-open':function(){openAllow()},'allow-same':function(){allowSame()},'allow-save':function(){saveAllow(num(($('#al-amt')||{}).value))},'allow-copy':function(){allowCopy()},'allow-retry':function(){allowRetry()},'allow-setup':function(){openAllowSetup()},'cover-open':function(){var fm=freeMoney();if(fm<0)openCover(-fm)},'bk-go':function(){bkGo()},'bk-plain':function(){bkPlain()},'bk-save':function(){bkSave()},'bk-dl':function(){bkDl()},'rst-dec':function(){rstDec()},'go-online':function(){location.reload()},health:function(){openHealth()},'hc-run':function(){openHealth()},'hc-copy':function(){hcCopy()}};
if(window.__testHooks){window.__testHooks.startApp=startApp;window.__testHooks.peek=function(){return {cash:freeMoney(),f1:fundBal('f1'),f2:fundBal('f2'),sql:EXTRAS_SQL,backup:backupText()}};window.__testHooks.lockNow=lockNow;window.__testHooks.snap=function(){return idbSet('snap',snapData())};window.__testHooks.ms=function(){return monthStats(today().slice(0,7))};window.__testHooks.ev=function(c){return eval(c)}}

Object.assign(ACT,ZACT);Object.assign(ACT,ZACT2);Object.assign(ACT,WACT);Object.assign(ACT,PACT);Object.assign(ACT,LACT);Object.assign(ACT,BACT);Object.assign(ACT,RACT);Object.assign(ACT,XACT);Object.assign(ACT,YACT);Object.assign(ACT,{'inv-pm':function(t){invSwitch('pm',t.dataset.v)},'inv-cm':function(t){invSwitch('cm',t.dataset.v)}});
/* v149: PIN keys react the moment a finger touches them (not when it lifts) */
/* v160: a touch was already handled, so the click after it is skipped even when the phone is busy */
var PIN_PD=false,PIN_PT=null;document.addEventListener('pointerdown',function(e){var p=e.target.closest&&e.target.closest('#lock [data-pin]');if(!p||e.button>0)return;e.preventDefault();PIN_PD=true;clearTimeout(PIN_PT);PIN_PT=setTimeout(function(){PIN_PD=false},1500);
  p.classList.add('down');setTimeout(function(){p.classList.remove('down')},140);pinKey(p.dataset.pin)});
document.addEventListener('click',function(e){
  var p=e.target.closest('[data-pin]');if(p){if(!PIN_PD)pinKey(p.dataset.pin);PIN_PD=false;return}
  var t=e.target.closest('[data-act],[data-go]');if(!t)return;
  if(gmOn()&&S.ready){e.preventDefault();gmTap(t);return}
  if(t.dataset.act&&ACT[t.dataset.act]){e.preventDefault();ACT[t.dataset.act](t)}else if(t.dataset.go){e.preventDefault();closeSheet();go(t.dataset.go)}});
document.addEventListener('change',function(e){var t=e.target.closest('[data-chg]');if(!t)return;var k=t.dataset.chg;
  if(k==='rate'){var v=num(t.value),c=t.dataset.cur;if(!(v>0)){toast('Enter a rate greater than zero');return}saveSettings({rates:Object.assign({},S.settings.rates,(function(o){o[c]=v;return o})({}))}).then(function(){toast('Rate saved');render()}).catch(function(x){toast(friendly(x))})}
  else if(k==='form-acct'){readForm();var a=acc(S.form.account_id);S.form.rate=a&&a.currency!==base()?String(rateFor(a.currency)||''):'1';S.form.trv=null;if(!S.form.capId||S.form.to_account_id===S.form.account_id){S.form.to_account_id='';S.form.to_amount=''}trCapFix(S.form);redrawForm()}
  else if(k==='form-to'){readForm();S.form.trv=null;trCapFix(S.form);redrawForm()}
  else if(k==='form-desc'){readForm();var f=S.form;if(!f.category_id&&f.kind!=='transfer'&&f.desc.trim()){var d=f.desc.trim().toLowerCase(),m=liveTx().sort(txSort).find(function(x){return x.kind===f.kind&&(x.description||'').toLowerCase()===d&&x.category_id});if(m){f.category_id=m.category_id;redrawForm()}}}});
document.addEventListener('input',function(e){var t=e.target;
  if(t.id==='q'){S.q=t.value;S.qMax=0;var l=$('#txlist');if(l)l.innerHTML=gmSee(txListHtml)}
  else if(t.id==='f-amount'||t.id==='f-rate'){var r=num((document.getElementById('f-rate')||{}).value),a=num((document.getElementById('f-amount')||{}).value),el=$('#f-base');if(el)el.textContent=r>0&&a>0?money(a*r,base()):'—'}
  else if(t.id==='sp-amt')splitCalc();
  else if(t.dataset&&t.dataset.chg==='rec')recCalc(t.dataset.id);
  else if(t.closest&&t.closest('[data-prev]'))prevCalc(t.closest('[data-prev]').dataset.prev)});
function shPressed(b){return b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-checked')==='true'||b.getAttribute('aria-selected')==='true'||!!b.getAttribute('aria-current')||/(^|\s)(on|active|sel|selected)(\s|$)/.test(b.className||'')}
function shStops(sh){var out=[],seen=[];[].forEach.call(sh.querySelectorAll('input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]):not(.cp-tap):not([data-act=cp-form]),[href]'),function(x){if(x.offsetParent===null&&x!==document.activeElement)return;var g=null;
  if(x.tagName==='BUTTON'){var pr=x.parentElement;if(pr&&pr.querySelectorAll(':scope > button:not([disabled])').length>1)g=pr}
  if(g){if(seen.indexOf(g)>=0)return;seen.push(g);var bs=[].filter.call(g.querySelectorAll(':scope > button:not([disabled])'),function(b){return b.offsetParent!==null});out.push({g:g,els:bs,rep:g.querySelector(':scope > .primary')||bs.filter(shPressed)[0]||bs[0]})}
  else out.push({g:null,els:[x],rep:x})});return out}
try{document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#sheet button');if(!b||b.matches('.cp-tap,[data-act=cp-form]'))return;var key=(b.getAttribute('data-act')||'')+'|'+(b.getAttribute('data-id')||'')+'|'+b.textContent.trim();
  setTimeout(function(){var sh=document.getElementById('sheet');if(!sh||!sh.innerHTML)return;var ae=document.activeElement;
    var m=[].filter.call(sh.querySelectorAll('button'),function(x){return ((x.getAttribute('data-act')||'')+'|'+(x.getAttribute('data-id')||'')+'|'+x.textContent.trim())===key})[0];if(!m){if(ae&&ae!==document.body&&sh.contains(ae))return;var st=shStops(sh);m=st[0]&&st[0].rep}if(m&&m!==ae)m.focus({preventScroll:true})},90)},true)}catch(e){}
document.addEventListener('keydown',function(e){var k=e.key,t=e.target,tag=t&&t.tagName,sh=$('#sheet'),open=!$('#scrim').hidden;
  if(k==='Escape'&&open){closeSheet();return}
  var lk=$('#lock');if(lk&&!lk.hidden){if(/^[0-9]$/.test(k)){pinKey(k);e.preventDefault()}else if(k==='Backspace'){pinKey('back');e.preventDefault()}else if(k==='Enter'){pinKey('go');e.preventDefault()}return}
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  var typing=tag==='TEXTAREA'||(tag==='INPUT'&&!/^(button|checkbox|radio|submit)$/.test(t.type||''));
  var FOC='input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]):not(.cp-tap),[href]';
  var vis=function(x){return x.offsetParent!==null||x===document.activeElement};
  /* Tab stays inside an open sheet */
  if(open&&k==='Tab'&&sh){var fl=[].filter.call(sh.querySelectorAll(FOC),vis);if(fl.length){var i0=fl.indexOf(t);if(e.shiftKey&&(i0<=0)){fl[fl.length-1].focus();e.preventDefault()}else if(!e.shiftKey&&(i0===fl.length-1||i0<0&&!sh.contains(t))){fl[0].focus();e.preventDefault()}}return}
  /* Enter in a text box presses the sheet's main button */
  if(k==='Enter'&&!e.shiftKey&&open&&sh&&sh.contains(t)&&tag==='INPUT'&&typing){var bs=[].filter.call(sh.querySelectorAll('.savebar .btn.primary[data-act],.actions .btn.primary[data-act]'),function(x){return !x.disabled});var bt=bs[bs.length-1];if(bt){e.preventDefault();bt.click();return}}
  if(!/^Arrow(Left|Right|Up|Down)$/.test(k))return;
  /* arrows inside a row of choices (Expense / Income / Transfer, Funds / Budgets ...) */
  var sg=t&&t.closest&&t.closest('.seg');
  if(sg&&tag==='BUTTON'&&(k==='ArrowLeft'||k==='ArrowRight')){var bb=[].filter.call(sg.querySelectorAll('button'),vis),ix=bb.indexOf(t),nx=bb[ix+(k==='ArrowRight'?1:-1)];if(nx){e.preventDefault();var scope=open&&sh.contains(sg)?sh:document,sgs=[].slice.call(scope.querySelectorAll('.seg')),si=sgs.indexOf(sg),ni=ix+(k==='ArrowRight'?1:-1);nx.click();setTimeout(function(){var g2=scope.querySelectorAll('.seg')[si],b2=g2&&[].filter.call(g2.querySelectorAll('button'),vis)[ni];if(b2)b2.focus()},60)}return}
  /* inside a sheet: Up/Down go field to field, Left/Right move inside a field */
  if(open&&sh){var inSh=t&&sh.contains(t),stops=shStops(sh);if(!stops.length)return;
    if(!inSh){e.preventDefault();var f0=stops[0].rep;if(f0)f0.focus();return}
    var si=-1;stops.forEach(function(x,ix){if(x.els.indexOf(t)>=0)si=ix});
    var vert=(k==='ArrowDown'||k==='ArrowUp'),fwd=(k==='ArrowDown'||k==='ArrowRight');
    if(vert){
      if(tag==='TEXTAREA'&&!((k==='ArrowDown'&&t.selectionStart===t.value.length)||(k==='ArrowUp'&&t.selectionEnd===0)))return;
      var ns2=stops[si+(fwd?1:-1)];e.preventDefault();if(ns2&&ns2.rep){ns2.rep.focus();if(ns2.rep.tagName==='INPUT'&&/^(text|number|search|tel|email)$/.test(ns2.rep.type||'text'))try{ns2.rep.select()}catch(x){}}return}
    /* Left / Right */
    if(tag==='SELECT'){var ns=t.selectedIndex+(fwd?1:-1);if(ns>=0&&ns<t.options.length){t.selectedIndex=ns;t.dispatchEvent(new Event('change',{bubbles:true}));t.dispatchEvent(new Event('input',{bubbles:true}))}e.preventDefault();return}
    if(tag==='INPUT'||tag==='TEXTAREA')return;/* caret / date parts move natively */
    if(tag==='BUTTON'&&si>=0){var els=stops[si].els,ei=els.indexOf(t),nb=els[ei+(fwd?1:-1)];e.preventDefault();if(nb)nb.focus();return}
    e.preventDefault();return}
  if(open||typing||tag==='SELECT')return;
  /* the side or bottom bar: arrows switch screen */
  var tb=t&&t.closest&&t.closest('.tabbar');if(tb&&tag==='BUTTON'){var tbs=[].filter.call(tb.querySelectorAll('button:not(.plus)'),vis),ti=tbs.indexOf(t);if(ti>=0){if(k==='ArrowLeft'||k==='ArrowRight'){var ssb=document.querySelector('.wrap .seg[aria-label=Section]'),act=false;if(ssb){var sb2=[].filter.call(ssb.querySelectorAll('button'),vis),cu=sb2.findIndex(shPressed),nx3=sb2[cu+(k==='ArrowRight'?1:-1)];if(cu>=0&&nx3){nx3.click();act=true}}if(!act){var mb2=[].filter.call(document.querySelectorAll(k==='ArrowLeft'?'[data-act="sm-prev"],[data-act="mprev"],[data-act="rprev"]':'[data-act="sm-next"],[data-act="mnext"],[data-act="rnext"]'),function(x){return !x.disabled&&vis(x)})[0];if(mb2)mb2.click()}e.preventDefault();setTimeout(function(){var t4=[].filter.call(document.querySelectorAll('.tabbar button:not(.plus)'),vis)[ti];if(t4)t4.focus({preventScroll:true})},70);return}var d2=(k==='ArrowDown')?1:-1,tn=tbs[ti+d2];if(tn){e.preventDefault();tn.click();setTimeout(function(){var t3=[].filter.call(document.querySelectorAll('.tabbar button:not(.plus)'),vis)[ti+d2];if(t3)t3.focus()},60)}}return}
  /* left and right change the month where there is a month switcher */
  if((k==='ArrowLeft'||k==='ArrowRight')&&(!t||t===document.body||tag==='MAIN'||tag==='DIV'||tag==='SECTION')){var ss=document.querySelector('.wrap .seg[aria-label=Section]');if(ss){var sbs=[].filter.call(ss.querySelectorAll('button'),vis),cur=sbs.findIndex(function(x){return x.getAttribute('aria-pressed')==='true'||x.getAttribute('aria-selected')==='true'||x.getAttribute('aria-current')||x.classList.contains('on')||x.classList.contains('active')}),nx2=sbs[cur+(k==='ArrowRight'?1:-1)];if(cur>=0&&nx2){e.preventDefault();nx2.click();setTimeout(function(){var g=document.querySelector('.wrap .seg[aria-label=Section]'),bb2=g&&[].filter.call(g.querySelectorAll('button'),vis)[cur+(k==='ArrowRight'?1:-1)];if(bb2)bb2.focus()},60);return}}}
  if(k==='ArrowLeft'||k==='ArrowRight'){var sel=k==='ArrowLeft'?'[data-act="sm-prev"],[data-act="mprev"],[data-act="rprev"]':'[data-act="sm-next"],[data-act="mnext"],[data-act="rnext"]';var mb=[].filter.call(document.querySelectorAll(sel),function(x){return !x.disabled&&vis(x)})[0];if(mb){e.preventDefault();mb.click()}}
});
$('#scrim').addEventListener('click',function(e){if(e.target.id==='scrim')closeSheet()});
['gesturestart','gesturechange','gestureend'].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault()})});
(window.__libReady||Promise.resolve(true)).then(function(){boot()});
/* v55: a field you move into is never hidden behind the sticky Save bar */
document.addEventListener('focusin',function(e){try{var el=e.target,sh=document.getElementById('sheet');if(!sh||!el||!sh.contains(el)||el.closest('.savebar'))return;var bar=sh.querySelector('.savebar');if(!bar)return;
  var r=el.getBoundingClientRect(),b=bar.getBoundingClientRect();if(r.bottom>b.top-8&&r.top<b.bottom)setTimeout(function(){try{el.scrollIntoView({block:'center'})}catch(x){}},0)}catch(x){}});
})();

function busyFree(){document.querySelectorAll('#sheet [data-busy]').forEach(function(b){b.disabled=false;b.textContent=b.getAttribute('data-busy');b.removeAttribute('data-busy')})}
try{document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#sheet .btn.primary[data-act]');if(!b)return;var a=b.getAttribute('data-act');
  if(!(/-save$/.test(a)||a==='save-acc'/* v145: account form too, so a double tap makes one account */||a==='loan-pay'||a==='person-pay'||a==='rec-post')||a==='save-tx'||a==='inv-save'||a==='bk-save')return;
  setTimeout(function(){if(!b.isConnected||b.disabled)return;b.setAttribute('data-busy',b.textContent);b.disabled=true;b.textContent='Saving…';setTimeout(busyFree,20000)},0)},true)}catch(e){}
try{new MutationObserver(function(ms){ms.forEach(function(m){var t=m.target.nodeType===3?m.target.parentNode:m.target;if(t&&t.classList&&t.classList.contains('err')&&t.textContent){busyFree();if(t.scrollIntoView)t.scrollIntoView({block:'nearest',behavior:'smooth'})}})}).observe(document.body,{childList:true,characterData:true,subtree:true})}catch(e){}

try{document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.tabbar button:not(.plus),.seg button');if(!b||(e.detail===0)||b.closest('#sheet'))return;var tb=b.closest('.tabbar'),sg=b.closest('.seg');
  var grp=tb?[].slice.call(document.querySelectorAll('.tabbar')):[].slice.call(document.querySelectorAll('.wrap .seg')),gi=grp.indexOf(tb||sg),bi=[].indexOf.call((tb||sg).querySelectorAll(tb?'button:not(.plus)':'button'),b);if(gi<0||bi<0)return;
  setTimeout(function(){var g2=(tb?document.querySelectorAll('.tabbar'):document.querySelectorAll('.wrap .seg'))[gi],b2=g2&&g2.querySelectorAll(tb?'button:not(.plus)':'button')[bi];if(b2&&document.activeElement!==b2&&(!document.activeElement||document.activeElement===document.body))b2.focus({preventScroll:true})},80)},true)}catch(e){}
