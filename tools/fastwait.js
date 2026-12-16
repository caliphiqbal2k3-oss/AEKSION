// Shortens fixed test pauses: waitForTimeout(ms) -> ms*F (min 40ms)
const F=+(process.env.WAIT_SCALE||0.35);const pw=require('playwright');
let done=false;const patch=pg=>{if(done)return pg;done=true;const P=Object.getPrototypeOf(pg),o=P.waitForTimeout;P.waitForTimeout=function(ms){return o.call(this,Math.max(40,Math.round(ms*F)))};return pg};
const L=pw.chromium.launch.bind(pw.chromium);pw.chromium.launch=async(...a)=>{const b=await L(...a);
 const nc=b.newContext.bind(b);b.newContext=async(...x)=>{const c=await nc(...x);const np=c.newPage.bind(c);c.newPage=async()=>patch(await np());return c};
 const bp=b.newPage.bind(b);b.newPage=async(...x)=>patch(await bp(...x));return b};
