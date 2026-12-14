import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");

test("Saraswati event date guard accepts ISO dates and rejects escaped-pattern regression", () => {
  const isoDatePattern = String.raw`^\d{4}-\d{2}-\d{2}$`;
  const dateRegex = new RegExp(isoDatePattern);
  assert.equal(dateRegex.test("2026-10-19"), true);
  assert.equal(dateRegex.test("not-a-date"), false);
  assert.ok(
    source.includes(String.raw`!/^\d{4}-\d{2}-\d{2}$/.test(String(startEvent.date||""))`),
    "Saraswati date validation must use digit classes, not a literal backslash-d sequence"
  );
  assert.ok(
    source.includes(String.raw`/^\d{4}-\d{2}-\d{2}$/.test(String(startEvent.endDate||""))`),
    "Saraswati end-date validation must use the same ISO-date pattern"
  );
});

test("dynamic Navratri public copy stays concise and avoids repeated local-calculation caveats", () => {
  const start = source.indexOf("function makeDynamicNavratriEvent");
  const end = source.indexOf("async function buildDynamicNavratriEvents", start);
  assert.ok(start >= 0 && end > start, "dynamic Navratri copy builder must remain present");
  const builder = source.slice(start, end);
  assert.doesNotMatch(builder, /नवरात्र के इस दिन माँ "\s*\+/);
  assert.match(builder, /कुलाचार अथवा साधना-विधान के अनुसार संधि पूजा भी कर सकते हैं/);
  assert.match(builder, /if\(family.id==="sharad"\) item.title=family.label\+" महाष्टमी/);
  assert.match(builder, /if\(family.id==="sharad"\) item.title=family.label\+" महानवमी/);
  assert.match(builder, /माँ सिद्धिदात्री की पूजा, हवन और कन्या-पूजन करें/);
  assert.match(builder, /नवरात्र-साधना का समापन, कलश-विसर्जन और पारण करें/);
});

test("dynamic Navratri recognition requires a valid Shukla tithi before replacing stored entries", () => {
  const start = source.indexOf("async function buildDynamicNavratriEvents");
  const end = source.indexOf("function isLegacyNavratriDailyEvent", start);
  assert.ok(start >= 0 && end > start, "dynamic Navratri generator must remain present");
  const generator = source.slice(start, end);
  const tithiCheck = generator.indexOf("var tithiIndex=shuklaTithiIndex(p)");
  const invalidGuard = generator.indexOf("if(tithiIndex===null)continue;");
  const recognizedFlag = generator.indexOf("recognized=true;");
  const eventCreation = generator.indexOf("makeDynamicNavratriEvent(");
  assert.ok(tithiCheck >= 0, "generator must calculate the Shukla tithi index");
  assert.ok(invalidGuard > tithiCheck, "invalid/non-Shukla tithis must be skipped");
  assert.ok(recognizedFlag > invalidGuard, "Krishna paksha alone must not mark Navratri as recognized");
  assert.ok(eventCreation > recognizedFlag, "only then may a dynamic Navratri event be created");
});



test("curated 2026 Ashadha Gupta Navratri cards are not replaced by sunrise-only dynamic entries", () => {
  const start = source.indexOf("var curatedAshadhaGupta2026=");
  const parallelStart = source.indexOf("var parallelResults=await Promise.all([", start);
  assert.ok(start >= 0 && parallelStart > start, "curated 2026 Gupta Navratri guard must run before parallel enrichment");
  const guard = source.slice(start, parallelStart);
  assert.match(guard, /year===2026&&month===7/);
  assert.match(guard, /2026-07-15/);
  assert.match(guard, /आषाढ़ गुप्त नवरात्र प्रारम्भ/);
  assert.match(guard, /reviewStatus==="approved"/);
  assert.match(source.slice(start - 500, start), /क्षय चतुर्थी/);
  assert.match(guard, /curatedSharadNavratri2026/);
  assert.match(guard, /year===2026&&month===10/);
  assert.match(guard, /2026-10-11/);
  assert.match(guard, /शारदीय नवरात्र प्रारम्भ/);
  const parallelEnd = source.indexOf("]);", parallelStart);
  assert.ok(parallelEnd > parallelStart, "Navratri and eclipse enrichment should run in the shared parallel stage");
  assert.match(source.slice(parallelStart, parallelEnd), /keepCuratedNavratri2026\?Promise\.resolve\(\{events:\[\],recognized:false\}\):buildDynamicNavratriEvents/);
});


test("dynamic Navratri generator handles repeated and skipped sunrise tithis", () => {
  const start = source.indexOf("var found=[],sunriseRows=[],recognized=false;");
  const end = source.indexOf("function isLegacyNavratriDailyEvent", start);
  assert.ok(start >= 0 && end > start);
  const generator = source.slice(start, end);
  assert.ok(generator.includes("while(nextIndex<sunriseRows.length"));
  assert.ok(generator.includes("tithiIndex===row.tithiIndex"));
  assert.ok(generator.includes("nextRow.tithiIndex>row.tithiIndex+1"));
  assert.ok(generator.includes("क्षय"));
});


test("legacy non-Sharad card presentation uses ordinary Ashtami and Navami names",()=>{
  const start=source.indexOf("function navratriDisplayTitle(item)");
  const end=source.indexOf("function render(data,year,month,token)",start);
  assert.ok(start>=0&&end>start);
  const display=Function(source.slice(start,end)+";return navratriDisplayTitle;")();
  for(const label of ["माघ गुप्त नवरात्र","आषाढ़ गुप्त नवरात्र","चैत्र नवरात्र"]){
    const item={title:label+" महाष्टमी — माँ महागौरी",date:"2031-01-30"};
    assert.equal(display(item),label+" अष्टमी — माँ महागौरी");
    assert.equal(item.title,label+" महाष्टमी — माँ महागौरी");
    assert.equal(display({title:label+" महानवमी"}),label+" नवमी");
  }
  assert.equal(display({title:"शारदीय नवरात्र महाष्टमी"}),"शारदीय नवरात्र महाष्टमी");
  assert.equal(display({title:"मासिक दुर्गाष्टमी"}),"मासिक दुर्गाष्टमी");
  assert.equal(display({title:"नवरात्रि महाष्टमी",hinduTithi:"चैत्र शुक्ल अष्टमी"}),"नवरात्रि अष्टमी");
});
