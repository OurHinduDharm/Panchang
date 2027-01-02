import {calculateDirectGangaDashahara} from "../scripts/calculate-direct-ganga-dashahara.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {generateYear,sampleFestivalPanchangDays} from "../scripts/generate-annual-dwadashi-review.mjs";
import {hydrateNavratriYogaEvidence,reviewAnnualNavratri} from "../scripts/annual-navratri-evidence.mjs";
import {assembleCalculatedFestivalYear, getHybridFestivalMonth} from "../scripts/assemble-hybrid-festival-year.mjs";
import {calculateDirectAnnualScope, combineDirectFestivalScopes, auditDirectCatalogueBindings} from "../scripts/calculate-direct-annual-scope.mjs";

import {reviewBhishmaAshtami} from "../scripts/calculate-direct-bhishma.mjs";
import {reviewGovardhanPuja} from "../scripts/calculate-direct-govardhan.mjs";
import {reviewAnantChaturdashi} from "../scripts/calculate-direct-anant.mjs";
import {calculateGaneshVisarjanCompanion} from "../scripts/calculate-direct-ganesh-visarjan.mjs";
import {reviewHaritalikaTeej,reviewGangaur} from "../scripts/calculate-direct-gauri-tritiya.mjs";
import {calculateGitaJayantiCompanion} from "../scripts/calculate-direct-named-vrata-batch.mjs";
import {auditDirectOccurrenceCoverage} from "../scripts/direct-occurrence-coverage.mjs";
import {buildFestivalRuleContexts,resolveFestivalObservanceFromAnnualPanchang} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {selectEarlyEveningKarkaCalendar,selectNamedAmavasyaCalendar} from "../scripts/calculate-direct-purnima-vinayaka-sankranti.mjs";
import {chaitraMahagauri,majorFestivalRules,selectPurnimantaMaghaStart,selectPurnimantaKartikaStart,selectJagannathRathYatra,selectRathaSaptamiDualArunodaya,seasonalFestivalRules} from "../scripts/permanent-seasonal-festival-rules.mjs";

const astronomy = createRequire(import.meta.url)("astronomy-engine");
const get = name => JSON.parse(readFileSync(new URL("../data/" + name, import.meta.url)));
const annual = year => get("ohd-annual-panchang-review-" + year + ".json");
const catalogue = get("festival-content-master.json");
const gitaDates=["12-20","12-09","11-27","12-16","12-05","12-24","12-12","12-02","12-21","12-11","11-29","12-18","12-07","12-26","12-14"];
function assertGitaCompanion(result,annual){
  const {year,calculation:data}=result;
  const childrens=data.automatic.records.filter(r=>r.contentKey==="गीता जयंती");
  assert.deepEqual(childrens.map(r=>r.date),[year+"-"+gitaDates[year-2026]]);
  const row=childrens[0];
  const parents=data.automatic.records.filter(r=>r.contentKey==="मोक्षदा एकादशी"&&r.ruleId==="ekadashi-smarta-udaya");
  assert.equal(parents.length,1);
  assert.equal(row.calculationEvidence,parents[0].occurrenceId);
  assert.equal(row.date,parents[0].date);
  assert.equal(row.calculationStatus,"selected");
  assert.equal(row.hinduTithi,"मार्गशीर्ष शुक्ल एकादशी");
  assert.equal(data.catalogue.templates.find(t=>t.key===row.contentKey).muhurtaRule,"");
  const {windows}=JSON.parse(parents[0].calculationEvidence);
  const start=Date.parse(windows[0].start),end=Date.parse(windows.at(-1).end);
  const dawns=annual.dailyPanchang.filter(d=>start<=Date.parse(d.sunrise)&&Date.parse(d.sunrise)<end);
  assert.equal(dawns.length,{2032:0,2034:0,2039:2}[year]??1);
  return row;
}

function assertVisarjanCompanion(data,anant){
  assert.equal(anant.length,1);
  const rows=data.automatic.records.filter(r=>r.contentKey==="श्रीगणेश विसर्जन");
  assert.deepEqual(rows.map(r=>[r.date,r.hinduTithi,r.calculationStatus,r.calculationEvidence]),
    [[anant[0].date,"भाद्रपद शुक्ल चतुर्दशी","selected",anant[0].occurrenceId]]);
  assert.notEqual(rows[0].occurrenceId,anant[0].occurrenceId);
  const template=data.catalogue.templates.find(t=>t.key===rows[0].contentKey);
  assert.equal(template.category,"पर्व");
  assert.equal(template.muhurtaRule,"");
  return rows[0];
}

test("Named Amavasya uses only the verified complete daylight or sole daytime without sunrise",()=>{
 const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},ms=Date.parse;
 for(const [date,masa,twoRises] of [
   ["2033-11-21","मार्गशीर्ष",true],["2034-11-10","कार्तिक",true],["2036-11-17","मार्गशीर्ष",false],
   ["2037-12-06","मार्गशीर्ष",false],["2040-08-07","श्रावण",true]
 ]){
   const year=Number(date.slice(0,4)),offset=(ms(date)-Date.UTC(year,0,1))/86400000-4;
   const raw=sampleFestivalPanchangDays(year,loc,offset,9);
   const decide=(r,mutate=c=>c)=>{
     const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(r));
     const byDate=new Map(days.map(d=>[d.date,d]));
     return reviewTithiWindowCycles(days,[["name",masa,29]],(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day")
       .map(c=>selectNamedAmavasyaCalendar(mutate(c),byDate));
   };
   const next=new Date(ms(date)+86400000).toISOString().slice(0,10),[c]=decide(raw);
   assert.deepEqual(c,{date,sunriseDates:twoRises?[date,next]:[],
     selectionBasis:twoRises?"named-amavasya-complete-first-day-calendar":"named-amavasya-sole-day-without-sunrise-calendar",calendarLabelOnly:true});
   assert.ok(decide(raw.filter(d=>d.date!==next)).every(r=>!r.date),date+" missing next partition");
   assert.ok(decide(raw,c=>({...c,month:"माघ"})).every(r=>!r.date),date+" kept out of Mauni rules");
   assert.ok(decide(raw,c=>({...c,monthKind:"adhika"})).every(r=>!r.date),date+" kept out of adhika");
 }
});

test("Phalguna Amavasya labels the one full local daylight without changing other lunar-month rules",()=>{
  const ms=Date.parse;
  for(const [date,loc] of [
    ["2048-02-13",{name:"New Delhi",latitude:28.6139,longitude:77.209,elevation:216}],
    ["2049-03-03",{name:"Varanasi",latitude:25.31668,longitude:83.01041,elevation:86}]
  ]){
    const year=Number(date.slice(0,4)),offset=(ms(date)-Date.UTC(year,0,1))/86400000-4;
    const raw=sampleFestivalPanchangDays(year,loc,offset,9);
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
    const byDate=new Map(days.map(d=>[d.date,d]));
    const [cycle]=reviewTithiWindowCycles(days,[["name","फाल्गुन",29]],
      (d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day");
    assert.deepEqual(selectNamedAmavasyaCalendar(cycle,byDate),{date,sunriseDates:[],
      selectionBasis:"named-amavasya-sole-day-without-sunrise-calendar",calendarLabelOnly:true});
    assert.equal(selectNamedAmavasyaCalendar({...cycle,month:"माघ"},byDate).date,null);
    assert.equal(selectNamedAmavasyaCalendar({...cycle,monthKind:"adhika"},byDate).date,null);
  }
});

test("Ratha Yatra keeps the only daylight of Ashadha Dwitiya when no sunrise has Dwitiya",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const rows=[
    ["2027-07-05","rath-yatra-regular-dwitiya-unique-sunrise"],
    ["2030-07-02","rath-yatra-repeated-dwitiya-first-complete-sunrise"],
    ["2036-06-25","rath-yatra-dwitiya-early-onset-no-udaya-calendar"],
    ["2037-07-14","rath-yatra-dwitiya-early-onset-no-udaya-calendar"]
  ];
  for(const [date,evidence] of rows){
    const year=Number(date.slice(0,4)),start=(Date.parse(date)-Date.UTC(year,0,1))/86400000-4;
    const data=sampleFestivalPanchangDays(year,loc,start,10);
    assert.deepEqual(selectJagannathRathYatra(data),{date,evidence});
    if(year>=2036){
      const next=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
      assert.deepEqual(selectJagannathRathYatra(data.filter(d=>d.date!==next)),{});
    }
  }
});

test("Bhadrapada Siddhivinayaka keeps a complete first Madhyahna over a partial second",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const dailyPanchang=sampleFestivalPanchangDays(2033,loc,225,45);
  const rule=majorFestivalRules.find(r=>r.ruleId==="ganesh-chaturthi-madhyahna");
  assert.equal(rule.ruleVersion,"2");
  const out=rule.calculate({year:2033,dailyPanchang});
  assert.deepEqual(out,{date:"2033-08-28",evidence:"dharmasindhu-ganesh-full-first-madhyahna-over-later-partial"});
  for(const omit of ["2033-08-28","2033-08-29"]){
    const incomplete=dailyPanchang.filter(d=>d.date!==omit);
    assert.equal(rule.calculate({year:2033,dailyPanchang:incomplete}).date,undefined);
  }
});

test("Final Ganesh Visarjan requires the unique verified regular Anant occurrence",()=>{
  const year=2031,date="2031-09-29",ruleId="anant-bhadrapada-chaturdashi-udaya",key="अनंत चतुर्दशी";
  const parent={date,selectedDate:date,contentKey:key,ruleId,ruleVersion:"1",
    occurrenceId:[year,ruleId,key].join(":"),hinduTithi:"भाद्रपद शुक्ल चतुर्दशी",
    calculationStatus:"selected",calculationEvidence:"dharmasindhu-regular-unique-six-ghatika-sunrise"};
  const run=(...records)=>calculateGaneshVisarjanCompanion({year,automatic:{records}},catalogue);
  assertVisarjanCompanion(run(parent),[parent]);
  for(const parents of [
    [],[parent,parent],[{...parent,date:"2031-02-30",selectedDate:"2031-02-30"}],
    [{...parent,selectedDate:"2031-09-28"}],[{...parent,hinduTithi:"अधिक भाद्रपद शुक्ल चतुर्दशी"}],
    [{...parent,contentKey:"गौरी गणेश चतुर्थी गणेश जयंती"}],
    [{...parent,occurrenceId:"2031:adhika:अनंत चतुर्दशी"}],
    [{...parent,calculationEvidence:"ordinary-sunrise"}],[{...parent,calculationStatus:"unresolved"}]
  ]){
    const data=run(...parents);
    assert.equal(data.inventory.records.length,1);
    const [row]=data.automatic.records;
    assert.equal(row.calculationStatus,"unresolved");
    assert.equal(row.date,undefined);
    assert.equal(row.selectedDate,undefined);
  }
});

test("Gita Jayanti cannot adopt an intercalary or unresolved Mokshada fast",()=>{
  const year=2039,date="2039-12-26",tithi="मार्गशीर्ष शुक्ल एकादशी";
  const evidence={index:10,month:"मार्गशीर्ष",monthKind:"regular",windows:[
    {date,start:"2039-12-26T01:25:00Z",end:"2039-12-26T02:14:00Z"}
  ]};
  const parent={occurrenceId:"ekadashi-smarta-udaya::10::2039-12-24",contentKey:"मोक्षदा एकादशी",
    ruleId:"ekadashi-smarta-udaya",ruleVersion:"2",date,selectedDate:date,hinduTithi:tithi,
    calculationStatus:"selected",calculationEvidence:JSON.stringify(evidence)};
  const run=(...records)=>calculateGitaJayantiCompanion({year,automatic:{records}},catalogue);
  assert.equal(run(parent).automatic.records[0].date,date);
  assert.equal(run().inventory.records.length,0);
  assert.equal(run({...parent,contentKey:"पद्मिनी एकादशी"}).inventory.records.length,0);
  assert.equal(run({...parent,contentKey:"गौण मोक्षदा एकादशी"}).inventory.records.length,0);
  for(const check of [
    {...parent,calculationStatus:"unresolved"},
    {...parent,calculationEvidence:JSON.stringify({...evidence,monthKind:"adhika"})},
    {...parent,date:"2039-12-25",selectedDate:"2039-12-25"}
  ]) {
    const actual=run(check).automatic.records[0];
    assert.equal(actual.calculationStatus,"unresolved");
    assert.equal(actual.date,undefined);
  }
});



test("Purnimanta Magha year-boundary marker requires the complete previous day's tithi evidence",()=>{
  const year=2029,dailyPanchang=annual(year).dailyPanchang;
  const [day]=annual(2028).dailyPanchang.slice(-1);
  assert.deepEqual(selectPurnimantaMaghaStart({year,dailyPanchang}),{});
  assert.equal(selectPurnimantaMaghaStart({year,dailyPanchang,maghaBoundaryPanchang:[day,...dailyPanchang]}).date,"2029-01-01");
  const incomplete={...day,tithiIntervals:day.tithiIntervals.slice(1)};
  assert.deepEqual(selectPurnimantaMaghaStart({year,dailyPanchang,maghaBoundaryPanchang:[incomplete,...dailyPanchang]}),{});
  const wrongMonth={...day,sunriseTithi:{...day.sunriseTithi,masa:"माघ"}};
  assert.deepEqual(selectPurnimantaMaghaStart({year,dailyPanchang,maghaBoundaryPanchang:[wrongMonth,...dailyPanchang]}),{});
});

function synthetic(scope, contentKey, occurrenceId, title = contentKey) {
  const year = 2031, date = "2031-02-03";
  const common = {contentKey, ruleId: scope + "-rule", ruleVersion: "1"};
  return {scope, inventory: {year, records: [{...common, occurrenceId, mode: "automatic"}]},
    automatic: {year, records: [{...common, occurrenceId, date, selectedDate: date,
      calculationEvidence: "verified evidence", calculationStatus: "selected"}]},
    ruleBindings: [{...common, source: "verified source"}], catalogue: {templates: [{key: contentKey, title, description: "विवरण"}]}};
}

// Migration proof only. Reuse the same generator and direct annual engine;
// old approved monthly files remain intact and are never used as fresh input.
// Compare current scoped decisions, not claim that all public cards are mapped.
test("2027–2030 direct decisions regenerate without legacy festival date files", {timeout:240000}, async()=>{
  const fresh=new Map(), timings=[];
  for(const year of [2026,2027,2028,2029,2030,2031]){
    const start=performance.now();
    const {annualReview}=await generateYear(year,{includeLegacyCatalogue:false});
    assert.equal(annualReview.sourceReview.legacyCatalogueIncluded,false);
    assert.deepEqual(annualReview.catalog,[]);
    assert.equal(annualReview.sourceReview.catalogMonthsMissing,null);
    // Pass only astronomical facts and provenance, not the generator's
    // review candidates, archived dates or historical catalogue.
    const {schemaVersion,dailyPanchang,location,library}=annualReview;
    fresh.set(year,{schemaVersion,year,dailyPanchang,location,library});
    timings.push({year,generateMs:Math.round(performance.now()-start)});
  }
  const project=result=>{
    assert.ok(result.calculation,JSON.stringify(result.issues));
    assert.equal(result.publishable,false);
    assert.equal(result.completeYear,false);
    assert.ok(result.coverage,JSON.stringify(result.issues.filter(i=>i.side)));
    assert.deepEqual(result.coverage.issues,[]);
    return result.calculation.automatic.records.map(r=>
      [r.contentKey,r.ruleId,r.ruleVersion,r.calculationStatus,r.date??null,r.hinduTithi??null])
      .sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  };
  for(const year of [2027,2028,2029,2030]){
    const start=performance.now();
    const result=calculateDirectAnnualScope({annual:fresh.get(year),previous:fresh.get(year-1),next:fresh.get(year+1),catalogue,astronomy});
    const regenerated=project(result);
    const calculateMs=Math.round(performance.now()-start);
    const historical=project(calculateDirectAnnualScope({annual:annual(year),previous:annual(year-1),next:annual(year+1),catalogue,astronomy}));
    console.log("LEGACY_FREE_DIRECT_PROOF="+JSON.stringify({year,calculateMs,
      generateMs:timings.find(t=>t.year===year).generateMs,
      scopedOccurrences:regenerated.length,selected:regenerated.filter(r=>r[3]==="selected").length,
      held:regenerated.filter(r=>r[3]!=="selected").length,
      archivedOnly:historical.filter(r=>!regenerated.some(s=>JSON.stringify(s)===JSON.stringify(r))),
      regeneratedOnly:regenerated.filter(r=>!historical.some(s=>JSON.stringify(s)===JSON.stringify(r))),
      completeYear:false,publishable:false}));
    assert.deepEqual(regenerated,historical,"Fresh vs archived astronomy must preserve current scoped decisions; investigate differences before migration");
    // Compare actual approved public cards only AFTER fresh calculation.
    // Exact title/date multiset, not a guessed alias or date override.
    // Differences and unbound cards are diagnostic, not errors by themselves.
    const old=Array.from({length:12},(_,i)=>get("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json"))
      .flatMap(m=>m.events);
    const calc=result.calculation;
    const selected=calc.automatic.records.filter(r=>r.calculationStatus==="selected");
    const ids=new Set(selected.map(r=>r.occurrenceId));
    const view=assembleCalculatedFestivalYear({...calc,inventory:{year,records:calc.inventory.records.filter(r=>ids.has(r.occurrenceId))},
      automatic:{year,records:selected},exceptions:{year,schemaVersion:1,records:[]}});
    assert.ok(view.annual,JSON.stringify(view.report.issues));
    const byTitle=rows=>{
      const map=new Map();
      for(const r of rows){const title=r.title.normalize("NFC").trim();if(!map.has(title))map.set(title,[]);map.get(title).push(r.date);}
      return map;
    };
    const a=byTitle(old),b=byTitle(view.annual.events);
    let matched=0;const differing=[],oldOnly=[],calculatedOnly=[];
    for(const title of new Set([...a.keys(),...b.keys()])){
      const x=[...(a.get(title)??[])].sort(),y=[...(b.get(title)??[])].sort();
      if(!a.has(title)){calculatedOnly.push({title,dates:y});continue;}
      if(!b.has(title)){oldOnly.push({title,dates:x});continue;}
      for(const date of x){const at=y.indexOf(date);if(at>=0){matched++;y.splice(at,1);}}
      const unmatchedOld=[...(a.get(title)??[])].sort();
      for(const date of b.get(title)??[]){const at=unmatchedOld.indexOf(date);if(at>=0)unmatchedOld.splice(at,1);}
      if(unmatchedOld.length||y.length)differing.push({title,oldDates:unmatchedOld,calculatedDates:y});
    }
    const count=rows=>rows.reduce((n,r)=>n+r.dates.length,0);
    assert.equal(matched+count(oldOnly)+differing.reduce((n,r)=>n+r.oldDates.length,0),old.length);
    assert.equal(matched+count(calculatedOnly)+differing.reduce((n,r)=>n+r.calculatedDates.length,0),view.annual.events.length);
    console.log("HISTORICAL_CARD_CROSSCHECK="+JSON.stringify({year,oldCards:old.length,calculatedCards:view.annual.events.length,matched,
      differing,oldOnly,calculatedOnly,method:"exact-title/date multiset; unmatched titles may be aliases or composite cards; no automatic approval"}));
  }
});

test("reject duplicate content ownership, duplicate IDs and cross-scope date/title collisions", () => {
  const a = synthetic("first", "a", "1", "एक पर्व");
  const run = b => combineDirectFestivalScopes(2031, [a, b]);
  let result = run(synthetic("second", "a", "2"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "conflicting-content-ownership"));
  result = run(synthetic("second", "b", "1"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "duplicate-occurrence-id"));
  result = run(synthetic("second", "b", "2", "एक पर्व"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "duplicate-date-title"));
  result = run(synthetic("second", "b", "2", "दूसरा पर्व"));
  assert.deepEqual(result.issues, []);
  assert.equal(result.calculation.inventory.records.length, 2);
  assert.equal(getHybridFestivalMonth(result, 2031, 2), null);
});

test("held direct decisions must retain the exact slot and rule identity", () => {
  const batch = () => {
    const s = synthetic("first", "a", "1");
    const {date, selectedDate, calculationEvidence, ...row} = s.automatic.records[0];
    s.automatic.records = [{...row, calculationStatus: "unresolved"}];
    return s;
  };
  const run = s => combineDirectFestivalScopes(2031, [s]);
  const valid = run(batch());
  assert.ok(valid.calculation);
  assert.equal(valid.scopes[0].held, 1);
  assert.ok(valid.issues.some(r => r.reason === "calculation-unresolved"));
  for (const [key, value] of [["contentKey", "wrong-card"], ["ruleId", "wrong-rule"], ["ruleVersion", "2"]]) {
    const s = batch();
    s.automatic.records[0][key] = value;
    const result = run(s);
    assert.equal(result.calculation, null);
    assert.ok(result.issues.some(r => r.reason === "calculation-occurrence-identity-mismatch"));
  }
  const wrongSlot = batch();
  wrongSlot.inventory.records[0].ruleVersion = "2";
  wrongSlot.automatic.records[0].ruleVersion = "2";
  const result = run(wrongSlot);
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(r => r.reason === "occurrence-rule-binding-mismatch"));
});

test("solar ingresses cross the sidereal boundary, including older exports with a clipped noon", async () => {
  const {getPanchangam, Observer} = await import("@ishubhamx/panchangam-js");
  const {reviewAnnualSankranti} = await import("../scripts/annual-catalogue-evidence.mjs");
  const {findAnnualSolarIngress} = await import("../scripts/annual-solar-ingress.mjs");
  const observer = new Observer(29.5828, 80.2182, 1650);
  const input = annual(2031).dailyPanchang;
  const signs = reviewAnnualSankranti(input, {fromEphemeris: true});
  assert.equal(signs.length, 12);
  const signAt = ms => getPanchangam(new Date(ms), observer, {timezoneOffset:330}).planetaryPositions.sun.rashi;
  for (const row of signs) {
    assert.equal(row.candidates.length, 1);
    const time = Date.parse(row.candidates[0].moment);
    assert.equal(signAt(time - 10000), (row.index + 11) % 12);
    assert.equal(signAt(time + 10000), row.index);
  }
  const oldTime = input.find(d => d.date === "2031-03-15").sankrantiTimes[0];
  assert.equal(signAt(Date.parse(oldTime) - 10000), 11);
  assert.ok(Date.parse(oldTime) - Date.parse(signs[11].candidates[0].moment) > 3600000);
  const {before, after} = signs[11].transitions[0];
  const prev = input.find(d => d.date === before), next = input.find(d => d.date === after);
  assert.equal(findAnnualSolarIngress({...prev, sunrise: next.sunrise}, next), null);
});

test("a single Purnima cycle can assign its fast and general day to different civil years", async () => {
  const {calculateDirectLunarSolarOccurrences} = await import("../scripts/calculate-direct-purnima-vinayaka-sankranti.mjs");
  // Move the complete 6/7 May split to 31 December / 1 January, preserving
  // every sunrise and tithi interval relative to the civil day.
  const delta = Date.parse("2031-12-31") - Date.parse("2031-05-06");
  const shifted = annual(2031).dailyPanchang.filter(d => d.date >= "2031-05-03" && d.date <= "2031-05-10");
  const raw = JSON.parse(JSON.stringify(shifted), (_, v) => {
    if (typeof v !== "string" || !Number.isFinite(Date.parse(v)) || !/^2031-05-\d\d(?:T|$)/.test(v)) return v;
    const iso = new Date(Date.parse(v) + delta).toISOString();
    return v.length === 10 ? iso.slice(0, 10) : iso;
  });
  const run = year => calculateDirectLunarSolarOccurrences({annual: {year, dailyPanchang: raw}, raw, catalogue});
  const left = run(2031), right = run(2032);
  const rites = b => b.automatic.records.filter(r => r.ruleId.startsWith("purnima-")).map(r => [r.contentKey, r.date]);
  assert.deepEqual(rites(left), [["वैशाख पूर्णिमा व्रत", "2031-12-31"]]);
  assert.deepEqual(rites(right), [["वैशाख पूर्णिमा बुद्ध पूर्णिमा", "2032-01-01"]]);
  assert.equal(left.adjacentOccurrences[0].cycleId, right.adjacentOccurrences[0].cycleId);
});


test("catalogue reconciliation never promotes historic rules, composite titles or puja windows",()=>{
 const catalogue={templates:[{key:"a",title:"पर्व एक"},{key:"combined",title:"पर्व एक / पर्व दो"},{key:"historic",title:"पर्व तीन"},{key:"time-only",title:"पर्व चार",muhurtaRule:"puja-rule"},{key:"unknown",title:"पर्व पाँच"},{key:"excluded",title:"ISKCON पर्व"}]};
 const calc={ruleBindings:[{contentKey:"a",ruleId:"settled"}],catalogue:{templates:[catalogue.templates[0]]}};
 const historic=[{mappings:[{title:"पर्व तीन",ruleId:"old",date:"2030-01-01"}]}];
 const audit=auditDirectCatalogueBindings(catalogue,calc,historic);
 assert.deepEqual(audit.entries.map(r=>r.status),["direct-binding","bound-component-review","existing-date-rule-review","muhurta-only-review","unclassified-date-rule","outside-public-scope"]);
 assert.deepEqual(audit.entries[1].overlappingBoundKeys,["a"]);
 assert.deepEqual(audit.entries[2].historicalRuleIds,["old"]);
 assert.ok(audit.entries.every(r=>!Object.hasOwn(r,"date")));
 assert.equal(audit.publishable,false);
 assert.throws(()=>auditDirectCatalogueBindings({templates:[catalogue.templates[0],catalogue.templates[0]]},calc,historic),/duplicate/);
});


test("Pithoragarh owner reference transitions agree within two minutes without copying dates",()=>{
  const refs=[
    [2029,"नवमी",8,"2029-04-22T12:54:00+05:30","2029-04-23T11:29:00+05:30"],
    [2030,"नवमी",8,"2030-04-11T21:00:00+05:30","2030-04-12T21:33:00+05:30"],
    [2031,"नवमी",8,"2031-03-31T19:16:00+05:30","2031-04-01T21:34:00+05:30"],
    [2030,"द्वादशी",11,"2030-09-08T08:20:00+05:30","2030-09-09T06:32:00+05:30"],
    [2031,"द्वादशी",11,"2031-09-27T10:19:00+05:30","2031-09-28T07:36:00+05:30"],
    [2030,"Shravana",21,"2030-09-08T19:58:00+05:30","2030-09-09T19:00:00+05:30"],
    [2031,"Shravana",21,"2031-09-26T15:06:00+05:30","2031-09-27T13:12:00+05:30"]
  ];
  for(const [year,name,index,start,end] of refs){
    const rows=annual(year).dailyPanchang.flatMap(d=>name==="Shravana"?d.nakshatraIntervals:d.tithiIntervals);
    const target=rows.filter(r=>(name==="Shravana"?r.index===index:r.tithi===name&&r.paksha==="शुक्ल पक्ष")&&Date.parse(r.endTime)>Date.parse(start)-120000&&Date.parse(r.startTime)<Date.parse(end)+120000);
    assert.ok(target.length,name);
    // Pinned scanner's next interval starts 60 seconds after the actual
    // recorded previous transition. Use previous end, not a copied reference.
    const first=target[0],last=target.at(-1);
    const prev=rows.find(r=>Date.parse(first.startTime)-Date.parse(r.endTime)===60000);
    assert.ok(prev,name);
    assert.ok(Math.abs(Date.parse(prev.endTime)-Date.parse(start))<=120000,year+" "+name+" onset");
    assert.ok(Math.abs(Date.parse(last.endTime)-Date.parse(end))<=120000,year+" "+name+" end");
  }
});


test("legacy Navratra yoga recovery preserves archived geometry and refuses mismatched provenance",()=>{
  const old=annual(2030),provenance={library:old.library,location:old.location};
  const dates=["2030-02-03","2030-04-03","2030-07-01","2030-09-28"];
  const sample=old.dailyPanchang.filter(d=>dates.includes(d.date));
  assert.equal(sample.length,4);
  const before=JSON.stringify(sample);
  const rows=hydrateNavratriYogaEvidence(sample,provenance);
  assert.equal(JSON.stringify(sample),before,"archive must be immutable");
  for(let i=0;i<rows.length;i++){
    const {yogaIntervals,navratriYogaProvenance,...rest}=rows[i];
    assert.equal(navratriYogaProvenance,"recomputed-pinned-engine-same-observer");
    assert.ok(yogaIntervals.length>0);
    const {yogaIntervals:ignored,...original}=sample[i];
    assert.deepEqual(rest,original);
  }
  assert.equal(hydrateNavratriYogaEvidence(sample,{}),sample);
  const changed=hydrateNavratriYogaEvidence(sample,{...provenance,location:{...old.location,longitude:77.209}});
  assert.deepEqual(changed,sample);
  const partial={...sample[0],yogaIntervals:[{index:0,startTime:"invalid",endTime:"invalid"}]};
  assert.equal(hydrateNavratriYogaEvidence([partial],provenance)[0],partial);
});

test("Gupt starts require the applicable ritual window on the chosen day",()=>{
  const old=annual(2031);
  const review=(days,month)=>reviewAnnualNavratri(days).find(r=>r.month===month && r.index===0);
  const sample=(from,to)=>hydrateNavratriYogaEvidence(old.dailyPanchang.filter(d=>d.date>=from && d.date<=to),old);
  const magha=sample("2031-01-21","2031-01-26");
  const row=review(magha,"माघ");
  assert.equal(row.sunriseCount,0);
  assert.equal(row.guptStartException.date,"2031-01-23");
  const date=row.guptStartException.date;
  const noYoga=magha.map(d=>d.date===date?{...d,yogaIntervals:[]}:d);
  assert.equal(review(noYoga,"माघ").guptStartException,null);
  // End Pratipada during Abhijit. Partial overlap cannot select.
  const late=structuredClone(magha);
  const [,pratipada,dwitiya]=late.find(d=>d.date===date).tithiIntervals;
  pratipada.endTime="2031-01-23T06:45:00.000Z";
  dwitiya.startTime="2031-01-23T06:46:00.000Z";
  assert.equal(review(late,"माघ").guptStartException,null);

  const ashadha=sample("2031-06-17","2031-06-24");
  assert.deepEqual(review(ashadha,"आषाढ़").sunriseDates,["2031-06-20","2031-06-21"]);
  const missingFirst=ashadha.map(d=>d.date==="2031-06-20"?{...d,nakshatraIntervals:[]}:d);
  const held=review(missingFirst,"आषाढ़");
  assert.ok(held.ghataReview.find(d=>d.date==="2031-06-21").window);
  assert.equal(held.guptStartException,undefined);
});


test("ordinary Devi worship exceptions require complete regular tithi geometry",()=>{
  const old=annual(2030);
  const check=(days,month,index)=>reviewAnnualNavratri(days).find(r=>r.month===month&&r.index===index);
  const spring=old.dailyPanchang.filter(d=>d.date>="2030-04-02"&&d.date<="2030-04-08");
  assert.equal(check(spring,"चैत्र",1).deviWorshipException?.date,"2030-04-04");
  const broken=spring.filter(d=>d.date!=="2030-04-04");
  assert.ok(!check(broken,"चैत्र",1)?.deviWorshipException);
  const autumn=old.dailyPanchang.filter(d=>d.date>="2030-09-28"&&d.date<="2030-10-03");
  assert.equal(check(autumn,"आश्विन",3).deviWorshipException?.date,"2030-09-30");
  const incomplete=structuredClone(autumn);
  incomplete.find(d=>d.date==="2030-09-30").tithiIntervals=[];
  assert.ok(!check(incomplete,"आश्विन",3)?.deviWorshipException);
});


// Owner's Pithoragarh Drik app references, issue #546 comment 7462699727.
// Only the no-Aparahna cases need new future-year scans here. Reference
// dates are assertions, never fed to the annual calculation.
test("Varaha: two days without Aparahna overlap select paraviddha Tritiya in verified geometry", {timeout:120000}, async()=>{
  const {seasonalFestivalRules}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const rule=seasonalFestivalRules.find(r=>r.ruleId==="varaha-jayanti-aparahna");
  assert.equal(rule.ruleVersion,"2");
  for(const [year,expected] of [[2036,"2036-08-24"],[2037,"2037-09-12"]]){
    const {annualReview}=await generateYear(year,{includeLegacyCatalogue:false});
    const result=rule.calculate({year,dailyPanchang:annualReview.dailyPanchang});
    assert.equal(result.date,expected);
    assert.equal(result.evidence,"varaha-no-aparahna-paraviddha-sakalya-review");
    // Incomplete cycle must never be treated as absence of the ritual window.
    const preceding=new Date(Date.parse(expected)-86400000).toISOString().slice(0,10);
    const incomplete=annualReview.dailyPanchang.filter(d=>d.date!==preceding);
    const held=rule.calculate({year,dailyPanchang:incomplete});
    assert.equal(held.date,undefined);
  }
});




test("Smarta ubhayadhikya uses later day for local Drik references and holds seconds-level disagreement",()=>{
  const refs=[
    [2026,"पद्मिनी एकादशी","2026-05-27"],
    [2027,"विजया एकादशी","2027-03-04"],
    [2029,"पापांकुशा एकादशी","2029-10-18"]
  ];
  for(const [year,key,date] of refs){
    const result=calculateDirectAnnualScope({annual:annual(year),previous:year===2026?undefined:annual(year-1),next:annual(year+1),catalogue,astronomy});
    assert.ok(result.calculation,JSON.stringify(result.issues));
    const rows=result.calculation.automatic.records.filter(r=>r.contentKey===key);
    assert.equal(rows.length,1,key);
    assert.equal(rows[0].date,date,key);
    assert.equal(rows[0].ruleVersion,"2");
    assert.equal(JSON.parse(rows[0].calculationEvidence).reason,"dharmasindhu-smarta-ubhayadhikya-later");
  }
  const result=calculateDirectAnnualScope({annual:annual(2028),previous:annual(2027),next:annual(2029),catalogue,astronomy});
  assert.ok(result.calculation,JSON.stringify(result.issues));
  const row=result.calculation.automatic.records.find(r=>r.ruleId==="ekadashi-smarta-udaya"&&/::2028-10-2[78]$/.test(r.occurrenceId));
  assert.ok(row);
  assert.equal(row.calculationStatus,"unresolved");
  assert.equal(row.date,undefined);
  assert.ok(result.issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="ubhayadhikya-sunrise-boundary-refinement-required"));
});


test("Chhath ordinary sunrise rule holds incomplete Kartika evidence",async()=>{
  const {majorFestivalRules}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const rule=majorFestivalRules.find(r=>r.ruleId==="chhath-kartika-unique-udaya");
  const rows=annual(2030).dailyPanchang;
  assert.equal(rule.calculate({dailyPanchang:rows}).date,"2030-11-01");
  const broken=rows.map(d=>d.date==="2030-10-31"?{...d,tithiIntervals:[]}:d);
  assert.equal(rule.calculate({dailyPanchang:broken}).date,undefined);
});


test("Samaveda direct annual binding requires local eclipse evidence and matches independent ordinary Hasta witness", {timeout:120000},async()=>{
  const {collectLocalEclipseEvidence,attachLocalEclipseEvidence}=await import("../scripts/annual-local-eclipse-evidence.mjs");
  const year=2031;
  const raw=annual(year);
  const checked={...raw,dailyPanchang:attachLocalEclipseEvidence(raw.dailyPanchang,await collectLocalEclipseEvidence(year,raw.location),year)};
  const input={annual:checked,previous:annual(2030),next:(await generateYear(2032)).annualReview,catalogue,astronomy};
  const result=calculateDirectAnnualScope(input);
  assert.ok(result.calculation,JSON.stringify(result.issues));
  assert.deepEqual(result.coverage.issues,[]);
  const data=result.calculation,rows=data.automatic.records.filter(r=>r.contentKey==="सामवेदियों का उपाकर्म");
  assert.equal(rows.length,1);
  assert.equal(rows[0].date,"2031-09-18");
  assert.equal(rows[0].calculationStatus,"selected");
  assert.equal(result.publishable,false);
  const forged={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===rows[0]?{...r,date:"2031-09-17",selectedDate:"2031-09-17"}:r)}};
  assert.ok(auditDirectOccurrenceCoverage(input,forged,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===rows[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
  const missing={...checked,dailyPanchang:checked.dailyPanchang.map(d=>d.date===rows[0].date?{...d,grahanaVisibilityChecked:false}:d)};
  const held=calculateDirectAnnualScope({...input,annual:missing});
  assert.ok(held.calculation,JSON.stringify(held.issues));
  assert.equal(held.calculation.automatic.records.find(r=>r.contentKey===rows[0].contentKey).calculationStatus,"unresolved");
});


test("Independent Annapurna and Gayatri Purnima bindings use local astronomical evidence across eight Indian cities", {timeout:120000}, async()=>{
  const {sampleFestivalPanchangDays}=await import("../scripts/generate-annual-dwadashi-review.mjs");
  const {majorFestivalRules}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
  const {completeDay}=await import("../festival-tithi-partitions.mjs");
  // Representative city centers; zero elevation is a controlled test
  // observer, not a production DEM value. Pithoragarh uses its canonical observer.
  const cities=[
    ["Pithoragarh",29.5828,80.2182,1650],["Delhi",28.6139,77.209,0],
    ["Mumbai",19.076,72.8777,0],["Varanasi",25.3176,82.9739,0],
    ["Kolkata",22.5726,88.3639,0],["Chennai",13.0827,80.2707,0],
    ["Guwahati",26.1445,91.7362,0],["Ahmedabad",23.0225,72.5714,0]
  ];
  // Reference dates locate the physical cycle for this bounded test only.
  // Only the Pithoragarh assertions use the supplied reference dates.
  const slots=[
    ["श्री गायत्री जयन्ती","2030-08-13"],
    ["श्री अन्नपूर्णा जयंती","2030-12-09"]
  ];
  const ms=Date.parse, dayMs=86400000, reports=[];
  for(const [name,latitude,longitude,elevation] of cities){
    for(const [key,reference] of slots){
      const offset=(ms(reference)-Date.UTC(2030,0,1))/dayMs-4;
      const raw=sampleFestivalPanchangDays(2030,{name,latitude,longitude,elevation},offset,9);
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
      const parts=days.flatMap(d=>d.tithis.filter(t=>t.index===14).map(t=>({d,a:ms(t.startTime),b:ms(t.endTime)})));
      assert.ok(parts.length>=1&&parts.length<=3,name+" "+key+" full moon partitions");
      const first=days.indexOf(parts[0].d),last=days.indexOf(parts.at(-1).d);
      assert.ok(first>0&&last+1<days.length);
      for(let i=first-1;i<=last;i++)assert.ok(completeDay(days[i],days[i+1]),name+" "+key+" complete local day");
      for(let i=1;i<parts.length;i++)assert.equal(parts[i-1].b,parts[i].a,"contiguous lunar interval");
      const lo=parts[0].a,hi=parts.at(-1).b;
      const rises=days.filter(d=>lo<=ms(d.sunrise)&&ms(d.sunrise)<hi);
      let expected;
      if(rises.length===1)expected=rises[0].date;
      else if(rises.length===2&&parts.length===3){
        const [a,m,z]=parts,[r1,r2]=rises.map(d=>ms(d.sunrise));
        if(ms(a.d.sunrise)<lo&&lo<r1-60000&&r1<ms(m.d.sunset)&&ms(m.d.sunset)<r2&&
          r2+60000<hi&&hi<ms(z.d.sunset)&&a.b===r1&&m.a===r1&&m.b===r2&&z.a===r2)
          expected=m.d.date;
      }else if(rises.length===0&&parts.length===1){
        const d=parts[0].d,a=ms(d.sunrise),b=ms(d.sunset),n=ms(d.nextSunrise);
        if(a<b&&b<n&&a+60000<lo&&lo+60000<a+(b-a)*2/5&&a+(b-a)*3/5+60000<hi&&hi+60000<n)
          expected=d.date;
      }
      const rule=majorFestivalRules.find(r=>r.contentKey===key&&r.ruleId==="ordinary-annual-devi-purnima");
      assert.ok(rule,key);
      const actual=rule.calculate({dailyPanchang:raw}).date;
      assert.equal(actual,expected,name+" "+key+" local physical interval");
      if(name==="Pithoragarh")assert.equal(actual,reference,key);
      reports.push({name,key,actual:actual??null,sunrise:days.find(d=>d.date===reference).sunrise});
    }
  }
  assert.equal(reports.length,16);
  for(const [key] of slots){
    assert.equal(new Set(reports.filter(r=>r.key===key).map(r=>r.sunrise)).size,8,"independent local sunrise per observer");
  }
  console.log("DEVI_PURNIMA_MULTICITY="+JSON.stringify(reports));
});

test("Anant uses six-ghatika dawn in regular Bhadrapada, not Adhika or a short unsupported dawn",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const monthPair=sampleFestivalPanchangDays(2031,loc,233,46);
  const basis="dharmasindhu-regular-unique-six-ghatika-sunrise";
  assert.deepEqual(reviewAnantChaturdashi(monthPair),{date:"2031-09-29",basis});
  assert.equal(reviewAnantChaturdashi(monthPair.filter(d=>d.date<"2031-09-07")),null);
  assert.equal(reviewAnantChaturdashi(monthPair.filter(d=>d.date!=="2031-09-28")),null);
  const y34=sampleFestivalPanchangDays(2034,loc,259,20);
  assert.deepEqual(reviewAnantChaturdashi(y34),{date:"2034-09-27",basis});
  const withTail=minutes=>y34.map(d=>{
    if(d.date!=="2034-09-27")return d;
    const [first,next,...later]=d.tithiIntervals;
    const end=Date.parse(d.sunrise)+minutes*60000,endTime=new Date(end).toISOString();
    return {...d,sunriseTithi:{...d.sunriseTithi,tithiEndTime:endTime},
      tithiIntervals:[{...first,endTime},{...next,startTime:new Date(end+60000).toISOString()},...later]};
  });
  assert.equal(reviewAnantChaturdashi(withTail(135)),null,"do not force the short-fallback case");
  assert.deepEqual(reviewAnantChaturdashi(withTail(160)),{date:"2034-09-27",basis});
});

test("Govardhan follows the short or skipped Kartika Pratipada, not ordinary sunrise only",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const y32=sampleFestivalPanchangDays(2032,loc,297,20);
  const unique="unique-evening-between-adjacent-sunrises",short="short-later-pratipada-earlier-complete-evening";
  const later="later-sunrise-clearly-covers-nine-muhurtas";
  assert.deepEqual(reviewGovardhanPuja(y32),{date:"2032-11-03",basis:short});
  assert.equal(reviewGovardhanPuja(y32.filter(d=>d.date!=="2032-11-04")),null);
  assert.equal(reviewGovardhanPuja(y32.filter(d=>d.date!=="2032-11-02")),null);
  const withTail=minutes=>y32.map(d=>{
    if(d.date!=="2032-11-04")return d;
    const [one,two]=d.tithiIntervals,end=Date.parse(d.sunrise)+minutes*60000;
    const tithiEndTime=new Date(end).toISOString();
    return {...d,sunriseTithi:{...d.sunriseTithi,tithiEndTime},
      tithiIntervals:[{...one,endTime:tithiEndTime},{...two,startTime:new Date(end+60000).toISOString()}]};
  });
  assert.equal(reviewGovardhanPuja(withTail(416)),null,"fixed and proportional ninth muhurta disagree");
  assert.deepEqual(reviewGovardhanPuja(withTail(460)),{date:"2032-11-04",basis:later});

  assert.deepEqual(reviewGovardhanPuja(sampleFestivalPanchangDays(2038,loc,292,20)),{date:"2038-10-28",basis:unique});
  assert.deepEqual(reviewGovardhanPuja(sampleFestivalPanchangDays(2037,loc,300,20)),{date:"2037-11-08",basis:later});
  assert.deepEqual(reviewGovardhanPuja(sampleFestivalPanchangDays(2035,loc,294,20)),{date:"2035-10-31",basis:short});
  const adhika=y32.map(day=>({...day,masa:"अधिक कार्तिक",sunriseMasa:"अधिक कार्तिक"}));
  assert.equal(reviewGovardhanPuja(adhika),null);
});

test("Bhishma's Shraddha and Tarpana use independent local windows, not the same festival label",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const y37=sampleFestivalPanchangDays(2037,loc,17,14);
  assert.deepEqual(reviewBhishmaAshtami(y37),{kind:"split",shraddha:"2037-01-24",tarpana:"2037-01-25"});
  assert.deepEqual(reviewBhishmaAshtami(y37.filter(d=>d.date!=="2037-01-25")),{kind:"held"});
  assert.deepEqual(reviewBhishmaAshtami(y37.map(d=>d.date==="2037-01-25"?{...d,sunRashiIndex:10}:d)),
    {kind:"held"},"do not apply the Makara split as a Kumbha ruling");
  const noDawn=sampleFestivalPanchangDays(2035,loc,36,17);
  assert.deepEqual(reviewBhishmaAshtami(noDawn),{kind:"split",shraddha:"2035-02-15"});
  assert.deepEqual(reviewBhishmaAshtami(noDawn,{location:loc}),{kind:"split",shraddha:"2035-02-15",tarpana:"2035-02-15",
    tarpanaBasis:"local-tradition-ashtami-between-sunrises-madhyahna"});
  assert.deepEqual(reviewBhishmaAshtami(noDawn,{location:{latitude:28.61,longitude:77.21}}),{kind:"split",shraddha:"2035-02-15"});
  const ordinary=sampleFestivalPanchangDays(2031,loc,19,16);
  assert.deepEqual(reviewBhishmaAshtami(ordinary),{kind:"common",date:"2031-01-30"});
  for(const [year,day] of [[2032,18],[2040,20]]){
    const kumbha=sampleFestivalPanchangDays(year,loc,43,17);
    const sh=year+"-02-"+day;
    assert.deepEqual(reviewBhishmaAshtami(kumbha),{kind:"split",shraddha:sh,tarpana:sh,
      tarpanaBasis:year===2032?"kumbha-already-present-no-prior-daylight-ashtami":
        "kumbha-already-present-after-first-madhyahna"});
    if(year===2040){
      // London precedent: first-day Madhyahna is touched; this branch must not choose the later day.
      const prior=year+"-02-19";
      const earlier=kumbha.map(d=>d.date!==prior?d:{...d,tithiIntervals:d.tithiIntervals.map(t=>{
        const key=t.tithi==="सप्तमी"?"endTime":t.tithi==="अष्टमी"?"startTime":null;
        return key?{...t,[key]:new Date(Date.parse(t[key])-10800000).toISOString()}:t;
      })});
      assert.deepEqual(reviewBhishmaAshtami(earlier),{kind:"held"});
    }
    const ingress=kumbha.map(d=>d.date===year+"-02-"+(day-1)?{...d,sunRashiIndex:9}:d);
    assert.deepEqual(reviewBhishmaAshtami(ingress),{kind:"held"},"no assumption about Makara-to-Kumbha transitions");
  }
  // The dual-partial 2028 geometry needs a native precedence rule.
  assert.deepEqual(reviewBhishmaAshtami(annual(2028).dailyPanchang),{kind:"held"});
});

test("Chaitra full first Pratipada wins over the second sunrise with a short morning tail",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2037,location,70,17);
  const first="2037-03-17",second="2037-03-18";
  const review=raw=>reviewAnnualNavratri(raw).find(r=>r.month==="चैत्र"&&r.index===0&&r.monthKind==="regular");
  const candidate=review(days),pick=candidate.chaitraStartException;
  assert.deepEqual(candidate.sunriseDates,[first,second]);
  assert.deepEqual(pick,{date:first,evidence:"chaitra-repeated-pratipada-first-complete-sunrise-ghata"});
  const edit=change=>days.map(day=>day.date===first?change(day):day);
  assert.equal(review(edit(d=>({...d,yogaIntervals:[]}))).chaitraStartException,null);
  assert.equal(review(edit(d=>({...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>({...n,index:13}))}))).chaitraStartException,null);
  assert.ok(!review(days.filter(d=>d.date!==second))?.chaitraStartException);
  const skipped=review(sampleFestivalPanchangDays(2026,location,70,20));
  assert.equal(skipped.sunriseCount,0);
  assert.equal(skipped.chaitraStartException,undefined);
});

test("Pithoragarh 2027 Sharad start uses real skipped Pratipada before midday", {timeout:60000}, async()=>{
  const {annualReview}=await generateYear(2027,{includeLegacyCatalogue:false});
  const approved="2027-09-30";
  const review=days=>reviewAnnualNavratri(days).find(r=>r.month==="आश्विन"&&r.index===0&&r.monthKind==="regular");
  const candidate=review(annualReview.dailyPanchang);
  assert.equal(candidate.sunriseCount,0);
  assert.deepEqual(candidate.sharadStartException,{date:approved,evidence:"sharad-skipped-pratipada-clear-morning"});
  const scratched=(date,change)=>annualReview.dailyPanchang.map(d=>d.date===date?change(d):d);
  assert.equal(review(scratched(approved,d=>({...d,yogaIntervals:[]}))).sharadStartException,null);
  assert.equal(review(scratched(approved,d=>({...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>({...n,index:13}))}))).sharadStartException,null);
  assert.ok(!review(annualReview.dailyPanchang.filter(d=>d.date!=="2027-10-01"))?.sharadStartException);
  const scope=calculateDirectAnnualScope({annual:annualReview,previous:annual(2026),next:annual(2028),catalogue,astronomy});
  const direct=scope.calculation.automatic.records.filter(r=>r.ruleId==="navratri-unique-udaya"&&r.hinduTithi==="आश्विन शुक्ल प्रतिपदा");
  assert.equal(direct.length,1);
  assert.equal(direct[0].date,approved);
  assert.equal(direct[0].ruleVersion,"2");
  assert.deepEqual(scope.coverage.issues,[]);
  const july=reviewAnnualNavratri(annualReview.dailyPanchang).find(r=>r.month==="आषाढ़"&&r.index===0&&r.monthKind==="regular");
  assert.equal(july.sunriseCount,0);
  assert.equal(july.sharadStartException,undefined,"Sharad exception must not select a different family's rite");
});


test("Pithoragarh 2027 Ashadha start uses its own skipped-Pratipada morning rule", {timeout:60000}, async()=>{
  const {annualReview}=await generateYear(2027,{includeLegacyCatalogue:false});
  const approved="2027-07-04";
  const review=days=>reviewAnnualNavratri(days).find(r=>r.month==="आषाढ़"&&r.index===0&&r.monthKind==="regular");
  const candidate=review(annualReview.dailyPanchang);
  assert.equal(candidate.sunriseCount,0);
  assert.deepEqual(candidate.guptStartException,{date:approved,evidence:"ashadha-skipped-pratipada-clear-morning"});
  const scratch=change=>annualReview.dailyPanchang.map(d=>d.date===approved?change(d):d);
  assert.equal(review(scratch(d=>({...d,yogaIntervals:[]}))).guptStartException,null);
  assert.equal(review(scratch(d=>({...d,yogaIntervals:d.yogaIntervals.map(y=>({...y,index:26}))}))).guptStartException,null);
  assert.equal(review(scratch(d=>({...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>({...n,index:13}))}))).guptStartException,null);
  assert.ok(!review(annualReview.dailyPanchang.filter(d=>d.date!=="2027-07-05"))?.guptStartException);
  const input={annual:annualReview,previous:annual(2026),next:annual(2028),catalogue,astronomy};
  const scope=calculateDirectAnnualScope(input);
  const data=scope.calculation;
  const direct=data.automatic.records.filter(r=>r.ruleId==="navratri-unique-udaya"&&r.hinduTithi==="आषाढ़ शुक्ल प्रतिपदा");
  assert.equal(direct.length,1);
  assert.equal(direct[0].date,approved);
  assert.equal(direct[0].ruleVersion,"3");
  assert.deepEqual(scope.coverage.issues,[]);
  const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
    r===direct[0]?{...r,date:"2027-07-05",selectedDate:"2027-07-05"}:r)}};
  assert.ok(auditDirectOccurrenceCoverage(input,tampered,scope.adjacentOccurrences).issues.some(i=>
    i.occurrenceId===direct[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
  assert.equal(get("festivals/2027-07.json").events.filter(e=>e.date===approved&&/आषाढ़ गुप्त नवरात्र प्रारं/.test(e.title)).length,1);
});

const vasantKey="वसंत पंचमी श्री पंचमी सरस्वती पूजन";
const vasantRuleId="vasant-panchami-purvahna-date";
const firstVasantBasis="vasant-dual-purvahna-full-first-midmorning";
const laterVasantBasis="vasant-dual-purvahna-full-later-midmorning";

test("Vasant Panchami dual Purvahna needs a complete physical cycle and a witnessed mid-morning pattern",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const rule=majorFestivalRules.find(row=>row.ruleId===vasantRuleId);
  assert.equal(rule.ruleVersion,"2");
  for(const [year,early,late,expectedDate,evidence] of [
    [2028,"2028-01-31","2028-02-01","2028-01-31",firstVasantBasis],
    [2034,"2034-01-24","2034-01-25","2034-01-24",firstVasantBasis],
    [2040,"2040-02-16","2040-02-17","2040-02-17",laterVasantBasis],
  ]){
    const start=(Date.parse(early)-Date.UTC(year,0,1))/86400000-7;
    const dailyPanchang=sampleFestivalPanchangDays(year,loc,start,17);
    const decide=days=>rule.calculate({dailyPanchang:days});
    assert.deepEqual(decide(dailyPanchang),{date:expectedDate,evidence});
    for(const removed of [early,late])
      assert.equal(decide(dailyPanchang.filter(d=>d.date!==removed)).date,undefined);
    assert.equal(decide(dailyPanchang.map(d=>d.date===late?{...d,sunset:null}:d)).date,undefined);
    // A partial first mid-morning with a short tail next sunrise does
    // not become an approval merely by having the greater overlap.
    if(year===2034){
      const partial=dailyPanchang.map(d=>{
        if(d.date!==early)return d;
        const ms=Date.parse,a=ms(d.sunrise),b=ms(d.sunset);
        const t=a+(b-a)*.3, at=new Date(t).toISOString(), after=new Date(t+60000).toISOString();
        const [chaturthi,panchami]=d.tithiIntervals;
        return {...d,tithiEndTime:at,noonTithiStartTime:at,sunriseTithi:{...d.sunriseTithi,tithiEndTime:at},
          tithiIntervals:[{...chaturthi,endTime:at},{...panchami,startTime:after}]};
      });
      assert.equal(decide(partial).date,undefined);
    }
  }
});

test("Vasant Panchami protects 2028's approved card and rejects a wrong day or basis in the independent audit",()=>{
  const input={annual:annual(2028),previous:annual(2027),next:annual(2029),catalogue,astronomy};
  const result=calculateDirectAnnualScope(input),data=result.calculation;
  assert.deepEqual(result.coverage.issues,[]);
  const rows=data.automatic.records.filter(r=>r.contentKey===vasantKey);
  assert.deepEqual(rows.map(r=>[r.date,r.ruleVersion,r.calculationEvidence]),
    [["2028-01-31","2",firstVasantBasis]]);
  const [row]=rows;
  for(const [patch,reason] of [
    [{date:"2028-02-01",selectedDate:"2028-02-01"},"date-outside-independent-occurrence"],
    [{calculationEvidence:laterVasantBasis},"independent-vasant-purvahna-basis-mismatch"],
    [{date:undefined,selectedDate:undefined,calculationStatus:"unresolved"},"missing-independently-selected-date"],
  ]){
    const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,...patch}:r)}};
    assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
      i.occurrenceId===row.occurrenceId&&i.reason===reason),reason);
  }
  assert.deepEqual(get("festivals/2028-01.json").events.filter(e=>/^वसंत पंचमी/.test(e.title)).map(e=>e.date),["2028-01-31"]);
});

test("Published Vasant Panchami adds one January 2034 and one February 2040 card using the existing Puja rule",()=>{
  for(const [year,date] of [[2034,"2034-01-24"],[2040,"2040-02-17"]]){
    const rows=get("festivals/partial-"+year+".json").events.filter(e=>e.title==="वसंत पंचमी / श्री पंचमी / सरस्वती पूजन");
    assert.deepEqual(rows.map(e=>[e.date,e.hinduTithi,e.muhurtaRule]),
      [[date,"माघ शुक्ल पंचमी","vasant-panchami-saraswati"]]);
  }
});

const vamanaKey="श्री वामनावतार भगवान का प्राकट्य";
const vamanaRuleId="vamana-jayanti-madhyahna-review";
const vamanaPrakatyaBasis="vamana-prakatya-joint-madhyahna-after-predawn-only";

test("Vamana Prakatya uses full joint Madhyahna only when the prior overlap is entirely predawn",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const rule=majorFestivalRules.find(r=>r.ruleId===vamanaRuleId);
  assert.equal(rule.ruleVersion,"2");
  for(const [year,early,later] of [
    [2027,"2027-09-11","2027-09-12"],
    [2032,"2032-09-15","2032-09-16"],
    [2038,"2038-09-09","2038-09-10"]
  ]){
    const offset=(Date.parse(early)-Date.UTC(year,0,1))/86400000-5;
    const dailyPanchang=sampleFestivalPanchangDays(year,loc,offset,13);
    const review=days=>rule.calculate({year,dailyPanchang:days});
    assert.deepEqual(review(dailyPanchang),{date:later,evidence:vamanaPrakatyaBasis});
    // The canonical candidate and its unapproved Parana are not changed.
    const original=resolveFestivalObservanceFromAnnualPanchang({id:"vamana-jayanti",
      dateType:"tithi",ruleId:vamanaRuleId,lunarMonth:"भाद्रपद",monthKind:"regular"},year,dailyPanchang);
    assert.equal(original.selectedDate,early);
    assert.equal(original.publishable,false);
    assert.ok(original.warnings.includes("vamana-parana-separate-review-required"));
    for(const date of [early,later]){
      assert.equal(review(dailyPanchang.filter(d=>d.date!==date)).date,undefined);
      const withoutNakshatra=dailyPanchang.map(d=>d.date===date?{...d,nakshatraIntervals:[]}:d);
      assert.equal(review(withoutNakshatra).date,undefined);
    }
  }
  // 2035 also has a complete next Madhyahna, but the prior date
  // has joint overlap before midnight. 2034 uses a separate local witness.
  const days35=sampleFestivalPanchangDays(2035,loc,248,17);
  assert.deepEqual(rule.calculate({year:2035,dailyPanchang:days35}),
    {date:"2035-09-13",evidence:"dharmasindhu-two-shravana-days-earlier"});
  const days34=sampleFestivalPanchangDays(2034,loc,258,18);
  assert.equal(rule.calculate({year:2034,dailyPanchang:days34}).date,undefined);
  const witnessed=rule.calculate({year:2034,dailyPanchang:days34,provenance:{location:loc}});
  assert.equal(witnessed.date,"2034-09-24");
  assert.equal(witnessed.evidence,"vamana-prakatya-2034-local-conjunction-witness");
  for(const [i,ref] of ["2034-09-24T15:14:00+05:30","2034-09-24T22:57:00+05:30"].entries())
    assert.ok(Math.abs(witnessed.conjunction[i]-Date.parse(ref))<120000);
  for(const date of ["2034-09-24","2034-09-25"]){
    const incomplete=days34.map(d=>d.date===date?{...d,nakshatraIntervals:[]}:d);
    assert.equal(rule.calculate({year:2034,dailyPanchang:incomplete,provenance:{location:loc}}).date,undefined);
  }
});

test("Published Vamana Prakatya never uses a Puja muhurta rule",()=>{
  for(const [year,dates] of [[2032,["2032-09-16"]],[2034,["2034-09-24"]],[2035,["2035-09-13"]],[2038,["2038-09-10"]]]){
    const rows=get("festivals/partial-"+year+".json").events.filter(e=>e.title===vamanaKey);
    assert.deepEqual(rows.map(e=>e.date),dates);
    assert.ok(rows.every(e=>!e.muhurtaRule&&e.hinduTithi==="भाद्रपद शुक्ल द्वादशी"));
    if(year===2034)assert.match(rows[0].description,/श्रवण नक्षत्र का संयोग लगभग 15:1[45]–22:57 बजे/);
  }
});

test("Vamana Prakatya has an exact independent date and evidence audit in 2027",()=>{
  const input={annual:annual(2027),previous:annual(2026),next:annual(2028),catalogue,astronomy};
  const result=calculateDirectAnnualScope(input), data=result.calculation;
  assert.deepEqual(result.coverage.issues,[]);
  const rows=data.automatic.records.filter(r=>r.contentKey===vamanaKey);
  assert.deepEqual(rows.map(r=>[r.date,r.ruleVersion,r.calculationEvidence]),
    [["2027-09-12","2",vamanaPrakatyaBasis]]);
  const [row]=rows;
  for(const [patch,reason] of [
    [{date:"2027-09-11",selectedDate:"2027-09-11"},"date-outside-independent-occurrence"],
    [{calculationEvidence:"dharmasindhu-two-shravana-days-earlier"},"independent-vamana-prakatya-basis-mismatch"],
    [{date:undefined,selectedDate:undefined,calculationStatus:"unresolved"},"missing-independently-selected-date"]
  ]){
    const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,...patch}:r)}};
    assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
      i.occurrenceId===row.occurrenceId&&i.reason===reason),reason);
  }
  assert.deepEqual(get("festivals/2027-09.json").events.filter(e=>e.title==="वामन जयंती").map(e=>e.date),["2027-09-12"]);
});

test("Kansa Vadh 2027 reconciles the existing 8 November card without treating Pradosha as its day rule",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const rule=majorFestivalRules.find(r=>r.contentKey==="कंस वध");
  const date="2027-11-08", evidence="kansa-vadh-full-first-sunrise-short-next-tail";
  assert.equal(rule.ruleVersion,"2");
  const d27=sampleFestivalPanchangDays(2027,loc,299,32);
  const d26=sampleFestivalPanchangDays(2026,loc,305,32);
  const review=dailyPanchang=>rule.calculate({dailyPanchang});
  assert.deepEqual(review(d27),{date,evidence});
  // 2026 had Dashami the previous evening, but only the next sunrise.
  // Keep its original 20 November card and ordinary selection.
  assert.deepEqual(review(d26),{date:"2026-11-20",evidence:"ordinary-regular-unique-udaya"});
  for(const omit of ["2027-11-07","2027-11-08","2027-11-09","2027-11-10"])
    assert.equal(review(d27.filter(d=>d.date!==omit)).date,undefined);
  const longerTail=d27.map(d=>{
    if(d.date!=="2027-11-09")return d;
    const [first,next,...later]=d.tithiIntervals;
    const endTime=new Date(Date.parse(d.sunrise)+3*3600000).toISOString();
    return {...d,tithiEndTime:endTime,sunriseTithi:{...d.sunriseTithi,tithiEndTime:endTime},
      tithiIntervals:[{...first,endTime},{...next,startTime:endTime},...later]};
  });
  assert.equal(review(longerTail).date,undefined,"long second-day remainder is not covered by the witness");
  const input={annual:annual(2027),previous:annual(2026),next:annual(2028),catalogue,astronomy};
  const scope=calculateDirectAnnualScope(input), data=scope.calculation;
  assert.deepEqual(scope.coverage.issues,[]);
  const kansa=data.automatic.records.filter(r=>r.contentKey==="कंस वध");
  assert.deepEqual(kansa.map(r=>[r.date,r.hinduTithi,r.calculationStatus,r.calculationEvidence]),
    [[date,"कार्तिक शुक्ल दशमी","selected",evidence]]);
  for(const [changed,reason] of [
    [{date:"2027-11-09",selectedDate:"2027-11-09"},"date-outside-independent-occurrence"],
    [{calculationEvidence:"ordinary-regular-unique-udaya"},"independent-kansa-vadh-basis-mismatch"]
  ]){
    const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
      r===kansa[0]?{...r,...changed}:r)}};
    assert.ok(auditDirectOccurrenceCoverage(input,altered,scope.adjacentOccurrences).issues.some(i=>
      i.occurrenceId===kansa[0].occurrenceId&&i.reason===reason));
  }
  assert.deepEqual(get("festivals/2027-11.json").events.filter(e=>e.title==="कंस वध").map(e=>e.date),[date]);
});

test("witnessed repeated Sharadiya Navami permits next morning Dashami parana, not a new general Navami rule",()=>{
  const sharad=majorFestivalRules.find(r=>r.ruleId==="sharadiya-navratri-dashami-parana");
  const chaitra=majorFestivalRules.find(r=>r.ruleId==="chaitra-navratri-dashami-parana");
  assert.equal(sharad.ruleVersion,"2");
  assert.equal(chaitra.ruleVersion,"1");
  for(const [first,second,onset] of [
    ["2000-10-06","2000-10-07","02:54:43"],
    ["2034-10-21","2034-10-22","01:05:21"],
    ["2035-10-10","2035-10-11","01:21:58"]
  ]){
    const rise="T00:38:00Z",set="T12:00:00Z",from=second+"T"+onset+"Z";
    const make=(month="आश्विन",start=from,kind="regular")=>({
      dailyPanchang:[{date:first,sunrise:first+rise,sunset:first+set},{date:second,sunrise:second+rise,sunset:second+set}],
      navratri:[{month,index:8,monthKind:kind,sunriseCount:2,sunriseDates:[first,second],
        windows:[{date:first,start:first+rise,end:second+rise},{date:second,start:second+rise,end:start}]},
        {month,index:9,monthKind:kind,windows:[{date:second,start,end:second+"T15:00:00Z"}]}]
    });
    const expected={date:second,evidence:"sharad-repeated-navami-second-morning-dashami"};
    assert.deepEqual(sharad.calculate(make()),expected);
    assert.deepEqual(chaitra.calculate(make("चैत्र")),{});
    assert.deepEqual(sharad.calculate(make("आश्विन",second+"T09:30:00Z")),{});
    assert.deepEqual(sharad.calculate(make("आश्विन",second+"T00:38:45Z")),{});
    assert.deepEqual(sharad.calculate(make("आश्विन",from,"adhika")),{});
    const incomplete=make();
    incomplete.navratri[0].windows.at(-1).end=second+"T00:45:00Z";
    assert.deepEqual(sharad.calculate(incomplete),{});
  }
});


test("Haritalika checks the later Chaturthi-associated Tritiya and distinguishes short, skipped and uncertain dawns",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const samp=(y,a,n)=>sampleFestivalPanchangDays(y,loc,a,n);
  const basis="nirnayasindhu-regular-chaturthi-associated-tritiya";
  const y31=samp(2031,225,55);
  assert.deepEqual(reviewHaritalikaTeej(y31),{date:"2031-09-19",basis});
  assert.equal(reviewHaritalikaTeej(y31.filter(d=>d.date<"2031-09-01")),null,"Adhika is not accepted");
  assert.equal(reviewHaritalikaTeej(y31.filter(d=>d.date!=="2031-09-18")),null,"broken previous partition");
  const y38=samp(2038,233,30);
  assert.deepEqual(reviewHaritalikaTeej(y38),{date:"2038-09-02",basis},"a little over a muhurta is enough");
  assert.equal(reviewHaritalikaTeej(y38.map(d=>{
    if(d.date!=="2038-09-02")return d;
    const [first,next,...later]=d.tithiIntervals;
    const end=Date.parse(d.sunrise)+30000,endTime=new Date(end).toISOString();
    return {...d,sunriseTithi:{...d.sunriseTithi,tithiEndTime:endTime},
      tithiIntervals:[{...first,endTime},{...next,startTime:new Date(end+60000).toISOString()},...later]};
  })),null);
  assert.deepEqual(reviewHaritalikaTeej(samp(2028,220,35)),{date:"2028-08-22",basis:"dharmasindhu-gauri-tritiya-no-later-dawn"});
  assert.deepEqual(reviewHaritalikaTeej(samp(2029,240,35)),{date:"2029-09-11",basis},"seventeen-minute tail in established practice");
  const y34=samp(2034,70,25);
  assert.deepEqual(reviewGangaur(y34),{date:"2034-03-22",basis:"dharmasindhu-gauri-tritiya-no-later-dawn"});
  assert.equal(reviewGangaur(y34.filter(d=>d.date!=="2034-03-23")),null,"missing next dawn is not tithi-kshaya");
  const y29=samp(2029,73,43);
  assert.deepEqual(reviewGangaur(y29),{date:"2029-04-17",basis},"different from Matsya Jayanti");
  assert.equal(reviewGangaur(y29.filter(d=>d.date<"2029-04-01")),null,"Adhika Chaitra excluded");
});

test("Ordinary monthly Shivaratri without Nishitha requires both calendar readings to agree", async()=>{
  const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
  const {reviewShivaratriSourcePrecedence,resolveMonthlyShivaWithoutNishitha,monthlyShivaPradoshaBasis}=await import("../shivaratri-nishita-review.mjs");
  const {getFestivalMuhurta}=await import("../festival-muhurta.js");
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  for(const [year,early,later,approved] of [
    [2028,"2028-11-14","2028-11-15",false],
    [2037,"2037-11-05","2037-11-06",false],
    [2038,"2038-11-24","2038-11-25",true],
    [2040,"2040-02-10","2040-02-11",true],
  ]){
    const offset=(Date.parse(early)-Date.UTC(year,0,1))/86400000-5;
    const dailyPanchang=sampleFestivalPanchangDays(year,loc,offset,12);
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang))
      .filter(d=>d.date===early||d.date===later);
    const review=reviewShivaratriSourcePrecedence(days);
    assert.equal(review.pattern,"no-nishita-overlap");
    assert.equal(review.sourceCandidateDate,later);
    const chosen=resolveMonthlyShivaWithoutNishitha(days);
    if(!approved){assert.equal(chosen,null);continue;}
    assert.deepEqual([chosen.selectedDate,chosen.reason,chosen.calendarLabelOnly],[later,monthlyShivaPradoshaBasis,true]);
    assert.equal(resolveMonthlyShivaWithoutNishitha(days.slice(1)),null);
    for(const label of ["अधिक "+review.sourceMonth,"फाल्गुन"]){
      const other=days.map(d=>({...d,masa:label,sunriseMasa:label}));
      assert.equal(resolveMonthlyShivaWithoutNishitha(other),null);
    }
    for(const muhurtaRule of ["masik-shivaratri-nishita","masik-shivaratri-four-prahar"]){
      const result=getFestivalMuhurta({muhurtaRule},{
        sunset:days[1].sunset,nextSunrise:days[1].nextSunrise,tithis:days[1].tithis,timeZone:"Asia/Kolkata",
      });
      assert.equal(result.status,"unavailable");
      assert.match(result.message,/निशीथ काल/);
      assert.ok(!result.windows?.length);
    }
  }
  assert.ok(get("festivals/2028-11.json").events.some(e=>e.date==="2028-11-15"&&e.muhurtaRule==="masik-shivaratri-nishita"));
});

test("Independent inventory rejects a wrong date or false Nishitha for the monthly Pradosha label", {timeout:180000}, async()=>{
  const years=await Promise.all([2037,2038,2039].map(year=>generateYear(year,{includeLegacyCatalogue:false})));
  const [previous,annual,next]=years.map(x=>x.annualReview);
  const input={annual,previous,next,catalogue,astronomy};
  const result=calculateDirectAnnualScope(input), data=result.calculation;
  assert.deepEqual(result.coverage.issues,[]);
  const row=data.automatic.records.find(r=>r.occurrenceId==="masik-shivaratri-nishita::28::2038-11-24");
  assert.equal(row.date,"2038-11-25");
  assert.equal(row.ruleVersion,"2");
  const ev=JSON.parse(row.calculationEvidence);
  assert.equal(ev.sourcePrecedence.calendarLabelOnly,true);
  for(const [patch,reason] of [
    [{date:"2038-11-24",selectedDate:"2038-11-24"},"date-outside-independent-occurrence"],
    [{calculationEvidence:JSON.stringify({...ev,sourcePrecedence:{...ev.sourcePrecedence,calendarLabelOnly:false}})},
      "independent-monthly-shivaratri-calendar-evidence-mismatch"],
    [{date:undefined,selectedDate:undefined,calculationStatus:"unresolved"},"missing-independently-selected-date"],
  ]){
    const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,...patch}:r)}};
    assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
      i.occurrenceId===row.occurrenceId&&i.reason===reason),reason);
  }
});

test("Karka date-only decision requires an intact early-evening local ingress bracket", () => {
  const before="2037-07-16",after="2037-07-17";
  const days=new Map([
    [before,{date:before,sunRashiIndex:2,sunrise:before+"T05:20:13+05:30",sunset:before+"T19:10:01+05:30"}],
    [after,{date:after,sunRashiIndex:3,sunrise:after+"T05:20:46+05:30",sunset:after+"T19:09:39+05:30"}]
  ]);
  const c={index:3,ingressDate:before,candidates:[{before,after,moment:before+"T19:25:40+05:30"}],
    transitions:[{before,after}]};
  const result=selectEarlyEveningKarkaCalendar(c,days);
  assert.equal(result.ingressDate,before);
  assert.equal(result.calendarLabelOnly,true);
  assert.deepEqual(result.windows,[]);
  for(const time of [before+"T12:00:00+05:30",before+"T19:11:01+05:30",before+"T19:34:01+05:30",
      before+"T23:36:08+05:30",after+"T05:19:00+05:30"]){
    assert.equal(selectEarlyEveningKarkaCalendar({...c,candidates:[{before,after,moment:time}]},days),null,time);
  }
  assert.equal(selectEarlyEveningKarkaCalendar({...c,index:9},days),null);
  assert.equal(selectEarlyEveningKarkaCalendar({...c,candidates:[...c.candidates,...c.candidates]},days),null);
  assert.equal(selectEarlyEveningKarkaCalendar(c,new Map([[before,days.get(before)]])),null);
});

test("first-half-of-night Karka date-only applies to the audited city-local cycle",()=>{
  const before="2049-07-16",after="2049-07-17";
  const place={latitude:29.5828,longitude:80.2182,elevation:1650,timezone:"Asia/Kolkata"};
  const days=new Map([[before,{sunRashiIndex:2,sunrise:before+"T05:20:19+05:30",sunset:before+"T19:10:01+05:30"}],
    [after,{sunRashiIndex:3,sunrise:after+"T05:20:52+05:30",sunset:after+"T19:09:39+05:30"}]]);
  const make=moment=>({index:3,ingressDate:before,candidates:[{before,after,moment}],transitions:[{before,after}]});
  const c=make(before+"T21:00:10+05:30");
  assert.equal(selectEarlyEveningKarkaCalendar(c,days,place)?.ingressDate,before);
  assert.deepEqual(selectEarlyEveningKarkaCalendar(c,days,place)?.windows,[]);
  assert.equal(selectEarlyEveningKarkaCalendar(c,days,{...place,latitude:28.6})?.ingressDate,before);
  assert.equal(selectEarlyEveningKarkaCalendar(c,days,{...place,timezone:"Asia/Tokyo"}),null);
  assert.equal(selectEarlyEveningKarkaCalendar(make(after+"T01:30:00+05:30"),days,place),null);
});

test("Ratha Saptami partial/full Arunodaya requires a complete three-part Magha Saptami",()=>{
  const fixture=sampleFestivalPanchangDays(2037,{name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},20,7);
  const rule=seasonalFestivalRules.find(x=>x.ruleId==="dharmasindhu-ratha-saptami-arunodaya");
  const evidence="dharmasindhu-ratha-saptami-dual-arunodaya-first-partial";
  assert.deepEqual(rule.calculate({year:2037,dailyPanchang:fixture}),{date:"2037-01-23",evidence});
  assert.notEqual(rule.calculate({year:2037,dailyPanchang:fixture.filter(x=>x.date!=="2037-01-22")}).evidence,evidence);
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(fixture));
  const windows=reviewTithiWindowCycles(days,[["ratha","माघ",6]],
    (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day")[0].windows;
  const byDate=new Map(days.map(day=>[day.date,day]));
  assert.equal(windows.length,3);
  assert.equal(selectRathaSaptamiDualArunodaya(windows,byDate).date,"2037-01-23");
  assert.deepEqual(selectRathaSaptamiDualArunodaya(windows.slice(1),byDate),{});
  const setFirst=adjust=>windows.map((w,i)=>i!==0?w:{...w,start:new Date(Date.parse(w.end)-adjust).toISOString()});
  assert.deepEqual(selectRathaSaptamiDualArunodaya(setFirst(30_000),byDate),{});
  assert.deepEqual(selectRathaSaptamiDualArunodaya(setFirst(97*60_000),byDate),{});
});

test("Kojagara uses full first Nishitha when only the next day has Pradosha",()=>{
  const rule=majorFestivalRules.find(r=>r.ruleId==="kojagara-pradosha-nishita-date");
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const offset=(Date.UTC(2034,9,22)-Date.UTC(2034,0,1))/86400000;
  const dailyPanchang=sampleFestivalPanchangDays(2034,location,offset,10);
  assert.deepEqual(rule.calculate({dailyPanchang}),{date:"2034-10-26",evidence:"dharmasindhu-kojagara-full-first-nishitha-before-pradosha"});
  for(const day of ["2034-10-26","2034-10-27"]){
    assert.deepEqual(rule.calculate({dailyPanchang:dailyPanchang.filter(d=>d.date!==day)}),{});
  }
});

test("Magha Ganesh uses greater partial Madhyahna, not the later sunrise", async()=>{
  const {reviewVinayakaCycle,selectMaghaGaneshDate}=await import("../vinayaka-madhyahna-review.mjs");
  const basis="magha-ganesh-jayanti-greater-partial-madhyahna";
  for(const [year,first,name,latitude,longitude,elevation,wanted] of [
    [2035,11,"Pithoragarh",29.5828,80.2182,1650,12],
    [2040,15,"Pithoragarh",29.5828,80.2182,1650,16],
    [2040,15,"Bhiwani",28.79304,76.13968,0,15],
    [2040,15,"Porur",13.038,80.156,0,16]
  ]){
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(sampleFestivalPanchangDays(
      year,{name,latitude,longitude,elevation},30+first-3,8)));
    const review=reviewVinayakaCycle(days.filter(d=>[year+"-02-"+first,year+"-02-"+(first+1)].includes(d.date)));
    assert.deepEqual(review.evidence.map(w=>[w.full,w.udayaCovered]),[[false,false],[false,true]]);
    assert.deepEqual(selectMaghaGaneshDate(review),{date:year+"-02-"+wanted,basis});
    const near={...review,evidence:review.evidence.map(w=>({...w,coverageMs:1800000+(w.udayaCovered?60000:0)}))};
    assert.equal(selectMaghaGaneshDate(near),null);
    assert.equal(selectMaghaGaneshDate({...review,evidence:review.evidence.map(w=>({...w,full:true}))}),null);
  }
});

test("2040 Sharad start is a calendar date when Chitra and Vaidhriti outlast Pratipada",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2040,location,275,13);
  const date="2040-10-07";
  const basis={date,evidence:"sharad-unique-udaya-avoided-morning-calendar-only"};
  const review=raw=>reviewAnnualNavratri(raw).find(r=>r.month==="आश्विन"&&r.index===0&&r.monthKind==="regular");
  const candidate=review(days);
  assert.deepEqual(candidate.sunriseDates,[date]);
  assert.deepEqual(candidate.sharadCalendar,basis);
  assert.equal(candidate.ghataReview.find(r=>r.date===date).window,null);
  const edit=fn=>days.map(d=>d.date===date?fn(d):d);
  assert.equal(review(edit(d=>({...d,yogaIntervals:[]}))).sharadCalendar,undefined);
  assert.equal(review(edit(d=>({...d,nakshatraIntervals:d.nakshatraIntervals.map(n=>({...n,index:14}))}))).sharadCalendar,null);
  assert.ok(!review(days.filter(d=>d.date!=="2040-10-06"))?.sharadCalendar);
});

test("2040 Chaitra Kalaratri selects a complete Saptami, not its short second sunrise tail",()=>{
  const city={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2040,city,103,13);
  const review=raw=>reviewAnnualNavratri(raw).find(r=>r.month==="चैत्र"&&r.index===6&&r.monthKind==="regular");
  const matched=review(days);
  assert.deepEqual(matched.sunriseDates,["2040-04-18","2040-04-19"]);
  assert.deepEqual(matched.deviWorshipException,{
    date:"2040-04-18",evidence:"chaitra-saptami-first-complete-sunrise-day-short-tail"});
  assert.ok(!review(days.filter(d=>d.date!=="2040-04-18"))?.deviWorshipException);
  const longTail=days.map(day=>day.date!=="2040-04-19"?day:{
    ...day,tithiIntervals:day.tithiIntervals.map(t=>{
      const before=t.tithi==="सप्तमी",after=t.tithi==="अष्टमी";
      if(!before&&!after)return t;
      const key=before?"endTime":"startTime";
      return {...t,[key]:new Date(Date.parse(t[key])+3600000).toISOString()};
    })
  });
  assert.ok(!review(longTail)?.deviWorshipException,"a longer second-day Saptami needs separate evidence");
});


test("2039 Sharad Saptami calendar date requires a complete local kshaya and its named location",()=>{
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2039,loc,290,17);
  const find=(raw,location=loc)=>reviewAnnualNavratri(raw,{location})
    .find(r=>r.month==="आश्विन"&&r.index===6&&r.monthKind==="regular");
  const row=find(days);
  assert.equal(row.sunriseCount,0);
  assert.deepEqual(row.deviWorshipException,{date:"2039-10-23",evidence:"sharad-saptami-between-sunrises-kalaratri-calendar"});
  assert.equal(find(days,{latitude:28.61,longitude:77.21}).deviWorshipException,undefined);
  assert.equal(find(days.filter(d=>d.date!=="2039-10-24"))?.deviWorshipException,undefined);
});


test("2040 local Chaitra Ashtami stays on its only sunrise when Navami also starts that day",()=>{
 const date="2040-04-20",rise="2040-04-20T00:07:35.566Z",transition="2040-04-20T02:45:14.463Z";
 const navratri=[
   {month:"चैत्र",index:7,monthKind:"regular",sunriseDates:[date],windows:[
     {date:"2040-04-19",start:"2040-04-19T00:24:41.671Z",end:rise},{date,start:rise,end:transition}]},
   {month:"चैत्र",index:8,monthKind:"regular",windows:[{date,start:transition,end:"2040-04-21T00:06:34.396Z"}]}];
 const input={year:2040,navratri,provenance:{location:{latitude:29.5828,longitude:80.2182}}};
 assert.equal(chaitraMahagauri.calculate(input).date,date);
 assert.deepEqual(chaitraMahagauri.calculate({...input,year:2039}),{});
 assert.deepEqual(chaitraMahagauri.calculate({...input,provenance:{location:{latitude:28.6,longitude:77.2}}}),{});
 assert.deepEqual(chaitraMahagauri.calculate({...input,navratri:navratri.slice(0,1)}),{});
 const wrong=structuredClone(navratri); wrong[0].sunriseDates.unshift("2040-04-19");
 assert.deepEqual(chaitraMahagauri.calculate({...input,navratri:wrong}),{});
});

test("Chaitra daylight Mahagauri is restricted to a sole sunrise with Navami safely before sunset",()=>{
 const year=2034,date="2034-03-27",rise="2034-03-27T00:35:30Z",transition="2034-03-27T12:45:30Z";
 const navratri=[
   {month:"चैत्र",index:7,monthKind:"regular",sunriseDates:[date],windows:[
     {date:"2034-03-26",start:"2034-03-26T14:00:36Z",end:rise},{date,start:rise,end:transition}]},
   {month:"चैत्र",index:8,monthKind:"regular",windows:[{date,start:transition,end:"2034-03-28T00:34:00Z"}]}];
 const provenance={location:{latitude:29.5828,longitude:80.2182}};
 const run=(sunset, changes={})=>chaitraMahagauri.calculate({year,navratri,provenance,
   dailyPanchang:[{date,sunrise:rise,sunset}],...changes}).date;
 assert.equal(run("2034-03-27T12:53:59Z"),date);
 for(const sunset of [undefined,"2034-03-27T12:40:00Z",transition,"2034-03-27T12:46:15Z"])
   assert.equal(run(sunset),undefined);
 assert.equal(run("2034-03-27T12:53:59Z",{year:2035}),undefined);
 assert.equal(run("2034-03-27T12:53:59Z",{provenance:{location:{latitude:28.6,longitude:77.2}}}),undefined);
 assert.equal(run("2034-03-27T12:53:59Z",{navratri:[{...navratri[0],monthKind:"adhika"},navratri[1]]}),undefined);
});

test("2031 and 2035 Chaitra evening Mahagauri needs one Ashtami sunrise and Navami before civil midnight",()=>{
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 for(const [year,date] of [[2031,"2031-03-31"],[2035,"2035-04-15"]]){
   const offset=(Date.parse(date)-Date.UTC(year,0,1))/86400000-4;
   const dailyPanchang=sampleFestivalPanchangDays(year,location,offset,10);
   const navratri=reviewAnnualNavratri(dailyPanchang,{location});
   const input={year,dailyPanchang,navratri,provenance:{location}};
   assert.equal(chaitraMahagauri.calculate(input).date,date);
   assert.deepEqual(chaitraMahagauri.calculate({...input,year:2030}),{});
   assert.deepEqual(chaitraMahagauri.calculate({...input,provenance:{location:{latitude:28.6,longitude:77.2}}}),{});
   const next=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
   assert.deepEqual(chaitraMahagauri.calculate({...input,dailyPanchang:dailyPanchang.filter(d=>d.date!==next)}),{});
   for(const boundary of [0,1]){
     const wrong=structuredClone(navratri);
     const a=wrong.find(r=>r.month==="चैत्र"&&r.index===7).windows.at(-1);
     const n=wrong.find(r=>r.month==="चैत्र"&&r.index===8).windows[0];
     a.end=n.start=boundary===0?dailyPanchang.find(d=>d.date===date).sunset:next+"T00:01:00+05:30";
     assert.deepEqual(chaitraMahagauri.calculate({...input,navratri:wrong}),{});
   }
 }
});

test("2033 Drik-witnessed Navratri worship resolves only the local first full sunrise day",()=>{
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 for(const [contentKey,month,index,dates] of [
  ["गुप्त नवरात्र षष्ठी कात्यायनी","आषाढ़",5,["2033-07-02","2033-07-03"]],
  ["शारदीय नवरात्र पंचमी माँ स्कन्दमाता","आश्विन",4,["2033-09-28","2033-09-29"]]
 ]){
  const first=dates[0],second=dates[1],offset=(Date.parse(first)-Date.UTC(2033,0,1))/86400000-4;
  const dailyPanchang=sampleFestivalPanchangDays(2033,location,offset,12);
  const navratri=reviewAnnualNavratri(dailyPanchang,{location});
  const row=navratri.find(r=>r.month===month&&r.index===index&&r.monthKind==="regular");
  assert.deepEqual(row.sunriseDates,dates);
  const rule=majorFestivalRules.find(r=>r.contentKey===contentKey);
  const input={dailyPanchang,navratri,provenance:{location}};
  assert.equal(rule.calculate(input).date,first);
  assert.equal(rule.calculate({...input,provenance:{location:{latitude:28.61,longitude:77.21}}}).date,first);
  assert.equal(rule.calculate({...input,provenance:undefined}).date,first);
  const withTail=end=>({...input,navratri:[{...row,windows:row.windows.map(w=>w.date===second?{...w,end}:w)}]});
  const last=dailyPanchang.find(d=>d.date===second);
  assert.deepEqual(rule.calculate(withTail(last.sunset)),{});
  assert.deepEqual(rule.calculate(withTail(last.sunrise)),{});
  assert.deepEqual(rule.calculate({...input,navratri:[{...row,sunriseDates:[second,first]}]}),{});
  assert.deepEqual(rule.calculate({...input,navratri:[{...row,monthKind:"adhika"}]}),{});
 }
});

test("2034 Chaitra Chandraghanta candidate needs the complete local skipped Tritiya",()=>{
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const days=sampleFestivalPanchangDays(2034,location,76,12);
 const view=(raw,loc=location)=>reviewAnnualNavratri(raw,{location:loc}).find(r=>r.month==="चैत्र"&&r.monthKind==="regular"&&r.index===2);
 assert.equal(view(days).sunriseCount,0);
 assert.deepEqual(view(days).deviWorshipException,{date:"2034-03-22",evidence:"chaitra-tritiya-between-sunrises-chandraghanta-calendar"});
 assert.equal(view(days,{latitude:28.61,longitude:77.21}).deviWorshipException,undefined);
 assert.ok(!view(days.filter(d=>d.date!=="2034-03-23"))?.deviWorshipException);
});


test("2034 witnessed Chandraghanta adds only one date card, without a new clock window",()=>{
  const rows=get("festivals/partial-2034.json").events;
  for(const [pattern,date] of [[/^नवरात्रि तृतीय.*चन्द्रघंटा$/,"2034-03-22"],
    [/^नवरात्रि द्वितीय.*ब्रह्मचारिणी$/,"2034-03-22"],[/^नवरात्रि चतुर्थ.*कूष्माण्डा$/,"2034-03-23"]]){
    const cards=rows.filter(e=>pattern.test(e.title));
    assert.deepEqual(cards.map(e=>e.date),[date]);
    assert.ok(cards.every(e=>!e.muhurtaRule));
  }
});

test("2035/2036/2037 witnessed Navratri worship dates require complete local skipped tithis",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  for(const [date,month,index,id] of [
    ["2035-04-11","चैत्र",3,"chaitra-skipped-chaturthi-local-kushmanda"],
    ["2036-06-25","आषाढ़",1,"ashadha-gupt-skipped-dwitiya-local-brahmacharini"],
    ["2037-07-14","आषाढ़",1,"ashadha-gupt-skipped-dwitiya-local-brahmacharini"],
  ]){
    const year=+date.slice(0,4),offset=(Date.parse(date)-Date.UTC(year,0,1))/86400000-5;
    const days=sampleFestivalPanchangDays(year,location,offset,13);
    const view=(raw,loc=location)=>reviewAnnualNavratri(raw,{location:loc}).find(r=>r.month===month&&r.monthKind==="regular"&&r.index===index);
    assert.equal(view(days).sunriseCount,0);
    assert.deepEqual(view(days).deviWorshipException,{date,evidence:id});
    const delhi={name:"Delhi",latitude:28.6139,longitude:77.209,elevation:216};
    const local=view(sampleFestivalPanchangDays(year,delhi,offset,13),delhi)?.deviWorshipException;
    assert.deepEqual(local,month==="चैत्र"?{date,evidence:id}:undefined);
    const next=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
    assert.ok(!view(days.filter(d=>d.date!==next))?.deviWorshipException);
  }
});

test("Witnessed Kushmanda and Brahmacharini each publish one date-only card",()=>{
  for(const [year,date,pattern] of [
    [2035,"2035-04-11",/^नवरात्रि चतुर्थ.*कूष्माण्डा$/],
    [2036,"2036-06-25",/^गुप्त नवरात्र द्वितीया.*ब्रह्मचारिणी$/],
    [2037,"2037-07-14",/^गुप्त नवरात्र द्वितीया.*ब्रह्मचारिणी$/],
    [2038,"2038-04-08",/^नवरात्रि चतुर्थ.*कूष्माण्डा$/],
    [2039,"2039-03-28",/^नवरात्रि चतुर्थ.*कूष्माण्डा$/],
    [2039,"2039-06-25",/^गुप्त नवरात्र चतुर्थी.*कूष्माण्डा$/],
  ]){
    const rows=get("festivals/partial-"+year+".json").events.filter(e=>pattern.test(e.title));
    assert.deepEqual(rows.map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
  }
});

test("2038 Chaitra Kushmanda selects the sole complete local sunrise day",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2038,location,92,13);
  const view=(raw,loc=location)=>reviewAnnualNavratri(raw,{location:loc}).find(r=>r.month==="चैत्र"&&r.monthKind==="regular"&&r.index===3);
  assert.deepEqual(view(days).sunriseDates,["2038-04-08","2038-04-09"]);
  assert.deepEqual(view(days).deviWorshipException,{date:"2038-04-08",evidence:"chaitra-chaturthi-local-first-complete-sunrise"});
  const delhi={name:"Delhi",latitude:28.6139,longitude:77.209,elevation:216};
  assert.deepEqual(view(sampleFestivalPanchangDays(2038,delhi,92,13),delhi)?.deviWorshipException,
    {date:"2038-04-08",evidence:"chaitra-chaturthi-local-first-complete-sunrise"});
  assert.ok(!view(days.filter(d=>d.date!=="2038-04-09"))?.deviWorshipException);
});

test("2039 repeated Chaturthi selects one full local sunrise day in each season",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  for(const [date,next,month,evidence] of [
    ["2039-03-28","2039-03-29","चैत्र","chaitra-chaturthi-local-first-complete-sunrise"],
    ["2039-06-25","2039-06-26","आषाढ़","ashadha-gupt-chaturthi-local-first-complete-sunrise"]
  ]){
    const offset=(Date.parse(date)-Date.UTC(2039,0,1))/86400000-5;
    const days=sampleFestivalPanchangDays(2039,location,offset,13);
    const view=(raw,loc=location)=>reviewAnnualNavratri(raw,{location:loc}).find(r=>r.month===month&&r.monthKind==="regular"&&r.index===3);
    assert.deepEqual(view(days).sunriseDates,[date,next]);
    assert.deepEqual(view(days).deviWorshipException,{date,evidence});
    const delhi={name:"Delhi",latitude:28.6139,longitude:77.209,elevation:216};
    const local=view(sampleFestivalPanchangDays(2039,delhi,offset,13),delhi)?.deviWorshipException;
    assert.deepEqual(local,month==="चैत्र"?{date,evidence}:undefined);
    assert.ok(!view(days.filter(d=>d.date!==next))?.deviWorshipException);
  }
});

test("2037 Kali Chaudas selects a local calendar date without a Nishitha intersection",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const days=sampleFestivalPanchangDays(2037,location,302,13);
  const rule=majorFestivalRules.find(r=>r.ruleId==="kali-chaudas-nishita-date");
  const view=(raw,loc=location)=>rule.calculate({year:2037,dailyPanchang:raw,provenance:{location:loc}});
  assert.deepEqual(view(days),{date:"2037-11-06",evidence:"kali-chaudas-unique-local-chaturdashi-calendar-only"});
  assert.notEqual(view(days,{latitude:28.61,longitude:77.21}).evidence,"kali-chaudas-unique-local-chaturdashi-calendar-only");
  assert.equal(view(days.filter(d=>d.date!=="2037-11-07")).date,undefined);
});

test("2042 Kali Chaudas uses the corroborated Pithoragarh date without borrowing it in Delhi",()=>{
  const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const delhi={name:"Delhi",latitude:28.6139,longitude:77.209,elevation:216};
  const days=sampleFestivalPanchangDays(2042,location,308,13);
  const basis="kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only";
  const rule=majorFestivalRules.find(r=>r.ruleId==="kali-chaudas-nishita-date");
  const view=(dailyPanchang,loc)=>rule.calculate({year:2042,dailyPanchang,provenance:{location:loc}});
  assert.deepEqual(view(days,location),{date:"2042-11-11",evidence:basis});
  assert.notEqual(view(sampleFestivalPanchangDays(2042,delhi,308,13),delhi).evidence,basis);
  assert.notEqual(view(days.filter(d=>d.date!=="2042-11-12"),location).evidence,basis);
});

test("2037 Kali Chaudas payload has no timing rule and preserves distinct Diwali cards",()=>{
  const rows=get("festivals/partial-2037.json").events;
  const cards=rows.filter(e=>e.title==="काली चौदस");
  assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),[["2037-11-06",""]]);
  assert.match(cards[0].description,/इस वर्ष चतुर्दशी निशीथ में नहीं/);
  assert.ok(rows.some(e=>e.date==="2037-11-06"&&e.title.startsWith("नरक चतुर्दशी")));
  assert.ok(rows.some(e=>e.date==="2037-11-07"&&e.title.startsWith("दीपावली")));
});

test("2037 monthly Shivaratri Hemadri date adds only the scoped first-night Chaturdashi extent",async()=>{
  const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
  const {resolveLocalMonthlyShivaGreaterNight}=await import("../shivaratri-nishita-review.mjs");
  const loc={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const raw=sampleFestivalPanchangDays(2037,loc,302,13);
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw)).filter(d=>["2037-11-05","2037-11-06"].includes(d.date));
  const r=resolveLocalMonthlyShivaGreaterNight(days,loc);
  assert.equal(r.selectedDate,"2037-11-05");
  assert.equal(r.calendarLabelOnly,true);
  const ist=t=>new Date(Date.parse(t)+330*60000).toISOString();
  assert.match(ist(r.nightTithiWindow.start),/^2037-11-06T00:19/);
  assert.match(ist(r.nightTithiWindow.end),/^2037-11-06T06:26/);
  assert.equal(resolveLocalMonthlyShivaGreaterNight(days,{latitude:28.61,longitude:77.21}),null);
  assert.equal(resolveLocalMonthlyShivaGreaterNight(days.slice(1),loc),null);
});

test("2037 confirmed monthly Shivaratri does not create a false puja muhurta",()=>{
  const rows=get("festivals/partial-2037.json").events;
  const card=rows.find(e=>e.date==="2037-11-05"&&e.title==="मासिक शिवरात्रि");
  assert.equal(card?.muhurtaRule,"");
  assert.match(card.description,/6 नवंबर को 00:20–06:26 बजे/);
  assert.ok(!rows.some(e=>e.date==="2037-11-06"&&e.title==="मासिक शिवरात्रि"));
  assert.ok(rows.some(e=>e.date==="2037-12-05"&&e.title==="मासिक शिवरात्रि"));
});

test("Legacy 2029 Navratri keeps regular Chaitra and requires local skipped Saptami",()=>{
  const source=annual(2029);
  const days=hydrateNavratriYogaEvidence(source.dailyPanchang,source);
  const reviewed=reviewAnnualNavratri(days,{location:source.location});
  const starts=reviewed.filter(r=>r.month==="चैत्र"&&r.index===0);
  assert.deepEqual(starts.map(r=>[r.monthKind,r.sunriseDates]),[
    ["adhika",[]],["regular",["2029-04-14"]]
  ]);
  assert.equal(starts[1].ghataReview.find(c=>c.date==="2029-04-14").reason,"existing-muhurta-candidate");
  // Incomplete archival month evidence must not be silently reclassified.
  const missing=days.filter(d=>d.date!=="2029-03-17");
  assert.notEqual(reviewAnnualNavratri(missing,{location:source.location})
    .find(r=>r.month==="चैत्र"&&r.index===0&&r.firstEvidenceDate==="2029-03-15")?.monthKind,"adhika");
  const saptami=rows=>rows.find(r=>r.month==="आश्विन"&&r.index===6);
  assert.deepEqual(saptami(reviewed).deviWorshipException,{
    date:"2029-10-13",evidence:"sharad-saptami-between-sunrises-kalaratri-calendar"
  });
  assert.equal(saptami(reviewAnnualNavratri(days,{location:{...source.location,longitude:77.209}}))
    .deviWorshipException,undefined);
});

test("2028 Sharad Mahashtami selects the approved date once and independently rejects the Saptami-viddha day",()=>{
 const input={annual:annual(2028),previous:annual(2027),next:annual(2029),catalogue,astronomy};
 const result=calculateDirectAnnualScope(input),data=result.calculation;
 assert.deepEqual(result.coverage.issues,[]);
 const rows=data.automatic.records.filter(r=>r.ruleId==="navratri-mahashtami-source-consensus");
 assert.deepEqual(rows.map(r=>r.date),["2028-09-26"]);
 const [row]=rows, evidence=JSON.parse(row.calculationEvidence);
 assert.equal(evidence.selectionBasis,"dharmasindhu-mahashtami-local-one-ghati");
 assert.deepEqual(evidence.alternatives.map(a=>a.date),["2028-09-26","2028-09-25"]);
 assert.ok(!data.automatic.records.some(r=>r.hinduTithi==="आश्विन शुक्ल अष्टमी"&&r.ruleId==="monthly-durgashtami-shukla-para-review"));
 const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?
  {...r,date:"2028-09-25",selectedDate:"2028-09-25"}:r)}};
 assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
  i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
 const approved=get("festivals/2028-09.json").events;
 assert.deepEqual(approved.filter(r=>/^(महाष्टमी|महानवमी)/.test(r.title)).map(r=>r.date),["2028-09-26","2028-09-26"]);
});

test("2028 November Shivaratri adopts sole later Pradosha locally without inventing a Nishitha or Parana",async()=>{
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const {resolveMonthlyShivaWithoutNishitha,monthlyShivaLocalPradoshaBasis}=await import("../shivaratri-nishita-review.mjs");
 const input={annual:annual(2028),previous:annual(2027),next:annual(2029),catalogue,astronomy};
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(input.annual.dailyPanchang))
  .filter(d=>["2028-11-14","2028-11-15"].includes(d.date));
 const [d1,d2]=days, loc=input.annual.location;
 const chosen=resolveMonthlyShivaWithoutNishitha(days,loc);
 assert.deepEqual([chosen?.selectedDate,chosen?.reason,chosen?.calendarLabelOnly],
  ["2028-11-15",monthlyShivaLocalPradoshaBasis,true]);
 assert.ok(chosen.evidence.every(d=>d.nishitaCoverageMs===0));
 assert.equal(chosen.evidence[0].pradoshaCoverageMs,0);
 assert.ok(chosen.evidence[1].pradoshaCoverageMs>0);
 assert.equal(resolveMonthlyShivaWithoutNishitha(days,{latitude:28.61,longitude:77.21}),null);
 assert.equal(resolveMonthlyShivaWithoutNishitha([d2],loc),null);
 const gapped=structuredClone([d1,d2]);gapped[1].tithis[0].startTime=gapped[1].tithis[0].endTime;
 assert.equal(resolveMonthlyShivaWithoutNishitha(gapped,loc),null);
 const result=calculateDirectAnnualScope(input),data=result.calculation;
 assert.deepEqual(result.coverage.issues,[]);
 const row=data.automatic.records.find(r=>r.occurrenceId==="masik-shivaratri-nishita::28::2028-11-14");
 assert.equal(row.date,"2028-11-15");
 const ev=JSON.parse(row.calculationEvidence);
 assert.equal(ev.selectionBasis,monthlyShivaLocalPradoshaBasis);
 assert.equal(ev.sourcePrecedence.calendarLabelOnly,true);
 assert.equal(ev.sourcePrecedence.nightTithiWindow,undefined);
 const alter=patch=>({...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,...patch}:r)}});
 for(const [patch,reason] of [
  [{date:"2028-11-14",selectedDate:"2028-11-14"},"date-outside-independent-occurrence"],
  [{calculationEvidence:JSON.stringify({...ev,selectionBasis:"nishitha"})},"independent-monthly-shivaratri-calendar-evidence-mismatch"],
 ]){
  assert.ok(auditDirectOccurrenceCoverage(input,alter(patch),result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason===reason),reason);
 }
});

test("Adyakali prefers complete later Nishitha over partial first but holds two complete nights",()=>{
  const rule=majorFestivalRules.find(r=>r.ruleId==="ordinary-annual-devi-nishita");
  const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const raxaul={name:"Raxaul",latitude:26.9798,longitude:84.8533,elevation:70};
  const koath={name:"Koath",latitude:25.3259,longitude:84.267,elevation:97};
  const tohana={name:"Tohana",latitude:29.7134,longitude:75.9041,elevation:224};
  const assess=(year,location)=>rule.calculate({dailyPanchang:sampleFestivalPanchangDays(
    year,location,(Date.UTC(year,7,1)-Date.UTC(year,0,1))/86400000,45)});
  for(const [year,location,date] of [[2048,pith,"2048-08-31"],[2049,pith,"2049-08-20"],
    [2048,raxaul,"2048-08-31"],[2049,koath,"2049-08-20"]])
    assert.deepEqual(assess(year,location),{date,evidence:"devi-kali-complete-later-nishita"});
  assert.deepEqual(assess(2048,tohana),{});
});

test("Narada complete first Pratipada and Kansa sole early Dashami corroborate local witness cities",()=>{
  const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const khammam={name:"Khammam",latitude:17.2477,longitude:80.1437,elevation:107};
  const narayangarh={name:"Narayangarh",latitude:30.483333,longitude:77.133333,elevation:0};
  const cases=[
    ["देवर्षि नारद जी की जयन्ती",2043,4,"2043-05-24","narada-vriddhi-first-complete-pratipada",[pith,narayangarh]],
    ["कंस वध",2049,10,"2049-11-04","kansa-vadh-skipped-sunrise-dashami-morning-through-sunset",[pith,khammam]]
  ];
  for(const [title,year,month,date,evidence,locations] of cases){
    const rule=majorFestivalRules.find(r=>r.contentKey===title);
    const offset=(Date.UTC(year,month,1)-Date.UTC(year,0,1))/86400000;
    for(const location of locations){
      const dailyPanchang=sampleFestivalPanchangDays(year,location,offset,40);
      assert.deepEqual(rule.calculate({year,dailyPanchang,provenance:{location}}),{date,evidence});
    }
  }
});

test("Proshthapadi Purnima prefers the longer of two partial Aparahnas, not the monthly fast",async()=>{
  const {reviewAnnualShraddha,selectPurnimaShraddhaAparahna}=await import("../scripts/annual-shraddha-evidence.mjs");
  const year=2047,offset=(Date.UTC(year,7,20)-Date.UTC(year,0,1))/86400000;
  for(const location of [
    {name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},
    {name:"Gevrai",latitude:19.254,longitude:75.7502,elevation:465}
  ]){
    const profile=reviewAnnualShraddha({dailyPanchang:sampleFestivalPanchangDays(year,location,offset,70)});
    const row=selectPurnimaShraddhaAparahna(profile);
    assert.equal(row.ritualCandidateDate,"2047-09-03");
    assert.equal(row.reason,"greater-aparahna-overlap");
    assert.ok(row.aparahna.every(w=>w.durationMs>0&&!w.full));
    // A near-tie with neither window complete remains held.
    row.aparahna[1].durationMs=row.aparahna[0].durationMs-60000;
    assert.equal(selectPurnimaShraddhaAparahna(profile),null);
  }
});

test("Dhumavati dual Madhyahna dates follow the sole sunrise recorded in matching calendars",()=>{
  const rule=majorFestivalRules.find(r=>r.contentKey==="श्री धूमावती महाविद्या जयंती");
  const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const cases=[
    [2042,"2042-05-27",[pith,{name:"Proddatur",latitude:14.7502,longitude:78.5481,elevation:158}]],
    [2045,"2045-06-22",[pith]],
    [2049,"2049-06-09",[pith,{name:"Jaffna",latitude:9.6684,longitude:80.0074,elevation:5}]],
    [2050,"2050-05-29",[pith,{name:"Khairagarh",latitude:21.4214,longitude:80.9797,elevation:308}]]
  ];
  for(const [year,date,locations] of cases){
    const offset=(Date.UTC(year,4,1)-Date.UTC(year,0,1))/86400000;
    for(const location of locations)assert.deepEqual(rule.calculate({year,dailyPanchang:
      sampleFestivalPanchangDays(year,location,offset,70)}),{date,evidence:"dhumavati-dual-madhyahna-sole-ashtami-sunrise"});
  }
});

test("Kamala dates remain tied to local Amavasya and not the Diwali clock widget",()=>{
  const rule=majorFestivalRules.find(r=>r.contentKey==="श्री कमला महाविद्या जयंती");
  const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
  const cases=[
    [2046,"2046-10-29","kamala-no-pradosha-later-amavasya-calendar",
      [pith,{name:"Ranaghat",latitude:23.1762,longitude:88.5662,elevation:15}]],
    [2050,"2050-11-14","kamala-dual-pradosha-later-longer",
      [pith,{name:"Jessore",latitude:23.1697,longitude:89.2137,elevation:10}]]
  ];
  for(const [year,date,evidence,locations] of cases){
    const offset=(Date.UTC(year,9,1)-Date.UTC(year,0,1))/86400000;
    for(const location of locations)assert.deepEqual(rule.calculate({year,dailyPanchang:
      sampleFestivalPanchangDays(year,location,offset,60)}),{date,evidence});
  }
});

test("restored Panchami cards match the reference city and keep regional dates local",async()=>{
 const {ordinaryCatalogueRestorations}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
 const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const delhi={name:"Delhi",latitude:28.6139,longitude:77.209,elevation:216};
 const bisauli={name:"Bisauli",latitude:28.2803,longitude:78.9424,elevation:181};
 const jetpur={name:"Jetpur",latitude:21.754,longitude:70.623,elevation:103};
 const pilani={name:"Pilani",latitude:28.3674,longitude:75.6035,elevation:289};
 const cases=[
   [2031,1,"2031-04-26","restored-panchami-first-complete-short-next-morning",[pith,delhi]],
   [2036,1,"2036-04-30","shankara-panchami-skipped-sunrise-full-madhyahna",[pith,bisauli]],
   [2043,0,"2043-03-30","restored-panchami-first-complete-short-next-morning",[pith,jetpur]],
   [2041,0,"2041-03-23","restored-panchami-unique-sunrise",[pith]],
   [2041,0,"2041-03-22","restored-panchami-unique-sunrise",[pilani]]
 ];
 for(const [year,index,date,evidence,locations] of cases){
  const offset=(Date.UTC(year,index?3:2,1)-Date.UTC(year,0,1))/86400000;
  for(const location of locations)assert.deepEqual(ordinaryCatalogueRestorations[index].calculate({
   dailyPanchang:sampleFestivalPanchangDays(year,location,offset,65)}),{date,evidence});
 }
});

test("Hala date uses local sole sunrise or first full Madhyahna without inventing a muhurta", async()=>{
 const {calculateDirectLateDaytime}=await import("../scripts/calculate-direct-late-daytime.mjs");
 const cities=[
  {name:"New Delhi",latitude:28.6139,longitude:77.209,elevation:216,timezone:"Asia/Kolkata"},
  {name:"Varanasi",latitude:25.31668,longitude:83.01041,elevation:86,timezone:"Asia/Kolkata"},
  {name:"Mumbai",latitude:19.076,longitude:72.877,elevation:14,timezone:"Asia/Kolkata"}
 ];
 for(const [year,date,evidence] of [
  [2043,"08-26","hala-sole-later-udaya-calendar-only"],
  [2044,"08-15","hala-sole-later-udaya-calendar-only"],
  [2046,"08-23","hala-sole-later-udaya-calendar-only"],
  [2047,"08-11","hala-local-first-full-udaya-short-second-dawn"],
  [2050,"08-08","hala-verified-nija-before-adhika"]
 ]){
  for(const location of (year===2044?cities.filter(c=>c.name==="Varanasi"):cities)){
   const offset=(Date.UTC(year,7,1)-Date.UTC(year,0,1))/86400000-6;
   const dailyPanchang=sampleFestivalPanchangDays(year,location,offset,70);
   const calc=calculateDirectLateDaytime({annual:{year,location,dailyPanchang},catalogue});
   const hala=calc.automatic.records.filter(r=>r.contentKey==="हलषष्ठी हरछठ");
   assert.deepEqual(hala.map(r=>[r.date,r.calculationEvidence]),[[year+"-"+date,evidence]],location.name+" "+year);
   assert.equal(calc.catalogue.templates.find(t=>t.key===hala[0].contentKey).muhurtaRule,"");
  }
 }
});

test("Vijayadashami chooses the complete Dashami–Shravana Aparahna, not a fixed earlier or later day",()=>{
  const rule=majorFestivalRules.find(r=>r.ruleId==="vijayadashami-aparahna");
  const pith={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650,timezone:"Asia/Kolkata"};
  const delhi={name:"Delhi",latitude:28.65,longitude:77.23,elevation:228,timezone:"Asia/Kolkata"};
  const basis="dharmasindhu-vijaya-dual-aparahna-unique-full-shravana";
  for(const [year,loc,date] of [[2026,pith,"2026-10-20"],[2046,delhi,"2046-10-09"]]){
    const offset=(Date.UTC(year,9,2)-Date.UTC(year,0,1))/86400000;
    assert.deepEqual(rule.calculate({year,dailyPanchang:sampleFestivalPanchangDays(year,loc,offset,23)}),{date,evidence:basis});
  }
});
