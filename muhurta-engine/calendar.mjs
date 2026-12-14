import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
import {scanSmoothRoots,bisectRoot} from "../mahapata-root-solver.mjs";
import {diagnoseMahapata} from "../research/paatadhikar/mahapata-math.mjs";
import {pataContactState} from "../research/paatadhikar/contact-boundary.mjs";
import {DAY} from "./astronomy.mjs";

const names=["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada",
  "ashvina","kartika","margashirsha","pausha","magha","phalguna"];

// MC 3.20 counts solar ingresses in the new-moon lunation. The host
// Panchang supplies the distinct Purnimanta *label* for the current half.
export function createLunarMonth(sky,{astronomy,panchang}){
  const cache=[];
  const phase=t=>sky.epoch(t).instant.angle("Tithi");
  function conjunction(mid,direction){
    const approximate=astronomy.SearchMoonPhase(0,new Date(mid),direction*33)?.date?.getTime();
    if(!Number.isFinite(approximate))throw new Error("No lunation anchor");
    const start=approximate-3600000,end=approximate+3600000;
    const rows=forwardAngleIntervals({start,end,divisions:30,angleAt:phase});
    if(rows.length!==2||rows[1].index!==0)throw new Error("Unverified new Moon");
    return rows[1].start;
  }
  return ms=>{
    let value=cache.find(r=>r.start<=ms&&ms<r.end);
    if(!value){
      // Keep the coarse search strictly inside the selected lunation
      // even for a one-millisecond slice at new Moon.
      const angle=phase(ms);
      const anchor=ms+(angle<30?3:angle>330?-3:0)*DAY;
      const start=conjunction(anchor,-1),end=conjunction(anchor,1);
      if(ms<start||ms>=end)throw new Error("Wrong lunation");
      const sign=t=>sky.epoch(t).instant.position("Sun").rashi;
      const ingresses=(sign(end-1)-sign(start-1)+12)%12;
      if(ingresses>2)throw new Error("Invalid ingress count");
      value={start,end,ingresses,kind:["adhika","ordinary","kshaya"][ingresses]};
      cache.push(value);
    }
    const shukla=phase(ms)<180;
    const key=shukla?"waxing":"waning";
    if(!value[key]){
      // Request the label well inside the half, away from the host library's
      // conjunction/opposition rounding. No supplied month overrides the sky.
      const t=value.start+Math.floor((value.end-value.start)*(shukla ? 0.25 : 0.75));
      const {instant}=sky.epoch(t);
      const masa=panchang.getMasa(instant.angle("Sun"),instant.angle("Moon"),new Date(t),"purnimanta");
      const label=names[masa?.index];
      const agreed=label&&masa.isAdhika===(value.kind==="adhika");
      value[key]=Object.freeze({start:value.start,end:value.end,ingresses:value.ingresses,
        kind:value.kind,month:agreed&&value.kind!=="kshaya"?label:null});
    }
    return value[key];
  };
}

// Reuse both signed declination relations and the apparent disk contact
// convention. Never equate an ordinary 27-fold yoga with a Mahapata.
export function createMahapataCalendar(sky){
  const cache=new Map(),api=sky.vectors;
  function calculate(year,month){
    const begin=Date.UTC(year,month-1,1)-3*DAY,finish=Date.UTC(year,month,1)+3*DAY;
    const points=new Map(),result=[];
    function at(t){
      const ms=Math.round(t);
      if(points.has(ms))return points.get(ms);
      const time=api.AstroTime.FromTerrestrialTime(sky.epoch(ms).instant.ttDaysSinceJ2000);
      const body=id=>{
        const v=api.GeoVector(id,time,true),e=api.Ecliptic(v);
        return {longitudeDeg:e.elon,latitudeDeg:e.elat,distance:v.Length()};
      };
      const sun=body("Sun"),moon=body("Moon");
      const d=diagnoseMahapata({sun,moon,obliquityDeg:api.e_tilt(time).tobl});
      const record={eventClass:d.eventClass,...pataContactState({
        sunDeclination:d.sunDeclinationDeg,moonDeclination:d.moonDeclinationDeg,
        sunDistanceAU:sun.distance,moonDistanceAU:moon.distance
      })};
      points.set(ms,record);
      return record;
    }
    for(const type of ["Vyatipata","Vaidhriti"]){
      const key=type.toLowerCase();
      const relation=t=>at(t)[key+"Relation"],clearance=t=>at(t)[key+"Clearance"];
      const roots=scanSmoothRoots(relation,begin,finish,3*3600000,{timeTolerance:1});
      for(const middle of roots.crossings){
        if(at(middle).eventClass!==type)continue;
        function edge(step){
          for(let i=1;i<=72;i++){
            const a=middle+(i-1)*step,b=a+step;
            if(clearance(b)>=0)return Math.round(bisectRoot(clearance,Math.min(a,b),Math.max(a,b),{timeTolerance:1}));
          }
          throw new Error("Unbracketed Mahapata contact");
        }
        result.push(Object.freeze({type,start:edge(-3600000),middle:Math.round(middle),end:edge(3600000)}));
      }
    }
    return result.sort((a,b)=>a.start-b.start);
  }
  return (date,start,end)=>{
    const key=date.slice(0,7);
    if(!cache.has(key))cache.set(key,calculate(...key.split("-").map(Number)));
    return cache.get(key).filter(r=>r.end>start&&r.start<end);
  };
}
