import test from "node:test";
import assert from "node:assert/strict";
import {vrataFirstOrUdyapanaScreen,devotionalAnushthanaNakshatra} from "../devotional-muhurta.mjs";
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
