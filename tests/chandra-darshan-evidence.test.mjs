import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {yallopClass,odehClass,crescentEvening,reviewAnnualChandraDarshan,reviewAnnualDwitiyaNamaskara,reviewDwitiyaPrecedence,chandraDarshanComponent} from "../scripts/annual-chandra-darshan-evidence.mjs";
import {sampleFestivalPanchangDays} from "../scripts/generate-annual-dwadashi-review.mjs";
const engine=createRequire(import.meta.url)("astronomy-engine");
const read=p=>JSON.parse(readFileSync(new URL("../data/"+p,import.meta.url),"utf8"));
test("Yallop q uses published polynomial and distinguishes optical and naked-eye classes",()=>{
  assert.equal(yallopClass(14,0).category,"A");
  assert.equal(yallopClass(12,0).category,"B");
  assert.equal(yallopClass(11,0).category,"C");
  assert.equal(yallopClass(10,0).category,"D");
  assert.equal(yallopClass(9,0).category,"E");
  assert.equal(yallopClass(8,0).category,"F");
  assert.equal(yallopClass(NaN,0),null);
  assert.equal(yallopClass(12,-1),null);
});
test("a pre-conjunction evening is never chosen and no invalid observer produces evidence",()=>{
  const observer=new engine.Observer(29.5828,80.2182,1650);
  assert.equal(crescentEvening(engine,observer,"2030-01-01","2030-01-02T00:00:00Z").reason,"before-conjunction");
  assert.equal(crescentEvening(engine,null,"2030-01-01","2030-01-02T00:00:00Z").visibility,null);
});
test("2026–2031 independent crescent candidates are compared after calculation, never approved",()=>{
  for(const year of [2026,2027,2028,2029,2030,2031]){
    const annual=read("ohd-annual-panchang-review-"+year+".json");
    const rows=reviewAnnualChandraDarshan(annual,engine);
    assert.ok(rows.length>=11&&rows.length<=14,year+" lunation count");
    const resolved=rows.filter(r=>r.physicalCandidateDate);
    assert.ok(resolved.length>=8,year+" sufficient complete scientific candidates");
    for(const row of rows){
      assert.equal(row.selectedDate,null);
      assert.equal(row.publishable,false);
      for(const e of row.evenings.filter(e=>e.visibility)){
        assert.ok(e.lagMinutes>0&&e.lagMinutes<=360);
        if(e.displayMoonset){
          assert.ok(Date.parse(e.displayMoonset)>Date.parse(e.sunset));
          assert.ok(Date.parse(e.displayMoonset)<=Date.parse(e.moonset));
        }
        assert.ok(Math.abs(Date.parse(e.bestTime)-Date.parse(e.sunset)-(Date.parse(e.moonset)-Date.parse(e.sunset))*4/9)<2);
        assert.ok(Number.isFinite(e.arcv)&&Number.isFinite(e.arcl)&&e.arcl>=0&&e.arcl<=180);
        assert.equal(e.publishable,false);
        assert.ok(e.odeh&&Number.isFinite(e.odeh.v));
        assert.ok(e.odeh.arcl>=0&&e.odeh.arcl<=180&&e.odeh.widthArcminutes>=0);
      }
    }
    const refs=year===2031?[]:Array.from({length:12},(_,i)=>read("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json")).flatMap(m=>m.events.filter(e=>e.title.split(/\s+\/\s+/).some(t=>/^(?:अधिक चैत्र )?चन्द्र दर्शन$/.test(t))));
    const compared=refs.map(e=>({date:e.date,matching:resolved.some(r=>r.physicalCandidateDate===e.date)}));
    console.log("CHANDRA_DARSHAN_REVIEW="+JSON.stringify({year,cycles:rows.length,physicalCandidates:resolved.map(r=>r.physicalCandidateDate),references:compared.length,matches:compared.filter(e=>e.matching).length,differences:compared.filter(e=>!e.matching).map(e=>e.date),odehA:refs.filter(e=>rows.some(r=>r.evenings.find(x=>x.odeh?.nakedEyeCandidate)?.date===e.date)).length,odehAB:refs.filter(e=>rows.some(r=>r.evenings.find(x=>x.odeh?.possibleNakedEyeCandidate)?.date===e.date)).length}));
  }
});
test("source month and title match, but no Gregorian date selects a crescent",()=>{
 const rows=[{month:"पौष",monthKind:"regular",physicalCandidateDate:"2031-01-02"},{month:"पौष",monthKind:"regular",physicalCandidateDate:"2031-12-22"}];
 const component=chandraDarshanComponent({date:"2030-01-05",hinduTithi:"पौष शुक्ल द्वितीया"},"चन्द्र दर्शन",rows);
 assert.equal(component.occurrences.length,2);
 assert.equal(component.selectedDate,null);
 assert.equal(chandraDarshanComponent({hinduTithi:"पौष कृष्ण द्वितीया"},"चन्द्र दर्शन",rows),null);
});

test("Shukla Dwitiya sayahna is the independent religious evidence; optical candidates cannot select the date",()=>{
  for(const year of [2026,2027,2028,2029,2030,2031]){
    const annual=read("ohd-annual-panchang-review-"+year+".json");
    const rows=reviewAnnualDwitiyaNamaskara(annual,reviewAnnualChandraDarshan(annual,engine));
    const bare=reviewAnnualDwitiyaNamaskara(annual);
    assert.deepEqual(rows.map(r=>r.shastriyaCandidateDate),bare.map(r=>r.shastriyaCandidateDate));
    assert.ok(rows.length>=11&&rows.length<=14);
    const valid=rows.filter(r=>r.shastriyaCandidateDate);
    assert.ok(valid.length>=7);
    const dayMap=new Map(annual.dailyPanchang.map(d=>[d.date,d]));
    for(const row of rows){
      assert.equal(row.selectedDate,null);assert.equal(row.publishable,false);
      for(const w of row.sayahnaWindows){
        const d=dayMap.get(w.date),rise=Date.parse(d.sunrise),set=Date.parse(d.sunset);
        assert.ok(Date.parse(w.start)>=rise+4*(set-rise)/5-1);
        assert.ok(Date.parse(w.end)<=set&&Date.parse(w.end)>Date.parse(w.start));
      }
    }
    console.log("DWITIYA_NAMASKARA_REVIEW="+JSON.stringify({year,cycles:rows.length,uniqueSayahna:valid.length,
      agreement:valid.filter(r=>r.shastriyaCandidateDate===r.physicalCandidateDate).length,
      candidates:valid.map(r=>r.shastriyaCandidateDate),held:rows.filter(r=>!r.shastriyaCandidateDate).map(r=>[r.month,r.firstEvidenceDate,r.reason])}));
  }
});

test("general Dwitiya precedence prefers unique karmakala, later dual overlap, actual sunrise for absent overlap",()=>{
 const dates=["2031-02-01","2031-02-02"];
 const byDate=new Map(dates.map(date=>[date,{sunrise:date+"T01:00:00Z",sunset:date+"T13:00:00Z"}]));
 const windows=[{date:dates[0],start:dates[0]+"T10:00:00Z",end:dates[1]+"T01:00:00Z"},{date:dates[1],start:dates[1]+"T01:00:00Z",end:dates[1]+"T12:00:00Z"}];
 const two=dates.map(date=>({date,start:date+"T11:00:00Z",end:date+"T12:00:00Z"}));
 assert.equal(reviewDwitiyaPrecedence(windows,two,byDate).candidateDate,dates[1]);
 assert.equal(reviewDwitiyaPrecedence(windows,two,byDate).method,"paraviddha-dual-sayahna");
 assert.equal(reviewDwitiyaPrecedence(windows,two.slice(0,1),byDate).candidateDate,dates[0]);
 assert.equal(reviewDwitiyaPrecedence(windows,[],byDate).candidateDate,dates[1]);
 assert.equal(reviewDwitiyaPrecedence(windows,[],byDate).method,"sakalya-paraviddha-no-sayahna");
 assert.equal(reviewDwitiyaPrecedence(windows.slice(0,1),[],byDate).candidateDate,null);
 assert.equal(reviewDwitiyaPrecedence([],two,byDate).candidateDate,null);
 assert.equal(reviewDwitiyaPrecedence(windows,two,new Map()).candidateDate,null);
});
test("2026–2031 general rule exceptions stay review-only and independent of optical visibility",()=>{
 let exceptions=0,resolved=0;
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=read("ohd-annual-panchang-review-"+year+".json");
  const rows=reviewAnnualDwitiyaNamaskara(annual);
  const optical=reviewAnnualDwitiyaNamaskara(annual,reviewAnnualChandraDarshan(annual,engine));
  assert.deepEqual(rows.map(r=>r.generalRuleCandidateDate),optical.map(r=>r.generalRuleCandidateDate));
  const held=rows.filter(r=>!r.shastriyaCandidateDate);
  exceptions+=held.length;resolved+=held.filter(r=>r.generalRuleCandidateDate).length;
  for(const row of rows){
   assert.equal(row.selectedDate,null);
   assert.equal(row.publishable,false);
   if(row.shastriyaCandidateDate)assert.equal(row.generalRuleCandidateDate,row.shastriyaCandidateDate);
   if(row.generalRuleCandidateDate)assert.ok(row.windows.some(w=>w.date===row.generalRuleCandidateDate));
  }
  console.log("DWITIYA_EXCEPTION_REVIEW="+JSON.stringify({year,exceptions:held.map(r=>({month:r.month,firstEvidenceDate:r.firstEvidenceDate,dates:r.sayahnaWindows.map(w=>w.date),candidate:r.generalRuleCandidateDate,method:r.generalRuleMethod,reason:r.generalRuleReason}))}));
 }
 assert.equal(exceptions,8);
 assert.equal(resolved,8);
});

// Regression witnesses from historical astronomical intervals, not date inputs.
test("Adhika onset and December optical window preserve complete evidence",()=>{
  const a2029=read("ohd-annual-panchang-review-2029.json");
  const a2031=read("ohd-annual-panchang-review-2031.json");
  for(const [annual,month,onset] of [[a2029,"चैत्र","2029-03-15"],[a2031,"भाद्रपद","2031-08-18"]]){
    const rows=reviewAnnualChandraDarshan(annual,engine);
    const candidates=rows.filter(r=>r.month===month&&r.firstEvidenceDate===onset);
    assert.equal(candidates.length,1);
    const row=candidates[0];
    assert.equal(row.monthKind,"adhika");
    assert.equal(row.evenings.length,4);
    assert.ok(row.newMoon);
    assert.equal(row.selectedDate,null);
    assert.equal(row.publishable,false);
    if(annual.year===2029)assert.equal(row.physicalCandidateDate,"2029-03-16");
    console.log("ADHIKA_CRESCENT_EVIDENCE="+JSON.stringify(row));
  }
  const a2027=read("ohd-annual-panchang-review-2027.json"),next=read("ohd-annual-panchang-review-2028.json");
  const find=rows=>rows.find(r=>r.firstEvidenceDate==="2027-12-27"&&r.month==="पौष");
  const before=find(reviewAnnualChandraDarshan(a2027,engine));
  assert.equal(before.reason,"complete-consecutive-evenings-required");
  const after=find(reviewAnnualChandraDarshan(a2027,engine,{next}));
  assert.equal(after.evenings.length,4);
  assert.equal(after.physicalCandidateDate,"2027-12-29");
  assert.equal(after.selectedDate,null);
  assert.equal(after.publishable,false);
  const mismatched={...next,location:{...next.location,elevation:0}};
  assert.equal(find(reviewAnnualChandraDarshan(a2027,engine,{next:mismatched})).reason,before.reason);
  console.log("YEAR_END_CRESCENT_EVIDENCE="+JSON.stringify(after));
});

 // Local Drik witnesses supplied by owner on 8 Dec 2026. Comparisons only:
 // never use reference dates/times to select the optical candidate.
test("Pithoragarh Chandra Darshan 2026 discrepancy and 2031–2032 local reference audit", {timeout:240000}, async()=>{
 const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const refs2031=[
  ["01-24","17:40","19:05"],["02-22","18:03","18:52"],["03-24","18:23","19:37"],
  ["04-23","18:41","20:16"],["05-22","18:59","19:54"],["06-21","19:12","20:06"],
  ["07-21","19:09","19:58"],["08-20","18:45","19:40"],["09-18","18:11","18:51"],
  ["10-18","17:36","18:56"],["11-16","17:14","18:35"],["12-15","17:12","18:23"]
 ];
 const refs2032=["01-13","02-12","03-12","04-11","05-10","06-09","07-09","08-08","09-06","10-06","11-04","12-04"].map(d=>[d]);
 const a2026=read("ohd-annual-panchang-review-2026.json");
 const september=reviewAnnualChandraDarshan(a2026,engine).find(r=>r.evenings.some(e=>e.date==="2026-09-13"));
 assert.ok(september);
 assert.equal(september.physicalCandidateDate,"2026-09-12");
 assert.equal(september.publishable,false);
 const sep13=september.evenings.find(e=>e.date==="2026-09-13");
 assert.ok(Number.isFinite(Date.parse(sep13.displayMoonset)));
 assert.ok(Math.abs(Date.parse(sep13.displayMoonset)-Date.parse("2026-09-13T19:18:00+05:30"))<=75000);
 assert.equal(september.evenings.find(e=>e.date==="2026-09-12").visibility.category,"B");
 console.log("LOCAL_CRESCENT_DISCREPANCY="+JSON.stringify({reference:{date:"2026-09-13",sunset:"18:17",moonset:"19:18"},row:september}));
 const a2031=read("ohd-annual-panchang-review-2031.json");
 const a2032=(await generateYear(2032)).annualReview;
 const a2033=(await generateYear(2033)).annualReview;
 const delta=(actual,date,time)=>time&&actual?(Date.parse(actual)-Date.parse(date+"T"+time+":00+05:30"))/60000:null;
 for(const [annual,next,refs] of [[a2031,a2032,refs2031],[a2032,a2033,refs2032]]){
  const rows=reviewAnnualChandraDarshan(annual,engine,{next});
  const physical=rows.filter(r=>r.physicalCandidateDate);
  const matches=refs.map(([suffix,start,end])=>{
   const date=annual.year+"-"+suffix;
   const row=rows.find(r=>r.evenings.some(e=>e.date===date));
   const e=row?.evenings.find(e=>e.date===date);
   return {date,month:row?.month,monthKind:row?.monthKind,candidate:row?.physicalCandidateDate??null,odehA:row?.evenings.find(x=>x.odeh?.nakedEyeCandidate)?.date??null,odehAB:row?.evenings.find(x=>x.odeh?.possibleNakedEyeCandidate)?.date??null,
    matches:row?.physicalCandidateDate===date,sunsetDeltaMinutes:delta(e?.sunset,date,start),moonsetDeltaMinutes:delta(e?.moonset,date,end),displayMoonsetDeltaMinutes:delta(e?.displayMoonset,date,end),
    evenings:row?.evenings.map(x=>({date:x.date,lagMinutes:x.lagMinutes,q:x.visibility?.q,category:x.visibility?.category,odeh:x.odeh}))??[]};
  });
  assert.ok(rows.length>=11&&rows.length<=14);
  assert.ok(rows.every(r=>r.selectedDate===null&&!r.publishable));
  assert.equal(new Set(physical.map(r=>r.physicalCandidateDate)).size,physical.length);
  if(annual.year===2031){
   assert.deepEqual(matches.filter(r=>!r.matches),[]);
   assert.equal(matches.find(r=>r.date==="2031-08-20").monthKind,"adhika");
   for(const r of matches){
    assert.ok(Number.isFinite(r.displayMoonsetDeltaMinutes),r.date+" geometric center setting");
    assert.ok(Math.abs(r.displayMoonsetDeltaMinutes)<=1.25,JSON.stringify(r));
    assert.ok(Math.abs(r.displayMoonsetDeltaMinutes)<Math.abs(r.moonsetDeltaMinutes),r.date+" improved display timing");
   }
  }
  console.log("LOCAL_CRESCENT_YEAR_AUDIT="+JSON.stringify({year:annual.year,cycleCount:rows.length,
   candidates:physical.map(r=>r.physicalCandidateDate).sort(),referenceCount:refs.length,matched:matches.filter(r=>r.matches).length,odehAMatched:matches.filter(r=>r.odehA===r.date).length,odehABMatched:matches.filter(r=>r.odehAB===r.date).length,comparisons:matches}));
 }
});

test("Odeh uses published independent topocentric classification boundaries",()=>{
 assert.equal(odehClass(13,0).category,"A");
 assert.equal(odehClass(10,0).category,"B");
 assert.equal(odehClass(7,0).category,"C");
 assert.equal(odehClass(6,0).category,"D");
 assert.equal(odehClass(NaN,0),null);
 assert.equal(odehClass(10,-1),null);
});


test("an adhika exit normalizes only with two full local days and an independently corroborated ingress",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650,timezone:"Asia/Kolkata"};
  for(const [year,month,day,monthName,expected] of [
    [2045,6,15,"ज्येष्ठ","2045-06-16"],
    [2048,4,13,"चैत्र","2048-04-14"],
    [2050,9,16,"भाद्रपद","2050-09-18"]
  ]){
    const start=new Date(Date.UTC(year,month-1,day)).toISOString().slice(0,10);
    const offset=(Date.parse(start)-Date.UTC(year,0,1))/86400000-3;
    const dailyPanchang=sampleFestivalPanchangDays(year,location,offset,9);
    const annual={year,location,dailyPanchang};
    const row=reviewAnnualChandraDarshan(annual,engine).find(r=>r.firstEvidenceDate===start);
    assert.equal(row.month,monthName);
    assert.equal(row.monthKind,"regular");
    assert.equal(row.physicalCandidateDate,expected);
    assert.equal(row.evenings.find(e=>e.date===expected).visibility.category,"A");
    assert.equal(row.publishable,false);
    for(const incomplete of [reviewAnnualChandraDarshan(annual,{...engine,SunPosition:()=>({elon:0})}),
      reviewAnnualChandraDarshan({...annual,dailyPanchang:dailyPanchang.filter(d=>d.date!==start)},engine)]){
      assert.ok(!incomplete.some(r=>r.firstEvidenceDate===start&&r.monthKind==="regular"));
    }
  }
});
