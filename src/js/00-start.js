
(function(){
'use strict';
var SUPABASE_URL='https://gpkvelmrzalwoqvohdiz.supabase.co';
var SUPABASE_KEY='sb_publishable_MshnqXWqd8CPK4dUlLnJ_g_e8yth5Ta';

var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var r2=function(x){return Math.round((+x+Number.EPSILON)*100)/100};
var today=function(){return new Date().toLocaleDateString('en-CA')};
var num=function(s){var t=String(s==null?'':s).trim();if(t.indexOf('.')<0&&t.indexOf(',')>=0&&!/^-?\d{1,3}(,\d{3})+$/.test(t))t=t.replace(',','.');var v=parseFloat(t.replace(/,/g,''));return isFinite(v)?v:NaN};
var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
function shiftMonth(ym,n){var p=ym.split('-').map(Number);var d=new Date(p[0],p[1]-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
var fmtMonth=function(m){var p=m.split('-');return new Date(+p[0],+p[1]-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'})};
var fmtDay=function(d){var p=d.split('-');return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};

var APP_VERSION='2026-12-30.179';
var sb=null;
var S={session:null,settings:null,accounts:[],cats:[],tx:[],invs:[],assets:[],debts:[],snaps:[],funds:[],fmoves:[],budgets:[],splits:[],loans:[],lpay:[],lex:[],lrc:[],xOk:true,recs:[],recsOk:true,rp:'month',ra:today().slice(0,7),loansOk:true,ptab:'funds',pm:'unit',cm:'unit',wtab:'networth',imode:'own',updateReady:null,ready:false,view:'home',month:today().slice(0,7),kind:'all',q:'',form:null,err:null,showArchived:false,failedPins:0};
var base=function(){return (S.settings&&S.settings.base_currency)||'AED'};
/* v159: any currency. The first ones are the common ones, the rest are A to Z */
var CURRENCIES='AED PKR SAR USD EUR GBP INR QAR KWD BHD OMR TRY AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB FJD FKP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN PGK PHP PLN PYG RON RSD RUB RWF SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TTD TWD TZS UAH UGX UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW ZWG'.split(' '),CUR_TOP=12;

