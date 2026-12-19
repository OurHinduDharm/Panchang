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
test("only the exact canonical observer may use the precomputed annual cache",()=>{
  const a=normalizeFestivalObserver(pith),b=normalizeFestivalObserver(mumbai);
  assert.ok(isCanonicalFestivalObserver(a));assert.ok(!isCanonicalFestivalObserver(b));
  assert.ok(!isCanonicalFestivalObserver(normalizeFestivalObserver({...pith,elevation:0})));
  assert.notEqual(festivalObserverCacheKey(2031,a),festivalObserverCacheKey(2031,b));
  assert.notEqual(festivalObserverCacheKey(2031,a),festivalObserverCacheKey(2032,a));
  assert.throws(()=>normalizeFestivalObserver({...mumbai,elevationStatus:"unknown"}));
  assert.throws(()=>normalizeFestivalObserver({...mumbai,timeZone:"Asia/Dubai"}));
});
test("fresh 2032 local calculations pass the independent occurrence and assembly gates", {timeout:240000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const make=loc=>calculateLocalPartialFestivalYear({year:2032,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
  const a=await make(pith),b=await make(mumbai);
  assert.ok(isPartialFestivalYear(a,2032,pith.name));
  assert.ok(isPartialFestivalYear(b,2032,mumbai.name));
  assert.ok(!isPartialFestivalYear(a,2032,mumbai.name));
  assert.ok(a.events.length>200&&b.events.length>200);
  const signature=events=>events.map(e=>[e.title,e.date]).sort().map(r=>r.join("|")).join("\n");
  assert.notEqual(signature(a.events),signature(b.events),"different observers must not reuse one fixed city calendar");
  console.log("LOCAL_FESTIVAL_AUDIT="+JSON.stringify({year:2032,pithoragarh:{count:a.eventCount,held:a.heldCount},mumbai:{count:b.eventCount,held:b.heldCount}}));
});

// Secondary reference supplied for the exceptional Jyeshtha Amavasya cases.
// https://hinducalculator.com/annual-vrats/2038/?m=6 : 2 June 2038
// https://hinducalculator.com/annual-vrats/2039/?m=5 : 22 May 2039
// Report actual physical tithi boundaries and sunrise month labels before
// deciding the universal precedence; do not publish a date override.
test("diagnose exceptional 2038 and 2039 Shani Jayanti sunrise evidence",{timeout:120000},async()=>{
  const {generateYear}=await import("../scripts/generate-annual-dwadashi-review.mjs");
  const {selectPurnimantaMonthStart}=await import("../scripts/permanent-seasonal-festival-rules.mjs");
  const rules=json("../data/dwadashi-vrata-rules.json");
  for(const [year,reference] of [[2038,"2038-06-02"],[2039,"2039-05-22"]]){
    const {annualReview}=await generateYear(year,{location:normalizeFestivalObserver(pith),rules,includeLegacyCatalogue:false});
    const days=annualReview.dailyPanchang.filter(d=>Math.abs(Date.parse(d.date)-Date.parse(reference))<=2*86400000);
    assert.equal(days.length,5);
    assert.equal(selectPurnimantaMonthStart(annualReview.dailyPanchang,"ज्येष्ठ",29).date,reference);
    const witness=days.find(d=>d.date===reference).sunriseTithi;
    const [start,end]=year===2038?["2038-06-02T04:13:00+05:30","2038-06-03T05:53:00+05:30"]:["2039-05-22T04:35:00+05:30","2039-05-23T07:07:00+05:30"];
    assert.ok(Math.abs(Date.parse(witness.tithiStartTime)-Date.parse(start))<180000);
    assert.ok(Math.abs(Date.parse(witness.tithiEndTime)-Date.parse(end))<180000);
    console.log("SHANI_JAYANTI_EVIDENCE="+JSON.stringify({year,reference,days:days.map(d=>({date:d.date,masa:d.masa,sunrise:d.sunrise,sunset:d.sunset,sunriseTithi:d.sunriseTithi,tithi:d.tithi,tithiStartTime:d.tithiStartTime,tithiEndTime:d.tithiEndTime}))}));
  }
});

test("compact year edges and sunrise anchor reuse preserve every evidence day and Varanasi card", {timeout:180000},async()=>{
  const {generateYear,generateAnnualPanchangBoundary}=await import("../scripts/generate-annual-dwadashi-review.mjs");
  const {reviewAdjacentMonthlyCycles,DIRECT_FESTIVAL_BOUNDARY_DAYS:edge}=await import("../scripts/annual-adjacent-monthly-cycles.mjs");
  const {calculateDirectAnnualScope}=await import("../scripts/calculate-direct-annual-scope.mjs");
  const {buildPartialRelease}=await import("../scripts/build-partial-festival-release.mjs");
  const location=normalizeFestivalObserver({name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"});
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const year=2032;
  const fullStart=performance.now(), full=[];
  for(const y of [year-1,year,year+1]){
    full.push((await generateYear(y,{location,rules,includeLegacyCatalogue:false,includeLocalEclipseEvidence:y===year})).annualReview);
  }
  const [previous,annual,next]=full;
  const input={annual,previous,next,catalogue,astronomy};
  const fullScope=calculateDirectAnnualScope(input);
  const expected=buildPartialRelease(fullScope,year,location.name), fullMs=performance.now()-fullStart;
  const fastStart=performance.now();
  let yields=0;
  const result=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy,
    yieldToWorker:async()=>{yields++;await new Promise(resolve=>setTimeout(resolve,0));}});
  assert.ok(yields>=Math.floor((366+31)/8),"annual sampling services queued worker messages between small batches");
  const compactMs=performance.now()-fastStart;
  assert.deepEqual(result,expected);

  const {annualFestivalPanchangSampler}=await import("../scripts/annual-festival-panchang-sample.mjs");
  const samplePanchang=annualFestivalPanchangSampler(astronomy);
  const {annualReview:fastAnnual}=await generateYear(year,{location,rules,includeLegacyCatalogue:false,
    includeLocalEclipseEvidence:true,reuseSunriseAnchor:true,samplePanchang});
  assert.deepEqual(fastAnnual.dailyPanchang,annual.dailyPanchang);

  const before=generateAnnualPanchangBoundary(year-1,location,"end",edge,samplePanchang);
  const after=generateAnnualPanchangBoundary(year+1,location,"start",edge+1,samplePanchang);
  assert.deepEqual(before.dailyPanchang,previous.dailyPanchang.slice(-edge));
  assert.deepEqual(after.dailyPanchang,next.dailyPanchang.slice(0,edge+1));
  const compactScope=calculateDirectAnnualScope({...input,previous:before,next:after});
  assert.deepEqual(compactScope.coverage,fullScope.coverage);
  assert.deepEqual(compactScope.adjacentOccurrences,fullScope.adjacentOccurrences);
  for(const bad of [
    {...after,dailyPanchang:after.dailyPanchang.slice(0,-1)},
    {...after,boundarySide:"end"},
    {...after,location:{...after.location,elevation:0}},
    {...after,dailyPanchang:after.dailyPanchang.map((d,i)=>i===20?{...d,date:"2033-01-20"}:d)}
  ]){
    assert.notEqual(reviewAdjacentMonthlyCycles(annual,{previous:before,next:bad}).boundaries[1].status,"context-validated-review-only");
  }
  console.log("LOCAL_FESTIVAL_BOUNDARY_BENCHMARK="+JSON.stringify({fullMs:Math.round(fullMs),compactMs:Math.round(compactMs),eventCount:result.eventCount}));
});

test("month-first validated recurring cards match the audited annual records exactly",{timeout:180000},async()=>{
  const {calculateFirstFestivalMonth}=await import("../scripts/calculate-first-festival-month.mjs");
  const {annualFestivalPanchangSampler}=await import("../scripts/annual-festival-panchang-sample.mjs");
  const {isFirstFestivalMonth}=await import("../festival-partial-year.mjs");
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  for(const [loc,year] of [
    [{name:"Varanasi",lat:25.31668,lon:83.01041,elevation:86,timeZone:"Asia/Kolkata"},2032],
    [mumbai,2031], [pith,2038], [pith,2035], [pith,2031],
    [{name:"Delhi",lat:28.65,lon:77.23,elevation:228,timeZone:"Asia/Kolkata"},2040]
  ]){
    const location=normalizeFestivalObserver(loc),input={year,location,rules,catalogue,astronomy};
    const samplePanchang=annualFestivalPanchangSampler(astronomy);
    const annual=await calculateLocalPartialFestivalYear(input);
    const byKey=new Map(annual.events.map(e=>[e.date+"::"+e.title,e]));
    for(let month=1;month<=12;month++){
      const first=calculateFirstFestivalMonth({...input,samplePanchang,month});
      assert.ok(first.events.length>5);
      assert.ok(isFirstFestivalMonth(first,year,month,location.name));
      assert.ok(!isPartialFestivalYear(first,year,location.name));
      assert.ok(!isFirstFestivalMonth(first,year,month%12+1,location.name));
      assert.ok(!isFirstFestivalMonth(first,year,month,"Another city"));
      assert.ok(!isFirstFestivalMonth({...first,events:[...first.events,first.events[0]]},year,month,location.name));
      for(const e of first.events)assert.deepEqual(e,byKey.get(e.date+"::"+e.title));
      if(loc===pith&&month===(year===2031?3:4)){
        const date={2031:"2031-03-31",2035:"2035-04-15",2038:"2038-04-13"}[year];
        const firstTitles=first.events.filter(e=>e.date===date).map(e=>e.title);
        const annualTitles=annual.events.filter(e=>e.date===date).map(e=>e.title);
        const named="चैत्र नवरात्र महाष्टमी — माँ महागौरी",generic="मासिक दुर्गाष्टमी";
        assert.equal(firstTitles.includes(named),false);
        assert.equal(firstTitles.includes(generic),false);
        assert.equal(annualTitles.includes(generic),false);
        assert.equal(annualTitles.includes(named),true);
      }
    }
  }
});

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
