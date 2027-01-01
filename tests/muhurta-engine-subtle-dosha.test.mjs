import test from "node:test";
import assert from "node:assert/strict";
import {ekargalaEvidence,lathaTarget,lathaEvidence,simhasthaEvidence,masaDagdhaEvidence,jamitraEvidence,solarLunarReliefEvidence} from "../muhurta-engine/subtle-dosha.mjs";
const g=(nakshatra,pada=1,abhijit=false)=>({nakshatra,pada,abhijit});
test("Ekargala: all yoga indices, inclusive count, 27/28 distinct and wrap",()=>{
 for(let y=1;y<=27;y++){
  const e=ekargalaEvidence({sun:g(21,3),moon:g(22,2),yoga:y});
  assert.equal(e.narada27.distance,2);assert.equal(e.chintamani28.distance,3);
  assert.equal(e.chintamani28.hit,[1,6,9,10,13,15,17,19].includes(y));
  assert.equal(e.narada27.hit,false);
 }
 const e=ekargalaEvidence({sun:g(27),moon:g(1),yoga:6});
 assert.equal(e.chintamani28.distance,2);assert.equal(e.narada27.distance,2);
 assert.equal(ekargalaEvidence({sun:g(21,3),moon:g(21,4,true),yoga:6}).chintamani28.distance,2);
 assert.equal(ekargalaEvidence({sun:g(21,4,true),moon:g(22,1,true),yoga:6}).chintamani28.distance,1);
 assert.throws(()=>ekargalaEvidence({sun:g(1),moon:g(1,1,true),yoga:6}));
});
test("Latha: all graha directions and all 27 starts; same pada only",()=>{
 const offsets={sun:11,saturn:7,jupiter:5,mars:2,mercury:-6,rahu:-8,moon:-21,venus:-4};
 for(const [id,d] of Object.entries(offsets))for(let n=1;n<=27;n++)
  assert.equal(lathaTarget(id,n),(n-1+d+27)%27+1);
 const grahas=Object.fromEntries(Object.keys(offsets).map(id=>[id,g(1)]));
 grahas.moon=g(12);
 assert.ok(lathaEvidence(grahas).matched.includes("sun"));
 grahas.moon.pada=2;
 assert.ok(!lathaEvidence(grahas).matched.includes("sun"));
 assert.throws(()=>lathaTarget("ketu",1));
});
test("Simhastha five padas and Leo navamsha are distinct; no regional verdict",()=>{
 const f=(rashi,nakshatra,pada,navamsha,sun=1)=>simhasthaEvidence({sun:{rashi:sun},jupiter:{rashi,nakshatra,pada,navamsha}});
 assert.equal(f(5,10,1,1).firstFivePadas,true);
 assert.equal(f(5,10,4,4).leoNavamsha,false);
 assert.equal(f(5,11,1,5).leoNavamsha,true);
 assert.equal(f(5,11,2,6).firstFivePadas,false);
 assert.equal(f(6,12,3,10).leo,false);
 assert.equal(f(10,21,2,11).capricorn,true);
 assert.equal(f(5,10,1,1,2).ariesSun,false);
 assert.equal(f(5,10,1,1).region,"not-adjudicated");
});

test("Masa dagdha: twelve solar signs and both pakshas",()=>{
 const expected=[6,4,8,6,10,8,12,10,2,12,4,2];
 for(let sign=1;sign<=12;sign++)for(let t=1;t<=30;t++){
  const e=masaDagdhaEvidence(sign,t);
  assert.equal(e.hit,(t-1)%15+1===expected[sign-1]);
 }
});
test("Jamitra distinguishes seventh sign from the 55th navamsha, including wrap",()=>{
 const graha=q=>({rashi:Math.floor(q/9)+1,nakshatra:Math.floor(q/4)+1,pada:q%4+1});
 for(let q=0;q<108;q++){
  const opposite=(q+54)%108,other=(opposite%9===8?opposite-1:opposite+1);
  const moon=graha(q),lagna={rashi:moon.rashi,navamshaPart:q%9+1};
  const e=jamitraEvidence({moon,mars:graha(opposite),jupiter:graha(other)},lagna);
  assert.deepEqual(e.moonSeventh,["mars","jupiter"]);
  assert.deepEqual(e.lagnaSeventh,["mars","jupiter"]);
  assert.deepEqual(e.moonExactNavamsha,["mars"]);
  assert.deepEqual(e.lagnaExactNavamsha,["mars"]);
 }
 assert.equal(jamitraEvidence({moon:graha(0)},{rashi:1}).lagnaExactNavamsha,null);
});
test("MC 6.68 relief evidence, no global override",()=>{
 const f=(s,m)=>solarLunarReliefEvidence({sun:{rashi:s},moon:{rashi:m}});
 assert.equal(f(1,2).bothSupported,true);
 assert.equal(f(5,4).bothSupported,true);
 assert.equal(f(1,8).bothSupported,false);
 assert.equal(f(7,2).bothSupported,false);
 assert.equal(f(1,2).scope,"candidate-relief-only");
});
