/* v203: the vault door. After the right PIN the vault behind the PIN page opens: the wheel turns, the door swings to the left and Home comes through the opening.
   It is his own picture (vault-bg.jpg) cut into frame, door and wheel (pics/door, made by pics/art/door_parts.py), drawn in 3D on one canvas by the phone's graphics chip (WebGL).
   It only plays when everything is ready before the PIN is finished: no internet, an old phone, a wide screen or "less motion" = the app opens as before. A tap skips it. Settings, Lock turns it off. */
var VD=null,VD_T=1.4,VD_X=426.5,VD_Y=835,VD_D=2300,VD_H=132,VD_C=570,VD_R=371;
function vdOn(){try{return localStorage.getItem('aek-door')!=='0'}catch(e){return true}}
function vdFits(){var w=innerWidth,h=innerHeight;return w>0&&w/h<.72&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}
/* the PIN page's own size, so the first picture of the door lies exactly on its background */
function vdBox(){var r=$('#lock').getBoundingClientRect();return r.width&&r.height?[r.width,r.height]:[innerWidth,innerHeight]}
function vdSeg(){var on=vdOn();return '<div class="field"><label>Vault door after the PIN</label><div class="seg" role="group" aria-label="Vault door after the PIN">'+[['1','Opens'],['0','Off']].map(function(o){return '<button data-act="vd-set" data-v="'+o[0]+'" aria-pressed="'+((o[0]==='1')===on)+'">'+o[1]+'</button>'}).join('')+'</div></div>'}
function vdEnd(){if(!VD)return;var v=VD;VD=null;if(v.raf)cancelAnimationFrame(v.raf);clearTimeout(v.tm);if(v.cv){v.cv.remove();try{var x=v.gl&&v.gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){}}var l=$('#lock');if(l&&l.classList.contains('go')){l.classList.remove('go');l.hidden=true}}
/* called when the PIN page appears: get the three pictures and the canvas ready */
function vdLoad(){if(VD&&VD.play)vdEnd();/* locked again while it was opening */if(VD||!vdOn()||!vdFits())return;var v=VD={im:{},n:0};['frame','door','wheel'].forEach(function(k){var i=new Image();i.onload=function(){if(VD!==v)return;v.im[k]=i;if(++v.n===3){/* not in the middle of typing */var q=function(){if(VD!==v)return;if(Date.now()-lastKey<250){setTimeout(q,120);return}try{vdGl(v)}catch(e){vdEnd()}};setTimeout(q,60)}};i.onerror=function(){if(VD===v)vdEnd()};i.src='pics/door/'+k+'.webp'})}
function vdGl(v){var c=document.createElement('canvas'),g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false});if(!g){vdEnd();return}
  c.id='vdoor';c.setAttribute('aria-hidden','true');v.cv=c;v.gl=g;c.addEventListener('webglcontextlost',function(){if(VD===v)vdEnd()});
  var sh=function(t,s){var o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error('shader');return o},p=g.createProgram();
  /* a: place in the picture, z towards the viewer. The eye is at (426.5, 835), 2300 away */
  g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec3 a;attribute vec2 t;attribute vec4 c;uniform vec4 v;uniform vec2 s;varying vec2 vt;varying vec4 vc;void main(){float w=(2300.-a.z)/2300.;vec2 q=vec2(426.5,835.)*w+(a.xy-vec2(426.5,835.));vec2 o=(q-v.xy*w)*v.z;gl_Position=vec4(o.x*2./s.x,-o.y*2./s.y,0.,w);vt=t;vc=c;}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision mediump float;varying vec2 vt;varying vec4 vc;uniform sampler2D x;uniform float m;void main(){if(m<.5)gl_FragColor=vec4(vc.rgb*vc.a,vc.a);else if(m<1.5){vec4 q=texture2D(x,vt);gl_FragColor=vec4(q.rgb*vc.rgb,q.a)*vc.a;}else{float d=1.-smoothstep(.55,1.,length(vt));gl_FragColor=vec4(0.,0.,0.,d*vc.a);}}'));
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('link');g.useProgram(p);v.u={};['v','s','m'].forEach(function(k){v.u[k]=g.getUniformLocation(p,k)});
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());[['a',3,0],['t',2,12],['c',4,20]].forEach(function(q){var l=g.getAttribLocation(p,q[0]);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,q[1],g.FLOAT,false,36,q[2])});
  g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);v.tx={};
  Object.keys(v.im).forEach(function(k){var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,v.im[k]);[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]].forEach(function(q){g.texParameteri(g.TEXTURE_2D,q[0],q[1])});v.tx[k]=t});
  if(g.getError())throw new Error('gl');v.im=null;c.hidden=true;document.body.appendChild(c);var bx=vdBox();v.w=bx[0];v.h=bx[1];var r=Math.min(window.devicePixelRatio||1,2.5);c.width=Math.round(v.w*r);c.height=Math.round(v.h*r);g.viewport(0,0,c.width,c.height);vdDraw(v,0);v.ok=true}
function vdEase(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
/* the whole scene at one moment, from the back to the front */
function vdDraw(v,time){var g=v.gl,t=80*Math.pow(vdEase((time-.36)/.82),1.05)*Math.PI/180,wh=60*vdEase((time-.08)/.34),k=vdEase((time-.45)/.75),z=1+1.75*Math.pow(vdEase((time-.62)/.78),1.5),
    s0=Math.max(v.w/853,v.h/1844),cy0=v.h/2/s0,hw=v.w/2/s0/z,hh=v.h/2/s0/z,/* never past the edge of the picture */
    cx=Math.min(1140-hw,Math.max(hw,VD_X+(VD_C-VD_X)*k)),cy=Math.min(1844-hh,Math.max(hh,cy0+(VD_Y-cy0)*k)),co=Math.cos(t),si=Math.sin(t),open=t>.0009,br=1-.42*Math.pow(si,1.5)+.25*Math.exp(-Math.pow((t-.45)/.16,2)),B=[];
  g.uniform4f(v.u.v,cx,cy,s0*z,0);g.uniform2f(v.u.s,v.w,v.h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
  var sw=function(x,y,d){x-=VD_H;return [VD_H+x*co-d*si,y,x*si+d*co]},
    flush=function(m,tx){if(!B.length)return;g.uniform1f(v.u.m,m);if(tx)g.bindTexture(g.TEXTURE_2D,v.tx[tx]);g.bufferData(g.ARRAY_BUFFER,new Float32Array(B),g.STREAM_DRAW);g.drawArrays(g.TRIANGLES,0,B.length/36*4);B=[]},
    vx=function(p,u,w,c){B.push(p[0],p[1],p[2],u,w,c[0],c[1],c[2],c[3])},quad=function(P,U,C){[0,1,2,0,2,3].forEach(function(i){vx(P[i],U[i][0],U[i][1],C.length===4&&C[0].length?C[i]:C)})};
  /* a flat piece of the picture that floats d in front of the door. Closed, it must look the same: it is made smaller by what the eye makes it bigger */
  var piece=function(box,src,d,b,swing,rot){var f=(VD_D-d)/VD_D,P=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]].map(function(q){var x=q[0],y=q[1];if(rot){var a=rot*Math.PI/180,dx=x-500,dy=y-834.5;x=500+dx*Math.cos(a)-dy*Math.sin(a);y=834.5+dx*Math.sin(a)+dy*Math.cos(a)}x=VD_X+(x-VD_X)*f;y=VD_Y+(y-VD_Y)*f;return swing?sw(x,y,d):[x,y,d]}),
      W=src[2]-src[0],H=src[3]-src[1],u0=(box[0]-src[0])/W,u1=(box[2]-src[0])/W,v0=(box[1]-src[1])/H,v1=(box[3]-src[1])/H;quad(P,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],[b,b,b,1])},U0=[[0,0],[0,0],[0,0],[0,0]];
  /* a turned steel ring: every piece has its own light, like brushed metal */
  var LT=[[.25,-.85,.45,14,1],[.95,.05,.30,9,.55],[.35,.75,.55,22,.9]],N=84,
    tube=function(pf,gold,out,swing,b){var pl=function(x,y,d){return swing?sw(x,y,d):[x,y,d]};
      for(var i=0;i<pf.length-1;i++){var A=pf[i],E=pf[i+1],face=A[0]===E[0],gd=gold.indexOf(i)>=0,row=[];
        for(var n=0;n<=N;n++){var a=2*Math.PI*n/N,ca=Math.cos(a),sa=Math.sin(a),nx=face?0:ca*(out?1:-1),ny=face?0:sa*(out?1:-1),nz=face?1:0;if(swing){var q=nx*co-nz*si;nz=nx*si+nz*co;nx=q}
          var p0=pl(VD_C+A[1]*ca,VD_Y+A[1]*sa,A[0]),p1=pl(VD_C+E[1]*ca,VD_Y+E[1]*sa,E[0]),ex=VD_X-(p0[0]+p1[0])/2,ey=VD_Y-(p0[1]+p1[1])/2,ez=VD_D-(p0[2]+p1[2])/2,el=Math.sqrt(ex*ex+ey*ey+ez*ez),L=0;ex/=el;ey/=el;ez/=el;
          LT.forEach(function(l){var ll=Math.sqrt(l[0]*l[0]+l[1]*l[1]+l[2]*l[2]),hx=ex+l[0]/ll,hy=ey+l[1]/ll,hz=ez+l[2]/ll,hl=Math.sqrt(hx*hx+hy*hy+hz*hz);L+=l[4]*Math.pow(Math.max(0,Math.min(1,(nx*hx+ny*hy+nz*hz)/hl)),l[3])});
          var col=function(d){var dep=out?1:1-.45*Math.abs(d)/158,f=(.55+.5*L)*b*dep/255,h=(gd?.55:.42)*Math.pow(L,1.6)*b*dep/255;return gd?[176*f+255*h,112*f+205*h,46*f+120*h,1]:[13*f+92*h,27*f+120*h,44*f+150*h,1]};
          row.push({p:p0,q:p1,c:col(A[0]),e:col(E[0]),v:nx*ex+ny*ey+nz*ez})}
        for(n=0;n<N;n++)if(row[n].v+row[n+1].v>0)quad([row[n].p,row[n+1].p,row[n+1].q,row[n].q],U0,[row[n].c,row[n+1].c,row[n+1].e,row[n].e])}flush(0)};
  if(open){var R=VD_R;tube([[0,R+2],[-9,R-1],[-9,R-7],[-62,R-7],[-62,R-13],[-70,R-13],[-70,R-19],[-150,R-19],[-150,R-24],[-158,R-24]],[0,2,4,8],false,false,1)}
  piece([0,0,1140,1844],[0,0,1140,1844],0,1);flush(1,'frame');
  if(open){/* the door's soft shadow */var S=[[-1,-1],[1,-1],[1,1],[-1,1]];quad(S.map(function(q){var p=sw(VD_C+q[0]*VD_R*1.12,VD_Y+q[1]*VD_R*1.12,0);return [p[0]+26,p[1]+20,p[2]*.2]}),S,[0,0,0,.5*(1-.4*si)]);flush(2);
    tube([[-135,R-16],[-128,R-12],[-88,R-12],[-88,R-9],[-80,R-9],[-80,R-5],[-34,R-5],[-34,R-2],[-27,R-2],[-27,R-1],[0,R-1]],[2,6],true,true,br);
    for(var i=0;i<20;i++){var a=2*Math.PI*(i+.5)/20,ca=Math.cos(a),sa=Math.sin(a),c0=sw(VD_C+(R+3)*ca,VD_Y+(R+3)*sa,-57),nx=ca*co,nz=ca*si;if(nx*(VD_X-c0[0])+sa*(VD_Y-c0[1])+nz*(VD_D-c0[2])<=0)continue;
      [[14.5,-4,30,20,10],[12.5,0,150,96,38],[11.5,4,226,158,70],[7.5,5,250,205,120],[4.5,5.5,232,170,84]].forEach(function(l){var P=[],cc=[l[2]*br/255,l[3]*br/255,l[4]*br/255,1],rr=R+3+l[1],m=sw(VD_C+rr*ca,VD_Y+rr*sa,-57);for(var n=0;n<=14;n++){var b=2*Math.PI*n/14,u=l[0]*Math.cos(b);P.push(sw(VD_C+rr*ca-sa*u,VD_Y+rr*sa+ca*u,-57+l[0]*Math.sin(b)))}for(n=0;n<14;n++){vx(m,0,0,cc);vx(P[n],0,0,cc);vx(P[n+1],0,0,cc)}})}flush(0)}
  var DS=[146,430,946,1234],WS=[276,672,660,996],d;piece(DS,DS,0,open?br:1,true);flush(1,'door');
  if(open){for(d=3;d<40;d+=3)[[501,438,579,577],[501,1089,579,1228]].forEach(function(q){piece(q,DS,d,br*(.55+.45*d/39),true)});flush(1,'door');for(d=48;d<80;d+=2)piece(WS,WS,d,br*(.5+.5*(d-48)/31),true,wh);flush(1,'wheel')}
  else{piece(WS,WS,0,1,true,wh);flush(1,'wheel')}}
/* the right PIN. true = the door plays (openLock leaves the PIN page to it) */
function vdGo(){var v=VD;if(!v||!v.ok||!vdOn()||!vdFits()||v.w!==vdBox()[0]||v.h!==vdBox()[1]){vdEnd();return false}
  var l=$('#lock');l.classList.add('go');v.cv.hidden=false;v.cv.addEventListener('click',function(e){e.stopPropagation();vdEnd()});v.t=0;v.play=true;v.last=0;
  /* a slow moment (Home is being drawn behind it) makes it wait, it never jumps */
  var step=function(now){if(VD!==v)return;if(v.last)v.t+=Math.min(.034,(now-v.last)/1000);v.last=now;if(v.t>.24&&l.classList.contains('go')){l.hidden=true;l.classList.remove('go')}
    if(v.t>=VD_T){vdEnd();return}try{vdDraw(v,v.t)}catch(e){vdEnd();return}v.cv.style.opacity=v.t>1.16?String(Math.max(0,1-vdEase((v.t-1.16)/.24))):'';v.raf=requestAnimationFrame(step)};
  v.raf=requestAnimationFrame(step);v.tm=setTimeout(function(){if(VD===v)vdEnd()},6000);return true}
Object.assign(ACT,{'vd-set':function(t){try{localStorage.setItem('aek-door',t.dataset.v)}catch(e){}if(t.dataset.v==='0')vdEnd();render()}});
