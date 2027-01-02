// Public release policy: known source-specific results only.
// No unknown or pending ritual condition is silently converted to approval.
import {searchMuhurtaRange} from "./muhurta-range-search.mjs";
import {kamyaHomaMuhurta} from "./shubh-homa-core.mjs";
import {isPublicMuhurtaActivity} from "./shubh-muhurta-categories.mjs";
import {getIsoDateInTimeZone,addIsoCalendarDays,getWeekdayForIsoDate} from "./location-timezone.mjs";
const ZONE="Asia/Kolkata";
const unavailable=reason=>({status:"unavailable",windows:[],prohibited:[],...(reason?{reason}:{})});
const BHADRA_RESIDENCE_UNRESOLVED="bhadra-residence-opinion-unresolved";
function combine(rows){
 const out=[];
 for(const r of rows){const prev=out.at(-1);if(prev?.end===r.start)prev.end=r.end;else out.push({start:r.start,end:r.end})}
 return out;
}
export function publicPurchaseDay(day,expectedDate){
 if(!completeSunriseDay(day,expectedDate))return unavailable();
 const matches=[],prohibited=[];
 let bhadraResidenceUnresolved=false;
 for(const r of day.rows){
  if(!r.decision||!Array.isArray(r.decision.pending)||!Array.isArray(r.decision.missing)||!Array.isArray(r.decision.failed))return unavailable();
  const d=r.decision;
  if(d.status==="excluded"){prohibited.push(r);continue}
  if(d.pending.length)return unavailable();
  // Unlisted purchase stars have no prescription in MC 2.16.
  // That is distinct from unknown astronomical or personal data.
  if(d.status==="unresolved"&&d.missing.length===1&&d.missing[0]==="buy-star-not-specified")continue;
  // Preserve the existing fail-closed result. Distinguish a known source
  // disagreement from missing calculation data without publishing any slot.
  if(d.status==="unresolved"&&!d.failed.length&&d.missing.includes(BHADRA_RESIDENCE_UNRESOLVED)&&
     d.missing.every(id=>[BHADRA_RESIDENCE_UNRESOLVED,"buy-star-not-specified"].includes(id))){
   bhadraResidenceUnresolved=true;
   continue;
  }
  if(d.status!=="matched"||d.missing.length||d.failed.length)return unavailable();
  matches.push(r);
 }
 // Only identify a source dispute after checking every nonexcluded row.
 if(bhadraResidenceUnresolved)return unavailable(BHADRA_RESIDENCE_UNRESOLVED);
 return {status:"calculated",sunrise:day.sunrise,sunset:day.sunset,windows:combine(matches),prohibited:combine(prohibited)};
}
function nakshatraParts(rows){
 if(!Array.isArray(rows)||!rows.length)return null;
 const out=[];
 let previous=null;
 for(const r of rows){
  if(!r||!Number.isInteger(r.index)||r.index<0||r.index>107||
     !Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end)return null;
  // Sun and Moon come from forward-only 108-part solar/lunar partitions.
  // Check continuity BEFORE coalescing quarters into 27 nakshatras:
  // a skipped, repeated or reversed quarter inside a star can otherwise
  // disappear during coalescing and wrongly certify a complete window.
  if(previous&&(r.start!==previous.end||r.index!==(previous.index+1)%108))return null;
  const index=Math.floor(r.index/4),last=out.at(-1);
  if(last?.index===index&&last.end===r.start)last.end=r.end;
  else out.push({start:r.start,end:r.end,index});
  previous=r;
 }
 return out;
}
// Both public activities require complete, ordered local solar boundaries
// and a contiguous sunrise-to-next-sunrise partition. Invalid rows fail closed.
function completeSunriseDay(day,expectedDate){
 if(!day||day.activity!=="buy"||!Array.isArray(day.rows)||!day.rows.length||
    ![day.start,day.end,day.sunrise,day.sunset,day.nextSunrise].every(Number.isSafeInteger)||
    day.start!==day.sunrise||day.end!==day.nextSunrise||
    !(day.start<day.sunset&&day.sunset<day.end)||day.end-day.start>108000000||
    day.rows[0]?.start!==day.start||day.rows.at(-1)?.end!==day.nextSunrise)return false;
 // The selected day is the opening IST sunrise date, even in the night row.
 // A coherent but stale provider day is not evidence for the requested date.
 try{
  const date=getIsoDateInTimeZone(day.sunrise,ZONE);
  if((expectedDate!==undefined&&date!==expectedDate)||(day.date!==undefined&&date!==day.date)||
     getIsoDateInTimeZone(day.sunset,ZONE)!==date||
     getIsoDateInTimeZone(day.nextSunrise,ZONE)!==addIsoCalendarDays(date,1))return false;
 }catch{return false}
 return day.rows.every((row,i)=>row&&Number.isSafeInteger(row.start)&&
  Number.isSafeInteger(row.end)&&row.end>row.start&&
  (!i||day.rows[i-1].end===row.start));
}
function completeHomaSunriseDay(day,expectedDate){
 // Agnivasa uses the first row's sunrise tithi and civil weekday.
 return completeSunriseDay(day,expectedDate)&&day.weekday===getWeekdayForIsoDate(getIsoDateInTimeZone(day.sunrise,ZONE))&&
  day.rows.every(row=>Number.isInteger(row.tithi)&&row.tithi>=0&&row.tithi<=29);
}
export function publicHomaDay(day,expectedDate){
 if(!completeHomaSunriseDay(day,expectedDate))return unavailable();
 const result=kamyaHomaMuhurta({start:day.start,end:day.end,sunNakshatras:nakshatraParts(day.parts?.Sun),nakshatras:nakshatraParts(day.parts?.Moon),sunriseTithi:day.rows[0].tithi,weekday:day.weekday});
 if(result.status!=="calculated")return unavailable();
 return {status:"calculated",sunrise:day.sunrise,sunset:day.sunset,windows:result.windows,prohibited:combine(result.rows.filter(r=>!r.eligible))};
}
export function publicMuhurtaDay(engine,date,activity){
 if(!isPublicMuhurtaActivity(activity))throw new RangeError("Activity not approved for public search");
 const day=engine.day(date,{activity:"buy"});
 return activity==="buy"?publicPurchaseDay(day,date):publicHomaDay(day,date);
}
export function searchPublicMuhurta({engine,activity,range,...controls}){
 if(!isPublicMuhurtaActivity(activity))throw new RangeError("Activity not approved");
 const bhadraUnresolvedDates=[];
 return searchMuhurtaRange({...controls,range,calculateDay:date=>{
  const d=publicMuhurtaDay(engine,date,activity);
  if(d.status!=="calculated"){
   if(d.reason===BHADRA_RESIDENCE_UNRESOLVED)bhadraUnresolvedDates.push(date);
   return null;
  }
  const clip=rows=>rows.filter(r=>r.start<d.sunset).map(r=>({...r,end:Math.min(r.end,d.sunset)}));
  return {...d,windows:clip(d.windows),prohibited:clip(d.prohibited)};
 }}).then(result=>({...result,bhadraUnresolvedDates}));
}
