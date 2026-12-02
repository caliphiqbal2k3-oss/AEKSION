/* v57: PDF statement for money lent to one person. Lists only the loans that still have something owed, with notes and payments. */
function stmtData(key,dir,mode,from){dir=dir||'lent';mode=mode||'owed';var am=dir==='amana';
  var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return null;
  var byDate=function(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)};
  var inRange=function(l){if(mode==='owed')return am||loanLeft(l)>0;if(mode==='all')return true;
    if(l.date>=from)return true;
    return S.lpay.some(function(p){return p.loan_id===l.id&&p.date>=from})||(S.lex||[]).some(function(x){return x.loan_id===l.id&&x.date>=from})};
  var rows=g.loans.filter(inRange).sort(byDate).map(function(l){
    var pays=S.lpay.filter(function(p){return p.loan_id===l.id}).sort(function(a,b){return a.date<b.date?-1:1}),
        ex=(S.lex||[]).filter(function(x){return x.loan_id===l.id}).sort(function(a,b){return a.date<b.date?-1:1}),
        olderPay=0,olderEx=0;
    if(mode==='date'){
      olderPay=r2(pays.filter(function(p){return p.date<from}).reduce(function(t,p){return t+(+p.amount)},0));pays=pays.filter(function(p){return p.date>=from});
      olderEx=r2(ex.filter(function(x){return x.date<from}).reduce(function(t,x){return t+(+x.amount)},0));ex=ex.filter(function(x){return x.date>=from})}
    return {date:l.date,note:lnote(l),amount:+l.amount,extras:ex,pays:pays,olderPay:olderPay,olderEx:olderEx,paid:loanPaid(l.id),total:loanTotal(l),left:loanLeft(l)}});
  return {name:g.name,am:am,dir:dir,mode:mode,from:from,rows:rows,recv:r2(rows.reduce(function(s,r){return s+r.total},0)),back:r2(rows.reduce(function(s,r){return s+r.paid},0)),left:r2(rows.reduce(function(s,r){return s+r.left},0))}}
function stmtWrap(ctx,text,maxW){
  var out=[],para=String(text||'').split(/\n/);
  para.forEach(function(p){var words=p.split(/\s+/).filter(Boolean),line='';
    if(!words.length){out.push('');return}
    words.forEach(function(w){
      while(ctx.measureText(w).width>maxW){var cut=w.length;while(cut>1&&ctx.measureText(w.slice(0,cut)).width>maxW)cut--;if(line){out.push(line);line=''}out.push(w.slice(0,cut));w=w.slice(cut)}
      var t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t});
    out.push(line)});
  return out}
function stmtPages(d){
  var W=1240,H=1754,M=84,F='-apple-system,"Segoe UI",Roboto,Inter,Arial,sans-serif',cur=base(),pages=[],c,x,y;
  var col={d:M,n:M+210,a:800,p:970,l:W-M};
  var fm=function(n){return money(n,cur)},fp=function(n){return plain(n,2)},fd=function(d){return new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
  var fresh=function(){c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.textBaseline='alphabetic';pages.push(c);y=M};
  var txt=function(t,px,py,f,color,align){x.font=f;x.fillStyle=color||'#10243B';x.textAlign=align||'left';x.fillText(t,px,py)};
  var head=function(first){
    if(first){
      txt(d.am?'Statement of amana held':(d.dir==='borrowed'?'Statement of money borrowed':'Statement of money lent'),M,y+34,'700 44px '+F,'#10243B');y+=62;
      var by=(typeof profName==='function'?profName():'')||'';
      txt('For: '+d.name,M,y+30,'600 30px '+F);y+=42;
      if(by){txt('From: '+by,M,y+28,'400 28px '+F,'#4A5C72');y+=40}
      txt('Date: '+fd(today()),M,y+28,'400 28px '+F,'#4A5C72');y+=40;
      txt(d.mode==='all'?'Showing: everything, including what is fully paid':(d.mode==='date'?'Showing: from '+fd(d.from)+' (earlier payments are added up in one line)':'Showing: only what is still '+(d.am?'held':'owed')),M,y+28,'400 26px '+F,'#4A5C72');y+=56;
      x.fillStyle='#EEF6F1';x.fillRect(M,y,W-2*M,110);
      txt(d.am?'Total still held for you':(d.dir==='borrowed'?'Total you still owe':'Total still owed'),M+28,y+44,'500 26px '+F,'#4A5C72');
      txt(fm(d.left),M+28,y+92,'700 48px '+F,'#10243B');if(d.am||d.mode!=='owed')txt((d.am?'Received ':(d.dir==='borrowed'?'Borrowed ':'Lent '))+fm(d.recv)+'  ·  '+(d.am?'Returned ':'Paid ')+fm(d.back),W-M-28,y+92,'500 26px '+F,'#4A5C72','right');y+=146}
    x.fillStyle='#10243B';x.fillRect(M,y,W-2*M,50);
    txt('Date',col.d+14,y+34,'600 24px '+F,'#fff');txt('Details',col.n,y+34,'600 24px '+F,'#fff');
    txt((d.am?'Received (':(d.dir==='borrowed'?'Borrowed (':'Lent ('))+cur+')',col.a,y+34,'600 24px '+F,'#fff','right');txt(d.am?'Returned':'Paid',col.p,y+34,'600 24px '+F,'#fff','right');txt(d.am?'Still held':'Still owed',col.l-14,y+34,'600 24px '+F,'#fff','right');y+=50};
  fresh();head(true);
  d.rows.forEach(function(r){
    x.font='400 26px '+F;var lines=stmtWrap(x,r.note||'(no note)',col.a-col.n-120),sub=[];
    if(r.olderEx>0)sub.push({t:'Extra charges before '+fd(d.from),v:'+'+fp(r.olderEx)});
    r.extras.forEach(function(e){sub.push({t:'Extra charge'+(e.note?' ('+e.note+')':'')+' '+fd(e.date),v:'+'+fp(+e.amount)})});
    if(r.olderPay>0)sub.push({t:(d.am?'Returned':'Paid back')+' before '+fd(d.from),v:'−'+fp(r.olderPay)});
    r.pays.forEach(function(p){sub.push({t:(d.am?'Returned ':'Paid back ')+fd(p.date),v:'−'+fp(+p.amount)})});
    var need=Math.max(1,lines.length)*36+sub.length*32+28;
    if(y+need>H-M-60){fresh();head(false)}
    var top=y;
    txt(fd(r.date),col.d+14,y+36,'500 24px '+F);
    x.font='400 26px '+F;lines.forEach(function(ln,i){txt(ln,col.n,y+36+i*36,'400 26px '+F,r.note?'#10243B':'#8A98AA')});
    txt(fp(r.amount),col.a,y+36,'400 26px '+F,'#10243B','right');
    txt(r.paid>0?fp(r.paid):'-',col.p,y+36,'400 26px '+F,'#10243B','right');
    txt(fp(r.left),col.l-14,y+36,'700 26px '+F,'#10243B','right');
    y+=Math.max(1,lines.length)*36+4;
    sub.forEach(function(s){txt(s.t,col.n,y+28,'400 22px '+F,'#6B7C92');txt(s.v,col.l-14,y+28,'400 22px '+F,'#6B7C92','right');y+=32});
    y+=16;x.fillStyle='#DCE4EC';x.fillRect(M,y,W-2*M,2);y+=10});
  if(y+90>H-M-30){fresh()}
  y+=14;txt(d.am?'Total still held':(d.dir==='borrowed'?'Total you still owe':'Total still owed'),col.n,y+38,'600 28px '+F,'#10243B','left');txt(fm(d.left),col.l-14,y+38,'700 32px '+F,'#10243B','right');
  if(d.sig&&SIGIMG){var sw=210,sh=Math.round(sw*SIGIMG.naturalHeight/SIGIMG.naturalWidth);y+=70;
    if(y+sh+90>H-M-40){fresh()}
    txt('Signed',M,y+24,'500 24px '+F,'#6B7C92');x.drawImage(SIGIMG,M,y+36,sw,sh);y+=36+sh+26;txt(fd(today()),M,y+10,'400 22px '+F,'#8A98AA')}
  pages.forEach(function(p,i){var cx=p.getContext('2d');cx.font='400 22px '+F;cx.fillStyle='#8A98AA';cx.textAlign='center';cx.fillText('Page '+(i+1)+' of '+pages.length,W/2,H-40)});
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
function openStmtOpt(key,dir){var g=personGroups(dir).find(function(x){return x.key===key});if(!g)return;
  var st=S.form&&S.form.stm&&S.form.stm.key===key&&S.form.stm.dir===dir?S.form.stm:{key:key,dir:dir,mode:'owed',from:''};S.form={stm:st};
  var am=dir==='amana',nm=am?'held':'owed',b=function(m,t){return '<button data-act="stm-mode" data-v="'+m+'" aria-pressed="'+(st.mode===m)+'">'+t+'</button>'};
  showSheet('<h2>Statement for '+esc(g.name)+'</h2><p class="sm muted">Choose what the PDF should show.</p><div class="seg" role="group" aria-label="What to show">'+b('owed','Still '+nm)+b('all','Everything')+b('date','From a date')+'</div>'+
   '<p class="sm muted" id="stm-help">'+STM_HELP[st.mode].replace(/%/g,am?'held':'owed')+'</p>'+
   '<div class="field" id="stm-from-wrap"'+(st.mode==='date'?'':' hidden')+'><label for="sm-from">Start date</label><input type="date" id="sm-from" value="'+esc(st.from||'')+'" max="'+today()+'"></div><label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="sm-sig"'+(sigOn()?' checked':'')+'> <span>Add my signature at the bottom</span></label><div class="err" id="stm-err" role="alert"></div>'+
   '<div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="stm-make">Make PDF</button></div>')}
var STM_HELP={owed:'Only entries with something still % (the usual statement).',all:'Every entry, including ones already paid off, with all payments.',date:'Entries and payments from this date on. Anything paid before it is added up in one line, so the totals still match.'};
async function stmtMake(key,dir,mode,from){
  var d=stmtData(key,dir,mode,from);if(!d||!d.rows.length){toast(mode&&mode!=='owed'?'Nothing in that range':'Nothing is owed, so there is nothing to send');return}
  d.sig=sigOn();if(d.sig)await sigLoad();
  var blob;try{blob=stmtPdf(stmtPages(d))}catch(e){toast('Could not make the PDF');return}
  var fn='Statement - '+d.name.replace(/[\\/:*?"<>|]+/g,' ').trim()+' - '+today()+'.pdf';
  try{var f=new File([blob],fn,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Statement for '+d.name});return}}catch(e){if(e&&e.name==='AbortError')return}
  var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},3000);toast('Statement saved')}
Object.assign(BACT,{'person-stmt':function(t){openStmtOpt(t.dataset.key,t.dataset.dir)},
 'stm-mode':function(t){var st=S.form&&S.form.stm;if(!st)return;var f=$('#sm-from');if(f)st.from=f.value;st.mode=t.dataset.v;openStmtOpt(st.key,st.dir)},
 'stm-make':function(){var st=S.form&&S.form.stm;if(!st)return;var f=$('#sm-from');if(f)st.from=f.value;
   if(st.mode==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(st.from||'')){$('#stm-err').textContent='Pick the start date.';return}
   var sg=$('#sm-sig');if(sg)lsSet('fcc_sig',sg.checked?'1':'0');
   closeSheet();stmtMake(st.key,st.dir,st.mode,st.from)}});
document.addEventListener('change',function(e){if(e.target&&e.target.id==='l-amana'&&S.form&&S.form.ldir==='borrowed')lHelp()});
