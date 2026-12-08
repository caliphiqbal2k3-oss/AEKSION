// usage: node cov.js <look navy|white> <width> <out.json>
const {chromium}=require('playwright');const fs=require('fs');const dir='/home/claude/aeksion/tests/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
const look=process.argv[2]||'navy',W=+(process.argv[3]||393),OUT=process.argv[4]||'/tmp/cssclean/cov.json';
(async()=>{const b=await chromium.launch();
const mobile=W<700;const ctx=await b.newContext({viewport:{width:W,height:mobile?852:900},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,colorScheme:'dark'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.clock.install({time:new Date('2026-12-07T19:30:00')});
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={dirham:true};window.__capOn=true;window.__v99On=true;'+"try{localStorage.setItem('aek-look','"+look+"')}catch(e){}"});await p.addInitScript({content:mock});
const cdp=await ctx.newCDPSession(p);const sheets={};cdp.on('CSS.styleSheetAdded',e=>{sheets[e.header.styleSheetId]=e.header});
await cdp.send('DOM.enable');await cdp.send('CSS.enable');
const used={};// key file|line|col -> {m:0,w:0,bad:0}
async function sheetFile(id){const h=sheets[id];if(!h)return null;if(h.__f!==undefined)return h.__f;
  let f=null;try{if(h.ownerNode){const r=await cdp.send('DOM.resolveNode',{backendNodeId:h.ownerNode});const a=await cdp.send('Runtime.callFunctionOn',{objectId:r.object.objectId,functionDeclaration:'function(){return this.getAttribute("data-f")}',returnByValue:true});f=a.result.value}}catch(e){}h.__f=f;return f}
const SH=new Set();
function longhands(pr){return pr.longhandProperties&&pr.longhandProperties.length?pr.longhandProperties.map(x=>x.name):[pr.name]}
async function processMatches(list,files){// list ascending priority
  const win={};// longhand -> {key,imp}
  for(const m of list){const r=m.rule;if(r.origin!=='regular'||!r.style||!r.style.range)continue;const f=files[r.styleSheetId];if(!f)continue;
    const key=f+'|'+r.style.range.startLine+'|'+r.style.range.startColumn;const u=used[key]||(used[key]={m:0,w:0,bad:0,sel:r.selectorList.text});u.m++;
    for(const pr of r.style.cssProperties){if(!pr.range)continue;if(pr.parsedOk===false){u.bad=1;continue}if(pr.disabled)continue;
      const imp=!!pr.important;for(const ln of longhands(pr)){const cur=win[ln];if(!cur||imp||!cur.imp)win[ln]={key,imp}}}}
  return win}
async function collect(tag){
  const doc=await cdp.send('DOM.getDocument',{depth:-1,pierce:false});const ids=[];
  (function walk(n){if(n.nodeType===1)ids.push(n.nodeId);(n.children||[]).forEach(walk);})(doc.root);
  const files={};for(const id of Object.keys(sheets))files[id]=await sheetFile(id);
  for(const id of ids){let r;try{r=await cdp.send('CSS.getMatchedStylesForNode',{nodeId:id})}catch(e){continue}
    const sets=[r.matchedCSSRules||[]];(r.pseudoElements||[]).forEach(pe=>sets.push(pe.matches||[]));
    for(const s of sets){const win=await processMatches(s,files);
      // inline style beats non-important
      const inl=r.inlineStyle&&r.inlineStyle.cssProperties||[];inl.forEach(pr=>{if(!pr.range)return;for(const ln of longhands(pr)){const c=win[ln];if(c&&!c.imp)delete win[ln]}});
      Object.values(win).forEach(w=>{used[w.key].w++})}}
  SH.add(tag)}
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
await p.goto('file://'+dir+'../index_cov.html');await p.waitForSelector('#em');await collect('login');
await p.click('#fpw').catch(()=>{});await p.waitForTimeout(200);await collect('forgot');await p.click('#fp-back').catch(()=>{});
await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');await collect('onboard');await p.fill('#o-name','Khalifa');await p.fill('#o-open','2650');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');
const pl=await p.$('[data-act=pin-later]');if(pl){await collect('pinlater');await pl.click()}
await p.evaluate(()=>{const d=window.__db,a=d.accounts[0].id,cat=n=>(d.categories.find(c=>c.name===n)||d.categories.find(c=>c.kind==='expense'&&!c.parent_id)).id;let i=0;
 const tx=(date,kind,amt,desc,c,x)=>d.transactions.push(Object.assign({id:'t'+(++i),user_id:'user-1',kind,account_id:a,amount:amt,amount_base:amt,rate:1,date,description:desc,category_id:c?cat(c):null,is_refund:false,is_adjustment:false,deleted_at:null,created_at:date+'T1'+(i%9)+':00:00Z'},x||{}));
 tx('2026-11-30','income',1500,'University stipend','Salary');
 [['2026-12-01',100,'Laser session','Health'],['2026-12-01',24,'Taxi','Transport'],['2026-12-02',2,'Tea','Food'],['2026-12-03',6,'Cafe','Food'],['2026-12-05',18.75,'Lunch','Food'],['2026-12-07',12,'Careem','Transport'],['2026-12-20',50,'Future thing','Food']].forEach(x=>tx(x[0],'expense',x[1],x[2],x[3]));
 tx('2026-12-04',4,'Old','Food');tx('2026-12-03','expense',30,'Deleted one','Food',{deleted_at:'2026-12-04T00:00:00Z'});
 for(let m=6;m<=11;m++){const mm=String(m).padStart(2,'0');tx('2026-'+mm+'-03','expense',300+m*40,'Groceries','Food');tx('2026-'+mm+'-12','expense',120+m*9,'Metro','Transport');tx('2026-'+mm+'-01','income',1500,'Stipend','Salary')}
 d.settings[0].allowance={'2026-12':900};
 d.funds.push({id:'f1',user_id:'user-1',name:'Saving fund',kind:'normal',target_amount:3000,target_date:'2027-06-01',archived:false,sort:0,created_at:'2026-11-01T00:00:00Z'},{id:'f2',user_id:'user-1',name:'Emergency',kind:'emergency',target_amount:0,target_date:null,archived:false,sort:1,created_at:'2026-11-01T00:00:00Z'});d.fund_moves.push({id:'m1',user_id:'user-1',fund_id:'f1',kind:'in',amount:600,date:'2026-12-01',note:null,created_at:'2026-12-01T10:00:00Z'},{id:'m2',user_id:'user-1',fund_id:'f2',kind:'in',amount:400,date:'2026-12-01',note:null,created_at:'2026-12-01T10:00:00Z'});
 d.categories.filter(c=>c.name==='Food'||c.name==='Transport').forEach(c=>c.essential=true);
 const iv=(id,name,type,q,bp,cp,pf)=>d.investments.push({id,user_id:'user-1',name,type,quantity:q,buy_price:bp,fees:0,buy_date:'2025-06-01',current_price:cp,status:'open',platform:pf,price_updated_at:new Date().toISOString(),created_at:'2025-06-01T00:00:00Z'});
 iv('i1','MBF','mutual_fund',433.15,0.3364,0.3691,'Meezan Bank');iv('i3','Apple','stock',1.04,913.46,1266.65,'Sarwa');iv('i4','Old gold','gold',2,100,90,'Shop');
 d.loans.push({id:'l1',user_id:'user-1',direction:'lent',person:'Awais Ahmad',amount:1200,date:'2026-11-30',due_date:'2026-12-01',note:null,created_at:'2026-11-30T00:00:00Z'},{id:'l9',user_id:'user-1',direction:'lent',person:'Awais Ahmad',amount:26,date:'2026-12-01',note:'Taxi',created_at:'2026-12-01T00:00:00Z'},{id:'l8',user_id:'user-1',direction:'amana',person:'Hamza',amount:500,date:'2026-11-20',note:'',created_at:'2026-11-20T00:00:00Z'},{id:'l7',user_id:'user-1',direction:'borrowed',person:'Salman',amount:100,date:'2026-11-25',note:'',created_at:'2026-11-25T00:00:00Z'});
 d.loan_payments.push({id:'lp1',user_id:'user-1',loan_id:'l1',amount:20,date:'2026-12-05',transaction_id:null,created_at:'2026-12-05T00:00:00Z'});
 d.budgets.push({id:'b1',user_id:'user-1',category_id:cat('Food'),amount:150,created_at:'2026-11-01T00:00:00Z'},{id:'b2',user_id:'user-1',category_id:cat('Transport'),amount:500,created_at:'2026-11-01T00:00:00Z'});
 d.recurring.push({id:'r1',user_id:'user-1',kind:'expense',account_id:a,category_id:cat('Food'),amount:50,description:'Gym',frequency:'monthly',next_date:'2026-12-10',end_date:null,auto_post:false,remind_days_before:2,is_subscription:true,active:true,created_at:'2026-11-01T00:00:00Z'},{id:'r2',user_id:'user-1',kind:'income',account_id:a,category_id:cat('Salary'),amount:1500,description:'Stipend',frequency:'monthly',next_date:'2026-12-31',end_date:null,auto_post:false,remind_days_before:0,is_subscription:false,active:true,created_at:'2026-11-01T00:00:00Z'});
 d.captured_payments.push({id:'c1',user_id:'user-1',amount:18,merchant:'Carrefour',card:'Visa',source:'shortcut',status:'new',ref:'x',paid_at:'2026-12-07T10:00:00Z',created_at:'2026-12-07T10:00:00Z'});d.capture_codes.push({user_id:'user-1',code:'abc',paused:false});
 d.bank_matches.push({id:'bm1',user_id:'user-1',account_id:a,month:'2026-11-01',bank_balance:5,app_balance:5,matched_at:'2026-12-02T00:00:00Z'});
});
await p.evaluate(()=>{try{localStorage.setItem('fcc_name_user-1','Khalifa Iqbal')}catch(e){}});await p.evaluate(()=>window.__testHooks.startApp());await p.waitForTimeout(1200);
await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
const go=async v=>{await E("closeSheet();go('"+v+"')");await p.waitForTimeout(150)};
const sheet=async(js,tag)=>{try{await E(js);await p.waitForTimeout(250);await collect(tag)}catch(e){console.error('state fail',tag,e.message)}};
const click=async(sel,tag)=>{try{await p.click(sel,{timeout:3000});await p.waitForTimeout(250);await collect(tag)}catch(e){console.error('click fail',tag,e.message.split('\n')[0])}};
await go('home');await collect('home');await E("S.homeTab='six';render()");await collect('home6');await E("S.homeTab='year';render()");await collect('home12');await E("S.homeTab='month';render()");
await click('[data-act=hero-info]','heroinfo');
await sheet("openTx(null)",'f-exp');await click('[data-act=form-kind][data-v=income]','f-inc');await click('[data-act=form-kind][data-v=transfer]','f-tr');
await sheet("openTx('t2')",'f-edit');await click('[data-act=tx-hist]','hist');
await sheet("closeSheet();ACT.afford(document.body)",'afford');await p.fill('#af-amt','100').catch(()=>{});await collect('afford2');
await sheet("closeSheet();var e=document.createElement('b');e.dataset.m='2026-12';ACT['sm-open'](e)",'stmt');
await sheet("closeSheet();openCap()",'cap');await sheet("closeSheet();capSplit('c1')",'capsplit');await sheet("closeSheet();capShowSetup()",'capsetup');
await go('activity');await collect('activity');await sheet("ACT.tags(document.body)",'tags');
for(const t of ['funds','budgets','bills','split']){await go('plan');await E("S.ptab='"+t+"';render()");await collect('plan-'+t)}
await sheet("closeSheet();ACT.fund({dataset:{id:'f1'}})",'fund');await sheet("closeSheet();ACT['fund-add'](document.body)",'fund-add');
await go('plan');await E("S.ptab='budgets';render()");await click('[data-act=bud-add], [data-act=budget-add]','bud-add');
await go('plan');await E("S.ptab='bills';render()");await click('[data-act=rec-add]','rec-add');
for(const t of ['networth','accounts','investments','loans']){await go('wealth');await E("S.wtab='"+t+"';render()");await collect('wealth-'+t)}
await sheet("closeSheet();ACT.acc({dataset:{id:S.accounts[0].id}})",'acc');await click('[data-act=reconcile]','reconcile');
await go('wealth');await E("S.wtab='investments';render()");await click('[data-act=inv-add]','inv-add');await sheet("closeSheet();ACT.inv({dataset:{id:'i3'}})",'inv');await click('[data-act=inv-more]','inv-more');
await go('wealth');await E("S.wtab='loans';render()");await click('[data-act=loan-add]','loan-add');
await sheet("closeSheet();ACT.loan({dataset:{id:'l1'}})",'loan');await click('[data-act=loan-pay]','loanpay');
await sheet("closeSheet();openPersonPays&&0;ACT.person({dataset:{dir:'lent',key:'awais ahmad'}})",'person');await click('[data-act=person-pays]','personpays');
await sheet("closeSheet();ACT.person({dataset:{dir:'amana',key:'hamza'}})",'amana');
await go('settings');await collect('settings');await p.fill('#ff-q','balance').catch(()=>{});await collect('ff');
for(const [a,t] of [['cats','cats'],['deleted','deleted'],['hist-all','histall'],['zakat','zakat'],['restore-backup','restore'],['statement','paste'],['reminders','rem'],['health','health'],['export-json','backup'],['pin-set','pin-set'],['sw-open','sw'],['gsheet','gsheet']]){await go('settings');await sheet("ACT['"+a+"'](document.createElement('b'))",t);await p.waitForTimeout(300);await collect(t+'2')}
await go('settings');await sheet("openBm('2026-11')",'bm');
await go('home');await sheet("closeSheet();go('reports')",'reports');
await sheet("S.cap=[];S.capLast={created_at:'2026-12-01T00:00:00Z'};closeSheet();go('home')",'quiet');
await sheet("closeSheet();S.settings.pin_hash='x';lockNow()",'pin');
fs.writeFileSync(OUT,JSON.stringify({used,states:[...SH],errs:p.errs}));console.log('states',SH.size,'rules',Object.keys(used).length,'errs',p.errs.length);await b.close()})();
