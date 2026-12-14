// BPHS, Padmanabha Sharma ed., ch.28 vv.7,12. Isolated partial components.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const weakest=Object.freeze({Sun:4,Moon:10,Mars:4,Mercury:7,Jupiter:7,Venus:10,Saturn:1});
function requireGraha(id){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
}
function longitudeRequired(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Unrounded longitude in [0,360) required");
}
export function digBala(id,longitude,sripati){
 requireGraha(id);longitudeRequired(longitude);
 if(sripati?.method!=="sripati-madhya-sandhi"||!Array.isArray(sripati.houses)||sripati.houses.length!==12)
  throw new RangeError("Explicit Sripati bhava madhyas required");
 const centres=new Map();
 for(const h of sripati.houses){
  if(!Number.isInteger(h?.house)||h.house<1||h.house>12||centres.has(h.house))throw new RangeError("Invalid house numbering");
  longitudeRequired(h.madhya);centres.set(h.house,h.madhya);
 }
 // Validate opposing angular anchors rather than accepting sign labels.
 for(const n of [1,4]){
  if(Math.abs(Math.abs(centres.get(n)-centres.get(n+6))-180)>1e-8)throw new RangeError("Invalid opposing angular centres");
 }
 const weakestHouse=weakest[id],weakestLongitude=centres.get(weakestHouse);
 const delta=Math.abs(longitude-weakestLongitude);
 return {weakestHouse,weakestLongitude,virupas:Math.min(delta,360-delta)/3};
}
const rulers=Object.freeze({day:Object.freeze(["Mercury","Sun","Saturn"]),night:Object.freeze(["Moon","Venus","Mars"])});
// Supply actual local sunrise/sunset instants upstream; night may span midnight.
// Same time scale/units for all three timestamps. Half-open interval [start,end).
export function tribhagaBala(id,instant,{period,start,end}={}){
 requireGraha(id);
 if(!Object.hasOwn(rulers,period)||![instant,start,end].every(Number.isFinite)||!(start<end)||instant<start||instant>=end)
  throw new RangeError("Valid containing day/night interval required");
 const third=Math.min(2,Math.floor(3*((instant-start)/(end-start))));
 const lord=rulers[period][third];
 return {period,third:third+1,lord,virupas:id==="Jupiter"||id===lord?60:0};
}
