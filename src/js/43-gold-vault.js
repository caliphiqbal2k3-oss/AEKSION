/* ---------- v91: Gold Vault design ----------
   Always navy. Adds small decorations after each render so the screens match the approved mockup.
   No data or behaviour changes: only classes, icons and a greeting are added. */

var GV_IC={
  food:'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 1-3 4-3 7h3v11"/>',
  car:'<path d="M5 16V11l2-5h10l2 5v5M5 16h14M7 16v2M17 16v2M5 11h14"/>',
  house:'<path d="M3 11l9-8 9 8v9H3z"/><path d="M9 20v-6h6v6"/>',
  heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  people:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 20c0-2 1-4 3-4.5"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  game:'<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 10v4M6 12h4M15 11h.01M17 13h.01"/>',
  give:'<path d="M12 18s-6-4-6-8.5a3.5 3.5 0 0 1 6-2.4 3.5 3.5 0 0 1 6 2.4C18 14 12 18 12 18z"/><path d="M3 21h18"/>',
  cash:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  gift:'<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  bolt:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  plane:'<path d="M10 14l-6 3 1 2 7-2 4 4h2l-2-6 5-4a2 2 0 0 0-2-3l-5 3-6-4-2 1 4 5z"/>',
  move:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  dots:'<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  arrIn:'<path d="M17 7L7 17M15 17H7V9"/>',
  arrOut:'<path d="M7 17L17 7M9 7h8v8"/>',
  shield:'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  hand:'<path d="M3 12h4l3 3h4a2 2 0 0 0 0-4h-3"/><path d="M7 12l4-4h3l4 4h3"/><path d="M3 19h18"/>',
  bank:'<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  wallet:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12h2"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>',
  coins:'<ellipse cx="9" cy="7" rx="6" ry="2.6"/><path d="M3 7v4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7"/><path d="M9 16.2c.9.1 1.9.2 3 .2 3.3 0 6-1.2 6-2.6v-4M15 10.4c1.9.4 3 1.1 3 1.9"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  repeat:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  cart:'<path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  down:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  undo:'<path d="M4 9a8 8 0 1 1-1 5"/><path d="M4 4v5h5"/>',
  laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.4-1.1.3-2 1.5-2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="8" r="1.2"/>',
  cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M12 11v5M9.5 13.5L12 16l2.5-2.5"/>',
  db:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  logout:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  pulse:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  phone:'<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  spark:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/>'
};
function gvSvg(k,sz){return '<svg width="'+(sz||18)+'" height="'+(sz||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(GV_IC[k]||GV_IC.dots)+'</svg>'}
/* v179: gvCatIcon is the icon of a category (45c: the one he chose, else a guess); gvOldIcon guesses from a plain text */
/* v190: a word counts only from its start, never from inside another one ("eat" in "treatment") */
function gvOldIcon(name){var n=String(name||'').toLowerCase(),last=n.split('›').pop().trim();
  if(GV_NAME&&GV_NAME[last])return GV_NAME[last];/* exact subcategory icons (45-icons) */
  if(/\b(?:netflix|spotify|youtube|prime|osn\b|shahid|subscr)/.test(n))return 'repeat';
  if(/\b(?:gym\b|fitness|insur|clinic|dent)/.test(n))return 'heart';
  if(/\b(?:tuition|exam|supplies|stationer)/.test(n))return 'cap';
  if(/\b(?:salik|parking|tolls?\b|service|repair)/.test(n))return 'car';
  if(/\b(?:maint|furnit|water|dewa|etisalat|du\b)/.test(n))return 'house';
  if(/\b(?:electronic|gadget|personal care|beauty|salon|barber)/.test(n))return 'bag';
  if(/\b(?:hobb|outing|cinema|concert|event|party|wedding)/.test(n))return 'game';
  if(/\b(?:support|parents|mother|father|brother|sister)/.test(n))return 'people';
  if(/\b(?:misc|other)/.test(n))return 'layers';
  if(/\b(?:food|grocer|restaur|cafe|coffee|eat(?:s|ing)?\b|lunch|dinner)/.test(n))return 'food';
  if(/\b(?:health|medic|doctor|pharm)/.test(n))return 'heart';
  if(/\b(?:transport|taxi|rides?\b|car\b|fuel|petrol|metro|bus)/.test(n))return 'car';
  if(/\b(?:hous|rent(?:al|s)?\b|home\b|hostel)/.test(n))return 'house';
  if(/\b(?:educat|school|univ|course|book)/.test(n))return 'cap';
  if(/\b(?:family|kids?\b|child)/.test(n))return 'people';
  if(/\b(?:shop|cloth)/.test(n))return 'bag';
  if(/\b(?:entertain|fun\b|game|movie)/.test(n))return 'game';
  if(/\b(?:charity|zakat|sadaq|donat)/.test(n))return 'give';
  if(/\b(?:salary|stipend|wage)/.test(n))return 'brief';
  if(/\b(?:bonus)/.test(n))return 'gift';
  if(/\b(?:allowance|pocket)/.test(n))return 'coins';
  if(/\b(?:freelance|side job|gigs?\b)/.test(n))return 'laptop';
  if(/\b(?:gift)/.test(n))return 'gift';
  if(/\b(?:dividend|invest|profit|interest)/.test(n))return 'trend';
  if(/\b(?:bills?\b|utilit|phone|internet|electric|subscr)/.test(n))return 'bolt';
  if(/\b(?:travel|flight|trip)/.test(n))return 'plane';
  if(/\b(?:fee|charge)/.test(n))return 'bolt';
  return 'dots'}
function gvGreet(){var h=new Date().getHours();return h<5?'Good evening':h<12?'Good morning':h<17?'Good afternoon':'Good evening'}
function gvFirst(){var n='';try{n=(typeof profName==='function'&&profName())||''}catch(e){}n=String(n).trim().split(/\s+/)[0]||'';return n}

function gvRows(root){
  /* turn coloured dots into tinted category tiles */
  root.querySelectorAll('.row .dot').forEach(function(d){if(d.dataset.gv)return;d.dataset.gv='1';
    var cc=d.dataset.cat&&C(d.dataset.cat),row=d.closest('.row'),sm=row&&row.querySelector('.r-main small'),txt=sm?sm.textContent:'',cat=txt.split('·')[0].replace(/^\s*(For [A-Za-z]+\.?\s*)/,'').trim();
    var am=row&&row.querySelector('.amt'),k=am&&am.classList.contains('transfer')?'move':cc?ciIcon(cc):gvOldIcon(cat);if(k==='dots'){var bt=row&&row.querySelector('.r-main b');k=gvOldIcon(bt?bt.textContent:'')}
    d.className='gv-ico';d.style.setProperty('--c',d.style.background||'var(--muted)');d.style.background='';d.innerHTML=gvSvg(k,18)})}


function gvDecorate(){var app=document.getElementById('app');if(!app)return;var v=S.view;
  document.body.classList.add('gv');
  /* home greeting instead of the plain "Overview" line */
  var ov=app.querySelector('.hm-ov');if(ov&&!ov.dataset.gv){ov.dataset.gv='1';var d=new Date(),nm=gvFirst();
    ov.className='hm-ov gv-hello';ov.innerHTML='<small>'+d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+'</small><h2>'+gvGreet()+(nm?', '+esc(nm):'')+'</h2>'}
  /* cash card: the gold chip and engraving */
  var cash=app.querySelector('.hero.cash');if(cash&&!cash.querySelector('.gv-chip')){var c=document.createElement('span');c.className='gv-chip';c.setAttribute('aria-hidden','true');cash.appendChild(c);var e=document.createElement('span');e.className='gv-engr';e.setAttribute('aria-hidden','true');e.textContent='AEKSION';cash.appendChild(e)}
  var af=app.querySelector('.btn.afford .af-ic');if(af&&!af.dataset.gv){af.dataset.gv='1';af.innerHTML=gvSvg('spark',18)}
  /* cards carry their own labels in the markup (gv-in, gv-out, gv-amana); add the icon tile once */
  [['gv-in','arrIn'],['gv-out','arrOut'],['gv-amana','hand']].forEach(function(k){app.querySelectorAll('.card.gv-lcard.'+k[0]).forEach(function(cd){gvLoanCard(cd,k[1])})});
  app.querySelectorAll('.card.gv-split .ctitle h3').forEach(function(h){if(h.dataset.gv)return;h.dataset.gv='1';var s=h.querySelector('svg');var cd=h.closest('.card');var w=document.createElement('span');w.className='gv-tile';w.innerHTML=gvSvg(cd.classList.contains('gv-gold')?'bank':'layers',18);if(s)s.remove();h.insertBefore(w,h.firstChild)});
  /* empty "you owe" state becomes the calm debt-free row */
  app.querySelectorAll('.card.gv-out .empty').forEach(function(em){if(em.dataset.gv)return;em.dataset.gv='1';var sv=em.querySelector('svg');if(sv){var sh=document.createElement('span');sh.className='gv-shield';sh.innerHTML=gvSvg('shield',22);sv.replaceWith(sh)}});
  if(v==='settings')try{gvSettings(app)}catch(e){}
  gvRows(app);
}

var GV_SET_T={'Lock':'lock','Secret word':'key','Display':'palette','Backup':'cloud','Your data':'db','Bring in entries':'down','Captured payments':'phone','Reminders':'bell','App':'refresh','Account':'user','Where are you?':'plane','Monthly bank match':'bank'};
var GV_SET_A={'pin-set':'lock','pin-change':'lock','pin-off':'lock','sw-open':'key','export-json':'cloud','cats':'layers','deleted':'trash','hist-all':'undo','gsheet':'grid','export-csv':'down','restore-backup':'undo','zakat':'give','import':'down','statement':'pen','cap-setup':'phone','ml-setup':'mail','ai-set':'spark','v99-setup':'bank','cap-import2':'down','reminders':'bell','check-update':'refresh','health':'pulse','signout':'logout'};
function gvSettings(app){
  if(!app.querySelector('.gv-prof')&&S.view!=='activity'){var ph=app.querySelector('.pagehead');if(ph){var nm='',em='',url='';try{nm=profName()||''}catch(e){}try{em=profEmail()||''}catch(e){}try{url=avaUrl()||''}catch(e){}
    var c=document.createElement('button');c.className='card gv-prof';c.setAttribute('data-act','profile');
    c.innerHTML='<span class="gv-pav">'+(url?'<img src="'+esc(url)+'" alt="">':esc((nm||em||'?').trim().charAt(0).toUpperCase()))+'</span><span class="gv-pm"><b>'+esc(nm||'Your profile')+'</b><small>'+esc(em)+'</small></span><span class="gv-pv">v'+esc(String(APP_VERSION).split('.').pop())+'</span>';ph.after(c)}}
  app.querySelectorAll('.card>h2').forEach(function(h){if(h.querySelector('.gv-tile'))return;var k=GV_SET_T[(h.textContent||'').trim()];if(!k)return;var t=document.createElement('span');t.className='gv-tile';t.innerHTML=gvSvg(k,18);h.insertBefore(t,h.firstChild);h.classList.add('gv-sh');var cd=h.closest('.card');if(cd)cd.classList.add('gv-scard');if(k==='user'&&cd)cd.classList.add('gv-acct')});
  app.querySelectorAll('.btn[data-act]').forEach(function(b){if(b.classList.contains('primary')||b.querySelector('.gv-ri')||b.closest('.seg')||b.closest('.gv-upd'))return;var k=GV_SET_A[b.dataset.act];if(!k)return;b.classList.add('gv-srow');var i=document.createElement('span');i.className='gv-ri';i.innerHTML=gvSvg(k,18);b.insertBefore(i,b.firstChild);var c=document.createElement('span');c.className='gv-rc';c.textContent='›';b.appendChild(c)});
}

function gvLoanCard(cd,icon){var ct=cd.querySelector('.ctitle');if(!ct||ct.querySelector('.gv-tile'))return;var t=document.createElement('span');t.className='gv-tile';t.innerHTML=gvSvg(icon,18);ct.insertBefore(t,ct.firstChild)}


var GV_SUB={'New entry':'Record money you spent, received or moved.','Edit entry':'Change this entry and save.','Add a loan':'Record money you lent to someone or borrowed.','Add investment':'Record a stock, fund, gold, or other investment.','Payments to review':'','Split this payment':''};
function gvLabelIcon(t){t=String(t||'').toLowerCase();
  if(/card design/.test(t))return 'cards';if(/last 4|last digits/.test(t))return 'tag';
  if(/person|who|name of|^name|friend/.test(t))return /^name/.test(t)?'tag':'user';
  if(/^take it out of/.test(t))return 'wallet';if(/^where to/.test(t))return 'plane';if(/^currency there|^trip budget|^amount in /.test(t))return 'coins';
  if(/date|pay back by|when|^first day|^last day/.test(t))return 'cal';
  if(/quantity|units/.test(t))return 'grid';
  if(/logo|photo|picture|^icon$/.test(t))return 'image';
  if(/receipt|proof/.test(t))return 'camera';
  if(/repeat/.test(t))return 'repeat';
  if(/description|what was|where did|note|what for/.test(t))return 'pen';
  if(/held at|bank|broker/.test(t))return 'bank';
  if(/account|take it from|pay from|paid from|from|to account/.test(t))return 'wallet';
  if(/type|category/.test(t))return 'layers';
  if(/amount|paid|price|worth|fee|money|cash|how much/.test(t))return 'coins';
  return 'tag'}
function gvSegIcon(t){t=t.toLowerCase();
  if(/i lent|lend/.test(t))return 'arrOut';if(/borrow/.test(t))return 'arrIn';
  if(/already own/.test(t))return 'layers';if(/buying/.test(t))return 'cart';
  if(/moves now/.test(t))return 'move';if(/already happened/.test(t))return 'check';
  if(/received/.test(t))return 'down';if(/refund/.test(t))return 'undo';return ''}
function gvForm(sh){
  var h=sh.querySelector(':scope>h2');if(h&&!sh.querySelector('.gv-sub')){var st=GV_SUB[(h.textContent||'').trim()];if(st){var p=document.createElement('p');p.className='gv-sub';p.textContent=st;h.after(p)}}
  sh.querySelectorAll('.field>label:not(.chk):not(.lgbtn),.lbl,h3.ls-h').forEach(function(l){if(l.querySelector('.gv-li')||l.closest('.gv-amt'))return;var i=document.createElement('span');i.className='gv-li';i.innerHTML=gvSvg(gvLabelIcon(l.textContent||''),16);l.insertBefore(i,l.firstChild);l.classList.add('gv-lab')});
  sh.querySelectorAll('.seg button').forEach(function(b){if(b.querySelector('.si2,.gv-si'))return;var k=gvSegIcon(b.textContent||'');if(!k)return;var i=document.createElement('span');i.className='gv-si';i.innerHTML=gvSvg(k,16);b.insertBefore(i,b.firstChild)});
  sh.querySelectorAll('p.sm.muted,#mode-help,#l-help').forEach(function(p){if(p.classList.contains('gv-note')||p.closest('.ls-row'))return;if((p.textContent||'').trim().length<25)return;p.classList.add('gv-note');if(p.children.length){var w=document.createElement('span');w.className='gv-nt';while(p.firstChild)w.appendChild(p.firstChild);p.appendChild(w)}var i=document.createElement('span');i.className='gv-ni';i.innerHTML=gvSvg('info',18);p.insertBefore(i,p.firstChild)});
  var lg=sh.querySelector('#lg-prev .av');if(lg&&(lg.textContent||'').trim()==='?'){lg.classList.add('gv-logo0');lg.innerHTML=gvSvg('trend',22)}
}

/* entry form: tint the type switch, put icons on category chips */
function gvSheet(){var sh=document.getElementById('sheet');if(!sh)return;
  var kind=sh.querySelector('[data-act=form-kind][aria-pressed=true]');
  if(kind){sh.classList.add('gv-entry');sh.setAttribute('data-gvm',kind.dataset.v)}else{sh.classList.remove('gv-entry');sh.removeAttribute('data-gvm')}
  sh.querySelectorAll('.chip[data-act=pick-cat]').forEach(function(c){if(c.querySelector('.gv-ci'))return;var nm=(c.textContent||'').trim();if(nm.length>11&&nm.indexOf(' ')<0)c.classList.add('long');var i=document.createElement('span');i.className='gv-ci';i.innerHTML=gvSvg(gvCatIcon(nm,c.dataset.id),20);c.insertBefore(i,c.firstChild);c.classList.add('gv-cat')});
  var cats=sh.querySelector('.chip[data-act=pick-cat]');if(cats&&cats.parentNode)cats.parentNode.classList.add('gv-cats');
  var amt=sh.querySelector('#f-amount');if(amt){var f=amt.closest('.field');if(f)f.classList.add('gv-amt')}
  try{gvForm(sh)}catch(e){}
  gvRows(sh)}
(function(){var obs=null;function hook(){var sh=document.getElementById('sheet');if(!sh||obs)return;obs=new MutationObserver(function(){obs.disconnect();try{gvSheet()}catch(e){}obs.observe(sh,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})});obs.observe(sh,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hook);else hook();setTimeout(hook,500)})();

/* v96: a person's payments on their own screen (paid back and paid on my behalf), newest first */
function openPersonPays(dir,key){var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return;var am=dir==='amana',ids=g.loans.map(function(l){return l.id});
  var ps=S.lpay.filter(function(p){return ids.indexOf(p.loan_id)>=0&&!isBadPay(p)}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:((a.created_at||'')<(b.created_at||'')?1:-1)});
  var rows=ps.map(function(p){var pn=payBehalf(p),kind=pn?'Paid on my behalf':(am?'Given back':(dir==='lent'?'Paid back':'You paid back')),note=payNote(p).replace(/^Paid on my behalf:?\s*/,''),l=S.loans.find(function(x){return x.id===p.loan_id});
    return '<button class="row" data-act="loan" data-id="'+esc(p.loan_id)+'"><span class="gv-ico" style="--c:'+(pn?'#E3B95A':'#4FD1A1')+'">'+gvSvg(pn?'gift':'down',18)+'</span><span class="r-main"><b>'+esc(kind)+(note?': '+esc(note):'')+'</b><small>'+esc(fmtDay(p.date))+(l?' · from the '+esc(fmtDay(l.date))+' loan':'')+'</small></span><span class="amt income">−'+money(+p.amount,l?lcur(l):base())+'</span></button>'}).join('');
  showSheet('<h2>'+esc(g.name)+'</h2><p class="gv-sub">'+(am?'Everything given back':'Every payment, including what they paid on your behalf')+'</p><div class="card" style="box-shadow:none"><h2>'+(am?'Given back':'Payments')+' <small class="muted" style="font-family:var(--gv-sans);font-size:13px">'+money(g.paid,g.cur||base())+' in total</small></h2><div class="list">'+(rows||'<p class="muted sm">No payments yet.</p>')+'</div></div><div class="actions"><button class="btn" data-act="person" data-dir="'+dir+'" data-key="'+esc(key)+'">Back</button></div>')}
Object.assign(BACT,{'person-pays':function(t){openPersonPays(t.dataset.dir,t.dataset.key)}});
