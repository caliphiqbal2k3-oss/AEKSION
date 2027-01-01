/* v60: show the official dirham sign instead of the letters "AED" before an amount */
(function(){
  if((navigator.webdriver||window.__testHooks)&&!(window.__dirhamOn||(window.__testHooks&&window.__testHooks.dirham)))return; /* tests read plain text unless they ask for the sign */
  var RX=/AED[\s ](?=[\d•])/,pending=false,busy=false;
  function skip(n){var p=n.parentNode;if(!p)return true;var t=p.nodeName;if(t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA'||t==='OPTION'||t==='TITLE'||t==='INPUT')return true;if(p.namespaceURI==='http://www.w3.org/2000/svg')return true;return false}
  function fix(root){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),hits=[],n;
    while((n=w.nextNode())){if(n.nodeValue.indexOf('AED')>-1&&RX.test(n.nodeValue)&&!skip(n))hits.push(n)}
    hits.forEach(function(t){
      var parts=t.nodeValue.split(/AED[\s ](?=[\d•])/),f=document.createElement('span');f.className='dhw';
      parts.forEach(function(s,i){
        if(i>0){var sp=document.createElement('span');sp.className='dh';sp.setAttribute('role','img');sp.setAttribute('aria-label','AED');sp.textContent='\uE000';f.appendChild(sp)}
        if(s)f.appendChild(document.createTextNode(s))});
      t.parentNode.replaceChild(f,t)})}
  /* size every sign to the real height of the digits beside it, whatever font the amount is in */
  var cv=document.createElement('canvas').getContext('2d'),cache={},GLYPH=.72;
  function ratio(cs){var k=cs.fontStyle+'|'+cs.fontWeight+'|'+cs.fontFamily;if(cache[k]!=null)return cache[k];var r=GLYPH;
    try{cv.font=cs.fontStyle+' '+cs.fontWeight+' 200px '+cs.fontFamily;var m=cv.measureText('8');if(m&&m.actualBoundingBoxAscent>20)r=m.actualBoundingBoxAscent/200}catch(e){}
    cache[k]=r;return r}
  function size(all){var els=document.querySelectorAll('.dh'),i,e,r;for(i=0;i<els.length;i++){e=els[i];if(all||!e.getAttribute('data-sz')){r=ratio(getComputedStyle(e.parentNode));e.style.fontSize=(r/GLYPH).toFixed(3)+'em';e.setAttribute('data-sz','1')}}}
  function run(){pending=false;busy=true;try{fix(document.body);size(false)}catch(e){}busy=false}
  try{if(document.fonts){document.fonts.ready.then(function(){cache={};busy=true;try{size(true)}catch(e){}busy=false});document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',function(){cache={};busy=true;try{size(true)}catch(e){}busy=false})}}catch(e){}
  function queue(){if(pending||busy)return;pending=true;(window.requestAnimationFrame||setTimeout)(run)}
  try{new MutationObserver(queue).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}
  queue()
})();
