// Research-only occurrence audit. No generated dates enter public data.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {tradeCompositeDay,tradeWitnessDay,TRADE_WITNESSES,tradeNakshatraPrescription} from "../muhurta-trade-composite.mjs";
import {options} from "../tests/muhurta-engine-helpers.mjs";
import {createTradeRejectionAudit,recordTradeRejection,createWindowDurationAudit,recordWindowDuration,stageFunnel,middlingTradeWindows} from "./trade-rejection-audit.mjs";
const yearArg=process.argv[2];
const fullSweep=yearArg==="--all";
if(yearArg!==undefined&&!fullSweep&&(!/^\d{4}$/.test(yearArg)||Number(yearArg)<2026||Number(yearArg)>2040))throw new RangeError("year 2026–2040 or --all");
const years=yearArg&&!fullSweep?[Number(yearArg)]:Array.from({length:15},(_,i)=>2026+i);
const engine=createMuhurtaEngine(options);
const profiles=[["buy","buy",null],["sellNss","sell","nss-2016-eight-grahas"],["sellStrict","sell","strict-nine-graha-research"],["shop","shop",null]];
const count=()=>({daysWithSourceMatch:0,daysWithGeneralMatch:0,sourceWindows:0,generalWindows:0,sourceMs:0,generalMs:0,unknownRows:0,failed:{},missing:{},firstSource:null,firstGeneral:null,daysWithProvisionalMatch:0,provisionalWindows:0,provisionalMs:0,firstProvisional:null,sourceStatusCounts:{},evaluatedStatusCounts:{},strictStatusCounts:{},sourceMatchedEvaluatedStatusCounts:{},sourceMatchedStrictStatusCounts:{},generalFailed:{},generalEvidenceMissing:{},generalScopeBlockers:{},sourceMatchedGeneralFailed:{},sourceMatchedGeneralEvidenceMissing:{},sourceMatchedGeneralScopeBlockers:{}});
const tally=(obj,keys)=>{for(const key of keys)obj[key]=(obj[key]??0)+1};
function check(rows,windows,key,day,date){
 assert.ok(rows.length&&rows[0].start===day.start&&rows.at(-1).end===day.end,date);
 assert.ok(rows.every((r,i)=>r.end>r.start&&(!i||rows[i-1].end===r.start)),date);
 const expected=[];
 for(const r of rows){
  if(r[key]!=="matched")continue;
  if(expected.at(-1)?.end===r.start)expected.at(-1).end=r.end;
  else expected.push({start:r.start,end:r.end});
 }
 assert.deepEqual(windows,expected,date);
}
for(const year of years){
 const totals=Object.fromEntries(profiles.map(([name])=>[name,count()]));
 const rejectionAudit=Object.fromEntries(profiles.map(([name])=>[name,createTradeRejectionAudit()]));
 const durationAudit=Object.fromEntries(profiles.map(([name])=>[name,Object.fromEntries(["source","evaluated","strict"].map(stage=>[stage,createWindowDurationAudit()]))]));
 const middlingResearch=Object.fromEntries(["buy","sellNss"].map(name=>[name,{sourceDays:0,evaluatedDays:0,source:createWindowDurationAudit(),evaluated:createWindowDurationAudit(),publicationApproved:false}]));
 const independentReviewSamples=[]; // two >=15-minute evaluated purchase windows per year; not approval
 const witnesses=Object.fromEntries(TRADE_WITNESSES.map(profile=>[profile,{daysWithObservedMatch:0,observedWindows:0,observedMs:0,observedStatusCounts:{},statusCounts:{},failed:{},missing:{},review:{}}]));
 // Each sign is a separate hypothetical natal reference. Never pool these as dates.
 const sripatiBySign=Array.from({length:12},(_,i)=>({birthReferenceRashi:i+1,days:0,windows:0,ms:0,matchedRows:0}));
 const rareCandidates=[];
 let days=0,rows=0,elapsedMs=0;
 const panchangaDefectAudit={dailyDefectIntervals:0,dailyDefectsByOrdinal:{},randhraIntervals:0,
  randhraByTithi:{},daysWithUnresolvedRandhra:0,vishtiIntervals:0,bhadraDetailStatuses:{},
  ratnamalaStatuses:{},ratnamalaPartialReasons:{},daysWithUnresolvedBhadra:0};
 const saleHouseDiagnostic={maleficBlockers:{},blockerCounts:{},onlyOneMaleficOutside:{},allMaleficsPlacedRows:0,closest:null};
 // Default CI: full 2027 plus one representative day per month in all
 // other years. Explicit year argument scans every day in that year.
 for(let t=Date.UTC(year,0,1);t<Date.UTC(year+1,0,1);t+=86400000){
  const date=new Date(t).toISOString().slice(0,10);
  if(!yearArg&&year!==2027&&!date.endsWith("-15"))continue;
  const day=engine.day(date,{activity:"buy",includeMuhurtaCalendarEvidence:true,lagnaNavamsha:true});
  days++;rows+=day.rows.length;elapsedMs+=day.end-day.start;
  panchangaDefectAudit.dailyDefectIntervals+=day.dailyDefects?.length??0;
  for(const slot of day.dailyDefects??[])tally(panchangaDefectAudit.dailyDefectsByOrdinal,[String(slot.ordinal)]);
  panchangaDefectAudit.randhraIntervals+=day.pakshaRandhra?.length??0;
  for(const slot of day.pakshaRandhra??[])tally(panchangaDefectAudit.randhraByTithi,[String(slot.ordinal)]);
  if(day.pakshaRandhraUnresolved)panchangaDefectAudit.daysWithUnresolvedRandhra++;
  panchangaDefectAudit.vishtiIntervals+=day.bhadraResearch?.length??0;
  if(day.bhadraResearchUnresolved)panchangaDefectAudit.daysWithUnresolvedBhadra++;
  for(const detail of day.bhadraResearch??[]){
   tally(panchangaDefectAudit.bhadraDetailStatuses,[detail.status??"missing"]);
   tally(panchangaDefectAudit.ratnamalaStatuses,[detail.ratnamala?.status??"missing"]);
   for(const slot of detail.ratnamala?.periods??[]){
    if(!slot.complete)tally(panchangaDefectAudit.ratnamalaPartialReasons,[slot.reason??"unspecified"]);
   }
  }
  for(const profile of TRADE_WITNESSES){
   const w=tradeWitnessDay(day,profile),s=witnesses[profile];
   assert.equal(w.publicationApproved,false);
   check(w.rows,w.observedWindows,"observedStatus",day,date);
   if(w.observedWindows.length)s.daysWithObservedMatch++;
   s.observedWindows+=w.observedWindows.length;s.observedMs+=w.observedWindows.reduce((n,x)=>n+x.end-x.start,0);
   for(const row of w.rows){tally(s.observedStatusCounts,[row.observedStatus]);tally(s.statusCounts,[row.status]);tally(s.failed,row.failed);tally(s.missing,row.missing);tally(s.review,row.review)}
  }
  for(const s of sripatiBySign){
   const w=tradeWitnessDay(day,"sripati-panya",s);
   check(w.rows,w.observedWindows,"observedStatus",day,date);
   if(w.observedWindows.length)s.days++;
   s.windows+=w.observedWindows.length;
   for(const slot of w.observedWindows)s.ms+=slot.end-slot.start;
   for(const row of w.rows){
    assert.equal(row.publicationApproved,false);
    assert.ok(!row.missing.includes("natal-reference-rashi"));
    if(row.observedStatus==="matched")s.matchedRows++;
   }
  }
  const shared={day:()=>day};
  // Diagnose the eight-graha research profile, without weakening it.
  // Ketu is deliberately absent from this comparison profile; Mercury is
  // treated as benefic by its source. All original chart inputs stay intact.
  for(const row of day.rows){
   const malefics=Object.entries(row.grahas).filter(([id,g])=>id!=="ketu"&&id!=="mercury"&&g.nature==="malefic");
   const outside=malefics.filter(([,g])=>![3,6,11].includes(g.house));
   const ids=outside.map(([id])=>id);
   tally(saleHouseDiagnostic.maleficBlockers,ids);
   tally(saleHouseDiagnostic.blockerCounts,[String(ids.length)]);
   if(!ids.length)saleHouseDiagnostic.allMaleficsPlacedRows++;
   if(ids.length===1)tally(saleHouseDiagnostic.onlyOneMaleficOutside,ids);
   if(!saleHouseDiagnostic.closest||ids.length<saleHouseDiagnostic.closest.outside.length)saleHouseDiagnostic.closest={date,start:row.start,end:row.end,outside:ids,malefics:Object.fromEntries(malefics.map(([id,g])=>[id,g.house]))};
  }
  for(const [name,activity,saleProfile] of profiles){
   const r=tradeCompositeDay(shared,date,{activity,saleProfile}),s=totals[name];
   assert.equal(r.publicationApproved,false);
   if(name in middlingResearch){
    const m=middlingTradeWindows(r.generalResearch.rows,day.rows,tradeNakshatraPrescription,activity),a=middlingResearch[name];
    assert.equal(m.publicationApproved,false);
    for(const stage of ["source","evaluated"]){
     if(m[stage].length)a[stage+"Days"]++;
     for(const w of m[stage])recordWindowDuration(a[stage],w);
    }
   }
   check(r.rows,r.windows,"status",day,date);
   check(r.generalResearch.rows,r.generalResearch.windows,"combinedStatus",day,date);
   check(r.generalResearch.rows,r.generalResearch.provisionalWindows,"evaluatedCombinedStatus",day,date);
   for(const w of [...r.generalResearch.windows,...r.generalResearch.provisionalWindows])assert.ok(r.windows.some(x=>x.start<=w.start&&x.end>=w.end),date);
   if(r.generalResearch.provisionalWindows.length){s.daysWithProvisionalMatch++;s.firstProvisional??={date,...r.generalResearch.provisionalWindows[0]}}
   for(const [stage,windows] of [["source",r.windows],["evaluated",r.generalResearch.provisionalWindows],["strict",r.generalResearch.windows]]){
    for(const w of windows)recordWindowDuration(durationAudit[name][stage],w);
   }
   if(name==="buy")for(const w of r.generalResearch.provisionalWindows){
    if(w.end-w.start<15*60000)continue;
    const score=createHash("sha256").update("trade-review-sample-v1|"+date+"|"+w.start+"|"+w.end).digest("hex");
    const at=w.start+Math.floor((w.end-w.start)/2),i=day.rows.findIndex(row=>row.start<=at&&at<row.end);
    assert.ok(i>=0);const chart=day.rows[i],screen=r.generalResearch.rows[i];
    assert.equal(screen.evaluatedCombinedStatus,"matched");
    independentReviewSamples.push({score,date,start:w.start,end:w.end,at,tithi:chart.tithi,nakshatra:chart.nakshatra,lagna:chart.lagna,
      yoga:chart.yoga?.index??null,scopeBlockers:screen.general.scopeBlockers,publicationApproved:false,externalComparison:"pending"});
    independentReviewSamples.sort((a,b)=>a.score.localeCompare(b.score));if(independentReviewSamples.length>2)independentReviewSamples.pop();
   }
   s.provisionalWindows+=r.generalResearch.provisionalWindows.length;
   s.provisionalMs+=r.generalResearch.provisionalWindows.reduce((a,w)=>a+w.end-w.start,0);
   for(const row of r.generalResearch.rows){
    recordTradeRejection(rejectionAudit[name],row);
    tally(s.sourceStatusCounts,[row.status]);tally(s.evaluatedStatusCounts,[row.evaluatedCombinedStatus]);tally(s.strictStatusCounts,[row.combinedStatus]);
    tally(s.generalFailed,row.general.failed);tally(s.generalEvidenceMissing,row.general.evidenceMissing);tally(s.generalScopeBlockers,row.general.scopeBlockers);
    if(row.status==="matched"){
     tally(s.sourceMatchedEvaluatedStatusCounts,[row.evaluatedCombinedStatus]);tally(s.sourceMatchedStrictStatusCounts,[row.combinedStatus]);
     tally(s.sourceMatchedGeneralFailed,row.general.failed);tally(s.sourceMatchedGeneralEvidenceMissing,row.general.evidenceMissing);tally(s.sourceMatchedGeneralScopeBlockers,row.general.scopeBlockers);
    }
   }
   if(name==="sellStrict")assert.equal(r.windows.length,0,"Opposite nodes cannot both occupy 3/6/11 when both malefic");
   if(r.windows.length){s.daysWithSourceMatch++;s.firstSource??={date,...r.windows[0]}}
   if(r.generalResearch.windows.length){s.daysWithGeneralMatch++;s.firstGeneral??={date,...r.generalResearch.windows[0]}}
   s.sourceWindows+=r.windows.length;s.generalWindows+=r.generalResearch.windows.length;
   s.sourceMs+=r.windows.reduce((a,w)=>a+w.end-w.start,0);
   s.generalMs+=r.generalResearch.windows.reduce((a,w)=>a+w.end-w.start,0);
   for(const row of r.rows){if(row.status==="unavailable")s.unknownRows++;tally(s.failed,row.failed);tally(s.missing,row.missing)}
   // Preserve rare source-match windows with chart evidence for independent review.
   if(name==="sellNss"||name==="shop"){
    for(const w of r.windows){
     const evidence=r.rows.map((match,i)=>({match,chart:day.rows[i],screen:r.generalResearch.rows[i]}))
      .filter(({match})=>match.status==="matched"&&match.start<w.end&&match.end>w.start)
      .map(({match,chart,screen})=>{
       const general=screen?.general??null;
       const detail=chart.bhadraResearch;
       return {
        start:Math.max(match.start,w.start),end:Math.min(match.end,w.end),
        tithi:chart.tithi,nakshatra:chart.nakshatra,lagna:chart.lagna?.rashi??null,
        grahas:Object.fromEntries(Object.entries(chart.grahas??{}).map(([id,g])=>[id,{house:g.house,nature:g.nature}])),
        combinedStatus:screen?.combinedStatus??"unavailable",
        evaluatedCombinedStatus:screen?.evaluatedCombinedStatus??"unavailable",
        dailyDefect:chart.dailyDefect?{ordinal:chart.dailyDefect.ordinal,source:chart.dailyDefect.source}:null,
        pakshaRandhra:chart.pakshaRandhra?{ordinal:chart.pakshaRandhra.ordinal,ghatis:chart.pakshaRandhra.ghatis,tithiIndex:chart.pakshaRandhra.tithiIndex}:null,
        bhadra:detail?{status:detail.status,tithiIndex:detail.tithiIndex,karanaIndex:detail.karanaIndex,
          limbCount:detail.limbs?.length??0,ratnamalaStatus:detail.ratnamala?.status??null}:null,
        bhadraState:chart.decision?.bhadra?.state??null,
        general:general?{status:general.status,failed:general.failed,missing:general.missing,relieved:general.relieved,evidenceMissing:general.evidenceMissing,scopeBlockers:general.scopeBlockers,evaluatedStatus:general.evaluatedStatus}:null
       };
      });
     const generalPassingWindows=r.generalResearch.windows.map(x=>({start:Math.max(x.start,w.start),end:Math.min(x.end,w.end)}))
      .filter(x=>x.start<x.end);
     const generalBlockedSegments=r.generalResearch.rows.filter(x=>x.combinedStatus!=="matched"&&x.start<w.end&&x.end>w.start)
      .map(x=>({start:Math.max(x.start,w.start),end:Math.min(x.end,w.end),status:x.combinedStatus,
        failed:x.general?.failed??[],missing:x.general?.missing??[]}));
     rareCandidates.push({date,activity,saleProfile,sourceWindow:w,
      generalScreenMatched:generalPassingWindows.some(x=>x.start<=w.start&&x.end>=w.end),
      generalPassingWindows,generalBlockedSegments,evidence});
    }
   }
  }
 }
 for(const [name,s] of Object.entries(totals)){
  const a=rejectionAudit[name];
  assert.deepEqual(a.source.total,{rows,ms:elapsedMs});
  assert.deepEqual(a.generalOnSourceMatches.total,{rows:s.sourceStatusCounts.matched??0,ms:s.sourceMs});
  assert.deepEqual(a.scopeOnly,{rows:(s.evaluatedStatusCounts.matched??0)-(s.strictStatusCounts.matched??0),ms:s.provisionalMs-s.generalMs});
  for(const [key,n] of Object.entries(s.failed))assert.equal(a.source.failures[key]?.rows,n);
  for(const [key,n] of Object.entries(s.sourceMatchedGeneralFailed))assert.equal(a.generalOnSourceMatches.failures[key]?.rows,n);
  for(const counts of [s.sourceStatusCounts,s.evaluatedStatusCounts,s.strictStatusCounts])assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),rows);
  for(const counts of [s.sourceMatchedEvaluatedStatusCounts,s.sourceMatchedStrictStatusCounts])assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),s.sourceStatusCounts.matched??0);
  assert.ok(s.generalMs<=s.provisionalMs&&s.provisionalMs<=s.sourceMs);
  for(const [stage,windows,ms] of [["source",s.sourceWindows,s.sourceMs],["evaluated",s.provisionalWindows,s.provisionalMs],["strict",s.generalWindows,s.generalMs]]){
   assert.equal(durationAudit[name][stage].windows,windows);assert.equal(durationAudit[name][stage].ms,ms);
  }
 }
 // Each eligible rising sign is tenth or eleventh from exactly two references.
 const control=witnesses["sripati-panya"];
 assert.equal(control.missing["natal-reference-rashi"],rows);
 assert.equal(sripatiBySign.reduce((n,s)=>n+s.matchedRows,0),2*(control.observedStatusCounts.unavailable??0));
 for(const s of Object.values(witnesses)){
  assert.equal(Object.values(s.observedStatusCounts).reduce((a,b)=>a+b,0),rows);
  assert.equal(Object.values(s.statusCounts).reduce((a,b)=>a+b,0),rows);
  assert.equal(s.statusCounts.matched??0,0,"No witness publication scope is resolved by the annual audit");
 }
 assert.equal(saleHouseDiagnostic.allMaleficsPlacedRows,rows-(totals.sellNss.failed["malefics-3-6-11"]??0),"Independent house predicate parity");
 assert.equal(days,yearArg||year===2027?(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000:12);
 const dropoffFunnel=Object.fromEntries(Object.entries(rejectionAudit).map(([name,a])=>[name,{source:stageFunnel(a.source),generalOnSourceMatches:stageFunnel(a.generalOnSourceMatches)}]));
 console.log(JSON.stringify({year,days,rows,coverage:yearArg||year===2027?"full-year":"monthly-sample",observer:options.observer,nodeModel:options.nodeModel,totals,rejectionAudit,durationAudit,dropoffFunnel,middlingResearch,independentReviewSamples,witnesses,sripatiBySign,panchangaDefectAudit,saleHouseDiagnostic,rareCandidates,publicationApproved:false}));
}
