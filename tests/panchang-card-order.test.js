import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PANCHANG_CARD_KEYS,dailyCardKey,dailyCardOrder,normalizeDailyCardOrder,insertDailyCard } from "../panchang-card-order.mjs";

function fakeGrid(children=[]){
  return {children:[...children],moves:0,insertBefore(card,reference){
    this.moves++;
    const previous=this.children.indexOf(card);if(previous>=0)this.children.splice(previous,1);
    const i=reference?this.children.indexOf(reference):-1;
    if(i<0)this.children.push(card);else this.children.splice(i,0,card);
  }};
}
const card=key=>({dataset:{ohdCard:key},textContent:"भद्रा सूर्योदय गौरी पल संकल्प"});
test("every known daily card has stable order regardless of changing content",()=>{
  const cards=PANCHANG_CARD_KEYS.map(card);
  const grid=fakeGrid([...cards].reverse());
  normalizeDailyCardOrder(grid);
  assert.deepEqual(grid.children,cards);
  const moves=grid.moves;
  cards.forEach(c=>c.textContent="मंगलवार रिक्ता उग्र भद्रा सूर्यास्त");
  normalizeDailyCardOrder(grid);
  assert.equal(grid.moves,moves);
  assert.deepEqual(grid.children,cards);
});
test("late festivals, hora, planetary and mahapata cards insert in fixed slots",()=>{
  const grid=fakeGrid(["tithi","vara","nakshatra","yoga","karana","sankalp","special-sentinel"].map(card));
  for(const c of [{id:"planetRiseSetCard"},card("special-punya-kaal"),{id:"horaCard"},{id:"ohdHinduFestivalsCard"},card("upcoming-mahapata")])insertDailyCard(grid,c);
  assert.deepEqual(grid.children.map(dailyCardKey),["tithi","vara","nakshatra","yoga","karana","festivals","hora","planet-rise-set","upcoming-mahapata","special-punya-kaal","sankalp","special-sentinel"]);
  const moves=grid.moves;normalizeDailyCardOrder(grid);assert.equal(grid.moves,moves);
});
test("legacy heading fallback does not classify by description",()=>{
  const tithi={textContent:"तिथि भद्रा सूर्योदय",querySelector:s=>s===".label"?{textContent:"तिथि"}:null};
  assert.equal(dailyCardKey(tithi),"tithi");
  assert.equal(dailyCardOrder(tithi),dailyCardOrder(card("tithi")));
  assert.equal(dailyCardKey({textContent:"भद्रा सूर्योदय"}),null);
});
test("only the five limbs are numbered and all main cards have explicit identities",()=>{
  const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
  const found=Array.from(source.matchAll(/data-ohd-limb-number="([1-5])"/g),m=>m[1]);
  assert.deepEqual(found,["1","2","3","4","5"]);
  for(const key of ["location","sun-moon-times","vedic-clock","samvat","masa","paksha","ritu","ayana","tithi","vara","nakshatra","yoga","karana","sun-moon-position","shubh-ashubh","special-muhurta","bhadra","yatra","night-prahar","sankalp"])assert.ok(source.includes('data-ohd-card="'+key+'"'),key);
  for(const key of ["day-choghadiya","day-gowri","night-choghadiya","night-gowri"])assert.ok(source.includes('"'+key+'"'),key);
});
test("Planetary Asta/Udaya card links to the three-body annual page without external sources", () => {
  const source = readFileSync(new URL("../extra-panchang.js", import.meta.url), "utf8");
  const start = source.indexOf("function createPlanetCard(");
  const end = source.indexOf("\nfunction createHoraCard(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const cardSource = source.slice(start, end);
  assert.ok(cardSource.includes("अस्त प्रारम्भ"));
  assert.ok(cardSource.includes("पुनः उदय"));
  assert.ok(cardSource.includes("गुरु, शुक्र एवं अगस्त्य तारा उदय-अस्त"));
  assert.deepEqual(Array.from(cardSource.matchAll(/href="([^"]+)"/g), match => match[1]), [
    "${annualTaraPageUrl()}"
  ]);
  assert.ok(source.includes("https://ourhindudharm.blogspot.com/p/guru-shukra-agastya-tara-uday-ast.html"));
  assert.ok(source.includes('url.searchParams.set("city", location.cityProfileKey)'));
  assert.ok(source.includes('url.searchParams.set("geoname", String(location.cityId))'));
  assert.ok(!cardSource.includes("Drik"));
  assert.ok(!cardSource.includes("sourceUrl"));
  assert.ok(!cardSource.includes("सूर्य"));
  assert.ok(!cardSource.includes("चंद्रमा"));
  assert.ok(!cardSource.includes("मंगल"));
  assert.ok(!cardSource.includes("बुध"));
  assert.ok(!cardSource.includes("शनि"));
});

test("production Panchang uses a dedicated annual-model worker rather than a fixed-angle daily scan", () => {
  const source = readFileSync(new URL("../extra-panchang.js", import.meta.url), "utf8");
  for (const legacy of [
    "PLANET_ASTA_THRESHOLDS",
    "findNearestAngularBoundary",
    "findThresholdCrossingInstant",
    "planetEventBracketCache",
    "getPlanetEvent"
  ]) assert.ok(!source.includes(legacy), legacy + " must be removed from production");
  assert.ok(source.includes("requestDailyPlanetWindows"));
  assert.ok(source.includes("daily-tara-planet-worker.mjs"));
  assert.doesNotMatch(source, /loadDrikPlanetaryReferenceData|getDrikPlanetaryReference/);
});


function verifyLiveTimePeriods(source, assert){
  const start=source.indexOf("function findActiveTimePeriod(");
  const end=source.indexOf("/* =========================================================\n   SANKALP STATE",start);
  assert.ok(start>=0 && end>start);
  const location={timeZone:"Asia/Kolkata"};
  const previous=[
    {name:"Chal",startTime:"2026-12-05T23:59:00+05:30",endTime:"2026-12-06T01:42:00+05:30"},
    {name:"Labh",startTime:"2026-12-06T01:42:00+05:30",endTime:"2026-12-06T06:45:00+05:30"}
  ];
  const day=[{name:"Shubh",startTime:"2026-12-06T06:45:00+05:30",endTime:"2026-12-06T17:15:00+05:30"}];
  const night=[{name:"Rog",startTime:day[0].endTime,endTime:"2026-12-07T06:45:00+05:30"}];
  const p={sunrise:day[0].startTime,choghadiya:{day,night},gowri:{day,night}};
  const prev={choghadiya:{night:previous},gowri:{night:previous}};
  let clock=new Date("2026-12-06T01:40:00+05:30"), replacements=0, delay=0;
  const cards=new Map();
  for(const key of ["day-choghadiya","day-gowri","night-choghadiya","night-gowri"]){
    const card={open:true,rows:[{dataset:{ohdPeriodIndex:"0"},style:{}}]};
    card.panel={replaceWith(next){replacements++;card.html=next.html;}};
    card.querySelector=()=>card.panel;card.querySelectorAll=()=>card.rows;
    cards.set(key,card);
  }
  const document={hidden:false,createElement(){
    let html="";
    return {content:{querySelector(){return {html};}},set innerHTML(value){html=value;}};
  }};
  const getIsoDateInTimeZone=(date,tz)=>new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
  const addIsoCalendarDays=(date,n)=>{const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const zonedDateTimeToUtc=(date,hour,minute)=>new Date(date+"T"+String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0")+":00+05:30");
  const dateInput={value:"2026-12-06"};
  class ClockDate extends Date{constructor(...args){super(...(args.length?args:[clock.getTime()]));}}
  const env={Date:ClockDate,Intl,Map,document,selectedLocation:location,dateInput,getIsoDateInTimeZone,addIsoCalendarDays,zonedDateTimeToUtc,
    getGowriDisplay:item=>item.name,formatTimeRange:(a,b)=>a+" — "+b,
    result:{querySelector(selector){return cards.get(selector.split('"')[1]);}},
    setTimeout:(_fn,ms)=>{delay=ms;return 1;},clearTimeout:()=>{},
    calculatePanchang:()=>{throw Error("clock tick must not recalculate Panchang");},
    syncDateToUrl:()=>{throw Error("clock tick must not change selected date");}};
  const api=Function(...Object.keys(env),"let liveTimePeriodContext=null,liveTimePeriodTimer=null;\n"+source.slice(start,end)+"\nreturn {findActiveTimePeriod,createTimePeriodContext,initialTimePeriodMarkup,refreshLiveTimePeriods,scheduleLiveTimePeriods,setContext(value){liveTimePeriodContext=value;}};")(...Object.values(env));
  const context=api.createTimePeriodContext(p,prev,dateInput.value,location,clock);
  api.setContext(context);
  assert.ok(api.initialTimePeriodMarkup(context,clock).includes("शनिवार, 5 दिसंबर 2026 की रात्रि"));
  assert.equal(api.findActiveTimePeriod(previous,new Date(previous[0].endTime)),previous[1]);
  assert.equal(api.findActiveTimePeriod([{startTime:null,endTime:previous[0].endTime}],clock),null);
  api.scheduleLiveTimePeriods();assert.ok(delay<=30000);
  clock=new Date("2026-12-06T02:20:00+05:30");api.refreshLiveTimePeriods();
  assert.equal(replacements,2);
  for(const key of ["night-choghadiya","night-gowri"]){
    assert.ok(cards.get(key).html.includes(previous[1].startTime));assert.ok(cards.get(key).open);
  }
  api.refreshLiveTimePeriods();assert.equal(replacements,2);
  document.hidden=true;clock=new Date(day[0].startTime);api.refreshLiveTimePeriods();assert.equal(replacements,2);
  document.hidden=false;api.refreshLiveTimePeriods();
  assert.equal(context.states.get("day-choghadiya").current,day[0]);
  assert.equal(context.states.get("night-gowri").current,null);
  assert.equal(cards.get("day-choghadiya").rows[0].style.fontWeight,"600");
  clock=new Date(night[0].startTime);api.refreshLiveTimePeriods();
  assert.equal(context.states.get("night-choghadiya").current,night[0]);
  clock=new Date("2026-12-07T00:00:00+05:30");api.refreshLiveTimePeriods();
  assert.equal(context.states.get("night-choghadiya").current,null);
  assert.equal(dateInput.value,"2026-12-06");
}

test("live Choghadiya and Gowri update only their current panels across period boundaries",()=>{
  verifyLiveTimePeriods(sourceForLiveTest(),assert);
});
function sourceForLiveTest(){return readFileSync(new URL("../app.js",import.meta.url),"utf8");}

test("automatic Hora refresh is isolated from the other extra cards",()=>{
  const source=readFileSync(new URL("../extra-panchang.js",import.meta.url),"utf8");
  const start=source.indexOf("if(horaOnly){");
  assert.ok(start>=0 && start<source.indexOf("const classicalYogaDetails =",start));
  assert.match(source.slice(start,start+130),/refreshHoraCardInPlace\(horaDetails, selectedDate\);\s*return;/);
  const refresh=source.slice(source.indexOf("function refreshCurrentHora()"));
  assert.match(refresh,/updatePlanetRiseSet\(true\)/);
  const patch=source.slice(source.indexOf("function refreshHoraCardInPlace"),source.indexOf("function formatHoraCalendarDate"));
  assert.match(patch,/if\(card.dataset.ohdHoraState === key\) return;/);
  assert.match(patch,/panel.replaceWith\(nextPanel\)/);
  assert.doesNotMatch(patch,/card.replaceWith|scrollTo|scrollIntoView/);
});
