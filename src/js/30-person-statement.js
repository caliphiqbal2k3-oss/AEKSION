/* v160: a person with several currencies gets one PDF with a part per currency (stmtPages takes one stmtData or a list of them) */
/* v57: PDF statement for money lent to one person. Lists only the loans that still have something owed, with notes and payments. */
function stmtData(key,dir,mode,from){dir=dir||'lent';mode=mode||'owed';var am=dir==='amana';
  var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return null;
  var soAll=function(l){return S.lpay.filter(function(p){return p.loan_id===l.id&&payBehalf(p)})},soSum=function(l){return r2(soAll(l).reduce(function(t,p){return t+(+p.amount)},0))},ded=[];
  var byDate=function(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)};
  var inRange=function(l){if(mode==='owed')return am||loanLeft(l)+soSum(l)>0.004;if(mode==='all')return true;
    if(l.date>=from)return true;
    return S.lpay.some(function(p){return p.loan_id===l.id&&p.date>=from})||(S.lex||[]).some(function(x){return x.loan_id===l.id&&x.date>=from})};
  var rows=g.loans.filter(inRange).sort(byDate).map(function(l){
    var bp=badPay(l.id),pays=S.lpay.filter(function(p){return p.loan_id===l.id&&p!==bp}).sort(function(a,b){return a.date<b.date?-1:1}),
        ex=(S.lex||[]).filter(function(x){return x.loan_id===l.id}).sort(function(a,b){return a.date<b.date?-1:1}),
        olderPay=0,olderEx=0;
    var so=pays.filter(function(p){return payBehalf(p)&&(mode!=='date'||p.date>=from)}),soT=r2(so.reduce(function(t,p){return t+(+p.amount)},0));
    pays=pays.filter(function(p){return so.indexOf(p)<0});so.forEach(function(p){ded.push({date:p.date,note:payNote(p),amount:+p.amount,ded:true,extras:[],pays:[],olderPay:0,olderEx:0})});
    if(mode==='date'){
      olderPay=r2(pays.filter(function(p){return p.date<from}).reduce(function(t,p){return t+(+p.amount)},0));pays=pays.filter(function(p){return p.date>=from});
      olderEx=r2(ex.filter(function(x){return x.date<from}).reduce(function(t,x){return t+(+x.amount)},0));ex=ex.filter(function(x){return x.date>=from})}
    return {date:l.date,note:lnote(l),amount:+l.amount,extras:ex,pays:pays,olderPay:olderPay,olderEx:olderEx,closed:bp?+bp.amount:0,paid:r2(loanPaid(l.id)-soT-(bp?+bp.amount:0)),total:loanTotal(l),left:r2(loanLeft(l)+soT)}});
  ded.sort(function(a,b){return a.date<b.date?-1:(a.date>b.date?1:0)});var dsum=r2(ded.reduce(function(t,e){return t+e.amount},0));
  return {name:g.name,cur:g.cur||base(),am:am,dir:dir,mode:mode,from:from,rows:rows,ded:ded,recv:r2(rows.reduce(function(s,r){return s+r.total},0)),back:r2(rows.reduce(function(s,r){return s+r.paid},0)+dsum),left:r2(rows.reduce(function(s,r){return s+r.left},0)-dsum)}}
function stmtWrap(ctx,text,maxW){
  var out=[],para=String(text||'').split(/\n/);
  para.forEach(function(p){var words=p.split(/\s+/).filter(Boolean),line='';
    if(!words.length){out.push('');return}
    words.forEach(function(w){
      while(ctx.measureText(w).width>maxW){var cut=w.length;while(cut>1&&ctx.measureText(w.slice(0,cut)).width>maxW)cut--;if(line){out.push(line);line=''}out.push(w.slice(0,cut));w=w.slice(cut)}
      var t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});
    out.push(line)});
  return out}
function stmtPages(ds){ds=[].concat(ds);var d=ds[0],many=ds.length>1,last=ds[ds.length-1];
  /* v74: premium AEKSION statement design (navy + gold ribbons, mint total box, navy table, gold total bar, signature block) */
  var W=1240,H=1754,M=49,K=W/1054,SF='Newsreader,"Playfair Display",Georgia,"Times New Roman",serif',cur,T,pages=[],c,x,y;
  var NAVY='#0C2340',INK='#10243B',MUTE='#4A5C72',G1='#E9C45F',G2='#C79A35',LIM=H-250;
  var col={d:M+34,n:M+235,a:770,p:965,l:W-M-30};/* v152: more room between the money columns */
  var fm=function(n){return money(n,cur)},fp=function(n){return plain(n,2)},fd=function(d){return new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
  var use=function(e){d=e;cur=d.cur||base();T=d.am?{pre:'Statement of ',main:'Amana Held',tot:'Total Still Held',c1:'Received ('+cur+')',c2:'Returned',c3:'Still Held'}
   :d.dir==='borrowed'?{pre:'Statement of ',main:'Money Borrowed',tot:'Total You Still Owe',c1:'Borrowed ('+cur+')',c2:'Paid',c3:'Still Owed'}
   :d.tag?{pre:'Record of ',main:d.name,tot:'Total Spent',c1:'',c2:'Category',c3:'Amount ('+cur+')'}
   :{pre:'Statement of ',main:'Money Lent',tot:'Total Still Owed',c1:'Lent ('+cur+')',c2:'Paid',c3:'Still Owed'}};use(ds[0]);
  var txt=function(t,px,py,f,color,align){x.font=f;x.fillStyle=color||INK;x.textAlign=align||'left';x.fillText(t,px,py)};
  var rr=function(px,py,w,h,r){x.beginPath();x.moveTo(px+r,py);x.arcTo(px+w,py,px+w,py+h,r);x.arcTo(px+w,py+h,px,py+h,r);x.arcTo(px,py+h,px,py,r);x.arcTo(px,py,px+w,py,r);x.closePath()};
  var gold=function(x0,y0,x1,y1){var g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#F6E0A0');g.addColorStop(.5,G1);g.addColorStop(1,G2);return g};
  var spaced=function(t,cx,py,f,color,sp){x.font=f;x.fillStyle=color;x.textAlign='left';var w=0,i;for(i=0;i<t.length;i++)w+=x.measureText(t[i]).width+sp;w-=sp;var px=cx-w/2;for(i=0;i<t.length;i++){x.fillText(t[i],px,py);px+=x.measureText(t[i]).width+sp}};
  var art=function(){
    x.save();x.scale(K,K);
    x.fillStyle='#F2F3F6';x.beginPath();x.moveTo(0,1492);x.lineTo(0,1405);x.bezierCurveTo(160,1460,380,1450,600,1492);x.closePath();x.fill();
    var g=x.createLinearGradient(0,0,340,190);g.addColorStop(0,'#09203D');g.addColorStop(1,'#15396C');
    x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(350,0);x.bezierCurveTo(230,40,90,100,0,190);x.closePath();x.fill();
    x.lineCap='round';x.strokeStyle=gold(0,190,350,0);x.lineWidth=9;x.beginPath();x.moveTo(0,190);x.bezierCurveTo(90,100,230,40,350,0);x.stroke();
    x.lineWidth=2;x.globalAlpha=.8;x.beginPath();x.moveTo(0,208);x.bezierCurveTo(100,114,240,50,330,10);x.stroke();
    x.globalAlpha=.55;x.lineWidth=1.5;x.beginPath();x.moveTo(30,52);x.bezierCurveTo(70,32,110,18,150,10);x.stroke();x.globalAlpha=1;
    g=x.createLinearGradient(1054,1262,700,1492);g.addColorStop(0,'#15396C');g.addColorStop(1,'#09203D');
    x.fillStyle=g;x.beginPath();x.moveTo(1054,1262);x.bezierCurveTo(985,1335,860,1425,700,1492);x.lineTo(1054,1492);x.closePath();x.fill();
    x.strokeStyle=gold(1054,1262,700,1492);x.lineWidth=9;x.beginPath();x.moveTo(1054,1258);x.bezierCurveTo(985,1331,860,1421,700,1488);x.stroke();
    x.lineWidth=2;x.globalAlpha=.8;x.beginPath();x.moveTo(1054,1240);x.bezierCurveTo(980,1316,850,1408,690,1478);x.stroke();x.globalAlpha=1;
    x.restore()};
  var star=function(cx,cy,r){x.save();x.fillStyle=gold(cx-r,cy-r,cx+r,cy+r);x.beginPath();x.moveTo(cx,cy-r);x.quadraticCurveTo(cx,cy,cx+r,cy);x.quadraticCurveTo(cx,cy,cx,cy+r);x.quadraticCurveTo(cx,cy,cx-r,cy);x.quadraticCurveTo(cx,cy,cx,cy-r);x.fill();x.restore()};
  var icoPerson=function(cx,cy,s){x.fillStyle=INK;x.beginPath();x.arc(cx,cy-s*.2,s*.22,0,7);x.fill();x.beginPath();x.ellipse(cx,cy+s*.42,s*.44,s*.3,0,Math.PI,0);x.fill()};
  var coinStack=function(cx,cy,s,fill,stroke){x.lineWidth=Math.max(2,s*.06);x.strokeStyle=stroke;for(var i=0;i<3;i++){var yy=cy+s*.28-i*s*.27;x.fillStyle=fill;x.beginPath();x.ellipse(cx,yy,s*.44,s*.17,0,0,7);x.fill();x.stroke();x.beginPath();x.moveTo(cx-s*.44,yy);x.lineTo(cx-s*.44,yy+s*.1);x.moveTo(cx+s*.44,yy);x.lineTo(cx+s*.44,yy+s*.1);x.stroke()}};
  var coinsPair=function(cx,cy,s){x.save();x.lineWidth=Math.max(6,s*.06);x.lineCap='round';var cg=x.createLinearGradient(cx-s/2,cy-s/2,cx+s/2,cy+s/2);cg.addColorStop(0,'#D6A63F');cg.addColorStop(1,'#B88A2A');x.strokeStyle=cg;
    var st=function(px,top,n){var rx=s*.18,ry=s*.075,rh=s*.14;x.beginPath();x.ellipse(cx+px*s,cy+top*s,rx,ry,0,0,7);x.stroke();
      x.beginPath();x.moveTo(cx+px*s-rx,cy+top*s);x.lineTo(cx+px*s-rx,cy+top*s+n*rh);x.moveTo(cx+px*s+rx,cy+top*s);x.lineTo(cx+px*s+rx,cy+top*s+n*rh);x.stroke();
      for(var i=1;i<=n;i++){x.beginPath();x.ellipse(cx+px*s,cy+top*s+i*rh,rx,ry,0,0,Math.PI);x.stroke()}};
    st(-.2,-.02,3);st(.12,-.3,4);x.restore()};
  var icoCal=function(cx,cy,s,color){x.strokeStyle=color;x.lineWidth=2.6;x.lineCap='round';rr(cx-s*.42,cy-s*.34,s*.84,s*.78,6);x.stroke();x.beginPath();x.moveTo(cx-s*.42,cy-s*.1);x.lineTo(cx+s*.42,cy-s*.1);x.moveTo(cx-s*.2,cy-s*.5);x.lineTo(cx-s*.2,cy-s*.22);x.moveTo(cx+s*.2,cy-s*.5);x.lineTo(cx+s*.2,cy-s*.22);x.moveTo(cx-s*.18,cy+s*.3);x.lineTo(cx+s*.18,cy+s*.04);x.stroke()};
  var icoInfo=function(cx,cy,s){x.strokeStyle=INK;x.lineWidth=2.6;x.beginPath();x.arc(cx,cy,s*.42,0,7);x.stroke();x.fillStyle=INK;x.beginPath();x.arc(cx,cy-s*.18,2.6,0,7);x.fill();x.fillRect(cx-1.6,cy-s*.06,3.2,s*.3)};
  var footer=function(i,n){
    x.strokeStyle=gold(235,0,1000,0);x.lineWidth=2;x.beginPath();x.moveTo(235,H-124);x.lineTo(575,H-124);x.moveTo(665,H-124);x.lineTo(1000,H-124);x.stroke();star(620,H-124,20);
    txt('Page '+(i+1)+' of '+n,620,H-70,'italic 400 30px '+SF,MUTE,'center')};
  var fresh=function(){c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');x.fillStyle='#FDFDFE';x.fillRect(0,0,W,H);x.textBaseline='alphabetic';pages.push(c);art();y=250};
  var tableHead=function(){
    x.save();rr(M,y,W-2*M,64,16);x.clip();x.fillStyle=NAVY;x.fillRect(M,y,W-2*M,64);x.fillStyle=gold(M,0,W-M,0);x.fillRect(M,y+60,W-2*M,4);x.restore();
    var hf='700 29px '+SF;txt('Date',col.d,y+41,hf,'#fff');txt('Details',col.n,y+41,hf,'#fff');txt(T.c1,col.a,y+41,hf,'#fff','right');txt(T.c2,d.tag?col.p-32:col.p,y+41,hf,'#fff','right');txt(T.c3,col.l,y+41,hf,'#fff','right');y+=64};
  /* v201, a tag's record: the years on the left, the categories on the right */
  var tagBlock=function(){var n=Math.max(d.years.length,d.cats.length),w=(W-2*M-40)/2;if(y+70+n*42>H-190)fresh();var y0=y,part=function(l,t,px){txt(t,px+6,y0+30,'700 30px '+SF,NAVY);x.fillStyle=gold(px,0,px+w,0);x.fillRect(px,y0+44,w,2);l.forEach(function(r,i){var yy=y0+82+i*42,nm=r[0];x.font='400 27px '+SF;while(nm.length>3&&x.measureText(nm).width>w-210)nm=nm.slice(0,-2)+'…';txt(nm,px+6,yy,'400 27px '+SF,INK);txt(fp(r[1]),px+w-6,yy,'700 27px '+SF,INK,'right')})};
    part(d.years,'By year',M);part(d.cats,'By category',M+w+40);y=y0+82+n*42+14};
  fresh();
  /* title */
  var tp=64;x.font='400 '+tp+'px '+SF;var w1=x.measureText(T.pre).width;x.font='700 '+tp+'px '+SF;var w2=x.measureText(T.main).width;
  if(w1+w2>720){tp=Math.floor(tp*720/(w1+w2));x.font='400 '+tp+'px '+SF;w1=x.measureText(T.pre).width;x.font='700 '+tp+'px '+SF;w2=x.measureText(T.main).width}
  var tr=W-66,tl=tr-w1-w2;txt(T.pre,tl,122,'400 '+tp+'px '+SF,INK);txt(T.main,tl+w1,122,'700 '+tp+'px '+SF,INK);
  x.fillStyle=gold(0,76,0,156);x.fillRect(tl-30,76,4,80);
  var mid=(tl+tr)/2;spaced('FINANCIAL RECORD',mid,168,'600 24px '+SF,'#1B3556',9);
  x.strokeStyle=gold(0,0,W,0);x.lineWidth=2;x.beginPath();x.moveTo(tl-4,160);x.lineTo(mid-218,160);x.moveTo(mid+218,160);x.lineTo(tr,160);x.stroke();
  /* details */
  var by=(typeof profName==='function'?profName():'')||'';
  icoPerson(103,246,38);txt(d.tag?'Tag:':'For:',155,258,'400 31px '+SF,INK);x.font='400 31px '+SF;txt(d.name,155+x.measureText(d.tag?'Tag:':'For:').width+14,258,'700 35px '+SF,NAVY);
  coinStack(103,300,36,'#F1F4F8',INK);txt('From:',155,312,'400 31px '+SF,INK);x.font='400 31px '+SF;txt(by||'—',155+x.measureText('From:').width+14,312,'400 31px '+SF,INK);
  icoCal(103,352,36,INK);txt('Date:',155,364,'400 31px '+SF,INK);x.font='400 31px '+SF;txt(fd(today()),155+x.measureText('Date:').width+14,364,'400 31px '+SF,INK);
  icoInfo(103,404,36);txt(d.tag?'Showing: '+(d.mode==='date'?'from '+fd(d.from):'everything')+', '+d.n+(d.n===1?' item':' items'):d.mode==='all'?'Showing: everything, including what is fully paid':(d.mode==='date'?'Showing: from '+fd(d.from)+' (earlier payments are added up in one line)':'Showing: only what is still '+(d.am?'held':'owed')),155,416,'400 29px '+SF,INK);
  y=464;
  /* summary box */
  x.save();var BH=many?116+ds.length*64:180;rr(M,y,W-2*M,BH,26);x.clip();var sg=x.createLinearGradient(M,y,W-M,y+BH);sg.addColorStop(0,'#E9F4EE');sg.addColorStop(1,'#D9EAE3');x.fillStyle=sg;x.fillRect(M,y,W-2*M,BH);
  x.lineCap='round';x.strokeStyle='rgba(255,255,255,.65)';x.lineWidth=30;x.beginPath();x.moveTo(W-M-480,y+200);x.bezierCurveTo(W-M-300,y+150,W-M-140,y+130,W-M+20,y+40);x.stroke();
  x.strokeStyle='rgba(201,154,53,.45)';x.lineWidth=2;x.beginPath();x.moveTo(W-M-520,y+196);x.bezierCurveTo(W-M-320,y+140,W-M-150,y+120,W-M+10,y+30);x.stroke();x.restore();
  x.strokeStyle=gold(M,y,W-M,y+BH);x.lineWidth=2.5;rr(M+1,y+1,W-2*M-2,BH-2,26);x.stroke();
  coinsPair(132,y+BH/2,150);
  x.fillStyle=gold(0,y,0,y+BH);x.fillRect(226,y+34,3,BH-68);
  txt(T.tot,268,y+70,'700 36px '+SF,INK);
  ds.forEach(function(e,i){use(e);var yy=many?y+132+i*64:y+142;txt(fm(d.left),268,yy,'700 '+(many?52:68)+'px '+SF,NAVY);
    if(d.tag)txt(d.rows.length+(d.rows.length===1?' item':' items')+'  ·  '+d.span,W-M-40,many?yy-6:y+70,'400 26px '+SF,MUTE,'right');else if(d.am||d.mode!=='owed')txt((d.am?'Received ':(d.dir==='borrowed'?'Borrowed ':'Lent '))+fm(d.recv)+'  ·  '+(d.am?'Returned ':'Paid ')+fm(d.back),W-M-40,many?yy-6:y+70,'400 26px '+SF,MUTE,'right')});
  y+=BH+45;
  ds.forEach(function(e,pi){use(e);
  if(many){if(pi)y+=56;if(y+210>H-190)fresh();var nm=curName(cur);txt('In '+cur,M+4,y+34,'700 36px '+SF,NAVY);x.font='700 36px '+SF;var iw=x.measureText('In '+cur).width;if(nm&&nm!==cur)txt(nm,M+4+iw+16,y+34,'400 27px '+SF,MUTE);y+=54}
  if(d.tag)tagBlock();tableHead();
  /* v95: one list in date order, so a 'paid on my behalf' on 6 Dec sits before a loan on 7 Dec (same day: loans first) */
  var items=d.rows.map(function(r,i){return {r:r,k:0,i:i}}).concat((d.ded||[]).map(function(r,i){return {r:r,k:1,i:i}})).sort(function(a,b){return a.r.date<b.r.date?-1:a.r.date>b.r.date?1:(a.k-b.k)||(a.i-b.i)}).map(function(o){return o.r});
  items.forEach(function(r,ri){
    x.font='400 28px '+SF;var lines=stmtWrap(x,d.tag?r.note:r.note||(r.ded?'Paid on my behalf':(d.am?'Amana received':(d.dir==='borrowed'?'Money borrowed':'Money lent'))),d.tag?370:col.a-col.n-215),sub=[];
    if(r.olderEx>0)sub.push({t:'Extra charges before '+fd(d.from),v:'+'+fp(r.olderEx),c:'a'});
    r.extras.forEach(function(e){sub.push({t:'Extra charge'+(e.note?' ('+e.note+')':'')+' '+fd(e.date),v:'+'+fp(+e.amount),c:'a'})});
    if(r.olderPay>0)sub.push({t:(d.am?'Returned':'Paid back')+' before '+fd(d.from),v:fp(r.olderPay),c:'p'});
    r.pays.forEach(function(p){sub.push({t:(d.am?'Returned ':'Paid back ')+fd(p.date)+(payNote(p)?' · '+payNote(p).replace(/^Paid on my behalf:?\s*/,'on my behalf: ').replace(/: $/,'').slice(0,30):''),v:fp(+p.amount),c:'p'})});
    if(r.closed>0)sub.push({t:'Closed, not paid back',v:fp(r.closed),c:'l'});
    var rh=Math.max(66,Math.max(1,lines.length)*38+24+sub.length*32);
    var tail=(ri===items.length-1)?44+92+((d===last&&ds[0].sig&&SIGIMG)?40+52+Math.round(300*SIGIMG.naturalHeight/SIGIMG.naturalWidth)+78:0):0;
    if(y+rh>H-190||y+rh+tail>H-170){fresh();tableHead()}
    x.fillStyle=ri%2?'#F3F6FA':'#FFFFFF';x.fillRect(M,y,W-2*M,rh);
    txt(fd(r.date),col.d,y+43,'400 28px '+SF);
    lines.forEach(function(ln,i){txt(ln,col.n,y+43+i*38,'400 28px '+SF,r.note?INK:MUTE)});
    if(d.tag){x.font='400 26px '+SF;var ct=r.cat;while(ct.length>3&&x.measureText(ct).width>250)ct=ct.slice(0,-2)+'…';txt(ct,col.p-32,y+43,'400 26px '+SF,MUTE,'right');txt((r.amount<0?'−':'')+fp(Math.abs(r.amount)),col.l,y+43,'700 29px '+SF,NAVY,'right')}else if(r.ded){txt('−'+fp(r.amount),col.l,y+43,'700 29px '+SF,'#8A5A12','right')}else{
    txt(fp(r.amount),col.a,y+43,'400 28px '+SF,INK,'right');
    txt(r.paid>0?fp(r.paid):'–',col.p,y+43,'400 28px '+SF,INK,'right');
    txt(fp(r.left),col.l,y+43,'700 29px '+SF,NAVY,'right')}
    var sy=y+43+(Math.max(1,lines.length)-1)*38+8;
    sub.forEach(function(sx){txt(sx.t,col.n,sy+24,'400 23px '+SF,'#6B7C92');txt(sx.v,sx.c==='a'?col.a:sx.c==='p'?col.p:col.l,sy+24,'400 23px '+SF,'#6B7C92','right');sy+=32});
    y+=rh});
  x.fillStyle='#DCE4EC';x.fillRect(M,y,W-2*M,2);y+=44;
  /* total bar */
  if(y+96>LIM){fresh()}
  x.save();rr(M,y,W-2*M,92,18);x.clip();x.fillStyle=gold(M+700,y,W-M,y+92);x.fillRect(M,y,W-2*M,92);
  var ng=x.createLinearGradient(M,y,M+720,y);ng.addColorStop(0,'#0A2140');ng.addColorStop(1,'#12335C');x.fillStyle=ng;x.beginPath();x.moveTo(M,y);x.lineTo(M+728,y);x.lineTo(M+640,y+92);x.lineTo(M,y+92);x.closePath();x.fill();
  x.strokeStyle='rgba(255,236,170,.9)';x.lineWidth=3;x.beginPath();x.moveTo(M+736,y);x.lineTo(M+648,y+92);x.stroke();x.restore();
  txt(T.tot,M+42,y+60,'700 40px '+SF,'#fff');txt(fm(d.left),W-M-34,y+62,'700 52px '+SF,NAVY,'right');y+=92});
  /* signature */
  if(ds[0].sig&&SIGIMG){var sw=300,sh=Math.round(sw*SIGIMG.naturalHeight/SIGIMG.naturalWidth);y+=40;
    if(y+52+sh+78>H-170){fresh();y=300}
    x.fillStyle=gold(0,y,0,y+44);x.fillRect(M+20,y,4,44);txt('Signed',M+50,y+34,'400 32px '+SF,INK);
    x.drawImage(SIGIMG,M+40,y+52,sw,sh);y+=52+sh+8;
    x.strokeStyle='#9FB0C6';x.lineWidth=2;x.beginPath();x.moveTo(M+44,y);x.lineTo(M+360,y);x.stroke();
    icoCal(M+62,y+34,30,'#C79A35');txt(fd(today()),M+92,y+43,'italic 400 27px '+SF,INK)}
  pages.forEach(function(p,i){x=p.getContext('2d');footer(i,pages.length)});
  return pages}
function stmtPdf(pages){
  var enc=new TextEncoder(),parts=[],len=0,offs=[];
  var push=function(a){var u=typeof a==='string'?enc.encode(a):a;parts.push(u);len+=u.length};
  var n=pages.length,imgs=pages.map(function(c){var b=atob(c.toDataURL('image/jpeg',0.9).split(',')[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u});
  var obj=function(id,body){offs[id]=len;push(id+' 0 obj\n'+body+'\nendobj\n')};
  push('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  var kids=[];for(var i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
  obj(2,'<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+n+' >>');
  for(var k=0;k<n;k++){var pid=3+k*3,cid=pid+1,iid=pid+2,cs='q 595 0 0 842 0 0 cm /Im0 Do Q';
    obj(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+iid+' 0 R >> >> /Contents '+cid+' 0 R >>');
    obj(cid,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
    offs[iid]=len;push(iid+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+pages[k].width+' /Height '+pages[k].height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+imgs[k].length+' >>\nstream\n');push(imgs[k]);push('\nendstream\nendobj\n')}
  var xr=len,total=3+n*3;
  push('xref\n0 '+total+'\n0000000000 65535 f \n');
  for(var j=1;j<total;j++)push(String(offs[j]).padStart(10,'0')+' 00000 n \n');
  push('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
  var out=new Uint8Array(len),pos=0;parts.forEach(function(u){out.set(u,pos);pos+=u.length});
  return new Blob([out],{type:'application/pdf'})}
function openStmtOpt(key,dir){var g=personOf(dir,key);if(!g)return;key=g.key;
  var st=S.form&&S.form.stm&&S.form.stm.key===key&&S.form.stm.dir===dir?S.form.stm:{key:key,dir:dir,mode:'owed',from:'',cur:''};S.form={stm:st};
  var am=dir==='amana',nm=am?'held':'owed',b=function(m,t){return '<button data-act="stm-mode" data-v="'+m+'" aria-pressed="'+(st.mode===m)+'">'+t+'</button>'};
  showSheet('<h2>Statement for '+esc(g.name)+'</h2><p class="sm muted">Choose what the PDF should show.</p><div class="seg" role="group" aria-label="What to show">'+b('owed','Still '+nm)+b('all','Everything')+b('date','From a date')+'</div>'+
   (g.parts.length>1?'<div class="field" role="group" aria-label="Currency"><label>Currency</label><div class="chiprow">'+[''].concat(g.parts.map(function(p){return p.cur})).map(function(c){return '<button type="button" class="chip" data-act="stm-cur" data-v="'+esc(c)+'" aria-pressed="'+(st.cur===c)+'">'+(c?esc(c):'All')+'</button>'}).join('')+'</div></div>':'')+
   '<p class="sm muted" id="stm-help">'+STM_HELP[st.mode].replace(/%/g,am?'held':'owed')+'</p>'+
   '<div class="field" id="stm-from-wrap"'+(st.mode==='date'?'':' hidden')+'><label for="sm-from">Start date</label><input type="date" id="sm-from" value="'+esc(st.from||'')+'" max="'+today()+'"></div><label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="sm-sig"'+(sigOn()?' checked':'')+'> <span>Add my signature at the bottom</span></label><div class="err" id="stm-err" role="alert"></div>'+
   '<div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="stm-make">Make PDF</button></div>')}
var STM_HELP={owed:'Only entries with something still % (the usual statement).',all:'Every entry, including ones already paid off, with all payments.',date:'Entries and payments from this date on. Anything paid before it is added up in one line, so the totals still match.'};
/* the parts to print: every currency (cur empty) or one; "still owed" leaves out a currency that is fully paid */
function stmtParts(key,dir,mode,from,cur){var g=personOf(dir,key);if(!g)return [];var ps=g.parts.filter(function(p){return !cur||p.cur===cur});if(ps.length>1&&mode==='owed'&&g.open)ps=ps.filter(function(p){return p.open>0});
  return ps.map(function(p){var d=stmtData(p.key,dir,mode,from);d.name=g.name;return d}).filter(function(d){return d.rows.length})}
async function stmtMake(key,dir,mode,from,cur){
  var ds=stmtParts(key,dir,mode,from,cur),d=ds[0];if(!d){toast(mode&&mode!=='owed'?'Nothing in that range':'Nothing is owed, so there is nothing to send');return}
  d.sig=sigOn();if(d.sig)await sigLoad();try{await Promise.race([Promise.all([document.fonts.load('400 30px Newsreader'),document.fonts.load('700 30px Newsreader')]),new Promise(function(r){setTimeout(r,2500)})])}catch(e){}
  var blob;try{blob=stmtPdf(stmtPages(ds))}catch(e){toast('Could not make the PDF');return}
  await pdfShare(blob,'Statement - '+d.name.replace(/[\\/:*?"<>|]+/g,' ').trim()+(cur?' - '+cur:'')+' - '+today()+'.pdf','Statement saved')}
async function pdfShare(blob,fn,say){
  try{var f=new File([blob],fn,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==='AbortError')return}
  var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},3000);toast(say)}
Object.assign(BACT,{'person-stmt':function(t){openStmtOpt(t.dataset.key,t.dataset.dir)},
 'stm-mode':function(t){var st=S.form&&S.form.stm;if(!st)return;var f=$('#sm-from');if(f)st.from=f.value;st.mode=t.dataset.v;openStmtOpt(st.key,st.dir)},
 'stm-cur':function(t){var st=S.form&&S.form.stm;if(!st)return;var f=$('#sm-from');if(f)st.from=f.value;st.cur=t.dataset.v;openStmtOpt(st.key,st.dir)},
 'stm-make':function(){var st=S.form&&S.form.stm;if(!st)return;var f=$('#sm-from');if(f)st.from=f.value;
   if(st.mode==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(st.from||'')){$('#stm-err').textContent='Pick the start date.';return}
   var sg=$('#sm-sig');if(sg)lsSet('fcc_sig',sg.checked?'1':'0');
   closeSheet();stmtMake(st.key,st.dir,st.mode,st.from,st.cur)}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='l-amana'&&S.form&&S.form.ldir==='borrowed')lHelp()});
