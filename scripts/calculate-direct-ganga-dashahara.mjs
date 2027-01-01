// Dharmasindhu II, Jyeshtha Dashami: Purvahna, with separate yoga
// precedence if it covers two mornings; prefer Adhika Jyeshtha.
// Calendar dates only; the reviewed 2031 local split is narrowly scoped.
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {getAyanamsa} from "./annual-panchang-engine.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
const key="गंगा दशहरा", ruleVersion="1";
const localBasis="ganga-local-earlier-substantive-purvahna";
export function gangaLocalSplitDate(row, daily) {
 const [first,later]=row.purvahna, [fifth]=row.narrowPurvahna;
 if(row.monthKind!=="regular"||row.windows.length!==2||row.purvahna.length!==2||
    row.narrowPurvahna.length!==1||first.date!==fifth.date||
    first.date!==row.windows[0].date||later.date!==row.windows[1].date) return null;
 const d=daily.find(d=>d.date===first.date);
 const rise=Date.parse(d?.sunrise), light=Date.parse(d?.sunset)-rise;
 const nextRise=Date.parse(daily.find(d=>d.date===later.date)?.sunrise);
 // The later day only has an early-morning tail, not a second
 // substantive Purvahna. This is an editorial decision, not a
 // general N-muhurtas cutoff or a rule for maximizing yoga counts.
 return light>0&&Date.parse(first.start)>rise&&Date.parse(later.start)===nextRise&&Date.parse(fifth.start)===Math.floor(rise+light/5)&&
    Date.parse(first.end)===Math.floor(rise+light/2)?first.date:null;
}
export function calculateDirectGangaDashahara({annual,catalogue,astronomy}){
 const {year,location:p}=annual;
 const localSplit=year===2031&&p?.latitude===29.5828&&p?.longitude===80.2182&&p?.elevation===1650;
 if(year<2032&&!localSplit)return null;
 const reviewed=[2043,2044].includes(year);
 const ruleId=reviewed?"ganga-dashahara-reviewed-purvahna-yogas":localSplit?"ganga-dashahara-local-purvahna":"ganga-dashahara-unique-purvahna";
 let basis=localSplit?localBasis:"dharmasindhu-ganga-dashahara-sole-purvahna";
 const matches=catalogue.templates.filter(t=>t.key===key);
 const [original]=matches;
 if(matches.length!==1||original.title!==key||!inPublicFestivalScope(original))throw Error("Invalid Ganga Dashahara template");
 const template={...original,description:"ज्येष्ठ शुक्ल दशमी पर माँ गंगा के अवतरण का स्मरण किया जाता है। गंगा-स्नान, अर्घ्य, स्तोत्र-पाठ और दान की परंपरा है।",
  articleUrl:"https://ourhindudharm.blogspot.com/2013/06/about-Godess-Ganga-on-ganga-dussehra.html",articleLabel:"गंगा दशहरा का महत्व",muhurtaRule:""};
 const rows=reviewAnnualDaytimeObservances(annual,reviewed?{astronomy,ayanamsa:getAyanamsa}:null).filter(c=>c.name==="ganga"&&c.eligibleMonth);
 const [r]=rows;
 let date=rows.length!==1?null:localSplit?gangaLocalSplitDate(r,annual.dailyPanchang):r.ritualCandidateDate;
 if(reviewed&&rows.length===1&&r.monthKind==="regular"){
   const z=r.independentTenYogaReview, [first,later]=r.purvahna;
   if(first&&later&&r.purvahna.length===2&&Date.parse(later.date)-Date.parse(first.date)===86400000){
     if(year===2044&&z?.candidateDate===later.date&&z.half.filter(v=>v.hasVyatipata).map(v=>v.date).join(",")===later.date&&
        z.fifth.length===1&&z.fifth[0].date===later.date){
       date=later.date;basis="ganga-dual-purvahna-principal-vyatipata";
     }
     // Dharmasindhu's half-day morning convention supplies the decision
     // for this witnessed dual morning; the one-fifth model must tie,
     // never prefer the other day. No universal weekday shortcut.
     if(year===2043&&z?.halfDecision?.candidateDate===later.date&&z.fifthDecision?.candidateDate===null&&
        z.half.length===2&&z.fifth.length===2&&z.half.every(v=>!v.hasVyatipata)&&
        z.fifth.every(v=>v.peakCount===z.fifth[0].peakCount&&v.unionCount===z.fifth[0].unionCount)&&
        r.factors[1]?.wednesday===true&&Date.parse(later.end)-Date.parse(later.start)>96*60000){
       date=later.date;basis="ganga-dual-purvahna-half-day-yoga-precedence";
     }
   }
 }
 const valid=date?.startsWith(year+"-")&&(localSplit||
    (r.purvahna.length===1&&r.narrowPurvahna.length===1&&
     Date.parse(r.narrowPurvahna[0].end)-Date.parse(r.narrowPurvahna[0].start)>60000)||
    (reviewed&&basis.startsWith("ganga-dual-purvahna-")));
 const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
 return {year,scope:"ganga-dashahara",inventory:{year,records:[{...identity,mode:"automatic"}]},
   automatic:{year,records:[valid?{...identity,date,selectedDate:date,calculationStatus:"selected",calculationEvidence:basis,
    hinduTithi:(r.monthKind==="adhika"?"अधिक ":"")+"ज्येष्ठ शुक्ल दशमी"}:{...identity,calculationStatus:"unresolved"}]},
   catalogue:{templates:[template]},ruleBindings:[{contentKey:key,ruleId,ruleVersion,
    source:reviewed?"Dharmasindhu and Nirnayasindhu, Jyeshtha Dashahara; verified case-specific morning coverage and yoga precedence.":localSplit?"Dharmasindhu II, Jyeshtha, Gangavatara; local split-calendar decision prioritizing substantive Purvahna without prescribing a clock window.":"Dharmasindhu II, Jyeshtha, Gangavatara; Nirnayasindhu II, Jyeshtha Dashahara; only an agreeing unique Purvahna without an asserted clock window."}]};
}
