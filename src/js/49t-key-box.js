/* v202: the key box in Plan, Bills. One wooden box, one gold key, and for every bill of this month that is not paid yet one small red tag hanging on a thread.
   The list beside it has the same numbers. Paid: the tag is gone and the list shows a tick. Pictures: pics/keys/k0 to k6 (Blender, pics/art/keybox.py), the places of the tags below. */
var KB_P=[[],[[38.0,53.3,0]],[[38.0,53.3,0],[63.0,50.3,1]],[[38.0,53.3,0],[32.1,67.2,2],[63.0,50.3,1]],[[38.0,53.3,0],[32.1,67.2,2],[63.0,50.3,1],[69.2,64.3,3]],[[38.0,53.3,0],[32.1,67.2,2],[37.5,80.8,4],[63.0,50.3,1],[69.2,64.3,3]],[[38.0,53.3,0],[32.1,67.2,2],[37.5,80.8,4],[63.0,50.3,1],[69.2,64.3,3],[64.8,77.9,5]]];
/* this month: what is still to pay (a weekly bill can be there more than once, and a late one from before too) and what was added */
function kbData(){var m=today().slice(0,7),me=monthEnd(),due=[],paid=[];
  recAct().forEach(function(r){if(r.kind!=='expense')return;var d=r.next_date,n=0;while(d<=me&&(!r.end_date||d<=r.end_date)&&n++<40){due.push({r:r,d:d,a:+r.amount,c:recCur(r),n:r.description||catLabel(r.category_id)});d=addPeriod(d,r.frequency)}});
  liveTx().forEach(function(t){if(t.recurring_id&&t.kind==='expense'&&!t.is_adjustment&&t.date.slice(0,7)===m)paid.push({t:t,d:t.date,a:+t.amount,c:accCur(t.account_id),n:t.description||catLabel(t.category_id)})});
  var by=function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.n<b.n?-1:1};return {due:due.sort(by),paid:paid.sort(by)}}
function kbSum(l){var o={};l.forEach(function(x){o[x.c]=r2((o[x.c]||0)+x.a)});return Object.keys(o).sort(function(a,b){return a===base()?-1:b===base()?1:curSort(a,b)}).map(function(c){return money(o[c],c,o[c]%1?2:0,true)}).join(' + ')}
function kbCard(){var D=kbData(),u=D.due,p=D.paid,n=u.length;if(!n&&!p.length)return '';
  var tags=Math.min(6,n),amt=function(x){return x.c===base()?plain(x.a,x.a%1?2:0,true):money(x.a,x.c,x.a%1?2:0,true)},day=function(d){return tkDay(d)},late=function(d){return d<today()},
    show=n>6?u.slice(0,5):u,room=Math.max(0,7-Math.min(6,n)),pl=p.length>room?[]:p,
    row=function(x,i){return '<button data-act="rec-open" data-id="'+esc(x.r.id)+'"><i class="gm-k">'+(i+1)+'</i><span>'+esc(x.n)+'<small'+(late(x.d)?' class="neg"':'')+'>'+(late(x.d)?'Late, '+day(x.d):x.d===today()?'Today':day(x.d))+'</small></span><em>'+amt(x)+'</em></button>'};
  return '<div class="card kbc"><h2>'+esc(new Date(today()+'T00:00:00').toLocaleDateString('en-GB',{month:'long'}))+' bills</h2><div class="kb-h"><b>'+(n?n+(n===1?' bill':' bills')+' to pay':'All paid')+'</b><span>'+kbSum(n?u:p)+'</span></div>'+
   '<div class="kb"><div class="kb-x" role="img" aria-label="'+(n?'A key with '+n+(n===1?' tag':' tags')+', one for every bill to pay':'A key without tags, every bill is paid')+'"><img src="pics/keys/k'+tags+'.webp" alt="" width="720" height="1000">'+
     KB_P[tags].map(function(c,i){/* the left side has 1, 3, 5 and the right side 2, 4, 6 */var k=c[2]+1;return '<b style="left:'+c[0]+'%;top:'+c[1]+'%" aria-hidden="true">'+(n>6&&k===6?'+'+(n-5):k)+'</b>'}).join('')+'</div>'+
   '<div class="kb-l">'+(p.length&&!pl.length?'<div class="pd"><i>✓</i><span>'+p.length+' paid</span><em>'+kbSum(p)+'</em></div>':pl.map(function(x){return '<button class="pd" data-act="edit" data-id="'+esc(x.t.id)+'"><i>✓</i><span>'+esc(x.n)+'<small>Paid '+day(x.d)+'</small></span><em>'+amt(x)+'</em></button>'}).join(''))+
     show.map(row).join('')+(n>6?'<div><i>+'+(n-5)+'</i><span>'+(n-5)+' more<small>Listed below</small></span><em>'+kbSum(u.slice(5))+'</em></div>':'')+'</div></div></div>'}
