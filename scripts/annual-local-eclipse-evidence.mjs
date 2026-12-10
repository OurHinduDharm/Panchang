// Offline only: reuse the audited eclipse-page calculations. This is
// calculated evidence, not an independent source approval.
import {engine as api} from "./annual-panchang-engine.mjs";

const ms = value => value == null ? NaN : new Date(value).getTime();
const iso = value => new Date(value).toISOString();

export async function collectLocalEclipseEvidence(year, location) {
  const {latitude:lat,longitude:lon,elevation,name}=location;
  if(!Number.isInteger(year)||![lat,lon,elevation].every(Number.isFinite)||
     Math.abs(lat)>90||Math.abs(lon)>180)throw new Error("Exact eclipse observer required");
  let tools;
  if(typeof process!=="undefined"&&process.versions?.node){
    const {readFile}=await import("node:fs/promises");
    const {default:vm}=await import("node:vm");
    const sandbox={window:{},console,Date,setTimeout,clearTimeout};
    vm.runInNewContext(await readFile(new URL("../eclipse-panchang.js",import.meta.url),"utf8"),sandbox);
    tools=sandbox.window.__OHDEclipsePanchangTools;
  }else{
    // The existing eclipse module only registers its public API on window.
    // In a dedicated worker the alias does not touch the page or its DOM.
    if(typeof WorkerGlobalScope==="undefined"||!(globalThis instanceof WorkerGlobalScope))
      throw new Error("Dedicated calculation worker required");
    globalThis.window??=globalThis;
    await import("../eclipse-panchang.js");
    tools=globalThis.__OHDEclipsePanchangTools;
  }
  if(!tools)throw new Error("Eclipse calculation tools unavailable");
  const errors=[];
  // The browser discovery catches individual engine errors to keep the UI
  // responsive. An offline evidence calculation must not treat them as absence.
  const strictApi={...api,getGrahana(...args){
    try{return api.getGrahana(...args);}
    catch(error){errors.push(error);throw error;}
  },findTithiTransitions(...args){
    const rows=api.findTithiTransitions(...args);
    if(!Array.isArray(rows)||rows.filter(r=>[14,29].includes(r?.index)&&Number.isFinite(ms(r.endTime))).length<24)
      throw new Error("Incomplete eclipse candidate scan");
    return rows;
  }};
  const observer=new api.Observer(lat,lon,elevation);
  const events=await tools.discoverEclipses(year,{name,lat,lon,elevation},strictApi);
  if(errors.length)throw new Error("Eclipse candidate calculation failed");
  const intervals=[];
  for(const {date,grahan:g} of events){
    if(g.isVisible===false||String(g.subtype??"").trim().toLowerCase()==="penumbral")continue;
    const first=ms(g.contact?.firstContact),last=ms(g.contact?.lastContact);
    if(!(first<last))throw new Error("Eclipse contact evidence incomplete");
    const days=tools.getEclipseDayPanchangs(date,observer,api);
    if(days.length!==3||days.some(d=>!(ms(d?.sunrise)<ms(d?.sunset))))
      throw new Error("Eclipse local day evidence incomplete");
    if(g.type==="Chandra Grahan"){
      const rises=days.map(d=>ms(d.moonrise)).filter(Number.isFinite);
      const sets=days.map(d=>ms(d.moonset)).filter(Number.isFinite);
      if(rises.length<2||sets.length<2||Math.min(...rises,...sets)>first||Math.max(...rises,...sets)<last)
        throw new Error("Lunar horizon evidence incomplete");
    }else if(g.type!=="Surya Grahan")throw new Error("Unknown eclipse type");
    const v=tools.getLocalVisibility(g,days);
    if(!tools.isEclipseRitualApplicable(g,v))continue;
    const start=ms(v.visibleStart),end=ms(v.visibleEnd);
    if(!(first<=start&&start<end&&end<=last))throw new Error("Invalid visible eclipse interval");
    intervals.push({startTime:iso(start),endTime:iso(end),type:g.type});
  }
  return intervals.sort((a,b)=>ms(a.startTime)-ms(b.startTime));
}

// Apply intervals to every overlapping Hindu day, not just the civil date
// of first contact. Leave boundary days unchecked without adjacent evidence.
export function attachLocalEclipseEvidence(days, intervals, year){
  if(!Array.isArray(days)||!Array.isArray(intervals)||
     intervals.some(r=>!(ms(r.startTime)<ms(r.endTime))))throw new Error("Invalid eclipse evidence");
  return days.map((day,i)=>{
    const prev=days[i-1],next=days[i+1];
    if(!prev||!next||!day.date.startsWith(String(year)+"-")||
       prev.date.slice(0,4)!==String(year)||next.date.slice(0,4)!==String(year))return day;
    if(ms(day.date)-ms(prev.date)!==86400000||ms(next.date)-ms(day.date)!==86400000||
       !(ms(prev.sunset)<ms(day.sunrise)&&ms(day.sunrise)<ms(day.sunset)&&ms(day.sunset)<ms(next.sunrise)))
      throw new Error("Incomplete Hindu-day eclipse boundary");
    const before=(ms(prev.sunset)+ms(day.sunrise))/2,after=(ms(day.sunset)+ms(next.sunrise))/2;
    return {...day,grahanaVisibilityChecked:true,
      grahanaIntervals:intervals.filter(r=>ms(r.startTime)<after&&ms(r.endTime)>before).map(r=>({...r}))};
  });
}
