import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {createRequire} from "node:module";
const astronomy=createRequire(import.meta.url)("astronomy-engine");
import {calculateDirectAnnualScope} from "../scripts/calculate-direct-annual-scope.mjs";
import {auditDirectOccurrenceCoverage} from "../scripts/direct-occurrence-coverage.mjs";
const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));

test("2027 western observers use the first of two Navami sunrises only when it owns Aparahna",{timeout:150000},async()=>{
 const {generateYear,generateAnnualPanchangBoundary}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const {annualFestivalPanchangSampler}=await import("../scripts/annual-festival-panchang-sample.mjs");
 const {DIRECT_FESTIVAL_BOUNDARY_DAYS:n}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
 const samplePanchang=annualFestivalPanchangSampler(astronomy);
 const location={name:"Mumbai",latitude:19.07283,longitude:72.88261,elevation:8,timezone:"Asia/Kolkata"};
 const {annualReview:annual}=await generateYear(2027,{location,includeLegacyCatalogue:false,
   includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang});
 const previous=generateAnnualPanchangBoundary(2026,location,"end",n,samplePanchang);
 const next=generateAnnualPanchangBoundary(2028,location,"start",n+1,samplePanchang);
 const input={annual,previous,next,catalogue,astronomy};
 const scope=calculateDirectAnnualScope(input),c=scope.calculation;
 assert.deepEqual(scope.coverage.issues,[]);
 const navami=c.automatic.records.filter(r=>r.ruleId==="navratri-mahanavami-evening-udaya");
 assert.deepEqual(navami.map(r=>[r.date,r.calculationEvidence]),[["2027-10-08","navami-2027-local-first-aparahna"]]);
 assert.ok(!c.catalogue.templates.find(t=>t.key===navami[0].contentKey)?.muhurtaRule);
 for(const [patch,reason] of [
  [{date:"2027-10-09",selectedDate:"2027-10-09"},"date-outside-independent-occurrence"],
  [{calculationEvidence:"navami-unique-udaya-no-ashtami-viddha-window"},"independent-navami-local-aparahna-basis-mismatch"]
 ]){
  const incorrect={...c,automatic:{...c.automatic,records:c.automatic.records.map(r=>r===navami[0]?{...r,...patch}:r)}};
  assert.ok(auditDirectOccurrenceCoverage(input,incorrect,scope.adjacentOccurrences).issues.some(x=>
   x.occurrenceId===navami[0].occurrenceId&&x.reason===reason));
 }
});

test("2027 Guwahati selects local Chaitra Pratipada crossing the full daylight after an early onset",{timeout:150000},async()=>{
 const {generateYear,generateAnnualPanchangBoundary}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const {annualFestivalPanchangSampler}=await import("../scripts/annual-festival-panchang-sample.mjs");
 const {DIRECT_FESTIVAL_BOUNDARY_DAYS:n}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
 const samplePanchang=annualFestivalPanchangSampler(astronomy);
 const location={name:"Guwahati",latitude:26.1844,longitude:91.7458,elevation:59,timezone:"Asia/Kolkata"};
 const {annualReview:annual}=await generateYear(2027,{location,includeLegacyCatalogue:false,
   includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang});
 const previous=generateAnnualPanchangBoundary(2026,location,"end",n,samplePanchang);
 const next=generateAnnualPanchangBoundary(2028,location,"start",n+1,samplePanchang);
 const scope=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
 assert.deepEqual(scope.coverage.issues,[]);
 const rst=scope.calculation.automatic.records.filter(r=>r.contentKey==="चैत्र नवरात्रि प्रारंभ");
 assert.deepEqual(rst.map(r=>[r.date,r.calculationEvidence]),[["2027-04-07","chaitra-skipped-pratipada-daylight-calendar-only"]]);
});

test("2027 Guwahati separates the earlier Sharad Ghata date from the locally skipped but daytime Dwitiya",{timeout:150000},async()=>{
 const {generateYear,generateAnnualPanchangBoundary}=await import("../scripts/generate-annual-dwadashi-review.mjs");
 const {annualFestivalPanchangSampler}=await import("../scripts/annual-festival-panchang-sample.mjs");
 const {DIRECT_FESTIVAL_BOUNDARY_DAYS:n}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
 const samplePanchang=annualFestivalPanchangSampler(astronomy);
 const location={name:"Guwahati",latitude:26.1844,longitude:91.7458,elevation:59,timezone:"Asia/Kolkata"};
 const {annualReview:annual}=await generateYear(2027,{location,includeLegacyCatalogue:false,
   includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang});
 const previous=generateAnnualPanchangBoundary(2026,location,"end",n,samplePanchang);
 const next=generateAnnualPanchangBoundary(2028,location,"start",n+1,samplePanchang);
 const scope=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
 assert.deepEqual(scope.coverage.issues,[]);
 const events=scope.calculation.automatic.records;
 for(const [key,date,basis] of [
  ["शारदीय नवरात्र प्रारम्भ","2027-09-30","sharad-2027-local-daylight-pratipada-calendar"],
  ["शारदीय नवरात्र द्वितीया माँ ब्रह्मचारिणी","2027-10-01","sharad-skipped-worship-tithi-full-madhyahna"]
 ]){
  const rows=events.filter(r=>r.contentKey===key);
  assert.deepEqual(rows.map(r=>[r.date,r.calculationEvidence]),[[date,basis]]);
  assert.equal(rows.length,1);
 }
});
