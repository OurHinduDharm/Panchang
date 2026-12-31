// Source-specific interval adapter, independent of the astronomy provider.
// Daylight only, local civil date, India. Source variants never combined.
import {agricultureSourceFields,evaluateAgricultureSource} from "./agriculture-source-profiles.mjs";
import {getIsoDateInTimeZone,getWeekdayForIsoDate} from "./location-timezone.mjs";
const ZONE="Asia/Kolkata";
const limits={nakshatras:[0,26],tithis:[0,29],lagnas:[1,12],yogas:[0,26],karanaHalves:[0,59]};
function partition(rows,start,end,field){
 const [lo,hi]=limits[field];
 if(!Array.isArray(rows))throw new TypeError("Missing "+field);
 const p=[];
 for(const r of rows){
  if(!r||!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end||!Number.isInteger(r.index)||r.index<lo||r.index>hi)throw new RangeError("Invalid "+field);
  if(r.start<end&&r.end>start)p.push({start:Math.max(start,r.start),end:Math.min(end,r.end),index:r.index});
 }
 p.sort((a,b)=>a.start-b.start);
 if(!p.length||p[0].start!==start||p.at(-1).end!==end||p.some((r,i)=>i&&(r.start!==p[i-1].end||r.index!==(p[i-1].index===hi?lo:p[i-1].index+1))))throw new RangeError("Incomplete "+field);
 return p;
}
/** All intervals classified. A pending source criterion cannot generate a
 * prescribed window. No interpolation of missing or overlapping inputs. */
export function agricultureSourceDay({id,date,sunrise,sunset,intervals}={}){
 const fields=agricultureSourceFields(id),start=sunrise,end=sunset;
 const unavailable={status:"unavailable",windows:[],prohibited:[],incomplete:[],notSpecified:[]};
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end||end-start>86400000)return unavailable;
 const weekday=getWeekdayForIsoDate(date);
 if(getIsoDateInTimeZone(start,ZONE)!==date||getIsoDateInTimeZone(end,ZONE)!==date)return unavailable;
 const partitions={};
 try{for(const f of fields)partitions[f]=partition(intervals?.[f],start,end,f)}catch{return unavailable}
 const edges=[...new Set([start,end,...Object.values(partitions).flatMap(p=>p.flatMap(r=>[r.start,r.end]))])].sort((a,b)=>a-b);
 const windows=[],prohibited=[],incomplete=[],notSpecified=[],rows=[];
 for(let i=1;i<edges.length;i++){
  const a=edges[i-1],b=edges[i];
  const index=f=>partitions[f]?.find(r=>r.start<=a&&r.end>=b)?.index??null;
  const context={nakshatra:index("nakshatras"),tithi:index("tithis"),lagna:index("lagnas"),yoga:index("yogas"),karanaHalf:index("karanaHalves"),weekday};
  const verdict=evaluateAgricultureSource(id,context);
  const row={start:a,end:b,...context,...verdict};
  rows.push(row);
  (verdict.status==="prescribed"?windows:verdict.status==="prohibited"?prohibited:verdict.status==="incomplete"?incomplete:notSpecified).push(row);
 }
 return {status:"calculated",scope:"source-profile-only",source:rows[0].source,sunrise:start,sunset:end,rows,windows,prohibited,incomplete,notSpecified};
}
