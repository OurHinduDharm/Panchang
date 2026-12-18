import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getFestivalMuhurta } from "../festival-muhurta.js";
import { separateAshtamiCards } from "../festival-public-scope.mjs";
import { reviewDirectKrishnaAshtami } from "../scripts/annual-existing-ritual-evidence.mjs";
import { sampleFestivalPanchangDays } from "../scripts/generate-annual-dwadashi-review.mjs";
import { buildFestivalRuleContexts } from "../festival-rule-engine.mjs";
import { normalizeAnnualTrisprishaPartitions } from "../ekadashi-trisprisha.mjs";

for (const [firstDate, selectedDate, kind, month] of [
  ["2033-07-18", "2033-07-18", "kala", "श्रावण"],
  ["2036-11-10", "2036-11-11", "bhairava", "मार्गशीर्ष"],
  ["2039-02-15", "2039-02-15", "kala", "फाल्गुन"],
  ["2039-05-14", "2039-05-14", "kala", "ज्येष्ठ"]
]) test("Pithoragarh " + selectedDate + " " + kind + " selects only the calendar date", () => {
  const year = Number(firstDate.slice(0, 4));
  const offset = (Date.parse(firstDate) - Date.UTC(year, 0, 1)) / 86400000;
  const loc = { name: "Pithoragarh", latitude: 29.5828, longitude: 80.2182, elevation: 1650 };
  const dailyPanchang = sampleFestivalPanchangDays(year, loc, offset - 3, 8);
  const resolve = rows => reviewDirectKrishnaAshtami({ year, dailyPanchang: rows }, kind);
  const [row] = resolve(dailyPanchang);
  assert.equal(row.month, month);
  assert.equal(row.firstEvidenceDate, firstDate);
  assert.equal(row.selectedDate, selectedDate);
  assert.equal(row.calendarLabelOnly, true);
  assert.equal(row.selectionBasis, kind === "bhairava" ?
    "bhairava-jayanti-unique-full-madhyahna-calendar" : "monthly-kalashtami-earlier-night-calendar");
  assert.deepEqual(row.ritualWindows, []);
  const day = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang)).find(d => d.date === selectedDate);
  const [startTime, endTime] = row.cycleId.split("/");
  const result = getFestivalMuhurta({ title: kind === "bhairava" ? "कालभैरव जयंती" : "मासिक कालाष्टमी",
    muhurtaRule: "kalashtami-pradosh" }, { sunset: day.sunset, nextSunrise: day.nextSunrise,
    tithis: [{ index: 22, startTime, endTime }] });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows?.length ?? 0, 0);
  const nextDate = new Date(Date.parse(firstDate) + 86400000).toISOString().slice(0, 10);
  for (const omit of [firstDate, nextDate]) assert.ok(
    resolve(dailyPanchang.filter(d => d.date !== omit)).every(a => !a.calendarLabelOnly),
    "An incomplete pair cannot use the fallback");
});

test("monthly Krishna Janmashtami uses its own muhurta label", () => {
  const result = getFestivalMuhurta(
    { title: "मासिक कृष्ण जन्माष्टमी", muhurtaRule: "janmashtami-nishita" },
    {}
  );
  assert.equal(result.label, "मासिक कृष्ण जन्माष्टमी — निशीथ पूजा मुहूर्त");
});

test("annual Shri Krishna Janmashtami keeps the annual muhurta label", () => {
  const result = getFestivalMuhurta(
    { title: "श्रीकृष्ण जन्माष्टमी (स्मार्त)", muhurtaRule: "janmashtami-nishita" },
    {}
  );
  assert.equal(result.label, "श्रीकृष्ण जन्माष्टमी — निशीथ पूजा मुहूर्त");
});

test("Margashirsha Kalashtami is represented by annual Kalabhairavashtami, not a duplicate monthly Kalashtami", () => {
  const data = JSON.parse(readFileSync(new URL("../data/festivals/2026-12.json", import.meta.url), "utf8"));
  const sameDate = data.events.filter(event => event.date === "2026-12-01");
  assert.ok(sameDate.some(event => event.title === "कालभैरवाष्टमी (कालभैरव जयंती)"));
  assert.ok(sameDate.some(event => event.title === "मासिक कृष्ण जन्माष्टमी"));
  assert.ok(!sameDate.some(event => /मासिक कालाष्टमी/.test(event.title)));
  assert.equal(sameDate.filter(event => /कालभैरवाष्टमी|कालभैरव जयंती/.test(event.title)).length, 1);
});

test("annual Janmashtami is not duplicated as monthly Krishna Janmashtami", () => {
  for (const [file, date] of [
    ["2027-08.json", "2027-08-24"],
    ["2028-08.json", "2028-08-13"]
  ]) {
    const data = JSON.parse(readFileSync(new URL("../data/festivals/" + file, import.meta.url), "utf8"));
    const sameTithi = data.events.filter(event => event.date === date);
    assert.ok(sameTithi.some(event => event.title === "मासिक कालाष्टमी"));
    assert.ok(!sameTithi.some(event => /मासिक कृष्ण जन्माष्टमी/.test(event.title)));
  }
});


test("legacy combined monthly Ashtami card is split with only its own muhurta and article",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/festivals/2028-05.json",import.meta.url),"utf8"));
  const source=data.events.find(e=>e.title==="मासिक कालाष्टमी / मासिक कृष्ण जन्माष्टमी");
  assert.ok(source);
  const original=JSON.stringify(data);
  const rows=separateAshtamiCards(data.events).filter(e=>e.date===source.date&&/कालाष्टमी|कृष्ण जन्माष्टमी/.test(e.title));
  assert.deepEqual(rows.map(e=>e.title),["मासिक कालाष्टमी","मासिक कृष्ण जन्माष्टमी"]);
  assert.deepEqual(rows.map(e=>e.muhurtaRule),["kalashtami-pradosh","janmashtami-nishita"]);
  assert.ok(rows.every(e=>e.date===source.date&&e.hinduTithi===source.hinduTithi&&e.reviewStatus===source.reviewStatus));
  assert.match(rows[0].articleUrl,/AboutBhairavashtami/);
  assert.match(rows[1].articleUrl,/About-Shree-Krishna-Janmaashtami/);
  assert.doesNotMatch(rows[0].description,/कृष्ण जन्माष्टमी/);
  assert.doesNotMatch(rows[1].description,/भैरव/);
  assert.equal(JSON.stringify(data),original);
  assert.deepEqual(separateAshtamiCards(rows),rows);
  const ctx={sunset:new Date("2028-05-16T13:00:00Z"),nextSunrise:new Date("2028-05-17T00:00:00Z"),
    tithis:[{index:22,startTime:new Date("2028-05-16T12:00:00Z"),endTime:new Date("2028-05-17T01:00:00Z")}]};
  const [pradosh,nishita]=rows.map(e=>getFestivalMuhurta(e,ctx));
  assert.equal(pradosh.status,"calculated");
  assert.equal(nishita.status,"calculated");
  assert.ok(pradosh.windows[0].end<nishita.windows[0].start);
});

test("annual Bhairava and Krishna titles survive the display projection; only the other deity retains its monthly card",()=>{
  const base={date:"2031-08-01",reviewStatus:"approved"};
  const paired={...base,title:"मासिक कालाष्टमी / मासिक कृष्ण जन्माष्टमी"};
  const annualKrishna={...base,title:"श्रीकृष्ण जन्माष्टमी (स्मार्त)",description:"श्रीकृष्ण प्राकट्य",muhurtaRules:["kalashtami-pradosh","janmashtami-nishita"]};
  const annualBhairava={...base,title:"कालभैरव जयंती",description:"मध्याह्नकाल में प्राकट्य-स्मरण"};
  for(const [annual,other,rule] of [[annualKrishna,"मासिक कालाष्टमी","janmashtami-nishita"],[annualBhairava,"मासिक कृष्ण जन्माष्टमी","kalashtami-pradosh"]]){
    const rows=separateAshtamiCards([paired,annual]);
    assert.equal(rows.length,2);
    assert.deepEqual(rows.map(e=>e.title),[other,annual.title]);
    assert.equal(rows[1].muhurtaRule,rule);
    assert.equal(rows[1].description,annual.description);
    assert.equal(rows[1].muhurtaRules,undefined);
    assert.equal(rows[1].date,annual.date);
  }
  assert.equal(getFestivalMuhurta({...annualBhairava,muhurtaRule:"kalashtami-pradosh"},{}).label,"कालभैरव जयंती — प्रदोष पूजा मुहूर्त");
  const d=JSON.parse(readFileSync(new URL("../data/festivals/2027-11.json",import.meta.url),"utf8"));
  const rows=separateAshtamiCards(d.events).filter(e=>e.date==="2027-11-20");
  assert.ok(rows.some(e=>e.title==="कालभैरव जयंती"));
  assert.ok(rows.some(e=>e.title==="मासिक कृष्ण जन्माष्टमी"));
  assert.ok(!rows.some(e=>e.title==="मासिक कालाष्टमी"));
});

test("future Bhairava night-vrat cards do not advertise a midday before Krishna Ashtami",()=>{
 const onlyNight=["2032-11-24","2033-11-13","2038-11-19","2039-12-08","2040-11-26"];
 const all=["2031-12-07",...onlyNight,"2034-12-02","2035-11-22","2036-11-11","2037-11-30"];
 for(const date of all){
  const data=JSON.parse(readFileSync(new URL("../data/festivals/partial-"+date.slice(0,4)+".json",import.meta.url),"utf8"));
  const rows=data.events.filter(e=>e.title==="कालभैरव जयंती");
  assert.deepEqual(rows.map(e=>e.date),[date]);
  const [card]=rows;
  assert.equal(card.muhurtaRule,"kalashtami-pradosh",date);
  if(onlyNight.includes(date)){
   assert.match(card.description,/इस दिन के मध्याह्न में कृष्ण अष्टमी नहीं है/);
   assert.doesNotMatch(card.description,/मध्याह्नकाल में प्राकट्य-स्मरण/);
  }else assert.doesNotMatch(card.description,/इस दिन के मध्याह्न में कृष्ण अष्टमी नहीं है/);
 }
});

test("2046 Pithoragarh only: witnessed no-Nishitha monthly Krishna date remains a clock-free standalone card",()=>{
 const year=2046,offset=(Date.UTC(year,10,17)-Date.UTC(year,0,1))/86400000;
 const p={name:"Pithoragarh",latitude:29.5828,longitude:80.2182,elevation:1650};
 const witness=location=>reviewDirectKrishnaAshtami(
   {location,dailyPanchang:sampleFestivalPanchangDays(year,location,offset,7)},"krishna")[0];
 const local=witness(p);
 assert.equal(local.selectedDate,"2046-11-21");
 assert.equal(local.selectionBasis,"monthly-krishna-witnessed-sunrise-no-nishita");
 assert.deepEqual(local.ritualWindows,[]);
 assert.equal(witness({...p,elevation:0}).selectedDate,null);
 const inDelhi=witness({name:"New Delhi",latitude:28.6139,longitude:77.209,elevation:216});
 assert.equal(inDelhi.selectedDate,"2046-11-20");
 assert.equal(inDelhi.selectionBasis,"unique-nishita-ashtami");
 const card={title:"मासिक कृष्ण जन्माष्टमी",date:"2046-11-21",muhurtaRule:"monthly-krishna-calendar-only"};
 assert.deepEqual(separateAshtamiCards([card]),[card]);
 assert.equal(getFestivalMuhurta(card,{}).status,"rule-pending");
});
