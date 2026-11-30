// Quick safety check before pushing. Usage: node tools/check.js
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.join(__dirname,'..');let bad=0;const say=(ok,m)=>{console.log((ok?'OK   ':'FAIL ')+m);if(!ok)bad++};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
// 1. index.html is built from src/
say(cp.spawnSync('node',[path.join(__dirname,'build.js'),'--check']).status===0,'index.html matches the parts in src/');
// 2. main script has no syntax errors
const scripts=[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
let syn=true;for(const s of scripts){try{new Function(s)}catch(e){syn=false;console.log('   '+e.message)}}say(syn,'script has no syntax errors');
// 3. no function defined twice (the later one silently wins)
const names={};for(const m of scripts.join('\n').matchAll(/^function\s+([A-Za-z0-9_$]+)/gm))names[m[1]]=(names[m[1]]||0)+1;
const dups=Object.keys(names).filter(k=>names[k]>1);say(!dups.length,'no duplicate function names'+(dups.length?': '+dups.join(', '):''));
// 4. version is set and sw.js exists
say(/var APP_VERSION='\d{4}-\d{2}-\d{2}\.\d+'/.test(html),'app version is set');
say(fs.existsSync(path.join(root,'sw.js')),'sw.js present');
console.log(bad?'\n'+bad+' problem(s) found':'\nAll checks passed');process.exit(bad?1:0);
