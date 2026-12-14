import {createSky} from "./astronomy.mjs";
import {createVisibility} from "./visibility.mjs";
import {transitions,joinPartitions} from "./transitions.mjs";
import {activities,evaluateRow} from "./rules.mjs";
import {personalStrength} from "./personal.mjs";
import {findLocalRiseSet} from "../local-horizon-events.mjs";
import {addIsoCalendarDays,getWeekdayForIsoDate} from "../location-timezone.mjs";
import {muhurtaSearchDates,searchMuhurtaRange} from "../muhurta-range-search.mjs";

export {activities,personalStrength};
export {loadDE440s} from "./de440s.mjs";
export {planningTime} from "./astronomy.mjs";
export const VERSION="0.1.0";
const phaseName=phase=>phase==="visible"?"clear":phase;
const rowAt=(list,ms)=>list.find(p=>p.start<=ms&&ms<p.end);
function tithiRows(karanas){
  const result=[];
  for(const {start,end,index} of karanas){
    const t=Math.floor(index/2);
    if(result.at(-1)?.index===t)result.at(-1).end=end;
    else result.push({start,end,index:t});
  }
  return result;
}
function windows(rows,status){
  const out=[];
  for(const r of rows){
    if(r.decision.status!==status)continue;
    if(out.at(-1)?.end===r.start)out.at(-1).end=r.end;
    else out.push({start:r.start,end:r.end});
  }
  return out;
}

export function createMuhurtaEngine(options){
  const sky=createSky(options),{astronomy}=options;
  const visibility=createVisibility(astronomy,sky.location);
  const {latitude,longitude,elevation}=sky.location;
  function solar(date){
    if(elevation===null)throw new RangeError("Local sunrise requires an explicit elevation");
    const observer=new astronomy.Observer(latitude,longitude,elevation);
    const read=localDate=>findLocalRiseSet({astronomy,observer,body:"Sun",localDate});
    const today=read(date),tomorrow=read(addIsoCalendarDays(date,1));
    const sunrise=Date.parse(today.rise?.instant),sunset=Date.parse(today.set?.instant);
    const nextSunrise=Date.parse(tomorrow.rise?.instant);
    if(!(sunrise<sunset&&sunset<nextSunrise))throw new RangeError("Missing local solar interval");
    return {sunrise,sunset,nextSunrise,midday:sunrise+Math.floor((sunset-sunrise)/2)};
  }
  function at(ms,{birth,...detail}={}){
    const state=sky.snapshot(ms,detail);
    return {...state,personal:personalStrength(state,birth)};
  }
  function day(date,request={}){
    muhurtaSearchDates({mode:"day",date});
    if(!activities.includes(request.activity))throw new RangeError("Unsupported activity");
    const bounds=solar(date);
    const {sunrise:start,sunset,nextSunrise:end,midday}=bounds;
    const weekday=getWeekdayForIsoDate(date);
    const lagnaNavamsha=["annaprashana","vivaha"].includes(request.activity)||request.lagnaNavamsha===true;
    const parts=transitions(sky,start,end,{lagnaNavamsha});
    const phases=visibility(Number(date.slice(0,4)),start,end);
    const extra=[sunset,midday];
    if(request.activity==="upanayana"){
      bounds.aparahna=start+Math.ceil(2*(sunset-start)/3);
      extra.push(bounds.aparahna);
    }
    const times=joinPartitions(start,end,{...parts,guruVisibility:phases.Jupiter,shukraVisibility:phases.Venus},extra);
    const tithis=tithiRows(parts.karana);
    const context={...bounds,tithis,tithiKshaya:tithis.some(t=>t.start>start&&t.end<=end)};
    const rows=[];
    for(let i=1;i<times.length;i++){
      const a=times[i-1],b=times[i];
      const chart=sky.snapshot(a,{detail:false});
      const {limbs,grahas,lagna}=chart;
      const yoga=rowAt(parts.yoga,a);
      if(yoga.index!==limbs.yoga-1||rowAt(parts.karana,a).index!==limbs.karanaIndex-1)
        throw new Error("Inconsistent lunar partition");
      const row={start:a,end:b,weekday,tithi:limbs.tithi-1,nakshatra:limbs.nakshatra-1,
        lagna:lagnaNavamsha?{rashi:lagna.rashi,navamshaRashi:lagna.navamshaRashi,
          navamshaPart:((lagna.nakshatra-1)*4+lagna.pada-1)%9+1}:{rashi:lagna.rashi},
        limbs,grahas,yoga,guruPhase:phaseName(rowAt(phases.Jupiter,a).phase),
        shukraPhase:phaseName(rowAt(phases.Venus,a).phase)};
      rows.push({...row,decision:evaluateRow(row,request,context)});
    }
    const unresolved=windows(rows,"unresolved");
    return {version:VERSION,date,activity:request.activity,provenance:sky.provenance,observer:sky.location,nodeModel:sky.nodeModel,
      timeSource:sky.epoch(start).frame().timeSource,scope:"selected-source-conditions",weekday,
      status:unresolved.length?"partial":"calculated",...context,start,end,parts,phases,rows,
      windows:windows(rows,"matched"),prohibited:windows(rows,"excluded"),unresolved};
  }
  // The existing range contract is daylight-only. Preserve a partial day's
  // unknown status instead of silently interpreting it as "no match".
  function search(range,request,controls={}){
    if(!activities.includes(request?.activity))throw new RangeError("Unsupported activity");
    return searchMuhurtaRange({...controls,range,calculateDay:date=>{
      const result=day(date,request);
      const clip=items=>items.filter(x=>x.start<result.sunset)
        .map(x=>({...x,end:Math.min(x.end,result.sunset)}));
      return {...result,status:clip(result.unresolved).length?"partial":"calculated",
        windows:clip(result.windows),prohibited:clip(result.prohibited)};
    }});
  }
  return Object.freeze({version:VERSION,at,day,search});
}

// Consumer shape for the separate trade-composite branch. The Abhijit star
// is not inferred from a daily Abhijit muhurta clock window.
export function tradeInputs({start,end,weekday,rows}){
  return {start,end,weekday,
    panchanga:rows.map(({start,end,tithi,nakshatra,lagna})=>({start,end,tithi,nakshatra,lagna:lagna.rashi})),
    charts:rows.map(({start,end,grahas})=>({start,end,grahas,abhijit:null}))};
}
