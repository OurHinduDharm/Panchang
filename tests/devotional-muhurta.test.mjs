import test from "node:test";
import assert from "node:assert/strict";
import {vrataFirstOrUdyapanaScreen,devotionalAnushthanaNakshatra,shantiAnushthanaScreen,dharmakriyaScreen} from "../devotional-muhurta.mjs";
const sunrise=Date.parse("2027-06-21T06:00:00+05:30"),sunset=sunrise+12*3600000,mid=sunrise+6*3600000;
const base={activity:"vrata-start",ruleScope:"general-discretionary",targetTithi:10,sunrise,sunset,guruPhase:"clear",shukraPhase:"clear",monthKind:"ordinary",tithis:[{start:sunrise,end:sunset,index:10}]};
test("chosen tithi must span sunrise and midday; exact half-open boundary",()=>{
 assert.equal(vrataFirstOrUdyapanaScreen(base).status,"incomplete");
 for(const boundary of [mid-1,mid]){
  const r=vrataFirstOrUdyapanaScreen({...base,tithis:[{start:sunrise,end:boundary,index:10},{start:boundary,end:sunset,index:11}]});
  assert.ok(r.failed.includes("target-tithi-not-at-sunrise-and-midday"));
 }
 const r=vrataFirstOrUdyapanaScreen({...base,tithis:[{start:sunrise,end:mid+1,index:10},{start:mid+1,end:sunset,index:11}]});
 assert.equal(r.tithi.targetAtBoth,true);
});
test("incomplete coverage and unknown planetary phases never imply full muhurta",()=>{
 const r=vrataFirstOrUdyapanaScreen({...base,guruPhase:"unknown",tithis:[{start:sunrise+1,end:sunset,index:10}]});
 assert.equal(r.status,"incomplete");assert.ok(r.missing.includes("tithi-coverage"));assert.ok(r.missing.includes("guruPhase"));
 for(const activity of ["vrata-start","vrata-udyapana"]){
  assert.equal(vrataFirstOrUdyapanaScreen({...base,activity,shukraPhase:"asta"}).status,"base-conditions-not-met");
  assert.equal(vrataFirstOrUdyapanaScreen({...base,activity,monthKind:"adhika"}).status,"base-conditions-not-met");
  assert.equal(vrataFirstOrUdyapanaScreen({...base,activity,ruleScope:"fixed-or-special",shukraPhase:"asta"}).status,"specific-rule-required");
 }
 assert.throws(()=>vrataFirstOrUdyapanaScreen({...base,activity:"daily-puja"}));
});
test("three ritual profiles preserve source-star screen, never final verdict",()=>{
 const expected=[0,3,4,6,7,9,11,12,13,14,16,20,21,22,23,25,26];
 for(const activity of ["shantika","mangalika","paushtika"])for(let n=0;n<27;n++){
  const r=devotionalAnushthanaNakshatra({activity,nakshatra:n});
  assert.equal(r.nakshatraMatches,expected.includes(n));
  assert.notEqual(r.status,"prescribed");
 }
 assert.throws(()=>devotionalAnushthanaNakshatra({activity:"mantra-diksha",nakshatra:7}));
});

test("MC 2.34 houses, phase scope, maitra variant and naimittika exception",()=>{
 const base={activity:"shantika",nakshatra:7,abhijit:false,sunHouse:10,moonHouse:4,jupiterHouse:1,guruPhase:"clear",shukraPhase:"clear",ritualScope:"discretionary"};
 const good=shantiAnushthanaScreen(base);
 assert.equal(good.status,"incomplete");assert.deepEqual(good.failed,[]);assert.deepEqual(good.missing,[]);
 for(const [key,value] of [["sunHouse",3],["moonHouse",5],["jupiterHouse",2]])assert.ok(shantiAnushthanaScreen({...base,[key]:value}).failed.includes(key));
 assert.ok(shantiAnushthanaScreen({...base,guruPhase:"asta"}).failed.includes("guruPhase"));
 const urgent=shantiAnushthanaScreen({...base,guruPhase:"asta",ritualScope:"naimittika-shanti"});
 assert.deepEqual(urgent.failed,[]);assert.deepEqual(urgent.exceptions,["guruPhase"]);
 assert.ok(shantiAnushthanaScreen({...base,guruPhase:"unknown"}).missing.includes("guruPhase"));
 assert.ok(shantiAnushthanaScreen({...base,nakshatra:4}).pending.includes("maitra-reading-variant"));
 assert.ok(shantiAnushthanaScreen({...base,nakshatra:1}).failed.includes("nakshatra"));
 assert.deepEqual(shantiAnushthanaScreen({...base,nakshatra:20,abhijit:true}).failed,[]);
 assert.throws(()=>shantiAnushthanaScreen({...base,activity:"paushtika",ritualScope:"naimittika-shanti"}));
});
test("MC 2.30 thirteen-star common list and personal guru bala not assumed",()=>{
 const base={nakshatra:7,abhijit:false,weekday:0,jupiterHouse:1,mercuryOrJupiterVarga:true,personalGuruBala:true};
 const good=dharmakriyaScreen(base);
 assert.equal(good.status,"incomplete");assert.deepEqual(good.failed,[]);assert.deepEqual(good.missing,[]);
 for(let w=0;w<7;w++)assert.equal(dharmakriyaScreen({...base,weekday:w}).failed.includes("weekday"),[2,6].includes(w));
 const stars=[0,3,6,7,11,12,14,16,20,21,22,23,25];
 for(let n=0;n<27;n++)assert.equal(dharmakriyaScreen({...base,nakshatra:n}).failed.includes("nakshatra"),!stars.includes(n));
 assert.ok(dharmakriyaScreen({...base,personalGuruBala:null}).missing.includes("personalGuruBala"));
 assert.ok(dharmakriyaScreen({...base,mercuryOrJupiterVarga:false}).failed.includes("mercuryOrJupiterVarga"));
 assert.ok(dharmakriyaScreen({...base,nakshatra:1,abhijit:true}).missing.includes("dharmakriya-abhijit-source-scope"));
});
