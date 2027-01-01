import {isCalculatedFestivalYear} from "../festival-partial-year.mjs";
import {firstMonthWindow} from "./first-festival-month-window.mjs";
// Scoped recurring Pradosha and ordinary monthly Shivaratri bindings.
import {buildRecurringFestivalReview} from "./generate-annual-festival-review.mjs";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,nextIndex} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
const dayMs=86400000,iso=t=>new Date(t).toISOString().slice(0,10);
const pradoshaTitles=["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"].map(n=>n+" प्रदोष व्रत");
const pradoshaRule="pradosh-trayodashi",shivaRule="masik-shivaratri-nishita";
const mahaKey="महाशिवरात्रि मासिक शिवरात्रि व्रत";
const shivaTitle="मासिक शिवरात्रि";
export function calculateDirectPradoshaShivaratriBatch({annual,previous=null,next=null,catalogue,includeMahashivaratri=false,month=null}){
 const year=annual?.year,start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 const window=month===null?null:firstMonthWindow(year,month,annual?.dailyPanchang);
 if(window&&(previous||next||!Array.isArray(annual?.dailyPanchang)))throw Error("Invalid month review evidence");
 if(!window&&(!Number.isInteger(year)||year<1901||year>2199||!Array.isArray(annual.dailyPanchang)||
   annual.dailyPanchang.length!==(end-start)/dayMs||
   annual.dailyPanchang.some((d,i)=>d?.date!==iso(start+i*dayMs))))
   throw Error("Complete consecutive target-year Panchanga required");
 if(!Array.isArray(catalogue?.templates))throw Error("Shared catalogue required");
 const templates=[],ruleBindings=[];
 for(const title of [...pradoshaTitles,"प्रदोष व्रत",shivaTitle]){
  const matches=catalogue.templates.filter(t=>t.key===title);
  if(matches.length!==1||matches[0].title!==title||!matches[0].description?.trim()||!inPublicFestivalScope(matches[0]))
   throw Error("Invalid recurring content: "+title);
  const shiva=title===shivaTitle;
  // Dates may be valid without enough Trayodashi in Pradosha. Publish
  // only a runtime intersection, never a fallback clock time on these cards.
  templates.push(!shiva&&isCalculatedFestivalYear(year)
    ?{...matches[0],muhurtaRule:"pradosh-trayodashi-overlap"}:matches[0]);
  ruleBindings.push({contentKey:title,ruleId:shiva?shivaRule:pradoshaRule,ruleVersion:shiva?"2":"1",
   source:shiva?"धर्मसिन्धु I, चतुर्दशी निर्णय; निर्णयसिन्धु II, प्रतिमास शिवरात्रि":
    "Existing Pradosha Trayodashi karmakala and two-day source-precedence policy"});
 }
 if(includeMahashivaratri){
  const matches=catalogue.templates.filter(t=>t.key===mahaKey);
  if(matches.length!==1||!matches[0].title?.trim()||!matches[0].description?.trim()||!inPublicFestivalScope(matches[0]))
   throw Error("Invalid Mahashivaratri content");
  templates.push(matches[0]);
  ruleBindings.push({contentKey:mahaKey,ruleId:"mahashivaratri-nishita",ruleVersion:"1",
   source:"धर्मसिन्धु, महाशिवरात्रि निशीथ निर्णय; existing dharmasindhu-maha-nishita-precedence"});
 }
 const recurring=buildRecurringFestivalReview({annual,year,adjacentYears:window?null:{previous,next},month});
 const issues=recurring.adjacentYearContext.filter(b=>b.status!=="context-validated-review-only").map(b=>({side:b.side,reason:b.reason}));
 const verified=side=>recurring.adjacentYearContext.some(b=>b.side===side&&b.status==="context-validated-review-only");
 const raw=[...(verified("previous")?previous.dailyPanchang.slice(-4):[]),...annual.dailyPanchang,...(verified("next")?next.dailyPanchang.slice(0,4):[])];
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
 for(let i=0;i<days.length-1;i++){
  const d=days[i],n=days[i+1],last=d.tithis.at(-1)?.index;
  if(!completeDay(d,n)||![last,nextIndex(last)].includes(n.tithis[0]?.index))
   issues.push({date:d.date,reason:"incomplete-or-inconsistent-tithi-partition"});
 }
 const inventory={year,records:[]},automatic={year,records:[]};
 const belongs=d=>typeof d==="string"&&d.startsWith(year+"-");
 const excludedMaha=[],adjacentOccurrences=[];
 for(const series of recurring.series.filter(s=>[pradoshaRule,shivaRule,"mahashivaratri-nishita","shivaratri-cycle-identity-review"].includes(s.ruleId))){
  for(const c of series.occurrences){
   const shiva=series.targetTithiIndex===28;
   const maha=series.ruleId==="mahashivaratri-nishita";
   if(maha&&!includeMahashivaratri){
    excludedMaha.push({firstEvidenceDate:c.firstEvidenceDate,selectedDate:c.selectedDate});
    continue;
   }
   const date=c.selectedDate;
   const valid=belongs(date)&&date>=c.firstEvidenceDate&&date<=c.lastEvidenceDate;
   const unknown=series.ruleId==="shivaratri-cycle-identity-review";
   const contentKey=maha?mahaKey:shiva?shivaTitle:valid?pradoshaTitles[new Date(date+"T12:00:00Z").getUTCDay()]:"प्रदोष व्रत";
   const ruleId=maha?series.ruleId:shiva?shivaRule:pradoshaRule;
   const occurrenceId=ruleId+"::"+series.targetTithiIndex+"::"+c.firstEvidenceDate;
   const identity={occurrenceId,contentKey,ruleId,ruleVersion:ruleId===shivaRule?"2":"1"};
   inventory.records.push({...identity,mode:"automatic"});
   if(!valid||unknown||(maha&&c.sourcePolicy!=="dharmasindhu-maha-nishita-precedence")||(shiva&&!maha&&c.cycleRuleId!==shivaRule&&c.suppressStandaloneMonthlyCard)){
    automatic.records.push({...identity,calculationStatus:"unresolved"});
    issues.push({occurrenceId,reason:unknown?"shivaratri-cycle-identity-unresolved":(maha?c.warnings?.at(-1):c.warnings?.[0])??c.status,
     ...(c.sourcePrecedence?.evidence&&{sourcePrecedence:c.sourcePrecedence})});continue;
   }
   automatic.records.push({...identity,date,selectedDate:date,calculationStatus:"selected",
    hinduTithi:maha?"फाल्गुन कृष्ण चतुर्दशी":shiva?(c.calendarMonthEvidence?c.calendarMonthEvidence+" ":"")+"कृष्ण चतुर्दशी":
      (series.targetTithiIndex===12?"शुक्ल":"कृष्ण")+" त्रयोदशी",
    calculationEvidence:JSON.stringify({firstEvidenceDate:c.firstEvidenceDate,lastEvidenceDate:c.lastEvidenceDate,
     targetTithiIndex:series.targetTithiIndex,selectionBasis:c.selectionBasis??(maha?c.warnings?.at(-1):c.warnings?.[0])??c.status,
     sourcePrecedence:c.sourcePrecedence??null})});
  }
 }
 for(const c of recurring.adjacentYearOccurrences.filter(c=>[12,27,28].includes(c.targetTithiIndex)))adjacentOccurrences.push(c);
 // Count target-year physical cycles independently of the selected output.
 // The Maha cycle is reserved for its own distinct rule, never duplicated.
 for(const index of [12,27,28]){
  const groups=[];
  for(let i=0;i<days.length;i++){
   if(!days[i].tithis.some(t=>t.index===index))continue;
   if(groups.at(-1)?.end===i-1)groups.at(-1).end=i;else groups.push({start:i,end:i});
  }
  const expected=groups.filter(g=>days.slice(g.start,g.end+1).some(d=>(window?.includes??belongs)(d.date))).map(g=>days[g.start].date).sort();
  const observed=[...inventory.records.filter(r=>r.occurrenceId.includes("::"+index+"::")).map(r=>r.occurrenceId.split("::").at(-1)),
   ...adjacentOccurrences.filter(r=>r.targetTithiIndex===index).map(r=>r.firstEvidenceDate),
   ...(index===28?excludedMaha.map(r=>r.firstEvidenceDate):[])].sort();
  if(JSON.stringify(expected)!==JSON.stringify(observed))issues.push({targetTithiIndex:index,reason:"physical-cycle-inventory-mismatch"});
 }
 const scopedCatalogue={...catalogue,templates};
 let events=null;
 if(!issues.length){
  const assembled=assembleCalculatedFestivalYear({year,inventory,automatic,exceptions:{year,schemaVersion:1,records:[]},catalogue:scopedCatalogue,ruleBindings});
  if(assembled.annual)events=assembled.annual.events;else issues.push(...assembled.report.issues);
 }
 return {year,scope:includeMahashivaratri?"pradosha-and-shivaratri":"pradosha-monthly-shivaratri-only",completeYear:false,publishable:false,
  status:issues.length?"incomplete":"calculated",inventory,automatic,ruleBindings,catalogue:scopedCatalogue,
  excludedMaha,adjacentOccurrences,issues,events};
}
