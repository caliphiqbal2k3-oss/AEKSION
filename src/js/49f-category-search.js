/* v166: category menus with Search. The menu itself is still a normal <select> (so every form saves as before); a see-through button on
   top of it opens our own list instead of the iPhone menu. catBox() wraps the select where the form is written. */
var CP=null;
function catBox(sel,style){return /^<select[^>]* disabled/.test(sel)?sel:'<div class="cp-box"'+(style?' style="'+style+'"':'')+'>'+sel+'<button type="button" class="cp-tap" data-act="cp-open" tabindex="-1" aria-hidden="true"></button></div>'}
function cpClean(s){s=String(s||'').toLowerCase();try{s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}catch(e){}return s.replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').trim()}
function cpRowsHtml(q){var words=cpClean(q).split(' ').filter(Boolean),last=null,out='',n=0;
  CP.items.forEach(function(it,i){var hay=' '+cpClean(it.label+(it.group?' '+it.group:''));if(words.length&&!words.every(function(w){return hay.indexOf(w)>=0}))return;n++;
    if(it.group&&it.group!==last){last=it.group;out+='<div class="dayhead">'+esc(it.group)+'</div>'}
    var p=it.label.split(' › '),sub=p.length>1,on=it.v===CP.val;
    out+='<button type="button" class="row cp-row'+(sub&&!words.length?' sub':'')+'" data-act="cp-pick" data-i="'+i+'" aria-pressed="'+on+'"><span class="cp-ic">'+gvSvg(gvCatIcon(it.label,it.v),18)+'</span><span class="r-main"><b>'+esc(p[p.length-1])+'</b>'+(sub&&words.length?'<small>'+esc(p[0])+'</small>':'')+'</span>'+(on?'<span class="cp-on" aria-label="Chosen">✓</span>':'')+'</button>'});
  return n?out:'<p class="muted" style="padding:14px 2px">No category matches "'+esc(q.trim())+'".</p>'}
function cpShow(items,val,done){cpClose();CP={items:items,val:val,done:done};var d=document.createElement('div');d.className='scrim cp-scrim';d.id='cpick';
  d.innerHTML='<div class="sheet cp-sheet" role="dialog" aria-modal="true" aria-label="Choose a category"><h2>Choose a category</h2><input type="search" id="cp-q" placeholder="Search" aria-label="Search categories" autocomplete="off" autocorrect="off" enterkeyhint="search"><div class="list" id="cp-list">'+cpRowsHtml('')+'</div><div class="actions"><button type="button" class="btn" data-act="cp-close">Cancel</button></div></div>';
  document.body.appendChild(d);d.addEventListener('click',function(e){if(e.target===d)cpClose()});
  var l=document.getElementById('cp-list'),on=l.querySelector('[aria-pressed=true]');if(on)l.scrollTop=Math.max(0,on.offsetTop-l.offsetTop-l.clientHeight/2+24);
  try{if(window.matchMedia('(pointer:fine)').matches)document.getElementById('cp-q').focus()}catch(e){}cpFit()}
/* the keyboard covers the bottom of the list: leave room so the last ones can still be scrolled into view */
function cpFit(){var l=document.getElementById('cp-list')||document.getElementById('ci-list'),v=window.visualViewport;if(l)l.style.paddingBottom=(v?Math.max(0,Math.round(window.innerHeight-v.height-v.offsetTop)):0)+'px'}
try{window.visualViewport.addEventListener('resize',cpFit)}catch(e){}
function cpClose(){var d=document.getElementById('cpick');if(d)d.remove();CP=null}
function cpOpen(t){var s=t.parentNode.querySelector('select');if(!s||s.disabled)return;var id=s.id,it=[];
  [].forEach.call(s.options,function(o){if(!o.value&&/^choose/i.test(o.textContent))return;it.push({v:o.value,label:o.textContent,group:o.parentNode.tagName==='OPTGROUP'?o.parentNode.label:''})});
  cpShow(it,s.value,function(v){var x=s.isConnected?s:(id&&document.getElementById(id));if(!x)return;x.value=v;['input','change'].forEach(function(n){x.dispatchEvent(new Event(n,{bubbles:true}))})})}
/* the + form shows picture tiles; Search there opens the same list */
function cpForm(){var f=S.form;if(!f)return;readForm();var k=(f.kind==='expense'||f.refund)?'expense':'income';
  cpShow(S.cats.filter(function(c){return c.kind===k&&!c.archived}).sort(catAZ).map(function(c){return {v:c.id,label:catLabel(c.id),group:''}}),f.category_id||'',function(v){if(S.form!==f)return;readForm();f.category_id=v;redrawForm()})}
document.addEventListener('input',function(e){if(e.target&&e.target.id==='cp-q'&&CP){var l=document.getElementById('cp-list');l.innerHTML=cpRowsHtml(e.target.value);l.scrollTop=0}});
document.addEventListener('keydown',function(e){if(!CP)return;var q=document.getElementById('cp-q'),r=[].slice.call(document.querySelectorAll('#cp-list .cp-row')),i=r.indexOf(document.activeElement);e.stopImmediatePropagation();
  if(e.key==='Escape'){e.preventDefault();cpClose()}
  else if(e.key==='Enter'&&e.target===q){e.preventDefault();if(q.value.trim()&&r[0])r[0].click();else q.blur()}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var n=e.key==='ArrowDown'?(i<0?r[0]:r[i+1]):(i>0?r[i-1]:q);if(n)n.focus()}},true);
Object.assign(ACT,{'ci-open':function(t){ciOpen(t.dataset.v,t.dataset.id)},'ci-pick':function(t){ciPick(t.dataset.v)},'ci-close':function(){ciClose()},'cp-open':function(t){cpOpen(t)},'cp-form':function(){cpForm()},'cp-close':function(){cpClose()},'cp-pick':function(t){var c=CP;if(!c)return;var v=c.items[+t.dataset.i].v;cpClose();c.done(v)}});
