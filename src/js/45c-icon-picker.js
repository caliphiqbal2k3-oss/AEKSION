/* v179: choose the icon of a category or of an item inside it (Settings, Categories). The choice is kept with your settings
   (allowance map, key "_ci": category id -> icon), so no database step. Without a choice the app guesses from the name. */
function ciMap(){var m=allowMap()._ci;return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
var CI_W=null;
function ciList(){if(CI_W)return CI_W;CI_W=[];CI_G.forEach(function(g){g[1].forEach(function(r){var p=r.split('|');CI_W.push({k:p[0],name:p[1],group:g[0],words:[p[1]].concat((p[2]||'').split(',')).map(cpClean).filter(Boolean)})})});return CI_W}
function ciName(k){var x=ciList().find(function(i){return i.k===k});return x?x.name:''}
/* the longest known word (or words) inside the name wins: "Karak tea" -> tea, "Car wash" -> car care */
function ciWord(n){var t=' '+cpClean(n)+' ',best='',len=0;ciList().forEach(function(i){i.words.forEach(function(w){if(w.length>len&&(t.indexOf(' '+w+' ')>=0||t.indexOf(' '+w+'s ')>=0)){best=i.k;len=w.length}})});return best}
function ciAuto(name,par){var n=String(name||'').toLowerCase().trim(),k;if(n){if(GV_NAME[n])return GV_NAME[n];k=ciWord(n);if(k)return k;k=gvOldIcon(n);if(k!=='dots')return k}
  if(par){k=ciIcon(par);if(k!=='dots'&&k!=='more')return k}return 'dots'}
function ciIcon(c){var k=ciMap()[c.id];if(k&&GV_IC[k])return k;return ciAuto(c.name,c.parent_id&&C(c.parent_id))}
function gvCatIcon(name,id){var c=id&&C(id);return c?ciIcon(c):gvOldIcon(name)}
function ciTile(k){return '<span class="cp-ic">'+gvSvg(k,18)+'</span>'}

/* the Icon button on the three forms: 'edit' (a category that exists), 'sub' (add inside), 'new' (add a category) */
function ciSlot(s,id){var v=function(q){var e=$(q);return e?e.value:null},o={slot:s,id:id||''};
  if(s==='edit'){var c=C(id);o.name=v('#kc-name');if(o.name===null)o.name=c?c.name:'';o.par=c&&c.parent_id&&C(c.parent_id);o.val=ciMap()[id]||''}
  else if(s==='tag'){var g=tagGet(id);o.name=g?g.name:'';o.val=tiMap()[id]||'';if(!GV_IC[o.val])o.val='';o.auto=tagAutoIcon(o.name);return o}
  else if(s==='sub'){o.name=v('#kc-sub')||'';o.par=C(id);o.val=(S.ciNew||{}).sub||''}
  else{o.name=v('#k-name')||'';o.par=C(v('#k-parent')||'');o.val=(S.ciNew||{})['new']||''}
  if(o.val&&!GV_IC[o.val])o.val='';o.auto=ciAuto(o.name,o.par);return o}
function ciInner(o){return ciTile(o.val||o.auto)+'<span class="r-main"><b>'+(o.val?esc(ciName(o.val)||'Icon'):'Automatic')+'</b><small>'+(o.val?'Chosen by you':'The app picks it from the name')+'</small></span><span class="chev" aria-hidden="true">›</span>'}
function ciField(s,id){return '<div class="field"><div class="lbl">Icon</div><button type="button" class="ci-btn" id="ci-'+s+'" data-act="ci-open" data-v="'+s+'" data-id="'+esc(id||'')+'" aria-label="Choose an icon">'+ciInner(ciSlot(s,id))+'</button></div>'}
function ciPaint(){['edit','sub','new','tag'].forEach(function(s){var b=document.getElementById('ci-'+s);if(b)b.innerHTML=ciInner(ciSlot(s,b.dataset.id))})}
document.addEventListener('input',function(e){var i=e.target&&e.target.id;if(i==='kc-name'||i==='kc-sub'||i==='k-name')ciPaint();else if(i==='ci-q'&&CI){var l=document.getElementById('ci-list');l.innerHTML=ciGrid(e.target.value);l.scrollTop=0}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='k-parent')ciPaint()});

/* the list of icons */
var CI=null;
function ciGrid(q){var words=cpClean(q).split(' ').filter(Boolean),last='',out='',n=0;
  if(!words.length)out='<button type="button" class="row cp-row" data-act="ci-pick" data-v="" aria-pressed="'+!CI.val+'">'+ciTile(CI.auto)+'<span class="r-main"><b>Automatic</b><small>The app picks it from the name</small></span>'+(CI.val?'':'<span class="cp-on" aria-label="Chosen">✓</span>')+'</button>';
  ciList().forEach(function(i){var hay=' '+i.words.join(' ')+' '+cpClean(i.group);if(!words.every(function(w){return hay.indexOf(' '+w)>=0}))return;n++;
    if(i.group!==last){out+=(last?'</div>':'')+'<div class="dayhead">'+esc(i.group)+'</div><div class="ci-grid">';last=i.group}
    out+='<button type="button" class="ci-t" data-act="ci-pick" data-v="'+i.k+'" aria-pressed="'+(i.k===CI.val)+'"><span class="ci-i">'+gvSvg(i.k,22)+'</span><span>'+esc(i.name)+'</span></button>'});
  return n?out+'</div>':'<p class="muted" style="padding:14px 2px">No icon matches "'+esc(q.trim())+'". Try another word.</p>'}
function ciOpen(s,id){ciClose();CI=ciSlot(s,id);var d=document.createElement('div');d.className='scrim cp-scrim';d.id='cipick';
  d.innerHTML='<div class="sheet cp-sheet" role="dialog" aria-modal="true" aria-label="Choose an icon"><h2>Choose an icon</h2><input type="search" id="ci-q" placeholder="Search, e.g. tea" aria-label="Search icons" autocomplete="off" autocorrect="off" enterkeyhint="search"><div class="list cp-list" id="ci-list">'+ciGrid('')+'</div><div class="actions"><button type="button" class="btn" data-act="ci-close">Cancel</button></div></div>';
  document.body.appendChild(d);d.addEventListener('click',function(e){if(e.target===d)ciClose()});
  var l=document.getElementById('ci-list'),on=l.querySelector('.ci-t[aria-pressed=true]');if(on)l.scrollTop=Math.max(0,on.offsetTop-l.offsetTop-l.clientHeight/2+40);
  try{if(window.matchMedia('(pointer:fine)').matches)document.getElementById('ci-q').focus()}catch(e){}cpFit()}
function ciClose(){var d=document.getElementById('cipick');if(d)d.remove();CI=null}
async function ciPick(k){var c=CI;if(!c)return;ciClose();
  if(c.slot==='tag'){if((tiMap()[c.id]||'')===k)return;try{await tiSave(c.id,k);ciPaint();render();toast(k?'Icon saved':'Icon is automatic again')}catch(e){toast(friendly(e))}return}
  if(c.slot!=='edit'){S.ciNew=S.ciNew||{};S.ciNew[c.slot]=k;ciPaint();return}
  if((ciMap()[c.id]||'')===k)return;
  try{var p={};p[c.id]=k;await ciSave(p);ciPaint();render();toast(k?'Icon saved':'Icon is automatic again')}catch(e){toast(friendly(e))}}
/* p: category id -> icon, or '' to go back to automatic */
async function ciSave(p){var mp=Object.assign({},allowMap()),m=Object.assign({},ciMap());Object.keys(p).forEach(function(id){if(p[id])m[id]=p[id];else delete m[id]});mp._ci=m;await saveSettings({allowance:mp})}
async function ciAdded(row,slot){var k=(S.ciNew||{})[slot];S.ciNew={};if(!k||!row){toast('Added');return}var p={};p[row.id]=k;try{await ciSave(p);toast('Added')}catch(e){toast('Added, but its icon was not saved. Tap it to choose the icon again.')}}
async function ciDrop(ids){var m=ciMap(),p={},n=0;ids.forEach(function(i){if(m[i]){p[i]='';n++}});if(n)await ciSave(p)}
async function ciRestore(old,ids){var p={},n=0;ids.forEach(function(i){if(old&&GV_IC[old[i]]){p[i]=old[i];n++}});if(n)await ciSave(p)}
document.addEventListener('keydown',function(e){if(CI&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();ciClose()}},true);
