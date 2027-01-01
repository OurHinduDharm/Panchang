import test from "node:test";
import assert from "node:assert/strict";
import {muhurtaSearchDates,selectedAgniDay,searchMuhurtaRange} from "../muhurta-range-search.mjs";
const bounds=date=>({sunrise:Date.parse(date+"T06:00:00+05:30"),sunset:Date.parse(date+"T18:00:00+05:30")});
const part=(start,end,index)=>[{start,end,index}];
function day(date,n=3){
 const {sunrise,sunset}=bounds(date);
 return selectedAgniDay({date,activity:"agni-hindi-seed",sunrise,sunset,intervals:{nakshatras:part(sunrise,sunset,n)}});
}
test("month/year/leap/week/custom boundaries",()=>{
 assert.equal(muhurtaSearchDates({mode:"month",date:"2028-02-14"}).count,29);
 assert.equal(muhurtaSearchDates({mode:"year",date:"2040-12-31"}).count,366);
 assert.deepEqual(muhurtaSearchDates({mode:"week",date:"2040-12-29"}),{from:"2040-12-29",to:"2040-12-31",count:3});
 assert.throws(()=>muhurtaSearchDates({mode:"day",date:"2027-02-29"}));
 assert.throws(()=>muhurtaSearchDates({mode:"custom",from:"2026-01-01",to:"2027-12-31"}));
 assert.throws(()=>muhurtaSearchDates({mode:"custom",from:"2027-01-02",to:"2027-01-01"}));
});
test("different day results: no match is not prohibition",()=>{
 assert.equal(day("2027-06-21").windows.length,1);
 assert.equal(day("2027-06-21",4).windows.length,0);
 assert.equal(day("2027-06-21",4).prohibited.length,0);
 assert.equal(day("2027-06-22").prohibited.length,1);
});
test("actual selected plough intersection",()=>{
 const date="2027-06-21",{sunrise,sunset}=bounds(date),mid=sunrise+3600000;
 const r=selectedAgniDay({date,activity:"agni-hindi-plough",sunrise,sunset,intervals:{
 nakshatras:part(sunrise,sunset,6),tithis:part(sunrise,sunset,1),lagnas:[{start:sunrise,end:mid,index:1},{start:mid,end:sunset,index:2}]}});
 assert.deepEqual(r.windows,[{start:mid,end:sunset,nakshatra:6,tithi:1,lagna:2}]);
 assert.throws(()=>selectedAgniDay({date,activity:"agni-hindi-seed",sunrise,sunset,intervals:{nakshatras:part(sunrise+60000,sunset,3)}}));
});
test("monthly/range search distinguishes unavailable, prohibited, no-match, match",async()=>{
 const a=await searchMuhurtaRange({range:{mode:"custom",from:"2027-06-21",to:"2027-06-24"},calculateDay:d=>d.endsWith("23")?null:day(d,d.endsWith("21")?4:3)});
 assert.equal(a.status,"partial");assert.deepEqual(a.days.map(x=>x.status),["no-match","prohibited-intervals","unavailable","matches"]);
 assert.equal(a.matches.length,1);assert.equal(a.prohibitions.length,1);assert.deepEqual(a.unavailableDates,["2027-06-23"]);
});
test("next match is never certified across an earlier unavailable date",async()=>{
 const range={mode:"week",date:"2027-06-21"},after=bounds("2027-06-21").sunset;
 const r=await searchMuhurtaRange({range,after,firstOnly:true,calculateDay:d=>d.endsWith("23")?null:day(d)});
 assert.equal(r.next,null);assert.equal(r.nextStatus,"unresolved");
 const a=await searchMuhurtaRange({range,after,firstOnly:true,calculateDay:d=>day(d)});
 assert.equal(a.next.date,"2027-06-23");assert.equal(a.next.phase,"upcoming");assert.equal(a.scanned,3);
});
test("cancel between days, no stale partial result",async()=>{
 const c=new AbortController();
 await assert.rejects(searchMuhurtaRange({range:{mode:"week",date:"2027-06-21"},signal:c.signal,calculateDay:d=>day(d),onProgress:()=>c.abort()}),{name:"AbortError"});
});
