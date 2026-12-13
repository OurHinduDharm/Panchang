import test from "node:test";
import assert from "node:assert/strict";
import {dailyMuhurtaWindows} from "../shubh-muhurat-core.mjs";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
const date="2026-12-16",rise=new Date(date+"T06:00:00+05:30"),set=new Date(date+"T18:00:00+05:30"),next=new Date("2026-12-17T06:00:00+05:30");
test("no fabricated windows and Wednesday rule",()=>{
 const r=dailyMuhurtaWindows({sunrise:rise,sunset:set,abhijitMuhurta:{start:new Date(+rise+5*3600000),end:new Date(+rise+7*3600000)}},{sunrise:next},date);
 assert.equal(r.rows[0].status,"wednesday");assert.equal(r.rows[1].window,null);assert.equal(r.day,null);assert.equal(r.night,null);
 assert.throws(()=>dailyMuhurtaWindows({sunrise:null,sunset:set},{sunrise:next},date));
});
test("real library across three cities and three dates",()=>{
 for(const [lat,lon,el] of [[29.5828,80.2182,1650],[28.6139,77.209,216],[19.076,72.8777,14]])for(const d of ["2026-12-16","2027-06-21","2040-12-31"]){
  const obs=new Observer(lat,lon,el),a=new Date(d+"T12:00:00+05:30"),opts={timezoneOffset:330,calendarType:"purnimanta"};
  const p=getPanchangam(a,obs,opts),n=getPanchangam(new Date(+a+86400000),obs,opts),r=dailyMuhurtaWindows(p,n,d);
  assert.ok(r.rows.slice(1).every(v=>v.window));assert.equal(r.day?.length,8);assert.equal(r.night?.length,8);
 }
});
