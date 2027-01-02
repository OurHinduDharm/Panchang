import test from "node:test";
import assert from "node:assert/strict";
import {mulaFirstPadaAvahanaWindow,selectMulaAvahanaDay,shravanaFirstPadaWindow,selectSaraswatiSouthDates} from "../saraswati-muhurta.mjs";

const d=h=>new Date(Date.UTC(2030,9,10,0)+h*3600000);
const hours=t=>(t-d(0))/3600000;
test("Mula primary requires its first pada for all 144 pre-sunset minutes",()=>{
  const span={start:d(11),end:d(40)};
  const moon=t=>240+(hours(t)-11)*.45;
  assert.deepEqual(mulaFirstPadaAvahanaWindow(span,d(6),d(17),moon),{start:d(14.6),end:d(17)});
  assert.equal(mulaFirstPadaAvahanaWindow(span,d(6),d(22),moon),null,
    "Mula remains at sunset, but later padas cannot qualify");
  assert.equal(mulaFirstPadaAvahanaWindow({start:d(16.25),end:d(40)},d(6),d(17),
    t=>240+(hours(t)-16.25)*.45),null,"45 minutes are not six ghati");
  assert.equal(mulaFirstPadaAvahanaWindow(span,d(6),d(17),()=>NaN),null,
    "An unavailable lunar position cannot produce a timing");
});

test("Shravana begins at 280 degrees and its full first angular pada is required",()=>{
  const moon=t=>280+(hours(t)-4)*.5;
  const window=shravanaFirstPadaWindow({start:d(4),end:d(18)},moon);
  assert.equal(+window.start,+d(4));
  assert.ok(Math.abs(+window.end-+d(10+2/3))<500);
  assert.equal(shravanaFirstPadaWindow({start:d(4),end:d(6)},moon),null,"a sunrise-clipped fragment is not a full pada");
  assert.equal(shravanaFirstPadaWindow({start:d(4),end:d(18)},t=>moon(t)-13-1/3),null,
    "Uttarashadha is not Shravana");
});

test("repeated Navami links the browser Date to the following ISO sunrise",()=>{
  const days=[0,1,2].map(i=>({
    date:"2035-10-"+(10+i), sunrise:d(6+24*i), sunset:d(18+24*i),
    nextSunrise:d(6+24*(i+1)).toISOString()
  }));
  const navami={start:d(5),end:d(31)};
  const dashami={start:d(31),end:d(57)};
  assert.deepEqual(selectSaraswatiSouthDates(navami,dashami,days),{
    southDate:"2035-10-10",vidyarambhamDate:"2035-10-12",
    vidyarambhamEvidence:"vidyarambham-repeated-navami-unique-dashami"
  });
  assert.equal(selectSaraswatiSouthDates(navami,dashami,days.slice(0,-1)).vidyarambhamDate,null);
});

test("Dharmasindhu Avahana date follows the first-pada six-ghati rule, then the next civil sunrise day",()=>{
  const days=[0,1,2].map(i=>({
    date:"2030-10-"+(10+i),sunrise:d(6+24*i),sunset:d(18+24*i),
    nextSunrise:d(6+24*(i+1))
  }));
  const primarySpan={start:d(14),end:d(40+2/3)};
  const primaryMoon=t=>240+(hours(t)-14)*.5;
  const primary=selectMulaAvahanaDay(primarySpan,days,primaryMoon);
  assert.equal(primary.date,days[0].date);
  assert.equal(primary.evidence,"dharmasindhu-mula-first-pada-six-ghati");
  const nightSpan={start:d(19),end:d(19+26+2/3)};
  // First pada lies at night; second ends at 32:20 (following dawn 30:00).
  const night=selectMulaAvahanaDay(nightSpan,days,t=>240+(hours(t)-19)*.5);
  assert.equal(night.date,days[1].date);
  assert.equal(night.evidence,"dharmasindhu-mula-following-day-later-pada");
  assert.equal(+night.window.start,+days[1].sunrise);
  // 45 minutes of first pada before sunset are insufficient. The
  // following sunrise is already in third pada: date-only, no guess.
  const lateSpan={start:d(17.25),end:d(17.25+13+1/3)};
  const late=selectMulaAvahanaDay(lateSpan,days,t=>240+hours(t)-17.25);
  assert.equal(late.date,days[1].date);
  assert.equal(late.window,null);
  assert.equal(selectMulaAvahanaDay(lateSpan,[days[0],days[2]],t=>240+hours(t)-17.25),null);
  assert.equal(selectMulaAvahanaDay({...lateSpan,end:d(28)},days,t=>240+hours(t)-17.25),null);
  assert.equal(selectMulaAvahanaDay({start:null,end:d(40)},days,primaryMoon),null);
  assert.equal(selectMulaAvahanaDay(primarySpan,days,()=>NaN),null);
});
