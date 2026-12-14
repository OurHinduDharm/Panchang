import test from "node:test";
import assert from "node:assert/strict";
import {createMuhurtaEngine} from "../muhurta-engine/index.mjs";
import {doorConditions,kalashaChakra} from "../muhurta-engine/entry.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

test("door tithi, direction of Sun and extra stars for a restored house",()=>{
  for(const [facing,star,extra,first,last,tithi] of [
    ["E",3,7,8,12,5],["S",13,14,5,9,6],["W",20,null,2,6,7],["N",26,23,11,3,8]
  ]){
    const check=(n=star,t=tithi,s=first,restored=false)=>doorConditions(facing,restored,n,t-1,s);
    assert.deepEqual(check(),{star:true,tithi:true,sunLeft:true});
    assert.ok(check(star,tithi+15,last).sunLeft);
    assert.ok(!check(star,tithi,last%12+1).sunLeft);
    assert.ok(!check(star,tithi+1).tithi);
    if(extra!==null){
      assert.equal(check(extra).star,false);
      assert.equal(check(extra,tithi,first,true).star,true);
    }
  }
  assert.equal(doorConditions("E",true,3,29,8).tithi,false);
  assert.throws(()=>doorConditions("NE",false,4,4,10));
});
test("kalasha chakra uses all 27 inclusive positions including wrap",()=>{
  for(let sun=0;sun<27;sun++){
    for(let i=1;i<=27;i++){
      const result=kalashaChakra(sun,(sun+i-1)%27);
      assert.equal(result.count,i);
      assert.equal(result.favorable,(i>=6&&i<=13)||i>=22);
    }
  }
});
test("entry uses actual D9, door, natal eighths and unoccupied fourth/eighth",()=>{
  const engine=createMuhurtaEngine(options);
  const activity="grihapraveshaNew";
  const unknown=engine.day("2027-03-04",{activity});
  assert.ok(!unknown.windows.length&&unknown.rows.every(r=>r.decision.missing.includes("outward-door-direction")));
  const result=engine.day("2027-03-04",{activity,facing:"E",birth:{lagna:1,rashi:2}});
  assert.ok(result.parts.lagnaPada.length>=108);
  for(const r of result.rows){
    const end=engine.at(r.end-1,{detail:false});
    assert.equal(r.lagna.navamshaRashi,end.lagna.navamshaRashi);
    const {failed,pending}=r.decision;
    assert.equal(failed.includes("eighth-from-lagna"),r.lagna.rashi===8);
    assert.equal(failed.includes("eighth-from-rashi"),r.lagna.rashi===9);
    for(const house of [4,8])assert.equal(failed.includes("occupied-"+house),
      Object.values(end.grahas).some(p=>p.house===house));
    assert.ok(!pending.includes("house-4-8-purity"));
    assert.ok(pending.includes("bhakuta"));
  }
});
