import {vidyarambhaAnadhyayaTithiSourceIds,vidyarambhaAnadhyayaTithiWitnessScreen,
  vidyarambhaNakshatraSourceIds,vidyarambhaNakshatraWitnessScreen,vidyarambhaNrisimhaHouseScreen,
  vidyarambhaNishithaWindow,vidyarambhaPradoshaWitnessScreen} from "../muhurta-ceremony-screens.mjs";
import {vidyarambhaTrimuhurtaEvidence} from "./vidyarambha-trimuhurta.mjs";
import {vidyarambhaSankrantiEvidence} from "./vidyarambha-sankranti.mjs";
import {durmuhurta} from "./vivaha.mjs";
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
    const withVargas=request.shadvarga===true;
    const lagnaNavamsha=withVargas||["annaprashana","vivaha","grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya"].includes(request.activity)||request.lagnaNavamsha===true;
    const parts=transitions(sky,start,end,{lagnaNavamsha});
    const phases=visibility(Number(date.slice(0,4)),start,end);
    const extra=[sunset,midday,...extraAngularCuts(sky,parts,withVargas)];
    if(request.activity==="upanayana"){
      bounds.aparahna=start+Math.ceil(2*(sunset-start)/3);
      extra.push(bounds.aparahna);
    }
    const calendar=["vivaha","upanayana","grihapraveshaApoorva","grihapraveshaSupoorva","grihapraveshaDvandvabhaya","devapratishtha",
      "annaprashana","akshararambha","namakarana","vrata-start","vrata-udyapana"].includes(request.activity);
    const durmuhurtas=calendar&&!request.activity.startsWith("vrata-")?durmuhurta(bounds,weekday):[];
    for(const slot of durmuhurtas)extra.push(slot.start,slot.end);
    const contacts=calendar?mahapatas(date,start,end):[];
    for(const contact of contacts)extra.push(contact.start,contact.end);
    const times=joinPartitions(start,end,{...parts,guruVisibility:phases.Jupiter,shukraVisibility:phases.Venus},extra);
    const tithis=tithiRows(parts.karana);
    const context={...bounds,tithis,tithiKshaya:tithis.length===3,contacts,durmuhurtas};
    // Vidyarambha research diagnostics use the same actual lunar partitions
    // and local solar bounds as the engine. Do not opt into the generic
    // calendar blockers: day coverage and exceptional-month policy are open.
    if(request.activity==="vidyarambha"){
      context.vidyarambhaSankrantiEvidence=vidyarambhaSankrantiEvidence({date,
        solar:d=>d===date?bounds:solar(d),angleAt:t=>sky.epoch(t).instant.angle("Sun")});
      context.vidyarambhaTrimuhurtaEvidence=vidyarambhaTrimuhurtaEvidence({date,
        solar:d=>d===date?bounds:solar(d),angleAt:t=>sky.epoch(t).instant.angle("Tithi"),monthAt});
      for(const t of tithis){
        t.vidyarambhaEvidence={
          scope:"clipped-tithi-interval-witness-only",
          masa:monthAt(t.start),
          witnesses:[]
        };
        const {masa}=t.vidyarambhaEvidence;
        t.vidyarambhaEvidence.witnesses=vidyarambhaAnadhyayaTithiSourceIds.map(id=>
          vidyarambhaAnadhyayaTithiWitnessScreen(id,{tithi:t.index,month:masa.month,
            monthConvention:"purnimanta",monthKind:masa.kind}));
      }
      const modes=["fixed_2_ghati","ratrimana_15th"];
      context.vidyarambhaPradoshaEvidence=modes.map(mode=>{
        const nishitha=vidyarambhaNishithaWindow({sunsetMs:sunset,nextSunriseMs:end,mode});
        const transitions=tithis.slice(1).flatMap((t,i)=>{
          if(t.start<=sunset||t.start>=end)return [];
          const input={fromTithi:tithis[i].index,toTithi:t.index,
            sunsetMs:sunset,nextSunriseMs:end,transitionMs:t.start,
            nishithaStartMs:nishitha.nishithaStartMs,nishithaEndMs:nishitha.nishithaEndMs};
          return [{...input,witness:vidyarambhaPradoshaWitnessScreen(input)}];
        });
        return {mode,nishitha,transitions,scope:"night-transition-witness-only"};
      });
    }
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
      const chart=sky.snapshot(a,{detail:false,withVargas});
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
      if(request.activity==="vidyarambha"){
        row.vidyarambhaEvidence={
          status:"incomplete",
          houseModel:"whole-sign",
          houseSource:"Nrisimha quoted in Piyushadhara on MC 5.38, printed p.198",
          grahaSelection:null,naturePolicy:null,
          // The source does not settle which bodies or classification to use.
          // Report each computed body without adopting the Kartari classifier.
          // The two conditional results describe alternative assumptions only.
          houses:Object.entries(grahas).map(([graha,p])=>({graha,house:p.house,
            withoutNature:vidyarambhaNrisimhaHouseScreen({house:p.house}).indication,
            ifBenefic:vidyarambhaNrisimhaHouseScreen({house:p.house,nature:"benefic"}).indication,
            ifMalefic:vidyarambhaNrisimhaHouseScreen({house:p.house,nature:"malefic"}).indication})),
          nakshatras:vidyarambhaNakshatraSourceIds.map(id=>
            vidyarambhaNakshatraWitnessScreen(id,{nakshatra:row.nakshatra}))
        };
      }
      if(calendar){
        row.durmuhurta=rowAt(durmuhurtas,a)??null;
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
