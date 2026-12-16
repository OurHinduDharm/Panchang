import {firstMonthWindow} from "./first-festival-month-window.mjs";
// Scoped recurring calculation; no historical festival-date mapping.
// The existing selected-case policies are reused, not widened. Unresolved
// Shukla Ashtami precedence and incomplete physical cycles remain held.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,nextIndex} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {reviewMahaAshtamiSourcePrecedence,reviewAnnualMonthlyDurgashtami} from "./annual-monthly-durgashtami-evidence.mjs";
import {reviewDirectKrishnaAshtami} from "./annual-existing-ritual-evidence.mjs";
import {reviewAnnualDarsha} from "./annual-shraddha-evidence.mjs";
import {reviewAnnualMonthlySkanda} from "./annual-monthly-skanda-evidence.mjs";
import {reviewAdjacentMonthlyCycles} from "./annual-adjacent-monthly-cycles.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
const ms=Date.parse,dayMs=86400000;
const iso=t=>new Date(t).toISOString().slice(0,10);
const rules=[
 {title:"मासिक दुर्गाष्टमी",index:7,tithi:"अष्टमी",ruleId:"monthly-durgashtami-shukla-para-review",
  source:"धर्मसिन्धु I, उद्देश 14; निर्णयसिन्धु I, अष्टमी; वीरमित्रोदय सामान्यतिथिनिर्णय; existing conservative selected-case policy (unresolved cases held)",review:reviewAnnualMonthlyDurgashtami},
 {title:"मासिक स्कन्द षष्ठी",index:5,tithi:"षष्ठी",ruleId:"monthly-skanda-panchami-shashthi-review",ruleVersion:"2",
  source:"धर्मसिन्धु I, उद्देश 11–12; Panchami–Shashthi daylight conjunction and unique complete sunrise-day precedence",review:reviewAnnualMonthlySkanda}
];
const ashtamiRules=[
 {title:"मासिक कालाष्टमी",kind:"kala",excludeRegular:"मार्गशीर्ष",muhurtaRule:"kalashtami-pradosh"},
 {title:"मासिक कृष्ण जन्माष्टमी",kind:"krishna",excludeRegular:"भाद्रपद",muhurtaRule:"janmashtami-nishita"},
 {title:"कालभैरव जयंती",key:"कालभैरव जयंती मासिक कालाष्टमी",kind:"bhairava",onlyRegular:"मार्गशीर्ष",muhurtaRule:"kalashtami-pradosh"}
].map(r=>({...r,index:22,paksha:"कृष्ण",tithi:"अष्टमी",ruleId:"ashtami-"+r.kind+"-guarded-date",
 ruleVersion:r.kind==="krishna"?"1":"2",
 source:({
  kala:"Existing qualified Pradosha; Drik Panchang's published Vrataraj night-prevalence reading for the narrow earlier-night calendar-only case",
  bhairava:"Existing annual night-vrata geometry; Nirnayasindhu II Margashirsha and Dharmasindhu I Ashtami for a calendar-only Jayanti when Madhyahna is complete and prior Pradosha is absent",
  krishna:"Existing Nishitha and guarded night precedence"
 })[r.kind],
 review:annual=>reviewDirectKrishnaAshtami(annual,r.kind)}));
const darshaRule={
 title:"दर्श अमावस्या", index:29, paksha:"कृष्ण", tithi:"अमावस्या",
 ruleId:"darsha-amavasya-aparahna", review:reviewAnnualDarsha,
 source:"धर्मसिन्धु I, उद्देश 24; निर्णयसिन्धु I, दर्श; local Drik calendar comparison: prior Sinivali label when both Aparahnas absent; individual traditions remain distinct",
 // Reuse the standalone wording already used in the unified annual draft.
 fallback:{key:"दर्श अमावस्या",title:"दर्श अमावस्या",category:"अमावस्या",
 description:"अमावस्या की व्याप्ति में दर्श अमावस्या का श्राद्ध, तर्पण और दान किया जाता है।"}
};
export function calculateDirectMonthlyVrataBatch({annual,previous=null,next=null,catalogue,includeDarsha=false,includeAshtami=false,includeMahaAshtami=false,month=null}){
 const year=annual?.year,start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 const window=month===null?null:firstMonthWindow(year,month,annual?.dailyPanchang);
 if(window&&(previous||next||!Array.isArray(annual?.dailyPanchang)))throw Error("Invalid month review evidence");
 if(!window&&(!Number.isInteger(year)||year<1901||year>2199||!Array.isArray(annual.dailyPanchang)||
   annual.dailyPanchang.length!==(end-start)/dayMs||
   annual.dailyPanchang.some((d,i)=>d?.date!==iso(start+i*dayMs))))
   throw new Error("Complete consecutive target-year Panchanga required");
 if(!Array.isArray(catalogue?.templates))throw new Error("Shared festival catalogue required");
 const templates=[],ruleBindings=[],issues=[],inventory={year,records:[]},automatic={year,records:[]};
 const activeRules=[...rules,...(includeDarsha?[darshaRule]:[]),...(includeAshtami?ashtamiRules:[])];
 for(const rule of activeRules){
  const base=catalogue.templates.filter(t=>t.key===(rule.key??rule.title));
  const source=base[0]??rule.fallback;
  if(base.length>1||(!rule.key&&source?.title!==rule.title)||!source.description?.trim()||!inPublicFestivalScope(source))
   throw new Error("Invalid monthly content binding: "+rule.title);
  for(const title of rule.onlyRegular?[rule.key]:[rule.title,"अधिक "+rule.title]){
   const exact=catalogue.templates.filter(t=>t.key===title);
   if(exact.length>1)throw new Error("Duplicate monthly content binding: "+title);
   const original=exact[0]??{...source,key:title,title};
   const template=rule.kind?{...original,title:rule.key?rule.title:title,muhurtaRule:rule.muhurtaRule}:original;
   if(template.title!==(rule.key?rule.title:title)||!template.description?.trim()||!inPublicFestivalScope(template))
    throw new Error("Invalid monthly content binding: "+title);
   templates.push(template);
   ruleBindings.push({contentKey:title,ruleId:rule.ruleId,ruleVersion:rule.ruleVersion??"1",source:rule.source});
  }
 }
 const mahaKey="शारदीय नवरात्र महाष्टमी माँ महागौरी",mahaRule="navratri-mahashtami-source-consensus";
 if(includeMahaAshtami){
  const matches=catalogue.templates.filter(t=>t.key===mahaKey);
  if(matches.length!==1||matches[0].title!=="शारदीय नवरात्र महाष्टमी — माँ महागौरी"||!matches[0].description?.trim()||!inPublicFestivalScope(matches[0]))
   throw Error("Missing Mahashtami content");
  templates.push(matches[0]);
  ruleBindings.push({contentKey:mahaKey,ruleId:mahaRule,ruleVersion:"2",
   source:"पुरश्चरणार्णव 11.238 एवं टीका; निर्णयसिन्धु एक घटिका और समयप्रकाश तीन मुहूर्त; source agreement for an isolated sunrise; धर्मसिन्धु, आश्विन, for the separate complete first day and Pithoragarh one-ghati calendar policy"});
 }
 const seam=window?{boundaries:[]}:reviewAdjacentMonthlyCycles(annual,{previous,next});
 const verified=side=>seam.boundaries.some(b=>b.side===side&&b.status==="context-validated-review-only");
 for(const b of seam.boundaries)if(b.status!=="context-validated-review-only")issues.push({side:b.side,reason:b.reason});
 const raw=[...(verified("previous")?previous.dailyPanchang.slice(-4):[]),
  ...annual.dailyPanchang,...(verified("next")?next.dailyPanchang.slice(0,4):[])];
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const belongs=d=>typeof d==="string"&&d.startsWith(year+"-");
 for(let i=0;i<days.length-1;i++){
  const d=days[i],n=days[i+1];
  if(!completeDay(d,n)||![d.tithis.at(-1)?.index,nextIndex(d.tithis.at(-1)?.index)].includes(n.tithis[0]?.index))
   issues.push({date:d.date,reason:"incomplete-or-inconsistent-tithi-partition"});
 }
 const adjacentOccurrences=[];
 for(const rule of activeRules){
  const cycles=rule.review({...annual,dailyPanchang:raw});
  // Independently count physical occurrences of the index, even if a
  // month label was missing and the named-cycle selector returned no row.
  const groups=[];
  for(let i=0;i<days.length;i++){
   if(!days[i].tithis.some(t=>t.index===rule.index))continue;
   if(groups.at(-1)?.end===i-1)groups.at(-1).end=i;
   else groups.push({start:i,end:i});
  }
  for(const g of groups){
   const dates=days.slice(g.start,g.end+1).map(d=>d.date);
   if(!dates.some(window?.includes??belongs))continue;
   const first=dates[0],matches=cycles.filter(c=>c.firstEvidenceDate===first);
   const c=matches.length===1?matches[0]:null;
   if(rule.excludeRegular&&c?.monthKind==="regular"&&c.month===rule.excludeRegular)continue;
   if(rule.onlyRegular&&!(c?.monthKind==="regular"&&c.month===rule.onlyRegular))continue;
   if(includeMahaAshtami&&rule.index===7&&c?.month==="आश्विन"&&c.monthKind==="regular"&&c.cycleId){
    const decision=reviewMahaAshtamiSourcePrecedence(c,byDate,annual.location);
    const date=decision.selectedDate;
    const identity={occurrenceId:mahaRule+"::"+c.cycleId,contentKey:mahaKey,ruleId:mahaRule,ruleVersion:"2"};
    inventory.records.push({...identity,mode:"automatic"});
    if(belongs(date)&&dates.includes(date)){
      automatic.records.push({...identity,date,selectedDate:date,calculationStatus:"selected",
       hinduTithi:"आश्विन शुक्ल अष्टमी",calculationEvidence:JSON.stringify({selectionBasis:decision.reason,alternatives:decision.alternatives,windows:c.windows})});
    }else{
      automatic.records.push({...identity,calculationStatus:"unresolved"});
      issues.push({occurrenceId:identity.occurrenceId,reason:decision.reason,alternatives:decision.alternatives});
    }
    // Annual rite replaces the monthly label only when both genuinely
    // select the same date. An unresolved or different monthly decision
    // is not evidence for merging two distinct ritual decisions.
    if(date&&date===c.selectedDate)continue;
   }
   // Calendar label only: the Madhava Sagni/Sinivali alternative agrees
   // with the locally witnessed Drik/Hindu Calendar Darsha dates.
   // Do not overwrite the research resolver or infer a reader's tradition.
   const alternatives=c?.traditionAlternatives??[];
   const sinivali=alternatives.find(a=>a.tradition==="sagni-madhava"&&a.basis==="sinivali-purva");
   const kuhu=alternatives.find(a=>a.tradition==="niragni-madhava"&&a.basis==="kuhu-para");
   const calendarException=rule.index===29&&!c?.selectedDate&&c?.reason==="no-aparahna-tradition-dependent"&&
    dates.length===2&&alternatives.length===2&&sinivali?.date===dates[0]&&kuhu?.date===dates[1];
   const selected=calendarException?sinivali.date:c?.selectedDate;
   const basis=calendarException?"darsha-calendar-sinivali-purva":c?.selectionBasis;
   if(selected&&c.cycleId&&dates.includes(selected)&&!belongs(selected)){
    adjacentOccurrences.push({ruleId:rule.ruleId,cycleId:c.cycleId,selectedDate:selected,ownerYear:Number(selected.slice(0,4))});
    continue;
   }
   const contentKey=rule.key??((c?.monthKind==="adhika"?"अधिक ":"")+rule.title);
   const occurrenceId=rule.ruleId+"::"+(c?.cycleId??first);
   const identity={occurrenceId,contentKey,ruleId:rule.ruleId,ruleVersion:rule.ruleVersion??"1"};
   inventory.records.push({...identity,mode:"automatic"});
   if(!c?.cycleId||!["regular","adhika"].includes(c.monthKind)||!belongs(selected)||
      !dates.includes(selected)||!basis){
    const reason=matches.length!==1?"missing-or-ambiguous-cycle-identity":c.reason??"unresolved-cycle";
    automatic.records.push({...identity,calculationStatus:"unresolved"});
    issues.push({occurrenceId,reason,...(c?.traditionAlternatives?.length&&{traditionAlternatives:c.traditionAlternatives})});continue;
   }
   const localDay=byDate.get(selected), rise=ms(localDay?.sunrise), set=ms(localDay?.sunset);
   const [tithiStart,tithiEnd]=c.cycleId.split("/").map(ms);
   const bhairavaNightOnly=rule.kind==="bhairava"&&rise<set&&tithiStart<tithiEnd&&
     (tithiStart>=rise+3*(set-rise)/5||tithiEnd<=rise+2*(set-rise)/5);
   automatic.records.push({...identity,date:selected,selectedDate:selected,calculationStatus:"selected",
    hinduTithi:(c.monthKind==="adhika"?"अधिक ":"")+c.month+" "+(rule.paksha??"शुक्ल")+" "+rule.tithi,
    calculationEvidence:JSON.stringify({cycleId:c.cycleId,windows:c.windows,reason:c.reason,selectionBasis:basis,
     ...(rule.kind&&{ritualWindows:c.ritualWindows,...(c.calendarLabelOnly&&{calendarLabelOnly:true})}),
     ...(bhairavaNightOnly&&{bhairavaNightOnly:true}),
     ...(calendarException&&{calendarLabelOnly:true,traditionAlternatives:alternatives})})});
  }
 }
 const scopedCatalogue={...catalogue,templates};
 let events=null;
 if(!issues.length){
  const result=assembleCalculatedFestivalYear({year,inventory,automatic,exceptions:{year,schemaVersion:1,records:[]},
   catalogue:scopedCatalogue,ruleBindings});
  if(result.annual)events=result.annual.events;else issues.push(...result.report.issues);
 }
 return {year,scope:includeDarsha?"monthly-durgashtami-skanda-darsha":"monthly-durgashtami-skanda-only",completeYear:false,publishable:false,
  status:issues.length?"incomplete":"calculated",inventory,automatic,ruleBindings,catalogue:scopedCatalogue,adjacentOccurrences,issues,events};
}
