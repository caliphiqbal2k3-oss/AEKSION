/* ---------- v156: bank emails (sent by the Gmail helper into To review) ----------
   mailParse(from, subject, body, dateIso) reads one bank email and returns the payments in it:
   [{amount, currency, direction:'out'|'in', hint, merchant, card, paid_at, ref, balance}] or [] when it moves no money.
   The words are matched loosely, so a plain-text or an HTML copy of the same email reads the same. */
function mlNum(s){if(s==null)return null;var n=parseFloat(String(s).replace(/,/g,''));return isFinite(n)&&n>0?Math.round(n*100)/100:null}
function mlCap(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,' ').replace(/(^|[\s(\-])([a-z])/g,function(m,a,b){return a+b.toUpperCase()})}
function mlBank(s){s=String(s||'');return /telenor|easypa/i.test(s)?'Easypaisa':/nayapay/i.test(s)?'NayaPay':/sadapay/i.test(s)?'SadaPay':/united bank|\bubl\b|unil/i.test(s)?'UBL':/jazz ?cash|mobilink/i.test(s)?'JazzCash':mlCap(s.replace(/\s*(pvt|ltd|limited|bank limited)\b.*$/i,'').replace(/\s*-\s*[0-9*●x]+\s*$/i,''))}
/* "29-Nov-2026 at 05:54:19 PM", "27 Nov 2026, 05:02 PM", "Oct-25-2026 06:36 PM", "2024-09-08 00:35:08" -> ISO with the right time zone */
function mlDate(t,zone){var M={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12},p2=function(n){return String(n).padStart(2,'0')},iso=function(y,mo,d,h,mi,se,ap){h=+h;if(ap){ap=ap.toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0}
    return y+'-'+p2(mo)+'-'+p2(d)+'T'+p2(h)+':'+p2(mi)+':'+p2(se||0)+zone};
  var m=t.match(/(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ,]+(\d{4})(?:,| at)? +(\d{1,2}):(\d{2})(?::(\d{2}))? ?(AM|PM)?/i);if(m&&M[m[2].toLowerCase()])return iso(m[3],M[m[2].toLowerCase()],m[1],m[4],m[5],m[6],m[7]);
  m=t.match(/([A-Za-z]{3})-(\d{1,2})-(\d{4}) +(\d{1,2}):(\d{2})(?::(\d{2}))? ?(AM|PM)?/i);if(m&&M[m[1].toLowerCase()])return iso(m[3],M[m[1].toLowerCase()],m[2],m[4],m[5],m[6],m[7]);
  m=t.match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/);if(m)return iso(m[1],m[2],m[3],m[4],m[5],m[6]);return null}
/* ADIB glues the address to the name: "YOUR NAMESharjah", "SOME FRIEND Sharjah Uni city ..." */
function mlName(n){n=String(n||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z]{2,})((?:Sharjah|Dubai|Ajman|University|Uni)\b)/gi,function(m,a,b){return a.toUpperCase()===a&&/[a-z]/.test(b)?a+' '+b:m});
  n=n.replace(/\s+(?:al\s*qasimia|university|uni\b|uni city|sharjah|dubai|abu dhabi|ajman|muwaileh|\bARE\b|UAE\b).*$/i,'').replace(/(iqbal)al$/i,'$1');return n.split(/\s+/).slice(0,4).join(' ')}
/* the day in an email that gives no time ("on Sunday December 27, 2026"), and the day in Pakistan of a saved time */
function mlDay(t){var m=String(t||'').replace(/\s+/g,' ').match(/\bon (?:[A-Za-z]+day,? )?([A-Za-z]{3})[a-z]* (\d{1,2}), ?(\d{4})/i),k=m?'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()):-1;return k<0||k%3?null:m[3]+'-'+String(k/3+1).padStart(2,'0')+'-'+String(m[2]).padStart(2,'0')}
/* UBL's instrument number for Raast ends with the exact time: 525281 261227 200611 = 27 Dec 2026, 20:06:11 in Pakistan */
function mlInstr(t){var m=String(t||'').match(/Instrument number: ?[0-9]*?(\d{2})(\d{2})(\d{2})([01]\d|2[0-3])([0-5]\d)([0-5]\d)(?![0-9])/i),d=mlDay(t);return m&&d==='20'+m[1]+'-'+m[2]+'-'+m[3]?d+'T'+m[4]+':'+m[5]+':'+m[6]+'+05:00':null}
/* the bank inside a Pakistani IBAN: PK95NAYA... */
var ML_IBAN={NAYA:'NayaPay',SADA:'SadaPay',TMFB:'Easypaisa',JCMA:'JazzCash',MEZN:'Meezan',UNIL:'UBL',HABB:'HBL',MUCB:'MCB',ALFH:'Alfalah',ABPA:'Allied',BAHL:'Al Habib',FAYS:'Faysal',ASCM:'Askari',BKIP:'BankIslami',DUIB:'Dubai Islamic',SCBL:'Standard Chartered',NBPA:'NBP'};
function mlPkDay(x){try{return new Date(x).toLocaleDateString('en-CA',{timeZone:'Asia/Karachi'})}catch(e){return ''}}
function mlItem(o,def){return Object.assign({currency:'AED',direction:'out',hint:'debit',merchant:'',card:'',paid_at:def.at,ref:def.ref,balance:null},o)}
function mailParse(from,subject,body,dateIso){
  var f=String(from||'').toLowerCase(),s=String(subject||''),t=String(body||'').replace(/[\u00a0\u200b]/g,' ').replace(/\s+/g,' ').trim(),def={at:dateIso||null,ref:null},out=[];
  var g=function(re){var m=t.match(re);return m?m[1]:null};
  /* ----- UBL: "A debit transaction of PKR. 6,000.00 was made in your Account No: 28*****68 ... Transaction ID: 1494047866" ----- */
  if(/ubl\.com\.pk/.test(f)||/^UBL netbanking/i.test(s)){
    var rp=t.match(/You paid PKR\.? ?([0-9][0-9,]*(?:\.[0-9]+)?) to (.+?) via Raast/i);
    if(rp){var rid=g(/Transaction ID: ?([0-9]+)/i),rd=t.match(/Date: ?(\d{1,2}-[A-Za-z]{3}-\d{4}) Time: ?(\d{1,2}:\d{2}(?::\d{2})? ?[AP]M)/i);
      return [mlItem({amount:mlNum(rp[1]),currency:'PKR',hint:'sent',merchant:'Sent to '+mlCap(rp[2])+' (Raast)',card:'UBL'+(g(/- ?[0-9*X]*?([0-9]{2,4})\b Date/i)?' '+g(/- ?[0-9*X]*?([0-9]{2,4})\b Date/i):''),paid_at:(rd?mlDate(rd[1]+' '+rd[2],'+05:00'):null)||def.at,ref:rid?'sms-tx-'+rid:null},def)]}
    /* v164: UBL's second, later email: "A Transfer Debit transaction of PKR. 551.00 was made ... on Sunday December 27, 2026.
       Transaction description: EB1544000001 UBL DIGITAL:IBFT ...". It has no time, but the EB number is the same transaction ID. */
    var u2=/Transaction description:/i.test(t)&&t.match(/A ((?:[A-Za-z]+ ){0,4}?)(debit|credit) transaction of PKR\.? ?([0-9][0-9,]*(?:\.[0-9]+)?)/i);
    if(u2){var ds=g(/Transaction description: ?(.+?) ?(?:Instrument number|Regards|Please remember|$)/i)||'',i2=(ds.match(/\bEB ?([0-9]{8,})/i)||[])[1],in2=/credit/i.test(u2[2]),wd=u2[1]+' '+ds.replace(/\b(?:FROM|TO) .*$/i,''),
        /* "RAAST P2P FT FROM SAM FRIEND MEBL ACCT: PK00MEZN*********000 MSGID: ..." */
        pn=ds.match(/\b(?:FROM|TO) ([A-Za-z][A-Za-z .'-]*?) [A-Za-z0-9]+ ACCT: ?PK[0-9]{2}([A-Z]{4})/i),who=pn?mlCap(pn[1])+(ML_IBAN[pn[2].toUpperCase()]?' ('+ML_IBAN[pn[2].toUpperCase()]+')':''):'someone',mi=(ds.match(/MSGID: ?([A-Z0-9]{8,})/i)||[])[1],tm=mlInstr(t),fe=/\b(fee|charges?|fed|excise|tax)\b/i.test(wd),
        h2=!in2&&fe?'fee':!in2&&/\bATM\b|cash withdr/i.test(wd)?'atm':/IBFT|raast|transfer/i.test(wd)?(in2?'received':'sent'):(in2?'credit':'debit'),ac=g(/Account No: ?[0-9*X]*[*X]([0-9]{2,4})\b/i),dy=mlDay(t);
      return [mlItem({amount:mlNum(u2[3]),currency:'PKR',direction:in2?'in':'out',hint:h2,merchant:h2==='fee'?'Bank charge':h2==='atm'?'ATM withdrawal':h2==='sent'?'Sent to '+who:h2==='received'?'From '+who:in2?'Money in':'Account debit',
        card:'UBL'+(ac?' '+ac:''),paid_at:tm||(dy&&dy!==mlPkDay(def.at)?dy+'T12:00:00+05:00':def.at),ref:i2?'sms-tx-'+i2+(h2==='fee'?'-fee':''):mi?'raast-'+mi:null},def)]}
    var um=t.match(/A (debit|credit) transaction of PKR\.? ?([0-9][0-9,]*(?:\.[0-9]+)?)/i);if(!um)return [];
    var ty=g(/Transaction Type: ?(.+?) (?:Beneficiary|Account Details|Transaction ID|Description)\b/i)||'',ben=g(/Beneficiary: (?!Account)(.+?) (?:Account Details|Transaction ID)\b/i),ad=g(/Account Details: ?(.+?) (?:Transaction ID|Description)\b/i),id=g(/Transaction ID: ?([0-9]+)/i);
    var acct=g(/Account No: ?[0-9*X]*[*X]([0-9]{2,4})\b/i),inn=/credit/i.test(um[1]),o={amount:mlNum(um[2]),currency:'PKR',direction:inn?'in':'out',card:'UBL',paid_at:mlDate(t,'+05:00')||def.at,ref:id?'sms-tx-'+id:null};
    if(/top ?up|airtime/i.test(ty)){o.hint='debit';o.merchant='Mobile top-up'+(ad?' ('+mlCap(ad.replace(/\s*-\s*[0-9*]+\s*$/,''))+')':'')}
    else if(/fund|transfer|raast|ibft/i.test(ty)){o.hint=inn?'received':'sent';o.merchant=(inn?'From ':'Sent to ')+(ben?mlCap(ben):'someone')+(ad?' ('+mlBank(ad.split(' - ')[0])+')':'')}
    else{o.hint=inn?'credit':'debit';o.merchant=ty?mlCap(ty):(inn?'Money in':'Account debit')}
    if(acct)o.card='UBL '+acct;out.push(mlItem(o,def));return out}
  /* ----- NayaPay ----- */
  if(/nayapay/.test(f)){
    var ref=g(/Transaction ID:? ?([0-9A-Za-z]{6,})/),at=mlDate(t,'+05:00')||def.at,fee=mlNum(g(/Service Fee(?: \(Incl\. Tax\))?:? ?Rs\.? ?([0-9][0-9,.]*)/i)),base={currency:'PKR',card:'NayaPay',paid_at:at,ref:ref?'np-'+ref:null};
    var cardEnd=g(/Visa (?:x+|●+|\.+)([0-9]{4})/i);if(cardEnd)base.card='NayaPay '+cardEnd;
    var amt,kind;
    if(/withdr/i.test(s)||/Amount Withdrawn/i.test(t)){kind='atm';amt=mlNum(g(/Amount Withdrawn:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/withdrew Rs\.? ?([0-9][0-9,.]*)/i));if(!/Amount Withdrawn/i.test(t))fee=null}
    else if(/top-?up/i.test(s)||/Mobile Top-?up/i.test(t)){kind='topup';amt=mlNum(g(/Principal Amount:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/Total Amount:? ?Rs\.? ?([0-9][0-9,.]*)/i))}
    else if(/^You got|Incoming|Payment Received/i.test(s)||/Amount Received/i.test(t)){kind='in';amt=mlNum(g(/Amount Received:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/got Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/Principal Amount:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/incoming fund transfer \(IBFT\) of Rs\.? ?([0-9][0-9,.]*)/i))}
    else if(/^You sent|Outgoing/i.test(s)||/Amount Sent/i.test(t)){kind='sent';amt=mlNum(g(/Amount Sent:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/Principal Amount:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/sent Rs\.? ?([0-9][0-9,.]*)/i))}
    else if(/Online Transaction|Payment Successful|Paid/i.test(s+' '+t.slice(0,300))&&/(Transaction|Amount) (Amount|Paid)/i.test(t)){kind='card';amt=mlNum(g(/Transaction Amount:? ?Rs\.? ?([0-9][0-9,.]*)/i))||mlNum(g(/Amount Paid:? ?Rs\.? ?([0-9][0-9,.]*)/i))}
    else return [];
    /* v163: NayaPay's plain-text part is empty, so an email can arrive with only its subject: "You got Rs. 1,000 from NAME" */
    if(!amt)amt=mlNum((s.match(/Rs\.? ?([0-9][0-9,.]*)/i)||[])[1]);
    if(!amt)return [];
    if(kind==='atm')out.push(mlItem(Object.assign({},base,{amount:amt,hint:'atm',merchant:'ATM withdrawal'+((g(/Bank Name:? ?(.+?) ATM Location/i)||g(/at (.+?) ATM\b/i))?' ('+mlCap(g(/Bank Name:? ?(.+?) ATM Location/i)||g(/at (.+?) ATM\b/i))+')':'')}),def));
    else if(kind==='in'){var who=g(/Source Acc\. Title:? ?(.+?) (?:Source Bank|Source Acc|Destination|Channel)\b/i)||g(/NayaPay wallet from (.+?)(?: ---| NayaPay|$)/i)||g(/from (.+?)(?: 🎉|$)/i)||s.replace(/^.*? from /i,'').replace(/[^\w .'-]+$/,'');var sb2=g(/Source Bank:? ?(.+?) (?:Source Acc|Destination|Channel)\b/i);
      out.push(mlItem(Object.assign({},base,{amount:amt,direction:'in',hint:'received',merchant:'From '+mlCap(who)+(sb2?' ('+mlBank(sb2)+')':'')}),def))}
    else if(kind==='sent'){var to=g(/Destination Acc\. Title:? ?(.+?) (?:Destination Bank|Destination Acc|Source)\b/i)||s.replace(/^You sent Rs\.? ?[0-9,.]+ to /i,'').replace(/[^\w .'-]+$/,''),db=g(/Destination Bank:? ?(.+?) (?:Destination Acc|Source|Channel)\b/i)||g(/Bank Name:? ?(.+?) (?:Source|Destination)\b/i);
      out.push(mlItem(Object.assign({},base,{amount:amt,hint:'sent',merchant:'Sent to '+mlCap(to)+(db?' ('+mlBank(db)+')':'')}),def))}
    else if(kind==='topup')out.push(mlItem(Object.assign({},base,{amount:amt,hint:'debit',merchant:'Mobile top-up'+(g(/Sent (.+?) [a-z]+@nayapay/i)?' ('+mlCap(g(/Sent (.+?) [a-z]+@nayapay/i))+')':'')}),def));
    else out.push(mlItem(Object.assign({},base,{amount:amt,hint:'card',merchant:mlCap(g(/Merchant (?:Details|Name):? ?(.+?) (?:Merchant UIC|Details of)\b/i)||g(/Paid (.+?) Online Transaction/i)||'Card payment')}),def));
    if(fee&&kind!=='card'&&kind!=='topup')out.push(mlItem(Object.assign({},base,{amount:fee,hint:'fee',merchant:kind==='atm'?'ATM fee':'Transfer fee',ref:base.ref?base.ref+'-fee':null}),def));
    return out}
  /* ----- ADIB: "Your recipient has received the money you sent" ----- */
  if(/adib\.ae/.test(f)){
    if(!/received the money you sent/i.test(s+' '+t))return [];
    var aa=mlNum(g(/Transfer Amount:? ?AED ?([0-9][0-9,.]*)/i));if(!aa)return [];
    var bn=g(/Beneficiary Name:? ?(.+?) Beneficiary (?:IBAN|Account|Bank)/i),bb=g(/Beneficiary Bank Name:? ?(.+?) Money transfer/i),fa=g(/debited from your account number:? ?\*?([0-9]{3,4})/i),rf=g(/Reference Number:? ?([A-Z0-9]+)/i);
    out.push(mlItem({amount:aa,hint:'sent',merchant:'Sent to '+(bn?mlCap(mlName(bn)):'someone')+(bb?' ('+mlCap(bb)+')':''),card:'ADIB'+(fa?' '+fa:''),paid_at:mlDate(g(/Money transfer sent on:? ?(.+?) Money transfer received/i)||'','+04:00')||def.at,ref:rf?'adib-'+rf:null},def));return out}
  /* ----- Sharjah Islamic Bank: "A/C: 00122XXX62001 Within UAE Funds Transfer AED 2,999.00" ----- */
  if(/sib\.ae/.test(f)){
    var sa=mlNum(g(/Funds Transfer AED ?([0-9][0-9,.]*)/i));if(!sa)return [];
    var se=g(/A\/C: ?[0-9X]*?([0-9]{4})\b/i);out.push(mlItem({amount:sa,hint:'transfer',merchant:'Funds transfer',card:'SIB'+(se?' '+se:'')},def));return out}
  /* ----- e& money ----- */
  if(/eandmoney|e&\s?money/.test(f)){
    var tid=g(/Transaction I[Dd](?: is|:)? ?([0-9]{5,})/i),at2=mlDate(t,'+04:00')||def.at,bal=mlNum(g(/(?:new|updated)? ?(?:available )?balance (?:is )?(?:AED )?([0-9][0-9,]*\.?[0-9]*)/i)),eb={card:'e& money',paid_at:at2,ref:tid?'sms-txn-'+tid:null,balance:bal};
    var m1;
    if((m1=t.match(/a purchase of AED ?([0-9][0-9,.]*) was successfully completed/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),hint:'card',merchant:'e& money purchase'}),def));
    else if((m1=t.match(/AED ?([0-9][0-9,.]*) has been refunded/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),direction:'in',hint:'refund',merchant:'Refund'}),def));
    else if((m1=t.match(/initiated your money transfer of AED ?([0-9][0-9,.]*)\.? ?(.+?) will get (PKR|INR|AED|[A-Z]{3}) ?([0-9][0-9,.]*)/i))){var rf2=g(/reference number is ?([0-9]+)/i);out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),hint:'sent',merchant:'Sent to '+mlCap(m1[2])+' ('+m1[3].toUpperCase()+' '+m1[4]+')',ref:rf2?'eam-'+rf2:eb.ref}),def))}
    else if((m1=t.match(/(?:successfully )?(?:sent|transferred) AED ?([0-9][0-9,.]*) to (?:the )?(.+?)(?:\.|, Your| Your| Please)/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),hint:'sent',merchant:'Sent to '+mlCap(m1[2].replace(/^bank account ending ?/i,'bank account ending '))}),def));
    else if((m1=t.match(/deposit of AED ?([0-9][0-9,.]*)/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),direction:'in',hint:'deposit',merchant:'Deposit into e& money'}),def));
    else if((m1=t.match(/received ([0-9][0-9,.]*) AED cash rewards from (.+?) with/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),direction:'in',hint:'reward',merchant:'Cash rewards from '+mlCap(m1[2])}),def));
    else if((m1=t.match(/received AED ?([0-9][0-9,.]*) from (.+?)(?: which|\.|,)/i)))out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),direction:'in',hint:'received',merchant:'From '+mlCap(m1[2])}),def));
    else if(/invoice/i.test(s)&&(m1=t.match(/Total incl\.? VAT:? ?AED ?([0-9][0-9,.]*)/i))){var pn=g(/Product Name:? ?(.+?) Transaction Date/i),inv=g(/invoice (AEDFS\/[0-9]+\/[A-Z0-9]+)/i),td=t.match(/Transaction Date:? ?([0-9]{2})-([0-9]{2})-([0-9]{4}) ([0-9]{1,2}):([0-9]{2}) ?([AP]M)?/i),tat=null;
      if(td){var hh=+td[4];if(td[6]&&/pm/i.test(td[6])&&hh<12)hh+=12;if(td[6]&&/am/i.test(td[6])&&hh===12)hh=0;tat=td[3]+'-'+td[2]+'-'+td[1]+'T'+String(hh).padStart(2,'0')+':'+td[5]+':00+04:00'}
      out.push(mlItem(Object.assign({},eb,{amount:mlNum(m1[1]),hint:'fee',merchant:(pn?mlCap(pn)+' fee':'e& money fee'),paid_at:tat||def.at,ref:inv?'eminv-'+inv:eb.ref}),def))}
    return out}
  return []}

/* v163: an email that seems to be about money but could not be read is shown in To review, never hidden */
function mlBlank(b){return !String(b||'').replace(/[\s\u00a0\u200b-\u200f\u2060\ufeff\u034f\u00ad]/g,'')}
function mlUnread(c){var s=String(c.merchant||'');if(/\b(otp|one.?time|code|log(?:ged)?.?in|password|e-?statement)\b/i.test(s))return false;
  var cur=/(?:Rs\.?|PKR\.?|AED) ?[0-9]/i.test(s);
  if(mlBlank(c.body))return cur||/\b(sent|got|received|paid|payment|transfer(?:red)?|transaction|debit(?:ed)?|credit(?:ed)?|withdr[a-z]+|deposit(?:ed)?|purchase|refund(?:ed)?|top-?up|invoice)\b/i.test(s);
  if(/(?:debit|credit) transaction of (?:PKR|Rs|AED)/i.test(String(c.body||'')))return true;
  return cur&&/\byou(?:'ve| have)? (?:sent|got|paid|received|withdrew)\b/i.test(s)}
function mlSender(f){f=String(f||'').toLowerCase();return /nayapay/.test(f)?'NayaPay':/ubl\.com/.test(f)?'UBL':/adib\.ae/.test(f)?'ADIB':/sib\.ae|sharjahislamic/.test(f)?'SIB':/eandmoney/.test(f)?'e& money':f.slice(0,60)}

/* ---------- the database step and the Gmail helper ---------- */
var MAIL_SQL="-- AEKSION v156: bank emails. The Gmail helper sends each new bank email here; AEKSION reads it and puts the payment in To review.\n-- Safe to run more than once.\nalter table public.captured_payments add column if not exists body text;\nalter table public.captured_payments add column if not exists currency text;\nalter table public.captured_payments add column if not exists balance numeric;\n\ncreate or replace function public.capture_mail(p_code text, p_id text, p_at timestamptz, p_from text, p_subject text, p_body text)\nreturns text language plpgsql security definer set search_path = public as $$\ndeclare u uuid; z boolean;\nbegin\n  select user_id, paused into u, z from public.capture_codes where code = p_code;\n  if u is null then raise exception 'bad code: check the code in Upload Payments'; end if;\n  if p_id is null or trim(p_id) = '' then return 'empty'; end if;\n  insert into public.captured_payments (user_id, amount, merchant, card, paid_at, source, ref, status, direction, hint, body)\n  values (u, null, left(coalesce(p_subject, ''), 120), left(coalesce(p_from, ''), 60), coalesce(p_at, now()), 'email', 'mail-' || left(p_id, 80),\n          case when z then 'declined' else 'new' end, 'ask', 'email', left(coalesce(p_body, ''), 6000))\n  on conflict (user_id, ref) do nothing;\n  return 'ok';\nend $$;\nrevoke all on function public.capture_mail(text, text, timestamptz, text, text, text) from public;\ngrant execute on function public.capture_mail(text, text, timestamptz, text, text, text) to anon, authenticated;\ncreate or replace function public.aek_mail_version() returns int language sql stable as $$ select 1 $$;\ngrant execute on function public.aek_mail_version() to authenticated;\nnotify pgrst, 'reload schema';";
var MAIL_FROM=['admin.ebanking@ubl.com.pk','service@nayapay.com','noreply@nayapay.com','adibsms@adib.ae','notification@sib.ae','SharjahIslamicBank@sib.ae','support@eandmoney.com','no-reply-invoice@eandmoney.com'];
/* the Gmail helper (Google Apps Script). It only reads bank emails from the senders above, and only ones that arrive after setup. */
function mailScript(code){return "// AEKSION Gmail helper. Sends new bank emails to your AEKSION To review list.\n// Paste this into a new project at script.google.com, then choose setup and press Run once.\nvar AEK = {url: '"+SUPABASE_URL+"', key: '"+SUPABASE_KEY+"', code: '"+code+"'};\nvar FROM = "+JSON.stringify(MAIL_FROM)+";\n\nfunction setup() {\n  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });\n  ScriptApp.newTrigger('aeksionCheck').timeBased().everyMinutes(5).create();\n  PropertiesService.getScriptProperties().setProperty('start', String(Date.now() - 60 * 60 * 1000));\n  aeksionCheck();\n}\n\nfunction aeksionCheck() {\n  var p = PropertiesService.getScriptProperties();\n  var start = +(p.getProperty('start') || Date.now()), seen = JSON.parse(p.getProperty('seen') || '[]');\n  var threads = GmailApp.search('from:(' + FROM.join(' OR ') + ') newer_than:3d', 0, 50);\n  threads.forEach(function (t) {\n    t.getMessages().forEach(function (m) {\n      var id = m.getId();\n      if (seen.indexOf(id) >= 0 || m.getDate().getTime() < start) return;\n      var r = UrlFetchApp.fetch(AEK.url + '/rest/v1/rpc/capture_mail', {\n        method: 'post', contentType: 'application/json', muteHttpExceptions: true,\n        headers: {apikey: AEK.key, Authorization: 'Bearer ' + AEK.key},\n        payload: JSON.stringify({p_code: AEK.code, p_id: id, p_at: m.getDate().toISOString(), p_from: m.getFrom(),\n                                 p_subject: m.getSubject(), p_body: textOf(m).slice(0, 6000)})\n      });\n      if (r.getResponseCode() < 300) seen.push(id);\n    });\n  });\n  p.setProperty('seen', JSON.stringify(seen.slice(-800)));\n}\n\n// Some banks leave the plain text empty (NayaPay). Then the words are taken from the designed email.\nfunction textOf(m) {\n  var clean = function (s) { return String(s || '').replace(/[\\u200b-\\u200f\\u2060\\ufeff\\u034f\\u00ad]/g, '').replace(/[\\s\\u00a0]+/g, ' ').trim(); };\n  var plain = m.getPlainBody() || '';\n  if (clean(plain).length >= 40) return plain;\n  var html = String(m.getBody() || '')\n    .replace(/<!--[\\s\\S]*?-->/g, ' ').replace(/<(style|script|head|title)\\b[\\s\\S]*?<\\/\\1>/gi, ' ').replace(/<[^>]*>/g, ' ')\n    .replace(/&(nbsp|zwnj|zwj|shy);/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '\"')\n    .replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); })\n    .replace(/&#([0-9]+);/g, function (a, d) { return String.fromCodePoint(+d); }).replace(/&amp;/gi, '&');\n  return clean(html) || plain;\n}\n"}

/* ---------- reading the emails that arrived ---------- */
var mailBusy=false;
async function mailCheckOk(){if(S.mailOk!=null)return S.mailOk;try{var r=await sb.rpc('aek_mail_version');S.mailOk=!r.error&&+r.data>=1}catch(e){S.mailOk=false}return S.mailOk}
function mlBankOf(c){var s=String(c&&c.card||'');return s.split(' ')[0]==='e&'?'e& money':s.split(' ')[0]}
async function mailRun(){if(mailBusy||!S.capOk||!sb)return;var todo=(S.cap||[]).filter(function(c){return c.source==='email'&&c.hint==='email'});mailBusy=true;
  try{
    /* once per opening, read again the emails that older versions hid as "not money" (v163: empty ones; v164: UBL's second kind) */
    if(!S.mailOld){var ob=await sb.from('captured_payments').select('*').eq('source','email').eq('status','declined').eq('hint','not money').limit(200);
      if(!ob.error){S.mailOld=true;todo=todo.concat((ob.data||[]).filter(function(c){try{return mailParse(c.card,c.merchant,c.body,c.paid_at).length||mlUnread(c)}catch(eR){return false}}))}}
    if(!todo.length)return;
    for(var i=0;i<todo.length;i++){var c=todo[i],items=[];try{items=mailParse(c.card,c.merchant,c.body,c.paid_at)}catch(e1){items=[]}
      items=items.filter(function(x){return x.amount>0});
      if(!items.length){if(mlUnread(c)){await sb.from('captured_payments').update({status:'new',hint:'unread',direction:'ask',card:mlSender(c.card)}).eq('id',c.id);continue}
        await sb.from('captured_payments').update({status:'declined',hint:'not money'}).eq('id',c.id);continue}
      for(var k=0;k<items.length;k++){var it=items[k],row={amount:it.amount,currency:it.currency,direction:it.direction,hint:it.hint,merchant:String(it.merchant||'').slice(0,120),card:String(it.card||'').slice(0,60),paid_at:it.paid_at||c.paid_at,balance:it.balance,status:'new'};/* a copy of a text is closed by capCloseCopies */
        if(k===0){var u=await sb.from('captured_payments').update(Object.assign({},row,it.ref?{ref:it.ref}:{})).eq('id',c.id).select('id');
          if(u.error&&it.ref){/* the same transaction number is already there: a second message for the same payment */var cp=Object.assign({},row,{status:'declined',hint:'copy:'+it.hint});u=await sb.from('captured_payments').update(Object.assign({ref:'dup-'+it.ref},cp)).eq('id',c.id).select('id');if(u.error)u=await sb.from('captured_payments').update(cp).eq('id',c.id).select('id')}}
        else{try{await sb.from('captured_payments').insert(Object.assign({user_id:S.session.user.id,source:'email',ref:it.ref||(c.ref+'-'+k)},row))}catch(e2){}}}}
    var r=await sb.from('captured_payments').select('*').eq('status','new').order('paid_at',{ascending:false}).limit(200);if(!r.error)S.cap=r.data||[]}
  catch(e){}finally{mailBusy=false}}

/* ---------- setup sheet ---------- */
async function openMailSetup(){showSheet('<h2>Bank emails</h2><p class="sm muted">Checking…</p>');var ok=await mailCheckOk();
  var intro='<p class="sm muted">Some banks email you for transfers and withdrawals: UBL (money you send in the UBL app), NayaPay (sent, received, ATM), ADIB (money you send), e& money (fees and some payments) and Sharjah Islamic (some transfers). A small helper in your Gmail sends those emails to <b>To review</b>, about every 5 minutes, even when your phone is off. Card and Apple Pay spending still comes from bank texts and Wallet.</p>';
  if(!ok){showSheet('<h2>Bank emails</h2>'+intro+'<p class="sm"><b>Step 1 of 2.</b> One small change in your database. Tap <b>Copy setup script</b>. Open Supabase, then SQL Editor, then New query, paste it and tap Run. Then tap <b>I did it</b>.</p><div class="err" id="ml-err" role="alert"></div><div class="actions"><button class="btn primary" data-act="ml-sql">Copy setup script</button><button class="btn" data-act="ml-retry">I did it</button><button class="btn" data-act="close">Close</button></div>');return}
  showSheet('<h2>Bank emails</h2>'+intro+'<p class="sm"><b>Step 2 of 2: on your laptop</b></p><ol class="sm cap-steps" style="padding-left:18px;line-height:1.55;margin:6px 0 10px"><li>Open AEKSION on your laptop and come to this screen (photo, Settings, Bank emails). Tap <b>Copy Gmail helper</b>.</li><li>Open <b>script.google.com</b>, signed in with the Gmail that gets your bank emails. Tap <b>New project</b>.</li><li>Delete what is in the box, paste, and tap the save icon.</li><li>At the top, choose <b>setup</b> and tap <b>Run</b>. Google asks for permission: choose your account, then <b>Advanced</b>, then <b>Go to project</b>, then <b>Allow</b>.</li><li>Done. New bank emails now appear in To review, marked "from email".</li></ol><div class="note info"><span><b>Already have the helper?</b> A newer one also reads emails with an empty text part, such as NayaPay\'s (fee, exact time, transaction number). On your laptop, tap <b>Copy Gmail helper</b>, open your <b>AEKSION Gmail helper</b> project at script.google.com, select everything in the box and delete it, paste, save, then choose <b>setup</b> and tap <b>Run</b>. Do not make a second project.</span></div><p class="sm muted">The helper only reads emails from your banks\' own addresses, and only new ones. It contains your secret code, so do not share it.</p><div class="actions"><button class="btn primary" data-act="ml-script">Copy Gmail helper</button><button class="btn" data-act="close">Close</button></div>')}
async function mailRetry(){S.mailOk=null;var ok=await mailCheckOk();if(ok){openMailSetup();toast('Done. Now step 2.')}else{var e=$('#ml-err');if(e)e.textContent='Not found yet. Run the script, wait a few seconds, then tap again.'}}
async function mailCopyScript(){var code=await capCode(false);if(!code){toast('Could not get your code. Check your internet.');return}capCopy(mailScript(code),'Gmail helper copied')}
Object.assign(ACT,{'ml-setup':function(){openMailSetup()},'ml-sql':function(){capCopy(MAIL_SQL,'Setup script copied. Now paste it in Supabase.')},'ml-retry':function(){mailRetry()},'ml-script':function(){mailCopyScript()}});
