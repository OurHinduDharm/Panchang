#!/usr/bin/env node
import {months,namedRecurringContentKey,namedRecurringFallback} from "./named-recurring-content.mjs";
import {buildManvadiCardPreview} from "./manvadi-card-preview.mjs";
import {calculatePermanentFestivalOccurrences} from "./calculate-bound-festival-occurrences.mjs";
import {getPermanentManvadiBindings} from "./permanent-festival-rule-bindings.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {reviewTithiWindowCycles,completeDay} from "../festival-tithi-partitions.mjs";
import {preferredKrishnaManvadiShraddha} from "../manvadi-observances.mjs";
// Review only: never write into data/festivals or approve a calculated date.
import {createRequire} from "node:module";
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {reviewAnnualNarasimhaDwadashi,reviewAnnualNirajana,reviewAnnualKrishnaManvadi,resolveAnnualShuklaManvadi,buildFestivalRuleContexts,resolveFestivalObservanceFromAnnualPanchang} from "../festival-rule-engine.mjs";

import {sankrantiContentKey,annualCatalogueEvidence} from "./annual-catalogue-evidence.mjs";
import {selectShravanaWeekday} from "./annual-shared-slot-evidence.mjs";
import {reviewAdjacentMonthlyCycles,hasVerifiedAdjacentSelection} from "./annual-adjacent-monthly-cycles.mjs";

import {buildEkadashiTrisprishaReview} from "./review-ekadashi-trisprisha.mjs";
import {resolveTrisprishaSourcePrecedence,normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewShivaratriSourcePrecedence} from "../shivaratri-nishita-review.mjs";
import {reviewVinayakaCycle} from "../vinayaka-madhyahna-review.mjs";

const TRISPRISHA_TRADITIONS=["smarta-householder","smarta-mumukshu","vaishnava"];
function trisprishaAlternatives(result){
  const cycles=(result.evaluations??[]).filter(row=>row.pattern==="dasami-ekadashi-trayodashi-sunrise-sequence-with-dwadashi-ksaya");
  if(!cycles.length)return [];
  return cycles.map(cycle=>({sunriseDates:cycle.sunriseDates,month:cycle.month,index:cycle.index,
    alternatives:TRISPRISHA_TRADITIONS.map(tradition=>({tradition,...resolveTrisprishaSourcePrecedence(cycle,tradition),autoApproved:false}))}));
}

export function buildAnnualManvadiInventory(dailyPanchang) {
  const shukla = resolveAnnualShuklaManvadi(dailyPanchang).map(row => {
    const {selectedDate,...evidence} = row;
    return {...evidence,candidateDate:row.shraddhaCandidateDate ?? null,selectedDate:null,autoApproved:false,publishable:false};
  });
  const krishna = reviewAnnualKrishnaManvadi(dailyPanchang);
  const preferredKrishna = preferredKrishnaManvadiShraddha(
    normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang)));
  const summarize = rows => ({
    total: rows.length,
    candidateDates: rows.filter(row => row.candidateDate).length,
    manualReview: rows.filter(row => row.status === "manual-review").length,
    reasons: Object.fromEntries([...new Set(rows.map(row => row.reason ?? "unspecified"))]
      .sort().map(reason => [reason, rows.filter(row => (row.reason ?? "unspecified") === reason).length])),
    monthKinds: Object.fromEntries(["regular","adhika","unconfirmed"].map(kind => [
      kind, rows.filter(row => (row.monthKind ?? "unconfirmed") === kind).length
    ]))
  });
  return {
    schemaVersion: 1,
    policy: "research-only; no auto-approval; candidate dates are not publication decisions",
    shukla: {counts: summarize(shukla), occurrences: shukla},
    krishna: {counts: summarize(krishna), occurrences: krishna},
    preferredKrishnaShraddha: {counts: summarize(preferredKrishna), occurrences: preferredKrishna}
  };
}

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const validYear=y=>Number.isInteger(y)&&y>=1900&&y<=2200;
const isoDay=(year,offset)=>new Date(Date.UTC(year,0,1+offset)).toISOString().slice(0,10);
export function validateAnnualInput(annual,year){
  if(!validYear(year)||annual?.year!==year||!Array.isArray(annual.dailyPanchang))throw new Error("Annual year or daily Panchang missing");
  const count=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  if(annual.dailyPanchang.length!==count||annual.dailyPanchang.some((day,i)=>day.date!==isoDay(year,i)||!Array.isArray(day.tithiIntervals)||!day.tithiIntervals.length||!Number.isFinite(Date.parse(day.sunrise))||!Number.isFinite(Date.parse(day.sunset))))throw new Error("Incomplete or nonconsecutive annual daily Panchang");
  if(annual.dailyPanchang.some((day,i)=>!(Date.parse(day.sunrise)<Date.parse(day.sunset))||(i+1<count&&!(Date.parse(day.sunset)<Date.parse(annual.dailyPanchang[i+1].sunrise)))))throw new Error("Invalid or overlapping annual daylight intervals");
}
const recordKey=e=>e.date+"::"+e.title;
// A mapped card may have only one of several independently named rites.
// Keep legacy card-level totals, but expose exact evidence gaps separately.
// A deliberate whole-title binding is not proof of each component's rule.
export function auditCompositeEvidence(source,decisions){
  const byKey=new Map(decisions.map(row=>[row.recordKey,row]));
  const rows=source.filter(e=>/\s+\/\s+/.test(e.title)&&!byKey.get(recordKey(e))?.singleObservanceAlias).map(event=>{
    const decision=byKey.get(recordKey(event));
    const titles=event.title.split(/\s+\/\s+/);
    const bound=new Set((decision?.components??[]).map(c=>c.title));
    const explicitComponentTitles=titles.filter(title=>bound.has(title));
    const missingExplicitComponentTitles=titles.filter(title=>!bound.has(title));
    const wholeCardBinding=bound.has(event.title);
    const status=wholeCardBinding?"whole-card-binding":!missingExplicitComponentTitles.length?"all-explicit-components":
      explicitComponentTitles.length?"partial-explicit-components":"no-explicit-components";
    return {recordKey:recordKey(event),title:event.title,cardMapped:!!decision,wholeCardBinding,
      explicitComponentTitles,missingExplicitComponentTitles,manifestRuleId:decision?.selector?.ruleId??null,status,publishable:false};
  });
  return {counts:{compositeCards:rows.length,wholeCardBindings:rows.filter(r=>r.wholeCardBinding).length,
    allExplicitComponents:rows.filter(r=>r.status==="all-explicit-components").length,
    partialExplicitComponents:rows.filter(r=>r.status==="partial-explicit-components").length,
    noExplicitComponents:rows.filter(r=>r.status==="no-explicit-components").length},rows,
    note:"Explicit component evidence only. A manifest selector or a whole-card binding is recorded separately; neither proves every named rite or grants publication approval."};
}
// Owner-selected source precedence for independently named Parashurama cards.
// Never use one component's rule to approve a combined card.
const parashuramaPolicyFor=(ruleId,title)=>ruleId==="parashurama-jayanti-pradosha-review"&&title==="परशुराम जयंती"
  ?{parashuramaSourcePolicy:"dharmasindhu-first-yama"}:{};

// Index the same complete local Chaturthi cycle evidence by its civil dates.
function vinayakaReviewIndex(dailyPanchang){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate=new Map();
  for(let i=0;i<days.length;i++){
    if(!days[i].tithis.some(r=>r.index===3))continue;
    const first=i;
    while(i+1<days.length&&days[i+1].tithis.some(r=>r.index===3))i++;
    const cycle=days.slice(first,i+1);
    const review=reviewVinayakaCycle(cycle);
    for(const day of cycle)byDate.set(day.date,review);
  }
  return byDate;
}
function vinayakaConflictEvidence(index,ruleId,result){
  if(ruleId!=="vinayaka-chaturthi-madhyahna"&&ruleId!=="vinayaka-chaturthi")return null;
  const dates=result?.selectedDate?[result.selectedDate]:(result?.evaluations??[]).map(e=>e.date);
  const conflicts=[...new Set(dates.map(date=>index.get(date)).filter(r=>r?.textualDisagreement))];
  if(!conflicts.length)return null;
  const cycles=conflicts.map(review=>({sourceCandidateDate:review.sourceCandidateDate,purusharthaCandidateDate:review.purusharthaCandidateDate,textualDisagreement:true}));
  return cycles.length===1?cycles[0]:{textualDisagreement:true,cycles};
}

// A target tithi can extend from the first day into the second, or from
// the penultimate day into the last. Check the cycle, not just its chosen day.
function yearEdgeCycles(days){
  const byDate=new Map();
  for(const step of [1,-1]){
    const edge=step===1 ? 0 : days.length-1;
    for(const index of new Set(days[edge].tithis.map(row=>row.index))){
      for(let i=edge;days[i]?.tithis.some(row=>row.index===index);i+=step){
        if(!byDate.has(days[i].date))byDate.set(days[i].date,new Set());
        byDate.get(days[i].date).add(index);
      }
    }
  }
  return byDate;
}
function needsAdjacentYear(date,selector,edges,days){
  if(!date)return false;
  if(date===days[0].date || date===days.at(-1).date)return true;
  return (selector.targetTithiIndices??[selector.targetTithiIndex]).some(index=>edges.get(date)?.has(index));
}

// This exact reviewed title names a single Smarta rite, not two rites.
function isParivartiniAlias(event,selector) {
  return event.title==="परिवर्तिनी / पार्श्व एकादशी (स्मार्त)" &&
    event.hinduTithi==="भाद्रपद शुक्ल एकादशी / द्वादशी व्याप्ति" &&
    event.muhurtaRule==="ekadashi-parana" && selector.ruleId==="ekadashi-smarta-udaya" &&
    selector.lunarMonth==="भाद्रपद" && selector.paksha==="शुक्ल पक्ष" &&
    selector.targetTithiIndex===10 && (selector.monthKind==null||selector.monthKind==="regular") &&
    (!selector.targetTithiIndices||(selector.targetTithiIndices.length===1&&selector.targetTithiIndices[0]===10));
}

// An explicit historical manifest selector belongs to a named rite, not to
// the entire composite card. Reuse the already evaluated result only for
// exact known names and matching lunar selectors; never copy a sibling date.
const compositeManifestProfiles = new Map([
  ["नाग पंचमी",["nag-panchami-special-review","श्रावण",4]],
  ["पौष पुत्रदा एकादशी",["ekadashi-smarta-udaya","पौष",10]],
  ["आमलकी एकादशी",["ekadashi-smarta-udaya","फाल्गुन",10]],
  ["कामदा एकादशी",["ekadashi-smarta-udaya","चैत्र",10]],
  ["इन्दिरा एकादशी",["ekadashi-smarta-udaya","आश्विन",25]],
  ["मोक्षदा एकादशी",["ekadashi-smarta-udaya","मार्गशीर्ष",10]]
]);
export function bindCompositeManifestComponent(event,decision) {
  const titles=event.title.split(/\s+\/\s+/);
  if(titles.length<2||!decision?.selector||decision.selectedDate||decision.singleObservanceAlias)return null;
  const selector=decision.selector;
  const matches=titles.filter(title=>{
    const profile=compositeManifestProfiles.get(title);
    if(!profile)return false;
    const [rule,month,index]=profile;
    const paksha=index>=15?"कृष्ण पक्ष":"शुक्ल पक्ष";
    const label=month+" "+(index>=15?"कृष्ण":"शुक्ल")+" "+(index===4?"पंचमी":"एकादशी");
    return decision.ruleId===rule&&selector.ruleId===rule&&selector.lunarMonth===month&&
      selector.targetTithiIndex===index&&selector.paksha===paksha&&
      (selector.monthKind==null||selector.monthKind==="regular")&&
      (!selector.targetTithiIndices||(selector.targetTithiIndices.length===1&&selector.targetTithiIndices[0]===index))&&
      typeof event.hinduTithi==="string"&&event.hinduTithi.startsWith(label);
  });
  if(matches.length!==1)return null;
  const warnings=(decision.warnings??[]).filter(w=>w!=="composite-card-requires-independent-component-decisions");
  const held=warnings.some(w=>["adjacent-year-context-required","vinayaka-textual-precedence-disagreement","duplicate-target-date-title"].includes(w));
  const selectedDate=held?null:decision.calculatedCandidateDate??null;
  return {title:matches[0],ruleId:decision.ruleId,selector,
    selectedDate,calculatedCandidateDate:decision.calculatedCandidateDate??null,
    selectionBasis:decision.selectionBasis??null,warnings,
    ...(decision.trisprishaAlternatives?{trisprishaAlternatives:decision.trisprishaAlternatives}:{}),
    status:selectedDate?"date-selected-needs-source-approval":"manual-review",
    bindingBasis:"explicit-named-manifest-component",publishable:false};
}

// A separate, review-only monthly calendar of independently selected rites.
// Source-card content is intentionally not cloned to individual components.
// Distinct dates stay distinct; unresolved siblings cannot erase a valid
// component calculation or acquire that component's date.
export function buildIndependentCompositeCalendar(decisions,year,days,edges=yearEdgeCycles(buildFestivalRuleContexts(days))){
  const monthly=Object.fromEntries(Array.from({length:12},(_,i)=>[year+"-"+String(i+1).padStart(2,"0"),[]]));
  const calendarDates=new Set(days.map(d=>d.date));
  const standaloneKeys=new Set(decisions.filter(row=>row.selectedDate&&(row.singleObservanceAlias||!row.sourceTitle.includes(" / ")))
    .map(row=>row.selectedDate+"::"+row.sourceTitle));
  const proposed=[],held=[],plans=[];
  for(const row of decisions){
    const titles=row.sourceTitle.split(/\s+\/\s+/);
    if(titles.length<2||row.singleObservanceAlias)continue;
    const components=row.components??[];
    // A whole-title alias is not evidence for splitting the constituent names.
    if(components.some(c=>c.title===row.sourceTitle))continue;
    const plan={recordKey:row.recordKey,sourceTitle:row.sourceTitle,components:[],publishable:false};
    plans.push(plan);
    for(const title of titles){
      const matches=components.filter(c=>c.title===title);
      const c=matches.length===1?matches[0]:null;
      const date=c?.selectedDate;
      const selector=c?.selector;
      const warnings=c?.warnings??[];
      const reason=matches.length!==1?"missing-or-ambiguous-component-binding":
        !c.ruleId||!date?"component-date-not-selected":
        !calendarDates.has(date)||!date.startsWith(year+"-")?"date-outside-target-year":
        (needsAdjacentYear(date,selector??{},edges,days)&&!hasVerifiedAdjacentSelection(c,date,year))||warnings.includes("adjacent-year-context-required")?"adjacent-year-context-required":
        warnings.includes("duplicate-target-date-title")||warnings.includes("vinayaka-textual-precedence-disagreement")?"component-conflict-held":null;
      const item={recordKey:row.recordKey,sourceTitle:row.sourceTitle,title,ruleId:c?.ruleId??null,
        selectedDate:reason?null:date??null,status:reason?"manual-review":"date-selected-needs-source-approval",
        ...(reason?{reason}:{}),selectionBasis:c?.selectionBasis??null,publishable:false};
      plan.components.push(item);
      if(reason)held.push(item);else proposed.push(item);
    }
  }
  const byDateTitle=new Map();
  for(const item of proposed){
    const key=item.selectedDate+"::"+item.title;
    if(!byDateTitle.has(key))byDateTitle.set(key,[]);
    byDateTitle.get(key).push(item);
  }
  const selected=[];
  for(const [key,items] of byDateTitle){
    if(items.length>1||standaloneKeys.has(key)){
      for(const item of items){
        item.selectedDate=null;item.status="manual-review";item.reason="duplicate-target-date-title";
        held.push(item);
      }
    }else{
      const item=items[0];
      monthly[item.selectedDate.slice(0,7)].push(item);
      selected.push(item);
    }
  }
  for(const rows of Object.values(monthly))rows.sort((a,b)=>a.selectedDate.localeCompare(b.selectedDate)||a.title.localeCompare(b.title)||a.recordKey.localeCompare(b.recordKey));
  for(const plan of plans){
    const dates=[...new Set(plan.components.map(c=>c.selectedDate).filter(Boolean))].sort();
    plan.status=plan.components.some(c=>!c.selectedDate)?"partial-or-held":dates.length===1?"all-components-same-day":"all-components-split-days";
    plan.dateGroups=dates.map(date=>({date,titles:plan.components.filter(c=>c.selectedDate===date).map(c=>c.title)}));
  }
  return {year,status:"review-only-not-approved",publishable:false,monthly,plans,held,
    counts:{selectedComponents:selected.length,heldComponents:held.length,
      sameDayCards:plans.filter(p=>p.status==="all-components-same-day").length,
      splitDayCards:plans.filter(p=>p.status==="all-components-split-days").length},
    note:"Independent review entries only. No inherited description, article link, publication approval or parent card promotion."};
}

export function buildAnnualFestivalReview({annual,manifest,sourceMonths,year,astronomy=null,gangaEphemeris=null,adjacentYears=null}){
  validateAnnualInput(annual,year);
  if(!validYear(manifest?.year)||!Array.isArray(manifest.mappings)||!Array.isArray(sourceMonths)||sourceMonths.length!==12)throw new Error("Missing explicit source mapping or complete source catalogue");
  const sourceYear=manifest.year;
  const vinayakaIndex=vinayakaReviewIndex(annual.dailyPanchang);
  const edges=yearEdgeCycles(buildFestivalRuleContexts(annual.dailyPanchang));
  if(sourceMonths.some((m,i)=>m.year!==sourceYear||m.month!==i+1||!Array.isArray(m.events)))throw new Error("Source catalogue month mismatch");
  const source=sourceMonths.flatMap(m=>m.events);
  const byKey=new Map();
  for(const event of source){const key=recordKey(event);byKey.set(key,[...(byKey.get(key)||[]),event]);}
  const mapped=new Set();
  const decisions=[];
  const mappingDiagnostics=[];
  const seenMappingKeys=new Set();
  for(const mapping of manifest.mappings){
    if(seenMappingKeys.has(mapping.recordKey))throw new Error("Duplicate mapping: "+mapping.recordKey);
    seenMappingKeys.add(mapping.recordKey);
    const rows=byKey.get(mapping.recordKey)||[];
    if(rows.length!==1){
      mappingDiagnostics.push({recordKey:mapping.recordKey,ruleId:mapping.ruleId,status:"manual-review",selectedDate:null,reason:"source-card-missing-or-ambiguous",sourceMatches:rows.length,publishable:false});
      continue;
    }
    mapped.add(mapping.recordKey);
    const event=rows[0];
    const descriptor={id:mapping.observanceId,dateType:"tithi",ruleId:mapping.ruleId,lunarMonth:mapping.lunarMonth,paksha:mapping.paksha,targetTithiIndex:mapping.targetTithiIndex,targetTithiIndices:mapping.targetTithiIndices,monthKind:mapping.monthKind,...(mapping.ekadashiTradition!=null?{ekadashiTradition:mapping.ekadashiTradition}:{}),...parashuramaPolicyFor(mapping.ruleId,event.title)};
    // No year-specific Gregorian date is supplied to the resolver.
    const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,annual.dailyPanchang);
    const date=result.selectedDate;
    const inYear=typeof date==="string"&&date.startsWith(year+"-");
    // Boundary days need adjacent-year context, not an assumed previous/next sunrise.
    const boundary=inYear && needsAdjacentYear(date,descriptor,edges,annual.dailyPanchang);
    // A rule for one component cannot select an entire slash-joined card.
    // Some slash titles are synonyms, but synonym equivalence requires explicit
    // review, not automatic string inference. Preserve the candidate as evidence.
    const alternatives=trisprishaAlternatives(result);
    const singleObservanceAlias=isParivartiniAlias(event,descriptor);
    const composite=!singleObservanceAlias&&/\s+\/\s+/.test(event.title);
    const vinayakaConflict=vinayakaConflictEvidence(vinayakaIndex,mapping.ruleId,result);
    decisions.push({recordKey:mapping.recordKey,sourceTitle:event.title,sourceHinduTithi:event.hinduTithi??null,sourceClassification:mapping.classification,sourceReason:mapping.reason,
      ruleId:mapping.ruleId,selector:descriptor,calculatedCandidateDate:inYear?date:null,
      ...(singleObservanceAlias?{singleObservanceAlias:true}:{}),
      selectedDate:inYear&&!boundary&&!composite&&!vinayakaConflict?date:null,status:boundary||composite||vinayakaConflict?"manual-review":result.status,
      warnings:[...(result.warnings||[]),...(boundary?["adjacent-year-context-required"]:[]),...(composite?["composite-card-requires-independent-component-decisions"]:[]),...(vinayakaConflict?["vinayaka-textual-precedence-disagreement"]:[])],
      ...(vinayakaConflict?{vinayakaSourceReview:vinayakaConflict}:{}),
      ...(alternatives.length?{trisprishaAlternatives:alternatives}:{}),
      ...(result.udayaFallbackReview?{udayaFallbackReview:result.udayaFallbackReview}:{}),
      selectionBasis:result.selectionBasis??null,reviewStatus:"needs-review",publishable:false,
      // Stable content only; old dates, weekday titles and muhurta times are not public cards.
      sourceContent:{title:event.title,description:event.description??"",category:event.category??"",articleUrl:event.articleUrl??"",articleLabel:event.articleLabel??"",secondaryArticleUrl:event.secondaryArticleUrl??"",secondaryArticleLabel:event.secondaryArticleLabel??""}});
  }
  const manifestMatches=decisions.length;
  const adjacentMonthlyCycleReview=adjacentYears?reviewAdjacentMonthlyCycles(annual,adjacentYears):null;
  const {componentsFor,reports}=annualCatalogueEvidence({annual,sourceMonths,year,astronomy,gangaEphemeris,adjacentMonthlyCycleReview});
  const existing=new Map(decisions.map(row=>[row.recordKey,row]));
  for(const [key,rows] of byKey){
    if(rows.length!==1)continue;
    const [event]=rows;
    const components=componentsFor(event);
    const manifestComponent=bindCompositeManifestComponent(event,existing.get(key));
    if(manifestComponent&&!components.some(c=>c.title===manifestComponent.title))components.push(manifestComponent);
    if(!components.length)continue;
    if(existing.has(key)){
      const row=existing.get(key);
      row.components=components;
      // A historical Kartika-only manual review mapping must not block
      // the exact monthly rite once its separate rule has been evaluated.
      // Do not promote regional Soorasamharam or any combined card.
      const monthlySkanda=components.length===1&&components[0].title===event.title&&
        components[0].ruleId==="monthly-skanda-panchami-shashthi-review"&&
        event.title==="मासिक स्कन्द षष्ठी"&&row.ruleId==="skanda-shashthi-kartika-review"?components[0]:null;
      if(monthlySkanda){
        const date=monthlySkanda.selectedDate;
        const inYear=typeof date==="string"&&date.startsWith(year+"-");
        const boundary=inYear&&needsAdjacentYear(date,row.selector,edges,annual.dailyPanchang)&&!hasVerifiedAdjacentSelection(monthlySkanda,date,year);
        row.manifestRuleId=row.ruleId;
        row.manifestWarnings=row.warnings;
        row.ruleId=monthlySkanda.ruleId;
        row.calculatedCandidateDate=inYear?date:null;
        row.selectedDate=inYear&&!boundary?date:null;
        row.selectionBasis=monthlySkanda.selectionBasis;
        row.status=row.selectedDate?"date-selected-needs-source-approval":"manual-review";
        row.warnings=["primary-source-and-publication-approval-still-required",...(boundary?["adjacent-year-context-required"]:[])];
      }
      continue;
    }
    const standalone=components.length===1 && components[0].title===event.title;
    const candidate=standalone ? components[0].selectedDate : null;
    const boundary=(candidate===annual.dailyPanchang[0].date || candidate===annual.dailyPanchang.at(-1).date)&&!hasVerifiedAdjacentSelection(components[0],candidate,year);
    const selectedDate=boundary ? null : candidate;
    decisions.push({recordKey:key,sourceTitle:event.title,sourceHinduTithi:event.hinduTithi,
      sourceContent:event,components,ruleId:standalone?components[0].ruleId:null,
      selectedDate,calculatedCandidateDate:candidate,status:selectedDate?"date-selected-needs-source-approval":"manual-review",
      ...(standalone&&components[0].selectionBasis?{selectionBasis:components[0].selectionBasis}:{}),
      warnings:[...(standalone?[]:["composite-card-requires-independent-component-decisions"]),...(boundary?["adjacent-year-context-required"]:[])],
      reviewStatus:"needs-review",publishable:false});
    mapped.add(key);
  }
  // Historical occurrences can converge on the same target-year card.
  // Keep both source records as evidence without selecting either twice.
  const targetKeys=new Map();
  for(const row of decisions.filter(row=>row.selectedDate)){
    const key=row.selectedDate+"::"+row.sourceTitle;
    if(!targetKeys.has(key))targetKeys.set(key,[]);
    targetKeys.get(key).push(row);
  }
  for(const rows of targetKeys.values())if(rows.length>1)for(const row of rows){
    row.selectedDate=null;
    row.status="manual-review";
    row.warnings.push("duplicate-target-date-title");
  }
  const unmapped=source.filter(e=>!mapped.has(recordKey(e))).map(e=>({recordKey:recordKey(e),title:e.title,hinduTithi:e.hinduTithi??null,status:"manual-review",reason:"explicit-observance-rule-mapping-required",publishable:false}));
  // Compare the historical dates only after resolving independent candidates.
  const comparison = year === sourceYear ? compareSourceDates(decisions, unmapped) : null;
  const monthlyReview=Object.fromEntries(Array.from({length:12},(_,i)=>[year+"-"+String(i+1).padStart(2,"0"),[]]));
  for(const decision of decisions)if(decision.selectedDate&&monthlyReview[decision.selectedDate.slice(0,7)])monthlyReview[decision.selectedDate.slice(0,7)].push(decision);
  for(const rows of Object.values(monthlyReview))rows.sort((a,b)=>a.selectedDate.localeCompare(b.selectedDate)||a.recordKey.localeCompare(b.recordKey));
  const decisionBlockers=auditAnnualDecisionBlockers(source,decisions,unmapped);
  return {schemaVersion:1,year,sourceYear,status:"review-only-not-approved",publishable:false,location:annual.location??null,...reports,...(adjacentMonthlyCycleReview?{adjacentMonthlyCycleReview}:{}),componentCoverage:auditCompositeEvidence(source,decisions),decisionBlockers,decisionReadiness:buildDecisionReadiness(source,decisions,decisionBlockers,year),independentCompositeCalendar:buildIndependentCompositeCalendar(decisions,year,annual.dailyPanchang,edges),counts:{sourceCards:source.length,mapped:decisions.length,selected:decisions.filter(d=>d.selectedDate).length,unresolved:decisions.filter(d=>!d.selectedDate).length,unmapped:unmapped.length},monthlyReview,decisions,unmapped,comparison,
    mappingDiagnostics,inventory:{manifestMappings:manifest.mappings.length,matchedSourceMappings:manifestMatches,additionalComponentMappedCards:decisions.length-manifestMatches,staleOrAmbiguousMappings:mappingDiagnostics.length,compositeMappedCards:decisions.filter(d=>d.warnings?.includes("composite-card-requires-independent-component-decisions")).length,sourceCardsAccountedFor:decisions.length+unmapped.length},
    note:"Candidate dates only. Repeated or missing lunar observances, combined titles, weekday-dependent names, adhika months and special cases require independent review. Source-year coverage is not complete target-year coverage."};
}
// Audit-only routing: historical eclipse occurrences are not recurring tithi
// identities. Arghya is a separate traditional location/year calculation.
export function auditAnnualDecisionBlockers(source, decisions, unmapped) {
  const sourceByKey = new Map(source.map(event => [recordKey(event), event]));
  const dynamic = [], missingRule = [], unresolved = [];
  const dynamicTitles = new Map([
    ["आंशिक सूर्यग्रहण", "solar-eclipse-visibility"],
    ["आंशिक चंद्रग्रहण", "lunar-eclipse-visibility"]
  ]);
  for (const row of unmapped) {
    const event = sourceByKey.get(row.recordKey);
    const eclipse = event?.timingType === "eclipse-visibility" && dynamicTitles.get(event.title);
    const arghya = event?.title === "अगस्त्य अर्घ्य" && event.hinduTithi === "अगस्त्य तारा दर्शन पर आधारित";
    if (eclipse || arghya) {
      dynamic.push({recordKey: row.recordKey, title: row.title,
        route: eclipse || "traditional-agastya-arghya",
        engine: eclipse ? "eclipse-panchang.js" : "annual-tara-city-worker.mjs",
        reason: "independent-year-location-output-required", selectedDate: null, publishable: false});
    } else {
      missingRule.push({recordKey: row.recordKey, title: row.title, reason: row.reason, publishable: false});
    }
  }
  const byReason = new Map();
  for (const row of decisions) {
    if (row.selectedDate) continue;
    const reasons = new Set();
    const add = value => { if (typeof value === "string" && value.trim()) reasons.add(value); };
    const collect = evidence => {
      add(evidence?.reason);
      for (const warning of Array.isArray(evidence?.warnings) ? evidence.warnings : []) add(warning);
    };
    collect(row);
    if (row.calculatedCandidateDate) add("candidate-present-but-not-selected");
    for (const component of row.components ?? []) {
      collect(component);
      if (component.ruleId === "source-confirmed-lunar-slot") add("lunar-slot-only-no-final-ritual-rule");
      if (Array.isArray(component.occurrences) && !component.occurrences.length) add("no-occurrences-in-target-year-evidence");
      for (const occurrence of Array.isArray(component.occurrences) ? component.occurrences : []) {
        collect(occurrence);
        collect(occurrence?.kashiArunodaya);
      }
    }
    // An empty reason is a diagnostic gap, not evidence of a ritual conflict.
    if (!reasons.size) add("no-explicit-blocker-reported");
    const codes = [...reasons].sort();
    unresolved.push({recordKey: row.recordKey, title: row.sourceTitle,
      ruleId: row.ruleId ?? null, reasons: codes, publishable: false});
    for (const code of codes) {
      if (!byReason.has(code)) byReason.set(code, []);
      byReason.get(code).push(row.recordKey);
    }
  }
  return {status: "review-only-not-approved", publishable: false,
    counts: {mappedUnresolved: unresolved.length, dynamicDependencies: dynamic.length, missingRule: missingRule.length},
    dynamic, missingRule, unresolved,
    byReason: [...byReason].sort(([a],[b]) => a.localeCompare(b)).map(([reason,recordKeys]) => ({reason,count:recordKeys.length,recordKeys})),
    note: "Reasons are non-exclusive evidence labels, not final rulings. Dynamic dependencies remain in legacy unmapped counts until their target-year output is integrated. No date or approval is inferred."};
}

// Separate card-level progress from reusable rule work. Never equate a
// diagnostic date with source approval, or a manifest with every slash title.
export function buildDecisionReadiness(source, decisions, blockers, year) {
  const rowsByKey = new Map(decisions.map(row => [row.recordKey,row]));
  const dynamicByKey = new Map(blockers.dynamic.map(row => [row.recordKey,row]));
  const reasonsByKey = new Map(blockers.unresolved.map(row => [row.recordKey,row.reasons]));
  const dateInYear = date => typeof date === "string" && date.startsWith(year+"-") &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0,10) === date;
  const rows = [], cards = [], groups = new Map();
  const candidateFields = ["candidateDate","ritualCandidateDate","ritualWindowCandidateDate",
    "generalRuleCandidateDate","shastriyaCandidateDate","traditionalCandidateDate","udayaCandidateDate",
    "vikramCandidateDate","physicalCandidateDate","madhyahnaCandidateDate","pradoshCandidateDate"];
  function add(recordKey,title,ruleId,status,dates=[],detail={}) {
    const row={recordKey,title,ruleId:ruleId??null,status,candidateDates:[...new Set(dates.filter(dateInYear))].sort(),...detail,publishable:false};
    rows.push(row);
    // Broad generic slot adapters are not one independent shastric rule.
    const generic=["catalogue-lunar-slot","source-confirmed-lunar-slot"].includes(ruleId);
    const key=ruleId&&!generic ? ruleId : (ruleId??"unbound")+"::"+title;
    if(!groups.has(key))groups.set(key,{key,ruleId:ruleId??null,titles:new Set(),counts:{},recordKeys:new Set()});
    const group=groups.get(key);
    group.titles.add(title);group.recordKeys.add(recordKey);
    group.counts[status]=(group.counts[status]??0)+1;
    return row;
  }
  function solarDetail(component) {
    const o=component?.ruleId==="sankranti-punya-kala" && component.occurrences?.length===1 ? component.occurrences[0] : null;
    return o?.reason==="existing-punya-kala-policy-needs-date-approval" &&
      dateInYear(o.ingressDate)&&dateInYear(o.ritualCandidateDate)&&o.windows?.length
      ? {ingressDate:o.ingressDate,ritualCandidateDate:o.ritualCandidateDate,windows:o.windows} : null;
  }
  for (const event of source) {
    const key=recordKey(event),decision=rowsByKey.get(key),dynamic=dynamicByKey.get(key),first=rows.length;
    const titles=decision?.singleObservanceAlias?[event.title]:event.title.split(/\s+\/\s+/);
    const components=decision?.components??[];
    const whole=components.find(c=>c.title===event.title);
    if(dynamic) {
      add(key,event.title,dynamic.route,"dynamic-integration");
    } else if(titles.length===1 && dateInYear(decision?.selectedDate)) {
      add(key,event.title,decision.ruleId,"date-selected-review",[decision.selectedDate],solarDetail(whole)??{});
    } else if(titles.length>1 && whole) {
      // A whole-title alias or joint rule is not proof of independent rites.
      add(key,event.title,whole.ruleId,"whole-title-review",dateInYear(whole.selectedDate)?[whole.selectedDate]:[]);
    } else {
      for(const title of titles){
        const c=components.find(item=>item.title===title);
        if(!c){
          if(titles.length===1 && decision?.ruleId){
            add(key,title,decision.ruleId,"rule-exception-review",
              dateInYear(decision.calculatedCandidateDate)?[decision.calculatedCandidateDate]:[]);
          }else add(key,title,null,"component-binding-review");
          continue;
        }
        const solar=solarDetail(c);
        if(dateInYear(c.selectedDate)){
          add(key,title,c.ruleId,"component-date-selected",[c.selectedDate],solar??{});
          continue;
        }
        const occurrences=Array.isArray(c.occurrences)?c.occurrences:[];
        if(solar){
          add(key,title,c.ruleId,"existing-rule-integration-review",[solar.ritualCandidateDate],solar);
          continue;
        }
        const evidence=[c,...occurrences];
        const candidates=evidence.flatMap(o=>candidateFields.map(field=>o?.[field]).filter(dateInYear));
        if(candidates.length){
          add(key,title,c.ruleId,"candidate-source-review",candidates);
        }else if(["catalogue-lunar-slot","source-confirmed-lunar-slot"].includes(c.ruleId) ||
          evidence.some(o=>typeof o?.reason==="string" &&
            /primary-rule-pending|primary-source-pending|unimplemented-or-source-dependent/.test(o.reason))){
          add(key,title,c.ruleId,"shastric-rule-research");
        }else add(key,title,c.ruleId,"evidence-or-exception-review");
      }
    }
    const tasks=rows.slice(first);
    const statuses=tasks.map(t=>t.status);
    const status=dateInYear(decision?.selectedDate)?"date-selected-review":
      statuses.every(s=>s==="dynamic-integration")?"dynamic-integration":
      statuses.every(s=>["component-date-selected","existing-rule-integration-review"].includes(s))?"integration-review":
      statuses.every(s=>s==="component-binding-review")?"binding-review":
      statuses.every(s=>s==="shastric-rule-research")?"shastric-rule-research":"partial-or-exception-review";
    cards.push({recordKey:key,title:event.title,status,
      reasons:reasonsByKey.get(key)??[],componentStatuses:statuses,publishable:false});
  }
  const countBy=items=>items.reduce((out,row)=>(out[row.status]=(out[row.status]??0)+1,out),{});
  const ruleGroups=[...groups.values()].map(g=>({...g,titles:[...g.titles].sort(),recordKeys:[...g.recordKeys]}));
  return {year,status:"review-only-not-approved",publishable:false,
    cardCounts:countBy(cards),componentCounts:countBy(rows),ruleGroupCount:ruleGroups.length,
    cards,components:rows,ruleGroups,
    note:"Counts describe source cards, component tasks and grouping keys, not approved dates or a proven count of distinct shastric rules. Candidate-source-review can still need primary-source research. Dynamic routes require target-year results."};
}

function compareSourceDates(decisions, unmapped) {
  const counts = { matched: 0, different: 0, unresolved: 0, unmapped: unmapped.length };
  const differences = [];
  for (const decision of decisions) {
    const sourceDate = decision.recordKey.split("::", 1)[0];
    if (decision.selectedDate === sourceDate) {
      counts.matched++;
      continue;
    }
    const outcome = decision.selectedDate ? "different" : "unresolved";
    counts[outcome]++;
    differences.push({
      recordKey: decision.recordKey,
      sourceDate,
      calculatedDate: decision.selectedDate,
      ruleId: decision.ruleId,
      outcome,
      selectionBasis: decision.selectionBasis ?? null,
      warnings: decision.warnings ?? [decision.reason]
    });
  }
  return { counts, differences };
}
// A rule-selector is not a festival identity. Retain every source title
// and occurrence; never choose one title or publish a card from this audit.
export function buildRuleCoverageReview({annual,manifests,year,sourceYear}){
  validateAnnualInput(annual,year);
  if(!Array.isArray(manifests)||!manifests.length)throw new Error("Historical mappings required");
  const groups=new Map();
  const vinayakaIndex=vinayakaReviewIndex(annual.dailyPanchang);
  const edges=yearEdgeCycles(buildFestivalRuleContexts(annual.dailyPanchang));
  const seenYears=new Set();
  for(const manifest of manifests){
    if(!validYear(manifest.year)||seenYears.has(manifest.year)||!Array.isArray(manifest.mappings))throw new Error("Invalid historical mapping");
    seenYears.add(manifest.year);
    for(const row of manifest.mappings){
      const indices=Array.isArray(row.targetTithiIndices)?[...new Set(row.targetTithiIndices)].sort((a,b)=>a-b):[row.targetTithiIndex];
      const selector={ruleId:row.ruleId,lunarMonth:row.lunarMonth??"",paksha:row.paksha??"",targetTithiIndices:indices,monthKind:row.monthKind??null,...(row.ekadashiTradition!=null?{ekadashiTradition:row.ekadashiTradition}:{}),...parashuramaPolicyFor(row.ruleId,row.title)};
      const key=JSON.stringify(selector);
      if(!groups.has(key))groups.set(key,{selector,sources:[]});
      groups.get(key).sources.push({year:manifest.year,recordKey:row.recordKey,title:row.title,classification:row.classification});
    }
  }
  if(!seenYears.has(sourceYear))throw new Error("Source-year mapping missing");
  const slots=[...groups.values()].map(({selector,sources},index)=>{
    const inSourceYear=sources.some(row=>row.year===sourceYear);
    const repeatedSourceYears=[...seenYears].filter(y=>sources.filter(row=>row.year===y).length>1);
    // Bare "अधिक" is not a lunar-month name; do not normalize it to a regular month.
    const invalidMonth=!selector.lunarMonth||selector.lunarMonth==="अधिक";
    const result=invalidMonth?null:resolveFestivalObservanceFromAnnualPanchang({id:"coverage-"+index,dateType:"tithi",...selector},year,annual.dailyPanchang);
    const candidate=result?.selectedDate??null;
    const boundary=needsAdjacentYear(candidate,selector,edges,annual.dailyPanchang);
    const vinayakaConflict=vinayakaConflictEvidence(vinayakaIndex,selector.ruleId,result);
    return {selector,sources,inSourceYear,repeatedSourceYears,calculatedCandidateDate:candidate,
      status:invalidMonth||boundary||vinayakaConflict?"manual-review":result?.status??"manual-review",
      warnings:[...(result?.warnings??[]),...(invalidMonth?["explicit-lunar-month-required"]:[]),...(boundary?["adjacent-year-context-required"]:[]),...(repeatedSourceYears.length?["recurring-or-distinct-source-occurrences-require-separate-review"]:[]),...(vinayakaConflict?["vinayaka-textual-precedence-disagreement"]:[])],
      ...(vinayakaConflict?{vinayakaSourceReview:vinayakaConflict}:{}),
      ...(result&&trisprishaAlternatives(result).length?{trisprishaAlternatives:trisprishaAlternatives(result)}:{}),
      publishable:false};
  });
  return {status:"review-only-not-approved",year,sourceYear,sourceYears:[...seenYears].sort((a,b)=>a-b),sourceOccurrences:slots.reduce((n,s)=>n+s.sources.length,0),distinctRuleSelectors:slots.length,additionalSelectors:slots.filter(s=>!s.inSourceYear).length,additionalWithCandidate:slots.filter(s=>!s.inSourceYear&&s.calculatedCandidateDate&&s.status!=="manual-review").length,slots,
    note:"Selector coverage is not a count of festivals; source title variants, repeated lunar occurrences and adhika-month rules still require independent review."};
}
// Enumerate each recurring tithi cycle independently, not each old calendar card.
// Candidate evidence only: the source title, weekday and ritual approval are separate.
// Dharmasindhu I, Trayodashi-nirnaya, uddesha 19:
// https://whm.cdsharma.in/dharma-nirnay?g=ds&p=4&t=path
// Equal coverage favors the later day. The earlier greater-coverage day
// requires enough time for worship and food. One local night muhurta (one
// third of Pradosha) is an empirical operational interpretation of sufficiency,
// not a numeric quotation from Dharmasindhu. The 2026–2031 local archive and
// owner Drik reference match this interpretation on 147 complete cycles.
// Cross-city evidence (Mumbai 2026-02-28) contradicts the threshold for
// two positive partial overlaps; retain that case for source review.
// Preserve a one-minute uncertainty margin at the inferred boundary.
// Require normalized, complete consecutive sunrise partitions and one
// bounded continuous Trayodashi. A minute-near partial tie stays held.
export function resolvePradoshaTwoDayPrecedence(days,index){
  const hold=(reason,evidence=[])=>({selectedDate:null,reason,evidence});
  if(![12,27].includes(index)||!Array.isArray(days)||days.length!==2)return hold("two-trayodashi-days-required");
  const [a,b]=days;
  if(!a||!b||Date.parse(b.date)-Date.parse(a.date)!==86400000||
    !completeDay(a,b)||!completeDay(b,{date:new Date(Date.parse(b.date)+86400000).toISOString().slice(0,10),sunrise:b.nextSunrise}))
    return hold("incomplete-pradosha-partitions");
  // The first night must end at the same sunrise used to validate its partition.
  if(Date.parse(a.nextSunrise)!==Date.parse(b.sunrise))return hold("inconsistent-pradosha-sunrise-boundary");
  if(!days.every(d=>d.tithis.some(t=>t.index===index)))return hold("two-trayodashi-days-required");
  const parts=days.flatMap(d=>d.tithis.filter(t=>t.index===index).map(t=>[Date.parse(t.startTime),Date.parse(t.endTime)]));
  if(!parts.length||parts[0][0]<=Date.parse(a.sunrise)||parts.at(-1)[1]>=Date.parse(b.nextSunrise)||
    parts.some((p,i)=>!(p[0]<p[1])||(i>0&&p[0]!==parts[i-1][1])))
    return hold("complete-single-trayodashi-required");
  const start=parts[0][0],end=parts.at(-1)[1];
  const evidence=days.map(d=>{
    const sunset=Date.parse(d.sunset),next=Date.parse(d.nextSunrise);
    const finish=Math.floor(sunset+(next-sunset)/5);
    const coverageMs=Math.max(0,Math.min(end,finish)-Math.max(start,sunset));
    return {date:d.date,coverageMs,windowMs:finish-sunset,full:coverageMs===finish-sunset};
  });
  if(evidence.some(e=>!Number.isFinite(e.windowMs)||e.windowMs<=0||!Number.isFinite(e.coverageMs)))
    return hold("invalid-pradosha-windows",evidence);
  const [first,later]=evidence;
  const pick=(day,reason)=>({selectedDate:day.date,reason,evidence});
  // Dharmasindhu I, uddesha 19: ubhayatra sarvatha vyaptyabhave api paraiva.
  // Requires a fully bounded actual Trayodashi cycle; this is date-only.
  if(first.coverageMs===0&&later.coverageMs===0)return pick(later,"dharmasindhu-neither-pradosha-later");
  if(first.coverageMs===0)return pick(later,"dharmasindhu-later-only-pradosha");
  if(first.full&&later.full)return pick(later,"dharmasindhu-both-full-pradosha-later");
  if(first.full)return pick(first,"dharmasindhu-earlier-full-pradosha-sufficient");
  if(later.full)return pick(later,"dharmasindhu-later-full-pradosha");
  const delta=later.coverageMs-first.coverageMs;
  if(delta===0)return pick(later,"dharmasindhu-equal-pradosha-later");
  if(delta>60000)return pick(later,"dharmasindhu-later-greater-pradosha");
  if(Math.abs(delta)<=60000&&later.coverageMs>0)return hold("pradosha-minute-near-tie-refinement-required",evidence);
  const sufficientMs=first.windowMs/3; // 1 of the 3 local night muhurtas
  if(Math.abs(first.coverageMs-sufficientMs)<=60000)return hold("pradosha-muhurta-sufficiency-boundary-review",evidence);
  // Mumbai 2026-02-28 is a counterexample to applying this calibrated
  // minimum when both evenings have positive overlap. Do not select the
  // later date solely because the earlier, greater overlap is below it.
  if(later.coverageMs>0&&first.coverageMs<sufficientMs)
    return hold("pradosha-both-partial-sufficiency-cross-city-review",evidence);
  return first.coverageMs>sufficientMs
    ?pick(first,"pradosha-earlier-sufficient-calibrated-night-muhurta")
    :pick(later,"pradosha-later-earlier-insufficient-calibrated-night-muhurta");
}

// Dharmasindhu I, Ekadashi-nirnaya, Madhava's Smarta decision:
// https://whm.cdsharma.in/dharma-nirnay?g=ds&p=3&t=path
// "अनुभयाधिक्यवती विद्धा": a sunrise-viddha Ekadashi lost between
// sunrises, with no Dwadashi increase, remains the Smarta fast day.
// This is a date-only rule, not the Vaishnava decision or a parana policy.
// Require actual Dashami -> Ekadashi -> Dwadashi transitions and the
// following Trayodashi sunrise before deciding the no-increase case.
export function resolveSmartaEkadashiKshaya(days,index){
  const hold=reason=>({selectedDate:null,reason,evidence:[]});
  if(![10,25].includes(index)||!Array.isArray(days)||days.length!==3)
    return hold("three-ekadashi-kshaya-sunrises-required");
  const [a,b,c]=days;
  if(!a||!b||!c||!Array.isArray(a.tithis)||!Array.isArray(b.tithis)||!Array.isArray(c.tithis)||
     !completeDay(a,b)||!completeDay(b,c)||!c.tithis.length)
    return hold("incomplete-ekadashi-kshaya-partitions");
  const seq=[a,b,c].map(d=>d.tithis[0]?.index);
  if(seq.join(",")!==[index-1,index+1,index+2].join(",")||
    Date.parse(c.tithis[0].startTime)!==Date.parse(c.sunrise)||
    !(Date.parse(c.tithis[0].endTime)>Date.parse(c.sunrise)))
    return hold("ekadashi-kshaya-without-dwadashi-vriddhi-not-confirmed");
  const ek=a.tithis.filter(t=>t.index===index);
  const dw=a.tithis.filter(t=>t.index===index+1);
  const dwNext=b.tithis.filter(t=>t.index===index+1);
  const tr=b.tithis.filter(t=>t.index===index+2);
  if(a.tithis.length!==3||b.tithis.length!==2||ek.length!==1||dw.length!==1||
     dwNext.length!==1||tr.length!==1||
     !(Date.parse(a.sunrise)<Date.parse(ek[0].startTime)&&
       Date.parse(ek[0].startTime)<Date.parse(ek[0].endTime)&&
       Date.parse(ek[0].endTime)<Date.parse(b.sunrise))||
     Date.parse(dw[0].startTime)!==Date.parse(ek[0].endTime)||
     Date.parse(dw[0].endTime)!==Date.parse(dwNext[0].startTime)||
     Date.parse(dwNext[0].endTime)!==Date.parse(tr[0].startTime)||
     Date.parse(tr[0].endTime)!==Date.parse(c.sunrise))
    return hold("complete-dashami-ekadashi-dwadashi-trayodashi-required");
  return {selectedDate:a.date,reason:"dharmasindhu-smarta-ekadashi-kshaya-no-dwadashi-vriddhi",
    evidence:{sunriseSequence:seq,sunriseDates:days.map(d=>d.date),
      ekadashi:{start:ek[0].startTime,end:ek[0].endTime},
      dwadashi:{start:dw[0].startTime,end:dwNext[0].endTime}}};
}

// Dharmasindhu I, Ekadashi-vratadinanirnaya (Madhava):
// Ekadashi and Dwadashi both continuing past their respective following
// sunrises (ubhayadhikya) require the later Ekadashi for Smartas too.
// https://whm.cdsharma.in/dharma-nirnay?g=ds&p=3&t=path
// The one-minute hold is a numerical uncertainty guard, NOT a shastric
// minimum duration. Do not convert the seconds-level Devutthana case
// into a contradictory date or an artificial ritual threshold.
export function resolveSmartaEkadashiUbhayadhikya(days,index){
  if(![10,25].includes(index)||!Array.isArray(days)||days.length!==3)return null;
  const [a,b,c]=days;
  if(!a||!b||!c||![a,b,c].every(d=>Array.isArray(d.tithis)&&d.tithis.length))return null;
  const seq=[a,b,c].map(d=>d.tithis[0].index);
  if(seq.join(",")!==[index,index,index+1].join(","))return null;
  const hold=(reason,evidence=[])=>({selectedDate:null,reason,evidence});
  if(!completeDay(a,b)||!completeDay(b,c))return hold("ubhayadhikya-incomplete-partitions");
  const e=a.tithis.filter(t=>t.index===index),f=b.tithis.filter(t=>t.index===index);
  const d=b.tithis.filter(t=>t.index===index+1),g=c.tithis[0];
  if(e.length!==1||f.length!==1||d.length!==1||a.tithis.length!==1||b.tithis.length!==2||
    Date.parse(e[0].endTime)!==Date.parse(b.sunrise)||
    Date.parse(f[0].startTime)!==Date.parse(b.sunrise)||
    Date.parse(f[0].endTime)!==Date.parse(d[0].startTime)||
    Date.parse(d[0].endTime)!==Date.parse(c.sunrise)||
    Date.parse(g.startTime)!==Date.parse(c.sunrise))
    return hold("ubhayadhikya-incomplete-continuity");
  const ekadashiAfterSunriseMs=Date.parse(f[0].endTime)-Date.parse(b.sunrise);
  const dwadashiAfterSunriseMs=Date.parse(g.endTime)-Date.parse(c.sunrise);
  const evidence={sunriseSequence:seq,sunriseDates:days.map(d=>d.date),ekadashiAfterSunriseMs,dwadashiAfterSunriseMs};
  if(!Number.isFinite(ekadashiAfterSunriseMs)||!Number.isFinite(dwadashiAfterSunriseMs)||
    Math.min(ekadashiAfterSunriseMs,dwadashiAfterSunriseMs)<=60000)
    return hold("ubhayadhikya-sunrise-boundary-refinement-required",evidence);
  return {selectedDate:b.date,reason:"dharmasindhu-smarta-ubhayadhikya-later",evidence};
}

// Policy choices are explicit and scoped to already researched exceptions.
// No personal eligibility or universal tradition is inferred.
export function buildRecurringFestivalReview({annual,year,adjacentYears=null,decisionPolicy={}}){
  validateAnnualInput(annual,year);
  const {trisprishaTradition=null,monthlyVinayakaSource=null}=decisionPolicy;
  if(trisprishaTradition!==null&&!["smarta-householder","smarta-mumukshu"].includes(trisprishaTradition))
    throw Error("Explicit Smarta Trisprisha tradition required");
  if(monthlyVinayakaSource!==null&&!["dharmasindhu","purusharthachintamani"].includes(monthlyVinayakaSource))
    throw Error("Unknown monthly Vinayaka source policy");
  // Reuse the existing observer, provenance and complete-partition
  // seam validation. Only verified neighbors contribute four days.
  const seamReview=adjacentYears?reviewAdjacentMonthlyCycles(annual,adjacentYears):null;
  const verified=side=>seamReview?.boundaries.some(b=>b.side===side&&b.status==="context-validated-review-only");
  const before=verified("previous")?adjacentYears.previous.dailyPanchang.slice(-4):[];
  const after=verified("next")?adjacentYears.next.dailyPanchang.slice(0,4):[];
  const days=[...before,...annual.dailyPanchang,...after];
  const belongs=date=>typeof date==="string"&&date.startsWith(year+"-");
  const adjacentYearOccurrences=[];
  const contexts=buildFestivalRuleContexts(days);
  const normalized=normalizeAnnualTrisprishaPartitions(contexts);
  const rules=[
    ["pradosh-trayodashi",12],["pradosh-trayodashi",27],
    ["ekadashi-smarta-udaya",10],["ekadashi-smarta-udaya",25],
    ["sankashti-moonrise",18],["masik-shivaratri-nishita",28],
    ["vinayaka-chaturthi-madhyahna",3]
  ];
  const series=rules.map(([ruleId,targetTithiIndex])=>{
    const groups=[];
    for(let i=0;i<contexts.length;i++){
      if(!contexts[i].tithis.some(t=>t.index===targetTithiIndex&&Number.isFinite(Date.parse(t.startTime))&&Date.parse(t.endTime)>Date.parse(t.startTime)))continue;
      const last=groups.at(-1);
      if(last&&last.end===i-1)last.end=i;
      else groups.push({start:i,end:i});
    }
    const occurrences=groups.filter(({start,end})=>days.slice(start,end+1).some(d=>belongs(d.date))).map(({start,end})=>{
      const first=days[start].date,last=days[end].date;
      const boundary=start===0||end===days.length-1;
      // Include neighbouring days for sunrise/previous-tithi evidence.
      const slice=days.slice(Math.max(0,start-1),Math.min(days.length,end+2));
      let monthlyShivaDecision=null, monthlyShivaMonth=null;
      if(ruleId==="masik-shivaratri-nishita"){
        const review=reviewShivaratriSourcePrecedence(normalized.slice(start,end+1));
        monthlyShivaMonth=review.sourceMonth??null;
        // Dharmasindhu I, Chaturdashi-nirnaya (20th uddesha) explicitly
        // supports the later monthly date when both Nishithas are covered.
        // Limit this to both FULL windows; do not import the Maha fallback.
        if(!boundary&&review.cycleRuleId==="masik-shivaratri-nishita"&&review.evidence.length===2&&review.evidence.every(e=>e.fullNishita))
          monthlyShivaDecision={selectedDate:review.evidence[1].date,reason:"dharmasindhu-monthly-both-full-nishita-later",evidence:review.evidence};
        if(review.cycleRuleId!=="masik-shivaratri-nishita"||boundary){
          // The already documented Dharmasindhu Maha-Shivaratri decision
          // is distinct from the monthly comparison policy. Do not erase
          // a definite source decision merely because this is Maha.
          const maha=review.cycleRuleId==="mahashivaratri-nishita";
          const candidate=boundary?null:review.sourceCandidateDate;
          const selectedDate=maha&&candidate&&candidate>=first&&candidate<=last&&
            review.sourcePolicy==="dharmasindhu-maha-nishita-precedence"&&
            review.evidence.some(e=>e.date===candidate)?candidate:null;
          return {firstEvidenceDate:first,lastEvidenceDate:last,calculatedCandidateDate:candidate,
            selectedDate,status:selectedDate?"date-selected-needs-source-approval":"manual-review",calendarMonthEvidence:review.sourceMonth??null,
            cycleRuleId:review.cycleRuleId,suppressStandaloneMonthlyCard:true,
            selectionBasis:selectedDate?review.sourceReason:null,sourcePolicy:review.sourcePolicy??null,
            warnings:[maha?"maha-shivaratri-replaces-monthly-card":"shivaratri-cycle-identity-needs-review",
              ...(!selectedDate&&review.sourceReason?[review.sourceReason]:[]),
              ...(!selectedDate&&!review.sourceReason&&review.reason?[review.reason]:[]),
              ...(boundary?["adjacent-year-context-required"]:[])],publishable:false};
        }
      }
      const result=resolveFestivalObservanceFromAnnualPanchang({id:ruleId+"-"+targetTithiIndex+"-"+first,dateType:"tithi",ruleId,targetTithiIndex,monthKind:"any"},year,slice);
      let precedence=!boundary&&result.warnings?.includes("multiple-days-cover-karmakala-explicit-shastriya-tie-break-required")
        ?ruleId==="pradosh-trayodashi"?resolvePradoshaTwoDayPrecedence(normalized.slice(start,end+1),targetTithiIndex):monthlyShivaDecision:null;
      if(!boundary&&ruleId==="pradosh-trayodashi"&&end===start+1&&
        result.warnings?.includes("no-candidate-day-covers-the-required-karmakala")){
        const decision=resolvePradoshaTwoDayPrecedence(normalized.slice(start,end+1),targetTithiIndex);
        if(decision.reason==="dharmasindhu-neither-pradosha-later")precedence=decision;
      }
      // A unique earlier partial overlap is not automatically sufficient.
      // Apply the same two-day precedence to that case, never to an unrelated rite.
      let pradoshaBoundaryHold=false;
      if(!boundary&&ruleId==="pradosh-trayodashi"&&end===start+1&&result.selectedDate===first){
        const decision=resolvePradoshaTwoDayPrecedence(normalized.slice(start,end+1),targetTithiIndex);
        precedence=decision;
        pradoshaBoundaryHold=!decision.selectedDate;
      }
      if(!boundary&&ruleId==="ekadashi-smarta-udaya"&&start===end&&
        result.warnings?.includes("no-candidate-day-covers-the-required-karmakala")&&start+2<normalized.length){
        const decision=resolveSmartaEkadashiKshaya(normalized.slice(start,start+3),targetTithiIndex);
        if(decision.selectedDate)precedence=decision;
      }
      // A cycle often begins before its first Ekadashi sunrise, in
      // the previous sunrise-to-sunrise partition. Locate the actual
      // first Ekadashi sunrise rather than counting physical partitions.
      const firstEkadashiSunrise=ruleId==="ekadashi-smarta-udaya"
        ?normalized.slice(start,end+1).findIndex(d=>d.tithis[0]?.index===targetTithiIndex):-1;
      const firstRiseIndex=start+firstEkadashiSunrise;
      const bothIncrease=!boundary&&firstEkadashiSunrise>=0&&end===firstRiseIndex+1&&end+1<normalized.length
        ?resolveSmartaEkadashiUbhayadhikya(normalized.slice(firstRiseIndex,end+2),targetTithiIndex):null;
      if(bothIncrease)precedence=bothIncrease;
      const alternatives=trisprishaAlternatives(result);
      let appliedPolicy=null,paranaRequiresReview=false;
      if(!boundary&&ruleId==="ekadashi-smarta-udaya"&&trisprishaTradition&&
         alternatives.length===1&&result.warnings?.includes("trisprisha-dwadashi-ksaya-explicit-tradition-and-complete-cycle-required")){
        const choice=alternatives[0].alternatives.find(a=>a.tradition===trisprishaTradition);
        if(choice?.selectedDate&&choice.selectedDate>=first&&choice.selectedDate<=last){
          precedence={selectedDate:choice.selectedDate,reason:choice.selectionBasis,evidence:choice.precedence};
          appliedPolicy={kind:"trisprisha-tradition",value:trisprishaTradition};
          paranaRequiresReview=true;
        }
      }
      const vinayaka=ruleId==="vinayaka-chaturthi-madhyahna"
        ?reviewVinayakaCycle(normalized.slice(start,end+1)):null;
      let disputed=vinayaka?.textualDisagreement===true;
      if(!boundary&&disputed&&monthlyVinayakaSource){
        // Witness month identity inside this very tithi. Do not extend
        // a monthly source choice to Bhadrapada Siddhivinayaka or adhika.
        const months=new Set();
        for(const day of normalized.slice(start,end+1)){
          const noon=Date.parse(day.date+"T06:30:00Z");
          for(const t of day.tithis.filter(t=>t.index===3)){
            if(Date.parse(t.startTime)<=noon&&noon<Date.parse(t.endTime)&&day.masa)months.add(day.masa);
            if(Date.parse(t.startTime)===Date.parse(day.sunrise)&&day.sunriseMasa)months.add(day.sunriseMasa);
          }
        }
        const month=[...months][0];
        if(months.size===1&&"चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ").includes(month)){
          const date=monthlyVinayakaSource==="dharmasindhu"?vinayaka.sourceCandidateDate:vinayaka.purusharthaCandidateDate;
          if(date&&vinayaka.evidence.some(e=>e.date===date)){
            precedence={selectedDate:date,reason:monthlyVinayakaSource==="dharmasindhu"?vinayaka.sourceReason:vinayaka.purusharthaReason,evidence:vinayaka.evidence};
            appliedPolicy={kind:"monthly-vinayaka-source",value:monthlyVinayakaSource,month};
            disputed=false;
          }
        }
      }
      const candidate=pradoshaBoundaryHold?null:bothIncrease?bothIncrease.selectedDate:precedence?.selectedDate??result.selectedDate??null;
      const selectedDate=!boundary&&!disputed&&candidate&&candidate>=first&&candidate<=last?candidate:null;
      return {firstEvidenceDate:first,lastEvidenceDate:last,calculatedCandidateDate:candidate,selectedDate,
        status:boundary||disputed||pradoshaBoundaryHold||bothIncrease&&!bothIncrease.selectedDate?"manual-review":selectedDate&&precedence?.selectedDate?"date-selected-needs-source-approval":result.status,
        calendarMonthEvidence:monthlyShivaMonth??(selectedDate?days.find(d=>d.date===selectedDate)?.masa??null:null),
        ...(precedence?{selectionBasis:precedence.selectedDate?precedence.reason:null,sourcePrecedence:precedence}:{}),
        warnings:[...(precedence?[precedence.reason]:result.warnings??[]),...(boundary?["adjacent-year-context-required"]:[]),...(disputed?["vinayaka-textual-precedence-disagreement"]:[])],
        ...(vinayaka?{vinayakaSourceReview:{reason:vinayaka.reason,sourceCandidateDate:vinayaka.sourceCandidateDate,purusharthaCandidateDate:vinayaka.purusharthaCandidateDate,textualDisagreement:vinayaka.textualDisagreement}}:{}),
        ...(alternatives.length?{trisprishaAlternatives:alternatives}:{}),
        ...(appliedPolicy?{appliedPolicy,paranaRequiresReview}:{}),
        publishable:false};
    });
    // A physical cycle belongs to the civil year of its selected ritual
    // day, not the year in which the first sunrise partition touches it.
    // Retain outside-year decisions for auditing, never as held cards.
    const owned=occurrences.filter(o=>{
      if(o.selectedDate&&!belongs(o.selectedDate)){
        adjacentYearOccurrences.push({...o,ruleId,targetTithiIndex,ownerYear:Number(o.selectedDate.slice(0,4)),status:"belongs-to-adjacent-year"});
        return false;
      }
      return true;
    });
    // Named-card identity must use the same padded physical evidence.
    // Ordinary interior cycles keep the existing annual name resolver.
    if(before.length||after.length){
      const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
      if([10,25,18,3].includes(targetTithiIndex)){
        const candidates=reviewTithiWindowCycles(normalized,months.map(month=>["named-recurring",month,targetTithiIndex]),
          (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day");
        for(const o of owned.filter(o=>!belongs(o.firstEvidenceDate)||!belongs(o.lastEvidenceDate)||
          o.firstEvidenceDate===year+"-01-01"||o.lastEvidenceDate===year+"-12-31")){
          const matches=candidates.filter(c=>c.firstEvidenceDate===o.firstEvidenceDate&&c.windows.length&&["regular","adhika"].includes(c.monthKind));
          o.adjacentLunarCycle=matches.length===1?matches[0]:null;
        }
      }
    }
    return {ruleId,targetTithiIndex,occurrences:owned,counts:{cycles:owned.length,selected:owned.filter(o=>o.selectedDate).length,unresolved:owned.filter(o=>!o.selectedDate).length}};
  });
  // Route the same physical Chaturdashi cycle exactly once. A confirmed
  // regular Phalguna cycle is Maha, never an additional monthly card.
  // Unknown identity is separated rather than guessed.
  const monthly=series.find(s=>s.ruleId==="masik-shivaratri-nishita");
  const summarize=occurrences=>({cycles:occurrences.length,selected:occurrences.filter(o=>o.selectedDate).length,unresolved:occurrences.filter(o=>!o.selectedDate).length});
  if(monthly){
    const maha=monthly.occurrences.filter(o=>o.cycleRuleId==="mahashivaratri-nishita");
    const unclassified=monthly.occurrences.filter(o=>o.suppressStandaloneMonthlyCard&&o.cycleRuleId!=="mahashivaratri-nishita");
    monthly.occurrences=monthly.occurrences.filter(o=>!o.suppressStandaloneMonthlyCard);
    monthly.counts=summarize(monthly.occurrences);
    series.push({ruleId:"mahashivaratri-nishita",targetTithiIndex:28,occurrences:maha,counts:summarize(maha)});
    if(unclassified.length)series.push({ruleId:"shivaratri-cycle-identity-review",targetTithiIndex:28,occurrences:unclassified,counts:summarize(unclassified)});
  }
  return {status:"review-only-not-approved",year,publishable:false,decisionPolicy:{trisprishaTradition,monthlyVinayakaSource},series,adjacentYearOccurrences,adjacentYearContext:seamReview?.boundaries.map(({side,neighborYear,status,reason})=>({side,neighborYear,status,reason}))??[],counts:{cycles:series.reduce((n,r)=>n+r.counts.cycles,0),selected:series.reduce((n,r)=>n+r.counts.selected,0),unresolved:series.reduce((n,r)=>n+r.counts.unresolved,0)},note:"Independent recurring-tithi candidate cycles, including intercalary months. Month names, special observance exceptions, source approval and calendar-year boundary cases must be reviewed before creating public cards."};
}
/**
 * Assemble the existing target-year calculations into one non-public draft.
 * Exact identities only: no promotion of a legacy candidate to a permanent
 * rule, no guessed name equivalence, and no carry-forward of Gregorian dates.
 */
export function buildUnifiedFestivalDraft({year, dailyPanchang, catalogue, astronomy, review, manvadiPreview}) {
  if (review?.year !== year || manvadiPreview?.year !== year || !Array.isArray(catalogue?.templates))
    throw new Error("Unified festival draft requires matching target-year inputs");
  const permanent = calculatePermanentFestivalOccurrences({year, dailyPanchang, catalogue, astronomy});
  const manvadiBindings = new Map(getPermanentManvadiBindings(catalogue).map(row => [row.contentKey, row]));
  const templates = new Map(catalogue.templates.map(t => [t.key, t]));
  const templatesByTitle = new Map();
  for (const t of catalogue.templates) {
    const rows = templatesByTitle.get(t.title) ?? [];
    rows.push(t);
    templatesByTitle.set(t.title, rows);
  }
  const monthly = Object.fromEntries(Array.from({length:12}, (_, i) => [year + "-" + String(i+1).padStart(2,"0"), []]));
  const byDateTitle = new Map(), permanentDatesByTitle = new Map(), held = [];
  const validDate = date => typeof date === "string" && Object.hasOwn(monthly,date.slice(0,7)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date+"T00:00:00Z").toISOString().slice(0,10) === date;
  const displayFields = ["title","description","category","articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","muhurtaRule","muhurtaRules"];
  const copyDisplay = source => Object.fromEntries(displayFields.filter(k => Object.hasOwn(source,k)).map(k => [k,structuredClone(source[k])]));
  const add = (event, provenance, authoritative = false) => {
    if (!validDate(event?.date) || !event.title || !event.description || !inPublicFestivalScope(event)) {
      held.push({...provenance, title:event?.title ?? null, reason:"missing-valid-date-or-public-content"});
      return;
    }
    const key = event.date + "::" + event.title;
    if (authoritative) {
      const dates = permanentDatesByTitle.get(event.title) ?? new Set();
      dates.add(event.date); permanentDatesByTitle.set(event.title,dates);
    } else if (permanentDatesByTitle.has(event.title) && !permanentDatesByTitle.get(event.title).has(event.date)) {
      held.push({...provenance,title:event.title,candidateDate:event.date,reason:"legacy-date-differs-from-permanent-calculation"});
      return;
    }
    const existing = byDateTitle.get(key);
    if (existing) {
      if (authoritative) throw new Error("Duplicate independent calculated occurrence: " + key);
      existing.evidence.push(provenance); return;
    }
    const record = {event:{...event,reviewStatus:"needs-review",showReviewStatus:true},evidence:[provenance],publishable:false};
    byDateTitle.set(key, record); monthly[event.date.slice(0,7)].push(record);
  };
  // Scope can be expressed in fields not copied to the visitor card.
  // Reject on the full source, before projecting its display fields.
  const allowSource = (source, fields, provenance) => {
    if (inPublicFestivalScope(source)) return true;
    held.push({...provenance,title:fields.title??source?.title??null,
      ...(fields.date?{candidateDate:fields.date}:{}),reason:"outside-public-catalogue-scope"});
    return false;
  };
  const addFromContent = (source, fields, provenance, authoritative = false) => {
    if (allowSource(source,fields,provenance)) add({...copyDisplay(source),...fields},provenance,authoritative);
  };
  for (const row of permanent.automatic.records) {
    const title = templates.get(row.contentKey)?.title;
    if (title && !permanentDatesByTitle.has(title)) permanentDatesByTitle.set(title,new Set());
    const provenance = {kind:"permanent-rule",contentKey:row.contentKey,ruleId:row.ruleId,ruleVersion:row.ruleVersion,occurrenceId:row.occurrenceId};
    if (row.calculationStatus !== "selected") {
      held.push({...provenance,reason:"calculation-unresolved"}); continue;
    }
    addFromContent(templates.get(row.contentKey),{date:row.selectedDate,hinduTithi:row.hinduTithi},provenance,true);
  }
  for (const card of manvadiPreview.cards) {
    const binding = manvadiBindings.get(card.contentKey);
    if (!binding || card.ruleId !== binding.ruleId) throw new Error("Unknown Manvadi rule binding: " + card.contentKey);
    const provenance={kind:"verified-manvadi-policy",contentKey:card.contentKey,ruleId:binding.ruleId,
      ruleVersion:binding.ruleVersion,occurrenceId:card.occurrenceId};
    if (allowSource(templates.get(card.contentKey),card.event,provenance)) add(structuredClone(card.event),provenance,true);
  }
  for (const row of manvadiPreview.held) held.push({...row,kind:"manvadi",reason:row.reason ?? "manvadi-unresolved"});
  // Independently enumerate monthly observances and selected Pradosha cycles.
  // The existing target-year reviews determine the dates; the shared
  // catalogue supplies copy. These are still review entries, not permanent
  // approvals. Never let a source-year recurrence override a held cycle.
  const recurring = review.recurringReview ?? buildRecurringFestivalReview({annual:{year,dailyPanchang},year});
  const reserve = title => {
    if (!permanentDatesByTitle.has(title)) permanentDatesByTitle.set(title,new Set());
  };
  const recurringAdd = ({title,contentKey,date,hinduTithi,ruleId,cycleId,reason}) => {
    const provenance={kind:"target-year-recurring-review",contentKey,ruleId,cycleId,selectionBasis:reason??null};
    const source=templates.get(contentKey);
    if (!source || !validDate(date)) {
      held.push({...provenance,title,reason:!source?"missing-recurring-content":reason??"recurring-cycle-unresolved"});
      return;
    }
    addFromContent(source,{title,date,...(hinduTithi?{hinduTithi}:{})},provenance,true);
  };
  for (const [title,tithi,ruleId,cycles] of [
    ["मासिक दुर्गाष्टमी","अष्टमी","monthly-durgashtami-shukla-para-review",review.monthlyDurgashtamiReview],
    ["मासिक स्कन्द षष्ठी","षष्ठी","monthly-skanda-panchami-shashthi-review",review.monthlySkandaReview]
  ]) {
    reserve(title);reserve("अधिक "+title);
    for (const c of cycles??[]) {
      if(c.status==="belongs-to-adjacent-year")continue;
      const prefix=c.monthKind==="adhika"?"अधिक ":"";
      recurringAdd({title:prefix+title,contentKey:title,date:c.selectedDate,
        hinduTithi:c.month?prefix+c.month+" शुक्ल "+tithi:undefined,ruleId,
        cycleId:c.cycleId??c.firstEvidenceDate,reason:c.selectionBasis??c.reason});
    }
  }
  // The existing annual evidence enumerates the physical lunar cycles.
  // Separate general Purnima, Purnima fasting and Darsha shraddha; a
  // combined historical card cannot supply the date or copy of a rite.
  // Reuse exact standalone content where possible; the small generic
  // descriptions below are rite-specific, never a combined festival text.
  const independentLunarAdd=({title,contentKey,date,hinduTithi,ruleId,cycleId,reason,fallback})=>{
    reserve(title);
    const provenance={kind:"target-year-recurring-review",contentKey,ruleId,cycleId,selectionBasis:reason??null};
    const source=templates.get(contentKey)??fallback;
    if(!source||!validDate(date)){
      held.push({...provenance,title,reason:!source?"missing-independent-lunar-content":reason??"lunar-cycle-unresolved"});
      return null;
    }
    addFromContent(source,{title,date,hinduTithi},provenance,true);
    return byDateTitle.get(date+"::"+title)??null;
  };
  for(const c of review.purnimaReview??[]){
    if(c.status==="belongs-to-adjacent-year")continue;
    const prefix=(c.monthKind==="adhika"?"अधिक ":"")+(c.month??"");
    const title=prefix+" पूर्णिमा";
    const cycleId=c.cycleId??c.firstEvidenceDate;
    const generalOutside=c.adjacentYearContext?.selections?.some(s=>s.field==="generalDate"&&s.status==="belongs-to-adjacent-year");
    const fastingOutside=c.adjacentYearContext?.selections?.some(s=>s.field==="fastingDate"&&s.status==="belongs-to-adjacent-year");
    const identified=!!c.cycleId&&["regular","adhika"].includes(c.monthKind)&&!!c.month;
    const common={cycleId,hinduTithi:prefix+" शुक्ल पूर्णिमा"};
    const general=generalOutside?null:independentLunarAdd({...common,title,contentKey:title,date:identified?c.generalDate:null,
      ruleId:"purnima-general-udaya-review",reason:c.generalReason,
      fallback:{title,category:"पूर्णिमा",description:"पूर्णिमा पर स्नान, दान, जप और चंद्र-पूजन की परंपरा है।"}});
    if(fastingOutside)continue;
    const fastTitle=title+" व्रत";
    reserve(fastTitle);
    if(general&&c.fastingDate===c.generalDate){
      general.evidence.push({kind:"target-year-recurring-review",contentKey:fastTitle,ruleId:"purnima-vrat-madhyahna-review",cycleId,selectionBasis:c.fastingReason});
    }else{
      independentLunarAdd({...common,title:fastTitle,contentKey:fastTitle,date:identified?c.fastingDate:null,
        ruleId:"purnima-vrat-madhyahna-review",reason:c.fastingReason,
        fallback:{title:fastTitle,category:"व्रत",description:"पूर्णिमा व्रत का दिन पूर्णिमा की तिथि-व्याप्ति के अनुसार निर्धारित होता है।"}});
    }
  }
  for(const c of review.darshaReview??[]){
    if(c.status==="belongs-to-adjacent-year")continue;
    const prefix=(c.monthKind==="adhika"?"अधिक ":"")+(c.month??"");
    const title=c.monthKind==="adhika"?"अधिक दर्श अमावस्या":"दर्श अमावस्या";
    independentLunarAdd({title,contentKey:title,date:c.cycleId&&["regular","adhika"].includes(c.monthKind)?c.selectedDate:null,
      hinduTithi:prefix+" कृष्ण अमावस्या",ruleId:"darsha-amavasya-aparahna-review",cycleId:c.cycleId??c.firstEvidenceDate,reason:c.reason,
      fallback:{title,category:"अमावस्या",description:"अमावस्या की व्याप्ति में दर्श अमावस्या का श्राद्ध, तर्पण और दान किया जाता है।"}});
  }
  // The common death-tithi Mahalaya rule is already implemented for
  // Pratipada through Trayodashi. The permanently bound subset retains
  // precedence. Special Purnima and Chaturdashi shraddhas are excluded.
  const deathTithis="प्रतिपदा द्वितीया तृतीया चतुर्थी पंचमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी".split(" ");
  const boundKeys=new Set(permanent.automatic.records.map(r=>r.contentKey));
  const shraddhaCopy=templates.get("चतुर्थी श्राद्ध");
  for(let i=0;i<deathTithis.length;i++){
    const tithi=deathTithis[i],title=tithi+" श्राद्ध";
    if(boundKeys.has(title))continue;
    const rows=(review.shraddhaReview?.tithis??[]).filter(c=>c.index===i+15&&c.monthKind==="regular");
    if(!review.shraddhaReview)continue;
    const c=rows.length===1?rows[0]:null;
    const fallback=inPublicFestivalScope(shraddhaCopy)?{...copyDisplay(shraddhaCopy),title,
      description:"पितृपक्ष की आश्विन कृष्ण "+tithi+" पर जिन पितरों का निधन "+tithi+" तिथि को हुआ हो, उनके निमित्त श्राद्ध, तर्पण और दान किया जाता है।"}:null;
    independentLunarAdd({title,contentKey:title,date:c?.selectedDate??null,hinduTithi:"आश्विन कृष्ण "+tithi,
      ruleId:"mahalaya-tithi-aparahna-review",cycleId:c?.firstEvidenceDate??"death-tithi-"+(i+15),
      reason:c?.reason??"missing-or-ambiguous-regular-mahalaya-cycle",fallback});
  }
  // Enumerate weekdays only after the existing selector proves the
  // complete regular Purnimanta month, including its two boundaries.
  // A fifth Monday/Tuesday may legitimately be absent, not unresolved.
  const ordinals=["प्रथम","द्वितीय","तृतीय","चतुर्थ","पंचम"];
  const weekdayTitles=new Set();
  const shravanaComplete=!!selectShravanaWeekday(dailyPanchang,"सोमवार",1);
  for(const [weekday,suffix,category,description] of [
    ["सोमवार","श्रावण सोमवार","व्रत","श्रावण सोमवार पर भगवान शिव का अभिषेक, बिल्वपत्र अर्पण और शिवमंत्र-जप करें।"],
    ["मंगलवार","मंगला गौरी व्रत","व्रत","श्रावण के मंगलवार को माता मंगला गौरी का पूजन, व्रत-कथा, दीपदान और जप करें।"]
  ]){
    for(let i=0;i<ordinals.length;i++){
      const title=ordinals[i]+" "+suffix;
      weekdayTitles.add(title);reserve(title);
      if(boundKeys.has(title))continue;
      const row=shravanaComplete?selectShravanaWeekday(dailyPanchang,weekday,i+1):null;
      if(shravanaComplete&&!row)continue;
      independentLunarAdd({title,contentKey:title,date:row?.date??null,
        hinduTithi:row?.sunriseTithi?.tithi&&row.sunriseTithi.paksha?"श्रावण "+row.sunriseTithi.paksha.replace(" पक्ष","")+" "+row.sunriseTithi.tithi:"पूर्णिमान्त श्रावण का "+ordinals[i]+" "+weekday,
        ruleId:"shravana-month-weekday",cycleId:weekday+"-"+(i+1),
        reason:row?"complete-regular-purnimanta-shravana-weekday":"incomplete-regular-shravana-month",
        fallback:{title,category,description}});
    }
  }
  // Solar ingress and its prescribed punya day are separate fields.
  // Reuse the existing approved Meena binding and the same-day
  // source agreement already used by the annual catalogue adapter.
  const solarTitles=new Map();
  for(const c of review.sankrantiReview??[]){
    const name=c.rashi;
    const key=sankrantiContentKey(name);
    const source=templates.get(key);
    const title=source?.title??name+" संक्रांति";
    const aliases=[name,...(name==="कुम्भ"?["कुंभ"]:name==="मीन"?["मीना"]:[])].flatMap(n=>[n+" संक्रांति",n+" संक्रान्ति"]);
    for(const alias of [...aliases,title]){solarTitles.set(alias,key);reserve(alias);}
    if(boundKeys.has(key))continue;
    const agreed=c.ingressDate&&c.ingressDate===c.ritualCandidateDate&&c.windows?.length&&c.reason==="existing-punya-kala-policy-needs-date-approval";
    const provenance={kind:"target-year-recurring-review",contentKey:key,ruleId:"sankranti-punya-kala",cycleId:"solar-"+c.index,
      ingressDate:c.ingressDate,ritualCandidateDate:c.ritualCandidateDate,
      selectionBasis:agreed?"existing-sankranti-ingress-and-punya-day-agree":null};
    if(!source||!agreed||!validDate(c.ingressDate)){
      held.push({...provenance,title,reason:!source?"missing-sankranti-content":c.reason==="existing-punya-kala-policy-needs-date-approval"?"distinct-ingress-and-punya-day-policy-required":c.reason});
      continue;
    }
    addFromContent(source,{title,date:c.ingressDate,hinduTithi:"सूर्य का "+name+" राशि में प्रवेश",muhurtaRule:"sankranti-punya-kala"},provenance,true);
  }
  // Ordinary monthly Vinayaka is not Siddhivinayaka/Ganesha Jayanti.
  // Establish the physical lunar month from the same complete interval
  // evidence as named recurring fasts. Never transfer a generic decision
  // to the Bhadrapada special festival.
  const vinayakaMonths="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
  const vinayakaDays=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const vinayakaCycles=reviewTithiWindowCycles(vinayakaDays,vinayakaMonths.map(month=>["monthly-vinayaka",month,3]),
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day");
  const vinayakaTitle="विनायक चतुर्थी";
  reserve(vinayakaTitle);reserve("अधिक "+vinayakaTitle);
  for(const series of recurring.series.filter(s=>s.ruleId==="vinayaka-chaturthi-madhyahna")){
    for(const c of series.occurrences){
      const matches=vinayakaCycles.filter(row=>row.firstEvidenceDate===c.firstEvidenceDate&&["regular","adhika"].includes(row.monthKind)&&row.windows.length);
      const cycle=Object.hasOwn(c,"adjacentLunarCycle")?c.adjacentLunarCycle:matches.length===1?matches[0]:null;
      const cycleId=c.firstEvidenceDate;
      if(cycle?.month==="भाद्रपद"&&cycle.monthKind==="regular"){
        held.push({kind:"target-year-recurring-review",contentKey:"श्री गणेश चतुर्थी सिद्धिविनायक चतुर्थी गणेश जयंती",title:"श्री गणेश चतुर्थी",ruleId:series.ruleId,cycleId,reason:"special-bhadrapada-ganesha-rule-required"});
        continue;
      }
      const title=(cycle?.monthKind==="adhika"?"अधिक ":"")+vinayakaTitle;
      independentLunarAdd({title,contentKey:vinayakaTitle,date:cycle&&cycle.windows.some(w=>w.date===c.selectedDate)?c.selectedDate:null,
        hinduTithi:(cycle?.monthKind==="adhika"?"अधिक ":"")+(cycle?.month??"")+" शुक्ल चतुर्थी",
        ruleId:series.ruleId,cycleId,reason:!cycle?"missing-or-ambiguous-lunar-cycle-identity":c.selectionBasis??c.warnings?.[0]??c.status,
        fallback:{title:vinayakaTitle,category:"व्रत",description:"शुक्ल पक्ष की चतुर्थी को भगवान गणेश की पूजा और व्रत किया जाता है।",muhurtaRule:"vinayaka-chaturthi-madhyahna"}});
    }
  }
  const pradoshaNames=["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"].map(n=>n+" प्रदोष व्रत");
  for(const title of [...pradoshaNames,"प्रदोष व्रत"])reserve(title);
  for(const series of recurring.series.filter(s=>s.ruleId==="pradosh-trayodashi")){
    for(const c of series.occurrences){
      const date=c.selectedDate;
      const title=validDate(date)?pradoshaNames[new Date(date+"T12:00:00Z").getUTCDay()]:"प्रदोष व्रत";
      recurringAdd({title,contentKey:title,date,
        hinduTithi:(series.targetTithiIndex===12?"शुक्ल":"कृष्ण")+" त्रयोदशी",
        ruleId:series.ruleId,cycleId:String(series.targetTithiIndex)+":"+c.firstEvidenceDate,
        reason:c.warnings?.[0]??c.status});
    }
  }
  // An ordinary monthly Shivaratri cycle must already be distinguished
  // from Maha Shivaratri by the existing recurring review.
  reserve("मासिक शिवरात्रि");reserve("मासिक शिवरात्रि व्रत");reserve("अधिक मासिक शिवरात्रि");reserve("अधिक मासिक शिवरात्रि व्रत");
  for(const series of recurring.series.filter(s=>s.ruleId==="masik-shivaratri-nishita")){
    for(const c of series.occurrences){
      const month=c.calendarMonthEvidence;
      // Keep the established card title and identify adhika in its
      // actual lunar-tithi label, as in the published 2026 catalogue.
      recurringAdd({title:"मासिक शिवरात्रि",contentKey:"मासिक शिवरात्रि",date:c.selectedDate,
        hinduTithi:month?month+" कृष्ण चतुर्दशी":"कृष्ण चतुर्दशी",ruleId:series.ruleId,cycleId:c.firstEvidenceDate,
        reason:c.selectionBasis??c.warnings?.[0]??c.status});
    }
  }
  // Maha is one distinct observance; retain the existing shared title and
  // never duplicate the regular Phalguna cycle as a monthly fast.
  const mahaKey="महाशिवरात्रि मासिक शिवरात्रि व्रत";
  const mahaTitle=templates.get(mahaKey)?.title;
  const mahaAliases=new Set(["महाशिवरात्रि","महाशिवरात्रि व्रत","महाशिवरात्रि / मासिक शिवरात्रि","महाशिवरात्रि / मासिक शिवरात्रि व्रत",mahaTitle]);
  for(const title of mahaAliases)if(title)reserve(title);
  for(const series of recurring.series.filter(s=>s.ruleId==="mahashivaratri-nishita")){
    for(const c of series.occurrences){
      recurringAdd({title:mahaTitle??"महाशिवरात्रि",contentKey:mahaKey,date:c.selectedDate,
        hinduTithi:"फाल्गुन कृष्ण चतुर्दशी",ruleId:series.ruleId,cycleId:c.firstEvidenceDate,
        reason:c.selectionBasis??c.warnings?.at(-1)??c.status});
    }
  }
  const attachMahaLegacy=row=>{
    const title=row.sourceTitle??row.title;
    if(!mahaAliases.has(title))return false;
    const match=byDateTitle.get(row.selectedDate+"::"+mahaTitle);
    const provenance={kind:"legacy-maha-shivaratri-review",recordKey:row.recordKey,ruleId:row.ruleId,sourceTitle:title};
    if(match)match.evidence.push(provenance);
    else held.push({...provenance,candidateDate:row.selectedDate,reason:"legacy-maha-date-not-confirmed"});
    return true;
  };
  // Exact Purnimanta names from the existing 2030 manifest and adhika
  // catalogue. The month belongs to the physical tithi cycle, not the
  // selected day's noon label or an old Gregorian date.
  const namedSeriesIds=new Set(["ekadashi-smarta-udaya","sankashti-moonrise"]);
  const normalizedDays=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const namedCycles=reviewTithiWindowCycles(normalizedDays,
    [10,25,18].flatMap(index=>months.map(month=>["named-recurring",month,index])),
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day");
  // Copy only exact standalone content when the shared catalogue is missing
  // that key. The historical date plays no part in choosing the occurrence.
  const standaloneContent = key => {
    const matches=review.decisions.filter(r=>r.sourceTitle===key&&r.sourceContent?.title===key&&r.sourceContent.description);
    return matches.length===1?matches[0].sourceContent:null;
  };
  for(const series of recurring.series.filter(s=>namedSeriesIds.has(s.ruleId))){
    const index=series.targetTithiIndex;
    for(const c of series.occurrences){
      const cycleId=String(index)+":"+c.firstEvidenceDate;
      const provenance={kind:"target-year-recurring-review",ruleId:series.ruleId,cycleId,...(c.appliedPolicy?{appliedPolicy:c.appliedPolicy,paranaRequiresReview:c.paranaRequiresReview}: {})};
      const matches=namedCycles.filter(row=>row.index===index&&row.firstEvidenceDate===c.firstEvidenceDate&&
        ["regular","adhika"].includes(row.monthKind)&&row.windows.length);
      const cycle=Object.hasOwn(c,"adjacentLunarCycle")?c.adjacentLunarCycle:matches.length===1?matches[0]:null;
      if(!cycle){
        held.push({...provenance,reason:"missing-or-ambiguous-lunar-cycle-identity"});continue;
      }
      const contentKey=namedRecurringContentKey(index,cycle.month,cycle.monthKind);
      // These exact names are already identified by the established
      // month/paksha table. Only the standalone text is missing in some
      // historical composite cards. Reuse the generic approved rite
      // text, not another festival's specific description or dates.
      const generic=templates.get(index===18?"एकदन्त संकष्टी चतुर्थी":"जया एकादशी");
      const fallback=inPublicFestivalScope(generic)?namedRecurringFallback(contentKey,index,generic):null;
      const source=templates.get(contentKey)??standaloneContent(contentKey)??fallback;
      const title=source?.title??contentKey;
      const date=c.selectedDate;
      if(contentKey==="विकट संकष्टी चतुर्थी"){
        // The previously established special permanent binding takes
        // precedence. Record agreement without creating another fast.
        const permanentRow=permanent.automatic.records.find(r=>r.contentKey===contentKey);
        const existing=byDateTitle.get(date+"::"+title);
        if(date&&permanentRow?.selectedDate===date&&existing)existing.evidence.push({...provenance,contentKey});
        else held.push({...provenance,contentKey,title,candidateDate:date??null,reason:"recurring-vikata-not-confirmed-by-permanent-rule"});
        continue;
      }
      if(!source||!validDate(date)||!cycle.windows.some(w=>w.date===date)){
        held.push({...provenance,contentKey,title,candidateDate:date??null,reason:!source?"missing-independent-recurring-content":c.warnings?.[0]??"recurring-date-unresolved"});
        continue;
      }
      const hinduTithi=(cycle.monthKind==="adhika"?"अधिक ":"")+cycle.month+(index===10?" शुक्ल एकादशी":index===25?" कृष्ण एकादशी":" कृष्ण चतुर्थी");
      addFromContent(source,{date,hinduTithi,muhurtaRule:c.paranaRequiresReview?"":source.muhurtaRule || (index===18?"sankashti-chaturthi-moonrise":"ekadashi-parana"),...(c.paranaRequiresReview?{muhurtaRules:[]}: {})},{...provenance,contentKey},true);
    }
  }
  // A selected legacy row in these series is evidence, not a second
  // independently enumerated fast. Alias spelling must not duplicate it.
  const attachNamedLegacy = row => {
    if(!namedSeriesIds.has(row.ruleId))return false;
    const sourceTitle=(row.sourceTitle??row.title??"").replace(/ \(स्मार्त\)$/,"");
    const aliases=new Map([
      ["षटतिला एकादशी","षट्तिला एकादशी"],
      ["इन्दिरा एकादशी","इंदिरा एकादशी"],
      ["रमा एकादशी","रमा एकादशी व्रत"],
      ["परिवर्तिनी / पार्श्व एकादशी","पार्श्व परिवर्तिनी एकादशी"],
      ["परिवर्तिनी एकादशी","पार्श्व परिवर्तिनी एकादशी"],
      ["पार्श्व एकादशी","पार्श्व परिवर्तिनी एकादशी"],
      ["देवोत्थानी एकादशी","देवउठनी एकादशी"],
      ["प्रबोधिनी एकादशी","देवउठनी एकादशी"],
      ["संकट चौथ / लम्बोदर संकष्टी चतुर्थी","संकट चौथ"],
      ["लम्बोदर संकष्टी चतुर्थी","संकट चौथ"]
    ]);
    const key=aliases.get(sourceTitle)??sourceTitle;
    const matches=[...byDateTitle.values()].filter(record=>record.event.date===row.selectedDate&&
      record.evidence.some(e=>e.ruleId===row.ruleId&&(e.contentKey===key||record.event.title===sourceTitle)));
    if(matches.length===1)matches[0].evidence.push({kind:"legacy-named-cycle-review",recordKey:row.recordKey,ruleId:row.ruleId,sourceTitle:row.sourceTitle??row.title});
    else held.push({kind:"legacy-named-cycle-review",recordKey:row.recordKey,ruleId:row.ruleId,title:row.sourceTitle??row.title,candidateDate:row.selectedDate,reason:"legacy-named-cycle-not-uniquely-confirmed"});
    return true;
  };
  const independentLunarRules=new Set(["purnima-general-udaya-review","purnima-vrat-madhyahna-review","darsha-amavasya-aparahna-review","mahalaya-tithi-aparahna-review"]);
  const attachSolarOrVinayakaLegacy=row=>{
    const title=row.sourceTitle??row.title;
    const solarKey=row.ruleId==="sankranti-punya-kala"?solarTitles.get(title):null;
    const weekdayMatch=row.ruleId==="shravana-month-weekday"&&weekdayTitles.has(title);
    const ordinaryVinayaka=row.ruleId==="vinayaka-chaturthi-madhyahna"&&[vinayakaTitle,"अधिक "+vinayakaTitle].includes(title);
    if(!solarKey&&!ordinaryVinayaka&&!weekdayMatch)return false;
    const matches=[...byDateTitle.values()].filter(r=>r.event.date===row.selectedDate&&
      r.evidence.some(e=>e.ruleId===row.ruleId&&(solarKey?e.contentKey===solarKey:r.event.title===title)));
    if(matches.length===1)matches[0].evidence.push({kind:"legacy-solar-or-vinayaka-review",recordKey:row.recordKey,ruleId:row.ruleId,sourceTitle:title});
    else held.push({kind:"legacy-solar-or-vinayaka-review",recordKey:row.recordKey,ruleId:row.ruleId,title,candidateDate:row.selectedDate,reason:"independent-date-or-identity-not-confirmed"});
    return true;
  };
  const attachIndependentLunarLegacy=row=>{
    if(!independentLunarRules.has(row.ruleId))return false;
    const title=row.sourceTitle??row.title;
    const matches=[...byDateTitle.values()].filter(r=>r.event.date===row.selectedDate&&
      r.evidence.some(e=>e.ruleId===row.ruleId&&(e.contentKey===title||r.event.title===title)));
    if(matches.length===1){
      matches[0].evidence.push({kind:"legacy-independent-lunar-review",recordKey:row.recordKey,ruleId:row.ruleId,sourceTitle:title});
      return true;
    }
    // Already permanent shraddha bindings use more specific rule IDs;
    // retain their existing legacy path rather than adding a new card.
    if(row.ruleId==="mahalaya-tithi-aparahna-review"&&boundKeys.has(title))return false;
    held.push({kind:"legacy-independent-lunar-review",recordKey:row.recordKey,ruleId:row.ruleId,title,candidateDate:row.selectedDate,reason:"legacy-lunar-date-or-identity-not-confirmed"});
    return true;
  };
  // Standalone selected dates can reuse the existing card's display text.
  // A combined historical card may not lend its text to one component.
  for (const row of review.decisions) {
    if (!row.selectedDate || (!row.singleObservanceAlias && /\s+\/\s+/.test(row.sourceTitle))) continue;
    if(attachMahaLegacy(row)||attachNamedLegacy(row)||attachIndependentLunarLegacy(row)||attachSolarOrVinayakaLegacy(row))continue;
    const provenance = {kind:"legacy-selected-review",recordKey:row.recordKey,ruleId:row.ruleId};
    const source = row.sourceContent;
    if (!source || source.title !== row.sourceTitle) {
      held.push({...provenance,title:row.sourceTitle,reason:"missing-exact-standalone-content"}); continue;
    }
    addFromContent(source,{date:row.selectedDate},provenance);
  }
  // Independent composite candidates use only unique, exact shared titles.
  for (const row of Object.values(review.independentCompositeCalendar.monthly).flat()) {
    if(attachMahaLegacy(row)||attachNamedLegacy(row)||attachIndependentLunarLegacy(row)||attachSolarOrVinayakaLegacy(row))continue;
    const provenance = {kind:"independent-component-review",recordKey:row.recordKey,ruleId:row.ruleId};
    const matches = templatesByTitle.get(row.title) ?? [];
    if (matches.length !== 1) {
      held.push({...provenance,title:row.title,candidateDate:row.selectedDate,reason:"missing-or-ambiguous-independent-content"}); continue;
    }
    addFromContent(matches[0],{date:row.selectedDate},provenance);
  }
  for (const records of Object.values(monthly)) records.sort((a,b)=>a.event.date.localeCompare(b.event.date)||a.event.title.localeCompare(b.event.title,"hi"));
  const records = [...byDateTitle.values()];
  // Catalogue identity coverage is not a count of target-year dates.
  // Use exact shared keys or unique exact whole titles, never guess
  // aliases or consider one component proof of an entire combined card.
  const selectedKeys=new Set(),heldKeys=new Set();
  const exactKey=(key,title)=>{
    if(templates.has(key))return key;
    const matches=templatesByTitle.get(title)??[];
    return matches.length===1?matches[0].key:null;
  };
  for(const r of records){
    const key=exactKey(null,r.event.title);
    if(key)selectedKeys.add(key);
    for(const e of r.evidence){
      const k=exactKey(e.contentKey,null);
      if(k)selectedKeys.add(k);
    }
  }
  for(const h of held){
    const k=exactKey(h.contentKey,h.title);
    if(k)heldKeys.add(k);
  }
  const catalogueIdentityCoverage={scope:"exact-shared-catalogue-identities-not-occurrences",completeYear:false,
    selectedKeys:[...selectedKeys].sort(),
    heldOnlyKeys:[...heldKeys].filter(k=>!selectedKeys.has(k)).sort(),
    outsideCurrentDraftKeys:[...templates.keys()].filter(k=>!selectedKeys.has(k)&&!heldKeys.has(k)).sort(),
    note:"Outside keys may be aliases, composite content, conditional rites, or unwired rules. They are not a missing-festival count."};
  catalogueIdentityCoverage.counts={total:templates.size,selected:catalogueIdentityCoverage.selectedKeys.length,
    heldOnly:catalogueIdentityCoverage.heldOnlyKeys.length,outside:catalogueIdentityCoverage.outsideCurrentDraftKeys.length};
  // Legacy readiness rows describe historical cards/components, not target
  // occurrence counts. Keep them visible even if a similarly named rule exists.
  const remainingLegacyTasks = review.decisionReadiness.components.filter(row =>
    !["date-selected-review","component-date-selected"].includes(row.status));
  return {year,status:"calculated-draft-not-public",publishable:false,completeYear:false,monthly,held,remainingLegacyTasks,catalogueIdentityCoverage,
    counts:{draftEntries:records.length,permanentSelected:records.filter(r=>r.evidence[0].kind==="permanent-rule").length,
      manvadiSelected:records.filter(r=>r.evidence[0].kind==="verified-manvadi-policy").length,
      recurringSelectedReview:records.filter(r=>r.evidence[0].kind==="target-year-recurring-review").length,
      otherSelectedReview:records.filter(r=>["legacy-selected-review","independent-component-review"].includes(r.evidence[0].kind)).length,
      held:held.length,remainingLegacyTasks:remainingLegacyTasks.length},
    note:"Selected review entries are not publication decisions. Legacy tasks may overlap with permanent rules and cannot be treated as a count of remaining target-year festivals."};
}

async function main(){
  const args=process.argv.slice(2);
  const year=Number(args.find(x=>x.startsWith("--year="))?.slice(7)||2031);
  const sourceYear=Number(args.find(x=>x.startsWith("--source-year="))?.slice(14)||2030);
  if(!validYear(year)||!validYear(sourceYear))throw new Error("Invalid year");
  const read=async p=>JSON.parse(await readFile(resolve(root,p),"utf8"));
  // Keep archived evidence reproducible; fresh generator output is an explicit
  // alternate input, with a separate output location for independent comparison.
  const annualDir=args.find(x=>x.startsWith("--annual-dir="))?.slice(13)||"data";
  const outputDir=args.find(x=>x.startsWith("--out-dir="))?.slice(10)||"artifacts/festival-annual-review";
  const annual=await read(resolve(root,annualDir,"ohd-annual-panchang-review-"+year+".json"));
  const manifest=await read("data/reviews/observance-rule-mapping-"+sourceYear+".json");
  const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("data/festivals/"+sourceYear+"-"+String(i+1).padStart(2,"0")+".json")));
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const {getAyanamsa}=createRequire(import.meta.url)("@ishubhamx/panchangam-js");
  const gangaEphemeris={astronomy,ayanamsa:getAyanamsa};
  // Optional neighboring exports supply real boundary context only.
  // Missing files are review blockers; malformed files are not ignored.
  const readAdjacent=async y=>{
    try{return await read(resolve(root,annualDir,"ohd-annual-panchang-review-"+y+".json"));}
    catch(error){if(error.code==="ENOENT")return null;throw error;}
  };
  // An explicit next-year review file can come from the existing generator
  // without adding research JSON to the public repository.
  const nextAnnualPath=args.find(x=>x.startsWith("--next-annual="))?.slice("--next-annual=".length);
  const [previous,next]=await Promise.all([readAdjacent(year-1),nextAnnualPath?read(nextAnnualPath):readAdjacent(year+1)]);
  const output=buildAnnualFestivalReview({annual,manifest,sourceMonths,year,astronomy,gangaEphemeris,adjacentYears:{previous,next}});
  // Historical manifests are evidence only. The annual target calculation is unchanged.
  const historicalYears=[...new Set([2026,2027,2028,2029,2030,sourceYear])];
  const manifests=await Promise.all(historicalYears.map(y=>read("data/reviews/observance-rule-mapping-"+y+".json")));
  output.ruleCoverage=buildRuleCoverageReview({annual,manifests,year,sourceYear});
  output.manvadiInventory=buildAnnualManvadiInventory(annual.dailyPanchang);
  const catalogue=await read("data/festival-content-master.json");
  output.manvadiCardPreview=buildManvadiCardPreview({year,inventory:output.manvadiInventory,catalogue,sourceMonths});
  const decisionPolicy={
    trisprishaTradition:args.find(x=>x.startsWith("--trisprisha-tradition="))?.slice("--trisprisha-tradition=".length)??null,
    monthlyVinayakaSource:args.find(x=>x.startsWith("--monthly-vinayaka-source="))?.slice("--monthly-vinayaka-source=".length)??null};
  output.recurringReview=buildRecurringFestivalReview({annual,year,adjacentYears:{previous,next},decisionPolicy});
  output.unifiedFestivalDraft=buildUnifiedFestivalDraft({year,dailyPanchang:annual.dailyPanchang,catalogue,astronomy,
    review:output,manvadiPreview:output.manvadiCardPreview});
  output.krishnaManvadiReview=output.manvadiInventory.krishna.occurrences;
  output.narasimhaDwadashiTextReview=reviewAnnualNarasimhaDwadashi(annual.dailyPanchang);
  output.nirajanaMonthReview=reviewAnnualNirajana(annual.dailyPanchang);
  output.ekadashiTrisprishaReview=buildEkadashiTrisprishaReview(annual);
  const shivaratriDays=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
  const shivaratriCycles=[];
  for(let i=0;i<shivaratriDays.length;i++){
    if(!shivaratriDays[i].tithis.some(r=>r.index===28))continue;
    const start=i;
    while(i+1<shivaratriDays.length&&shivaratriDays[i+1].tithis.some(r=>r.index===28))i++;
    shivaratriCycles.push({firstDate:shivaratriDays[start].date,...reviewShivaratriSourcePrecedence(shivaratriDays.slice(start,i+1))});
  }
  output.shivaratriNishitaReview=shivaratriCycles;
  const vinayakaCycles=[];
  for(let i=0;i<shivaratriDays.length;i++){
    if(!shivaratriDays[i].tithis.some(r=>r.index===3))continue;
    const start=i;
    while(i+1<shivaratriDays.length&&shivaratriDays[i+1].tithis.some(r=>r.index===3))i++;
    vinayakaCycles.push({firstDate:shivaratriDays[start].date,...reviewVinayakaCycle(shivaratriDays.slice(start,i+1))});
  }
  output.vinayakaMadhyahnaReview=vinayakaCycles;
  output.inputProvenance={library:annual.library??null,generatedAt:annual.generatedAt??null,
    calculationStatus:annual.calculationStatus??null,
    daysWithYogaIntervals:annual.dailyPanchang.filter(d=>Array.isArray(d.yogaIntervals)&&d.yogaIntervals.length>0).length,
    dailyRecords:annual.dailyPanchang.length};
  const dir=resolve(root,outputDir);
  await mkdir(dir,{recursive:true});
  await writeFile(resolve(dir,year+"-from-"+sourceYear+".json"),JSON.stringify(output,null,2)+"\n");
  console.log(JSON.stringify({year,sourceYear,...output.counts,unifiedDraft:output.unifiedFestivalDraft.counts,catalogueIdentityCoverage:output.unifiedFestivalDraft.catalogueIdentityCoverage.counts,status:output.status,inventory:output.inventory,componentCoverage:output.componentCoverage.counts,decisionBlockers:output.decisionBlockers.counts,decisionReadiness:{cardCounts:output.decisionReadiness.cardCounts,componentCounts:output.decisionReadiness.componentCounts,ruleGroupCount:output.decisionReadiness.ruleGroupCount},blockerReasons:output.decisionBlockers.byReason.map(({reason,count})=>({reason,count})),comparison:output.comparison?.counts,recurringReview:output.recurringReview.counts,ruleCoverage:{sourceOccurrences:output.ruleCoverage.sourceOccurrences,distinctRuleSelectors:output.ruleCoverage.distinctRuleSelectors,additionalSelectors:output.ruleCoverage.additionalSelectors,additionalWithCandidate:output.ruleCoverage.additionalWithCandidate}}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error);process.exitCode=1;});
