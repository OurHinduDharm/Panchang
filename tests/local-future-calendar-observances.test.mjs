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
test("Dhanteras uses the later complete Pradosha across cities and years", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const title="धनतेरस / धन्वन्तरि जयंती";
  const at=(name,lat,lon,elevation)=>normalizeFestivalObserver({name,lat,lon,elevation,timeZone:"Asia/Kolkata"});
  for(const [year,location,expected] of [
    [2042,at("New Delhi",28.6139,77.209,216),["2042-11-10"]],
    [2042,at("वाराणसी",25.31668,83.01041,86),["2042-11-10"]],
    [2042,at("Mumbai",19.076,72.877,14),["2042-11-10"]],
    [2043,at("New Delhi",28.6139,77.209,216),["2043-10-30"]]
  ]){
    const result=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    const cards=result.events.filter(e=>e.title===title);
    assert.deepEqual(cards.map(e=>e.date),expected);
    assert.ok(cards.every(e=>e.muhurtaRule==="dhanteras-muhurta"));
    assert.ok(isPartialFestivalYear(result,year,location.name));
  }
});

test("Diwali uses the later of two clear local Pradoshas even when shorter", {timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const title="दीपावली / लक्ष्मी पूजन";
  const at=(name,lat,lon,elevation)=>normalizeFestivalObserver({name,lat,lon,elevation,timeZone:"Asia/Kolkata"});
  for(const [year,location,expected] of [
    [2050,at("वाराणसी",25.31668,83.01041,86),[["2050-11-14","diwali-lakshmi-puja"]]],
    [2050,at("Almora",29.59713,79.65911,1600),[["2050-11-14",""]]],
    [2050,at("New Delhi",28.6139,77.209,216),[["2050-11-14",""]]],
    [2046,at("वाराणसी",25.31668,83.01041,86),[]]
  ]){
    const result=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    const cards=result.events.filter(e=>e.title===title);
    assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),expected);
    assert.ok(isPartialFestivalYear(result,year,location.name));
  }
});

test("ordinary no-dawn Bhishma Tarpana follows the locally verified Madhyahna date without adding a clock time",{timeout:120000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  const almora={name:"Almora",lat:29.59713,lon:79.65911,elevation:1600,timeZone:"Asia/Kolkata"};
  const make=(year,loc)=>calculateLocalPartialFestivalYear({year,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
  const newDates=[[2044,delhi,"2044-02-06"],[2044,mumbai,"2044-02-06"],[2042,varanasi,"2042-01-28"]];
  for(const [year,loc,date] of newDates){
    const result=await make(year,loc);
    assert.ok(isPartialFestivalYear(result,year,loc.name));
    const shraddha=result.events.filter(e=>e.title==="भीष्माष्टमी श्राद्ध");
    const tarpana=result.events.filter(e=>e.title==="भीष्म तर्पण");
    assert.deepEqual(shraddha.map(e=>e.date),[date]);
    assert.deepEqual(tarpana.map(e=>[e.date,e.muhurtaRule]),[[date,""]]);
    assert.match(tarpana[0].description,/पूरे मध्याह्न/);
  }
  const nearDawn=await make(2042,almora);
  assert.ok(nearDawn.events.some(e=>e.title==="भीष्माष्टमी श्राद्ध"&&e.date==="2042-01-28"));
  assert.ok(!nearDawn.events.some(e=>e.title==="भीष्म तर्पण"));
});

test("Hala Shashthi distinguishes a missed dawn from the sole later local dawn",{timeout:120000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const newDelhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  const make=loc=>calculateLocalPartialFestivalYear({year:2044,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
  const matching=events=>events.filter(e=>e.title==="हलषष्ठी (हरछठ)").map(e=>[e.date,e.muhurtaRule]);
  const delhi=await make(newDelhi);
  assert.ok(isPartialFestivalYear(delhi,2044,newDelhi.name));
  assert.deepEqual(matching(delhi.events),[["2044-08-14",""]]);
  assert.deepEqual(matching((await make(varanasi)).events),[["2044-08-15",""]],"the local reference elects the sole later dawn");
  assert.deepEqual(matching((await make(mumbai)).events),[["2044-08-14",""]],"preserve the existing Mumbai decision");
});

test("Vasant Panchami adds only corroborated local dates without replacing established puja windows",{timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  for(const [year,loc,expected] of [
    [2047,delhi,[["2047-01-31","vasant-panchami-calendar-only"]]],
    [2047,varanasi,[["2047-01-31","vasant-panchami-calendar-only"]]],
    [2047,mumbai,[["2047-01-31","vasant-panchami-calendar-only"]]],
    [2044,delhi,[]],
    [2044,varanasi,[["2044-02-04","vasant-panchami-calendar-only"]]],
    [2048,delhi,[["2048-01-20","vasant-panchami-calendar-only"]]],
    [2048,varanasi,[["2048-01-20","vasant-panchami-saraswati"]]]
  ]){
    const result=await calculateLocalPartialFestivalYear({year,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    assert.ok(isPartialFestivalYear(result,year,loc.name));
    const cards=result.events.filter(e=>e.title==="वसंत पंचमी / श्री पंचमी / सरस्वती पूजन");
    assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),expected);
    assert.ok(cards.every(e=>e.muhurtaRules===undefined));
  }
});

test("Hala Shashthi keeps the first full Madhyahna when the later dawn has only early morning Shashthi",{timeout:120000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const location=normalizeFestivalObserver({name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"});
  const {events}=await calculateLocalPartialFestivalYear({year:2047,location,rules,catalogue,astronomy});
  assert.deepEqual(events.filter(e=>e.title==="हलषष्ठी (हरछठ)").map(e=>[e.date,e.muhurtaRule]),[["2047-08-11",""]]);
});

test("Govatsa uses the whole local Pradosha without adding a puja time",{timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  for(const [year,loc,date] of [
    [2042,delhi,"2042-11-08"],[2043,varanasi,"2043-10-29"],[2049,mumbai,"2049-10-23"],
    [2043,mumbai,null]
  ]){
    const result=await calculateLocalPartialFestivalYear({year,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    const cards=result.events.filter(e=>e.title==="गोवत्स द्वादशी व्रत");
    assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),date?[[date,"govatsa-dwadashi-calendar-only"]]:[]);
  }
});

test("Vijayadashami shows one date from the city's full Dashami–Shravana Aparahna",{timeout:120000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const cities=[
    {name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"},
    {name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"},
    mumbai
  ];
  for(const loc of cities){
    const result=await calculateLocalPartialFestivalYear({year:2046,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    const rows=result.events.filter(e=>e.title==="दशहरा / विजयादशमी");
    assert.deepEqual(rows.map(e=>e.date),["2046-10-09"]);
    assert.ok(rows.every(e=>!e.muhurtaRule));
  }
});

test("Chaitra Kushmanda uses local missed or repeated Chaturthi geometry",{timeout:120000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"New Delhi",lat:28.6139,lon:77.209,elevation:216,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  for(const [year,loc,date] of [[2035,delhi,"2035-04-11"],[2038,varanasi,"2038-04-08"],[2039,mumbai,"2039-03-28"]]){
    const result=await calculateLocalPartialFestivalYear({year,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    const rows=result.events.filter(e=>e.title==="नवरात्रि चतुर्थ - कूष्माण्डा");
    assert.deepEqual(rows.map(e=>e.date),[date]);
    assert.ok(rows.every(e=>!e.muhurtaRule));
  }
});

test("Dev Deepawali chooses the corroborated local Pradosha without changing the Purnima card",{timeout:180000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const delhi={name:"Delhi",lat:28.65,lon:77.23,elevation:228,timeZone:"Asia/Kolkata"};
  const varanasi={name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"};
  for(const [year,loc,date] of [[2039,delhi,"2039-11-30"],[2045,varanasi,"2045-11-23"],[2047,mumbai,"2047-11-02"],[2044,delhi,null]]){
    const result=await calculateLocalPartialFestivalYear({year,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
    const cards=result.events.filter(e=>e.title==="देव दीपावली");
    assert.deepEqual(cards.map(e=>[e.date,e.muhurtaRule]),date?[[date,""]]:[]);
    assert.ok(result.events.some(e=>e.title==="कार्तिक पूर्णिमा व्रत"));
  }
});

