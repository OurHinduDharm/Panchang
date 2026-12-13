import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {getPanchangam,Observer}=require("@ishubhamx/panchangam-js");
const astronomy=require("astronomy-engine");
const {getAyanamsa}=require("@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js");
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

test("shared angular scanner: wrap and exact half-open coverage",async()=>{
 const {forwardAngleIntervals}=await import("../muhurta-intervals.mjs");
 const rows=forwardAngleIntervals({start:0,end:1200000,divisions:30,angleAt:t=>359+t/600000});
 assert.deepEqual(rows,[{start:0,end:600000,index:29},{start:600000,end:1200000,index:0}]);
 assert.throws(()=>forwardAngleIntervals({start:0,end:1200000,divisions:30,angleAt:t=>30-t/10000}));
});
test("shared real intervals for 3 cities; end-point and independent provider checks",async()=>{
 const {createMuhurtaIntervalProvider}=await import("../muhurta-intervals.mjs");
 for(const [latitude,longitude,elevation] of [[29.5828,80.2182,1650],[28.6139,77.209,216],[19.076,72.8777,14]]){
  const obs=new Observer(latitude,longitude,elevation);
  const provider=createMuhurtaIntervalProvider({astronomy,ayanamsa:getAyanamsa,latitude,longitude});
  for(const date of ["2026-12-14","2027-06-21","2040-12-30"]){
   const at=new Date(date+"T12:00:00+05:30");
   const p=getPanchangam(at,obs,{timezoneOffset:330,calendarType:"purnimanta"});
   const q=getPanchangam(new Date(+at+86400000),obs,{timezoneOffset:330,calendarType:"purnimanta"});
   const start=+new Date(p.sunrise),end=+new Date(q.sunrise);
   const r=provider({start,end});
   for(const key of ["tithis","nakshatras","padas","yogas","karanaHalves","moonSigns","sunSigns","sunNakshatras","lagnas"]){
    const a=r[key];assert.equal(a[0].start,start);assert.equal(a.at(-1).end,end);
    for(let i=1;i<a.length;i++)assert.equal(a[i].start,a[i-1].end);
   }
   const norm=x=>((x%360)+360)%360;
   for(const [key,fn] of [["tithis",d=>Math.floor(norm(astronomy.EclipticGeoMoon(d).lon-astronomy.SunPosition(d).elon)/12)],["nakshatras",d=>Math.floor(norm(astronomy.EclipticGeoMoon(d).lon-getAyanamsa(d))*27/360)]]){
    for(const seg of r[key])assert.equal(fn(new Date(Math.floor((seg.start+seg.end)/2))),seg.index);
   }
   // Away from upstream minute boundaries, both must give the same index.
   for(const [key,legacy] of [["tithis",p.tithis],["nakshatras",p.nakshatras]]){
    for(const seg of legacy){
     const a=Math.max(start,+new Date(seg.startTime))+120000,b=Math.min(end,+new Date(seg.endTime))-120000;
     if(b<=a)continue;
     const t=Math.floor((a+b)/2);
     assert.equal(r[key].find(x=>x.start<=t&&t<x.end)?.index,seg.index,key+" "+date);
    }
   }
  }
 }
});

test("real monthly Agni seed preview only requests relevant angular fields",async()=>{
 const {createMuhurtaIntervalProvider}=await import("../muhurta-intervals.mjs");
 const {selectedAgniDay,searchMuhurtaRange}=await import("../muhurta-range-search.mjs");
 const latitude=29.5828,longitude=80.2182,observer=new Observer(latitude,longitude,1650);
 const provider=createMuhurtaIntervalProvider({astronomy,ayanamsa:getAyanamsa,latitude,longitude});
 const seen=new Set();
 const r=await searchMuhurtaRange({range:{mode:"month",date:"2027-06-15"},calculateDay:date=>{
  const p=getPanchangam(new Date(date+"T12:00:00+05:30"),observer,{timezoneOffset:330,calendarType:"purnimanta"});
  const sunrise=+new Date(p.sunrise),sunset=+new Date(p.sunset);
  const intervals=provider({start:sunrise,end:sunset,fields:["nakshatras"]});
  assert.deepEqual(Object.keys(intervals).sort(),["end","nakshatras","start","status"]);
  const result=selectedAgniDay({activity:"agni-hindi-seed",date,sunrise,sunset,intervals});
  seen.add(date);return result;
 }});
 assert.equal(r.status,"calculated");assert.equal(r.scanned,30);assert.equal(seen.size,30);
 assert.ok(r.matches.length>0);assert.ok(r.prohibitions.length>0);
 assert.ok(r.days.some(x=>x.status==="no-match"));
 for(const w of r.matches)assert.ok(![2,6].includes(new Date(w.date+"T00:00:00Z").getUTCDay()));
 for(const w of r.prohibitions)assert.ok([2,6].includes(new Date(w.date+"T00:00:00Z").getUTCDay()));
});
