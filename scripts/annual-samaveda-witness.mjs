// Independent ordinary-case witness for the existing Samaveda resolver.
// This is not a new fallback selector. A missing/ambiguous or afflicted
// primary passage is held for review, never silently assigned a date.
import {findAnnualSolarIngress} from "./annual-solar-ingress.mjs";
import {normalizeAnnualIndexedIntervals} from "../festival-tithi-partitions.mjs";

const ms=Date.parse;
const dayMs=86400000;
export function ordinarySamavedaWitness(year, dailyPanchang){
  const first=ms(year+"-06-16"),last=ms(year+"-10-30");
  const byDate=new Map(dailyPanchang.map(d=>[d.date,d]));
  const season=[];
  for(let time=first;time<=last;time+=dayMs){
    const date=new Date(time).toISOString().slice(0,10);
    const d=byDate.get(date);
    if(!d||d.grahanaVisibilityChecked!==true||!Array.isArray(d.grahanaIntervals)||
       !(ms(d.sunrise)<ms(d.sunset))||!d.masa||!d.paksha||
       !Array.isArray(d.nakshatraIntervals)||!d.nakshatraIntervals.length||
       d.grahanaIntervals.some(e=>!(ms(e.startTime)<ms(e.endTime))))return null;
    season.push(d);
  }
  const ingress=[];
  for(let i=1;i<season.length;i++){
    const prev=season[i-1],day=season[i];
    if(!Number.isInteger(prev.sunRashiIndex)||!Number.isInteger(day.sunRashiIndex))return null;
    if(prev.sunRashiIndex===day.sunRashiIndex)continue;
    const instant=findAnnualSolarIngress(prev,day);
    if(!instant)return null;
    ingress.push(ms(instant));
  }
  if(ingress.length<4)return null;
  const candidates=[];
  for(const d of season.filter(d=>d.masa==="भाद्रपद"&&/शुक्ल/.test(d.paksha))){
    const next=byDate.get(new Date(ms(d.date)+dayMs).toISOString().slice(0,10));
    const a=ms(d.sunrise),b=ms(d.sunset),c=ms(next?.sunrise);
    const rows=normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27);
    if(!(a<b&&b<c)||!rows.length||ms(rows[0].startTime)>a||
      ms(rows.at(-1).endTime)<b)return null;
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      if(!Number.isInteger(r.index)||r.index<0||r.index>26||
         !(ms(r.startTime)<ms(r.endTime))||
         (i&&(r.index!==(rows[i-1].index+1)%27||
           ms(r.startTime)!==ms(rows[i-1].endTime))))return null;
    }
    const hasta=rows.filter(r=>r.index===12);
    if(!hasta.length)continue;
    if(hasta.length!==1)return null;
    const lo=a+(b-a)*3/5,hi=a+(b-a)*4/5;
    const start=Math.max(lo,ms(hasta[0].startTime)),end=Math.min(hi,ms(hasta[0].endTime));
    candidates.push({day:d,overlap:end>start,full:start===lo&&end===hi,hasta:hasta[0]});
  }
  if(candidates.length!==1&&candidates.length!==2)return null;
  if(candidates.length===2&&ms(candidates[1].day.date)-ms(candidates[0].day.date)!==dayMs)return null;
  const chosen=candidates.length===1?candidates[0]:
    candidates[0].overlap&&!candidates[1].overlap?candidates[0]:candidates[1];
  // Documented ordinary case: only the second day has Hasta during
  // Aparahna. A positive partial interval there determines the day if
  // the two sunrise-clipped rows represent the same uninterrupted Hasta.
  if(!chosen.full){
    const [first,second]=candidates;
    if(!second||chosen!==second||first.overlap||!second.overlap||
       ms(first.hasta.endTime)!==ms(second.day.sunrise)||
       ms(second.hasta.startTime)!==ms(second.day.sunrise))return null;
  }
  const d=chosen.day,i=season.indexOf(d),prev=season[i-1],next=season[i+1];
  if(!prev||!next)return null;
  const before=(ms(prev.sunset)+ms(d.sunrise))/2,after=(ms(d.sunset)+ms(next.sunrise))/2;
  if(!(ms(prev.sunset)<ms(d.sunrise)&&ms(d.sunset)<ms(next.sunrise)))return null;
  if(ingress.some(t=>t>=before&&t<after)||d.grahanaIntervals.length||
    d.grahana||d.eclipse||d.sankranti||d.dosha?.grahana||d.dosha?.eclipse||d.dosha?.sankranti||
    [d.grahanaTimes,d.eclipseTimes,d.eclipseIntervals,d.sankrantiTimes].some(x=>Array.isArray(x)&&x.length)||
    d.grahanaTime||d.eclipseTime||d.sankrantiTime)return null;
  return {date:d.date,first:candidates[0].day.date,last:candidates.at(-1).day.date,fullAparahna:chosen.full};
}
