#!/usr/bin/env node
// Reproducible 2026–2040 Ratnamala partial-overlap audit.
// Run after: npm install --no-save @ishubhamx/panchangam-js@3.0.0
import {writeFileSync} from "node:fs";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
import {findBhadraTithi,mergeBhadraIntervals} from "../bhadra-display-policy.mjs";
import {auditRatnamalaBhadraInterval,auditRatnamalaBhadraSensitivity} from "../bhadra-ratnamala-audit.mjs";

const DAY=86400000, IST=330*60000;
const argv=new Map(process.argv.slice(2).map(arg=>{
  const i=arg.indexOf("=");
  return i<0?[arg,true]:[arg.slice(0,i),arg.slice(i+1)];
}));
const value=(name,fallback)=>argv.get(name)??fallback;
const parseDate=value=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error("Expected YYYY-MM-DD date: "+value);
  const [y,m,d]=value.split("-").map(Number);
  const at=Date.UTC(y,m-1,d);
  if(new Date(at).toISOString().slice(0,10)!==value)throw Error("Invalid calendar date: "+value);
  return at;
};
const startText=value("--from","2026-01-01");
const endText=value("--to","2040-12-31");
const startDay=parseDate(startText),endDay=parseDate(endText);
if(endDay<startDay)throw Error("--to must not precede --from");
const dayCount=Math.round((endDay-startDay)/DAY)+1;
const observer=new Observer(29.5828,80.2182,1650);
const settings={timezoneOffset:330,calendarType:"purnimanta"};
const records=[];
for(let i=-1;i<=dayCount;i++){
  records.push(getPanchangam(new Date(startDay+i*DAY+6.5*3600000),observer,settings));
}
const byStart=new Map();
const dailyObservationKeys=[];
const unmatchedDiagnostics=[];
let inconsistentDuplicate=0;
for(let i=0;i<dayCount;i++){
  const sources=records.slice(i,i+3);
  const dayStart=startDay+i*DAY-IST;
  const dayEnd=dayStart+DAY;
  const vishtiRows=mergeBhadraIntervals(sources.flatMap(p=>
    (p?.karanas??[])
      .filter(k=>String(k?.name??"").toLowerCase()==="vishti")
      .map(k=>({start:new Date(k.startTime).getTime(),end:new Date(k.endTime).getTime(),index:0}))
  )).filter(row=>row.start<dayEnd&&row.end>dayStart);

  for(const row of vishtiRows){
    const key=String(row.start);
    dailyObservationKeys.push(key);
    const existing=byStart.get(key);
    if(existing){
      if(+existing.vishti.end!==+row.end)inconsistentDuplicate++;
      continue;
    }
    const vishti={start:new Date(row.start),end:new Date(row.end)};
    const tithi=findBhadraTithi(sources,vishti);
    const audit=tithi?auditRatnamalaBhadraInterval({tithi,vishti}):{
      outcome:"unresolved",reason:"matching-complete-bhadra-tithi-not-found"
    };
    if(!tithi&&unmatchedDiagnostics.length<8){
      unmatchedDiagnostics.push({
        vishti:{start:vishti.start.toISOString(),end:vishti.end.toISOString()},
        sources:sources.map(p=>p?{
          tithi:p.tithi,
          tithiStartTime:p.tithiStartTime,
          tithiEndTime:p.tithiEndTime,
          tithis:(p.tithis??[]).map(t=>({index:t.index,startTime:t.startTime??t.start,endTime:t.endTime??t.end})),
          vishti:(p.karanas??[]).filter(k=>String(k?.name??"").toLowerCase()==="vishti")
            .map(k=>({startTime:k.startTime??k.start,endTime:k.endTime??k.end}))
        }:null)
      });
    }
    const sensitivity=tithi?auditRatnamalaBhadraSensitivity({tithi,vishti}):{outcome:"unresolved",reason:"matching-tithi-unavailable"};
    byStart.set(key,{vishti,tithi,audit,sensitivity});
  }
}

const rows=[...byStart.values()].sort((a,b)=>+a.vishti.start-+b.vishti.start);
const counts={complete:0,partial:0,unresolved:0};
const dailyObservationCounts={complete:0,partial:0,unresolved:0};
for(const key of dailyObservationKeys){
  const outcome=byStart.get(key)?.audit?.outcome??"unresolved";
  dailyObservationCounts[outcome]=(dailyObservationCounts[outcome]??0)+1;
}
dailyObservationCounts.total=dailyObservationKeys.length;
const byTithi={};
for(const row of rows){
  counts[row.audit.outcome]=(counts[row.audit.outcome]??0)+1;
  const key=row.tithi?String(row.tithi.index):"unmatched";
  byTithi[key]??={total:0,complete:0,partial:0,unresolved:0};
  byTithi[key].total++;
  byTithi[key][row.audit.outcome]=(byTithi[key][row.audit.outcome]??0)+1;
}
const sensitivityModels=["tithiProportional","tithiPraharFixedGhati","fixedSevenAndHalfGhati"];
const sensitivityCounts=Object.fromEntries(sensitivityModels.map(model=>[model,{
  complete:0,partial:0,unresolved:0,
  mukha:{contained:0,partial:0,"no-overlap":0,invalid:0},
  puccha:{contained:0,partial:0,"no-overlap":0,invalid:0}
}]));
const sensitivityChanges=Object.fromEntries(sensitivityModels.filter(k=>k!=="tithiProportional").map(k=>[k,0]));
const sensitivityByTithi={};
for(const row of rows){
  const audit=row.sensitivity;
  if(audit.outcome==="unresolved"){
    for(const model of sensitivityModels)sensitivityCounts[model].unresolved++;
    continue;
  }
  const ref=audit.models.tithiProportional.outcome;
  const tithiKey=String(audit.index);
  sensitivityByTithi[tithiKey]??={total:0,models:Object.fromEntries(sensitivityModels.map(model=>[model,{complete:0,partial:0}]))};
  sensitivityByTithi[tithiKey].total++;
  for(const model of sensitivityModels){
    const result=audit.models[model];
    sensitivityCounts[model][result.outcome]++;
    sensitivityCounts[model].mukha[result.mukha.relation]++;
    sensitivityCounts[model].puccha[result.puccha.relation]++;
    sensitivityByTithi[tithiKey].models[model][result.outcome]++;
    if(model!=="tithiProportional"&&result.outcome!==ref)sensitivityChanges[model]++;
  }
}
const summary={
  period:{from:startText,to:endText,inclusiveDays:dayCount},
  observer:{latitude:29.5828,longitude:80.2182,elevationMeters:1650},
  engine:"@ishubhamx/panchangam-js@3.0.0",
  calendarType:"purnimanta",
  timezone:"Asia/Kolkata",
  model:"Ratnamala table with elapsed tithi divided into eight equal praharas (T/8); mukha T/12, puccha T/20",
  uniqueVishtiIntervals:rows.length,
  counts,
  dailyObservationCounts,
  byTithi,
  unmatchedDiagnostics,
  inconsistentDuplicateEndTimes:inconsistentDuplicate,
  auditBaseline:{
    uniqueVishtiIntervals:1484,uniqueComplete:1221,uniquePartial:263,uniqueUnresolved:0,
    civilDayObservations:2231,civilDayComplete:1829,civilDayPartial:402,civilDayUnresolved:0
  },
  auditBaselineMatches:rows.length===1484&&counts.complete===1221&&counts.partial===263&&counts.unresolved===0&&dailyObservationCounts.total===2231&&dailyObservationCounts.complete===1829&&dailyObservationCounts.partial===402&&dailyObservationCounts.unresolved===0&&inconsistentDuplicate===0,
  legacyAggregate:{observations:2224,complete:1992,partial:232,unresolved:0},
  legacyAggregateMatches:false,
  sensitivity:{
    models:{
      tithiProportional:"T/8 prahara; mukha T/12; puccha T/20",
      tithiPraharFixedGhati:"T/8 prahara; fixed mukha 5 ghati and puccha 3 ghati",
      fixedSevenAndHalfGhati:"fixed 7.5-ghati prahara; fixed mukha 5 ghati and puccha 3 ghati"
    },
    ghatiMinutes:24,
    counts:sensitivityCounts,
    changedFromTithiProportional:sensitivityChanges,
    byTithi:sensitivityByTithi
  }
};
const ist=ms=>new Date(ms+IST).toISOString().replace("T"," ").slice(0,19)+" +05:30";
const csvEscape=value=>{
  const s=value==null?"":String(value);
  return /[",\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
};
const columns=[
  "vishti_start_ist","vishti_end_ist","tithi_index","paksha","bhadra_half",
  "tithi_start_ist","tithi_end_ist","tithi_duration_hours",
  "mukha_prahara","mukha_start_ist","mukha_end_ist","mukha_relation","mukha_overlap_minutes",
  "puccha_prahara","puccha_start_ist","puccha_end_ist","puccha_relation","puccha_overlap_minutes",
  "outcome","reason"
];
const lines=[columns.join(",")];
for(const row of rows){
  const a=row.audit,t=row.tithi;
  const values=[
    ist(+row.vishti.start),ist(+row.vishti.end),t?.index??"",a.paksha??"",t?.half??"",
    t?ist(+t.start):"",t?ist(+t.end):"",t?(a.tithiDurationMs/3600000).toFixed(6):"",
    a.mukhaPrahar??"",a.mukha?ist(+a.mukha.start):"",a.mukha?ist(+a.mukha.end):"",a.mukha?.relation??"",a.mukha?(a.mukha.overlapMs/60000).toFixed(3):"",
    a.pucchaPrahar??"",a.puccha?ist(+a.puccha.start):"",a.puccha?ist(+a.puccha.end):"",a.puccha?.relation??"",a.puccha?(a.puccha.overlapMs/60000).toFixed(3):"",
    a.outcome,a.reason??""
  ];
  lines.push(values.map(csvEscape).join(","));
}
const csvPath=value("--csv",null);
if(csvPath)writeFileSync(csvPath,lines.join("\n")+"\n");
const sensitivityColumns=[
  "vishti_start_ist","vishti_end_ist","tithi_index","tithi_duration_hours",
  ...sensitivityModels.flatMap(model=>[
    model+"_prahara_minutes",
    model+"_mukha_start_ist",model+"_mukha_end_ist",model+"_mukha_relation",model+"_mukha_overlap_minutes",
    model+"_puccha_start_ist",model+"_puccha_end_ist",model+"_puccha_relation",model+"_puccha_overlap_minutes",
    model+"_outcome",model+"_changed_vs_tithi_proportional"
  ])
];
const sensitivityLines=[sensitivityColumns.join(",")];
for(const row of rows){
  const audit=row.sensitivity,t=row.tithi;
  const values=[ist(+row.vishti.start),ist(+row.vishti.end),t?.index??"",t?(+audit.tithiDurationMs/3600000).toFixed(6):""];
  for(const model of sensitivityModels){
    const result=audit.models?.[model];
    values.push(
      result?(result.praharaMs/60000).toFixed(3):"",
      result?ist(+result.mukha.start):"",result?ist(+result.mukha.end):"",result?.mukha.relation??"",
      result?(result.mukha.overlapMs/60000).toFixed(3):"",
      result?ist(+result.puccha.start):"",result?ist(+result.puccha.end):"",result?.puccha.relation??"",
      result?(result.puccha.overlapMs/60000).toFixed(3):"",
      result?.outcome??"unresolved",
      model==="tithiProportional"?"false":String(!!audit.changedFromTithiProportional?.[model])
    );
  }
  sensitivityLines.push(values.map(csvEscape).join(","));
}
const sensitivityCsvPath=value("--sensitivity-csv",null);
if(sensitivityCsvPath)writeFileSync(sensitivityCsvPath,sensitivityLines.join("\n")+"\n");
const jsonPath=value("--json",null);
if(jsonPath)writeFileSync(jsonPath,JSON.stringify(summary,null,2)+"\n");
console.log(JSON.stringify(summary,null,2));
if(argv.has("--strict")&&!summary.auditBaselineMatches){
  console.error("Reproducibility baseline check failed; inspect the generated report before using the audit.");
  process.exitCode=1;
}
