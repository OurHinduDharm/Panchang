import test from "node:test";
import assert from "node:assert/strict";
import {searchWeddingNights} from "../scripts/wedding-night-research.mjs";
const day=(date,rows)=>({date,activity:"vivaha",sunrise:0,sunset:100,nextSunrise:300,rows});
const r=(start,end,status,pending=[])=>({start,end,decision:{status,pending,missing:status==="unresolved"?["personal-context"]:[],failed:status==="excluded"?["rule"]:[]}});
test("night retains after-midnight intervals and pending scope without reporting them as approved",async()=>{
 const d=day("2027-01-01",[r(0,100,"excluded"),r(100,220,"matched",["source"]),r(220,300,"matched",["source"])]);
 const o=await searchWeddingNights({dates:[d.date],calculateDay:()=>d});
 assert.deepEqual(o.matches,[{date:d.date,start:100,end:300,pending:["source"],missing:[],publicationApproved:false}]);
});
test("unknown before a candidate blocks next, malformed and gaps become unavailable",async()=>{
 const d=day("2027-01-01",[r(0,100,"excluded"),r(100,160,"unresolved"),r(160,300,"matched")]);
 const o=await searchWeddingNights({dates:[d.date],calculateDay:()=>d,firstOnly:true,after:0});
 assert.equal(o.nextStatus,"unresolved");assert.equal(o.next,null);
 assert.deepEqual(o.unresolved[0].missing,["personal-context"]);
 const bad=day(d.date,[r(0,100,"excluded"),r(110,300,"matched")]);
 assert.deepEqual((await searchWeddingNights({dates:[d.date],calculateDay:()=>bad})).unavailableDates,[d.date]);
});
test("inconsistent matched status is unavailable and cancellation is propagated",async()=>{
 const date="2027-01-01";
 const bad=r(100,300,"matched");bad.decision.missing=["birth-rashi"];
 const d=day(date,[r(0,100,"excluded"),bad]);
 assert.deepEqual((await searchWeddingNights({dates:[date],calculateDay:()=>d})).unavailableDates,[date]);
 const controller=new AbortController();controller.abort();
 await assert.rejects(searchWeddingNights({dates:[date],calculateDay:()=>d,signal:controller.signal}),{name:"AbortError"});
});
test("rejects missing threshold, malformed dates and nonconsecutive dates",async()=>{
 for(const x of [{dates:["2027-01-01"],firstOnly:true},{dates:["2027-02-30"]},{dates:["2027-01-01","2027-01-03"]}])
  await assert.rejects(searchWeddingNights({...x,calculateDay:()=>null}));
});
