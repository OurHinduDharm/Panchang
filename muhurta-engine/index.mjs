import {durmuhurta} from "./vivaha.mjs";
import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
import {dayDefectPeriods,pakshaRandhraPeriods,bhadraResearchEvidence,mc132MidpointDefects} from "./panchanga-defects.mjs";
import {createSky} from "./astronomy.mjs";
import {createLunarMonth,createMahapataCalendar} from "./calendar.mjs";
import {createVisibility} from "./visibility.mjs";
import {transitions,joinPartitions,extraAngularCuts} from "./transitions.mjs";
import {activities,evaluateRow,annaprashanaAgeEligibility} from "./rules.mjs";
import {personalStrength} from "./personal.mjs";
import {findLocalRiseSet} from "../local-horizon-events.mjs";
import {addIsoCalendarDays,getWeekdayForIsoDate} from "../location-timezone.mjs";
import {muhurtaSearchDates,searchMuhurtaRange} from "../muhurta-range-search.mjs";

export {activities,personalStrength,annaprashanaAgeEligibility};
export {loadDE440s} from "./de440s.mjs";
export {planningTime} from "./astronomy.mjs";
export const VERSION="0.1.0";
const phaseName=phase=>phase==="visible"?"clear":phase;
const rowAt=(list,ms)=>list.find(p=>p.start<=ms&&ms<p.end);
const HOUR=60*60*1000;
function tithiRows(karanas){
  const result=[];
  for(const {start,end,index} of karanas){
    const t=Math.floor(index/2);
    if(result.at(-1)?.index===t)result.at(-1).end=end;
    else result.push({start,end,index:t});
  }
  return result;
}

export function tithiStartBeforeSunrise(sky,sunrise,tithiIndex,currentKaranaIndex){
  if(!Number.isSafeInteger(sunrise)||!Number.isInteger(tithiIndex)||tithiIndex<0||tithiIndex>29||
     !Number.isInteger(currentKaranaIndex)||Math.floor(currentKaranaIndex/2)!==tithiIndex)return null;
  // The interval provider is half-open. Include the sunrise millisecond
  // itself, otherwise a first-karana transition exactly at sunrise is
  // invisible in the preceding intervals. Keep the full 30-hour span.
  const searchEnd=sunrise+1,searchStart=searchEnd-30*HOUR;
  const prior=forwardAngleIntervals({start:searchStart,end:searchEnd,divisions:60,
    angleAt:t=>sky.epoch(t).instant.angle("Karana")});
  // Confirm the independently recovered current half agrees with the daily
  // partition. A mismatch is unavailable, not a guessed tithi start.
  if(prior.at(-1)?.index!==currentKaranaIndex)return null;
  const candidate=[...prior].reverse().find(p=>p.index===2*tithiIndex);
  // A clipped search edge is not an astronomical boundary.
  if(!candidate||candidate.start===searchStart||candidate.start>sunrise)return null;
  return candidate.start;
}

function tithiEndAfterSunrise(sky,end,tithiIndex){
  const after=forwardAngleIntervals({start:end,end:end+30*HOUR,divisions:60,
    angleAt:t=>sky.epoch(t).instant.angle("Karana")});
  const next=after.find(p=>Math.floor(p.index/2)!==tithiIndex);
  return next?.start??null;
}

function completeKaranaBounds(sky,sunrise,nextSunrise,interval){
  let start=interval.start,end=interval.end;
  const angleAt=t=>sky.epoch(t).instant.angle("Karana");
  if(start===sunrise){
    const prior=forwardAngleIntervals({start:sunrise-30*HOUR,end:sunrise,divisions:60,angleAt});
    const last=prior.at(-1);
    if(!last||last.end!==sunrise)return null;
    if(last.index===interval.index)start=last.start;
  }
  if(end===nextSunrise){
    const after=forwardAngleIntervals({start:nextSunrise,end:nextSunrise+30*HOUR,divisions:60,angleAt});
    const first=after[0];
    if(!first||first.start!==nextSunrise)return null;
    if(first.index===interval.index)end=first.end;
  }
  return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start<end?{start,end}:null;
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
  const monthAt=createLunarMonth(sky,options);
  const mahapatas=createMahapataCalendar(sky);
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
    const researchEvidence=request.includeMuhurtaCalendarEvidence===true;
    const calendar=researchEvidence||["vivaha","upanayana","grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya","devapratishtha",
      "annaprashana","akshararambha","namakarana","vrata-start","vrata-udyapana"].includes(request.activity);
    const withVargas=request.shadvarga===true;
    const lagnaNavamsha=withVargas||["annaprashana","vivaha","grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya"].includes(request.activity)||request.lagnaNavamsha===true;
    const parts=transitions(sky,start,end,{lagnaNavamsha});
    const phases=visibility(Number(date.slice(0,4)),start,end);
    const tithis=tithiRows(parts.karana);
    const durmuhurtas=calendar&&!request.activity.startsWith("vrata-")?durmuhurta(bounds,weekday):[];
    const contacts=calendar?mahapatas(date,start,end):[];
    let dailyDefects=[],randhra={periods:[],unresolved:false},bhadraResearch=[],bhadraResearchUnresolved=false,mc132Buffers=[];
    if(researchEvidence){
      // Recover true tithi boundaries across sunrise, never substitute the
      // clipped daily edge. This also supports the eight-prahara Bhadra table.
      if(tithis.length){
        tithis[0].exactStart=tithis[0].start===start
          ?tithiStartBeforeSunrise(sky,start,tithis[0].index,parts.karana[0]?.index)
          :tithis[0].start;
      }
      for(const t of tithis.slice(1))t.exactStart=t.start;
      for(const [i,t] of tithis.entries()){
        t.exactEnd=i<tithis.length-1?t.end:
          (t.end===end?tithiEndAfterSunrise(sky,end,t.index):t.end);
      }
      // MC1.36 and MC1.38–39 source windows are generated independently.
      randhra=pakshaRandhraPeriods(tithis);
      dailyDefects=dayDefectPeriods({...bounds,weekday});
      mc132Buffers=mc132MidpointDefects(bounds);
      // Vishti occurs only on the eight source tithi-halves encoded in the
      // source map; recover the whole Karana if it crosses sunrise.
      for(const karana of parts.karana.filter(p=>[7,14,21,28,35,42,49,56].includes(p.index))){
        const tithiIndex=Math.floor(karana.index/2);
        const tithi=tithis.find(t=>t.index===tithiIndex);
        const full=completeKaranaBounds(sky,start,end,karana);
        if(!full||!tithi?.exactStart||!tithi?.exactEnd){
          bhadraResearchUnresolved=true;
          bhadraResearch.push({start:karana.start,end:karana.end,status:"unresolved",
            reason:"exact-vishti-or-tithi-boundary",tithiIndex,karanaIndex:karana.index});
          continue;
        }
        bhadraResearch.push({...bhadraResearchEvidence({
          karana:{...full,index:karana.index},
          tithi:{...tithi,exactStart:tithi.exactStart,exactEnd:tithi.exactEnd}
        }),...full});
      }
    }
    const extra=[sunset,midday,...extraAngularCuts(sky,parts,withVargas)];
    if(request.activity==="upanayana"){
      bounds.aparahna=start+Math.ceil(2*(sunset-start)/3);
      extra.push(bounds.aparahna);
    }
    for(const slot of durmuhurtas)extra.push(slot.start,slot.end);
    for(const contact of contacts)extra.push(contact.start,contact.end);
    for(const slot of dailyDefects)extra.push(slot.start,slot.end);
    for(const slot of randhra.periods)extra.push(slot.start,slot.end);
    for(const slot of mc132Buffers)extra.push(slot.start,slot.end);
    for(const detail of bhadraResearch){
      if(Number.isSafeInteger(detail.start)&&Number.isSafeInteger(detail.end)){
        extra.push(detail.start,detail.end);
        for(const limb of detail.limbs??[])extra.push(limb.start,limb.end);
        for(const slot of detail.ratnamala?.periods??[])if(Number.isSafeInteger(slot.start)&&Number.isSafeInteger(slot.end))extra.push(slot.start,slot.end);
      }
    }
    const times=joinPartitions(start,end,{...parts,guruVisibility:phases.Jupiter,shukraVisibility:phases.Venus},extra);
    const context={...bounds,tithis,tithiKshaya:tithis.length===3,contacts,durmuhurtas,
      dailyDefects,pakshaRandhra:randhra.periods,pakshaRandhraUnresolved:randhra.unresolved,
      bhadraResearch,bhadraResearchUnresolved,mc132Buffers};
    if(calendar){
      // MC 1.34, Piyushadhara. Distinguish the middle tithi of a
      // three-tithi sunrise day from a tithi touching three sunrise days.
      const before=solar(addIsoCalendarDays(date,-1)).sunrise;
      const after=solar(addIsoCalendarDays(date,1)).nextSunrise;
      const phase=t=>Math.floor(sky.epoch(t).instant.angle("Tithi")/12);
      for(const [i,t] of tithis.entries()){
        t.kshaya=i===1&&tithis.length===3;
        t.vriddhi=(t.start===start&&phase(before-1)===t.index)||
          (t.start===start&&phase(start-1)===t.index&&phase(end)===t.index)||
          (t.end===end&&phase(after)===t.index);
        t.masa=monthAt(t.start);
      }
    }
    const rows=[];
    for(let i=1;i<times.length;i++){
      const a=times[i-1],b=times[i];
      const chart=sky.snapshot(a,{detail:false,withVargas,withNavamsha:lagnaNavamsha});
      const {limbs,grahas,lagna}=chart;
      const yoga=rowAt(parts.yoga,a);
      if(yoga.index!==limbs.yoga-1||rowAt(parts.karana,a).index!==limbs.karanaIndex-1)
        throw new Error("Inconsistent lunar partition");
      const row={start:a,end:b,weekday,tithi:limbs.tithi-1,nakshatra:limbs.nakshatra-1,
        lagna:lagnaNavamsha?{rashi:lagna.rashi,navamshaRashi:lagna.navamshaRashi,
          navamshaPart:((lagna.nakshatra-1)*4+lagna.pada-1)%9+1}:{rashi:lagna.rashi},
        limbs,grahas,yoga,guruPhase:phaseName(rowAt(phases.Jupiter,a).phase),
        shukraPhase:phaseName(rowAt(phases.Venus,a).phase)};
      if(withVargas)row.shadvarga=chart.shadvarga;
      if(calendar){
        row.durmuhurta=rowAt(durmuhurtas,a)??null;
        if(researchEvidence){
          row.dailyDefect=rowAt(dailyDefects,a)??null;
          row.mc132Buffer=rowAt(mc132Buffers,a)??null;
          row.pakshaRandhra=rowAt(randhra.periods,a)??null;
          row.pakshaRandhraUnresolved=randhra.unresolved;
          row.bhadraResearch=rowAt(bhadraResearch,a)??null;
        }
        const t=rowAt(tithis,a);
        row.calendar={masa:t.masa,kshaya:t.kshaya,vriddhi:t.vriddhi,
          mahapata:rowAt(contacts,a)?.type??null};
      }
      rows.push({...row,decision:evaluateRow(row,request,context)});
    }
    const unresolved=windows(rows,"unresolved");
    return {version:VERSION,date,activity:request.activity,provenance:sky.provenance,observer:sky.location,nodeModel:sky.nodeModel,
      timeSource:sky.epoch(start).frame().timeSource,scope:"selected-source-conditions",weekday,
      status:unresolved.length?"partial":"calculated",...context,start,end,parts,phases,rows,
      pending:[...new Set(rows.flatMap(r=>r.decision.pending))],
      windows:windows(rows,"matched"),prohibited:windows(rows,"excluded"),unresolved};
  }
  // The existing range contract is daylight-only. Preserve a partial day's
  // unknown status instead of silently interpreting it as "no match".
  async function search(range,request,controls={}){
    if(!activities.includes(request?.activity))throw new RangeError("Unsupported activity");
    const unresolved=[],pending=new Set();
    const result=await searchMuhurtaRange({...controls,range,calculateDay:date=>{
      const data=day(date,request);
      const clip=items=>items.filter(x=>x.start<data.sunset)
        .map(x=>({...x,end:Math.min(x.end,data.sunset)}));
      const windows=clip(data.windows),prohibited=clip(data.prohibited);
      for(const label of data.pending)pending.add(label);
      for(const w of clip(data.unresolved)){
        if(controls.after==null||w.end>controls.after)unresolved.push({...w,date});
      }
      // Pass the known portions to the existing search. An unresolved
      // morning must not discard a known afternoon interval.
      return {sunrise:data.sunrise,sunset:data.sunset,status:"calculated",windows,prohibited};
    }});
    const partial=new Set(unresolved.map(w=>w.date));
    const unavailableDates=[...new Set([...result.unavailableDates,...partial])].sort();
    const days=result.days.map(d=>partial.has(d.date)?{...d,status:"partial"}:d);
    const unknownFirst=controls.firstOnly&&unresolved.some(w=>!result.next||w.start<result.next.start);
    return {...result,days,unavailableDates,unresolved,pending:[...pending],
      status:unavailableDates.length?"partial":"calculated",
      next:unknownFirst?null:result.next,nextStatus:unknownFirst?"unresolved":result.nextStatus};
  }
  return Object.freeze({version:VERSION,at,day,search});
}

// Consumer shape for the separate trade-composite branch. The Abhijit star
// is not inferred from a daily Abhijit muhurta clock window.
export function tradeInputs({start,end,weekday,rows}){
  return {start,end,weekday,
    panchanga:rows.map(({start,end,tithi,nakshatra,lagna})=>({start,end,tithi,nakshatra,lagna:lagna.rashi})),
    charts:rows.map(({start,end,grahas})=>({start,end,grahas,abhijit:grahas.moon.abhijit}))};
}
