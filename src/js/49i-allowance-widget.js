/* v181: the allowance widget. A small widget on the iPhone (the Scriptable app): a glass of gold that goes down as the allowance is spent.
   The app keeps this month's allowance and what is left in settings.widget ({key,on,m,a,left,cur}); the widget asks the database function
   allowance_widget (database/32-allowance-widget.sql) with its own key and gets only that. The widget itself is in widget/. */
var WG_SQL="-- AEKSION v181: the allowance widget (a glass of gold on the iPhone).\n-- One new box in your settings holds this month's allowance and what is left. The widget's own key can read only that:\n-- never entries, accounts, balances or names. Safe to run more than once.\nalter table public.settings add column if not exists widget jsonb;\nalter table public.settings add column if not exists widget_seen timestamptz;\ncreate or replace function public.allowance_widget(p_key text) returns json\nlanguage plpgsql volatile security definer set search_path = '' as $$\ndeclare u uuid; w jsonb;\nbegin\n  if p_key is null or length(p_key) <> 48 then return null; end if;\n  select s.user_id, s.widget into u, w from public.settings s where s.widget->>'key' = p_key limit 1;\n  if u is null then return null; end if;\n  update public.settings s set widget_seen = now() where s.user_id = u and (s.widget_seen is null or s.widget_seen < now() - interval '5 minutes');\n  if coalesce(w->>'on', 'true') = 'false' then return json_build_object('on', false); end if;\n  return json_build_object('on', true, 'm', w->>'m', 'a', w->'a', 'left', w->'left', 'cur', w->>'cur');\nend $$;\nrevoke all on function public.allowance_widget(text) from public;\ngrant execute on function public.allowance_widget(text) to anon, authenticated;\n\nnotify pgrst, 'reload schema';\n";
function wgMap(){var w=S.settings&&S.settings.widget;return w&&typeof w==='object'&&!Array.isArray(w)?w:{}}
function wgReady(){return !!S.settings&&S.settings.widget!==undefined}
function wgOn(){return wgMap().on!==false}
/* the same numbers as the Monthly allowance card on Home */
function wgNow(){var m=today().slice(0,7),a=allowFor(m);return {m:m,a:a,left:a?r2(a-monthStats(m).spent):0,cur:alCur()}}
var wgT=null,wgBusy=false,wgRe=0;
function wgSync(){clearTimeout(wgT);wgT=setTimeout(wgPush,1200)}
async function wgPush(){if(wgBusy||S.offline||!S.ready||!S.session||!wgReady()||!wgMap().key||!wgOn())return;
  var w=wgMap(),n=wgNow();if(['m','a','left','cur'].every(function(k){return w[k]===n[k]}))return;
  /* a screen left open for long may not know entries made on another device: read them first */
  if(!S.loadedAt||Date.now()-S.loadedAt>600000){if(Date.now()-wgRe>60000){wgRe=Date.now();softRefresh()}return}
  wgBusy=true;try{await saveSettings({widget:Object.assign({},w,n)})}catch(e){}wgBusy=false}
function wgLink(){var k=wgMap().key;return k?'scriptable:///run/AEKSION%20Allowance?key='+encodeURIComponent(k):''}
var WG_LV={gold:[100,96,92,88,84,80,76,72,68,64,60,56,52,48,44,40,36,32,28,24],silver:[0,3,5,8,11,14,17,20],red:[3,6,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100]};
function wgBall(n){if(!(n.a>0)||!n.left)return 'silver-0';var p=Math.abs(n.left)/n.a*100,k=n.left<0?'red':p<=20?'silver':'gold';return k+'-'+WG_LV[k].filter(function(x){return x>0}).reduce(function(b,x){return Math.abs(x-p)<Math.abs(b-p)?x:b})}
/* emerald one day, ivory the next: the same rule as in widget/script.js */
function wgLook(){var q=today().split('-');return Math.round(Date.UTC(+q[0],+q[1]-1,+q[2])/864e5)%2?'ivory':'emerald'}
function wgPic(){var n=wgNow(),off=!wgOn(),v=Math.abs(n.left),t=off?'Turned off':n.a>0?'<b>'+money(v,n.cur,v>0&&v<1?2:0,true)+'</b> <small>'+(n.left<0?'over':'left')+'</small>':'Set allowance';
  return '<div class="wg-pic '+wgLook()+(off?' off':'')+(n.left<0&&!off?' over':'')+'" role="img" aria-label="The widget now"><img src="widget/v1/'+wgLook()+'.jpg" alt=""><img src="widget/v1/'+(off?'silver-0':wgBall(n))+'.png" alt=""><span>'+t+'</span></div>'}
async function wgLoad(){if(S.offline)return;try{var r=await sb.from('settings').select('*');if(r.error)throw r.error;var row=r.data&&r.data[0];if(row)S.settings=Object.assign({},S.settings||{},row)}catch(e){}
  if(wgReady()&&!wgMap().key){var a=new Uint8Array(24);crypto.getRandomValues(a);try{await saveSettings({widget:Object.assign({on:true,key:Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2)}).join('')},wgNow())})}catch(e){}}
  if(!S.wgFile){try{var f=await fetch('widget/AEKSION-Allowance.js'),t=f.ok?await f.text():'';if(/^\/\/ AEKSION Allowance/.test(t))S.wgFile=t}catch(e){}}}
function wgSeen(){var s=S.settings&&S.settings.widget_seen;if(!s)return '';var d=new Date(s),k=d.toLocaleDateString('en-CA');return (k===today()?'today':fmtDay(k))+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function wgHtml(){var on=wgOn(),seen=wgSeen(),rdy=wgReady()&&!!wgLink(),L='<ol class="sm cap-steps" style="padding-left:18px;line-height:1.55;margin:6px 0 10px">';
  return '<h2>Allowance widget</h2><p class="sm muted">A glass of gold on your iPhone that goes down as you spend. At 20% or less it turns silver. If you go over, it fills with red.</p>'+wgPic()+
   (!wgReady()?'<div class="note"><span><b>One small step.</b> It lets the widget read your allowance, and nothing else. Tap Copy setup script, then in Supabase open SQL Editor, New query, paste and Run. Then tap I did it.</span></div><div class="actions"><button class="btn primary" data-act="wg-sql">Copy setup script</button><button class="btn" data-act="wg-retry">I did it</button></div>':
    '<div class="seg" role="group" aria-label="Allowance widget"><button data-act="wg-set" data-v="on" aria-pressed="'+on+'">On</button><button data-act="wg-set" data-v="off" aria-pressed="'+!on+'">Off</button></div>')+
   '<div class="err" id="wg-err" role="alert"></div>'+
   (rdy?'<p class="cc-stat'+(seen?' ok':'')+'" role="status"><span aria-hidden="true">'+(seen?'✓':'')+'</span>'+(seen?'<b>Connected</b> · last updated '+esc(seen):'<b>Not connected yet</b>')+'</p>'+
    '<h2>1. The widget file</h2>'+L+'<li>Tap <b>Copy widget code</b>.</li><li>In Scriptable tap <b>+</b>, paste, and name it exactly <b>AEKSION Allowance</b>. For an update, open the old one, select all and paste over it.</li></ol><div class="actions"><button class="btn" data-act="wg-copy">Copy widget code</button></div>'+
    '<h2>2. Connect it</h2><p class="sm muted">It opens Scriptable, connects and downloads the pictures. Do this with internet. Needed once.</p><a class="btn'+(seen?'':' primary')+'" id="wg-link" href="'+esc(wgLink())+'">'+(seen?'Connect again':'Connect the widget')+'</a>'+
    '<h2>3. Put it on your screen</h2>'+L+'<li>Swipe right on the Home Screen. Hold an empty place, tap <b>Edit</b>, then <b>Add Widget</b>.</li><li>Choose <b>Scriptable</b>, the small size, and add it.</li><li>Hold the new widget, tap <b>Edit Widget</b>, and choose Script: <b>AEKSION Allowance</b>. Set When Interacting to <b>Run Script</b>, so a tap updates it.</li><li>The colour changes every day, green then ivory. To keep one, type <b>emerald</b> or <b>ivory</b> in Parameter.</li></ol>'+
    '<div class="note"><span><b>Who can see it.</b> That page can open on a locked iPhone. To stop it: iPhone Settings, Face ID & Passcode, turn off <b>Today View and Search</b>.</span></div>'+
    '<p class="sm muted">iPhone decides when a widget updates, usually every 15 minutes or more. Tap the widget to update it now. Payments still in To review are not counted until you accept them.</p>':'')+
   '<div class="actions"><button class="btn" data-act="close">Close</button></div>'}
function wgCard(){return '<div class="card stackf"><h2>Allowance widget</h2><p class="sm muted">A glass of gold on your iPhone that shows what is left of this month\u2019s allowance.</p><div class="actions"><button class="btn" data-act="wg-open">'+(wgReady()&&wgMap().key?'Open'+(wgOn()?'':' · Off'):'Set up')+'</button></div></div>'}
function wgShown(){return document.querySelector('#sheet .wg-pic')}
async function wgRefresh(){var st=function(){var w=wgMap();return JSON.stringify([wgReady(),w.key,w.on,wgSeen(),!!S.wgFile])},was=st();await wgLoad();if(st()===was||!wgShown())return;var y=$('#sheet').scrollTop;showSheet(wgHtml());$('#sheet').scrollTop=y}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&wgShown())wgRefresh()});
Object.assign(BACT,{'wg-open':function(){if(S.offline){toast('You are offline. Try again when you have internet.');return}showSheet(wgHtml());wgRefresh()},
 'wg-sql':function(){capCopy(WG_SQL,'Copied. Now paste it in Supabase.')},
 'wg-retry':async function(){await wgLoad();if(!wgShown())return;if(wgReady()&&wgMap().key){showSheet(wgHtml());render();toast('Ready. Now copy the widget code.')}else $('#wg-err').textContent='Not ready yet. Check that the script ran without a red error, wait a few seconds and try again.'},
 'wg-set':async function(t){var on=t.dataset.v==='on';if(on===wgOn())return;t.disabled=true;try{await saveSettings({widget:Object.assign({},wgMap(),on?wgNow():{m:'',a:0,left:0},{on:on})});if(wgShown())showSheet(wgHtml());render();toast(on?'The widget is on.':'The widget is off.')}catch(e){t.disabled=false;var er=$('#wg-err');if(er)er.textContent=friendly(e)}},
 'wg-copy':function(){if(S.wgFile)capCopy(S.wgFile,'Widget code copied');else toast('Could not get the widget code. Check your internet and open this again.')}});
