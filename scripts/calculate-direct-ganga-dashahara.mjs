// Dharmasindhu II, Jyeshtha Dashami: Purvahna, with separate yoga
// precedence if it covers two mornings; prefer Adhika Jyeshtha.
// This publication scope begins with 2032, and adds a date only.
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
const key="गंगा दशहरा", ruleId="ganga-dashahara-unique-purvahna", ruleVersion="1";
const basis="dharmasindhu-ganga-dashahara-sole-purvahna";
export function calculateDirectGangaDashahara({annual,catalogue}){
 const {year}=annual;
 if(year<2032)return null; // historical data untouched; 2031 has conflicting Purvahna decisions
 const matches=catalogue.templates.filter(t=>t.key===key);
 const [original]=matches;
 if(matches.length!==1||original.title!==key||!inPublicFestivalScope(original))throw Error("Invalid Ganga Dashahara template");
 const template={...original,description:"ज्येष्ठ शुक्ल दशमी पर माँ गंगा के अवतरण का स्मरण किया जाता है। गंगा-स्नान, अर्घ्य, स्तोत्र-पाठ और दान की परंपरा है।",
  articleUrl:"https://ourhindudharm.blogspot.com/2013/06/about-Godess-Ganga-on-ganga-dussehra.html",articleLabel:"गंगा दशहरा का महत्व",muhurtaRule:""};
 const rows=reviewAnnualDaytimeObservances(annual).filter(c=>c.name==="ganga"&&c.eligibleMonth);
 const [r]=rows,date=r?.ritualCandidateDate;
 const valid=rows.length===1&&date?.startsWith(year+"-")&&
    r.purvahna.length===1&&r.narrowPurvahna.length===1&&
    Date.parse(r.narrowPurvahna[0].end)-Date.parse(r.narrowPurvahna[0].start)>60000;
 const identity={occurrenceId:[year,ruleId,key].join(":"),contentKey:key,ruleId,ruleVersion};
 return {year,scope:"ganga-dashahara",inventory:{year,records:[{...identity,mode:"automatic"}]},
   automatic:{year,records:[valid?{...identity,date,selectedDate:date,calculationStatus:"selected",calculationEvidence:basis,
    hinduTithi:(r.monthKind==="adhika"?"अधिक ":"")+"ज्येष्ठ शुक्ल दशमी"}:{...identity,calculationStatus:"unresolved"}]},
   catalogue:{templates:[template]},ruleBindings:[{contentKey:key,ruleId,ruleVersion,
    source:"Dharmasindhu II, Jyeshtha, Gangavatara; Nirnayasindhu II, Jyeshtha Dashahara; only an agreeing unique Purvahna without an asserted clock window."}]};
}
