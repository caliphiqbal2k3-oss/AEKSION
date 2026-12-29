// Audit: money maths on a hand-worked scenario, plus a check that names can't inject code
const {chromium}=require('playwright');const fs=require('fs');const dir=__dirname+'/';const mock=fs.readFileSync(dir+'mock2.js','utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/,r=>r.abort());await p.addInitScript({content:'window.__testHooks={};'});await p.addInitScript({content:mock});
await p.goto('file://'+dir+'../index.html');await p.fill('#em','a@b.c');await p.fill('#pw','good');await p.click('#lbtn');await p.waitForSelector('#o-name');
await p.fill('#o-open','1000');await p.click('[data-act=onboard]');await p.waitForSelector('.hero');const pl=await p.$('[data-act=pin-later]');if(pl)await pl.click();
const E=c=>p.evaluate(s=>window.__testHooks.ev(s),c);
const td=await E("today()");const mo=td.slice(0,7);const fut=mo+'-28'>td?mo+'-28':null;
await E(`(function(){var A=S.accounts[0];A.opening_balance=1000;S.settings.rates=Object.assign({},S.settings.rates||{},{USD:3.6725});
S.accounts.push({id:'accB',name:'US card',currency:'USD',kind:'bank',opening_balance:100,archived:false,sort:9});
var food=S.cats.find(function(c){return c.name==='Food'&&!c.parent_id});var sal=S.cats.find(function(c){return c.kind==='income'})||food;
var d=function(n){return '${mo}-'+String(n).padStart(2,'0')};var X=[
{id:'t1',kind:'income',amount:3000,amount_base:3000,date:d(1),account_id:A.id,category_id:sal.id,description:'Salary'},
{id:'t2',kind:'expense',amount:200,amount_base:200,date:d(1),account_id:A.id,category_id:food.id,description:'Food'},
{id:'t3',kind:'income',is_refund:true,amount:50,amount_base:50,date:d(1),account_id:A.id,category_id:food.id,description:'Refund'},
{id:'t4',kind:'expense',amount:100,amount_base:367.25,rate:3.6725,date:d(1),account_id:'accB',category_id:food.id,description:'USD buy'},
{id:'t5',kind:'transfer',amount:367.25,to_amount:100,amount_base:367.25,date:d(1),account_id:A.id,to_account_id:'accB',description:'Top up'},
{id:'t6',kind:'expense',is_adjustment:true,amount:10,amount_base:10,date:d(1),account_id:A.id,description:'Fix'},
{id:'t7',kind:'expense',budget_only:true,amount:30,amount_base:30,date:d(1),account_id:A.id,category_id:food.id,description:'Record only'},
{id:'t8',kind:'expense',amount:999,amount_base:999,date:d(1),account_id:A.id,category_id:food.id,description:'Deleted',deleted_at:new Date().toISOString()}];
${fut?"X.push({id:'t9',kind:'expense',amount:40,amount_base:40,date:'"+fut+"',account_id:A.id,category_id:food.id,description:'Future'});":""}
X.forEach(function(t){t.user_id=S.session.user.id;S.tx.push(t)});render()})()`);
const bal=await E("balances()");const A=await E("S.accounts[0].id");
ok(Math.abs(bal[A]-3472.75)<0.005,'Main balance 3472.75 (got '+bal[A]+')');
ok(Math.abs(bal.accB-100)<0.005,'USD card balance 100 (got '+bal.accB+')');
const tb=await E("totalBase(balances())");ok(Math.abs(tb.sum-3472.75)<0.01,'all accounts in AED 3472.75 (USD kept separate) (got '+tb.sum+')');
const ms=await E("monthStats('"+mo+"')");ok(Math.abs(ms.income-3000)<0.005,'income 3000 (got '+ms.income+')');
ok(Math.abs(ms.spent-180)<0.005,'spent 180 = 200+30-50, USD 100 kept separate (got '+ms.spent+')');
ok(Math.abs(ms.net-2820)<0.005,'saved 2820 (got '+ms.net+')');
// XSS probe: names everywhere
await E(`(function(){var bad='<img src=x onerror="window.__x=1">';S.accounts[0].name=bad;S.tx.forEach(function(t){t.description=bad;t.tag=bad});S.cats.forEach(function(c){c.name=bad});render()})()`);
for(const v of ['home','activity','plan','wealth','settings','statement']){await E("go('"+v+"')");await p.waitForTimeout(250)}
await E("openTx(S.tx[0].id)").catch(()=>{});await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>window.__x)),'no code runs from names or notes');
ok(errs.length===0,'no page errors ('+errs.slice(0,3).join(' | ')+')');
await b.close();if(fails){console.log('FAIL t_audit_math.js');process.exit(1)}console.log('ALL OK')})();
