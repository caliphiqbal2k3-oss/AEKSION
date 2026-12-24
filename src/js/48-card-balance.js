/* v118: the balance printed on each card in the opened wallet, placed where it reads best.
   Each design keeps its own spot, colour and size (card_designs.bal, database/17-card-balance.sql).
   Until you place it, the app picks the calmest part of the card and a readable colour. */
var BAL_SQL="-- AEKSION v118: where the balance sits on each card design (position, colour, size)\nalter table public.card_designs add column if not exists bal jsonb;\nnotify pgrst, 'reload schema';\n";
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
function wlLab(b){return b&&(b.l==='beside'||b.l==='none'||b.l==='free')?b.l:'above'}
function wlBalHtml(b,text,drag){b=b||{x:7,y:40,c:'white',s:'m'};var x=Math.max(0,Math.min(92,+b.x||0)),y=Math.max(0,Math.min(92,+b.y||0)),l=wlLab(b),cc=(b.c==='dark'||b.c==='gold'?b.c:'white'),ss=(b.s==='s'||b.s==='l'?b.s:'m');
  var h='<span class="wl-bal c-'+cc+' s-'+ss+' l-'+(l==='free'?'none':l)+(drag?' drag':'')+'" style="left:'+x+'%;top:'+y+'%"'+(drag?' role="slider" aria-label="Balance amount: drag to move"':'')+'>'+(l==='none'||l==='free'?'':'<span class="wl-lab">Balance</span>')+'<span class="wl-amt">'+text+'</span></span>';
  /* the word Balance placed on its own */
  if(l==='free'){var lx=Math.max(0,Math.min(95,+b.lx||0)),ly=Math.max(0,Math.min(95,+b.ly||0));h+='<span class="wl-labf c-'+cc+' s-'+ss+(drag?' drag':'')+'" style="left:'+lx+'%;top:'+ly+'%"'+(drag?' role="slider" aria-label="The word Balance: drag to move"':'')+'>Balance</span>'}
  return h}
/* the opened wallet: the balance sits on the card, nothing under it */
async function wlOpen(){var b=balances(),tb=totalBase(b),ft=fundsTotal(),held=amanaHeld(),safe=r2(tb.sum-ft-held),accs=wlByUse(activeAccounts()).reverse();
  await Promise.all(accs.map(function(a){var d=wlDesign(a);return d&&!(d.bal&&isFinite(+d.bal.x))?wlAutoBal(d):null}));
  var h='<h2>Your wallet</h2><p class="sm muted">Tap a card to change its design or details.</p>';
  /* v147: tabs All · AED · PKR · Cash at the top; tap or swipe to switch. AED and PKR show banks, wallets, then cash, with Total in accounts and Total with cash. */
  S.wlTabs=wlTabsFor(accs);S.wlTab='all';/* opens on All every time */
  h+='<div class="seg wl-tabs" role="tablist" aria-label="Which cards">'+S.wlTabs.map(function(t){return '<button role="tab" data-act="wl-tab" data-v="'+esc(t[0])+'" aria-pressed="'+(S.wlTab===t[0])+'">'+esc(t[1])+'</button>'}).join('')+'</div>'+
    '<div id="wl-pane" class="wl-pane">'+wlPane(S.wlTab,accs,b)+'</div>';
  h+='<h3 class="wl-sec">Overall</h3><div class="wl-sum"><div><span>In all accounts</span><b>'+money(tb.sum,base())+'</b></div>'+
    (ft>0?'<div><span>− Funds</span><b>'+money(ft,base())+'</b></div>':'')+(held>0?'<div><span>− Amana (held for others)</span><b>'+money(held,base())+'</b></div>':'')+
    '<div class="tot"><span>= Cash in hand</span><b>'+money(safe,base())+'</b></div>'+pkWalletLine()+'</div>'+
    '<div class="actions"><button class="btn" data-act="wl-lib">Card library</button><button class="btn" data-act="close">Close</button></div>';
  showSheet(h);requestAnimationFrame(function(){wlBalFit(document.getElementById('sheet'))})};

/* v147: the wallet tabs and what each one shows */
var WL_KO={bank:0,wallet:1,cash:2};
function wlCurs(accs){var c0=alCur(),cs=[];accs.forEach(function(a){if(cs.indexOf(a.currency)<0)cs.push(a.currency)});return cs.sort(function(x,y){return (x===c0?-1:0)-(y===c0?-1:0)||(x===base()?-1:0)-(y===base()?-1:0)})}
function wlTabsFor(accs){var t=[['all','All']];wlCurs(accs).forEach(function(c){t.push([c,c])});if(accs.some(function(a){return a.kind==='cash'}))t.push(['cash','Cash']);return t}
function wlCardBtn(a,b){var d=wlDesign(a),u=d&&wlImg(d),bal=wlBalText(money(b[a.id]||0,a.currency));
  return '<button class="wl-big" data-act="acc" data-id="'+esc(a.id)+'" aria-label="'+esc(a.name)+', '+esc(String(bal).replace(/<[^>]*>/g,''))+'">'+(u?'<span class="wl-bc img" style="background-image:url(\''+u+'\')">'+wlBalHtml(wlBalOf(d),bal)+'</span>':'<span class="wl-bc none"><b>'+esc(a.name)+'</b><span class="wl-nb">'+bal+'</span><small>No design yet</small></span>')+'</button>'}
function wlPane(tab,accs,b){var sum=function(l){return r2(l.reduce(function(x,a){return x+(+b[a.id]||0)},0))},cs=wlCurs(accs),byKind=function(x,y){return (WL_KO[x.kind]||0)-(WL_KO[y.kind]||0)};
  if(tab==='all'){var l=accs.slice().sort(function(x,y){return cs.indexOf(x.currency)-cs.indexOf(y.currency)||byKind(x,y)});return '<div class="wl-list">'+l.map(function(a){return wlCardBtn(a,b)}).join('')+'</div>'}
  if(tab==='cash'){var c=accs.filter(function(a){return a.kind==='cash'}).sort(function(x,y){return cs.indexOf(x.currency)-cs.indexOf(y.currency)}),cc=[];c.forEach(function(a){if(cc.indexOf(a.currency)<0)cc.push(a.currency)});
    return '<div class="wl-list">'+c.map(function(a){return wlCardBtn(a,b)}).join('')+'</div><div class="wl-sum wl-gsum">'+cc.map(function(x,i){return '<div'+(i===cc.length-1?' class="tot"':'')+'><span>Cash '+esc(x)+'</span><b>'+money(sum(c.filter(function(a){return a.currency===x})),x)+'</b></div>'}).join('')+'</div>'}
  var l2=accs.filter(function(a){return a.currency===tab}).sort(byKind),nc=l2.filter(function(a){return a.kind!=='cash'}),hc=nc.length<l2.length;
  return '<div class="wl-list">'+l2.map(function(a){return wlCardBtn(a,b)}).join('')+'</div><div class="wl-sum wl-gsum"><div'+(hc?'':' class="tot"')+'><span>Total in accounts</span><b>'+money(sum(nc),tab)+'</b></div>'+(hc?'<div class="tot"><span>Total with cash</span><b>'+money(sum(l2),tab)+'</b></div>':'')+'</div>'}
function wlTabGo(v){var accs=wlByUse(activeAccounts()).reverse(),p=$('#wl-pane');if(!p)return;S.wlTab=v;p.innerHTML=wlPane(v,accs,balances());
  document.querySelectorAll('#sheet .wl-tabs [data-act=wl-tab]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===v))});wlBalFit(p)}
Object.assign(ZACT,{'wl-tab':function(t){wlTabGo(t.dataset.v)}});
/* swipe left / right on the cards to go to the next / previous tab */
(function(){var x0=null,y0=null;document.addEventListener('touchstart',function(e){var p=e.target.closest&&e.target.closest('#wl-pane');if(!p||e.touches.length!==1){x0=null;return}x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  document.addEventListener('touchend',function(e){if(x0===null||!S.wlTabs)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5)return;
    var i=S.wlTabs.map(function(q){return q[0]}).indexOf(S.wlTab),j=i+(dx<0?1:-1);if(j<0||j>=S.wlTabs.length)return;wlTabGo(S.wlTabs[j][0])},{passive:true})})();
/* the design window: drag the balance, pick its colour and size */
function wlBalEditor(src,c,id){var acct=id&&S.accounts.find(function(a){return a.card_design===id}),txt=wlBalText(acct?money(balances()[acct.id]||0,acct.currency):money(1234.56,base()));
  var b=S.form&&S.form.bal||(c&&wlBalOf(c))||{x:7,y:40,c:'white',s:'m'};S.form.bal=Object.assign({},b);delete S.form.bal.auto;S.form.balTxt=txt;
  if(!c||!(c.bal&&isFinite(+c.bal.x)))setTimeout(function(){var d={id:id||'new',image:src.indexOf('data:')===0?src:(c?c.image:'')};if(!d.image)return;wlAutoBal(d).then(function(r){if(!r||!S.form||!S.form.bal||S.form.balMoved)return;S.form.bal={x:r.x,y:r.y,c:r.c,s:S.form.bal.s||'m',l:wlLab(S.form.bal)};wlBalShow()})},0);
  return '<div class="wl-pv ed" id="wl-ed" style="background-image:url(\''+src+'\')">'+wlBalHtml(S.form.bal,txt,true)+'</div>'+
    '<div class="wl-balopt"><div class="seg" role="group" aria-label="Balance colour">'+[['white','White'],['dark','Dark'],['gold','Gold']].map(function(x){return '<button type="button" data-act="wl-bc" data-v="'+x[0]+'" aria-pressed="'+(S.form.bal.c===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<div class="seg" role="group" aria-label="Balance size">'+[['s','Small'],['m','Medium'],['l','Large']].map(function(x){return '<button type="button" data-act="wl-bs" data-v="'+x[0]+'" aria-pressed="'+((S.form.bal.s||'m')===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<div class="seg" role="group" aria-label="The word Balance">'+[['above','Label above'],['beside','Beside'],['none','No label']].map(function(x){return '<button type="button" data-act="wl-bl" data-v="'+x[0]+'" aria-pressed="'+(wlLab(S.form.bal)===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+
    (S.cardBalOk===false?'<div class="note"><span><b>One small step to keep this spot.</b> Until then the app picks a spot for you. Tap Copy setup script, then in Supabase open SQL Editor, New query, paste and Run.</span></div><div class="actions" style="margin:0 0 8px"><button class="btn" data-act="wl-bal-copy">Copy setup script</button><button class="btn" data-act="wl-bal-retry">I did it</button></div>':'')}
/* never let the balance run off the card: pull it back inside */
function wlBalFit(root){if(!root)return;root.querySelectorAll('.wl-bal,.wl-labf').forEach(function(el){var P=el.parentNode.getBoundingClientRect(),r=el.getBoundingClientRect();if(!P.width)return;
  var maxL=(P.width*0.97-r.width)/P.width*100,maxT=(P.height*0.97-r.height)/P.height*100,l=parseFloat(el.style.left)||0,t=parseFloat(el.style.top)||0;
  if(l>maxL)el.style.left=Math.max(1,maxL)+'%';if(t>maxT)el.style.top=Math.max(1,maxT)+'%';
  if(el.classList.contains('wl-bal')&&r.width>P.width*0.92){var fs=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=Math.max(10,fs*P.width*0.9/r.width)+'px';el.style.left='3%'}})}
function wlBalShow(){var ed=$('#wl-ed'),b=S.form&&S.form.bal;if(!ed||!b)return;ed.querySelectorAll('.wl-bal,.wl-labf').forEach(function(x){x.remove()});ed.insertAdjacentHTML('beforeend',wlBalHtml(b,S.form.balTxt||'',true));wlBalFit(ed);
  var a=ed.querySelector('.wl-bal'),f=ed.querySelector('.wl-labf');if(a){b.x=parseFloat(a.style.left);b.y=parseFloat(a.style.top)}if(f){b.lx=parseFloat(f.style.left);b.ly=parseFloat(f.style.top)}
  document.querySelectorAll('#sheet [data-act=wl-bl]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===wlLab(b)))});document.querySelectorAll('#sheet [data-act=wl-bc]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===b.c))});document.querySelectorAll('#sheet [data-act=wl-bs]').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===(b.s||'m')))})}
(function(){var dr=null;
  var pos=function(el){var R=$('#wl-ed').getBoundingClientRect(),r=el.getBoundingClientRect();return [(r.left-R.left)/R.width*100,(r.top-R.top)/R.height*100]};
  document.addEventListener('pointerdown',function(e){var t=e.target.closest&&e.target.closest('#wl-ed .wl-labf,#wl-ed .wl-bal .wl-lab,#wl-ed .wl-bal');if(!t||!S.form||!S.form.bal)return;e.preventDefault();var b=S.form.bal,kind='a';
    if(t.classList.contains('wl-lab')){var p0=pos(t);b.l='free';b.lx=p0[0];b.ly=p0[1];if(wlLab(b)==='free'){var a0=$('#wl-ed .wl-amt');if(a0){var pa=pos(a0);b.x=pa[0];b.y=pa[1]}}wlBalShow();t=$('#wl-ed .wl-labf');kind='l'}
    else if(t.classList.contains('wl-labf'))kind='l';
    var r=t.getBoundingClientRect();dr={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top,k:kind};try{t.setPointerCapture(e.pointerId)}catch(x){}t.classList.add('on')});
  document.addEventListener('pointermove',function(e){if(!dr||e.pointerId!==dr.id)return;var ed=$('#wl-ed'),el=ed&&ed.querySelector(dr.k==='l'?'.wl-labf':'.wl-bal');if(!el)return;e.preventDefault();var R=ed.getBoundingClientRect(),w=el.offsetWidth/R.width*100,h=el.offsetHeight/R.height*100;
    var x=Math.round(Math.max(0,Math.min(100-w,(e.clientX-dr.dx-R.left)/R.width*100))*10)/10,y=Math.round(Math.max(0,Math.min(100-h,(e.clientY-dr.dy-R.top)/R.height*100))*10)/10;
    if(dr.k==='l'){S.form.bal.lx=x;S.form.bal.ly=y}else{S.form.bal.x=x;S.form.bal.y=y}S.form.balMoved=true;el.style.left=x+'%';el.style.top=y+'%'},{passive:false});
  var up=function(){if(!dr)return;dr=null;document.querySelectorAll('#wl-ed .on').forEach(function(x){x.classList.remove('on')})};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)})();
Object.assign(ZACT,{'wl-bl':function(t){if(!S.form||!S.form.bal)return;S.form.bal.l=t.dataset.v;delete S.form.bal.lx;delete S.form.bal.ly;S.form.balMoved=true;wlBalShow()},'wl-bc':function(t){if(!S.form||!S.form.bal)return;S.form.bal.c=t.dataset.v;S.form.balMoved=true;wlBalShow()},'wl-bs':function(t){if(!S.form||!S.form.bal)return;S.form.bal.s=t.dataset.v;S.form.balMoved=true;wlBalShow()},
  'wl-bal-copy':function(){capCopy(BAL_SQL,'Copied. Now paste it in Supabase.')},'wl-bal-retry':async function(){await wlLoad();if(S.cardBalOk){toast('Ready. Place the balance and tap Save.');var f=S.form;if(f&&f.wlId)wlCardSheet(f.wlId)}else toast('Not ready yet. Check that the script ran without a red error.')}});

/* the account used most recently comes to the front of the wallet (and to the top when opened) */
function wlLastUse(){var m={};liveTx().forEach(function(t){var k=(t.date||'')+'|'+(t.created_at||'');[t.account_id,t.to_account_id].forEach(function(a){if(a&&(!m[a]||k>m[a]))m[a]=k})});return m}
function wlByUse(accs){var m=wlLastUse();return accs.slice().sort(function(a,b){var x=m[a.id]||'',y=m[b.id]||'';return x<y?-1:x>y?1:0})}
/* the currency label sits a little smaller than the number, like bank apps */
/* the Dirham sign drawn from the app's own Dirham font outline, sized to the digits and sitting on their baseline */
var WL_DH='<svg class="wl-dh" viewBox="30 -10 829 750" role="img" aria-label="AED"><path class="sh" transform="matrix(1 0 0 -1 0 742)" d="M394 720 441 716 466 712 495 706 531 695 552 688 577 676 606 660 629 644 651 625 675 600 691 579 707 552 717 533 728 505 738 472 740 468H789L810 466L823 460L831 454L841 446L848 436L854 422L858 410L859 394V377L856 378L843 389L836 392L820 396H752L751 395L750 328L753 324H793L805 322L821 317L834 309L842 301L846 295L854 277L858 262L859 234H857L841 246L828 251L806 252H740L738 250L730 218L713 177L703 158L691 139L666 108L638 81L606 58L571 39L549 30L522 21L494 13L467 8L424 2L400 0H105L104 1L117 19L125 34L131 51L135 71L136 86L138 146V250L136 252H85L72 256L62 261L55 267L43 281L34 300L30 320V340L32 341L46 331L53 327L62 324L73 323L136 324L138 326V393L135 396H93L84 397L75 399L64 404L54 412L42 426L33 445L30 462V485H32L38 479L47 474L64 468L117 467L135 468L138 470V608L136 638L132 660L125 680L119 695L106 718V720ZM248 36 330 35 377 37 414 41 436 45 465 53 488 62 506 71 522 82 540 97 562 121 577 141 591 168 601 191 609 216 616 250 615 251H248L246 249L247 37ZM247 325 249 323H621L624 326V393L623 396H249L247 394ZM247 470 249 468H615L616 470L611 495L599 535L590 558L578 579L561 604L545 621L528 636L507 650L489 660L467 669L444 675L417 681L396 682L345 684H249L247 682Z"/><path class="fg" transform="matrix(1 0 0 -1 0 720)" d="M394 720 441 716 466 712 495 706 531 695 552 688 577 676 606 660 629 644 651 625 675 600 691 579 707 552 717 533 728 505 738 472 740 468H789L810 466L823 460L831 454L841 446L848 436L854 422L858 410L859 394V377L856 378L843 389L836 392L820 396H752L751 395L750 328L753 324H793L805 322L821 317L834 309L842 301L846 295L854 277L858 262L859 234H857L841 246L828 251L806 252H740L738 250L730 218L713 177L703 158L691 139L666 108L638 81L606 58L571 39L549 30L522 21L494 13L467 8L424 2L400 0H105L104 1L117 19L125 34L131 51L135 71L136 86L138 146V250L136 252H85L72 256L62 261L55 267L43 281L34 300L30 320V340L32 341L46 331L53 327L62 324L73 323L136 324L138 326V393L135 396H93L84 397L75 399L64 404L54 412L42 426L33 445L30 462V485H32L38 479L47 474L64 468L117 467L135 468L138 470V608L136 638L132 660L125 680L119 695L106 718V720ZM248 36 330 35 377 37 414 41 436 45 465 53 488 62 506 71 522 82 540 97 562 121 577 141 591 168 601 191 609 216 616 250 615 251H248L246 249L247 37ZM247 325 249 323H621L624 326V393L623 396H249L247 394ZM247 470 249 468H615L616 470L611 495L599 535L590 558L578 579L561 604L545 621L528 636L507 650L489 660L467 669L444 675L417 681L396 682L345 684H249L247 682Z"/></svg>';
function wlBalText(s){return String(s).replace(/^(-?)([A-Z]{3})[\s\u00a0]+/,function(m,neg,cur){return neg+(cur==='AED'?WL_DH:'<small class="cur">'+cur+'</small>')})}
