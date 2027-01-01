import test from "node:test";
import assert from "node:assert/strict";
import {createMuhurtaEngine,tradeInputs} from "../muhurta-engine/index.mjs";
import {ABHIJIT_END,inAbhijit} from "../muhurta-engine/astronomy.mjs";
import {sunBala} from "../muhurta-engine/personal.mjs";
import {durmuhurta,panchaShalaka,saptaShalaka,marriageWeekdayTithi,marriageHarishayana} from "../muhurta-engine/vivaha.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

const engine=createMuhurtaEngine(options);

test("abhijit arc and trade input split at the end inside Shravana",()=>{
  const start=83*360/108;
  assert.equal(inAbhijit(start-1e-9),false);
  assert.equal(inAbhijit(start),true);
  assert.equal(inAbhijit(ABHIJIT_END-1e-9),true);
  assert.equal(inAbhijit(ABHIJIT_END),false);
  const day=engine.day("2026-12-13",{activity:"buy"});
  const input=tradeInputs(day);
  const i=input.charts.findIndex((x,i,a)=>i&&a[i-1].abhijit&&!x.abhijit);
  assert.ok(i>0);
  const t=input.charts[i].start;
  for(const ms of [t-1,t]){
    const {grahas:{moon}}=engine.at(ms,{detail:false});
    assert.equal(moon.abhijit,ms<t);
    assert.equal(moon.nakshatra,22);
    assert.equal(moon.pada,1);
  }
});
test("different shalakas, opposite quarters for benefics, whole star for malefics",()=>{
  const moon={nakshatra:17,pada:1};
  const jupiter={nakshatra:2,pada:3,nature:"benefic"};
  const saturn={nakshatra:9,pada:1,nature:"malefic"};
  const g={moon,jupiter,saturn};
  assert.deepEqual(panchaShalaka(g).clearPada,["jupiter"]);
  assert.deepEqual(saptaShalaka(g).blocked,["saturn"]);
  jupiter.pada=4;
  assert.deepEqual(panchaShalaka(g).blocked,["jupiter"]);
  moon.nakshatra=4;jupiter.abhijit=true;
  assert.deepEqual(panchaShalaka(g).uncertain,["jupiter"]);
  const opposite=n=>saptaShalaka({moon:{nakshatra:n,abhijit:n===28}}).opposite;
  for(let n=1;n<=28;n++)assert.equal(opposite(opposite(n)),n);
});
test("groom solar vedha exempts Saturn in direct and reverse direction",()=>{
  const g={sun:{rashi:6},saturn:{rashi:12}};
  assert.equal(sunBala(1,g).status,"favorable");
  g.venus={rashi:12};
  assert.equal(sunBala(1,g).status,"unfavorable");
  g.sun.rashi=12;g.saturn.rashi=6;
  assert.equal(sunBala(1,g).status,"unfavorable");
  g.venus.rashi=6;
  assert.equal(sunBala(1,g).status,"favorable");
});
test("separate parties, day/night 15ths and weekday decisions",()=>{
  const bounds={sunrise:0,sunset:1500,nextSunrise:4500};
  assert.deepEqual(durmuhurta(bounds,2),[{start:300,end:400,ordinal:4,night:false},
    {start:2700,end:2900,ordinal:7,night:true}]);
  assert.equal(durmuhurta(bounds,3)[0].ordinal,8);
  const request={activity:"vivaha",bride:{rashi:1},groom:{rashi:5}};
  const day=engine.day("2026-12-15",request);
  assert.ok(day.rows.every(r=>r.decision.failed.includes("vivaha-tuesday")));
  for(const r of day.rows){
    assert.equal(r.decision.personal.chandra.house,r.grahas.moon.rashi);
    assert.equal(r.decision.groom.chandra.house,(r.grahas.moon.rashi+7)%12+1);
    assert.equal(r.decision.failed.includes("durmuhurta"),day.durmuhurtas.some(m=>m.start<=r.start&&m.end>r.start));
  }
  const missing=engine.day("2026-12-14",{activity:"vivaha",bride:{rashi:1}});
  assert.ok(missing.rows.every(r=>r.decision.missing.includes("groom-sun")));
  assert.equal(missing.windows.length,0);
});


test("subtle evidence accompanies actual marriage intervals without invented veto",()=>{
 const day=engine.day("2026-12-15",{activity:"vivaha",bride:{rashi:1},groom:{rashi:5}});
 for(const r of day.rows){
  const e=r.decision.subtleDosha;
  assert.equal(e.ekargala.yoga,r.limbs.yoga);
  assert.equal(e.latha.targets.length,8);
  assert.equal(e.simhastha.leo,r.grahas.jupiter.rashi===5);
  assert.equal(e.simhastha.region,"not-adjudicated");
  assert.ok(!r.decision.failed.some(k=>/^(ekargala|latha|simhastha)-/.test(k)));
 }
});

test("2027 marriage intervals retain exact new evidence and independent exclusions",()=>{
 const day=engine.day("2027-07-01",{activity:"vivaha",bride:{rashi:1},groom:{rashi:5}});
 assert.ok(day.rows.length>0);
 const expected=[6,4,8,6,10,8,12,10,2,12,4,2];
 for(const r of day.rows){
  const e=r.decision.subtleDosha;
  assert.equal(e.masaDagdha.hit,(r.limbs.tithi-1)%15+1===expected[r.grahas.sun.rashi-1]);
  assert.ok(Array.isArray(e.jamitra.lagnaExactNavamsha));
  assert.equal(e.solarLunarRelief.scope,"candidate-relief-only");
  assert.ok(!r.decision.failed.some(k=>/^(masa-dagdha|jamitra|solar-lunar-relief)-/.test(k)));
  for(const body of e.jamitra.lagnaExactNavamsha)
   assert.ok(e.jamitra.lagnaSeventh.includes(body));
 }
 // The row edges, not midnight samples, supply the exact navamsha.
 for(const r of [day.rows[0],day.rows[Math.floor(day.rows.length/2)],day.rows.at(-1)]){
  const end=engine.at(r.end-1,{detail:false});
  assert.equal(end.lagna.navamshaRashi,r.lagna.navamshaRashi);
  assert.equal(end.limbs.tithi,r.limbs.tithi);
 }
});

test("Nirnayasagar commentary distinguishes Sunday Trayodashi and Saturday Dvadashi",()=>{
  for(const offset of [0,15]){
    assert.deepEqual(marriageWeekdayTithi(0,11+offset),{grade:"intermediate",pradosha:false});
    assert.deepEqual(marriageWeekdayTithi(0,12+offset),{grade:"intermediate",pradosha:true});
    assert.deepEqual(marriageWeekdayTithi(6,11+offset),{grade:"intermediate",pradosha:true});
    assert.deepEqual(marriageWeekdayTithi(6,12+offset),{grade:"intermediate",pradosha:false});
  }
  assert.equal(marriageWeekdayTithi(2,11).grade,"excluded");
  assert.equal(marriageWeekdayTithi(1,12).pradosha,false);
  assert.throws(()=>marriageWeekdayTithi(7,11));
  assert.throws(()=>marriageWeekdayTithi(0,30));
  const day=engine.day("2027-04-18",{activity:"vivaha"});
  assert.ok(day.rows.length);
  for(const r of day.rows){
    assert.equal(r.decision.failed.includes("vivaha-weekday-tithi-pradosha"),marriageWeekdayTithi(r.weekday,r.tithi).pradosha);
    assert.ok(!r.decision.missing.includes("intermediate-weekday-tithi-reading"));
  }
});

test("Purnimanta Harishayana boundaries retain Ashadha Krishna before the Shukla start",()=>{
 const state=(month,tithi,kind="ordinary")=>marriageHarishayana({month,kind},tithi);
 assert.equal(state("ashadha",9),"outside");
 assert.equal(state("ashadha",10),"barred");
 assert.equal(state("ashadha",14),"barred");
 assert.equal(state("ashadha",15),"outside");
 assert.equal(state("ashadha",29),"outside");
 for(const month of ["shravana","bhadrapada","ashvina"]){
  for(const tithi of [0,14,15,29])assert.equal(state(month,tithi),"barred");
 }
 for(const tithi of [0,9,15,29])assert.equal(state("kartika",tithi),"barred");
 assert.equal(state("kartika",10),"devotthana-unresolved");
 assert.equal(state("kartika",11),"outside");
 assert.equal(state("margashirsha",0),"outside");
 assert.equal(state("ashadha",10,"adhika"),"unresolved");
 assert.equal(state(null,10),"unresolved");
 assert.throws(()=>state("kartika",30));
});
test("ordinary seasonal result accompanies every calculated marriage row",()=>{
 for(const date of ["2027-07-01","2027-07-20","2027-11-10","2027-11-20"]){
  const day=engine.day(date,{activity:"vivaha"});
  assert.ok(day.rows.length);
  for(const r of day.rows){
   const expected=marriageHarishayana(r.calendar.masa,r.tithi);
   assert.equal(r.decision.harishayana,expected);
   assert.equal(r.decision.failed.includes("vivaha-harishayana"),expected==="barred");
   assert.equal(r.decision.missing.includes("vivaha-harishayana-boundary"),!["outside","barred"].includes(expected));
  }
 }
});
