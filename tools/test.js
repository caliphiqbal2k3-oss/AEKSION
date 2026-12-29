// Test runner.
//   node tools/test.js            -> every test file (2 at a time), before every push
//   node tools/test.js wallet cap  -> only test files that mention "wallet" or "cap", plus a few core files
// Fixed pauses in tests are shortened (tools/fastwait.js), except in SLOW_OK files that need them.
// Times are remembered in tests/.times.json so both halves take about as long.
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');process.chdir(root);
const CORE=['test.js','test6.js','t_v91.js'];           // quick look at Home, forms, Gold Vault
const SLOW_OK=['test2.js','test8.js','test11.js','t_cash_card.js'];                  // these rely on their full pauses
const timesFile='tests/.times.json';let times={};try{times=JSON.parse(fs.readFileSync(timesFile,'utf8'))}catch(e){}
let files=fs.readdirSync('tests').filter(f=>/^(test\d*|t\d+|t_[a-z0-9_]+)\.js$/.test(f));
const words=process.argv.slice(2);
if(words.length){const re=new RegExp(words.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'i');
  files=files.filter(f=>CORE.includes(f)||re.test(fs.readFileSync('tests/'+f,'utf8')))}
files.sort((a,b)=>(times[b]||10)-(times[a]||10));
const lanes=[[],[]],load=[0,0];for(const f of files){const i=load[0]<=load[1]?0:1;lanes[i].push(f);load[i]+=times[f]||10}
const t0=Date.now();let bad=[];
const run=f=>new Promise(res=>{const s=Date.now();const env=Object.assign({},process.env);
  if(!SLOW_OK.includes(f))env.NODE_OPTIONS=((env.NODE_OPTIONS||'')+' --require '+path.join(__dirname,'fastwait.js')).trim();
  const c=spawn('node',['tests/'+f],{env});let out='';c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);
  const kill=setTimeout(()=>c.kill('SIGKILL'),240000);
  c.on('close',code=>{clearTimeout(kill);const fails=(out.match(/^FAIL.*$/gm)||[]);const ok=code===0&&!fails.length;times[f]=+((Date.now()-s)/1000).toFixed(1);
    if(!ok){bad.push(f);console.log('FAIL '+f+'\n  '+(fails.length?fails:out.split('\n').filter(l=>/Error/.test(l))).slice(0,8).join('\n  '))}else console.log('OK   '+f+' '+times[f]+'s');res()})});
(async()=>{await Promise.all(lanes.map(async l=>{for(const f of l)await run(f)}));
  fs.writeFileSync(timesFile,JSON.stringify(times,null,0));
  console.log('\n'+files.length+' files, '+Math.round((Date.now()-t0)/1000)+'s: '+(bad.length?bad.length+' FAILED ('+bad.join(', ')+')':'all passed'));process.exit(bad.length?1:0)})();
