import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getFestivalMuhurta } from "../festival-muhurta.js";
import { separateAshtamiCards } from "../festival-public-scope.mjs";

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
    ["2027-08.json", "2027-08-25"],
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
