// A pretend Scriptable phone for the allowance widget: runs widget/AEKSION-Allowance.js and draws what the widget would show as a web page.
const fs=require('fs'),path=require('path');const src=fs.readFileSync(__dirname+'/../widget/AEKSION-Allowance.js','utf8'),V1=__dirname+'/../widget/v1/';
const AF=Object.getPrototypeOf(async function(){}).constructor;
module.exports=async function(o){const files=o.files,log={asks:[],alerts:[],got:[],shown:null,done:false};
 class Size{constructor(w,h){this.width=w;this.height=h}}class Rect{constructor(x,y,w,h){Object.assign(this,{x,y,width:w,height:h})}}
 class Color{constructor(h,a){if(!/^#[0-9A-F]{6}$/i.test(h))throw new Error('bad colour '+h);this.h=h;this.a=a==null?1:a}css(){return this.h+('0'+Math.round(this.a*255).toString(16)).slice(-2)}}
 const Font={semiboldSystemFont:s=>({w:600,s}),mediumSystemFont:s=>({w:500,s})};
 class Img{constructor(l){this.l=l;this.size=new Size(510,510)}}
 const Image={fromData:d=>{if(!d||!d.buf||!d.buf.length)return null;const t=d.buf[0]===0xFF?'jpeg':'png';return d.buf.length<50?null:new Img(['url(data:image/'+t+';base64,'+d.buf.toString('base64')+')'])}};
 const Data={fromBase64String:s=>({buf:Buffer.from(s,'base64')})};
 class DrawContext{constructor(){this.l=[]}setFillColor(){}fillRect(){}drawImageInRect(i,r){if(!(i instanceof Img)||r.width!==this.size.width)throw new Error('bad draw');this.l=i.l.concat(this.l)}getImage(){return new Img(this.l)}}
 class Text{constructor(t){if(typeof t!=='string')throw new Error('text must be words');this.t=t}rightAlignText(){this.al='right'}html(){return '<span style="font-size:'+this.font.s+'px;font-weight:'+this.font.w+';color:'+this.textColor.css()+';white-space:nowrap;letter-spacing:-.02em;line-height:1.19'+(this.al?';display:block;text-align:right':'')+'">'+this.t+'</span>'}}
 class Pic{constructor(i){this.i=i}html(){return '<span style="width:'+this.imageSize.width+'px;height:'+this.imageSize.height+'px;display:block;background:'+this.tintColor.css()+';-webkit-mask:'+this.i.l[0]+' center/contain no-repeat"></span>'}}
 class Stack{constructor(){this.k=[];this.p=[0,0,0,0]}addText(t){const x=new Text(t);this.k.push(x);return x}addImage(i){const x=new Pic(i);this.k.push(x);return x}addStack(){const x=new Stack();this.k.push(x);return x}addSpacer(n){this.k.push({html:()=>'<i style="flex:'+(n?'none;width:'+n+'px':'1')+'"></i>'})}setPadding(...p){if(p.length!==4)throw new Error('padding');this.p=p}layoutHorizontally(){}bottomAlignContent(){}
  html(c){return '<div style="display:flex;'+(c?'flex-direction:column;':'align-items:flex-end;')+'padding:'+this.p[0]+'px '+this.p[3]+'px '+this.p[2]+'px '+this.p[1]+'px;'+(c||'')+'">'+this.k.map(x=>x.html()).join('')+'</div>'}
  words(){return this.k.map(x=>x.t||(x.words?x.words():'')).filter(Boolean).join(' ')}}
 class ListWidget extends Stack{html(){return super.html('box-sizing:border-box;width:170px;height:170px;border-radius:36px;overflow:hidden;font-family:Inter,-apple-system,sans-serif;background:'+(this.backgroundImage?this.backgroundImage.l.map(x=>x+' center/100% 100%').join(',')+',':'')+this.backgroundColor.css()+';')}async presentSmall(){log.shown=this}}
 class Request{constructor(u){this.u=u}async loadJSON(){log.asks.push({u:this.u,b:this.body,h:this.headers,m:this.method});if(o.answer===undefined)throw new Error('offline');this.response={statusCode:o.code||200};return typeof o.answer==='function'?o.answer(JSON.parse(this.body)):o.answer}
  async load(){const n=this.u.split('/widget/v1/')[1];if(!n)throw new Error('odd address '+this.u);if(o.nopics)throw new Error('offline');log.got.push(n);const f=V1+n;this.response={statusCode:fs.existsSync(f)?200:404};return {buf:fs.existsSync(f)?fs.readFileSync(f):Buffer.from('x'.repeat(90))}}}
 class Alert{addCancelAction(){}async presentAlert(){log.alerts.push(this.title+': '+this.message)}}
 class DateFormatter{string(d){return d.getDate()+' '+d.toLocaleDateString('en-GB',{month:'short'})}}
 const fm={documentsDirectory:()=>'d',joinPath:(a,b)=>a+'/'+b,fileExists:f=>f in files,createDirectory:f=>{files[f]=1},readString:f=>{if(!(f in files))throw new Error('none');return files[f]},writeString:(f,s)=>{files[f]=s},write:(f,d)=>{files[f]=d},readImage:f=>Image.fromData(files[f])};
 const D=class extends Date{constructor(...a){a.length?super(...a):super(o.now)}static now(){return +new Date(o.now)}};
 await new AF('Request','FileManager','ListWidget','DrawContext','Rect','Size','Color','Font','Image','Data','DateFormatter','Alert','Script','config','args','Date',src)(Request,{local:()=>fm},ListWidget,DrawContext,Rect,Size,Color,Font,Image,Data,DateFormatter,Alert,{setWidget:w=>{log.shown=w},complete(){log.done=true}},{runsInWidget:!!o.widget},{queryParameters:o.q||{},widgetParameter:o.look||null},D);
 log.words=log.shown?log.shown.words():'';log.pics=log.shown&&log.shown.backgroundImage?log.shown.backgroundImage.l.length:0;return log};
