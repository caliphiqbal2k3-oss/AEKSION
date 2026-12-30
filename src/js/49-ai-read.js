/* v131: Gemini reads bank texts the app's own rules could not read for sure ("In or out?", an unknown bank, or no amount).
   Your free Gemini key stays on this phone (localStorage). Only those texts are sent, straight from this phone to Google.
   Gemini only fills in a suggestion: nothing is recorded until you accept it in To review.
   v158: a text where it says no money moved (codes, offers, limits) leaves To review by itself. It is kept as declined with the
   hint "ai-none" and listed under "Set aside by Gemini"; Put back returns it (hint "ai-back") and it is never set aside again. */
/* the same model list as WINGRA: try each until one answers, then remember it */
var AI_MODELS=['gemini-flash-latest','gemini-3.8-flash','gemini-3.7-flash','gemini-3.6-flash','gemini-3.5-flash','gemini-3.5-flash-lite','gemini-2.5-flash'];
function aiKey(){try{return localStorage.getItem('aek-gemini-key')||''}catch(e){return ''}}
function aiCache(){try{return JSON.parse(localStorage.getItem('aek-ai')||'{}')||{}}catch(e){return {}}}
function aiSaveCache(m){try{var k=Object.keys(m);if(k.length>300)k.slice(0,k.length-300).forEach(function(x){delete m[x]});localStorage.setItem('aek-ai',JSON.stringify(m))}catch(e){}}
function aiNeeds(c){return !!(c&&c.body&&c.source!=='email'&&c.hint!=='ai-back'&&(c.direction==='ask'||!c.card||c.amount==null))}
var AI_IN={income:'income',salary:'income',repaid:'repaid',borrow:'borrow',amana:'amana',refund:'refund',dividend:'dividend',own:'own',other:'other'},
    AI_OUT={expense:'expense',purchase:'expense',bill:'expense',sent:'expense',lent:'lent',payback:'payback',fee:'fee',own:'own',other:'other'};
/* put Gemini's answers (kept on this phone) onto the To review items before they are shown */
function aiApply(list){var m=aiCache();(list||[]).forEach(function(c){var a=m[c.id];if(!a||c.aiRead)return;c.aiRead=true;
  if(a.dir==='none'){c.aiNone=c.hint!=='ai-back';return}
  /* v178: a bank the app does not know: Gemini's title and type replace the app's guess, and when the two disagree about in or out, the card asks */
  var unk=!c.card,io=a.dir==='in'||a.dir==='out';
  if(io&&unk&&c.amount!=null&&(c.direction==='in'||c.direction==='out')&&c.direction!==a.dir){c.aiClash=a.dir;c.direction='ask'}
  else if(c.direction==='ask'&&io)c.direction=a.dir;
  if(c.amount==null&&+a.amount>0)c.amount=Math.round(+a.amount*100)/100;
  if(!c.currency&&a.currency)c.currency=String(a.currency).toUpperCase().slice(0,3);
  if(!c.card&&a.bank)c.card=(String(a.bank)+(a.last4?' '+String(a.last4).replace(/\D/g,'').slice(-4):'')).slice(0,60);
  var gen=unk||!c.merchant||c.hint==='unclear'||/^(Money in|Account debit|Bank text)$/.test(c.merchant)||String(c.merchant).length>60;
  var dr=c.aiClash?capDirPicks()[c.id]||a.dir:c.direction;
  if(a.person&&gen)c.merchant=((dr==='in'?'From ':'Sent to ')+nameClean(a.person)).slice(0,120);
  else if(a.what&&gen)c.merchant=String(a.what).slice(0,120);
  var kd=String(a.kind||'').toLowerCase(),k=(dr==='in'?AI_IN:AI_OUT)[kd];
  /* your own name on the other side is a move between your accounts */
  if((!kd||/^(sent|income|other|own)$/.test(kd))&&capOwnName(c))k='own';if(k)c.aiKind=k})}
/* he picked in or out himself: "From Ali" and "Sent to Ali" follow his choice */
function aiTitleDir(c,d){c.merchant=String(c.merchant||'').replace(/^(From|Sent to) /,d==='in'?'From ':'Sent to ')}
function aiPrompt(items){return 'You read bank and wallet text messages (SMS) for a personal finance app used in the UAE and Pakistan. '+
  'For each message, say whether money came IN to the owner\'s account, went OUT of it, or "none" when no money moved (one-time codes, offers, reminders, account or transfer limits, a card being created or activated, a fee of 0.00, failed or declined payments). '+
  'Reply with JSON only: an array of objects {"i":number,"dir":"in"|"out"|"none","amount":number|null,"currency":"AED"|"PKR"|other 3-letter code|null,'+
  '"kind":"income"|"salary"|"repaid"|"borrow"|"refund"|"dividend"|"own"|"purchase"|"bill"|"sent"|"fee"|"other","person":"name of the other person if a person sent or received it, else empty",'+
  '"what":"short title such as the shop or bank, else empty","bank":"bank or wallet name that sent the text, else empty","last4":"last digits of the owner\'s card or account if shown, else empty"}. '+
  'Use "own" only when it is clearly a move between the owner\'s own accounts. Do not guess a person if none is named.\n\nMessages:\n'+
  items.map(function(x,i){return i+': '+String(x.body).replace(/\s+/g,' ').slice(0,1200)}).join('\n')}
function aiJson(t){t=String(t||'').trim();try{return JSON.parse(t)}catch(e){}var f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f){try{return JSON.parse(f[1])}catch(e){}}
  var a=t.indexOf('['),b=t.lastIndexOf(']');if(a>=0&&b>a){try{return JSON.parse(t.slice(a,b+1))}catch(e){}}var e2=new Error('odd answer');e2.code='odd';throw e2}
async function aiAsk(items,key,onTry,wait){var saved='';try{saved=localStorage.getItem('aek-gemini-model')||''}catch(e){}
  var list=[saved].concat(AI_MODELS).filter(function(m,i,a){return m&&a.indexOf(m)===i}),last=null,
      body=JSON.stringify({contents:[{role:'user',parts:[{text:aiPrompt(items)}]}],generationConfig:{responseMimeType:'application/json'}});
  for(var n=0;n<list.length;n++){var m=list[n],r,j=null;
    if(onTry)onTry(m,n+1,list.length);
    var ac=typeof AbortController!=='undefined'?new AbortController():null,tm=ac?setTimeout(function(){ac.abort()},wait||45000):0;
    try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:body,signal:ac?ac.signal:undefined})}
    catch(e){clearTimeout(tm);if(ac&&ac.signal.aborted){last=new Error('timeout');last.status=408;last.gmsg='No answer in time from '+m;continue}var off=new Error('offline');off.status=0;throw off}
    clearTimeout(tm);
    try{j=await r.json()}catch(e){}
    var msg=(j&&j.error&&j.error.message)||'';
    if(r.ok){var c=j&&j.candidates&&j.candidates[0];if(!c||!c.content||!c.content.parts){last=new Error('empty');last.status=500;continue}
      try{localStorage.setItem('aek-gemini-model',m)}catch(e){}
      var a=aiJson(c.content.parts.map(function(x){return x.text||''}).join(''));return Array.isArray(a)?a:(a&&Array.isArray(a.items)?a.items:[a])}
    if(r.status===400&&/api key|API_KEY/i.test(msg)||r.status===401||r.status===403){var bk=new Error('bad key');bk.status=403;bk.gmsg=msg;throw bk}
    last=new Error('gemini '+r.status);last.status=r.status===400&&/model/i.test(msg)?404:r.status;last.gmsg=msg}
  throw last||new Error('no model')}
function aiErrText(e){var s=e&&e.status;return (s===401||s===403?'Gemini refused the key. Check that you copied all of it.':s===429?'Gemini\'s free limit is reached for now. Try again later.':s===0?'No internet, or Gemini could not be reached. Try again when you are online.':s===404?'None of the Gemini models answered for this key. Try again later.':e&&e.code==='odd'?'Gemini answered in an unexpected way. Try again.':s===408?'Gemini did not answer in time. Try again in a minute.':'Gemini had a problem (error '+(s||'?')+'). Try again in a minute.')+(e&&e.gmsg?' Google said: “'+String(e.gmsg).slice(0,160)+'”':'')}
/* ask Gemini about new items that need it (at most 10 at a time), then show To review again */
async function aiKick(quiet){var key=aiKey();if(!key||S.aiBusy||S.offline||(typeof navigator!=='undefined'&&navigator.onLine===false))return;
  var m=aiCache(),need=(S.cap||[]).filter(function(c){return aiNeeds(c)&&!m[c.id]&&!(S.aiTried||{})[c.id]}).slice(0,10);if(!need.length)return;
  S.aiBusy=true;S.aiTried=S.aiTried||{};need.forEach(function(c){S.aiTried[c.id]=1});
  try{var out=await aiAsk(need,key);out.forEach(function(a){var c=need[+a.i];if(c)m[c.id]={dir:a.dir,amount:a.amount,currency:a.currency,kind:a.kind,person:a.person||'',what:a.what||'',bank:a.bank||'',last4:a.last4||''}});aiSaveCache(m)}
  catch(e){/* not answered in the background: ask again when To review is opened */if(quiet)need.forEach(function(c){delete S.aiTried[c.id]});else toast(aiErrText(e));S.aiBusy=false;return}
  S.aiBusy=false;var n=0;try{n=await aiSetAside()}catch(e2){}
  if(aiInReview())openCap();else{if(n&&$('#scrim').hidden)render();setTimeout(function(){aiKick(true)},0)}}
function aiInReview(){var h=document.querySelector('#sheet h2');return !$('#scrim').hidden&&!!h&&h.textContent==='To review'}
/* only bank texts that needed Gemini, that it answered "none" for, and that you have not chosen In or Out for yourself */
async function aiSetAside(){var m=aiCache(),pk=capDirPicks(),l=(S.cap||[]).filter(function(c){return c.source==='sms'&&aiNeeds(c)&&!pk[c.id]&&m[c.id]&&m[c.id].dir==='none'});if(!l.length)return 0;
  var ids=l.map(function(c){return c.id}),r=await sb.from('captured_payments').update({status:'declined',hint:'ai-none'}).in('id',ids).select('id');if(r.error)return 0;
  S.cap=S.cap.filter(function(c){return ids.indexOf(c.id)<0});S.aiAside=l.concat((S.aiAside||[]).filter(function(c){return ids.indexOf(c.id)<0}));return ids.length}
async function aiAsideLoad(){var r=await sb.from('captured_payments').select('*').eq('status','declined').eq('hint','ai-none').order('paid_at',{ascending:false}).limit(50);if(!r.error)S.aiAside=r.data||[]}
function aiAsideBtn(){var n=(S.aiAside||[]).length;return n?'<button class="btn" data-act="ai-aside">Set aside by Gemini ('+n+')</button>':''}
function openAside(){var l=(S.aiAside||[]).slice().sort(function(a,b){return a.paid_at<b.paid_at?1:-1});
  showSheet('<h2>Set aside by Gemini</h2><p class="sm muted">Gemini read these texts and found that no money moved. If one is a real payment, tap Put back and it returns to To review.</p>'+
    (l.length?'<div class="list">'+l.map(function(c){return '<div class="card cap-item" style="box-shadow:none;padding:12px">'+capHead('No money moved','mv','Bank text',c.amount==null?'':capAmt(c,''))+'<p class="sm" style="margin:4px 0 6px">'+esc(c.body||c.merchant||'')+'</p><p class="sm muted" style="margin:2px 0 6px">'+esc(fmtDay(capDate(c)))+' '+esc(capTime(c))+'</p><div class="actions" style="margin:0"><button class="btn" data-act="ai-back" data-id="'+esc(c.id)+'">Put back</button></div></div>'}).join('')+'</div>':'<p class="muted">Nothing here.</p>')+
    '<div class="actions"><button class="btn" data-act="cap-open">Back</button></div>')}
async function aiPutBack(t){var id=t.dataset.id,c=(S.aiAside||[]).find(function(x){return x.id===id});if(!c)return;t.disabled=true;
  try{var u=await updateRow('captured_payments',id,{status:'new',hint:'ai-back'})}catch(e){t.disabled=false;toast(friendly(e));return}
  S.aiAside=S.aiAside.filter(function(x){return x.id!==id});S.cap=(S.cap||[]).filter(function(x){return x.id!==id}).concat(u);render();openCap();toast('Back in To review')}
function openAiSet(){var k=aiKey();
  showSheet('<h2>Read with AI</h2>'+
    '<div class="note"><span>When a bank text is unclear, from a bank the app doesn\'t know yet, or has no amount it can read, Gemini reads it and fills in the card in To review. You still check it and tap Accept. Nothing is recorded by itself. Texts where no money moved (codes, offers, limits) leave To review on their own; find them under Set aside by Gemini at the bottom of To review.</span></div>'+
    '<div class="note"><span><b>Privacy:</b> only those texts are sent, straight from this phone to Google Gemini. On the free plan Google may use what is sent to improve its products. Your key is kept on this phone only.</span></div>'+
    '<p class="sm"><b>'+(k?'On.':'Off.')+'</b> '+(k?'A key is saved on this phone.':'No key yet.')+'</p>'+
    '<div class="field"><label for="ai-key">Gemini key (from Google AI Studio)</label><input type="password" id="ai-key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+(k?'Saved. Paste a new one to change it':'Paste your key here')+'"></div>'+
    '<p class="sm muted" id="ai-msg" aria-live="polite"></p>'+
    '<div class="actions"><button class="btn primary" data-act="ai-save">Save and test</button>'+(k?'<button class="btn" data-act="ai-off">Remove key</button>':'')+'<button class="btn" data-act="close">Close</button></div>')}
async function aiSaveKey(){var el=$('#ai-key'),msg=$('#ai-msg'),v=String(el&&el.value||'').trim()||aiKey();if(!v){if(msg)msg.textContent='Paste your key first.';return}
  if(msg)msg.textContent='Testing with a made-up text…';
  try{var a=await aiAsk([{body:'Good news! AED 10.00 from TEST PERSON landed in your account. Check your new balance: 110.00'}],v,function(m,i,n){var x=$('#ai-msg');if(x)x.textContent='Testing… trying '+m+' ('+i+' of '+n+')'},25000);
    if(!a.length||a[0].dir!=='in')throw new Error('odd answer');
    try{localStorage.setItem('aek-gemini-key',v)}catch(e){}S.aiTried={};openAiSet();toast('Gemini is on. It read the test text correctly.')}
  catch(e){var t=e&&(e.status!=null||e.code)?aiErrText(e):'The test did not work. Check the key and your internet, then try again.';openAiSet();var m2=$('#ai-msg'),k2=$('#ai-key');if(m2)m2.textContent=t;if(k2&&!aiKey())k2.value=v}}
Object.assign(BACT,{'ai-aside':function(){openAside()},'ai-back':function(t){aiPutBack(t)},'ai-set':function(){openAiSet()},'ai-save':function(){aiSaveKey()},
  'ai-off':function(){try{localStorage.removeItem('aek-gemini-key')}catch(e){}openAiSet();toast('Key removed. Gemini is off.')}});
