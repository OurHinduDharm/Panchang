import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {calculateLocalPartialFestivalYear} from "../scripts/calculate-local-partial-festival-year.mjs";
import {isPartialFestivalYear} from "../festival-partial-year.mjs";
import {normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey} from "../festival-local-year-client.mjs";
import {reviewBhishmaAshtami, bhishmaAfterSunsetCombinedBasis, localBhishmaDateBasis} from "../scripts/calculate-direct-bhishma.mjs";
import {calculateDirectAnnualScope} from "../scripts/calculate-direct-annual-scope.mjs";
import {buildPartialRelease} from "../scripts/build-partial-festival-release.mjs";
import {generateYear, generateAnnualPanchangBoundary, sampleFestivalPanchangDays} from "../scripts/generate-annual-dwadashi-review.mjs";
import {annualFestivalPanchangSampler} from "../scripts/annual-festival-panchang-sample.mjs";
import {DIRECT_FESTIVAL_BOUNDARY_DAYS as boundary} from "../scripts/annual-adjacent-monthly-cycles.mjs";

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"));
const pith={name:"पिथौरागढ़",lat:29.5828,lon:80.2182,elevation:1650,timeZone:"Asia/Kolkata"};
const mumbai={name:"मुंबई",lat:19.076,lon:72.877,elevation:14,timeZone:"Asia/Kolkata"};
test("Yamuna Chhath applies the same local morning decision independently of city", {timeout:180000}, async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const locations=[
    [{name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"},["2047-04-01"]],
    [{name:"Almora",lat:29.59713,lon:79.65911,elevation:1600,timeZone:"Asia/Kolkata"},["2047-04-01"]],
    [{name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"},[]]
  ];
  for(const [loc,expected] of locations){
    const r=await calculateLocalPartialFestivalYear({year:2047,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    const cards=r.events.filter(e=>e.title==="यमुना छठ / यमुना जयंती");
    assert.deepEqual(cards.map(e=>e.date),expected);
    assert.ok(cards.every(e=>!e.muhurtaRule));
  }
});

test("Samaveda Upakarma uses continuous local Hasta across both Aparahnas", {timeout:180000}, async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi=normalizeFestivalObserver({name:"Delhi",lat:28.65,lon:77.23,elevation:228,timeZone:"Asia/Kolkata"});
  for(const [year,expected] of [[2041,["2041-08-30"]],[2050,[]]]){
    const r=await calculateLocalPartialFestivalYear({year,location:delhi,rules,catalogue,astronomy});
    const cards=r.events.filter(e=>e.title==="सामवेदियों का उपाकर्म");
    assert.deepEqual(cards.map(e=>e.date),expected);
    assert.ok(cards.every(e=>!e.muhurtaRule));
  }
});

test("Vivaha Panchami uses the complete local Panchami day, with no new muhurta", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  // Same-city festival-date witnesses, not inputs to the calculation:
  // https://shivpanchang.com/festival/vivah-panchami/2043/new-delhi
  // https://shivpanchang.com/festival/vivah-panchami/2044/varanasi
  for(const [year,observer,date] of [[2043,delhi,"2043-12-06"],[2044,varanasi,"2044-11-24"],[2044,mumbai,"2044-11-24"]]){
    const location=normalizeFestivalObserver(observer);
    const result=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    assert.deepEqual(result.events.filter(e=>e.title==="विवाह पंचमी").map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
  }
});

test("Varalakshmi uses only the regular Shravana after an intercalary Shravana", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const chennai={name:"Chennai",lat:13.08784,lon:80.27847,elevation:14,timeZone:"Asia/Kolkata"};
  // Corroborated calendar date: https://shivpanchang.com/festival/varalakshmi-vrat/2042/mumbai
  for(const observer of [pith,mumbai,chennai]){
    const result=await calculateLocalPartialFestivalYear({year:2042,location:normalizeFestivalObserver(observer),rules,catalogue,astronomy});
    assert.deepEqual(result.events.filter(e=>e.title==="वरलक्ष्मी व्रत").map(e=>[e.date,e.muhurtaRule]),[["2042-08-29",""]]);
  }
});

test("Tulsidas Jayanti selects the complete local Madhyahna when neither sunrise has Saptami", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  // Mumbai has Saptami at sunrise and keeps the ordinary selection.
  // Delhi and Varanasi use the already-corroborated skipped-Saptami date.
  for(const observer of [pith,delhi,varanasi,mumbai]){
    const result=await calculateLocalPartialFestivalYear({year:2045,location:normalizeFestivalObserver(observer),rules,catalogue,astronomy});
    assert.deepEqual(result.events.filter(e=>e.title==="गोस्वामी तुलसीदास जयंती").map(e=>[e.date,e.muhurtaRule]),[["2045-08-18",""]]);
  }
});

test("Bhishma Tarpana retains the same full Madhyahna as Ashtami in regular Makara without a dawn", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"Delhi",lat:28.65,lon:77.23,elevation:228,timeZone:"Asia/Kolkata"};
  // The standard Makara geometry is already used later in the range;
  // this applies it to 2033 without borrowing it for Kumbha in 2035.
  for(const [observer,year,wanted] of [[pith,2033,"2033-02-06"],[delhi,2033,"2033-02-06"],[mumbai,2033,"2033-02-06"],[delhi,2035,null]]){
    const location=normalizeFestivalObserver(observer);
    const result=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    assert.deepEqual(result.events.filter(e=>e.title==="भीष्म तर्पण").map(e=>[e.date,e.muhurtaRule]),wanted?[[wanted,observer===pith?"bhishma-tarpana-local-madhyahna":""]]:[]);
  }
});

test("Repeated ordinary Navratri worship keeps the full local sunrise day", {timeout:180000},async()=>{
 const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
 const astronomy=createRequire(import.meta.url)("astronomy-engine");
 const delhi=normalizeFestivalObserver({name:"Delhi",lat:28.65,lon:77.23,elevation:228,timeZone:"Asia/Kolkata"});
 for(const [year,expected] of [
   [2033,[["गुप्त नवरात्र षष्ठी - कात्यायनी","2033-07-02"],["शारदीय नवरात्र पंचमी — माँ स्कन्दमाता","2033-09-28"]]]
 ]){
   const yearData=await calculateLocalPartialFestivalYear({year,location:delhi,rules,catalogue,astronomy});
   for(const [title,date] of expected){
     assert.deepEqual(yearData.events.filter(e=>e.title===title).map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
   }
 }
});

test("Repeated Magha Pratipada gives 2046 calendar dates only and preserves boundary holds",{timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  for(const [year,loc,expected] of [
    [2046,{name:"Delhi",lat:28.65195,lon:77.23149,elevation:227},[["2046-02-06",""]]],
    [2046,{name:"Patna",lat:25.59408,lon:85.13563,elevation:53},[]],
    [2047,{name:"Ahmedabad",lat:23.02579,lon:72.58727,elevation:56},[]]
  ]){
    const result=await calculateLocalPartialFestivalYear({year,
      location:normalizeFestivalObserver({...loc,timeZone:"Asia/Kolkata"}),rules,catalogue,astronomy});
    assert.ok(isPartialFestivalYear(result,year,loc.name));
    assert.deepEqual(result.events.filter(e=>e.title==="माघ गुप्त नवरात्र प्रारम्भ")
      .map(e=>[e.date,e.muhurtaRule]),expected);
  }
});

test("2046 skipped Bala Chaturdashi needs complete local Madhyahna and a clear next dawn",{timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  for(const [loc,expected] of [
    [{name:"Delhi",lat:28.65195,lon:77.23149,elevation:227},[["2046-11-26",""]]],
    [{name:"Kolkata",lat:22.56263,lon:88.36304,elevation:11},[["2046-11-27",""]]],
    [{name:"Chennai",lat:13.08784,lon:80.27847,elevation:14},[]]
  ]){
    const result=await calculateLocalPartialFestivalYear({year:2046,
      location:normalizeFestivalObserver({...loc,timeZone:"Asia/Kolkata"}),rules,catalogue,astronomy});
    assert.ok(isPartialFestivalYear(result,2046,loc.name));
    assert.deepEqual(result.events.filter(e=>e.title==="श्री बाला त्रिपुरसुंदरी जयंती")
      .map(e=>[e.date,e.muhurtaRule]),expected);
  }
});

// Scoped local Bhishma checks, separate from the legacy 2027 fixture.
{
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const sampler=annualFestivalPanchangSampler(astronomy);
  const catalogue=JSON.parse(readFileSync(new URL("../data/festival-content-master.json",import.meta.url),"utf8"));
  const profile=(name,latitude,longitude,elevation)=>({name, latitude, longitude,elevation,timezone:"Asia/Kolkata"});
  const delhi=profile("Delhi",28.65195,77.23149,227);
  const pith=profile("Pithoragarh",29.5828,80.2182,1650);

  test("the same-day Bhishma practice accepts the sole dawn and full Madhyahna after a clear previous sunset",()=>{
    const days=sampleFestivalPanchangDays(2046,delhi,39,9,sampler);
    assert.deepEqual(reviewBhishmaAshtami(days,{location:delhi}),
      {kind:"common",date:"2046-02-14",combinedBasis:bhishmaAfterSunsetCombinedBasis});
    assert.deepEqual(reviewBhishmaAshtami(days),{kind:"held"});
    const onset=Date.parse(days.find(d=>d.date==="2046-02-14").sunriseTithi.tithiStartTime);
    for(const offset of [0, -60000, 60000]){
      const borderline=days.map(d=>d.date==="2046-02-13"?{...d,sunset:new Date(onset+offset).toISOString()}:d);
      assert.deepEqual(reviewBhishmaAshtami(borderline,{location:delhi}),{kind:"held"});
    }
    const canonical=sampleFestivalPanchangDays(2046,pith,39,9,sampler);
    assert.deepEqual(reviewBhishmaAshtami(canonical,{location:pith}),
      {kind:"common",date:"2046-02-14",combinedBasis:localBhishmaDateBasis});
  });

  test("the independent annual audit releases exactly one combined 2046 card and no clock time",{timeout:120000},async()=>{
    const year=2046, location=delhi;
    const {annualReview:annual}=await generateYear(year,{location,includeLegacyCatalogue:false,
      includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang:sampler});
    const args={annual,catalogue,astronomy,
      previous:generateAnnualPanchangBoundary(year-1,location,"end",boundary,sampler),
      next:generateAnnualPanchangBoundary(year+1,location,"start",boundary+1,sampler)};
    const scope=calculateDirectAnnualScope(args);
    assert.deepEqual(scope.coverage.issues,[]);
    const output=buildPartialRelease(scope,year,location.name);
    assert.deepEqual(output.events.filter(e=>e.title.includes("भीष्म"))
      .map(e=>[e.title,e.date,e.muhurtaRule]),[["भीष्माष्टमी एवं भीष्म तर्पण","2046-02-14",""]]);
  });
}
