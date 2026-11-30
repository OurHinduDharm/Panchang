// Nirnayasindhu, second pariccheda, Vaikuntha Chaturdashi:
// https://www.transliteral.org/pages/z130620231015/view
// Review-only: Vishnu's night worship and Shiva's dawn bath are distinct.
// City reference coordinates from research/agastya/latitude-depression-audit.md.
// Use standard horizon (zero elevation), not a claim of measured ghat elevation.
export const KASHI_REVIEW_LOCATION=Object.freeze({name:"काशी, वाराणसी",lat:25.3176,lon:82.9739,elevation:0,elevationMethod:"standard-horizon-review",timeZone:"Asia/Kolkata"});
const ms=Date.parse,iso=t=>new Date(t).toISOString();
const localDate=t=>iso(t+330*60000).slice(0,10);
const shift=(d,n)=>iso(ms(d)+n*86400000).slice(0,10);
const hold=reason=>({candidateDate:null,windows:[],reason,publishable:false});
export function selectManikarnikaDawn(start,end,days){
 const a=ms(start),b=ms(end);
 if(!(a<b)||!Array.isArray(days)||days.length<3||
  days.some((d,i)=>!Number.isFinite(ms(d.sunrise))||localDate(ms(d.sunrise))!==d.date||
    (i>0&&(shift(days[i-1].date,1)!==d.date||ms(days[i-1].sunrise)>=ms(d.sunrise))))||
  ms(days[0].sunrise)>a||ms(days.at(-1).sunrise)-96*60000<b)
  return hold("complete-venue-dawn-coverage-required");
 const windows=days.flatMap(d=>{
  const rise=ms(d.sunrise),dawn=rise-96*60000,x=Math.max(a,dawn),y=Math.min(b,rise);
  return x<y?[{date:d.date,start:iso(x),end:iso(y),arunodayaStart:iso(dawn),sunrise:d.sunrise}]:[];
 });
 return {candidateDate:windows.length===1?windows[0].date:null,windows,
  reason:windows.length===1?"unique-arunodaya-overlap":windows.length?"multiple-arunodaya-overlaps":"no-arunodaya-overlap",
  publishable:false};
}
export function reviewManikarnikaAnnualCycle(cycle,astronomy){
 const parts=cycle?.windows??[];
 if(cycle?.month!=="कार्तिक"||cycle.index!==13||cycle.monthKind!=="regular"||!parts.length||
  parts.some((p,i)=>!(ms(p.start)<ms(p.end))||(i&&ms(parts[i-1].end)!==ms(p.start))))
  return hold("complete-regular-chaturdashi-required");
 if(!astronomy)return hold("venue-ephemeris-required");
 const start=parts[0].start,end=parts.at(-1).end,loc=KASHI_REVIEW_LOCATION;
 try{
  const obs=new astronomy.Observer(loc.lat,loc.lon,loc.elevation),days=[];
  for(let d=shift(localDate(ms(start)),-1),last=shift(localDate(ms(end)),2);d<=last;d=shift(d,1)){
   const rise=astronomy.SearchRiseSet("Sun",obs,1,new Date(d+"T00:00:00+05:30"),1,0)?.date;
   if(!rise)return hold("venue-solar-boundary-unavailable");
   days.push({date:d,sunrise:rise.toISOString()});
  }
  return {...selectManikarnikaDawn(start,end,days),location:loc};
 }catch{return hold("venue-ephemeris-failed");}
}
