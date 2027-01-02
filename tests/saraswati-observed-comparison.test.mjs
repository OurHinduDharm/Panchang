import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {selectObservedSaraswatiComparison as select} from "../research/saraswati-observed-comparison.mjs";
import {selectMulaAvahanaDay} from "../saraswati-muhurta.mjs";
const require=createRequire(import.meta.url);
const A=require("astronomy-engine");
const {getAyanamsa,getPlanetaryPosition}=require("@ishubhamx/panchangam-js");
const dayMs=86400000,hourMs=3600000,pada=10/3;
const h=v=>Date.UTC(2030,9,10)+v*hourMs;
const days=Object.freeze([0,1,2].map(i=>Object.freeze({
  date:"2030-10-"+(10+i),sunrise:h(6+24*i),sunset:h(18+24*i),nextSunrise:h(6+24*(i+1))
})));
function input(start,duration,rite="mula-avahana"){
  const lower={"mula-avahana":240,"purvashadha-puja":253+1/3,"uttarashadha-balidan":266+2/3}[rite];
  return Object.freeze({rite,span:Object.freeze({start:h(start),end:h(start+duration)}),
    days,moonAt:t=>lower+(t-h(start))/hourMs*(4*pada)/duration});
}
function near(a,b,ms=1000){assert.ok(Math.abs(+a-+b)<=ms,Date.parse(a)+" vs "+b);}
test("full final proportional daylight fifth wins even when Mula is outside its first pada",()=>{
  const args=input(8,24),before=JSON.stringify(args.days);
  const r=select(args);
  assert.equal(r.researchOnly,true);
  assert.equal(r.profile,"observed-whole-nakshatra-final-daylight-fifth");
  assert.equal(r.date,days[0].date);assert.equal(r.branch,"full-final-daylight-fifth");
  assert.equal(r.pada,null);assert.equal(+r.window.start,h(15.6));assert.equal(+r.window.end,h(18));
  assert.equal(JSON.stringify(args.days),before);
  const strict=selectMulaAvahanaDay(args.span,args.days,args.moonAt);
  assert.equal(strict.date,days[1].date,"the separate first-pada six-ghati profile is not replaced");
});
test("full coverage includes exact start and end boundary equality, but not partial evening",()=>{
  assert.equal(select(input(15.6,24)).branch,"full-final-daylight-fifth");
  assert.equal(select(input(9,9)).branch,"full-final-daylight-fifth");
  const r=select(input(17.25,24));
  assert.equal(r.branch,"following-sunrise-angular-pada");
  assert.equal(r.date,days[1].date);assert.equal(r.pada,3);
  near(r.window.start,h(30));near(r.window.end,h(35.25));
});
test("night onset and exact sunrise-pada boundary use the actual second angular pada",()=>{
  const r=select(input(27,24));
  assert.equal(r.date,days[1].date);assert.equal(r.pada,2);
  near(r.window.start,h(33));near(r.window.end,h(39));
  const boundary=select(input(24,24));
  assert.equal(boundary.pada,2);near(boundary.window.start,h(30));near(boundary.window.end,h(36));
  const fourth=select(input(17.25,15));
  assert.equal(fourth.pada,4);near(fourth.window.start,h(30));near(fourth.window.end,h(32.25));
});
test("fail closed without sunrise coverage, complete angular data, or immediate day continuity",()=>{
  assert.equal(select(input(17.25,12.25)),null);
  const args=input(17.25,24);
  assert.equal(select({...args,days:[days[0],days[2]]}),null);
  assert.equal(select({...args,days:[days[0],{...days[1],sunrise:h(30.01)}]}),null);
  assert.equal(select({...args,days:[days[0],days[1],days[1]]}),null);
  assert.equal(select({...args,span:{...args.span,end:h(35)}}),null);
  assert.equal(select({...args,moonAt:()=>NaN}),null);
  assert.equal(select({...args,moonAt:t=>Math.abs(t-h(30))<1?NaN:args.moonAt(t)}),null);
  assert.equal(select({...args,span:{start:null,end:args.span.end}}),null);
  assert.equal(select({...args,rite:"unknown"}),null);
  // No search for a more distant day or fabricated exact end at sunset.
  assert.equal(select(input(19,100)),null);
});
test("Balidan has only the observed full-fifth comparison, not an extrapolated next-day fallback",()=>{
  assert.equal(select(input(14.5,24,"uttarashadha-balidan")).branch,"full-final-daylight-fifth");
  assert.equal(select(input(17.25,24,"uttarashadha-balidan")),null);
});

// Independent pinned-engine comparisons. The observed times below are
// regression witnesses, never runtime dates or overrides. No exact-source
// approval is inferred by matching an external model.
const moonAt=t=>{
  const date=new Date(t);
  return getPlanetaryPosition("Moon",date,getAyanamsa(date)).longitude;
};
function geometry(baseDate,location,number=5){
  const base=Date.parse(baseDate+"T00:00:00+05:30");
  const observer=new A.Observer(...location),roots=Array.from({length:number+1},(_,i)=>{
    const date=new Date(base+i*dayMs);
    return {
      date:new Date(+date+19800000).toISOString().slice(0,10),
      sunrise:+A.SearchRiseSet("Sun",observer,1,date,1).date,
      sunset:+A.SearchRiseSet("Sun",observer,-1,date,1).date
    };
  });
  function crossing(target){
    let prev=moonAt(base),t0=base;
    for(let t=base+hourMs;t<=base+(number+1)*dayMs;t+=hourMs){
      const value=moonAt(t);
      if(prev<=target&&target<=value){
        let a=t0,b=t;
        while(b-a>100){const m=(a+b)/2;if(moonAt(m)<target)a=m;else b=m;}
        return b;
      }
      prev=value;t0=t;
    }
    throw Error("Missing crossing "+target);
  }
  return {spanFor(lower){return {start:crossing(lower),end:crossing(lower+4*pada)};},
    days:roots.slice(0,-1).map((d,i)=>({...d,nextSunrise:roots[i+1].sunrise}))};
}
const PITH=[29.5828,80.2182,1650],DELHI=[28.6139,77.209,216];
const fixtures=[
  {base:"2038-10-03",place:PITH,checks:[
    ["mula-avahana",240,"2038-10-04","15:30","17:51",null,2],
    ["purvashadha-puja",253+1/3,"2038-10-05","15:29","17:50",null,2]]},
  {base:"2040-10-10",place:PITH,checks:[
    ["mula-avahana",240,"2040-10-12","06:09","10:33",3,2],
    ["purvashadha-puja",253+1/3,"2040-10-13","06:10","09:18",3,2],
    ["uttarashadha-balidan",266+2/3,"2040-10-13","15:22","17:41",null,2]]},
  {base:"2029-10-11",place:PITH,checks:[
    ["mula-avahana",240,"2029-10-13","06:09","10:15",3,5],
    ["purvashadha-puja",253+1/3,"2029-10-14","06:10","09:52",3,5]]},
  {base:"2035-10-06",place:PITH,checks:[
    ["mula-avahana",240,"2035-10-08","06:06","09:08",2,2],
    ["purvashadha-puja",253+1/3,"2035-10-09","06:07","12:06",2,2]]},
  {base:"2025-09-28",place:DELHI,checks:[
    ["mula-avahana",240,"2025-09-29","10:30","17:06",2,5]]},
  {base:"2026-10-16",place:DELHI,checks:[
    ["purvashadha-puja",253+1/3,"2026-10-17","15:32","17:50",null,2]]},
  {base:"2027-10-05",place:DELHI,checks:[
    ["mula-avahana",240,"2027-10-06","08:48","15:21",2,5],
    ["purvashadha-puja",253+1/3,"2027-10-07","11:09","17:51",2,5]]}
];
for(const {base,place,checks} of fixtures)test("observed profile geometry comparison "+base,()=>{
  const g=geometry(base,place);
  for(const [rite,lower,date,start,end,pada,maxMinutes] of checks){
    const span=g.spanFor(lower),r=select({rite,span,days:g.days,moonAt});
    assert.ok(r,rite+" "+date);
    assert.equal(r.researchOnly,true);
    assert.equal(r.date,date);assert.equal(r.pada,pada);
    assert.equal(r.branch,pada===null?"full-final-daylight-fifth":"following-sunrise-angular-pada");
    const target=s=>Date.parse(date+"T"+s+":00+05:30");
    near(r.window.start,target(start),maxMinutes*60000);
    near(r.window.end,target(end),maxMinutes*60000);
    if(rite==="mula-avahana"&&date==="2038-10-04")
      assert.equal(selectMulaAvahanaDay(span,g.days,moonAt).date,"2038-10-05");
  }
});
