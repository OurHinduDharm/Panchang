// Sripatipaddhati I.3–4, III.9–12 (Sastri 1937).
// Isolated classical arithmetic; not a complete Kalabala or Shadbala.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
function requireGraha(id){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
}
export function natonnataBala(id,{nataGhatis}={}){
 requireGraha(id);
 if(!Number.isFinite(nataGhatis)||nataGhatis<0||nataGhatis>30)
  throw new RangeError("Explicit local meridian distance in ghatis, 0–30, required");
 const unnataGhatis=30-nataGhatis;
 const virupas=id==="Mercury"?60:["Sun","Jupiter","Venus"].includes(id)?2*unnataGhatis:2*nataGhatis;
 return {nataGhatis,unnataGhatis,virupas};
}
function requireLongitude(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Unrounded same-frame longitude in [0,360) required");
}
// Explicit Sripati convention: Moon undoubled; Mercury always benefic.
// A doubled lunar Paksha method is not interchangeable with this method.
export function sripatiPakshaBala(id,{sunLongitude,moonLongitude}={}){
 requireGraha(id);requireLongitude(sunLongitude);requireLongitude(moonLongitude);
 const d=Math.abs(sunLongitude-moonLongitude);
 const elongationDegrees=Math.min(d,360-d);
 const beneficVirupas=elongationDegrees/3;
 const virupas=["Moon","Mercury","Jupiter","Venus"].includes(id)?beneficVirupas:60-beneficVirupas;
 return {method:"sripati-III-11-12",elongationDegrees,virupas};
}
