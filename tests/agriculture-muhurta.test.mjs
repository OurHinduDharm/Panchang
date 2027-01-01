import test from "node:test";
import assert from "node:assert/strict";
import {agricultureConditions,agricultureDayWindows} from "../agriculture-muhurta.mjs";
test("source sets, every nakshatra and weekday",()=>{
 const expectedGeneral=[3,4,6,7,11,12,14,18,20,21,25],expectedSowing=[2,3,11,12,16,17,20,25,26];
 for(let n=0;n<27;n++)for(let w=0;w<7;w++){
  const a=agricultureConditions({nakshatra:n,weekday:w});
  assert.equal(a.general,expectedGeneral.includes(n));assert.equal(a.sowing,expectedSowing.includes(n)&&![2,6].includes(w));
 }
});
test("ploughing criteria are conjunctive, with both pakshas and missing inputs",()=>{
 const a={nakshatra:6,weekday:1,tithi:1,lagna:2};
 assert.equal(agricultureConditions(a).ploughing,"matches");
 assert.equal(agricultureConditions({...a,tithi:16}).ploughing,"matches");
 assert.equal(agricultureConditions({...a,lagna:null}).ploughing,"incomplete");
 for(const patch of [{nakshatra:0},{weekday:2},{tithi:3},{lagna:1}])assert.equal(agricultureConditions({...a,...patch}).ploughing,"excluded");
 assert.throws(()=>agricultureConditions({...a,nakshatra:27}));
});
test("daylight clips at actual transition; no missing or overlapping windows",()=>{
 const sunrise=new Date("2027-06-21T06:00:00+05:30"),sunset=new Date("2027-06-21T18:00:00+05:30"),mid=new Date("2027-06-21T10:00:00+05:30");
 const a={index:3,startTime:new Date(+sunrise-3600000),endTime:mid},b={index:4,startTime:mid,endTime:new Date(+sunset+3600000)};
 const ctx={sunrise,sunset,nakshatras:[a,b],weekday:1},r=agricultureDayWindows(ctx);
 assert.equal(r.status,"calculated");assert.equal(r.general.length,2);assert.deepEqual(r.sowing,[{start:+sunrise,end:+mid,nakshatra:3}]);
 assert.equal(agricultureDayWindows({...ctx,weekday:2}).sowing.length,0);
 for(const rows of [[a],[a,{...b,startTime:new Date(+mid+1)}],[a,{...b,startTime:new Date(+mid-1)}],[a,{...b,index:5}]])assert.equal(agricultureDayWindows({...ctx,nakshatras:rows}).status,"unavailable");
});

test("explicit prohibition is distinct from no prescription",()=>{
 for(let n=0;n<27;n++)for(let w=0;w<7;w++){
  const a=agricultureConditions({nakshatra:n,weekday:w});
  assert.equal(a.sowingStatus,[2,6].includes(w)?"prohibited":a.sowing?"prescribed":"not-specified");
 }
 const sunrise=new Date("2027-06-21T06:00:00+05:30"),sunset=new Date("2027-06-21T18:00:00+05:30");
 const nakshatras=[{index:0,startTime:sunrise,endTime:sunset}];
 assert.equal(agricultureDayWindows({sunrise,sunset,nakshatras,weekday:2}).sowingProhibited.length,1);
 assert.equal(agricultureDayWindows({sunrise,sunset,nakshatras,weekday:1}).sowingUnspecified.length,1);
});
