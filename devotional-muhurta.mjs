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
