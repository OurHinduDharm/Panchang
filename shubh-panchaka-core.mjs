import {panchakaWindows} from "./muhurta-source-rules.mjs";
import {getIsoDateInTimeZone,getWeekdayForIsoDate,addIsoCalendarDays} from "./location-timezone.mjs";
const unavailable=()=>({status:"unavailable",rows:[]});
// Recover the requested civil day's sunrise without borrowing another day.
// Noon is the normal anchor; some Panchang payloads are incomplete or stale.
export function recoverLocalSunrise(date,calculateAt){
 const zone="Asia/Kolkata";
 if(typeof date!=="string"||typeof calculateAt!=="function")return null;
 for(const hour of [12,6,18]){
  try{
   const raw=calculateAt(date,hour)?.sunrise;
   if(raw==null||!(raw instanceof Date||typeof raw==="string"||typeof raw==="number"))continue;
   const sunrise=+new Date(raw);
   if(Number.isSafeInteger(sunrise)&&getIsoDateInTimeZone(sunrise,zone)===date)return sunrise;
  }catch{ /* Retry an alternate anchor on this same date. */ }
 }
 return null;
}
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
