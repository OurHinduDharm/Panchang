import test from "node:test";
import assert from "node:assert/strict";
import {tradeDecision,tradeCompositeIntervals,tradeCompositeDay,tradeGeneralScreen,tradeNakshatraPrescription,tradeWitnessDecision,tradeWitnessDay} from "../muhurta-trade-composite.mjs";
import {createMuhurtaEngine,tithiStartBeforeSunrise} from "../muhurta-engine/index.mjs";
import {dayDefectPeriods,pakshaRandhraPeriods,bhadraLimbPeriods,ratnamalaBhadraFaceTail,mc132MidpointDefects,kunaNavamshaStatus,panchangaDefectConstants} from "../muhurta-engine/panchanga-defects.mjs";
import {options} from "./muhurta-engine-helpers.mjs";
const sellChart={sun:{house:3,navamshaHouse:3,nature:"malefic"},moon:{house:4,navamshaHouse:4,nature:"benefic"},mars:{house:6,navamshaHouse:6,nature:"malefic"},mercury:{house:7,navamshaHouse:7,nature:"benefic"},jupiter:{house:9,navamshaHouse:9,nature:"benefic"},venus:{house:10,navamshaHouse:10,nature:"benefic"},saturn:{house:11,navamshaHouse:11,nature:"malefic"},rahu:{house:3,navamshaHouse:3,nature:"malefic"},ketu:{house:9,navamshaHouse:9,nature:"malefic"}};
const sale={activity:"sell",saleProfile:"nss-2016-eight-grahas",nakshatra:1,tithi:2,weekday:2,lagna:1,grahas:sellChart};
test("MC 2.16 purchase, sale separate from shop",()=>{
 for(let n=0;n<27;n++){
  const r=tradeDecision({...sale,activity:"buy",nakshatra:n});
  assert.equal(r.status==="matched",[0,13,14,21,23,26].includes(n));
 }
 assert.equal(tradeDecision(sale).status,"matched");
 assert.ok(tradeDecision({...sale,tithi:3}).failed.includes("rikta-tithi"));
 assert.ok(tradeDecision({...sale,lagna:11}).failed.includes("aquarius-lagna"));
 assert.equal(tradeDecision({...sale,grahas:null}).status,"unavailable");
 assert.ok(tradeDecision({...sale,grahas:{...sellChart,sun:{house:8,nature:"malefic"}}}).failed.includes("malefics-3-6-11"));
});
const shopChart={...sellChart,moon:{house:1,navamshaHouse:4,nature:"benefic"},venus:{house:1,navamshaHouse:10,nature:"benefic"},mercury:{house:2,navamshaHouse:7,nature:"benefic"},jupiter:{house:10,navamshaHouse:9,nature:"benefic"}};
const shop={...sale,activity:"shop",nakshatra:0,weekday:1,grahas:shopChart,abhijit:false};
test("MC1.32 Rashi and Navamsha Lagna filters remain distinct from vipani reconciliation",()=>{
 assert.ok(tradeGeneralScreen({grahas:{...sellChart,moon:{...sellChart.moon,house:1}}},"buy").failed.includes("mc1.32-moon-in-lagna"));
 assert.ok(tradeGeneralScreen({grahas:{...sellChart,mars:{...sellChart.mars,house:1}}},"buy").failed.includes("mc1.32-malefic-in-lagna-mars"));
 assert.ok(tradeGeneralScreen({grahas:{...sellChart,moon:{...sellChart.moon,navamshaHouse:1}}},"buy").failed.includes("mc1.32-moon-in-navamsha-lagna"));
 assert.ok(tradeGeneralScreen({grahas:{...sellChart,mars:{...sellChart.mars,navamshaHouse:1}}},"buy").failed.includes("mc1.32-malefic-in-navamsha-lagna-mars"));
 const shopConflict=tradeGeneralScreen({grahas:shopChart,lagna:{navamshaRashi:2}},"shop");
 assert.equal(tradeDecision(shop).status,"matched","MC 2.17 Vipani placement prescription itself is satisfied");
 assert.equal(shopConflict.status,"unavailable","MC 1.32 general Moon-in-Lagna screen must not be silently bypassed");
 assert.ok(shopConflict.scopeBlockers.includes("mc1.32-moon-vipani-reconciliation"));
 assert.ok(shopConflict.missing.includes("mc1.32-moon-vipani-reconciliation"));
 assert.ok(!shopConflict.failed.includes("mc1.32-moon-in-lagna"));
 assert.ok(tradeGeneralScreen({grahas:{...sellChart,moon:{house:1,nature:"benefic"}}},"buy").missing.includes("mc1.32-chart-and-navamsa"));
});
test("shop explicit rules, no missing-planet approval",()=>{
 assert.equal(tradeDecision(shop).status,"matched");
 assert.ok(tradeDecision({...shop,weekday:2}).failed.includes("tuesday"));
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,moon:{house:4,nature:"benefic"}}}).failed.includes("moon-venus-lagna"));
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,rahu:{house:12,nature:"malefic"},ketu:{house:6,nature:"malefic"}}}).failed.includes("malefics-not-8-12"));
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,rahu:{house:8,nature:"malefic"},ketu:{house:2,nature:"malefic"}}}).failed.includes("malefics-not-8-12"));
 assert.equal(tradeDecision({...shop,nakshatra:1,abhijit:null}).status,"unavailable");
 assert.ok(tradeDecision({...shop,grahas:{...shopChart,jupiter:{house:4,nature:"benefic"}}}).failed.includes("remaining-benefics-2-10-11"));
});
test("MC 2.17 vipani star classes are exhaustive and separate from Abhijit",()=>{
 const prescribed=[0,3,4,7,11,12,13,16,20,25,26];
 for(let n=0;n<27;n++){
  const result=tradeDecision({...shop,nakshatra:n,abhijit:false});
  assert.equal(result.status==="matched",prescribed.includes(n),"nakshatra "+n);
 }
 // Only the two ordinary stars overlapped by lunar Abhijit are possible.
 for(let n=0;n<27;n++){
  const result=tradeDecision({...shop,nakshatra:n,abhijit:true});
  assert.equal(result.status,[20,21].includes(n)?"matched":"unavailable","Abhijit "+n);
  assert.equal(result.missing.includes("abhijit-nakshatra-inconsistent"),![20,21].includes(n));
 }
 // Shravana is not otherwise in the Vipani list; genuine Abhijit does
 // permit it, but an unrelated local clock muhurta flag may not.
 assert.equal(tradeDecision({...shop,nakshatra:21,abhijit:false}).status,"not-matched");
 const panchanga=[{start:0,end:500,nakshatra:1,tithi:2,lagna:1},{start:500,end:1000,nakshatra:21,tithi:2,lagna:1}];
 const result=tradeCompositeIntervals({activity:"shop",start:0,end:1000,weekday:1,panchanga,
  charts:[{start:0,end:1000,grahas:shopChart,abhijit:true}]});
 assert.equal(result.status,"partial");
 assert.deepEqual(result.windows,[{start:500,end:1000}]);
 assert.ok(result.rows[0].missing.includes("abhijit-nakshatra-inconsistent"));
 assert.equal(result.rows[1].status,"matched");
});
test("exact chart boundary and no invented gap",()=>{
 const panchanga=[{start:0,end:1000,nakshatra:1,tithi:2,lagna:1}];
 const charts=[{start:0,end:400,grahas:sellChart},{start:400,end:1000,grahas:{...sellChart,sun:{house:8,nature:"malefic"}}}];
 const r=tradeCompositeIntervals({activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga,charts});
 assert.deepEqual(r.windows,[{start:0,end:400}]);
 assert.equal(tradeCompositeIntervals({activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga,charts:[{...charts[0],end:399},charts[1]]}).status,"unavailable");
});

test("explicit source scope, realistic opposite nodes, and sale-specific good tithis",()=>{
 assert.equal(tradeDecision({...sale,saleProfile:null}).status,"unavailable");
 assert.equal(tradeDecision({...sale,saleProfile:"strict-nine-graha-research"}).status,"not-matched");
 assert.ok(tradeDecision({...sale,grahas:{...sellChart,ketu:{house:6,nature:"malefic"}}}).missing.includes("node-opposition-whole-sign"));
 for(let t=0;t<30;t++)assert.equal(tradeDecision({...sale,tithi:t}).failed.includes("sale-source-tithi"),![1,2,3,5,7,10,11,13].includes(t%15+1));
});

test("malformed boundary rows fail closed without throwing",()=>{
 const p={start:0,end:1000,nakshatra:1,tithi:2,lagna:1};
 const c={start:0,end:1000,grahas:sellChart};
 const input={activity:"sell",saleProfile:"nss-2016-eight-grahas",start:0,end:1000,weekday:2,panchanga:[p],charts:[c]};
 for(const key of ["panchanga","charts"]){
  for(const bad of [[null],[null,key==="panchanga"?p:c],[key==="panchanga"?p:c,null]]){
   assert.deepEqual(tradeCompositeIntervals({...input,[key]:bad}),{status:"unavailable",rows:[],windows:[]});
  }
 }
});

test("shared real ephemeris partitions feed all trade activities without publication approval",()=>{
 const engine=createMuhurtaEngine(options);
 // A single real sunrise day is reused across activities; buy decisions
 // must not become a gate on sale or shop.
 for(const date of ["2026-12-14","2033-07-23","2040-12-30"]){
  const day=engine.day(date,{activity:"buy",includeMuhurtaCalendarEvidence:true,lagnaNavamsha:true});
  const host={day:(d,request)=>{assert.equal(d,date);assert.equal(request.activity,"buy");assert.equal(request.includeMuhurtaCalendarEvidence,true);assert.equal(request.lagnaNavamsha,true);return day}};
  for(const activity of ["buy","sell","shop"]){
   const saleProfile=activity==="sell"?"nss-2016-eight-grahas":null;
   const r=tradeCompositeDay(host,date,{activity,saleProfile});
   assert.equal(r.publicationApproved,false);
   assert.equal(r.scope,"trade-source-conditions-only");
   assert.equal(r.activityScope,activity==="shop"?"vipani-trade-in-shop":activity==="buy"?"general-purchase":"general-sale");
   assert.equal(r.rows.length,day.rows.length);
   assert.equal(r.rows[0].start,day.start);
   assert.equal(r.rows.at(-1).end,day.end);
   for(const [i,row] of r.rows.entries()){
    const source=day.rows[i];
    assert.ok(Object.values(source.grahas).every(g=>Number.isInteger(g.navamshaHouse)&&g.navamshaHouse>=1&&g.navamshaHouse<=12));
    assert.equal(row.start,source.start);
    assert.equal(row.end,source.end);
    const expected=tradeDecision({activity,saleProfile,nakshatra:source.nakshatra,tithi:source.tithi,lagna:source.lagna.rashi,weekday:day.weekday,abhijit:source.grahas.moon.abhijit,grahas:source.grahas});
    assert.equal(row.status,expected.status);
    const evidence=r.generalResearch.rows[i];
    assert.deepEqual(evidence.general,tradeGeneralScreen(source,activity));
    if(evidence.combinedStatus==="matched"){
     assert.equal(row.status,"matched");
     assert.equal(evidence.general.status,"matched");
     assert.ok(r.generalResearch.windows.some(w=>w.start<=row.start&&w.end>=row.end));
    }
    if(row.status==="matched")assert.ok(r.windows.some(w=>w.start<=row.start&&w.end>=row.end));
   }
  }
 }
});

test("general research screen covers MC1.34 evidence and preserves urgent-only relief",()=>{
 const base={calendar:{masa:{kind:"ordinary"},kshaya:false,vriddhi:false,mahapata:null},
  limbs:{tithi:1},dailyDefect:null,lagna:{navamshaRashi:2},grahas:{sun:{house:3,navamshaHouse:3,nature:"malefic"},moon:{house:4,navamshaHouse:4,nature:"benefic"},mars:{house:6,navamshaHouse:6,nature:"malefic"},mercury:{house:3,navamshaHouse:7,nature:"benefic"},jupiter:{house:2,navamshaHouse:9,nature:"benefic"},venus:{house:10,navamshaHouse:10,nature:"benefic"},saturn:{house:11,navamshaHouse:11,nature:"malefic"},rahu:{house:3,navamshaHouse:3,nature:"malefic"},ketu:{house:9,navamshaHouse:9,nature:"malefic"}}};
 const row=(barred,state,extra={})=>({...base,...extra,yoga:{barred},decision:{...extra.decision,bhadra:extra.decision?.bhadra??{state,reason:"fixture"}}});
 const baseline=tradeGeneralScreen(row(false,"absent"),"buy");
 assert.equal(baseline.status,"unavailable");
 assert.equal(baseline.evaluatedStatus,"unavailable");
 
 assert.deepEqual(baseline.scopeBlockers,[]);
 assert.deepEqual(baseline.evidenceMissing,["mc1.32-event-buffer-evidence","sapta-shalaka-evidence"]);
 const blocked=tradeGeneralScreen(row(false,"absent",{decision:{vedha:{blocked:["saturn"],uncertain:[],clearPada:[]}}}),"buy");
 assert.equal(blocked.evaluatedStatus,"not-matched");
 assert.ok(blocked.failed.includes("sapta-shalaka-saturn"));
 assert.deepEqual(blocked.scopeBlockers,[]);
 const uncertain=tradeGeneralScreen(row(false,"absent",{decision:{vedha:{blocked:[],uncertain:["jupiter"],clearPada:[]}}}),"buy");
 assert.equal(uncertain.evaluatedStatus,"unavailable");
 assert.ok(uncertain.evidenceMissing.includes("sapta-shalaka-jupiter"));
 const clearPada=tradeGeneralScreen(row(false,"absent",{decision:{vedha:{blocked:[],uncertain:[],clearPada:["venus"]}}}),"buy");
 assert.ok(clearPada.relieved.includes("sapta-shalaka-different-pada-venus"));
 assert.equal(tradeGeneralScreen(row(false,"unknown")).evaluatedStatus,"unavailable");
 assert.equal(tradeGeneralScreen(row(true,"absent")).evaluatedStatus,"not-matched");
 assert.ok(!baseline.missing.some(x=>x.startsWith("mc1.32-kuna-navamsa")));
 assert.ok(baseline.missing.includes("mc1.32-event-buffer-evidence"));
 assert.equal(tradeGeneralScreen(row(false,"relief")).status,"not-matched");
 assert.deepEqual(tradeGeneralScreen(row(false,"relief")).failed,["bhadra-relief-urgent-only"]);
 assert.deepEqual(tradeGeneralScreen(row(false,"relief")).relieved,["bhadra-fixture"]);
 assert.deepEqual(tradeGeneralScreen(row(true,"relief")).failed,["nitya-yoga","bhadra-relief-urgent-only"]);
 assert.deepEqual(tradeGeneralScreen(row(true,"relief")).relieved,["bhadra-fixture"]);
 assert.deepEqual(tradeGeneralScreen(row(false,"avoid")).failed,["bhadra"]);
 assert.equal(tradeGeneralScreen(row(false,"unknown")).status,"unavailable");
 assert.equal(tradeGeneralScreen(null).status,"unavailable");
 assert.equal(tradeGeneralScreen(row(undefined,"absent")).status,"unavailable");
 assert.ok(tradeGeneralScreen(row(false,"absent",{limbs:{tithi:30}})).failed.includes("amavasya"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,mahapata:"Vyatipata"}})).failed.includes("mahapata-vyatipata"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,masa:{kind:"adhika"}}})).failed.includes("month-adhika"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,kshaya:true},grahas:{...base.grahas,jupiter:{house:1}}})).relieved.includes("tithi-kshaya-jupiter-kendra"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,kshaya:true}})).failed.includes("tithi-kshaya"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,vriddhi:true},grahas:{...base.grahas,mercury:{house:10}}})).relieved.includes("tithi-vriddhi-mercury-kendra"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{calendar:{...base.calendar,vriddhi:true}})).failed.includes("tithi-vriddhi"));

 assert.ok(tradeGeneralScreen(row(false,"absent",{dailyDefect:{ordinal:14}})).failed.includes("mc1.38-39-day-slot-14"));
  assert.ok(tradeGeneralScreen(row(false,"absent",{durmuhurta:{start:1,end:2}})).scopeBlockers.length===0);
  assert.ok(!tradeGeneralScreen(row(false,"absent",{durmuhurta:{start:1,end:2}})).failed.some(x=>x==="durmuhurta"));
  assert.ok(tradeGeneralScreen(row(false,"absent",{dailyDefect:undefined})).missing.includes("mc1.38-39-day-defect-evidence"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{mc132Buffer:{kind:"midday"}})).failed.includes("mc1.32-midday-midpoint-20-palas"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{pakshaRandhra:{ordinal:8}})).failed.includes("mc1.36-randhra-tithi-8"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{pakshaRandhraUnresolved:true})).missing.includes("mc1.36-exact-tithi-start"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{bhadraResearch:{status:"partial"}})).missing.includes("bhadra-detailed-boundaries-unresolved"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{bhadraResearch:{status:"unresolved"}})).missing.includes("bhadra-detailed-boundaries-unresolved"));
 assert.ok(tradeGeneralScreen(row(false,"absent",{durmuhurta:{start:1,end:2}})).scopeBlockers.length===0);
 assert.ok(tradeGeneralScreen(row(false,"absent",{decision:{bhadra:{state:"absent"},vedha:{blocked:["moon"],uncertain:[],clearPada:[]}}})).failed.includes("sapta-shalaka-moon"));
});
test("middling purchase/sale nakshatras are conditional, not universal hard prohibitions",()=>{
 const buyMiddle=tradeDecision({...sale,activity:"buy",nakshatra:3});
 assert.equal(buyMiddle.status,"unavailable");
 assert.ok(!buyMiddle.failed.includes("nakshatra"));
 assert.ok(buyMiddle.missing.includes("middling-nakshatra-fallback-condition"));
 const saleMiddle=tradeDecision({...sale,nakshatra:3});
 assert.equal(saleMiddle.status,"unavailable");
 assert.ok(!saleMiddle.failed.includes("nakshatra"));
 assert.ok(saleMiddle.missing.includes("middling-nakshatra-fallback-condition"));
 assert.ok(tradeDecision({...sale,activity:"buy",nakshatra:1}).failed.includes("nakshatra"));
 assert.ok(tradeDecision({...sale,nakshatra:0}).failed.includes("nakshatra"));
});
test("primary nakshatra prescription separates favored, mutually prohibited and unlisted stars",()=>{
 const counts={favored:0,prohibited:0,unlisted:0};
 for(let n=0;n<27;n++){
  const b=tradeNakshatraPrescription("buy",n),v=tradeNakshatraPrescription("sell",n);
  counts[b]++;
  assert.equal(v,b==="favored"?"prohibited":b==="prohibited"?"favored":"unlisted");
 }
 assert.deepEqual(counts,{favored:6,prohibited:7,unlisted:14});
 assert.equal(tradeNakshatraPrescription("sell",27),"unavailable");
});
test("Satika sale tithi gloss and Vipani weekday rule retain separate provenance",()=>{
 for(const saleProfile of ["nss-2016-eight-grahas","strict-nine-graha-research"]){
  const amavasya=tradeDecision({...sale,saleProfile,tithi:29});
  assert.ok(amavasya.failed.includes("amavasya"));
  const riktaSale=tradeDecision({...sale,saleProfile,tithi:3});
  assert.ok(riktaSale.failed.includes("rikta-tithi"));
  assert.ok(!tradeDecision({...sale,saleProfile,weekday:2}).failed.includes("tuesday"));
  assert.ok(tradeDecision({...sale,saleProfile}).source.includes("Satika"));
 }
 assert.ok(!tradeDecision({...shop,tithi:29}).failed.includes("amavasya"));
 assert.ok(tradeDecision({...shop,tithi:3}).failed.includes("rikta-tithi"));
 assert.ok(tradeDecision({...shop,weekday:2}).failed.includes("tuesday"));
 assert.ok(tradeDecision({...sale,saleProfile:"nss-2016-eight-grahas"}).source.includes("NSS 2016"));
});

test("both traditional commentaries allow benefics in second house for sale",()=>{
 const allowed=[1,2,4,5,7,9,10];
 for(let house=1;house<=12;house++){
  const grahas={...sellChart,jupiter:{house,nature:"benefic"}};
  for(const saleProfile of ["nss-2016-eight-grahas","strict-nine-graha-research"]){
   const result=tradeDecision({...sale,saleProfile,grahas});
   assert.equal(result.failed.includes("benefics-kendra-trikona"),!allowed.includes(house),saleProfile+" house "+house);
   if(saleProfile==="strict-nine-graha-research")assert.ok(result.failed.includes("malefics-3-6-11"));
  }
 }
});

test("MC1.32 Kuna Navamsha uses the sign lord and conditional Moon/Mercury malefic nature",()=>{
 for(const sign of [1,5,8,10,11])assert.equal(kunaNavamshaStatus({navamshaRashi:sign,moonNature:"benefic",mercuryNature:"benefic"}).status,"malefic",String(sign));
 assert.equal(kunaNavamshaStatus({navamshaRashi:4,moonNature:"malefic",mercuryNature:"benefic"}).status,"malefic");
 assert.equal(kunaNavamshaStatus({navamshaRashi:4,moonNature:"benefic",mercuryNature:"benefic"}).status,"clear");
 assert.equal(kunaNavamshaStatus({navamshaRashi:3,moonNature:"benefic",mercuryNature:"malefic"}).status,"malefic");
 assert.equal(kunaNavamshaStatus({navamshaRashi:6,moonNature:"benefic",mercuryNature:"benefic"}).status,"clear");
 assert.equal(kunaNavamshaStatus({navamshaRashi:2}).status,"clear");
 assert.equal(kunaNavamshaStatus({navamshaRashi:4,moonNature:"uncertain"}).status,"unresolved");
 assert.equal(kunaNavamshaStatus({navamshaRashi:3,mercuryNature:"uncertain"}).status,"unresolved");
 assert.equal(kunaNavamshaStatus({navamshaRashi:99}).status,"unresolved");
});

test("MC1.32 uses 10 palas before and after local midday and night midpoint",()=>{
 const midday=Date.UTC(2026,5,1,6),sunset=Date.UTC(2026,5,1,14),nextSunrise=Date.UTC(2026,5,2,0);
 const windows=mc132MidpointDefects({midday,sunset,nextSunrise});
 assert.deepEqual(windows.map(x=>x.kind),["midday","night-midpoint"]);
 const half=10*24*1000;
 assert.deepEqual(windows.map(x=>[x.start,x.center,x.end]),[
  [midday-half,midday,midday+half],
  [(sunset+nextSunrise)/2-half,(sunset+nextSunrise)/2,(sunset+nextSunrise)/2+half]
 ]);
 assert.equal(windows[0].end-windows[0].start,20*24*1000);
});

test("MC1.38–39 weekday day-slots use the local daylight sixteenths",()=>{
 const sunrise=Date.UTC(2026,5,1,0),sunset=sunrise+13*60*60*1000+17*60*1000+31*1000;
 const expected=[
  [6,7,8,10,14],[4,6,8,9,12,13,14],[2,3,4,6,10],
  [2,4,8,9,10,14],[2,6,12,14,15,16],[4,5,6,9,10,12,14],[1,2,8,10,11,12]
 ];
 for(let weekday=0;weekday<7;weekday++){
  const periods=dayDefectPeriods({sunrise,sunset,weekday});
  assert.deepEqual(periods.map(p=>p.ordinal),expected[weekday]);
  for(const period of periods){
   assert.equal(period.start,sunrise+Math.ceil((sunset-sunrise)*(period.ordinal-1)/16));
   assert.equal(period.end,sunrise+Math.ceil((sunset-sunrise)*period.ordinal/16));
   assert.ok(period.start>=sunrise&&period.end<=sunset);
  }
 }
 assert.equal(panchangaDefectConstants.ghatiMs,24*60*1000);
 assert.throws(()=>dayDefectPeriods({sunrise,sunset,weekday:7}),RangeError);
});

test("MC1.36 actual tithi start at or before sunrise, including lunar-cycle wrap",()=>{
 const sunrise=Date.UTC(2026,0,1,6),sectorMs=2*60*60*1000;
 const skyAt=(karana,at=sunrise)=>({epoch:ms=>({instant:{angle:()=>((((karana+(ms-at)/sectorMs)%60)+60)%60)*6}})});
 for(let tithiIndex=0;tithiIndex<30;tithiIndex++){
  const first=2*tithiIndex,second=first+1;
  // Exactly at, one millisecond before, and well before sunrise.
  for(const offset of [0,-1,-sectorMs/2]){
   assert.equal(tithiStartBeforeSunrise(skyAt(first,sunrise+offset),sunrise,tithiIndex,first),sunrise+offset);
  }
  // The following half begins exactly at sunrise; the first did not.
  assert.equal(tithiStartBeforeSunrise(skyAt(second),sunrise,tithiIndex,second),sunrise-sectorMs);
  // First half has not begun yet: do not attribute it to this sunrise.
  assert.equal(tithiStartBeforeSunrise(skyAt(first,sunrise+1),sunrise,tithiIndex,first),null);
  // Supplied day-partition half disagrees with the independent calculation.
  assert.equal(tithiStartBeforeSunrise(skyAt(second),sunrise,tithiIndex,first),null);
 }
 const broken={epoch:()=>({instant:{angle:()=>0}})};
 assert.equal(tithiStartBeforeSunrise(broken,sunrise,2,5),null);
 assert.equal(tithiStartBeforeSunrise(broken,sunrise,0,0),null); // clipped bracket
 assert.equal(tithiStartBeforeSunrise(broken,sunrise,30,60),null);
});

test("MC1.36 paksha-randhra ghati limits apply to both pakshas with exact tithi starts",()=>{
 const start=Date.UTC(2026,0,1);
 const rows=[3,5,7,8,11,13,18,20,22,23,26,28].map((index,i)=>({index,exactStart:start+i*100000}));
 const result=pakshaRandhraPeriods(rows);
 const expected=[8,9,14,25,10,5,8,9,14,25,10,5];
 assert.equal(result.unresolved,false);
 assert.deepEqual(result.periods.map(p=>p.ghatis),expected);
 result.periods.forEach((p,i)=>{
  assert.equal(p.start,rows[i].exactStart);
  assert.equal(p.end-p.start,expected[i]*24*60*1000);
 });
 assert.equal(pakshaRandhraPeriods([{index:3}]).unresolved,true);
 assert.throws(()=>pakshaRandhraPeriods(null),TypeError);
});

test("real Vishti rows carry complete or explicitly unresolved Bhadra research evidence",()=>{
 const engine=createMuhurtaEngine(options);
 let found=0,calculated=0,unresolved=0;
 for(let n=1;n<=12;n++){
  const date="2026-12-"+String(n).padStart(2,"0");
  const day=engine.day(date,{activity:"buy",includeMuhurtaCalendarEvidence:true});
  for(const row of day.rows){
   if(row.limbs.karanaName!=="विष्टि")continue;
   found++;
   assert.ok(row.bhadraResearch,"missing Bhadra evidence at "+date+" "+row.start);
   assert.ok(["calculated","partial","unresolved"].includes(row.bhadraResearch.status));
   if(row.bhadraResearch.status==="calculated"){
    calculated++;
    assert.equal(row.bhadraResearch.limbs.length,6);
    assert.equal(row.bhadraResearch.limbs[0].start,row.bhadraResearch.start);
    assert.equal(row.bhadraResearch.limbs.at(-1).end,row.bhadraResearch.end);
    assert.ok(["calculated","partial"].includes(row.bhadraResearch.ratnamala.status));
   }else unresolved++;
  }
 }
 assert.ok(found>0,"test range should include an actual Vishti Karana");
 assert.equal(found,calculated+unresolved);
});

test("MC1.36–39 interval evidence is opt-in and does not change normal day output",()=>{
 const engine=createMuhurtaEngine(options),date="2026-12-14";
 const ordinary=engine.day(date,{activity:"buy"});
 const research=engine.day(date,{activity:"buy",includeMuhurtaCalendarEvidence:true});
 assert.ok(ordinary.rows.every(r=>!Object.hasOwn(r,"dailyDefect")&&!Object.hasOwn(r,"pakshaRandhra")&&!Object.hasOwn(r,"mc132Buffer")));
 assert.ok(research.dailyDefects.length>0);
 assert.equal(research.dailyDefects[0].source,"MC 1.37–39");
 for(const row of research.rows){
  if(row.dailyDefect){
   assert.ok(row.start>=row.dailyDefect.start);
   assert.ok(row.end<=row.dailyDefect.end);
  }
  if(row.pakshaRandhra){
   assert.ok(row.start>=row.pakshaRandhra.start);
   assert.ok(row.end<=row.pakshaRandhra.end);
  }
 }
 assert.equal(research.publicationApproved,undefined);
});

test("MC1.44 Kashyapa Bhadra limbs scale proportionally to the full Vishti span",()=>{
 const start=Date.UTC(2026,0,1),duration=37*panchangaDefectConstants.ghatiMs+12345,end=start+duration;
 const segments=bhadraLimbPeriods({start,end});
 assert.deepEqual(segments.map(x=>x.limb),["mukha","kantha","vaksha","nabhi","kati","puccha"]);
 assert.deepEqual(segments.map(x=>x.weight),[5,1,11,4,6,3]);
 assert.deepEqual(segments.map(x=>x.result),["कार्यहानि","मृत्यु","निःस्वता","च्युति","उन्मत्तता","ध्रुव जय"]);
 assert.equal(segments[0].start,start);
 assert.equal(segments.at(-1).end,end);
 segments.forEach((p,i)=>{
  if(i)assert.equal(segments[i-1].end,p.start);
 });
 assert.equal(segments.reduce((n,p)=>n+(p.end-p.start),0),duration);
 assert.throws(()=>bhadraLimbPeriods({start,end:start}),RangeError);
});

test("MC1.44 Ratnamala prahara face and tail stay separate from Kashyapa limbs",()=>{
 const G=panchangaDefectConstants.ghatiMs,start=Date.UTC(2026,0,1),duration=60*G,end=start+duration;
 const halves={3:"later",7:"first",10:"later",14:"first",17:"later",21:"first",24:"later",28:"first"};
 const expected={
  3:[5,8],7:[2,1],10:[7,6],14:[4,3],17:[8,7],21:[3,2],24:[6,5],28:[1,4]
 };
 for(const [index,half] of Object.entries(halves)){
  const tithiIndex=Number(index),bhadraStart=half==="first"?start:start+duration/2;
  const bhadraEnd=half==="first"?start+duration/2:end;
  const r=ratnamalaBhadraFaceTail({tithiIndex,tithiStart:start,tithiEnd:end,bhadraStart,bhadraEnd});
  assert.equal(r.status,"calculated",String(tithiIndex));
  assert.deepEqual(r.periods.map(p=>p.ordinal),expected[tithiIndex]);
  assert.deepEqual(r.periods.map(p=>p.kind),["mukha","puccha"]);
  assert.deepEqual(r.periods.map(p=>p.end-p.start),[5*G,3*G]);
  assert.ok(r.periods.every(p=>p.start>=bhadraStart&&p.end<=bhadraEnd));
  assert.equal(r.interpretation,"Ratnamala profile; separate from Kashyapa limb proportions");
 }
 assert.equal(ratnamalaBhadraFaceTail({tithiIndex:1,tithiStart:start,tithiEnd:end,bhadraStart:start,bhadraEnd:start+duration/2}).status,"not-applicable");
 assert.equal(ratnamalaBhadraFaceTail({tithiIndex:3,tithiStart:start,tithiEnd:end,bhadraStart:start,bhadraEnd:start+duration/2}).status,"unresolved");
 const short=ratnamalaBhadraFaceTail({tithiIndex:3,tithiStart:start,tithiEnd:start+32*G,
  bhadraStart:start+16*G,bhadraEnd:start+32*G});
 assert.equal(short.status,"partial");
 assert.equal(short.periods[0].reason,"prahara-shorter-than-required-limb");
 assert.ok(short.periods.every(p=>p.start===null||p.end>p.start));

});


test("source matches remain blocked while universal MC1.32 event evidence is missing",()=>{
 const chart={start:0,end:1000,tithi:0,nakshatra:0,lagna:{rashi:2,navamshaRashi:2},grahas:sellChart,limbs:{tithi:1},calendar:{masa:{kind:"ordinary"},kshaya:false,vriddhi:false,mahapata:null},yoga:{barred:false},decision:{bhadra:{state:"absent"}}};
 const run=(rows,activity="buy")=>tradeCompositeDay({day:()=>({start:0,end:1000,weekday:1,rows})},"2026-12-14",{activity});
 const first=run([chart]);
 assert.equal(first.publicationApproved,false);
 assert.deepEqual(first.windows,[{start:0,end:1000}]);
 assert.deepEqual(first.generalResearch.windows,[]);
 assert.deepEqual(first.generalResearch.provisionalWindows,[]);
 assert.equal(first.generalResearch.rows[0].combinedStatus,"unavailable");
 assert.equal(first.generalResearch.rows[0].evaluatedCombinedStatus,"unavailable");
 assert.ok(first.generalResearch.rows[0].general.evidenceMissing.includes("mc1.32-event-buffer-evidence"));
 const mixed=run([{...chart,end:400},{...chart,start:400,end:600,yoga:{barred:true}},{...chart,start:600}]);
 assert.deepEqual(mixed.generalResearch.provisionalWindows,[]);
 const noEvidence=run([{...chart,calendar:null}]);
 assert.deepEqual(noEvidence.generalResearch.provisionalWindows,[]);
 assert.equal(noEvidence.generalResearch.rows[0].evaluatedCombinedStatus,"unavailable");
 const vipani=run([{...chart,grahas:shopChart}],"shop");
 assert.equal(vipani.rows[0].status,"matched");
 assert.ok(vipani.generalResearch.rows[0].general.scopeBlockers.includes("mc1.32-moon-vipani-reconciliation"));
 assert.deepEqual(vipani.generalResearch.provisionalWindows,[]);
 assert.ok(vipani.generalResearch.rows[0].general.evidenceMissing.includes("mc1.32-event-buffer-evidence"));
 assert.deepEqual(vipani.generalResearch.windows,[]);
 assert.equal(vipani.publicationApproved,false);
 const maleficMoon={...shopChart,moon:{...shopChart.moon,nature:"malefic"}};
 const strict=run([{...chart,grahas:maleficMoon}],"shop");
 assert.ok(strict.generalResearch.rows[0].general.scopeBlockers.includes("mc1.32-moon-vipani-reconciliation"));
 assert.ok(strict.generalResearch.rows[0].general.failed.includes("mc1.32-moon-in-lagna"));
 assert.deepEqual(strict.generalResearch.provisionalWindows,[]);
});

test("independent trade witnesses preserve original profiles and missing context",()=>{
 const ratna={profile:"ratnamala-vipani",lagna:2,grahas:{...shopChart,mercury:{...shopChart.mercury,house:1},rahu:{...shopChart.rahu,house:8},ketu:{...shopChart.ketu,house:2}}};
 const rr=tradeWitnessDecision(ratna);
 assert.equal(rr.observedStatus,"matched");
 assert.equal(rr.status,"unavailable");
 assert.equal(rr.publicationApproved,false);
 assert.ok(tradeDecision({...shop,grahas:ratna.grahas}).failed.includes("malefics-not-8-12"));
 assert.ok(tradeDecision({...shop,grahas:ratna.grahas}).failed.includes("remaining-benefics-2-10-11"));
 assert.ok(tradeWitnessDecision({...ratna,grahas:{...ratna.grahas,rahu:{...ratna.grahas.rahu,house:12},ketu:{...ratna.grahas.ketu,house:6}}}).failed.includes("malefics-not-12"));
 assert.ok(tradeWitnessDecision({...ratna,lagna:11}).failed.includes("aquarius-lagna"));
 assert.ok(tradeWitnessDecision({...ratna,grahas:null}).missing.includes("planetary-houses-and-nature"));
 for(let n=0;n<27;n++){
  const g=tradeWitnessDecision({profile:"muhurta-ganapati-vanijya",nakshatra:n});
  assert.equal(g.observedStatus==="matched",[0,3,4,7,11,12,13,16,20,25,26].includes(n));
  assert.notEqual(g.status,"matched");
 }
 const sripati={profile:"sripati-panya",lagna:2,grahas:sellChart};
 assert.equal(tradeWitnessDecision(sripati).observedStatus,"unavailable");
 assert.ok(tradeWitnessDecision(sripati).missing.includes("natal-reference-rashi"));
 assert.equal(tradeWitnessDecision({...sripati,birthReferenceRashi:5}).observedStatus,"matched");
 assert.equal(tradeWitnessDecision({...sripati,birthReferenceRashi:4}).observedStatus,"matched");
 assert.ok(tradeWitnessDecision({...sripati,birthReferenceRashi:2}).failed.includes("lagna-10-11-from-natal-reference"));
 assert.equal(tradeWitnessDecision({...sripati,birthReferenceRashi:5}).publicationApproved,false);
});
test("witness day preserves exact windows and never approves publication",()=>{
 const r={start:0,end:100,nakshatra:0};
 const day={start:0,end:300,rows:[r,{...r,start:100,end:200,nakshatra:1},{...r,start:200,end:300}]};
 const x=tradeWitnessDay(day,"muhurta-ganapati-vanijya");
 assert.deepEqual(x.observedWindows,[{start:0,end:100},{start:200,end:300}]);
 assert.equal(x.publicationApproved,false);
 assert.ok(x.rows.every(r=>r.status!=="matched"));
 assert.deepEqual(tradeWitnessDay({...day,end:400},"muhurta-ganapati-vanijya").observedWindows,[]);
});

test("Sripati day checks every natal reference independently across sign wrap and Aquarius",()=>{
 const profile="sripati-panya";
 const day={start:0,end:120,rows:Array.from({length:12},(_,i)=>({start:i*10,end:i*10+10,lagna:{rashi:i+1},grahas:sellChart}))};
 const control=tradeWitnessDay(day,profile);
 assert.deepEqual(control.observedWindows,[]);
 assert.ok(control.rows.every(r=>r.missing.includes("natal-reference-rashi")));
 for(let sign=1;sign<=12;sign++){
  const w=tradeWitnessDay(day,profile,{birthReferenceRashi:sign});
  assert.equal(w.birthReferenceRashi,sign);
  const allowed=[(sign+8)%12+1,(sign+9)%12+1].filter(x=>x!==11);
  for(const [i,row] of w.rows.entries()){
   assert.equal(row.observedStatus==="matched",allowed.includes(i+1));
   assert.notEqual(row.status,"matched");
   assert.equal(row.publicationApproved,false);
  }
  assert.equal(w.observedWindows.reduce((n,v)=>n+v.end-v.start,0),allowed.length*10);
 }
 assert.deepEqual(tradeWitnessDay(day,profile,{birthReferenceRashi:3}).observedWindows,[{start:0,end:10},{start:110,end:120}]);
 for(const bad of [0,13,1.5,"2",NaN])assert.throws(()=>tradeWitnessDay(day,profile,{birthReferenceRashi:bad}),RangeError);
 assert.throws(()=>tradeWitnessDay(day,"ratnamala-vipani",{birthReferenceRashi:2}),RangeError);
 assert.deepEqual(tradeWitnessDay({...day,rows:[null]},profile).observedWindows,[]);
});
