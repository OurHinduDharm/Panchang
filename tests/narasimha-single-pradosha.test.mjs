import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolveFestivalObservanceFromAnnualPanchang} from "../festival-rule-engine.mjs";
import {majorFestivalRules} from "../scripts/permanent-seasonal-festival-rules.mjs";

const id = "narasimha-jayanti-smarta-review";
const descriptor = {id,ruleId:id,dateType:"tithi",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",monthKind:"regular",targetTithiIndex:13};
const binding = majorFestivalRules.find(rule => rule.ruleId === id);
const annual = year => JSON.parse(readFileSync(new URL(`../data/ohd-annual-panchang-review-${year}.json`,import.meta.url))).dailyPanchang;
const basis = "dharmasindhu-narasimha-single-day-full-pradosha";
const fixtures = [[2028,"2028-05-07"],[2029,"2029-05-26"]];

test("complete one-day Vaishakha cycles cover the whole local Pradosha despite having no Chaturdashi sunrise",()=>{
  for(const [year,date] of fixtures){
    const dailyPanchang=annual(year);
    const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,dailyPanchang);
    assert.equal(result.selectedDate,date);
    assert.equal(result.selectionBasis,basis);
    assert.equal(result.status,"date-selected-needs-source-approval");
    assert.equal(result.publishable,false);
    assert.deepEqual(result.evaluations.map(e=>e.chaturdashiPradoshCoverageMs>0),[false,true]);
    const active=result.evaluations[1];
    assert.equal(active.chaturdashiPradoshCoverageMs,Date.parse(active.pradoshEnd)-Date.parse(active.pradoshStart));
    assert.deepEqual(binding.calculate({year,dailyPanchang}),{date,evidence:basis});
    assert.equal(binding.ruleVersion,"2");
    const approved=JSON.parse(readFileSync(new URL(`../data/festivals/${year}-05.json`,import.meta.url))).events;
    assert.deepEqual(approved.filter(e=>/नृसिंह जयंती/.test(e.title)).map(e=>e.date),[date]);
  }
});

test("a missing neighboring day, incomplete partition or adhika/unproven month cannot certify the one-day fallback",()=>{
  const year=2028,date="2028-05-07",days=annual(year);
  for(const removed of ["2028-05-06","2028-05-08"]){
    const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,days.filter(d=>d.date!==removed));
    assert.equal(result.selectedDate,null,removed);
  }
  const mutate=(f)=>days.map(d=>d.date===date?f(structuredClone(d)):d);
  for(const f of [d=>({...d,tithiIntervals:[]}),d=>({...d,masa:"अधिक वैशाख"}),d=>({...d,sunset:null})]){
    const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,mutate(f));
    assert.equal(result.selectedDate,null);
  }
  assert.equal(resolveFestivalObservanceFromAnnualPanchang(descriptor,2030,days).selectedDate,null);
});

test("partial Pradosha cannot slip through the newly supported single-day geometry",()=>{
  const year=2028,date="2028-05-07";
  const days=annual(year).map(d=>{
    // Move sunset so Chaturdashi reaches only part of this Pradosha.
    if(d.date!==date)return d;
    return {...d,sunset:"2028-05-07T21:58:00.000Z"};
  });
  const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,days);
  assert.equal(result.selectedDate,null);
});

test("existing two-day results through 2031 are unchanged",()=>{
  for(const [year,date] of [[2026,"2026-04-30"],[2027,"2027-05-18"],[2030,"2030-05-16"],[2031,"2031-05-05"]]){
    const result=resolveFestivalObservanceFromAnnualPanchang(descriptor,year,annual(year));
    assert.equal(result.selectedDate,date);
    assert.notEqual(result.selectionBasis,basis);
  }
});
