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
      assert.equal(result.coverage.expected-restored.length-household.length-gangaCards.length-ahoi.length-jit.length-hala.length-gangaur.length-haritalika.length-anant.length-Number(Boolean(visarjan))-gov.length-bhishma.length-ashtami.length-namedAmavasya.length-crescents.length-autumnMonthly.length-navami.length-samaveda.length-ratha.length-gupt.length-parana.length-ordinary.length-kojagara.length-rites.length-datta.length-shraddha.length-magha.length-chaturdashi.length-1, totals[year]);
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
        assert.deepEqual(held.map(r=>r.occurrenceId),[],JSON.stringify(result.issues));
        const jagaddhatri=data.automatic.records.find(r=>r.contentKey==="जगद्धात्री पूजा");
        assert.equal(jagaddhatri.calculationStatus,"selected");
        assert.equal(jagaddhatri.date,"2031-11-22");
        assert.equal(jagaddhatri.calculationEvidence,"jagaddhatri-kshaya-pratah-muhurta");
        assert.equal(annual(year).dailyPanchang.find(d=>d.date==="2031-11-22").sunriseTithi.tithi,"अष्टमी");
        assert.equal(annual(year).dailyPanchang.find(d=>d.date==="2031-11-23").sunriseTithi.tithi,"दशमी");
        assert.ok(data.automatic.records.every(r=>r.calculationStatus==="selected"));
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
