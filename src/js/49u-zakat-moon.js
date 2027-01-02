/* v202: the zakat date and its moon. He enters the Islamic day and month once; the app works out the normal date of every year (Umm al-Qura calendar), and he can move it by one day after the moon is seen.
   Kept in the allowance map under "_zk": {d:day, m:month, a:{Islamic year: -1 or 1}}. The moon starts from nothing just after the zakat day and is full on the next one, with the real shapes of a real month.
   Pictures: pics/moon/g0 to g100 (gold, here) and widget/moon/s0 to s100 (silver, on the iPhone), made from NASA's moon map with pics/art/moon.py. The app never works out the zakat itself. */
var HJ_M=['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Ula','Jumada al-Akhira','Rajab','Shaban','Ramadan','Shawwal','Dhu al-Qadah','Dhu al-Hijjah'],HJ_F;
function isoAdd(d,n){var x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function hjFmt(){if(HJ_F===undefined){HJ_F=null;try{var f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});if(f.resolvedOptions().calendar==='islamic-umalqura')HJ_F=f}catch(e){}}return HJ_F}
/* the same calendar by plain counting, for a browser that does not know Umm al-Qura: at most a day or two away, and a start for the search */
function hjCount(y,m,d){var n=d+Math.ceil(29.5*(m-1))+(y-1)*354+Math.floor((3+11*y)/30)+1948439-2440588;return new Date(n*864e5+432e5).toISOString().slice(0,10)}
function hjOf(iso){var f=hjFmt();if(f){var o={};f.formatToParts(new Date(iso+'T12:00:00Z')).forEach(function(p){o[p.type]=parseInt(p.value,10)});return {y:o.year,m:o.month,d:o.day}}
  var y=Math.floor((new Date(iso+'T12:00:00Z')/864e5+2440588-1948439)/354.367)+2;while(hjCount(y,1,1)>iso)y--;var m=12;while(m>1&&hjCount(y,m,1)>iso)m--;return {y:y,m:m,d:Math.round((new Date(iso)-new Date(hjCount(y,m,1)))/864e5)+1}}
/* the normal date of an Islamic one. The 30th of a month with 29 days is its 29th */
function hjTo(y,m,d){var s=hjCount(y,m,1);if(hjFmt()){for(var k=-5;k<=5;k++){var t=isoAdd(s,k),h=hjOf(t);if(h.y===y&&h.m===m&&h.d===1){s=t;break}}}var r=isoAdd(s,d-1);return d>29&&hjOf(r).m!==m?isoAdd(r,-1):r}
function zkSet(){var z=allowMap()._zk;return z&&z.d>=1&&z.d<=30&&z.m>=1&&z.m<=12?z:null}
function zkOn(z,y){return isoAdd(hjTo(y,z.m,z.d),((z.a||{})[y]|0))}
/* the next zakat day, today included */
function zkNext(){var z=zkSet();if(!z)return null;var t=today(),y=hjOf(t).y-1;while(zkOn(z,y)<t)y++;var d=zkOn(z,y),p=zkOn(z,y-1),gap=function(a,b){return Math.round((new Date(b)-new Date(a))/864e5)};return {iso:d,y:y,days:gap(t,d),len:gap(p,d),z:z}}
function zkLev(x){return x.days===0?100:Math.max(0,Math.min(98,2*Math.round((1-x.days/x.len)*50)))}
function zkName(x){return x.z.d+' '+HJ_M[x.z.m-1]+' '+x.y}
function zkDay(iso){return fmtDay(iso).replace(/ \d{4}$/,'')+' '+iso.slice(0,4)}
function zkMoon(x,act){return '<'+(act?'button data-act="zakat"':'div')+' class="zkm"><img src="pics/moon/g'+zkLev(x)+'.webp" alt="" width="420" height="420"><span class="zkm-t"><small>Zakat</small><strong>'+(x.days===0?'Today':x.days===1?'Tomorrow':'In '+x.days+' days')+'</strong><b>'+esc(zkDay(x.iso))+'</b><span>'+esc(zkName(x))+'</span>'+(act?'<em>See your zakat numbers ›</em>':'')+'</span></'+(act?'button':'div')+'>'}
/* on Home from 30 days before, until the day. Not in Guest mode: the date is private */
function homeZakat(){if(S.gmIn)return '';var x=zkNext();return x&&x.days<=30?zkMoon(x,true):''}
function zkDateCard(){if(!allowReady())return '';var x=zkNext();
  if(!x)return '<div class="card stackf" id="zkd"><h2>Your zakat date</h2><p class="sm muted">Enter the Islamic date once. The app then shows the normal date every year, and a moon on Home one month before.</p>'+zkFields(1,9)+'<div class="err" id="zkd-err" role="alert"></div><button class="btn primary" data-act="zkd-save">Save the date</button></div>';
  var a=(x.z.a||{})[x.y]|0;
  return '<div id="zkd">'+zkMoon(x)+'<div class="actions"><button class="btn" data-act="zkd-adj" data-v="-1"'+(a<0?' disabled':'')+'>One day earlier</button><button class="btn" data-act="zkd-adj" data-v="1"'+(a>0?' disabled':'')+'>One day later</button></div><p class="sm muted">'+(a?'Moved one day '+(a>0?'later':'earlier')+' for this year.':'From the Umm al-Qura calendar. If the moon is seen a day earlier or later, move it here. It changes only this year.')+'</p><div class="actions"><button class="btn" data-act="zkd-form">Change the date</button><button class="btn" data-act="mw-open">Moon widget</button></div></div>'}
function zkFields(d,m){var o='',q='';for(var i=1;i<=30;i++)o+='<option value="'+i+'"'+(i===d?' selected':'')+'>'+i+'</option>';HJ_M.forEach(function(n,k){q+='<option value="'+(k+1)+'"'+(k+1===m?' selected':'')+'>'+n+'</option>'});
  return '<div class="two"><div class="field"><label for="zkd-d">Islamic day</label><select id="zkd-d">'+o+'</select></div><div class="field"><label for="zkd-m">Islamic month</label><select id="zkd-m">'+q+'</select></div></div>'}
function openZkDate(){var z=zkSet()||{d:1,m:9};showSheet('<h2>Your zakat date</h2><p class="sm muted">The Islamic day and month. It comes back every Islamic year.</p>'+zkFields(z.d,z.m)+'<div class="err" id="zkd-err" role="alert"></div><div class="actions"><button class="btn" data-act="zakat">Cancel</button><button class="btn primary" data-act="zkd-save">Save</button></div><button class="btn danger" data-act="zkd-del">Remove the date</button>')}
async function zkPut(z,say,btn){var mp=Object.assign({},allowMap());if(z)mp._zk=z;else delete mp._zk;btn.disabled=true;try{await saveSettings({allowance:mp});render();openZakat();toast(say)}catch(e){btn.disabled=false;var er=$('#zkd-err');if(er)er.textContent=friendly(e);else toast(friendly(e))}}

/* ---------- the widget: a silver moon and the date, nothing else. It needs no database step: the connect link carries the dates of the next years ---------- */
function mwDates(){var x=zkNext(),l=[];if(x)for(var y=x.y-1;y<x.y+12;y++)l.push(zkOn(x.z,y));return l}
function mwLink(){return 'scriptable:///run/AEKSION%20Moon?d='+mwDates().map(function(d){return d.replace(/-/g,'')}).join('.')}
async function mwLoad(){if(S.mwFile)return;try{var f=await fetch('widget/AEKSION-Moon.js'),t=f.ok?await f.text():'';if(/^\/\/ AEKSION Moon/.test(t))S.mwFile=t}catch(e){}}
function openMoonW(){var x=zkNext();if(!x){openZakat();return}mwLoad();var L='<ol class="sm cap-steps" style="padding-left:18px;line-height:1.55;margin:6px 0 10px">';
  showSheet('<h2>Moon widget</h2><p class="sm muted">A silver moon that grows through the year and is full on your zakat day. It shows only the date, so nobody knows what it is for.</p><div class="mw-pic" role="img" aria-label="The widget now"><img src="widget/moon/s'+zkLev(x)+'.jpg" alt=""><span>'+esc(tkDay(x.iso,true))+'</span></div>'+
   '<h2>1. The widget file</h2>'+L+'<li>Tap <b>Copy widget code</b>.</li><li>In Scriptable tap <b>+</b>, paste, and name it exactly <b>AEKSION Moon</b>.</li></ol><div class="actions"><button class="btn" data-act="mw-copy">Copy widget code</button></div>'+
   '<h2>2. Give it your date</h2><p class="sm muted">It opens Scriptable and downloads the pictures. Do this with internet. Tap it again if you change or move your date.</p><a class="btn primary" id="mw-link" href="'+esc(mwLink())+'">Send the date to the widget</a>'+
   '<h2>3. Put it on your screen</h2>'+L+'<li>Swipe right on the Home Screen. Hold an empty place, tap <b>Edit</b>, then <b>Add Widget</b>.</li><li>Choose <b>Scriptable</b>, the small size, and add it.</li><li>Hold the new widget, tap <b>Edit Widget</b>, and choose Script: <b>AEKSION Moon</b>.</li></ol><div class="actions"><button class="btn" data-act="zakat">Back</button><button class="btn" data-act="close">Close</button></div>')}
Object.assign(ACT,{'zkd-save':function(t){var d=+$('#zkd-d').value,m=+$('#zkd-m').value,z=zkSet();if(z&&z.d===d&&z.m===m){openZakat();return}zkPut({d:d,m:m},'Zakat date saved',t)},'zkd-form':function(){openZkDate()},
  'zkd-adj':function(t){var x=zkNext();if(!x)return;var z=Object.assign({},x.z,{a:Object.assign({},x.z.a||{})}),v=(z.a[x.y]|0)+ +t.dataset.v;if(v)z.a[x.y]=v;else delete z.a[x.y];zkPut(z,'Moved one day',t)},
  'zkd-del':function(t){if(!t.dataset.armed){t.dataset.armed='1';t.textContent='Tap again to remove';return}zkPut(null,'Removed',t)},
  'mw-open':function(){openMoonW()},'mw-copy':async function(){await mwLoad();if(S.mwFile)capCopy(S.mwFile,'Widget code copied');else toast('Could not get the widget code. Check your internet and open this again.')}});
