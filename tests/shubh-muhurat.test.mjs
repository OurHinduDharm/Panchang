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

import {stepMuhurtaDay,stepMahapataMonth,todayInIndia,formatMuhurtaDate,formatMahapataMonth} from "../shubh-muhurat-date-nav.mjs";
test("day navigation respects leap days, year boundaries, IST midnight and range",()=>{
 assert.equal(stepMuhurtaDay("2028-02-28",1),"2028-02-29");
 assert.equal(stepMuhurtaDay("2028-03-01",-1),"2028-02-29");
 assert.equal(stepMuhurtaDay("2027-01-01",-1),"2026-12-31");
 assert.equal(stepMuhurtaDay("2026-01-01",-1),null);
 assert.equal(stepMuhurtaDay("2040-12-31",1),null);
 assert.equal(stepMuhurtaDay("2027-02-29",1),null);
 assert.equal(todayInIndia(new Date("2026-12-13T18:30:00Z")),"2026-12-14");
 assert.match(formatMuhurtaDate("2026-12-14"),/सोमवार.*14.*दिस[ंम्]+बर.*2026/);
});
test("Mahapata navigation is monthly and respects its shorter approved range",()=>{
 assert.deepEqual(stepMahapataMonth(2026,12,1),{year:2027,month:1});
 assert.deepEqual(stepMahapataMonth(2027,1,-1),{year:2026,month:12});
 assert.equal(stepMahapataMonth(2026,1,-1),null);
 assert.deepEqual(stepMahapataMonth(2030,12,1),{year:2031,month:1});
 assert.equal(stepMahapataMonth(2050,12,1),null);
 assert.deepEqual(stepMahapataMonth(2031,1,0),{year:2031,month:1});
 assert.equal(stepMahapataMonth(2051,1,0),null);
 assert.match(formatMahapataMonth(2026,12),/दिस[ंम्]+बर.*2026/);
});
