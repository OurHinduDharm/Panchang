// MC 2.16–17 and Satika/Piyushadhara. Distinct source profiles.
// Explicit chart inputs, no guessed planetary class or house convention.
const buy=new Set([0,13,14,21,23,26]);
const sell=new Set([1,2,8,10,15,19,24]);
const shop=new Set([0,3,4,7,11,12,13,16,20,25,26]);
export const SALE_PROFILES=Object.freeze(["nss-2016-eight-grahas","strict-nine-graha-research"]);
const grahas=["sun","moon","mars","mercury","jupiter","venus","saturn","rahu","ketu"];
// MC 2.16–17: explicit mutual exclusions and unlisted (middling in
// Piyushadhara) stars are distinct from chart-level failures.
export function tradeNakshatraPrescription(activity,nakshatra){
 if(!["buy","sell"].includes(activity))throw new RangeError("activity");
 if(!Number.isInteger(nakshatra)||nakshatra<0||nakshatra>26)return "unavailable";
 const favored=activity==="buy"?buy:sell, barred=activity==="buy"?sell:buy;
 return favored.has(nakshatra)?"favored":barred.has(nakshatra)?"prohibited":"unlisted";
}

const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const unavailable=()=>({status:"unavailable",rows:[],windows:[]});
export function tradeDecision({activity,nakshatra,tithi,weekday,lagna,abhijit=null,saleProfile=null,grahas:chart}={}){
 if(!["buy","sell","shop"].includes(activity))throw new RangeError("activity");
 if(!valid(nakshatra,0,26)||!valid(tithi,0,29)||!valid(weekday,0,6)||!valid(lagna,1,12))return {status:"unavailable",failed:[],missing:["panchanga"]};
 if(abhijit!==null&&typeof abhijit!=="boolean")throw new TypeError("abhijit");
 const failed=[],missing=[];
 const check=(condition,name)=>{if(!condition)failed.push(name)};
 if(activity==="buy"){
  check(buy.has(nakshatra),"nakshatra");
 }else{
  const rikta=[4,9,14].includes(tithi%15+1);
  check(!rikta,"rikta-tithi");check(lagna!==11,"aquarius-lagna");
  if(activity==="sell"){
   check(sell.has(nakshatra),"nakshatra");
   // Satika on MC 2.17 glosses sat-tithi as free from Rikta and Ama.
   check(tithi!==29,"amavasya");
   if(saleProfile===null)missing.push("sale-source-profile");
   else if(!SALE_PROFILES.includes(saleProfile))throw new RangeError("sale source profile");
   if(saleProfile==="nss-2016-eight-grahas")check([1,2,3,5,7,10,11,13].includes(tithi%15+1),"sale-source-tithi");
  }else{
   check(weekday!==2,"tuesday");
   if(!shop.has(nakshatra)&&abhijit!==true){if(abhijit===null)missing.push("abhijit");else failed.push("nakshatra")}
  }
  const complete=chart&&grahas.every(k=>valid(chart[k]?.house,1,12)&&["benefic","malefic"].includes(chart[k]?.nature));
  if(!complete)missing.push("planetary-houses-and-nature");
  else if((chart.ketu.house-chart.rahu.house+12)%12!==6)missing.push("node-opposition-whole-sign");
  else{
   // NSS 2016 sale profile is a separate institutional teaching source.
   // It names Rahu but not Ketu; never delete the full node pair from chart.
   const group=activity==="sell"&&saleProfile==="nss-2016-eight-grahas"?grahas.filter(k=>k!=="ketu"):grahas;
   const nature=k=>activity==="sell"&&saleProfile==="nss-2016-eight-grahas"&&k==="mercury"?"benefic":chart[k].nature;
   const benefics=group.filter(k=>nature(k)==="benefic");
   const malefics=group.filter(k=>nature(k)==="malefic");
   if(activity==="sell"){
    if(saleProfile!==null){
     check(benefics.length>0&&benefics.every(k=>[1,2,4,5,7,9,10].includes(chart[k].house)),"benefics-kendra-trikona");
     check(malefics.every(k=>[3,6,11].includes(chart[k].house)),"malefics-3-6-11");
    }
   }else{
    check(chart.moon.house===1&&chart.venus.house===1,"moon-venus-lagna");
    check(malefics.every(k=>![8,12].includes(chart[k].house)),"malefics-not-8-12");
    const remaining=benefics.filter(k=>k!=="moon"&&k!=="venus");
    check(remaining.length>0&&remaining.every(k=>[2,10,11].includes(chart[k].house)),"remaining-benefics-2-10-11");
   }
  }
 }
 return {source:activity==="sell"&&saleProfile==="nss-2016-eight-grahas"?"MC 2.17; NSS 2016, printed pp.18–19":"MC 2.17 Satika",
  saleProfile:activity==="sell"?saleProfile:null,status:failed.length?"not-matched":missing.length?"unavailable":"matched",failed,missing};
}
// Intersect already validated panchanga/planetary partitions. This adapter
// requires exact, contiguous chart intervals (including nature changes).
// It is intentionally not a sampled/noon chart generator.
export function tradeCompositeIntervals({activity,start,end,weekday,panchanga,charts,saleProfile=null}={}){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>108000000||!valid(weekday,0,6))return unavailable();
 const partition=rows=>Array.isArray(rows)&&rows.length&&rows[0]?.start===start&&rows.at(-1)?.end===end&&rows.every((r,i)=>r&&Number.isSafeInteger(r.start)&&Number.isSafeInteger(r.end)&&r.start<r.end&&(!i||rows[i-1].end===r.start));
 if(!partition(panchanga)||(activity!=="buy"&&!partition(charts)))return unavailable();
 const edges=[...new Set([start,end,...panchanga.map(r=>r.end),...(activity==="buy"?[]:charts.map(r=>r.end))])].sort((a,b)=>a-b),rows=[],windows=[];
 for(let i=0;i<edges.length-1;i++){
  const a=edges[i],b=edges[i+1],p=panchanga.find(r=>r.start<=a&&r.end>=b),c=activity==="buy"?null:charts.find(r=>r.start<=a&&r.end>=b);
  if(!p||(activity!=="buy"&&!c))return unavailable();
  const r=tradeDecision({activity,nakshatra:p.nakshatra,tithi:p.tithi,lagna:p.lagna,weekday,saleProfile,abhijit:c?.abhijit??null,grahas:c?.grahas});
  rows.push({start:a,end:b,...r});
  if(r.status==="matched"){const prev=windows.at(-1);if(prev?.end===a)prev.end=b;else windows.push({start:a,end:b})}
 }
 return {status:rows.some(r=>r.status==="unavailable")?"partial":"calculated",rows,windows};
}

import {kunaNavamshaStatus} from "./muhurta-engine/panchanga-defects.mjs";

// MC 1.34–45 evidence from the common engine. This is a separate
// research screen, not a declaration that every trade rite uses it.
export function tradeGeneralScreen(row,activity="buy"){
 const failed=[],missing=[],relieved=[],scopeBlockers=[];
 const scopeReview=key=>{missing.push(key);scopeBlockers.push(key)};
 const chart=row?.grahas;
 const d9Complete=chart&&grahas.every(k=>valid(chart[k]?.house,1,12)&&valid(chart[k]?.navamshaHouse,1,12)&&["benefic","malefic"].includes(chart[k]?.nature));
 if(!d9Complete)missing.push("mc1.32-chart-and-navamsa");
 else if((chart.ketu.house-chart.rahu.house+12)%12!==6)missing.push("mc1.32-node-opposition");
 else{
  if(chart.moon.house===1){
   if(activity==="shop")scopeReview("mc1.32-moon-vipani-reconciliation");
   // Preserve the existing strict interpretation for a malefic Moon.
   if(activity!=="shop"||chart.moon.nature!=="benefic")failed.push("mc1.32-moon-in-lagna");
  }
  for(const k of grahas.filter(k=>k!=="moon"&&chart[k].nature==="malefic")){
   if(chart[k].house===1)failed.push("mc1.32-malefic-in-lagna-"+k);
  }
  if(chart.moon.navamshaHouse===1)failed.push("mc1.32-moon-in-navamsha-lagna");
  for(const k of grahas.filter(k=>k!=="moon"&&chart[k].nature==="malefic")){
   if(chart[k].navamshaHouse===1)failed.push("mc1.32-malefic-in-navamsha-lagna-"+k);
  }
 }
 const kuna=kunaNavamshaStatus({navamshaRashi:row?.lagna?.navamshaRashi,
  moonNature:chart?.moon?.nature,mercuryNature:chart?.mercury?.nature});
 if(kuna.status==="malefic")failed.push("mc1.32-kuna-navamsa-"+kuna.lord);
 else if(kuna.status==="unresolved")missing.push("mc1.32-kuna-navamsa-"+(kuna.reason??"unknown"));
 // Printed Piyushadhara p.26 event buffers are not yet tied to complete
 // eclipse/utpata/graha-yuddha evidence or the commercial task exceptions.
 scopeReview("mc1.32-event-buffer-scope");
 if(row?.yoga?.barred===true)failed.push("nitya-yoga");
 else if(row?.yoga?.barred!==false)missing.push("nitya-yoga");
 const bhadra=row?.decision?.bhadra;
 if(bhadra?.state==="avoid")failed.push("bhadra");
 else if(bhadra?.state==="relief"){relieved.push("bhadra-"+(bhadra.reason??"relief"));failed.push("bhadra-relief-urgent-only");}
 else if(bhadra?.state!=="absent")missing.push("bhadra");
 if(["partial","unresolved"].includes(row?.bhadraResearch?.status))missing.push("bhadra-detailed-boundaries-unresolved");
 const calendar=row?.calendar;
 if(!calendar)missing.push("general-calendar-context");
 else{
  if(row?.limbs?.tithi===30)failed.push("amavasya");
  else if(!Number.isInteger(row?.limbs?.tithi))missing.push("tithi");
  if(calendar.mahapata)failed.push("mahapata-"+calendar.mahapata.toLowerCase());
  else if(calendar.mahapata!==null)missing.push("mahapata");
  if(calendar.kshaya===true){
   if([1,4,7,10].includes(row?.grahas?.jupiter?.house))relieved.push("tithi-kshaya-jupiter-kendra");
   else failed.push("tithi-kshaya");
  }else if(calendar.kshaya!==false)missing.push("tithi-kshaya");
  if(calendar.vriddhi===true){
   if([1,4,7,10].includes(row?.grahas?.mercury?.house))relieved.push("tithi-vriddhi-mercury-kendra");
   else failed.push("tithi-vriddhi");
  }else if(calendar.vriddhi!==false)missing.push("tithi-vriddhi");
  const monthKind=calendar.masa?.kind;
  if(monthKind==="adhika"||monthKind==="kshaya")failed.push("month-"+monthKind);
  else if(monthKind!=="ordinary")missing.push("month-kind");
 }
 if(row?.durmuhurta)scopeReview("durmuhurta-trade-scope-review");
 if(row?.mc132Buffer)failed.push("mc1.32-"+row.mc132Buffer.kind+"-midpoint-20-palas");
 if(row?.dailyDefect)failed.push("mc1.38-39-day-slot-"+row.dailyDefect.ordinal);
 if(row?.pakshaRandhra)failed.push("mc1.36-randhra-tithi-"+row.pakshaRandhra.ordinal);
 if(row?.pakshaRandhraUnresolved===true)missing.push("mc1.36-exact-tithi-start");
 const vedha=row?.decision?.vedha;
 if(vedha&&(vedha.blocked?.length||vedha.uncertain?.length))scopeReview("sapta-shalaka-trade-scope-review");
 // Diagnostic only: distinguish an observed modeled-rule failure from
 // missing chart evidence and unresolved applicability. Never infer approval.
 const evidenceMissing=missing.filter(key=>!scopeBlockers.includes(key));
 const evaluatedStatus=failed.length?"not-matched":evidenceMissing.length?"unavailable":"matched";
 return {source:"MC 1.32–45; Piyushadhara commentary",status:failed.length?"not-matched":missing.length?"unavailable":"matched",failed,missing,relieved,scopeBlockers,evidenceMissing,evaluatedStatus};
}
function intersectGeneral(rows,sourceRows,activity="buy"){
 const windows=[],provisionalWindows=[];
 const evidence=rows.map((row,i)=>{
  const source=sourceRows[i];
  const general=source?.start===row.start&&source?.end===row.end?tradeGeneralScreen(source,activity):tradeGeneralScreen(null,activity);
  const combinedStatus=[row.status,general.status].includes("not-matched")?"not-matched":
   [row.status,general.status].includes("unavailable")?"unavailable":row.status;
  if(combinedStatus==="matched"){
   const prev=windows.at(-1);
   if(prev?.end===row.start)prev.end=row.end;else windows.push({start:row.start,end:row.end});
  }
  const evaluatedCombinedStatus=[row.status,general.evaluatedStatus].includes("not-matched")?"not-matched":
   [row.status,general.evaluatedStatus].includes("unavailable")?"unavailable":"matched";
  if(evaluatedCombinedStatus==="matched"){
   const prev=provisionalWindows.at(-1);
   if(prev?.end===row.start)prev.end=row.end;else provisionalWindows.push({start:row.start,end:row.end});
  }
  return {...row,general,combinedStatus,evaluatedCombinedStatus};
 });
 return {rows:evidence,windows,provisionalWindows,status:evidence.some(r=>r.combinedStatus==="unavailable")?"partial":"calculated"};
}

// Research integration with the shared astronomical engine. "buy" selects
// its existing geometry partition; its decision is NOT a sale/shop filter.
// These are source-specific windows, not complete elective clearance.
export function tradeCompositeDay(engine,date,{activity,saleProfile=null}={}){
 if(!["buy","sell","shop"].includes(activity))throw new RangeError("activity");
 const day=engine.day(date,{activity:"buy",includeMuhurtaCalendarEvidence:true,lagnaNavamsha:true});
 const {start,end,weekday,rows}=day;
 const panchanga=rows.map(r=>({start:r.start,end:r.end,tithi:r.tithi,nakshatra:r.nakshatra,lagna:r.lagna?.rashi}));
 const charts=rows.map(r=>({start:r.start,end:r.end,grahas:r.grahas,abhijit:r.grahas?.moon?.abhijit??null}));
 const result=tradeCompositeIntervals({activity,saleProfile,start,end,weekday,panchanga,charts});
 const generalResearch=result.status==="unavailable"?{rows:[],windows:[],provisionalWindows:[],status:"unavailable"}:intersectGeneral(result.rows,rows,activity);
 return {...result,generalResearch,date,activity,saleProfile:activity==="sell"?saleProfile:null,start,end,weekday,
  observer:day.observer,provenance:day.provenance,nodeModel:day.nodeModel,timeSource:day.timeSource,
  scope:"trade-source-conditions-only",activityScope:activity==="shop"?"vipani-trade-in-shop":activity==="buy"?"general-purchase":"general-sale",publicationApproved:false};
}
