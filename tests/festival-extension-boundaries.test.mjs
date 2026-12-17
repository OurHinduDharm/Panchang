import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {isCalculatedFestivalYear} from "../festival-partial-year.mjs";
import {firstMonthWindow} from "../scripts/first-festival-month-window.mjs";
import {generateYear,generateAnnualPanchangBoundary} from "../scripts/generate-annual-dwadashi-review.mjs";
import {calculateDirectAnnualScope} from "../scripts/calculate-direct-annual-scope.mjs";
import {buildPartialRelease} from "../scripts/build-partial-festival-release.mjs";
import {DIRECT_FESTIVAL_BOUNDARY_DAYS} from "../scripts/annual-adjacent-monthly-cycles.mjs";
import {annualFestivalPanchangSampler} from "../scripts/annual-festival-panchang-sample.mjs";

test("calculation supports 2050 and rejects 2051 before loading work",()=>{
 assert.equal(isCalculatedFestivalYear(2050),true);
 assert.equal(isCalculatedFestivalYear(2051),false);
 assert.equal(firstMonthWindow(2050,12).includes("2050-12-31"),true);
 assert.throws(()=>firstMonthWindow(2051,1),/Invalid early festival month/);
});

for(const year of [2042,2048])test("verified annual shape at a split lunar month: "+year,{timeout:150000},async()=>{
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url)));
 const location={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const sample=annualFestivalPanchangSampler(astronomy);
 const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,includeLocalEclipseEvidence:true,samplePanchang:sample});
 const prev=generateAnnualPanchangBoundary(year-1,location,"end",DIRECT_FESTIVAL_BOUNDARY_DAYS,sample);
 const next=generateAnnualPanchangBoundary(year+1,location,"start",DIRECT_FESTIVAL_BOUNDARY_DAYS+1,sample);
 const result=calculateDirectAnnualScope({annual,previous:prev,next,catalogue,astronomy});
 assert.deepEqual(result.coverage?.issues,[],JSON.stringify(result.issues));
 const {events}=buildPartialRelease(result,year);
 const dates=fragment=>events.filter(e=>e.title.includes(fragment)).map(e=>e.date);
 if(year===2042){
   assert.deepEqual(dates("श्रावण सोमवार"),["2042-07-07","2042-07-14","2042-08-18","2042-08-25"]);
   assert.deepEqual(dates("मंगला गौरी व्रत"),["2042-07-08","2042-07-15","2042-08-19","2042-08-26"]);
 }else assert.deepEqual(dates("चैत्र नवरात्रि प्रारंभ"),["2048-04-14"]);
});
