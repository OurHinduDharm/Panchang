import test from "node:test";
import assert from "node:assert/strict";
import {completeKaranaEvidence,reviewAnnualKarakaChaturthi,reviewNavratriGhata,navratriCatalogueComponent} from "../scripts/annual-existing-ritual-evidence.mjs";
import {buildAnnualFestivalReview,validateAnnualInput,buildRuleCoverageReview,buildRecurringFestivalReview,buildAnnualManvadiInventory,buildUnifiedFestivalDraft,resolvePradoshaTwoDayPrecedence,resolveSmartaEkadashiKshaya} from "../scripts/generate-annual-festival-review.mjs";
const year=2031;
const dailyPanchang=Array.from({length:365},(_,i)=>{
  const date=new Date(Date.UTC(year,0,i+1)).toISOString().slice(0,10);
  const selected=date==="2031-09-10";
  return {date,masa:selected?"भाद्रपद":"पौष",sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",tithiIntervals:[{index:selected?3:0,startTime:date+"T04:00:00Z",endTime:date+"T08:00:00Z"}]};
});
const annual={year,dailyPanchang};
const sourceMonths=Array.from({length:12},(_,i)=>({year:2030,month:i+1,events:i===8?[{date:"2030-09-01",title:"विनायक चतुर्थी",description:"पूजन करें।",articleUrl:"https://example.com/article",reviewStatus:"approved",muhurtaRule:"old-rule"},{date:"2030-09-02",title:"अमैप्ड पर्व"}]:[]}));
const manifest={year:2030,mappings:[{recordKey:"2030-09-01::विनायक चतुर्थी",observanceId:"x",ruleId:"vinayaka-chaturthi-madhyahna",lunarMonth:"भाद्रपद",paksha:"शुक्ल पक्ष",targetTithiIndex:3,classification:"manual-review"}]};
test("review batch resolves target year independently and preserves source copy without public approval",()=>{
 const output=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
 assert.equal(output.counts.selected,1);
 assert.equal(output.counts.unmapped,1);
 assert.equal(output.monthlyReview["2031-09"][0].selectedDate,"2031-09-10");
 assert.equal(output.monthlyReview["2031-09"][0].sourceContent.description,"पूजन करें।");
 assert.equal(output.monthlyReview["2031-09"][0].sourceContent.articleUrl,"https://example.com/article");
 assert.equal(output.monthlyReview["2031-09"][0].publishable,false);
 assert.equal(output.publishable,false);
 assert.equal(sourceMonths[8].events[0].date,"2030-09-01");
 assert.equal(Object.keys(output.monthlyReview).length,12);
});
test("missing daily data, duplicate mappings and missing source months fail closed",()=>{
 assert.throws(()=>validateAnnualInput({...annual,dailyPanchang:dailyPanchang.slice(1)},year));
 assert.throws(()=>buildAnnualFestivalReview({annual,manifest:{...manifest,mappings:[...manifest.mappings,...manifest.mappings]},sourceMonths,year}));
 assert.throws(()=>buildAnnualFestivalReview({annual,manifest,sourceMonths:sourceMonths.slice(1),year}));
});

test("historical selector coverage adds missing rule slots without treating titles as identities",()=>{
 const original=manifest.mappings[0];
 const history={year:2029,mappings:[{...original,recordKey:"2029-09-02::अलग नाम",title:"अलग नाम"},{...original,recordKey:"2029-09-03::पुनरावृत्ति",title:"पुनरावृत्ति"},{...original,lunarMonth:"अधिक",recordKey:"2029-01-01::अधिकमास"}]};
 const coverage=buildRuleCoverageReview({annual,manifests:[history,manifest],year,sourceYear:2030});
 assert.equal(coverage.sourceOccurrences,4);
 assert.equal(coverage.distinctRuleSelectors,2);
 assert.equal(coverage.additionalSelectors,1);
 const shared=coverage.slots.find(s=>s.inSourceYear);
 assert.equal(shared.sources.length,3);
 assert.deepEqual(shared.repeatedSourceYears,[2029]);
 assert.ok(shared.calculatedCandidateDate==="2031-09-10");
 const adhika=coverage.slots.find(s=>!s.inSourceYear);
 assert.equal(adhika.status,"manual-review");
 assert.equal(adhika.calculatedCandidateDate,null);
 assert.ok(coverage.slots.every(s=>s.publishable===false));
});

test("recurring observances resolve per lunar cycle, including intercalary months, instead of copying source-year count",()=>{
 const custom=structuredClone(annual);
 for(const date of ["2031-03-08","2031-04-07","2031-04-08"]){
   const day=custom.dailyPanchang.find(d=>d.date===date);
   day.masa=date.startsWith("2031-04")?"अधिक चैत्र":"चैत्र";
   // April two adjacent contexts share one physical tithi interval.
   const first=date.startsWith("2031-04")?"2031-04-07":"2031-03-08";
   const end=date.startsWith("2031-04")?"2031-04-08T02:00:00Z":date+"T08:00:00Z";
   day.tithiIntervals=[{index:3,startTime:first+"T04:00:00Z",endTime:end}];
 }
 const report=buildRecurringFestivalReview({annual:custom,year});
 const vinayaka=report.series.find(r=>r.ruleId==="vinayaka-chaturthi-madhyahna");
 assert.equal(vinayaka.counts.cycles,3);
 assert.equal(vinayaka.counts.selected,3);
 assert.deepEqual(vinayaka.occurrences.map(o=>o.selectedDate),["2031-03-08","2031-04-07","2031-09-10"]);
 assert.equal(vinayaka.occurrences[1].calendarMonthEvidence,"अधिक चैत्र");
 assert.ok(vinayaka.occurrences.every(o=>o.publishable===false));
});
test("recurring audit retains year-edge candidates for manual review",()=>{
 const custom=structuredClone(annual);
 custom.dailyPanchang[0].tithiIntervals=[{index:3,startTime:"2031-01-01T04:00:00Z",endTime:"2031-01-01T08:00:00Z"}];
 const report=buildRecurringFestivalReview({annual:custom,year});
 const first=report.series.find(r=>r.ruleId==="vinayaka-chaturthi-madhyahna").occurrences[0];
 assert.equal(first.selectedDate,null);
 assert.equal(first.status,"manual-review");
 assert.ok(first.warnings.includes("adjacent-year-context-required"));
});

test("same-year comparison distinguishes matches, date differences, and unresolved cards", () => {
  const source = structuredClone(sourceMonths);
  source[8].events.push(
    { date: "2030-09-10", title: "समान तिथि" },
    { date: "2030-09-11", title: "निर्णय शेष" }
  );
  const selector = manifest.mappings[0];
  const comparison = buildAnnualFestivalReview({
    annual: {
      year: 2030,
      dailyPanchang: dailyPanchang.map(day => ({
        ...day,
        date: day.date.replace("2031", "2030"),
        sunrise: day.sunrise.replace("2031", "2030"),
        sunset: day.sunset.replace("2031", "2030"),
        tithiIntervals: day.tithiIntervals.map(row => ({
          ...row,
          startTime: row.startTime.replace("2031", "2030"),
          endTime: row.endTime.replace("2031", "2030")
        }))
      }))
    },
    manifest: { ...manifest, mappings: [
      selector,
      { ...selector, recordKey: "2030-09-10::समान तिथि" },
      { ...selector, recordKey: "2030-09-11::निर्णय शेष", lunarMonth: "कार्तिक" }
    ] },
    sourceMonths: source,
    year: 2030
  }).comparison;
  assert.deepEqual(comparison.counts, { matched: 1, different: 1, unresolved: 1, unmapped: 1 });
  assert.deepEqual(comparison.differences.map(({ sourceDate, calculatedDate }) => [
    sourceDate, calculatedDate
  ]), [["2030-09-01", "2030-09-10"], ["2030-09-11", null]]);
});

import {readFile} from "node:fs/promises";
import {reviewAkshayaTritiya,reviewParashuramaNightEvidence,buildVaishakhaTritiyaComponentReview} from "../scripts/review-vaishakha-tritiya-components.mjs";
function tritiyaDays(start,end){
  const first="2030-05-04",second="2030-05-05",finish="2030-05-06";
  const day=(date,next)=>{
    const a=Date.parse(date+"T00:00:00Z"),b=Date.parse(next+"T00:00:00Z");
    const parts=[[1,a,Math.min(b,start)],[2,Math.max(a,start),Math.min(b,end)],[3,Math.max(a,end),b]];
    return {date,masa:"वैशाख",sunrise:new Date(a).toISOString(),sunset:date+"T12:00:00Z",nextSunrise:new Date(b).toISOString(),
      tithis:parts.filter(([,x,y])=>x<y).map(([index,x,y])=>({index,startTime:new Date(x).toISOString(),endTime:new Date(y).toISOString()}))};
  };
  return [day(first,second),day(second,finish)];
}
test("Akshaya Tritiya independently compares both shastric date variants and refuses a disagreement",()=>{
  const start=Date.parse("2030-05-04T05:00:00Z");
  const result=reviewAkshayaTritiya(tritiyaDays(start,Date.parse("2030-05-05T03:00:00Z")));
  assert.equal(result.candidateDate,"2030-05-05");
  assert.equal(result.publishable,false);
  const conflict=reviewAkshayaTritiya(tritiyaDays(start,Date.parse("2030-05-05T01:00:00Z")));
  assert.equal(conflict.candidateDate,null);
  assert.equal(conflict.variants.nirnayasindhu,"2030-05-05");
  assert.equal(conflict.variants.dharmasindhuSixFixedGhatis,"2030-05-04");
  const equality=reviewAkshayaTritiya(tritiyaDays(start,Date.parse("2030-05-05T02:24:00Z")));
  assert.equal(equality.candidateDate,null);
  assert.equal(equality.variants.dharmasindhuSixFixedGhatis,null);
});
test("Akshaya review fails closed for a missing interval, a broken cycle, and a gap in day dates",()=>{
  const days=tritiyaDays(Date.parse("2030-05-04T18:00:00Z"),Date.parse("2030-05-05T09:00:00Z"));
  assert.equal(reviewAkshayaTritiya(days).candidateDate,"2030-05-05");
  const incomplete=structuredClone(days);incomplete[1].tithis.pop();
  assert.equal(reviewAkshayaTritiya(incomplete).candidateDate,null);
  const gapped=structuredClone(days);gapped[1].date="2030-05-06";
  assert.equal(reviewAkshayaTritiya(gapped).candidateDate,null);
  const broken=structuredClone(days);broken[0].tithis[1].endTime="2030-05-04T23:00:00Z";
  assert.equal(reviewAkshayaTritiya(broken).candidateDate,null);
});
test("real 2030 composite does not assign Parashurama's date to Akshaya, Yugadi and Matangi",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
 const result=buildVaishakhaTritiyaComponentReview(annual);
 assert.equal(result.components[0].candidateDate,"2030-05-05");
 assert.equal(result.components[1].candidateDate,null);
 assert.equal(result.components[1].legacyCandidateDate,"2030-05-04");
 assert.equal(result.components[1].sharedRuleCandidateDate,null);
 assert.equal(result.components[1].sharedRuleStatus,"manual-review");
 assert.equal(result.components[1].firstYamaCandidateDate,"2030-05-05");
 assert.equal(result.components[1].evidence[0].firstYamaCoverageMs,0);
 assert.ok(result.components[1].evidence[1].firstYamaCoverageMs>0);
 assert.equal(result.components[2].candidateDate,"2030-05-05");
 assert.equal(result.components[3].candidateDate,"2030-05-05");
 assert.equal(result.components[3].sourcePolicy,"regular-udaya");
 assert.equal(result.components[3].status,"date-selected-needs-source-approval");
 assert.ok(result.components.every(r=>r.publishable===false));
 console.log("VAISHAKHA_TRITIYA_COMPONENTS="+JSON.stringify(result));
});

test("first-yama evidence distinguishes a quarter-night from three night muhurtas",()=>{
  const days=tritiyaDays(Date.parse("2030-05-04T14:30:00Z"),Date.parse("2030-05-05T13:00:00Z"));
  const r=reviewParashuramaNightEvidence(days,"2030-05-04");
  assert.equal(r.evidence[0].threeNightMuhurtasCoverageMs,0);
  assert.equal(r.evidence[0].firstYamaCoverageMs,30*60*1000);
  assert.equal(r.firstYamaCandidateDate,"2030-05-05");
  assert.equal(r.candidateDate,null);
  assert.equal(reviewParashuramaNightEvidence(days,"2030-05-05").candidateDate,"2030-05-05");
  const incomplete=structuredClone(days);incomplete[1].tithis.pop();
  assert.equal(reviewParashuramaNightEvidence(incomplete,"2030-05-05").candidateDate,null);
  const broken=structuredClone(days);broken[0].tithis[1].endTime="2030-05-04T23:00:00Z";
  assert.equal(reviewParashuramaNightEvidence(broken,"2030-05-05").candidateDate,null);
});

import {reviewTrisprishaSunriseCycle,buildEkadashiTrisprishaReview} from "../scripts/review-ekadashi-trisprisha.mjs";
function trisprishaDays(index=10){
  const rows=[[index-1,"2030-05-12T18:00:00Z","2030-05-13T03:00:00Z"],[index,"2030-05-13T03:00:00Z","2030-05-14T01:00:00Z"],[index+1,"2030-05-14T01:00:00Z","2030-05-14T22:00:00Z"],[index+2,"2030-05-14T22:00:00Z","2030-05-15T22:00:00Z"]];
  return ["2030-05-13","2030-05-14","2030-05-15"].map(date=>({date,masa:"वैशाख",sunrise:date+"T00:00:00Z",tithis:rows.map(([index,startTime,endTime])=>({index,startTime,endTime}))}));
}
test("Trisprisha geometry keeps householder and later observance candidates separate in both pakshas",()=>{
  for(const index of [10,25]){
    const result=reviewTrisprishaSunriseCycle(trisprishaDays(index),index);
    assert.equal(result.status,"source-review-required");
    assert.deepEqual(result.sunriseSequence,[index-1,index,index+2]);
    assert.equal(result.candidates.smartaHouseholderEarlier,"2030-05-13");
    assert.equal(result.candidates.mumukshuVaishnavaLater,"2030-05-14");
    assert.equal(result.paranaEvidence.dwadashiAtLaterFastNextSunrise,false);
    assert.equal(result.candidateDate,null);
    assert.equal(result.publishable,false);
  }
});
test("Trisprisha does not infer missing or conflicting evidence",()=>{
  const missing=trisprishaDays();for(const day of missing)day.tithis=day.tithis.filter(r=>r.index!==11);
  assert.equal(reviewTrisprishaSunriseCycle(missing,10).status,"manual-review");
  const conflicting=trisprishaDays();conflicting[1].tithis.push({index:9,startTime:"2030-05-14T00:30:00Z",endTime:"2030-05-14T02:00:00Z"});
  assert.equal(reviewTrisprishaSunriseCycle(conflicting,10).status,"manual-review");
  const normal=trisprishaDays();for(const day of normal){day.tithis[2].endTime="2030-05-15T01:00:00Z";day.tithis[3].startTime="2030-05-15T01:00:00Z";}
  assert.equal(reviewTrisprishaSunriseCycle(normal,10).status,"not-this-pattern");
  const gap=trisprishaDays();gap[0].date="2030-05-12";
  assert.equal(reviewTrisprishaSunriseCycle(gap,10).status,"manual-review");
});
test("real Pithoragarh 2030 Mohini has Dwadashi ksaya and separate candidate dates",async()=>{
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
  const report=buildEkadashiTrisprishaReview(annual);
  const result=report.occurrences.find(x=>x.sunriseDates[1]==="2030-05-14"&&x.index===10);
  assert.ok(result,"Mohini Trisprisha evidence must be derived from local data: "+JSON.stringify(report.incomplete));
  assert.deepEqual(result.sunriseSequence,[9,10,12]);
  assert.equal(result.candidates.smartaHouseholderEarlier,"2030-05-13");
  assert.equal(result.candidates.mumukshuVaishnavaLater,"2030-05-14");
  assert.equal(result.candidateDate,null);
  console.log("MOHINI_TRISPRISHA="+JSON.stringify(result));
});

import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
test("annual scanner normalization closes only the documented minute gap without mutating raw evidence",()=>{
 const day={date:"2032-06-01",tithis:[
  {index:9,startTime:"2032-06-01T00:00:00Z",endTime:"2032-06-01T03:00:00Z"},
  {index:10,startTime:"2032-06-01T03:01:00Z",endTime:"2032-06-01T12:00:00Z"},
  {index:11,startTime:"2032-06-01T12:02:00Z",endTime:"2032-06-01T18:00:00Z"},
  {index:13,startTime:"2032-06-01T18:01:00Z",endTime:"2032-06-02T00:00:00Z"}
 ]};
 const original=structuredClone(day);
 const [normalized]=normalizeAnnualTrisprishaPartitions([day]);
 assert.equal(normalized.tithis[1].startTime,"2032-06-01T03:00:00.000Z");
 assert.equal(normalized.tithis[2].startTime,original.tithis[2].startTime);
 assert.equal(normalized.tithis[3].startTime,original.tithis[3].startTime);
 assert.deepEqual(day,original);
 assert.deepEqual(normalizeAnnualTrisprishaPartitions([normalized]),[normalized]);
});

import {reviewTrisprishaParanaWindows} from "../ekadashi-trisprisha.mjs";
test("Trisprisha parana separates Hari Vasara, Aparahna and later Trayodashi evidence",()=>{
  const days=trisprishaDays().map(day=>({...day,sunset:day.date+"T12:00:00Z"}));
  const r=reviewTrisprishaParanaWindows(days,10);
  assert.equal(r.status,"source-review-required");
  assert.equal(r.hariVasaraEnd,"2030-05-14T06:15:00.000Z");
  assert.equal(r.earlierFast.pratah,null);
  assert.deepEqual(r.earlierFast.aparahna,{start:"2030-05-14T07:12:00.000Z",end:"2030-05-14T09:36:00.000Z"});
  assert.equal(r.earlierFast.postMadhyahna.end,"2030-05-14T12:00:00.000Z");
  assert.equal(r.laterFast.paranaDate,"2030-05-15");
  assert.equal(r.laterFast.trayodashiAtSunrise,true);
  assert.equal(r.laterFast.pratahDiagnostic.end,"2030-05-15T02:24:00.000Z");
  assert.equal(r.approvedWindow,null);
  assert.equal(r.publishable,false);
  const incomplete=structuredClone(days);delete incomplete[1].sunset;
  assert.equal(reviewTrisprishaParanaWindows(incomplete,10).status,"manual-review");
});
test("actual 2030 Mohini parana evidence is bounded by Hari Vasara, Dwadashi and local daylight",async()=>{
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
  const result=buildEkadashiTrisprishaReview(annual).occurrences.find(x=>x.sunriseDates[1]==="2030-05-14"&&x.index===10);
  const r=result.paranaReview;
  assert.equal(r.status,"source-review-required");
  assert.equal(r.earlierFast.paranaDate,"2030-05-14");
  assert.equal(r.earlierFast.pratah,null);
  assert.ok(r.earlierFast.aparahna);
  assert.ok(Date.parse(r.earlierFast.aparahna.start)>=Date.parse(r.hariVasaraEnd));
  assert.ok(Date.parse(r.earlierFast.postMadhyahna.end)<=Date.parse(result.dwadashi.end));
  assert.equal(r.laterFast.paranaDate,"2030-05-15");
  assert.equal(r.approvedWindow,null);
  console.log("MOHINI_PARANA_REVIEW="+JSON.stringify(r));
});

import {reviewNaradaTrisprishaCycle,resolveTrisprishaSourcePrecedence} from "../ekadashi-trisprisha.mjs";
function naradaDays(index=10,end="2032-06-02T22:50:00Z"){
 const rows=[[index,"2032-06-01T00:00:00Z","2032-06-01T23:00:00Z"],[index+1,"2032-06-01T23:00:00Z",end],[index+2,end,"2032-06-04T00:00:00Z"]];
 return ["2032-06-01","2032-06-02","2032-06-03"].map(date=>({date,masa:"ज्येष्ठ",sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",tithis:rows.map(([index,startTime,endTime])=>({index,startTime,endTime}))}));
}
test("Narada variant is distinct from sunrise Ekadashi and checks both late-night interpretations",()=>{
 for(const index of [10,25]){
  const days=naradaDays(index);
  const r=reviewNaradaTrisprishaCycle(days,index);
  assert.equal(r.status,"source-review-required");
  assert.equal(r.wholeDaylightDwadashi,true);
  assert.equal(r.lastNightDiagnostics.lastFourGhatis,true);
  assert.equal(r.candidateDate,null);
  assert.equal(reviewTrisprishaSunriseCycle(days,index).status,"not-this-pattern");
 }
 const broad=reviewNaradaTrisprishaCycle(naradaDays(10,"2032-06-02T17:00:00Z"),10);
 assert.equal(broad.status,"narada-broad-reading-only");
 const quarter=reviewNaradaTrisprishaCycle(naradaDays(10,"2032-06-02T21:30:00Z"),10);
 assert.equal(quarter.lastNightDiagnostics.lastYama,true);
 assert.equal(quarter.lastNightDiagnostics.lastFourGhatis,false);
 const conflict=naradaDays();conflict[1].tithis.push({index:9,startTime:"2032-06-02T03:00:00Z",endTime:"2032-06-02T04:00:00Z"});
 assert.equal(reviewNaradaTrisprishaCycle(conflict,10).status,"manual-review");
});
test("Trisprisha source precedence is explicit and retains the specific householder prohibition",()=>{
 const cycle=reviewTrisprishaSunriseCycle(trisprishaDays(),10);
 const earlier=resolveTrisprishaSourcePrecedence(cycle,"smarta-householder");
 assert.equal(earlier.selectedDate,"2030-05-13");
 assert.match(earlier.precedence.exception,/Kurma Purana/);
 const later=resolveTrisprishaSourcePrecedence(cycle,"vaishnava");
 assert.equal(later.selectedDate,"2030-05-14");
 assert.equal(later.publishable,false);
 assert.equal(resolveTrisprishaSourcePrecedence({...cycle,arunodaya:{tithiIndex:9}},"vaishnava").selectedDate,null);
 assert.equal(resolveTrisprishaSourcePrecedence(cycle,"smarta-mumukshu").selectedDate,"2030-05-14");
 assert.equal(resolveTrisprishaSourcePrecedence(cycle,undefined).selectedDate,null);
});

test("annual review carries explicit Trisprisha traditions without assigning Mohini's date to Siddhilakshmi",async()=>{
 const real=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
 const title="मोहिनी एकादशी / सिद्धिलक्ष्मी जयंती";
 const key="2030-05-13::"+title;
 const source=Array.from({length:12},(_,i)=>({year:2030,month:i+1,events:i===4?[{date:"2030-05-13",title}]:[]}));
 const mapping={recordKey:key,observanceId:"mohini",ruleId:"ekadashi-smarta-udaya",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:10,ekadashiTradition:"smarta-householder",classification:"manual-review"};
 const input={annual:real,manifest:{year:2030,mappings:[mapping]},sourceMonths:source,year:2030};
 const result=buildAnnualFestivalReview(input).decisions[0];
 assert.equal(result.calculatedCandidateDate,"2030-05-13");
 assert.equal(result.selectedDate,null);
 assert.equal(result.status,"manual-review");
 assert.ok(result.warnings.includes("composite-card-requires-independent-component-decisions"));
 assert.equal(result.trisprishaAlternatives[0].alternatives.find(x=>x.tradition==="vaishnava").selectedDate,"2030-05-14");
 assert.ok(result.trisprishaAlternatives[0].alternatives.every(x=>x.publishable===false));
 const single="मोहिनी एकादशी";
 source[4].events[0].title=single;
 mapping.recordKey="2030-05-13::"+single;
 const singleDecision=buildAnnualFestivalReview(input).decisions[0];
 assert.equal(singleDecision.selectedDate,"2030-05-13");
 assert.equal(singleDecision.publishable,false);
 const other={...mapping,recordKey:"2030-05-14::गौण मोहिनी",ekadashiTradition:"smarta-mumukshu"};
 const coverage=buildRuleCoverageReview({annual:real,manifests:[{year:2030,mappings:[mapping,other]}],year:2030,sourceYear:2030});
 assert.equal(coverage.distinctRuleSelectors,2);
 assert.deepEqual(coverage.slots.map(x=>x.calculatedCandidateDate),["2030-05-13","2030-05-14"]);
 const recurring=buildRecurringFestivalReview({annual:real,year:2030});
 const cycle=recurring.series.find(x=>x.ruleId==="ekadashi-smarta-udaya"&&x.targetTithiIndex===10).occurrences.find(x=>x.trisprishaAlternatives?.some(y=>y.sunriseDates[1]==="2030-05-14"));
 assert.ok(cycle);
 assert.equal(cycle.selectedDate,null);
 assert.equal(cycle.trisprishaAlternatives[0].alternatives.length,3);
});


test("2030 avatar components resolve independently without promoting combined source cards",async()=>{
  const {buildAvatarComponentReview}=await import("../scripts/review-avatar-components.mjs");
  const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url),"utf8"));
  const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
  for(const year of [2030,2031]){
    const annual=await read("ohd-annual-panchang-review-"+year+".json");
    const review=buildAvatarComponentReview({annual,sourceMonths,year});
    assert.equal(review.cards.length,4);
    assert.equal(review.counts.components,8);
    for(const card of review.cards){
      assert.equal(card.selectedDate,null);
      assert.equal(card.publishable,false);
      assert.deepEqual(card.sourceContent,sourceMonths.flatMap(m=>m.events).find(e=>e.date+"::"+e.title===card.recordKey));
      assert.ok(card.components.every(c=>!c.publishable));
    }
    const naga=review.cards.find(c=>c.sourceContent.title==="नाग पंचमी / कल्कि जयंती");
    assert.equal(naga.components.find(c=>c.title==="नाग पंचमी").selectedDate,null);
    assert.ok(naga.components.find(c=>c.title==="कल्कि जयंती").selectedDate?.startsWith(String(year)));
    const kurma=review.cards.find(c=>c.sourceContent.title.includes("कूर्म अवतार जयंती"));
    assert.equal(kurma.components.find(c=>c.title==="बुद्ध पूर्णिमा").selectedDate,null);
    assert.equal(kurma.components.find(c=>c.title==="कूर्म अवतार जयंती").selectedDate,year===2030?"2030-05-17":"2031-05-06");
    console.log("Avatar components:",JSON.stringify({year,counts:review.counts,cards:review.cards.map(c=>({title:c.sourceContent.title,components:c.components.map(x=>({title:x.title,date:x.selectedDate,status:x.status}))}))}));
  }
});


test("a rule for one slash-joined component cannot select the entire card, even in ordinary tithi cases",()=>{
 const source=structuredClone(sourceMonths);
 source[8].events[0].title="विनायक चतुर्थी / स्वतंत्र देवी जयंती";
 const mapping={...manifest.mappings[0],recordKey:"2030-09-01::"+source[8].events[0].title};
 const output=buildAnnualFestivalReview({annual,manifest:{...manifest,mappings:[mapping]},sourceMonths:source,year});
 const d=output.decisions[0];
 assert.equal(d.calculatedCandidateDate,"2031-09-10");
 assert.equal(d.selectedDate,null);
 assert.equal(d.status,"manual-review");
 assert.ok(d.warnings.includes("composite-card-requires-independent-component-decisions"));
 assert.equal(output.inventory.compositeMappedCards,1);
 assert.equal(output.monthlyReview["2031-09"].length,0);
 assert.equal(d.publishable,false);
});
test("stale or ambiguous mapping does not inflate source-card coverage",()=>{
 const source=structuredClone(sourceMonths);
 source[8].events.push({...source[8].events[0]});
 const stale={...manifest.mappings[0],recordKey:"2030-09-03::removed"};
 const result=buildAnnualFestivalReview({annual,manifest:{...manifest,mappings:[...manifest.mappings,stale]},sourceMonths:source,year});
 assert.deepEqual(result.counts,{sourceCards:3,mapped:0,selected:0,unresolved:0,unmapped:3});
 assert.equal(result.inventory.manifestMappings,2);
 assert.equal(result.inventory.staleOrAmbiguousMappings,2);
 assert.equal(result.inventory.sourceCardsAccountedFor,3);
 assert.deepEqual(result.mappingDiagnostics.map(x=>x.sourceMatches),[2,0]);
 assert.ok(result.mappingDiagnostics.every(x=>x.selectedDate===null&&!x.publishable));
 assert.throws(()=>buildAnnualFestivalReview({annual,manifest:{...manifest,mappings:[stale,stale]},sourceMonths:source,year}));
});


test("Akshaya shared rule independently computes 2030 and 2031 without approving source dates",async()=>{
  const {resolveFestivalObservanceFromAnnualPanchang}=await import("../festival-rule-engine.mjs");
  for(const year of [2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    const rule={id:"akshaya-tritiya",dateType:"tithi",ruleId:"akshaya-tritiya-purvahna-review",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:2,monthKind:"regular"};
    const evidence=buildVaishakhaTritiyaComponentReview(annual).components[0];
    const decision=resolveFestivalObservanceFromAnnualPanchang(rule,year,annual.dailyPanchang);
    assert.equal(decision.selectedDate,evidence.candidateDate);
    assert.equal(decision.publishable,false);
    assert.equal(decision.autoApproved,false);
    if(year===2030)assert.equal(decision.selectedDate,"2030-05-05");
    const wrongMonth=resolveFestivalObservanceFromAnnualPanchang({...rule,lunarMonth:"अधिक वैशाख",monthKind:"adhika"},year,annual.dailyPanchang);
    assert.equal(wrongMonth.selectedDate,null);
    console.log("AKSHAYA_SHARED_REVIEW="+JSON.stringify({year,date:decision.selectedDate,status:decision.status}));
  }
});
test("Akshaya evidence rejects contradictory simultaneous tithis",()=>{
 const days=tritiyaDays(Date.parse("2030-05-04T18:00:00Z"),Date.parse("2030-05-05T09:00:00Z"));
 days[1].tithis.push({index:3,startTime:"2030-05-05T02:00:00Z",endTime:"2030-05-05T03:00:00Z"});
 assert.equal(reviewAkshayaTritiya(days).candidateDate,null);
});


test("real annual Parashurama source preference is independent and remains unpublished",async()=>{
  const {resolveFestivalObservanceFromAnnualPanchang}=await import("../festival-rule-engine.mjs");
  for(const year of [2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    const r=resolveFestivalObservanceFromAnnualPanchang({id:"parashurama-jayanti",dateType:"tithi",ruleId:"parashurama-jayanti-pradosha-review",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:2,parashuramaSourcePolicy:"dharmasindhu-first-yama"},year,annual.dailyPanchang);
    if(year===2030)assert.equal(r.selectedDate,"2030-05-05");
    assert.equal(r.publishable,false);
    assert.equal(r.autoApproved,false);
    const report=buildVaishakhaTritiyaComponentReview(annual);
    assert.equal(report.components[1].dharmasindhuPolicyCandidateDate,r.selectedDate);
    console.log("PARASHURAMA_EXPLICIT_POLICY="+JSON.stringify({year,date:r.selectedDate,status:r.status}));
  }
});


test("standalone Parashurama uses explicit Dharmasindhu precedence; composite stays blocked",async()=>{
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
  const single="परशुराम जयंती", composite="अक्षय तृतीया / परशुराम जयंती";
  const dates="2030-05-05";
  const sourceMonths=Array.from({length:12},(_,i)=>({year:2030,month:i+1,events:i===4?[single,composite].map(title=>({date:dates,title})):[]}));
  const mappings=[single,composite].map((title,i)=>({recordKey:dates+"::"+title,title,observanceId:"parashurama-test-"+i,ruleId:"parashurama-jayanti-pradosha-review",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:2,classification:"manual-review"}));
  const manifest={year:2030,mappings};
  const r=buildAnnualFestivalReview({annual,manifest,sourceMonths,year:2030});
  const [a,b]=r.decisions;
  assert.equal(a.selector.parashuramaSourcePolicy,"dharmasindhu-first-yama");
  assert.equal(a.selectedDate,"2030-05-05");
  assert.equal(a.publishable,false);
  assert.equal(b.selector.parashuramaSourcePolicy,undefined);
  assert.equal(b.selectedDate,null);
  assert.ok(b.warnings.includes("composite-card-requires-independent-component-decisions"));
  const coverage=buildRuleCoverageReview({annual,manifests:[manifest],year:2030,sourceYear:2030});
  assert.equal(coverage.slots.length,2);
  assert.equal(coverage.slots.find(s=>s.selector.parashuramaSourcePolicy).calculatedCandidateDate,"2030-05-05");
  assert.ok(coverage.slots.every(s=>s.publishable===false));
});






test("one regular Phalguna Chaturdashi cycle routes only to Maha Shivaratri",()=>{
  const custom=structuredClone(annual);
  function setCycle(date,month){
    const i=custom.dailyPanchang.findIndex(d=>d.date===date);
    const d=custom.dailyPanchang[i],n=custom.dailyPanchang[i+1];
    const first=d.date,next=n.date,following=custom.dailyPanchang[i+2].date;
    const row=(index,startTime,endTime)=>({index,startTime,endTime,paksha:"कृष्ण पक्ष"});
    Object.assign(d,{masa:month,sunriseTithi:{masa:month},paksha:"कृष्ण पक्ष",tithiIntervals:[
      row(27,first+"T00:00:00Z",first+"T16:00:00Z"),row(28,first+"T16:00:00Z",next+"T00:00:00Z")]});
    Object.assign(n,{masa:month,sunriseTithi:{masa:month},paksha:"कृष्ण पक्ष",tithiIntervals:[
      row(28,next+"T00:00:00Z",next+"T18:10:00Z"),row(29,next+"T18:10:00Z",following+"T00:00:00Z")]});
  }
  setCycle("2031-02-19","फाल्गुन");
  setCycle("2031-03-20","चैत्र");
  setCycle("2031-04-20","अधिक फाल्गुन");
  setCycle("2031-05-20","अधिक अज्ञात");
  const report=buildRecurringFestivalReview({annual:custom,year});
  const maha=report.series.find(s=>s.ruleId==="mahashivaratri-nishita");
  const monthly=report.series.find(s=>s.ruleId==="masik-shivaratri-nishita");
  const pending=report.series.find(s=>s.ruleId==="shivaratri-cycle-identity-review");
  assert.equal(maha.occurrences.length,1);
  assert.equal(maha.occurrences[0].firstEvidenceDate,"2031-02-19");
  assert.equal(maha.occurrences[0].suppressStandaloneMonthlyCard,true);
  assert.equal(maha.occurrences[0].selectedDate,"2031-02-19");
  assert.equal(maha.occurrences[0].selectionBasis,"unique-full-nishita");
  assert.equal(maha.occurrences[0].sourcePolicy,"dharmasindhu-maha-nishita-precedence");
  assert.equal(maha.occurrences[0].publishable,false);
  assert.deepEqual(monthly.occurrences.map(o=>o.firstEvidenceDate),["2031-03-20","2031-04-20"]);
  assert.equal(monthly.occurrences[1].calendarMonthEvidence,"अधिक फाल्गुन");
  // The synthetic cycle has a full first Nishitha and partial second.
  // Identity is confirmed, but the monthly unequal-window policy remains
  // unresolved; the Maha full-over-partial policy must not leak here.
  assert.equal(monthly.occurrences[1].selectedDate,null);
  assert.ok(monthly.occurrences[1].warnings.includes("multiple-days-cover-karmakala-explicit-shastriya-tie-break-required"));
  // Independently exercise a unique monthly Nishitha in the same adhika
  // month: end before the second night's Nishitha begins.
  const next=custom.dailyPanchang.find(d=>d.date==="2031-04-21");
  next.tithiIntervals[0].endTime="2031-04-21T17:00:00Z";
  next.tithiIntervals[1].startTime="2031-04-21T17:00:00Z";
  const unique=buildRecurringFestivalReview({annual:custom,year}).series
    .find(s=>s.ruleId==="masik-shivaratri-nishita").occurrences
    .find(c=>c.firstEvidenceDate==="2031-04-20");
  assert.equal(unique.selectedDate,"2031-04-20");
  assert.equal(unique.calendarMonthEvidence,"अधिक फाल्गुन");
  assert.equal(unique.publishable,false);
  assert.deepEqual(pending.occurrences.map(o=>o.firstEvidenceDate),["2031-05-20"]);
  assert.equal(pending.occurrences[0].selectedDate,null);
  assert.equal(pending.occurrences[0].publishable,false);
  const all=[...maha.occurrences,...monthly.occurrences,...pending.occurrences];
  assert.equal(new Set(all.map(o=>o.firstEvidenceDate)).size,all.length);
});

test("Vaishakha Yugadi shraddha uses the later covered forenoon under Nirnayasindhu",async () => {
  for (const [year,expected] of [[2026,"2026-04-20"],[2027,"2027-05-09"]]) {
    const url = new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url);
    const annual = JSON.parse(await (await import("node:fs/promises")).readFile(url,"utf8"));
    const rite = buildVaishakhaTritiyaComponentReview(annual).components.find(c => c.id === "yugadi-shraddha");
    const [cycle] = rite.occurrences;
    assert.equal(cycle.windows.length,2);
    assert.equal(cycle.reason,"later-of-two-covered-forenoons");
    assert.equal(cycle.selectedDate,null);
    assert.equal(rite.candidateDate,expected);
    assert.equal(rite.publishable,false);
  }
});

test("recurring Vinayaka review holds the independently computed unequal Madhyahna source disagreement",()=>{
  const custom=structuredClone(annual);
  const at=(date,time)=>new Date(date+"T"+time+"+05:30").toISOString();
  const dates=["2031-06-23","2031-06-24","2031-06-25"];
  const rise=["05:43:12","05:43:26","05:43:41"].map((t,i)=>at(dates[i],t));
  const start=at(dates[0],"11:15:23"),end=at(dates[1],"13:27:45");
  const row=(index,startTime,endTime)=>({index,startTime,endTime,paksha:"शुक्ल पक्ष"});
  const [a,b,c]=dates.map(date=>custom.dailyPanchang.find(d=>d.date===date));
  Object.assign(a,{masa:"आषाढ़",sunrise:rise[0],sunset:at(dates[0],"18:53:15"),tithiIntervals:[row(2,rise[0],start),row(3,start,rise[1])]});
  Object.assign(b,{masa:"आषाढ़",sunrise:rise[1],sunset:at(dates[1],"18:53:26"),tithiIntervals:[row(3,rise[1],end),row(4,end,rise[2])]});
  c.sunrise=rise[2];
  const result=buildRecurringFestivalReview({annual:custom,year}).series
    .find(s=>s.ruleId==="vinayaka-chaturthi-madhyahna").occurrences
    .find(o=>o.firstEvidenceDate===dates[0]);
  assert.equal(result.vinayakaSourceReview.sourceCandidateDate,dates[0]);
  assert.equal(result.vinayakaSourceReview.purusharthaCandidateDate,dates[1]);
  assert.equal(result.vinayakaSourceReview.textualDisagreement,true);
  assert.equal(result.selectedDate,null);
  assert.equal(result.status,"manual-review");
  assert.ok(result.warnings.includes("vinayaka-textual-precedence-disagreement"));
  assert.equal(result.publishable,false);
  // The same physical cycle must not become selected through a historical mapping.
  const mappedManifest={year:2030,mappings:[{recordKey:"2030-06-01::विनायक चतुर्थी",observanceId:"vinayaka-ashadha",ruleId:"vinayaka-chaturthi-madhyahna",lunarMonth:"आषाढ़",paksha:"शुक्ल पक्ष",targetTithiIndex:3}]};
  const months=Array.from({length:12},(_,i)=>({year:2030,month:i+1,events:i===5?[{date:"2030-06-01",title:"विनायक चतुर्थी"}]:[]}));
  const mapped=buildAnnualFestivalReview({annual:custom,manifest:mappedManifest,sourceMonths:months,year}).decisions[0];
  assert.equal(mapped.selectedDate,null);
  assert.equal(mapped.status,"manual-review");
  assert.equal(mapped.vinayakaSourceReview.sourceCandidateDate,dates[0]);
  assert.equal(mapped.vinayakaSourceReview.purusharthaCandidateDate,dates[1]);
  assert.ok(mapped.warnings.includes("vinayaka-textual-precedence-disagreement"));
  const coverage=buildRuleCoverageReview({annual:custom,manifests:[mappedManifest],year,sourceYear:2030}).slots[0];
  assert.equal(coverage.status,"manual-review");
  assert.equal(coverage.vinayakaSourceReview.textualDisagreement,true);
  assert.equal(coverage.publishable,false);
});

test("2031 catalogue binds independent slots once and retains held components and both lunar months",async()=>{
  const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
  const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
  const annual=await read("ohd-annual-panchang-review-2031.json");
  const manifest=await read("reviews/observance-rule-mapping-2030.json");
  const result=buildAnnualFestivalReview({annual,manifest,sourceMonths,year:2031});
  const find=title=>result.decisions.find(row=>row.sourceTitle===title);
  assert.equal(find("भैया दूज / यम द्वितीया").selectedDate,"2031-11-16");
  assert.equal(find("मातंगी महाविद्या जयंती").selectedDate,"2031-04-24");
  assert.equal(find("श्री सिद्धिलक्ष्मी जयंती").selectedDate,"2031-05-03");
  const card=find("वराह जयंती / हरतालिका तीज");
  assert.equal(card.selectedDate,null);
  assert.deepEqual(card.sourceContent,sourceMonths[7].events.find(e=>e.title===card.sourceTitle));
  assert.deepEqual(card.components.map(c=>c.ruleId),["varaha-jayanti-aparahna"]);
  assert.equal(find("रुद्रसावर्णि मन्वादि तिथि").selectedDate,"2031-09-19");
  assert.deepEqual(result.shuklaManvadi.filter(o=>o.name==="रुद्रसावर्णि").map(o=>o.monthKind),["adhika","regular"]);
  // Chaitra Bhratri Dwitiya now has independent lunar evidence, but
  // must never inherit the Kartika Yama Dwitiya date decision.
  const chaitraBhratri=find("भाई दूज / भ्रातृ द्वितीया");
  assert.ok(chaitraBhratri);
  assert.equal(chaitraBhratri.sourceHinduTithi,"चैत्र कृष्ण द्वितीया");
  assert.equal(chaitraBhratri.selectedDate,null);
  assert.equal(chaitraBhratri.publishable,false);
  assert.deepEqual(chaitraBhratri.components.map(c=>c.ruleId),["catalogue-lunar-slot","catalogue-lunar-slot"]);
  assert.equal(result.inventory.sourceCardsAccountedFor,result.counts.sourceCards);
});

test("two source occurrences cannot produce duplicate target cards",()=>{
  const months=structuredClone(sourceMonths);
  const event={...months[8].events[0],date:"2030-09-03"};
  months[8].events.push(event);
  const second={...manifest.mappings[0],recordKey:event.date+"::"+event.title,observanceId:"second"};
  const result=buildAnnualFestivalReview({annual,sourceMonths:months,manifest:{...manifest,mappings:[...manifest.mappings,second]},year});
  assert.equal(result.counts.selected,0);
  assert.ok(result.decisions.every(row=>row.calculatedCandidateDate==="2031-09-10"&&row.warnings.includes("duplicate-target-date-title")));
});

test("a second-day Madhyahna candidate on a cycle touching January 1 needs adjacent-year evidence",()=>{
  const custom=structuredClone(annual);
  for(const [i,interval] of [[0,["T10:00:00Z","T23:59:00Z"]],[1,["T00:00:00Z","T08:00:00Z"]]]){
    const day=custom.dailyPanchang[i];
    day.masa="माघ";
    day.tithiIntervals=[{index:3,startTime:day.date+interval[0],endTime:day.date+interval[1]}];
  }
  const map={...manifest,mappings:[{...manifest.mappings[0],lunarMonth:"माघ"}]};
  const row=buildAnnualFestivalReview({annual:custom,sourceMonths,manifest:map,year}).decisions[0];
  assert.equal(row.calculatedCandidateDate,"2031-01-02");
  assert.equal(row.selectedDate,null);
  assert.ok(row.warnings.includes("adjacent-year-context-required"));
});


test("Sankranti reuses the existing punya-kala window and keeps ingress distinct from ritual date",async()=>{
  const {reviewAnnualSankranti}=await import("../scripts/annual-catalogue-evidence.mjs");
  const days=["2031-01-13","2031-01-14","2031-01-15","2031-01-16"].map((date,i)=>({
    date,sunRashiIndex:i<2?8:9,sunrise:date+"T01:00:00Z",sunset:date+"T12:00:00Z",sankrantiTimes:[]
  }));
  days[1].sankrantiTimes=["2031-01-14T13:00:00Z"];
  const result=reviewAnnualSankranti(days)[9];
  assert.equal(result.ingressDate,"2031-01-14");
  assert.equal(result.ritualCandidateDate,"2031-01-15");
  assert.equal(result.windows[0].start,"2031-01-15T01:00:00.000Z");
  assert.equal(result.selectedDate,null);
  assert.equal(result.publishable,false);
  days[1].sankrantiTimes.push("2031-01-14T13:01:00Z");
  assert.equal(reviewAnnualSankranti(days)[9].ritualCandidateDate,null);
  days[1].sankrantiTimes=[];
  assert.equal(reviewAnnualSankranti(days)[9].reason,"missing-or-ambiguous-ingress");
});

test("Varuni reuses exact intervals and does not infer Mahamahavaruni from a daily yoga label",async()=>{
  const {reviewAnnualVaruni}=await import("../scripts/annual-catalogue-evidence.mjs");
  const date="2028-03-18";
  const day={date,masa:"चैत्र",paksha:"कृष्ण पक्ष",yoga:"शुभ",
    tithiIntervals:[{index:27,startTime:date+"T02:00:00Z",endTime:date+"T10:00:00Z"}],
    nakshatraIntervals:[{index:23,startTime:date+"T04:00:00Z",endTime:date+"T12:00:00Z"}]};
  const report=reviewAnnualVaruni([day],{name:"Test city"});
  assert.equal(report.missingYogaIntervals,true);
  assert.ok(report.candidates.some(row=>row.labels.includes("वारुणी योग")));
  assert.ok(report.candidates.some(row=>row.labels.includes("महावारुणी योग")));
  assert.ok(report.candidates.every(row=>!row.labels.includes("महामहावारुणी योग")&&row.location==="Test city"&&row.selectedDate===null&&row.publishable===false));
  day.yogaIntervals=[{index:22,startTime:date+"T05:00:00Z",endTime:date+"T06:00:00Z"}];
  assert.ok(reviewAnnualVaruni([day]).candidates.some(row=>row.labels.includes("महामहावारुणी योग")));
});

test("2030 source solar and Varuni components bind in 2031 without selecting composite cards",async()=>{
  const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
  const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
  const annual=await read("ohd-annual-panchang-review-2031.json");
  const manifest=await read("reviews/observance-rule-mapping-2030.json");
  const result=buildAnnualFestivalReview({annual,manifest,sourceMonths,year:2031});
  const solar=result.decisions.filter(row=>row.components?.some(c=>c.ruleId==="sankranti-punya-kala"));
  assert.equal(solar.length,12);
  assert.ok(solar.every(row=>row.publishable===false));
  const standalone=solar.filter(row=>!row.sourceTitle.includes(" / "));
  assert.equal(standalone.length,6);
  assert.ok(standalone.every(row=>row.selectedDate&&row.selectionBasis==="existing-sankranti-ingress-and-punya-day-agree"));
  assert.ok(solar.filter(row=>row.sourceTitle.includes(" / ")).every(row=>row.selectedDate===null));
  const makara=solar.flatMap(row=>row.components).find(c=>c.title==="मकर संक्रांति");
  assert.equal(makara.selectedDate,null);
  assert.equal(makara.occurrences[0].ingressDate,"2031-01-14");
  assert.equal(makara.occurrences[0].ritualCandidateDate,"2031-01-15");
  const varuni=result.decisions.find(row=>row.sourceTitle==="वारुणी योग");
  assert.ok(varuni?.components.some(c=>c.ruleId==="chaitra-krishna-trayodashi-shatabhisha"));
  assert.equal(varuni.selectedDate,null);
  assert.equal(result.inventory.sourceCardsAccountedFor,result.counts.sourceCards);
  console.log("SOLAR_VARUNI_REVIEW="+JSON.stringify({counts:result.counts,solar:result.sankrantiReview.map(r=>({rashi:r.rashi,ingress:r.ingressDate,ritual:r.ritualCandidateDate,reason:r.reason})),varuni:result.varuniReview}));
});


test("monthly Ashtami review distinguishes the old Kalashtami qualification and suppresses regular annual duplicates",async()=>{
 const {reviewExistingNightRituals}=await import("../scripts/annual-existing-ritual-evidence.mjs");
 const day=(date,parts)=>({date,masa:"मार्गशीर्ष",paksha:"कृष्ण पक्ष",
   sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",sunriseTithi:{masa:"मार्गशीर्ष"},
   tithiIntervals:parts.map(([index,startTime,endTime])=>({index,startTime,endTime}))});
 const days=[
  day("2031-12-01",[[20,"2031-12-01T00:00:00Z","2031-12-01T18:00:00Z"],[21,"2031-12-01T18:00:00Z","2031-12-02T00:00:00Z"]]),
  day("2031-12-02",[[21,"2031-12-02T00:00:00Z","2031-12-02T10:00:00Z"],[22,"2031-12-02T10:00:00Z","2031-12-03T00:00:00Z"]]),
  day("2031-12-03",[[22,"2031-12-03T00:00:00Z","2031-12-03T14:30:00Z"],[23,"2031-12-03T14:30:00Z","2031-12-04T00:00:00Z"]]),
  day("2031-12-04",[[23,"2031-12-04T00:00:00Z","2031-12-05T00:00:00Z"]])
 ];
 const reports=reviewExistingNightRituals(days);
 const monthly=reports.find(p=>p.title==="मासिक कालाष्टमी").occurrences[0];
 const annual=reports.find(p=>p.title==="कालभैरव जयंती").occurrences[0];
 assert.equal(monthly.suppressedByAnnualObservance,true);
 assert.equal(monthly.ritualWindowCandidateDate,null);
 assert.equal(annual.suppressedByAnnualObservance,false);
 assert.deepEqual(annual.evaluations.map(e=>[e.legacyOneGhatiWithinPradosh,e.publicMuhurtaQualified]),[[true,true],[true,false]]);
 assert.equal(annual.ritualWindowCandidateDate,"2031-12-02");
 assert.equal(annual.selectedDate,null);
 assert.equal(annual.publishable,false);
 const bhadra=days.map(d=>({...d,masa:"भाद्रपद",sunriseTithi:{masa:"भाद्रपद"}}));
 assert.equal(reviewExistingNightRituals(bhadra).find(p=>p.title==="मासिक कृष्ण जन्माष्टमी").occurrences[0].suppressedByAnnualObservance,true);
 const broken=structuredClone(days);broken[2].sunset=null;
 assert.equal(reviewExistingNightRituals(broken).find(p=>p.title==="कालभैरव जयंती").occurrences[0].ritualWindowCandidateDate,null);
});

test("real source catalogue reuses night ritual evidence without public migration",async()=>{
 const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const result=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  for(const title of ["मासिक कालाष्टमी","मासिक कृष्ण जन्माष्टमी","कालभैरव जयंती","गोवत्स द्वादशी","देव दीपावली"]){
   const cards=result.decisions.filter(row=>row.sourceTitle===title);
   assert.ok(cards.length,title);
   assert.ok(cards.every(row=>row.components?.some(c=>c.title===title)&&row.publishable===false),title);
  }
  const govatsa=result.decisions.find(row=>row.sourceTitle==="गोवत्स द्वादशी");
  const govatsaDate=year===2030?"2030-10-23":"2031-11-11";
  assert.equal(govatsa.selectedDate,govatsaDate);
  assert.equal(govatsa.ruleId,"govatsa-dwadashi-pradosh-kala");
  assert.equal(govatsa.publishable,false);
  const [cycle]=result.nightRitualReview.find(p=>p.ruleId===govatsa.ruleId).occurrences;
  assert.equal(cycle.evaluations.length,year===2030?1:2);
  assert.deepEqual(cycle.evaluations.filter(day=>day.windows.length).map(day=>day.date),[govatsaDate]);
  const bachhBaras=result.decisions.find(row=>row.sourceTitle==="गोवत्स द्वादशी (बछबारस)");
  assert.equal(bachhBaras.selectedDate,null);
  assert.ok(bachhBaras.components.every(c=>c.ruleId!==govatsa.ruleId));
  if(year===2030)assert.deepEqual(result.comparison.differences.filter(d=>d.outcome==="different").map(d=>[d.recordKey,d.calculatedDate]),[]);
  assert.equal(result.inventory.sourceCardsAccountedFor,result.counts.sourceCards);
  console.log("NIGHT_RITUAL_REVIEW="+JSON.stringify({year,counts:result.counts,night:result.nightRitualReview.map(p=>({title:p.title,cycles:p.occurrences.length,candidates:p.occurrences.filter(r=>r.ritualWindowCandidateDate).length,suppressed:p.occurrences.filter(r=>r.suppressedByAnnualObservance).length}))}));
 }
});


test("existing festival puja rules bind only their own lunar components",async()=>{
 const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const result=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const cases=[["काली चौदस","काली चौदस","kali-chaudas-nishita"],
    ["दीपावली / लक्ष्मी-गणेश पूजन","लक्ष्मी-गणेश पूजन","diwali-lakshmi-puja"],
    ["वसंत पंचमी / श्री पंचमी / सरस्वती पूजन","वसंत पंचमी","vasant-panchami-saraswati"]];
  for(const [title,component,ruleId] of cases){
   const row=result.decisions.find(r=>r.sourceTitle===title);
   assert.ok(row,title);
   const evidence=row.components.find(c=>c.title===component&&c.ruleId===ruleId);
   assert.ok(evidence,title);
   assert.ok(evidence.occurrences.length>0,title);
   assert.equal(evidence.selectedDate,null);
   assert.equal(row.publishable,false);
   assert.equal(row.selectedDate,null);
  }
  const karwa=result.decisions.find(r=>r.sourceTitle==="करवा चौथ");
  assert.equal(karwa.ruleId,"karaka-chaturthi-moonrise");
  assert.equal(karwa.selectedDate,year===2030?"2030-10-15":"2031-11-02");
  assert.equal(karwa.publishable,false);
  assert.equal(karwa.sourceContent.muhurtaRule,"karwa-chauth-puja");
  assert.ok(result.nightRitualReview.some(p=>p.ruleId==="karwa-chauth-puja"));
  const diwali=result.nightRitualReview.find(p=>p.ruleId==="diwali-lakshmi-puja");
  for(const r of diwali.occurrences.filter(r=>r.ritualWindowCandidateDate)){
   assert.ok(r.evaluations.find(e=>e.date===r.ritualWindowCandidateDate).windows.some(w=>w.label==="लक्ष्मी-गणेश पूजन — प्रदोष काल"||w.label==="प्रदोष काल — अमावस्या-व्याप्ति"));
  }
  const vasant=result.nightRitualReview.find(p=>p.ruleId==="vasant-panchami-saraswati");
  assert.ok(vasant.occurrences.flatMap(r=>r.evaluations).every(e=>typeof e.daylightOverlapMs==="number"));
  if(year===2030)assert.deepEqual(result.comparison.differences.filter(d=>d.outcome==="different").map(d=>[d.recordKey,d.calculatedDate]),[]);
  assert.equal(result.inventory.sourceCardsAccountedFor,result.counts.sourceCards);
  console.log("PUJA_COMPONENT_REVIEW="+JSON.stringify({year,counts:result.counts,profiles:result.nightRitualReview.filter(p=>cases.some(c=>c[2]===p.ruleId)).map(p=>({title:p.title,candidates:p.occurrences.map(r=>r.ritualWindowCandidateDate)}))}));
 }
});

test("Govatsa stays under review without matching source metadata or complete tithi evidence",async()=>{
 const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
 const annual=await read("ohd-annual-panchang-review-2030.json");
 const months=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const event=months[9].events.find(e=>e.title==="गोवत्स द्वादशी");
 const run=(data,card)=>buildAnnualFestivalReview({annual:data,year:2030,
   manifest:{year:2030,mappings:[]},sourceMonths:months.map(month=>({...month,events:month.month===10?[card]:[]}))}).decisions[0];
 const unbound=run(annual,{...event,muhurtaRule:undefined});
 assert.equal(unbound.selectedDate,null);
 const broken={...annual,dailyPanchang:annual.dailyPanchang.map(d=>d.date===event.date?
   {...d,tithiIntervals:d.tithiIntervals.slice(1)}:d)};
 const incomplete=run(broken,event);
 assert.equal(incomplete.selectedDate,null);
 assert.equal(incomplete.publishable,false);
});

test("Parivartini and Parshva are one exact Smarta card, but distinct rites stay separate",async()=>{
 const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
 const months=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 const title="परिवर्तिनी / पार्श्व एकादशी (स्मार्त)";
 for(const [year,date] of [[2030,"2030-09-08"],[2031,"2031-09-27"]]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const run=sourceMonths=>buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const result=run(months);
  const row=result.decisions.find(x=>x.sourceTitle===title);
  assert.equal(row.singleObservanceAlias,true);
  assert.equal(row.selectedDate,date);
  assert.equal(row.publishable,false);
  assert.ok(!result.componentCoverage.rows.some(x=>x.recordKey===row.recordKey));
  const units=result.decisionReadiness.components.filter(x=>x.recordKey===row.recordKey);
  assert.equal(units.length,1);
  assert.equal(units[0].title,title);
  assert.ok(result.decisions.some(r=>r.sourceTitle.startsWith("देवोत्थानी एकादशी (स्मार्त) /")&&
    r.selectedDate===null&&r.warnings.includes("composite-card-requires-independent-component-decisions")));
  if(year===2030){
   const altered=months.map(m=>({...m,events:m.events.map(e=>e.title===title?{...e,muhurtaRule:null}:e)}));
   const held=run(altered).decisions.find(x=>x.sourceTitle===title);
   assert.equal(held.singleObservanceAlias,undefined);
   assert.equal(held.selectedDate,null);
  }
 }
});

test("Karaka Chaturthi uses the local moonrise on the regular Kartika Krishna cycle",async()=>{
 const dates=["2026-10-29","2027-10-18","2028-10-07","2029-10-26","2030-10-15","2031-11-02"];
 for(const date of dates){
  const year=date.slice(0,4);
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const cycles=reviewAnnualKarakaChaturthi(annual.dailyPanchang);
  assert.equal(cycles.length,1);
  const [cycle]=cycles;
  assert.equal(cycle.selectedDate,date);
  assert.equal(cycle.reason,"unique-karmakala-match");
  assert.equal(cycle.publishable,false);
 }
});

test("the Karaka alias is one rite and a Sankashti sibling keeps its own decision",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
 const alias="करक चतुर्थी / करवा चौथ", mixed="कार्तिक कृष्ण चतुर्थी — करकचतुर्थी / वक्रतुण्ड संकष्टी";
 const months=sourceMonths.map(month=>({...month,events:month.month===10?[alias,mixed].map(title=>({
  date:"2030-10-15",title,hinduTithi:"कार्तिक कृष्ण चतुर्थी",muhurtaRule:"karwa-chauth-puja"
 })):[]}));
 const result=buildAnnualFestivalReview({annual,year:2031,manifest:{year:2030,mappings:[]},sourceMonths:months});
 const whole=result.decisions.find(r=>r.sourceTitle===alias);
 assert.equal(whole.selectedDate,"2031-11-02");
 assert.deepEqual(whole.components.map(c=>c.title),[alias]);
 const combined=result.decisions.find(r=>r.sourceTitle===mixed);
 assert.equal(combined.selectedDate,null);
 assert.deepEqual(combined.components.filter(c=>c.ruleId==="karaka-chaturthi-moonrise")
   .map(c=>[c.title,c.selectedDate]),[["कार्तिक कृष्ण चतुर्थी — करकचतुर्थी","2031-11-02"]]);
});

test("Karaka Chaturthi handles both and neither moonrise and holds incomplete evidence",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url)));
 const days=annual.dailyPanchang.filter(d=>d.date>="2030-10-13"&&d.date<="2030-10-17");
 const review=changes=>reviewAnnualKarakaChaturthi(days.map(d=>({...d,...changes[d.date]})))[0];
 const first="2030-10-14",second="2030-10-15";
 // The real Chaturthi spans Oct 14 15:39 UTC to Oct 15 18:07 UTC.
 const both=review({[first]:{moonrise:first+"T16:00:00Z"}});
 assert.equal(both.selectedDate,first);
 assert.equal(both.reason,"dharmasindhu-both-moonrises-earlier-day");
 const neither=review({[second]:{moonrise:second+"T18:15:00Z"}});
 assert.equal(neither.selectedDate,second);
 assert.equal(neither.reason,"dharmasindhu-neither-moonrise-later-day");
 for(const moonrise of [null,"invalid",second+"T14:00:00Z"]){
  assert.equal(review({[first]:{moonrise}}).selectedDate,null);
 }
 const incomplete=review({[first]:{tithiIntervals:days[1].tithiIntervals.slice(1)}});
 assert.equal(incomplete.selectedDate,null);
 const adhika=review(Object.fromEntries(days.map(d=>[d.date,{masa:"अधिक कार्तिक",
   sunriseTithi:{...d.sunriseTithi,masa:"अधिक कार्तिक"}}])));
 assert.equal(adhika.monthKind,"adhika");
 assert.equal(adhika.selectedDate,null);
});

test("annual Bhairavashtami distinguishes a unique night from the reported two-partial-night opinion",async()=>{
  const {reviewExistingNightRituals}=await import("../scripts/annual-existing-ritual-evidence.mjs");
  for (const [year,date,twoPartial] of [[2026,"12-01",true],[2027,"11-21",true],
    [2028,"11-09",false],[2029,"11-28",false],[2030,"11-18",true],[2031,"12-07",true]]) {
    const {dailyPanchang}=JSON.parse(await (await import("node:fs/promises")).readFile(
      new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
    const profiles=reviewExistingNightRituals(dailyPanchang);
    const [row]=profiles.find(p=>p.annualBhairava).occurrences;
    const expected=year+"-"+date;
    assert.equal(row.vratarajaNightReview.candidateDate,twoPartial ? null : expected);
    assert.equal(row.vratarajaNightReview.laterNightVariantDate,twoPartial ? expected : null);
    assert.equal(row.selectedDate,null);
    assert.ok(profiles.find(p=>p.title==="मासिक कालाष्टमी").occurrences.every(r=>!r.vratarajaNightReview));
    if (year===2027) {
      assert.ok(row.evaluations.at(-1).nightMs < 24*60000);
      for(const masa of ["अधिक मार्गशीर्ष",null]) {
        const sample=structuredClone(dailyPanchang);
        if(masa) {
          for(const d of sample.filter(d=>d.masa==="मार्गशीर्ष"||d.sunriseTithi?.masa==="मार्गशीर्ष")){
            if(d.masa==="मार्गशीर्ष") d.masa=masa;
            if(d.sunriseTithi?.masa==="मार्गशीर्ष") d.sunriseTithi.masa=masa;
          }
        } else { sample.find(d=>d.date===expected).sunset=null; }
        const held=reviewExistingNightRituals(sample).find(p=>p.annualBhairava).occurrences;
        assert.ok(held.length>0 && held.every(r=>!r.vratarajaNightReview.candidateDate &&
          !r.vratarajaNightReview.laterNightVariantDate));
      }
    }
  }
});

test("shared slots conserve both annual inventories and retain adhika, ksaya and vriddhi evidence",async()=>{
  const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
  const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
  const manifest=await read("reviews/observance-rule-mapping-2030.json");
  for(const year of [2030,2031]){
    const annual=await read("ohd-annual-panchang-review-"+year+".json");
    const review=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
    const all=[...review.decisions,...review.unmapped];
    // The separate Aparajita Puja card is conserved alongside Vijayadashami.
    const maghaId="2030-09-25::मघा श्राद्ध";
    assert.equal(all.filter(row=>row.recordKey===maghaId).length,1);
    const chaturdashiId="2030-09-26::चतुर्दशी श्राद्ध";
    assert.equal(all.filter(row=>row.recordKey===chaturdashiId).length,1);
    const samavedaId="2030-08-31::सामवेदियों का उपाकर्म";
    assert.equal(all.filter(row=>row.recordKey===samavedaId).length,1);
    const legacy=all.filter(row=>![maghaId,chaturdashiId,samavedaId].includes(row.recordKey));
    assert.equal(legacy.length,394);
    assert.equal(new Set(all.map(row=>row.recordKey)).size,397);
    assert.equal(all.filter(row=>row.recordKey==="2030-10-06::श्री अपराजिता पूजन").length,1);
    assert.ok(!all.some(row=>row.sourceTitle==="कृष्ण पद्मनाभ द्वादशी"));
    assert.ok(all.every(row=>row.publishable===false));
    const selected=review.decisions.filter(row=>row.selectedDate);
    assert.equal(new Set(selected.map(row=>row.selectedDate+"::"+row.sourceTitle)).size,selected.length);
    const find=title=>review.decisions.find(row=>row.sourceTitle===title);
    for (const [title,component,ruleId] of [
      ["होलिका दहन","होलिका दहन","holika-dahan-pradosh"],
      ["नरक चतुर्दशी / रूप चौदस","नरक चतुर्दशी","narak-chaturdashi-abhyanga-review"]
    ]) {
      const card=find(title);
      assert.ok(card,title);
      assert.equal(card.selectedDate,null);
      const evidence=card.components.find(c=>c.title===component&&c.ruleId===ruleId);
      assert.ok(evidence?.occurrences.length,title);
      assert.equal(evidence.publishable,false);
      for(const row of evidence.occurrences){
        assert.equal(row.selectedDate,null);
        assert.ok(row.evaluations.every(e=>e.date.startsWith(year+"-")));
        if(ruleId==="holika-dahan-pradosh")
          assert.ok(row.evaluations.every(e=>e.karanaEvidenceComplete||e.windows.length===0));
        else assert.ok(row.evaluations.every(e=>e.moonriseValid||(!e.ordinaryWindows.length&&!e.kshayaWindows.length)));
      }
    }
    for(const month of ["माघ","चैत्र","आषाढ़","आश्विन"]){
      const rows=review.navratriReview.filter(r=>r.month===month&&r.monthKind==="regular");
      assert.ok(rows.some(r=>r.index===0&&r.windows.length),month);
      assert.ok(rows.some(r=>r.index===9&&r.windows.length),month);
      assert.ok(rows.every(r=>r.selectedDate===null&&r.publishable===false));
      for(const r of rows){
        if(r.windows.length)assert.equal(r.sunriseCount,r.sunriseDates.length);
        if(r.index===9)assert.equal(r.paranaWindow,null);
        if(r.sandhiWindow)assert.equal(Date.parse(r.sandhiWindow.end)-Date.parse(r.sandhiWindow.start),48*60000);
        for(const e of r.ghataReview??[])assert.ok(e.window===null||Date.parse(e.window.end)>Date.parse(e.window.start));
      }
    }
    for(const title of ["माघ गुप्त नवरात्र द्वितीय — माँ ब्रह्मचारिणी","आषाढ़ गुप्त नवरात्र प्रारंभ — माँ शैलपुत्री","माघ गुप्त नवरात्र पारण","चैत्र नवरात्र पारण एवं कलश विसर्जन","नवरात्रि पारण एवं कलश विसर्जन","शाकंभरी नवरात्रि प्रारंभ"]){
      const card=find(title);
      assert.ok(card,title);
      assert.equal(card.selectedDate,null,title);
      assert.ok(card.components.some(c=>c.ruleId.startsWith("navratri-")||c.ruleId.startsWith("shakambhari-")),title);
    }
    const gupt=find("भानु सप्तमी / गुप्त नवरात्र षष्ठी-सप्तमी — माँ कात्यायनी एवं कालरात्रि");
    assert.deepEqual(gupt.components.find(c=>c.ruleId==="navratri-tithi-cycle-review").indices,[5,6]);
    assert.equal(gupt.selectedDate,null);
    const durga=find("दुर्गाष्टमी / माँ महागौरी पूजन");
    const dhana=find("धनतेरस / धन्वन्तरि जयंती / यमदीपदान");
    for(const [card,title,ruleId] of [[durga,"दुर्गाष्टमी","navratri-maha-ashtami"],[dhana,"धनतेरस","dhanteras-muhurta"]]){
      assert.deepEqual(card.components.map(c=>[c.title,c.ruleId]),[[title,ruleId]]);
      assert.equal(card.selectedDate,null);
      assert.equal(card.components[0].selectedDate,title==="दुर्गाष्टमी"?(year===2030?"2030-10-04":"2031-10-23"):null);
    }
    const ashtami=durga.components[0].occurrences[0];
    assert.equal(ashtami.sourcePrecedence.reason,"source-policies-agree");
    assert.equal(ashtami.sourcePrecedence.selectedDate,year===2030?"2030-10-04":"2031-10-23");
    assert.equal(ashtami.sourcePrecedence.publishable,false);
    assert.ok(ashtami.evaluations.some(c=>c.date.startsWith(year+"-")));
    const windows=dhana.components[0].occurrences.flatMap(r=>r.evaluations.flatMap(e=>e.windows));
    assert.ok(windows.length>0);
    assert.ok(windows.every(w=>w.start.startsWith(year+"-") && w.label==="मुख्य धनतेरस पूजन — प्रदोष काल"));
    assert.equal(find("प्रथम श्रावण सोमवार").selectedDate,year===2030?"2030-07-22":"2031-07-07");
    assert.equal(find("रूप-व्रत — द्वादशी प्रातः पूजन").selectedDate,null);
    assert.ok(find("नीराजन-व्रत").components[0].occurrences.some(r=>r.source==="narada-sanskrit-urja"));
    if(year===2030){
      assert.deepEqual(review.comparison.differences.filter(d=>d.outcome==="different").map(d=>[d.recordKey,d.calculatedDate]),[]);
      continue;
    }
    const cycles=review.decisions.flatMap(row=>(row.components??[]).filter(c=>c.ruleId==="monthly-tithi-slot").flatMap(c=>c.occurrences));
    assert.ok(cycles.some(r=>r.month==="भाद्रपद" && r.monthKind==="adhika"));
    // The formerly unresolved Shashthi kshaya has moved out of generic
    // lunar-slot evidence into the dedicated Panchami-conjunction rule.
    const vriddhi=review.monthlyDurgashtamiReview.find(r=>r.month==="ज्येष्ठ"&&r.monthKind==="regular");
    assert.deepEqual(vriddhi.sunriseDates,["2031-05-29","2031-05-30"]);
    assert.equal(vriddhi.selectedDate,"2031-05-29");
    assert.equal(vriddhi.reason,"vriddhi-shuddha-first-day-short-later-upavasa");
    const ksaya=review.monthlySkandaReview.find(r=>r.month==="आश्विन"&&r.monthKind==="regular");
    assert.ok(ksaya?.windows.length);
    assert.deepEqual(ksaya.sunriseDates,[]);
    assert.equal(ksaya.selectedDate,"2031-10-21");
    assert.equal(ksaya.reason,"daylight-panchami-shashthi-conjunction");
    assert.equal(ksaya.publishable,false);
  }
});

test("spring festival candidates fail closed for ambiguous, missing or boundary-only windows",async()=>{
 const {selectSpringFestivalCandidate:select}=await import("../scripts/annual-existing-ritual-evidence.mjs");
 const make=(date,ms,complete=true)=>({date,pradoshaOverlapMs:ms,karanaEvidenceComplete:complete,
  windows:ms?[{label:"होलिका-दहन — प्रदोष काल",start:date+"T13:00:00Z",end:date+"T14:00:00Z"}]:[]});
 const first=make("2031-03-08",3600000),next=make("2031-03-09",0);
 const cycle=(evaluations,monthKind="regular")=>({monthKind,windows:[{}],evaluations});
 assert.equal(select([cycle([first,next])],"holika").candidateDate,first.date);
 assert.equal(select([cycle([first,next])],"vasant").candidateDate,first.date);
 assert.equal(select([cycle([first,{...next,karanaEvidenceComplete:false}])],"holika").candidateDate,null);
 assert.equal(select([cycle([first,make(next.date,300000)])],"holika").candidateDate,null);
 assert.equal(select([cycle([make(first.date,60000),next])],"holika").candidateDate,null);
 assert.equal(select([cycle([first,next],"adhika")],"holika").candidateDate,null);
 assert.equal(select([cycle([first,next]),cycle([first,next])],"vasant").candidateDate,null);
 assert.equal(select([cycle([{...first,windows:[{...first.windows[0],label:"वैकल्पिक मुहूर्त"}]},next])],"holika").candidateDate,null);
 assert.equal(select([cycle([first,next])],"holika").publishable,false);
});
test("review spring dates through 2032 without using reference dates as inputs",{timeout:120000},async()=>{
 const {reviewSpringFestivalCandidates}=await import("../scripts/annual-existing-ritual-evidence.mjs");
 const {readFile}=await import("node:fs/promises");
 const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 for(const year of [2031,2032]){
  const annual=year===2031?JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url))):(await generateYear(year)).annualReview;
  const review=reviewSpringFestivalCandidates(annual.dailyPanchang);
  const dates=year===2031?["2031-01-27","2031-03-08"]:["2032-02-15","2032-03-26"];
  assert.equal(review.publishable,false);
  for(const [i,key] of ["vasant","holika"].entries()){
   const result=review[key];
   assert.equal(result.publishable,false);
   if(key==="vasant"){
    assert.equal(result.candidateDate,dates[i],key);
    const expected=year===2031?["07:02","12:22"]:["06:49","12:23"];
    const window=result.windows[0];
    for(const [actual,time] of [[window.start,expected[0]],[window.end,expected[1]]])
      assert.ok(Math.abs(Date.parse(actual)-Date.parse(dates[i]+"T"+time+":00+05:30"))<=60000);
   }else{
    assert.equal(result.candidateDate,dates[i],key);
    const expected=year===2031?["2031-03-08T22:00:00+05:30","2031-03-09T00:20:00+05:30"]:
      ["2032-03-26T18:24:00+05:30","2032-03-26T20:44:00+05:30"];
    const primary=result.windows[0];
    for(const [actual,witness] of [[primary.start,expected[0]],[primary.end,expected[1]]])
      assert.ok(Math.abs(Date.parse(actual)-Date.parse(witness))<=120000,JSON.stringify({actual,witness,year}));
   }
  }
  console.log("SPRING_RELEASE_REVIEW="+JSON.stringify({year,vasant:review.vasant,holika:review.holika,evidence:review.evidence}));
 }
});

test("annual Karana normalization repairs only the pinned scanner consecutive one-minute gap",async()=>{
 const {normalizeAnnualKaranaIntervals:normalize}=await import("../scripts/annual-existing-ritual-evidence.mjs");
 const rows=[{name:"विष्टि",start:"2031-03-08T03:00:00Z",end:"2031-03-08T16:30:00Z"},
  {name:"बव",start:"2031-03-08T16:31:00Z",end:"2031-03-09T04:00:00Z"}];
 const start=Date.parse(rows[0].start),end=Date.parse(rows[1].end);
 assert.equal(completeKaranaEvidence(rows,start,end),null);
 const fixed=normalize(rows);
 assert.equal(Date.parse(fixed[1].start),Date.parse(rows[0].end));
 assert.ok(completeKaranaEvidence(fixed,start,end));
 assert.equal(rows[1].start,"2031-03-08T16:31:00Z");
 for(const changes of [{name:"बालव"},{name:"—"},{start:"2031-03-08T16:32:00Z"},{start:"2031-03-08T16:30:59Z"}]){
  const invalid=normalize([rows[0],{...rows[1],...changes}]);
  assert.equal(completeKaranaEvidence(invalid,start,end),null);
 }
});

test("Holika Karana coverage fails closed for gaps, unknown names and conflicting overlaps",()=>{
  const t=s=>Date.parse("2030-03-19T"+s+":00Z");
  const row=(name,a,b)=>({name,start:new Date(t(a)).toISOString(),end:new Date(t(b)).toISOString()});
  const first=row("विष्टि","01:00","06:00");
  const split=row("Vishti","06:00","10:00");
  const next=row("बव","10:00","12:00");
  const complete=completeKaranaEvidence([next,split,first,first],t("02:00"),t("11:00"));
  assert.equal(complete.length,2);
  assert.equal(complete[0].name,"vishti");
  assert.equal(Date.parse(complete[0].end),t("10:00"));
  assert.equal(completeKaranaEvidence([first,next],t("02:00"),t("11:00")),null);
  assert.equal(completeKaranaEvidence([first,split,row("—","10:00","12:00")],t("02:00"),t("11:00")),null);
  assert.equal(completeKaranaEvidence([first,row("बव","05:00","12:00")],t("02:00"),t("11:00")),null);
  assert.equal(completeKaranaEvidence([],t("02:00"),t("11:00")),null);
});

test("Navratri evidence does not manufacture a Ghata window or carry a source-year combined day as a selected date",()=>{
  const day={date:"2031-02-01",sunrise:"2031-02-01T01:00:00Z",sunset:"2031-02-01T13:00:00Z"};
  const interval={start:"2031-02-01T00:00:00Z",end:"2031-02-01T10:00:00Z"};
  const row={index:0,startTime:interval.start,endTime:interval.end};
  assert.equal(reviewNavratriGhata(day,{},interval).window,null);
  assert.equal(reviewNavratriGhata(day,{nakshatraIntervals:[row],yogaIntervals:[row]},{...interval,start:"2031-02-01T02:00:00Z"}).window,null);
  assert.ok(reviewNavratriGhata(day,{nakshatraIntervals:[row],yogaIntervals:[row]},interval).window);
  const event={hinduTithi:"आषाढ़ शुक्ल षष्ठी / सप्तमी व्याप्ति"};
  const title="गुप्त नवरात्र षष्ठी-सप्तमी — माँ कात्यायनी एवं कालरात्रि";
  const component=navratriCatalogueComponent(event,title,[]);
  assert.deepEqual(component.indices,[5,6]);
  assert.equal(component.selectedDate,null);
  assert.equal(navratriCatalogueComponent({...event,hinduTithi:"आश्विन शुक्ल षष्ठी / सप्तमी व्याप्ति"},title,[]),null);
});

import {reviewAnnualShraddha,reviewAparahnaOverlap,completeNakshatraWindow,shraddhaCatalogueComponent} from "../scripts/annual-shraddha-evidence.mjs";
test("shraddha aparahna overlap uses local daylight and holds ties and absent overlap",()=>{
 const dates=["2031-09-01","2031-09-02"],byDate=new Map(dates.map(date=>[date,{sunrise:date+"T01:00:00Z",sunset:date+"T11:00:00Z"}]));
 const w=(date,start,end)=>({date,start:date+"T"+start+":00Z",end:date+"T"+end+":00Z"});
 assert.equal(reviewAparahnaOverlap([w(dates[0],"06:00","08:30"),w(dates[1],"08:00","10:00")],byDate).candidateDate,dates[0]);
 assert.equal(reviewAparahnaOverlap(dates.map(d=>w(d,"07:00","08:00")),byDate).candidateDate,null);
 assert.equal(reviewAparahnaOverlap(dates.map(d=>w(d,"06:00","09:30")),byDate).candidateDate,dates[1]);
 assert.equal(reviewAparahnaOverlap(dates.map(d=>w(d,"01:00","03:00")),byDate).candidateDate,null);
 assert.equal(reviewAparahnaOverlap([],byDate).candidateDate,null);
});
import {normalizeAnnualIndexedIntervals} from "../festival-tithi-partitions.mjs";
test("Bharani requires complete, ordered nakshatra evidence",()=>{
 const t=s=>Date.parse("2031-09-01T"+s+":00Z");
 const row=(index,a,b)=>({index,startTime:new Date(t(a)).toISOString(),endTime:new Date(t(b)).toISOString()});
 const a=row(0,"06:00","08:00"),b=row(1,"08:00","10:00");
 assert.deepEqual(completeNakshatraWindow([b,a,a],t("07:00"),t("09:00")).map(r=>r.index),[0,1]);
 assert.equal(completeNakshatraWindow([a,row(1,"08:01","10:00")],t("07:00"),t("09:00")),null);
 assert.equal(completeNakshatraWindow([a,row(2,"08:00","10:00")],t("07:00"),t("09:00")),null);
 assert.equal(completeNakshatraWindow([a,row(1,"07:59","10:00")],t("07:00"),t("09:00")),null);
});
test("Mahalaya requires one contiguous regular Krishna Pratipada through Amavasya chain",async()=>{
 const {identifyRegularMahalayaPaksha}=await import("../scripts/annual-shraddha-evidence.mjs");
 const origin=Date.parse("2033-09-09T02:00:00Z"),hour=3600000;
 const row=(index,start,end,monthKind="regular")=>({index,monthKind,firstEvidenceDate:new Date(start).toISOString().slice(0,10),windows:[{start:new Date(start).toISOString(),end:new Date(end).toISOString()}]});
 const chain=Array.from({length:15},(_,i)=>row(15+i,origin+i*24*hour,origin+(i+1)*24*hour));
 const stray=row(15,origin+30*24*hour,origin+31*24*hour);
 const resolved=identifyRegularMahalayaPaksha([...chain,stray]);
 assert.deepEqual(resolved.chain,chain);
 assert.deepEqual(resolved.integrity.duplicateIndices,[15]);
 assert.equal(resolved.integrity.unusedRegularCandidates.length,1);
 assert.equal(identifyRegularMahalayaPaksha(chain.filter(r=>r.index!==15)).chain,null);
 const gap=structuredClone(chain);gap[1].windows[0].start=new Date(origin+25*hour).toISOString();
 assert.equal(identifyRegularMahalayaPaksha(gap).chain,null);
 const adhika=structuredClone(chain);adhika[3].monthKind="adhika";
 assert.equal(identifyRegularMahalayaPaksha(adhika).chain,null);
 const other=Array.from({length:15},(_,i)=>row(15+i,origin+(30+i)*24*hour,origin+(31+i)*24*hour));
 const ambiguous=identifyRegularMahalayaPaksha([...chain,...other]);
 assert.equal(ambiguous.chain,null);assert.equal(ambiguous.integrity.completeChains,2);
});

test("2026 owner Pithoragarh Shraddha references: ordinary tithis, Bharani, Sarvapitri and Pratipada geometry",async()=>{
 const {readFile}=await import("node:fs/promises");
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2026.json",import.meta.url),"utf8"));
 const review=reviewAnnualShraddha(annual);
 const dates=["09-27","09-28","09-29","09-30","09-30","10-01","10-02","10-03","10-04","10-05","10-06","10-07","10-08"];
 assert.equal(review.bharani.completeRegularPaksha,true);
 for(let i=0;i<dates.length;i++){
  const row=review.tithis.find(c=>c.index===15+i&&c.mahalayaPakshaMember);
  assert.equal(row?.selectedDate,"2026-"+dates[i],"tithi index "+(15+i));
 }
 assert.equal(review.bharani.selectedDate,"2026-09-29");
 const amavasya=review.tithis.find(c=>c.index===29&&c.mahalayaPakshaMember);
 assert.equal(amavasya?.ritualCandidateDate,"2026-10-10");
 const pratipada=review.tithis.find(c=>c.index===15&&c.mahalayaPakshaMember);
 const day=annual.dailyPanchang.find(d=>d.date==="2026-09-27");
 const rise=Date.parse(day.sunrise),set=Date.parse(day.sunset);
 assert.ok(rise<set);
 const date="2026-09-27T",at=f=>rise+(set-rise)*f;
 const near=(actual,expected)=>assert.ok(Math.abs(actual-Date.parse(expected+"+05:30"))<=180000,
   JSON.stringify({actual:new Date(actual).toISOString(),expected}));
 near(at(7/15),date+"11:36:00");
 near(at(8/15),date+"12:24:00");
 near(at(9/15),date+"13:12:00");
 near(at(12/15),date+"15:36:00");
 near(Date.parse(pratipada.windows[0].start),"2026-09-26T22:18:00");
 near(Date.parse(pratipada.windows.at(-1).end),"2026-09-27T20:58:00");
 // Purnima, Chaturdashi and Magha nakshatra are separate rites and
 // not promoted by the ordinary Mahalaya calculation.
});

test("2030 and 2031 shraddha slots remain separate from unrelated combined observances",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const review=report.shraddhaReview;
  assert.ok(review.tithis.filter(c=>c.index>=15&&c.monthKind==="regular").length>=14);
  assert.ok(review.tithis.every(c=>c.publishable===false));
  const selected=review.tithis.filter(c=>c.selectedDate);
  assert.equal(selected.length,13);
  assert.deepEqual(selected.map(c=>c.index).sort((a,b)=>a-b),Array.from({length:13},(_,i)=>15+i));
  assert.ok(selected.every(c=>c.monthKind==="regular"&&c.selectedDate===c.ritualCandidateDate&&c.selectionBasis==="dharmasindhu-mahalaya-darsha-aparahna"));
  assert.ok(review.tithis.filter(c=>c.monthKind!=="regular"||c.index<15||c.index>27).every(c=>c.selectedDate===null));
  assert.deepEqual(review.bharani.missingNakshatraDates,[]);
  assert.equal(review.bharani.ritualCandidateDate,year===2030?"2030-09-16":"2031-10-03");
  assert.equal(review.bharani.selectedDate,year===2030?"2030-09-16":"2031-10-03");
  assert.equal(review.bharani.selectionBasis,"dharmasindhu-bharani-aparahna");
  assert.equal(review.bharani.publishable,false);
  for(const title of ["पितृपक्ष प्रारम्भ / प्रतिपदा श्राद्ध","अष्टमी श्राद्ध","महा भरणी श्राद्ध","सर्वपितृ अमावस्या / आश्विन अमावस्या / दर्श अमावस्या"]){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);
   const expected=title==="अष्टमी श्राद्ध"?(year===2030?"2030-09-19":"2031-10-08"):
     title==="महा भरणी श्राद्ध"?(year===2030?"2030-09-16":"2031-10-03"):null;
   assert.equal(card.selectedDate,expected);
   assert.ok(card.components.some(c=>/aparahna-review$/.test(c.ruleId)),title);
   assert.equal(card.publishable,false);
  }
  const ordinary=report.decisions.flatMap(row=>(row.components??[]).filter(c=>c.ruleId==="mahalaya-tithi-aparahna-review"&&c.selectedDate).map(c=>({title:c.title,date:c.selectedDate})));
  assert.equal(ordinary.length,13);
  assert.equal(new Set(ordinary.map(c=>c.title)).size,13);
  assert.ok(ordinary.some(c=>c.title==="प्रतिपदा श्राद्ध"&&c.date===(year===2030?"2030-09-12":"2031-10-01")));
  assert.ok(ordinary.some(c=>c.title==="द्वादशी श्राद्ध"&&c.date===(year===2030?"2030-09-24":"2031-10-12")));
  assert.equal(shraddhaCatalogueComponent({hinduTithi:"आश्विन कृष्ण प्रतिपदा"},"पितृपक्ष प्रारम्भ",review).selectedDate,null);
  console.log("MAHALAYA_ORDINARY_SELECTION="+JSON.stringify({year,selected: selected.map(c=>({index:c.index,date:c.selectedDate})),catalogue:ordinary}));
  const sarva=report.decisions.find(c=>c.sourceTitle==="सर्वपितृ अमावस्या / आश्विन अमावस्या / दर्श अमावस्या");
  const selectedSarva=sarva.components.find(c=>c.title==="सर्वपितृ अमावस्या");
  assert.equal(selectedSarva.selectedDate,year===2030?"2030-09-27":"2031-10-15");
  assert.equal(selectedSarva.selectionBasis,"dharmasindhu-mahalaya-darsha-amavasya-aparahna");
  assert.equal(sarva.selectedDate,null);
  const incomplete=structuredClone(review);
  incomplete.bharani.completeRegularPaksha=false;
  incomplete.bharani.selectedDate=null;
  assert.equal(shraddhaCatalogueComponent({hinduTithi:"आश्विन कृष्ण अमावस्या"},"सर्वपितृ अमावस्या",incomplete).selectedDate,null);
  assert.equal(shraddhaCatalogueComponent({hinduTithi:"आश्विन कृष्ण पंचमी / भरणी नक्षत्र"},"महा भरणी श्राद्ध",incomplete).selectedDate,null);
  assert.equal(shraddhaCatalogueComponent({hinduTithi:"आश्विन कृष्ण चतुर्दशी"},"चतुर्दशी श्राद्ध",review).selectedDate,null);
  console.log("SPECIAL_SHRADDHA_SELECTION="+JSON.stringify({year,bharani:review.bharani.selectedDate,sarvapitri:selectedSarva.selectedDate}));
  assert.equal(shraddhaCatalogueComponent({hinduTithi:"चैत्र कृष्ण अष्टमी"},"अष्टमी श्राद्ध",review),null);
  console.log("SHRADDHA_REVIEW="+JSON.stringify({year,regularTithiCandidates:review.tithis.filter(c=>c.monthKind==="regular").map(c=>[c.index,c.ritualCandidateDate,c.reason]),bharani:review.bharani}));
 }
});

test("shared annual index normalization repairs only the scanner's exact offset, including wrap",()=>{
 const row=(index,startTime,endTime)=>({index,startTime:"2031-10-08T"+startTime+":00Z",endTime:"2031-10-08T"+endTime+":00Z"});
 const rows=[row(26,"01:00","08:00"),row(0,"08:01","09:00"),row(1,"09:02","10:00"),row(3,"10:01","11:00")];
 const original=structuredClone(rows),normalized=normalizeAnnualIndexedIntervals(rows,27);
 assert.equal(normalized[1].startTime,"2031-10-08T08:00:00.000Z");
 assert.equal(normalized[2].startTime,rows[2].startTime);
 assert.equal(normalized[3].startTime,rows[3].startTime);
 assert.deepEqual(rows,original);
 assert.deepEqual(normalizeAnnualIndexedIntervals(normalized,27),normalized);
 assert.equal(normalizeAnnualIndexedIntervals([row(27,"01:00","08:00"),row(1,"08:01","09:00")],27)[1].startTime,"2031-10-08T08:01:00Z");
 const start=Date.parse("2031-10-08T07:00:00Z"),end=Date.parse("2031-10-08T09:00:00Z");
 assert.equal(completeNakshatraWindow(rows.slice(0,2),start,end),null);
 assert.deepEqual(completeNakshatraWindow(normalized.slice(0,2),start,end).map(r=>r.index),[26,0]);
});

import {reviewNightGeometry,reviewKojagaraPrecedence,reviewAnnualAutumnNights,autumnNightComponent} from "../scripts/annual-autumn-night-evidence.mjs";
test("Kojagara preserves explicit later-day alternative and neither/both-night rule",()=>{
 const windows=[{date:"2031-10-29"},{date:"2031-10-30"}];
 const a=[windows[0]],b=[windows[1]];
 assert.deepEqual(reviewKojagaraPrecedence(windows,{nishita:a,pradosh:b}),{candidateDate:windows[0].date,alternativeDate:windows[1].date,reason:"unique-nishita"});
 assert.equal(reviewKojagaraPrecedence(windows,{nishita:windows,pradosh:[]}).candidateDate,windows[1].date);
 assert.equal(reviewKojagaraPrecedence(windows,{nishita:[],pradosh:[]}).candidateDate,windows[1].date);
 assert.equal(reviewKojagaraPrecedence(windows.slice(0,1),{nishita:[],pradosh:[]}).candidateDate,null);
});
test("Arunodaya is assigned to next morning, not preceding night",()=>{
 const d={date:"2030-10-19",sunrise:"2030-10-19T01:00:00Z",sunset:"2030-10-19T12:00:00Z",nextSunrise:"2030-10-20T01:00:00Z"};
 const result=reviewNightGeometry([{date:d.date,start:"2030-10-19T02:00:00Z",end:d.nextSunrise}],new Map([[d.date,d]]));
 assert.equal(result.nishita[0].date,d.date);
 assert.equal(result.arunodaya[0].date,"2030-10-20");
 assert.equal(result.arunodaya[0].start,"2030-10-19T23:24:00.000Z");
 assert.equal(result.sunrise.length,0);
 assert.equal(reviewNightGeometry([{date:d.date,start:d.sunrise,end:d.nextSunrise}],new Map()),null);
});
test("autumn night festival components independently review 2030 and 2031",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const rows=report.autumnNightReview.filter(c=>c.monthKind==="regular");
  const k=rows.find(c=>c.name==="kojagara"),a=rows.find(c=>c.name==="bahulashtami"),p=rows.find(c=>c.name==="kali-puja");
  assert.equal(k.kojagara.candidateDate,year===2030?"2030-10-10":"2031-10-29");
  assert.ok(a.ahoiPradoshCandidateDate);
  assert.ok(a.radhaKundArunodayaCandidateDate||a.radhaKundSunriseFallbackDate);
  assert.ok(p.kaliPujaNishitaCandidateDate);
  if(year===2030){assert.equal(a.ahoiPradoshCandidateDate,"2030-10-19");assert.equal(p.kaliPujaNishitaCandidateDate,"2030-10-26");}
  for(const title of ["कोजागरा पूजा / शरद पूर्णिमा","अहोई अष्टमी","राधाकुण्ड स्नान","काली पूजा"]){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);assert.equal(card.selectedDate,null);assert.ok(card.components.length,title);
  }
  assert.ok(rows.every(c=>c.selectedDate===null&&c.publishable===false));
  assert.equal(autumnNightComponent({hinduTithi:"कार्तिक कृष्ण चतुर्दशी"},"काली पूजा",rows),null);
  console.log("AUTUMN_NIGHT_REVIEW="+JSON.stringify({year,kojagara:k.kojagara,sharadMoonlight:k.sharadMoonlightCandidateDate,ahoi:a.ahoiPradoshCandidateDate,radhaDawn:a.radhaKundArunodayaCandidateDate,radhaFallback:a.radhaKundSunriseFallbackDate,radhaNight:a.radhaKundNishitaEveningCandidateDate,kali:p.kaliPujaNishitaCandidateDate}));
 }
});

import {RADHA_KUND_LOCATION,reviewRadhaKundDays,reviewRadhaKundAnnualCycle,selectRadhaKundSnan} from "../radha-kund-snan.mjs";
import {createRequire as requireRadha} from "node:module";
test("fixed Radha Kund venue selects full Nishita before partial and preserves following dawn",async()=>{
 const req=requireRadha(import.meta.url),{getPanchangam,Observer}=req("@ishubhamx/panchangam-js");
 const astronomy=req("astronomy-engine");
 const {readFile}=await import("node:fs/promises");
 const loc=RADHA_KUND_LOCATION,observer=new Observer(loc.lat,loc.lon,loc.elevation);
 const references=["2026-11-01","2027-10-22","2028-10-11","2029-10-30","2030-10-19","2031-11-06"];
 for(const date of references){
   const days=Array.from({length:5},(_,i)=>{
     const instant=new Date(Date.parse(date+"T06:30:00Z")+(i-2)*86400000);
     return {...getPanchangam(instant,observer,{timezoneOffset:330,calendarType:"purnimanta"}),date:instant.toISOString().slice(0,10)};
   });
   const result=reviewRadhaKundDays(days);
   console.log("RADHA_KUND_LIVE="+JSON.stringify({reference:date,...result}));
   assert.equal(result.night?.date,date);
   assert.ok(result.morning||result.dawns.length>1);
   assert.ok(result.night.full);
   if(date==="2031-11-06"){
    assert.equal(result.nights.filter(n=>n.full).length,2);
    assert.equal(result.nightDecision,"earlier-dual-full-krishna-ashtami-analogy");
   }
   const year=Number(date.slice(0,4));
   const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
   const row=reviewAnnualAutumnNights(annual,astronomy).find(c=>c.name==="bahulashtami"&&c.monthKind==="regular");
   assert.equal(row.radhaKundVenueReview.night?.date,date);
   assert.ok(row.radhaKundVenueReview.morning||row.radhaKundVenueReview.dawns.length>1);
   if(!result.morning)assert.equal(row.radhaKundVenueReview.morning,null);
   console.log("RADHA_KUND_ANNUAL="+JSON.stringify({year,...row.radhaKundVenueReview}));
 }
 assert.equal(reviewRadhaKundDays([]).night,null);
 assert.equal(selectRadhaKundSnan({start:"2030-10-19T00:00:00Z",end:"2030-10-20T03:00:00Z"},[]).night,null);
});

import {reviewAnnualDaytimeObservances,gangaMonthChoice,daytimeObservanceComponent} from "../scripts/annual-daytime-observance-evidence.mjs";
test("Ganga Dashahara explicitly prefers adhika Jyeshtha; uncertain identity fails closed",()=>{
 assert.equal(gangaMonthChoice([{monthKind:"regular"},{monthKind:"adhika"}]),"adhika");
 assert.equal(gangaMonthChoice([{monthKind:"regular"}]),"regular");
 assert.equal(gangaMonthChoice([{monthKind:"regular"},{monthKind:null}]),null);
 assert.equal(gangaMonthChoice([{monthKind:"adhika"},{monthKind:"adhika"}]),null);
});
test("2026–2031 Ganga and Hala evidence retains month and ritual distinctions",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const rows=reviewAnnualDaytimeObservances(annual);
  const g=rows.filter(c=>c.name==="ganga"),h=rows.filter(c=>c.name==="hala");
  assert.ok(g.length&&h.length);
  assert.ok(rows.every(c=>c.selectedDate===null&&c.publishable===false));
  if(year===2026){
   assert.ok(g.some(c=>c.monthKind==="adhika"&&c.eligibleMonth));
   assert.ok(g.some(c=>c.monthKind==="regular"&&!c.eligibleMonth&&c.ritualCandidateDate===null));
  }
  if(year===2030)assert.equal(g.find(c=>c.eligibleMonth).ritualCandidateDate,"2030-06-11");
  if(year===2031){
   assert.equal(g.find(c=>c.eligibleMonth).ritualCandidateDate,null);
   assert.ok(h.some(c=>c.monthKind==="adhika"));
  }
  assert.equal(daytimeObservanceComponent({hinduTithi:"भाद्रपद कृष्ण षष्ठी"},"बलराम जयंती",rows),null);
  console.log("DAYTIME_REVIEW="+JSON.stringify({year,ganga:g.map(c=>({kind:c.monthKind,eligible:c.eligibleMonth,candidate:c.ritualCandidateDate,dates:c.purvahna.map(w=>w.date),factors:c.factors.map(f=>({date:f.date,hasta:f.hasta.windows.length,vyatipataKnown:f.vyatipata.known}))})),hala:h.map(c=>({kind:c.monthKind,udaya:c.udayaCandidateDate,madhyahna:c.madhyahnaCandidateDate}))}));
 }
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const annual=await read("ohd-annual-panchang-review-2031.json"),manifest=await read("reviews/observance-rule-mapping-2030.json");
 const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year:2031});
 for(const title of ["गंगा दशहरा","हलषष्ठी (ललही छठ)"]){
  const card=report.decisions.find(c=>c.sourceTitle===title);
  assert.ok(card?.components?.length,title);assert.equal(card.selectedDate,null);
 }
});

import {scoreGangaWindow} from "../scripts/annual-ganga-ten-yoga.mjs";
test("Ganga ten factors count same-time evidence",()=>{
 const fake={astronomy:{EclipticGeoMoon:()=>({lon:165}),SunPosition:()=>({elon:51}),MoonPhase:()=>114},ayanamsa:()=>0};
 const row=scoreGangaWindow({date:"2030-06-05",start:"2030-06-05T01:00:00Z",end:"2030-06-05T03:00:00Z"},fake);
 assert.equal(row.segments[0].factors.gara,true);
 assert.equal(row.segments[0].factors.hasta,true);
 assert.equal(row.segments[0].factors.ananda,true);
 assert.equal(row.segments[0].factors.vyatipata,true);
 assert.equal(row.peakCount,10);
 assert.equal(scoreGangaWindow({date:"2030-06-05",start:"bad",end:"bad"},fake),null);
});
test("independent Ganga ephemeris 2026–2031 preserves uncertain precedence",async()=>{
 const req=requireRadha(import.meta.url),astronomy=req("astronomy-engine"),{getAyanamsa}=req("@ishubhamx/panchangam-js");
 assert.equal(typeof getAyanamsa,"function");
 const {readFile}=await import("node:fs/promises");
 const expected={2026:"2026-05-25",2027:"2027-06-13",2028:"2028-06-02",2029:"2029-06-21",2030:"2030-06-11"};
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
  const rows=reviewAnnualDaytimeObservances(annual,{astronomy,ayanamsa:getAyanamsa});
  const g=rows.find(c=>c.name==="ganga"&&c.eligibleMonth),result=g.independentTenYogaReview;
  console.log("GANGA_TEN_YOGA="+JSON.stringify({year,month:g.monthKind,...result}));
  assert.ok(result.phaseStart&&result.phaseEnd,year+":"+result.reason);
  assert.equal(result.publishable,false);
  assert.ok(result.half.every(r=>r&&r.segments.every(s=>s.count>=3&&s.count<=10)));
  if(year!==2026&&year!==2031)assert.equal(result.candidateDate,expected[year]);
  if(year===2026){
   // The shared adapter now restores the corroborated scanner tail.
   // Independent Ganga ephemeris no longer needs its incomplete-cycle
   // fallback; its two Purvahna decisions must still disagree as before.
   assert.equal(result.recoveredArchiveCycle,false);
   assert.ok(g.windows.length>0);
   assert.equal(result.reason,"purvahna-or-factor-precedence-review");
   assert.equal(result.halfDecision.candidateDate,"2026-05-26");
   assert.equal(result.fifthDecision.candidateDate,"2026-05-25");
   assert.equal(result.candidateDate,null);
  }
  if(year===2031)assert.equal(result.half.length,2);
 }
});

test("Varalakshmi last Friday and Jivitputrika independent ritual and parana evidence, 2026–2031",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const expected=["2026-08-28","2027-08-13","2028-08-04","2029-08-24","2030-08-09","2031-08-01"];
 const jitiya=["2026-10-03","2027-09-23","2028-09-12","2029-10-01","2030-09-20","2031-10-08"];
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json"),rows=reviewAnnualDaytimeObservances(annual);
  const v=rows.find(c=>c.name==="varalakshmi"&&c.monthKind==="regular"),j=rows.find(c=>c.name==="jivitputrika"&&c.monthKind==="regular");
  assert.ok(v&&j);
  console.log("TWO_VRATA_REVIEW="+JSON.stringify({year,varalakshmi:v.varalakshmi,jivitputrika:j.jivitputrika}));
  assert.equal(v.varalakshmi.candidateDate,expected[year-2026]);
  assert.ok(j.jivitputrika.pradosh.length||j.jivitputrika.sunriseDates.length);
  assert.equal(j.jivitputrika.candidateDate,jitiya[year-2026]);
  assert.equal(j.jivitputrika.method,year===2026?"kshaya-unique-pradosh":"unique-udaya");
  assert.ok(j.jivitputrika.paranaOptions.some(o=>o.fastDate===j.jivitputrika.candidateDate&&o.parana));
  assert.ok([v,j].every(c=>c.selectedDate===null&&c.publishable===false));
  for(const opt of j.jivitputrika.paranaOptions){
   if(opt.parana)assert.ok(Date.parse(opt.parana.start)<Date.parse(opt.parana.end));
  }
  assert.equal(daytimeObservanceComponent({hinduTithi:"आश्विन कृष्ण अष्टमी"},"महालक्ष्मी व्रत समापन",rows),null);
 }
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const annual=await read("ohd-annual-panchang-review-2031.json"),manifest=await read("reviews/observance-rule-mapping-2030.json");
 const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year:2031});
 for(const title of ["वरलक्ष्मी व्रत","जीवित्पुत्रिका व्रत (जिउतिया)"]){
  const card=report.decisions.find(c=>c.sourceTitle===title);
  assert.ok(card?.components?.length,title);assert.equal(card.selectedDate,null);
 }
});

import {selectJivitputrikaDate} from "../scripts/annual-daytime-observance-evidence.mjs";
test("Jivitputrika inferred precedence never resolves two sunrise dates by guessing",()=>{
 assert.equal(selectJivitputrikaDate(["2031-10-08"],["2031-10-07"]).candidateDate,"2031-10-08");
 assert.equal(selectJivitputrikaDate([],["2031-10-08"]).method,"kshaya-unique-pradosh");
 assert.equal(selectJivitputrikaDate(["2031-10-07","2031-10-08"],["2031-10-07"]).candidateDate,null);
 assert.equal(selectJivitputrikaDate([],["2031-10-07","2031-10-08"]).candidateDate,null);
 assert.equal(selectJivitputrikaDate([],[]).candidateDate,null);
});

test("historical catalogue identities reuse lunar slots without approving ritual dates",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const cases=[
  ["मौनी अमावस्या","माघ कृष्ण अमावस्या",["मौनी अमावस्या"],"2027-02-06","मौनी अमावस्या"],
  ["जानकी जयंती (सीता अष्टमी)","फाल्गुन कृष्ण अष्टमी",["जानकी जयंती (सीता अष्टमी)"],"2027-02-28","जानकी जयंती"],
  ["यमुना छठ / यमुना जयंती","चैत्र शुक्ल षष्ठी",["यमुना छठ","यमुना जयंती"],"2026-03-24","यमुना छठ / यमुना जयंती"],
  ["श्री कमला महाविद्या जयंती","कार्तिक कृष्ण अमावस्या",["श्री कमला महाविद्या जयंती"],"2029-11-05","श्री कमला महाविद्या जयंती"],
  ["मत्स्य द्वादशी","मार्गशीर्ष शुक्ल द्वादशी",["मत्स्य द्वादशी"],"2027-12-10","मत्स्य द्वादशी"],
  ["बाबा नीब करौरी जयंती","मार्गशीर्ष शुक्ल अष्टमी",["बाबा नीब करौरी जयंती"],"2029-12-13","बाबा नीब करौरी जयंती"]
 ];
 for(const [,hinduTithi,,date,witnessTitle] of cases){
  const witness=await read("festivals/"+date.slice(0,7)+".json");
  assert.ok(witness.events.some(e=>e.title===witnessTitle&&e.date===date&&e.hinduTithi===hinduTithi),witnessTitle);
 }
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const lookup=sharedSlotEvidence(annual);
  for(const [title,hinduTithi,components,date] of cases){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);
   assert.equal(card.selectedDate,null);
   assert.equal(card.publishable,false);
   for(const name of components){
    const component=card.components.find(c=>c.title===name);
    assert.equal(component?.ruleId,"catalogue-lunar-slot");
    assert.equal(component.catalogueWitness,date);
    assert.ok(component.occurrences.length>0,name);
    assert.equal(component.selectedDate,null);
    assert.equal(component.publishable,false);
    assert.equal(lookup({hinduTithi:"वैशाख शुक्ल नवमी",title},name),null);
   }
   assert.ok(!report.unmapped.some(c=>c.title===title));
  }
  const matsya=lookup({hinduTithi:"मार्गशीर्ष शुक्ल द्वादशी",title:"मत्स्य द्वादशी"},"मत्स्य द्वादशी");
  assert.deepEqual(matsya.occurrences.flatMap(row=>row.sunriseDates),[year===2030?"2030-12-06":"2031-12-25"]);
  assert.equal(lookup({hinduTithi:"मार्गशीर्ष कृष्ण द्वादशी",title:"मत्स्य द्वादशी"},"मत्स्य द्वादशी"),null);
 }
});

test("nine more catalogue cards retain independently measured slots and no ritual approval",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const cases=[
  ["होली / धुलेंडी","चैत्र कृष्ण प्रतिपदा",["होली","धुलेंडी"],"2027-03-22",["होली / धुलेंडी"]],
  ["भाई दूज / भ्रातृ द्वितीया","चैत्र कृष्ण द्वितीया",["भाई दूज","भ्रातृ द्वितीया"],"2027-03-24",["भाई दूज / भ्रातृ द्वितीया"]],
  ["शीतला अष्टमी / बसोड़ा","चैत्र कृष्ण अष्टमी",["शीतला अष्टमी","बसोड़ा"],"2027-03-30",["शीतला अष्टमी / बसोड़ा"]],
  ["गौरी पूजन / गणगौर","चैत्र शुक्ल तृतीया",["गौरी पूजन","गणगौर"],"2028-03-29",["गौरी पूजन / गणगौर"]],
  ["दही हांडी","भाद्रपद कृष्ण नवमी",["दही हांडी"],"2027-08-26",["दही हांडी"]],
  ["अनंत चतुर्दशी / गणेश विसर्जन","भाद्रपद शुक्ल चतुर्दशी",["अनंत चतुर्दशी","गणेश विसर्जन"],"2027-09-14",["अनंत चतुर्दशी","गणेश विसर्जन"]],
  ["हनुमान पूजा","कार्तिक कृष्ण चतुर्दशी",["हनुमान पूजा"],"2027-10-27",["हनुमान पूजा"]],
  ["गोवर्धन पूजा / अन्नकूट","कार्तिक शुक्ल प्रतिपदा",["गोवर्धन पूजा","अन्नकूट"],"2027-10-30",["गोवर्धन पूजा / अन्नकूट"]],
  ["तुलसी विवाह","कार्तिक शुक्ल द्वादशी",["तुलसी विवाह"],"2027-11-11",["तुलसी विवाह"]]
 ];
 for(const [,hinduTithi,,date,witnessTitles] of cases){
  const witness=await read("festivals/"+date.slice(0,7)+".json");
  for(const witnessTitle of witnessTitles)assert.ok(witness.events.some(e=>e.title===witnessTitle&&e.date===date&&e.hinduTithi===hinduTithi),witnessTitle);
 }
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const lookup=sharedSlotEvidence(annual);
  for(const [title,hinduTithi,components,date] of cases){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);
   assert.equal(card.sourceHinduTithi,hinduTithi);
   assert.equal(card.selectedDate,null);
   assert.equal(card.publishable,false);
   for(const name of components){
    const component=card.components.find(c=>c.title===name);
    assert.equal(component?.ruleId,"catalogue-lunar-slot");
    assert.equal(component.catalogueWitness,date);
    assert.ok(component.occurrences.length>0,name);
    assert.equal(component.selectedDate,null);
    assert.equal(component.publishable,false);
    assert.equal(lookup({hinduTithi:"माघ शुक्ल नवमी",title},name),null);
   }
   assert.ok(!report.unmapped.some(c=>c.title===title));
  }
  // Kartika Shukla Chaturdashi is supported as lunar geometry only;
  // the Kashi Arunodaya bath decision must not be inferred from this observer.
  const snan=lookup({hinduTithi:"कार्तिक शुक्ल चतुर्दशी",title:"मणिकर्णिका स्नान"},"मणिकर्णिका स्नान");
  assert.equal(snan?.ruleId,"source-confirmed-lunar-slot");
  assert.ok(snan.occurrences.length>0);
  assert.equal(snan.selectedDate,null);
  assert.equal(snan.publishable,false);
  assert.equal(lookup({hinduTithi:"कार्तिक शुक्ल त्रयोदशी",title:"मणिकर्णिका स्नान"},"मणिकर्णिका स्नान"),null);
 }
});

test("Jaya Parvati start and completion preserve two lunar slots without assuming five civil days",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const cases=[
  ["जयापार्वती व्रत प्रारम्भ","आषाढ़ शुक्ल त्रयोदशी","जयापार्वती व्रत प्रारंभ","2027-07-16"],
  ["जयापार्वती व्रत समापन","श्रावण कृष्ण तृतीया","जयापार्वती व्रत समाप्ति","2027-07-21"]
 ];
 const witness=await read("festivals/2027-07.json");
 for(const [,label,oldTitle,date] of cases)
  assert.ok(witness.events.some(e=>e.title===oldTitle&&e.date===date&&e.hinduTithi===label),oldTitle);
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const lookup=sharedSlotEvidence(annual);
  for(const [title,label,,date] of cases){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);
   assert.equal(card.sourceHinduTithi,label);
   assert.equal(card.selectedDate,null);
   assert.equal(card.publishable,false);
   const component=card.components.find(c=>c.title===title);
   assert.equal(component.ruleId,"catalogue-lunar-slot");
   assert.equal(component.catalogueWitness,date);
   assert.ok(component.occurrences.length>0);
   assert.equal(component.selectedDate,null);
   assert.equal(component.publishable,false);
   assert.ok(!report.unmapped.some(c=>c.title===title));
   const other=cases.find(c=>c[0]!==title);
   assert.equal(lookup({title,hinduTithi:other[1]},title),null);
  }
 }
});

test("independent source witnesses bind four cards without inferring ritual precedence or changing public dates",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const cases=[
  ["भीष्म अष्टमी / भीष्म तर्पण","माघ शुक्ल अष्टमी",["भीष्म अष्टमी","भीष्म तर्पण"]],
  ["श्रीरामकृष्ण परमहंस जयंती","फाल्गुन शुक्ल द्वितीया",["श्रीरामकृष्ण परमहंस जयंती"]],
  ["महाराणा प्रताप जयंती","ज्येष्ठ शुक्ल तृतीया",["महाराणा प्रताप जयंती"]],
  ["मध्वाचार्य जयंती","आश्विन शुक्ल दशमी",["मध्वाचार्य जयंती"]]
 ];
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const lookup=sharedSlotEvidence(annual);
  for(const [title,label,names] of cases){
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.ok(card,title);
   assert.equal(card.sourceHinduTithi,label);
   assert.equal(card.selectedDate,null);
   assert.equal(card.publishable,false);
   for(const name of names){
    const component=card.components.find(c=>c.title===name);
    assert.equal(component?.ruleId,"source-confirmed-lunar-slot");
    assert.ok(component.sourceWitness.startsWith("https://"));
    assert.ok(component.occurrences.length>0,name);
    assert.equal(component.selectedDate,null);
    assert.equal(component.publishable,false);
    assert.equal(lookup({title,hinduTithi:"कार्तिक कृष्ण त्रयोदशी"},name),null);
   }
   assert.ok(!report.unmapped.some(c=>c.title===title));
  }
  // No fixed-slot shortcut for astronomical or nakshatra-based observances.
  for(const [title,label] of [["अगस्त्य अर्घ्य","अगस्त्य तारा दर्शन पर आधारित"],["आंशिक सूर्यग्रहण","ज्येष्ठ अमावस्या"],["सरस्वती आवाहन","आश्विन शुक्ल षष्ठी"]])
   assert.equal(lookup({title,hinduTithi:label},title),null);
 }
});

test("Sharadiya Saraswati review uses actual Mula and Purva Ashadha, not source-year tithi labels",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {reviewSaraswatiNakshatra,reviewAnnualNavratri,saraswatiCatalogueComponent}=await import("../scripts/annual-navratri-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 const cases=[["सरस्वती आवाहन",19,"saraswati-mula-avahana-review"],["सरस्वती पूजा",20,"saraswati-purvashadha-puja-review"]];
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const raw=new Map(annual.dailyPanchang.map(d=>[d.date,d]));
  for(const [title,index,ruleId] of cases){
   const row=report.saraswatiReview.find(r=>r.title===title);
   assert.ok(row?.windows.length,title);
   assert.equal(row.nakshatraIndex,index);
   assert.equal(row.selectedDate,null);
   assert.equal(row.publishable,false);
   for(const w of row.windows){
    assert.equal(w.nakshatraIndex,index);
    assert.ok(w.tithiIndex>=0&&w.tithiIndex<=9);
    const d=raw.get(w.date);
    assert.ok(Date.parse(d.sunrise)<=Date.parse(w.start)&&Date.parse(w.start)<Date.parse(w.end)&&Date.parse(w.end)<=Date.parse(d.sunset));
   }
   const card=report.decisions.find(c=>c.sourceTitle===title);
   assert.equal(card?.ruleId,ruleId);
   assert.equal(card.selectedDate,null);
   assert.equal(card.publishable,false);
   assert.ok(!report.unmapped.some(c=>c.title===title));
   assert.equal(saraswatiCatalogueComponent({title,hinduTithi:"माघ शुक्ल पंचमी"},title,report.saraswatiReview),null);
  }
  const target=report.saraswatiReview[0].candidateDates[0];
  const damaged={...annual,dailyPanchang:annual.dailyPanchang.map(d=>d.date===target?{...d,nakshatraIntervals:[]}:d)};
  const damagedReview=reviewSaraswatiNakshatra(damaged,reviewAnnualNavratri(annual.dailyPanchang));
  assert.ok(damagedReview.every(r=>r.missingNakshatraDates.includes(target)&&r.uniqueDaylightCandidate===null&&r.selectedDate===null));
  console.log("SARASWATI_REVIEW="+JSON.stringify({year,rows:report.saraswatiReview.map(r=>({title:r.title,candidateDates:r.candidateDates,complete:r.completeRegularCycle,missing:r.missingNakshatraDates}))}));
 }
});

test("annual review rejects inverted or overlapping local daylight intervals",()=>{
 for(const sunset of ["2031-01-01T00:00:00Z","2030-12-31T23:59:59Z","2031-01-02T00:00:00Z"]){
  const broken=structuredClone(annual);
  broken.dailyPanchang[0].sunset=sunset;
  assert.throws(()=>validateAnnualInput(broken,year),/Invalid or overlapping annual daylight/);
 }
 assert.doesNotThrow(()=>validateAnnualInput(annual,year));
});

test("composite evidence audit exposes partial and unbound rites independently of card totals",async()=>{
 const {auditCompositeEvidence}=await import("../scripts/generate-annual-festival-review.mjs");
 const source=["एक / दो","तीन / चार","पाँच / छह","सात / आठ","नौ / दस","एकल"].map(title=>({date:"2030-01-01",title}));
 const decision=(i,names,selector)=>({recordKey:source[i].date+"::"+source[i].title,components:names.map(title=>({title})),selector});
 const result=auditCompositeEvidence(source,[decision(0,["एक"],{ruleId:"existing"}),decision(1,["तीन","चार"]),decision(2,["पाँच / छह"]),decision(3,[],{ruleId:"legacy"})]);
 assert.deepEqual(result.counts,{compositeCards:5,wholeCardBindings:1,allExplicitComponents:1,partialExplicitComponents:1,noExplicitComponents:2});
 assert.deepEqual(result.rows[0].missingExplicitComponentTitles,["दो"]);
 assert.equal(result.rows[0].manifestRuleId,"existing");
 assert.equal(result.rows[2].wholeCardBinding,true);
 assert.equal(result.rows[3].cardMapped,true);
 assert.equal(result.rows[4].cardMapped,false);
 assert.ok(result.rows.every(r=>r.publishable===false));
});

test("real annual reports expose remaining composite evidence without changing review decisions",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const result=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const audit=result.componentCoverage;
  const counts=audit.counts;
  assert.equal(counts.compositeCards,counts.wholeCardBindings+counts.allExplicitComponents+counts.partialExplicitComponents+counts.noExplicitComponents);
  assert.ok(counts.partialExplicitComponents>0);
  const target=audit.rows.find(r=>r.title==="रक्षाबंधन / गायत्री जयंती / श्रावण पूर्णिमा");
  assert.ok(target?.cardMapped);
  assert.ok(target.missingExplicitComponentTitles.includes("गायत्री जयंती"));
  assert.equal(target.status,"partial-explicit-components");
  assert.ok(result.decisions.every(row=>row.publishable===false));
  const blockers=result.decisionBlockers;
  assert.equal(blockers.counts.mappedUnresolved,result.counts.unresolved);
  assert.equal(blockers.counts.dynamicDependencies+blockers.counts.missingRule,result.counts.unmapped);
  assert.equal(blockers.counts.dynamicDependencies,3);
  assert.ok(blockers.unresolved.every(r=>r.reasons.length&&!r.publishable));
  assert.equal(new Set(blockers.unresolved.map(r=>r.recordKey)).size,result.counts.unresolved);
  console.log("DECISION_BLOCKERS="+JSON.stringify({year,...blockers.counts,byReason:blockers.byReason.map(({reason,count})=>({reason,count}))}));
  const readiness=result.decisionReadiness;
  assert.equal(Object.values(readiness.cardCounts).reduce((a,b)=>a+b,0),result.counts.sourceCards);
  assert.equal(Object.values(readiness.componentCounts).reduce((a,b)=>a+b,0),readiness.components.length);
  assert.equal(readiness.cardCounts["dynamic-integration"],3);
  assert.equal(readiness.cardCounts["date-selected-review"],result.counts.selected);
  const solarComponents=readiness.components.filter(c=>c.ruleId==="sankranti-punya-kala");
  assert.equal(solarComponents.length,12);
  assert.ok(solarComponents.every(c=>c.ruleId==="sankranti-punya-kala"&&c.ingressDate&&c.ritualCandidateDate&&!c.publishable));
  assert.equal(solarComponents.filter(c=>c.status==="date-selected-review").length,6);
  assert.equal(solarComponents.filter(c=>c.status==="existing-rule-integration-review").length,year===2031?1:0);
  assert.ok(solarComponents.filter(c=>c.status!=="existing-rule-integration-review").every(c=>c.ingressDate===c.ritualCandidateDate));
  if(year===2030){
    for(const row of result.decisions.filter(r=>r.ruleId==="sankranti-punya-kala"&&r.selectedDate)){
      assert.equal(row.selectedDate,row.sourceContent.date);
    }
  }
  assert.ok(readiness.cards.every(c=>!c.publishable));
  console.log("DECISION_READINESS="+JSON.stringify({year,cardCounts:readiness.cardCounts,componentCounts:readiness.componentCounts,ruleGroupCount:readiness.ruleGroupCount,solar:solarComponents.map(c=>({title:c.title,ingressDate:c.ingressDate,ritualCandidateDate:c.ritualCandidateDate}))}));
  console.log("COMPOSITE_EVIDENCE="+JSON.stringify({year,...counts}));
 }
});

test("remaining source-supported lunar slots retain unresolved ritual and calendar distinctions",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const cases=[
  ["श्री गुरु गोबिंद सिंह जयंती",["श्री गुरु गोबिंद सिंह जयंती"],2],
  ["तारा महाविद्या जयंती",["तारा महाविद्या जयंती"],1],
  ["आद्याकाली महाविद्या जयंती",["आद्याकाली महाविद्या जयंती"],1],
  ["विंध्यवासिनी जयंती",["विंध्यवासिनी जयंती"],1],
  ["गोवत्स द्वादशी (बछबारस)",["गोवत्स द्वादशी (बछबारस)"],1],
  ["ललिता सप्तमी / दूर्वाष्टमी / ज्येष्ठा गौरी आवाहन",["ललिता सप्तमी","दूर्वाष्टमी"],1],
  ["ज्येष्ठा गौरी विसर्जन / दशावतार व्रत",["दशावतार व्रत"],1],
  ["महालक्ष्मी व्रत समापन",["महालक्ष्मी व्रत समापन"],1],
  ["वैकुण्ठ चतुर्दशी / मणिकर्णिका स्नान",["वैकुण्ठ चतुर्दशी","मणिकर्णिका स्नान"],1]
 ];
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const lookup=sharedSlotEvidence(annual);
  for(const [title,names,count] of cases){
   const cards=report.decisions.filter(c=>c.sourceTitle===title);
   assert.equal(cards.length,count,title);
   for(const card of cards){
    assert.equal(card.selectedDate,null);
    assert.equal(card.publishable,false);
    for(const name of names){
     const component=card.components.find(c=>c.title===name);
     assert.equal(component?.ruleId,"source-confirmed-lunar-slot",name);
     assert.ok(component.sourceWitness.startsWith("https://"));
     if(name==="श्री गुरु गोबिंद सिंह जयंती"){
      // Historical source cards are not a required civil-year occurrence count.
      // Independent Pausha Saptami intervals: two cycles in 2030, none in 2031.
      assert.equal(component.occurrences.length,year===2030?2:0);
      if(year===2030){
       const [jan,dec]=component.occurrences;
       assert.deepEqual(jan.sunriseDates,["2030-01-10"]);
       assert.equal(jan.vikramCandidateDate,"2030-01-10");
       assert.equal(jan.vikramCandidateBasis,"unique-sunrise");
       assert.equal(dec.vikramCandidateDate,"2030-12-30");
       assert.equal(dec.vikramCandidateBasis,"kshaya-single-local-day");
       assert.deepEqual(dec.sunriseDates,[]);
       assert.ok(dec.windows.some(w=>w.date==="2030-12-30"));
       assert.equal(dec.monthKind,"regular");
       assert.equal(dec.publishable,false);
      }
     } else assert.ok(component.occurrences.length>0,name);
     assert.equal(component.selectedDate,null);
     assert.equal(component.publishable,false);
     assert.equal(lookup({title,hinduTithi:"माघ शुक्ल प्रतिपदा"},name),null);
    }
   }
   assert.ok(!report.unmapped.some(c=>c.title===title));
  }
  for(const title of ["ज्येष्ठा गौरी आवाहन","ज्येष्ठा गौरी विसर्जन"]){
   assert.equal(lookup({title,hinduTithi:"भाद्रपद शुक्ल अष्टमी"},title),null);
  }
  for(const title of ["आंशिक सूर्यग्रहण","आंशिक चंद्रग्रहण","अगस्त्य अर्घ्य"])
   assert.ok(report.unmapped.some(c=>c.title===title));
 }
});

// Multi-year dated witnesses are test expectations only, never runtime dates.
test("Vikram Guru Gobind Jayanti cycles reproduce historical and future calendar witnesses",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const expected={2026:[],2027:["2027-01-15"],2028:["2028-01-04","2028-12-23"],2029:[],2030:["2030-01-10","2030-12-30"],2031:[]};
 const title="श्री गुरु गोबिंद सिंह जयंती";
 for(const [year,dates] of Object.entries(expected)){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
  const result=sharedSlotEvidence(annual)({title,hinduTithi:"पौष शुक्ल सप्तमी"},title);
  assert.equal(result.publishable,false);
  assert.deepEqual(result.occurrences.map(x=>x.vikramCandidateDate),dates,year);
  assert.ok(result.occurrences.every(x=>x.selectedDate===null&&x.publishable===false));
 }
});

test("Manikarnika Kashi dawn selector distinguishes unique, absent and ambiguous overlap",async()=>{
 const {selectManikarnikaDawn,reviewManikarnikaAnnualCycle,KASHI_REVIEW_LOCATION}=await import("../scripts/manikarnika-arunodaya-review.mjs");
 const days=[7,8,9,10,11].map(n=>({date:"2030-11-"+String(n).padStart(2,"0"),sunrise:"2030-11-"+String(n).padStart(2,"0")+"T01:00:00.000Z"}));
 const result=selectManikarnikaDawn("2030-11-08T03:00:00Z","2030-11-09T00:30:00Z",days);
 assert.equal(result.candidateDate,"2030-11-09");
 assert.equal(result.windows[0].start,"2030-11-08T23:24:00.000Z");
 assert.equal(result.windows[0].end,"2030-11-09T00:30:00.000Z");
 assert.equal(result.publishable,false);
 assert.equal(selectManikarnikaDawn("2030-11-08T03:00:00Z","2030-11-08T20:00:00Z",days).candidateDate,null);
 assert.equal(selectManikarnikaDawn("2030-11-08T00:00:00Z","2030-11-09T00:30:00Z",days).reason,"multiple-arunodaya-overlaps");
 assert.equal(selectManikarnikaDawn("2030-11-08T03:00:00Z","2030-11-09T00:30:00Z",days.slice(2)).candidateDate,null);
 assert.equal(reviewManikarnikaAnnualCycle({month:"कार्तिक",index:13,monthKind:"regular",windows:[{start:"2030-11-08T03:00:00Z",end:"2030-11-09T00:30:00Z"}]},null).reason,"venue-ephemeris-required");
 assert.equal(KASHI_REVIEW_LOCATION.lat,25.3176);
});
test("Manikarnika annual evidence uses Kashi observer and never approves a date",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {createRequire}=await import("node:module");
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const title="मणिकर्णिका स्नान",event={title,hinduTithi:"कार्तिक शुक्ल चतुर्दशी"};
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
  const result=sharedSlotEvidence(annual,astronomy)(event,title);
  assert.equal(result.publishable,false);
  assert.ok(result.occurrences.length>0);
  for(const row of result.occurrences){
   assert.equal(row.selectedDate,null);
   assert.equal(row.kashiArunodaya.publishable,false);
   if(row.monthKind==="regular"&&row.windows.length){
    assert.equal(row.kashiArunodaya.location?.lat,25.3176,year);
    assert.ok(["unique-arunodaya-overlap","multiple-arunodaya-overlaps","no-arunodaya-overlap"].includes(row.kashiArunodaya.reason),year);
    console.log("KASHI_MANIKARNIKA="+JSON.stringify({year,...row.kashiArunodaya}));
   }
  }
 }
});

test("Kashi Bharat Milap remains a review-only candidate",async()=>{
 const {readFile}=await import("node:fs/promises");
 const {createRequire}=await import("node:module");
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year,astronomy});
  assert.ok(!report.decisions.some(d=>d.sourceTitle==="लोहड़ी"));
  const milap=report.decisions.find(d=>d.sourceTitle==="काशी भरत मिलाप")?.components?.find(c=>c.title==="काशी भरत मिलाप");
  assert.equal(milap?.ruleId,"kashi-bharat-milap-ekadashi-review");
  assert.equal(milap.selectedDate,null);
  assert.equal(milap.publishable,false);
  assert.ok(milap.occurrences.length>0);
  assert.ok(milap.occurrences.every(c=>c.location.lat===25.3176&&c.publishable===false));
  assert.ok(!report.unmapped.some(c=>["लोहड़ी","काशी भरत मिलाप"].includes(c.title)));
  console.log("REGIONAL_OBSERVANCES="+JSON.stringify({year,milap:milap.occurrences}));
 }
});

test("Datia Swami nirvana uses Jyeshtha Shukla Ashtami evidence, independently of the historical civil date",async()=>{
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const title="पूज्यपाद श्री स्वामी जी महाराज महानिर्वाण दिवस";
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 const event=sourceMonths[5].events.find(e=>e.title===title);
 for(const [year,expected] of [[2026,["2026-06-22"]],[2030,["2030-06-09"]],[2031,["2031-05-29","2031-05-30"]]]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const lookup=sharedSlotEvidence(annual);
  const c=lookup({...event,date:"1999-01-01"},title);
  assert.equal(c.ruleId,"datia-swami-jyeshtha-ashtami-review");
  assert.deepEqual(c.occurrences.filter(o=>o.monthKind==="regular").flatMap(o=>o.sunriseDates),expected);
  assert.ok(c.occurrences.every(o=>o.index===7 && o.selectedDate===null && !o.publishable));
  if(year===2026)assert.ok(c.occurrences.some(o=>o.monthKind==="adhika"));
  assert.equal(lookup({...event,hinduTithi:"ज्येष्ठ कृष्ण अष्टमी"},title),null);
  assert.equal(lookup({...event,sourceUrl:""},title),null);
  if(year===2026)continue;
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const card=report.decisions.find(d=>d.sourceTitle===title);
  assert.ok(card?.components.some(o=>o.ruleId===c.ruleId));
  assert.equal(card.selectedDate,null);
  assert.equal(card.publishable,false);
  assert.ok(!report.unmapped.some(o=>o.title===title));
 }
});

test("Poddar Jayanti maps the lunar observance separately from the catalogue birth anniversary",async()=>{
 const {sharedSlotEvidence}=await import("../scripts/annual-shared-slot-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const title="हनुमान प्रसाद पोद्दार जयंती";
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 const event=sourceMonths[8].events.find(e=>e.title===title);
 assert.equal(event.date,"2030-09-17");
 for(const [year,expected] of [[2026,"2026-10-07"],[2030,"2030-09-24"],[2031,"2031-10-13"]]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const lookup=sharedSlotEvidence(annual);
  const component=lookup(event,title);
  assert.equal(component.ruleId,"poddar-jayanti-ashwina-krishna-dwadashi-review");
  assert.deepEqual(component.occurrences.filter(o=>o.monthKind==="regular").flatMap(o=>o.sunriseDates),[expected]);
  assert.ok(component.occurrences.every(o=>o.index===26 && o.selectedDate===null && !o.publishable));
  assert.equal(lookup({...event,hinduTithi:"आश्विन कृष्ण त्रयोदशी"},title),null);
  assert.equal(lookup({...event,date:"1999-01-01"},title).occurrences,component.occurrences);
  if(year===2026)continue;
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const card=report.decisions.find(o=>o.sourceTitle===title);
  assert.ok(card?.components.some(o=>o.ruleId===component.ruleId));
  assert.equal(card.selectedDate,null);
  assert.equal(card.publishable,false);
  assert.ok(!report.unmapped.some(o=>o.title===title));
 }
});

test("decision blockers separate dynamic dependencies from recurring rule gaps and retain all explicit reasons", async()=>{
 const {auditAnnualDecisionBlockers}=await import("../scripts/generate-annual-festival-review.mjs");
 const source=[
   {date:"2030-06-01",title:"आंशिक सूर्यग्रहण",timingType:"eclipse-visibility"},
   {date:"2030-06-15",title:"आंशिक चंद्रग्रहण",timingType:"eclipse-visibility"},
   {date:"2030-09-04",title:"अगस्त्य अर्घ्य",hinduTithi:"अगस्त्य तारा दर्शन पर आधारित"},
   {date:"2030-09-05",title:"अज्ञात"},
   {date:"2030-09-06",title:"अगस्त्य अर्घ्य",hinduTithi:"अष्टमी"}
 ];
 const unmapped=source.map(e=>({recordKey:e.date+"::"+e.title,title:e.title,reason:"explicit-observance-rule-mapping-required"}));
 const decisions=[
   {recordKey:"a",sourceTitle:"A",selectedDate:null,calculatedCandidateDate:"2031-01-02",warnings:["adjacent-year-context-required"],components:[{ruleId:"source-confirmed-lunar-slot",occurrences:[{reason:"adjacent-year-context-required",kashiArunodaya:{reason:"multiple-arunodaya-overlaps"}}]}]},
   {recordKey:"b",sourceTitle:"B",selectedDate:null,components:[{occurrences:[]}]},
   {recordKey:"c",sourceTitle:"C",selectedDate:null},
   {recordKey:"d",sourceTitle:"D",selectedDate:"2031-01-02"}
 ];
 const before=structuredClone({source,decisions,unmapped});
 const audit=auditAnnualDecisionBlockers(source,decisions,unmapped);
 assert.deepEqual(audit.counts,{mappedUnresolved:3,dynamicDependencies:3,missingRule:2});
 assert.deepEqual(audit.dynamic.map(r=>r.route),["solar-eclipse-visibility","lunar-eclipse-visibility","traditional-agastya-arghya"]);
 assert.ok(audit.dynamic.every(r=>r.selectedDate===null&&!r.publishable));
 assert.deepEqual(audit.byReason.find(r=>r.reason==="adjacent-year-context-required").recordKeys,["a"]);
 assert.ok(audit.unresolved[0].reasons.includes("multiple-arunodaya-overlaps"));
 assert.ok(audit.unresolved[0].reasons.includes("lunar-slot-only-no-final-ritual-rule"));
 assert.deepEqual(audit.unresolved[1].reasons,["no-occurrences-in-target-year-evidence"]);
 assert.deepEqual(audit.unresolved[2].reasons,["no-explicit-blocker-reported"]);
 assert.deepEqual({source,decisions,unmapped},before);
});

test("dynamic eclipse route includes every standalone historical eclipse, not composite festival cards", async()=>{
 const {auditAnnualDecisionBlockers}=await import("../scripts/generate-annual-festival-review.mjs");
 const solar=["आंशिक सूर्यग्रहण","पूर्ण सूर्यग्रहण (भारत में अदृश्य)","वलयाकार सूर्यग्रहण (भारत में अदृश्य)","पूर्ण सूर्यग्रहण","वलयाकार सूर्यग्रहण","सूर्यग्रहण"];
 const lunar=["आंशिक चंद्रग्रहण","पूर्ण चंद्रग्रहण","चंद्रग्रहण","उपच्छाया चंद्रग्रहण","आंशिक चंद्रग्रहण (भारत में अदृश्य)"];
 const rows=[...solar,...lunar,"पौष पूर्णिमा / शाकंभरी पूर्णिमा / शाकंभरी माता जयंती","तृतीय श्रावण सोमवार व्रत"].map((title,i)=>({date:`2029-12-${String(i+1).padStart(2,"0")}`,title,timingType:"eclipse-visibility"}));
 rows.push({date:"2029-12-20",title:"पूर्ण चंद्रग्रहण",timingType:"tithi"});
 const audit=auditAnnualDecisionBlockers(rows,[],rows.map(r=>({recordKey:r.date+"::"+r.title,title:r.title})));
 assert.deepEqual(audit.dynamic.map(r=>r.route),[...solar.map(()=>"solar-eclipse-visibility"),...lunar.map(()=>"lunar-eclipse-visibility")]);
 assert.equal(audit.counts.missingRule,3);
 assert.ok(audit.dynamic.every(r=>r.selectedDate===null&&r.publishable===false));
});

test("readiness keeps individual component dates, generic slots, solar date bases and unbound titles distinct",async()=>{
 const {buildDecisionReadiness}=await import("../scripts/generate-annual-festival-review.mjs");
 const source=[
  {date:"2030-01-01",title:"A / B"},
  {date:"2030-01-02",title:"C"},
  {date:"2030-01-03",title:"D"},
  {date:"2030-01-04",title:"E"},
  {date:"2030-01-05",title:"F / G"},
  {date:"2030-01-06",title:"H"},
  {date:"2030-01-07",title:"I"}
 ];
 const key=i=>source[i].date+"::"+source[i].title;
 const decisions=[
  {recordKey:key(0),ruleId:"manifest-selector",selectedDate:null,components:[{title:"A",ruleId:"reusable-rule",selectedDate:"2031-03-01"}]},
  {recordKey:key(1),ruleId:"reusable-rule",selectedDate:"2031-03-02"},
  {recordKey:key(2),components:[{title:"D",ruleId:"sankranti-punya-kala",occurrences:[{
    reason:"existing-punya-kala-policy-needs-date-approval",ingressDate:"2031-01-14",ritualCandidateDate:"2031-01-15",windows:[{start:"2031-01-15T01:00:00Z",end:"2031-01-15T02:00:00Z"}]}]}]},
  {recordKey:key(3),components:[{title:"E",ruleId:"source-confirmed-lunar-slot",occurrences:[{sunriseDates:["2031-02-01"]}]}]},
  {recordKey:key(4),components:[{title:"F / G",ruleId:"alias-rule",selectedDate:"2031-04-01"}]},
  {recordKey:key(5),components:[{title:"H",ruleId:"source-confirmed-lunar-slot",occurrences:[{candidateDate:"2031-02-30"}]}]}
 ];
 const blockers={dynamic:[{recordKey:key(6),route:"solar-eclipse-visibility"}],unresolved:[]};
 const report=buildDecisionReadiness(source,decisions,blockers,2031);
 assert.equal(report.cards.length,source.length);
 assert.equal(report.components.find(c=>c.title==="A").status,"component-date-selected");
 assert.equal(report.components.find(c=>c.title==="B").ruleId,null);
 assert.equal(report.cards[0].status,"partial-or-exception-review");
 assert.equal(report.cards[1].status,"date-selected-review");
 assert.equal(report.cards[2].status,"integration-review");
 assert.equal(report.components.find(c=>c.title==="D").ingressDate,"2031-01-14");
 assert.deepEqual(report.components.find(c=>c.title==="D").candidateDates,["2031-01-15"]);
 assert.equal(report.cards[3].status,"shastric-rule-research");
 assert.equal(report.components.find(c=>c.title==="F / G").status,"whole-title-review");
 assert.equal(report.cards[5].status,"shastric-rule-research");
 assert.equal(report.cards[6].status,"dynamic-integration");
 assert.equal(report.ruleGroups.find(g=>g.key==="reusable-rule").recordKeys.length,2);
 assert.equal(report.ruleGroups.filter(g=>g.ruleId==="source-confirmed-lunar-slot").length,2);
 assert.ok(report.cards.every(r=>!r.publishable)&&report.components.every(r=>!r.publishable));
});

test("explicit composite manifest binding reuses only the matching named rule",async()=>{
 const {bindCompositeManifestComponent}=await import("../scripts/generate-annual-festival-review.mjs");
 const event={title:"नाग पंचमी / कल्कि जयंती",hinduTithi:"श्रावण शुक्ल पंचमी / षष्ठी-व्याप्ति"};
 const selector={ruleId:"nag-panchami-special-review",lunarMonth:"श्रावण",paksha:"शुक्ल पक्ष",targetTithiIndex:4};
 const decision={ruleId:selector.ruleId,selector,selectedDate:null,calculatedCandidateDate:"2031-07-24",warnings:["composite-card-requires-independent-component-decisions"]};
 const c=bindCompositeManifestComponent(event,decision);
 assert.equal(c.title,"नाग पंचमी");
 assert.equal(c.selectedDate,"2031-07-24");
 assert.equal(c.publishable,false);
 assert.equal(bindCompositeManifestComponent({...event,hinduTithi:"श्रावण कृष्ण पंचमी"},decision),null);
 assert.equal(bindCompositeManifestComponent(event,{...decision,selector:{...selector,monthKind:"adhika"}}),null);
 assert.equal(bindCompositeManifestComponent(event,{...decision,selector:{...selector,targetTithiIndices:[4,5]}}),null);
 assert.equal(bindCompositeManifestComponent(event,{...decision,warnings:["adjacent-year-context-required"]}).selectedDate,null);
 assert.equal(bindCompositeManifestComponent(event,{...decision,calculatedCandidateDate:null}).selectedDate,null);
});
test("six named composite manifest components use independent existing dates in both years",async()=>{
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 const titles=["नाग पंचमी","पौष पुत्रदा एकादशी","आमलकी एकादशी","कामदा एकादशी","इन्दिरा एकादशी","मोक्षदा एकादशी"];
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const output=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const components=output.decisions.flatMap(row=>(row.components??[]).filter(c=>c.bindingBasis==="explicit-named-manifest-component").map(c=>({row,c})));
  assert.deepEqual(components.map(x=>x.c.title).sort(),[...titles].sort());
  for(const {row,c} of components){
    assert.equal(row.selectedDate,null);
    assert.equal(c.publishable,false);
    assert.equal(c.calculatedCandidateDate,row.calculatedCandidateDate);
    if(c.selectedDate)assert.equal(c.selectedDate,row.calculatedCandidateDate);
  }
  const naga=components.find(x=>x.c.title==="नाग पंचमी");
  assert.equal(naga.c.selectedDate,year===2030?"2030-08-04":"2031-07-24");
  assert.equal(naga.row.components.find(c=>c.title==="कल्कि जयंती").selectedDate,year===2030?"2030-08-04":"2031-07-25");
  console.log("NAMED_COMPOSITE_BINDINGS="+JSON.stringify({year,components:components.map(({c})=>({title:c.title,selectedDate:c.selectedDate,warnings:c.warnings})),kalki:naga.row.components.find(c=>c.title==="कल्कि जयंती").selectedDate}));
 }
});

test("independent composite monthly calendar separates dates, holds duplicate or boundary evidence and preserves source content",async()=>{
 const {buildIndependentCompositeCalendar}=await import("../scripts/generate-annual-festival-review.mjs");
 const days=Array.from({length:365},(_,i)=>({date:new Date(Date.UTC(2031,0,i+1)).toISOString().slice(0,10)}));
 const component=(title,selectedDate,extra={})=>({title,ruleId:"test-rule",selectedDate,...extra});
 const decisions=[
  {recordKey:"split",sourceTitle:"A / B",sourceContent:{description:"shared"},components:[component("A","2031-03-02"),component("B","2031-03-03")]},
  {recordKey:"same",sourceTitle:"C / D",components:[component("C","2031-04-02"),component("D","2031-04-02")]},
  {recordKey:"partial",sourceTitle:"E / F",components:[component("E","2031-05-02")]},
  {recordKey:"duplicate1",sourceTitle:"G / H",components:[component("G","2031-06-02"),component("H","2031-06-03")]},
  {recordKey:"duplicate2",sourceTitle:"G / I",components:[component("G","2031-06-02"),component("I","2031-06-04")]},
  {recordKey:"standalone",sourceTitle:"H",selectedDate:"2031-06-03"},
  {recordKey:"edge",sourceTitle:"J / K",components:[component("J","2031-01-01"),component("K","2031-01-02",{selector:{targetTithiIndex:4}})]},
  {recordKey:"alias",sourceTitle:"L / M",components:[component("L / M","2031-08-02")]},
  {recordKey:"conflict",sourceTitle:"N / O",components:[component("N","2031-09-02",{warnings:["vinayaka-textual-precedence-disagreement"]}),component("O","2031-02-30")]}
 ];
 const before=structuredClone(decisions);
 const result=buildIndependentCompositeCalendar(decisions,2031,days,new Map([["2031-01-02",new Set([4])]]));
 assert.deepEqual(result.counts,{selectedComponents:6,heldComponents:8,sameDayCards:1,splitDayCards:1});
 assert.equal(result.plans.find(p=>p.recordKey==="split").status,"all-components-split-days");
 assert.deepEqual(result.plans.find(p=>p.recordKey==="same").dateGroups,[{date:"2031-04-02",titles:["C","D"]}]);
 assert.equal(result.plans.find(p=>p.recordKey==="partial").status,"partial-or-held");
 assert.equal(result.plans.some(p=>p.recordKey==="alias"),false);
 assert.equal(result.held.filter(c=>c.reason==="duplicate-target-date-title").length,3);
 assert.equal(result.held.filter(c=>c.reason==="adjacent-year-context-required").length,2);
 assert.deepEqual(result.monthly["2031-03"].map(c=>[c.title,c.selectedDate]),[["A","2031-03-02"],["B","2031-03-03"]]);
 assert.ok(Object.values(result.monthly).flat().every(c=>!c.publishable&&!Object.hasOwn(c,"description")&&!Object.hasOwn(c,"sourceContent")));
 assert.deepEqual(decisions,before);
});
test("real annual review puts Nag Panchami and Kalki independently into their monthly calendar",async()=>{
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const output=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const independent=output.independentCompositeCalendar;
  const plan=independent.plans.find(p=>p.sourceTitle==="नाग पंचमी / कल्कि जयंती");
  assert.equal(plan.status,year===2030?"all-components-same-day":"all-components-split-days");
  const expected=year===2030?[["नाग पंचमी","2030-08-04"],["कल्कि जयंती","2030-08-04"]]:[["नाग पंचमी","2031-07-24"],["कल्कि जयंती","2031-07-25"]];
  for(const [title,date] of expected){
   assert.ok(independent.monthly[date.slice(0,7)].some(c=>c.title===title&&c.selectedDate===date&&!c.publishable));
  }
  assert.equal(output.decisions.find(c=>c.recordKey===plan.recordKey).selectedDate,null);
  assert.equal(independent.counts.selectedComponents,Object.values(independent.monthly).flat().length);
  assert.equal(independent.counts.heldComponents,independent.held.length);
  console.log("INDEPENDENT_COMPOSITE_CALENDAR="+JSON.stringify({year,...independent.counts,completePlans:independent.plans.filter(p=>p.status!=="partial-or-held").map(p=>({title:p.sourceTitle,status:p.status,dateGroups:p.dateGroups}))}));
 }
});


test("monthly Darsha uses independent Aparahna cycles and distinguishes adhika, named Amavasya and duplicate source occurrences",async()=>{
 const {reviewAnnualDarsha,darshaCatalogueComponent}=await import("../scripts/annual-shraddha-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const rows=report.darshaReview;
  assert.deepEqual(rows,reviewAnnualDarsha(annual));
  assert.ok(rows.length>=12);
  assert.ok(rows.filter(c=>c.selectedDate).length>=10);
  assert.ok(rows.every(c=>!c.publishable&&(!c.selectedDate||c.selectionBasis==="dharmasindhu-darsha-aparahna")));
  const selected=rows.filter(c=>c.selectedDate);
  assert.equal(new Set(selected.map(c=>c.selectedDate)).size,selected.length);
  assert.ok(selected.every(c=>c.cycleId&&c.cycleStart&&c.cycleEnd));
  assert.equal(new Set(selected.map(c=>c.cycleId)).size,selected.length);
  if(year===2030){
   const pausha=rows.filter(c=>c.month==="पौष"&&c.monthKind==="regular");
   assert.deepEqual(pausha.map(c=>c.selectedDate),["2030-01-03","2030-12-24"]);
   assert.notEqual(pausha[0].cycleId,pausha[1].cycleId);
   const event={hinduTithi:"पौष कृष्ण अमावस्या",date:"2030-12-24"};
   const dec=darshaCatalogueComponent(event,"दर्श अमावस्या",rows);
   assert.equal(dec.selectedDate,"2030-12-24");
   assert.equal(dec.selectedCycleId,pausha[1].cycleId);
   assert.equal(darshaCatalogueComponent({...event,date:"2029-12-24"},"दर्श अमावस्या",rows).selectedDate,null);
   assert.equal(darshaCatalogueComponent({...event,date:"2030-01-04"},"दर्श अमावस्या",rows).selectedDate,"2030-01-03");
   assert.equal(selected.length,12);
  }else{
   const bhadra=rows.filter(c=>c.month==="भाद्रपद");
   assert.deepEqual(bhadra.map(c=>[c.monthKind,c.selectedDate]),[["regular","2031-08-17"],["adhika","2031-09-16"]]);
   assert.notEqual(bhadra[0].cycleId,bhadra[1].cycleId);
   assert.equal(selected.length,12);
  }
  const standalone=report.decisions.find(c=>c.recordKey==="2030-11-24::दर्श अमावस्या");
  assert.ok(standalone?.components.some(c=>c.ruleId==="darsha-amavasya-aparahna-review"));
  if(year===2030){
   // The historical card is a valid earlier-tradition witness, not a
   // universal date: no local Aparahna is touched on either day.
   assert.equal(standalone.selectedDate,null);
   const marg=standalone.components.find(c=>c.ruleId==="darsha-amavasya-aparahna-review").occurrences[0];
   assert.equal(marg.reason,"no-aparahna-tradition-dependent");
   assert.ok(marg.aparahna.length===2&&marg.aparahna.every(a=>a.durationMs===0));
   assert.deepEqual(marg.traditionAlternatives,[
    {tradition:"sagni-madhava",date:"2030-11-24",basis:"sinivali-purva"},
    {tradition:"niragni-madhava",date:"2030-11-25",basis:"kuhu-para"}
   ]);
  }
  const jyeshtha=report.independentCompositeCalendar.held.filter(c=>c.title==="दर्श अमावस्या"&&c.reason==="duplicate-target-date-title");
  assert.equal(jyeshtha.length,0,"The corrected May/June source no longer duplicates Darsha");
  const jyeshthaCard=report.decisions.find(c=>c.recordKey.startsWith("2030-05-31::"));
  assert.ok(jyeshthaCard.components.some(c=>c.title==="दर्श अमावस्या"));
  assert.equal(darshaCatalogueComponent({hinduTithi:"आश्विन कृष्ण अमावस्या"},"आश्विन अमावस्या",rows),null);
  assert.equal(darshaCatalogueComponent({hinduTithi:"आश्विन कृष्ण चतुर्दशी"},"दर्श अमावस्या",rows),null);
  assert.equal(darshaCatalogueComponent({hinduTithi:"भाद्रपद कृष्ण अमावस्या"},"अधिक दर्श अमावस्या",rows),null);
  const adhika=darshaCatalogueComponent({hinduTithi:"अधिक भाद्रपद कृष्ण अमावस्या"},"अधिक दर्श अमावस्या",rows);
  assert.ok(adhika.occurrences.every(c=>c.monthKind==="adhika"));
  console.log("MONTHLY_DARSHA="+JSON.stringify({year,cycles:rows.map(c=>({month:c.month,kind:c.monthKind,date:c.selectedDate,reason:c.reason})),standalone:standalone.selectedDate}));
 }
});


test("Purnima monthly cycles preserve general date, fasting day and adhika independently",async()=>{
 const {reviewAnnualPurnima,purnimaCatalogueComponent}=await import("../scripts/annual-purnima-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const rows=report.purnimaReview;
  assert.deepEqual(rows,reviewAnnualPurnima(annual));
  assert.equal(rows.length,year===2030?12:13);
  assert.ok(rows.every(c=>c.cycleId&&c.generalDate&&c.fastingDate&&!c.publishable));
  assert.equal(new Set(rows.map(c=>c.cycleId)).size,rows.length);
  const ash=rows.find(c=>c.month==="आषाढ़");
  assert.equal(ash.generalDate,year===2030?"2030-07-15":"2031-07-04");
  assert.equal(ash.fastingDate,year===2030?"2030-07-14":"2031-07-04");
  const magh=rows.find(c=>c.month==="माघ");
  assert.equal(magh.generalDate,year===2030?"2030-02-18":"2031-02-07");
  assert.equal(magh.fastingDate,year===2030?"2030-02-17":"2031-02-07");
  if(year===2031){
   const bhadra=rows.filter(c=>c.month==="भाद्रपद");
   assert.deepEqual(bhadra.map(c=>[c.monthKind,c.generalDate,c.fastingDate]),[["adhika","2031-09-01","2031-09-01"],["regular","2031-09-30","2031-09-30"]]);
   assert.notEqual(bhadra[0].cycleId,bhadra[1].cycleId);
  }
  const ashVrat=report.decisions.find(c=>c.sourceTitle.includes("आषाढ़ पूर्णिमा व्रत"));
  assert.equal(ashVrat.components.find(c=>c.title==="आषाढ़ पूर्णिमा व्रत").selectedDate,ash.fastingDate);
  assert.equal(ashVrat.sourceTitle,"आषाढ़ पूर्णिमा व्रत");
  assert.equal(purnimaCatalogueComponent({hinduTithi:"वैशाख शुक्ल पूर्णिमा"},"बुद्ध पूर्णिमा",rows),null);
  assert.equal(purnimaCatalogueComponent({hinduTithi:"ज्येष्ठ शुक्ल पूर्णिमा"},"वट पूर्णिमा व्रत",rows),null);
  assert.equal(purnimaCatalogueComponent({hinduTithi:"आश्विन शुक्ल पूर्णिमा"},"शरद पूर्णिमा",rows),null);
  console.log("MONTHLY_PURNIMA="+JSON.stringify({year,cycles:rows.map(c=>({month:c.month,kind:c.monthKind,general:c.generalDate,fast:c.fastingDate,reason:c.fastingReason}))}));
 }
});

test("Purnima cutoff and sunrise ambiguities are held rather than guessed",async()=>{
 const {selectPurnimaCycle}=await import("../scripts/annual-purnima-evidence.mjs");
 const byDate=new Map([["2030-01-01",{sunrise:"2030-01-01T01:00:00Z",sunset:"2030-01-01T11:00:00Z"}],["2030-01-02",{sunrise:"2030-01-02T01:00:00Z",sunset:"2030-01-02T11:00:00Z"}]]);
 const w=(date,start,end)=>({date,start,end});
 const row={monthKind:"regular",windows:[w("2030-01-01","2030-01-01T07:00:00Z","2030-01-02T01:00:00Z"),w("2030-01-02","2030-01-02T01:00:00Z","2030-01-02T02:00:00Z")]};
 const result=selectPurnimaCycle(row,byDate);
 assert.equal(result.generalDate,"2030-01-02");assert.equal(result.fastingDate,null);
 assert.equal(result.fastingReason,"madhyahna-boundary-refinement-required");
 const early=structuredClone(row);early.windows[0].start="2030-01-01T06:58:00Z";
 assert.equal(selectPurnimaCycle(early,byDate).fastingDate,"2030-01-01");
 const double=structuredClone(row);double.windows[0].start="2030-01-01T01:00:00Z";
 assert.equal(selectPurnimaCycle(double,byDate).generalDate,null);
 assert.equal(selectPurnimaCycle({...row,windows:[]},byDate).fastingDate,null);
});


test("Purnima kshaya needs complete local partition and full Madhyahna, not a Gregorian date",async()=>{
 const {selectPurnimaCycle}=await import("../scripts/annual-purnima-evidence.mjs");
 const date="2030-01-01",day={sunrise:date+"T01:00:00Z",sunset:date+"T11:00:00Z",nextSunrise:"2030-01-02T01:00:00Z"};
 const byDate=new Map([[date,day]]);
 const c={monthKind:"regular",windows:[{date,start:date+"T02:00:00Z",end:"2030-01-02T00:00:00Z"}]};
 const chosen=selectPurnimaCycle(c,byDate);
 assert.equal(chosen.generalDate,date);assert.equal(chosen.fastingDate,date);
 assert.equal(chosen.generalReason,"purnima-kshaya-full-madhyahna");
 assert.equal(chosen.publishable,false);
 for(const changes of [{start:date+"T01:00:30Z"},{end:"2030-01-02T00:59:30Z"},{start:date+"T06:00:00Z"},{end:date+"T06:00:00Z"}]){
  const invalid={...c,windows:[{...c.windows[0],...changes}]};
  assert.equal(selectPurnimaCycle(invalid,byDate).generalDate,null);
  assert.equal(selectPurnimaCycle(invalid,byDate).fastingDate,null);
 }
 assert.equal(selectPurnimaCycle(c,new Map([[date,{...day,nextSunrise:null}]])).generalDate,null);
 assert.equal(selectPurnimaCycle({...c,monthKind:"unknown"},byDate).generalDate,null);
});

test("monthly Skanda selects conjunction, repeated Pausha and adhika cycles independently",async()=>{
 const {reviewAnnualMonthlySkanda,monthlySkandaCatalogueComponent}=await import("../scripts/annual-monthly-skanda-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const rows=report.monthlySkandaReview;
  assert.deepEqual(rows,reviewAnnualMonthlySkanda(annual));
  assert.equal(rows.length,year===2030?13:12);
  assert.ok(rows.every(c=>c.cycleId&&c.selectedDate&&!c.publishable));
  assert.equal(new Set(rows.map(c=>c.cycleId)).size,rows.length);
  if(year===2030){
   assert.deepEqual(rows.filter(c=>c.month==="पौष").map(c=>c.selectedDate),["2030-01-09","2030-12-29"]);
   const shravana=rows.find(c=>c.month==="श्रावण");
   assert.equal(shravana.selectedDate,"2030-08-04");
   assert.equal(shravana.reason,"daylight-panchami-shashthi-conjunction");
   assert.deepEqual(shravana.sunriseDates,["2030-08-05"]);
   assert.equal(report.decisions.find(c=>c.recordKey==="2030-08-04::मासिक स्कन्द षष्ठी").selectedDate,"2030-08-04");
   const a=monthlySkandaCatalogueComponent({date:"2030-12-29",hinduTithi:"पौष शुक्ल षष्ठी"},"मासिक स्कन्द षष्ठी",rows);
   assert.equal(a.selectedDate,"2030-12-29");
   assert.equal(monthlySkandaCatalogueComponent({date:"2029-12-29",hinduTithi:"पौष शुक्ल षष्ठी"},"मासिक स्कन्द षष्ठी",rows).selectedDate,null);
  }else{
   assert.deepEqual(rows.filter(c=>c.month==="भाद्रपद").map(c=>[c.monthKind,c.selectedDate]),[["adhika","2031-08-23"],["regular","2031-09-22"]]);
  }
  const kartika=report.decisions.find(c=>c.recordKey==="2030-10-31::मासिक स्कन्द षष्ठी");
  assert.equal(kartika.selectedDate,year===2030?"2030-10-31":"2031-11-19");
  assert.equal(kartika.manifestRuleId,"skanda-shashthi-kartika-review");
  assert.equal(kartika.publishable,false);
  assert.equal(monthlySkandaCatalogueComponent({hinduTithi:"कार्तिक शुक्ल षष्ठी"},"सूरसम्हारम्",rows),null);
  console.log("MONTHLY_SKANDA="+JSON.stringify({year,cycles:rows.map(c=>({month:c.month,kind:c.monthKind,date:c.selectedDate,reason:c.reason}))}));
 }
});
test("Pithoragarh monthly Skanda cards follow daylight conjunction without moving nearby observances",async()=>{
 const {reviewAnnualMonthlySkanda}=await import("../scripts/annual-monthly-skanda-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const title="मासिक स्कन्द षष्ठी";
 for(const [month,solarDay,sunriseDay,label,lunarMonth,otherTitle] of [
  ["2029-10","2029-10-12","2029-10-13","12 अक्टूबर","आश्विन","शारदीय नवरात्र पंचमी — माँ स्कन्दमाता"],
  ["2030-08","2030-08-04","2030-08-05","4 अगस्त","श्रावण","नाग पंचमी / कल्कि जयंती"]
 ]){
  const annual=await read("ohd-annual-panchang-review-"+month.slice(0,4)+".json");
  const {events}=await read("festivals/"+month+".json");
  const cycles=reviewAnnualMonthlySkanda(annual).filter(c=>c.month===lunarMonth&&c.selectedDate?.startsWith(month));
  assert.equal(cycles.length,1);
  assert.equal(cycles[0].reason,"daylight-panchami-shashthi-conjunction");
  assert.deepEqual(cycles[0].sunriseDates,[sunriseDay]);
  assert.equal(cycles[0].selectedDate,solarDay);
  assert.deepEqual(events.filter(e=>e.title===title).map(e=>[e.date,e.dateLabel,e.hinduTithi]),[
   [cycles[0].selectedDate,label,lunarMonth+" शुक्ल षष्ठी"]
  ]);
  assert.ok(events.some(e=>e.title===otherTitle&&e.date===solarDay));
 }
 const {events}=await read("festivals/2029-07.json");
 assert.deepEqual(events.filter(e=>e.title==="मासिक दुर्गाष्टमी").map(e=>e.date),["2029-07-18"]);
});

test("Skanda transition requires Panchami continuity and holds minute boundaries",async()=>{
 const {selectMonthlySkandaCycle}=await import("../scripts/annual-monthly-skanda-evidence.mjs");
 const dates=["2030-01-01","2030-01-02"];
 const a={sunrise:dates[0]+"T01:00:00Z",sunset:dates[0]+"T11:00:00Z",tithis:[{index:4,startTime:dates[0]+"T01:00:00Z",endTime:dates[0]+"T07:00:00Z"}]};
 const b={sunrise:dates[1]+"T01:00:00Z",sunset:dates[1]+"T11:00:00Z"};
 const byDate=new Map([[dates[0],a],[dates[1],b]]);
 const row={monthKind:"regular",windows:[{date:dates[0],start:dates[0]+"T07:00:00Z",end:b.sunrise},{date:dates[1],start:b.sunrise,end:dates[1]+"T06:00:00Z"}]};
 assert.equal(selectMonthlySkandaCycle(row,byDate).selectedDate,dates[0]);
 const bad=new Map(byDate);bad.set(dates[0],{...a,tithis:[]});
 assert.equal(selectMonthlySkandaCycle(row,bad).selectedDate,null);
 const edge=structuredClone(row);edge.windows[0].start=dates[0]+"T11:00:00Z";
 assert.equal(selectMonthlySkandaCycle(edge,byDate).reason,"sunrise-sunset-boundary-refinement-required");
 assert.equal(selectMonthlySkandaCycle({...row,windows:[]},byDate).selectedDate,null);
});


test("monthly Durgashtami conserves regular and adhika cycles, separates kshaya and holds disputed precedence",async()=>{
 const {reviewAnnualMonthlyDurgashtami,monthlyDurgashtamiCatalogueComponent}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const report=buildAnnualFestivalReview({annual,manifest,sourceMonths,year});
  const rows=report.monthlyDurgashtamiReview;
  assert.deepEqual(rows,reviewAnnualMonthlyDurgashtami(annual));
  assert.equal(rows.length,13);
  assert.ok(rows.every(c=>!c.publishable&&(!c.selectedDate||c.cycleId)));
  const selected=rows.filter(c=>c.selectedDate);
  assert.equal(new Set(selected.map(c=>c.cycleId)).size,selected.length);
  if(year===2030){
   const pausha=rows.filter(c=>c.month==="पौष");
   assert.equal(pausha.length,2);
   assert.deepEqual(pausha[0].sunriseDates,["2030-01-11","2030-01-12"]);
   assert.equal(pausha[0].selectedDate,"2030-01-11");
   assert.equal(pausha[1].selectedDate,null);
   const ash=rows.find(c=>c.month==="आषाढ़");
   assert.deepEqual(ash.sunriseDates,[]);
   assert.equal(ash.selectedDate,"2030-07-08");
   assert.equal(ash.reason,"kshaya-only-local-day-with-daylight");
   const row=report.decisions.find(c=>c.sourceTitle.includes("मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी"));
   assert.equal(row.components.find(c=>c.title==="मासिक दुर्गाष्टमी").selectedDate,"2030-07-08");
   assert.equal(row.selectedDate,null);
  }else{
   const bhadra=rows.filter(c=>c.month==="भाद्रपद");
   assert.deepEqual(bhadra.map(c=>[c.monthKind,c.selectedDate]),[["adhika","2031-08-26"],["regular","2031-09-24"]]);
   const j=rows.find(c=>c.month==="ज्येष्ठ");
   assert.deepEqual(j.candidateDates,["2031-05-29"]);assert.equal(j.selectedDate,"2031-05-29");
   const k=rows.find(c=>c.month==="कार्तिक");
   assert.deepEqual(k.candidateDates,["2031-11-22"]);
   assert.deepEqual(k.precedenceEvidence.alternatives.map(x=>x.date),["2031-11-22","2031-11-22","2031-11-21","2031-11-21"]);
   assert.equal(k.reason,"para-upavasa-saptami-vedha-verified");assert.equal(k.selectedDate,"2031-11-22");
  }
  assert.equal(monthlyDurgashtamiCatalogueComponent({hinduTithi:"आश्विन शुक्ल अष्टमी"},"दुर्गाष्टमी",rows),null);
  assert.equal(monthlyDurgashtamiCatalogueComponent({hinduTithi:"भाद्रपद शुक्ल अष्टमी"},"राधाष्टमी",rows),null);
  assert.equal(monthlyDurgashtamiCatalogueComponent({hinduTithi:"भाद्रपद कृष्ण अष्टमी"},"मासिक दुर्गाष्टमी",rows),null);
  console.log("MONTHLY_DURGASHTAMI="+JSON.stringify({year,selected:selected.length,cycles:rows.map(c=>({month:c.month,kind:c.monthKind,date:c.selectedDate,reason:c.reason,candidateDates:c.candidateDates}))}));
 }
});

test("monthly Durgashtami holds short or multiple sunrises and accepts sole complete kshaya day",async()=>{
 const {selectMonthlyDurgashtamiCycle}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const a="2030-01-01",b="2030-01-02";
 const byDate=new Map([a,b].map(date=>[date,{sunrise:date+"T01:00:00Z",sunset:date+"T11:00:00Z"}]));
 const w=(date,start,end)=>({date,start,end});
 const row={monthKind:"regular",windows:[w(a,a+"T05:00:00Z",b+"T01:00:00Z"),w(b,b+"T01:00:00Z",b+"T01:40:00Z")]};
 assert.equal(selectMonthlyDurgashtamiCycle(row,byDate).selectedDate,null);
 const long=structuredClone(row);long.windows[1].end=b+"T05:00:00Z";
 assert.equal(selectMonthlyDurgashtamiCycle(long,byDate).selectedDate,b);
 const twice=structuredClone(row);twice.windows[0].start=a+"T01:00:00Z";
 assert.equal(selectMonthlyDurgashtamiCycle(twice,byDate).selectedDate,null);
 const ksaya={...row,windows:[w(a,a+"T01:10:00Z",a+"T23:00:00Z")]};
 assert.equal(selectMonthlyDurgashtamiCycle(ksaya,byDate).selectedDate,a);
 assert.equal(selectMonthlyDurgashtamiCycle({...ksaya,windows:[]},byDate).selectedDate,null);
});


test("annual Manvadi inventory reports Shukla and Krishna candidates separately for 2026–2031",async()=>{
 const {readFile}=await import("node:fs/promises");
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const report=buildAnnualManvadiInventory(annual.dailyPanchang);
  assert.equal(report.schemaVersion,1);
  assert.match(report.policy,/research-only/);
  assert.ok(report.shukla.occurrences.length>0,"Shukla inventory missing for "+year);
  assert.ok(report.krishna.occurrences.length>0,"Krishna inventory missing for "+year);
  assert.equal(report.shukla.counts.total,report.shukla.occurrences.length);
  assert.equal(report.krishna.counts.total,report.krishna.occurrences.length);
  const preferred=report.preferredKrishnaShraddha.occurrences;
  // Dates below are regression fixtures, not resolver inputs.
  const expected={
    2026:["2026-09-04","2026-03-18"],
    2027:["2027-08-25","2027-04-06"],
    2028:["2028-08-13","2028-03-25"],
    2029:["2029-09-01","2029-03-14"],
    2030:["2030-08-21","2030-04-02"],
    2031:["2031-08-10","2031-03-22"]
  }[year];
  assert.equal(preferred.length,2);
  assert.deepEqual(preferred.map(row=>row.candidateDate),expected);
  assert.ok(!preferred.some(row=>["2029-04-13","2031-09-08"].includes(row.candidateDate)));
  assert.equal(new Set(preferred.map(row=>row.id+"::"+row.monthKind)).size,preferred.length);
  for(const row of preferred){
    assert.equal(row.hypothesis,"actual-amanta-lunation");
    const evidence=row.amantaMonthEvidence;
    assert.equal(evidence.month,row.index===22?"श्रावण":"फाल्गुन");
    assert.equal(evidence.monthKind,"regular");
    assert.equal(row.monthKind,evidence.monthKind);
    assert.equal(row.sourceMonth,evidence.label+" (अमान्त)");
    const evidenceDay=annual.dailyPanchang.find(d=>d.date===evidence.evidenceDate);
    assert.ok(evidenceDay);
    assert.ok([evidenceDay.masa,evidenceDay.sunriseTithi?.masa].includes(evidence.label));
    assert.equal(row.candidateDate,row.windows.at(-1).date);
    assert.ok(row.candidateDate);
    assert.equal(row.publishable,false);
    assert.equal(row.selectedDate,null);
    assert.match(row.description,/धर्मसिन्धु/);
    assert.match(row.description,/श्राद्ध/);
    assert.ok(row.description.includes(row.nameNote));
    assert.match(row.nameNote,/विष्णुपुराण/);
    assert.match(row.nameNote,/श्रीमद्भागवत/);
    if(row.index===22){
      assert.match(row.nameNote,/भौत्य/);
      assert.match(row.nameNote,/इन्द्रसावर्णि/);
      assert.match(row.nameNote,/सूची के|सूचीक्रम/);
    }else{
      assert.match(row.nameNote,/रौच्य/);
      assert.match(row.nameNote,/देवसावर्णि/);
      assert.match(row.nameNote,/फाल्गुन अमावस्या से इनका प्रत्यक्ष नाम-तिथि संबंध सिद्ध नहीं/);
    }
    assert.ok(row.scripturalReferences.length>=2);
    assert.doesNotMatch(row.name,/देवसावर्णि|इन्द्रसावर्णि|रौच्य|भौत्य/);
    assert.ok((row.index===22&&row.month==="भाद्रपद")||
      (row.index===29&&row.month==="चैत्र"));
  }

  assert.ok(report.shukla.occurrences.every(row=>row.publishable===false&&row.selectedDate===null));
  assert.ok(report.krishna.occurrences.every(row=>row.publishable===false&&row.selectedDate===null));
  assert.ok(report.shukla.occurrences.every(row=>
   ["date-selected-needs-source-approval","manual-review"].includes(row.status)));
  assert.ok(report.krishna.occurrences.every(row=>row.status==="manual-review"));
  // Confirm the actual annual inputs, not just synthetic precedence cases.
  const shuklaTwo=report.shukla.occurrences.filter(row=>row.reason==="two-purvahna-overlaps");
  const krishnaTwo=report.krishna.occurrences.filter(row=>row.reason==="two-aparahna-overlaps");
  assert.equal(shuklaTwo.length,({2026:6,2027:6,2028:4,2029:6,2030:3,2031:3})[year]);
  assert.equal(krishnaTwo.length,({2026:0,2027:1,2028:2,2029:1,2030:1,2031:0})[year]);
  for(const row of [...shuklaTwo,...krishnaTwo]){
    assert.equal(row.windows.length,2);
    assert.equal(row.candidateDate,row.windows[1].date);
    assert.equal(row.shraddhaDecision,"later-of-two-covered-ritual-windows");
    assert.equal(row.upavasaCandidateDate,row.windows[0].date);
    assert.ok(row.upavasaNote.includes(row.windows[0].date));
    assert.equal(row.selectedDate,null);
    assert.equal(row.publishable,false);
  }
  for(const row of [...report.shukla.occurrences,...report.krishna.occurrences]){
    if(row.reason.startsWith("unique-")) assert.equal(row.candidateDate,row.windows[0].date);
    if(!["two-purvahna-overlaps","two-aparahna-overlaps"].includes(row.reason)) assert.equal(row.upavasaNote,null);
    if(row.reason.startsWith("no-")||["incomplete-cycle","month-unconfirmed"].includes(row.reason))
      assert.equal(row.candidateDate,null);
  }
  console.log("ANNUAL_MANVADI_INVENTORY_"+year+"="+JSON.stringify({
   shukla:report.shukla.counts,
   shuklaRows:report.shukla.occurrences.map(row=>({
    name:row.name,month:row.month,monthKind:row.monthKind,index:row.index,
    candidateDate:row.candidateDate,windows:row.windows,reason:row.reason,status:row.status
   })),
   krishna:report.krishna.counts,
   krishnaRows:report.krishna.occurrences.map(row=>({
    hypothesis:row.hypothesis,name:row.name,month:row.month,monthKind:row.monthKind,index:row.index,
    candidateDate:row.candidateDate,windows:row.windows,reason:row.reason,status:row.status
   }))
  }));
 }
});

test("Mahashtami distinguishes one-ghati and three-muhurta source readings, without borrowing monthly rule",async()=>{
 const {reviewMahaAshtamiSourcePrecedence}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const a="2030-10-01",b="2030-10-02",n="2030-10-03";
 const sunrise=d=>d+"T01:00:00Z";
 const day=(date,index)=>({sunrise:sunrise(date),tithis:[{index,startTime:sunrise(date)}]});
 const byDate=new Map([[a,day(a,6)],[b,day(b,7)],[n,day(n,8)]]);
 const base={month:"आश्विन",monthKind:"regular",cycleId:"complete",windows:[{date:a},{date:b}],
  evaluations:[{date:a,atSunrise:false,daylightMs:3600000},{date:b,atSunrise:true,daylightMs:3600000,sunriseRemainingMs:60*60000}]};
 const disputed=reviewMahaAshtamiSourcePrecedence(base,byDate);
 assert.deepEqual(disputed.alternatives.map(x=>x.date),[b,a]);assert.equal(disputed.selectedDate,null);
 const long=structuredClone(base);long.evaluations[1].sunriseRemainingMs=180*60000;
 assert.equal(reviewMahaAshtamiSourcePrecedence(long,byDate).selectedDate,b);
 const near=structuredClone(base);near.evaluations[1].sunriseRemainingMs=144*60000;
 assert.equal(reviewMahaAshtamiSourcePrecedence(near,byDate).selectedDate,null);
 const noNavami=new Map(byDate);noNavami.set(n,day(n,9));
 assert.equal(reviewMahaAshtamiSourcePrecedence(long,noNavami).reason,"saptami-or-navami-sequence-needs-review");
 const kshaya={...base,windows:[{date:a}],evaluations:[{date:a,atSunrise:false,daylightMs:3600000}]};
 const kDays=new Map(byDate);kDays.set(b,day(b,8));
 assert.equal(reviewMahaAshtamiSourcePrecedence(kshaya,kDays).selectedDate,a);
 assert.equal(reviewMahaAshtamiSourcePrecedence({...base,month:"पौष"},byDate).selectedDate,null);
 assert.equal(reviewMahaAshtamiSourcePrecedence({...base,cycleId:null},byDate).selectedDate,null);
 assert.equal(reviewMahaAshtamiSourcePrecedence({...base,monthKind:"adhika"},byDate).selectedDate,null);
});


test("Sharad Mahashtami repeated sunrise requires an unbroken complete first Ashtami day and next Navami",async()=>{
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const {reviewAnnualMonthlyDurgashtami,reviewMahaAshtamiSourcePrecedence}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2027.json",import.meta.url)));
 const [cycle]=reviewAnnualMonthlyDurgashtami(annual).filter(c=>c.month==="आश्विन"&&c.monthKind==="regular");
 assert.ok(cycle);
 const days=new Map(normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang)).map(d=>[d.date,d]));
 const result=reviewMahaAshtamiSourcePrecedence(cycle,days);
 assert.equal(result.selectedDate,"2027-10-07");
 assert.equal(result.reason,"dharmasindhu-mahashtami-shuddha-complete-first-day");
 assert.equal(result.publishable,false);
 const missing=new Map(days); missing.delete("2027-10-09");
 assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,missing).selectedDate,null);
 const badTail=new Map(days);
 const tail=structuredClone(badTail.get("2027-10-08"));
 tail.tithis[1].index=9;
 badTail.set(tail.date,tail);
 assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,badTail).selectedDate,null);
 const gap=structuredClone(cycle); gap.windows[1].end=gap.windows[1].start;
 assert.equal(reviewMahaAshtamiSourcePrecedence(gap,days).selectedDate,null);
 assert.equal(reviewMahaAshtamiSourcePrecedence({...cycle,monthKind:"adhika"},days).selectedDate,null);
});


test("monthly Ashtami sensitivity distinguishes 0,24,48,144-minute hypotheses without final selection",async()=>{
 const {reviewMonthlyAshtamiPrecedence}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const a="2031-11-21",b="2031-11-22";
 const rows=minutes=>[{date:a,atSunrise:false,daylightMs:475*60000},{date:b,atSunrise:true,daylightMs:minutes*60000,sunriseRemainingMs:minutes*60000}];
 for(const [minutes,expected] of [[8,[b,a,a,a]],[29,[b,b,a,a]],[60,[b,b,b,a]],[180,[b,b,b,b]]]){
  const result=reviewMonthlyAshtamiPrecedence(rows(minutes));
  assert.equal(result.paraCandidateDate,b);
  assert.deepEqual(result.alternatives.map(x=>x.date),expected);
  assert.ok(result.alternatives.every(x=>x.sourceStatus==="sensitivity-only"));
  assert.equal(result.disagreement,minutes<144);
  assert.equal(result.policy,"research-only-no-default-change");
 }
 // Published Delhi reference: Nov 22 sunrise 06:49, tithi ends 07:18;
 // minute-rounded fixture, not a local ephemeris or proof of Drik's rule.
 const delhi=reviewMonthlyAshtamiPrecedence(rows(29));
 assert.equal(delhi.udayaRemainingMs,29*60000);
 assert.deepEqual(delhi.alternatives.map(x=>x.date),[b,b,a,a]);
 for(const threshold of [24,48,144]){
  const res=reviewMonthlyAshtamiPrecedence(rows(threshold));
  assert.equal(res.alternatives.find(x=>x.minutes===threshold).date,null);
 }
 const ksaya=reviewMonthlyAshtamiPrecedence([rows(29)[0]]);
 assert.ok(ksaya.alternatives.every(x=>x.date===a));
 assert.equal(reviewMonthlyAshtamiPrecedence(rows(29),false).paraCandidateDate,null);
 assert.ok(reviewMonthlyAshtamiPrecedence([rows(29)[1],rows(29)[1]]).alternatives.every(x=>x.date===null));
 assert.ok(reviewMonthlyAshtamiPrecedence([{...rows(29)[0],daylightMs:0},rows(29)[1]]).alternatives.slice(2).every(x=>x.date===null));
 const read=async y=>JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+y+".json",import.meta.url),"utf8"));
 const {reviewAnnualMonthlyDurgashtami}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const k=reviewAnnualMonthlyDurgashtami(await read(2031)).find(c=>c.month==="कार्तिक");
 assert.ok(k.precedenceEvidence.udayaRemainingMs>39*60000&&k.precedenceEvidence.udayaRemainingMs<41*60000);
 assert.deepEqual(k.precedenceEvidence.alternatives.map(x=>x.date),[b,b,a,a]);
 assert.equal(k.selectedDate,b);assert.equal(k.selectionBasis,"viramitrodaya-hemadri-madanaratna-para-upavasa");assert.equal(k.publishable,false);
 const j=reviewAnnualMonthlyDurgashtami(await read(2031)).find(c=>c.month==="ज्येष्ठ");
 assert.deepEqual(j.precedenceEvidence.alternatives.map(x=>x.date),["2031-05-30","2031-05-29","2031-05-29","2031-05-29"]);
 assert.equal(j.selectedDate,"2031-05-29");
 assert.equal(j.selectionBasis,"viramitrodaya-shuddha-first-upavasa");
});


test("monthly short para upavasa chooses verified Saptami-Ashtami-Navami sequence, not a fixed threshold",async()=>{
 const {selectMonthlyDurgashtamiCycle}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const a="2031-11-21",b="2031-11-22",start=a+"T04:00:00Z",rise=b+"T01:00:00Z";
 for(const minutes of [8,29,40,60,144]){
  const end=new Date(Date.parse(rise)+minutes*60000).toISOString();
  const byDate=new Map([[a,{sunrise:a+"T01:00:00Z",sunset:a+"T11:00:00Z",tithis:[{index:6,startTime:a+"T01:00:00Z",endTime:start},{index:7,startTime:start,endTime:rise}]}],
   [b,{sunrise:rise,sunset:b+"T11:00:00Z",tithis:[{index:7,startTime:rise,endTime:end},{index:8,startTime:end,endTime:"2031-11-23T01:00:00Z"}]}]]);
  const row={monthKind:"regular",windows:[{date:a,start,end:rise},{date:b,start:rise,end}]};
  const result=selectMonthlyDurgashtamiCycle(row,byDate);
  assert.equal(result.selectedDate,b);assert.equal(result.reason,"para-upavasa-saptami-vedha-verified");assert.equal(result.publishable,false);
  const bad=new Map(byDate);bad.set(a,{...byDate.get(a),tithis:[{index:5,startTime:byDate.get(a).sunrise}]});
  assert.equal(selectMonthlyDurgashtamiCycle(row,bad).selectedDate,null);
  const missing=new Map(byDate);missing.set(b,{...byDate.get(b),tithis:[byDate.get(b).tithis[0]]});
  assert.equal(selectMonthlyDurgashtamiCycle(row,missing).selectedDate,null);
 }
 const end=b+"T01:00:30Z";
 const boundary={monthKind:"regular",windows:[{date:a,start,end:rise},{date:b,start:rise,end}]};
 const byDate=new Map([[a,{sunrise:a+"T01:00:00Z",sunset:a+"T11:00:00Z",tithis:[{index:6,startTime:a+"T01:00:00Z"}]}],[b,{sunrise:rise,sunset:b+"T11:00:00Z",tithis:[{index:7,startTime:rise},{index:8,startTime:end}]}]]);
 assert.equal(selectMonthlyDurgashtamiCycle(boundary,byDate).selectedDate,null);
});


test("Ashtami vriddhi gives verified complete first day precedence over a short later sunrise",async()=>{
 const {selectMonthlyDurgashtamiCycle}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const a="2031-05-29",b="2031-05-30",rise1=a+"T01:00:00Z",rise2=b+"T01:00:00Z";
 for(const minutes of [8,40,103,142,144,180]){
  const end=new Date(Date.parse(rise2)+minutes*60000).toISOString();
  const byDate=new Map([[a,{sunrise:rise1,sunset:a+"T11:00:00Z",tithis:[{index:7,startTime:rise1,endTime:rise2}]}],[b,{sunrise:rise2,sunset:b+"T11:00:00Z",tithis:[{index:7,startTime:rise2,endTime:end},{index:8,startTime:end,endTime:"2031-05-31T01:00:00Z"}]}]]);
  const row={monthKind:"regular",windows:[{date:a,start:rise1,end:rise2},{date:b,start:rise2,end}]};
  const result=selectMonthlyDurgashtamiCycle(row,byDate);
  assert.equal(result.selectedDate,minutes<143?a:null);
  if(minutes<143)assert.equal(result.selectionBasis,"viramitrodaya-shuddha-first-upavasa");
  assert.equal(result.publishable,false);
  const incomplete=new Map(byDate);incomplete.set(b,{...byDate.get(b),tithis:[byDate.get(b).tithis[0]]});
  assert.equal(selectMonthlyDurgashtamiCycle(row,incomplete).selectedDate,null);
  const gapped=structuredClone(row);gapped.windows[0].end=a+"T23:59:00Z";
  assert.equal(selectMonthlyDurgashtamiCycle(gapped,byDate).selectedDate,null);
 }
});


test("adjacent-year monthly context resolves one physical Pausha Ashtami without duplicate ownership",async()=>{
 const {reviewAdjacentMonthlyCycles}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
 const read=async y=>JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+y+".json",import.meta.url),"utf8"));
 const a=await read(2030),b=await read(2031);
 const rawBefore=JSON.stringify([a.dailyPanchang.slice(-4),b.dailyPanchang.slice(0,4)]);
 const left=reviewAdjacentMonthlyCycles(a,{next:b}),right=reviewAdjacentMonthlyCycles(b,{previous:a});
 const x=left.boundaries.find(c=>c.side==="next"),y=right.boundaries.find(c=>c.side==="previous");
 assert.equal(x.status,"context-validated-review-only");assert.equal(y.status,x.status);
 const c=x.cycles.find(c=>c.ruleId==="monthly-durgashtami"),d=y.cycles.find(c=>c.ruleId==="monthly-durgashtami");
 assert.ok(c.cycleId);assert.equal(c.cycleId,d.cycleId);
 assert.equal(c.month,"पौष");assert.equal(c.monthKind,"regular");
 assert.equal(c.reason,"vriddhi-shuddha-first-day-short-later-upavasa");
 assert.deepEqual(c.windows.map(w=>w.date),["2030-12-30","2030-12-31","2031-01-01"]);
 assert.equal(c.selections[0].selectedDate,"2030-12-31");
 assert.equal(d.selections[0].selectedDate,null);
 assert.equal(d.selections[0].calculatedDate,"2030-12-31");
 assert.equal(d.selections[0].ownerYear,2030);
 assert.equal(d.selections[0].status,"belongs-to-adjacent-year");
 assert.ok([left,right,c,d,c.selections[0],d.selections[0]].every(v=>v.publishable===false));
 assert.equal(left.boundaries[0].reason,"adjacent-year-data-unavailable");
 assert.equal(right.boundaries[1].reason,"adjacent-year-data-unavailable");
 const incompatible={...b,location:{...b.location,elevation:b.location.elevation+1}};
 assert.equal(reviewAdjacentMonthlyCycles(a,{next:incompatible}).boundaries[1].reason,"incompatible-observer-or-calculation-provenance");
 assert.equal(reviewAdjacentMonthlyCycles(a,{next:{...b,library:"different"}}).boundaries[1].reason,"incompatible-observer-or-calculation-provenance");
 const missing={...b,dailyPanchang:b.dailyPanchang.slice(1)};
 assert.equal(reviewAdjacentMonthlyCycles(a,{next:missing}).boundaries[1].reason,"invalid-adjacent-year-edge");
 const wrongDate={...b,dailyPanchang:[{...b.dailyPanchang[0],date:"2031-01-02"},...b.dailyPanchang.slice(1)]};
 assert.equal(reviewAdjacentMonthlyCycles(a,{next:wrongDate}).boundaries[1].reason,"invalid-adjacent-year-edge");
 const gap={...a,dailyPanchang:[...a.dailyPanchang.slice(0,-1),{...a.dailyPanchang.at(-1),tithiIntervals:a.dailyPanchang.at(-1).tithiIntervals.map(t=>({...t,endTime:"2031-01-01T01:30:00.000Z"}))}]};
 assert.equal(reviewAdjacentMonthlyCycles(gap,{next:b}).boundaries[1].reason,"incomplete-or-inconsistent-year-edge-partition");
 assert.equal(JSON.stringify([a.dailyPanchang.slice(-4),b.dailyPanchang.slice(0,4)]),rawBefore);
 console.log("ADJACENT_ASHTAMI="+JSON.stringify({cycleId:c.cycleId,previous:c.selections,next:d.selections}));
});


test("annual monthly integration admits only verified year-owned boundary dates",async()=>{
 const {reviewAdjacentMonthlyCycles,integrateAdjacentMonthlyCycles,hasVerifiedAdjacentSelection}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
 const {reviewAnnualMonthlyDurgashtami}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const read=async p=>JSON.parse(await readFile(new URL("../data/"+p,import.meta.url),"utf8"));
 const [a,b,manifest,sourceMonths]=await Promise.all([
  read("ohd-annual-panchang-review-2030.json"),read("ohd-annual-panchang-review-2031.json"),
  read("reviews/observance-rule-mapping-2030.json"),
  Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")))
 ]);
 const old=buildAnnualFestivalReview({annual:a,manifest,sourceMonths,year:2030});
 const left=buildAnnualFestivalReview({annual:a,manifest,sourceMonths,year:2030,adjacentYears:{next:b}});
 const right=buildAnnualFestivalReview({annual:b,manifest,sourceMonths,year:2031,adjacentYears:{previous:a}});
 const key="2030-12-31::मासिक दुर्गाष्टमी";
 const row=left.decisions.find(x=>x.recordKey===key);
 assert.equal(old.decisions.find(x=>x.recordKey===key).selectedDate,null);
 assert.equal(row.selectedDate,"2030-12-31");
 assert.equal(row.publishable,false);
 assert.equal(hasVerifiedAdjacentSelection(row.components[0],row.selectedDate,2030),true);
 assert.equal(hasVerifiedAdjacentSelection(row.components[0],row.selectedDate,2031),false);
 assert.equal(hasVerifiedAdjacentSelection({...row.components[0],selectedCycleId:"fake"},row.selectedDate,2030),false);
 assert.equal(left.monthlyReview["2030-12"].filter(x=>x.recordKey===key).length,1);
 const other=right.decisions.find(x=>x.recordKey===key);
 assert.equal(other.selectedDate,null);
 const c=left.monthlyDurgashtamiReview.find(x=>x.adjacentYearContext);
 const d=right.monthlyDurgashtamiReview.find(x=>x.adjacentYearContext);
 assert.equal(c.cycleId,d.cycleId);assert.equal(d.selectedDate,null);
 assert.equal(d.status,"belongs-to-adjacent-year");
 assert.equal(left.monthlyDurgashtamiReview.filter(x=>x.selectedDate).length,13);
 assert.equal(right.monthlyDurgashtamiReview.filter(x=>x.selectedDate).length,12);
 assert.deepEqual(left.monthlyDurgashtamiReview.filter(x=>!x.adjacentYearContext),
  old.monthlyDurgashtamiReview.filter(x=>x.cycleId));
 const bad=reviewAdjacentMonthlyCycles(a,{next:{...b,location:{...b.location,elevation:b.location.elevation+1}}});
 const raw=reviewAnnualMonthlyDurgashtami(a);
 assert.deepEqual(integrateAdjacentMonthlyCycles(raw,bad,"monthly-durgashtami"),raw);
 console.log("ADJACENT_MONTHLY_INTEGRATION="+JSON.stringify({year:2030,selectedDate:row.selectedDate,otherYearStatus:d.status,cycleId:c.cycleId}));
});


test("Manvadi monthly-card preview uses independent dates, shared descriptions and preserves historical cards",async()=>{
 const {buildManvadiCardPreview,reconcile2030ManvadiPreview}=await import("../scripts/manvadi-card-preview.mjs");
 const master=JSON.parse(await readFile(new URL("../data/festival-content-master.json",import.meta.url)));
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>
   readFile(new URL("../data/festivals/2030-"+String(i+1).padStart(2,"0")+".json",import.meta.url)).then(JSON.parse)));
 const old=JSON.parse(await readFile(new URL("./fixtures/manvadi-2030-before-release.json",import.meta.url)));
 for(const month of sourceMonths){
   const legacy=old.filter(e=>Number(e.date.slice(5,7))===month.month);
   const splitTitles=new Set(legacy.map(e=>e.title.split(" / ").filter(t=>!t.includes("मन्वादि")).join(" / ")));
   month.events=month.events.filter(e=>!e.manvadiSlot&&!splitTitles.has(e.title)).concat(legacy);
 }
 const original=JSON.stringify(sourceMonths);
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const inventory=buildAnnualManvadiInventory(annual.dailyPanchang);
  const preview=buildManvadiCardPreview({year,inventory,catalogue:master,sourceMonths});
  assert.equal(preview.publishable,false);
  assert.equal(preview.status,"needs-review");
  assert.equal(preview.counts.cards,inventory.shukla.occurrences.length+inventory.preferredKrishnaShraddha.occurrences.length);
  assert.equal(preview.counts.held,0);
  assert.equal(new Set(preview.cards.map(c=>c.occurrenceId)).size,preview.cards.length);
  assert.ok(preview.cards.every(c=>c.publishable===false&&c.event.reviewStatus==="needs-review"&&!c.event.calculationStatus));
  assert.equal(preview.cards.filter(c=>c.ruleId==="manvadi-krishna-shraddha").length,2);
  assert.ok(!preview.cards.some(c=>["2029-04-13","2031-09-08"].includes(c.event.date)&&c.ruleId==="manvadi-krishna-shraddha"));
  assert.ok(preview.cards.filter(c=>c.ruleId==="manvadi-krishna-shraddha").every(c=>
    c.event.description.includes("विष्णुपुराण")&&c.event.description.includes("श्रीमद्भागवत")&&c.event.description.includes("अमान्त संज्ञा")));
  for(const row of inventory.shukla.occurrences){
    const card=preview.cards.find(c=>c.contentKey===row.contentKey&&c.monthKind===row.monthKind&&c.event.date===row.candidateDate);
    assert.equal(card.event.date,row.candidateDate);
    if(row.upavasaNote){
      assert.match(card.event.description,/यदि इस मन्वादि पर उपवास करना हो/);
      assert.ok(!card.event.description.includes(row.upavasaCandidateDate));
    }
  }
  if(year===2028){
    const dharma=preview.cards.filter(c=>c.contentKey==="धर्मसावर्णि मन्वादि तिथि");
    assert.deepEqual(dharma.map(c=>c.event.date),["2028-01-08","2028-12-27"]);
    assert.deepEqual(dharma.map(c=>c.occurrenceId),["धर्मसावर्णि मन्वादि तिथि::regular::1","धर्मसावर्णि मन्वादि तिथि::regular::2"]);
  }
  assert.equal(preview.counts.legacyComponents,10);
  assert.equal(preview.counts.combinedLegacyComponents,7);
  if(year===2030){
    const reconciled=reconcile2030ManvadiPreview({preview,sourceMonths});
    assert.deepEqual(reconciled.counts,{combined:7,standaloneReplaced:3,independentAdded:14});
    assert.equal(reconciled.publishable,false);
    assert.ok(reconciled.months.every(m=>m.status==="needs-review"));
    const oldEvents=sourceMonths.flatMap(m=>m.events),newEvents=reconciled.months.flatMap(m=>m.events);
    assert.equal(newEvents.length,oldEvents.length+11);
    for(const old of oldEvents.filter(e=>!e.title.includes("मन्वादि")))
      assert.deepEqual(newEvents.find(e=>e.date===old.date&&e.title===old.title),old);
    for(const item of reconciled.report.filter(x=>x.action==="split-combined")){
      const old=oldEvents.find(e=>e.date===item.sourceDate&&e.title===item.sourceTitle);
      const next=newEvents.find(e=>e.date===item.sourceDate&&e.title===item.preservedTitle);
      assert.ok(next);
      for(const key of Object.keys(old).filter(k=>!["title","description","category"].includes(k)))
        assert.deepEqual(next[key],old[key]);
      assert.ok(!next.description.includes("मन्वादि"));
    }
    assert.equal(newEvents.filter(e=>e.title.includes("मन्वादि")).length,14);
    assert.ok(newEvents.filter(e=>e.title.includes("मन्वादि")).every(e=>e.reviewStatus==="needs-review"));
    assert.equal(reconciled.report.find(x=>x.sourceTitle.startsWith("मत्स्य जयंती")).manvadiDate,"2030-04-06");
    assert.equal(reconciled.report.find(x=>x.sourceTitle.startsWith("कोकिला व्रत")).manvadiDate,"2030-07-15");
    const modified=structuredClone(sourceMonths);
    modified[3].events.find(e=>e.title.startsWith("मत्स्य जयंती")).description="बदला हुआ विवरण";
    assert.throws(()=>reconcile2030ManvadiPreview({preview,sourceMonths:modified}),/Unreviewed combined/);
  }
  assert.equal(JSON.stringify(sourceMonths),original);
  assert.ok(preview.cards.every(c=>!c.event.title.includes(" / ")));
  const reduced={...master,templates:master.templates.filter(t=>t.key!=="स्वायम्भुव मन्वादि तिथि")};
  const held=buildManvadiCardPreview({year,inventory,catalogue:reduced});
  assert.ok(held.held.some(c=>c.contentKey==="स्वायम्भुव मन्वादि तिथि"));
 }
});

test("released Manvadi dates agree with lunar-phase crossings and the local rite window in all six years",async()=>{
  const {SearchMoonPhase}=requireRadha(import.meta.url)("astronomy-engine");
  const {buildManvadiCardPreview}=await import("../scripts/manvadi-card-preview.mjs");
  const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
  const catalogue=await read("festival-content-master.json");
  const totals=[14,14,15,15,14,15];
  for(let year=2026;year<=2031;year++){
    const {dailyPanchang}=await read("ohd-annual-panchang-review-"+year+".json");
    const inventory=buildAnnualManvadiInventory(dailyPanchang);
    const rows=[...inventory.shukla.occurrences,...inventory.preferredKrishnaShraddha.occurrences];
    assert.equal(rows.length,totals[year-2026]);
    for(const row of rows){
      // Solve the two Sun–Moon elongation crossings directly. The search
      // starts before the observed cycle, independently of its selected day.
      const searchStart=new Date(Date.parse(row.firstEvidenceDate)-3*86400000);
      const start=SearchMoonPhase(row.index*12,searchStart,6).date;
      const end=SearchMoonPhase((row.index+1)%30*12,start,3).date;
      const covered=dailyPanchang.filter(day=>{
        const sunrise=Date.parse(day.sunrise),length=Date.parse(day.sunset)-sunrise;
        const from=row.index<15?0:3/5,to=row.index<15?1/2:4/5;
        return sunrise+from*length<end && sunrise+to*length>start;
      }).map(day=>day.date);
      assert.deepEqual(row.windows.map(w=>w.date),covered);
      assert.equal(row.candidateDate,covered.at(-1));
      assert.equal(row.upavasaCandidateDate,covered.length===2?covered[0]:null);
    }
    if(year===2031)continue; // This complete-year catalog is not yet released.
    const months=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/"+year+"-"+String(i+1).padStart(2,"0")+".json")));
    const actual=months.flatMap(m=>m.events).filter(e=>/मन्वादि/.test(e.title));
    const preview=buildManvadiCardPreview({year,inventory,catalogue});
    assert.equal(actual.length,rows.length);
    for(const card of preview.cards){
      const matches=actual.filter(e=>e.manvadiSlot===card.contentKey && e.manvadiMonthKind===card.monthKind && e.date===card.event.date);
      assert.equal(matches.length,1);
      const [event]=matches;
      for(const field of ["title","dateLabel","hinduTithi","description","category"])assert.equal(event[field],card.event[field]);
      assert.equal(event.reviewStatus,"approved");
      assert.equal(event.showReviewStatus,false);
    }
  }
});

test("unified 2030–2031 draft reuses verified rules and preserves the public release gate",async()=>{
 const {createRequire}=await import("node:module");
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const {buildManvadiCardPreview}=await import("../scripts/manvadi-card-preview.mjs");
 const read=async path=>JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
 const catalogue=await read("festival-content-master.json");
 const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
 const manifest=await read("reviews/observance-rule-mapping-2030.json");
 for(const year of [2030,2031]){
  const annual=await read("ohd-annual-panchang-review-"+year+".json");
  const review=buildAnnualFestivalReview({annual,manifest,sourceMonths,year,astronomy});
  const manvadiPreview=buildManvadiCardPreview({year,inventory:buildAnnualManvadiInventory(annual.dailyPanchang),catalogue,sourceMonths});
  const input={year,dailyPanchang:annual.dailyPanchang,catalogue,astronomy,review,manvadiPreview};
  const draft=buildUnifiedFestivalDraft(input);
  const records=Object.values(draft.monthly).flat();
  assert.equal(draft.counts.permanentSelected,20);
  assert.equal(draft.counts.manvadiSelected,year===2030?14:15);
  assert.ok(draft.counts.otherSelectedReview>0);
  const recurring=buildRecurringFestivalReview({annual,year});
  const independent=records.filter(r=>r.evidence[0].kind==="target-year-recurring-review");
  assert.equal(independent.length,draft.counts.recurringSelectedReview);
  for(const [title,cycles] of [["मासिक दुर्गाष्टमी",review.monthlyDurgashtamiReview],["मासिक स्कन्द षष्ठी",review.monthlySkandaReview]]){
   const expected=cycles.filter(c=>c.selectedDate?.startsWith(year+"-")&&c.status!=="belongs-to-adjacent-year");
   const actual=independent.filter(r=>r.evidence[0].contentKey===title);
   assert.deepEqual(actual.map(r=>r.event.date).sort(),expected.map(c=>c.selectedDate).sort());
   assert.ok(expected.every(c=>actual.some(r=>r.event.date===c.selectedDate&&r.event.title===(c.monthKind==="adhika"?"अधिक ":"")+title)));
  }
  const pradosha=independent.filter(r=>r.evidence[0].ruleId==="pradosh-trayodashi");
  assert.deepEqual(pradosha.map(r=>r.event.date).sort(),recurring.series.filter(s=>s.ruleId==="pradosh-trayodashi").flatMap(s=>s.occurrences).map(c=>c.selectedDate).filter(Boolean).sort());
  assert.ok(pradosha.every(r=>r.event.title===["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"][new Date(r.event.date+"T12:00:00Z").getUTCDay()]+" प्रदोष व्रत"));
  const shivaratri=independent.filter(r=>r.evidence[0].ruleId==="masik-shivaratri-nishita");
  assert.deepEqual(shivaratri.map(r=>r.event.date).sort(),recurring.series.filter(s=>s.ruleId==="masik-shivaratri-nishita").flatMap(s=>s.occurrences).map(c=>c.selectedDate).filter(Boolean).sort());
  assert.ok(!shivaratri.some(r=>recurring.series.filter(s=>s.ruleId==="mahashivaratri-nishita").flatMap(s=>s.occurrences).some(c=>c.firstEvidenceDate===r.evidence[0].cycleId)));
  const mahaCycles=recurring.series.filter(s=>s.ruleId==="mahashivaratri-nishita").flatMap(s=>s.occurrences);
  const mahaCards=records.filter(r=>r.event.title.includes("महाशिवरात्रि"));
  assert.deepEqual(mahaCards.map(r=>r.event.date).sort(),mahaCycles.map(c=>c.selectedDate).filter(Boolean).sort());
  assert.ok(mahaCards.every(r=>r.evidence[0].ruleId==="mahashivaratri-nishita"&&r.publishable===false));
  assert.ok(mahaCycles.filter(c=>!c.selectedDate).every(c=>draft.held.some(h=>h.ruleId==="mahashivaratri-nishita"&&h.cycleId===c.firstEvidenceDate)));

  if(year===2031){
    const adhikaShiva=shivaratri.filter(r=>r.event.hinduTithi?.startsWith("अधिक "));
    assert.equal(adhikaShiva.length,1);
    assert.equal(adhikaShiva[0].event.date,"2031-09-14");
    assert.equal(adhikaShiva[0].event.hinduTithi,"अधिक भाद्रपद कृष्ण चतुर्दशी");
  }
  // Every physical lunar cycle contributes its selected rite(s) or a
  // precise held record, regardless of historical composite card count.
  const byRule=id=>records.flatMap(r=>r.evidence.filter(e=>e.kind==="target-year-recurring-review"&&e.ruleId===id).map(e=>({event:r.event,...e})));
  const verifyCycle=(c,field,ruleId)=>{
    const cycleId=c.cycleId??c.firstEvidenceDate;
    const found=byRule(ruleId).filter(e=>e.cycleId===cycleId);
    const held=draft.held.filter(e=>e.kind==="target-year-recurring-review"&&e.ruleId===ruleId&&e.cycleId===cycleId);
    assert.equal(found.length+held.length,1,ruleId+" "+cycleId);
    if(c[field])assert.equal(found[0]?.event.date,c[field]);
    else assert.equal(held.length,1);
  };
  for(const c of review.purnimaReview){
    verifyCycle(c,"generalDate","purnima-general-udaya-review");
    verifyCycle(c,"fastingDate","purnima-vrat-madhyahna-review");
    if(c.generalDate&&c.generalDate===c.fastingDate){
      const e=byRule("purnima-general-udaya-review").find(e=>e.cycleId===c.cycleId);
      const f=byRule("purnima-vrat-madhyahna-review").find(e=>e.cycleId===c.cycleId);
      assert.equal(e.event.title,f.event.title);
    }
  }
  for(const c of review.darshaReview)verifyCycle(c,"selectedDate","darsha-amavasya-aparahna-review");
  const shraddha=byRule("mahalaya-tithi-aparahna-review");
  for(const [index,tithi] of [[15,"प्रतिपदा"],[16,"द्वितीया"],[17,"तृतीया"],[20,"षष्ठी"],[21,"सप्तमी"],[22,"अष्टमी"],[23,"नवमी"],[24,"दशमी"]]){
    const title=tithi+" श्राद्ध",cycle=review.shraddhaReview.tithis.find(c=>c.index===index&&c.monthKind==="regular");
    const matching=shraddha.filter(e=>e.event.title===title);
    if(cycle?.selectedDate){
      assert.equal(matching.length,1);
      assert.equal(matching[0].event.date,cycle.selectedDate);
    }else assert.ok(draft.held.some(e=>e.ruleId==="mahalaya-tithi-aparahna-review"&&e.title===title));
  }
  console.log("INDEPENDENT_LUNAR_INTEGRATION="+JSON.stringify({year,purnima:byRule("purnima-general-udaya-review").length,fasting:byRule("purnima-vrat-madhyahna-review").length,darsha:byRule("darsha-amavasya-aparahna-review").length,additionalShraddha:shraddha.length,total:draft.counts.draftEntries}));
  const solar=records.flatMap(r=>r.evidence.filter(e=>e.kind==="target-year-recurring-review"&&e.ruleId==="sankranti-punya-kala").map(e=>({event:r.event,...e})));
  assert.equal(review.sankrantiReview.length,12);
  for(const cycle of review.sankrantiReview.filter(c=>c.rashi!=="मीन")){
    const found=solar.filter(e=>e.cycleId==="solar-"+cycle.index);
    const held=draft.held.filter(e=>e.kind==="target-year-recurring-review"&&e.ruleId==="sankranti-punya-kala"&&e.cycleId==="solar-"+cycle.index);
    assert.equal(found.length+held.length,1);
    if(found.length){
      assert.equal(found[0].event.date,cycle.ingressDate);
      assert.equal(found[0].event.date,cycle.ritualCandidateDate);
      assert.equal(found[0].event.muhurtaRule,"sankranti-punya-kala");
    }
  }
  const vinayaka=byRule("vinayaka-chaturthi-madhyahna");
  const vinayakaSeries=recurring.series.find(s=>s.ruleId==="vinayaka-chaturthi-madhyahna").occurrences;
  const vinayakaHeld=draft.held.filter(e=>e.kind==="target-year-recurring-review"&&e.ruleId==="vinayaka-chaturthi-madhyahna");
  assert.deepEqual([...vinayaka,...vinayakaHeld].map(e=>e.cycleId).sort(),vinayakaSeries.map(c=>c.firstEvidenceDate).sort());
  assert.ok(vinayaka.length>=8);
  assert.ok(vinayaka.every(e=>e.event.muhurtaRule==="vinayaka-chaturthi-madhyahna"&&e.event.date===vinayakaSeries.find(c=>c.firstEvidenceDate===e.cycleId)?.selectedDate));
  assert.ok(!vinayaka.some(e=>e.event.hinduTithi==="भाद्रपद शुक्ल चतुर्थी"));
  assert.equal(vinayakaHeld.filter(e=>e.reason==="special-bhadrapada-ganesha-rule-required").length,1);
  console.log("ANNUAL_SOLAR_VINAYAKA_INTEGRATION="+JSON.stringify({year,solar:solar.length,solarHeld:11-solar.length,vinayaka:vinayaka.length,vinayakaHeld:vinayakaHeld.length,total:draft.counts.draftEntries}));
  const {selectShravanaWeekday}=await import("../scripts/annual-shared-slot-evidence.mjs");
  const ordinals=["प्रथम","द्वितीय","तृतीय","चतुर्थ","पंचम"];
  const weekdays=[];
  for(const [weekday,suffix] of [["सोमवार","श्रावण सोमवार"],["मंगलवार","मंगला गौरी व्रत"]]){
    for(let i=0;i<ordinals.length;i++){
      const title=ordinals[i]+" "+suffix;
      const expected=selectShravanaWeekday(annual.dailyPanchang,weekday,i+1);
      const matches=records.filter(r=>r.event.title===title);
      assert.equal(matches.length,expected?1:0,title);
      if(expected){
        assert.equal(matches[0].event.date,expected.date);
        assert.equal(matches[0].publishable,false);
        assert.ok(matches[0].evidence.some(e=>e.ruleId==="shravana-month-weekday"));
        weekdays.push({title,date:expected.date});
      }else assert.ok(!draft.held.some(e=>e.kind==="target-year-recurring-review"&&e.title===title));
    }
  }
  assert.ok(weekdays.length>=8&&weekdays.length<=10);
  const coverage=draft.catalogueIdentityCoverage;
  const allKeys=[...coverage.selectedKeys,...coverage.heldOnlyKeys,...coverage.outsideCurrentDraftKeys];
  assert.equal(new Set(allKeys).size,allKeys.length);
  assert.deepEqual(allKeys.sort(),catalogue.templates.map(t=>t.key).sort());
  assert.equal(coverage.completeYear,false);
  assert.equal(coverage.counts.total,allKeys.length);
  assert.ok(coverage.selectedKeys.includes("प्रथम श्रावण सोमवार"));
  assert.ok(coverage.outsideCurrentDraftKeys.length>0);
  console.log("SHRAVANA_AND_CATALOGUE_COVERAGE="+JSON.stringify({year,weekdays,coverage:coverage.counts,total:draft.counts.draftEntries}));
  assert.equal(draft.counts.draftEntries,draft.counts.permanentSelected+draft.counts.manvadiSelected+draft.counts.recurringSelectedReview+draft.counts.otherSelectedReview);
  const namedRules=new Set(["ekadashi-smarta-udaya","sankashti-moonrise"]);
  const namedEvidence=records.flatMap(record=>record.evidence.filter(e=>e.kind==="target-year-recurring-review"&&namedRules.has(e.ruleId)).map(e=>({...e,event:record.event})));
  const namedHeld=draft.held.filter(e=>e.kind==="target-year-recurring-review"&&namedRules.has(e.ruleId));
  const expectedNamed=recurring.series.filter(s=>namedRules.has(s.ruleId)).flatMap(s=>s.occurrences.map(c=>String(s.targetTithiIndex)+":"+c.firstEvidenceDate));
  assert.deepEqual([...namedEvidence,...namedHeld].map(e=>e.cycleId).sort(),expectedNamed.sort());
  assert.equal(new Set(namedEvidence.map(e=>e.cycleId)).size,namedEvidence.length);
  assert.ok(namedEvidence.some(e=>e.contentKey==="जया एकादशी"));
  assert.ok(namedEvidence.some(e=>e.contentKey==="एकदन्त संकष्टी चतुर्थी"));
  assert.ok(namedEvidence.every(e=>e.event.date===records.find(r=>r.evidence.some(p=>p.cycleId===e.cycleId&&p.ruleId===e.ruleId))?.event.date));
  assert.equal(records.filter(r=>r.event.title==="विकट संकष्टी चतुर्थी").length,1);
  assert.ok(!records.some(r=>r.evidence[0].kind==="legacy-selected-review"&&namedRules.has(r.evidence[0].ruleId)));
  if(year===2031){
   for(const key of ["पद्मिनी एकादशी","परमा एकादशी","विभुवन संकष्टी चतुर्थी"]){
    assert.ok([...namedEvidence,...namedHeld].some(e=>e.contentKey===key),"Adhika occurrence not identified: "+key);
   }
  }


  assert.equal(records.length,draft.counts.draftEntries);
  assert.equal(new Set(records.map(r=>r.event.date+"::"+r.event.title)).size,records.length);
  assert.ok(records.every(r=>r.publishable===false&&r.event.reviewStatus==="needs-review"&&r.event.date.startsWith(year+"-")));
  assert.equal(draft.publishable,false);
  assert.equal(draft.completeYear,false);
  for(const card of manvadiPreview.cards)assert.ok(records.some(r=>r.event.date===card.event.date&&r.event.title===card.event.title&&r.event.description===card.event.description));
  if(year===2030){
   const key="मासिक स्कन्द षष्ठी";
   assert.ok(records.some(r=>r.evidence[0].contentKey===key));
   const blockedCatalogue={...catalogue,templates:catalogue.templates.map(t=>t.key===key?{...t,tradition:"ISKCON"}:t)};
   const scoped=buildUnifiedFestivalDraft({...input,catalogue:blockedCatalogue});
   assert.ok(scoped.held.some(r=>r.contentKey===key&&r.reason==="outside-public-catalogue-scope"));
   assert.ok(!Object.values(scoped.monthly).flat().some(r=>r.evidence.some(e=>e.contentKey===key)));
  }
  const noVenue=buildUnifiedFestivalDraft({...input,astronomy:undefined,review:{...review,decisions:[...review.decisions,
    {sourceTitle:"राधाकुण्ड स्नान",selectedDate:year+"-10-01",recordKey:"synthetic-legacy",sourceContent:{title:"राधाकुण्ड स्नान",description:"Test only"}}]}});
  assert.ok(noVenue.held.some(r=>r.contentKey==="राधाकुण्ड स्नान"&&r.reason==="calculation-unresolved"));
  assert.ok(!Object.values(noVenue.monthly).flat().some(r=>r.event.title==="राधाकुण्ड स्नान"));
  console.log("UNIFIED_FESTIVAL_DRAFT="+JSON.stringify({year,...draft.counts}));
 }
});

test("Maha Shivaratri annual routing preserves the complete source decision in 2026–2031",async()=>{
 const {reviewShivaratriSourcePrecedence}=await import("../shivaratri-nishita-review.mjs");
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const dates=[];
 for(const year of [2026,2027,2028,2029,2030,2031]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const report=buildRecurringFestivalReview({annual,year});
  const maha=report.series.find(s=>s.ruleId==="mahashivaratri-nishita");
  assert.equal(maha.occurrences.length,1);
  const [cycle]=maha.occurrences;
  const normalized=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
  const source=reviewShivaratriSourcePrecedence(normalized.filter(d=>d.date>=cycle.firstEvidenceDate&&d.date<=cycle.lastEvidenceDate));
  assert.equal(cycle.selectedDate,source.sourceCandidateDate);
  assert.equal(cycle.publishable,false);
  assert.ok(!report.series.find(s=>s.ruleId==="masik-shivaratri-nishita").occurrences.some(c=>c.firstEvidenceDate===cycle.firstEvidenceDate));
  dates.push({year,date:cycle.selectedDate,reason:cycle.selectionBasis,warnings:cycle.warnings});
 }
 assert.ok(dates.filter(d=>d.date).length>=4,"Expected real complete Maha source decisions");
 console.log("MAHA_SHIVARATRI_SOURCE_DECISIONS="+JSON.stringify(dates));
});

test("Dharmasindhu Pradosha precedence and monthly Nishitha resolve real 2031 cycles without date overrides",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
 const result=buildRecurringFestivalReview({annual,year:2031});
 const pradosha=result.series.filter(s=>s.ruleId==="pradosh-trayodashi").flatMap(s=>s.occurrences);
 const jan=pradosha.find(c=>c.firstEvidenceDate==="2031-01-05");
 const sep=pradosha.find(c=>c.firstEvidenceDate==="2031-09-13");
 const dec=pradosha.find(c=>c.firstEvidenceDate==="2031-12-25");
 assert.equal(jan.selectedDate,"2031-01-05");
 assert.equal(jan.selectionBasis,"dharmasindhu-earlier-full-pradosha-sufficient");
 assert.equal(sep.selectedDate,"2031-09-14");
 assert.equal(sep.selectionBasis,"dharmasindhu-later-full-pradosha");
 assert.equal(dec.selectedDate,"2031-12-25");
 assert.equal(dec.sourcePrecedence.reason,"pradosha-earlier-sufficient-calibrated-local-night-ghati");
 const shiva=result.series.find(s=>s.ruleId==="masik-shivaratri-nishita").occurrences.find(c=>c.firstEvidenceDate==="2031-06-17");
 assert.equal(shiva.selectedDate,"2031-06-18");
 assert.equal(shiva.selectionBasis,"dharmasindhu-monthly-both-full-nishita-later");
 assert.ok([jan,sep,dec,shiva].every(c=>c.publishable===false));
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 // Owner-supplied Pithoragarh Drik annual list, 7 Dec 2026, Issue #546
 // https://github.com/OurHinduDharm/Panchang/issues/546#issuecomment-7474757424
 // Audit evidence only; never feed these dates into the independent resolver.
 const referenceDates=["01-05","01-21","02-04","02-19","03-06","03-20","04-05","04-19","05-04","05-18","06-03","06-17","07-02","07-16","07-31","08-15","08-30","09-14","09-28","10-13","10-27","11-12","11-26","12-12","12-25"].map(s=>"2031-"+s);
 const fullDates=referenceDates.filter(d=>!["2031-01-21","2031-12-25"].includes(d));
 assert.equal(referenceDates.length,25);
 assert.equal(pradosha.length,25,"independent physical cycle count");
 const selected=new Set(pradosha.map(c=>c.selectedDate));
 assert.deepEqual([...selected].sort(),referenceDates,"all 25 owner local Drik dates");
 const coverage=(date,index)=>{
  const d=days.find(row=>row.date===date);
  const sunset=Date.parse(d.sunset),finish=Math.floor(sunset+(Date.parse(d.nextSunrise)-sunset)/5);
  assert.ok(Number.isFinite(finish)&&finish>sunset,date);
  return {window:finish-sunset,overlap:d.tithis.filter(t=>t.index===index).reduce((sum,t)=>sum+Math.max(0,Math.min(finish,Date.parse(t.endTime))-Math.max(sunset,Date.parse(t.startTime))),0)};
 };
 for(const date of fullDates){
  const {window,overlap}=coverage(date,12),krishna=coverage(date,27);
  assert.equal(Math.max(overlap,krishna.overlap),window,date+" full overlap");
 }
 const janEarlier=coverage("2031-01-20",27),janLater=coverage("2031-01-21",27);
 const janEdge=pradosha.find(c=>c.firstEvidenceDate==="2031-01-20");
 assert.equal(janEdge.selectedDate,"2031-01-21");
 assert.equal(janEdge.sourcePrecedence.reason,"pradosha-later-earlier-insufficient-calibrated-local-night-ghati");
 assert.ok(janEdge.sourcePrecedence.evidence[0].coverageMs<janEdge.sourcePrecedence.evidence[0].windowMs/6);
 assert.ok(janEarlier.overlap>0&&janEarlier.overlap<120000,"short earlier overlap (observed, not a ritual cutoff)");
 assert.equal(janLater.overlap,0);
 const decEarlier=coverage("2031-12-25",12),decLater=coverage("2031-12-26",12);
 assert.ok(decEarlier.overlap>decLater.overlap&&decEarlier.overlap<decEarlier.window&&decLater.overlap>0);
 console.log("PRADOSHA_LOCAL_REFERENCE_2031="+JSON.stringify({referenceCount:referenceDates.length,fullOverlapDates:fullDates.length,nonmatchingReferenceDates:referenceDates.filter(date=>!selected.has(date)),janEarlierMs:janEarlier.overlap,janLaterMs:janLater.overlap,decEarlierMs:decEarlier.overlap,decLaterMs:decLater.overlap}));
 const pair=days.filter(d=>["2031-01-05","2031-01-06"].includes(d.date));
 assert.equal(resolvePradoshaTwoDayPrecedence(pair,12).selectedDate,"2031-01-05");
 const broken=structuredClone(pair);broken[0].tithis=[];
 assert.equal(resolvePradoshaTwoDayPrecedence(broken,12).selectedDate,null);
 console.log("RECURRING_SOURCE_PRECEDENCE_2031="+JSON.stringify({counts:result.counts,decisions:[jan,sep,dec,shiva].map(c=>({date:c.selectedDate,basis:c.selectionBasis??null,warnings:c.warnings})),
 unresolved:result.series.flatMap(s=>s.occurrences.filter(c=>!c.selectedDate).map(c=>({ruleId:s.ruleId,firstEvidenceDate:c.firstEvidenceDate,warnings:c.warnings})))}));
});

test("Smarta Ekadashi kshaya without Dwadashi vriddhi uses the actual tithi day, not a hardcoded date",async()=>{
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
 const normalized=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const result=buildRecurringFestivalReview({annual,year:2031});
 for(const date of ["2031-06-01","2031-08-28"]){
  const i=normalized.findIndex(d=>d.date===date);
  const cycle=normalized.slice(i,i+3);
  const decision=resolveSmartaEkadashiKshaya(cycle,10);
  assert.equal(decision.selectedDate,date);
  assert.equal(decision.reason,"dharmasindhu-smarta-ekadashi-kshaya-no-dwadashi-vriddhi");
  assert.deepEqual(decision.evidence.sunriseSequence,[9,11,12]);
  const row=result.series.find(s=>s.ruleId==="ekadashi-smarta-udaya"&&s.targetTithiIndex===10).occurrences.find(o=>o.firstEvidenceDate===date);
  assert.equal(row.selectedDate,date);
  assert.equal(row.selectionBasis,decision.reason);
  assert.equal(row.publishable,false);
  const increased=structuredClone(cycle);
  increased[2].tithis[0].index=11;
  assert.equal(resolveSmartaEkadashiKshaya(increased,10).selectedDate,null);
  const broken=structuredClone(cycle);
  broken[0].tithis[1].startTime=new Date(Date.parse(broken[0].tithis[1].startTime)+120000).toISOString();
  assert.equal(resolveSmartaEkadashiKshaya(broken,10).selectedDate,null);
  assert.equal(resolveSmartaEkadashiKshaya(cycle.slice(0,2),10).selectedDate,null);
 }
 console.log("EKADASHI_KSHAYA_2031="+JSON.stringify({counts:result.counts,dates:result.series.filter(s=>s.ruleId==="ekadashi-smarta-udaya").flatMap(s=>s.occurrences.filter(c=>c.selectionBasis==="dharmasindhu-smarta-ekadashi-kshaya-no-dwadashi-vriddhi").map(c=>c.selectedDate))}));
});

test("Adhika monthly Shivaratri is independently enumerated in real 2026 and 2031 cycles",async()=>{
 const dates=[];
 for(const [year,date] of [[2026,"2026-06-13"],[2031,"2031-09-14"]]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const report=buildRecurringFestivalReview({annual,year});
  const monthly=report.series.find(s=>s.ruleId==="masik-shivaratri-nishita").occurrences;
  const adhika=monthly.filter(c=>c.calendarMonthEvidence?.startsWith("अधिक "));
  assert.equal(adhika.length,1);
  assert.equal(adhika[0].selectedDate,date);
  assert.equal(adhika[0].publishable,false);
  const maha=report.series.find(s=>s.ruleId==="mahashivaratri-nishita").occurrences;
  assert.equal(maha.length,1);
  assert.ok(!maha.some(c=>c.firstEvidenceDate===adhika[0].firstEvidenceDate));
  dates.push({year,date:adhika[0].selectedDate,month:adhika[0].calendarMonthEvidence,counts:report.counts});
 }
 console.log("ADHIKA_SHIVARATRI="+JSON.stringify(dates));
});

test("Recurring annual seam only accepts compatible complete evidence and owns each selected civil day once",async()=>{
 const read=async y=>JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+y+".json",import.meta.url)));
 const a=await read(2030),b=await read(2031);
 const left=buildRecurringFestivalReview({annual:a,year:2030,adjacentYears:{next:b}});
 const right=buildRecurringFestivalReview({annual:b,year:2031,adjacentYears:{previous:a}});
 assert.equal(left.adjacentYearContext.find(x=>x.side==="next").status,"context-validated-review-only");
 assert.equal(right.adjacentYearContext.find(x=>x.side==="previous").status,"context-validated-review-only");
 for(const report of [left,right]){
   const rows=report.series.flatMap(s=>s.occurrences);
   assert.ok(rows.every(c=>!c.selectedDate||c.selectedDate.startsWith(report.year+"-")));
   assert.equal(rows.length,report.counts.cycles);
   assert.equal(rows.filter(c=>!c.selectedDate).length,report.counts.unresolved);
   for(const c of report.adjacentYearOccurrences){
     assert.notEqual(c.ownerYear,report.year);
     assert.equal(c.status,"belongs-to-adjacent-year");
     assert.equal(c.publishable,false);
   }
 }
 const incompatible={...b,location:{...b.location,elevation:b.location.elevation+1}};
 const bad=buildRecurringFestivalReview({annual:a,year:2030,adjacentYears:{next:incompatible}});
 assert.equal(bad.adjacentYearContext.find(x=>x.side==="next").reason,"incompatible-observer-or-calculation-provenance");
 const base=buildRecurringFestivalReview({annual:a,year:2030});
 assert.deepEqual(bad.series,base.series);
 const damaged=structuredClone(b);damaged.dailyPanchang[0].tithiIntervals=[];
 const gap=buildRecurringFestivalReview({annual:a,year:2030,adjacentYears:{next:damaged}});
 assert.equal(gap.adjacentYearContext.find(x=>x.side==="next").reason,"invalid-adjacent-year-edge");
 assert.deepEqual(gap.series,base.series);
});

test("Explicit recurring source policies resolve the two real 2031 disagreements without suppressing alternatives",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
 const review=decisionPolicy=>buildRecurringFestivalReview({annual,year:2031,decisionPolicy});
 const find=(report,ruleId,date)=>report.series.filter(s=>s.ruleId===ruleId).flatMap(s=>s.occurrences).find(o=>o.firstEvidenceDate===date);
 const base=review({});
 const earlier=review({trisprishaTradition:"smarta-householder",monthlyVinayakaSource:"dharmasindhu"});
 const later=review({trisprishaTradition:"smarta-mumukshu",monthlyVinayakaSource:"purusharthachintamani"});
 const eka=r=>find(r,"ekadashi-smarta-udaya","2031-02-17");
 const vina=r=>find(r,"vinayaka-chaturthi-madhyahna","2031-06-23");
 assert.equal(eka(base).selectedDate,null);
 assert.equal(vina(base).selectedDate,null);
 for(const [report,tradition] of [[earlier,"smarta-householder"],[later,"smarta-mumukshu"]]){
   const row=eka(report);
   const expected=eka(base).trisprishaAlternatives[0].alternatives.find(a=>a.tradition===tradition);
   assert.ok(expected.selectedDate);
   assert.equal(row.selectedDate,expected.selectedDate);
   assert.equal(row.paranaRequiresReview,true);
   assert.equal(row.appliedPolicy.value,tradition);
   assert.deepEqual(row.trisprishaAlternatives,eka(base).trisprishaAlternatives);
   assert.equal(row.publishable,false);
 }
 assert.notEqual(eka(earlier).selectedDate,eka(later).selectedDate);
 assert.equal(vina(earlier).selectedDate,vina(base).vinayakaSourceReview.sourceCandidateDate);
 assert.equal(vina(later).selectedDate,vina(base).vinayakaSourceReview.purusharthaCandidateDate);
 assert.ok(vina(earlier).selectedDate&&vina(later).selectedDate);
 assert.notEqual(vina(earlier).selectedDate,vina(later).selectedDate);
 for(const report of [earlier,later]){
  assert.equal(vina(report).appliedPolicy.month,"आषाढ़");
  assert.equal(vina(report).publishable,false);
  assert.equal(vina(report).vinayakaSourceReview.textualDisagreement,true);
  assert.equal(report.counts.unresolved,base.counts.unresolved-2);
 }
 assert.throws(()=>review({trisprishaTradition:"vaishnava"}),/Explicit Smarta/);
 assert.throws(()=>review({monthlyVinayakaSource:"guess"}),/Unknown monthly/);
 const changed=structuredClone(annual);
 for(const d of changed.dailyPanchang.filter(d=>["2031-06-23","2031-06-24"].includes(d.date))){
  d.masa="भाद्रपद"; if(d.sunriseTithi)d.sunriseTithi.masa="भाद्रपद";
 }
 const special=buildRecurringFestivalReview({annual:changed,year:2031,decisionPolicy:{monthlyVinayakaSource:"dharmasindhu"}});
 assert.equal(vina(special).selectedDate,null);
 console.log("EXPLICIT_RECURRING_POLICIES_2031="+JSON.stringify({default:base.counts,earlier:earlier.counts,later:later.counts,ekadashi:[eka(earlier).selectedDate,eka(later).selectedDate],vinayaka:[vina(earlier).selectedDate,vina(later).selectedDate]}));
});


test("full sunrise-to-sunrise tithi outranks a short second sunrise tail for ordinary Purnima and Skanda",async()=>{
 const {selectPurnimaCycle}=await import("../scripts/annual-purnima-evidence.mjs");
 const {selectMonthlySkandaCycle}=await import("../scripts/annual-monthly-skanda-evidence.mjs");
 const dates=["2032-03-25","2032-03-26","2032-03-27"];
 const byDate=new Map(dates.map(date=>[date,{sunrise:date+"T01:00:00Z",sunset:date+"T13:00:00Z"}]));
 const cycle={monthKind:"regular",windows:[{date:dates[0],start:dates[0]+"T23:00:00Z",end:dates[1]+"T01:00:00Z"},
  {date:dates[1],start:dates[1]+"T01:00:00Z",end:dates[2]+"T01:00:00Z"},
  {date:dates[2],start:dates[2]+"T01:00:00Z",end:dates[2]+"T01:12:00Z"}]};
 const p=selectPurnimaCycle(cycle,byDate);
 assert.equal(p.generalDate,dates[1]);assert.equal(p.fastingDate,dates[1]);
 assert.equal(p.generalReason,"unique-complete-sunrise-day");
 assert.equal(selectMonthlySkandaCycle(cycle,byDate).selectedDate,dates[1]);
 const gap=structuredClone(cycle);gap.windows[1].end=dates[2]+"T00:59:00Z";
 assert.equal(selectPurnimaCycle(gap,byDate).generalDate,null);
 assert.equal(selectMonthlySkandaCycle(gap,byDate).selectedDate,null);
 const edge=structuredClone(cycle);edge.windows[2].end=dates[2]+"T01:00:30Z";
 assert.equal(selectPurnimaCycle(edge,byDate).generalDate,null);
 assert.equal(selectMonthlySkandaCycle(edge,byDate).selectedDate,null);
});


test("shared tithi partition validation fails closed on absent or malformed daily input",async()=>{
 const {completeDay,normalizeAnnualIndexedIntervals}=await import("../festival-tithi-partitions.mjs");
 const day={date:"2031-01-01",sunrise:"2031-01-01T01:00:00Z",sunset:"2031-01-01T12:00:00Z",tithis:[{index:12,startTime:"2031-01-01T01:00:00Z",endTime:"2031-01-02T01:00:00Z"}]};
 const next={date:"2031-01-02",sunrise:"2031-01-02T01:00:00Z"};
 assert.equal(completeDay(day,next),true);
 for(const input of [null,undefined,{},[],[null],[false],[{}]]){
  assert.equal(completeDay({...day,tithis:input},next),false);
 }
 assert.equal(completeDay(null,next),false);
 assert.equal(completeDay(day,null),false);
 assert.deepEqual(normalizeAnnualIndexedIntervals({},30),[]);
 assert.deepEqual(normalizeAnnualIndexedIntervals(null,30),[]);
 assert.equal(completeDay({...day,tithis:normalizeAnnualIndexedIntervals([null],30)},next),false);
});


test("Dharmasindhu selects later Pradosha when both evenings entirely miss a bounded Trayodashi",()=>{
 const row=(index,startTime,endTime)=>({index,startTime,endTime});
 const days=[
  {date:"2031-02-01",sunrise:"2031-02-01T06:00:00Z",sunset:"2031-02-01T18:00:00Z",nextSunrise:"2031-02-02T06:00:00Z",tithis:[row(11,"2031-02-01T06:00:00Z","2031-02-01T21:00:00Z"),row(12,"2031-02-01T21:00:00Z","2031-02-02T06:00:00Z")]},
  {date:"2031-02-02",sunrise:"2031-02-02T06:00:00Z",sunset:"2031-02-02T18:00:00Z",nextSunrise:"2031-02-03T06:00:00Z",tithis:[row(12,"2031-02-02T06:00:00Z","2031-02-02T17:00:00Z"),row(13,"2031-02-02T17:00:00Z","2031-02-03T06:00:00Z")]}
 ];
 for(const index of [12,27]){
  const sample=structuredClone(days);
  if(index===27)for(const day of sample)for(const t of day.tithis)t.index+=15;
  const result=resolvePradoshaTwoDayPrecedence(sample,index);
  assert.equal(result.selectedDate,"2031-02-02");
  assert.equal(result.reason,"dharmasindhu-neither-pradosha-later");
  assert.deepEqual(result.evidence.map(e=>e.coverageMs),[0,0]);
  const incomplete=structuredClone(sample);incomplete[0].tithis=[];
  assert.equal(resolvePradoshaTwoDayPrecedence(incomplete,index).selectedDate,null);
  const inconsistent=structuredClone(sample);inconsistent[0].nextSunrise="2031-02-02T12:00:00Z";
  const mismatch=resolvePradoshaTwoDayPrecedence(inconsistent,index);
  assert.equal(mismatch.selectedDate,null);
  assert.equal(mismatch.reason,"inconsistent-pradosha-sunrise-boundary");
  const absent=structuredClone(sample);absent[0].tithis=[row(index-1,absent[0].sunrise,absent[1].sunrise)];
  const single=resolvePradoshaTwoDayPrecedence(absent,index);
  assert.equal(single.selectedDate,null);
  assert.equal(single.reason,"two-trayodashi-days-required");
  const partial=structuredClone(sample);partial[0].tithis[0].endTime=partial[0].tithis[1].startTime="2031-02-01T20:02:00Z";
  assert.equal(resolvePradoshaTwoDayPrecedence(partial,index).selectedDate,"2031-02-02");
  const ample=structuredClone(sample);ample[0].tithis[0].endTime=ample[0].tithis[1].startTime="2031-02-01T19:30:00Z";
  assert.equal(resolvePradoshaTwoDayPrecedence(ample,index).selectedDate,"2031-02-01");
  const edge=structuredClone(sample);edge[0].tithis[0].endTime=edge[0].tithis[1].startTime="2031-02-01T20:00:00Z";
  assert.equal(resolvePradoshaTwoDayPrecedence(edge,index).selectedDate,"2031-02-01");
  for(const [time,date] of [["19:59:00","2031-02-01"],["20:00:01","2031-02-01"],["20:00:30","2031-02-01"],["20:00:31","2031-02-02"],["20:01:00","2031-02-02"]]){
   edge[0].tithis[0].endTime=edge[0].tithis[1].startTime="2031-02-01T"+time+"Z";
   const decision=resolvePradoshaTwoDayPrecedence(edge,index);
   assert.equal(decision.selectedDate,date,time);
   assert.equal(decision.precision.nearSufficiencyBoundary,true,time);
  }
  edge[0].tithis[0].endTime=edge[0].tithis[1].startTime="2031-02-01T19:58:59Z";
  assert.equal(resolvePradoshaTwoDayPrecedence(edge,index).selectedDate,"2031-02-01");
  edge[0].tithis[0].endTime=edge[0].tithis[1].startTime="2031-02-01T20:01:01Z";
  assert.equal(resolvePradoshaTwoDayPrecedence(edge,index).selectedDate,"2031-02-02");
 }
 assert.equal(resolvePradoshaTwoDayPrecedence([null,days[1]],12).selectedDate,null);
});

// Independent Swiss Ephemeris Moshier roots and upper-limb rise/set,
// rounded to seconds, coordinates at zero elevation. Dates are test-only.
// Mumbai: https://www.drikpanchang.com/vrats/pradoshdates.html?geoname-id=1275339
// Delhi 2026: https://www.drikpanchang.com/vrats/pradoshdates.html?lang=en&year=2026
// Delhi 2031: https://www.drikpanchang.com/panchang/month-panchang.html?date=20%2F01%2F2031&lang=en
// Sojat: https://www.drikpanchang.com/tamil/tamil-day-panchangam.html?date=20%2F01%2F2031 (indexed Sojat variant)
// Baran: https://www.drikpanchang.com/kannada/kannada-day-panchangam.html?date=21%2F01%2F2031 (indexed Baran variant)
// Kota Jan 21 annual Drik date confirmed by owner: PR #835 comment 7491551869. First evening exact seconds remain unavailable.
test("Calibrated Pradosha sufficiency matches independent cross-city boundary cases",()=>{
 const cases=[
 ["Mumbai Feb 2026 independent rerun, near tie",12,"2026-02-28","2026-03-01","2026-03-02","01:28:41.488","13:13:35.209","01:27:58.373","13:13:55.528","01:27:14.637","15:13:44.183","13:39:44.443",0],
 [
  "Mumbai Feb 2026",
  12,
  "2026-02-28",
  "2026-03-01",
  "2026-03-02",
  "01:28:28",
  "13:13:48",
  "01:27:45",
  "13:14:09",
  "01:27:01",
  "15:13:44",
  "13:39:44",
  0
 ],
 [
  "Delhi Feb 2026",
  12,
  "2026-02-28",
  "2026-03-01",
  "2026-03-02",
  "01:17:19",
  "12:50:27",
  "01:16:17",
  "12:51:06",
  "01:15:15",
  "15:13:44",
  "13:39:44",
  1
 ],
 [
  "Delhi Jan 2031",
  27,
  "2031-01-20",
  "2031-01-21",
  "2031-01-22",
  "01:43:54",
  "12:20:23",
  "01:43:39",
  "12:21:14",
  "01:43:23",
  "14:46:02",
  "11:25:57",
  1
 ],
 [
  "Sojat Jan 2031",
  27,
  "2031-01-20",
  "2031-01-21",
  "2031-01-22",
  "01:53:04",
  "12:39:31",
  "01:52:53",
  "12:40:17",
  "01:52:40",
  "14:46:02",
  "11:25:57",
  0
 ],
 [
  "Baran Jan 2031",
  27,
  "2031-01-20",
  "2031-01-21",
  "2031-01-22",
  "01:40:12",
  "12:29:35",
  "01:40:01",
  "12:30:20",
  "01:39:50",
  "14:46:02",
  "11:25:57",
  1
 ],
 ["Kota Jan 2031 (local-ghati discriminator)",27,"2031-01-20","2031-01-21","2031-01-22","01:43:13","12:31:49","01:43:03","12:32:34","01:42:51","14:46:02","11:25:57",1],
 // Owner-confirmed annual Drik pages, see #546 comment 7491233338.
 // Independent Moshier transitions and upper-limb rise/set, IST (zero elevation).
 ["Mumbai Jan 2031 (owner Drik)",27,"2031-01-20","2031-01-21","2031-01-22","07:14:45","18:24:07","07:14:43","18:24:45","07:14:39","20:16:02","16:55:58",0,"+05:30"],
 ["Kolkata Oct 2028 (owner Drik)",27,"2028-10-15","2028-10-16","2028-10-17","05:33:10","17:11:03","05:33:34","17:10:13","05:33:59","19:17:02","15:45:55",1,"+05:30"],
 ["Pithoragarh May 2027 (owner Drik)",27,"2027-05-03","2027-05-04","2027-05-05","05:25:46","18:46:45","05:24:56","18:47:24","05:24:06","20:04:38","19:31:24",0,"+05:30"]
];
 for(const [name,index,a,b,c,r1,s1,r2,s2,r3,start,end,selected,offset="Z"] of cases){
  const t=(date,clock)=>date+"T"+clock+offset;
  const row=(index,startTime,endTime)=>({index,startTime,endTime});
  const days=[
   {date:a,sunrise:t(a,r1),sunset:t(a,s1),nextSunrise:t(b,r2),tithis:[row(index-1,t(a,r1),t(a,start)),row(index,t(a,start),t(b,r2))]},
   {date:b,sunrise:t(b,r2),sunset:t(b,s2),nextSunrise:t(c,r3),tithis:[row(index,t(b,r2),t(b,end)),row(index+1,t(b,end),t(c,r3))]}
  ];
  const decision=resolvePradoshaTwoDayPrecedence(days,index);
  assert.equal(decision.selectedDate,days[selected].date,name);
  if(name.includes("near tie"))assert.equal(decision.precision.nearPartialTie,true);
 }
});

test("Pradosha worship fallback requires the same independently selected local date",async()=>{
 const {getFestivalMuhurta}=await import("../festival-muhurta.js");
 // Owner-confirmed Kota and Delhi Jan 21, Mumbai Jan 20 2031.
 // UTC values from the existing independent local reference fixtures.
 const fixtures=[
  ["Kota","01:43:13","12:31:49","01:43:03","12:32:34","01:42:51",true],
  ["Delhi","01:43:54","12:20:23","01:43:39","12:21:14","01:43:23",true],
  ["Mumbai","01:44:45","12:54:07","01:44:43","12:54:45","01:44:39",false]
 ];
 const t=(date,clock)=>date+"T"+clock+"Z";
 const row=(index,startTime,endTime)=>({index,startTime,endTime});
 for(const [city,r1,s1,r2,s2,r3,expected] of fixtures){
  const a="2031-01-20",b="2031-01-21",c="2031-01-22";
  const start=t(a,"14:46:02"),end=t(b,"11:25:57");
  const previous={sunrise:t(a,r1),sunset:t(a,s1),tithis:[row(26,t(a,r1),start),row(27,start,t(b,r2))]};
  const current={sunrise:t(b,r2),sunset:t(b,s2),tithis:[row(27,t(b,r2),end),row(28,end,t(c,r3))]};
  const next={sunrise:t(c,r3)};
  const event={date:b,title:"भौम कृष्ण प्रदोष व्रत",hinduTithi:"कृष्ण त्रयोदशी",muhurtaRule:"pradosh-kala"};
  const ctx={sunset:current.sunset,nextSunrise:next.sunrise,tithis:current.tithis,timeZone:"Asia/Kolkata",pradoshaDays:[previous,current,next]};
  const result=getFestivalMuhurta(event,ctx);
  assert.equal(result.status,expected?"calculated":"unavailable",city);
  if(expected){
   assert.equal(result.calculationStatus,"verified-no-trayodashi-overlap");
   assert.equal(+result.windows[0].start,Date.parse(current.sunset));
   assert.equal(+result.windows[0].end,Math.floor(Date.parse(current.sunset)+(Date.parse(next.sunrise)-Date.parse(current.sunset))/5));
   assert.match(result.note,/व्याप्ति नहीं/);
  }
  assert.equal(getFestivalMuhurta(event,{...ctx,pradoshaDays:undefined}).status,"unavailable");
  assert.equal(getFestivalMuhurta({...event,date:a},ctx).status,"unavailable");
  assert.equal(getFestivalMuhurta({...event,hinduTithi:"शुक्ल त्रयोदशी"},ctx).status,"unavailable");
  assert.equal(getFestivalMuhurta(event,{...ctx,pradoshaDays:[{...previous,tithis:[]},current,next]}).status,"unavailable");
 }
});

// Independent cross-check of calibrated comparator. Preserve the exact overlap ordering; compare
// sufficiency at the whole-minute resolution of the external references.
// Never use a reference date to decide the calculated result.
function minuteResolutionPradoshaCandidate(decision){
 const [first,later]=decision?.evidence??[];
 if(!first||!later||!decision.selectedDate||
    !/calibrated-local-night-ghati$/.test(decision.reason))return decision?.selectedDate??null;
 return Math.round(first.coverageMs/60000)>=Math.round(first.localNightGhatiMs/60000)?first.date:later.date;
}

test("Compare production Pradosha boundary inputs with geocentric root and independent reference",async()=>{
 const {getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
 const {createRequire}=await import("node:module");
 const require=createRequire(import.meta.url);
 const libRequire=createRequire(require.resolve("@ishubhamx/panchangam-js"));
 const {SearchMoonPhase}=libRequire("astronomy-engine");
 const {normalizeAnnualIndexedIntervals}=await import("../festival-tithi-partitions.mjs");
 const start=SearchMoonPhase(324,new Date("2031-01-20T00:00:00Z"),2)?.date;
 const end=SearchMoonPhase(336,new Date("2031-01-21T00:00:00Z"),2)?.date;
 assert.ok(start instanceof Date&&end instanceof Date&&start<end);
 const report=[];
 // Reference dates are comparison only. Probe both zero elevation and
 // independently estimated town elevation, not an asserted Drik setting.
 for(const [name,lat,lon,height,reference] of [
  ["Bundi",25.4416,75.6376,270,"2031-01-21"],
  ["Jahazpur",25.61994,75.27609,330,"2031-01-20"],
  ["Kota",25.1825,75.8648,271,"2031-01-21"]
 ]){
  for(const elevation of [0,height]){
   const observer=new Observer(lat,lon,elevation);
   const raw=["2031-01-20","2031-01-21","2031-01-22"].map(date=>getPanchangam(new Date(date+"T06:30:00Z"),observer,{timezoneOffset:330,calendarType:"purnimanta"}));
   const days=raw.slice(0,2).map((p,i)=>{
    const date="2031-01-"+(20+i);
    return {date,sunrise:new Date(p.sunrise).toISOString(),sunset:new Date(p.sunset).toISOString(),
     nextSunrise:new Date(raw[i+1].sunrise).toISOString(),tithis:normalizeAnnualIndexedIntervals(p.tithis.map(t=>({index:t.index,startTime:new Date(t.startTime).toISOString(),endTime:new Date(t.endTime).toISOString()})),30)};
   });
   const exact=days.map((day,i)=>({...day,tithis:i===0?[
    {index:26,startTime:day.sunrise,endTime:start.toISOString()},
    {index:27,startTime:start.toISOString(),endTime:day.nextSunrise}
   ]:[
    {index:27,startTime:day.sunrise,endTime:end.toISOString()},
    {index:28,startTime:end.toISOString(),endTime:day.nextSunrise}
   ]}));
   const scanner=resolvePradoshaTwoDayPrecedence(days,27),direct=resolvePradoshaTwoDayPrecedence(exact,27);
   assert.ok(direct.selectedDate,name+" direct-root partition");
   assert.equal(scanner.selectedDate,reference,name+" pinned scanner / "+elevation+"m");
   assert.equal(scanner.selectedDate,minuteResolutionPradoshaCandidate(scanner),name+" calibrated comparator");
   report.push({name,elevation,reference,scanner,exact:direct,minuteCandidate:{scanner:minuteResolutionPradoshaCandidate(scanner),exact:minuteResolutionPradoshaCandidate(direct)},scannerIntervals:days.map(d=>d.tithis),localWindows:days.map(({date,sunrise,sunset,nextSunrise})=>({date,sunrise,sunset,nextSunrise}))});
  }
 }
 console.log("PRADOSHA_PRODUCTION_BOUNDARY_AUDIT="+JSON.stringify({rootStart:start.toISOString(),rootEnd:end.toISOString(),referenceMinuteStart:"2031-01-20T14:45:00Z",referenceMinuteEnd:"2031-01-21T11:25:00Z",swissStart:"2031-01-20T14:46:02.303Z",swissEnd:"2031-01-21T11:25:57.799Z",report}));
 assert.equal(report.length,6);
});

test("Pinned annual Panchanga independently enumerates all 50 Bundi and Jahazpur Pradosha dates",async()=>{
 const {getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
 const {extractAnnualPanchangDay,extractDwadashiDay}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const opts={timezoneOffset:330,calendarType:"purnimanta"};
 const common=["01-05","02-04","02-19","03-06","03-20","04-05","04-19","05-04","05-18","06-03","06-17","07-02","07-16","07-31","08-15","08-30","09-14","09-28","10-13","10-27","11-12","11-26","12-12","12-25"];
 for(const [name,lat,lon,jan] of [["Bundi",25.4416,75.6376,"01-21"],["Jahazpur",25.61994,75.27609,"01-20"]]){
  const observer=new Observer(lat,lon,0),dailyPanchang=[];
  for(let offset=0;offset<365;offset++){
   const instant=new Date(Date.UTC(2031,0,1+offset,6,30)),date=instant.toISOString().slice(0,10);
   const p=getPanchangam(instant,observer,opts),row=extractAnnualPanchangDay(p,date,instant);
   const sunrise=new Date(row.sunrise),s=extractDwadashiDay(getPanchangam(sunrise,observer,opts),date,sunrise);
   row.sunriseTithi={tithi:s.tithi,paksha:s.paksha,masa:s.masa,tithiStartTime:s.tithiStartTime,tithiEndTime:s.tithiEndTime};
   dailyPanchang.push(row);
  }
  const report=buildRecurringFestivalReview({annual:{year:2031,dailyPanchang},year:2031});
  const cycles=report.series.filter(s=>s.ruleId==="pradosh-trayodashi").flatMap(s=>s.occurrences);
  const actual=cycles.map(c=>c.selectedDate).sort();
  const expected=[...common,jan].sort().map(d=>"2031-"+d);
  assert.equal(cycles.length,25,name+" physical cycle count");
  assert.deepEqual(actual,expected,name+" full annual comparison");
 }
});

// Historical cards are comparison data only. The resolver consumes astronomy, not the catalogue.
test("Pradosha calibrated date decisions match all bounded 2026–2030 archived local cycles",async()=>{
 let compared=0;
 const minuteCandidateMismatches=[];
 for(const year of [2026,2027,2028,2029,2030]){
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
  const refs=new Set(annual.catalog.filter(e=>e.title.includes("प्रदोष व्रत")||e.muhurtaRule==="pradosh-kala").map(e=>e.date));
  const result=buildRecurringFestivalReview({annual:{...annual,catalog:[]},year});
  const rows=result.series.filter(s=>s.ruleId==="pradosh-trayodashi").flatMap(s=>s.occurrences).filter(c=>c.firstEvidenceDate!==year+"-01-01"&&c.lastEvidenceDate!==year+"-12-31");
  for(const c of rows){
   const matching=[...refs].filter(date=>date>=c.firstEvidenceDate&&date<=c.lastEvidenceDate);
   assert.equal(matching.length,1,c.firstEvidenceDate);
   assert.equal(c.selectedDate,matching[0],c.firstEvidenceDate);
   if(c.sourcePrecedence&&minuteResolutionPradoshaCandidate(c.sourcePrecedence)!==matching[0])
    minuteCandidateMismatches.push({year,date:c.firstEvidenceDate,reference:matching[0],candidate:minuteResolutionPradoshaCandidate(c.sourcePrecedence),precision:c.sourcePrecedence.precision});
   compared++;
  }
 }
 assert.equal(compared,122);
 console.log("PRADOSHA_MINUTE_RESOLUTION_RESEARCH="+JSON.stringify({compared,minuteCandidateMismatches}));
});

test("2039 Sharad Mahashtami uses the clean full Ashtami after sunrise-skipped Saptami",async()=>{
 const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const {reviewAnnualMonthlyDurgashtami,reviewMahaAshtamiSourcePrecedence}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const {annualReview}=await generateYear(2039,{location:{name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650},includeLegacyCatalogue:false});
 const [cycle]=reviewAnnualMonthlyDurgashtami(annualReview).filter(c=>c.month==="आश्विन"&&c.monthKind==="regular");
 const byDate=new Map(normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annualReview.dailyPanchang)).map(d=>[d.date,d]));
 const decision=reviewMahaAshtamiSourcePrecedence(cycle,byDate);
 assert.equal(decision.selectedDate,"2039-10-24");
 assert.equal(decision.reason,"dharmasindhu-mahashtami-after-skipped-saptami");
 assert.ok(decision.alternatives.every(a=>a.date==="2039-10-24"));
 for(const date of ["2039-10-23","2039-10-24","2039-10-25"]){
   const missing=new Map(byDate);
   missing.delete(date);
   assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,missing).selectedDate,null);
 }
 const gapped=new Map(byDate), prior=structuredClone(byDate.get("2039-10-23"));
 prior.tithis.splice(1,1);
 gapped.set(prior.date,prior);
 assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,gapped).selectedDate,null);
});

test("Pithoragarh Mahashtami one-ghati preference requires a complete Saptami–Ashtami–Navami witness",async()=>{
 const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const {buildFestivalRuleContexts}=await import("../festival-rule-engine.mjs");
 const {normalizeAnnualTrisprishaPartitions}=await import("../ekadashi-trisprisha.mjs");
 const {reviewAnnualMonthlyDurgashtami,reviewMahaAshtamiSourcePrecedence}=await import("../scripts/annual-monthly-durgashtami-evidence.mjs");
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const {annualReview}=await generateYear(2028,{location,includeLegacyCatalogue:false});
 const [cycle]=reviewAnnualMonthlyDurgashtami(annualReview).filter(c=>c.month==="आश्विन"&&c.monthKind==="regular");
 const byDate=new Map(normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annualReview.dailyPanchang)).map(d=>[d.date,d]));
 const decision=reviewMahaAshtamiSourcePrecedence(cycle,byDate,location);
 assert.equal(decision.selectedDate,"2028-09-26");
 assert.equal(decision.reason,"dharmasindhu-mahashtami-local-one-ghati");
 assert.deepEqual(decision.alternatives.map(a=>a.date),["2028-09-26","2028-09-25"]);
 assert.equal(decision.publishable,false);
 for(const other of [undefined,{latitude:28.61,longitude:77.23}]){
   assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,byDate,other).selectedDate,null);
 }
 const missing=new Map(byDate);
 missing.delete("2028-09-27");
 assert.equal(reviewMahaAshtamiSourcePrecedence(cycle,missing,location).selectedDate,null);
 const tampered=structuredClone(cycle);
 tampered.evaluations[1].sunriseRemainingMs=24*60000;
 assert.equal(reviewMahaAshtamiSourcePrecedence(tampered,byDate,location).selectedDate,null);
 tampered.evaluations[1].sunriseRemainingMs=59*60000;
 assert.equal(reviewMahaAshtamiSourcePrecedence(tampered,byDate,location).selectedDate,null);
});
