// Enumerate Manvadi from target-year astronomical partitions, not historical
// festival cards. This is a scoped migration result, never a full-year release.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {resolveShuklaManvadiCycles,preferredKrishnaManvadiShraddha} from "../manvadi-observances.mjs";
import {getPermanentManvadiBindings} from "./permanent-festival-rule-bindings.mjs";
const iso=t=>new Date(t).toISOString().slice(0,10);
const dayMs=86400000;
const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(Date.parse(d))===d;

export function enumerateManvadiOccurrences({year,dailyPanchang,catalogue}){
  if(!Number.isInteger(year)||year<1901||year>2199||!Array.isArray(dailyPanchang))
    throw new Error("Target year and astronomical days required");
  const ruleBindings=getPermanentManvadiBindings(catalogue);
  const issues=[],inventory=[],automatic=[],evidence=[];
  const byDate=new Map();
  for(const day of dailyPanchang){
    if(!validDate(day?.date)||byDate.has(day.date))throw new Error("Invalid or duplicate astronomical day");
    byDate.set(day.date,day);
  }
  const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  // Allow partial investigation with existing annual exports, but do not
  // describe it as complete when adjacent lunations have not been supplied.
  for(let t=start-40*dayMs;t<=end+40*dayMs;t+=dayMs)
    if(!byDate.has(iso(t)))issues.push({date:iso(t),reason:t>=start&&t<end?"missing-target-day":"missing-adjacent-context"});
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const bindingsByKey=new Map(ruleBindings.map(b=>[b.contentKey,b]));
  const bindingsBySlot=new Map(ruleBindings.filter(b=>b.selector.id).map(b=>[b.selector.id,b]));
  const candidates=[
    ...resolveShuklaManvadiCycles(days).map(row=>({row,binding:bindingsByKey.get(row.contentKey),date:row.shraddhaCandidateDate})),
    ...preferredKrishnaManvadiShraddha(days).map(row=>({row,binding:bindingsBySlot.get(row.id),date:row.candidateDate}))
  ];
  const inYear=date=>validDate(date)&&date.startsWith(year+"-");
  const seen=new Set();
  for(const {row,binding,date} of candidates){
    if(!inYear(date)&&!inYear(row.firstEvidenceDate))continue;
    if(!binding)throw new Error("Unknown Manvadi slot");
    if(validDate(date)&&!inYear(date))continue;
    const occurrenceId=binding.contentKey+"::"+row.firstEvidenceDate;
    if(seen.has(occurrenceId))throw new Error("Duplicate physical Manvadi cycle");
    seen.add(occurrenceId);
    const identity={occurrenceId,contentKey:binding.contentKey,ruleId:binding.ruleId,ruleVersion:binding.ruleVersion};
    inventory.push({...identity,mode:"automatic"});
    evidence.push({...identity,month:row.month,monthKind:row.monthKind,purnimantaMonthKind:row.purnimantaMonthKind??row.monthKind,firstEvidenceDate:row.firstEvidenceDate,windows:row.windows,upavasaCandidateDate:row.upavasaCandidateDate??null,upavasaNote:row.upavasaNote??null,amantaMonthEvidence:row.amantaMonthEvidence??null});
    if(!inYear(date)||!["regular","adhika"].includes(row.monthKind)){
      issues.push({occurrenceId,reason:row.reason??"unresolved-ritual-window"});continue;
    }
    automatic.push({...identity,date,selectedDate:date,calculationStatus:"selected",
      calculationEvidence:JSON.stringify({window:binding.selector.window,reason:row.reason,windows:row.windows,monthKind:row.monthKind})});
  }
  automatic.sort((a,b)=>a.date.localeCompare(b.date)||a.occurrenceId.localeCompare(b.occurrenceId));
  return {year,scope:"manvadi-only",status:issues.length?"incomplete":"enumerated",
    publishable:false,issues,ruleBindings,inventory:{year,records:inventory},automatic:{year,records:automatic},evidence};
}
