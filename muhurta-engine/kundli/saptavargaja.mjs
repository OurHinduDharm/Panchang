// Sripatipaddhati, Sastri 1937, III.2–3, printed pp22–30.
// Explicit natal relationship/moolatrikona inputs: no unreviewed house convention.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
import {grahaDignity} from "./graha-classical.mjs";
import {vargaRashi} from "./shodashavarga.mjs";
export const SAPTAVARGA=Object.freeze([1,2,3,7,9,12,30]);
const LORDS=Object.freeze(["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"]);
const weights=Object.freeze([1.875,3.75,7.5,15,22.5]);
const labels=Object.freeze(["great-enemy","enemy","neutral","friend","great-friend"]);
// compoundByLord is an explicitly established natal compound relationship
// (integer -2..2), NOT a friendship recomputed in each divisional chart.
// natalMoolatrikona is explicitly supplied by the selected source convention.
export function sripatiSaptavargaja(id,longitude,{compoundByLord,natalMoolatrikona}={}){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
 const dignity=grahaDignity(id,longitude);
 if(typeof natalMoolatrikona!=="boolean"||!compoundByLord||typeof compoundByLord!=="object"||
  (natalMoolatrikona&&!dignity.moolatrikonaSign))throw new RangeError("Explicit consistent natal inputs required");
 const components=SAPTAVARGA.map(division=>{
  const rashi=vargaRashi(longitude,division),lord=LORDS[rashi-1];
  if(division===1&&natalMoolatrikona)return {division,rashi,lord,dignity:"moolatrikona",virupas:45};
  if(lord===id)return {division,rashi,lord,dignity:"own",virupas:30};
  const score=Object.hasOwn(compoundByLord,lord)?compoundByLord[lord]:null;
  if(!Number.isInteger(score)||score< -2||score>2)throw new RangeError("Explicit compound relationship required: "+lord);
  return {division,rashi,lord,dignity:labels[score+2],virupas:weights[score+2]};
 });
 return {method:"sripati-III-2-3",unit:"virupa",id,components,virupas:components.reduce((sum,c)=>sum+c.virupas,0)};
}
