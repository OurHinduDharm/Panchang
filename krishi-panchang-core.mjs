import {agricultureConditions,agricultureDayWindows} from "./agriculture-muhurta.mjs";
import {getWeekdayForIsoDate} from "./location-timezone.mjs";
const ms=v=>v==null?NaN:+new Date(v);
const unavailable=()=>({status:"unavailable",rows:[]});
/** Daylight-only view of the selected source profile. Preserve upstream
 * one-minute transition gaps as explicitly unresolved, never extend a star.
 * Any other gap, overlap, wrong index sequence or missing edge fails closed.
 */
export function agricultureDailyReport(p,date){
 const weekday=getWeekdayForIsoDate(date),rise=ms(p?.sunrise),set=ms(p?.sunset);
 if(!Number.isFinite(rise)||!Number.isFinite(set)||rise>=set||!Array.isArray(p?.nakshatras))return unavailable();
 const rows=[];
 for(const n of p.nakshatras){
  const a=ms(n?.startTime),b=ms(n?.endTime);
  if(!Number.isInteger(n?.index)||n.index<0||n.index>26||!Number.isFinite(a)||!Number.isFinite(b)||a>=b)return unavailable();
  if(a<set&&b>rise)rows.push({start:Math.max(a,rise),end:Math.min(b,set),nakshatra:n.index});
 }
 rows.sort((a,b)=>a.start-b.start);
 if(!rows.length||rows[0].start!==rise||rows.at(-1).end!==set)return unavailable();
 const result=[];
 let partial=false;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],prev=rows[i-1];
  if(prev){
   if(r.nakshatra!==(prev.nakshatra+1)%27)return unavailable();
   const gap=r.start-prev.end;
   if(gap!==0&&gap!==60000)return unavailable();
   if(gap===60000){
    partial=true;
    result.push({start:prev.end,end:r.start,nakshatra:null,general:null,sowingStatus:[2,6].includes(weekday)?"prohibited":"unresolved"});
   }
  }
  const c=agricultureConditions({nakshatra:r.nakshatra,weekday});
  result.push({...r,general:c.general,sowingStatus:c.sowingStatus});
 }
 if(!partial&&agricultureDayWindows({sunrise:p.sunrise,sunset:p.sunset,nakshatras:p.nakshatras,weekday}).status!=="calculated")return unavailable();
 return {status:partial?"partial":"calculated",rows:result,rise,set,weekday};
}
