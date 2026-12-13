import {travelShoola,tradeNakshatra} from "./muhurta-source-rules.mjs";
import {getWeekdayForIsoDate,getIsoDateInTimeZone,addIsoCalendarDays} from "./location-timezone.mjs";
// Reuse verified sunrise-to-sunrise Panchaka partitions. Merge lagna/tithi
// boundaries that do not change the nakshatra; no noon-only approximation.
export function dailyTravelTrade({date,report}={}){
 const unavailable={status:"unavailable",rows:[]};
 if(report?.status!=="calculated"||!Array.isArray(report.rows)||!report.rows.length)return unavailable;
 try{
  const weekday=getWeekdayForIsoDate(date),rows=[];
  for(const [i,r] of report.rows.entries()){
   if(!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end||!Number.isInteger(r.nakshatra)||r.nakshatra<0||r.nakshatra>26)return unavailable;
   const previous=report.rows[i-1];
   if(previous&&(previous.end!==r.start||(r.nakshatra!==previous.nakshatra&&r.nakshatra!==(previous.nakshatra+1)%27)))return unavailable;
   const last=rows.at(-1);
   if(last?.nakshatra===r.nakshatra){last.end=r.end;continue}
   const nakshatra=r.nakshatra;
   const directions=Object.fromEntries(["E","S","W","N"].map(direction=>[direction,travelShoola({weekday,nakshatra,direction})]));
   rows.push({start:r.start,end:r.end,nakshatra,directions,buy:tradeNakshatra({nakshatra,activity:"buy"}),sell:tradeNakshatra({nakshatra,activity:"sell"})});
  }
  if(getIsoDateInTimeZone(rows[0].start,"Asia/Kolkata")!==date||getIsoDateInTimeZone(rows.at(-1).end,"Asia/Kolkata")!==addIsoCalendarDays(date,1)||rows.at(-1).end-rows[0].start>108000000)return unavailable;
  return {status:"calculated",weekday,rows};
 }catch{return unavailable}
}
