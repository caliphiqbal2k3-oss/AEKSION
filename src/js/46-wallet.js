/* v113: the gold wallet on Home. Cash in hand sits on the front pocket; one card per account sits in the tray.
   Card designs are pictures the user uploads to the Card library (table card_designs, database/15-wallet-cards.sql)
   and puts on an account (accounts.card_design, accounts.card_last4). Without the setup script the wallet still
   shows, with plain cards. */
var WL_SQL="-- AEKSION: wallet card designs (run once in Supabase SQL Editor)\ncreate table if not exists public.card_designs (\n  id uuid primary key default gen_random_uuid(),\n  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,\n  name text not null default '' check (char_length(name) <= 60),\n  image text not null check (image like 'data:image/%' and char_length(image) < 400000),\n  created_at timestamptz not null default now()\n);\nalter table public.card_designs enable row level security;\ndrop policy if exists \"owner only\" on public.card_designs;\ncreate policy \"owner only\" on public.card_designs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());\nrevoke all on public.card_designs from anon;\ngrant select, insert, update, delete on public.card_designs to authenticated;\nalter table public.accounts add column if not exists card_design uuid;\nalter table public.accounts add column if not exists card_last4 text;\nalter table public.accounts drop constraint if exists accounts_card_last4_check;\nalter table public.accounts add constraint accounts_card_last4_check check (card_last4 is null or card_last4 ~ '^[0-9]{3,4}$');\nnotify pgrst, 'reload schema';\n";
S.cards=S.cards||[];S.cardsOk=false;
async function wlLoad(){try{var r=await fetchAll('card_designs');S.cards=(r||[]).slice().sort(function(a,b){return a.created_at<b.created_at?-1:1});S.cardsOk=true}catch(e){S.cards=[];S.cardsOk=false}
  /* can a card remember where its balance sits? (setup step 17) */
  try{S.cardBalOk=false;if(S.cardsOk&&sb){var q=sb.from('card_designs').select('bal');q=q.limit?q.limit(1):q;var x=await q;S.cardBalOk=!x.error}}catch(e){S.cardBalOk=false}}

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
  var accs=wlByUse(activeAccounts()).filter(function(a){var d=wlDesign(a);return d&&wlSafe(d.image)}),n=accs.length,end=n>1?Math.min(24,9+7.5*(n-1)):11,top=n>1?9:11,step=n>1?(end-4)/(n-1):0;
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
window.addEventListener('resize',function(){try{wlFit()}catch(e){}});
try{document.fonts&&document.fonts.ready.then(function(){try{wlFit()}catch(e){}})}catch(e){}
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('wl')){e.preventDefault();wlOpen()}});

/* the opened wallet */

/* Card library */
function wlUsedOn(id){return S.accounts.filter(function(a){return a.card_design===id}).map(function(a){return a.name})}
function wlLib(){var oc=document.getElementById('wl-crop');if(oc)oc.remove();if(!S.cardsOk){wlSetup();return}
  var h='<h2>Card library</h2><p class="sm muted">'+(S.accDraft?'Tap a design or add one, to put it on <b>'+esc(S.accDraft.name.trim()||'your new account')+'</b>. What you typed is kept.':'Your card designs. Put one on an account from that account (tap it in your wallet).')+' Best size: 1000 × 630 pixels, with the bank name in the top quarter, because that part shows in the wallet.</p><div class="wl-grid">';
  S.cards.forEach(function(c){var on=wlUsedOn(c.id);h+='<button class="wl-lc" data-act="wl-card" data-id="'+esc(c.id)+'"><span class="wl-lim" style="background-image:url(\''+wlImg(c)+'\')"></span><b>'+esc(c.name||'Untitled')+'</b><small>'+(on.length?'On '+esc(on.join(', ')):'Not on an account')+'</small></button>'});
  h+='<button class="wl-add" data-act="wl-add"><b aria-hidden="true">+</b>Add a design</button></div><input type="file" id="wl-file" accept="image/png,image/jpeg,image/webp" hidden><div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="'+(S.accDraft?'acc-back':'close')+'">'+(S.accDraft?'Back to '+(S.accDraft.id?'the account':'New account'):'Close')+'</button></div>';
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
  try{await wlCropOpen(f)}catch(x){if(err)err.textContent=(x&&x.message)||'That picture could not be opened.'}});
function wlNewSheet(d,nm){S.form={wlNew:d};
    S.form.bal=null;showSheet('<h2>New card design</h2>'+wlBalEditor(d,null,null)+'<p class="sm muted">This is how it will look. Drag the amount, or the word Balance on its own, to where they read best.</p><div class="field"><label for="wl-name">Name</label><input type="text" id="wl-name" maxlength="60" value="'+esc(nm)+'"></div>'+wlUseField(null)+'<div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="wl-lib">Cancel</button><button class="btn primary" data-act="card-save">Save</button></div>')}
function wlCardSheet(id){var c=S.cards.find(function(x){return x.id===id});if(!c){wlLib();return}var on=wlUsedOn(id);S.form={wlId:id};
  S.form.bal=c.bal||null;showSheet('<h2>Card design</h2>'+wlBalEditor(wlImg(c),c,id)+'<p class="sm muted">'+(on.length?'On '+esc(on.join(', '))+'. Drag the amount, or the word Balance on its own, to where they read best.':'Not on an account yet. Choose one below and tap Save. Drag the amount, or the word Balance on its own, to where they read best.')+'</p><div class="field"><label for="wl-name">Name</label><input type="text" id="wl-name" maxlength="60" value="'+esc(c.name||'')+'"></div>'+wlUseField(id)+'<div class="err" id="wl-err" role="alert"></div><div class="actions"><button class="btn" data-act="wl-lib">Back</button><button class="btn primary" data-act="card-save">Save</button></div><div class="actions"><button class="btn danger" data-act="wl-del">Remove design</button></div>')}
async function wlSave(){var f=S.form||{},err=$('#wl-err'),nm=(($('#wl-name')||{}).value||'').trim().slice(0,60);
  var use=$('#wl-use'),target=use?use.value:null;
  try{var did=f.wlId;if(f.wlNew){var row={name:nm,image:f.wlNew};if(S.cardBalOk&&f.bal)row.bal=f.bal;var r=await insertRows('card_designs',[row]);S.cards=S.cards.concat(r);did=r[0].id;S.form={wlId:did}}
    else if(f.wlId){var pt={name:nm};if(S.cardBalOk&&f.bal)pt.bal=f.bal;var u=await updateRow('card_designs',f.wlId,pt);S.cards=S.cards.map(function(c){return c.id===u.id?u:c})}
    if(did&&target==='draft'&&S.accDraft){S.accDraft.card=did;S.form=null;accBack();toast('Card chosen. Tap Save to finish the account.');return}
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
  return '<div class="field"><label for="wl-use">Use on account</label><select id="wl-use"><option value="">Not on an account</option>'+(S.accDraft?'<option value="draft"'+(!cur||cur.id===S.accDraft.id?' selected':'')+'>'+esc(accDraftName())+'</option>':'')+activeAccounts().filter(function(a){return !S.accDraft||a.id!==S.accDraft.id}).map(function(a){var o=wlDesign(a);return '<option value="'+esc(a.id)+'"'+(cur&&cur.id===a.id?' selected':'')+'>'+esc(a.name)+(o&&o.id!==id?' (has '+esc(o.name||'a design')+')':'')+'</option>'}).join('')+'</select></div>'}
async function wlUseOn(did,target){var ch=S.accounts.filter(function(a){return (a.card_design===did&&a.id!==target)||(target&&a.id===target&&a.card_design!==did)});
  for(var i=0;i<ch.length;i++){var u=await updateRow('accounts',ch[i].id,{card_design:ch[i].id===target?did:null});S.accounts=S.accounts.map(function(a){return a.id===u.id?u:a})}}
/* account sheet: Card design and last 4 digits */
function wlAccFields(id){var err=$('#a-err');if(!err||!S.cardsOk)return;var a=id?acc(id):null;
  var d=document.createElement('div');d.className='wl-accf';
  d.innerHTML='<div class="two"><div class="field"><label for="a-card">Card design</label><select id="a-card"><option value="">No design</option>'+S.cards.map(function(c){return '<option value="'+esc(c.id)+'"'+(a&&a.card_design===c.id?' selected':'')+'>'+esc(c.name||'Untitled')+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label for="a-l4">Card / account last digits</label><input type="text" id="a-l4" inputmode="text" maxlength="40" autocomplete="off" placeholder="e.g. 1234, 5678" value="'+esc(a&&a.card_last4||'')+'"></div></div><span class="wl-pv sm" id="a-cpv" hidden></span>'+
    '<p class="sm muted">'+(S.cards.length?'':'No designs yet. ')+'Add or change designs in your <button type="button" class="linkbtn" data-act="wl-lib">Card library</button>.</p>';
  err.parentNode.insertBefore(d,err);wlAccPrev();try{if(typeof gvSheet==='function')gvSheet()}catch(e){}}
function wlAccPrev(){var s=$('#a-card'),p=$('#a-cpv');if(!s||!p)return;var c=s.value&&S.cards.find(function(x){return x.id===s.value});p.hidden=!c;if(c)p.style.backgroundImage="url('"+wlImg(c)+"')"}
document.addEventListener('change',function(e){if(e.target&&e.target.id==='a-card')wlAccPrev()});

/* Settings: a way in to the Card library */

Object.assign(ZACT,{'wl-open':function(){wlOpen()},'wl-lib':function(){accKeep();wlLib()},'acc-back':function(){accBack()},'wl-add':function(){var f=$('#wl-file');if(f){f.value='';f.click()}},'wl-card':function(t){wlCardSheet(t.dataset.id)},'card-save':function(){wlSave()},'wl-del':function(){wlDelAsk()},'wl-del-go':function(){wlDelGo()},'wl-copy':function(){wlCopy()},'wl-retry':function(){wlRetry()}});

/* match the gold look used around it: icon tiles in Settings, icons on the form labels */
try{GV_IC.wallet='<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3 9.5h18"/><rect x="14.5" y="11.5" width="6.5" height="4" rx="1.3"/>';
  GV_IC.cards='<rect x="3" y="8" width="15" height="10.5" rx="2"/><path d="M6.5 5h12a2.5 2.5 0 0 1 2.5 2.5V15"/><path d="M3 11.5h15"/>';
  GV_IC.x='<path d="M6 6l12 12M18 6L6 18"/>';GV_SET_T['Wallet']='wallet';GV_SET_A['wl-lib']='cards';}catch(e){}

/* captured payments: the account comes from the card's last digits (then the card name). No match leaves it empty, so you choose. */

/* crop: drag four corners onto the card, then it is straightened to card shape (like SENTRA's card photos) */
function wlFileName(f){return String(f&&f.name||'').replace(/\.[a-z0-9]+$/i,'').replace(/[_-]+/g,' ').slice(0,60)}
function wlLoadImg(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){res(im);setTimeout(function(){URL.revokeObjectURL(u)},0)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('That picture could not be opened.'))};im.src=u})}
async function wlCropOpen(file){var im=await wlLoadImg(file),W=im.naturalWidth,H=im.naturalHeight;if(!W||!H)throw new Error('That picture could not be opened.');
  var sc=Math.min(1,1600/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(W*sc));c.height=Math.max(1,Math.round(H*sc));var x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
  var data=x.getImageData(0,0,c.width,c.height);S.wlCrop={file:file,c:c,data:data,q:wlAutoQuad(data),q0:null};S.wlCrop.q0=S.wlCrop.q.map(function(p){return p.slice()});wlCropSheet()}
/* see-through picture: start on the card's own edges; otherwise a little inside the picture */
function wlAutoQuad(d){var w=d.width,h=d.height,px=d.data,x0=w,y0=h,x1=-1,y1=-1,st=Math.max(1,Math.round(Math.max(w,h)/400)),clear=false;
  for(var y=0;y<h;y+=st)for(var x=0;x<w;x+=st){if(px[(y*w+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}else clear=true}
  if(!clear||x1<0){var ix=w*0.06,iy=h*0.06;return [[ix,iy],[w-ix,iy],[w-ix,h-iy],[ix,h-iy]]}
  x1=Math.min(w,x1+st);y1=Math.min(h,y1+st);return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
/* v141: crop works like SENTRA's: full screen, the outline follows the card's real rounded shape and bends with the photo,
   a 3x magnifier shows the corner while you drag, rotate, use whole photo. Colours follow the Navy / White look. */
var WLC_W=900,WLC_H=567,WLC_R=0.0366;
function wlCropSheet(){var o=$('#wl-crop');if(o)o.remove();o=document.createElement('div');o.id='wl-crop';o.className='wl-crop';o.setAttribute('role','dialog');o.setAttribute('aria-label','Crop your card');
  o.innerHTML='<div class="wlc-bar"><button class="wlc-btn" data-act="wl-crop-cancel" aria-label="Cancel">'+gvSvg('x',20)+'</button><b>Crop your card</b><button class="wlc-btn" data-act="wl-crop-rot" aria-label="Rotate">'+gvSvg('refresh',20)+'</button></div>'+
    '<p class="wlc-sub">Drag the gold rings onto the corners of the card</p>'+
    '<div class="wlc-area" id="wl-stage"><canvas id="wl-cimg"></canvas><svg id="wl-cmask" aria-hidden="true"></svg>'+[0,1,2,3].map(function(i){return '<span class="wl-h" data-i="'+i+'" role="slider" aria-label="Corner '+(i+1)+'"></span>'}).join('')+'<canvas class="wl-loupe" id="wl-loupe" width="300" height="300" hidden></canvas></div>'+
    '<div class="err" id="wl-err" role="alert"></div><div class="wlc-acts"><button class="btn" data-act="wl-crop-skip">Use whole photo</button><button class="btn primary" data-act="wl-crop-use" id="wl-crop-use">Use this</button></div>';
  document.body.appendChild(o);requestAnimationFrame(wlCropLayout)}
function wlCropClose(){var o=$('#wl-crop');if(o)o.remove();S.wlCrop=null}
function wlCropLayout(){var cr=S.wlCrop,st=$('#wl-stage');if(!cr||!st)return;var W=st.clientWidth||320,H=st.clientHeight||400,PAD=30,w=cr.c.width,h=cr.c.height,k=Math.min((W-PAD*2)/w,(H-PAD*2)/h);
  cr.k=k;cr.dw=Math.round(w*k);cr.dh=Math.round(h*k);cr.ox=Math.round((W-cr.dw)/2);cr.oy=Math.round((H-cr.dh)/2);
  var cv=$('#wl-cimg'),dp=Math.min(3,window.devicePixelRatio||2);cv.width=Math.round(cr.dw*dp);cv.height=Math.round(cr.dh*dp);Object.assign(cv.style,{left:cr.ox+'px',top:cr.oy+'px',width:cr.dw+'px',height:cr.dh+'px'});
  var g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cr.c,0,0,cv.width,cv.height);
  var m=$('#wl-cmask');m.setAttribute('width',W);m.setAttribute('height',H);m.setAttribute('viewBox','0 0 '+W+' '+H);wlCropDraw()}
/* the rounded card outline, in card space, mapped through the four corners */
function wlCardPts(n){var rx=WLC_R*WLC_W,ry=rx,pts=[],arc=function(cx,cy,a0){for(var i=0;i<=n;i++){var t=a0+Math.PI/2*(i/n);pts.push([cx+Math.cos(t)*rx,cy+Math.sin(t)*ry])}};
  arc(WLC_W-rx,ry,-Math.PI/2);arc(WLC_W-rx,WLC_H-ry,0);arc(rx,WLC_H-ry,Math.PI/2);arc(rx,ry,Math.PI);return pts}
var WLC_PTS=null;
function wlCropShape(cr){var h=wlHomog(cr.q,WLC_W,WLC_H);if(!h)return cr.q.map(function(p){return [cr.ox+p[0]*cr.k,cr.oy+p[1]*cr.k]});WLC_PTS=WLC_PTS||wlCardPts(10);
  return WLC_PTS.map(function(p){var z=h[6]*p[0]+h[7]*p[1]+1;return [cr.ox+(h[0]*p[0]+h[1]*p[1]+h[2])/z*cr.k,cr.oy+(h[3]*p[0]+h[4]*p[1]+h[5])/z*cr.k]})}
function wlCropDraw(){var cr=S.wlCrop,m=$('#wl-cmask'),st=$('#wl-stage');if(!cr||!m||!st)return;var W=st.clientWidth,H=st.clientHeight;cr.shape=wlCropShape(cr);
  var d='M'+cr.shape.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' L')+'Z';
  m.innerHTML='<path class="wlc-dim" fill-rule="evenodd" d="M0,0H'+W+'V'+H+'H0Z '+d+'"/><path d="'+d+'" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="5" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#F1D27E" stroke-width="2.4" stroke-linejoin="round"/>';
  document.querySelectorAll('#wl-stage .wl-h').forEach(function(el){var p=cr.q[+el.dataset.i];el.style.left=(cr.ox+p[0]*cr.k)+'px';el.style.top=(cr.oy+p[1]*cr.k)+'px'})}
/* 3x magnifier: the photo under the corner, the gold line and a centre dot; it sits above your finger (below near the top) */
function wlLoupe(i){var cr=S.wlCrop,l=$('#wl-loupe'),st=$('#wl-stage');if(!cr||!l||!st)return;if(i<0){l.hidden=true;return}
  var p=cr.q[i],sx=cr.ox+p[0]*cr.k,sy=cr.oy+p[1]*cr.k,Z=3,K=2,half=75/(Z*cr.k),g=l.getContext('2d');
  g.save();g.clearRect(0,0,300,300);g.beginPath();g.arc(150,150,150,0,Math.PI*2);g.clip();g.fillStyle='#2A2F3A';g.fillRect(0,0,300,300);
  var x0=Math.max(0,p[0]-half),y0=Math.max(0,p[1]-half),x1=Math.min(cr.c.width,p[0]+half),y1=Math.min(cr.c.height,p[1]+half),f=300/(half*2);
  if(x1>x0&&y1>y0){g.imageSmoothingQuality='high';g.drawImage(cr.c,x0,y0,x1-x0,y1-y0,(x0-(p[0]-half))*f,(y0-(p[1]-half))*f,(x1-x0)*f,(y1-y0)*f)}
  var mp=function(q){return [(q[0]-sx)*Z*K+150,(q[1]-sy)*Z*K+150]};g.beginPath();(cr.shape||[]).forEach(function(q,j){var r=mp(q);j?g.lineTo(r[0],r[1]):g.moveTo(r[0],r[1])});g.closePath();
  g.lineJoin='round';g.strokeStyle='rgba(0,0,0,.65)';g.lineWidth=7;g.stroke();g.strokeStyle='#F1D27E';g.lineWidth=3;g.stroke();
  g.beginPath();g.arc(150,150,5,0,Math.PI*2);g.fillStyle='#F1D27E';g.fill();g.lineWidth=2;g.strokeStyle='rgba(0,0,0,.7)';g.stroke();g.restore();
  var W=st.clientWidth,below=sy-230<0;l.style.left=Math.max(4,Math.min(W-154,sx-75))+'px';l.style.top=(below?sy+70:sy-230)+'px';l.hidden=false}
(function(){var drag=-1,grab=[0,0],pid=null;
  /* touch near a ring (not only on it) picks the closest one */
  document.addEventListener('pointerdown',function(e){var st=e.target.closest&&e.target.closest('#wl-stage'),cr=S.wlCrop;if(!st||!cr)return;var r=st.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,best=-1,bd=56;
    for(var i=0;i<4;i++){var x=cr.ox+cr.q[i][0]*cr.k,y=cr.oy+cr.q[i][1]*cr.k,dd=Math.hypot(x-px,y-py);if(dd<bd){bd=dd;best=i}}if(best<0)return;
    e.preventDefault();drag=best;pid=e.pointerId;grab=[cr.ox+cr.q[best][0]*cr.k-px,cr.oy+cr.q[best][1]*cr.k-py];try{st.setPointerCapture(e.pointerId)}catch(x){}
    var hd=st.querySelector('.wl-h[data-i="'+best+'"]');if(hd)hd.classList.add('on');wlLoupe(best)});
  document.addEventListener('pointermove',function(e){if(drag<0||e.pointerId!==pid)return;var cr=S.wlCrop,st=$('#wl-stage');if(!cr||!st)return;e.preventDefault();var r=st.getBoundingClientRect();
    cr.q[drag]=[Math.max(0,Math.min(cr.c.width,(e.clientX-r.left+grab[0]-cr.ox)/cr.k)),Math.max(0,Math.min(cr.c.height,(e.clientY-r.top+grab[1]-cr.oy)/cr.k))];wlCropDraw();wlLoupe(drag)},{passive:false});
  var up=function(e){if(drag<0||(e.pointerId!==undefined&&e.pointerId!==pid))return;drag=-1;document.querySelectorAll('#wl-stage .wl-h.on').forEach(function(h){h.classList.remove('on')});wlLoupe(-1)};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('#wl-crop'))e.preventDefault()});
  window.addEventListener('resize',function(){if($('#wl-stage'))wlCropLayout()})})();
/* turn the photo a quarter turn; the corners start again */
function wlCropRot(){var cr=S.wlCrop;if(!cr)return;var c=document.createElement('canvas');c.width=cr.c.height;c.height=cr.c.width;var x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(cr.c,0,0);
  cr.c=c;cr.data=x.getImageData(0,0,c.width,c.height);cr.q=wlAutoQuad(cr.data);cr.q0=cr.q.map(function(p){return p.slice()});cr.rot=((cr.rot||0)+1)%4;wlCropLayout()}
function wlHomog(q,W,H){var d=[[0,0],[W,0],[W,H],[0,H]],A=[],b=[];for(var i=0;i<4;i++){var u=d[i][0],v=d[i][1],x=q[i][0],y=q[i][1];A.push([u,v,1,0,0,0,-u*x,-v*x]);b.push(x);A.push([0,0,0,u,v,1,-u*y,-v*y]);b.push(y)}
  for(var c=0;c<8;c++){var piv=c;for(var r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[piv][c]))piv=r;var t=A[c];A[c]=A[piv];A[piv]=t;var tb=b[c];b[c]=b[piv];b[piv]=tb;if(Math.abs(A[c][c])<1e-12)return null;
    for(var r2_=0;r2_<8;r2_++){if(r2_===c)continue;var f=A[r2_][c]/A[c][c];if(!f)continue;for(var k=c;k<8;k++)A[r2_][k]-=f*A[c][k];b[r2_]-=f*b[c]}}
  return b.map(function(v,i){return v/A[i][i]})}
function wlQuadOk(q){var area=0;for(var i=0;i<4;i++){var a=q[i],b=q[(i+1)%4];area+=a[0]*b[1]-b[0]*a[1]}if(Math.abs(area)/2<400)return false;
  var s=0;for(var j=0;j<4;j++){var p=q[j],n=q[(j+1)%4],m=q[(j+2)%4],cz=(n[0]-p[0])*(m[1]-n[1])-(n[1]-p[1])*(m[0]-n[0]);if(cz!==0){if(s===0)s=Math.sign(cz);else if(Math.sign(cz)!==s)return false}}return true}
function wlWarp(cr){var W=900,H=567,h=wlHomog(cr.q,W,H);if(!h)return null;var sd=cr.data,sw=sd.width,sh=sd.height,sp=sd.data,out=document.createElement('canvas');out.width=W;out.height=H;var ox=out.getContext('2d'),od=ox.createImageData(W,H),o=od.data;
  var at=function(u,v){var z=h[6]*u+h[7]*v+1;return [(h[0]*u+h[1]*v+h[2])/z,(h[3]*u+h[4]*v+h[5])/z]};
  var fp=at(W*0.12,H*0.5),fi=(Math.min(sh-1,Math.max(0,Math.round(fp[1])))*sw+Math.min(sw-1,Math.max(0,Math.round(fp[0]))))*4,fr=sp[fi+3]>24?sp[fi]:255,fg=sp[fi+3]>24?sp[fi+1]:255,fb=sp[fi+3]>24?sp[fi+2]:255;
  for(var v=0;v<H;v++)for(var u=0;u<W;u++){var z=h[6]*(u+.5)+h[7]*(v+.5)+1,x=(h[0]*(u+.5)+h[1]*(v+.5)+h[2])/z-.5,y=(h[3]*(u+.5)+h[4]*(v+.5)+h[5])/z-.5,x0=Math.floor(x),y0=Math.floor(y),ax=x-x0,ay=y-y0,R=0,G=0,B=0,A=0;
    for(var k=0;k<4;k++){var xx=x0+(k&1),yy=y0+(k>>1);if(xx<0||yy<0||xx>=sw||yy>=sh)continue;var wgt=((k&1)?ax:1-ax)*((k>>1)?ay:1-ay),i=(yy*sw+xx)*4,a=sp[i+3]/255*wgt;R+=sp[i]*a;G+=sp[i+1]*a;B+=sp[i+2]*a;A+=a}
    var j=(v*W+u)*4;o[j]=Math.round(R+fr*(1-A));o[j+1]=Math.round(G+fg*(1-A));o[j+2]=Math.round(B+fb*(1-A));o[j+3]=255}
  ox.putImageData(od,0,0);var q=0.86,d=out.toDataURL('image/jpeg',q);while(d.length>380000&&q>0.4){q-=0.1;d=out.toDataURL('image/jpeg',q)}return d}
Object.assign(ZACT,{'wl-crop-cancel':function(){wlCropClose();wlLib()},'wl-crop-rot':function(){wlCropRot()},
  'wl-crop-reset':function(){var cr=S.wlCrop;if(!cr)return;cr.q=cr.q0.map(function(p){return p.slice()});wlCropDraw()},
  /* whole photo: as it is (turned if you rotated it) */
  'wl-crop-skip':async function(){var cr=S.wlCrop;if(!cr)return;try{var nm=wlFileName(cr.file),d;if(cr.rot){var q=0.86;d=cr.c.toDataURL('image/jpeg',q);while(d.length>380000&&q>0.4){q-=0.1;d=cr.c.toDataURL('image/jpeg',q)}}else d=await wlPrep(cr.file);wlCropClose();wlNewSheet(d,nm)}catch(e){var er=$('#wl-err');if(er)er.textContent=(e&&e.message)||'That picture could not be opened.'}},
  'wl-crop-use':function(){var cr=S.wlCrop,er=$('#wl-err');if(!cr)return;if(!wlQuadOk(cr.q)){if(er)er.textContent='The corners cross or are too close together. Put each gold ring on a corner of the card, going around in order.';return}
    var b=$('#wl-crop-use');if(b){b.disabled=true;b.textContent='Straightening…'}setTimeout(function(){var d=null;try{d=wlWarp(cr)}catch(e){}if(!d){if(b){b.disabled=false;b.textContent='Use this'}if(er)er.textContent='That did not work. Move the corners a little and try again.';return}var nm=wlFileName(cr.file);wlCropClose();wlNewSheet(d,nm)},30)}});
