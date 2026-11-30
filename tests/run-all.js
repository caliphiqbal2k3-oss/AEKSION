// Runs every test file one after another. Usage: node tests/run-all.js
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const files=fs.readdirSync(__dirname).filter(f=>/^(test\d*|t\d+|t_[a-z0-9_]+)\.js$/.test(f)).sort((a,b)=>(+!a.startsWith('test')-+!b.startsWith('test'))||a.localeCompare(b,undefined,{numeric:true}));
let bad=0;
for(const f of files){const r=spawnSync('node',[path.join(__dirname,f)],{encoding:'utf8',timeout:240000});
 const out=(r.stdout||'')+(r.stderr||'');const fails=(out.match(/^FAIL/gm)||[]).length;const passes=(out.match(/^PASS/gm)||[]).length;
 const ok=r.status===0&&fails===0;if(!ok){bad++;console.log(out.split('\n').filter(l=>/FAIL|Error/.test(l)).slice(0,10).join('\n'))}
 console.log((ok?'OK   ':'FAIL ')+f+'  ('+passes+' checks passed)')}
console.log(bad?bad+' test file(s) failed':'All tests passed');process.exit(bad?1:0);
