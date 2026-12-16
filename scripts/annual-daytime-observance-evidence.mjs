// Offline evidence for Ganga Dashahara and Hala Shashthi.
// No source-year date participates in the selection.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,normalizeAnnualIndexedIntervals,completeDay} from "../festival-tithi-partitions.mjs";
import {reviewNightGeometry} from "./annual-autumn-night-evidence.mjs";
import {reviewGangaTenYogas} from "./annual-ganga-ten-yoga.mjs";
import {completeNakshatraWindow} from "./annual-shraddha-evidence.mjs";
const ms=Date.parse,iso=t=>new Date(t).toISOString();
const unique=rows=>[...new Set(rows.map(w=>w.date))];
const single=rows=>unique(rows).length===1?unique(rows)[0]:null;
function clip(w,d,from,to){
 const a=ms(d?.sunrise),b=ms(d?.sunset);
 if(!(a<b))return null;
 const start=Math.max(ms(w.start),Math.floor(a+(b-a)*from));
 const end=Math.min(ms(w.end),Math.floor(a+(b-a)*to));
 return start<end?{date:w.date,start:iso(start),end:iso(end)}:null;
}
// Nirnayasindhu and Dharmasindhu explicitly prefer the intercalary
// Jyeshtha. Incomplete or duplicate month evidence cannot choose a cycle.
export function gangaMonthChoice(cycles){
 const adhika=cycles.filter(c=>c.monthKind==="adhika");
 const regular=cycles.filter(c=>c.monthKind==="regular");
 if(cycles.some(c=>!c.monthKind)||adhika.length>1||regular.length>1)return null;
 return adhika.length===1?"adhika":regular.length===1?"regular":null;
}
function indexedFactor(rows,w,index){
 const normalized=normalizeAnnualIndexedIntervals(rows,27);
 const partition=completeNakshatraWindow(normalized,ms(w.start),ms(w.end));
 if(!partition)return {known:false,windows:[]};
 return {known:true,windows:partition.filter(r=>r.index===index).map(r=>({start:iso(r.start),end:iso(r.end)}))};
}

// Vratanirnayakalpavalli quoting Bhavishyottara: Friday preceding
// Shravana Purnima, including Purnima Friday itself. Sunrise-based
// Purnima end cutoff is a reviewed implementation, not an explicit
// exception from the cited verse.
export function reviewVaralakshmi(c,days){
 const held=reason=>({candidateDate:null,reason});
 if(c.monthKind!=="regular"||!c.windows.length)return held("regular-complete-purnima-required");
 const end=ms(c.windows.at(-1).end),last=c.windows.at(-1).date;
 const limit=ms(last),near=days.filter(d=>ms(d.date)>=limit-8*86400000&&ms(d.date)<=limit);
 if(near.length<9||!near.every((d,i)=>i===near.length-1||completeDay(d,near[i+1])))return held("incomplete-week-evidence");
 const fridays=near.filter(d=>new Date(d.date+"T12:00:00Z").getUTCDay()===5&&ms(d.sunrise)<end&&
  d.sunriseMasa==="श्रावण"&&d.tithis[0]?.index>=0&&d.tithis[0]?.index<=14);
 const day=fridays.at(-1);
 return day?{candidateDate:day.date,reason:"last-shravana-shukla-friday-through-purnima",sunriseTithiIndex:day.tithis[0].index}:held("no-confirmed-friday");
}
// Reference-inferred precedence: unique sunrise Ashtami; if it is
// absent at every sunrise, unique Pradosh Ashtami. Two sunrise dates or
// multiple/no Pradosh in a kshaya cycle remain unconfirmed.
export function selectJivitputrikaDate(sunriseDates,pradoshDates){
 const u=[...new Set(sunriseDates)],p=[...new Set(pradoshDates)];
 if(u.length===1)return {candidateDate:u[0],method:"unique-udaya"};
 if(u.length===0&&p.length===1)return {candidateDate:p[0],method:"kshaya-unique-pradosh"};
 return {candidateDate:null,method:"unconfirmed-precedence"};
}
export function reviewJivitputrika(c,days,byDate){
 const held=reason=>({pradosh:[],sunriseDates:[],candidateDate:null,paranaOptions:[],reason});
 if(c.monthKind!=="regular"||!c.windows.length)return held("complete-regular-ashtami-required");
 const geometry=reviewNightGeometry(c.windows,byDate);
 if(!geometry)return held("incomplete-local-night");
 const sunriseDates=geometry.sunrise.map(w=>w.date),pradoshDates=unique(geometry.pradosh);
 const udaya=single(geometry.sunrise),pradosh=single(geometry.pradosh);
 const end=ms(c.windows.at(-1).end);
 const options=[...new Set([...sunriseDates,...pradoshDates])].sort().map(date=>{
  const nextDate=iso(ms(date)+86400000).slice(0,10),d=byDate.get(nextDate);
  if(!d||!completeDay(d,byDate.get(iso(ms(nextDate)+86400000).slice(0,10))??{}))return {fastDate:date,parana:null};
  const start=Math.max(ms(d.sunrise),end),navami=d.tithis.find(t=>t.index===23&&ms(t.startTime)<=start&&start<ms(t.endTime));
  const finish=navami?Math.min(ms(navami.endTime),ms(d.sunset)):NaN;
  return {fastDate:date,parana:start<finish?{date:nextDate,start:iso(start),end:iso(finish),label:"daylight-navami-evidence-not-prescribed-parana-limit"}:null};
 });
 return {pradosh:geometry.pradosh,sunriseDates,udayaCandidateDate:udaya,pradoshCandidateDate:pradosh,
  ...selectJivitputrikaDate(sunriseDates,pradoshDates),paranaOptions:options,
  reason:"drik-reference-inferred-precedence-review-not-direct-text"};
}

export function reviewAnnualDaytimeObservances(annual,gangaEphemeris=null){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const raw=new Map(annual.dailyPanchang.map(d=>[d.date,d]));
 const cycles=reviewTithiWindowCycles(days,[["ganga","ज्येष्ठ",9],["hala","भाद्रपद",20],["varalakshmi","श्रावण",14],["jivitputrika","आश्विन",22]],(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
 const ganga=cycles.filter(c=>c.name==="ganga"),monthChoice=gangaMonthChoice(ganga);
 return cycles.map(c=>{
  const base={...c,selectedDate:null,publishable:false,status:"manual-review"};
  const windows=(from,to)=>c.windows.flatMap(w=>{const v=clip(w,byDate.get(w.date),from,to);return v?[v]:[];});
  const sunriseDates=c.windows.filter(w=>ms(w.start)===ms(byDate.get(w.date)?.sunrise)).map(w=>w.date);
  if(c.name==="varalakshmi")return {...base,varalakshmi:reviewVaralakshmi(c,days)};
  if(c.name==="jivitputrika")return {...base,jivitputrika:reviewJivitputrika(c,days,byDate)};
  if(c.name==="hala"){
   const madhyahna=windows(2/5,3/5);
   const fullMadhyahna=madhyahna.filter(w=>{
    const d=byDate.get(w.date),rise=ms(d.sunrise),day=ms(d.sunset)-rise;
    return ms(w.start)===Math.floor(rise+day*2/5)&&ms(w.end)===Math.floor(rise+day*3/5);
   });
   return {...base,sunriseDates,madhyahna,fullMadhyahna,udayaCandidateDate:single(sunriseDates.map(date=>({date}))),madhyahnaCandidateDate:single(madhyahna),
     reason:"regional-hala-shashthi-udaya-vs-madhyahna-review-primary-source-pending"};
  }
  const purvahna=windows(0,0.5),narrowPurvahna=windows(1/5,2/5);
  const factors=purvahna.map(w=>{
   const d=raw.get(w.date);
   const hasta=indexedFactor(d?.nakshatraIntervals,w,12);
   const vyatipata=indexedFactor(d?.yogaIntervals,w,16);
   // Tuesday/Wednesday are distinct textual variants, not two points.
   return {date:w.date,weekday:d?.weekday??null,wednesday:d?.weekday==="बुधवार",tuesday:d?.weekday==="मंगलवार",
    hasta,vyatipata,anandaWednesdayHasta:d?.weekday==="बुधवार"&&hasta.windows.length>0,
    // Remaining factors require interval-level evidence; no score from
    // a noon sign, daily label, or unknown value treated as false.
    completeTenYogaEvidence:false};
  });
  const eligible=monthChoice!==null&&c.monthKind===monthChoice;
  const candidate=eligible&&single(purvahna)&&single(purvahna)===single(narrowPurvahna)?single(purvahna):null;
  return {...base,preferredMonthKind:monthChoice,eligibleMonth:eligible,purvahna,narrowPurvahna,factors,ritualCandidateDate:candidate,
   independentTenYogaReview:eligible&&gangaEphemeris?reviewGangaTenYogas(c,days,gangaEphemeris):null,
   reason:!eligible?"intercalary-month-precedence-or-unconfirmed-month":!c.windows.length?"incomplete-cycle":candidate?"unique-purvahna-review":"dual-or-absent-purvahna-full-yoga-comparison-required"};
 });
}
export function daytimeObservanceComponent(event,title,rows){
 const label=String(event.hinduTithi??"");
 let name,ruleId;
 if(title==="गंगा दशहरा"&&/^(?:अधिक )?ज्येष्ठ शुक्ल दशमी(?:\s|$)/.test(label)){
  name="ganga";ruleId="ganga-dashahara-purvahna-adhika-yoga-review";
 }else if(["हलषष्ठी (ललही छठ)","हलषष्ठी (हरछठ)","हलषष्ठी","ललही छठ"].includes(title)&&/^(?:अधिक )?भाद्रपद कृष्ण षष्ठी(?:\s|$)/.test(label)){
  name="hala";ruleId="hala-shashthi-udaya-madhyahna-review";
 }else if(title==="वरलक्ष्मी व्रत"&&/^श्रावण शुक्ल /.test(label)){
  name="varalakshmi";ruleId="varalakshmi-last-friday-review";
 }else if(/^जीवित्पुत्रिका व्रत(?: \((?:जिउतिया|जितिया)\))?$/.test(title)&&label.startsWith("आश्विन कृष्ण ")&&label.includes("अष्टमी")){
  name="jivitputrika";ruleId="jivitputrika-pradosh-udaya-parana-review";
 }else return null;
 return {title,ruleId,occurrences:rows.filter(c=>c.name===name),selectedDate:null,publishable:false};
}
