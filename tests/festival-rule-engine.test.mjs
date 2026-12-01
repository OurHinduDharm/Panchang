import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  FESTIVAL_RULE_ENGINE_VERSION,
  buildFestivalRuleContexts,
  resolveFestivalObservance,
  resolveFestivalObservanceFromAnnualPanchang
} from "../festival-rule-engine.mjs";

const interval = (index, startTime, endTime, paksha) => ({ index, startTime, endTime, paksha });

test("engine exposes a stable version and resolves an explicit tithi rule year-independently", () => {
  const result = resolveFestivalObservance({
    id: "test-vinayaka",
    dateType: "tithi",
    ruleId: "vinayaka-chaturthi-madhyahna"
  }, 2031, [{
    date: "2031-09-10",
    masa: "भाद्रपद",
    sunrise: "2031-09-10T00:00:00Z",
    sunset: "2031-09-10T12:00:00Z",
    tithis: [interval(3, "2031-09-10T04:00:00Z", "2031-09-10T06:00:00Z", "शुक्ल पक्ष")]
  }]);
  assert.equal(FESTIVAL_RULE_ENGINE_VERSION, "1.0.0");
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-09-10");
  assert.equal(result.ruleId, "vinayaka-chaturthi-madhyahna");
  assert.equal(result.sourceReview, "pending-primary-source-review");
  assert.equal(result.selectionPolicy, "unique-karmakala-match-only");
  assert.equal(result.autoApproved, false);
  assert.equal(result.publishable, false);
});

test("unknown or omitted rule IDs never fall back to title matching", () => {
  const noRule = resolveFestivalObservance({
    id: "ram-navami",
    title: "रामनवमी",
    dateType: "tithi"
  }, 2031, []);
  const unknown = resolveFestivalObservance({
    id: "ram-navami",
    title: "रामनवमी",
    dateType: "tithi",
    ruleId: "guess-from-title"
  }, 2031, []);
  assert.equal(noRule.status, "manual-review");
  assert.ok(noRule.warnings.includes("explicit-observance-rule-id-required"));
  assert.equal(unknown.status, "manual-review");
  assert.ok(unknown.warnings.includes("unknown-or-unregistered-rule-id"));
});

test("explicit Gregorian fixed-date exception resolves the requested year only", () => {
  const result = resolveFestivalObservance({
    id: "fixed-remembrance-example",
    dateType: "fixed-gregorian",
    fixedDate: { month: 7, day: 28, source: "user-approved fixed-date reference" }
  }, 2031);
  assert.equal(result.selectedDate, "2031-07-28");
  assert.equal(result.ruleType, "fixed-gregorian");
  assert.equal(result.autoApproved, false);
  assert.equal(result.publishable, false);
});

test("fixed Gregorian exceptions reject missing provenance and impossible leap dates", () => {
  const missingSource = resolveFestivalObservance({
    id: "fixed-without-source",
    dateType: "fixed-gregorian",
    fixedDate: { month: 7, day: 28 }
  }, 2031);
  const leapDay = resolveFestivalObservance({
    id: "leap-day-memory",
    dateType: "fixed-gregorian",
    fixedDate: { month: 2, day: 29, source: "documented source" }
  }, 2031);
  assert.equal(missingSource.status, "manual-review");
  assert.equal(leapDay.status, "manual-review");
  assert.equal(leapDay.selectedDate, null);
});

test("unrecognized date types and invalid years fail closed", () => {
  assert.equal(resolveFestivalObservance({id:"x",dateType:"unknown"},2031).status, "manual-review");
  assert.equal(resolveFestivalObservance({id:"x",dateType:"tithi",ruleId:"ekadashi"},0).status, "insufficient-data");
});


test("annual Panchanga Hindi tithi intervals are adapted to rule-engine indices", () => {
  const contexts = buildFestivalRuleContexts([
    {
      date: "2031-09-10", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      sunrise: "2031-09-10T00:00:00Z", sunset: "2031-09-10T12:00:00Z",
      tithiIntervals: [{
        tithi: "चतुर्थी", paksha: "शुक्ल पक्ष",
        startTime: "2031-09-10T04:00:00Z", endTime: "2031-09-10T06:00:00Z"
      }]
    },
    {
      date: "2031-09-11", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      sunrise: "2031-09-11T00:01:00Z", sunset: "2031-09-11T12:01:00Z",
      tithiIntervals: [{
        tithi: "पञ्चमी", paksha: "शुक्ल पक्ष",
        startTime: "2031-09-10T22:00:00Z", endTime: "2031-09-11T20:00:00Z"
      }]
    }
  ]);
  assert.equal(contexts[0].tithis[0].index, 3);
  assert.equal(contexts[1].tithis[0].index, 4);
  assert.equal(contexts[1].previousSunrise, "2031-09-10T00:00:00Z");
  assert.equal(contexts[1].previousTithis[0].index, 3);
});

test("annual Panchanga adapter resolves a tithi observance without copying yearly dates", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "ganesh-chaturthi",
    dateType: "tithi",
    ruleId: "vinayaka-chaturthi-madhyahna"
  }, 2031, [{
    date: "2031-09-10", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
    sunrise: "2031-09-10T00:00:00Z", sunset: "2031-09-10T12:00:00Z",
    tithiIntervals: [{
      tithi: "चतुर्थी", paksha: "शुक्ल पक्ष",
      startTime: "2031-09-10T04:00:00Z", endTime: "2031-09-10T06:00:00Z"
    }]
  }]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-09-10");
  assert.equal(result.autoApproved, false);
  assert.equal(result.publishable, false);
});

test("annual adapter leaves missing moonrise unresolved instead of substituting sunrise", () => {
  const contexts = buildFestivalRuleContexts([{
    date: "2031-09-10", masa: "भाद्रपद", paksha: "कृष्ण पक्ष",
    sunrise: "2031-09-10T00:00:00Z", sunset: "2031-09-10T12:00:00Z",
    tithiIntervals: [{
      tithi: "चतुर्थी", paksha: "कृष्ण पक्ष",
      startTime: "2031-09-10T04:00:00Z", endTime: "2031-09-10T18:00:00Z"
    }]
  }]);
  assert.equal(contexts[0].tithis[0].index, 18);
  assert.equal(contexts[0].tithis[0].paksha, "कृष्ण पक्ष");
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "sankashti",
    dateType: "tithi",
    ruleId: "sankashti-moonrise"
  }, 2031, [{
    date: "2031-09-10", masa: "भाद्रपद", paksha: "कृष्ण पक्ष",
    sunrise: "2031-09-10T00:00:00Z", sunset: "2031-09-10T12:00:00Z",
    tithiIntervals: [{
      tithi: "चतुर्थी", paksha: "कृष्ण पक्ष",
      startTime: "2031-09-10T04:00:00Z", endTime: "2031-09-10T18:00:00Z"
    }]
  }]);
  assert.equal(result.status, "insufficient-data");
  assert.equal(result.selectedDate, null);
});


test("annual adapter scopes repeated Ekadashi profile to the explicit target tithi", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "shattila-ekadashi-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    targetTithiIndex: 10
  }, 2031, [
    {
      date: "2031-01-01", masa: "माघ",
      sunrise: "2031-01-01T06:00:00Z", sunset: "2031-01-01T18:00:00Z",
      tithiIntervals: [{ index: 10, startTime: "2031-01-01T05:00:00Z", endTime: "2031-01-01T07:00:00Z" }]
    },
    {
      date: "2031-01-02", masa: "माघ",
      sunrise: "2031-01-02T06:00:00Z", sunset: "2031-01-02T18:00:00Z",
      tithiIntervals: [{ index: 25, startTime: "2031-01-02T05:00:00Z", endTime: "2031-01-02T07:00:00Z" }]
    }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-01-01");
  assert.equal(result.evaluations.length, 1);
});

test("annual adapter rejects a target tithi outside the selected rule profile", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "invalid-ekadashi",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    targetTithiIndex: 11
  }, 2031, [{
    date: "2031-01-01", masa: "माघ",
    sunrise: "2031-01-01T06:00:00Z", sunset: "2031-01-01T18:00:00Z",
    tithiIntervals: [{ index: 11, startTime: "2031-01-01T05:00:00Z", endTime: "2031-01-01T07:00:00Z" }]
  }]);
  assert.equal(result.status, "manual-review");
  assert.ok(result.warnings.includes("target-tithi-selector-outside-rule-profile"));
});

test("indexed tithi intervals derive paksha when the source omits it", () => {
  const contexts = buildFestivalRuleContexts([{
    date: "2031-01-01", masa: "माघ",
    sunrise: "2031-01-01T06:00:00Z", sunset: "2031-01-01T18:00:00Z",
    tithiIntervals: [{ index: 25, startTime: "2031-01-01T05:00:00Z", endTime: "2031-01-01T07:00:00Z" }]
  }]);
  assert.equal(contexts[0].tithis[0].paksha, "कृष्ण पक्ष");
});


test("annual adapter rejects null, out-of-range, and contradictory indexed tithis", () => {
  const contexts = buildFestivalRuleContexts([{
    date: "2031-01-01", masa: "माघ",
    tithiIntervals: [
      { index: null, startTime: "2031-01-01T00:00:00Z", endTime: "2031-01-01T01:00:00Z" },
      { index: 30, startTime: "2031-01-01T01:00:00Z", endTime: "2031-01-01T02:00:00Z" },
      { index: 25, paksha: "शुक्ल पक्ष", startTime: "2031-01-01T02:00:00Z", endTime: "2031-01-01T03:00:00Z" },
      { index: 25, startTime: "2031-01-01T03:00:00Z", endTime: "2031-01-01T04:00:00Z" }
    ]
  }]);
  assert.deepEqual(contexts[0].tithis.map(row => row.index), [25]);
  assert.equal(contexts[0].tithis[0].paksha, "कृष्ण पक्ष");
});


test("annual adapter resolves Sankashti when local moonrise is supplied", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "sankashti-2031",
    dateType: "tithi",
    ruleId: "sankashti-moonrise",
    targetTithiIndex: 18
  }, 2031, [{
    date: "2031-09-10", masa: "भाद्रपद", paksha: "कृष्ण पक्ष",
    sunrise: "2031-09-10T00:00:00Z",
    sunset: "2031-09-10T12:00:00Z",
    moonrise: "2031-09-10T14:00:00Z",
    tithiIntervals: [{
      index: 18,
      startTime: "2031-09-10T13:00:00Z",
      endTime: "2031-09-10T15:00:00Z"
    }]
  }]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-09-10");
  assert.equal(result.evaluations[0].evidence[0].decisionMoment, "moonrise");
});

test("annual adapter scopes recurring tithis to an explicit lunar month and paksha", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "phalguna-ekadashi-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "फाल्गुन",
    paksha: "शुक्ल पक्ष",
    targetTithiIndex: 10
  }, 2031, [
    {
      date: "2031-01-01", masa: "माघ", paksha: "शुक्ल पक्ष",
      sunrise: "2031-01-01T06:00:00Z", sunset: "2031-01-01T18:00:00Z",
      tithiIntervals: [{ index: 10, startTime: "2031-01-01T05:00:00Z", endTime: "2031-01-01T07:00:00Z" }]
    },
    {
      date: "2031-01-31", masa: "फाल्गुन", paksha: "शुक्ल पक्ष",
      sunrise: "2031-01-31T06:00:00Z", sunset: "2031-01-31T18:00:00Z",
      tithiIntervals: [{ index: 9, startTime: "2031-01-31T05:00:00Z", endTime: "2031-01-31T07:00:00Z" }]
    },
    {
      date: "2031-02-01", masa: "फाल्गुन", paksha: "शुक्ल पक्ष",
      sunrise: "2031-02-01T06:00:00Z", sunset: "2031-02-01T18:00:00Z",
      tithiIntervals: [{ index: 10, startTime: "2031-02-01T05:00:00Z", endTime: "2031-02-01T07:00:00Z" }]
    }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-02-01");
  assert.equal(result.evaluations.length, 1);
});

test("annual adapter accepts an explicit Adhika lunar month but normalizes allowed-month checks", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "adhika-chaturthi-2031",
    dateType: "tithi",
    ruleId: "vinayaka-chaturthi-madhyahna",
    lunarMonth: "अधिक चैत्र",
    paksha: "शुक्ल पक्ष",
    targetTithiIndex: 3
  }, 2031, [{
    date: "2031-05-01", masa: "अधिक चैत्र", paksha: "शुक्ल पक्ष",
    sunrise: "2031-05-01T00:00:00Z", sunset: "2031-05-01T12:00:00Z",
    tithiIntervals: [{ index: 3, startTime: "2031-05-01T04:00:00Z", endTime: "2031-05-01T06:00:00Z" }]
  }]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-05-01");
});




const annual2031MonthFixture = JSON.parse(await readFile(
  new URL("./fixtures/annual-2031-month-kind-days.json", import.meta.url),
  "utf8"
));
const annual2031MonthDays = annual2031MonthFixture.days;

test("real 2031 annual Panchanga defaults named Bhadrapada to the regular month", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "bhadrapada-krishna-ekadashi-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "भाद्रपद",
    targetTithiIndex: 25
  }, 2031, annual2031MonthDays);

  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-08-13");
  assert.deepEqual(result.evaluations.map(item => item.date), ["2031-08-12", "2031-08-13"]);
});

test("real 2031 annual Panchanga selects only Adhika Bhadrapada when requested", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "adhika-bhadrapada-krishna-ekadashi-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "भाद्रपद",
    monthKind: "adhika",
    targetTithiIndex: 25
  }, 2031, annual2031MonthDays);

  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-09-12");
  assert.deepEqual(result.evaluations.map(item => item.date), ["2031-09-11", "2031-09-12"]);
});

test("real 2031 data with monthKind any exposes both occurrences for manual review", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "bhadrapada-krishna-ekadashi-any-month-kind-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "भाद्रपद",
    monthKind: "any",
    targetTithiIndex: 25
  }, 2031, annual2031MonthDays);

  assert.equal(result.status, "manual-review");
  assert.ok(result.warnings.includes("multiple-days-cover-karmakala-explicit-shastriya-tie-break-required"));
  assert.deepEqual(result.evaluations.map(item => item.date), ["2031-08-12", "2031-08-13", "2031-09-11", "2031-09-12"]);
  assert.equal(result.autoApproved, false);
  assert.equal(result.publishable, false);
});

test("an explicitly prefixed Adhika month keeps its exact intercalary meaning by default", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "adhika-bhadrapada-explicit-month-2031",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "अधिक भाद्रपद",
    targetTithiIndex: 25
  }, 2031, annual2031MonthDays);

  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2031-09-12");
  assert.deepEqual(result.evaluations.map(item => item.date), ["2031-09-11", "2031-09-12"]);
});

test("annual adapter fails closed for an unknown monthKind selector", () => {
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id: "invalid-month-kind",
    dateType: "tithi",
    ruleId: "ekadashi-smarta-udaya",
    lunarMonth: "भाद्रपद",
    monthKind: "intercalary",
    targetTithiIndex: 25
  }, 2031, annual2031MonthDays);

  assert.equal(result.status, "manual-review");
  assert.ok(result.warnings.includes("invalid-month-kind-selector"));
  assert.equal(result.selectedDate, null);
  assert.equal(result.publishable, false);
});


test("explicit regular or adhika monthKind requires a named lunar month", () => {
  for (const monthKind of ["regular", "adhika"]) {
    const result = resolveFestivalObservanceFromAnnualPanchang({
      id: "missing-lunar-month-" + monthKind,
      dateType: "tithi",
      ruleId: "ekadashi-smarta-udaya",
      monthKind,
      targetTithiIndex: 25
    }, 2031, annual2031MonthDays);
    assert.equal(result.status, "manual-review");
    assert.ok(result.warnings.includes("lunar-month-required-for-month-kind-selector"));
    assert.equal(result.selectedDate, null);
    assert.equal(result.publishable, false);
  }
});

test("an explicit regular or any selector cannot contradict an Adhika-prefixed month name", () => {
  for (const monthKind of ["regular", "any"]) {
    const result = resolveFestivalObservanceFromAnnualPanchang({
      id: "conflicting-month-selector-" + monthKind,
      dateType: "tithi",
      ruleId: "ekadashi-smarta-udaya",
      lunarMonth: "अधिक भाद्रपद",
      monthKind,
      targetTithiIndex: 25
    }, 2031, annual2031MonthDays);
    assert.equal(result.status, "manual-review");
    assert.ok(result.warnings.includes("conflicting-month-kind-and-prefixed-lunar-month"));
    assert.equal(result.selectedDate, null);
    assert.equal(result.publishable, false);
  }
});

test("Ratha Saptami sees Arunodaya in the previous sunrise partition in the 2030 annual export", async () => {
  const observance = {
    id: "ratha-saptami",
    dateType: "tithi",
    ruleId: "ratha-saptami-review",
    lunarMonth: "माघ",
    paksha: "शुक्ल पक्ष",
    targetTithiIndex: 6
  };
  const annual = JSON.parse(await readFile(
    new URL("../data/ohd-annual-panchang-review-2030.json", import.meta.url), "utf8"
  ));
  const result = resolveFestivalObservanceFromAnnualPanchang(observance, 2030, annual.dailyPanchang);
  assert.equal(result.selectedDate, "2030-02-09");
  assert.equal(result.selectionBasis, "magha-shukla-saptami-at-local-arunodaya");
  assert.equal(result.publishable, false);
});


test("2030 Pithoragarh Vikata Sankashti uses the documented no-moonrise-coverage fallback", async () => {
  const annual = JSON.parse(await readFile(
    new URL("../data/ohd-annual-panchang-review-2030.json", import.meta.url), "utf8"
  ));
  const result = resolveFestivalObservanceFromAnnualPanchang({
    id:"vikata-sankashti", dateType:"tithi", ruleId:"sankashti-moonrise",
    lunarMonth:"वैशाख", paksha:"कृष्ण पक्ष", targetTithiIndex:18
  }, 2030, annual.dailyPanchang);
  assert.equal(result.selectedDate,"2030-04-21");
  assert.equal(result.selectionBasis,"dharmasindhu-neither-moonrise-later-day");
  assert.equal(result.publishable,false);
});

test("annual Ekadashi adapter recognizes real Mohini Trisprisha and selects only an explicit householder policy",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
 const descriptor={id:"mohini",dateType:"tithi",ruleId:"ekadashi-smarta-udaya",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:10};
 const unresolved=resolveFestivalObservanceFromAnnualPanchang(descriptor,2030,annual.dailyPanchang);
 assert.equal(unresolved.status,"manual-review");
 assert.equal(unresolved.selectedDate,null);
 assert.equal(unresolved.evaluations[0].candidates.smartaHouseholderEarlier,"2030-05-13");
 const result=resolveFestivalObservanceFromAnnualPanchang({...descriptor,ekadashiTradition:"smarta-householder"},2030,annual.dailyPanchang);
 assert.equal(result.selectedDate,"2030-05-13");
 assert.equal(result.selectionBasis,"dharmasindhu-ekadashi-only-vriddhi-smarta-householder-earlier");
 assert.equal(result.publishable,false);
 assert.equal(result.autoApproved,false);
 assert.ok(result.warnings.includes("trisprisha-householder-date-only-special-parana-review-required"));
});

test("2030 annual Mohini resolver respects explicitly scoped later Vaishnava and Mumukshu selection",async()=>{
 const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2030.json",import.meta.url),"utf8"));
 const descriptor={id:"mohini",dateType:"tithi",ruleId:"ekadashi-smarta-udaya",lunarMonth:"वैशाख",paksha:"शुक्ल पक्ष",targetTithiIndex:10};
 for(const ekadashiTradition of ["vaishnava","smarta-mumukshu"]){
   const result=resolveFestivalObservanceFromAnnualPanchang({...descriptor,ekadashiTradition},2030,annual.dailyPanchang);
   assert.equal(result.selectedDate,"2030-05-14");
   assert.equal(result.publishable,false);
   assert.equal(result.autoApproved,false);
   assert.ok(result.warnings.includes("trisprisha-special-parana-review-required"));
 }
});

test("Shukla Manvadi separates intercalary shraddha and blocks an incomplete cycle", async () => {
  const {resolveAnnualShuklaManvadi} = await import("../festival-rule-engine.mjs");
  const {readFile} = await import("node:fs/promises");
  const annual = JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
  const result = resolveAnnualShuklaManvadi(annual.dailyPanchang);
  const rudra = result.filter(r => r.name === "रुद्रसावर्णि");
  assert.deepEqual(rudra.map(r => [r.monthKind,r.selectedDate]), [
    ["adhika","2031-08-21"],["regular","2031-09-19"]
  ]);
  const daksha = result.find(r => r.name === "दक्षसावर्णि");
  assert.equal(daksha.selectedDate,"2031-10-24");
  assert.equal(daksha.publishable,false);
  const broken = annual.dailyPanchang.filter(d => d.date !== "2031-10-23");
  assert.equal(resolveAnnualShuklaManvadi(broken).find(r=>r.name==="दक्षसावर्णि").selectedDate,null);
});

test("catalogue scope distinguishes ISKCON from general Vaishnava observances", async () => {
  const {inPublicFestivalScope} = await import("../festival-public-scope.mjs");
  for (const item of ["इस्कॉन एकादशी",{name:"ISKCON Janmashtami"},
    {title:"एकादशी",tradition:"iskcon"},{title:"एकादशी",articleLabel:"इस्कोन"}])
    assert.equal(inPublicFestivalScope(item),false);
  assert.equal(inPublicFestivalScope({title:"वैष्णव एकादशी"}),true);
});

test("regular Kartika Yama Dvitiya uses the local Aparahnas, including 2026 vriddhi", async () => {
  const {resolveAnnualYamaDvitiya} = await import("../festival-rule-engine.mjs");
  const {readFile} = await import("node:fs/promises");
  for (const date of ["2026-11-11","2027-10-31","2028-10-19","2029-11-07","2030-10-28","2031-11-16"]) {
    const year = date.slice(0,4);
    const annual = JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
    const result = resolveAnnualYamaDvitiya(annual.dailyPanchang);
    assert.equal(result.selectedDate,date);
    assert.equal(result.contentKey,"भाई दूज");
    assert.equal(resolveAnnualYamaDvitiya(annual.dailyPanchang.filter(d=>d.date!==date)).selectedDate,null);
  }
});

test("Manvadi decisions resolve standalone shared cards, including the 2028 Pithoragarh correction", async () => {
  const {resolveAnnualShuklaManvadi} = await import("../festival-rule-engine.mjs");
  const {readFile} = await import("node:fs/promises");
  const read = async path => JSON.parse(await readFile(new URL("../data/"+path,import.meta.url)));
  const annual = await read("ohd-annual-panchang-review-2028.json");
  const master = await read("festival-content-master.json");
  const result = resolveAnnualShuklaManvadi(annual.dailyPanchang);
  for (const row of result) assert.equal(master.templates.filter(t=>t.key===row.contentKey).length,1);
  const decision = result.find(row => row.name==="स्वायम्भुव");
  const march = await read("festivals/2028-03.json");
  const cards = march.events.filter(row=>row.title==="स्वायम्भुव मन्वादि तिथि");
  assert.equal(cards.length,1);
  assert.equal(cards[0].date,decision.selectedDate);
  assert.match(cards[0].description,/शुक्ल तृतीया/);
  assert.doesNotMatch(cards[0].description,/द्वितीया|युगादि/);
});


test("Matsya Jayanti uses local Aparahna, not sunrise or Manvadi Purvahna", () => {
  const descriptor={id:"matsya",dateType:"tithi",ruleId:"matsya-jayanti-aparahna",lunarMonth:"चैत्र",monthKind:"regular"};
  const day=(date,start,end,masa="चैत्र")=>({date,masa,paksha:"शुक्ल पक्ष",
    sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",
    tithiIntervals:[interval(2,date+start,date+end,"शुक्ल पक्ष")]});
  const first=day("2031-04-09","T06:00:00Z","T23:59:00Z");
  const second=day("2031-04-10","T00:00:00Z","T06:00:00Z");
  const unique=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[first,second]);
  assert.equal(unique.selectedDate,first.date);
  assert.equal(unique.publishable,false);
  assert.equal(unique.autoApproved,false);
  const both=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[first,day(second.date,"T00:00:00Z","T10:00:00Z")]);
  assert.equal(both.status,"manual-review");
  assert.equal(both.selectedDate,null);
  const continuousFirst={...first,tithiIntervals:[interval(2,first.date+"T06:00:00Z",second.date+"T00:00:00Z","शुक्ल पक्ष")]};
  const fullSecond=day(second.date,"T00:00:00Z","T10:00:00Z");
  const equal=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[continuousFirst,fullSecond]);
  assert.equal(equal.selectedDate,first.date);
  assert.equal(equal.selectionBasis,"nirnayasindhu-equal-full-birth-windows-earlier");
  const partialSecond=day(second.date,"T00:00:00Z","T08:00:00Z");
  const unequal=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[continuousFirst,partialSecond]);
  assert.equal(unequal.selectedDate,first.date);
  assert.equal(unequal.publishable,false);
  assert.ok(unequal.warnings.includes("complete-over-partial-window-interpretation-review-required"));
  const partialFirst={...continuousFirst,tithiIntervals:[interval(2,first.date+"T08:00:00Z",second.date+"T00:00:00Z","शुक्ल पक्ष")]};
  assert.equal(resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[partialFirst,partialSecond]).selectedDate,null);
  const noOverlap=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[second]);
  assert.equal(noOverlap.selectedDate,null);
  const adhika=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[{...first,masa:"अधिक चैत्र"}]);
  assert.equal(adhika.selectedDate,null);
});

test("2028 Matsya duplicate: independently report both local Aparahna candidates before migration",async()=>{
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2028.json",import.meta.url),"utf8"));
  const result=resolveFestivalObservanceFromAnnualPanchang({id:"matsya",dateType:"tithi",ruleId:"matsya-jayanti-aparahna",lunarMonth:"चैत्र",monthKind:"regular"},2028,annual.dailyPanchang);
  assert.equal(result.publishable,false);
  assert.ok(result.evaluations?.length>=2);
  assert.equal(result.selectedDate,"2028-03-28");
  assert.equal(result.selectionBasis,"matsya-complete-over-partial-birth-window-review");
  console.log("2028 Matsya review:",JSON.stringify({status:result.status,selectedDate:result.selectedDate,evaluations:result.evaluations}));
});

test("independent avatar profiles distinguish Varaha afternoon and Kurma/Kalki evening",()=>{
  const cases=[
    ["varaha-jayanti-aparahna","भाद्रपद",2,"T07:30:00Z","T09:00:00Z","T10:00:00Z","T11:00:00Z"],
    ["kurma-jayanti-sayahna-review","वैशाख",14,"T10:00:00Z","T11:00:00Z","T07:30:00Z","T09:00:00Z"],
    ["kalki-jayanti-sayahna-review","श्रावण",5,"T10:00:00Z","T11:00:00Z","T07:30:00Z","T09:00:00Z"]
  ];
  for(const [ruleId,masa,index,start,end,wrongStart,wrongEnd] of cases){
    const descriptor={id:ruleId,dateType:"tithi",ruleId,lunarMonth:masa,monthKind:"regular"};
    const day=(date,a,b,month=masa)=>({date,masa:month,paksha:"शुक्ल पक्ष",sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",tithiIntervals:[interval(index,date+a,date+b,"शुक्ल पक्ष")]});
    const first=day("2031-06-10",start,end);
    const second=day("2031-06-11",wrongStart,wrongEnd);
    const resolved=resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[first,second]);
    assert.equal(resolved.selectedDate,first.date,ruleId);
    assert.equal(resolved.publishable,false);
    assert.equal(resolved.autoApproved,false);
    assert.equal(resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[second]).selectedDate,null);
    assert.equal(resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[first,day(second.date,start,end)]).selectedDate,null);
    assert.equal(resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,[{...first,masa:"अधिक "+masa}]).selectedDate,null);
  }
});

test("annual avatar review reports independent candidates for 2026–2031",async()=>{
  const cases=[["varaha-jayanti-aparahna","भाद्रपद"],["kurma-jayanti-sayahna-review","वैशाख"],["kalki-jayanti-sayahna-review","श्रावण"]];
  for(const year of [2026,2027,2028,2029,2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    for(const [ruleId,lunarMonth] of cases){
      const result=resolveFestivalObservanceFromAnnualPanchang({id:ruleId,dateType:"tithi",ruleId,lunarMonth,monthKind:"regular"},year,annual.dailyPanchang);
      assert.equal(result.publishable,false);
      assert.ok(result.evaluations?.length>0,year+" "+ruleId);
      console.log("Avatar review:",JSON.stringify({year,ruleId,status:result.status,date:result.selectedDate}));
    }
  }
});


test("Vamana source-specific annual cycle prefers Dwadashi Shravana, then Ekadashi exception",()=>{
  const descriptor={id:"vamana",dateType:"tithi",ruleId:"vamana-jayanti-madhyahna-review",lunarMonth:"भाद्रपद",monthKind:"regular"};
  const date=i=>"2031-09-"+String(10+i).padStart(2,"0");
  const time=(i,h=0)=>date(i)+"T"+String(h).padStart(2,"0")+":00:00Z";
  const make=(e,d)=>[0,1,2,3].map(i=>({date:date(i),masa:"भाद्रपद",paksha:"शुक्ल पक्ष",sunrise:time(i),sunset:time(i,12),
    tithiIntervals:i===2?[interval(11,time(i),time(i,18),"शुक्ल पक्ष"),interval(12,time(i,18),time(i+1),"शुक्ल पक्ष")]:[interval([9,10,11,12][i],time(i),time(i+1),"शुक्ल पक्ष")],
    nakshatraIntervals:[interval([19,e,d,23][i],time(i),time(i+1))]}));
  const resolve=days=>resolveFestivalObservanceFromAnnualPanchang(descriptor,2031,days);
  const normal=resolve(make(20,21));
  assert.equal(normal.selectedDate,date(2));assert.equal(normal.publishable,false);
  assert.equal(resolve(make(21,22)).selectedDate,date(1));
  assert.equal(resolve(make(19,20)).selectedDate,date(2));
  const cursor=make(20,21);
  cursor[2].nakshatraIntervals=[interval(21,time(2),time(2,9)),interval(22,date(2)+"T09:01:00Z",time(3))];
  assert.equal(resolve(cursor).selectedDate,date(2));
  assert.ok(resolve(cursor).evaluations.some(x=>x.normalizedCursorGaps.length===1));
  const larger=make(20,21);
  larger[2].nakshatraIntervals=[interval(21,time(2),time(2,9)),interval(22,date(2)+"T09:02:00Z",time(3))];
  assert.equal(resolve(larger).selectedDate,null);
  const skipped=make(20,21);
  skipped[2].nakshatraIntervals=[interval(20,time(2),time(2,9)),interval(22,date(2)+"T09:01:00Z",time(3))];
  assert.equal(resolve(skipped).selectedDate,null);
  const both=make(21,21);
  both[1].tithiIntervals=[interval(10,time(1),time(1,18),"शुक्ल पक्ष"),interval(11,time(1,18),time(2),"शुक्ल पक्ष")];
  assert.equal(resolve(both).selectedDate,date(1));
  const incomplete=make(20,21);incomplete[2].nakshatraIntervals=[];
  assert.equal(resolve(incomplete).selectedDate,null);
  const missing=make(20,21);missing.splice(1,1);
  assert.equal(resolve(missing).selectedDate,null);
  assert.equal(resolveFestivalObservanceFromAnnualPanchang({...descriptor,monthKind:"adhika"},2031,make(20,21)).selectedDate,null);
});

test("Vamana review reports actual annual cycle evidence without approving dates",async()=>{
  for(const year of [2026,2027,2028,2029,2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    const result=resolveFestivalObservanceFromAnnualPanchang({id:"vamana",dateType:"tithi",ruleId:"vamana-jayanti-madhyahna-review",lunarMonth:"भाद्रपद",monthKind:"regular"},year,annual.dailyPanchang);
    assert.equal(result.publishable,false);assert.equal(result.autoApproved,false);
    assert.ok(result.evaluations.every(x=>x.nakshatraComplete),year+" cursor normalization must preserve continuous evidence");
    assert.equal(result.selectedDate,({2026:"2026-09-22",2027:"2027-09-11",2028:"2028-08-31",2029:"2029-09-18",2030:"2030-09-08",2031:"2031-09-27"})[year]);
    console.log("Vamana review:",JSON.stringify({year,status:result.status,date:result.selectedDate,warnings:result.warnings,evaluations:result.evaluations}));
  }
});


test("Krishna Manvadi uses fourth daylight fifth, keeps month hypotheses separate, never approves",async()=>{
  const {reviewAnnualKrishnaManvadi}=await import("../festival-rule-engine.mjs");
  const day=(date,masa,rows)=>({date,masa,paksha:"कृष्ण पक्ष",
    sunrise:date+"T00:00:00Z",sunset:date+"T10:00:00Z",sunriseTithi:{masa},
    tithiIntervals:rows.map(([index,startTime,endTime])=>({index,startTime,endTime}))});
  const days=[
    day("2030-09-01","भाद्रपद",[[21,"2030-09-01T00:00:00Z","2030-09-02T00:00:00Z"]]),
    day("2030-09-02","भाद्रपद",[[21,"2030-09-02T00:00:00Z","2030-09-02T08:30:00Z"],[22,"2030-09-02T08:30:00Z","2030-09-03T00:00:00Z"]]),
    day("2030-09-03","भाद्रपद",[[22,"2030-09-03T00:00:00Z","2030-09-03T07:00:00Z"],[23,"2030-09-03T07:00:00Z","2030-09-04T00:00:00Z"]]),
    day("2030-09-04","भाद्रपद",[[23,"2030-09-04T00:00:00Z","2030-09-05T00:00:00Z"]])
  ];
  const r=reviewAnnualKrishnaManvadi(days);
  assert.equal(r.length,2); // printed-name and MCh tithi-only witnesses stay distinct
  const printed=r.filter(row=>row.hypothesis==="printed-amanta-converted");
  assert.equal(printed.length,1);
  assert.ok(r.some(row=>row.hypothesis==="muhurta-chintamani-shravana-source-normalized"));
  const [item]=printed;
  assert.equal(item.name,"इन्द्रसावर्णि");
  assert.equal(item.hypothesis,"printed-amanta-converted");
  assert.equal(item.candidateDate,"2030-09-03");
  assert.equal(item.selectedDate,null);
  assert.equal(item.publishable,false);
  assert.equal(item.monthKind,"regular");
  assert.deepEqual(item.windows,[{date:"2030-09-03",start:"2030-09-03T06:00:00.000Z",end:"2030-09-03T07:00:00.000Z"}]);
  const adhika=days.map(d=>({...d,masa:"अधिक भाद्रपद",sunriseTithi:{masa:"अधिक भाद्रपद"}}));
  assert.equal(reviewAnnualKrishnaManvadi(adhika)[0].monthKind,"adhika");
  assert.equal(reviewAnnualKrishnaManvadi(adhika)[0].candidateDate,item.candidateDate);
  const broken=structuredClone(days);broken[2].tithiIntervals[0].endTime="2030-09-03T06:30:00Z";
  assert.equal(reviewAnnualKrishnaManvadi(broken)[0].candidateDate,null);
  assert.equal(reviewAnnualKrishnaManvadi(days.slice(1))[0].candidateDate,null);
});

test("real annual Krishna Manvadi evidence does not overwrite established Shukla or public names",async()=>{
  const {reviewAnnualKrishnaManvadi}=await import("../festival-rule-engine.mjs");
  const {readFile}=await import("node:fs/promises");
  for(const year of [2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    const rows=reviewAnnualKrishnaManvadi(annual.dailyPanchang);
    assert.ok(rows.some(r=>r.hypothesis==="printed-amanta-converted"&&r.index===22));
    assert.ok(rows.some(r=>r.hypothesis.startsWith("dharmasindhu-")&&r.index===29));
    assert.ok(rows.every(r=>r.selectedDate===null&&r.publishable===false));
    console.log("KRISHNA_MANVADI_REVIEW_"+year+"="+JSON.stringify(rows));
  }
});


test("Yugadi independently retains all four lunar positions, naming alternatives and month conventions",async()=>{
  const {yugadiSlots}=await import("../manvadi-observances.mjs");
  assert.deepEqual(yugadiSlots.map(r=>[r.month,r.index]),[["वैशाख",2],["कार्तिक",8],["आश्विन",27],["फाल्गुन",29]]);
  assert.ok(yugadiSlots.every(r=>r.existingName!==r.printedName));
  const {reviewAnnualYugadi}=await import("../festival-rule-engine.mjs");
  const {readFile}=await import("node:fs/promises");
  for(const year of [2030,2031]){
    const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url),"utf8"));
    const rows=reviewAnnualYugadi(annual.dailyPanchang);
    for(const slot of yugadiSlots){
      const items=rows.filter(r=>r.slotId===slot.id&&r.monthConvention==="purnimanta-normalized");
      assert.ok(items.length>0,slot.id+" "+year);
      assert.ok(items.every(r=>r.month===slot.month&&r.index===slot.index));
      assert.ok(items.every(r=>r.namingAlternatives.existingCatalogue===slot.existingName&&r.namingAlternatives.printedReference===slot.printedName));
    }
    assert.ok(rows.every(r=>r.selectedDate===null&&r.status==="manual-review"&&r.publishable===false&&r.autoApproved===false));
    assert.ok(rows.some(r=>r.candidateDate!==null));
    console.log("YUGADI_REVIEW_"+year+"="+JSON.stringify(rows));
  }
});

test("Yugadi Krishna distinguishes fourth-fifth Aparahna from broad half-day hypothesis",async()=>{
  const {reviewAnnualYugadi}=await import("../festival-rule-engine.mjs");
  const day=(date,rows)=>({date,masa:"आश्विन",paksha:"कृष्ण पक्ष",
    sunrise:date+"T00:00:00Z",sunset:date+"T10:00:00Z",sunriseTithi:{masa:"आश्विन"},
    tithiIntervals:rows.map(([index,startTime,endTime])=>({index,startTime,endTime}))});
  const days=[
    day("2030-09-01",[[26,"2030-09-01T00:00:00Z","2030-09-02T00:00:00Z"]]),
    day("2030-09-02",[[26,"2030-09-02T00:00:00Z","2030-09-02T08:30:00Z"],[27,"2030-09-02T08:30:00Z","2030-09-03T00:00:00Z"]]),
    day("2030-09-03",[[27,"2030-09-03T00:00:00Z","2030-09-03T07:00:00Z"],[28,"2030-09-03T07:00:00Z","2030-09-04T00:00:00Z"]]),
    day("2030-09-04",[[28,"2030-09-04T00:00:00Z","2030-09-05T00:00:00Z"]])
  ];
  const rows=reviewAnnualYugadi(days);
  assert.equal(rows.length,2);
  const fourth=rows.find(r=>r.windowPolicy==="dharmasindhu-fourth-fifth-daylight");
  const half=rows.find(r=>r.windowPolicy==="nirnayasindhu-half-day-aparahna-hypothesis");
  assert.equal(fourth.candidateDate,"2030-09-03");
  assert.equal(half.candidateDate,null);
  assert.equal(half.windows.length,2);
  assert.equal(fourth.selectedDate,null);
  const adhika=days.map(d=>({...d,masa:"अधिक आश्विन",sunriseTithi:{masa:"अधिक आश्विन"}}));
  assert.ok(reviewAnnualYugadi(adhika).every(r=>r.monthKind==="adhika"));
  const broken=structuredClone(days);broken[2].tithiIntervals[0].endTime="2030-09-03T06:30:00Z";
  assert.ok(reviewAnnualYugadi(broken).every(r=>r.candidateDate===null));
});

test("named textual alternatives keep independent annual evidence without publication",async () => {
  const {reviewAnnualYugadi,reviewAnnualNirajana} = await import("../festival-rule-engine.mjs");
  const {readFile} = await import("node:fs/promises");
  for (const [year,fullMoon,bhadra] of [[2030,"2030-02-18","2030-09-08"],[2031,"2031-02-07","2031-09-27"]]) {
    const url = new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url);
    const {dailyPanchang} = JSON.parse(await readFile(url,"utf8"));
    const variant = reviewAnnualYugadi(dailyPanchang).filter(row => row.source === "smritichandrika-brahmapurana");
    assert.deepEqual(variant.map(row => [row.sourceName,row.candidateDate,row.selectedDate]),[["कलियुग",fullMoon,null]]);
    const nights = reviewAnnualNirajana(dailyPanchang);
    assert.equal(nights.find(row => row.source === "narada-sanskrit-urja").month,"कार्तिक");
    assert.deepEqual(nights.filter(row => row.candidateDate).map(row => [row.month,row.candidateDate]),[["भाद्रपद",bhadra]]);
    assert.ok(nights.every(row => row.selectedDate === null && row.publishable === false));
    const incomplete = dailyPanchang.map(day => day.date === bhadra ? {...day,sunset:null} : day);
    assert.ok(reviewAnnualNirajana(incomplete).every(row => row.candidateDate === null));
  }
});

test("Yama Dvitiya holds conflicting regular and adhika samples inside the same tithi",async()=>{
  const {resolveAnnualYamaDvitiya}=await import("../festival-rule-engine.mjs");
  const {dailyPanchang}=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
  const day=dailyPanchang.find(day=>day.date==="2031-11-16");
  day.sunriseTithi.masa="अधिक कार्तिक";
  assert.equal(resolveAnnualYamaDvitiya(dailyPanchang).selectedDate,null);
});

test("named tithi without a unique paksha cannot supply a karmakala candidate",()=>{
  const [day]=buildFestivalRuleContexts([{tithiIntervals:[
    {tithi:"द्वितीया"},{tithi:"पूर्णिमा",paksha:"कृष्ण पक्ष"},{tithi:"अमावस्या"},
    {tithi:"द्वितीया",paksha:"कृष्ण पक्ष"}
  ]}]);
  assert.deepEqual(day.tithis.map(row=>row.index),[29,16]);
});


test("Bhavishya Kartika Nirajana nightfall source retains geometric sunset evidence without approving date",async()=>{
  const {reviewAnnualNirajana}=await import("../festival-rule-engine.mjs");
  const day=(date,parts)=>({date,masa:"कार्तिक",paksha:"शुक्ल पक्ष",
    sunrise:date+"T00:00:00Z",sunset:date+"T12:00:00Z",
    sunriseTithi:{masa:"कार्तिक"},
    tithiIntervals:parts.map(([index,startTime,endTime])=>({index,startTime,endTime}))});
  const days=[
    day("2030-11-01",[[9,"2030-11-01T00:00:00Z","2030-11-01T18:00:00Z"],[10,"2030-11-01T18:00:00Z","2030-11-02T00:00:00Z"]]),
    day("2030-11-02",[[10,"2030-11-02T00:00:00Z","2030-11-02T14:00:00Z"],[11,"2030-11-02T14:00:00Z","2030-11-03T00:00:00Z"]]),
    day("2030-11-03",[[11,"2030-11-03T00:00:00Z","2030-11-03T15:00:00Z"],[12,"2030-11-03T15:00:00Z","2030-11-04T00:00:00Z"]]),
    day("2030-11-04",[[12,"2030-11-04T00:00:00Z","2030-11-05T00:00:00Z"]])
  ];
  const [row]=reviewAnnualNirajana(days);
  assert.equal(row.source,"narada-sanskrit-urja");
  assert.equal(row.corroboratingSource,"bhavishya-uttara-71-28-kartika-rajanimukha");
  assert.equal(row.windows.length,2);
  assert.deepEqual(row.sunsetBoundaryEvidence,[{date:"2030-11-03",
    start:"2030-11-03T12:00:00.000Z",end:"2030-11-03T15:00:00.000Z",coverageMs:10800000}]);
  assert.equal(row.sunsetBoundaryCandidateDate,"2030-11-03");
  assert.equal(row.candidateDate,null);
  assert.equal(row.selectedDate,null);
  assert.equal(row.publishable,false);
  const adhika=days.map(d=>({...d,masa:"अधिक कार्तिक",sunriseTithi:{masa:"अधिक कार्तिक"}}));
  assert.equal(reviewAnnualNirajana(adhika)[0].sunsetBoundaryCandidateDate,null);
  const incomplete=structuredClone(days);incomplete[2].sunset=null;
  assert.equal(reviewAnnualNirajana(incomplete)[0].sunsetBoundaryCandidateDate,null);
});

test("Purusharthachintamani shraddha keeps the paksha-specific ritual period and source disagreement", async () => {
  const {reviewAnnualYugadi} = await import("../festival-rule-engine.mjs");
  for (const [year, tritiya, trayodashi, amavasya] of [
    [2026,"04-19","10-08","02-17"], [2027,"05-08","09-28",null],
    [2028,"04-27","09-16",null], [2029,"05-16","10-05","02-13"],
    [2030,"05-05","09-25","03-03"], [2031,"04-24",null,"02-21"]
  ]) {
    const annual = JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-"+year+".json",import.meta.url)));
    const rows = reviewAnnualYugadi(annual.dailyPanchang);
    for (const [slot,date] of [["vaishakha-shukla-tritiya",tritiya],
      ["ashwina-krishna-trayodashi",trayodashi],["phalguna-krishna-amavasya",amavasya]]) {
      const row = rows.find(r => r.slotId === slot && r.monthConvention === "purnimanta-normalized");
      assert.equal(row.purusharthachintamaniShraddha.candidateDate,date && year+"-"+date);
      assert.equal(row.selectedDate,null);
      if (!date) {
        assert.equal(row.purusharthachintamaniShraddha.candidateDate,null);
        assert.ok([0,2].includes(row.purusharthachintamaniShraddha.windows.length));
      }
    }
    assert.ok(rows.filter(r=>r.monthConvention==="printed-already-purnimanta")
      .every(r=>!r.purusharthachintamaniShraddha));
  }
});

test("Shukla shraddha applies both/neither precedence only to complete adjacent days", async () => {
  const {reviewYugadiCycles} = await import("../manvadi-observances.mjs");
  function cycle(startHour,endHour) {
    const dates = [1,2,3,4,5].map(n=>"2030-05-0"+n);
    const midnight = date=>date+"T00:00:00Z";
    const time = (date,hour)=>date+"T"+hour+":00:00Z";
    const days=dates.slice(0,4).map((date,i)=>({date,masa:"वैशाख",sunriseMasa:"वैशाख",
      sunrise:midnight(date),sunset:time(date,"10"),tithis:[]}));
    const row=(index,startTime,endTime)=>({index,startTime,endTime});
    const a=time(dates[1],startHour), b=time(dates[2],endHour);
    days[0].tithis=[row(1,midnight(dates[0]),midnight(dates[1]))];
    days[1].tithis=[row(1,midnight(dates[1]),a),row(2,a,midnight(dates[2]))];
    days[2].tithis=[row(2,midnight(dates[2]),b),row(3,b,midnight(dates[3]))];
    days[3].tithis=[row(3,midnight(dates[3]),midnight(dates[4]))];
    return days;
  }
  const evidence=days=>reviewYugadiCycles(days)[0].purusharthachintamaniShraddha;
  for (const [start,end,expected,count] of [["04","05","03",2],["05","04","02",1],["04","04","02",1]]) {
    const item=evidence(cycle(start,end));
    assert.equal(item.candidateDate,"2030-05-"+expected);
    assert.equal(item.windows.length,count);
    assert.equal(item.publishable,false);
  }
  const broken=cycle("05","04");
  broken[1].tithis[1].endTime="2030-05-02T23:59:00Z";
  assert.equal(evidence(broken).candidateDate,null);
});

test("Narasimha witnesses retain distinct tithi intervals even at kshaya and vriddhi",async()=>{
  const {reviewAnnualNarasimhaDwadashi}=await import("../festival-rule-engine.mjs");
  const annual=JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2031.json",import.meta.url)));
  const rows=reviewAnnualNarasimhaDwadashi(annual.dailyPanchang);
  assert.deepEqual(rows.map(r=>[r.month,r.index,r.tithiParts.map(w=>w.date)]),[
    ["फाल्गुन",11,["2031-03-04","2031-03-05","2031-03-06"]],
    ["फाल्गुन",26,["2031-02-18"]],["चैत्र",26,["2031-03-19","2031-03-20"]]
  ]);
  assert.ok(rows.every(r=>r.selectedDate===null&&!r.publishable));
});

test("Krishna Padmanabha is a reference name, not a public independent vrata", async () => {
  const {inPublicFestivalScope} = await import("../festival-public-scope.mjs");
  for (const item of ["कृष्ण पद्मनाभ द्वादशी", "कृष्ण-पद्मनाभ द्वादशी",
    {title:"कृष्ण–पद्मनाभ द्वादशी व्रत"}, {observanceId:"krishna-padmanabha"}]) {
    assert.equal(inPublicFestivalScope(item), false);
  }
  for (const item of ["पद्मनाभ द्वादशी", "गोवत्स द्वादशी", "कार्तिक कृष्ण द्वादशी",
    {title:"गोवत्स द्वादशी",description:"कृष्ण-पद्मनाभ द्वादशी नाम का संदर्भ"}]) {
    assert.equal(inPublicFestivalScope(item), true);
  }
  const {readFile} = await import("node:fs/promises");
  for (const year of [2027, 2030]) {
    const data = JSON.parse(await readFile(new URL(`../data/festivals/${year}-10.json`, import.meta.url), "utf8"));
    assert.ok(data.events.every(inPublicFestivalScope), "public October catalogue must respect scope");
    assert.ok(data.events.some(e => e.title === "गोवत्स द्वादशी"));
    assert.ok(data.events.some(e => /पद्मनाभ/.test(e.title) && /आश्विन शुक्ल/.test(e.hinduTithi || "")));
  }
});
