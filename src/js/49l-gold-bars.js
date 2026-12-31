/* v187: gold bars in Plan, Funds. The pictures are in pics/bars (made with Blender, see pics/art).
   A fund with a target is a standing glass that fills with gold; when the target is reached it is a solid bar lying down, with the fund's name and the month.
   A fund without a target collects bars: every 500 is a silver bar, 1,000 turns it into a gold one; the standing glass beside it shows the next one filling. */
var GB_PW={"p1":30,"p2":56,"p3":85,"p4":85,"p5":85,"p6":85,"p7":112,"p8":112,"p9":112,"p10":112,"q1":30,"q2":56,"q3":85,"q4":85,"q5":85,"q6":85,"q7":112,"q8":112,"q9":112,"q10":112}/*GBW*/;
function gbLev(p){return p<=0?0:Math.min(95,Math.max(5,Math.round(p*20)*5))}
function gbGlass(k,p){var l=gbLev(p);return l?k+('0'+l).slice(-2):'e'}
function gbNum(v){v=r2(v);return plain(v,v%1?2:0,true)}
/* the month the balance last came up to the target */
function gbWhen(f){var t=+f.target_amount||0,s=0,w='';S.fmoves.filter(function(m){return m.fund_id===f.id}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)}).forEach(function(m){var o=s;s=r2(s+(m.kind==='in'?1:-1)*(+m.amount||0));if(o<t&&s>=t)w=m.date});return w?tkDay(w,true).replace(/^\d+ /,''):''}
function gbOf(f){var b=fundBal(f.id),t=+f.target_amount||0;
  if(t>0)return b>=t?{bar:true,when:gbWhen(f)}:{glass:gbGlass('g',b/t)};
  if(b<0)return {glass:'e',line:'No target'};
  var k=Math.floor(b/1000+1e-9),r=r2(b-k*1000),sv=r>=500,n=k+(sv?1:0),next=sv?r2(1000-r):r2(500-r),G=k+(k===1?' gold bar':' gold bars');
  return {n:Math.min(10,n),pile:n?(sv&&k<10?'q':'p')+Math.min(10,n):'',more:k>10?k:0,glass:sv?gbGlass('g',(r-500)/500):gbGlass('s',r/500),
    line:sv?(k?G+' and 1 silver · '+gbNum(next)+' more turns the silver into gold':'1 silver bar · '+gbNum(next)+' more turns it into gold'):k?G+' · '+gbNum(next)+' more for a silver bar':gbNum(next)+' more for the first silver bar'}}
function gbImg(n,w){return '<img src="pics/bars/'+n+'.webp" alt="" decoding="async"'+(w?' style="width:'+w.toFixed(1)+'%"':'')+'>'}
/* in the list the picture gets a little smaller when the amount needs the room */
function gbW(w,big){return big?'width:'+w+'px':'flex-basis:'+Math.min(110,w)+'px;max-width:'+w+'px'}
function gbPic(f,g,big){var z=big?1.55:1,h;
  if(g.bar||!('pile' in g)){var nm=String(f.name||'');h=gbImg(g.bar?'bar':g.glass)+(g.bar?'<span class="gb-st'+(nm.length>16?' xl':nm.length>9?' lg':'')+'"><b>'+esc(nm)+'</b>'+(g.when?'<i>'+esc(g.when)+'</i>':'')+'</span>':'');return '<span class="gb-p'+(big?' big':'')+(g.bar?'':' up')+'" style="'+gbW(g.bar?(big?300:168):big?104:43,big)+'" aria-hidden="true">'+h+'</span>'}
  var pw=g.pile?(GB_PW[g.pile]||60):0,gw=g.pile?big?56:42:big?67:43,gap=g.pile?11:0,all=pw+gap+gw;
  return '<span class="gb-p two'+(g.pile?'':' up')+(big?' big':'')+'" style="'+gbW(Math.round(all*z),big)+'" aria-hidden="true">'+(g.pile?gbImg(g.pile,pw/all*100):'')+gbImg(g.glass,gw/all*100)+(g.more?'<em style="bottom:'+(big?92:56)+'px">× '+plain(g.more,0,true)+'</em>':'')+'</span>'}
