import test from "node:test";
import assert from "node:assert/strict";
import {joinPartitions,movingPadaIntervals,yogaCutoff} from "../muhurta-engine/transitions.mjs";
import {phaseIntervals,ageDays} from "../muhurta-engine/visibility.mjs";
import {createMuhurtaEngine,tradeInputs} from "../muhurta-engine/index.mjs";
import {DAY} from "../muhurta-engine/astronomy.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

const engine=createMuhurtaEngine(options);
test("retrograde through zero, return at station, gaps and overlap",()=>{
  const hour=3600000;
  const decreasing=movingPadaIntervals({start:0,end:hour,angleAt:t=>((hour/2-t)/hour+360)%360});
  assert.deepEqual(decreasing.map(r=>r.index),[0,107]);
  assert.equal(decreasing[1].start,hour/2+1);
  // Both endpoints have the same sector. A single bisection would miss both crossings.
  const roundTrip=movingPadaIntervals({start:0,end:hour+1,angleAt:t=>30-.0001+.001*(t/hour-.5)**2});
  assert.deepEqual(roundTrip.map(r=>r.index),[9,8,9]);
  for(const start of [4,6])assert.throws(()=>joinPartitions(0,10,{a:[{start:0,end:5},{start,end:10}]}));
  assert.throws(()=>movingPadaIntervals({start:0,end:hour,angleAt:()=>NaN}));
});
test("yoga cutoffs use full intervals and different initial ghatis",()=>{
  for(const [i,n] of [[0,3],[5,6],[8,5],[9,6],[12,9],[14,3]]){
    assert.equal(yogaCutoff(i,0,DAY),n*24*60000);
  }
  assert.equal(yogaCutoff(18,100,301),201);
  for(const i of [16,26])assert.equal(yogaCutoff(i,1,333),333);
  assert.equal(yogaCutoff(1,17,100),17);
  const p=engine.day("2026-12-14",{activity:"buy"});
  const first=p.parts.yoga[0];
  assert.equal(first.index,12);
  assert.ok(first.cutoff<p.start&&!first.barred);
});
test("directional phases, crossing year and no interpolation through conflicting events",()=>{
  const e=(event,branch,d)=>({body:"Venus",event,branch,utcMilliseconds:d*DAY});
  const list=[e("Udaya","rise",0),e("Asta","rise",80),e("Udaya","set",128),e("Asta","set",260)];
  assert.deepEqual(list.map(ageDays),[3,15,10,5]);
  assert.equal(ageDays({...list[0],body:"Jupiter"}),15);
  assert.deepEqual(phaseIntervals(list,"Venus",0,260*DAY).map(p=>[p.phase,p.end/DAY]),
    [["bala",3],["visible",65],["vriddha",80],["asta",128],["bala",138],["visible",255],["vriddha",260]]);
  assert.equal(phaseIntervals([],"Jupiter",1,2)[0].phase,"unknown");
  assert.equal(phaseIntervals([list[0],list[2]],"Venus",1,2)[0].phase,"unknown");
  assert.throws(()=>ageDays(e("Udaya","",0)));
  const january=engine.day("2026-01-02",{activity:"buy"});
  assert.ok(january.rows.every(r=>r.shukraPhase==="asta"));
  const venus=january.parts.Venus[1].start;
  assert.ok(january.rows.some(r=>r.start===venus),"visibility must not overwrite Venus navamsha");
  const oct=engine.day("2026-10-12",{activity:"buy"});
  assert.deepEqual(oct.phases.Venus.map(r=>r.phase),["vriddha","asta"]);
  assert.ok(oct.rows.some(r=>r.start===oct.phases.Venus[1].start));
});
test("half-open day partitions and trade adapter keep every chart transition",()=>{
  for(const date of ["2026-01-02","2033-07-23","2040-12-31"]){
    const day=engine.day(date,{activity:"buy"});
    const input=tradeInputs(day);
    assert.equal(input.charts.length,input.panchanga.length);
    assert.equal(day.rows[0].start,day.sunrise);
    assert.equal(day.rows.at(-1).end,day.nextSunrise);
    for(const [i,r] of day.rows.entries()){
      const atEnd=engine.at(r.end-1,{detail:false});
      assert.deepEqual(atEnd.grahas,r.grahas);
      assert.deepEqual(atEnd.limbs,r.limbs);
      assert.equal(atEnd.lagna.rashi,r.lagna.rashi);
      assert.equal(r.weekday,day.weekday);
      if(i)assert.equal(day.rows[i-1].end,r.start);
      assert.ok(r.start<r.end);
    }
  }
});
test("reject unavailable location and invalid date or task",()=>{
  assert.throws(()=>engine.day("2041-01-01",{activity:"buy"}));
  assert.throws(()=>engine.day("2026-02-29",{activity:"buy"}));
  assert.throws(()=>engine.day("2026-01-01",{activity:"unregistered"}));
  const incomplete=createMuhurtaEngine({...options,observer:{...options.observer,elevation:null}});
  assert.throws(()=>incomplete.day("2026-01-01",{activity:"buy"}));
});

test("optional D1, 2, 3, 9, 12 and unequal D30 rows remain constant for the ascendant and all nine grahas",()=>{
  const day=engine.day("2026-12-14",{activity:"buy",shadvarga:true});
  // D9 and D12 share 36 edges. D30 contributes 12 independent edges.
  assert.ok(day.rows.length>=108+144-36+12);
  const counts={D1:0,D2:0,D3:0,D9:0,D12:0,D30:0};
  let prev;
  for(const row of day.rows){
    const vars=row.shadvarga;
    assert.equal(Object.keys(vars).length,10);
    const last=engine.at(row.end-1,{withVargas:true,detail:false});
    assert.deepEqual(vars,last.shadvarga);
    if(prev)for(const k of Object.keys(counts))if(vars.lagna[k]!==prev[k])counts[k]++;
    prev=vars.lagna;
  }
  for(const [key,n] of Object.entries({D1:12,D2:12,D3:36,D9:108,D12:144,D30:60}))
    assert.ok(Math.abs(counts[key]-n)<=2,key+" "+counts[key]);
});
