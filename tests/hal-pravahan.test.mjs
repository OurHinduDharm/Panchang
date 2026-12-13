import test from "node:test";
import assert from "node:assert/strict";
import * as astronomy from "astronomy-engine";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {calculateLagna} from "../muhurta-lagna-geometry.mjs";
import {lagnaIntervals,halPravahanReport,createMuhurtaLagnaAt} from "../hal-pravahan.mjs";
test("Swiss geometry reference from Kundli",()=>{
 const a=calculateLagna({greenwichApparentSiderealDegrees:0,longitude:0,latitude:29.5828,trueObliquityDegrees:23.44,ayanamsaDegrees:0});
 assert.ok(Math.abs(a.tropical-102.72495247711443)*3600<1e-5);
});
test("sign transitions including Pisces to Aries and exact endpoint",()=>{
 const f=t=>t<420001?12:t<840002?1:2;
 assert.deepEqual(lagnaIntervals({start:0,end:1200000,lagnaAt:f}),[{start:0,end:420001,index:12},{start:420001,end:840002,index:1},{start:840002,end:1200000,index:2}]);
});

test("intersection of four conditions, no forced window",()=>{
 const date="2027-06-21",s=Date.parse(date+"T06:00:00+05:30"),e=s+12*3600000,h=3600000;
 const p={sunrise:s,sunset:e,nakshatras:[{index:6,startTime:s,endTime:s+5*h},{index:7,startTime:s+5*h,endTime:e}],tithis:[{index:0,startTime:s,endTime:s+2*h},{index:1,startTime:s+2*h,endTime:e}]};
 const f=t=>t<s+3*h?1:t<s+5*h?2:t<s+7*h?3:t<s+9*h?4:5;
 assert.deepEqual(halPravahanReport(p,date,f),{status:"calculated",windows:[{start:s+3*h,end:s+5*h,nakshatra:6,tithi:1,lagna:2}],unresolved:[]});
 assert.equal(halPravahanReport(p,"2027-06-22",f).windows.length,0);
 assert.equal(halPravahanReport({...p,tithis:[]},date,f).status,"unavailable");
 const q={...p,tithis:[{index:0,startTime:s,endTime:s+4*h},{index:1,startTime:s+4*h+60000,endTime:e}]};
 const r=halPravahanReport(q,date,f);assert.equal(r.status,"partial");assert.deepEqual(r.unresolved,[{start:s+4*h,end:s+4*h+60000}]);
});
test("real-provider lagna partitions and selected agriculture profile across India",()=>{
 for(const [latitude,longitude,elevation] of [[29.5828,80.2182,1650],[28.6139,77.209,216],[19.076,72.8777,14]]){
  const at=createMuhurtaLagnaAt({astronomy,ayanamsa:getAyanamsa,latitude,longitude});
  for(const date of ["2027-06-21","2027-09-23","2040-12-31"]){
   const p=getPanchangam(new Date(date+"T12:00:00+05:30"),new Observer(latitude,longitude,elevation),{timezoneOffset:330,calendarType:"purnimanta"});
   const segments=lagnaIntervals({start:+new Date(p.sunrise),end:+new Date(p.sunset),lagnaAt:at});
   assert.ok(segments.length>=4&&segments.length<=9);
   for(const x of segments){assert.equal(at(x.start),x.index);assert.equal(at(x.end-1),x.index);}
   const report=halPravahanReport(p,date,at);assert.notEqual(report.status,"unavailable",date+" "+latitude);
   for(const w of report.windows){assert.ok([2,3,6].includes(w.lagna));assert.equal(at(w.start),w.lagna);}
  }
 }
});
