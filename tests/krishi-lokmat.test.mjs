import test from "node:test";
import assert from "node:assert/strict";
import {folkDay} from "../krishi-lokmat.mjs";
import {searchMuhurtaRange} from "../muhurta-range-search.mjs";
import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
const part=(index,start=0,end=100)=>({index,start,end});
const day={sunrise:0,sunset:100};
const bhado=(tithis,nakshatras,masa={index:5,isAdhika:false})=>folkDay({...day,activity:"folkBhado",intervals:{tithis,nakshatras},masa});
test("Ardra is solar, never the monthly Moon transit",()=>{
 const calc=(sun,moon)=>folkDay({...day,activity:"folkArdra",intervals:{sunNakshatras:[part(sun)],nakshatras:[part(moon)]}});
 assert.deepEqual(calc(4,5).windows,[]);
 assert.equal(calc(5,4).windows[0].solar,true);
 assert.deepEqual(calc(6,5).prohibited,[]);
});
test("Shukla Shashthi and Anuradha intersect only during their common part",()=>{
 assert.deepEqual(bhado([part(4,0,30),part(5,30)],[part(16,0,70),part(17,70)]).windows,[{start:30,end:70,tithi:5,nakshatra:16}]);
 assert.deepEqual(bhado([part(5,0,50),part(6,50)],[part(15,0,50),part(16,50)]).windows,[]);
});
test("wrong fortnight, month and intercalary month are not prohibitions",()=>{
 for(const d of [bhado([part(20)],[part(16)]),bhado([part(5)],[part(16)],{index:4,isAdhika:false}),bhado([part(5)],[part(16)],{index:5,isAdhika:true})]){
  assert.deepEqual(d.windows,[]);assert.deepEqual(d.prohibited,[]);
 }
});
test("incomplete calculation stays unavailable",()=>{
 for(const d of [bhado([part(5)],[part(16)],null),bhado([part(5,1)],[part(16)]),bhado([part(5)],[part(27)]),folkDay({...day,activity:"folkArdra",intervals:{nakshatras:[part(5)]}})])assert.equal(d,null);
});
test("transition inside daylight works with existing range and next search",async()=>{
 const date="2027-06-22",sunrise=Date.parse(date+"T06:00:00+05:30"),sunset=sunrise+43200000;
 const sunNakshatras=forwardAngleIntervals({start:sunrise,end:sunset,divisions:27,angleAt:t=>66.5+(t-sunrise)/86400000});
 const calculateDay=()=>folkDay({activity:"folkArdra",sunrise,sunset,intervals:{sunNakshatras}});
 const r=await searchMuhurtaRange({range:{mode:"day",date},calculateDay,firstOnly:true,after:sunrise});
 assert.equal(r.next.phase,"upcoming");assert.ok(Math.abs(r.next.start-sunrise-14400000)<=1);
 assert.equal(r.next.end,sunset);
});
