// The Cash Card button widget: runs the file on the pretend phone and checks words, link, colour of the day and refresh time.
const fs=require('fs'),path=require('path'),assert=require('assert'),orig=fs.readFileSync;
const D=__dirname+'/../widget/cash-button/';
(async()=>{const shots=[];for(const [f,label,url] of [['Cash Button','Cash Card','scriptable:///run/AEKSION%20Cash']]){
 fs.readFileSync=(p,...a)=>/AEKSION-Allowance\.js$/.test(String(p))?orig(D+f+'.js','utf8'):orig(p,...a);
 delete require.cache[require.resolve('./scriptable.js')];const phone=require('./scriptable.js');fs.readFileSync=orig;
 for(const [now,look,want,widget] of [['2026-12-31T20:00:00','','emerald',1],['2027-01-01T09:00:00','','ivory',1],['2027-01-02T00:02:00','','emerald',1],['2026-12-31T20:00:00','Ivory ','ivory',1],['2027-01-01T09:00:00','emerald','emerald',1],['2026-12-31T23:59:00','nonsense','emerald',0]]){
  const r=await phone({files:{},now,look,widget:!!widget});
  assert.equal(r.words,label);assert.equal(r.shown.url,url);assert.equal(r.pics,1);assert(r.done);assert.equal(r.asks.length+r.got.length+r.alerts.length,0);
  assert.equal(r.shown.backgroundColor.h,want==='ivory'?'#F2EBDF':'#0B4234',now+look);
  assert(r.shown.backgroundImage.l[0].includes(orig(D+('card')+'-'+want+'.jpg').toString('base64')));
  const x=r.shown.refreshAfterDate,n=new Date(now);assert(x>n&&x-n<=86400000+60000&&x.getHours()===0&&x.getMinutes()===1);
  if(look===''&&now<'2027-01-02')shots.push([f,want,r.shown.html()])}
 console.log(f,'ok')}
 if(process.argv[2]){const {chromium}=require('playwright');const b=await chromium.launch(),p=await b.newPage({deviceScaleFactor:485/170,viewport:{width:400,height:400}});
  for(const [f,k,h] of shots){await p.setContent('<body style="margin:0;background:transparent">'+h+'</body>');await p.waitForTimeout(200);await p.locator('body>div').screenshot({path:process.argv[2]+'/'+f+'-'+k+'.png',omitBackground:true})}await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
