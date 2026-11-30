// Fixed pilgrimage venue: Radha Kund, Govardhan, Mathura district.
// https://mapcarta.com/14863822 (town reference point and approximate height).
// Keep customary Nishita and Dharmasindhu Arunodaya/sunrise distinct.
import {completeDay,normalizeAnnualIndexedIntervals} from "./festival-tithi-partitions.mjs";
import {getFestivalMuhurta,formatFestivalMuhurtaTime} from "./festival-muhurta.js";
export const RADHA_KUND_LOCATION=Object.freeze({name:"राधाकुण्ड, मथुरा",lat:27.52451,lon:77.49058,elevation:190,timeZone:"Asia/Kolkata"});
const ms=value=>value==null?NaN:new Date(value).getTime();
const iso=t=>new Date(t).toISOString();
const dateOf=t=>iso(t+330*60000).slice(0,10);
const shift=(d,n)=>iso(Date.parse(d)+n*86400000).slice(0,10);
const hold=reason=>({night:null,morning:null,reason});
function range(date,start,end){return {date,start:iso(start),end:iso(end)};}
export function selectRadhaKundSnan(tithi,days){
 const a=ms(tithi?.start),b=ms(tithi?.end);
 if(!(a<b)||!Array.isArray(days)||days.length<3||
    days.some((d,i)=>!(ms(d.sunrise)<ms(d.sunset))||dateOf(ms(d.sunrise))!==d.date||
      dateOf(ms(d.sunset))!==d.date||(i&&(shift(days[i-1].date,1)!==d.date||ms(days[i-1].sunset)>=ms(d.sunrise))))||
    ms(days[0].sunrise)>a||ms(days.at(-1).sunrise)<b)return hold("complete-venue-geometry-required");
 const nights=[],dawns=[],sunrises=[];
 for(let i=0;i<days.length;i++){
  const d=days[i],rise=ms(d.sunrise),set=ms(d.sunset);
  if(a<=rise&&rise<b)sunrises.push({date:d.date,time:iso(rise),method:"sunrise"});
  if(i===days.length-1)continue;
  const next=days[i+1],nextRise=ms(next.sunrise);
  const n=getFestivalMuhurta({muhurtaRule:"nishita"},{sunset:iso(set),nextSunrise:iso(nextRise)});
  if(n?.status!=="calculated")return hold("invalid-nishita");
  const ns=ms(n.start),ne=ms(n.end),start=Math.max(a,ns),end=Math.min(b,ne);
  if(start<end)nights.push({...range(d.date,start,end),full:a<=ns&&ne<=b});
  const x=Math.max(a,nextRise-96*60000),y=Math.min(b,nextRise);
  if(x<y)dawns.push({...range(next.date,x,y),method:"arunodaya"});
 }
 const full=nights.filter(n=>n.full);
 // Dual full Nishita: general Krishna Ashtami purvaviddha analogy,
 // corroborated by customary reference; not a direct Radhakunda text.
 const dualFull=full.length===2&&shift(full[0].date,1)===full[1].date;
 const night=full.length===1?full[0]:dualFull?full[0]:full.length===0&&nights.length===1?nights[0]:null;
 const morning=dawns.length===1?dawns[0]:dawns.length===0&&sunrises.length===1?sunrises[0]:null;
 return {night,morning,nights,dawns,sunrises,nightDecision:dualFull?"earlier-dual-full-krishna-ashtami-analogy":full.length===1?"unique-full-nishita":night?"unique-partial-nishita":null,reason:!night?"ambiguous-nishita":!morning?"ambiguous-morning":"distinct-venue-windows"};
}
// Live card adapter: the reviewed Gregorian date only bounds the search,
// never selects the winning night. Validate the entire local tithi partition.
export function reviewRadhaKundDays(rawDays){
 if(!Array.isArray(rawDays)||rawDays.length<3)return hold("insufficient-panchang");
 const days=rawDays.map(d=>{
  const rows=(d.tithis??[]).map(t=>({index:t.index,startTime:ms(t.startTime)>=0?iso(ms(t.startTime)):null,endTime:ms(t.endTime)>=0?iso(ms(t.endTime)):null}));
  return {date:d.date,sunrise:ms(d.sunrise)>=0?iso(ms(d.sunrise)):null,sunset:ms(d.sunset)>=0?iso(ms(d.sunset)):null,tithis:normalizeAnnualIndexedIntervals(rows,30)};
 });
 const complete=days.slice(0,-1);
 if(!complete.every((d,i)=>completeDay(d,days[i+1])))return hold("incomplete-local-tithi-partition");
 const parts=complete.flatMap(d=>d.tithis.filter(t=>t.index===22));
 if(!parts.length||parts[0].startTime===days[0].sunrise||parts.at(-1).endTime===days.at(-1).sunrise||
    parts.some((p,i)=>i&&ms(parts[i-1].endTime)!==ms(p.startTime)))return hold("complete-ashtami-cycle-required");
 return selectRadhaKundSnan({start:parts[0].startTime,end:parts.at(-1).endTime},days);
}
// Annual offline adapter: use the complete geocentric tithi interval,
// independently calculate the pilgrimage venue's solar boundaries.
export function reviewRadhaKundAnnualCycle(cycle,astronomy){
 const parts=cycle?.windows??[];
 if(!astronomy||cycle.monthKind!=="regular"||!parts.length||
    parts.some((p,i)=>i&&ms(parts[i-1].end)!==ms(p.start)))return hold("venue-ephemeris-or-complete-cycle-required");
 const start=parts[0].start,end=parts.at(-1).end;
 const first=shift(dateOf(ms(start)),-1),last=shift(dateOf(ms(end)),1);
 const loc=RADHA_KUND_LOCATION;
 try{
  const observer=new astronomy.Observer(loc.lat,loc.lon,loc.elevation),days=[];
  for(let d=first;d<=last;d=shift(d,1)){
   const anchor=new Date(d+"T00:00:00+05:30");
   const sunrise=astronomy.SearchRiseSet("Sun",observer,1,anchor,1,0)?.date;
   const sunset=astronomy.SearchRiseSet("Sun",observer,-1,anchor,1,0)?.date;
   if(!sunrise||!sunset)return hold("venue-solar-boundary-unavailable");
   days.push({date:d,sunrise:iso(sunrise),sunset:iso(sunset)});
  }
  return selectRadhaKundSnan({start,end},days);
 }catch{return hold("venue-ephemeris-failed");}
}
export function radhaKundTimeLabel(value){
 const d=new Date(value);
 return new Intl.DateTimeFormat("hi-IN",{timeZone:RADHA_KUND_LOCATION.timeZone,day:"numeric",month:"long"}).format(d)+" · "+formatFestivalMuhurtaTime(d,RADHA_KUND_LOCATION.timeZone);
}
