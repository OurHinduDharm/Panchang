// Public release policy: known source-specific results only.
// No unknown or pending ritual condition is silently converted to approval.
import {searchMuhurtaRange} from "./muhurta-range-search.mjs";
import {kamyaHomaMuhurta} from "./shubh-homa-core.mjs";
import {isPublicMuhurtaActivity} from "./shubh-muhurta-categories.mjs";
const unavailable=()=>({status:"unavailable",windows:[],prohibited:[]});
function combine(rows){
 const out=[];
 for(const r of rows){const prev=out.at(-1);if(prev?.end===r.start)prev.end=r.end;else out.push({start:r.start,end:r.end})}
 return out;
}
export function publicPurchaseDay(day){
 if(!day||!Array.isArray(day.rows)||!day.rows.length||day.activity!=="buy"||!Number.isSafeInteger(day.start)||!Number.isSafeInteger(day.end)||day.start!==day.sunrise||day.end!==day.nextSunrise||day.rows[0].start!==day.start||day.rows.at(-1).end!==day.end)return unavailable();
 const matches=[],prohibited=[];
 for(const [i,r] of day.rows.entries()){
  if(!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.end<=r.start||(i&&day.rows[i-1].end!==r.start)||!r.decision||!Array.isArray(r.decision.pending)||!Array.isArray(r.decision.missing)||!Array.isArray(r.decision.failed))return unavailable();
  const d=r.decision;
  if(d.status==="excluded"){prohibited.push(r);continue}
  if(d.pending.length)return unavailable();
  // Unlisted purchase stars have no prescription in MC 2.16.
  // That is distinct from unknown astronomical or personal data.
  if(d.status==="unresolved"&&d.missing.length===1&&d.missing[0]==="buy-star-not-specified")continue;
  if(d.status!=="matched"||d.missing.length||d.failed.length)return unavailable();
  matches.push(r);
 }
 return {status:"calculated",sunrise:day.sunrise,sunset:day.sunset,windows:combine(matches),prohibited:combine(prohibited)};
}
function nakshatraParts(rows){
 if(!Array.isArray(rows)||!rows.length)return null;
 const out=[];
 for(const r of rows){if(!Number.isInteger(r.index)||r.index<0||r.index>107)return null;const index=Math.floor(r.index/4),last=out.at(-1);if(last?.index===index&&last.end===r.start)last.end=r.end;else out.push({start:r.start,end:r.end,index})}
 return out;
}
function completeHomaSunriseDay(day){
 if(!day||day.activity!=="buy"||!Array.isArray(day.rows)||!day.rows.length||
    ![day.start,day.end,day.sunrise,day.sunset,day.nextSunrise].every(Number.isSafeInteger)||
    day.start!==day.sunrise||day.end!==day.nextSunrise||
    !(day.start<day.sunset&&day.sunset<day.end)||
    day.rows[0].start!==day.sunrise||day.rows.at(-1).end!==day.nextSunrise||
    !Number.isInteger(day.weekday)||day.weekday<0||day.weekday>6)return false;
 // Agnivasa is evaluated from the tithi at sunrise. A partial first row,
 // a gap, or a malformed tithi must not be mistaken for that sunrise tithi.
 return day.rows.every((row,i)=>row&&Number.isSafeInteger(row.start)&&
  Number.isSafeInteger(row.end)&&row.end>row.start&&
  Number.isInteger(row.tithi)&&row.tithi>=0&&row.tithi<=29&&
  (!i||day.rows[i-1].end===row.start));
}
export function publicHomaDay(day){
 if(!completeHomaSunriseDay(day))return unavailable();
 const result=kamyaHomaMuhurta({start:day.start,end:day.end,sunNakshatras:nakshatraParts(day.parts?.Sun),nakshatras:nakshatraParts(day.parts?.Moon),sunriseTithi:day.rows[0].tithi,weekday:day.weekday});
 if(result.status!=="calculated")return unavailable();
 return {status:"calculated",sunrise:day.sunrise,sunset:day.sunset,windows:result.windows,prohibited:combine(result.rows.filter(r=>!r.eligible))};
}
export function publicMuhurtaDay(engine,date,activity){
 if(!isPublicMuhurtaActivity(activity))throw new RangeError("Activity not approved for public search");
 const day=engine.day(date,{activity:"buy"});
 return activity==="buy"?publicPurchaseDay(day):publicHomaDay(day);
}
export function searchPublicMuhurta({engine,activity,range,...controls}){
 if(!isPublicMuhurtaActivity(activity))throw new RangeError("Activity not approved");
 return searchMuhurtaRange({...controls,range,calculateDay:date=>{
  const d=publicMuhurtaDay(engine,date,activity);
  if(d.status!=="calculated")return null;
  const clip=rows=>rows.filter(r=>r.start<d.sunset).map(r=>({...r,end:Math.min(r.end,d.sunset)}));
  return {...d,windows:clip(d.windows),prohibited:clip(d.prohibited)};
 }});
}
