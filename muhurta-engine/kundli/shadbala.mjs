// Partial classical Shadbala: no aggregate strength or interpretation.
// BPHS, R. Santhanam translation, vol. 1 ch. 27 (Uchcha and Naisargika).
import {grahaDignity} from "./graha-classical.mjs";

export const SHADBALA_GRAHAS=Object.freeze(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"]);
const NATURAL_ORDER=Object.freeze(["Saturn","Mars","Mercury","Jupiter","Venus","Moon","Sun"]);
function requireGraha(id){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Shadbala supports the seven classical grahas only");
}
export function naisargikaBala(id){
 requireGraha(id);
 return 60*(NATURAL_ORDER.indexOf(id)+1)/7;
}
export function uchchaBala(id,longitude){
 requireGraha(id);
 // Reuse already defined deep exaltation/debilitation points.
 const {debilitationPoint}=grahaDignity(id,longitude);
 const difference=Math.abs(longitude-debilitationPoint);
 return Math.min(difference,360-difference)/3;
}
export function calculatePartialShadbala(chart){
 if(!Array.isArray(chart?.graha))throw new TypeError("Calculated graha records required");
 const byId=new Map();
 for(const g of chart.graha){
  if(!g||typeof g.id!=="string"||byId.has(g.id))throw new RangeError("Invalid or duplicate graha record");
  byId.set(g.id,g);
 }
 const grahas=SHADBALA_GRAHAS.map(id=>{
  const g=byId.get(id);
  if(!g)throw new RangeError("Missing graha: "+id);
  return {id,uchchaVirupas:uchchaBala(id,g.longitude),naisargikaVirupas:naisargikaBala(id)};
 });
 return {method:"BPHS-27-partial-v1",unit:"virupa",status:"partial",grahas,
  coverage:{sthana:"uchcha-only",naisargika:"calculated",dig:"not-implemented",kala:"not-implemented",cheshta:"not-implemented",drik:"not-implemented"},
  totalVirupas:null,limitation:"Incomplete Shadbala; no total, adequacy ratio or predictive interpretation."};
}
