// Sripatipaddhati II.2–6, III.20, Sastri 1937 pp15–20,51–52.
// Classical arithmetic only; not the full-sign aspect-label system.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const BASE=Object.freeze([0,0,15,45,30,0,60,45,30,15,0,0,0]);
const SPECIAL=Object.freeze({Mars:[3,7],Jupiter:[4,8],Saturn:[2,9]});
function requireGraha(id){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
}
function requireLongitude(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Unrounded longitude in [0,360) required");
}
export function sripatiAngularAspect(id,fromLongitude,toLongitude){
 requireGraha(id);requireLongitude(fromLongitude);requireLongitude(toLongitude);
 const d=toLongitude-fromLongitude;
 const arcDegrees=d<0?d+360:d;
 const i=Math.min(11,Math.floor(arcDegrees/30));
 const fraction=(arcDegrees-30*i)/30;
 const at=k=>SPECIAL[id]?.includes(k)?60:BASE[k];
 const virupas=at(i)+(at(i+1)-at(i))*fraction;
 return {method:"sripati-II-2-6",arcDegrees,virupas};
}
export function sripatiDrigBala(targetId,positions,classification){
 requireGraha(targetId);
 if(!Array.isArray(positions)||positions.length!==7||!classification||typeof classification!=="object")
  throw new RangeError("Seven positions and explicit benefic/malefic classification required");
 const byId=new Map();
 for(const p of positions){
  requireGraha(p?.id);requireLongitude(p.longitude);
  if(byId.has(p.id))throw new RangeError("Duplicate graha");
  byId.set(p.id,p.longitude);
 }
 const contributions=SHADBALA_GRAHAS.filter(id=>id!==targetId).map(id=>{
  const kind=Object.hasOwn(classification,id)?classification[id]:null;
  if(kind!=="benefic"&&kind!=="malefic")throw new RangeError("Explicit classification required: "+id);
  const {arcDegrees,virupas:aspectVirupas}=sripatiAngularAspect(id,byId.get(id),byId.get(targetId));
  return {id,kind,arcDegrees,aspectVirupas,virupas:(kind==="benefic"?1:-1)*aspectVirupas/4};
 });
 return {method:"sripati-III-20",targetId,contributions,virupas:contributions.reduce((sum,c)=>sum+c.virupas,0)};
}
