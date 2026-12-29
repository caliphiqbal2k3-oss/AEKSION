/* v74: tint the iPhone top bar to the PIN screen's navy while the PIN screen is showing */
(function(){var lk=document.getElementById('lock'),m=document.querySelector('meta[name="theme-color"]');if(!lk||!m)return;var orig=m.getAttribute('content');
  var sync=function(){document.body.classList.toggle('pin-on',!lk.hidden);m.setAttribute('content',lk.hidden?orig:'#020E1F')};
  try{new MutationObserver(sync).observe(lk,{attributes:true,attributeFilter:['hidden']})}catch(e){}sync()})();
