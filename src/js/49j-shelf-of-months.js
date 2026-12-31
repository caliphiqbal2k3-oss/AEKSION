/* v182: the shelf of months. At the top of History every month of a year is a glass, the same one as in the allowance widget
   (wgBall picks the picture): gold = plenty left, silver = 20% or less left, red = over, and the more over the more red. */
function shSet(m){return allowFor(m)>0}
/* the years to show: from the first month with an allowance to this year */
function shYears(){var pre=locPk()?'PKR:':'',map=allowMap(),cur=today().slice(0,4),y=Object.keys(map).filter(function(k){return +map[k]>0&&(pre?k.indexOf(pre)===0:/^\d{4}-\d{2}$/.test(k))}).map(function(k){return k.replace(pre,'').slice(0,4)}).filter(function(x){return x<=cur}).sort();return y.length?{a:y[0],b:cur,last:y[y.length-1]}:null}
/* in the first year, rows of months before the first allowance are left out */
function shAmt(v){v=Math.abs(v);return v>=1e5?plain(Math.round(v/1e3),0,true)+'k':plain(v,v>0&&v<1?2:0,true)}
function shOpen(){try{return localStorage.getItem('fcc-shelf')!=='0'}catch(e){return true}}
function shelfCard(){var r=shYears();if(!r)return '';
  /* a new year starts empty: last year stays until the first allowance is set */
  var y=S.shY&&S.shY>=r.a&&S.shY<=r.b?S.shY:r.last,now=today().slice(0,7),op=shOpen(),n=0,fine=0,ms=[];
  for(var i=1;i<=12;i++){var m=y+'-'+String(i).padStart(2,'0'),x={m:m,n:monthName(m).slice(0,3)};if(m<=now&&shSet(m)){x.a=allowFor(m);x.left=r2(x.a-monthStats(m).spent);if(m<now){n++;if(x.left>=0)fine++}}ms.push(x)}
  var any=ms.some(function(x){return x.a}),sum=n?fine+' of '+n+' finished month'+(n===1?'':'s')+' within your allowance.':any?'This month is still going.':'No allowance was set in '+y+'.';
  var glass=function(x){var txt=x.a?shAmt(x.left)+(x.left<0?' over':' left'):'';
    var in_='<span class="sh-g" aria-hidden="true">'+(x.a?'<img src="widget/v1/'+wgBall(x)+'.png" alt="">':'<i></i>')+'</span><b>'+esc(x.n)+'</b><small'+(x.left<0?' class="ov"':'')+'>'+(txt||'&nbsp;')+'</small>',c='sh-m'+(x.m===now?' now':'');
    return x.m>now?'<div class="'+c+' no">'+in_+'</div>':'<button class="'+c+'" data-act="sm-open" data-m="'+x.m+'" aria-label="'+esc(fmtMonth(x.m)+', '+(txt||'no allowance set'))+'">'+in_+'</button>'};
  return '<div class="card shelf"><button class="sh-top" data-act="sh-fold" aria-expanded="'+op+'"><span><b>Your months</b><small>'+esc(sum)+'</small></span><i aria-hidden="true"></i></button>'+
    (op?(r.a<r.b?'<div class="mnav"><button class="icon-btn" data-act="sh-y" data-y="'+(+y-1)+'" aria-label="Previous year"'+(y<=r.a?' disabled':'')+'>‹</button><span>'+y+'</span><button class="icon-btn" data-act="sh-y" data-y="'+(+y+1)+'" aria-label="Next year"'+(y>=r.b?' disabled':'')+'>›</button></div>':'')+
     [0,4,8].filter(function(i){return y>r.a||ms.slice(0,i+4).some(function(x){return x.a})||i===8}).map(function(i){return '<div class="sh-row">'+ms.slice(i,i+4).map(glass).join('')+'</div>'}).join('')+
     (any?'<p class="sm muted">Amounts in '+esc(alCur())+'. Tap a glass to open that month.</p>':''):'')+'</div>'}
function shKeep(f){var y=window.scrollY;f();render();window.scrollTo(0,y)}
Object.assign(BACT,{'sh-y':function(t){shKeep(function(){S.shY=t.dataset.y})},
 'sh-fold':function(){shKeep(function(){try{localStorage.setItem('fcc-shelf',shOpen()?'0':'1')}catch(e){}})}});

/* v182: what is usually spent, to help choose a new allowance: the last three finished months. The middle one is used,
   so one unusual month does not move it. The very first month is skipped when the records began in the middle of it. */
function usualSpend(){var cur=today().slice(0,7),first='';liveTx().forEach(function(t){if(!t.is_adjustment&&(!first||t.date<first))first=t.date});if(!first)return null;
  var l=[];for(var i=3;i>=1;i--){var m=shiftMonth(cur,-i);if(m<first.slice(0,7)||(m===first.slice(0,7)&&+first.slice(8)>5))continue;var s=monthStats(m).spent;if(s>0)l.push({m:m,v:s})}
  if(!l.length)return null;var v=l.map(function(x){return x.v}).sort(function(a,b){return a-b}),mid=v.length===2?(v[0]+v[1])/2:v[Math.floor(v.length/2)],pk=alCur()==='PKR',st=pk?(mid<20000?500:1000):(mid<500?10:50);
  return {v:Math.ceil(mid/st)*st,l:l}}
function usualLine(u){return u.l.length===1?'In '+monthName(u.l[0].m)+' you spent about '+money(u.v,alCur(),0)+'.':'You usually spend'+' about '+money(u.v,alCur(),0)+' a month.'}
function usualHtml(){var u=usualSpend();if(!u)return '';
  return '<div class="note al-usual"><span><b>'+usualLine(u)+'</b><small>'+u.l.map(function(x){return esc(monthName(x.m).slice(0,3))+' '+plain(x.v,0,true)}).join(' · ')+'</small></span><button class="btn" data-act="allow-use" data-v="'+u.v+'">Use '+plain(u.v,0,true)+'</button></div>'}
Object.assign(BACT,{'allow-use':function(t){var i=$('#al-amt');if(!i)return;i.value=t.dataset.v;var e=$('#al-err');if(e)e.textContent=''}});
