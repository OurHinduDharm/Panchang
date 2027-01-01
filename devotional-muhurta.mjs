// Devotional source screens; never a universal puja prohibition or a complete muhurta.
const SOURCE="Nirnayasindhu, vrat arambha kala; Madanaratna citing Garga and Satyavrata; Muhurta Chintamani 1.46–47";
const required=["guruPhase","shukraPhase","monthKind"];
const phases=["clear","asta","bala","vriddha","unknown"];
const months=["ordinary","adhika","kshaya","unknown"];
function dayTithi({sunrise,sunset,tithis,targetTithi}){
 if(!Number.isSafeInteger(sunrise)||!Number.isSafeInteger(sunset)||sunset<=sunrise||sunset-sunrise>86400000||!Number.isInteger(targetTithi)||targetTithi<0||targetTithi>29||!Array.isArray(tithis))return null;
 const p=[];
 for(const r of tithis){
  if(!r||!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.end<=r.start||!Number.isInteger(r.index)||r.index<0||r.index>29)return null;
  if(r.start<sunset&&r.end>sunrise)p.push({start:Math.max(sunrise,r.start),end:Math.min(sunset,r.end),index:r.index});
 }
 p.sort((a,b)=>a.start-b.start);
 if(!p.length||p[0].start!==sunrise||p.at(-1).end!==sunset||p.some((r,i)=>i&&(p[i-1].end!==r.start||r.index!==(p[i-1].index+1)%30)))return null;
 const midpoint=sunrise+Math.floor((sunset-sunrise)/2);
 const atRise=p[0].index,atMid=p.find(r=>r.start<=midpoint&&midpoint<r.end).index;
 return {midpoint,atRise,atMid,targetAtBoth:atRise===targetTithi&&atMid===targetTithi};
}
export function vrataFirstOrUdyapanaScreen(input={}){
 const {activity,ruleScope,guruPhase="unknown",shukraPhase="unknown",monthKind="unknown"}=input;
 if(!["vrata-start","vrata-udyapana"].includes(activity))throw new RangeError("Scope limited to vrata initiation and udyapana");
 if(!["general-discretionary","fixed-or-special","unknown"].includes(ruleScope))throw new RangeError("Explicit ritual scope required");
 if(!phases.includes(guruPhase)||!phases.includes(shukraPhase)||!months.includes(monthKind))throw new RangeError("Invalid phase or month");
 if(ruleScope!=="general-discretionary")return {source:SOURCE,status:"specific-rule-required",failed:[],missing:["vrata-specific-vidhi"]};
 const tithi=dayTithi(input),missing=[],failed=[];
 if(!tithi)missing.push("tithi-coverage");
 else if(!tithi.targetAtBoth)failed.push("target-tithi-not-at-sunrise-and-midday");
 const supplied={guruPhase,shukraPhase,monthKind};
 for(const key of required){if(supplied[key]==="unknown")missing.push(key);else if(key==="monthKind"?supplied[key]!=="ordinary":supplied[key]!=="clear")failed.push(key)}
 return {source:SOURCE,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,tithi,pending:["vrata-specific-vidhi","nitya-yoga-early-ghati","bhadra-exceptions","weekday-specific-allowance","other-ritual-conditions"]};
}
// MC 2.2,3,6,7,34: Kshipra, Dhruva, Revati, Chara, Maitra, Magha.
// Abhijit is included in the textual Kshipra class, but its separate arc
// cannot be inferred from 27-star indices. No final verdict from this screen.
const shantiStars=new Set([0,7,12,3,11,20,25,26,6,14,21,22,23,4,13,16,9]);
export function devotionalAnushthanaNakshatra({activity,nakshatra}={}){
 if(!["shantika","mangalika","paushtika"].includes(activity))throw new RangeError("Unsupported ritual");
 if(!Number.isInteger(nakshatra)||nakshatra<0||nakshatra>26)throw new RangeError("Nakshatra");
 return {source:"Muhurta Chintamani 2.2–7, 2.34",status:shantiStars.has(nakshatra)?"incomplete":"not-specified-in-27-star-screen",nakshatraMatches:shantiStars.has(nakshatra),pending:["abhijit-membership","planetary-placements-and-strength","nimitta-specific-exception","ritual-specific-vidhi"]};
}

// MC 2.34 Piyushadhara, printed p.77 / digital p.93.
// Maitra is a named class in MC 2.7, but some translations read Anuradha
// alone; use the common core as conservative default, no false prohibition.
const commonShantiStars=new Set([0,7,12,3,11,20,25,26,6,14,21,22,23,16,9]);
const dharmaStars=new Set([16,0,7,12,6,14,21,22,23,3,11,20,25]);
const isInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function optionalIndex(v,a,b,name){if(v!=null&&!isInt(v,a,b))throw new RangeError(name)}
function optionalBool(v,name){if(v!=null&&typeof v!=="boolean")throw new TypeError(name)}
const sourceResult=(source,failed,missing,pending,extra={})=>({source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending,...extra});
/** Houses supplied explicitly by a validated chart convention, not silently
 * inferred from signs. Naimittika scope has only the documented phase
 * exception; it is never assumed from the ritual name alone. */
export function shantiAnushthanaScreen(input={}){
 const {activity,nakshatra,abhijit=null,sunHouse=null,moonHouse=null,jupiterHouse=null,guruPhase="unknown",shukraPhase="unknown",ritualScope="unknown"}=input;
 if(!["shantika","mangalika","paushtika"].includes(activity))throw new RangeError("Unsupported ritual");
 optionalIndex(nakshatra,0,26,"nakshatra");optionalBool(abhijit,"abhijit");
 for(const [name,v] of [["sunHouse",sunHouse],["moonHouse",moonHouse],["jupiterHouse",jupiterHouse]])optionalIndex(v,1,12,name);
 if(!phases.includes(guruPhase)||!phases.includes(shukraPhase)||!["discretionary","naimittika-shanti","unknown"].includes(ritualScope))throw new RangeError("Explicit source scope");
 if(ritualScope==="naimittika-shanti"&&activity!=="shantika")throw new RangeError("Exception only confirmed for naimittika shanti");
 const failed=[],missing=[],pending=["ritual-specific-vidhi","other-source-specific-doshas"],exceptions=[];
 if(nakshatra==null&&abhijit!==true)missing.push("nakshatra");
 else if(abhijit!==true&&!commonShantiStars.has(nakshatra)){
  if(shantiStars.has(nakshatra))pending.push("maitra-reading-variant");
  else if(abhijit==null)missing.push("abhijit-membership");
  else failed.push("nakshatra");
 }
 for(const [name,v,want] of [["sunHouse",sunHouse,10],["moonHouse",moonHouse,4],["jupiterHouse",jupiterHouse,1]]){
  if(v==null)missing.push(name);else if(v!==want)failed.push(name);
 }
 if(ritualScope==="unknown")missing.push("ritual-scope");
 for(const [key,phase] of [["guruPhase",guruPhase],["shukraPhase",shukraPhase]]){
  if(ritualScope==="naimittika-shanti"){if(phase!=="clear")exceptions.push(key);continue}
  if(phase==="unknown")missing.push(key);
  else if(phase!=="clear"){if(ritualScope==="discretionary")failed.push(key);else pending.push("phase-scope-undecided")}
 }
 return sourceResult("MC 2.34; Piyushadhara p.77",failed,missing,pending,{exceptions});
}
/** MC 2.30 dharmakriya: source commentary explicitly counts 13 nakshatras
 * excluding Abhijit in the 27-star list, Sunday and four benefic weekdays,
 * Mercury/Jupiter shadvarga, Jupiter in lagna, personal guru-bala.
 * Caller supplies verified varga and bala predicates; do not infer from
 * Jupiter's mere presence or one sign. */
export function dharmakriyaScreen(input={}){
 const {nakshatra,abhijit=null,weekday,jupiterHouse=null,mercuryOrJupiterVarga=null,personalGuruBala=null}=input;
 optionalIndex(nakshatra,0,26,"nakshatra");optionalIndex(weekday,0,6,"weekday");optionalIndex(jupiterHouse,1,12,"jupiterHouse");
 for(const [name,v] of [["abhijit",abhijit],["mercuryOrJupiterVarga",mercuryOrJupiterVarga],["personalGuruBala",personalGuruBala]])optionalBool(v,name);
 const failed=[],missing=[];
 if(nakshatra==null&&abhijit!==true)missing.push("nakshatra");
 else if(abhijit!==true&&!dharmaStars.has(nakshatra)){
  // Commentary counts 13; its Abhijit inclusion is not independently
  // established here. Never convert a missing star class into permission.
  if(abhijit==null)missing.push("abhijit-membership");
  else failed.push("nakshatra");
 }
 if(abhijit===true&&!dharmaStars.has(nakshatra))missing.push("dharmakriya-abhijit-source-scope");
 const check=(name,v,ok)=>{if(v==null)missing.push(name);else if(!ok(v))failed.push(name)};
 check("weekday",weekday,v=>[0,1,3,4,5].includes(v));
 check("jupiterHouse",jupiterHouse,v=>v===1);
 check("mercuryOrJupiterVarga",mercuryOrJupiterVarga,v=>v);
 check("personalGuruBala",personalGuruBala,v=>v);
 return sourceResult("MC 2.30; Piyushadhara p.75",failed,missing,["ritual-specific-vidhi","varga-and-guru-bala-provider-validation"]);
}
