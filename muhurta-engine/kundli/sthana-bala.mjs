// Three isolated Sthana Bala components. BPHS ch. 27 vv. 5–6 in the
// cited Sanskrit edition. No aggregate Shadbala or house-system default.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const feminine=new Set(["Moon","Venus"]);
const neuter=new Set(["Mercury","Saturn"]);
function requireGraha(id){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
}
function requireSign(n){
 if(!Number.isInteger(n)||n<1||n>12)throw new RangeError("Valid sign or house 1–12 required");
}
export function ojhayugmaBala(id,rashi,navamshaRashi){
 requireGraha(id);requireSign(rashi);requireSign(navamshaRashi);
 const parity=feminine.has(id)?0:1;
 const rashiVirupas=rashi%2===parity?15:0;
 const navamshaVirupas=navamshaRashi%2===parity?15:0;
 return {rashiVirupas,navamshaVirupas,totalVirupas:rashiVirupas+navamshaVirupas};
}
export function drekkanaBala(id,longitude){
 requireGraha(id);
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Unrounded longitude required");
 const drekkana=Math.floor((longitude%30)/10)+1;
 const preferred=feminine.has(id)?3:neuter.has(id)?2:1;
 return {drekkana,preferredDrekkana:preferred,virupas:drekkana===preferred?15:0};
}
// Caller must explicitly choose and supply a house assignment.
// This function does not infer a house from longitude, or replace Sripati.
export function kendradiBala(house,{houseSystem}={}){
 requireSign(house);
 if(!["whole-sign","sripati"].includes(houseSystem))throw new RangeError("Explicit house convention required");
 const index=(house-1)%3;
 return {house,houseSystem,category:["kendra","panaphara","apoklima"][index],virupas:[60,30,15][index]};
}
