import {firstMonthWindow} from "./first-festival-month-window.mjs";
// Scoped named recurring fasts: existing Smarta and moonrise decisions.
// Scoped ordinary Smarta-householder Trisprisha; other traditions remain separate.
import {buildRecurringFestivalReview} from "./generate-annual-festival-review.mjs";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions,reviewTrisprishaParanaWindows} from "../ekadashi-trisprisha.mjs";
import {calculateEkadashiParanaWindow} from "../ekadashi-parana.mjs";
import {completeDay,nextIndex,reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {months,namedRecurringContentKey,namedRecurringFallback} from "./named-recurring-content.mjs";
const ms=Date.parse,dayMs=86400000,iso=t=>new Date(t).toISOString().slice(0,10);
// The complete Dashami/Ekadashi/Trayodashi sunrise cycle establishes
// the ordinary Smarta-householder candidate. The independently calculated
// local Drik references for both pakshas validate the existing Aparahna
// rule and the distinct following-day Trayodashi morning exception.
// No Gregorian dates, reference times, or guessed tradition in this helper.
export function resolveScopedSmartaTrisprishaParana(days,index){
 const evidence=reviewTrisprishaParanaWindows(days,index);
 if(evidence.status!=="source-review-required")return null;
 const {earlierFast:early,laterFast:late}=evidence;
 if(early.pratah||!early.aparahna||!late.pratahDiagnostic||!late.trayodashiAtSunrise)return null;
 const input={dwadashiStart:early.dwadashi.start,dwadashiEnd:early.dwadashi.end};
 const earlier=calculateEkadashiParanaWindow({...input,sunrise:days[1].sunrise,sunset:days[1].sunset});
 const later=calculateEkadashiParanaWindow({...input,sunrise:days[2].sunrise,sunset:days[2].sunset});
 const agrees=(candidate,window)=>candidate.windowStart===window.start&&candidate.windowEnd===window.end;
 if(earlier.status!=="afternoon-window"||later.status!=="parana-after-dwadashi-ended-before-sunrise"||
    !agrees(earlier,early.aparahna)||!agrees(later,late.pratahDiagnostic))return null;
 return {fastDate:early.fastDate,paranaDate:early.paranaDate,
  hariVasaraEnd:earlier.hariVasaraEnd,window:early.aparahna,
  alternate:{fastDate:late.fastDate,paranaDate:late.paranaDate,window:late.pratahDiagnostic,
   dwadashiEndedBeforeSunrise:true},tradition:"smarta-householder",
  basis:"dharmasindhu-smarta-trisprisha-aparahna",publishable:false};
}
export function calculateDirectNamedVrataBatch({annual,previous=null,next=null,catalogue,month=null}){
 const year=annual?.year,start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 const window=month===null?null:firstMonthWindow(year,month,annual?.dailyPanchang);
 if(window&&(previous||next||!Array.isArray(annual?.dailyPanchang)))throw Error("Invalid month review evidence");
 if(!window&&(!Number.isInteger(year)||year<1901||year>2199||!Array.isArray(annual.dailyPanchang)||
 annual.dailyPanchang.length!==(end-start)/dayMs||annual.dailyPanchang.some((d,i)=>d?.date!==iso(start+i*dayMs))))
 throw Error("Complete consecutive target-year Panchanga required");
 if(!Array.isArray(catalogue?.templates))throw Error("Shared catalogue required");
 const byKey=new Map();
 for(const t of catalogue.templates){
  if(!t?.key||byKey.has(t.key))throw Error("Duplicate or missing catalogue key");
  byKey.set(t.key,t);
 }
 const requested=[10,25,18].flatMap(index=>{
  const keys=new Set([...months.map(m=>namedRecurringContentKey(index,m,"regular")),namedRecurringContentKey(index,months[0],"adhika")]);
  // Existing single-occurrence permanent Vikata binding owns this rite.
  keys.delete("विकट संकष्टी चतुर्थी");
  return [...keys].map(key=>({key,index}));
 });
 const validSource=source=>typeof source?.description==="string"&&source.description.trim()&&
  typeof source.title==="string"&&source.title.trim()&&inPublicFestivalScope(source);
 // Check exact sources before deriving any other card from a shared template.
 // Report the blocked source itself, not the first card to use its fallback.
 for(const {key} of requested){
  if(byKey.has(key)&&!validSource(byKey.get(key)))throw Error("Invalid named recurring content: "+key);
 }
 const templates=[],ruleBindings=[];
 for(const {key,index} of requested){
  const genericKey=index===18?"एकदन्त संकष्टी चतुर्थी":"जया एकादशी";
  const generic=byKey.get(genericKey);
  const source=byKey.get(key)??(validSource(generic)?namedRecurringFallback(key,index,generic):null);
  if(!validSource(source))throw Error("Missing named recurring content: "+key+
   (generic?"":" (shared source unavailable: "+genericKey+")"));
  templates.push({...source,key,muhurtaRule:source.muhurtaRule||(index===18?"sankashti-chaturthi-moonrise":"ekadashi-parana")});
  ruleBindings.push({contentKey:key,ruleId:index===18?"sankashti-moonrise":"ekadashi-smarta-udaya",ruleVersion:index===18?"1":"2",
   source:index===18?"Existing Purnimanta named Sankashti and local moonrise policy":"Dharmasindhu Smarta ubhayadhikya later; guarded Trisprisha Aparahna with local Drik verification; existing Purnimanta naming"});
 }
 const recurring=buildRecurringFestivalReview({annual,year,adjacentYears:window?null:{previous,next},month});
 const issues=recurring.adjacentYearContext.filter(b=>b.status!=="context-validated-review-only").map(b=>({side:b.side,reason:b.reason}));
 const verified=side=>recurring.adjacentYearContext.some(b=>b.side===side&&b.status==="context-validated-review-only");
 const raw=[...(verified("previous")?previous.dailyPanchang.slice(-4):[]),...annual.dailyPanchang,...(verified("next")?next.dailyPanchang.slice(0,4):[])];
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
 const belongs=d=>typeof d==="string"&&d.startsWith(year+"-");
 for(let i=0;i<days.length-1;i++){
  const d=days[i],n=days[i+1],last=d.tithis.at(-1)?.index;
  if(!completeDay(d,n)||![last,nextIndex(last)].includes(n.tithis[0]?.index))issues.push({date:d.date,reason:"incomplete-or-inconsistent-tithi-partition"});
 }
 const cycles=reviewTithiWindowCycles(days,[10,25,18].flatMap(index=>months.map(m=>["named-recurring",m,index])),(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
 const inventory={year,records:[]},automatic={year,records:[]},reservedVikata=[],unidentified=[];
 const relevant=recurring.series.filter(s=>["ekadashi-smarta-udaya","sankashti-moonrise"].includes(s.ruleId));
 for(const s of relevant)for(const c of s.occurrences){
  const index=s.targetTithiIndex;
  const matches=cycles.filter(r=>r.index===index&&r.firstEvidenceDate===c.firstEvidenceDate&&r.windows.length&&["regular","adhika"].includes(r.monthKind));
  const cycle=matches.length===1?matches[0]:null,key=cycle&&namedRecurringContentKey(index,cycle.month,cycle.monthKind);
  const occurrenceId=s.ruleId+"::"+index+"::"+c.firstEvidenceDate;
  if(!key){unidentified.push({occurrenceId,index,firstEvidenceDate:c.firstEvidenceDate});issues.push({occurrenceId,reason:"missing-or-ambiguous-lunar-cycle-identity"});continue;}
  if(key==="विकट संकष्टी चतुर्थी"){reservedVikata.push({occurrenceId,firstEvidenceDate:c.firstEvidenceDate,date:c.selectedDate,contentKey:key});continue;}
  const identity={occurrenceId,contentKey:key,ruleId:s.ruleId,ruleVersion:index===18?"1":"2"};
  inventory.records.push({...identity,mode:"automatic"});
  if(!belongs(c.selectedDate)||!cycle.windows.some(w=>w.date===c.selectedDate)||c.paranaRequiresReview){
   const issue={occurrenceId,reason:c.paranaRequiresReview?"parana-requires-review":c.warnings?.[0]??"recurring-date-unresolved"};
   // Preserve the source-backed household date separately from the release
   // decision. Parana and alternate traditions remain independent gates.
   // Do not put a provisional date on an unresolved automatic record.
   if(index!==18&&c.trisprishaAlternatives?.length===1){
    const alt=c.trisprishaAlternatives[0];
    const choice=alt.alternatives.find(a=>a.tradition==="smarta-householder");
    const localDays=alt.sunriseDates.map(date=>days.find(d=>d.date===date));
    if(choice?.selectedDate&&belongs(choice.selectedDate)&&cycle.windows.some(w=>w.date===choice.selectedDate)&&localDays.every(Boolean)){
     const parana=reviewTrisprishaParanaWindows(localDays,index);
     const resolved=resolveScopedSmartaTrisprishaParana(localDays,index);
     if(resolved&&resolved.fastDate===choice.selectedDate&&localDays.every(d=>belongs(d.date))){
      automatic.records.push({...identity,date:resolved.fastDate,selectedDate:resolved.fastDate,calculationStatus:"selected",
       hinduTithi:(cycle.monthKind==="adhika"?"अधिक ":"")+cycle.month+(index===10?" शुक्ल एकादशी":" कृष्ण एकादशी"),
       calculationEvidence:JSON.stringify({index,month:cycle.month,monthKind:cycle.monthKind,windows:cycle.windows,
        reason:choice.selectionBasis,parana:resolved})});
      continue;
     }
     if(parana.status==="source-review-required"){
      issue.fastDateCandidate=choice.selectedDate;
      issue.candidateTradition=choice.tradition;
      issue.selectionBasis=choice.selectionBasis;
      issue.trisprishaAlternatives=alt.alternatives;
      issue.paranaEvidence=parana;
      issue.reason="smarta-date-candidate-parana-unresolved";
     }
    }
   }
   automatic.records.push({...identity,calculationStatus:"unresolved"});
   issues.push(issue);continue;
  }
  automatic.records.push({...identity,date:c.selectedDate,selectedDate:c.selectedDate,calculationStatus:"selected",
   hinduTithi:(cycle.monthKind==="adhika"?"अधिक ":"")+cycle.month+(index===10?" शुक्ल एकादशी":index===25?" कृष्ण एकादशी":" कृष्ण चतुर्थी"),
   calculationEvidence:JSON.stringify({index,month:cycle.month,monthKind:cycle.monthKind,windows:cycle.windows,reason:c.selectionBasis??c.warnings?.[0]??c.status})});
 }
 const adjacentOccurrences=recurring.adjacentYearOccurrences.filter(c=>[10,25,18].includes(c.targetTithiIndex));
 for(const index of [10,25,18]){
  const groups=[];
  for(let i=0;i<days.length;i++){
   if(!days[i].tithis.some(t=>t.index===index))continue;
   if(groups.at(-1)?.end===i-1)groups.at(-1).end=i;else groups.push({start:i,end:i});
  }
  const expected=groups.filter(g=>days.slice(g.start,g.end+1).some(d=>(window?.includes??belongs)(d.date))).map(g=>days[g.start].date).sort();
  const observed=[...inventory.records.filter(r=>r.occurrenceId.includes("::"+index+"::")).map(r=>r.occurrenceId.split("::").at(-1)),
   ...unidentified.filter(r=>r.index===index).map(r=>r.firstEvidenceDate),
   ...adjacentOccurrences.filter(r=>r.targetTithiIndex===index).map(r=>r.firstEvidenceDate),
   ...(index===18?reservedVikata.map(r=>r.firstEvidenceDate):[])].sort();
  if(JSON.stringify(expected)!==JSON.stringify(observed))issues.push({targetTithiIndex:index,reason:"physical-cycle-inventory-mismatch"});
 }
 const scopedCatalogue={...catalogue,templates};
 let events=null;
 if(!issues.length){
  const result=assembleCalculatedFestivalYear({year,inventory,automatic,catalogue:scopedCatalogue,ruleBindings,exceptions:{year,schemaVersion:1,records:[]}});
  if(result.annual)events=result.annual.events;else issues.push(...result.report.issues);
 }
 return {year,scope:"named-ekadashi-sankashti-except-vikata",completeYear:false,publishable:false,status:issues.length?"incomplete":"calculated",
  inventory,automatic,ruleBindings,catalogue:scopedCatalogue,issues,unidentified,reservedVikata,adjacentOccurrences,events};
}

// Gita Jayanti is the commemorative card on the independently resolved
// regular Smarta Mokshada date. It is not a second fasting/Parana card.
export function calculateGitaJayantiCompanion(named,catalogue){
 const {year}=named,contentKey="गीता जयंती",ruleId="gita-jayanti-smarta-mokshada",ruleVersion="1";
 const template=catalogue.templates.find(t=>t.key===contentKey);
 if(!template||template.title!==contentKey||!template.description?.trim()||!inPublicFestivalScope(template))
  throw Error("Missing or invalid Gita Jayanti catalogue card");
 const ruleBindings=[{contentKey,ruleId,ruleVersion,
  source:"Haryana Gazette: regular Margashirsha Shukla Ekadashi; Kurukshetra observance and approved local Smarta Mokshada companion date."}];
 const inventory={year,records:[]},automatic={year,records:[]};
 for(const parent of named.automatic.records){
  const first=/^ekadashi-smarta-udaya::10::(\d{4}-\d{2}-\d{2})$/.exec(parent.occurrenceId)?.[1];
  if(!first||parent.ruleId!=="ekadashi-smarta-udaya"||parent.ruleVersion!=="2"||parent.contentKey!=="मोक्षदा एकादशी")continue;
  const identity={occurrenceId:ruleId+"::"+first,contentKey,ruleId,ruleVersion};
  inventory.records.push({...identity,mode:"automatic"});
  let ev;
  try{ev=JSON.parse(parent.calculationEvidence);}catch{}
  const hinduTithi="मार्गशीर्ष शुक्ल एकादशी";
  const valid=parent.calculationStatus==="selected"&&parent.date===parent.selectedDate&&parent.hinduTithi===hinduTithi&&
    parent.date?.startsWith(year+"-")&&ev?.index===10&&ev.month==="मार्गशीर्ष"&&ev.monthKind==="regular"&&
    Array.isArray(ev.windows)&&ev.windows.some(w=>w.date===parent.date&&ms(w.start)<ms(w.end));
  automatic.records.push(valid?{...identity,date:parent.date,selectedDate:parent.date,hinduTithi,
    calculationStatus:"selected",calculationEvidence:parent.occurrenceId}:{...identity,calculationStatus:"unresolved"});
 }
 return {year,scope:"gita-jayanti",inventory,automatic,ruleBindings,
  catalogue:{templates:[{...template,muhurtaRule:""}]}};
}
