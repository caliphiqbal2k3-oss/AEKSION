/* v113: the gold wallet on Home. Cash in hand sits on the front pocket; one card per account sits in the tray.
   Card designs are pictures the user uploads to the Card library (table card_designs, database/15-wallet-cards.sql)
   and puts on an account (accounts.card_design, accounts.card_last4). Without the setup script the wallet still
   shows, with plain cards. */
var WL_SQL="-- AEKSION: wallet card designs (run once in Supabase SQL Editor)\ncreate table if not exists public.card_designs (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  name text not null default '' check (char_length(name) <= 60),\n  image text not null check (image like 'data:image/%' and char_length(image) < 400000),\n  created_at timestamptz not null default now()\n);\nalter table public.card_designs enable row level security;\ndrop policy if exists \"owner only\" on public.card_designs;\ncreate policy \"owner only\" on public.card_designs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\nrevoke all on public.card_designs from anon;\ngrant select, insert, update, delete on public.card_designs to authenticated;\nalter table public.accounts add column if not exists card_design uuid;\nalter table public.accounts add column if not exists card_last4 text;\nalter table public.accounts drop constraint if exists accounts_card_last4_check;\nalter table public.accounts add constraint accounts_card_last4_check check (card_last4 is null or card_last4 ~ '^[0-9]{3,4}$');\nnotify pgrst, 'reload schema';\n";
S.cards=S.cards||[];S.cardsOk=false;
async function wlLoad(){try{var r=await fetchAll('card_designs');S.cards=(r||[]).slice().sort(function(a,b){return a.created_at<b.created_at?-1:1});S.cardsOk=true}catch(e){S.cards=[];S.cardsOk=false}}
(function(){var _la=loadAll;loadAll=async function(){var r=await _la.apply(this,arguments);await wlLoad();return r}})();
(function(){var _sd=snapData;snapData=function(){var o=_sd.apply(this,arguments);try{o.d.cards=S.cards;o.d.cardsOk=S.cardsOk}catch(e){}return o};
  var _ap=applySnap;applySnap=function(sn){var r=_ap.apply(this,arguments);try{S.cards=sn.d.cards||[];S.cardsOk=!!sn.d.cardsOk}catch(e){}return r};
  var _so=signOut;signOut=async function(){S.cards=[];S.cardsOk=false;return _so.apply(this,arguments)}})();
/* a restore into a database without the setup script must not send the card columns */
(function(){var _ic=insertChunks;insertChunks=function(t,rows){if(t==='accounts'&&!S.cardsOk)rows=rows.map(function(r){var o=Object.assign({},r);delete o.card_design;delete o.card_last4;return o});return _ic.call(this,t,rows)}})();

/* pictures: data URLs become blob URLs once, so a re-render does not copy big strings around */
var WL_URL={};
function wlSafe(s){return typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)}
function wlImg(d){if(!d||!wlSafe(d.image))return '';var k=WL_URL[d.id];if(k&&k.src===d.image)return k.url;
  try{var p=d.image.split(','),b=atob(p[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    var url=URL.createObjectURL(new Blob([u],{type:p[0].slice(5,p[0].indexOf(';'))}));if(k)try{URL.revokeObjectURL(k.url)}catch(e){}WL_URL[d.id]={src:d.image,url:url};return url}catch(e){return d.image}}
function wlDesign(a){return a&&a.card_design&&S.cards.find(function(c){return c.id===a.card_design})||null}
function wlCard(a,i,cls,style){var d=wlDesign(a),u=d&&wlImg(d);style=style||'';
  if(u)return '<span class="'+cls+' img" style="'+style+'background-image:url(\''+u+'\')" aria-hidden="true"></span>';
  return '<span class="'+cls+' none" style="'+style+'" aria-hidden="true"><small>No design yet</small></span>'}
var WL_IC='<svg viewBox="0 0 32 24" fill="none" stroke="rgba(90,58,10,.78)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="24" height="15" rx="3"/><path d="M4 9.5h24"/><rect x="19" y="11.5" width="9" height="5" rx="1.6"/><circle cx="22" cy="14" r="0.9" fill="rgba(90,58,10,.85)" stroke="none"/></svg>';

/* Home: wrap the Cash in hand card in the wallet */
function wlDecorate(){if(S.view!=='home')return;var c=document.querySelector('#app .hero.cash');if(!c||c.closest('.wl'))return;
  /* only accounts with a design go in the tray; with none it is the empty gold tray */
  var accs=activeAccounts().filter(function(a){var d=wlDesign(a);return d&&wlSafe(d.image)}),n=accs.length,end=n>1?Math.min(24,4+15*(n-1)):10,top=n>1?4:10,step=n>1?(end-4)/(n-1):0;
  var w=document.createElement('div');w.className='wl';w.setAttribute('role','button');w.tabIndex=0;w.dataset.act='wl-open';w.setAttribute('aria-label','Open your wallet: every account and its balance');
  var h='<img class="wl-tray" src="wallet-tray.webp" alt="" draggable="false"><span class="wl-fx wl-fxt" aria-hidden="true"></span><span class="wl-cards">';
  accs.forEach(function(a,i){h+=wlCard(a,i,'wl-cd','top:'+(top+i*step).toFixed(2)+'%;z-index:'+(i+1)+';')});
  h+='</span><img class="wl-pock" src="wallet-pocket.webp" alt="" draggable="false"><span class="wl-fx wl-fxp" aria-hidden="true"></span><span class="wl-ic" aria-hidden="true">'+WL_IC+'</span><span class="wl-engr" aria-hidden="true">AEKSION</span>';
  w.innerHTML=h;c.parentNode.insertBefore(w,c);w.appendChild(c);c.classList.add('wl-on');
  var extra=[].slice.call(c.querySelectorAll('.hero-sub.bills'));if(extra.length){var nt=document.createElement('div');nt.className='wl-notes';extra.forEach(function(x){nt.appendChild(x)});w.parentNode.insertBefore(nt,w.nextSibling)}}
/* a long amount shrinks so it never runs under the icon or off the pocket */
function wlFit(){var c=document.querySelector('#app .wl .hero.cash.wl-on'),n=c&&c.querySelector('.hero-num'),ic=document.querySelector('#app .wl .wl-ic');if(!n)return;n.style.removeProperty('font-size');
  var cr=c.getBoundingClientRect(),ir=ic?ic.getBoundingClientRect():null,fs=parseFloat(getComputedStyle(n).fontSize)||40,i=0;
  var room=function(){var r=n.getBoundingClientRect(),max=cr.right-cr.left-(parseFloat(getComputedStyle(c).paddingLeft)||0)*2;if(ir&&r.top<ir.bottom-2)max=ir.left-r.left-8;var w=0,rg=document.createRange();rg.selectNodeContents(n);w=rg.getBoundingClientRect().width;return w<=max};
  while(!room()&&fs>16&&i++<40){fs-=1;n.style.setProperty('font-size',fs+'px','important')}}
(function(){var _r=render;render=function(){var r=_r.apply(this,arguments);try{wlDecorate();wlFit()}catch(e){}return r}})();
window.addEventListener('resize',function(){try{wlFit()}catch(e){}});
try{document.fonts&&document.fonts.ready.then(function(){try{wlFit()}catch(e){}})}catch(e){}
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('wl')){e.preventDefault();wlOpen()}});

/* the opened wallet */
function wlOpen(){var b=balances(),tb=totalBase(b),ft=fundsTotal(),held=amanaHeld(),safe=r2(tb.sum-ft-held),accs=activeAccounts();
  var h='<h2>Your wallet</h2><p class="sm muted">Tap a card to change its design or details.</p><div class="wl-list">';
  accs.forEach(function(a,i){h+='<button class="wl-big" data-act="acc" data-id="'+esc(a.id)+'">'+wlCard(a,i,'wl-bc')+'<span class="wl-row"><span><b>'+esc(a.name)+'</b>'+(a.card_last4?' <small>•••• '+esc(a.card_last4)+'</small>':'')+'</span><b>'+money(b[a.id]||0,a.currency)+'</b></span></button>'});
  h+='</div><div class="wl-sum"><div><span>In all accounts</span><b>'+money(tb.sum,base())+'</b></div>'+
    (ft>0?'<div><span>− Funds</span><b>'+money(ft,base())+'</b></div>':'')+(held>0?'<div><span>− Amana (held for others)</span><b>'+money(held,base())+'</b></div>':'')+
    '<div class="tot"><span>= Cash in hand</span><b>'+money(safe,base())+'</b></div></div>'+
    '<div class="actions"><button class="btn" data-act="wl-lib">Card library</button><button class="btn" data-act="close">Close</button></div>';
  showSheet(h)}

/* Card library */
function wlUsedOn(id){return S.accounts.filter(function(a){return a.card_design===id}).map(function(a){return a.name})}
function wlLib(){if(!S.cardsOk){wlSetup();return}
  var h='<h2>Card library</h2><p class="sm muted">Your card designs. Put one on an account from that account (tap it in your wallet). Best size: 1000 × 630 pixels, with the bank name in the top quarter, because that part shows in the wallet.</p><div class="wl-grid">';
  S.cards.forEach(function(c){var on=wlUsedOn(c.id);h+='<button class="wl-lc" data-act="wl-card" data-id="'+esc(c.id)+'"><span class="wl-lim" style="background-image:url(\''+wlImg(c)+'\')"></span><b>'+esc(c.name||'Untitled')+'</b><small>'+(on.length?'On '+esc(on.join(', ')):'Not on an account')+'</small></button>'});
  h+='<button class="wl-add" data-act="wl-add"><b aria-hidden="true">+</b>Add a design</button></div><input type="file" id="wl-file" accept="image/png,image/jpeg,image/webp" hidden><div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Close</button></div>';
  showSheet(h)}
function wlSetup(){showSheet('<h2>One small step</h2><p class="sm muted">Card designs need one small change in your database. Tap <b>Copy setup script</b>. Open Supabase, then SQL Editor, then New query, paste it and tap Run. Then come back here and tap <b>I did it</b>.</p><div class="actions"><button class="btn primary" data-act="wl-copy">Copy setup script</button><button class="btn" data-act="wl-retry">I did it</button></div><div class="err" id="wl-err" role="alert"></div>')}
function wlCopy(){var done=function(){toast('Copied. Now paste it in Supabase.')};
  var fb=function(){showSheet('<h2>Setup script</h2><p class="sm muted">Press and hold inside the box, choose Select All, then Copy.</p><textarea id="sqlbox" readonly rows="4" style="width:100%;font-size:12px;border-radius:10px;border:1px solid var(--line);padding:8px;background:var(--surface);color:var(--ink)">'+esc(WL_SQL)+'</textarea><button class="btn" data-act="wl-lib">Back</button>');var t=$('#sqlbox');if(t){t.focus();t.select()}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(WL_SQL).then(done,fb);else fb()}
async function wlRetry(){await wlLoad();if(S.cardsOk){try{S.accounts=(await fetchAll('accounts')).sort(function(a,b){return a.sort-b.sort||(a.created_at<b.created_at?-1:1)})}catch(e){}wlLib();toast('Ready')}else{var e=$('#wl-err');if(e)e.textContent='Not ready yet. Check that the script ran without a red error, then try again.'}}

/* picture → card-shaped JPEG: trims see-through edges, crops to 1000:630, fills see-through corners with the card's own colour */
function wlPrep(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('That picture could not be opened.'))};
  im.onload=function(){try{var W=im.naturalWidth,H=im.naturalHeight;if(!W||!H)throw new Error('That picture could not be opened.');
    var sc=Math.min(1,600/Math.max(W,H)),t=document.createElement('canvas');t.width=Math.max(1,Math.round(W*sc));t.height=Math.max(1,Math.round(H*sc));var tx=t.getContext('2d');tx.drawImage(im,0,0,t.width,t.height);
    var px=tx.getImageData(0,0,t.width,t.height).data,x0=t.width,y0=t.height,x1=-1,y1=-1;for(var y=0;y<t.height;y++)for(var x=0;x<t.width;x++)if(px[(y*t.width+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0)throw new Error('That picture is empty.');
    var bx=x0/sc,by=y0/sc,bw=(x1-x0+1)/sc,bh=(y1-y0+1)/sc,R=1000/630;if(bw/bh>R){var nw=bh*R;bx+=(bw-nw)/2;bw=nw}else{var nh=bw/R;by+=(bh-nh)/2;bh=nh}
    var mid=(Math.round((y0+y1)/2)*t.width+Math.round(x0+(x1-x0)*0.12))*4,fill='rgb('+px[mid]+','+px[mid+1]+','+px[mid+2]+')';
    var c=document.createElement('canvas');c.width=900;c.height=567;var cx=c.getContext('2d');cx.fillStyle=fill;cx.fillRect(0,0,900,567);cx.drawImage(im,bx,by,bw,bh,0,0,900,567);URL.revokeObjectURL(u);
    var q=0.86,d=c.toDataURL('image/jpeg',q);while(d.length>380000&&q>0.4){q-=0.1;d=c.toDataURL('image/jpeg',q)}res(d)}catch(e){URL.revokeObjectURL(u);rej(e)}};im.src=u})}
document.addEventListener('change',async function(e){var t=e.target;if(!t||t.id!=='wl-file'||!t.files||!t.files[0])return;var f=t.files[0],err=$('#wl-err');
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)){if(err)err.textContent='Choose a PNG, JPG or WebP picture.';return}
  if(f.size>25e6){if(err)err.textContent='That picture is too big. Choose one under 25 MB.';return}
  try{var d=await wlPrep(f);S.form={wlNew:d};var nm=f.name.replace(/\.[a-z0-9]+$/i,'').replace(/[_-]+/g,' ').slice(0,60);
    showSheet('<h2>New card design</h2><span class="wl-pv" style="background-image:url(\''+d+'\')"></span><p class="sm muted">This is how it will look. The top quarter is the part that shows in the wallet.</p><div class="field"><label for="wl-name">Name</label><input type="text" id="wl-name" maxlength="60" value="'+esc(nm)+'"></div>'+wlUseField(null)+'<div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="wl-lib">Cancel</button><button class="btn primary" data-act="card-save">Save</button></div>')}
  catch(x){if(err)err.textContent=(x&&x.message)||'That picture could not be opened.'}});
function wlCardSheet(id){var c=S.cards.find(function(x){return x.id===id});if(!c){wlLib();return}var on=wlUsedOn(id);S.form={wlId:id};
  showSheet('<h2>Card design</h2><span class="wl-pv" style="background-image:url(\''+wlImg(c)+'\')"></span><p class="sm muted">'+(on.length?'On '+esc(on.join(', '))+'.':'Not on an account yet. Choose one below and tap Save.')+'</p><div class="field"><label for="wl-name">Name</label><input type="text" id="wl-name" maxlength="60" value="'+esc(c.name||'')+'"></div>'+wlUseField(id)+'<div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="wl-lib">Back</button><button class="btn primary" data-act="card-save">Save</button></div><div class="actions"><button class="btn danger" data-act="wl-del">Remove design</button></div>')}
async function wlSave(){var f=S.form||{},err=$('#wl-err'),nm=(($('#wl-name')||{}).value||'').trim().slice(0,60);
  var use=$('#wl-use'),target=use?use.value:null;
  try{var did=f.wlId;if(f.wlNew){var r=await insertRows('card_designs',[{name:nm,image:f.wlNew}]);S.cards=S.cards.concat(r);did=r[0].id;S.form={wlId:did}}
    else if(f.wlId){var u=await updateRow('card_designs',f.wlId,{name:nm});S.cards=S.cards.map(function(c){return c.id===u.id?u:c})}
    if(did&&target!==null)await wlUseOn(did,target);
    var on=did?wlUsedOn(did):[];toast(on.length?'Saved. It is on '+on.join(', ')+' now.':(f.wlNew?'Design added':'Saved'));
    S.form=null;wlLib();render()}catch(e){if(err)err.textContent=friendly(e)}}
function wlDelAsk(){var id=S.form&&S.form.wlId,on=wlUsedOn(id);if(!id)return;
  showSheet('<h2>Remove this design?</h2><p class="muted">'+(on.length?'It is on <b>'+esc(on.join(', '))+'</b>. '+(on.length>1?'Those accounts':'That account')+' will show no card in the wallet. ':'')+'The picture is deleted for good. Your accounts and money are not touched.</p><div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="wl-card" data-id="'+esc(id)+'">Keep it</button><button class="btn danger" data-act="wl-del-go">Remove</button></div>')}
async function wlDelGo(){var id=S.form&&S.form.wlId,err=$('#wl-err');if(!id)return;
  try{var used=S.accounts.filter(function(a){return a.card_design===id});for(var i=0;i<used.length;i++){var u=await updateRow('accounts',used[i].id,{card_design:null});S.accounts=S.accounts.map(function(a){return a.id===u.id?u:a})}
    await deleteRow('card_designs',id);S.cards=S.cards.filter(function(c){return c.id!==id});S.form=null;wlLib();render();toast('Design removed')}catch(e){if(err)err.textContent=friendly(e)}}

/* the design goes on exactly the account chosen in "Use on account" */
function wlUseField(id){var cur=id?S.accounts.find(function(a){return a.card_design===id&&!a.archived}):null;
  return '<div class="field"><label for="wl-use">Use on account</label><select id="wl-use"><option value="">Not on an account</option>'+activeAccounts().map(function(a){var o=wlDesign(a);return '<option value="'+esc(a.id)+'"'+(cur&&cur.id===a.id?' selected':'')+'>'+esc(a.name)+(o&&o.id!==id?' (has '+esc(o.name||'a design')+')':'')+'</option>'}).join('')+'</select></div>'}
async function wlUseOn(did,target){var ch=S.accounts.filter(function(a){return (a.card_design===did&&a.id!==target)||(target&&a.id===target&&a.card_design!==did)});
  for(var i=0;i<ch.length;i++){var u=await updateRow('accounts',ch[i].id,{card_design:ch[i].id===target?did:null});S.accounts=S.accounts.map(function(a){return a.id===u.id?u:a})}}
/* account sheet: Card design and last 4 digits */
function wlAccFields(id){var err=$('#a-err');if(!err||!S.cardsOk)return;var a=id?acc(id):null;
  var d=document.createElement('div');d.className='wl-accf';
  d.innerHTML='<div class="two"><div class="field"><label for="a-card">Card design</label><select id="a-card"><option value="">No design</option>'+S.cards.map(function(c){return '<option value="'+esc(c.id)+'"'+(a&&a.card_design===c.id?' selected':'')+'>'+esc(c.name||'Untitled')+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label for="a-l4">Card last 4 digits</label><input type="text" id="a-l4" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Optional" value="'+esc(a&&a.card_last4||'')+'"></div></div><span class="wl-pv sm" id="a-cpv" hidden></span>'+
    '<p class="sm muted">'+(S.cards.length?'':'No designs yet. ')+'Add or change designs in your <button type="button" class="linkbtn" data-act="wl-lib">Card library</button>.</p>';
  err.parentNode.insertBefore(d,err);wlAccPrev();try{if(typeof gvSheet==='function')gvSheet()}catch(e){}}
function wlAccPrev(){var s=$('#a-card'),p=$('#a-cpv');if(!s||!p)return;var c=s.value&&S.cards.find(function(x){return x.id===s.value});p.hidden=!c;if(c)p.style.backgroundImage="url('"+wlImg(c)+"')"}
document.addEventListener('change',function(e){if(e.target&&e.target.id==='a-card')wlAccPrev()});
(function(){var _oa=openAccount;openAccount=function(){var r=_oa.apply(this,arguments);try{wlAccFields(arguments[0])}catch(e){}return r}})();
(function(){var _sa=saveAccount;saveAccount=async function(){var s=$('#a-card'),l=$('#a-l4'),id=S.form&&S.form.accId,before=S.accounts.length;
  if(!s||!S.cardsOk)return _sa.apply(this,arguments);
  var cd=s.value||null,l4=(l&&l.value||'').replace(/\s/g,'');if(l4&&!/^\d{3,4}$/.test(l4)){$('#a-err').textContent='Card last 4 digits: type 3 or 4 numbers, or leave it empty.';return}
  await _sa.apply(this,arguments);if($('#a-name'))return;/* still open: the save did not go through */
  var a=id?acc(id):(S.accounts.length>before?S.accounts[S.accounts.length-1]:null);if(!a)return;
  if((a.card_design||null)===cd&&(a.card_last4||null)===(l4||null))return;
  try{var u=await updateRow('accounts',a.id,{card_design:cd,card_last4:l4||null});S.accounts=S.accounts.map(function(x){return x.id===u.id?u:x});render()}catch(e){toast(friendly(e))}}})();

/* Settings: a way in to the Card library */
(function(){var _vs=vSettings;vSettings=function(){var h=_vs.apply(this,arguments),card='<div class="card stackf"><h2>Wallet</h2><p class="sm muted">Your card designs for the wallet on Home.</p><div class="actions"><button class="btn" data-act="wl-lib">Card library</button></div></div>',k='<div class="card stackf"><h2>Your data</h2>',i=h.indexOf(k);return i>=0?h.slice(0,i)+card+h.slice(i):h+card}})();

(function(){var _hi=ZACT['hero-info'];ZACT['hero-info']=function(t){if(t&&t.closest&&t.closest('.wl')){var n=$('#hero-note');showSheet('<h2>Cash in hand</h2><p class="muted">'+(n?n.innerHTML:'')+'</p><div class="actions"><button class="btn" data-act="close">Close</button></div>');return}return _hi.apply(this,arguments)};
  Object.assign(ZACT,{'wl-open':function(){wlOpen()},'wl-lib':function(){wlLib()},'wl-add':function(){var f=$('#wl-file');if(f){f.value='';f.click()}},'wl-card':function(t){wlCardSheet(t.dataset.id)},'card-save':function(){wlSave()},'wl-del':function(){wlDelAsk()},'wl-del-go':function(){wlDelGo()},'wl-copy':function(){wlCopy()},'wl-retry':function(){wlRetry()}})})();

/* match the gold look used around it: icon tiles in Settings, icons on the form labels */
try{GV_IC.wallet='<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3 9.5h18"/><rect x="14.5" y="11.5" width="6.5" height="4" rx="1.3"/>';
  GV_IC.cards='<rect x="3" y="8" width="15" height="10.5" rx="2"/><path d="M6.5 5h12a2.5 2.5 0 0 1 2.5 2.5V15"/><path d="M3 11.5h15"/>';
  GV_SET_T['Wallet']='wallet';GV_SET_A['wl-lib']='cards';
  (function(){var _gl=gvLabelIcon;gvLabelIcon=function(t){var x=String(t||'').toLowerCase();if(/card design/.test(x))return 'cards';if(/last 4/.test(x))return 'tag';return _gl.apply(this,arguments)}})()}catch(e){}

/* captured payments: the account comes from the card's last digits (then the card name). No match leaves it empty, so you choose. */
function capMatch(c){var s=String(c&&c.card||''),m=s.match(/(\d{3,4})\s*$/),accs=activeAccounts();
  if(m){var d=m[1],hit=accs.find(function(a){var l=String(a.card_last4||'');return l&&(l===d||(l.length>=3&&d.length>=3&&l.slice(-3)===d.slice(-3)))});if(hit)return hit.id}
  var w=s.toLowerCase().split(/[^a-z0-9&]+/).filter(function(x){return x.length>=3&&!/^\d+$/.test(x)&&!/^(visa|master|mastercard|card|debit|credit|apple|pay|bank)$/.test(x)}),h2=null;
  accs.forEach(function(a){if(!h2&&w.some(function(x){return a.name.toLowerCase().indexOf(x)>=0}))h2=a.id});return h2||''}
capGuess=function(c){return capMatch(c)};
(function(){var _tx=txHtml;txHtml=function(){var h=_tx.apply(this,arguments),f=S.form;if(f&&f.capId&&!acc(f.account_id))h=h.replace('<select id="f-acct" data-chg="form-acct">','<select id="f-acct" data-chg="form-acct"><option value="" selected>Choose account</option>');return h};
  var _sh=capSplitHtml;capSplitHtml=function(){var h=_sh.apply(this,arguments),sp=S.form&&S.form.capSplit;if(sp&&!acc(sp.acct))h=h.replace('id="cs-acct">','id="cs-acct"><option value="" selected>Choose account</option>');return h};
  var _oc=openCap;openCap=function(){var r=_oc.apply(this,arguments);try{document.querySelectorAll('#sheet [data-act=cap-accept][data-id]').forEach(function(b){var c=capGet(b.dataset.id),cd=b.closest('.card');if(!c||!cd||cd.querySelector('.cap-acc'))return;var a=acc(capMatch(c)),d=a&&wlDesign(a),u=d&&wlImg(d);
    var p=document.createElement('p');p.className='sm cap-acc';p.innerHTML=a?(u?'<span class="cap-cd" style="background-image:url(\''+u+'\')"></span>':'')+'<span>Account: <b>'+esc(a.name)+'</b> <span class="muted">(you can change it)</span></span>':'<span class="cap-none">Choose the account when you accept</span>';
    var btns=b.closest('.actions');cd.insertBefore(p,btns&&btns.parentNode===cd?btns:null)})}catch(e){}return r}})();
