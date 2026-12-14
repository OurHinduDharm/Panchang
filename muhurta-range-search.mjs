// Shared bounded date-range search. No hardcoded auspicious dates.
// This module returns selected rule matches, not a comprehensive muhurta.
import {addIsoCalendarDays,getWeekdayForIsoDate,getIsoDateInTimeZone} from "./location-timezone.mjs";
import {agricultureConditions} from "./agriculture-muhurta.mjs";
const MIN="2026-01-01",MAX="2040-12-31",ZONE="Asia/Kolkata";
const isDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
function validDate(d){if(!isDate(d)||d<MIN||d>MAX)throw new RangeError("Date outside 2026–2040");return d}
export function muhurtaSearchDates({mode,date,from,to}={}){
 if(mode==="custom"){validDate(from);validDate(to)}
 else{
  validDate(date);
  if(mode==="day")from=to=date;
  else if(mode==="week"){from=date;to=addIsoCalendarDays(date,6);if(to>MAX)to=MAX}
  else if(mode==="month"){from=date.slice(0,7)+"-01";const d=new Date(from+"T00:00:00Z");d.setUTCMonth(d.getUTCMonth()+1);to=addIsoCalendarDays(d.toISOString().slice(0,10),-1)}
  else if(mode==="year"){from=date.slice(0,4)+"-01-01";to=date.slice(0,4)+"-12-31"}
  else throw new RangeError("Unknown search mode");
 }
 const count=(Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z"))/86400000+1;
 if(!Number.isInteger(count)||count<1||count>366)throw new RangeError("Search up to 366 calendar days");
 return {from,to,count};
}
// Exact daylight partitions provided by the shared longitude engine.
// Unknown data does not become a no-match result.
function clip(rows,start,end,lo,hi){
 if(!Array.isArray(rows))throw new TypeError("Missing intervals");
 const a=[];
 for(const r of rows){
  if(!r||!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end||!Number.isInteger(r.index)||r.index<lo||r.index>hi)throw new RangeError("Invalid interval");
  if(r.end>start&&r.start<end)a.push({start:Math.max(start,r.start),end:Math.min(end,r.end),index:r.index});
 }
 a.sort((x,y)=>x.start-y.start);
 if(!a.length||a[0].start!==start||a.at(-1).end!==end||a.some((r,i)=>i&&(r.start!==a[i-1].end||r.index!==(a[i-1].index===hi?lo:a[i-1].index+1))))throw new RangeError("Incomplete coverage");
 return a;
}
export function selectedAgniDay({activity,date,sunrise,sunset,intervals}){
 validDate(date);
 if(!["agni-hindi-seed","agni-hindi-plough"].includes(activity))throw new RangeError("Unknown activity");
 const start=sunrise,end=sunset;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>86400000||getIsoDateInTimeZone(start,ZONE)!==date||getIsoDateInTimeZone(end,ZONE)!==date)throw new RangeError("Invalid local daylight");
 const weekday=getWeekdayForIsoDate(date),nak=clip(intervals?.nakshatras,start,end,0,26),windows=[],prohibited=[];
 if(activity==="agni-hindi-seed"){
  for(const n of nak){
   const c=agricultureConditions({nakshatra:n.index,weekday});
   const row={start:n.start,end:n.end,nakshatra:n.index};
   if(c.sowingStatus==="prescribed")windows.push(row);
   else if(c.sowingStatus==="prohibited")prohibited.push(row);
  }
 }else{
  const tithis=clip(intervals?.tithis,start,end,0,29),lagnas=clip(intervals?.lagnas,start,end,1,12);
  for(const n of nak)for(const t of tithis)for(const l of lagnas){
   const a=Math.max(n.start,t.start,l.start),b=Math.min(n.end,t.end,l.end);
   if(a>=b)continue;
   if(agricultureConditions({nakshatra:n.index,tithi:t.index,lagna:l.index,weekday}).ploughing==="matches")windows.push({start:a,end:b,nakshatra:n.index,tithi:t.index,lagna:l.index});
  }
 }
 windows.sort((a,b)=>a.start-b.start);
 return {status:"calculated",windows,prohibited,source:"Agni Purana 121.45–49, selected Hindi interpretation",scope:"partial-source-conditions",sunrise:start,sunset:end};
}
function normalizeDay(r,date){
 if(!r||r.status!=="calculated"||!Array.isArray(r.windows)||!Array.isArray(r.prohibited))return null;
 const start=r.sunrise,end=r.sunset;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end||getIsoDateInTimeZone(start,ZONE)!==date||getIsoDateInTimeZone(end,ZONE)!==date)return null;
 const all=[...r.windows,...r.prohibited].sort((a,b)=>a.start-b.start);
 if(all.some((w,i)=>!Number.isSafeInteger(w.start)||!Number.isSafeInteger(w.end)||w.start>=w.end||w.start<start||w.end>end||(i&&w.start<all[i-1].end)))return null;
 return {...r,windows:[...r.windows].sort((a,b)=>a.start-b.start),prohibited:[...r.prohibited].sort((a,b)=>a.start-b.start)};
}
// Inject day calculation and optional browser scheduling. No globals, no
// hidden async jobs. Abort propagates, and per-day errors remain unavailable.
export async function searchMuhurtaRange({range,calculateDay,signal,onProgress,yieldControl,after=null,firstOnly=false}={}){
 const {from,to,count}=muhurtaSearchDates(range);
 if(typeof calculateDay!=="function"||after!==null&&!Number.isSafeInteger(after)||firstOnly&&after===null)throw new TypeError("Explicit day provider and search threshold required");
 const check=()=>{if(signal?.aborted)throw new DOMException("Search cancelled","AbortError")};
 const days=[],unavailableDates=[],matches=[],prohibitions=[];let scanned=0;
 for(let date=from;date<=to;date=addIsoCalendarDays(date,1)){
  check();
  let day=null;
  try{day=normalizeDay(await calculateDay(date),date)}catch(error){if(error?.name==="AbortError")throw error}
  check();scanned++;
  if(!day){unavailableDates.push(date);days.push({date,status:"unavailable"})}
  else{
   const windows=day.windows.filter(w=>after===null||w.end>after);
   const prohibited=day.prohibited.filter(w=>after===null||w.end>after);
   for(const w of windows)matches.push({...w,date});
   for(const w of prohibited)prohibitions.push({...w,date});
   days.push({date,status:windows.length?"matches":prohibited.length?"prohibited-intervals":"no-match",matchCount:windows.length,prohibitedCount:prohibited.length});
  }
  onProgress?.({scanned,total:count,date});check();
  if(firstOnly&&matches.length)break;
  if(yieldControl&&scanned%4===0){await yieldControl();check()}
 }
 const candidate=matches[0]??null;
 const earlierUnknown=unavailableDates.some(d=>!candidate||d<=candidate.date);
 return {from,to,scanned,total:count,status:unavailableDates.length?"partial":"calculated",scope:"selected-source-conditions-only",
  matches:firstOnly?matches.slice(0,1):matches,prohibitions,days,unavailableDates,
  next:firstOnly&&candidate&&!earlierUnknown?{...candidate,phase:candidate.start<=after?"active":"upcoming"}:null,
  nextStatus:firstOnly?(earlierUnknown?"unresolved":candidate?"found":"none-in-range"):null};
}
