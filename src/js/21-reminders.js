/* ---------- v14 reminders ---------- */
var VAPID_PUBLIC='BPjAXZrn1k5RCXqpwL23-sUP7MRKth_GWApAmwh8q5L9tW_Q0L0X_LeTrBJfBs57oYp51CqG4KW-7h38UloLSu8';
var PUSH_SQL="-- AEKSION: reminders setup (run once in Supabase SQL Editor)\ncreate table if not exists push_prefs (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,\n  bills boolean not null default true,\n  owed boolean not null default true,\n  budget boolean not null default true,\n  daily boolean not null default false,\n  monthend boolean not null default true,\n  daily_time text not null default '21:00',\n  tz text not null default 'Asia/Dubai',\n  last_sent jsonb not null default '{}'::jsonb,\n  created_at timestamptz not null default now()\n);\ncreate table if not exists push_subscriptions (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  endpoint text not null unique,\n  p256dh text not null,\n  auth text not null,\n  user_agent text,\n  created_at timestamptz not null default now()\n);\nalter table push_prefs add column if not exists backup boolean not null default true;\nalter table push_prefs add column if not exists backup_time text not null default '21:00';\nalter table push_prefs add column if not exists last_backup text;\nalter table push_prefs enable row level security;\nalter table push_subscriptions enable row level security;\ndrop policy if exists \"owner only\" on push_prefs;\ndrop policy if exists \"owner only\" on push_subscriptions;\ncreate policy \"owner only\" on push_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\ncreate policy \"owner only\" on push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\nrevoke all on push_prefs from anon;\nrevoke all on push_subscriptions from anon;\ngrant select, insert, update, delete on push_prefs to authenticated;\ngrant select, insert, update, delete on push_subscriptions to authenticated;\n";
var RM={prefs:null,sub:null,ok:true,busy:false,note:''};
var RM_KEYS=[['bills','Bills due','Before a bill or subscription is due'],['owed','Money owed','Loans you gave or took that are due or late'],['budget','Budget warnings','When a category reaches 80% and 100% of its budget'],['daily','Daily check','Asks if you logged today (you choose the time)'],['monthend','Month end','When last month\u2019s statement is ready'],['backup','Backup day','On the last day of the month, if you have not backed up that month']];
function pushSupported(){return !!(navigator.serviceWorker&&window.PushManager&&window.Notification)}
function isIos(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function isStandalone(){return navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)}
function u8FromB64u(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var r=atob(s),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function registerSW(){if(navigator.serviceWorker&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(function(){})}
function rmTz(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Dubai'}catch(e){return 'Asia/Dubai'}}
async function rmLoad(){
  var r=await sb.from('push_prefs').select('*');
  if(r.error){if(r.error.code==='42P01'||/does not exist|schema cache/i.test(r.error.message||'')){RM.ok=false;RM.prefs=null;RM.sub=null;return}throw r.error}
  RM.ok=true;RM.prefs=r.data&&r.data[0]||null;
  if(!RM.prefs){var u=await sb.from('push_prefs').upsert({user_id:S.session.user.id,tz:rmTz()}).select();if(u.error)throw u.error;RM.prefs=u.data[0]}
  else if(RM.prefs.tz!==rmTz()){var p=await sb.from('push_prefs').update({tz:rmTz()}).eq('id',RM.prefs.id).select();if(!p.error&&p.data&&p.data[0])RM.prefs=p.data[0]}
  try{var lbk0=lsGet(lbKey());if(RM.prefs&&RM.prefs.last_backup&&(!lbk0||RM.prefs.last_backup>lbk0))lsSet(lbKey(),RM.prefs.last_backup)}catch(e){}
  try{var lbk=lsGet(lbKey());if(RM.prefs&&RM.prefs.backup!==undefined&&lbk&&(RM.prefs.last_backup||'')<lbk){var q=await sb.from('push_prefs').update({last_backup:lbk}).eq('id',RM.prefs.id).select();if(!q.error&&q.data&&q.data[0])RM.prefs=q.data[0]}}catch(e){}
  RM.sub=null;
  if(pushSupported()&&window.Notification.permission==='granted'){try{var reg=await navigator.serviceWorker.getRegistration();RM.sub=reg?await reg.pushManager.getSubscription():null}catch(e){}}}
function rmStatus(){
  if(!pushSupported())return isIos()&&!isStandalone()?'<div class="note"><span><b>One more step on iPhone.</b> Tap the Share button in Safari, choose <b>Add to Home Screen</b>, then open the app from that new icon and come back here. This needs iOS 16.4 or newer.</span></div>':'<div class="note"><span>This browser cannot show reminders.</span></div>';
  if(window.Notification.permission==='denied')return '<div class="note bad"><span><b>Notifications are blocked.</b> Turn them on for this app in your phone\u2019s Settings, then come back.</span></div>';
  if(RM.sub)return '<div class="note info"><span><b>On.</b> This phone will get the reminders you switch on below.</span></div>';
  return '<div class="note"><span>Reminders are <b>off</b> on this phone.</span></div>'}
function rmHtml(){
  if(!RM.ok)return '<h2>Reminders</h2><div class="stackf"><p class="sm">Reminders need two new tables in your database. It takes about a minute:</p><ol class="sm steps"><li>Tap <b>Copy setup script</b>.</li><li>Open Supabase, then <b>SQL Editor</b>, then <b>New query</b>.</li><li>Paste, then tap <b>Run</b>. It should say Success.</li><li>Come back and tap <b>I did it</b>.</li></ol><div class="actions"><button class="btn primary" data-act="rm-copy">Copy setup script</button><button class="btn" data-act="rm-retry">I did it</button></div><button class="btn" data-act="close">Close</button></div>';
  var p=RM.prefs||{},h='<h2>Reminders</h2><div class="stackf">'+rmStatus();
  var can=pushSupported()&&window.Notification.permission!=='denied';
  if(can&&!RM.sub)h+='<button class="btn primary" data-act="rm-on"'+(RM.busy?' disabled':'')+'>'+(RM.busy?'Turning on\u2026':'Turn on reminders on this phone')+'</button>';
  h+='<div class="lbl">What to remind me about</div>';
  if(p.backup===undefined)h+='<div class="note"><span><b>One small step for the backup reminder.</b> Tap <b>Copy setup script</b>, run it in Supabase (SQL Editor, New query, paste, Run), then come back and tap <b>I did it</b>.</span></div><div class="actions"><button class="btn" data-act="rm-copy">Copy setup script</button><button class="btn" data-act="rm-retry">I did it</button></div>';
  h+=RM_KEYS.filter(function(k){return k[0]!=='backup'||p.backup!==undefined}).map(function(k){return '<div class="row" style="align-items:center"><div style="flex:1;min-width:0"><b>'+k[1]+'</b><div class="sm muted">'+k[2]+'</div></div><button class="chip" data-act="rm-tog" data-k="'+k[0]+'" aria-pressed="'+(!!p[k[0]])+'">'+(p[k[0]]?'On':'Off')+'</button></div>'}).join('');
  h+='<div class="field"><label for="rm-time">Daily check time</label><input type="time" id="rm-time" data-rm="time" value="'+esc(p.daily_time||'21:00')+'"></div>'+(p.backup!==undefined?'<div class="field"><label for="rm-btime">Backup reminder time</label><input type="time" id="rm-btime" data-rm="btime" value="'+esc(p.backup_time||'21:00')+'"></div>':'');
  if(RM.note)h+='<p class="sm" id="rm-note">'+esc(RM.note)+'</p>';
  h+='<p class="sm muted">These are gentle nudges, not alarms. iPhone sometimes delays them by a few minutes.</p>';
  h+='<div class="actions">'+(RM.sub?'<button class="btn" data-act="rm-test">Send test</button><button class="btn" data-act="rm-off">Turn off on this phone</button>':'')+'<button class="btn" data-act="close">Close</button></div></div>';
  return h}
function rmDraw(){if(!$('#scrim').hidden)$('#sheet').innerHTML=rmHtml()}
async function openReminders(){RM.note='';showSheet('<h2>Reminders</h2><p class="muted">Loading\u2026</p>');
  try{await rmLoad();rmDraw()}catch(e){showSheet('<h2>Reminders</h2><p class="err">'+esc(friendly(e))+'</p><button class="btn" data-act="close">Close</button>')}}
async function rmOn(){
  if(RM.busy)return;RM.busy=true;RM.note='';rmDraw();
  try{
    var perm=await window.Notification.requestPermission();
    if(perm!=='granted'){RM.note=perm==='denied'?'Notifications were not allowed.':'No answer given, so reminders stay off.';return}
    var reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;reg=(await navigator.serviceWorker.getRegistration())||reg;
    var sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8FromB64u(VAPID_PUBLIC)});
    var j=sub.toJSON();
    await sb.from('push_subscriptions').delete().eq('endpoint',j.endpoint);
    var r=await sb.from('push_subscriptions').insert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,user_agent:(navigator.userAgent||'').slice(0,200)}).select();
    if(r.error)throw r.error;
    RM.sub=sub;RM.note='Done. Tap Send test to check it works.'}
  catch(e){RM.note='Could not turn on: '+friendly(e)}
  finally{RM.busy=false;rmDraw()}}
async function rmOff(){
  try{var reg=await navigator.serviceWorker.getRegistration(),sub=reg&&await reg.pushManager.getSubscription();
    if(sub){var ep=sub.endpoint;await sub.unsubscribe();await sb.from('push_subscriptions').delete().eq('endpoint',ep)}
    RM.sub=null;RM.note='Reminders are off on this phone.'}
  catch(e){RM.note='Could not turn off: '+friendly(e)}
  rmDraw()}
async function rmTog(k){
  var p=RM.prefs;if(!p)return;var v=!p[k];p[k]=v;rmDraw();
  var r=await sb.from('push_prefs').update((function(o){o[k]=v;return o})({})).eq('id',p.id).select();
  if(r.error||!r.data||!r.data.length){p[k]=!v;RM.note='Could not save that. Try again.';rmDraw()}}
async function rmTime(v){
  var p=RM.prefs;if(!p||!/^\d\d:\d\d$/.test(v))return;var old=p.daily_time;p.daily_time=v;
  var r=await sb.from('push_prefs').update({daily_time:v}).eq('id',p.id).select();
  if(r.error||!r.data||!r.data.length){p.daily_time=old;RM.note='Could not save the time.';rmDraw()}else toast('Time saved')}
async function rmBTime(v){
  var p=RM.prefs;if(!p||!/^\d\d:\d\d$/.test(v))return;var old=p.backup_time;p.backup_time=v;
  var r=await sb.from('push_prefs').update({backup_time:v}).eq('id',p.id).select();
  if(r.error||!r.data||!r.data.length){p.backup_time=old;RM.note='Could not save the time.';rmDraw()}else toast('Time saved')}
async function rmTest(){
  RM.note='Sending\u2026';rmDraw();
  try{var tok=(await sb.auth.getSession()).data.session.access_token;
    var r=await fetch(SUPABASE_URL+'/functions/v1/send-reminders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok,apikey:SUPABASE_KEY},body:JSON.stringify({test:true})});
    var j={};try{j=await r.json()}catch(e){}
    if(r.status===404)RM.note='The reminder function is not set up in Supabase yet (setup step 3).';
    else if(!r.ok)RM.note='Could not send: '+(j.error||('error '+r.status));
    else RM.note=j.sent?'Sent. It should appear in a few seconds.':'Nothing was delivered. Try turning reminders off and on again.'}
  catch(e){RM.note='Could not reach Supabase. Check your internet.'}
  rmDraw()}
function rmCopy(){var done=function(){toast('Copied. Now paste it in Supabase.')};
  var fb=function(){showSheet('<h2>Setup script</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea id="sqlbox" readonly rows="10" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(PUSH_SQL)+'</textarea><button class="btn" data-act="rm-open">Back</button>');var t=$('#sqlbox');if(t){t.focus();t.select()}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(PUSH_SQL).then(done,fb);else fb()}
var ZACT={'hero-info':function(t){var n=$('#hero-note');
  if(t&&t.closest&&t.closest('.wl')){showSheet('<h2>Cash in hand</h2><p class="muted">'+(n?n.innerHTML:'')+'</p><div class="actions"><button class="btn" data-act="close">Close</button></div>');return}/* (i) on the wallet */
  if(!n)return;n.hidden=!n.hidden;t.setAttribute('aria-expanded',String(!n.hidden))},reminders:function(){openReminders()},'rm-open':function(){openReminders()},'rm-on':function(){rmOn()},'rm-off':function(){rmOff()},'rm-test':function(){rmTest()},'rm-tog':function(t){rmTog(t.dataset.k)},'rm-copy':function(){rmCopy()},'rm-retry':function(){openReminders()}};
document.addEventListener('change',function(e){var t=e.target;if(t&&t.dataset&&t.dataset.rm==='time')rmTime(t.value);if(t&&t.dataset&&t.dataset.rm==='btime')rmBTime(t.value)});

