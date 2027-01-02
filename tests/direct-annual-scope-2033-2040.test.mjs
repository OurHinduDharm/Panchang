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
