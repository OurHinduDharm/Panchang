import {calculateAnnualTara} from "../research/annual-tara-runtime.mjs";
import {profiles} from "../research/annual-tara-profiles.mjs";
import {DAY} from "./astronomy.mjs";

const planetProfiles=profiles.filter(p=>p.key.startsWith("Venus|")||p.key.startsWith("Jupiter|"));
// MC 5.27, Piyushadhara digital p. 204. rise=east, set=west.
// Apply elapsed days to the model event instant. Other views in 5.28 are separate.
export function ageDays({body,event,branch}) {
  if(!["Jupiter","Venus"].includes(body)||!["Asta","Udaya"].includes(event)||!["rise","set"].includes(branch))
    throw new RangeError("Ambiguous visibility event");
  if(body==="Jupiter")return 15;
  return event==="Udaya"?(branch==="rise"?3:10):(branch==="rise"?15:5);
}

export function phaseIntervals(events,body,start,end) {
  if(!["Jupiter","Venus"].includes(body)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start)
    throw new RangeError("Invalid visibility range");
  const list=events.filter(e=>e.body===body).sort((a,b)=>a.utcMilliseconds-b.utcMilliseconds);
  const invalid=()=>[{start,end,phase:"unknown"}];
  if(list.some(e=>!Number.isSafeInteger(e.utcMilliseconds)))return invalid();
  const rows=[];
  function push(a,b,phase) {
    const lo=Math.max(a,start),hi=Math.min(b,end);
    if(lo<hi)rows.push({start:lo,end:hi,phase});
  }
  for(let i=1;i<list.length;i++){
    const p=list[i-1],q=list[i],a=p.utcMilliseconds,b=q.utcMilliseconds;
    if(a===b&&a>=start&&a<=end)return invalid();
    if(b<=start||a>=end)continue;
    if(p.event===q.event)return invalid();
    const after=a+ageDays(p)*DAY,before=b-ageDays(q)*DAY;
    if(p.event==="Asta")push(a,b,"asta");
    else {
      if(after>before)return invalid();
      push(a,after,"bala");push(after,before,"visible");push(before,b,"vriddha");
    }
  }
  if(rows[0]?.start!==start||rows.at(-1)?.end!==end||
    rows.some((r,i)=>i>0&&r.start!==rows[i-1].end))return invalid();
  return rows;
}

// Cache only per engine/observer. A year with no Venus event is possible.
export function createVisibility(astronomy,location) {
  const cache=new Map();
  function annual(year) {
    if(!cache.has(year)){
      const {events}=calculateAnnualTara(astronomy,location,year,planetProfiles);
      cache.set(year,events);
    }
    return cache.get(year);
  }
  return (year,start,end)=>{
    if(location.elevation===null)return {Jupiter:phaseIntervals([],"Jupiter",start,end),Venus:phaseIntervals([],"Venus",start,end)};
    const dates=[...annual(year)];
    const result={};
    for(const body of ["Jupiter","Venus"]){
      for(const direction of [-1,1]){
        for(let i=1;i<=2;i++){
          if(dates.some(e=>e.body===body&&(direction===-1?e.utcMilliseconds<=start:e.utcMilliseconds>=end)))break;
          const extra=annual(year+i*direction);
          for(const event of extra)if(!dates.includes(event))dates.push(event);
        }
      }
      result[body]=phaseIntervals(dates,body,start,end);
    }
    return result;
  };
}
