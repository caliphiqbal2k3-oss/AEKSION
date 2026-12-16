/* v118: the balance printed on each card in the opened wallet, placed where it reads best.
   Each design keeps its own spot, colour and size (card_designs.bal, database/17-card-balance.sql).
   Until you place it, the app picks the calmest part of the card and a readable colour. */
var BAL_SQL="-- AEKSION v118: where the balance sits on each card design (position, colour, size)\nalter table public.card_designs add column if not exists bal jsonb;\nnotify pgrst, 'reload schema';\n";
(function(){var _l=wlLoad;wlLoad=async function(){var r=await _l.apply(this,arguments);try{S.cardBalOk=false;if(S.cardsOk&&sb){var q=sb.from('card_designs').select('bal');q=q.limit?q.limit(1):q;var x=await q;S.cardBalOk=!x.error}}catch(e){S.cardBalOk=false}return r}})();
var WL_AUTO={};
/* look at the picture: choose the quietest spot (least detail) and white or dark text for it */
function wlAutoBal(d){if(!d||!d.image)return Promise.resolve(null);var k=d.id+':'+d.image.length;if(WL_AUTO[k])return Promise.resolve(WL_AUTO[k]);
  return new Promise(function(res){var im=new Image();im.onload=function(){try{var W=120,H=76,c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.drawImage(im,0,0,W,H);var p=x.getImageData(0,0,W,H).data,L=new Float32Array(W*H);
      for(var i=0;i<W*H;i++)L[i]=(0.2126*p[i*4]+0.7152*p[i*4+1]+0.0722*p[i*4+2])/255;
      var spots=[[7,40],[50,40],[7,24],[50,24],[28,42],[7,56],[50,56]],bw=0.40,bh=0.17,best=null;
      spots.forEach(function(s,si){var x0=Math.round(s[0]/100*W),y0=Math.round(s[1]/100*H),x1=Math.round(x0+bw*W),y1=Math.round(y0+bh*H),g=0,sum=0,n=0;
        for(var y=y0;y<y1;y++)for(var xx=x0;xx<x1;xx++){var j=y*W+xx;if(xx+1<W)g+=Math.abs(L[j]-L[j+1]);if(y+1<H)g+=Math.abs(L[j]-L[j+W]);sum+=L[j];n++}
        var sc=g/n+si*0.002;if(!best||sc<best.sc)best={sc:sc,x:s[0],y:s[1],lum:sum/n}});
      var r={x:best.x,y:best.y,c:best.lum>0.62?'dark':'white',s:'m',auto:true};WL_AUTO[k]=r;res(r)}catch(e){res(null)}};im.onerror=function(){res(null)};im.src=wlImg(d)})}
function wlBalOf(d){return d&&d.bal&&typeof d.bal==='object'&&isFinite(+d.bal.x)?d.bal:(d&&WL_AUTO[d.id+':'+d.image.length])||{x:7,y:40,c:'white',s:'m'}}
function wlBalHtml(b,text,drag){b=b||{x:7,y:40,c:'white',s:'m'};var x=Math.max(0,Math.min(92,+b.x||0)),y=Math.max(0,Math.min(88,+b.y||0));
  return '<span class="wl-bal c-'+(b.c==='dark'||b.c==='gold'?b.c:'white')+' s-'+(b.s==='s'||b.s==='l'?b.s:'m')+(drag?' drag':'')+'" style="left:'+x+'%;top:'+y+'%"'+(drag?' role="slider" aria-label="Balance position: drag to move"':'')+'>'+text+'</span>'}
/* the opened wallet: the balance sits on the card, nothing under it */
wlOpen=async function(){var b=balances(),tb=totalBase(b),ft=fundsTotal(),held=amanaHeld(),safe=r2(tb.sum-ft-held),accs=wlByUse(activeAccounts()).reverse();
  await Promise.all(accs.map(function(a){var d=wlDesign(a);return d&&!(d.bal&&isFinite(+d.bal.x))?wlAutoBal(d):null}));
  var h='<h2>Your wallet</h2><p class="sm muted">Tap a card to change its design or details.</p><div class="wl-list">';
  accs.forEach(function(a){var d=wlDesign(a),u=d&&wlImg(d),bal=wlBalText(money(b[a.id]||0,a.currency));
    h+='<button class="wl-big" data-act="acc" data-id="'+esc(a.id)+'" aria-label="'+esc(a.name)+', '+esc(String(bal).replace(/<[^>]*>/g,''))+'">'+(u?'<span class="wl-bc img" style="background-image:url(\''+u+'\')">'+wlBalHtml(wlBalOf(d),bal)+'</span>':'<span class="wl-bc none"><b>'+esc(a.name)+'</b><span class="wl-nb">'+bal+'</span><small>No design yet</small></span>')+'</button>'});
  h+='</div><div class="wl-sum"><div><span>In all accounts</span><b>'+money(tb.sum,base())+'</b></div>'+
    (ft>0?'<div><span>− Funds</span><b>'+money(ft,base())+'</b></div>':'')+(held>0?'<div><span>− Amana (held for others)</span><b>'+money(held,base())+'</b></div>':'')+
    '<div class="tot"><span>= Cash in hand</span><b>'+money(safe,base())+'</b></div></div>'+
    '<div class="actions"><button class="btn" data-act="wl-lib">Card library</button><button class="btn" data-act="close">Close</button></div>';
  showSheet(h);requestAnimationFrame(function(){wlBalFit(document.getElementById('sheet'))})};
/* the design window: drag the balance, pick its colour and size */
function wlBalEditor(src,c,id){var acct=id&&S.accounts.find(function(a){return a.card_design===id}),txt=wlBalText(acct?money(balances()[acct.id]||0,acct.currency):money(1234.56,base()));
  var b=S.form&&S.form.bal||(c&&wlBalOf(c))||{x:7,y:40,c:'white',s:'m'};S.form.bal=Object.assign({},b);delete S.form.bal.auto;
  if(!c||!(c.bal&&isFinite(+c.bal.x)))setTimeout(function(){var d={id:id||'new',image:src.indexOf('data:')===0?src:(c?c.image:'')};if(!d.image)return;wlAutoBal(d).then(function(r){if(!r||!S.form||!S.form.bal||S.form.balMoved)return;S.form.bal={x:r.x,y:r.y,c:r.c,s:S.form.bal.s||'m'};wlBalShow()})},0);
  return '<div class="wl-pv ed" id="wl-ed" style="background-image:url(\''+src+'\')">'+wlBalHtml(S.form.bal,txt,true)+'</div>'+
    '<div class="wl-balopt"><div class="seg" role="group" aria-label="Balance colour">'+[['white','White'],['dark','Dark'],['gold','Gold']].map(function(x){return '<button type="button" data-act="wl-bc" data-v="'+x[0]+'" aria-pressed="'+(S.form.bal.c===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<div class="seg" role="group" aria-label="Balance size">'+[['s','Small'],['m','Medium'],['l','Large']].map(function(x){return '<button type="button" data-act="wl-bs" data-v="'+x[0]+'" aria-pressed="'+((S.form.bal.s||'m')===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
    (S.cardBalOk===false?'<div class="note"><span><b>One small step to keep this spot.</b> Until then the app picks a spot for you. Tap Copy setup script, then in Supabase open SQL Editor, New query, paste and Run.</span></div><div class="actions" style="margin:0 0 8px"><button class="btn" data-act="wl-bal-copy">Copy setup script</button><button class="btn" data-act="wl-bal-retry">I did it</button></div>':'')}
/* never let the balance run off the card: pull it back inside */
function wlBalFit(root){if(!root)return;root.querySelectorAll('.wl-bal').forEach(function(el){var P=el.parentNode.getBoundingClientRect(),r=el.getBoundingClientRect();if(!P.width)return;
  var maxL=(P.width*0.96-r.width)/P.width*100,maxT=(P.height*0.96-r.height)/P.height*100,l=parseFloat(el.style.left)||0,t=parseFloat(el.style.top)||0;
  if(l>maxL)el.style.left=Math.max(2,maxL)+'%';if(t>maxT)el.style.top=Math.max(2,maxT)+'%';
  if(r.width>P.width*0.92){var fs=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=Math.max(10,fs*P.width*0.9/r.width)+'px';el.style.left='3%'}})}
function wlBalShow(){var el=document.querySelector('#wl-ed .wl-bal'),b=S.form&&S.form.bal;if(!el||!b)return;el.style.left=b.x+'%';el.style.top=b.y+'%';el.className='wl-bal drag c-'+b.c+' s-'+(b.s||'m');
  wlBalFit($('#wl-ed'));if(S.form.bal&&$('#wl-ed .wl-bal')){var _e=$('#wl-ed .wl-bal');S.form.bal.x=parseFloat(_e.style.left)||S.form.bal.x;S.form.bal.y=parseFloat(_e.style.top)||S.form.bal.y}document.querySelectorAll('#sheet [data-act=wl-bc]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===b.c))});document.querySelectorAll('#sheet [data-act=wl-bs]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===(b.s||'m')))})}
(function(){var dr=null;
  document.addEventListener('pointerdown',function(e){var el=e.target.closest&&e.target.closest('#wl-ed .wl-bal');if(!el||!S.form||!S.form.bal)return;e.preventDefault();var r=el.getBoundingClientRect();dr={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add('on')});
  document.addEventListener('pointermove',function(e){if(!dr||e.pointerId!==dr.id)return;var ed=$('#wl-ed'),el=ed&&ed.querySelector('.wl-bal');if(!el)return;e.preventDefault();var R=ed.getBoundingClientRect(),w=el.offsetWidth/R.width*100,h=el.offsetHeight/R.height*100;
    var x=(e.clientX-dr.dx-R.left)/R.width*100,y=(e.clientY-dr.dy-R.top)/R.height*100;S.form.bal.x=Math.round(Math.max(0,Math.min(100-w,x))*10)/10;S.form.bal.y=Math.round(Math.max(0,Math.min(100-h,y))*10)/10;S.form.balMoved=true;wlBalShow()},{passive:false});
  var up=function(){if(!dr)return;dr=null;var el=document.querySelector('#wl-ed .wl-bal.on');if(el)el.classList.remove('on')};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)})();
Object.assign(ZACT,{'wl-bc':function(t){if(!S.form||!S.form.bal)return;S.form.bal.c=t.dataset.v;S.form.balMoved=true;wlBalShow()},'wl-bs':function(t){if(!S.form||!S.form.bal)return;S.form.bal.s=t.dataset.v;S.form.balMoved=true;wlBalShow()},
  'wl-bal-copy':function(){capCopy(BAL_SQL,'Copied. Now paste it in Supabase.')},'wl-bal-retry':async function(){await wlLoad();if(S.cardBalOk){toast('Ready. Place the balance and tap Save.');var f=S.form;if(f&&f.wlId)wlCardSheet(f.wlId)}else toast('Not ready yet. Check that the script ran without a red error.')}});

/* the account used most recently comes to the front of the wallet (and to the top when opened) */
function wlLastUse(){var m={};liveTx().forEach(function(t){var k=(t.date||'')+'|'+(t.created_at||'');[t.account_id,t.to_account_id].forEach(function(a){if(a&&(!m[a]||k>m[a]))m[a]=k})});return m}
function wlByUse(accs){var m=wlLastUse();return accs.slice().sort(function(a,b){var x=m[a.id]||'',y=m[b.id]||'';return x<y?-1:x>y?1:0})}
/* the currency label sits a little smaller than the number, like bank apps */
function wlBalText(s){return String(s).replace(/^(-?)([A-Z]{3})[\s ]+/,'$1<small class="cur">$2</small>')}
