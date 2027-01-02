/* v201: a tag as a PDF, to show someone what was bought (for example everything for the house). Same paper as the loan statement: stmtPages draws it when a part has tag:true.
   It is made for other people to read: no account names, and never a word about loans. */
function tagRecord(k,from){var g=tagGet(k);if(!g)return [];
  var its=g.items.filter(function(t){return tagIsSpend(t)&&(!from||t.date>=from)}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:((a.created_at||'')<(b.created_at||'')?-1:1)});
  return tagCurs(its).sort(function(a,b){return a===base()?-1:b===base()?1:curSort(a,b)}).map(function(c){var ys={},cs={},rows=its.filter(function(t){return tagVal(t,c)!==null}).map(function(t){
      var v=r2(tagVal(t,c)*(t.kind==='income'?-1:1)),tp=top(t.category_id),cn=tp?tp.name:'No category',ds=String(t.description||'').trim(),y=t.date.slice(0,4);ys[y]=r2((ys[y]||0)+v);cs[cn]=r2((cs[cn]||0)+v);
      if(!ds||/^(Lent to|Paid by) /.test(ds))ds=catLabel(t.category_id);return {date:t.date,note:ds+(t.kind==='income'?' (refund)':'')+(inBase(t)?' ('+accCur(t.account_id)+' '+plain(+t.amount,2)+')':''),cat:cn,amount:v,extras:[],pays:[],olderPay:0,olderEx:0}});
    var cl=Object.keys(cs).map(function(n){return [n,cs[n]]}).sort(function(a,b){return b[1]-a[1]});if(cl.length>12){var rest=r2(cl.slice(11).reduce(function(s,r){return s+r[1]},0));cl=cl.slice(0,11).concat([['Everything else',rest]])}
    return {tag:true,name:g.name,cur:c,mode:from?'date':'all',from:from,n:its.length,rows:rows,ded:[],years:Object.keys(ys).sort().map(function(y){return [y,ys[y]]}),cats:cl,span:tkDates(rows[0].date,rows[rows.length-1].date),left:r2(rows.reduce(function(s,r){return s+r.amount},0))}})}
function openTagPdf(k){var g=tagGet(k);if(!g)return;var st=S.form&&S.form.tgp&&S.form.tgp.k===k?S.form.tgp:{k:k,mode:'all',from:''};S.form={tgp:st};var b=function(m,t){return '<button data-act="tag-pdf-mode" data-v="'+m+'" aria-pressed="'+(st.mode===m)+'">'+t+'</button>'};
  showSheet('<h2>Share '+esc(g.name)+'</h2><p class="sm muted">A PDF with every item, its date and amount, and the totals. It does not show your accounts, and an unpaid loan looks like any other item.</p><div class="seg" role="group" aria-label="What to show">'+b('all','Everything')+b('date','From a date')+'</div>'+
   (st.mode==='date'?'<div class="field"><label for="tp-from">Start date</label><input type="date" id="tp-from" value="'+esc(st.from)+'" max="'+today()+'"></div>':'')+
   '<label style="display:flex;gap:10px;align-items:center;margin:10px 0"><input type="checkbox" id="sm-sig"'+(sigOn()?' checked':'')+'> <span>Add my signature at the bottom</span></label><div class="err" id="tp-err" role="alert"></div>'+
   '<div class="actions"><button class="btn" data-act="tag-open" data-k="'+esc(k)+'">Back</button><button class="btn primary" data-act="tag-pdf-make">Make PDF</button></div>')}
function tagPdfRead(){var st=S.form&&S.form.tgp,f=$('#tp-from');if(st&&f)st.from=f.value;return st}
async function tagPdfMake(btn){var st=tagPdfRead(),er=$('#tp-err');if(!st)return;if(st.mode==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(st.from||'')){er.textContent='Pick the start date.';return}
  var ds=tagRecord(st.k,st.mode==='date'?st.from:''),sg=$('#sm-sig');if(!ds.length){er.textContent='Nothing was spent in that time.';return}if(sg)lsSet('fcc_sig',sg.checked?'1':'0');ds[0].sig=sigOn();btn.disabled=true;
  if(ds[0].sig)await sigLoad();try{await Promise.race([Promise.all([document.fonts.load('400 30px Newsreader'),document.fonts.load('700 30px Newsreader')]),new Promise(function(r){setTimeout(r,2500)})])}catch(e){}
  var blob;try{blob=stmtPdf(stmtPages(ds))}catch(e){btn.disabled=false;er.textContent='Could not make the PDF. If it is very long, choose From a date.';return}
  if(S.form&&S.form.tgp===st)openTag(st.k);await pdfShare(blob,ds[0].name.replace(/[\\/:*?"<>|]+/g,' ').trim()+' - '+today()+'.pdf','PDF saved')}
Object.assign(ACT,{'tag-pdf':function(t){openTagPdf(t.dataset.k)},'tag-pdf-mode':function(t){var st=tagPdfRead();if(st){st.mode=t.dataset.v;openTagPdf(st.k)}},'tag-pdf-make':function(t){tagPdfMake(t)}});
