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
import {calculateSaraswatiCycle,SARASWATI_SLOTS} from "../scripts/annual-saraswati-cycle.mjs";
import {mergeMonthlySaraswatiCards,saraswatiCardKey} from "../festival-public-scope.mjs";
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


test("Historical Saraswati six-rite cycle is independently calculated from Pithoragarh Panchanga 2026–2030",()=>{
  const audit=[];
  for(let year=2026;year<=2030;year++){
    const source=annual(year);
    assert.equal(source.location?.name,"पिथौरागढ़");
    const calculated=calculateSaraswatiCycle(source.dailyPanchang);
    // Primary-text date-only evidence, not a date override. 2029 now
    // agrees with the legacy card; the 2026 candidate differs and is held.
    if(year===2029)assert.equal(calculated["saraswati-mula-avahana"]?.date,"2029-10-13");
    if(year===2026)assert.equal(calculated["saraswati-mula-avahana"]?.date,"2026-10-17");
    const expectedKeys=["avahana","balidan","puja","south-puja","vidyarambham","visarjana"];
    const computedEvents=SARASWATI_SLOTS.map(([,title,ruleId])=>{
      const candidate=calculated[ruleId];
      assert.ok(candidate?.date,year+" missing calculated Saraswati slot "+ruleId);
      assert.equal(candidate.date.slice(0,4),String(year),year+" wrong-year Saraswati slot "+ruleId);
      return {...candidate,title,calculationStatus:"nakshatra-derived",reviewStatus:"needs-review"};
    });
    assert.deepEqual([...new Set(computedEvents.map(saraswatiCardKey).filter(Boolean))].sort(),expectedKeys,
      year+" must calculate six distinct Saraswati identities");
    const monthly=[9,10].flatMap(month=>{
      const name=year+"-"+String(month).padStart(2,"0")+".json";
      return get("festivals/"+name).events||[];
    });
    const legacy=monthly.filter(row=>saraswatiCardKey(row));
    assert.equal(new Set(legacy.map(row=>row.date+"|"+row.title)).size,legacy.length,"legacy Saraswati cards must not be duplicated: "+year);
    assert.deepEqual(mergeMonthlySaraswatiCards(legacy,[]),legacy,"all existing Saraswati cards/descriptions must remain untouched: "+year);
    const merged=mergeMonthlySaraswatiCards(legacy,computedEvents,true);
    const identities=merged.filter(row=>saraswatiCardKey(row));
    assert.equal(identities.length,6,year+" must merge to six separate Saraswati cards");
    assert.deepEqual(identities.map(saraswatiCardKey).sort(),expectedKeys,year+" merged Saraswati identities");
    for(const old of legacy){
      const kept=identities.find(row=>row.date===old.date&&row.title===old.title);
      assert.ok(kept,year+" lost approved Saraswati card "+old.title);
      for(const field of ["description","category","articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","reviewStatus"])
        assert.equal(kept[field],old[field],year+" changed legacy Saraswati "+field+": "+old.title);
    }
    audit.push({year,calculated,legacy:legacy.map(row=>({date:row.date,title:row.title})),
      merged:identities.map(row=>({date:row.date,title:row.title,identity:saraswatiCardKey(row)}))});
  }
  console.log("HISTORICAL_SARASWATI_PITHORAGARH_AUDIT="+JSON.stringify(audit));
});

test("enumerate the direct annual scopes through 2032 with adjacent Panchanga evidence", {timeout: 240000}, async () => {
  const years = new Map();
  for (let year = 2026; year <= 2031; year++) years.set(year, annual(year));
  // The archived 2031 review predates local eclipse visibility evidence.
  // Use the existing audited eclipse pipeline on the actual observer;
  // never replace the missing flags with an assumed absence of eclipses.
  const {collectLocalEclipseEvidence,attachLocalEclipseEvidence}=await import("../scripts/annual-local-eclipse-evidence.mjs");
  const raw2031=years.get(2031);
  years.set(2031,{...raw2031,dailyPanchang:attachLocalEclipseEvidence(raw2031.dailyPanchang,
    await collectLocalEclipseEvidence(2031,raw2031.location),2031)});
  for (const year of [2032, 2033]) years.set(year, (await generateYear(year)).annualReview);
  const owners = new Map(), transfers = [];
  for (let year = 2026; year <= 2032; year++) {
    const input = {annual: years.get(year), previous: years.get(year - 1), next: years.get(year + 1), catalogue, astronomy};
    const result = calculateDirectAnnualScope(input);
    assert.equal(result.completeYear, false);
    assert.equal(result.publishable, false);
    assert.equal(getHybridFestivalMonth(result, year, 1), null);
    const data = result.calculation;
    assert.ok(data, JSON.stringify(result.issues));
    assertGitaCompanion(result,input.annual);
    assert.equal(result.scopes.length,year<2031?13:16);
    const anant=data.automatic.records.filter(r=>r.ruleId==="anant-bhadrapada-chaturdashi-udaya");
    assert.deepEqual(anant.map(r=>[r.date,r.contentKey,r.hinduTithi]),[[
      year+"-"+["09-25","09-14","09-02","09-21","09-10","09-29","09-18"][year-2026],
      "अनंत चतुर्दशी","भाद्रपद शुक्ल चतुर्दशी"
    ]]);
    const visarjan=assertVisarjanCompanion(data,anant);
    if(year===2031){
      for(const [fields,reason] of [
        [{date:"2031-08-31",selectedDate:"2031-08-31"},"date-outside-independent-occurrence"],
        [{calculationEvidence:"2031:ganesh-chaturthi:ordinary"},"independent-visarjan-companion-mismatch"],
        [{calculationStatus:"unresolved",date:undefined,selectedDate:undefined},"missing-independently-selected-date"]
      ]){
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===visarjan?{...r,...fields}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===visarjan.occurrenceId&&i.reason===reason),reason);
      }
      for(const [fields,reason] of [
        [{date:"2031-08-31",selectedDate:"2031-08-31"},"date-outside-independent-occurrence"],
        [{calculationEvidence:"ordinary-sunrise"},"independent-anant-basis-mismatch"],
        [{calculationStatus:"unresolved",date:undefined,selectedDate:undefined},"missing-independently-selected-date"]
      ]){
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===anant[0]?{...r,...fields}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===anant[0].occurrenceId&&i.reason===reason),reason);
      }
    }
    const haritalika=data.automatic.records.filter(r=>r.ruleId==="haritalika-bhadrapada-tritiya-chaturthi");
    const haritalikaDay=["09-14","09-03","08-22","09-11","08-31","09-19","09-08"][year-2026];
    assert.deepEqual(haritalika.map(r=>[r.date,r.calculationStatus]),[[
      haritalikaDay?year+"-"+haritalikaDay:undefined,haritalikaDay?"selected":"unresolved"
    ]]);
    const gangaur=data.automatic.records.filter(r=>r.ruleId==="gangaur-chaitra-tritiya-chaturthi");
    assert.deepEqual(gangaur.map(r=>[r.date,r.hinduTithi]),[[
      year+"-"+["03-21","04-09","03-29","04-17","04-06","03-26","04-12"][year-2026],
      "चैत्र शुक्ल तृतीया"
    ]]);
    if(year===2031){
      for(const [fields,reason] of [
        [{date:"2031-08-21",selectedDate:"2031-08-21"},"date-outside-independent-occurrence"],
        [{calculationEvidence:"ordinary-sunrise"},"independent-gauri-tritiya-basis-mismatch"],
        [{calculationStatus:"unresolved",date:undefined,selectedDate:undefined},"missing-independently-selected-date"]
      ]){
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===haritalika[0]?{...r,...fields}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===haritalika[0].occurrenceId&&i.reason===reason),reason);
      }
    }
    const gov=data.automatic.records.filter(row=>row.ruleId==="govardhan-kartika-pratipada");
    assert.deepEqual(gov.map(row=>[row.date,row.contentKey,row.hinduTithi]),[[
      year+"-"+["11-10","10-30","10-18","11-06","10-27","11-15","11-03"][year-2026],
      "गोवर्धन पूजा अन्नकूट","कार्तिक शुक्ल प्रतिपदा"
    ]]);
    if(year===2032){
      for(const [fields,reason] of [
        [{date:"2032-11-04",selectedDate:"2032-11-04"},"date-outside-independent-occurrence"],
        [{calculationEvidence:"later-sunrise-clearly-covers-nine-muhurtas"},"independent-govardhan-basis-mismatch"],
        [{calculationStatus:"unresolved",date:undefined,selectedDate:undefined},"missing-independently-selected-date"]
      ]){
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===gov[0]?{...r,...fields}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===gov[0].occurrenceId&&i.reason===reason),reason);
      }
    }
    assert.equal(data.inventory.records.length, result.scopes.reduce((sum, scope) => sum + scope.expected, 0));
    if (year === 2026) assert.equal(result.coverage, null);
    else {
      assert.deepEqual(result.coverage.issues, []);
      assert.equal(result.coverage.expected, data.inventory.records.length);
    }
    for (const key of ["प्रथम श्रावण सोमवार", "विकट संकष्टी चतुर्थी", "महाशिवरात्रि मासिक शिवरात्रि व्रत"])
      assert.equal(data.inventory.records.filter(row => row.contentKey === key).length, 1);
    for (const row of data.automatic.records) {
      assert.ok(!owners.has(row.occurrenceId), "duplicate across years: " + row.occurrenceId);
      owners.set(row.occurrenceId, {year, date: row.date});
    }
    const shraddha=data.automatic.records.filter(row=>row.ruleId==="proshthapadi-purnima-shraddha-aparahna");
    const shraddhaDate=year+"-"+["09-26","09-15","09-03","09-22","09-11","09-30","09-19"][year-2026];
    assert.deepEqual(shraddha.map(row=>row.date),[shraddhaDate]);
    assert.equal(shraddha[0].hinduTithi,"भाद्रपद शुक्ल पूर्णिमा");
    if(year===2029){
      const wrong="2029-09-23";
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(row=>
        row===shraddha[0]?{...row,date:wrong,selectedDate:wrong}:row)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
        i.occurrenceId===shraddha[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    const chaturdashi=data.automatic.records.filter(row=>row.ruleId==="dharmasindhu-chaturdashi-shraddha-aparahna");
    assert.equal(chaturdashi.length,1);
    const chaturdashiRefs=["10-09","09-28","09-17","10-06","09-26","10-14","10-03"];
    const chaturdashiDate=chaturdashiRefs[year-2026];
    assert.equal(chaturdashi[0].date,chaturdashiDate?`${year}-${chaturdashiDate}`:undefined);
    assert.equal(chaturdashi[0].calculationStatus,chaturdashiDate?"selected":"unresolved");
    if(year===2031||year===2032){
      const wrong=year===2031?"2031-10-15":"2032-10-02";
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
        r===chaturdashi[0]?{...r,date:wrong,selectedDate:wrong,calculationStatus:"selected"}:r)}};
      const audit=changed=>auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues;
      assert.ok(audit(altered).some(i=>i.occurrenceId===chaturdashi[0].occurrenceId&&
        i.reason==="date-outside-independent-occurrence"));
      if(year===2031)assert.equal(chaturdashi[0].calculationEvidence,"greater-partial-chaturdashi-aparahna");
      const {occurrenceId,contentKey,ruleId,ruleVersion}=chaturdashi[0];
      const missing={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
        r===chaturdashi[0]?{occurrenceId,contentKey,ruleId,ruleVersion,calculationStatus:"unresolved"}:r)}};
      assert.ok(audit(missing).some(i=>i.occurrenceId===occurrenceId&&i.reason==="missing-independently-selected-date"));
    }
    const magha=data.automatic.records.filter(row=>row.ruleId==="magha-shraddha-nakshatra-aparahna");
    const maghaDate=year+"-"+["10-07","09-27","09-17","10-04","09-25","10-12","10-01"][year-2026];
    assert.deepEqual(magha.map(row=>row.date),[maghaDate]);
    if(year===2029){
      const wrong="2029-10-05";
      const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(row=>
        row===magha[0]?{...row,date:wrong,selectedDate:wrong}:row)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
        i.occurrenceId===magha[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    const nrisimha=data.automatic.records.filter(row=>row.ruleId==="narasimha-jayanti-smarta-review");
    const nrisimhaDate=year+"-"+["04-30","05-18","05-07","05-26","05-16","05-05","05-23"][year-2026];
    assert.equal(nrisimha.length,1);
    assert.equal(nrisimha[0].ruleVersion,"2");
    assert.equal(nrisimha[0].date,nrisimhaDate);
    if(year===2028||year===2029){
      assert.equal(nrisimha[0].calculationEvidence,"dharmasindhu-narasimha-single-day-full-pradosha");
      const wrong=new Date(Date.parse(nrisimhaDate)+86400000).toISOString().slice(0,10);
      const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
        r===nrisimha[0]?{...r,date:wrong,selectedDate:wrong}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
        i.occurrenceId===nrisimha[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    const datta=data.automatic.records.filter(row=>row.contentKey==="दत्तात्रेय जयंती");
    assert.equal(datta.length,1);
    assert.equal(datta[0].ruleId,"dattatreya-margashirsha-purnima-pradosha");
    const dattaDate=year+"-"+["12-23","12-13","12-01","12-20","12-09","12-28","12-16"][year-2026];
    assert.equal(datta[0].calculationStatus,"selected");
    assert.equal(datta[0].date,dattaDate);
    if(year<=2030){
      const current=get(`festivals/${year}-12.json`).events.filter(e=>e.title==="दत्तात्रेय जयंती");
      assert.deepEqual(current.map(e=>e.date),[dattaDate]);
    }
    if(year===2027){
      const wrongDate="2027-12-14";
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
        r===datta[0]?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
        i.occurrenceId===datta[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    // Local Drik pages prove the ordinary day and night-onset variants
    // through 2031; 2032 values are independently calculated controls.
    const rites = [
      ["चैत्र नवरात्र पारण", "chaitra-navratri-dashami-parana", ["03-27","04-15","04-04","04-23","04-13","04-02","04-19"]],
      ["शारदीय नवरात्र पारण", "sharadiya-navratri-dashami-parana", ["10-20","10-09","09-27","10-16","10-06","10-25","10-14"]],
      ["श्री अपराजिता पूजन", "aparajita-vijayadashami-aparahna", [null,"10-09","09-27","10-16","10-06","10-25","10-14"]]
    ];
    for (const [key, ruleId, dates] of rites) {
      const candidates=data.automatic.records.filter(row=>row.contentKey===key);
      assert.equal(candidates.length,1,key);
      const [row]=candidates;
      assert.equal(row.ruleId,ruleId);
      const wanted=dates[year-2026];
      if (wanted) {
        assert.equal(row.date,year+"-"+wanted,key);
        assert.equal(row.calculationStatus,"selected");
      } else {
        // 2026 already has a reviewed card; don't imply a general rule
        // for the two-day overlap in the independent automatic scope.
        assert.equal(row.calculationStatus,"unresolved");
        assert.equal(row.date,undefined);
      }
      if (year===2027) {
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===row?{...r,date:r.date==="2027-04-15"?"2027-04-16":"2027-10-10",selectedDate:r.date==="2027-04-15"?"2027-04-16":"2027-10-10"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    // The original five approved cards and Drik Delhi/Pune list agree.
    // Named regular Magha rite replaces its generic Vinayaka occurrence.
    const maghaGanesh=data.automatic.records.filter(row=>row.ruleId==="vinayaka-chaturthi-madhyahna"&&row.hinduTithi==="माघ शुक्ल चतुर्थी");
    const maghaRef={2026:"2026-01-22",2027:"2027-02-10",2028:"2028-01-30",2029:"2029-01-18",2030:"2030-02-06",2031:"2031-01-26",2032:"2032-02-14"}[year];
    assert.equal(maghaGanesh.length,1);
    assert.equal(maghaGanesh[0].date,maghaRef);
    assert.equal(maghaGanesh[0].contentKey,"गौरी गणेश चतुर्थी गणेश जयंती");
    assert.equal(data.inventory.records.filter(r=>r.contentKey===maghaGanesh[0].contentKey).length,1);
    const maghaTemplate=data.catalogue.templates.find(r=>r.key===maghaGanesh[0].contentKey);
    assert.deepEqual(maghaTemplate,catalogue.templates.find(r=>r.key===maghaGanesh[0].contentKey));
    assert.equal(JSON.parse(maghaGanesh[0].calculationEvidence).selectionBasis,"magha-ganesh-jayanti-unique-madhyahna");
    if(year>=2030)console.log("MAGHA_GANESH_DIRECT="+JSON.stringify({year,rows:maghaGanesh}));
    // Owner's local Pithoragarh Bhai Dooj witnesses, 8 Dec 2026.
    // 2032 Dvitiya begins Nov 4 at 11:44 IST and ends Nov 5 at 11:46:
    // sunrise-only selection would be wrong. The dates are assertions only.
    const yamaRef={2030:"2030-10-28",2031:"2031-11-16",2032:"2032-11-04"}[year];
    if(yamaRef){
      const yama=data.automatic.records.filter(row=>row.contentKey==="भाई दूज");
      assert.equal(yama.length,1);
      assert.equal(yama[0].ruleId,"dharmasindhu-yama-dvitiya");
      assert.equal(yama[0].calculationStatus,"selected");
      assert.equal(yama[0].date,yamaRef);
      assert.equal(data.inventory.records.filter(row=>row.contentKey==="भाई दूज").length,1);
      assert.deepEqual(data.catalogue.templates.find(row=>row.key==="भाई दूज"),catalogue.templates.find(row=>row.key==="भाई दूज"));
      const wrongYama=new Date(Date.parse(yama[0].date)+86400000).toISOString().slice(0,10);
      const tamperedYama={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===yama[0].occurrenceId?{...r,date:wrongYama,selectedDate:wrongYama}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tamperedYama,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===yama[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      console.log("YAMA_DVITIYA_DIRECT="+JSON.stringify({year,rows:yama}));
    }
    const narak=data.automatic.records.filter(r=>r.ruleId==="narak-chaturdashi-abhyanga-date");
    assert.equal(narak.length,1);
    const narakRef={2026:"2026-11-08",2027:"2027-10-28",2028:"2028-10-17",2029:"2029-11-05",2030:"2030-10-26",2031:"2031-11-13"}[year];
    if(narakRef){
      assert.equal(narak[0].date,narakRef);
      assert.equal(narak[0].calculationEvidence,year===2030?"narak-kshaya-abhyanga":"narak-ordinary-abhyanga");
      const template=data.catalogue.templates.find(t=>t.key===narak[0].contentKey);
      assert.equal(template.muhurtaRule,year===2030?"narak-chaturdashi-kshaya-abhyanga":"narak-chaturdashi-abhyanga");
      assert.equal(template.articleUrl,catalogue.templates.find(t=>t.key===narak[0].contentKey).articleUrl);
      assert.equal(data.inventory.records.filter(r=>r.contentKey==="काली चौदस").length,1);
    }
    console.log("NARAK_DIRECT="+JSON.stringify({year,rows:narak}));
    // Owner 2030–2032 app dates and approved earlier cards; no runtime date overrides.
    const chhathRefs={2026:"2026-11-15",2027:"2027-11-04",2028:"2028-10-23",2029:"2029-11-11",2030:"2030-11-01",2031:"2031-11-20",2032:"2032-11-09"};
    const chhath=data.automatic.records.filter(row=>row.contentKey==="छठ पूजा");
    assert.equal(chhath.length,1);
    assert.equal(chhath[0].date,chhathRefs[year]);
    assert.equal(chhath[0].ruleId,"chhath-kartika-unique-udaya");
    assert.equal(data.inventory.records.filter(row=>row.contentKey==="छठ पूजा").length,1);
    assert.deepEqual(data.catalogue.templates.find(row=>row.key==="छठ पूजा"),catalogue.templates.find(row=>row.key==="छठ पूजा"));
    if(year===2030||year===2031){
      const d=years.get(year).dailyPanchang.find(row=>row.date===chhath[0].date);
      assert.ok(Date.parse(d.sunrise)<Date.parse(d.tithiEndTime));
      assert.ok(Date.parse(d.tithiEndTime)<Date.parse(d.sunset),"Arghya remains at sunset even after Shashthi ends");
    }
    if(year>=2030)console.log("CHHATH_DIRECT="+JSON.stringify({year,rows:chhath}));
    // Existing annual partitions and Drik cross-city witnesses, not date inputs.
    const kaliRefs={2030:"2030-10-25",2031:"2031-11-13",2032:"2032-11-01"};
    const devRefs={2030:"2030-11-09",2031:"2031-11-28",2032:"2032-11-16"};
    for(const [key,id,refs] of [
      ["काली चौदस","kali-chaudas-nishita-date",kaliRefs],
      ["कार्तिक पूर्णिमा देव दीपावली","dev-deepawali-pradosha-date",devRefs]
    ]){
      const rows=data.automatic.records.filter(r=>r.contentKey===key);
      assert.equal(rows.length,1);
      assert.equal(rows[0].ruleId,id);
      const template=data.catalogue.templates.find(r=>r.key===key);
      const original=catalogue.templates.find(r=>r.key===key);
      assert.deepEqual(template,key.startsWith("कार्तिक")?{...original,title:"देव दीपावली"}:original);
      if(refs[year]){
        assert.equal(rows[0].date,refs[year]);
        const wrong=new Date(Date.parse(rows[0].date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===rows[0].occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===rows[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    const kojagara=data.automatic.records.filter(r=>r.ruleId==="kojagara-pradosha-nishita-date");
    assert.equal(kojagara.length,1);
    if(year===2027){
      assert.equal(kojagara[0].calculationStatus,"selected");
      assert.equal(kojagara[0].date,"2027-10-14");
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===kojagara[0]?{...r,date:"2027-10-15",selectedDate:"2027-10-15"}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===kojagara[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    // Restore approved monthly names to the same existing physical cycle.
    for(const [month,key,date2030] of [
      ["फाल्गुन","ढुण्ढिराज चतुर्थी","2030-03-08"],
      ["चैत्र","वासुदेव चतुर्थी","2030-04-06"],
      ["श्रावण","दूर्वा गणपति चतुर्थी","2030-08-03"],
      ["कार्तिक","लाभ चतुर्थी","2030-10-30"]
    ]){
      const rows=data.automatic.records.filter(r=>r.ruleId==="vinayaka-chaturthi-madhyahna"&&r.hinduTithi===month+" शुक्ल चतुर्थी");
      // Civil-year ownership can contain zero or two instances of a lunar month.
      for(const row of rows)assert.equal(row.contentKey,key);
      if(rows.length)assert.deepEqual(data.catalogue.templates.find(r=>r.key===key),catalogue.templates.find(r=>r.key===key));
      if(year===2030){
        assert.equal(rows.length,1);
        assert.equal(rows[0].date,date2030);
      }
    }
    // Approved 2026 master/archived cards share the monthly Madhyahna
    // rule. Named regular rites replace, rather than duplicate, generic cards.
    for(const [month,key,reference] of [
      ["वैशाख","संकर्षण चतुर्थी","2026-04-20"],
      ["ज्येष्ठ","प्रद्युम्न चतुर्थी विनायक चतुर्थी","2026-06-18"],
      ["आषाढ़","अनिरुद्ध चतुर्थी","2026-07-17"],
      ["आश्विन","कपर्दीश चतुर्थी","2026-10-14"],
      ["मार्गशीर्ष","कृच्छ्र चतुर्थी","2026-12-13"]
    ]){
      const rows=data.automatic.records.filter(r=>r.ruleId==="vinayaka-chaturthi-madhyahna"&&r.hinduTithi===month+" शुक्ल चतुर्थी");
      for(const row of rows)assert.equal(row.contentKey,key);
      if(rows.length)assert.deepEqual(data.catalogue.templates.find(r=>r.key===key),catalogue.templates.find(r=>r.key===key));
      if(year===2026){
        assert.equal(rows.length,1);
        assert.equal(rows[0].date,reference);
      }
      const selected=rows.filter(r=>r.calculationStatus==="selected");
      if(year>=2030)assert.ok(selected.length>=1,key);
    }
    // Approved adhika cards from two different months use the
    // same physical cycle and the same original Varada template.
    const varada=data.automatic.records.filter(r=>r.ruleId==="vinayaka-chaturthi-madhyahna"&&r.contentKey==="वरद चतुर्थी");
    const adhikaRef={2026:"2026-05-20",2029:"2029-03-19"}[year];
    if(adhikaRef){
      assert.equal(varada.length,1);
      assert.equal(varada[0].date,adhikaRef);
    }
    if(year===2031){
      assert.equal(varada.length,1);
      assert.equal(varada[0].calculationStatus,"selected");
      assert.equal(varada[0].hinduTithi,"अधिक भाद्रपद शुक्ल चतुर्थी");
    }
    for(const row of varada)if(row.calculationStatus==="selected")assert.ok(row.hinduTithi.startsWith("अधिक "));
    if(varada.length)assert.deepEqual(data.catalogue.templates.find(r=>r.key==="वरद चतुर्थी"),catalogue.templates.find(r=>r.key==="वरद चतुर्थी"));
    assert.ok(!data.automatic.records.some(r=>r.contentKey==="अधिक विनायक चतुर्थी"));
    const ganesh=data.automatic.records.filter(row=>row.ruleId==="ganesh-chaturthi-madhyahna");
    assert.equal(ganesh.length,1);
    assert.equal(ganesh[0].contentKey,"श्री गणेश चतुर्थी सिद्धिविनायक चतुर्थी गणेश जयंती");
    // Existing approved 2026–2030 archive and Drik Delhi/Allahabad
    // year lists. Local Pithoragarh Madhyahna is calculated independently.
    const ganeshRef={2026:"2026-09-14",2027:"2027-09-04",2028:"2028-08-23",2029:"2029-09-11",2030:"2030-09-01",2031:"2031-09-20",2032:"2032-09-08"}[year];
    if(year<=2031||ganesh[0].calculationStatus==="selected")assert.equal(ganesh[0].date,ganeshRef);
    if(year>=2030)console.log("GANESH_DIRECT="+JSON.stringify({year,rows:ganesh}));
    const matsya=data.automatic.records.filter(row=>row.contentKey==="श्री मत्स्य अवतार जयन्ती");
    assert.equal(matsya.length,1);
    assert.equal(matsya[0].ruleId,"matsya-jayanti-aparahna");
    // The historical duplicate is reconciled by the guarded local rule.
    assert.equal(matsya[0].ruleVersion,"2");
    const matsyaRef={2026:"2026-03-21",2027:"2027-04-09",2028:"2028-03-29",2029:"2029-04-16",2030:"2030-04-05",2031:"2031-03-25",2032:"2032-04-12"}[year];
    if(matsyaRef)assert.equal(matsya[0].date,matsyaRef,"Matsya local Aparahna and reconciled reference");
    if(year===2028){
      assert.equal(matsya[0].calculationStatus,"selected");
      const guessed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
        r.occurrenceId===matsya[0].occurrenceId?{...r,date:"2028-03-28",selectedDate:"2028-03-28",calculationStatus:"selected"}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,guessed,result.adjacentOccurrences).issues.some(i=>
        i.occurrenceId===matsya[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    if(year>=2030)console.log("MATSYA_DIRECT="+JSON.stringify({year,rows:matsya}));
    const navratri=data.automatic.records.filter(row=>row.ruleId==="navratri-unique-udaya");
    assert.equal(navratri.length,17);
    assert.equal(new Set(navratri.map(row=>row.contentKey)).size,17);
    // Distinct orthographic aliases of Chandraghanta must never duplicate the rite.
    assert.ok(!navratri.some(row=>row.contentKey==="शारदीय नवरात्र तृतीया माँ चन्द्रघण्टा"));
    const sharadSaptami = navratri.find(row => row.contentKey === "शारदीय नवरात्र सप्तमी माँ कालरात्रि");
    if(year===2026)assert.equal(sharadSaptami.date,undefined);
    if(year===2029){
      const chaitra=navratri.find(r=>r.contentKey==="चैत्र नवरात्रि प्रारंभ");
      assert.deepEqual([chaitra.date,chaitra.calculationEvidence],
        ["2029-04-14","navratri-unique-regular-sunrise-ghata-window"]);
      assert.deepEqual([sharadSaptami.date,sharadSaptami.calculationEvidence],
        ["2029-10-13","sharad-saptami-between-sunrises-kalaratri-calendar"]);
    }
    if(year===2031){
      // Drik Ghatasthapana, Pithoragarh (geoname-id=1259503), year=2031.
      for(const [key,date,basis] of [
        ["माघ गुप्त नवरात्र प्रारम्भ","2031-01-23","magha-skipped-pratipada-abhijit"],
        ["आषाढ़ गुप्त नवरात्र प्रारम्भ शैलपुत्री पूजन","2031-06-20","ashadha-repeated-pratipada-first-sunrise-ghata"]
      ]){
        const row=navratri.find(r=>r.contentKey===key);
        assert.equal(row.date,date);
        assert.equal(row.calculationEvidence,basis);
        assert.equal(row.ruleVersion,key.startsWith("आषाढ़")?"3":"2");
      }
    }
    if(year===2030){
      // Approved Pithoragarh cards, April and October 2030.
      const pithoragarhReferences = {
        "नवरात्रि सप्तम कालरात्रि महासप्तमी": "2030-04-10",
        "चैत्र नवरात्र नवमी सिद्धिदात्री पूजन": "2030-04-12",
        "शारदीय नवरात्र सप्तमी माँ कालरात्रि": "2030-10-03"
      };
      for (const [key, date] of Object.entries(pithoragarhReferences))
        assert.equal(navratri.find(row => row.contentKey === key)?.date, date, key);
      // New Delhi Drik comparison only; runtime does not consume these dates.
      const references={...pithoragarhReferences,"माघ गुप्त नवरात्र प्रारम्भ":"2030-02-03","चैत्र नवरात्रि प्रारंभ":"2030-04-03",
        "आषाढ़ गुप्त नवरात्र प्रारम्भ शैलपुत्री पूजन":"2030-07-01","शारदीय नवरात्र प्रारम्भ":"2030-09-28",
        "नवरात्रि द्वितीय ब्रह्मचारिणी":"2030-04-04","नवरात्रि तृतीय चन्द्रघंटा":"2030-04-06",
        "नवरात्रि चतुर्थ कूष्माण्डा":"2030-04-07","नवरात्रि पंचम स्कन्दमाता":"2030-04-08","नवरात्रि षष्ठ कात्यायनी":"2030-04-09",
        "शारदीय नवरात्र द्वितीया माँ ब्रह्मचारिणी":"2030-09-29","शारदीय नवरात्र तृतीया माँ चन्द्रघंटा":"2030-09-30",
        "शारदीय नवरात्र चतुर्थी माँ कूष्माण्डा":"2030-09-30","शारदीय नवरात्र पंचमी माँ स्कन्दमाता":"2030-10-01",
        "शारदीय नवरात्र षष्ठी माँ कात्यायनी":"2030-10-02"};
      for(const row of navratri)if(row.calculationStatus==="selected")assert.equal(row.date,references[row.contentKey],row.contentKey);
      for(const key of ["माघ गुप्त नवरात्र प्रारम्भ","चैत्र नवरात्रि प्रारंभ","आषाढ़ गुप्त नवरात्र प्रारम्भ शैलपुत्री पूजन","शारदीय नवरात्र प्रारम्भ"])
        assert.equal(navratri.find(row=>row.contentKey===key)?.date,references[key],key+" requires actual selection");
    }
    // Cross-city Drik calendar comparisons plus independently computed
    // local tithi geometry (not copied dates).
    const worshipRefs={2030:[
      ["नवरात्रि द्वितीय ब्रह्मचारिणी","2030-04-04","chaitra-dwitiya-first-complete-sunrise-day"],
      ["शारदीय नवरात्र चतुर्थी माँ कूष्माण्डा","2030-09-30","sharad-skipped-worship-tithi-full-madhyahna"]
    ],2031:[
      ["शारदीय नवरात्र षष्ठी माँ कात्यायनी","2031-10-21","sharad-skipped-worship-tithi-full-madhyahna"]
    ],2032:[
      ["नवरात्रि द्वितीय ब्रह्मचारिणी","2032-04-11","chaitra-skipped-dwitiya-full-madhyahna"],
      ["नवरात्रि षष्ठ कात्यायनी","2032-04-15","chaitra-shashthi-first-complete-sunrise-day"]
    ]}[year]??[];
    for(const [key,date,evidence] of worshipRefs){
      const row=navratri.find(r=>r.contentKey===key);
      assert.equal(row.date,date,key);
      assert.equal(row.calculationEvidence,evidence);
      assert.equal(row.ruleVersion,"2");
    }
    if(year===2032){
      // Owner's Pithoragarh Hindu Calendar screenshots: Apr 11 Dwitiya
      // worship; Apr 15 Shashthi worship; Apr 16 has no separate worship.
      // These dates are test witnesses, never inputs to the calculator.
      assert.equal(navratri.filter(r=>r.contentKey==="नवरात्रि द्वितीय ब्रह्मचारिणी").length,1);
      assert.equal(navratri.filter(r=>r.contentKey==="नवरात्रि षष्ठ कात्यायनी").length,1);
      const row=navratri.find(r=>r.contentKey==="नवरात्रि षष्ठ कात्यायनी");
      const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:"2032-04-16",selectedDate:"2032-04-16"}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    if(year>=2030)console.log("NAVRATRI_DIRECT="+JSON.stringify({year,rows:navratri}));
    const gupt=data.automatic.records.filter(r=>r.ruleId==="ashadha-gupt-navratri-worship-udaya");
    const guptKeys=["गुप्त नवरात्र द्वितीया ब्रह्मचारिणी","गुप्त नवरात्र तृतीया चन्द्रघंटा","गुप्त नवरात्र पंचमी स्कन्दमाता","गुप्त नवरात्र षष्ठी कात्यायनी","गुप्त नवरात्र सप्तमी कालरात्रि","गुप्त नवरात्र अष्टमी महागौरी","गुप्त नवरात्र नवमी सिद्धिदात्री"];
    assert.equal(gupt.length,guptKeys.length+1);
    const guptRefs={
      2026:["2026-07-16","2026-07-17","2026-07-18","2026-07-19"],
      2027:["2027-07-05","2027-07-06","2027-07-08","2027-07-09"],
      2028:["2028-06-24","2028-06-25","2028-06-27","2028-06-28"],
      2029:["2029-07-13","2029-07-14","2029-07-16","2029-07-17"],
      2030:["2030-07-02","2030-07-04","2030-07-06","2030-07-07"],
      2031:["2031-06-22","2031-06-23","2031-06-25","2031-06-26"]
    }[year];
    for(const [i,key] of guptKeys.entries()){
      const row=gupt.find(r=>r.contentKey===key);
      assert.ok(row);
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===key),catalogue.templates.find(t=>t.key===key));
      if(guptRefs&&i<4){
        assert.equal(row.date,guptRefs[i],key);
        assert.equal(row.calculationEvidence,year===2030&&i===0?"ashadha-gupt-dwitiya-first-complete-sunrise":"ashadha-gupt-worship-unique-udaya");
        if(result.coverage){
          const wrong=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
          const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,date:wrong,selectedDate:wrong}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        }
      }
    }
    // Pithoragarh Drik app evidence supplied 9 Dec 2026: 8 July
    // Saptami sunrise + skipped Ashtami; 9 July Navami.
    const laterRefs={2026:["2026-07-20","2026-07-21",null],2027:["2027-07-10","2027-07-11","2027-07-12"],
      2028:["2028-06-29","2028-06-29","2028-06-30"],2029:["2029-07-18","2029-07-19","2029-07-19"],
      2030:["2030-07-08","2030-07-08","2030-07-09"],2031:["2031-06-27","2031-06-28","2031-06-29"]}[year];
    if(laterRefs)for(const [i,expected] of laterRefs.entries()){
      if(!expected)continue;
      const row=gupt.find(r=>r.contentKey===guptKeys[i+4]);
      assert.equal(row.date,expected,row.contentKey);
      if(year===2030&&i===1)assert.equal(row.calculationEvidence,"ashadha-gupt-skipped-worship-preceding-sunrise");
      if(result.coverage){
        const wrong=new Date(Date.parse(row.date)-86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    const chaturthi=gupt.find(r=>r.contentKey==="गुप्त नवरात्र तृतीया क्षय चतुर्थी कूष्माण्डा");
    assert.ok(chaturthi);
    const chaturthiRefs={2026:"2026-07-17",2027:"2027-07-07",2028:"2028-06-26",2029:"2029-07-15",2030:"2030-07-05",2031:"2031-06-24"};
    if(chaturthiRefs[year])assert.equal(chaturthi.date,chaturthiRefs[year]);
    const chaturthiCard=data.catalogue.templates.find(t=>t.key===chaturthi.contentKey);
    assert.equal(chaturthiCard.title,"गुप्त नवरात्र चतुर्थी — माँ कूष्माण्डा");
    assert.equal(chaturthiCard.articleUrl,catalogue.templates.find(t=>t.key===chaturthi.contentKey).articleUrl);
    const parana=data.automatic.records.filter(r=>r.ruleId==="ashadha-gupta-dashami-parana");
    assert.equal(parana.length,1);
    const paranaRefs={2026:"2026-07-23",2027:"2027-07-12",2028:"2028-07-01",2029:"2029-07-20",2030:"2030-07-10",2031:"2031-06-29"};
    if(paranaRefs[year]){
      assert.equal(parana[0].date,paranaRefs[year]);
      assert.equal(parana[0].calculationStatus,"selected");
      const ev=JSON.parse(parana[0].calculationEvidence);
      assert.ok(Date.parse(ev.paranaStart)>=Date.parse(ev.navamiEnd));
      assert.ok(Date.parse(ev.paranaStart)<Date.parse(ev.dashamiEnd));
      const reference={2027:"2027-07-12T11:40:00+05:30",2031:"2031-06-29T17:14:00+05:30"}[year];
      if(reference){
        assert.equal(ev.navamiWorshipDate,paranaRefs[year]);
        assert.ok(Math.abs(Date.parse(ev.paranaStart)-Date.parse(reference))<=120000,JSON.stringify(ev));
      }
      if(result.coverage){
        const wrong=new Date(Date.parse(parana[0].date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===parana[0]?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===parana[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    console.log("ASHADHA_GUPT_DIRECT="+JSON.stringify({year,rows:gupt,parana}));
    const ordinary=data.automatic.records.filter(r=>r.ruleId.startsWith("ordinary-annual-")||r.ruleId==="independence-day-civil-date");
    const shakambhari=ordinary.filter(r=>r.ruleId==="ordinary-annual-shakambhari-purnima");
    const pausha=data.automatic.records.filter(r=>r.ruleId==="purnima-general-udaya-review"&&r.contentKey==="पौष पूर्णिमा");
    assert.deepEqual(shakambhari.map(r=>[r.calculationStatus,r.date??null]).sort(),pausha.map(r=>[r.calculationStatus,r.date??null]).sort());
    assert.ok(shakambhari.every(r=>r.contentKey==="श्री शाकंभरी माता जयंती"));
    const shakambhariRefs={2026:["2026-01-03"],2027:["2027-01-22"],2028:["2028-01-12","2028-12-31"],2029:[],2030:["2030-01-19"],2031:["2031-01-08"]}[year];
    if(shakambhariRefs)assert.deepEqual(shakambhari.map(r=>r.date).sort(),shakambhariRefs);
    assert.equal(ordinary.length,36+shakambhari.length);
    const verified=[
      ["सीता नवमी जानकी नवमी","ordinary-annual-madhyahna",[
        "2026-04-25","2027-05-14","2028-05-03","2029-05-22","2030-05-11","2031-05-01","2032-05-18"]],
      ["यमुना छठ यमुना जयंती","ordinary-annual-udaya",[
        "2026-03-24","2027-04-12","2028-04-01","2029-04-20","2030-04-09","2031-03-29","2032-04-15"]],
      ["हरियाली तीज","ordinary-annual-udaya",[
        "2026-08-15","2027-08-04","2028-07-24","2029-08-12","2030-08-02","2031-07-22","2032-08-09"]]
    ];
    for(const [key,rule,dates] of verified){
      const [row,...duplicates]=ordinary.filter(r=>r.contentKey===key);
      assert.equal(duplicates.length,0,key);
      assert.equal(row.ruleId,rule,key);
      assert.equal(row.ruleVersion,"2",key);
      assert.equal(row.date??null,dates[year-2026],key+" "+year);
      if(year===2032&&key==="यमुना छठ यमुना जयंती"){
        assert.equal(row.calculationEvidence,"yamuna-vriddhi-full-first-morning-short-second");
        const rule=majorFestivalRules.find(r=>r.contentKey===key);
        const day="2032-04-16", daily=years.get(year).dailyPanchang;
        assert.equal(rule.calculate({dailyPanchang:daily.filter(d=>d.date!==day)}).date,undefined);
        // A full first morning does not decide a genuinely long second
        // morning. Keep the tithi partition contiguous when extending it.
        const longer=daily.map(d=>{
          if(d.date!==day)return d;
          const [shashthi,saptami,...rest]=d.tithiIntervals;
          const end=new Date(Date.parse(d.sunrise)+7200000).toISOString();
          return {...d,tithiIntervals:[{...shashthi,endTime:end},{...saptami,startTime:end},...rest]};
        });
        assert.equal(rule.calculate({dailyPanchang:longer}).date,undefined);
      }
      if(year===2027&&key==="हरियाली तीज"){
        assert.equal(row.calculationEvidence,"hariyali-teej-kshaya-one-day-full-madhyahna");
        const rule=majorFestivalRules.find(r=>r.contentKey===key);
        const daily=years.get(year).dailyPanchang.filter(d=>d.date!=="2027-08-05");
        assert.equal(rule.calculate({dailyPanchang:daily}).date,undefined);
      }
      assert.deepEqual(data.catalogue.templates.find(r=>r.key===key),catalogue.templates.find(r=>r.key===key),key);
      if(result.coverage){
        const changed=data.automatic.records.map(r=>r===row?{
          ...r,calculationStatus:"selected",
          date:row.date?new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10):year+(key==="हरियाली तीज"?"-08-04":"-04-15"),
          selectedDate:row.date?new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10):year+(key==="हरियाली तीज"?"-08-04":"-04-15")
        }:r);
        assert.ok(auditDirectOccurrenceCoverage(input,{...data,automatic:{...data.automatic,records:changed}},
          result.adjacentOccurrences).issues.some(issue=>issue.occurrenceId===row.occurrenceId),key);
      }
    }
    const jagaddhatri=ordinary.filter(r=>r.contentKey==="जगद्धात्री पूजा");
    assert.equal(jagaddhatri.length,1);
    if(year===2027){assert.equal(jagaddhatri[0].calculationStatus,"selected");assert.equal(jagaddhatri[0].date,"2027-11-07");}
    const otherDeviRefs={
      2026:["2026-03-26","2026-09-23","2026-09-04","2026-11-08"],
      2027:["2027-04-14","2027-09-12","2027-08-24","2027-10-29"],
      2028:["2028-04-03","2028-08-31","2028-08-13","2028-10-17"],
      2029:["2029-04-22","2029-09-19","2029-08-31","2029-11-05"],
      2030:["2030-04-12","2030-09-09","2030-08-20","2030-10-26"],
      2031:["2031-04-01",null,null,null]
    }[year]||[];
    const otherDeviKeys=["श्री तारा महाविद्या जयंती","श्री भुवनेश्वरी महाविद्या जयंती","श्री काली आद्याकाली महाविद्या जयंती","श्री कमला महाविद्या जयंती"];
    for(const [i,key] of otherDeviKeys.entries()){
      const row=ordinary.find(r=>r.contentKey===key);
      assert.ok(row,key);
      if(otherDeviRefs[i]){
        assert.equal(row.calculationStatus,"selected",key);
        assert.equal(row.date,otherDeviRefs[i],key);
      }
    }
    // Owner-confirmed dedicated Pithoragarh Tara Jayanti reference: 2030 Apr 12;
    // Navami Apr 11 21:00 to Apr 12 21:33 IST. Assert selected status above.
    const deviPurnimaRefs={
      2026:["2026-02-01","2026-03-03","2026-12-23"],
      2027:["2027-02-20","2027-03-22","2027-12-13"],
      2028:["2028-02-10","2028-03-11","2028-12-01"], // Owner verified Pithoragarh dedicated Lakshmi page; Purnima ends 06:35 IST.
      2031:[null,"2031-03-09","2031-12-28"],
      2032:["2032-02-26",null,null]
    }[year]||[];
    for(const [i,[key,month]] of [
      ["श्री षोडशी महाविद्या जयंती","माघ"],
      ["श्री महालक्ष्मी जयंती","फाल्गुन"],
      ["श्री त्रिपुरभैरवी महाविद्या जयंती","मार्गशीर्ष"]
    ].entries()){
      const row=ordinary.find(r=>r.contentKey===key);
      const full=data.automatic.records.find(r=>r.ruleId==="purnima-general-udaya-review"&&r.hinduTithi===month+" शुक्ल पूर्णिमा");
      assert.ok(row&&full,key);
      assert.equal(row.calculationStatus,full.calculationStatus,key);
      if(full.calculationStatus==="selected")assert.equal(row.date,full.date,key);
      if(deviPurnimaRefs[i]){
        assert.equal(row.calculationStatus,"selected",key);
        assert.equal(row.date,deviPurnimaRefs[i],key);
      }
    }
    const independentDeviRefs={2026:["2026-12-23","2026-08-28"],2027:["2027-12-13","2027-08-17"],2028:["2028-12-01","2028-08-05"],2029:["2029-12-20","2029-08-24"],2030:["2030-12-09","2030-08-13"]}[year]||[];
    for(const [i,[key,month]] of [
    ["श्री अन्नपूर्णा जयंती","मार्गशीर्ष"],
    ["श्री गायत्री जयन्ती","श्रावण"]
    ].entries()){
      const row=ordinary.find(r=>r.contentKey===key);
      const full=data.automatic.records.find(r=>r.ruleId==="purnima-general-udaya-review"&&r.hinduTithi===month+" शुक्ल पूर्णिमा");
      assert.ok(row&&full,key);
      assert.equal(row.calculationStatus,full.calculationStatus,key);
      if(full.calculationStatus==="selected")assert.equal(row.date,full.date,key);
      if(independentDeviRefs[i]){assert.equal(row.calculationStatus,"selected",key);assert.equal(row.date,independentDeviRefs[i],key);}
    }
    const bala=ordinary.find(r=>r.contentKey==="श्री बाला त्रिपुरसुंदरी जयंती");
    assert.ok(bala);
    const balaRef={2026:"2026-12-07",2027:"2027-11-27",2028:"2028-11-15",2029:"2029-12-04",2030:"2030-11-24",2031:"2031-12-13"}[year];
    if(balaRef){assert.equal(bala.calculationStatus,"selected");assert.equal(bala.date,balaRef);}
    const mahavidyaRefs={
      2026:["2026-04-30","2026-06-22"],
      2027:["2027-05-18","2027-06-11"],
      2028:["2028-05-07","2028-05-31"],
      2029:["2029-05-26","2029-06-19"],
      2030:["2030-05-16","2030-06-09"],
      2031:["2031-05-05","2031-05-29"]
    }[year];
    if(mahavidyaRefs)for(const [i,key] of ["श्री छिन्नमस्ता महाविद्या जयंती","श्री धूमावती महाविद्या जयंती"].entries()){
      const row=ordinary.find(r=>r.contentKey===key);
      assert.ok(row,key);
      if(mahavidyaRefs[i]){
        assert.equal(row.calculationStatus,"selected",key);
        assert.equal(row.date,mahavidyaRefs[i],key);
      }
    }
    assert.equal(new Set(ordinary.map(r=>r.contentKey)).size,36+Number(shakambhari.length>0));
    // Pithoragarh historical approved cards and unique local sunrise
    // witnesses, with Drik ordinary dates including 2030/2031 cross-check.
    const jayantiRefs={
      2026:["2026-05-02","2026-05-16"],
      2027:["2027-05-21","2027-06-04"],
      2028:["2028-05-09","2028-05-24"],
      2029:["2029-05-28","2029-06-12"],
      2030:["2030-05-18","2030-06-01"],
      2031:["2031-05-08","2031-05-21"]
    }[year];
    if(jayantiRefs)for(const [i,key] of ["देवर्षि नारद जी की जयन्ती","श्री शनि जयन्ती"].entries()){
      const row=ordinary.find(r=>r.contentKey===key);
      assert.equal(row?.calculationStatus,"selected",key);
      assert.equal(row?.date,jayantiRefs[i],key);
    }
    // Recomputed approved local 2026–2030 cards, not date overrides.
    const batchTwoRefs={
      2026:{"लाभ पंचमी":"2026-11-14","कंस वध":"2026-11-20","श्री बगलामुखी महाविद्या जयन्ती":"2026-04-24"},
      2027:{"लाभ पंचमी":"2027-11-03","कंस वध":"2027-11-08"},
      2028:{"लाभ पंचमी":"2028-10-22","कंस वध":"2028-10-27","श्री बगलामुखी महाविद्या जयन्ती":"2028-05-02"},
      2029:{"कंस वध":"2029-11-15","श्री बगलामुखी महाविद्या जयन्ती":"2029-05-21"},
      2030:{"लाभ पंचमी":"2030-10-31","कंस वध":"2030-11-04"}
    }[year]||{};
    for(const [key,date] of Object.entries(batchTwoRefs)){
      const row=ordinary.find(r=>r.contentKey===key);
      assert.equal(row?.calculationStatus,"selected",key);
      assert.equal(row?.date,date,key);
    }
    const references={
      2026:{"नर्मदा जयंती":"2026-01-25","यशोदा जयन्ती":"2026-02-07","शबरी जयंती":"2026-02-08","गोस्वामी तुलसीदास जयंती":"2026-08-19","ललिता सप्तमी":"2026-09-18","गोपाष्टमी":"2026-11-17","विवाह पंचमी":"2026-12-14","गंगा सप्तमी":"2026-04-23","ऋषि पंचमी":"2026-09-15"},
      2027:{"नर्मदा जयंती":"2027-02-13","गोस्वामी तुलसीदास जयंती":"2027-08-08","ललिता सप्तमी":"2027-09-07","गोपाष्टमी":"2027-11-06","विवाह पंचमी":"2027-12-03","गंगा सप्तमी":"2027-05-12","ऋषि पंचमी":"2027-09-04"},
      2028:{"नर्मदा जयंती":"2028-02-03","गोस्वामी तुलसीदास जयंती":"2028-07-28","ललिता सप्तमी":"2028-08-26","गोपाष्टमी":"2028-10-25","विवाह पंचमी":"2028-11-21","गंगा सप्तमी":"2028-05-01","ऋषि पंचमी":"2028-08-24"},
      2029:{"नर्मदा जयंती":"2029-01-22","गोस्वामी तुलसीदास जयंती":"2029-08-16","गोपाष्टमी":"2029-11-13","विवाह पंचमी":"2029-12-10","गंगा सप्तमी":"2029-05-20","ऋषि पंचमी":"2029-09-12"},
      2030:{"नर्मदा जयंती":"2030-02-09","शबरी जयंती":"2030-02-24","गोस्वामी तुलसीदास जयंती":"2030-08-06","ललिता सप्तमी":"2030-09-04","गोपाष्टमी":"2030-11-02","विवाह पंचमी":"2030-11-29","गंगा सप्तमी":"2030-05-09","ऋषि पंचमी":"2030-09-02"}
    }[year]||{};
    for(const row of ordinary){
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===row.contentKey),catalogue.templates.find(t=>t.key===row.contentKey));
      if(row.contentKey==="स्वतंत्रता दिवस")assert.equal(row.date,year+"-08-15");
      if(references[row.contentKey]&&row.calculationStatus==="selected")assert.equal(row.date,references[row.contentKey],row.contentKey);
      if(result.coverage&&row.calculationStatus==="selected"){
        // Keep tampered date within the year to exercise the occurrence mismatch.
        const wrong=new Date(Date.parse(row.date)+(row.date.endsWith("-12-31")?-1:1)*86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===row?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    // Earlier-day Madhyahna precedence is mandatory, not a conditional
    // assertion on the subset which the resolver happened to select.
    const madhyahnaRefs={2027:{"ऋषि पंचमी":"2027-09-04"},2031:{"गंगा सप्तमी":"2031-04-28"}}[year]||{};
    for(const [key,date] of Object.entries(madhyahnaRefs)){
      const row=ordinary.find(r=>r.contentKey===key);
      assert.equal(row?.calculationStatus,"selected",key);
      assert.equal(row?.date,date,key);
    }
    if(year===2032)assert.equal(ordinary.find(r=>r.contentKey==="ऋषि पंचमी")?.calculationStatus,"selected");
    console.log("ORDINARY_ANNUAL_BATCH="+JSON.stringify({year,rows:ordinary}));
    transfers.push(...result.adjacentOccurrences);
    // Owner supplied exact Pithoragarh Drik records, 6 Dec 2026.
    const ramaRef={2029:"2029-04-23",2030:"2030-04-12",2031:"2031-04-01"}[year];
    const vamanaRef={2027:"2027-09-12",2030:"2030-09-08",2031:"2031-09-27",2032:"2032-09-16"}[year];
    if(ramaRef)assert.equal(data.automatic.records.find(r=>r.contentKey==="श्रीरामनवमी स्मार्त")?.date,ramaRef);
    if(vamanaRef)assert.equal(data.automatic.records.find(r=>r.contentKey==="श्री वामनावतार भगवान का प्राकट्य")?.date,vamanaRef);
    if(year===2032){
      const rama=data.automatic.records.find(r=>r.contentKey==="श्रीरामनवमी स्मार्त");
      if(rama.calculationStatus==="selected")assert.equal(rama.date,"2032-04-19"); // Drik Palanpur reference, not local
    }
    // Local Pithoragarh Diwali list, and Delhi/Khatima Dhanteras
    // comparison; independently computed local Pradosha geometry.
    const eveningRefs={2030:["2030-10-24","2030-10-26"],2031:["2031-11-12","2031-11-14"],2032:["2032-10-31","2032-11-02"]}[year];
    const eveningKeys=["धनतेरस धन्वन्तरि जयंती","दीपावली लक्ष्मी पूजन"];
    for(const [i,key] of eveningKeys.entries()){
      const rows=data.automatic.records.filter(r=>r.contentKey===key);
      assert.equal(rows.length,1,key);
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===key),catalogue.templates.find(t=>t.key===key));
      if(eveningRefs){
        const row=rows[0];
        assert.equal(row.calculationStatus,"selected",key);
        assert.equal(row.date,eveningRefs[i],key);
        const wrongDate=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
        const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(x=>x.occurrenceId===row.occurrenceId&&x.reason==="date-outside-independent-occurrence"));
      }
    }
    const saraswatiAnnual=data.automatic.records.filter(r=>r.ruleId.startsWith("saraswati-"));
    assert.equal(saraswatiAnnual.length,6);
    console.log("SARASWATI_LEGACY_COMPARISON="+JSON.stringify({year,rows:saraswatiAnnual}));
    const vasantKey="वसंत पंचमी श्री पंचमी सरस्वती पूजन";
    const vasantRows=data.automatic.records.filter(r=>r.contentKey===vasantKey);
    assert.equal(vasantRows.length,1);
    assert.deepEqual(data.catalogue.templates.find(t=>t.key===vasantKey),catalogue.templates.find(t=>t.key===vasantKey));
    const vasantRef={2028:"2028-01-31",2031:"2031-01-27",2032:"2032-02-15"}[year];
    if(vasantRef){
      const row=vasantRows[0];
      assert.equal(row.calculationStatus,"selected");
      assert.equal(row.date,vasantRef);
      const wrongDate=new Date(Date.parse(vasantRef)+86400000).toISOString().slice(0,10);
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    const holiKeys=["होलिका दहन","धुलण्डी रंगवाली होली"];
    const holiRows=holiKeys.map(key=>data.automatic.records.filter(r=>r.contentKey===key));
    for(const [i,rows] of holiRows.entries()){
      assert.equal(rows.length,1,holiKeys[i]);
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===holiKeys[i]),catalogue.templates.find(t=>t.key===holiKeys[i]));
    }
    const [dahan,rang]=holiRows.map(rows=>rows[0]);
    assert.equal(rang.calculationStatus,dahan.calculationStatus);
    if(dahan.calculationStatus==="selected")
      assert.equal(rang.date,new Date(Date.parse(dahan.date)+86400000).toISOString().slice(0,10));
    const holiRefs={2031:["2031-03-08","2031-03-09"],2032:["2032-03-26","2032-03-27"]}[year];
    if(holiRefs){
      for(const [i,row] of [dahan,rang].entries()){
        assert.equal(row.calculationStatus,"selected");
        assert.equal(row.date,holiRefs[i]);
        const wrongDate=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    const radhaKey="राधाष्टमी | श्री राधा जयन्ती";
    const radhaRows=data.automatic.records.filter(r=>r.contentKey===radhaKey);
    assert.equal(radhaRows.length,1);
    assert.deepEqual(data.catalogue.templates.find(t=>t.key===radhaKey),catalogue.templates.find(t=>t.key===radhaKey));
    const radhaRef={2030:"2030-09-05",2031:"2031-09-24",2032:"2032-09-13"}[year];
    if(radhaRef){
      const row=radhaRows[0];
      // Owner's Pithoragarh app witnesses, 8 Dec 2026.
      // 2032 has two partial Madhyahna overlaps; the later day is
      // the sole Ashtami sunrise, not a hardcoded date override.
      assert.equal(row.calculationStatus,"selected");
      if(year===2032)assert.equal(row.calculationEvidence,"shukla-ashtami-para-dual-partial-madhyahna");
      {
        assert.equal(row.date,radhaRef);
        const wrongDate=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      console.log("RADHASHTAMI_DIRECT="+JSON.stringify({year,row}));
    }
    const rakshaKey="रक्षाबंधन श्रावण पूर्णिमा";
    const rakshaRows=data.automatic.records.filter(r=>r.contentKey===rakshaKey);
    assert.equal(rakshaRows.length,1);
    assert.deepEqual(data.catalogue.templates.find(t=>t.key===rakshaKey),catalogue.templates.find(t=>t.key===rakshaKey));
    const rakshaRef={2030:"2030-08-13",2031:"2031-08-02",2032:"2032-08-20"}[year];
    if(rakshaRef){
      const row=rakshaRows[0];
      assert.equal(row.calculationStatus,"selected",rakshaKey);
      assert.equal(row.date,rakshaRef);
      assert.equal(row.calculationEvidence,year===2030?"dharmasindhu-three-muhurta-udaya":"dharmasindhu-short-udaya-prior-day");
      const wrongDate=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrongDate,selectedDate:wrongDate}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    const monthStarts=data.automatic.records.filter(r=>r.ruleId==="purnimanta-month-start-unique-udaya");
    assert.equal(monthStarts.length,2);
    // 2027 geometry witness: Nov 14 noon retains Kartika but Nov 15
    // sunrise is Margashirsha. It must not suppress the Oct 16 marker.
    const monthRefs={2026:["2026-01-04","2026-10-27"],2027:["2027-01-23","2027-10-16"],
      2028:["2028-01-13"],2029:["2029-01-01"],2030:["2030-01-20","2030-10-12"],2031:["2031-01-09","2031-10-31"]}[year];
    for(const [i,key] of ["माघ मास प्रारम्भ","कार्तिक मास प्रारंभ"].entries()){
      const row=monthStarts.find(r=>r.contentKey===key);
      assert.ok(row);
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===key),catalogue.templates.find(t=>t.key===key));
      if(monthRefs?.[i]){
        assert.equal(row.date,monthRefs[i]);
        assert.equal(row.calculationStatus,"selected");
        assert.equal(row.ruleVersion,"2");
        if(i===0&&year===2028){
          assert.equal(row.hinduTithi,"माघ कृष्ण द्वितीया");
          assert.equal(row.calculationEvidence,"purnimanta-magha-first-sunrise-after-pratipada-kshaya");
          const mislabeled={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===row?{...r,hinduTithi:"माघ कृष्ण प्रतिपदा"}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,mislabeled,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===row.occurrenceId&&i.reason==="independent-month-start-sunrise-tithi-mismatch"));
        }
        if(i===0&&year===2029)assert.equal(row.calculationEvidence,"purnimanta-magha-complete-civil-year-seam");
        // 2026 has no adjacent 2025 review; only run the independent
        // mutation audit when the same coverage contract is available.
        if(result.coverage){
          const wrong=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
          const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        }
      }
    }
    console.log("MONTH_START_DIRECT="+JSON.stringify({year,rows:monthStarts}));
    const navami=data.automatic.records.filter(r=>r.ruleId==="navratri-mahanavami-evening-udaya");
    assert.equal(navami.length,1);
    const ratha=data.automatic.records.filter(r=>r.ruleId==="jagannath-rath-yatra-dwitiya");
    assert.equal(ratha.length,1);
    const rathaRef={2026:"2026-07-16",2027:"2027-07-05",2028:"2028-06-24",2029:"2029-07-13",2030:"2030-07-02",2031:"2031-06-22",
      2036:"2036-06-25",2037:"2037-07-14"}[year];
    if(rathaRef){
      assert.equal(ratha[0].date,rathaRef);
      const noUdaya=year===2036||year===2037;
      assert.equal(ratha[0].calculationEvidence,noUdaya?"rath-yatra-dwitiya-early-onset-no-udaya-calendar":
        year===2030?"rath-yatra-repeated-dwitiya-first-complete-sunrise":"rath-yatra-regular-dwitiya-unique-sunrise");
      if(result.coverage){
        const wrong=new Date(Date.parse(rathaRef)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===ratha[0]?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===ratha[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        if(noUdaya){
          const forged={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===ratha[0]?
            {...r,calculationEvidence:"rath-yatra-regular-dwitiya-unique-sunrise"}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,forged,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===ratha[0].occurrenceId&&i.reason==="independent-ratha-calendar-basis-mismatch"));
        }
      }
    }
    assert.deepEqual(data.catalogue.templates.find(t=>t.key===ratha[0].contentKey),catalogue.templates.find(t=>t.key===ratha[0].contentKey));
    console.log("RATH_YATRA_DIRECT="+JSON.stringify({year,rows:ratha}));

    const samaveda=data.automatic.records.filter(r=>r.ruleId==="samaveda-upakarma-aparahna");
    assert.equal(samaveda.length,1);
    if(year===2031){
      assert.equal(samaveda[0].calculationStatus,"selected");
      assert.equal(samaveda[0].date,"2031-09-18");
      assert.equal(samaveda[0].calculationEvidence,"samaveda-regular-hasta-full-aparahna-local-dosha-checked");
    }else assert.equal(samaveda[0].calculationStatus,"unresolved","legacy annual data lack local eclipse checks");
    assert.equal(data.catalogue.templates.find(t=>t.key===samaveda[0].contentKey).muhurtaRule,"samaveda-upakarma-aparahna");
    const navamiRef={2026:"2026-10-19",2027:"2027-10-08",2028:"2028-09-26",2029:"2029-10-15",2030:"2030-10-05",2031:"2031-10-24"}[year];
    if(navamiRef){
      assert.equal(navami[0].date,navamiRef);
      assert.equal(navami[0].calculationEvidence,year<=2028?"navami-ashtami-viddha-six-ghatis-after-sunset":"navami-unique-udaya-no-ashtami-viddha-window");
      if(result.coverage){
        const wrong=new Date(Date.parse(navamiRef)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===navami[0].occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===navami[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
    }
    const navamiCard=data.catalogue.templates.find(t=>t.key===navami[0].contentKey),navamiSource=catalogue.templates.find(t=>t.key===navami[0].contentKey);
    for(const k of ["title","articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel"])assert.equal(navamiCard[k],navamiSource[k]);
    assert.ok(!navamiCard.description.includes("सूर्योदय पर अष्टमी और दिन में नवमी"));
    console.log("MAHANAVAMI_DIRECT="+JSON.stringify({year,rows:navami}));
    if (year >= 2030) {
      const totals = {2030: 248, 2031: 246, 2032: 245};
      const gangaCards=data.automatic.records.filter(r=>r.contentKey==="गंगा दशहरा");
      assert.deepEqual(gangaCards.map(r=>r.date),year===2031?["2031-05-31"]:year===2032?["2032-06-18"]:[]);
      if(year===2031){
        assert.equal(gangaCards[0].calculationEvidence,"ganga-local-earlier-substantive-purvahna");
        assert.equal(calculateDirectGangaDashahara({...input,annual:{...input.annual,
          location:{...input.annual.location,longitude:77.2}}}),null);
        assert.equal(data.catalogue.templates.find(t=>t.key==="गंगा दशहरा").muhurtaRule,"");
        const wrong={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===gangaCards[0]?
          {...r,date:"2031-06-01",selectedDate:"2031-06-01"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrong,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===gangaCards[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      const ahoi=data.automatic.records.filter(r=>r.contentKey==="अहोई अष्टमी");
      assert.deepEqual(ahoi.map(r=>r.date),year===2031?["2031-11-07"]:year===2032?["2032-10-25"]:[]);
      if(year===2032)assert.equal(ahoi[0].calculationEvidence,"witnessed-late-first-pradosha-date-only");
      if(ahoi.length){
        const wrong={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===ahoi[0]?
          {...r,date:year===2032?"2032-10-26":"2031-11-06",selectedDate:year===2032?"2032-10-26":"2031-11-06"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrong,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===ahoi[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      const jit=data.automatic.records.filter(r=>r.ruleId==="jivitputrika-ashwin-unique-udaya");
      const hala=data.automatic.records.filter(r=>r.ruleId==="hala-bhadrapada-udaya-madhyahna-agree");
      assert.deepEqual(jit.map(r=>r.date),year===2031?["2031-10-08"]:year===2032?["2032-09-26"]:[]);
      assert.deepEqual(hala.map(r=>r.date),year===2031?["2031-08-08"]:year===2032?["2032-08-26"]:[]);
      for(const r of [...jit,...hala]){
        const wrong=new Date(Date.parse(r.date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(row=>row===r?
          {...r,date:wrong,selectedDate:wrong}:row)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===r.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      const reconciliation=auditDirectCatalogueBindings(catalogue,data,[2026,2027,2028,2029,2030].map(y=>get("reviews/observance-rule-mapping-"+y+".json")));
      assert.equal(reconciliation.entries.length,catalogue.templates.length);
      assert.equal(Object.values(reconciliation.counts).reduce((a,b)=>a+b,0),catalogue.templates.length);
      assert.deepEqual(reconciliation.entries.filter(r=>!["direct-binding","outside-public-scope"].includes(r.status)).map(r=>r.contentKey),result.catalogueOutsideBindings);
      assert.equal(reconciliation.publishable,false);
      const alias=reconciliation.entries.find(r=>r.contentKey==="शारदीय नवरात्र तृतीया माँ चन्द्रघण्टा");
      assert.equal(alias?.status,"bound-alias");
      assert.equal(alias?.canonicalKey,"शारदीय नवरात्र तृतीया माँ चन्द्रघंटा");
      if(year===2031) console.log("CATALOGUE_RECONCILIATION="+JSON.stringify({counts:reconciliation.counts,entries:reconciliation.entries.filter(r=>r.status!=="direct-binding")}));

      const darsha = data.automatic.records.filter(row => row.ruleId === "darsha-amavasya-aparahna");
      assert.equal(darsha.length, year === 2030 ? 13 : 12);
      assert.equal(result.issues.some(row => row.contentKey === "दर्श अमावस्या"),false);
      if (year===2031) {
        const adhika=darsha.filter(row=>row.contentKey==="अधिक दर्श अमावस्या");
        assert.deepEqual(adhika.map(row=>row.date),["2031-09-16"]);
      } else {
        const ref=year===2030?["2030-11-24","2030-11-25"]:["2032-02-10","2032-02-11"];
        const row=darsha.find(r=>r.date===ref[0]);
        assert.ok(row);
        const ev=JSON.parse(row.calculationEvidence);
        assert.equal(ev.calendarLabelOnly,true);
        assert.equal(ev.selectionBasis,"darsha-calendar-sinivali-purva");
        assert.deepEqual(ev.traditionAlternatives,[
          {tradition:"sagni-madhava",date:ref[0],basis:"sinivali-purva"},
          {tradition:"niragni-madhava",date:ref[1],basis:"kuhu-para"}
        ]);
        const tamper=fields=>({...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===row.occurrenceId?{...r,...fields}:r)}});
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({date:ref[1],selectedDate:ref[1]}),result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({calculationEvidence:JSON.stringify({...ev,traditionAlternatives:[]})}),result.adjacentOccurrences).issues.some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="independent-darsha-calendar-evidence-mismatch"));
      }
      if(year===2030)assert.deepEqual(darsha.map(r=>r.date).sort(),["01-03","02-02","03-03","04-02","05-02","05-31","06-30","07-30","08-28","09-27","10-26","11-24","12-24"].map(d=>"2030-"+d));
      if (year === 2030) assert.equal(darsha.filter(row => row.hinduTithi?.startsWith("पौष ")).length, 2);
      const ashtami=data.inventory.records.filter(r=>/^ashtami-(kala|krishna|bhairava)-guarded-date$/.test(r.ruleId));
      const namedAmavasya=data.automatic.records.filter(r=>r.ruleId==="named-amavasya-unique-udaya");
      const crescents=data.automatic.records.filter(r=>r.ruleId==="chandra-darshan-first-visible-crescent");
      const maha=data.automatic.records.filter(r=>r.ruleId==="navratri-mahashtami-source-consensus");
      assert.equal(maha.length,1);
      const annualMaha=maha[0];
      const autumnMonthly=data.automatic.records.filter(r=>r.ruleId==="monthly-durgashtami-shukla-para-review"&&r.hinduTithi==="आश्विन शुक्ल अष्टमी");
      if(annualMaha.calculationStatus==="selected"){
        assert.ok(autumnMonthly.every(r=>r.date!==annualMaha.date));
        const ev=JSON.parse(annualMaha.calculationEvidence);
        assert.ok(ev.alternatives.every(a=>a.date===annualMaha.date));
      }
      // Count the additional annual slot only where the monthly decision
      // could not be merged. Do not weaken the prior inventory assertion.
      const bhishma=data.inventory.records.filter(r=>/^bhishma-/.test(r.ruleId));
      assert.equal(bhishma.length,year===2032?2:1);
      const bhishmaHolds=data.automatic.records.filter(r=>/^bhishma-/.test(r.ruleId)&&r.calculationStatus==="unresolved");
      assert.deepEqual(bhishmaHolds,[]);
      if(year===2032){
        const sha=data.automatic.records.find(r=>r.ruleId==="bhishma-ashtami-shraddha-madhyahna");
        const ta=data.automatic.records.find(r=>r.ruleId==="bhishma-tarpana-udaya");
        assert.equal(sha?.date,"2032-02-18");
        assert.equal(ta?.date,"2032-02-18");
        assert.equal(ta?.calculationEvidence,"kumbha-already-present-no-prior-daylight-ashtami");
        const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===ta?{...r,calculationEvidence:"unique-regular-makara-ashtami-at-local-sunrise"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===ta.occurrenceId&&i.reason==="independent-bhishma-kumbha-tarpana-basis-mismatch"));
        const early={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===sha?{...r,date:"2032-02-17",selectedDate:"2032-02-17"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,early,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===sha.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }

      const household=data.automatic.records.filter(r=>r.ruleId==="ordinary-household-rite-udaya");
      const householdDates={
        2030:[],
        2031:["2031-05-21","2031-06-05","2031-11-25"],
        2032:["2032-06-08","2032-06-23","2032-11-14"]
      };
      assert.deepEqual(household.map(r=>r.date).sort(),householdDates[year]);
      assert.ok(household.every(r=>r.calculationStatus==="selected"));
      const restored=data.automatic.records.filter(r=>r.ruleId==="ordinary-restored-panchami");
      const restoredDates={2030:[],2031:["2031-03-13","2031-04-26"],2032:["2032-04-01","2032-05-14"]};
      assert.deepEqual(restored.map(r=>r.date).sort(),restoredDates[year]);
      assert.ok(restored.every(r=>r.calculationStatus==="selected"));
      assert.equal(result.coverage.expected-restored.length-household.length-gangaCards.length-ahoi.length-jit.length-hala.length-gangaur.length-haritalika.length-anant.length-Number(Boolean(visarjan))-gov.length-bhishma.length-ashtami.length-namedAmavasya.length-crescents.length-autumnMonthly.length-navami.length-samaveda.length-ratha.length-gupt.length-parana.length-ordinary.length-kojagara.length-rites.length-datta.length-shraddha.length-magha.length-chaturdashi.length-1-6, totals[year]);
      if(year===2030||year===2031){
        assert.equal(annualMaha.date,year===2030?"2030-10-04":"2031-10-23");
        assert.equal(autumnMonthly.length,0);
        const wrong=new Date(Date.parse(annualMaha.date)+86400000).toISOString().slice(0,10);
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===annualMaha.occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===annualMaha.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      if(year===2027){
        assert.equal(annualMaha.ruleVersion,"2");
        assert.equal(annualMaha.date,"2027-10-07");
        assert.equal(autumnMonthly.length,0);
        assert.equal(JSON.parse(annualMaha.calculationEvidence).selectionBasis,"dharmasindhu-mahashtami-shuddha-complete-first-day");
        const shifted={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===annualMaha.occurrenceId?
          {...r,date:"2027-10-08",selectedDate:"2027-10-08"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,shifted,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===annualMaha.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        const approved=get("festivals/2027-10.json").events;
        assert.equal(approved.filter(e=>e.date==="2027-10-07"&&/महाष्टमी/.test(e.title)).length,1);
        assert.equal(approved.filter(e=>e.date==="2027-10-08"&&/सन्धि|संधि/.test(e.title)).length,1);
      }
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===annualMaha.contentKey),catalogue.templates.find(t=>t.key===annualMaha.contentKey));
      console.log("MAHASHTAMI_DIRECT="+JSON.stringify({year,annualMaha,autumnMonthly}));
      const crescentRefs={
       2030:["01-05","02-03","03-05","04-04","05-03","06-02","07-02","08-01","08-30","09-29","10-28","11-26","12-25"],
       2031:["01-24","02-22","03-24","04-23","05-22","06-21","07-21","08-20","09-18","10-18","11-16","12-15"],
       2032:["01-13","02-12","03-12","04-11","05-10","06-09","07-09","08-08","09-06","10-06","11-04","12-04"]
      }[year].map(d=>year+"-"+d);
      assert.deepEqual(crescents.map(r=>r.date).sort(),crescentRefs);
      for(const row of crescents){
       const ev=JSON.parse(row.calculationEvidence);
       assert.equal(ev.publicationReviewRequired,true);
       assert.ok(Date.parse(ev.displayWindow.start)<Date.parse(ev.displayWindow.end));
       assert.ok(row.hinduTithi.startsWith(row.contentKey.startsWith("अधिक ")?"अधिक ":"")&&row.hinduTithi.includes("शुक्ल "));
      }
      if(year===2031)assert.equal(crescents.find(r=>r.date==="2031-08-20").contentKey,"अधिक भाद्रपद चन्द्र दर्शन");
      const witness=crescents[0],wrong=new Date(Date.parse(witness.date)+86400000).toISOString().slice(0,10);
      const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===witness.occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===witness.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      console.log("CHANDRA_DARSHAN_DIRECT="+JSON.stringify({year,count:crescents.length,dates:crescents.map(r=>r.date).sort()}));
      assert.equal(namedAmavasya.length,8);
      for(const r of namedAmavasya){
        assert.deepEqual(data.catalogue.templates.find(t=>t.key===r.contentKey),catalogue.templates.find(t=>t.key===r.contentKey));
        assert.notEqual(r.contentKey,"दर्श अमावस्या");
      }
      if(year===2031){
        const refs={"मौनी अमावस्या":"01-23","फाल्गुन अमावस्या":"02-21","वैशाख अमावस्या":"04-21",
          "आषाढ़ अमावस्या":"06-19","श्रावण अमावस्या":"07-19","भाद्रपद अमावस्या":"08-18",
          "कार्तिक अमावस्या":"11-14","मार्गशीर्ष अमावस्या":"12-14"};
        for(const r of namedAmavasya)assert.equal(r.date,year+"-"+refs[r.contentKey]);
        const ordinary=namedAmavasya.find(r=>r.contentKey==="मार्गशीर्ष अमावस्या");
        const wronglySpecial={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===ordinary?
          {...r,calculationEvidence:JSON.stringify({...JSON.parse(r.calculationEvidence),
            selectionBasis:"named-amavasya-complete-first-day-calendar",calendarLabelOnly:true})}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wronglySpecial,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===ordinary.occurrenceId&&i.reason==="independent-named-amavasya-calendar-basis-mismatch"));
      }
      console.log("NAMED_AMAVASYA_DIRECT="+JSON.stringify({year,rows:namedAmavasya}));
      assert.ok(ashtami.length>=22);
      assert.equal(ashtami.filter(r=>r.ruleId==="ashtami-bhairava-guarded-date").length,1);
      for(const r of ashtami){
        const card=data.catalogue.templates.find(t=>t.key===r.contentKey);
        assert.equal(card.muhurtaRule,r.ruleId==="ashtami-krishna-guarded-date"?"janmashtami-nishita":"kalashtami-pradosh");
        if(r.ruleId==="ashtami-bhairava-guarded-date")assert.equal(card.title,"कालभैरव जयंती");
      }
      // Owner supplied complete Pithoragarh Drik lists on 8 Dec 2026.
      // Annual Krishna and Bhairava replace only their own monthly card.
      const refs={
        2030:{kala:["01-26","02-24","03-26","04-24","05-24","06-22","07-22","08-20","09-19","10-19","12-17"],krishna:["01-26","02-24","03-26","04-24","05-23","06-22","07-22","09-19","10-19","11-18","12-17"],bhairava:["11-18"]},
        2031:{kala:["01-16","02-14","03-16","04-14","05-13","06-11","07-11","08-09","09-08","10-08","11-07"],krishna:["01-16","02-14","03-16","04-14","05-13","06-11","07-11","09-08","10-08","11-07","12-06"],bhairava:["12-07"]}
      }[year];
      if(refs)for(const [kind,dates] of Object.entries(refs)){
        const rows=data.automatic.records.filter(r=>r.ruleId==="ashtami-"+kind+"-guarded-date");
        assert.deepEqual(rows.map(r=>r.date).sort(),dates.map(d=>year+"-"+d),kind+" "+year);
      }
      if(year===2031){
        const rows=data.automatic.records.filter(r=>r.ruleId==="ashtami-krishna-guarded-date");
        const march=JSON.parse(rows.find(r=>r.date==="2031-03-16").calculationEvidence);
        assert.equal(march.selectionBasis,"both-nishita-absent-later-ashtami-sunrise");
        assert.deepEqual(march.ritualWindows,[]);
        assert.equal(JSON.parse(rows.find(r=>r.date==="2031-11-07").calculationEvidence).selectionBasis,"dual-nishita-later-ashtami-sunrise");
        for(const kind of ["kala","krishna"]){
          const row=data.automatic.records.find(r=>r.ruleId==="ashtami-"+kind+"-guarded-date"&&r.date==="2031-09-08");
          assert.ok(row.contentKey.startsWith("अधिक "));
        }
      }
      if(year===2032){
        const rows=data.automatic.records.filter(r=>/^ashtami-/.test(r.ruleId));
        // Cross-city Drik witnesses, Jagdishpur Kartika and Babrala Margashirsha;
        // local Pithoragarh source still unavailable. These are not date inputs.
        assert.equal(rows.filter(r=>r.calculationStatus!=="selected").length,0);
        const kala=rows.find(r=>r.ruleId==="ashtami-kala-guarded-date"&&r.date==="2032-10-26");
        assert.ok(kala);
        assert.equal(JSON.parse(kala.calculationEvidence).selectionBasis,"dual-qualified-pradosha-later-ashtami-sunrise");
        const bhairava=rows.find(r=>r.ruleId==="ashtami-bhairava-guarded-date");
        assert.equal(bhairava.date,"2032-11-24");
        assert.equal(JSON.parse(bhairava.calculationEvidence).selectionBasis,"bhairava-unique-pradosha-plus-ghati");
      }
      console.log("ASHTAMI_DIRECT="+JSON.stringify({year,rows:data.automatic.records.filter(r=>/^ashtami-/.test(r.ruleId))}));
      const held = data.automatic.records.filter(row => row.calculationStatus !== "selected");
      const majorKeys=["श्रीरामनवमी स्मार्त","नृसिंह जयंती नृसिंह चतुर्दशी व्रत","दशहरा विजयादशमी"];
      const additionalKeys=["श्रीकृष्ण जन्माष्टमी श्री कृष्ण जयंती","अक्षय तृतीया परशुराम जयंती","श्री वामनावतार भगवान का प्राकट्य"];
      const extraRows=data.automatic.records.filter(r=>additionalKeys.includes(r.contentKey));
      assert.equal(extraRows.length,3);
      assert.equal(new Set(extraRows.map(r=>r.contentKey)).size,3);
      assert.equal(data.catalogue.templates.find(r=>r.key===additionalKeys[1]).title,"अक्षय तृतीया");
      assert.equal(data.catalogue.templates.find(r=>r.key==="परशुराम जयंती").title,"परशुराम जयंती");
      assert.equal(catalogue.templates.find(r=>r.key===additionalKeys[1]).title,"अक्षय तृतीया / परशुराम जयंती");
      const newRefs={2030:["2030-08-21","2030-05-05"],2031:["2031-08-09","2031-04-24"],2032:["2032-08-28","2032-05-12"]}[year];
      for(const row of extraRows)if(row.calculationStatus==="selected"&&additionalKeys.indexOf(row.contentKey)<2)assert.equal(row.date,newRefs[additionalKeys.indexOf(row.contentKey)],row.contentKey);
      const janmashtami=extraRows.find(r=>r.ruleId==="janmashtami-smarta-nishita");
      assert.equal(janmashtami.date,newRefs[0]);
      const dahi=data.automatic.records.filter(r=>r.ruleId==="dahi-handi-after-janmashtami");
      assert.equal(dahi.length,1);
      assert.equal(dahi[0].calculationStatus,"selected");
      assert.equal(dahi[0].date,new Date(Date.parse(janmashtami.date)+86400000).toISOString().slice(0,10));
      assert.equal(dahi[0].date,{2030:"2030-08-22",2031:"2031-08-10",2032:"2032-08-29"}[year]);
      assert.deepEqual(data.catalogue.templates.find(t=>t.key==="दही हांडी"),catalogue.templates.find(t=>t.key==="दही हांडी"));
      const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===dahi[0].occurrenceId?{...r,date:janmashtami.date,selectedDate:janmashtami.date}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===dahi[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      if(year===2030||year===2032)assert.equal(janmashtami.calculationEvidence,
        year===2030?"dharmasindhu-madhava-unique-later-rohini-jayanti":"dharmasindhu-madhava-both-days-rohini-viddhadhika-later");
      console.log("MAJOR_SECOND_BATCH="+JSON.stringify({year,rows:extraRows}));
      const majorRows=data.automatic.records.filter(r=>majorKeys.includes(r.contentKey));
      assert.equal(majorRows.length,3);
      assert.equal(new Set(majorRows.map(r=>r.contentKey)).size,3);
      assert.deepEqual(held.filter(r=>r.ruleId==="dharmasindhu-chaturdashi-shraddha-aparahna").map(r=>r.contentKey),
        []);
      assert.equal(held.filter(r=>!bhishmaHolds.includes(r)&&r.ruleId!=="dharmasindhu-chaturdashi-shraddha-aparahna"&&!r.ruleId.startsWith("ordinary-annual-")&&r.ruleId!=="ashadha-gupta-dashami-parana"&&r.ruleId!=="jagannath-rath-yatra-dwitiya"&&r.ruleId!=="ashadha-gupt-navratri-worship-udaya"&&r.ruleId!=="samaveda-upakarma-aparahna"&&r.ruleId!=="navratri-mahanavami-evening-udaya"&&r.ruleId!=="navratri-mahashtami-source-consensus"&&r.ruleId!=="purnimanta-month-start-unique-udaya"&&r.ruleId!=="named-amavasya-unique-udaya"&&!/^ashtami-/.test(r.ruleId)&&!(year===2030&&holiKeys.includes(r.contentKey))&&!majorKeys.includes(r.contentKey)&&!additionalKeys.includes(r.contentKey)&&r.ruleId!=="navratri-unique-udaya"&&r.ruleId!=="matsya-jayanti-aparahna"&&r.ruleId!=="ganesh-chaturthi-madhyahna").length, {2030: 0, 2031: 0, 2032: 0}[year]);
      // Cross-city Drik dates are regression checks, not inputs to the resolver.
      const reference={2030:["2030-04-12","2030-05-16","2030-10-06"],2031:["2031-04-01","2031-05-05","2031-10-25"]}[year];
      if(reference) for(const row of majorRows) if(row.calculationStatus==="selected")
        assert.equal(row.date,reference[majorKeys.indexOf(row.contentKey)],row.contentKey);
      console.log("MAJOR_DIRECT="+JSON.stringify({year,rows:majorRows}));
      const expectedVinayaka = {2030: "2030-04-06", 2031: "2031-06-24", 2032: "2032-06-11"}[year];
      const chosenVinayaka = data.automatic.records.find(row => row.ruleId === "vinayaka-chaturthi-madhyahna" && row.date === expectedVinayaka);
      assert.ok(chosenVinayaka);
      assert.equal(chosenVinayaka.ruleVersion, "2");
      if(year===2030||year===2031){
        // Owner-copied Drik annual detail pages, Pithoragarh (8 Dec 2026).
        // Displayed times are minute precision; they are regression witnesses,
        // never resolver inputs. Keep the independent scanner's exact times.
        const ref=year===2030?{date:"2030-05-13",key:"मोहिनी एकादशी",parana:"2030-05-14",start:"13:27",end:"16:11",hv:"11:38",alternate:"2030-05-15",altStart:"05:17",altEnd:"08:00"}:
          {date:"2031-02-17",key:"विजया एकादशी",parana:"2031-02-18",start:"13:45",end:"15:45",hv:"13:45",alternate:"2031-02-19",altStart:"06:45",altEnd:"09:01"};
        const ek=data.automatic.records.find(r=>r.contentKey===ref.key);
        assert.ok(ek);
        assert.equal(ek.calculationStatus,"selected");
        assert.equal(ek.date,ref.date);
        const evidence=JSON.parse(ek.calculationEvidence),p=evidence.parana;
        assert.equal(evidence.reason,"dharmasindhu-ekadashi-only-vriddhi-smarta-householder-earlier");
        assert.equal(p.fastDate,ref.date);
        assert.equal(p.paranaDate,ref.parana);
        assert.equal(p.tradition,"smarta-householder");
        assert.equal(p.publishable,false);
        assert.equal(p.alternate.fastDate,ref.parana);
        assert.equal(p.alternate.paranaDate,ref.alternate);
        assert.equal(p.alternate.dwadashiEndedBeforeSunrise,true);
        const close=(actual,date,time)=>{
          assert.ok(Math.abs(Date.parse(actual)-Date.parse(date+"T"+time+":00+05:30"))<=120000,
            JSON.stringify({actual,date,time}));
        };
        close(p.window.start,ref.parana,ref.start);
        close(p.window.end,ref.parana,ref.end);
        close(p.hariVasaraEnd,ref.parana,ref.hv);
        close(p.alternate.window.start,ref.alternate,ref.altStart);
        close(p.alternate.window.end,ref.alternate,ref.altEnd);
        const tamper=fields=>({...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===ek.occurrenceId?{...r,...fields}:r)}});
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({date:ref.parana,selectedDate:ref.parana}),result.adjacentOccurrences).issues.some(x=>x.occurrenceId===ek.occurrenceId&&x.reason==="date-outside-independent-occurrence"));
        const wrongWindow={...evidence,parana:{...p,window:{...p.window,end:p.window.start}}};
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({calculationEvidence:JSON.stringify(wrongWindow)}),result.adjacentOccurrences).issues.some(x=>x.occurrenceId===ek.occurrenceId&&x.reason==="independent-trisprisha-parana-mismatch"));
        console.log("SMARTA_TRISPRISHA="+JSON.stringify({year,ref,parana:p}));
        const pradoshas=data.automatic.records.filter(r=>r.ruleId==="pradosh-trayodashi");
        assert.ok(pradoshas.every(r=>r.calculationStatus==="selected"));
        const refs=year===2030?["2030-09-24"]:["2031-01-21","2031-12-25"];
        for(const date of refs)assert.ok(pradoshas.some(r=>r.date===date),date);

      }
      assert.deepEqual(held.map(r => r.occurrenceId).sort(), result.issues.map(i => i.occurrenceId).sort());
      // The 2031 bound-scope checkpoint is not a complete public calendar.
      // The documented morning-muhurta rule resolves skipped Navami.
      if(year===2031){
        assert.equal(held.filter(r=>!r.ruleId.startsWith("saraswati-")).length,0,JSON.stringify(result.issues));
        const jagaddhatri=data.automatic.records.find(r=>r.contentKey==="जगद्धात्री पूजा");
        assert.equal(jagaddhatri.calculationStatus,"selected");
        assert.equal(jagaddhatri.date,"2031-11-22");
        assert.equal(jagaddhatri.calculationEvidence,"jagaddhatri-kshaya-pratah-muhurta");
        assert.equal(annual(year).dailyPanchang.find(d=>d.date==="2031-11-22").sunriseTithi.tithi,"अष्टमी");
        assert.equal(annual(year).dailyPanchang.find(d=>d.date==="2031-11-23").sunriseTithi.tithi,"दशमी");
        assert.equal(data.automatic.records.filter(r=>!r.ruleId.startsWith("saraswati-")).every(r=>r.calculationStatus==="selected"),true);
        assert.equal(result.publishable,false);
      }
      console.log(JSON.stringify({year, independentlyExpected: result.coverage.expected,
        held: result.issues, catalogueKeysOutsideBindings: result.catalogueOutsideBindings.length}));
    }
    // Composite general Purnima cards retain their historical master
    // content without a duplicate physical cycle. Fasts and adhika
    // Purnima retain independent identities and independently chosen dates.
    if(year===2026){
      const rows=data.automatic.records.filter(r=>r.ruleId==="purnima-general-udaya-review"&&r.hinduTithi==="अधिक ज्येष्ठ शुक्ल पूर्णिमा");
      assert.equal(rows.length,1);
      assert.equal(rows[0].contentKey,"ज्येष्ठ अधिक पूर्णिमा");
      assert.equal(rows[0].date,"2026-05-31");
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===rows[0].contentKey),catalogue.templates.find(t=>t.key===rows[0].contentKey));
    }
    const nag=data.catalogue.templates.find(t=>t.key==="नाग पंचमी");
    const nagAlias=catalogue.templates.find(t=>t.key==="नाग पंचमी नाग पंचमी व्रत");
    assert.equal(nag.secondaryArticleUrl,nagAlias.secondaryArticleUrl);
    assert.equal(nag.secondaryArticleLabel,nagAlias.secondaryArticleLabel);
    for(const [key,canonicalKey] of [["नाग पंचमी नाग पंचमी व्रत","नाग पंचमी"],["श्री वराह अवतार जयंती प्राकट्य","वराह अवतार जयंती"]]){
      const audit=auditDirectCatalogueBindings(catalogue,data);
      const row=audit.entries.find(r=>r.contentKey===key);
      assert.equal(row.status,"bound-alias");
      assert.equal(row.canonicalKey,canonicalKey);
      assert.equal(data.inventory.records.filter(r=>r.contentKey===canonicalKey).length,1);
      assert.ok(!data.inventory.records.some(r=>r.contentKey===key));
    }
    const compositeRefs=[
      ["चैत्र","श्री हनुमान जयंती चैत्र पूर्णिमा","2030-04-18","2031-04-07"],
      ["वैशाख","वैशाख पूर्णिमा बुद्ध पूर्णिमा","2030-05-17","2031-05-07"],
      ["आषाढ़","आषाढ़ पूर्णिमा गुरु पूर्णिमा","2030-07-15",null],
      ["आश्विन","आश्विन पूर्णिमा वाल्मीकि जयंती एवं मीराबाई जयंती","2030-10-11","2031-10-30"]
    ];
    for(const [month,key,ref2030,ref2031] of compositeRefs){
      const matching=data.automatic.records.filter(r=>r.ruleId==="purnima-general-udaya-review"&&r.hinduTithi===month+" शुक्ल पूर्णिमा");
      const row=matching[0];
      assert.equal(matching.length,1,key);
      assert.equal(row.contentKey,key);
      assert.equal(row.calculationStatus,"selected");
      assert.deepEqual(data.catalogue.templates.find(t=>t.key===key),catalogue.templates.find(t=>t.key===key));
      assert.equal(result.catalogueOutsideBindings.includes(key),false);
      const reference=year===2030?ref2030:year===2031?ref2031:null;
      if(reference)assert.equal(row.date,reference,key);
      assert.equal(data.automatic.records.filter(r=>r.contentKey===month+" पूर्णिमा व्रत").length,1);
      assert.ok(!data.automatic.records.some(r=>r.contentKey===month+" पूर्णिमा"));
    }
    if (year === 2031 || year === 2032) {
      const rows = data.automatic.records;
      const full = rows.filter(r => r.ruleId === "purnima-general-udaya-review");
      const fast = rows.filter(r => r.ruleId === "purnima-vrat-madhyahna-review");
      assert.equal(full.length, year === 2031 ? 13 : 12);
      assert.equal(fast.length, full.length);
      // Inspect the normal assembler's card projection after both independent
      // decisions succeed. Same-day fasts still need separate public cards.
      const selected = [...full, ...fast].filter(r => r.calculationStatus === "selected");
      const ids = new Set(selected.map(r => r.occurrenceId));
      const {annual: cards, report} = assembleCalculatedFestivalYear({...data, automatic: {year, records: selected},
        inventory: {year, records: data.inventory.records.filter(r => ids.has(r.occurrenceId))},
        exceptions: {year, schemaVersion: 1, records: []}});
      assert.deepEqual(report.issues, []);
      assert.equal(cards.events.filter(c => c.title.endsWith(" पूर्णिमा व्रत")).length, fast.length);
      assert.equal(cards.eventCount, full.length + fast.length);
      const paired = fast.filter(r => full.some(f => f.date === r.date && f.hinduTithi === r.hinduTithi));
      assert.ok(paired.length > 0);
      for (const {date,contentKey} of paired) {
        assert.equal(cards.events.filter(c => c.date === date && c.title === contentKey).length, 1);
      }
      assert.equal(rows.filter(r => r.ruleId === "sankranti-punya-kala").length, 12);
      const vinayaka = rows.filter(r => r.ruleId === "vinayaka-chaturthi-madhyahna");
      assert.equal(vinayaka.length, 11);
      assert.ok(vinayaka.every(r => r.hinduTithi !== "भाद्रपद शुक्ल चतुर्थी"));
      if (year === 2031) {
        assert.ok(vinayaka.some(r => r.hinduTithi === "अधिक भाद्रपद शुक्ल चतुर्थी" && r.date === "2031-08-22"));
        assert.deepEqual(cards.events.filter(r => r.title.includes("वैशाख पूर्णिमा")).map(r => r.date),
          ["2031-05-06", "2031-05-07"]);
        const chosen = vinayaka.find(row => row.date === "2031-06-24");
        const evidence = JSON.parse(chosen.calculationEvidence);
        assert.equal(evidence.dharmasindhu, "2031-06-23");
        assert.equal(evidence.purusharthachintamani, "2031-06-24");
        assert.equal(evidence.selectionBasis, "unequal-partial-greater-coverage");
        const makar = rows.find(r => r.contentKey === "मकर संक्रांति सूर्य उत्तरायण प्रारम्भ");
        assert.equal(makar.ruleVersion, "2");
        assert.equal(makar.date, "2031-01-15");
        const solarEvidence = JSON.parse(makar.calculationEvidence);
        assert.equal(solarEvidence.ingressDate, "2031-01-14");
        assert.equal(solarEvidence.ritualDate, "2031-01-15");
        assert.ok(solarEvidence.windows.every(w => new Date(Date.parse(w.start) + 330 * 60000).toISOString().startsWith(makar.date)));
        const wrongDate = {...data, automatic: {...data.automatic, records: rows.map(r =>
          r.occurrenceId === makar.occurrenceId ? {...r, date: solarEvidence.ingressDate, selectedDate: solarEvidence.ingressDate} : r)}};
        assert.ok(auditDirectOccurrenceCoverage(input, wrongDate, result.adjacentOccurrences).issues.some(i =>
          i.occurrenceId === makar.occurrenceId && i.reason === "date-outside-independent-occurrence"));
      } else {
        const repeated = rows.filter(r => r.contentKey.startsWith("फाल्गुन पूर्णिमा"));
        assert.equal(repeated.length, 2);
        assert.ok(repeated.every(r => r.date === "2032-03-26" && r.ruleVersion === "2"));
        assert.ok(repeated.every(r => JSON.parse(r.calculationEvidence).sunriseDates.length === 2));
        const skanda=rows.find(r=>r.ruleId==="monthly-skanda-panchami-shashthi-review"&&r.date==="2032-04-15");
        assert.ok(skanda);
        assert.equal(skanda.ruleVersion,"2");
        assert.equal(JSON.parse(skanda.calculationEvidence).reason,"unique-complete-shashthi-sunrise-day");
        assert.ok(rows.filter(r => r.calculationStatus === "unresolved").every(r => !r.date));
      }
    }
    if (year === 2031) {
      for (const key of ["पद्मिनी एकादशी", "परमा एकादशी", "विभुवन संकष्टी चतुर्थी"])
        assert.ok(data.automatic.records.some(row => row.contentKey === key && row.date));
      // Dropping the same rite from the plan and its decisions used to pass a self-comparison.
      for (const key of ["गोवत्स द्वादशी व्रत", "पद्मिनी एकादशी", "दक्षसावर्णि मन्वादि तिथि", "अधिक दर्श अमावस्या",
        "अधिक भाद्रपद पूर्णिमा व्रत", "वरद चतुर्थी", "मकर संक्रांति सूर्य उत्तरायण प्रारम्भ"]) {
        const omit = rows => rows.filter(row => row.contentKey !== key);
        const partial = {inventory: {records: omit(data.inventory.records)}, automatic: {records: omit(data.automatic.records)}};
        const audit = auditDirectOccurrenceCoverage(input, partial, result.adjacentOccurrences);
        assert.ok(audit.issues.some(i => i.reason === "missing-independently-expected-occurrence" && i.occurrenceId ===
          data.inventory.records.find(row => row.contentKey === key).occurrenceId));
      }
    }
    if (year === 2032) {
      // The independent check must validate both streams, including held
      // records, rather than let Map collapse duplicates or ignore extras.
      const selected = data.automatic.records.find(row => row.calculationStatus === "selected");
      const held = data.automatic.records.find(row => row.calculationStatus === "unresolved")??selected;
      const slot = data.inventory.records.find(row => row.occurrenceId === selected.occurrenceId);
      const replace = (rows, id, fields) => rows.map(row => row.occurrenceId === id ? {...row, ...fields} : row);
      const check = (inventory, automatic, occurrenceId, reason) => {
        const audit = auditDirectOccurrenceCoverage(input, {inventory:{records:inventory}, automatic:{records:automatic}},
          result.adjacentOccurrences);
        assert.ok(audit.issues.some(issue => issue.occurrenceId === occurrenceId && issue.reason === reason),
          JSON.stringify({occurrenceId, reason, actual:audit.issues}));
      };
      const inv = data.inventory.records, auto = data.automatic.records;
      check([...inv, slot], auto, slot.occurrenceId, "duplicate-scoped-inventory-id");
      check(inv, [...auto, selected], selected.occurrenceId, "duplicate-scoped-calculation-id");
      check(inv, [...auto, {...selected, occurrenceId:"orphan"}], "orphan", "unexpected-scoped-calculation");
      check(inv, replace(auto, held.occurrenceId, {ruleVersion:"wrong",calculationStatus:"unresolved",date:undefined,selectedDate:undefined}),
        held.occurrenceId, "independent-calculation-binding-mismatch");
      check(inv, replace(auto, selected.occurrenceId, {selectedDate:"2099-01-01"}),
        selected.occurrenceId, "invalid-scoped-calculation-date");
    }
    if (year === 2031) {
      const pradosha = data.automatic.records.find(row => row.ruleId === "pradosh-trayodashi" && row.calculationStatus === "selected");
      assert.ok(pradosha);
      const wrongKey = pradosha.contentKey === "सोम प्रदोष व्रत" ? "भौम प्रदोष व्रत" : "सोम प्रदोष व्रत";
      for (const [change, reason] of [
        [{contentKey:wrongKey}, "independent-pradosha-weekday-mismatch"],
        [{hinduTithi:pradosha.hinduTithi === "शुक्ल त्रयोदशी" ? "कृष्ण त्रयोदशी" : "शुक्ल त्रयोदशी"}, "independent-pradosha-paksha-mismatch"]
      ]) {
        const alter = records => records.map(row => row.occurrenceId === pradosha.occurrenceId ? {...row, ...change} : row);
        const audit = auditDirectOccurrenceCoverage(input, {
          inventory: {records: alter(data.inventory.records)},
          automatic: {records: alter(data.automatic.records)}
        }, result.adjacentOccurrences);
        assert.ok(audit.issues.some(issue => issue.occurrenceId === pradosha.occurrenceId && issue.reason === reason));
      }
      // Agreement between the plan and result cannot stand in for agreement
      // with the independently registered content and rule.
      const cases = [
        ["गोवत्स द्वादशी व्रत", {ruleId: "other-rule"}, "independent-registered-rule-mismatch"],
        ["पद्मिनी एकादशी", {ruleVersion: "99"}, "independent-registered-rule-mismatch"],
        ["प्रथम श्रावण सोमवार", {ruleId: "other-rule"}, "independent-registered-rule-mismatch"],
        ["दक्षसावर्णि मन्वादि तिथि", {ruleVersion: "99"}, "independent-registered-rule-mismatch"],
        ["विकट संकष्टी चतुर्थी", {ruleVersion: "99"}, "independent-registered-rule-mismatch"]
      ];
      for (const [key, change, reason] of cases) {
        const id = data.inventory.records.find(row => row.contentKey === key).occurrenceId;
        const alter = records => records.map(row => row.occurrenceId === id ? {...row, ...change} : row);
        const audit = auditDirectOccurrenceCoverage(input, {
          inventory: {records: alter(data.inventory.records)},
          automatic: {records: alter(data.automatic.records)}
        }, result.adjacentOccurrences);
        assert.ok(audit.issues.some(issue => issue.occurrenceId === id && issue.reason === reason),
          JSON.stringify({key, change, issues:audit.issues}));
      }
    }
    if(year===2032){
      // Owner screenshot, local Pithoragarh: Sep 2 23:46–Sep 3 00:31.
      const shiva=data.automatic.records.find(r=>r.occurrenceId==="masik-shivaratri-nishita::28::2032-09-02");
      assert.equal(shiva?.date,"2032-09-02");
      const evidence=JSON.parse(shiva.calculationEvidence);
      assert.equal(evidence.selectionBasis,"nirnayasindhu-monthly-full-nishitha-over-partial");
      const [first,later]=evidence.sourcePrecedence.evidence;
      assert.equal(first.fullNishita,true);
      assert.equal(later.fullNishita,false);
      assert.ok(later.nishitaCoverageMs>0);
      for(const [actual,expected] of [[first.nishitaStart,"2032-09-02T23:46:00+05:30"],[first.nishitaEnd,"2032-09-03T00:31:00+05:30"]])
        assert.ok(Math.abs(Date.parse(actual)-Date.parse(expected))<=120000,JSON.stringify({actual,expected}));
      const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===shiva.occurrenceId?{...r,date:"2032-09-03",selectedDate:"2032-09-03"}:r)}};
      assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===shiva.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
    }
    if (year === 2032) {
      const row = data.automatic.records.find(r => r.contentKey === "परशुराम जयंती");
      assert.equal(row.date, "2032-05-12");
      assert.equal(row.calculationEvidence, "parashurama-dharmasindhu-first-yama-explicit");
    }
  }
  assert.ok(transfers.some(row => row.firstEvidenceDate === "2031-12-31" && row.ownerYear === 2032));
  for (const row of transfers.filter(r => r.ownerYear >= 2026 && r.ownerYear <= 2032)) {
    const id = row.cycleId ? row.ruleId + "::" + row.cycleId : [row.ruleId, row.targetTithiIndex, row.firstEvidenceDate].join("::");
    assert.deepEqual(owners.get(id), {year: row.ownerYear, date: row.selectedDate});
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


// Experimental date selection, not a production rule. Source: owner Drik
// references #546 comments 7461018218, 7461191343, 7461240014. Compute all
// windows from generated astronomy BEFORE comparing with reference dates.
test("Matsya reference and 2033–2040 direct scope audit with explicit unresolved cases", {timeout:300000}, async()=>{
  const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
  const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
  const {reviewTithiWindowCycles}=await import("../festival-tithi-partitions.mjs");
  const {majorFestivalRules}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const production=majorFestivalRules.find(r=>r.ruleId==="matsya-jayanti-aparahna");
  assert.equal(production.ruleVersion,"2");
  const refs=["2027-04-09","2028-03-29","2029-04-16","2030-04-05","2031-03-25","2032-04-12","2033-04-02","2034-03-22","2035-04-10","2036-03-30","2037-03-19","2038-04-07","2039-03-27","2040-04-14"];
  // Approximate city-center observers; compare independently at zero elevation
  // to avoid mixing the reference's default rise/set with terrain horizons.
  const cities=[
    ["Pithoragarh",29.5828,80.2182,"2028-03-29"],
    ["Delhi",28.6139,77.2090,"2028-03-28"],
    ["Dehradun",30.3165,78.0322,"2028-03-28"],
    ["Moradabad",28.8386,78.7733,"2028-03-28"],
    ["Thakurdwara",29.192,78.861,"2028-03-28"],
    ["Kashipur",29.21399,78.95693,"2028-03-28"], // exact Drik GeoNames 1267579
    ["Ramnagar",29.5,79.1333333333,"2028-03-29"],
    ["Almora",29.6167,79.6667,"2028-03-29"]
  ];
  const rows=[];
  const futureYears=new Map();
  const retainAstronomy=annualReview=>{
    const {schemaVersion,year,dailyPanchang,location,library}=annualReview;
    assert.deepEqual(annualReview.catalog,[]);
    assert.equal(annualReview.sourceReview.legacyCatalogueIncluded,false);
    futureYears.set(year,{schemaVersion,year,dailyPanchang,location,library});
  };
  async function examine(year,location,expected,kind){
    const {annualReview}=await generateYear(year,{location,includeLegacyCatalogue:false});
    if(kind==="annual"&&year>=2032)retainAstronomy(annualReview);
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annualReview.dailyPanchang));
    const cycles=reviewTithiWindowCycles(days,[["matsya","चैत्र",2]],
      (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
    const windows=cycles.length===1&&cycles[0].monthKind==="regular"?cycles[0].windows:[];
    const spans=windows.map(w=>{
      const day=days.find(d=>d.date===w.date);
      const a=Date.parse(day?.sunrise),b=Date.parse(day?.sunset),length=b-a;
      const start=a+length*3/5,end=a+length*4/5;
      return {date:w.date,valid:a<b,daylightMinutes:length/60000,apStart:new Date(start).toISOString(),
        start:w.start,end:w.end,overlapMinutes:Math.max(0,Math.min(end,Date.parse(w.end))-Math.max(start,Date.parse(w.start)))/60000};
    });
    const covered=spans.filter(s=>s.valid&&s.overlapMinutes>0);
    const decision=threshold=>covered.length===1?covered[0].date:
      covered.length===2?(covered[1].overlapMinutes>=threshold(covered[1])?covered[1].date:covered[0].date):null;
    // Owner-approved primary empirical rule: exactly 25 minutes,
    // inclusive, only when BOTH Aparahna windows overlap. This is
    // research, not a confirmed textual threshold or public date rule.
    const candidate=decision(()=>25);
    const row={kind,year,location:location.name,expected,candidate,
      daylight30:decision(s=>s.daylightMinutes/30),
      fixed24:decision(()=>24),fixed25:candidate,fixed26:decision(()=>26),
      daylight30PlusOne:decision(s=>s.daylightMinutes/30+1),spans};
    const actual=production.calculate({year,dailyPanchang:annualReview.dailyPanchang});
    row.guarded=actual.date??null;
    row.guardedEvidence=actual.evidence??null;
    const near=covered.length===2&&Math.abs(covered[1].overlapMinutes-25)<1;
    if(near){
      assert.equal(actual.date,undefined,location.name+" near-threshold case must remain unresolved");
      assert.equal(actual.evidence,"matsya-dual-aparahna-threshold-uncertain");
    }else assert.equal(actual.date,expected,location.name+" "+year+" guarded date");
    rows.push(row);
    console.log("MATSYA_GHATI_EXPERIMENT="+JSON.stringify(row));
  }
  for(const expected of refs)await examine(Number(expected.slice(0,4)),{name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},expected,"annual");
  // Reuse the already-generated Pithoragarh years. Only one additional
  // astronomical year (2041) is needed to witness the 2040 year seam.
  retainAstronomy((await generateYear(2041,{location:{name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},includeLegacyCatalogue:false})).annualReview);
  const futureFailures=[],futureIds=new Set();
  for(let year=2033;year<=2040;year++){
    const input={annual:futureYears.get(year),previous:futureYears.get(year-1),next:futureYears.get(year+1),catalogue,astronomy};
    try{
      const result=calculateDirectAnnualScope(input);
      assert.equal(result.publishable,false);
      assert.equal(result.completeYear,false);
      assert.equal(getHybridFestivalMonth(result,year,1),null);
      const data=result.calculation;
      if(year===2039){
        const navami=data.automatic.records.find(r=>r.ruleId==="navratri-mahanavami-evening-udaya");
        assert.equal(navami.date,"2039-10-25");
        assert.equal(navami.calculationEvidence,"navami-unique-udaya-local-daylight-homa-witness");
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===navami?{...r,calculationEvidence:"navami-unique-udaya-no-ashtami-viddha-window"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(x=>
          x.occurrenceId===navami.occurrenceId&&x.reason==="independent-navami-homa-basis-mismatch"));
      }
      if(year===2034||year===2035){
        const navami=data.automatic.records.filter(r=>r.ruleId==="navratri-mahanavami-evening-udaya");
        const date=year===2034?"2034-10-21":"2035-10-10";
        assert.equal(navami.length,1);
        assert.equal(navami[0].date,date);
        assert.equal(navami[0].calculationEvidence,"navami-repeated-first-full-day-second-pratah-tail");
        const card=data.catalogue.templates.find(t=>t.key===navami[0].contentKey);
        assert.ok(!card.muhurtaRule);
        const tomorrow=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
        for(const [patch,reason] of [
          [{date:tomorrow,selectedDate:tomorrow},"date-outside-independent-occurrence"],
          [{calculationEvidence:"navami-unique-udaya-no-ashtami-viddha-window"},"independent-mahanavami-basis-mismatch"]
        ]){
          const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===navami[0]?{...r,...patch}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===navami[0].occurrenceId&&i.reason===reason));
        }
      }
      console.log("FUTURE_DIRECT_SCOPE="+JSON.stringify({year,scopes:result.scopes,
        expected:result.coverage?.expected??null,coverageIssues:result.coverage?.issues??null,
        catalogueOutsideBindings:result.catalogueOutsideBindings.length,
        selected:data?.automatic.records.filter(r=>r.calculationStatus==="selected").length??null,
        held:data?.automatic.records.filter(r=>r.calculationStatus==="unresolved").length??null,
        blockers:result.issues.map(r=>({contentKey:r.contentKey,occurrenceId:r.occurrenceId,reason:r.reason,side:r.side})),
        completeYear:false,publishable:false}));
      assert.ok(data,"direct composition unavailable");
      const gita=assertGitaCompanion(result,input.annual);
      if(year===2033){
        const rows=data.automatic.records.filter(r=>r.ruleId==="ganesh-chaturthi-madhyahna");
        assert.deepEqual(rows.map(r=>[r.date,r.ruleVersion,r.hinduTithi,r.calculationEvidence]),[
          ["2033-08-28","2","भाद्रपद शुक्ल चतुर्थी","dharmasindhu-ganesh-full-first-madhyahna-over-later-partial"]
        ]);
        for(const [fields,reason] of [
          [{date:"2033-08-29",selectedDate:"2033-08-29"},"date-outside-independent-occurrence"],
          [{calculationEvidence:"ordinary-madhyahna"},"independent-ganesh-madhyahna-basis-mismatch"]
        ]){
          const invalid={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===rows[0]?{...r,...fields}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,invalid,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===rows[0].occurrenceId&&i.reason===reason),reason);
        }
      }
      if(year===2034||year===2039){
        const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===gita?{...r,date:year+"-"+(year===2034?"12-22":"12-25"),
            selectedDate:year+"-"+(year===2034?"12-22":"12-25")}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===gita.occurrenceId&&i.reason==="independent-gita-mokshada-companion-mismatch"));
      }
      if(year===2039){
        const kalaratri=data.automatic.records.filter(r=>r.contentKey==="शारदीय नवरात्र सप्तमी माँ कालरात्रि");
        assert.deepEqual(kalaratri.map(r=>[r.date,r.calculationEvidence]),[
          ["2039-10-23","sharad-saptami-between-sunrises-kalaratri-calendar"]
        ]);
        const wrong={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===kalaratri[0]?{...r,calculationEvidence:"navratri-unique-regular-sunrise"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrong,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===kalaratri[0].occurrenceId&&i.reason==="independent-sharad-saptami-kshaya-basis-mismatch"));
      }
      const bhishma=data.automatic.records.filter(r=>/^bhishma-/.test(r.ruleId));
      const same={2034:"01-27",2036:"02-05",2038:"02-12",2039:"02-01"}[year];
      if(same){
        assert.deepEqual(bhishma.map(r=>[r.contentKey,r.date]),[["भीष्माष्टमी एवं भीष्म तर्पण",year+"-"+same]]);
      }else if(year===2040){
        assert.deepEqual(bhishma.map(r=>[r.contentKey,r.date,r.calculationStatus]),
          [["भीष्माष्टमी श्राद्ध","2040-02-20","selected"],["भीष्म तर्पण","2040-02-20","selected"]]);
        assert.equal(bhishma[1].calculationEvidence,"kumbha-already-present-after-first-madhyahna");
        const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===bhishma[1]?{...r,date:"2040-02-19",selectedDate:"2040-02-19"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===bhishma[1].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        const wrongBasis={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===bhishma[1]?{...r,calculationEvidence:"kumbha-already-present-no-prior-daylight-ashtami"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrongBasis,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===bhishma[1].occurrenceId&&i.reason==="independent-bhishma-kumbha-tarpana-basis-mismatch"));
      }else if(year===2033||year===2035){
        const chosen=year===2033?"2033-02-06":"2035-02-15";
        assert.deepEqual(bhishma.map(r=>[r.contentKey,r.date]),[
          ["भीष्माष्टमी श्राद्ध",chosen],["भीष्म तर्पण",chosen]
        ]);
        assert.equal(bhishma[1].calculationStatus,"selected");
        assert.equal(bhishma[1].calculationEvidence,"local-tradition-ashtami-between-sunrises-madhyahna");
        const wrong={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===bhishma[1]?{...r,calculationEvidence:"unique-regular-makara-ashtami-at-local-sunrise"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrong,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===bhishma[1].occurrenceId&&i.reason==="independent-bhishma-local-tarpana-basis-mismatch"));
      }else if(year===2037){
        assert.deepEqual(bhishma.map(r=>[r.contentKey,r.date]),[["भीष्माष्टमी श्राद्ध","2037-01-24"],["भीष्म तर्पण","2037-01-25"]]);
        const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===bhishma[1]?{...r,date:"2037-01-24",selectedDate:"2037-01-24"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===bhishma[1].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      const kartikaRows=data.automatic.records.filter(r=>r.contentKey==="कार्तिक मास प्रारंभ");
      const kartikaDates=["10-09","10-28","10-18","10-06","10-25","10-14","11-01","10-21"];
      assert.deepEqual(kartikaRows.map(r=>r.date),[year+"-"+kartikaDates[year-2033]]);
      const kartika=kartikaRows[0];
      assert.equal(kartika.ruleVersion,"2");
      assert.equal(kartika.hinduTithi,"कार्तिक कृष्ण "+(year===2035?"द्वितीया":"प्रतिपदा"));
      if(year===2035){
        assert.equal(kartika.calculationEvidence,"purnimanta-kartika-first-sunrise-after-pratipada-kshaya");
        const tamper=overrides=>({...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===kartika?{...r,...overrides}:r)}});
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({date:"2035-10-17",selectedDate:"2035-10-17"}),result.adjacentOccurrences)
          .issues.some(i=>i.occurrenceId===kartika.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        assert.ok(auditDirectOccurrenceCoverage(input,tamper({hinduTithi:"कार्तिक कृष्ण प्रतिपदा"}),result.adjacentOccurrences)
          .issues.some(i=>i.occurrenceId===kartika.occurrenceId&&i.reason==="independent-month-start-sunrise-tithi-mismatch"));
        const seam=input.annual.dailyPanchang.filter(d=>d.date>="2035-10-17"&&d.date<="2035-10-19");
        assert.equal(selectPurnimantaKartikaStart({year,dailyPanchang:seam}).date,kartika.date);
        assert.deepEqual(selectPurnimantaKartikaStart({year,dailyPanchang:seam.slice(1)}),{});
        const editSeam=(i,edit)=>seam.map((d,j)=>i===j?edit(d):d);
        const adhika=editSeam(1,d=>({...d,sunriseTithi:{...d.sunriseTithi,masa:"अधिक कार्तिक"}}));
        assert.deepEqual(selectPurnimantaKartikaStart({year,dailyPanchang:adhika}),{});
        const isPratipada=t=>t.tithi==="प्रतिपदा",isDvitiya=t=>t.tithi==="द्वितीया";
        assert.equal(seam[0].tithiIntervals.filter(isPratipada).length,1);
        assert.equal(seam[0].tithiIntervals.filter(isDvitiya).length,1);
        const gap=editSeam(0,d=>({...d,tithiIntervals:d.tithiIntervals.filter(t=>!isPratipada(t))}));
        assert.deepEqual(selectPurnimantaKartikaStart({year,dailyPanchang:gap}),{});
        const nearSunrise=new Date(Date.parse(seam[1].sunrise)-30000).toISOString();
        const near=editSeam(0,d=>({...d,tithiIntervals:d.tithiIntervals.map(t=>isPratipada(t)
          ?{...t,endTime:nearSunrise}:isDvitiya(t)?{...t,startTime:nearSunrise}:t)}));
        assert.deepEqual(selectPurnimantaKartikaStart({year,dailyPanchang:near}),{});
      }
      if(year===2035){
        const row=data.automatic.records.find(r=>r.contentKey==="रक्षाबंधन श्रावण पूर्णिमा");
        assert.equal(row.calculationStatus,"selected");
        assert.equal(row.date,"2035-08-18");
        assert.equal(row.calculationEvidence,"dharmasindhu-dual-udaya-short-tail-prior-day");
        const altered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===row?{...r,date:"2035-08-19",selectedDate:"2035-08-19"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,altered,result.adjacentOccurrences).issues
          .some(i=>i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      if(year===2038||year===2039||year===2040){
        const row=data.automatic.records.find(r=>r.ruleId==="dhanteras-pradosha-date");
        if(year===2038){
          assert.equal(row.date,"2038-10-26");
          assert.equal(row.calculationEvidence,"dhanteras-no-pradosha-unique-udaya-calendar-only");
          const forged={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===row?{...r,calculationEvidence:"unique-regular-pradosha-vyapti"}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,forged,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===row.occurrenceId&&i.reason==="independent-dhanteras-calendar-basis-mismatch"));
        }else{
          assert.equal(row.date,year===2039?"2039-11-14":"2040-11-02");
          assert.equal(row.calculationEvidence,year===2039
            ?"dhanteras-dual-pradosha-later-sunset-greater":"unique-regular-pradosha-vyapti");
          if(year===2039){
            const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
              r===row?{...r,date:"2039-11-13",selectedDate:"2039-11-13"}:r)}};
            assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
              i.occurrenceId===row.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
          }
        }
      }
      const karka=data.automatic.records.find(r=>r.contentKey==="कर्क संक्रान्ति");
      assert.equal(karka.ruleVersion,"2");
      assert.equal(karka.calculationStatus,"selected");
      const karkaEvidence=JSON.parse(karka.calculationEvidence);
      if(year===2037){
        assert.equal(karka.date,"2037-07-16");
        assert.equal(karkaEvidence.calendarLabelOnly,true);
        assert.equal(karkaEvidence.ritualDate,null);
        assert.deepEqual(karkaEvidence.windows,[]);
        const tamper=fields=>({...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===karka?{...r,...fields}:r)}});
        for(const [fields,reason] of [
          [{date:"2037-07-17",selectedDate:"2037-07-17"},"date-outside-independent-occurrence"],
          [{calculationStatus:"unresolved",date:undefined,selectedDate:undefined},"missing-independently-selected-date"],
          [{calculationEvidence:JSON.stringify({...karkaEvidence,windows:[{start:karkaEvidence.nextSunrise}]})},
            "independent-karka-calendar-basis-mismatch"]
        ]){
          assert.ok(auditDirectOccurrenceCoverage(input,tamper(fields),result.adjacentOccurrences)
            .issues.some(i=>i.occurrenceId===karka.occurrenceId&&i.reason===reason),reason);
        }
      }else{
        assert.equal(karkaEvidence.calendarLabelOnly,undefined);
        assert.ok(karkaEvidence.windows.length>0);
      }
      if(year===2037){
        const sunFestival=data.automatic.records.find(r=>r.contentKey==="रथ सप्तमी / सूर्य जयंती");
        const basis="dharmasindhu-ratha-saptami-dual-arunodaya-first-partial";
        assert.equal(sunFestival.date,"2037-01-23");
        assert.equal(sunFestival.ruleVersion,"2");
        assert.equal(sunFestival.calculationEvidence,basis);
        for(const [fields,why] of [
          [{date:"2037-01-24",selectedDate:"2037-01-24"},"date-outside-independent-occurrence"],
          [{calculationEvidence:"arunodaya-start-tithi"},"independent-ratha-saptami-basis-mismatch"]
        ]){
          const tamper={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===sunFestival?{...r,...fields}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,tamper,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===sunFestival.occurrenceId&&i.reason===why),why);
        }
      }
      if(year===2037){
        const start=data.automatic.records.find(r=>r.contentKey==="चैत्र नवरात्रि प्रारंभ");
        assert.equal(start.date,"2037-03-17");
        assert.equal(start.ruleVersion,"2");
        assert.equal(start.calculationEvidence,"chaitra-repeated-pratipada-first-complete-sunrise-ghata");
        const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===start?
          {...r,date:"2037-03-18",selectedDate:"2037-03-18"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===start.occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      if(year===2033)assert.equal(data.automatic.records.find(r=>r.contentKey==="ऋषि पंचमी")?.calculationStatus,"selected");
      const batchTwo=data.automatic.records.filter(r=>["लाभ पंचमी","कंस वध","श्री बगलामुखी महाविद्या जयन्ती"].includes(r.contentKey));
      assert.equal(batchTwo.length,3);
      assert.equal(new Set(batchTwo.map(r=>r.contentKey)).size,3);
      console.log("ORDINARY_ANNUAL_BATCH_TWO="+JSON.stringify({year,rows:batchTwo}));
      const jayantis=data.automatic.records.filter(r=>["देवर्षि नारद जी की जयन्ती","श्री शनि जयन्ती"].includes(r.contentKey));
      assert.equal(jayantis.length,2);
      assert.equal(new Set(jayantis.map(r=>r.contentKey)).size,2);
      console.log("NARADA_SHANI_ANNUAL="+JSON.stringify({year,rows:jayantis}));
      const otherDevi=data.automatic.records.filter(r=>/^ordinary-annual-devi-(sayahna|udaya|nishita|pradosha)$/.test(r.ruleId));
      assert.equal(otherDevi.length,5);
      assert.equal(new Set(otherDevi.map(r=>r.contentKey)).size,5);
      // Owner-supplied local Drik app references: 2034 has short first-day
      // sunset coverage but greater next-day Sayahna; 2035 has no sunset coverage.
      const taraReference={2034:"2034-03-28",2035:"2035-04-16"}[year];
      if(taraReference){
        const tara=otherDevi.find(r=>r.contentKey==="श्री तारा महाविद्या जयंती");
        assert.equal(tara?.calculationStatus,"selected");
        assert.equal(tara?.date,taraReference);
      }
      if(year===2036){
        const row=otherDevi.find(r=>r.contentKey==="श्री कमला महाविद्या जयंती");
        assert.equal(row?.calculationStatus,"selected");
        assert.equal(row?.date,"2036-10-18");
        const teej=data.automatic.records.filter(r=>r.contentKey==="हरियाली तीज");
        assert.equal(teej.length,1);
        assert.equal(teej[0].date,"2036-07-25");
        assert.equal(teej[0].calculationEvidence,"hariyali-teej-kshaya-one-day-full-madhyahna");
      }
      console.log("OTHER_MAHAVIDYA_ANNUAL="+JSON.stringify({year,rows:otherDevi}));
      const deviFull=data.automatic.records.filter(r=>r.ruleId==="ordinary-annual-devi-purnima");
      assert.equal(deviFull.length,7);
      assert.equal(new Set(deviFull.map(r=>r.contentKey)).size,7);
      for(const row of deviFull){
        const full=data.automatic.records.find(r=>r.ruleId==="purnima-general-udaya-review"&&r.hinduTithi===row.hinduTithi);
        assert.ok(full,row.contentKey);
        assert.equal(row.calculationStatus,full.calculationStatus,row.contentKey);
        if(full.calculationStatus==="selected")assert.equal(row.date,full.date,row.contentKey);
      }
      console.log("DEVI_PURNIMA_ANNUAL="+JSON.stringify({year,rows:deviFull}));
      const mahavidya=data.automatic.records.filter(r=>r.ruleId.startsWith("ordinary-annual-mahavidya-"));
      assert.equal(mahavidya.length,2);
      assert.equal(new Set(mahavidya.map(r=>r.contentKey)).size,2);
      const mahavidyaWitnesses={
        2035:{"श्री छिन्नमस्ता महाविद्या जयंती":"2035-05-20","श्री धूमावती महाविद्या जयंती":"2035-06-13"},
        2036:{"श्री धूमावती महाविद्या जयंती":"2036-06-01"},
        2038:{"श्री छिन्नमस्ता महाविद्या जयंती":"2038-05-17"}
      }[year]||{};
      for(const [key,date] of Object.entries(mahavidyaWitnesses)){
        const row=mahavidya.find(r=>r.contentKey===key);
        assert.equal(row?.calculationStatus,"selected",key);
        assert.equal(row?.date,date,key);
      }
      if(year===2035)assert.equal(mahavidya.find(r=>r.contentKey==="श्री धूमावती महाविद्या जयंती")?.calculationEvidence,"mahavidya-madhyahna-dual-later-sunrise-longer");
      console.log("MAHAVIDYA_ANNUAL="+JSON.stringify({year,rows:mahavidya}));
      // Record physical and ritual-window evidence for the remaining
      // ordinary annual exceptions without changing any date decision.
      const ordinaryException={
        2035:["ललिता सप्तमी","भाद्रपद",6],
        2037:["नर्मदा जयंती","माघ",6],
        2038:["विवाह पंचमी","मार्गशीर्ष",4],
        2039:["विवाह पंचमी","मार्गशीर्ष",4]
      }[year];
      if(ordinaryException){
        const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
        const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
        const {reviewTithiWindowCycles}=await import("../festival-tithi-partitions.mjs");
        const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(input.annual.dailyPanchang));
        const [key,month,index]=ordinaryException;
        const local=reviewTithiWindowCycles(days,[ordinaryException],
          (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day");
        const midday=reviewTithiWindowCycles(days,[ordinaryException],day=>{
          const a=Date.parse(day.sunrise),b=Date.parse(day.sunset);
          return [a+(b-a)*2/5,a+(b-a)*3/5];
        },"madhyahna");
        const dates=new Set(local.flatMap(c=>[c.firstEvidenceDate,...c.windows.map(w=>w.date)]));
        const geometry=days.filter(d=>dates.has(d.date)).map(d=>({
          date:d.date,sunrise:d.sunrise,sunset:d.sunset,masa:d.masa,sunriseMasa:d.sunriseMasa,
          target:d.tithis.filter(t=>t.index===index)
        }));
        const actual=data.automatic.records.filter(r=>r.contentKey===key);
        assert.equal(actual.length,1);
        // Owner screenshots of Drik Panchang for Pithoragarh, Dec 9 2026.
        // Daily pages show Saptami through the following sunrise, but
        // do not show exact start/end. Vivaha pages give both endpoints.
        const refs={
          2035:{date:"2035-09-08",sunrise:"2035-09-08T05:50:00+05:30",basis:"ordinary-vriddhi-complete-sunrise-day"},
          2037:{date:"2037-01-23",sunrise:"2037-01-23T07:03:00+05:30",basis:"ordinary-vriddhi-complete-sunrise-day"},
          2038:{date:"2038-11-30",start:"2038-11-30T07:37:00+05:30",end:"2038-12-01T06:15:00+05:30",basis:"vivaha-panchami-kshaya-full-madhyahna"},
          2039:{date:"2039-12-19",start:"2039-12-19T08:23:00+05:30",end:"2039-12-20T06:04:00+05:30",basis:"vivaha-panchami-kshaya-full-madhyahna"}
        };
        const ref=refs[year],cycle=local.filter(c=>c.monthKind==="regular");
        assert.equal(cycle.length,1);
        const windows=cycle[0].windows;
        assert.equal(actual[0].date,ref.date,key);
        assert.equal(actual[0].calculationStatus,"selected");
        assert.equal(actual[0].calculationEvidence,ref.basis);
        assert.equal(actual[0].ruleVersion,"2");
        assert.equal(data.inventory.records.filter(r=>r.contentKey===key).length,1);
        assert.deepEqual(data.catalogue.templates.find(t=>t.key===key),catalogue.templates.find(t=>t.key===key));
        if(ref.sunrise){
          assert.equal(windows.length,3);
          assert.equal(windows[1].date,ref.date);
          assert.equal(windows[1].start,geometry.find(d=>d.date===ref.date).sunrise);
          assert.equal(windows[1].end,windows[2].start);
          assert.ok(Math.abs(Date.parse(windows[1].start)-Date.parse(ref.sunrise))<=120000);
        }else{
          assert.equal(windows.length,1);
          for(const [actualTime,expectedTime] of [[windows[0].start,ref.start],[windows[0].end,ref.end]])
            assert.ok(Math.abs(Date.parse(actualTime)-Date.parse(expectedTime))<=120000,JSON.stringify({actualTime,expectedTime}));
        }
        const wrong=new Date(Date.parse(ref.date)+86400000).toISOString().slice(0,10);
        const tampered={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r.occurrenceId===actual[0].occurrenceId?{...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,tampered,result.adjacentOccurrences).issues.some(i=>i.occurrenceId===actual[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
        console.log("ORDINARY_SUNRISE_EXCEPTION="+JSON.stringify({year,key,month,index,local,midday,geometry,actual}));
      }
      const splitHalaDate={2033:"08-16",2034:"09-04",2038:"08-21",2039:"08-10"}[year];
      if(splitHalaDate||year===2035||year===2037||year===2040){
        const [key,date,wrong,basis]=splitHalaDate?
          ["हलषष्ठी हरछठ",year+"-"+splitHalaDate,new Date(Date.parse(year+"-"+splitHalaDate)-86400000).toISOString().slice(0,10),"hala-sole-later-udaya-calendar-only"]:year===2035?
          ["हलषष्ठी हरछठ","2035-08-24","2035-08-25","hala-no-sunrise-full-madhyahna"]:year===2037?
          ["हलषष्ठी हरछठ","2037-09-01","2037-08-31","hala-later-full-madhyahna-and-sole-udaya"]:
          ["अहोई अष्टमी","2040-10-27","2040-10-28","witnessed-first-full-second-partial-pradosha"];
        const rows=data.automatic.records.filter(r=>r.contentKey===key);
        assert.deepEqual(rows.map(r=>[r.date,r.calculationEvidence]),[[date,basis]]);
        const forged={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===rows[0]?
          {...r,date:wrong,selectedDate:wrong}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,forged,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===rows[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      if(year===2039){
        const jit=data.automatic.records.filter(r=>r.ruleId==="jivitputrika-ashwin-unique-udaya");
        assert.deepEqual(jit.map(r=>[r.date,r.calculationEvidence]),[["2039-09-11","jivitputrika-nija-ashwin-before-adhika"]]);
        const forged={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>r===jit[0]?
          {...r,date:"2039-10-10",selectedDate:"2039-10-10"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,forged,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===jit[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      assert.ok(result.coverage,"independent coverage missing");
      assert.deepEqual(result.coverage.issues,[]);
      assert.equal(result.scopes.length,year<2031?13:16);
      const anant=data.automatic.records.filter(r=>r.ruleId==="anant-bhadrapada-chaturdashi-udaya");
      assert.deepEqual(anant.map(r=>[r.date,r.contentKey,r.hinduTithi]),[[
        year+"-"+["09-08","09-27","09-16","09-04","09-23","09-12","09-01","09-19"][year-2033],
        "अनंत चतुर्दशी","भाद्रपद शुक्ल चतुर्दशी"
      ]]);
      assertVisarjanCompanion(data,anant);
      const haritalika=data.automatic.records.filter(r=>r.ruleId==="haritalika-bhadrapada-tritiya-chaturthi");
      assert.deepEqual(haritalika.map(r=>[r.date,r.hinduTithi]),[[
        year+"-"+["08-28","09-15","09-04","08-24","09-12","09-02","08-22","09-09"][year-2033],
        "भाद्रपद शुक्ल तृतीया"
      ]]);
      const gangaur=data.automatic.records.filter(r=>r.ruleId==="gangaur-chaitra-tritiya-chaturthi");
      assert.deepEqual(gangaur.map(r=>[r.date,r.hinduTithi]),[[
        year+"-"+["04-02","03-22","04-11","03-30","03-20","04-07","03-27","04-14"][year-2033],
        "चैत्र शुक्ल तृतीया"
      ]]);
      if(year===2034){
        assert.equal(gangaur[0].calculationEvidence,"dharmasindhu-gauri-tritiya-no-later-dawn");
        const wrong={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
          r===gangaur[0]?{...r,date:"2034-03-23",selectedDate:"2034-03-23"}:r)}};
        assert.ok(auditDirectOccurrenceCoverage(input,wrong,result.adjacentOccurrences).issues.some(i=>
          i.occurrenceId===gangaur[0].occurrenceId&&i.reason==="date-outside-independent-occurrence"));
      }
      const dd=["12-05","12-24","12-14","12-03","12-22","12-11","12-29","12-17"][year-2033];
      const datta=data.automatic.records.filter(r=>r.ruleId==="dattatreya-margashirsha-purnima-pradosha");
      const db=year===2037?"dattatreya-sunset-and-greater-pradosha-after-late-onset":
        [2039,2040].includes(year)?"dattatreya-complete-pradosha-over-next-short-tail":
        "unique-regular-margashirsha-purnima-pradosha";
      assert.deepEqual(datta.map(r=>[r.date,r.ruleVersion,r.calculationEvidence]),[[year+"-"+dd,"2",db]]);
      if([2037,2039,2040].includes(year)){
        const wrong=new Date(Date.parse(datta[0].date)+(year===2037?-1:1)*86400000).toISOString().slice(0,10);
        for(const [fields,reason] of [
          [{date:wrong,selectedDate:wrong},"date-outside-independent-occurrence"],
          [{calculationEvidence:"unique-regular-margashirsha-purnima-pradosha"},"independent-dattatreya-pradosha-basis-mismatch"]
        ]){
          const changed={...data,automatic:{...data.automatic,records:data.automatic.records.map(r=>
            r===datta[0]?{...r,...fields}:r)}};
          assert.ok(auditDirectOccurrenceCoverage(input,changed,result.adjacentOccurrences).issues.some(i=>
            i.occurrenceId===datta[0].occurrenceId&&i.reason===reason),reason);
        }
      }
      const govardhan=data.automatic.records.filter(r=>r.ruleId==="govardhan-kartika-pratipada");
      assert.deepEqual(govardhan.map(r=>[r.date,r.hinduTithi]),[
        [year+"-"+["10-24","11-11","10-31","10-20","11-08","10-28","11-16","11-05"][year-2033],"कार्तिक शुक्ल प्रतिपदा"]
      ]);
      assert.equal(result.coverage.expected,data.inventory.records.length);
      assert.equal(data.inventory.records.length,data.automatic.records.length);
      const saraswati=data.automatic.records.filter(r=>r.ruleId.startsWith("saraswati-"));
      assert.equal(saraswati.length,6);
      if(year===2033){
        const refs=["2033-10-01","2033-10-02","2033-10-03","2033-10-03","2033-10-03","2033-10-04"];
        const ids=["mula-avahana","purvashadha-puja","uttarashadha-balidan","shravana-visarjana","south-navami","vidyarambham-dashami"];
        for(let i=0;i<ids.length;i++)assert.equal(saraswati.find(r=>r.ruleId==="saraswati-"+ids[i])?.date,refs[i],ids[i]);
      }
      // Owner screenshots: 2034 five visible dated cards (avahana date
      // cropped), and explicit Pithoragarh 2035 Vidyarambham.
      if(year===2034){
        const refs={"purvashadha-puja":"2034-10-19","uttarashadha-balidan":"2034-10-20","shravana-visarjana":"2034-10-21","south-navami":"2034-10-21","vidyarambham-dashami":"2034-10-22"};
        for(const [id,date] of Object.entries(refs))assert.equal(saraswati.find(r=>r.ruleId==="saraswati-"+id)?.date,date,id);
      }
      if(year===2035)assert.equal(saraswati.find(r=>r.ruleId==="saraswati-vidyarambham-dashami")?.date,"2035-10-12");
      console.log("SARASWATI_ANNUAL="+JSON.stringify({year,rows:saraswati}));
      if([2034,2035].includes(year)){
        const geometry=input.annual.dailyPanchang.filter(d=>d.date>=(year===2034?"2034-10-20":"2035-10-09")&&d.date<=(year===2034?"2034-10-24":"2035-10-13")).map(d=>({date:d.date,sunrise:d.sunrise,sunset:d.sunset,sunriseTithi:d.sunriseTithi,tithiIntervals:d.tithiIntervals}));
        console.log("SARASWATI_VIDYARAMBHA_GEOMETRY="+JSON.stringify({year,geometry}));
      }
      // Owner screenshots: Pithoragarh local full-moon date and tithi
      // bounds. General date witnessed directly; fasting supported by
      // IGNOU Vrat Nirnaya, not claimed to be a separate app card.
      const purnimaRefs={
        2034:[["कार्तिक","2034-11-25","2034-11-25T07:56:00+05:30","2034-11-26T04:01:00+05:30"]],
        2035:[["मार्गशीर्ष","2035-12-14","2035-12-14T09:39:00+05:30","2035-12-15T06:02:00+05:30"]],
        2036:[["माघ","2036-02-11","2036-02-11T07:07:00+05:30","2036-02-12T03:37:00+05:30"],
          ["कार्तिक","2036-11-03","2036-11-03T06:25:00+05:30","2036-11-04T06:13:00+05:30"]],
        2037:[["फाल्गुन","2037-03-01","2037-03-01T09:45:00+05:30","2037-03-02T05:57:00+05:30"]]
      }[year]??[];
      for(const [month,date,start,end] of purnimaRefs){
        for(const suffix of [""," व्रत"]){
          const rows=data.automatic.records.filter(r=>r.contentKey===month+" पूर्णिमा"+suffix);
          assert.equal(rows.length,1);
          const row=rows[0],ev=JSON.parse(row.calculationEvidence);
          assert.equal(row.date,date);
          assert.equal(ev.selectionBasis,"purnima-kshaya-full-madhyahna");
          assert.equal(ev.sunriseDates.length,0);
          assert.equal(ev.windows.length,1);
          for(const [actual,expected] of [[ev.windows[0].start,start],[ev.windows[0].end,end]])
            assert.ok(Math.abs(Date.parse(actual)-Date.parse(expected))<=120000,JSON.stringify({actual,expected}));
        }
      }
      if([2033,2034].includes(year)){
        const {reviewAnnualShraddha}=await import("../scripts/annual-shraddha-evidence.mjs");
        const evidence=reviewAnnualShraddha(input.annual);
        const head=evidence.tithis.find(c=>c.index===15&&c.mahalayaPakshaMember);
        assert.equal(evidence.bharani.completeRegularPaksha,true);
        assert.equal(head?.monthEvidence?.basis,"contiguous-regular-ashwin-dwitiya-through-amavasya");
        const next=evidence.tithis.find(c=>c.index===16&&c.mahalayaPakshaMember);
        assert.equal(head.windows.at(-1).end,next.windows[0].start);
        const reference=year===2033?
          ["2033-09-09","2033-09-09T07:49:00+05:30","2033-09-10T04:14:00+05:30"]:
          ["2034-09-28","2034-09-28T08:26:00+05:30","2034-09-29T05:31:00+05:30"];
        assert.equal(head.selectedDate,reference[0]);
        for(const [actual,expected] of [[head.windows[0].start,reference[1]],[head.windows.at(-1).end,reference[2]]])
          assert.ok(Math.abs(Date.parse(actual)-Date.parse(expected))<=120000,JSON.stringify({actual,expected}));

        for(const key of ["प्रतिपदा श्राद्ध","महा भरणी श्राद्ध","सर्वपितृ अमावस्या"]){
          const row=data.automatic.records.find(r=>r.contentKey===key);
          assert.equal(row?.calculationStatus,"selected",key);
        }
        console.log("MAHALAYA_RECOVERED="+JSON.stringify({year,pratipada:head.selectedDate,monthEvidence:head.monthEvidence,
          bharani:evidence.bharani.selectedDate,amavasya:evidence.tithis.find(c=>c.index===29&&c.mahalayaPakshaMember)?.ritualCandidateDate}));
      }
      if([2038,2039].includes(year)){
        const {reviewAnnualShraddha}=await import("../scripts/annual-shraddha-evidence.mjs");
        const {bharani}=reviewAnnualShraddha(input.annual);
        const expected=year===2038?"2038-09-18":"2039-09-07";
        assert.equal(bharani.selectedDate,expected);
        assert.equal(bharani.reason,"unique-full-bharani-aparahna");
        assert.equal(bharani.aparahna.length,2);
        assert.equal(bharani.aparahna.filter(o=>o.full).length,1);
        assert.ok(bharani.aparahna.every(o=>o.durationMs>0));
        assert.equal(bharani.aparahna.find(o=>o.full).date,expected);
        const row=data.automatic.records.find(r=>r.contentKey==="महा भरणी श्राद्ध");
        assert.equal(row?.date,expected);
        assert.equal(row?.calculationStatus,"selected");
        console.log("BHARANI_FULL_APARAHNA="+JSON.stringify({year,expected,overlaps:bharani.aparahna}));
      }
      if(result.issues.some(i=>/श्राद्ध|सर्वपितृ/.test(i.contentKey??""))){
        const {reviewAnnualShraddha}=await import("../scripts/annual-shraddha-evidence.mjs");
        const evidence=reviewAnnualShraddha(input.annual);
        console.log("MAHALAYA_UNRESOLVED="+JSON.stringify({year,
          integrity:evidence.bharani.pakshaIntegrity,bharani:evidence.bharani,
          boundaryTithis:evidence.tithis.filter(c=>[15,29].includes(c.index)).map(c=>({
            index:c.index,monthKind:c.monthKind,firstEvidenceDate:c.firstEvidenceDate,
            windows:c.windows,aparahna:c.aparahna,reason:c.reason,selectedDate:c.selectedDate
          }))}));
      }
      const seamId="धर्मसावर्णि मन्वादि तिथि::2033-12-31";
      if(year===2033)assert.ok(!data.inventory.records.some(r=>r.occurrenceId===seamId),"January rite must not belong to December");
      if(year===2034){
        const seam=data.automatic.records.filter(r=>r.occurrenceId===seamId);
        assert.equal(seam.length,1,"retain cross-year Manvadi in actual owner year");
        assert.equal(seam[0].date,"2034-01-01");
      }
      for(const r of data.automatic.records){
        assert.ok(!futureIds.has(r.occurrenceId),"duplicate cross-year occurrence "+r.occurrenceId);
        futureIds.add(r.occurrenceId);
        if(r.calculationStatus==="selected")assert.ok(r.date?.startsWith(year+"-"),"selected date outside owner year");
        else{assert.equal(r.calculationStatus,"unresolved");assert.equal(r.date,undefined);}
      }
    }catch(error){
      futureFailures.push({year,error:String(error)});
      console.log("FUTURE_DIRECT_SCOPE_FAILURE="+JSON.stringify(futureFailures.at(-1)));
    }
  }
  assert.deepEqual(futureFailures,[],"Future scoped composition/coverage audit; not full calendar approval");
  for(const [name,latitude,longitude,expected] of cities)await examine(2028,{name,latitude,longitude,elevation:0},expected,"city");
  const mismatches=rows.filter(r=>r.candidate!==r.expected);
  const rejected=rows.filter(r=>r.daylight30!==r.expected);
  const describe=r=>({year:r.year,location:r.location,kind:r.kind,expected:r.expected,actual:r.candidate});
  console.log("MATSYA_GHATI_SUMMARY="+JSON.stringify({total:rows.length,daylight30:rows.length-rejected.length,
    daylight30PlusOne:rows.filter(r=>r.daylight30PlusOne===r.expected).length,
    fixed24:rows.filter(r=>r.fixed24===r.expected).length,
    fixed25:rows.length-mismatches.length,fixed26:rows.filter(r=>r.fixed26===r.expected).length,
    mismatches:mismatches.map(describe),researchPromotionReady:mismatches.length===0}));
  assert.equal(rows.length,22);
  assert.equal(rows.filter(r=>r.kind==="annual"&&r.candidate===r.expected).length,14);
  assert.deepEqual(rows.filter(r=>!r.guarded).map(r=>r.location),["Moradabad","Thakurdwara","Kashipur"]);
  assert.equal(rows.filter(r=>r.guarded===r.expected).length,19);
  assert.deepEqual(rejected.map(r=>r.location),["Thakurdwara","Kashipur"]);
  // Research regression locks the observed unresolved discrepancy;
  // passing this test is NOT a 22/22 reference match or release approval.
  // If the exact coordinate resolves it, report and re-review instead
  // of silently changing the baseline. No date override is applied.
  assert.deepEqual(mismatches.map(describe),[{year:2028,location:"Kashipur",kind:"city",expected:"2028-03-28",actual:"2028-03-29"}]);
  const k=rows.find(r=>r.location==="Kashipur");
  const later=k.spans.at(-1);
  assert.ok(later.overlapMinutes>=25&&later.overlapMinutes<26);
  assert.ok(rows.every(r=>r.fixed26===r.expected),"Retain fitted comparator without promoting it");
  // Explicit decision boundary at exact milliseconds, not minute rounding.
  const preferLater=ms=>ms>=25*60000;
  assert.equal(preferLater(1499999),false);
  assert.equal(preferLater(1500000),true);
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


test("2031–2040 partial calendars retain six approved, separate Saraswati cards",()=>{
  const expected=["avahana","balidan","puja","south-puja","vidyarambham","visarjana"];
  for(let year=2031;year<=2040;year++){
    const data=get("festivals/partial-"+year+".json");
    const cards=(data.events||[]).filter(row=>saraswatiCardKey(row));
    assert.equal(cards.length,6,year+" must contain six Sharad Saraswati cards");
    assert.deepEqual(cards.map(saraswatiCardKey).sort(),expected,year+" Saraswati identity coverage");
    assert.ok(cards.every(row=>row.reviewStatus==="approved"),year+" Saraswati cards must retain approved status");
    assert.ok(cards.every(row=>typeof row.date==="string"&&row.date.startsWith(year+"-")),year+" Saraswati dates must remain in their Gregorian year");
    assert.equal(new Set(cards.map(row=>saraswatiCardKey(row)+"|"+row.date)).size,6,year+" duplicate Saraswati identity/date");
  }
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
