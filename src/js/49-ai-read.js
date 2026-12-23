/* v131: Gemini reads bank texts the app's own rules could not read for sure ("In or out?", an unknown bank, or no amount).
   Your free Gemini key stays on this phone (localStorage). Only those texts are sent, straight from this phone to Google.
   Gemini only fills in a suggestion: nothing is recorded until you accept it in To review. */
var AI_MODEL='gemini-flash-latest';
function aiKey(){try{return localStorage.getItem('aek-gemini-key')||''}catch(e){return ''}}
function aiCache(){try{return JSON.parse(localStorage.getItem('aek-ai')||'{}')||{}}catch(e){return {}}}
function aiSaveCache(m){try{var k=Object.keys(m);if(k.length>300)k.slice(0,k.length-300).forEach(function(x){delete m[x]});localStorage.setItem('aek-ai',JSON.stringify(m))}catch(e){}}
function aiNeeds(c){return !!(c&&c.body&&(c.direction==='ask'||!c.card||c.amount==null))}
var AI_IN={income:'income',salary:'income',repaid:'repaid',borrow:'borrow',amana:'amana',refund:'refund',dividend:'dividend',own:'own',other:'other'},
    AI_OUT={expense:'expense',purchase:'expense',bill:'expense',sent:'expense',lent:'lent',payback:'payback',fee:'fee',own:'own',other:'other'};
/* put Gemini's answers (kept on this phone) onto the To review items before they are shown */
function aiApply(list){var m=aiCache();(list||[]).forEach(function(c){var a=m[c.id];if(!a||c.aiRead)return;c.aiRead=true;
  if(a.dir==='none'){c.aiNone=true;return}
  if(c.direction==='ask'&&(a.dir==='in'||a.dir==='out'))c.direction=a.dir;
  if(c.amount==null&&+a.amount>0)c.amount=Math.round(+a.amount*100)/100;
  if(!c.currency&&a.currency)c.currency=String(a.currency).toUpperCase().slice(0,3);
  if(!c.card&&a.bank)c.card=(String(a.bank)+(a.last4?' '+String(a.last4).replace(/\D/g,'').slice(-4):'')).slice(0,60);
  var gen=!c.merchant||c.hint==='unclear'||/^(Money in|Account debit|Bank text)$/.test(c.merchant)||String(c.merchant).length>60;
  if(a.person&&gen)c.merchant=((c.direction==='in'?'From ':'Sent to ')+nameClean(a.person)).slice(0,120);
  else if(a.what&&gen)c.merchant=String(a.what).slice(0,120);
  var k=(c.direction==='in'?AI_IN:AI_OUT)[String(a.kind||'').toLowerCase()];if(k)c.aiKind=k})}
function aiPrompt(items){return 'You read bank and wallet text messages (SMS) for a personal finance app used in the UAE and Pakistan. '+
  'For each message, say whether money came IN to the owner\'s account, went OUT of it, or "none" when no money moved (one-time codes, offers, reminders, failed or declined payments). '+
  'Reply with JSON only: an array of objects {"i":number,"dir":"in"|"out"|"none","amount":number|null,"currency":"AED"|"PKR"|other 3-letter code|null,'+
  '"kind":"income"|"salary"|"repaid"|"borrow"|"refund"|"dividend"|"own"|"purchase"|"bill"|"sent"|"fee"|"other","person":"name of the other person if a person sent or received it, else empty",'+
  '"what":"short title such as the shop or bank, else empty","bank":"bank or wallet name that sent the text, else empty","last4":"last digits of the owner\'s card or account if shown, else empty"}. '+
  'Use "own" only when it is clearly a move between the owner\'s own accounts. Do not guess a person if none is named.\n\nMessages:\n'+
  items.map(function(x,i){return i+': '+String(x.body).replace(/\s+/g,' ').slice(0,1200)}).join('\n')}
async function aiAsk(items,key){var r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+AI_MODEL+':generateContent?key='+encodeURIComponent(key),
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:aiPrompt(items)}]}],generationConfig:{responseMimeType:'application/json'}})});
  if(!r.ok){var e=new Error('gemini '+r.status);e.status=r.status;throw e}
  var j=await r.json(),t=(((j.candidates||[])[0]||{}).content||{}).parts||[],txt=t.map(function(p){return p.text||''}).join('');
  var a=JSON.parse(txt.replace(/^```(json)?|```$/g,'').trim());return Array.isArray(a)?a:(a&&Array.isArray(a.items)?a.items:[])}
function aiErrText(e){var s=e&&e.status;return s===400||s===401||s===403?'Gemini refused the key. Check it in Settings → Captured payments → Read with AI.':s===429?'Gemini\'s free daily limit is reached. It will try again later.':'Gemini could not be reached. It will try again next time.'}
/* ask Gemini about new items that need it (at most 10 at a time), then show To review again */
async function aiKick(){var key=aiKey();if(!key||S.aiBusy||S.offline||(typeof navigator!=='undefined'&&navigator.onLine===false))return;
  var m=aiCache(),need=(S.cap||[]).filter(function(c){return aiNeeds(c)&&!m[c.id]&&!(S.aiTried||{})[c.id]}).slice(0,10);if(!need.length)return;
  S.aiBusy=true;S.aiTried=S.aiTried||{};need.forEach(function(c){S.aiTried[c.id]=1});
  try{var out=await aiAsk(need,key);out.forEach(function(a){var c=need[+a.i];if(c)m[c.id]={dir:a.dir,amount:a.amount,currency:a.currency,kind:a.kind,person:a.person||'',what:a.what||'',bank:a.bank||'',last4:a.last4||''}});aiSaveCache(m)}
  catch(e){toast(aiErrText(e));S.aiBusy=false;return}
  S.aiBusy=false;var h=document.querySelector('#sheet h2');if(h&&h.textContent==='To review')openCap()}
function openAiSet(){var k=aiKey();
  showSheet('<h2>Read with AI</h2>'+
    '<div class="note"><span>When a bank text is unclear, from a bank the app doesn\'t know yet, or has no amount it can read, Gemini reads it and fills in the card in To review. You still check it and tap Accept. Nothing is recorded by itself.</span></div>'+
    '<div class="note"><span><b>Privacy:</b> only those texts are sent, straight from this phone to Google Gemini. On the free plan Google may use what is sent to improve its products. Your key is kept on this phone only.</span></div>'+
    '<p class="sm"><b>'+(k?'On.':'Off.')+'</b> '+(k?'A key is saved on this phone.':'No key yet.')+'</p>'+
    '<div class="field"><label for="ai-key">Gemini key (from Google AI Studio)</label><input type="password" id="ai-key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+(k?'Saved. Paste a new one to change it':'Paste your key here')+'"></div>'+
    '<p class="sm muted" id="ai-msg" aria-live="polite"></p>'+
    '<div class="actions"><button class="btn primary" data-act="ai-save">Save and test</button>'+(k?'<button class="btn" data-act="ai-off">Remove key</button>':'')+'<button class="btn" data-act="close">Close</button></div>')}
async function aiSaveKey(){var el=$('#ai-key'),msg=$('#ai-msg'),v=String(el&&el.value||'').trim()||aiKey();if(!v){if(msg)msg.textContent='Paste your key first.';return}
  if(msg)msg.textContent='Testing with a made-up text…';
  try{var a=await aiAsk([{body:'Good news! AED 10.00 from TEST PERSON landed in your account. Check your new balance: 110.00'}],v);
    if(!a.length||a[0].dir!=='in')throw new Error('odd answer');
    try{localStorage.setItem('aek-gemini-key',v)}catch(e){}S.aiTried={};openAiSet();toast('Gemini is on. It read the test text correctly.')}
  catch(e){if(msg)msg.textContent=e&&e.status?aiErrText(e):'The test did not work. Check the key and your internet, then try again.'}}
Object.assign(BACT,{'ai-set':function(){openAiSet()},'ai-save':function(){aiSaveKey()},
  'ai-off':function(){try{localStorage.removeItem('aek-gemini-key')}catch(e){}openAiSet();toast('Key removed. Gemini is off.')}});
