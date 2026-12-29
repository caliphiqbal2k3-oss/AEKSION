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
const names={};for(const m of scripts.join('\n').matchAll(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)/gm))names[m[1]]=(names[m[1]]||0)+1;
const dups=Object.keys(names).filter(k=>names[k]>1);say(!dups.length,'no duplicate function names'+(dups.length?': '+dups.join(', '):''));
// 4. no "wrapping": a function is changed in its own place, never replaced or wrapped from another file
const all=scripts.join('\n'),declared=new Set(Object.keys(names));const wraps=new Set();
for(const m of all.matchAll(/(?:var|let|const)\s+[A-Za-z0-9_$]+\s*=\s*([A-Za-z0-9_$]+)\s*;\s*\1\s*=/g))if(declared.has(m[1]))wraps.add(m[1]);
for(const m of all.matchAll(/^[ \t]*([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?function\b/gm))if(declared.has(m[1]))wraps.add(m[1]);
for(const m of all.matchAll(/^var\s+([A-Za-z0-9_$]+)\s*=\s*function\b/gm))if(declared.has(m[1]))wraps.add(m[1]);
say(!wraps.size,'no function replaced or wrapped later'+(wraps.size?': '+[...wraps].join(', ')+' (edit the original function instead)':''));
// 5. version is set and sw.js exists
say(/var APP_VERSION='\d{4}-\d{2}-\d{2}\.\d+'/.test(html),'app version is set');
say(fs.existsSync(path.join(root,'sw.js')),'sw.js present');
// 6. the one outside file: same version everywhere, and its fingerprint is the checked one (to change it: node tools/library.js 2.x.y)
const L=JSON.parse(fs.readFileSync(path.join(__dirname,'library.json'),'utf8')),LU='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@'+L.version+'/dist/umd/supabase.js',sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
say(html.includes("U='"+LU+"'")&&html.includes("K='fcc-lib-"+L.version+"'")&&html.includes("SUM='"+L.sha256+"'")&&sw.includes("CDN = '"+LU+"'"),'outside library: version and fingerprint match tools/library.json');
console.log(bad?'\n'+bad+' problem(s) found':'\nAll checks passed');process.exit(bad?1:0);
