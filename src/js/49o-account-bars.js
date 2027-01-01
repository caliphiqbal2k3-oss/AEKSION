/* v193: Accounts as bars in real materials (engraved metal plates for banks, a different metal finish for each wallet, banknote lines for cash), each with its own icon.
   Pictures in pics/acc (made with Blender, see pics/art/accounts.py): s- is the bar, l- is the big one on the account's page, ic- the icons in gold and silver.
   Every account gets a fitting colour and icon by itself. What the user chooses is kept in the allowance map under "_acl":
   {account id: {m:material, i:icon, p:own picture}}. Balances and entries never change because of it. */
var ACL_M={navy:['Navy','#0E2C68','b'],green:['Green','#0A4A2B','b'],copper:['Copper','#7A3A20','b'],steel:['Steel','#5B6470','b',1],wine:['Wine','#55101C','w'],sand:['Sand','#665641','w'],tan:['Tan','#6E421C','w'],teal:['Teal','#0F5055','w'],indigo:['Indigo','#2C2770','w'],rose:['Rose','#7E3F4C','w'],slate:['Slate','#384450','w'],char:['Charcoal','#23262B','w'],rosegold:['Rose gold','#8A5048','w'],plum:['Plum','#3B0F45','c'],onyx:['Black','#121418','c',1]};
var ACL_I={falcon:'Falcon',mountain:'Mountains',book:'Book',phone:'Phone',tap:'Tap to pay',plane:'Paper plane',key:'Key',bolt:'Lightning',notes:'Notes',pouch:'Money bag',coins:'Coins',home:'House',globe:'Globe',star:'Star',dcoin:'Dirham coin',rcoin:'Rupee coin',sib:'SIB'};
/* pictures with colours of their own: the same on gold and on silver */
var ACL_1={dcoin:1,rcoin:1,sib:1};
function aclIc(i,sv){return 'pics/acc/ic-'+i+(ACL_1[i]?'':sv?'-s':'-g')+'.webp'}
/* the banks and wallets with a look of their own. The 4th word is the colour they had before v197: saved with an icon, it was never chosen, so the new colour takes its place (v:2 marks a choice made since) */
var ACL_N=[[/\badib\b|abu dhabi islamic/,'navy','falcon'],[/\be&|e and money|etisalat/,'wine','phone'],[/\bsib\b|sharjah islamic/,'green','sib'],[/\bdu\b/,'sand','tap'],[/\bubl\b|united bank/,'steel','mountain'],[/naya ?pay/,'char','plane','tan'],[/sada ?pay/,'teal','key'],[/easy ?paisa/,'rosegold','bolt','indigo']];
function aclMap(){var m=allowMap()._acl;return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
function aclPicOk(p){return typeof p==='string'&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(p)}
/* an own picture with a see-through background is a PNG, and is laid straight on the bar; any other picture is a JPEG on a small tile */
function aclClear(p){return String(p).indexOf('data:image/png')===0}
/* the look of every account: chosen, then known by name, then the first one still free */
function aclLooks(){var as=S.accounts.slice().sort(function(a,b){return (a.sort||0)-(b.sort||0)||((a.created_at||'')<(b.created_at||'')?-1:1)}),ch=aclMap(),out={},um={},ui={},todo=[];
  as.forEach(function(a){var c=ch[a.id]||{},n=String(a.name||'').toLowerCase(),k=a.kind==='cash'?null:ACL_N.find(function(x){return x[0].test(n)}),o={m:ACL_M[c.m]&&!(k&&k[3]&&c.m===k[3]&&!c.v)?c.m:'',i:c.i==='own'&&aclPicOk(c.p)?'own':c.i==='letter'||ACL_I[c.i]?c.i:'',p:c.p||''};
    if(k){if(!o.m&&!um[k[1]])o.m=k[1];if(!o.i&&!ui[k[2]])o.i=k[2]}
    if(o.m)um[o.m]=1;if(o.i)ui[o.i]=1;out[a.id]=o;todo.push(a)});
  var free=function(l,u,s){var f=l.filter(function(x){return !u[x]});var v=f.length?f[0]:l[s%l.length];u[v]=1;return v},ks=Object.keys(ACL_M),of=function(t){return ks.filter(function(x){return ACL_M[x][2]===t})};
  todo.forEach(function(a,s){var o=out[a.id],t=a.kind==='cash'?'c':a.kind==='wallet'?'w':'b';
    if(!o.m){var own=of(t);if(t==='c'&&a.currency!==base())own=own.slice().reverse();var fr=own.some(function(x){return !um[x]});o.m=free(fr?own:own.concat(ks.filter(function(x){return own.indexOf(x)<0})),um,s)}
    if(!o.i){o.i=free(t==='c'?(a.currency==='AED'?['dcoin']:a.currency==='PKR'?['rcoin']:[]).concat('notes','pouch','coins','globe','star'):['star','coins','home','globe','key','bolt','plane','phone','tap','mountain','book','falcon'],ui,s)}});
  return out}
function aclIcon(o,name){var sv=ACL_M[o.m][3];
  if(o.i==='own')return '<span class="acb-i own'+(aclClear(o.p)?' clear':'')+'"><img src="'+esc(o.p)+'" alt=""></span>';
  if(o.i==='letter')return '<span class="acb-i let'+(sv?' sv':'')+'">'+esc((String(name||'').trim().charAt(0)||'A').toUpperCase())+'</span>';
  return '<span class="acb-i"><img src="'+aclIc(o.i,sv)+'" alt="" decoding="async"></span>'}
function aclKind(a){return a.kind==='cash'?'Cash in hand':a.kind==='wallet'?'Wallet':'Bank'}
var ACL_C={AED:'Dirhams',PKR:'Rupees',INR:'Indian rupees',USD:'US dollars',EUR:'Euros',GBP:'Pounds',SAR:'Saudi riyals',QAR:'Qatari riyals',OMR:'Omani rials',KWD:'Kuwaiti dinars',BHD:'Bahraini dinars',TRY:'Turkish lira'};
function aclCur(c){return ACL_C[c]||curName(c)||c}
function aclLen(s){var n=String(s).replace(/<[^>]*>/g,'').length;return n>17?' xl':n>13?' lg':''}
function aclBar(a,o,bal){var m=money(bal,a.currency);
  return '<button class="acb" data-act="acv" data-id="'+esc(a.id)+'" style="--c:'+ACL_M[o.m][1]+'"><img class="acb-m" src="pics/acc/s-'+o.m+'.webp" alt="" decoding="async">'+aclIcon(o,a.name)+'<span class="acb-t"><b>'+esc(a.name)+'</b><small>'+aclKind(a)+'</small></span><em class="acb-a'+aclLen(m)+'">'+m+'</em></button>'}
/* the list: one group for every currency (yours first, cash last in each), with its total */
function aclList(b){var as=activeAccounts(),L=aclLooks();
  return wlCurs(as).map(function(c){var l=as.filter(function(a){return a.currency===c});l=l.filter(function(a){return a.kind!=='cash'}).concat(l.filter(function(a){return a.kind==='cash'}));
    return '<section class="acg"><h2 class="acg-h"><span>'+esc(aclCur(c))+'</span><b>'+money(r2(l.reduce(function(s,a){return s+(+b[a.id]||0)},0)),c)+'</b></h2><div class="acg-l">'+l.map(function(a){return aclBar(a,L[a.id],b[a.id]||0)}).join('')+'</div></section>'}).join('')}

/* one account, opened */
function aclCard(a,o,bal){var m=money(bal,a.currency);return '<div class="acc-c" style="--c:'+ACL_M[o.m][1]+'"><img class="acb-m" src="pics/acc/l-'+o.m+'.webp" alt="">'+aclIcon(o,a.name)+'<span class="acb-t"><b>'+esc(a.name)+'</b><small>'+aclKind(a)+' · '+esc(a.currency)+(a.archived?' · Archived':'')+'</small></span><span class="acc-b"><small>Balance</small><em class="'+aclLen(m).trim()+'">'+m+'</em></span></div>'}
function aclTx(id){return liveTx().filter(function(t){return t.account_id===id||t.to_account_id===id}).sort(txSort)}
var ACL_Q={add:'<path d="M12 5v14M5 12h14"/>',move:'<path d="M4 8h15l-4-4M20 16H5l4 4"/>',check:'<path d="M4.5 12.5l5 5L20 7"/>',edit:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>'};
function aclBtn(act,id,ic,t){return '<button class="btn" data-act="'+act+'" data-id="'+esc(id)+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+ACL_Q[ic]+'</svg>'+t+'</button>'}
function openAccPage(id){var a=acc(id);if(!a)return;var all=aclTx(id),l=all.filter(function(t){return t.date<=today()}).slice(0,5),e=esc(id);S.form={acv:id};
  showSheet('<h2 class="acc-h">'+esc(a.name)+'</h2>'+aclCard(a,aclLooks()[id],balances()[id]||0)+
   '<div class="acc-q">'+(a.archived?'':aclBtn('acv-add',id,'add','Add entry')+aclBtn('acv-move',id,'move','Transfer'))+aclBtn('reconcile',id,'check','Check')+aclBtn('acc',id,'edit','Edit')+'</div>'+
   (allowReady()?'<button class="linkbtn acc-l" data-act="acl-open" data-id="'+e+'">Change colour or icon ›</button>':'')+
   '<div class="card" style="box-shadow:none"><h2>Latest</h2><div class="list">'+(l.length?l.map(txRow).join(''):'<p class="muted sm">Nothing yet.</p>')+'</div></div>'+
   '<div class="actions"><button class="btn" data-act="close">Close</button>'+(all.length?'<button class="btn" data-act="acv-all" data-id="'+e+'">All entries ('+all.length+')</button>':'')+'</div>')}
function openAccAll(id,max){var a=acc(id);if(!a)return;var all=aclTx(id),e=esc(id),sh=$('#sheet'),y=max&&sh?sh.scrollTop:0;max=max||60;S.form={acv:id,acm:max};
  showSheet('<h2>'+esc(a.name)+'</h2><p class="sm muted">'+all.length+(all.length===1?' entry':' entries')+', newest first. Tap one to open it.</p><div>'+dayList(all.slice(0,max))+'</div>'+
   (all.length>max?'<button class="btn" data-act="acv-more" data-id="'+e+'">Show more ('+(all.length-max)+' left)</button>':'')+'<div class="savebar"><div class="actions"><button class="btn" data-act="acv" data-id="'+e+'">Back</button></div></div>');if(y)$('#sheet').scrollTop=y}

/* choose the colour and the icon */
function openAclPick(id){var a=acc(id);if(!a)return;var o=aclLooks()[id];S.form={acl:{id:id,m:o.m,i:o.i,p:(aclMap()[id]||{}).p||''}};aclPick()}
function aclPick(){var f=S.form&&S.form.acl;if(!f)return;var a=acc(f.id),sv=ACL_M[f.m][3],own=aclPicOk(f.p),sh=$('#sheet'),y=sh&&sh.querySelector('.acl-ms')?sh.scrollTop:0;
  showSheet('<h2>Colour and icon</h2><div class="acl-pv">'+aclBar(a,f,balances()[a.id]||0).replace('<button','<div').replace(' data-act="acv"','').replace('</button>','</div>')+'</div>'+
   '<button class="acl-own" data-act="'+(own?'acl-i':'acl-file')+'" data-v="own" aria-pressed="'+(f.i==='own')+'"><i>'+(own?'<img src="'+esc(f.p)+'" alt="">':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.7"/><path d="M3.5 17.5l5-5 4 4 3-3 5 5"/></svg>')+'</i><span><b>'+(own?'My picture':'Use my own picture')+'</b><small>From your photos. Only you can see it.</small></span></button>'+
   (own?'<button class="linkbtn acc-l" data-act="acl-file">Choose another picture</button>':'')+
   '<h3 class="acl-h">Colour</h3><div class="acl-ms" role="group" aria-label="Colour">'+Object.keys(ACL_M).map(function(k){return '<button data-act="acl-m" data-v="'+k+'" aria-pressed="'+(k===f.m)+'"><span style="background:'+ACL_M[k][1]+' url(pics/acc/s-'+k+'.webp) 88% 50%/auto 190%"></span>'+ACL_M[k][0]+'</button>'}).join('')+'</div>'+
   '<h3 class="acl-h">Icon</h3><div class="acl-is" role="group" aria-label="Icon" style="--c:'+ACL_M[f.m][1]+'">'+Object.keys(ACL_I).map(function(k){return '<button data-act="acl-i" data-v="'+k+'" aria-pressed="'+(k===f.i)+'"><span><img src="'+aclIc(k,sv)+'" alt="" decoding="async"></span>'+ACL_I[k]+'</button>'}).join('')+
    '<button data-act="acl-i" data-v="letter" aria-pressed="'+(f.i==='letter')+'"><span>'+aclIcon({m:f.m,i:'letter'},a.name)+'</span>Letter</button></div>'+
   '<input type="file" id="acl-file" accept="image/*" hidden>'+
   '<div class="err" id="acl-err" role="alert"></div><div class="savebar"><div class="actions"><button class="btn" data-act="acv" data-id="'+esc(a.id)+'">Cancel</button><button class="btn primary" data-act="acl-save">Save</button></div></div>');if(y)$('#sheet').scrollTop=y}
/* a picture that cannot load (no internet yet) is left out; the colour behind it stays */
document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.closest('.acb,.acc-c,.acl-is'))t.classList.add('acl-off')},true);
/* own picture: made small. An empty, white or chequered background is taken away, so a logo lies straight on the bar; a photo keeps everything */
function aclCut(im){var W=im.naturalWidth,H=im.naturalHeight;if(!W||!H)throw new Error('empty');var k=Math.min(1,420/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k)),c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);
  var D=g.getImageData(0,0,w,h),d=D.data,N=w*h,cor=[0,w-1,(h-1)*w,N-1],clear=cor.filter(function(i){return d[i*4+3]<20}).length>2;
  var pale=function(i,lo,sat){var r=d[i*4],q=d[i*4+1],b=d[i*4+2],mn=Math.min(r,q,b);return mn>=lo&&Math.max(r,q,b)-mn<=sat},near=function(i,f){var x=i%w;if(x)f(i-1);if(x<w-1)f(i+1);if(i>=w)f(i-w);if(i<N-w)f(i+w)};
  if(!clear&&cor.every(function(i){return d[i*4+3]>250&&pale(i,165,14)})){
    /* take away what joins the edge, then closed white holes inside */
    var gone=new Uint8Array(N),st=[],put=function(i){if(!gone[i]&&pale(i,165,14)){gone[i]=1;st.push(i)}};for(var x=0;x<w;x++){put(x);put((h-1)*w+x)}for(var y=0;y<h;y++){put(y*w);put(y*w+w-1)}while(st.length)near(st.pop(),put);
    var seen=new Uint8Array(N);for(var i=0;i<N;i++)if(!gone[i]&&!seen[i]&&pale(i,251,4)){var l=[i],p=0;seen[i]=1;while(p<l.length)near(l[p++],function(j){if(!gone[j]&&!seen[j]&&pale(j,251,4)){seen[j]=1;l.push(j)}});if(l.length>N*.004)l.forEach(function(j){gone[j]=1})}
    for(var n=0;n<2;n++){var e=[];for(i=0;i<N;i++)if(!gone[i]&&pale(i,135,34)){var t=false;near(i,function(j){if(gone[j])t=true});if(t)e.push(i)}e.forEach(function(j){gone[j]=1})}
    for(i=0;i<N;i++)if(gone[i])d[i*4+3]=0;clear=true}
  var x0=0,y0=0,x1=w-1,y1=h-1;if(clear){x0=w;y0=h;x1=y1=-1;for(i=0;i<N;i++){if(d[i*4+3]<26)d[i*4+3]=0;else if(d[i*4+3]>110){x=i%w;y=(i-x)/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}if(x1-x0<8||y1-y0<8)throw new Error('empty');g.putImageData(D,0,0)}
  var bw=x1-x0+1,bh=y1-y0+1,z=clear?Math.min(140/bw,116/bh):116/Math.max(bw,bh),o=document.createElement('canvas');o.width=Math.max(1,Math.round(clear?bw*z:116));o.height=Math.max(1,Math.round(clear?bh*z:116));var q=o.getContext('2d');q.imageSmoothingQuality='high';if(!clear){q.fillStyle='#fff';q.fillRect(0,0,116,116)}
  q.drawImage(c,x0,y0,bw,bh,(o.width-bw*z)/2,(o.height-bh*z)/2,bw*z,bh*z);if(!clear)return o.toDataURL('image/jpeg',.86);
  /* fewer shades make the saved picture about half the size */
  var F=q.getImageData(0,0,o.width,o.height),f=F.data;for(i=0;i<f.length;i++)f[i]=i%4===3?(f[i]<12?0:f[i]>243?255:f[i]&248):f[i]&248;q.putImageData(F,0,0);return o.toDataURL('image/png')}
document.addEventListener('change',function(e){var t=e.target;if(!t||t.id!=='acl-file'||!t.files||!t.files[0])return;var f=S.form&&S.form.acl,bad=function(){var x=$('#acl-err');if(x){x.textContent='That picture could not be read. Try another one.';x.scrollIntoView({block:'center'})}};if(!f)return;
  wlLoadImg(t.files[0]).then(function(im){var u=aclCut(im);if(!aclPicOk(u))throw new Error('bad');if(!S.form||S.form.acl!==f)return;f.p=u;f.i='own';aclPick();var s=$('#sheet');if(s)s.scrollTop=0}).catch(bad)});
async function aclSave(t){var f=S.form&&S.form.acl,er=$('#acl-err');if(!f)return;t.disabled=true;
  try{var mp=Object.assign({},allowMap()),m=Object.assign({},aclMap()),v={m:f.m,i:f.i,v:2};if(f.p)v.p=f.p;/* the picture is kept even with another icon */m[f.id]=v;mp._acl=m;await saveSettings({allowance:mp});render();if(S.form&&S.form.acl===f)openAccPage(f.id);toast('Saved')}
  catch(e){t.disabled=false;if(er)er.textContent=friendly(e)}}
/* a restored backup brings back the looks that are missing (map: old id -> id now) */
async function aclRestore(al,map){var o=al&&al._acl;if(!o||typeof o!=='object'||!allowReady())return;var m=Object.assign({},aclMap()),n=0;
  Object.keys(o).forEach(function(k){var id=map[k]||k,v=o[k];if(m[id]||!v||!acc(id)||!ACL_M[v.m])return;var x={m:v.m,i:v.i};if(v.v)x.v=v.v;if(v.i==='own'){if(!aclPicOk(v.p))return;x.p=v.p}else if(v.i!=='letter'&&!ACL_I[v.i])return;m[id]=x;n++});
  if(n)await saveSettings({allowance:Object.assign({},allowMap(),{_acl:m})})}
Object.assign(ACT,{acv:function(t){openAccPage(t.dataset.id)},'acv-all':function(t){openAccAll(t.dataset.id)},'acv-more':function(t){openAccAll(t.dataset.id,((S.form&&S.form.acm)||60)+60)},
 'acv-add':function(t){openTx(null,false,{account_id:t.dataset.id})},'acv-move':function(t){if(activeAccounts().length<2){toast('You need two accounts for a transfer');return}openTx(null,false,{account_id:t.dataset.id,kind:'transfer'})},
 'acl-open':function(t){openAclPick(t.dataset.id)},'acl-m':function(t){var f=S.form&&S.form.acl;if(f){f.m=t.dataset.v;aclPick()}},'acl-i':function(t){var f=S.form&&S.form.acl;if(f){f.i=t.dataset.v;aclPick()}},
 'acl-file':function(){var f=$('#acl-file');if(f){f.value='';f.click()}},'acl-save':function(t){aclSave(t)}});
