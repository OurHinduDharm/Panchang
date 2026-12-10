// Scoped direct Manvadi batch. Reuses the permanent source policy and
// existing independent ritual-window and display calculations; no source-year
// festival dates or manual annual approvals. Never a complete public year.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,nextIndex} from "../festival-tithi-partitions.mjs";
import {resolveShuklaManvadiCycles,preferredKrishnaManvadiShraddha} from "../manvadi-observances.mjs";
import {getPermanentManvadiBindings} from "./permanent-festival-rule-bindings.mjs";
import {buildManvadiCardPreview} from "./manvadi-card-preview.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";

import {DIRECT_FESTIVAL_BOUNDARY_DAYS as padding} from "./annual-adjacent-monthly-cycles.mjs";

const dayMs=86400000;
const iso=t=>new Date(t).toISOString().slice(0,10);
const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(Date.parse(d))===d;
const locationKeys=["latitude","longitude","elevation","timezone","timezoneOffset"];
const compatible=(a,b)=>!!a.library&&a.library===b?.library&&a.schemaVersion!=null&&a.schemaVersion===b?.schemaVersion&&
  locationKeys.every(k=>a.location?.[k]!=null&&a.location[k]===b?.location?.[k]);

export function calculateDirectManvadiBatch({annual,previous=null,next=null,catalogue}){
  const year=annual?.year;
  if(!Number.isInteger(year)||year<1901||year>2199||!Array.isArray(annual.dailyPanchang))
    throw new Error("Target year and astronomical days required");
  const ruleBindings=getPermanentManvadiBindings(catalogue);
  const issues=[],inventory={year,records:[]},automatic={year,records:[]};
  const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  const first=start-padding*dayMs,last=end+padding*dayMs;
  const byDate=new Map();
  const ingest=(source,expectedYear)=>{
    for(const day of source.dailyPanchang){
      if(!validDate(day?.date)||!day.date.startsWith(expectedYear+"-")||byDate.has(day.date))
        throw new Error("Invalid or duplicate astronomical day");
      if(Date.parse(day.date)>=first&&Date.parse(day.date)<=last)byDate.set(day.date,day);
    }
  };
  ingest(annual,year);
  for(const [side,neighbor,y] of [["previous",previous,year-1],["next",next,year+1]]){
    if(!neighbor){issues.push({side,reason:"missing-adjacent-context"});continue;}
    if(neighbor.year!==y||!Array.isArray(neighbor.dailyPanchang)||!compatible(annual,neighbor)){
      issues.push({side,reason:"incompatible-adjacent-context"});continue;
    }
    ingest(neighbor,y);
  }
  for(let t=first;t<=last;t+=dayMs)if(!byDate.has(iso(t)))
    issues.push({date:iso(t),reason:t>=start&&t<end?"missing-target-day":"missing-adjacent-day"});
  const raw=[...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
  for(let i=0;i<days.length-1;i++){
    const d=days[i],n=days[i+1];
    if(!completeDay(d,n)||![d.tithis.at(-1)?.index,nextIndex(d.tithis.at(-1)?.index)].includes(n.tithis[0]?.index))
      issues.push({date:d.date,reason:"incomplete-or-inconsistent-tithi-partition"});
  }
  const byKey=new Map(ruleBindings.map(b=>[b.contentKey,b]));
  const bySlot=new Map(ruleBindings.filter(b=>b.selector.id).map(b=>[b.selector.id,b]));
  const candidates=[
    ...resolveShuklaManvadiCycles(days).map(row=>({row,binding:byKey.get(row.contentKey),date:row.shraddhaCandidateDate,shukla:true})),
    ...preferredKrishnaManvadiShraddha(days).map(row=>({row,binding:bySlot.get(row.id),date:row.candidateDate,shukla:false}))
  ];
  const inYear=date=>validDate(date)&&date.startsWith(year+"-");
  const owned=[],seen=new Set();
  for(const c of candidates){
    const {row,binding,date}=c;
    // A selected ritual date owns the occurrence. Unresolved cycles
    // touching the target year (including a possible January carry-in)
    // remain explicit blockers, not invented or silently assigned dates.
    if(validDate(date)?!inYear(date):!(inYear(row.firstEvidenceDate)||
      row.windows?.some(w=>inYear(w.date))||
      (validDate(row.firstEvidenceDate)&&Date.parse(row.firstEvidenceDate)>=start-3*dayMs&&Date.parse(row.firstEvidenceDate)<start)))continue;
    if(!binding||!validDate(row.firstEvidenceDate))throw new Error("Unknown Manvadi slot or cycle");
    const occurrenceId=binding.contentKey+"::"+row.firstEvidenceDate;
    if(seen.has(occurrenceId))throw new Error("Duplicate physical Manvadi cycle");
    seen.add(occurrenceId);
    const identity={occurrenceId,contentKey:binding.contentKey,ruleId:binding.ruleId,ruleVersion:binding.ruleVersion};
    inventory.records.push({...identity,mode:"automatic"});
    if(!inYear(date)||!["regular","adhika"].includes(row.monthKind)){
      automatic.records.push({...identity,calculationStatus:"unresolved"});
      issues.push({occurrenceId,reason:row.reason??"unresolved-ritual-window"});continue;
    }
    owned.push({...c,identity});
  }
  // Reuse exactly the existing card wording, adhika prefix and optional
  // conditional fast note. Only owned cycles enter this display projection.
  const preview=buildManvadiCardPreview({year,catalogue,inventory:{
    shukla:{occurrences:owned.filter(c=>c.shukla).map(c=>({...c.row,candidateDate:c.date}))},
    preferredKrishnaShraddha:{occurrences:owned.filter(c=>!c.shukla).map(c=>c.row)}
  }});
  for(const held of preview.held)issues.push({...held,reason:"manvadi-display-"+held.reason});
  const rendered=new Map();
  for(const {row,binding,date,identity} of owned){
    const matches=preview.cards.filter(c=>c.contentKey===binding.contentKey&&c.event.date===date&&c.monthKind===row.monthKind);
    if(matches.length!==1){issues.push({occurrenceId:identity.occurrenceId,reason:"ambiguous-manvadi-display"});continue;}
    const card=matches[0];
    rendered.set(identity.occurrenceId,card.event);
    automatic.records.push({...identity,date,selectedDate:date,hinduTithi:card.event.hinduTithi,
      calculationStatus:"selected",calculationEvidence:JSON.stringify({window:binding.selector.window,reason:row.reason,windows:row.windows,monthKind:row.monthKind})});
  }
  if(!issues.length){
    // This batch owns only the 14 validated Manvadi templates. Unrelated
    // legacy catalogue entries are not direct-rule inputs.
    const scopedCatalogue={...catalogue,templates:catalogue.templates.filter(t=>byKey.has(t.key))};
    const assembled=assembleCalculatedFestivalYear({year,inventory,automatic,catalogue:scopedCatalogue,ruleBindings,
      exceptions:{year,schemaVersion:1,records:[]}});
    if(!assembled.annual)issues.push(...assembled.report.issues);
    else {
      const events=assembled.annual.events.map(event=>{
        const matching=automatic.records.filter(r=>r.date===event.date&&r.contentKey===event.title);
        if(matching.length!==1)throw new Error("Ambiguous assembled Manvadi event");
        const display=rendered.get(matching[0].occurrenceId);
        return {...event,title:display.title,description:display.description,
          manvadiSlot:display.manvadiSlot,manvadiMonthKind:display.manvadiMonthKind};
      });
      return {year,scope:"manvadi-only",completeYear:false,publishable:false,status:"calculated",
        inventory,automatic,ruleBindings,events,issues};
    }
  }
  return {year,scope:"manvadi-only",completeYear:false,publishable:false,status:"incomplete",
    inventory,automatic,ruleBindings,events:null,issues};
}
