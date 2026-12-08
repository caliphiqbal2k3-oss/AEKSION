const fs=require('fs'),path=require('path');const root=process.argv[2];
const parts=fs.readdirSync(path.join(root,'src','html')).sort().map(f=>fs.readFileSync(path.join(root,'src','html',f),'utf8'));
const files=fs.readdirSync(path.join(root,'src','css')).sort();
const css=files.map((f,i)=>(i?'</style><style data-f="'+f+'">':'')+fs.readFileSync(path.join(root,'src','css',f),'utf8')).join('');
const js=fs.readdirSync(path.join(root,'src','js')).sort().map(f=>fs.readFileSync(path.join(root,'src','js',f),'utf8')).join('');
if(!/<style>\s*$/.test(parts[0]))throw new Error('expected parts[0] to end with <style>: '+parts[0].slice(-40));
fs.writeFileSync(path.join(root,'index_cov.html'),parts[0].replace(/<style>\s*$/,'<style data-f="'+files[0]+'">')+css+parts[1]+js+parts[2]);console.log('ok',files.length)
