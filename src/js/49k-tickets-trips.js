/* v185: every tag is a ticket, and v186: trips with a boarding pass (Tags button in Activity, and History).
   A ticket fills itself in: the icon comes from the tag's name (or is chosen, kept in the allowance map under "_ti"), the colour is the next one
   from a small set, the rest comes from the entries. Trips are kept under "_trips": {i:id, n:where, c:currency, s:start, e:end or null, b:budget,
   a:[entries added by hand], x:[entries taken out]}. A trip goes by its dates: spending in its currency on those days counts by itself, also when
   it has a tag; spending in another currency waits until it is added. Balances, allowance and reports never change because of a ticket. */
var TK_C=['#5E1524,#310811','#0E4A3A,#06281F','#43205C,#210E30','#5A3A14,#2C1B08','#2F3036,#131317','#0F4752,#07262D'],TK_TRIP='#163A6B,#0A1D3B';
function tiMap(){var m=allowMap()._ti;return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
function tagIcon(g){var k=tiMap()[g.k];return k&&GV_IC[k]?k:tagAutoIcon(g.name)}
async function tiSave(k,v){var mp=Object.assign({},allowMap()),m=Object.assign({},tiMap());if(v)m[k]=v;else delete m[k];if(Object.keys(m).length)mp._ti=m;else delete mp._ti;await saveSettings({allowance:mp})}
/* the chosen icon goes along when a tag is renamed (a tag it is joined with keeps its own); not being able to save it never stops the rename */
async function tiMove(k,to){var v=tiMap()[k];if(!v||k===to)return;try{var mp=Object.assign({},allowMap()),m=Object.assign({},tiMap());delete m[k];if(to&&!m[to])m[to]=v;mp._ti=m;await saveSettings({allowance:mp})}catch(e){}}
function tagAutoIcon(n){var k=ciAuto(n);return k==='dots'?'ticket':k}
/* the colour goes by the order the tags were first used, so it stays the same */
function tagCols(gs){var f=gs.map(function(g){return {k:g.k,s:g.items.reduce(function(m,t){var c=(t.created_at||t.date)+'';return !m||c<m?c:m},'')}}).sort(function(a,b){return a.s<b.s?-1:a.s>b.s?1:a.k<b.k?-1:1}),o={};f.forEach(function(x,i){o[x.k]=TK_C[i%TK_C.length]});return o}
function tkDay(d,y){var p=d.split('-');return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString('en-GB',y?{day:'numeric',month:'short',year:'numeric'}:{day:'numeric',month:'short'}).replace('Sept','Sep')}
function tkDates(a,b){if(!b||a===b)return tkDay(a,true);var ya=a.slice(0,4),yb=b.slice(0,4);if(ya!==yb)return tkDay(a)+' '+ya.slice(2)+' – '+tkDay(b)+' '+yb.slice(2);
  return (a.slice(0,7)===b.slice(0,7)?String(+a.slice(8)):tkDay(a))+' – '+tkDay(b)+(yb===today().slice(0,4)?'':' '+yb)}
/* o: act, col, kind, name or route, icon, f:[[label,value]], sl/sv = the stub's label and value, sx = small extra line, stamp:[line,line], say = what a screen reader hears */
function tkHtml(o){var ic=gvSvg(o.icon,24),n=String(o.name||''),sv=String(o.sv),cls=n.length>22?' xl':n.length>13?' lg':'';
  return (o.act?'<button type="button" class="tk" '+o.act+' aria-label="'+esc(o.say)+'"':'<div class="tk" role="img" aria-label="'+esc(o.say)+'"')+' style="--a:linear-gradient(140deg,'+o.col+')"><span class="tk-m"><i class="tk-w" aria-hidden="true">'+ic+'</i><span class="tk-k">'+esc(o.kind)+'</span>'+
    (o.route?'<span class="tk-n tk-r'+cls+'"><em>UAE</em>'+gvSvg('plane',22)+' <span>'+esc(n)+'</span></span>':'<span class="tk-n'+cls+'">'+esc(n)+'</span>')+
    '<span class="tk-f">'+o.f.map(function(x){return '<span><span class="tk-k">'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></span>'}).join('')+'</span></span>'+
    '<span class="tk-s">'+(o.stamp?'<span class="tk-st"><span>'+esc(o.stamp[0])+'</span><span>'+esc(o.stamp[1])+'</span></span>':'<span class="tk-i" aria-hidden="true">'+ic+'</span>')+
    '<span class="tk-t"><span class="tk-k">'+esc(o.sl)+'</span><b class="'+(sv.length>11?'t3':sv.length>8?'t2':'')+'">'+esc(sv)+'</b>'+(o.sx?'<small>'+esc(o.sx)+'</small>':'')+'</span>'+(o.stamp||o.sx?'':'<i class="tk-b" aria-hidden="true"></i>')+'</span>'+(o.act?'</button>':'</div>')}
function tagTicket(g,col,act){var cs=tagCurs(g.items),c=cs[0]||base(),ds=g.items.map(function(t){return t.date}).sort(),n=g.items.length,oth=cs.slice(1).map(function(x){return '+ '+x+' '+plain(tagSum(g.items,x),0)}).join(' '),v=plain(tagSum(g.items,c),0);
  return tkHtml({act:act?'data-act="tag-open" data-k="'+esc(g.k)+'"':'',col:col,kind:'Tag',name:g.name,icon:tagIcon(g),f:[['Dates',tkDates(ds[0],ds[n-1])],['Entries',String(n)]],sl:'Total · '+c,sv:v,sx:oth,say:'Tag '+g.name+', '+n+(n===1?' entry':' entries')+', total '+c+' '+v+(oth?' '+oth:'')})}

/* ---------- trips ---------- */
function trList(){var l=allowMap()._trips;return Array.isArray(l)?l.filter(function(t){return t&&t.i&&/^\d{4}-\d{2}-\d{2}$/.test(t.s||'')}):[]}
function trGet(i){return trList().find(function(t){return t.i===i})}
function trSorted(){return trList().sort(function(a,b){return a.s<b.s?1:a.s>b.s?-1:0})}
function trDone(t){return !!t.e&&t.e<=today()}
function trSoon(t){return t.s>today()}
function trLast(t){var d=today();return t.e&&t.e<d?t.e:d}
/* the trip you are on now, in this currency */
function trNow(c){return trList().find(function(t){return t.c===c&&!trSoon(t)&&(!t.e||t.e>today())})}
async function trSave(l){var mp=Object.assign({},allowMap());if(l.length)mp._trips=l;else delete mp._trips;await saveSettings({allowance:mp})}
async function trPut(t){var l=trList(),i=l.findIndex(function(x){return x.i===t.i});if(i<0)l.push(t);else l[i]=t;await trSave(l)}
/* what counts: in = in the trip, more = other spending on those days, out = taken out by hand */
function trParts(t){var a=t.a||[],x=t.x||[],last=trLast(t),d={in:[],more:[],out:[]};
  liveTx().forEach(function(e){if(!tagIsSpend(e)||e.date>today())return;var on=e.date>=t.s&&e.date<=last&&!trSoon(t);
    if(x.indexOf(e.id)>=0){if(on||a.indexOf(e.id)>=0)d.out.push(e);return}
    if(a.indexOf(e.id)>=0||(on&&cntCur(e)===t.c))d.in.push(e);else if(on)d.more.push(e)});
  ['in','more','out'].forEach(function(k){d[k].sort(txSort)});return d}
function trDays(t){if(trSoon(t))return 0;var a=t.s.split('-').map(Number),b=trLast(t).split('-').map(Number);return Math.max(1,Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/864e5)+1)}
function trCode(n){return /^pakistan$/i.test(n.trim())?'PAK':n}
function trTicket(t,act){var d=trParts(t),sp=tagSum(d.in,t.c),done=trDone(t),soon=trSoon(t),left=r2((+t.b||0)-sp),oth=tagCurs(d.in).filter(function(c){return c!==t.c}).map(function(c){return '+ '+c+' '+plain(tagSum(d.in,c),0)}).join(' ');
  var f=[['Dates',t.e?tkDates(t.s,t.e):(soon?'From ':'Since ')+tkDay(t.s,t.s.slice(0,4)!==today().slice(0,4))]];if(+t.b>0)f.push(['Budget',plain(+t.b,0)]);else f.push(['Entries',String(d.in.length)]);
  var lab=done||!(+t.b>0)||soon?'Spent':left<0?'Over':'Left',val=lab==='Spent'?sp:Math.abs(left);
  return tkHtml({act:act?'data-act="tr-open" data-id="'+esc(t.i)+'"':'',col:TK_TRIP,kind:'Boarding pass',route:true,name:trCode(t.n),icon:'plane',f:f,sl:lab+' · '+t.c,sv:plain(val,0),sx:oth,stamp:done?['Completed',tkDay(t.e,true)]:null,
    say:'Trip to '+t.n+', '+f[0][1]+', '+lab.toLowerCase()+' '+t.c+' '+plain(val,0)+(done?', completed':'')})}
function trCurOpts(sel){return uniqCurs([base(),'PKR'].concat(sepCurs(),sel?[sel]:[])).sort(function(a,b){return a===base()?-1:b===base()?1:curSort(a,b)}).map(function(c){return '<option value="'+esc(c)+'"'+(c===sel?' selected':'')+'>'+esc(c)+'</option>'}).join('')}
/* o: a new trip's first values; ask = opened because you switched to Pakistan */
function openTripForm(id,o){if(!allowReady()){openAllowSetup();return}var t=id?trGet(id):null,v=t||Object.assign({n:'',c:locPk()?'PKR':base(),s:today(),e:null,b:0},o||{}),ask=!!(o&&o.ask);S.form={trip:id||null,trAsk:ask};
  showSheet('<h2>'+(t?'Edit trip':ask?'Start a trip?':'New trip')+'</h2><p class="sm muted">'+(ask?'You are in Pakistan now, so your allowance and spending are in PKR. A trip also collects what you spend there on one boarding pass.':'A trip collects what you spend between two dates. It can also be an old trip: the entries you already have go in by themselves.')+'</p>'+
   '<div class="field"><label for="tr-n">Where to</label><input type="text" id="tr-n" maxlength="24" value="'+esc(v.n)+'" placeholder="e.g. Pakistan, Oman" autocomplete="off"></div>'+
   '<div class="two"><div class="field"><label for="tr-s">First day</label><input type="date" id="tr-s" value="'+esc(v.s)+'"></div><div class="field"><label for="tr-e">Last day'+(ask?' (later)':' (optional)')+'</label><input type="date" id="tr-e" value="'+esc(v.e||'')+'"></div></div>'+
   '<div class="two"><div class="field"><label for="tr-c">Currency there</label><select id="tr-c">'+trCurOpts(v.c)+'</select></div><div class="field"><label for="tr-b">Trip budget (optional)</label><input type="text" id="tr-b" inputmode="decimal" value="'+(+v.b>0?esc(+v.b):'')+'" placeholder="0"></div></div>'+
   '<p class="sm muted">Spending in this currency on those days counts by itself. Anything else you can add yourself. The budget is only for the trip.</p>'+
   '<div class="err" id="tr-err" role="alert"></div><div class="actions"><button class="btn" data-act="'+(t?'tr-open" data-id="'+esc(id):'close')+'">'+(ask?'Not now':'Cancel')+'</button><button class="btn primary" data-act="tr-ok">'+(t?'Save':ask?'Start trip':'Add trip')+'</button></div>')}
async function trFormSave(b){var f=S.form,er=$('#tr-err');if(!f||f.trip===undefined)return;var n=$('#tr-n').value.replace(/\s+/g,' ').trim(),s=$('#tr-s').value,e=$('#tr-e').value||null,c=$('#tr-c').value,bv=$('#tr-b').value.trim(),bn=bv===''?0:num(bv),dt=/^\d{4}-\d{2}-\d{2}$/;er.textContent='';
  if(!n){er.textContent='Write where the trip is to.';return}if(!dt.test(s)){er.textContent='Choose the first day.';return}if(e&&(!dt.test(e)||e<s)){er.textContent='The last day is before the first day.';return}
  if(bv!==''&&!(bn>0&&bn<1e10)){er.textContent='The budget must be more than zero, or leave it empty.';return}
  var hit=trList().find(function(x){return x.i!==f.trip&&x.c===c&&s<=(x.e||'9999-12-31')&&(e||'9999-12-31')>=x.s});if(hit){er.textContent='These days overlap with your trip to '+hit.n+' ('+(hit.e?tkDates(hit.s,hit.e):'since '+tkDay(hit.s,true)+', not finished')+'), so entries would count twice.';return}
  var o=f.trip?trGet(f.trip):null,t=Object.assign({},o||{i:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)},{n:n,c:c,s:s,e:e,b:r2(bn)});b.disabled=true;
  try{await trPut(t);render();if(f.trAsk){closeSheet();toast('Trip started. Open it with Tags in Activity.')}else{openTrip(t.i);toast(o?'Trip saved':'Trip added')}}catch(x){b.disabled=false;er.textContent=friendly(x)}}
function trRow(e,btn){return '<div class="row"><span class="r-main"><b>'+esc(e.description||catLabel(e.category_id)||'Entry')+'</b><small>'+esc(tkDay(e.date,true))+(e.description&&e.category_id?' · '+esc(catLabel(e.category_id)):'')+(e.tag?' · #'+esc(e.tag):'')+'</small></span><span class="amt">'+money((e.kind==='income'?-1:1)*curVal(e),cntCur(e),0)+'</span>'+btn+'</div>'}
function openTrip(id){var t=trGet(id);if(!t){openTags();return}S.form=null;var d=trParts(t),sp=tagSum(d.in,t.c),days=trDays(t),done=trDone(t),soon=trSoon(t),b=+t.b||0,left=r2(b-sp),cat={},tg={},tn=[],oth=tagCurs(d.in).filter(function(c){return c!==t.c});
  d.in.forEach(function(e){var v=tagVal(e,t.c);if(v!==null){var tp=top(e.category_id),k=tp?tp.id:'none';cat[k]=(cat[k]||0)+(e.kind==='income'?-v:v)}if(e.tag){var q=e.tag.toLowerCase();if(!tg[q]){tg[q]={n:e.tag,l:[]};tn.push(q)}tg[q].l.push(e)}});
  var cs=Object.keys(cat).map(function(k){return {id:k,v:r2(cat[k])}}).filter(function(x){return x.v>0}).sort(function(x,y){return y.v-x.v}),bt=' data-id="'+esc(id)+'"';
  showSheet('<h2>Trip to '+esc(t.n)+'</h2>'+trTicket(t)+
   (soon?'<p class="sm muted">This trip starts on '+esc(fmtDay(t.s))+'.</p>':'<div class="three'+kLong([sp,sp/days],2)+'"><div class="kpi k-out"><span>Total · '+esc(t.c)+'</span><b>'+plain(sp,2)+'</b></div><div class="kpi"><span>A day · '+esc(t.c)+'</span><b>'+plain(r2(sp/days),2)+'</b></div><div class="kpi"><span>Days</span><b>'+days+'</b></div></div>')+
   (b>0&&!soon?'<div class="card stackf" style="box-shadow:none"><h2>Trip budget</h2><div class="bar"><i class="'+(left<0?'bad':sp>=b*.8?'warn':'')+'" style="width:'+Math.min(100,Math.max(0,sp/b*100)).toFixed(0)+'%"></i></div><p class="sm muted">'+(left<0?money(-left,t.c,0)+' over your budget of '+money(b,t.c,0):money(left,t.c,0)+' left of '+money(b,t.c,0))+'.</p></div>':'')+
   oth.map(function(c){return '<p class="sm muted">You also added spending in '+esc(c)+': <b>'+esc(money(tagSum(d.in,c),c,0))+'</b>. Kept separate, not in the '+esc(t.c)+' total.</p>'}).join('')+
   (d.more.length?'<div class="note info"><span><b>'+d.more.length+(d.more.length===1?' other expense':' other expenses')+' during these days</b> ('+esc(tagAmt(d.more))+') '+(d.more.length===1?'is':'are')+' not counted.</span><button class="btn" data-act="tr-pick"'+bt+'>Look</button></div>':'')+
   (cs.length?'<div class="card" style="box-shadow:none"><h2>By category</h2><div class="list">'+cs.map(function(x){var c=x.id==='none'?null:C(x.id);return '<div class="row"><span class="r-main"><b>'+esc(c?c.name:'No category')+'</b><small>'+(sp>0?Math.round(x.v/sp*100):0)+'% of the total</small></span><span class="amt">'+plain(x.v,2)+'</span></div>'}).join('')+'</div></div>':'')+
   (tn.length?'<div class="card" style="box-shadow:none"><h2>Tags on this trip</h2><div class="list">'+tn.map(function(q){return '<button class="row" data-act="tag-open" data-k="'+esc(q)+'"><span class="r-main"><b>'+esc(tg[q].n)+'</b><small>'+tg[q].l.length+(tg[q].l.length===1?' entry':' entries')+'</small></span><span class="amt">'+tagAmt(tg[q].l)+'</span></button>'}).join('')+'</div></div>':'')+
   (d.in.length?'<h2>Entries</h2>'+dayList(d.in):soon?'':'<p class="muted sm">Nothing counted yet. Spending in '+esc(t.c)+' on these days shows here by itself.</p>')+
   (done||soon?'':'<button class="btn primary" data-act="tr-end"'+bt+'>Finish trip</button>')+
   '<div class="actions"><button class="btn" data-act="tr-pick"'+bt+'>What counts</button><button class="btn" data-act="tr-edit"'+bt+'>Edit trip</button></div><div class="actions"><button class="btn danger" data-act="tr-del"'+bt+'>Delete trip</button><button class="btn" data-act="tags">All tickets</button></div><button class="btn" data-act="close">Close</button>')}
/* what counts: add or take out single entries */
function trFind(t,q){var d=trParts(t),has={};d.in.concat(d.more,d.out).forEach(function(e){has[e.id]=1});q=q.trim();if(!q)return '<p class="muted sm">For example a flight ticket paid weeks before. Type a word or an amount.</p>';
  var k=S.kind;S.kind='all';var l;try{l=searchTx(q)}finally{S.kind=k}l=l.filter(function(e){return tagIsSpend(e)&&!has[e.id]&&e.date<=today()&&String(e.id).indexOf('tmp-')!==0});
  return l.length?'<div class="list">'+l.slice(0,15).map(function(e){return trRow(e,trBtn('tr-in',e,'+','Add to the trip'))}).join('')+'</div>'+(l.length>15?'<p class="sm muted">Showing the newest 15. Type more to narrow it down.</p>':''):'<p class="muted sm">Nothing else matches.</p>'}
function trBtn(a,e,s,l){return '<button class="icon-btn" data-act="'+a+'" data-e="'+esc(e.id)+'" aria-label="'+l+'">'+s+'</button>'}
function openTripPick(id,q,y){var t=trGet(id);if(!t){openTags();return}var d=trParts(t);S.form={trPick:id};
  showSheet('<h2>What counts</h2><p class="sm muted">Trip to '+esc(t.n)+', '+esc(t.e?tkDates(t.s,t.e):'since '+tkDay(t.s,true))+'. Changing this never changes the entry itself.</p>'+
   (d.more.length?'<div class="card" style="box-shadow:none"><h2>Also during these days</h2><p class="sm muted">In another currency, so not counted. Tap + to add.</p><div class="list">'+d.more.map(function(e){return trRow(e,trBtn('tr-in',e,'+','Add to the trip'))}).join('')+'</div></div>':'')+
   '<div class="card" style="box-shadow:none"><h2>Add something paid before</h2><input type="search" id="tr-q" placeholder="Search your entries" aria-label="Search your entries" autocomplete="off" value="'+esc(q||'')+'"><div id="tr-res">'+trFind(t,q||'')+'</div></div>'+
   '<div class="card" style="box-shadow:none"><h2>Counted</h2>'+(d.in.length?'<div class="list">'+d.in.map(function(e){return trRow(e,trBtn('tr-out',e,'✕','Take out of the trip'))}).join('')+'</div>':'<p class="muted sm">Nothing yet.</p>')+'</div>'+
   (d.out.length?'<div class="card" style="box-shadow:none"><h2>Taken out</h2><div class="list">'+d.out.map(function(e){return trRow(e,trBtn('tr-in',e,'+','Put back'))}).join('')+'</div></div>':'')+
   '<div class="actions"><button class="btn primary" data-act="tr-open" data-id="'+esc(id)+'">Done</button></div>');if(y)$('#sheet').scrollTop=y}
async function trMove(e,into,b){var f=S.form,t=f&&f.trPick&&trGet(f.trPick);if(!t)return;var tx=S.tx.find(function(x){return x.id===e});if(!tx)return;if(String(e).indexOf('tmp-')===0){toast('Still saving, one moment');return}
  var a=(t.a||[]).filter(function(x){return x!==e}),x=(t.x||[]).filter(function(y){return y!==e}),auto=tx.date>=t.s&&tx.date<=trLast(t)&&cntCur(tx)===t.c;if(into){if(!auto)a.push(e)}else if(auto)x.push(e);
  var q=($('#tr-q')||{}).value||'',y=$('#sheet').scrollTop;if(b)b.disabled=true;try{await trPut(Object.assign({},t,{a:a,x:x}));if(S.form&&S.form.trPick===t.i)openTripPick(t.i,q,y);toast(into?'Added to the trip':'Taken out of the trip')}catch(er){if(b)b.disabled=false;toast(friendly(er))}}
function openTripEnd(id,back){var t=trGet(id);if(!t)return;S.form={trEnd:id,trBack:!!back};var d=trParts(t);
  showSheet('<h2>Trip finished?</h2>'+trTicket(t)+'<p class="sm muted">'+(back?'You are back in the UAE, so your allowance is in AED again. ':'')+'The boarding pass to '+esc(t.n)+' gets its stamp and stays with your tickets. '+(d.in.length?'It has '+d.in.length+(d.in.length===1?' entry':' entries')+'.':'Nothing was counted yet.')+' You can still change it later.</p><div class="field"><label for="tr-ed">Last day</label><input type="date" id="tr-ed" value="'+today()+'" min="'+esc(t.s)+'" max="'+today()+'"></div><div class="err" id="tr-err" role="alert"></div><div class="actions"><button class="btn" data-act="'+(back?'close':'tr-open" data-id="'+esc(id))+'">Not yet</button><button class="btn primary" data-act="tr-end-do">Finish trip</button></div>')}
async function trEndDo(b){var f=S.form,t=f&&trGet(f.trEnd),er=$('#tr-err');if(!t)return;var e=$('#tr-ed').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(e)||e<t.s){er.textContent='The last day is before the first day ('+tkDay(t.s,true)+').';return}if(e>today()){er.textContent='The last day cannot be in the future.';return}
  b.disabled=true;try{await trPut(Object.assign({},t,{e:e}));render();openTrip(t.i);toast('Trip finished')}catch(x){b.disabled=false;er.textContent=friendly(x)}}
function openTripDel(id){var t=trGet(id);if(!t)return;showSheet('<h2>Delete trip?</h2><p class="sm muted">The boarding pass to <b>'+esc(t.n)+'</b> goes away. Your entries stay exactly as they are.</p><div class="err" id="tr-err" role="alert"></div><div class="actions"><button class="btn" data-act="tr-open" data-id="'+esc(id)+'">Keep it</button><button class="btn danger" data-act="tr-del-do" data-id="'+esc(id)+'">Delete trip</button></div>')}
/* after switching the place in Settings or on Home */
/* true = it asks something, so no message on top of it */
function trLocAsk(pk){if(pk){if(trNow('PKR'))return false;var p=trList().find(function(t){return t.c==='PKR'&&trSoon(t)});
    if(p){S.form={trSoon:p.i};showSheet('<h2>Start your trip today?</h2>'+trTicket(p)+'<p class="sm muted">Your trip to '+esc(p.n)+' is planned from '+esc(fmtDay(p.s))+'. If it starts today, today’s rupees count too.</p><div class="err" id="tr-err" role="alert"></div><div class="actions"><button class="btn" data-act="close">Keep the date</button><button class="btn primary" data-act="tr-today" data-id="'+esc(p.i)+'">Start today</button></div>');return true}
    var had=trList().some(function(t){return t.c==='PKR'&&t.e===today()});if(had)return false;openTripForm(null,{n:'Pakistan',c:'PKR',ask:true});return true}
  var t=trNow('PKR');if(!t)return false;openTripEnd(t.i,true);return true}
document.addEventListener('input',function(e){if(e.target&&e.target.id==='tr-q'){var t=S.form&&trGet(S.form.trPick),r=$('#tr-res');if(t&&r)r.innerHTML=trFind(t,e.target.value)}});
Object.assign(BACT,{'tr-open':function(t){openTrip(t.dataset.id)},'tr-new':function(){openTripForm()},'tr-edit':function(t){openTripForm(t.dataset.id)},'tr-ok':function(t){trFormSave(t)},'tr-pick':function(t){openTripPick(t.dataset.id)},
 'tr-in':function(t){trMove(t.dataset.e,true,t)},'tr-out':function(t){trMove(t.dataset.e,false,t)},'tr-end':function(t){openTripEnd(t.dataset.id)},'tr-end-do':function(t){trEndDo(t)},'tr-del':function(t){openTripDel(t.dataset.id)},
 'tr-del-do':async function(t){t.disabled=true;try{await trSave(trList().filter(function(x){return x.i!==t.dataset.id}));render();openTags();toast('Trip deleted')}catch(e){t.disabled=false;var er=$('#tr-err');if(er)er.textContent=friendly(e)}},
 'tr-today':async function(t){var p=trGet(t.dataset.id);if(!p)return;t.disabled=true;try{await trPut(Object.assign({},p,{s:today()}));closeSheet();render();toast('Trip started')}catch(e){t.disabled=false;var er=$('#tr-err');if(er)er.textContent=friendly(e)}}});
/* v184: the button under a long search */
Object.assign(BACT,{'sq-more':function(){S.qMax=(S.qMax||SQ_STEP)+SQ_STEP;var l=$('#txlist');if(l)l.innerHTML=txListHtml()}});
/* a restored backup brings back the trips and the chosen ticket icons that are missing (map: old entry id -> id now) */
async function trRestore(al,map){if(!al||!allowReady())return;var l=trList(),n=0,ids=function(x){return (Array.isArray(x)?x:[]).map(function(i){return map[i]||i})};
  (Array.isArray(al._trips)?al._trips:[]).forEach(function(t){if(!t||!t.i||l.some(function(x){return x.i===t.i}))return;l.push(Object.assign({},t,{a:ids(t.a),x:ids(t.x)}));n++});
  var m=Object.assign({},tiMap()),o=al._ti&&typeof al._ti==='object'?al._ti:{};Object.keys(o).forEach(function(k){if(!m[k]&&GV_IC[o[k]]){m[k]=o[k];n++}});if(!n)return;
  var mp=Object.assign({},allowMap());if(l.length)mp._trips=l;if(Object.keys(m).length)mp._ti=m;await saveSettings({allowance:mp})}
