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
