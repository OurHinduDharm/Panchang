import {panchakaWindows} from "./muhurta-source-rules.mjs";
import {getIsoDateInTimeZone,getWeekdayForIsoDate,addIsoCalendarDays} from "./location-timezone.mjs";
const unavailable=()=>({status:"unavailable",rows:[]});
/** Sunrise-based Hindu day. Both daylight and post-midnight periods retain
 * the weekday of their opening sunrise, not the civil weekday at midnight. */
export function dailyPanchakaReport({date,sunrise,nextSunrise,intervalProvider}={}){
 const start=sunrise,end=nextSunrise,zone="Asia/Kolkata";
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>108000000||typeof intervalProvider!=="function")return unavailable();
 try{
  if(getIsoDateInTimeZone(start,zone)!==date||getIsoDateInTimeZone(end,zone)!==addIsoCalendarDays(date,1))return unavailable();
  const p=intervalProvider({start,end,fields:["tithis","nakshatras","lagnas"]});
  return panchakaWindows({start,end,weekday:getWeekdayForIsoDate(date),tithis:p.tithis,nakshatras:p.nakshatras,lagnas:p.lagnas});
 }catch{return unavailable()}
}
