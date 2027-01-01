import test from "node:test";
import assert from "node:assert/strict";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
import {agricultureDailyReport} from "../krishi-panchang-core.mjs";
import {agricultureConditions} from "../agriculture-muhurta.mjs";
const date="2027-06-21",rise=new Date(date+"T06:00:00+05:30"),set=new Date(date+"T18:00:00+05:30"),mid=new Date(date+"T10:00:00+05:30");
const a={index:3,startTime:rise,endTime:mid},b={index:4,startTime:mid,endTime:set};
const report=(rows,d=date)=>agricultureDailyReport({sunrise:rise,sunset:set,nakshatras:rows},d);
test("actual transition separates prescription and source silence",()=>{
 const r=report([a,b]);assert.equal(r.status,"calculated");
 assert.deepEqual(r.rows.map(x=>[x.start,x.end,x.sowingStatus]),[[+rise,+mid,"prescribed"],[+mid,+set,"not-specified"]]);
});
test("one-minute gap stays unresolved; overlap and larger gap rejected",()=>{
 const r=report([a,{...b,startTime:new Date(+mid+60000)}]);
 assert.equal(r.status,"partial");assert.deepEqual(r.rows[1],{start:+mid,end:+mid+60000,nakshatra:null,general:null,sowingStatus:"unresolved"});
 for(const rows of [[a],[a,{...b,startTime:new Date(+mid+120000)}],[a,{...b,startTime:new Date(+mid-1)}],[a,{...b,index:5}]])assert.equal(report(rows).status,"unavailable");
});
test("weekday prohibition persists on every covered interval",()=>{
 const r=report([a,{...b,startTime:new Date(+mid+60000)}],"2027-06-22");
 assert.ok(r.rows.every(x=>x.sowingStatus==="prohibited"));
});
test("pinned real Panchang: three cities, seasonal dates, complete partition",()=>{
 let partial=0;
 for(const [lat,lon,el] of [[29.5828,80.2182,1650],[28.6139,77.209,216],[19.076,72.8777,14]])for(const d of ["2026-12-15","2027-06-21","2027-09-23","2028-04-14","2040-12-31"]){
  const p=getPanchangam(new Date(d+"T12:00:00+05:30"),new Observer(lat,lon,el),{timezoneOffset:330,calendarType:"purnimanta"});
  const r=agricultureDailyReport(p,d);
  assert.ok(["calculated","partial"].includes(r.status),d+" "+lat+" "+JSON.stringify(p.nakshatras));
  if(r.status==="partial")partial++;
  assert.equal(r.rows[0].start,+new Date(p.sunrise));assert.equal(r.rows.at(-1).end,+new Date(p.sunset));
  for(const [i,x] of r.rows.entries()){
   if(i)assert.equal(x.start,r.rows[i-1].end);
   if(x.nakshatra!==null)assert.equal(x.sowingStatus,agricultureConditions({nakshatra:x.nakshatra,weekday:r.weekday}).sowingStatus);
   else assert.equal(x.end-x.start,60000);
  }
 }
 console.log("real cases=15; minute-gap cases="+partial);
});
