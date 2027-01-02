import test from "node:test";
import assert from "node:assert/strict";
import { evaluateObservanceRule, getObservanceRuleProfile, resolveObservanceCandidates } from "../festival-observance-rules.mjs";

const interval = (index, startTime, endTime, paksha) => ({ index, startTime, endTime, paksha });

test("Pradosh requires Trayodashi overlap with the first fifth of the local night", () => {
  const sunset = "2026-11-07T12:30:00.000Z";
  const nextSunrise = "2026-11-08T00:30:00.000Z";
  const result = evaluateObservanceRule("pradosh", {
    date: "2026-11-07", sunset, nextSunrise,
    tithis: [interval(27, "2026-11-07T13:00:00Z", "2026-11-07T15:00:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "pradosh");
  assert.equal(result.finalDate, null);
});

test("Sankashti requires Krishna Chaturthi to be active at local moonrise", () => {
  const result = evaluateObservanceRule("sankashti-moonrise", {
    date: "2026-11-27", moonrise: "2026-11-27T12:00:00.000Z",
    tithis: [interval(18, "2026-11-27T11:00:00Z", "2026-11-27T13:00:00Z", "कृष्ण पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "moonrise");
});

test("Sankashti rejects a Chaturthi that starts after moonrise", () => {
  const result = evaluateObservanceRule("sankashti-moonrise", {
    date: "2026-11-27", moonrise: "2026-11-27T12:00:00.000Z",
    tithis: [interval(18, "2026-11-27T12:00:01Z", "2026-11-27T13:00:00Z", "कृष्ण पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
});

test("Masik Shivaratri requires Krishna Chaturdashi during Nishita", () => {
  const result = evaluateObservanceRule("masik-shivaratri-nishita", {
    date: "2026-11-07", sunset: "2026-11-07T12:30:00Z",
    nextSunrise: "2026-11-08T00:30:00Z",
    tithis: [interval(28, "2026-11-07T17:00:00Z", "2026-11-07T19:00:00Z", "कृष्ण पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "nishita");
});

test("Vinayaka Chaturthi requires Shukla Chaturthi during Madhyahna", () => {
  const result = evaluateObservanceRule("vinayaka-chaturthi-madhyahna", {
    date: "2026-09-14", sunrise: "2026-09-14T00:00:00Z",
    sunset: "2026-09-14T12:00:00Z",
    tithis: [interval(3, "2026-09-14T04:00:00Z", "2026-09-14T06:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "madhyahna");
});

test("wrong paksha does not satisfy a profile that specifies paksha", () => {
  const result = evaluateObservanceRule("vinayaka-chaturthi-madhyahna", {
    date: "2026-09-14", sunrise: "2026-09-14T00:00:00Z",
    sunset: "2026-09-14T12:00:00Z",
    tithis: [interval(3, "2026-09-14T04:00:00Z", "2026-09-14T06:00:00Z", "कृष्ण पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
});

test("unknown or missing data never guesses a rule or approves a date", () => {
  const unknown = evaluateObservanceRule("unknown-observance-rule", { date: "2026-08-20" });
  assert.equal(unknown.status, "manual-review");
  assert.equal(unknown.autoApproved, false);
  const missing = evaluateObservanceRule("pradosh", { date: "2026-11-07", tithis: [] });
  assert.equal(missing.status, "insufficient-data");
});

test("profile metadata makes the pending source-review boundary explicit", () => {
  const profile = getObservanceRuleProfile("mahashivaratri-nishita");
  assert.equal(profile.id, "mahashivaratri-nishita");
  assert.equal(profile.label, "महाशिवरात्रि");
  assert.equal(profile.sourceReview, "primary-text-consulted-two-night-tie-break-pending");
  assert.equal(profile.tradition, "smarta-review-default");
  assert.equal(profile.ruleVersion, "0.3.0");
  assert.equal(getObservanceRuleProfile("masik-shivaratri-nishita").label, "मासिक शिवरात्रि");
  assert.equal(getObservanceRuleProfile("ekadashi").id, "ekadashi-smarta-udaya");
});

test("explicit conflicting paksha is rejected while index-coded tithi can stand alone", () => {
  const result = evaluateObservanceRule("sankashti-moonrise", {
    date: "2026-11-27", moonrise: "2026-11-27T12:00:00.000Z",
    tithis: [interval(18, "2026-11-27T11:00:00Z", "2026-11-27T13:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
});

test("missing tithi intervals are insufficient data, not a negative date decision", () => {
  const result = evaluateObservanceRule("pradosh", {
    date: "2026-11-07", sunset: "2026-11-07T12:30:00Z",
    nextSunrise: "2026-11-08T00:30:00Z", tithis: []
  });
  assert.equal(result.status, "insufficient-data");
  assert.ok(result.warnings.includes("tithi-intervals-missing"));
});

test("Pradosh uses three night-length-aware muhurtas after sunset", () => {
  const result = evaluateObservanceRule("pradosh-trayodashi", {
    date: "2026-06-01", sunset: "2026-06-01T18:00:00Z",
    nextSunrise: "2026-06-02T00:00:00Z",
    tithis: [interval(12, "2026-06-01T18:30:00Z", "2026-06-01T19:00:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].windowEnd, "2026-06-01T19:12:00.000Z");
});

test("Smarta Ekadashi requires Ekadashi at sunrise", () => {
  const result = evaluateObservanceRule("ekadashi-smarta-udaya", {
    date: "2026-11-20", sunrise: "2026-11-20T00:30:00Z",
    tithis: [interval(10, "2026-11-19T22:00:00Z", "2026-11-20T20:00:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "sunrise");
});

test("Smarta Ekadashi does not select the second sunrise of a vriddhi tithi", () => {
  const result = evaluateObservanceRule("ekadashi-smarta-udaya", {
    date: "2026-11-21", sunrise: "2026-11-21T00:30:00Z",
    previousSunrise: "2026-11-20T00:30:00Z",
    previousTithis: [interval(10, "2026-11-19T22:00:00Z", "2026-11-21T20:00:00Z")],
    tithis: [interval(10, "2026-11-19T22:00:00Z", "2026-11-21T20:00:00Z")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("vriddhi-tithi-first-sunrise-only"));
});

test("Smarta Janmashtami checks Krishna Ashtami at Nishita and records Rohini separately", () => {
  const result = evaluateObservanceRule("janmashtami-smarta-nishita", {
    date: "2026-08-20", masa: "भाद्रपद", sunset: "2026-08-20T13:00:00Z",
    nextSunrise: "2026-08-21T00:00:00Z",
    tithis: [interval(22, "2026-08-20T17:00:00Z", "2026-08-20T20:00:00Z", "कृष्ण पक्ष")],
    nakshatraIntervals: [interval(3, "2026-08-20T18:00:00Z", "2026-08-20T19:00:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.nakshatraEvidence[0].index, 3);
});

test("Navratri day count uses Shukla tithi at sunrise", () => {
  const result = evaluateObservanceRule("navratri-udaya", {
    date: "2026-10-11", masa: "आश्विन", sunrise: "2026-10-11T00:30:00Z",
    tithis: [interval(0, "2026-10-10T20:00:00Z", "2026-10-11T16:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].tithiIndex, 0);
});

test("Navratri Sandhi Puja needs both Ashtami and Navami around their exact transition", () => {
  const result = evaluateObservanceRule("navratri-sandhi-puja", {
    date: "2026-10-19", masa: "आश्विन",
    tithis: [
      interval(7, "2026-10-19T08:00:00Z", "2026-10-19T10:00:00Z", "शुक्ल पक्ष"),
      interval(8, "2026-10-19T10:00:00Z", "2026-10-19T16:00:00Z", "शुक्ल पक्ष")
    ]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence.length, 2);
  assert.equal(result.evidence[0].transitionTime, "2026-10-19T10:00:00.000Z");
});

test("Navratri Sandhi Puja rejects incomplete transition evidence", () => {
  const result = evaluateObservanceRule("navratri-sandhi-puja", {
    date: "2026-10-19",
    tithis: [interval(7, "2026-10-19T08:00:00Z", "2026-10-19T10:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "insufficient-data");
});

test("Navratri Navami is supported only when Ashtami holds sunrise and Navami follows by day", () => {
  const result = evaluateObservanceRule("navratri-navami-ashtami-viddha", {
    date: "2026-10-19", masa: "आश्विन",
    sunrise: "2026-10-19T00:30:00Z", sunset: "2026-10-19T12:00:00Z",
    tithis: [
      interval(7, "2026-10-19T00:00:00Z", "2026-10-19T05:22:00Z", "शुक्ल पक्ष"),
      interval(8, "2026-10-19T05:22:00Z", "2026-10-20T00:00:00Z", "शुक्ल पक्ष")
    ]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence.length, 2);
});

test("Navratri Navami profile rejects a day without Ashtami at sunrise", () => {
  const result = evaluateObservanceRule("navratri-navami-ashtami-viddha", {
    date: "2026-10-20", masa: "आश्विन",
    sunrise: "2026-10-20T00:30:00Z", sunset: "2026-10-20T12:00:00Z",
    tithis: [interval(8, "2026-10-19T05:22:00Z", "2026-10-20T08:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("ashtami-not-active-at-sunrise"));
});

test("annual profiles reject the wrong lunar month instead of matching a same-numbered tithi", () => {
  const result = evaluateObservanceRule("navratri-udaya", {
    date: "2026-11-01", masa: "कार्तिक", sunrise: "2026-11-01T00:30:00Z",
    tithis: [interval(0, "2026-10-31T22:00:00Z", "2026-11-01T10:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("lunar-month-outside-profile"));
});

test("Navratri Mahashtami profile checks Shukla Ashtami at sunrise", () => {
  const result = evaluateObservanceRule("navratri-maha-ashtami", {
    date: "2026-10-18", masa: "आश्विन", sunrise: "2026-10-18T00:30:00Z",
    tithis: [interval(7, "2026-10-18T00:00:00Z", "2026-10-18T10:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
});

test("Navratri Navami sunrise profile provides the next-day fallback candidate", () => {
  const result = evaluateObservanceRule("navratri-navami-udaya", {
    date: "2026-10-20", masa: "आश्विन", sunrise: "2026-10-20T00:30:00Z",
    tithis: [interval(8, "2026-10-19T05:22:00Z", "2026-10-20T08:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
});

test("Navratri Ashtami-viddha Navami requires six ghatis after sunset", () => {
  const result = evaluateObservanceRule("navratri-navami-ashtami-viddha", {
    date: "2026-10-19", masa: "आश्विन",
    sunrise: "2026-10-19T00:30:00Z", sunset: "2026-10-19T12:00:00Z",
    tithis: [
      interval(7, "2026-10-19T00:00:00Z", "2026-10-19T06:00:00Z", "शुक्ल पक्ष"),
      interval(8, "2026-10-19T06:00:00Z", "2026-10-19T14:24:00Z", "शुक्ल पक्ष")
    ]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence.length, 2);
});

test("Navratri Ashtami-viddha Navami rejects less than six ghatis after sunset", () => {
  const result = evaluateObservanceRule("navratri-navami-ashtami-viddha", {
    date: "2026-10-19", masa: "आश्विन",
    sunrise: "2026-10-19T00:30:00Z", sunset: "2026-10-19T12:00:00Z",
    tithis: [
      interval(7, "2026-10-19T00:00:00Z", "2026-10-19T06:00:00Z", "शुक्ल पक्ष"),
      interval(8, "2026-10-19T06:00:00Z", "2026-10-19T14:23:59Z", "शुक्ल पक्ष")
    ]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("navami-less-than-six-ghatis-after-sunset"));
});

test("Navratri Sandhi normalizes up to 90 seconds of rounded adjacent tithi boundary", () => {
  const result = evaluateObservanceRule("navratri-sandhi-puja", {
    date: "2026-10-19", masa: "आश्विन",
    tithis: [
      interval(7, "2026-10-19T08:00:00Z", "2026-10-19T10:00:00Z", "शुक्ल पक्ष"),
      interval(8, "2026-10-19T10:01:00Z", "2026-10-19T16:00:00Z", "शुक्ल पक्ष")
    ]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].transitionTime, "2026-10-19T10:00:30.000Z");
});

test("Rama Navami candidate requires Chaitra Shukla Navami at Madhyahna", () => {
  const result = evaluateObservanceRule("ram-navami-madhyahna", {
    date: "2026-04-06", masa: "चैत्र",
    sunrise: "2026-04-06T00:00:00Z", sunset: "2026-04-06T12:00:00Z",
    tithis: [interval(8, "2026-04-06T05:00:00Z", "2026-04-06T06:30:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.evidence[0].decisionMoment, "madhyahna");
});

test("Vijayadashami candidate uses Ashwin Shukla Dashami at Aparahna and reports Shravana", () => {
  const result = evaluateObservanceRule("vijayadashami-aparahna", {
    date: "2026-10-20", masa: "आश्विन",
    sunrise: "2026-10-20T00:00:00Z", sunset: "2026-10-20T12:00:00Z",
    tithis: [interval(9, "2026-10-20T07:30:00Z", "2026-10-20T09:00:00Z", "शुक्ल पक्ष")],
    nakshatraIntervals: [interval(21, "2026-10-20T08:00:00Z", "2026-10-20T08:30:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.equal(result.nakshatraLabel, "श्रवण");
  assert.equal(result.nakshatraEvidence[0].index, 21);
});

test("Vijayadashami remains a candidate even without Shravana; two-day tie-break stays manual", () => {
  const result = evaluateObservanceRule("vijayadashami-aparahna", {
    date: "2026-10-20", masa: "आश्विन",
    sunrise: "2026-10-20T00:00:00Z", sunset: "2026-10-20T12:00:00Z",
    tithis: [interval(9, "2026-10-20T07:30:00Z", "2026-10-20T09:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.ok(result.warnings.includes("shravana-at-aparahna-not-confirmed"));
  assert.equal(result.autoApproved, false);
});

test("Rama Navami profile rejects non-Chaitra lunar months", () => {
  const result = evaluateObservanceRule("ram-navami-madhyahna", {
    date: "2026-04-06", masa: "वैशाख",
    sunrise: "2026-04-06T00:00:00Z", sunset: "2026-04-06T12:00:00Z",
    tithis: [interval(8, "2026-04-06T05:00:00Z", "2026-04-06T06:30:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("lunar-month-outside-profile"));
});

test("Janmashtami reports when Rohini is absent at Nishita without rejecting the Ashtami candidate", () => {
  const result = evaluateObservanceRule("janmashtami-smarta-nishita", {
    date: "2026-08-20", masa: "भाद्रपद",
    sunset: "2026-08-20T13:00:00Z", nextSunrise: "2026-08-21T00:00:00Z",
    tithis: [interval(22, "2026-08-20T17:00:00Z", "2026-08-20T20:00:00Z", "कृष्ण पक्ष")],
    nakshatraIntervals: [interval(4, "2026-08-20T18:00:00Z", "2026-08-20T19:00:00Z")]
  });
  assert.equal(result.status, "candidate-supported");
  assert.ok(result.warnings.includes("rohini-at-nishita-not-confirmed"));
  assert.equal(result.autoApproved, false);
});

test("Nag Panchami stays manual until its three-muhurta and short-tithi exceptions are implemented", () => {
  const result = evaluateObservanceRule("nag-panchami", {
    date: "2026-08-17", masa: "श्रावण",
    sunrise: "2026-08-17T00:30:00Z", sunset: "2026-08-17T12:40:00Z",
    tithis: [interval(4, "2026-08-16T11:23:00Z", "2026-08-17T11:30:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "manual-review");
  assert.match(result.reviewNote, /तीन मुहूर्त/);
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});

test("Kartika Skanda rule is not assigned to generic monthly Skanda Shashthi", () => {
  assert.equal(getObservanceRuleProfile("skanda-shashthi"), null);
  assert.equal(getObservanceRuleProfile("soorasamharam").reviewOnly, true);
});

test("Skanda Shashthi and Ratha Saptami stay manual until their special day-selection rules are reconciled", () => {
  for (const [ruleId, masa] of [["skanda-shashthi-kartika-review", "कार्तिक"], ["ratha-saptami-review", "माघ"]]) {
    const result = evaluateObservanceRule(ruleId, {
      date: "2026-11-15", masa,
      sunrise: "2026-11-15T00:30:00Z", sunset: "2026-11-15T12:40:00Z",
      tithis: [interval(ruleId === "ratha-saptami-review" ? 6 : 5, "2026-11-14T17:30:00Z", "2026-11-16T20:00:00Z", "शुक्ल पक्ष")]
    });
    assert.equal(result.status, "manual-review");
    assert.equal(result.finalDate, null);
    assert.equal(result.autoApproved, false);
    assert.ok(result.warnings.includes("special-rule-not-fully-implemented"));
  }
});

test("Chhath remains manual because its regional observance rule is not established as a universal Smriti rule", () => {
  const profile = getObservanceRuleProfile("chhath-puja");
  assert.equal(profile.id, "chhath-kartika-review");
  assert.equal(profile.reviewOnly, true);
  const result = evaluateObservanceRule("chhath", {
    date: "2026-11-15", masa: "कार्तिक", sunrise: "2026-11-15T00:30:00Z",
    sunset: "2026-11-15T12:30:00Z", nextSunrise: "2026-11-16T00:30:00Z",
    tithis: [interval(5, "2026-11-15T00:00:00Z", "2026-11-15T18:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "manual-review");
  assert.match(result.reviewNote, /लोक-परंपरा/);
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});

test("Hanuman Jayanti profile preserves the North Indian Chaitra Purnima convention without erasing regional dates", () => {
  const profile = getObservanceRuleProfile("hanuman-janmotsav");
  assert.equal(profile.id, "hanuman-jayanti-chaitra-review");
  assert.equal(profile.reviewOnly, true);
  const result = evaluateObservanceRule("hanuman-jayanti", {
    date: "2026-04-02", masa: "चैत्र",
    sunrise: "2026-04-02T00:30:00Z", sunset: "2026-04-02T12:30:00Z",
    tithis: [interval(14, "2026-04-01T18:00:00Z", "2026-04-02T18:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "manual-review");
  assert.match(result.reviewNote, /क्षेत्रों/);
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});

test("review-only profiles still reject an incompatible lunar month", () => {
  const result = evaluateObservanceRule("chhath", {
    date: "2026-04-10", masa: "चैत्र",
    tithis: [interval(5, "2026-04-10T00:00:00Z", "2026-04-10T12:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("lunar-month-outside-profile"));
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});

test("review-only profiles require lunar-month metadata before showing a manual decision", () => {
  const result = evaluateObservanceRule("hanuman-jayanti", {
    date: "2026-04-02", sunrise: "2026-04-02T00:30:00Z",
    tithis: [interval(14, "2026-04-01T18:00:00Z", "2026-04-02T18:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "insufficient-data");
  assert.ok(result.warnings.includes("lunar-month-missing"));
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});

test("additional Jayanti profiles remain manual and enforce their own lunar months", () => {
  const cases = [
    ["narasimha-jayanti", "वैशाख", 13, "शुक्ल पक्ष"],
    ["parashurama-jayanti", "वैशाख", 2, "शुक्ल पक्ष"],
    ["radhashtami", "भाद्रपद", 7, "शुक्ल पक्ष"],
    ["vamana-jayanti", "भाद्रपद", 11, "शुक्ल पक्ष"],
    ["shani-jayanti", "ज्येष्ठ", 29, "कृष्ण पक्ष"]
  ];
  for (const [ruleId, masa, index, paksha] of cases) {
    const profile = getObservanceRuleProfile(ruleId);
    assert.equal(profile.reviewOnly, true, ruleId);
    const result = evaluateObservanceRule(ruleId, {
      date: "2026-04-30", masa,
      sunrise: "2026-04-30T00:30:00Z", sunset: "2026-04-30T12:30:00Z",
      tithis: [interval(index, "2026-04-30T00:00:00Z", "2026-04-30T12:00:00Z", paksha)]
    });
    assert.equal(result.status, "manual-review", ruleId);
    assert.equal(result.finalDate, null, ruleId);
    assert.equal(result.autoApproved, false, ruleId);
  }
});

test("Jayanti review profiles reject a mismatched month instead of silently applying another festival rule", () => {
  const result = evaluateObservanceRule("vamana-jayanti", {
    date: "2026-04-30", masa: "वैशाख",
    tithis: [interval(11, "2026-04-30T00:00:00Z", "2026-04-30T12:00:00Z", "शुक्ल पक्ष")]
  });
  assert.equal(result.status, "candidate-not-supported");
  assert.ok(result.warnings.includes("lunar-month-outside-profile"));
  assert.equal(result.autoApproved, false);
});


test("candidate resolver selects only a unique local karmakala match and keeps source approval separate", () => {
  const result = resolveObservanceCandidates("sankashti-moonrise", [
    { date: "2026-11-26", masa: "कार्तिक", moonrise: "2026-11-26T12:00:00Z",
      tithis: [interval(17, "2026-11-26T00:00:00Z", "2026-11-26T11:00:00Z", "कृष्ण पक्ष")] },
    { date: "2026-11-27", masa: "कार्तिक", moonrise: "2026-11-27T12:00:00Z",
      tithis: [interval(18, "2026-11-27T11:00:00Z", "2026-11-28T02:00:00Z", "कृष्ण पक्ष")] }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.finalDate, "2026-11-27");
  assert.equal(result.autoApproved, false);
  assert.ok(result.warnings.includes("primary-source-and-publication-approval-still-required"));
});

test("candidate resolver refuses to invent a tie-break when two days satisfy the same karmakala", () => {
  const result = resolveObservanceCandidates("pradosh-trayodashi", [
    { date: "2026-11-26", masa: "कार्तिक", sunset: "2026-11-26T12:00:00Z", nextSunrise: "2026-11-27T00:00:00Z",
      tithis: [interval(12, "2026-11-26T12:00:00Z", "2026-11-27T18:00:00Z", "कृष्ण पक्ष")] },
    { date: "2026-11-27", masa: "कार्तिक", sunset: "2026-11-27T12:00:00Z", nextSunrise: "2026-11-28T00:00:00Z",
      tithis: [interval(12, "2026-11-26T12:00:00Z", "2026-11-28T00:00:00Z", "कृष्ण पक्ष")] }
  ]);
  assert.equal(result.status, "manual-review");
  assert.equal(result.finalDate, null);
  assert.ok(result.warnings.includes("multiple-days-cover-karmakala-explicit-shastriya-tie-break-required"));
});

test("candidate resolver blocks selection when any candidate day lacks calculation inputs", () => {
  const result = resolveObservanceCandidates("sankashti-moonrise", [
    { date: "2026-11-26", masa: "कार्तिक", moonrise: "2026-11-26T12:00:00Z", tithis: [] },
    { date: "2026-11-27", masa: "कार्तिक", moonrise: "2026-11-27T12:00:00Z",
      tithis: [interval(18, "2026-11-27T11:00:00Z", "2026-11-28T02:00:00Z", "कृष्ण पक्ष")] }
  ]);
  assert.equal(result.status, "insufficient-data");
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
});


test("Shravana Dwadashi yoga detector segments evidence by sunrise-to-sunrise vrata day", async () => {
  const { evaluateShravanaDwadashiYoga } = await import("../festival-observance-rules.mjs");
  const result = evaluateShravanaDwadashiYoga([
    {
      date: "2030-09-08", dayStart: "2030-09-08T00:20:24.921Z", dayEnd: "2030-09-09T00:20:56.105Z",
      tithis: [interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")],
      nakshatraIntervals: [interval(21, "2030-09-08T14:29:00.797Z", "2030-09-09T13:30:51.947Z")]
    },
    {
      date: "2030-09-09", dayStart: "2030-09-09T00:20:56.105Z", dayEnd: "2030-09-10T00:21:27.237Z",
      tithis: [interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")],
      nakshatraIntervals: [interval(21, "2030-09-08T14:29:00.797Z", "2030-09-09T13:30:51.947Z")]
    }
  ]);
  assert.equal(result.status, "candidate-evidence-only");
  assert.deepEqual(result.qualifyingDates, ["2030-09-08"]);
  assert.equal(result.finalDate, null);
  assert.equal(result.autoApproved, false);
  assert.equal(result.matches[0].durationMs, 35515308);
  assert.equal(result.matches[1].durationMs, 2513615);
});

test("Dharmasindhu Vishnushrinkhala selects the earlier 2030 vrata day only with all two-day conditions", () => {
  const candidateDays = [
    {
      date: "2030-09-08", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      dayStart: "2030-09-08T00:20:24.921Z", dayEnd: "2030-09-09T00:20:56.105Z",
      sunset: "2030-09-08T12:52:52.114Z",
      tithis: [
        interval(10, "2030-09-07T04:48:24.531Z", "2030-09-08T02:50:59.472Z", "शुक्ल पक्ष"),
        interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")
      ],
      nakshatraIntervals: [interval(21, "2030-09-08T14:29:00.797Z", "2030-09-09T13:30:51.947Z")]
    },
    {
      date: "2030-09-09", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      dayStart: "2030-09-09T00:20:56.105Z", dayEnd: "2030-09-10T00:21:27.237Z",
      sunset: "2030-09-09T12:51:39.237Z",
      tithis: [interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")],
      nakshatraIntervals: [interval(21, "2030-09-08T14:29:00.797Z", "2030-09-09T13:30:51.947Z")]
    }
  ];
  const result = resolveObservanceCandidates("shravana-yoga-dwadashi-review", candidateDays);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2030-09-08");
  assert.equal(result.finalDate, "2030-09-08");
  assert.equal(result.selectionBasis, "dharmasindhu-vishnushrinkhala-ekadashi-viddha-dwadashi-shravana-both-vrata-days-previous-day-only");
  assert.equal(result.evaluations[0].shravanaDwadashiOverlapMs, 35515308);
  assert.equal(result.evaluations[1].dwadashiRemainingAfterSunriseMs, 2513615);
  assert.equal(result.autoApproved, false);
});

test("Shravana Dwadashi special resolver refuses the earlier day when first-prahara overlap is absent", () => {
  const candidateDays = [
    {
      date: "2030-09-08", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      dayStart: "2030-09-08T00:20:24.921Z", dayEnd: "2030-09-09T00:20:56.105Z",
      sunset: "2030-09-08T12:52:52.114Z",
      tithis: [
        interval(10, "2030-09-07T04:48:24.531Z", "2030-09-08T02:50:59.472Z", "शुक्ल पक्ष"),
        interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")
      ],
      nakshatraIntervals: [interval(21, "2030-09-08T16:00:00.000Z", "2030-09-09T13:30:51.947Z")]
    },
    {
      date: "2030-09-09", masa: "भाद्रपद", paksha: "शुक्ल पक्ष",
      dayStart: "2030-09-09T00:20:56.105Z", dayEnd: "2030-09-10T00:21:27.237Z",
      sunset: "2030-09-09T12:51:39.237Z",
      tithis: [interval(11, "2030-09-08T02:51:59.472Z", "2030-09-09T01:02:49.720Z", "शुक्ल पक्ष")],
      nakshatraIntervals: [interval(21, "2030-09-08T16:00:00.000Z", "2030-09-09T13:30:51.947Z")]
    }
  ];
  const result = resolveObservanceCandidates("shravana-yoga-dwadashi-review", candidateDays);
  assert.equal(result.status, "manual-review");
  assert.equal(result.selectedDate, null);
  assert.equal(result.autoApproved, false);
});

test("Shravana Dwadashi yoga detector does not treat a short overlap as a complete muhurta", async () => {
  const { evaluateShravanaDwadashiYoga } = await import("../festival-observance-rules.mjs");
  const result = evaluateShravanaDwadashiYoga([{
    date: "2030-09-09", dayStart: "2030-09-08T18:30:00Z", dayEnd: "2030-09-09T18:30:00Z",
    tithis: [interval(11, "2030-09-09T00:00:00Z", "2030-09-09T03:00:00Z", "शुक्ल पक्ष")],
    nakshatraIntervals: [interval(21, "2030-09-09T02:30:00Z", "2030-09-09T05:00:00Z")]
  }]);
  assert.equal(result.status, "brief-overlap-needs-review");
  assert.equal(result.finalDate, null);
  assert.ok(result.warnings.includes("overlap-shorter-than-one-muhurta"));
});

test("Ekadashi parana opens after sunrise and Hari Vasara, inside Pratahkal and Dwadashi", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({
    sunrise: "2030-01-02T00:30:00Z", sunset: "2030-01-02T12:30:00Z",
    dwadashiStart: "2030-01-01T12:00:00Z", dwadashiEnd: "2030-01-02T04:30:00Z"
  });
  assert.equal(result.status, "morning-window");
  assert.equal(result.windowStart, "2030-01-02T00:30:00.000Z");
  assert.equal(result.windowEnd, "2030-01-02T02:54:00.000Z");
  assert.equal(result.autoApproved, false);
});

test("Ekadashi parana waits until Hari Vasara ends when it crosses sunrise", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({
    sunrise: "2030-01-02T00:30:00Z", sunset: "2030-01-02T12:30:00Z",
    dwadashiStart: "2030-01-02T00:00:00Z", dwadashiEnd: "2030-01-02T10:00:00Z"
  });
  assert.equal(result.status, "morning-window");
  assert.equal(result.windowStart, "2030-01-02T02:30:00.000Z");
});

test("Ekadashi parana moves after Madhyahna when Hari Vasara exceeds Pratahkal", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({
    sunrise: "2030-01-02T00:30:00Z", sunset: "2030-01-02T12:30:00Z",
    dwadashiStart: "2030-01-01T23:30:00Z", dwadashiEnd: "2030-01-02T18:30:00Z"
  });
  assert.equal(result.status, "afternoon-window");
  assert.equal(result.windowStart, "2030-01-02T07:42:00.000Z");
  assert.equal(result.windowEnd, "2030-01-02T10:06:00.000Z");
  assert.ok(result.warnings.includes("madhyahna-avoided"));
});

test("Ekadashi parana uses the after-sunrise exception when Dwadashi ended before sunrise", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({
    sunrise: "2030-01-02T00:30:00Z", sunset: "2030-01-02T12:30:00Z",
    dwadashiStart: "2030-01-01T06:00:00Z", dwadashiEnd: "2030-01-01T23:00:00Z"
  });
  assert.equal(result.status, "parana-after-dwadashi-ended-before-sunrise");
  assert.equal(result.windowStart, "2030-01-02T00:30:00.000Z");
  assert.equal(result.windowEnd, "2030-01-02T02:54:00.000Z");
});

test("Ekadashi parana refuses to invent a window when Dwadashi ends during Hari Vasara", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({
    sunrise: "2030-01-02T00:30:00Z", sunset: "2030-01-02T12:30:00Z",
    dwadashiStart: "2030-01-02T02:00:00Z", dwadashiEnd: "2030-01-02T07:00:00Z"
  });
  assert.equal(result.status, "manual-review");
  assert.equal(result.windowStart, null);
  assert.equal(result.autoApproved, false);
});

test("Ekadashi parana requires local sunrise, sunset and a valid Dwadashi interval", async () => {
  const { calculateEkadashiParanaWindow } = await import("../festival-observance-rules.mjs");
  const result = calculateEkadashiParanaWindow({ sunrise: "2030-01-02T00:30:00Z" });
  assert.equal(result.status, "insufficient-data");
  assert.equal(result.windowStart, null);
});


test("Nag Panchami selects the later day when Panchami lasts three muhurtas after its sunrise", async () => {
  const { resolveObservanceCandidates } = await import("../festival-observance-rules.mjs");
  const result = resolveObservanceCandidates("nag-panchami", [
    { date: "2026-08-16", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-16T00:30:00Z", sunset: "2026-08-16T12:30:00Z",
      tithis: [interval(3, "2026-08-15T20:00:00Z", "2026-08-16T06:00:00Z", "शुक्ल पक्ष"),
        interval(4, "2026-08-16T06:00:00Z", "2026-08-17T08:30:00Z", "शुक्ल पक्ष")] },
    { date: "2026-08-17", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-17T00:30:00Z", sunset: "2026-08-17T12:30:00Z",
      tithis: [interval(4, "2026-08-16T06:00:00Z", "2026-08-17T03:00:00Z", "शुक्ल पक्ष")] }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2026-08-17");
  assert.equal(result.selectionBasis, "later-day-panchami-prevails-three-muhurtas-after-sunrise");
  assert.equal(result.autoApproved, false);
});

test("Nag Panchami uses the later day with two muhurtas when earlier Chaturthi exceeded three", async () => {
  const { resolveObservanceCandidates } = await import("../festival-observance-rules.mjs");
  const result = resolveObservanceCandidates("nag-panchami", [
    { date: "2026-08-16", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-16T00:30:00Z", sunset: "2026-08-16T12:30:00Z",
      tithis: [interval(3, "2026-08-15T20:00:00Z", "2026-08-16T03:00:00Z", "शुक्ल पक्ष"),
        interval(4, "2026-08-16T03:00:00Z", "2026-08-17T01:30:00Z", "शुक्ल पक्ष")] },
    { date: "2026-08-17", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-17T00:30:00Z", sunset: "2026-08-17T12:30:00Z",
      tithis: [interval(4, "2026-08-16T03:00:00Z", "2026-08-17T02:06:00Z", "शुक्ल पक्ष")] }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2026-08-17");
  assert.equal(result.selectionBasis, "later-day-two-muhurta-panchami-with-earlier-chaturthi-over-three-muhurtas");
});

test("Nag Panchami keeps the earlier day when earlier Chaturthi is under three and later Panchami has two", async () => {
  const { resolveObservanceCandidates } = await import("../festival-observance-rules.mjs");
  const result = resolveObservanceCandidates("nag-panchami", [
    { date: "2026-08-16", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-16T00:30:00Z", sunset: "2026-08-16T12:30:00Z",
      tithis: [interval(3, "2026-08-15T20:00:00Z", "2026-08-16T01:30:00Z", "शुक्ल पक्ष"),
        interval(4, "2026-08-16T01:30:00Z", "2026-08-17T01:30:00Z", "शुक्ल पक्ष")] },
    { date: "2026-08-17", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-17T00:30:00Z", sunset: "2026-08-17T12:30:00Z",
      tithis: [interval(4, "2026-08-16T01:30:00Z", "2026-08-17T02:06:00Z", "शुक्ल पक्ष")] }
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2026-08-16");
  assert.equal(result.selectionBasis, "earlier-day-panchami-when-earlier-chaturthi-is-under-three-muhurtas");
});

test("Nag Panchami refuses to guess when later Panchami is shorter than two muhurtas", async () => {
  const { resolveObservanceCandidates } = await import("../festival-observance-rules.mjs");
  const result = resolveObservanceCandidates("nag-panchami", [
    { date: "2026-08-16", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-16T00:30:00Z", sunset: "2026-08-16T12:30:00Z",
      tithis: [interval(3, "2026-08-15T20:00:00Z", "2026-08-16T01:30:00Z", "शुक्ल पक्ष"),
        interval(4, "2026-08-16T01:30:00Z", "2026-08-17T01:00:00Z", "शुक्ल पक्ष")] },
    { date: "2026-08-17", masa: "श्रावण", paksha: "शुक्ल पक्ष",
      sunrise: "2026-08-17T00:30:00Z", sunset: "2026-08-17T12:30:00Z",
      tithis: [interval(4, "2026-08-16T01:30:00Z", "2026-08-17T01:00:00Z", "शुक्ल पक्ष")] }
  ]);
  assert.equal(result.status, "manual-review");
  assert.equal(result.selectedDate, null);
  assert.equal(result.autoApproved, false);
});


const rathaDay = (date, sunrise, tithis) => ({
  date, masa: "माघ", paksha: "शुक्ल पक्ष", sunrise, tithis
});

test("Ratha Saptami selects the first day when Saptami covers both Arunodayas", () => {
  const result = resolveObservanceCandidates("ratha-saptami-review", [
    rathaDay("2030-02-14", "2030-02-14T00:30:00.000Z", [
      interval(6, "2030-02-13T22:00:00.000Z", "2030-02-14T03:00:00.000Z", "शुक्ल पक्ष")
    ]),
    rathaDay("2030-02-15", "2030-02-15T00:31:00.000Z", [
      interval(6, "2030-02-13T22:00:00.000Z", "2030-02-15T03:00:00.000Z", "शुक्ल पक्ष")
    ])
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2030-02-14");
  assert.equal(result.selectionBasis, "dharmasindhu-arunodaya-vyapti-on-two-days-first-day");
  assert.equal(result.autoApproved, false);
});

test("Ratha Saptami selects the unique local Arunodaya day", () => {
  const result = resolveObservanceCandidates("ratha-saptami-review", [
    rathaDay("2030-02-14", "2030-02-14T00:30:00.000Z", [
      interval(5, "2030-02-13T21:00:00.000Z", "2030-02-14T01:00:00.000Z", "शुक्ल पक्ष"),
      interval(6, "2030-02-14T01:00:00.000Z", "2030-02-15T00:00:00.000Z", "शुक्ल पक्ष")
    ]),
    rathaDay("2030-02-15", "2030-02-15T00:31:00.000Z", [
      interval(6, "2030-02-14T01:00:00.000Z", "2030-02-15T00:00:00.000Z", "शुक्ल पक्ष"),
      interval(7, "2030-02-15T00:00:00.000Z", "2030-02-16T02:00:00.000Z", "शुक्ल पक्ष")
    ])
  ]);
  assert.equal(result.selectedDate, "2030-02-15");
  assert.equal(result.selectionBasis, "magha-shukla-saptami-at-local-arunodaya");
  assert.equal(result.autoApproved, false);
});

test("Ratha Saptami applies the Dharmasindhu Shashthi-yukta Kshaya exception", () => {
  const result = resolveObservanceCandidates("ratha-saptami-review", [
    rathaDay("2030-02-14", "2030-02-14T00:30:00.000Z", [
      interval(5, "2030-02-13T21:00:00.000Z", "2030-02-14T00:50:00.000Z", "शुक्ल पक्ष"),
      interval(6, "2030-02-14T00:50:00.000Z", "2030-02-14T22:00:00.000Z", "शुक्ल पक्ष")
    ]),
    rathaDay("2030-02-15", "2030-02-15T00:31:00.000Z", [
      interval(7, "2030-02-14T22:00:00.000Z", "2030-02-15T03:00:00.000Z", "शुक्ल पक्ष")
    ])
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2030-02-14");
  assert.equal(result.selectionBasis, "dharmasindhu-shashthi-yukta-saptami-kshaya-before-next-arunodaya");
  assert.equal(result.autoApproved, false);
});

test("Ratha Saptami refuses the Kshaya exception when Shashthi exceeds one ghati", () => {
  const result = resolveObservanceCandidates("ratha-saptami-review", [
    rathaDay("2030-02-14", "2030-02-14T00:30:00.000Z", [
      interval(5, "2030-02-13T21:00:00.000Z", "2030-02-14T01:00:00.000Z", "शुक्ल पक्ष"),
      interval(6, "2030-02-14T01:00:00.000Z", "2030-02-14T22:00:00.000Z", "शुक्ल पक्ष")
    ]),
    rathaDay("2030-02-15", "2030-02-15T00:31:00.000Z", [
      interval(7, "2030-02-14T22:00:00.000Z", "2030-02-16T02:00:00.000Z", "शुक्ल पक्ष")
    ])
  ]);
  assert.equal(result.status, "manual-review");
  assert.equal(result.selectedDate, null);
  assert.equal(result.autoApproved, false);
});


const narasimhaDay = (date, sunset, nextSunrise, tithis) => ({
  date, masa: "वैशाख", paksha: "शुक्ल पक्ष", sunset, nextSunrise, tithis
});

test("Narasimha Jayanti selects the unique day with Pradosh Chaturdashi", () => {
  const chaturdashi = interval(13, "2030-05-01T13:00:00.000Z", "2030-05-01T15:00:00.000Z", "शुक्ल पक्ष");
  const result = resolveObservanceCandidates("narasimha-jayanti", [
    narasimhaDay("2030-05-01", "2030-05-01T12:00:00.000Z", "2030-05-02T00:00:00.000Z", [chaturdashi]),
    narasimhaDay("2030-05-02", "2030-05-02T12:00:00.000Z", "2030-05-03T00:00:00.000Z", [chaturdashi])
  ]);
  assert.equal(result.status, "date-selected-needs-source-approval");
  assert.equal(result.selectedDate, "2030-05-01");
  assert.equal(result.selectionBasis, "unique-pradosh-vyapini-chaturdashi");
  assert.equal(result.autoApproved, false);
});

test("Narasimha Jayanti selects the later day when both Pradoshas have Chaturdashi", () => {
  const chaturdashi = interval(13, "2030-05-01T13:00:00.000Z", "2030-05-02T14:00:00.000Z", "शुक्ल पक्ष");
  const result = resolveObservanceCandidates("narasimha-jayanti", [
    narasimhaDay("2030-05-01", "2030-05-01T12:00:00.000Z", "2030-05-02T00:00:00.000Z", [chaturdashi]),
    narasimhaDay("2030-05-02", "2030-05-02T12:00:00.000Z", "2030-05-03T00:00:00.000Z", [chaturdashi])
  ]);
  assert.equal(result.selectedDate, "2030-05-02");
  assert.equal(result.selectionBasis, "dharmasindhu-both-pradoshas-later-day-to-avoid-trayodashi-contact");
  assert.equal(result.autoApproved, false);
});

test("Narasimha Jayanti uses the second day when neither Pradosha is Chaturdashi-vyapini", () => {
  const chaturdashi = interval(13, "2030-05-01T14:30:00.000Z", "2030-05-02T11:00:00.000Z", "शुक्ल पक्ष");
  const result = resolveObservanceCandidates("narasimha-jayanti", [
    narasimhaDay("2030-05-01", "2030-05-01T12:00:00.000Z", "2030-05-02T00:00:00.000Z", [chaturdashi]),
    narasimhaDay("2030-05-02", "2030-05-02T12:00:00.000Z", "2030-05-03T00:00:00.000Z", [chaturdashi])
  ]);
  assert.equal(result.selectedDate, "2030-05-02");
  assert.equal(result.selectionBasis, "dharmasindhu-no-pradosh-vyapti-second-day-to-avoid-trayodashi-contact");
  assert.equal(result.autoApproved, false);
});

test("Narasimha Jayanti selects the later day when only its Pradosha is covered", () => {
  const chaturdashi = interval(13, "2030-05-02T13:00:00.000Z", "2030-05-02T15:00:00.000Z", "शुक्ल पक्ष");
  const result = resolveObservanceCandidates("narasimha-jayanti", [
    narasimhaDay("2030-05-01", "2030-05-01T12:00:00.000Z", "2030-05-02T00:00:00.000Z", [chaturdashi]),
    narasimhaDay("2030-05-02", "2030-05-02T12:00:00.000Z", "2030-05-03T00:00:00.000Z", [chaturdashi])
  ]);
  assert.equal(result.selectedDate, "2030-05-02");
  assert.equal(result.selectionBasis, "unique-pradosh-vyapini-chaturdashi");
  assert.equal(result.autoApproved, false);
});


// Complete synthetic sunrise partitions, rather than assuming a missing tithi
// row proves that the first-yama window was empty.
function parashuramaPair(start,end) {
  const dates=["2030-05-08","2030-05-09"];
  return dates.map(date=>{
    const a=Date.parse(date+"T00:00:00Z"),b=a+86400000;
    const rows=[[1,a,Math.min(b,start)],[2,Math.max(a,start),Math.min(b,end)],[3,Math.max(a,end),b]];
    return {date,masa:"वैशाख",paksha:"शुक्ल पक्ष",sunset:date+"T12:00:00Z",nextSunrise:new Date(b).toISOString(),
      tithis:rows.filter(([,x,y])=>x<y).map(([i,x,y])=>interval(i,new Date(x).toISOString(),new Date(y).toISOString(),"शुक्ल पक्ष"))};
  });
}
const parashuramaResolve=(a,b)=>resolveObservanceCandidates("parashurama-jayanti",parashuramaPair(Date.parse(a),Date.parse(b)));
test("Parashurama common both-night coverage selects later for source review",()=>{
  const result=parashuramaResolve("2030-05-08T13:00:00Z","2030-05-09T13:00:00Z");
  assert.equal(result.selectedDate,"2030-05-09");
  assert.equal(result.selectionBasis,"parashurama-both-night-windows-later-day");
  assert.equal(result.autoApproved,false);
});
test("Parashurama common earlier night coverage selects earlier for source review",()=>{
  const result=parashuramaResolve("2030-05-08T13:00:00Z","2030-05-09T10:00:00Z");
  assert.equal(result.selectedDate,"2030-05-08");
  assert.equal(result.selectionBasis,"parashurama-first-night-window-common-earlier-day");
});
test("Parashurama second-only or neither-night coverage does not inherit the older guess",()=>{
  for(const [a,b] of [["2030-05-08T19:00:00Z","2030-05-09T13:00:00Z"],["2030-05-08T16:00:00Z","2030-05-09T11:00:00Z"]]){
    const result=parashuramaResolve(a,b);
    assert.equal(result.status,"manual-review");
    assert.equal(result.selectedDate,null);
    assert.equal(result.autoApproved,false);
  }
});
test("Parashurama quarter-night-only overlap and incomplete evidence require review",()=>{
  const days=parashuramaPair(Date.parse("2030-05-08T14:30:00Z"),Date.parse("2030-05-09T13:00:00Z"));
  const result=resolveObservanceCandidates("parashurama-jayanti",days);
  assert.equal(result.selectedDate,null);
  assert.equal(result.evaluations[0].tritiyaFirstYamaCoverageMs,1800000);
  assert.equal(result.evaluations[0].tritiyaPradoshaCoverageMs,0);
  const incomplete=structuredClone(days);incomplete[1].tithis.pop();
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",incomplete).status,"insufficient-data");
  const gapped=structuredClone(days);gapped[1].date="2030-05-10";
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",gapped).status,"insufficient-data");
  const broken=structuredClone(days);broken[0].tithis[1].endTime="2030-05-08T23:00:00Z";
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",broken).status,"insufficient-data");
});

test("listObservanceRuleProfiles exposes every registered profile as a sorted snapshot", async () => {
  const { listObservanceRuleProfiles, getObservanceRuleProfile } =
    await import("../festival-observance-rules.mjs");
  const profiles = listObservanceRuleProfiles();
  assert.ok(profiles.length > 0);
  assert.deepEqual(profiles.map(profile => profile.id), profiles.map(profile => profile.id).slice().sort());
  assert.equal(new Set(profiles.map(profile => profile.id)).size, profiles.length);
  assert.deepEqual(profiles, profiles.map(profile => getObservanceRuleProfile(profile.id)));
  assert.ok(profiles.every(profile =>
    typeof profile.id === "string" &&
    Array.isArray(profile.tithiIndices) &&
    typeof profile.sourceReview === "string" &&
    profile.tradition === "smarta-review-default"
  ));
  const first = profiles[0];
  first.tithiIndices.push(99);
  assert.ok(!getObservanceRuleProfile(first.id).tithiIndices.includes(99));
});



test("Dharmasindhu Sankashti fallback selects the later day only with a continuous bracketed Chaturthi", () => {
  const days = [
    { date: "2030-04-20", moonrise: "2030-04-20T15:00:00Z",
      tithis: [interval(18, "2030-04-20T17:00:00Z", "2030-04-21T00:00:00Z", "कृष्ण पक्ष")] },
    { date: "2030-04-21", moonrise: "2030-04-21T17:00:00Z",
      tithis: [interval(18, "2030-04-21T00:00:00Z", "2030-04-21T13:30:00Z", "कृष्ण पक्ष")] }
  ];
  const result = resolveObservanceCandidates("sankashti-moonrise", days);
  assert.equal(result.selectedDate, "2030-04-21");
  assert.equal(result.selectionBasis, "dharmasindhu-neither-moonrise-later-day");
  assert.equal(result.autoApproved, false);
  assert.ok(result.evaluations.every(row => row.status === "candidate-not-supported"));
  for (const invalid of [
    [days[0]],
    [days[0], {...days[1], date:"2030-04-22"}],
    [days[0], {...days[1], moonrise:null}],
    [days[0], {...days[1], tithis:[interval(18,"2030-04-21T01:00:00Z","2030-04-21T13:30:00Z","कृष्ण पक्ष")]}]
  ]) assert.equal(resolveObservanceCandidates("sankashti-moonrise",invalid).finalDate, null);
});


test("explicit Dharmasindhu first-yama preference selects the covered later date without approving it",()=>{
  const days=parashuramaPair(Date.parse("2030-05-08T19:00:00Z"),Date.parse("2030-05-09T13:00:00Z"));
  const opts={parashuramaSourcePolicy:"dharmasindhu-first-yama"};
  const r=resolveObservanceCandidates("parashurama-jayanti",days,opts);
  assert.equal(r.selectedDate,"2030-05-09");
  assert.equal(r.selectionBasis,"parashurama-dharmasindhu-first-yama-explicit");
  assert.equal(r.autoApproved,false);
  assert.equal(r.publishable,false);
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",days).selectedDate,null);
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",days,{parashuramaSourcePolicy:"unknown"}).selectedDate,null);
  const incomplete=structuredClone(days);incomplete[1].tithis.pop();
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",incomplete,opts).selectedDate,null);
  const adhika=days.map(d=>({...d,masa:"अधिक वैशाख"}));
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",adhika,opts).selectedDate,null);
  const neither=parashuramaPair(Date.parse("2030-05-08T16:00:00Z"),Date.parse("2030-05-09T11:00:00Z"));
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",neither,opts).selectedDate,null);
});


// Independent Moshier standard-horizon audit, 0 m, IST civil dates.
// See research/parashurama-jayanti-multiyear-audit.md. These are fixtures,
// not runtime date overrides. The actual production horizon may differ.
test("2032 boundary: Dharmasindhu first-yama date changes with the local horizon",()=>{
  const start="2032-05-11T12:54:15Z", end="2032-05-12T13:25:05Z";
  const rows=[
    interval(1,"2032-05-11T00:00:00Z",start,"शुक्ल पक्ष"),
    interval(2,start,end,"शुक्ल पक्ष"),
    interval(3,end,"2032-05-13T06:00:00Z","शुक्ल पक्ष")
  ];
  const opts={parashuramaSourcePolicy:"dharmasindhu-first-yama"};
  const makeDays=(windows)=>windows.map(([date,sunset,nextSunrise])=>({
    date,sunset,nextSunrise,masa:"वैशाख",paksha:"शुक्ल पक्ष",tithis:structuredClone(rows)
  }));
  const p=resolveObservanceCandidates("parashurama-jayanti",makeDays([
    ["2032-05-11","2032-05-11T13:22:22Z","2032-05-11T23:48:22Z"],
    ["2032-05-12","2032-05-12T13:23:00Z","2032-05-12T23:47:43Z"]
  ]),opts);
  const d=resolveObservanceCandidates("parashurama-jayanti",makeDays([
    ["2032-05-11","2032-05-11T13:32:40Z","2032-05-12T00:02:09Z"],
    ["2032-05-12","2032-05-12T13:33:17Z","2032-05-13T00:01:31Z"]
  ]),opts);
  assert.equal(p.selectedDate,"2032-05-12");
  assert.equal(p.evaluations[1].tritiyaFirstYamaCoverageMs,125000);
  assert.equal(d.selectedDate,"2032-05-11");
  assert.equal(d.evaluations[1].tritiyaFirstYamaCoverageMs,0);
  assert.equal(p.publishable,false);
  assert.equal(d.publishable,false);
});


test("explicit Dharmasindhu policy accepts a single fully bracketed Tritiya partition only",()=>{
  const opts={parashuramaSourcePolicy:"dharmasindhu-first-yama"};
  const day={...parashuramaPair(Date.parse("2030-05-08T03:00:00Z"),Date.parse("2030-05-08T23:00:00Z"))[0],sunrise:"2030-05-08T00:00:00Z"};
  const resolve=(d,options=opts)=>resolveObservanceCandidates("parashurama-jayanti",[d],options);
  const valid=resolve(day);
  assert.equal(valid.selectedDate,day.date);
  assert.equal(valid.publishable,false);
  assert.equal(valid.autoApproved,false);
  assert.equal(resolve(day,{}).selectedDate,null);
  const missing=structuredClone(day);missing.tithis.pop();
  assert.equal(resolve(missing).selectedDate,null);
  const missingFirst=structuredClone(day);missingFirst.tithis.shift();
  assert.equal(resolve(missingFirst).selectedDate,null);
  const gap=structuredClone(day);gap.tithis[0].endTime="2030-05-08T02:59:00Z";
  assert.equal(resolve(gap).selectedDate,null);
  const invalid=structuredClone(day);invalid.sunrise=null;
  assert.equal(resolve(invalid).selectedDate,null);
  const adhika={...day,masa:"अधिक वैशाख"};
  assert.equal(resolve(adhika).selectedDate,null);
  const noNight={...parashuramaPair(Date.parse("2030-05-08T01:00:00Z"),Date.parse("2030-05-08T11:00:00Z"))[0],sunrise:day.sunrise};
  assert.equal(resolve(noNight).selectedDate,null);
  assert.equal(resolve(noNight).status,"manual-review");
});


test("both first-yama windows absent: unique Udaya is review evidence, not the selected date",async()=>{
  const {reviewKarmakalaUdayaFallback}=await import("../karmakala-udaya-review.mjs");
  const {resolveFestivalObservance}=await import("../festival-rule-engine.mjs");
  const opts={parashuramaSourcePolicy:"dharmasindhu-first-yama"};
  const days=parashuramaPair(Date.parse("2030-05-08T15:01:00Z"),Date.parse("2030-05-09T11:30:00Z"))
    .map(d=>({...d,sunrise:d.date+"T00:00:00Z"}));
  const windows=days.map(d=>({date:d.date,start:d.sunset,end:d.date+"T15:00:00Z"}));
  const scope={ruleId:"parashurama-jayanti-pradosha-review",reviewPolicy:"parashurama-dharmasindhu-first-yama",targetTithiIndex:2};
  const review=(d=days,w=windows,overrides={})=>reviewKarmakalaUdayaFallback({days:d,windows:w,...scope,...overrides});
  const evidence=review();
  assert.equal(evidence.candidateDate,"2030-05-09");
  assert.equal(evidence.selectedDate,null);
  assert.equal(evidence.publishable,false);
  assert.equal(evidence.autoApproved,false);
  assert.deepEqual(evidence.evidence.map(x=>x.udayaTithi),[false,true]);
  assert.equal(review(days.slice().reverse(),windows.slice().reverse()).candidateDate,"2030-05-09");
  const result=resolveObservanceCandidates("parashurama-jayanti",days,opts);
  assert.equal(result.status,"manual-review");
  assert.equal(result.selectedDate,null);
  assert.equal(result.udayaFallbackReview.candidateDate,"2030-05-09");
  assert.equal(result.publishable,false);
  const legacy=resolveObservanceCandidates("parashurama-jayanti",days);
  assert.equal(legacy.selectedDate,null);
  assert.equal(legacy.udayaFallbackReview,undefined);
  const wrapper=resolveFestivalObservance({id:"parashurama-jayanti",dateType:"tithi",ruleId:"parashurama-jayanti-pradosha-review",targetTithiIndex:2,...opts},2030,days);
  assert.equal(wrapper.udayaFallbackReview.candidateDate,"2030-05-09");
  assert.equal(wrapper.selectedDate,null);
  assert.equal(wrapper.publishable,false);
  const missing=structuredClone(days);missing[0].sunrise="2030-05-07T23:59:00Z";
  assert.equal(review(missing).candidateDate,null);
  assert.equal(resolveObservanceCandidates("parashurama-jayanti",missing,opts).udayaFallbackReview.candidateDate,null);
  const conflicting=structuredClone(days);conflicting[1].tithis.push({...conflicting[1].tithis[0],index:3});
  assert.equal(review(conflicting).candidateDate,null);
  assert.equal(review(days,[windows[0],windows[0]]).candidateDate,null);
  assert.equal(review(days,[{...windows[0],end:"2030-05-08T16:00:00Z"},windows[1]]).candidateDate,null);
  const noUdaya=parashuramaPair(Date.parse("2030-05-08T15:01:00Z"),Date.parse("2030-05-08T23:00:00Z")).map(d=>({...d,sunrise:d.date+"T00:00:00Z"}));
  assert.equal(review(noUdaya).candidateDate,null);
  assert.equal(review(noUdaya).reason,"unique-udaya-tithi-not-established");
  for(const ruleId of ["yugadi-shraddha","ekadashi-smarta-udaya","masik-shivaratri-nishita","janmashtami-smarta-nishita","pradosh-trayodashi","unknown"]){
    const blocked=review(days,windows,{ruleId});
    assert.equal(blocked.candidateDate,null);
    assert.equal(blocked.reason,"udaya-review-not-explicitly-enabled-for-observance");
    assert.equal(blocked.publishable,false);
  }
  for(const overrides of [{reviewPolicy:undefined},{reviewPolicy:"constructor"},{targetTithiIndex:7}]){
    assert.equal(review(days,windows,overrides).candidateDate,null);
  }
  for(const changes of [{masa:"अधिक वैशाख"},{masa:undefined},{masa:"ज्येष्ठ"},{sunriseMasa:"अधिक वैशाख"},{paksha:"कृष्ण पक्ष"},{paksha:undefined}]){
    const invalid=days.map(d=>({...d,...changes}));
    const blocked=review(invalid);
    assert.equal(blocked.candidateDate,null);
    assert.equal(blocked.reason,"udaya-review-regular-month-and-paksha-required");
  }
  const adhika=days.map(d=>({...d,masa:"अधिक वैशाख"}));
  const rejected=resolveObservanceCandidates("parashurama-jayanti",adhika,opts);
  assert.equal(rejected.selectedDate,null);
  assert.equal(rejected.udayaFallbackReview,undefined);
});


test("Matangi review separates Udaya and Aparahna without choosing publication date",async()=>{
  const {reviewMatangiJayanti}=await import("../matangi-jayanti-review.mjs");
  const days=parashuramaPair(Date.parse("2030-05-08T05:00:00Z"),Date.parse("2030-05-09T03:00:00Z"))
    .map(d=>({...d,sunrise:d.date+"T00:00:00Z"}));
  const r=reviewMatangiJayanti(days);
  assert.equal(r.status,"manual-review");
  assert.equal(r.candidateDate,null);
  assert.equal(r.publishable,false);
  assert.equal(r.variants.uniqueUdaya,"2030-05-09");
  assert.equal(r.variants.aparahnaPurvaviddha,"2030-05-08");
  assert.deepEqual(reviewMatangiJayanti(days.slice().reverse()),r);
  const selected=reviewMatangiJayanti(days,"regular-udaya");
  assert.equal(selected.candidateDate,"2030-05-09");
  assert.equal(selected.status,"date-selected-needs-source-approval");
  assert.equal(selected.publishable,false);
  assert.equal(selected.autoApproved,false);
  assert.equal(reviewMatangiJayanti(days,"unknown").candidateDate,null);
  const vriddhi=[{
    date:"2030-05-07",masa:"वैशाख",paksha:"शुक्ल पक्ष",
    sunrise:"2030-05-07T00:00:00Z",sunset:"2030-05-07T12:00:00Z",nextSunrise:"2030-05-08T00:00:00Z",
    tithis:[interval(1,"2030-05-07T00:00:00Z","2030-05-07T23:00:00Z","शुक्ल पक्ष"),interval(2,"2030-05-07T23:00:00Z","2030-05-08T00:00:00Z","शुक्ल पक्ष")]
  },...parashuramaPair(Date.parse("2030-05-07T23:00:00Z"),Date.parse("2030-05-09T03:00:00Z")).map(d=>({...d,sunrise:d.date+"T00:00:00Z"}))];
  const increased=reviewMatangiJayanti(vriddhi,"regular-udaya");
  assert.deepEqual(increased.variants.udayaDates,["2030-05-08","2030-05-09"]);
  assert.equal(increased.reason,"multiple-udaya-tithi-vriddhi-review");
  assert.equal(increased.candidateDate,null);
  const noUdaya=parashuramaPair(Date.parse("2030-05-08T01:00:00Z"),Date.parse("2030-05-08T23:00:00Z")).map(d=>({...d,sunrise:d.date+"T00:00:00Z"}));
  assert.equal(reviewMatangiJayanti(noUdaya.slice(0,1),"regular-udaya").candidateDate,null);
  const kshaya=parashuramaPair(Date.parse("2030-05-08T01:00:00Z"),Date.parse("2030-05-08T23:00:00Z"))
    .map(d=>({...d,sunrise:d.date+"T00:00:00Z"}));
  assert.equal(reviewMatangiJayanti(kshaya.slice(0,1)).variants.uniqueUdaya,null);
  assert.equal(reviewMatangiJayanti(kshaya.slice(0,1)).variants.aparahnaPurvaviddha,"2030-05-08");
  assert.equal(reviewMatangiJayanti(days.slice(0,1)).variants,null);
  const broken=structuredClone(days);broken[0].tithis[0].endTime="2030-05-08T04:59:00Z";
  assert.equal(reviewMatangiJayanti(broken).variants,null);
  assert.equal(reviewMatangiJayanti(days.map(d=>({...d,masa:"अधिक वैशाख"}))).variants,null);
});




test("Dharmasindhu selects earlier Sankashti when both consecutive moonrises are covered",()=>{
  // Delhi standard-horizon Swiss Ephemeris Moshier calculation, 3–4 June 2026.
  const row=interval(18,"2026-06-03T15:51:45Z","2026-06-04T18:00:58Z","कृष्ण पक्ष");
  const days=[
    {date:"2026-06-03",moonrise:"2026-06-03T16:29:31Z",tithis:[row]},
    {date:"2026-06-04",moonrise:"2026-06-04T17:09:08Z",tithis:[row]}
  ];
  const resolve=d=>resolveObservanceCandidates("sankashti-moonrise",d);
  for(const input of [days,days.slice().reverse()]){
    const r=resolve(input);
    assert.equal(r.selectedDate,"2026-06-03");
    assert.equal(r.selectionBasis,"dharmasindhu-both-moonrises-earlier-day");
    assert.equal(r.publishable,false);
    assert.equal(r.autoApproved,false);
  }
  const split=days.map((d,i)=>({...d,tithis:[{...row,...(i===0?{endTime:"2026-06-03T23:50:00Z"}:{startTime:"2026-06-03T23:50:00Z"})}]}));
  assert.equal(resolve(split).selectedDate,"2026-06-03");
  const gap=structuredClone(split);gap[1].tithis[0].startTime="2026-06-03T23:51:00Z";
  for(const invalid of [
    gap,
    [days[0],{...days[1],date:"2026-06-05"}],
    [days[0],{...days[1],moonrise:days[0].moonrise}],
    [days[0],{...days[1],tithis:[row,interval(19,"2026-06-04T17:00:00Z","2026-06-04T17:30:00Z","कृष्ण पक्ष")]}],
    [days[0],{...days[1],tithis:[row,interval(18,"2026-06-10T00:00:00Z","2026-06-10T12:00:00Z","कृष्ण पक्ष")]}]
  ]) assert.equal(resolve(invalid).finalDate,null);
});


test("Shivaratri comparison distinguishes partial Nishita, full Nishita and midpoint without approving dates",async()=>{
  const {reviewShivaratriCycle}=await import("../shivaratri-nishita-review.mjs");
  // Simplified local-day geometry; no claim of actual ephemeris values.
  const days=[
    {date:"2030-06-28",masa:"आषाढ़",sunrise:"2030-06-28T00:00:00Z",sunset:"2030-06-28T12:00:00Z",nextSunrise:"2030-06-29T00:00:00Z",
      tithis:[interval(27,"2030-06-28T00:00:00Z","2030-06-28T16:00:00Z","कृष्ण पक्ष"),interval(28,"2030-06-28T16:00:00Z","2030-06-29T00:00:00Z","कृष्ण पक्ष")]},
    {date:"2030-06-29",masa:"आषाढ़",sunrise:"2030-06-29T00:00:00Z",sunset:"2030-06-29T12:00:00Z",nextSunrise:"2030-06-30T00:00:00Z",
      tithis:[interval(28,"2030-06-29T00:00:00Z","2030-06-29T18:10:00Z","कृष्ण पक्ष"),interval(29,"2030-06-29T18:10:00Z","2030-06-30T00:00:00Z","कृष्ण पक्ष")]}
  ];
  const r=reviewShivaratriCycle(days);
  assert.equal(r.pattern,"both-nishita-overlap");
  assert.equal(r.variants.positiveOverlapEarlier,"2030-06-28");
  assert.equal(r.variants.positiveOverlapLater,"2030-06-29");
  assert.equal(r.variants.uniqueFullNishita,"2030-06-28");
  assert.equal(r.variants.uniqueMidnight,null);
  assert.equal(r.selectedDate,null);
  assert.equal(r.publishable,false);
  const broken=structuredClone(days);broken[1].tithis[0].startTime="2030-06-29T00:02:00Z";
  assert.equal(reviewShivaratriCycle(broken).reason,"incomplete-sunrise-partition");
  const absent=structuredClone(days[0]);
  absent.tithis=[interval(27,"2030-06-28T00:00:00Z","2030-06-28T02:00:00Z","कृष्ण पक्ष"),interval(28,"2030-06-28T02:00:00Z","2030-06-28T17:00:00Z","कृष्ण पक्ष"),interval(29,"2030-06-28T17:00:00Z","2030-06-29T00:00:00Z","कृष्ण पक्ष")];
  assert.equal(reviewShivaratriCycle([absent]).pattern,"no-nishita-overlap");
  assert.equal(reviewShivaratriCycle([absent]).variants.positiveOverlapLater,null);
});


test("Dharmasindhu Shivaratri precedence compares two actual no-Nishita Delhi cycles without publishing",async()=>{
  const {reviewShivaratriSourcePrecedence}=await import("../shivaratri-nishita-review.mjs");
  const cases=[
    {dates:["2028-11-14","2028-11-15","2028-11-16"],month:"मार्गशीर्ष",
      sunrises:["06:43:11","06:43:58","06:44:45"],sunsets:["17:27:48","17:27:21"],
      start:"2028-11-15T00:35:49+05:30",end:"2028-11-15T21:34:42+05:30",scope:"monthly-comparison"},
    {dates:["2031-02-19","2031-02-20","2031-02-21"],month:"फाल्गुन",
      sunrises:["06:56:24","06:55:30","06:54:35"],sunsets:["18:13:56","18:14:39"],
      start:"2031-02-20T02:44:59+05:30",end:"2031-02-20T23:55:12+05:30",scope:"maha-shivaratri"}
  ];
  const at=(d,t)=>new Date(d+"T"+t+"+05:30").toISOString();
  for(const r of cases){
    const sunrise=r.dates.map((d,i)=>at(d,r.sunrises[i]));
    const start=new Date(r.start).toISOString(),end=new Date(r.end).toISOString();
    const days=[
      {date:r.dates[0],masa:r.month,sunriseMasa:r.month,sunrise:sunrise[0],sunset:at(r.dates[0],r.sunsets[0]),nextSunrise:sunrise[1],
        tithis:[interval(27,sunrise[0],start,"कृष्ण पक्ष"),interval(28,start,sunrise[1],"कृष्ण पक्ष")]},
      {date:r.dates[1],masa:r.month,sunriseMasa:r.month,sunrise:sunrise[1],sunset:at(r.dates[1],r.sunsets[1]),nextSunrise:sunrise[2],
        tithis:[interval(28,sunrise[1],end,"कृष्ण पक्ष"),interval(29,end,sunrise[2],"कृष्ण पक्ष")]}
    ];
    const result=reviewShivaratriSourcePrecedence(days);
    assert.equal(result.pattern,"no-nishita-overlap");
    assert.equal(result.sourceCandidateDate,r.dates[1]);
    assert.equal(result.sourceScope,r.scope);
    assert.equal(result.sourceReason,"neither-nishita-later-with-pradosha");
    assert.equal(result.selectedDate,null);
    assert.equal(result.publishable,false);
    assert.equal(result.autoApproved,false);
    assert.equal(reviewShivaratriSourcePrecedence(days.slice(1)).sourceCandidateDate,null);
    const adhika=days.map(d=>({...d,masa:"अधिक "+r.month,sunriseMasa:"अधिक "+r.month}));
    assert.equal(reviewShivaratriSourcePrecedence(adhika).sourceCandidateDate,null);
  }
});

test("Shivaratri source policy prefers full over partial and later if both full",async()=>{
  const {reviewShivaratriSourcePrecedence}=await import("../shivaratri-nishita-review.mjs");
  const make=(start,end)=>["2030-06-28","2030-06-29"].map(date=>{
    const a=Date.parse(date+"T00:00:00Z"),b=a+86400000;
    return {date,masa:"आषाढ़",sunrise:new Date(a).toISOString(),sunset:date+"T12:00:00Z",nextSunrise:new Date(b).toISOString(),
      tithis:[[27,a,Math.min(b,Date.parse(start))],[28,Math.max(a,Date.parse(start)),Math.min(b,Date.parse(end))],[29,Math.max(a,Date.parse(end)),b]]
       .filter(([,x,y])=>x<y).map(([i,x,y])=>interval(i,new Date(x).toISOString(),new Date(y).toISOString(),"कृष्ण पक्ष"))};
  });
  for(const [start,end,date,reason] of [
    ["2030-06-28T16:00:00Z","2030-06-29T18:10:00Z","2030-06-28","unique-full-nishita"],
    ["2030-06-28T18:10:00Z","2030-06-29T20:00:00Z","2030-06-29","unique-full-nishita"],
    ["2030-06-28T16:00:00Z","2030-06-29T20:00:00Z","2030-06-29","both-full-nishita-later"]
  ]){
    const r=reviewShivaratriSourcePrecedence(make(start,end));
    assert.equal(r.sourceCandidateDate,date);
    assert.equal(r.sourceReason,reason);
    assert.equal(r.sourceScope,"monthly-comparison");
    assert.equal(r.selectedDate,null);
  }
});


test("Vinayaka review distinguishes actual Madhyahna overlap from midpoint and preserves source disagreements",async()=>{
  const {reviewVinayakaCycle}=await import("../vinayaka-madhyahna-review.mjs");
  const cases=[
    {dates:["2025-12-23","2025-12-24","2025-12-25"],rise:["07:10:36","07:11:03","07:11:29"],set:["17:29:53","17:30:25"],start:"2025-12-23T12:13:18+05:30",end:"2025-12-24T13:11:35+05:30",source:0,max:1,reason:"both-partial-earlier"},
    {dates:["2027-12-01","2027-12-02","2027-12-03"],rise:["06:56:01","06:56:47","06:57:30"],set:["17:23:48","17:23:48"],start:"2027-12-01T11:39:56+05:30",end:"2027-12-02T13:44:16+05:30",source:1,max:1,reason:"unique-full-madhyahna-interpretation"},
    {dates:["2029-10-10","2029-10-11","2029-10-12"],rise:["06:19:04","06:19:38","06:20:13"],set:["17:56:47","17:55:42"],start:"2029-10-10T13:41:33+05:30",end:"2029-10-11T10:36:55+05:30",source:0,max:null,reason:"neither-madhyahna-earlier"},
    {dates:["2029-12-08","2029-12-09","2029-12-10"],rise:["06:51:42","06:52:25","06:53:08"],set:["17:10:14","17:10:25"],start:"2029-12-08T12:11:55+05:30",end:"2029-12-09T10:38:40+05:30",source:0,max:0,reason:"unique-positive-madhyahna"}
  ];
  const at=(d,t)=>new Date(d+"T"+t+"+05:30").toISOString();
  for(const r of cases){
    const sr=r.dates.map((d,i)=>at(d,r.rise[i])),start=new Date(r.start).toISOString(),end=new Date(r.end).toISOString();
    const days=[
      {date:r.dates[0],sunrise:sr[0],sunset:at(r.dates[0],r.set[0]),nextSunrise:sr[1],
        tithis:[interval(2,sr[0],start,"शुक्ल पक्ष"),interval(3,start,sr[1],"शुक्ल पक्ष")]},
      {date:r.dates[1],sunrise:sr[1],sunset:at(r.dates[1],r.set[1]),nextSunrise:sr[2],
        tithis:[interval(3,sr[1],end,"शुक्ल पक्ष"),interval(4,end,sr[2],"शुक्ल पक्ष")]}
    ];
    const result=reviewVinayakaCycle(days);
    assert.equal(result.sourceCandidateDate,r.dates[r.source],r.start);
    assert.equal(result.maximumCoverageCandidateDate,r.max===null?null:r.dates[r.max]);
    assert.equal(result.sourceReason,r.reason);
    assert.equal(result.selectedDate,null);
    assert.equal(result.publishable,false);
    assert.equal(result.autoApproved,false);
    assert.equal(reviewVinayakaCycle(days.slice(1)).sourceCandidateDate,null);
    if(r.reason==="both-partial-earlier")assert.equal(result.sourceDisagreement,true);
    if(r.reason==="unique-positive-madhyahna"){
      assert.equal(result.evidence[0].midpointCovered,false);
      assert.ok(result.evidence[0].coverageMs>50*60000);
    }
    const broken=structuredClone(days);broken[1].tithis[0].startTime=new Date(Date.parse(sr[1])+60000).toISOString();
    assert.equal(reviewVinayakaCycle(broken).sourceCandidateDate,null);
  }
});


test("Purusharthachintamani's unequal partial Madhyahna precedence remains distinct from the earlier-day reading",async()=>{
  const {reviewVinayakaCycle}=await import("../vinayaka-madhyahna-review.mjs");
  const cases=[
    {dates:["2024-12-04","2024-12-05","2024-12-06"],rise:["06:58:51","06:59:35","07:00:19"],set:["17:23:54","17:24:00"],start:"2024-12-04T13:10:49+05:30",end:"2024-12-05T12:49:54+05:30",choice:1},
    {dates:["2031-06-23","2031-06-24","2031-06-25"],rise:["05:43:12","05:43:26","05:43:41"],set:["18:53:15","18:53:26"],start:"2031-06-23T11:15:23+05:30",end:"2031-06-24T13:27:45+05:30",choice:1},
    {dates:["2033-05-31","2033-06-01","2033-06-02"],rise:["04:55:34","04:55:23","04:55:14"],set:["18:33:51","18:34:19"],start:"2033-05-31T12:34:53+05:30",end:"2033-06-01T12:21:38+05:30",choice:1},
    {dates:["2023-11-16","2023-11-17","2023-11-18"],rise:["06:44:08","06:44:55","06:45:43"],set:["17:27:15","17:26:50"],start:"2023-11-16T12:35:13+05:30",end:"2023-11-17T11:03:58+05:30",choice:0}
  ];
  const at=(d,t)=>new Date(d+"T"+t+"+05:30").toISOString();
  for(const r of cases){
    const sr=r.dates.map((d,i)=>at(d,r.rise[i])),start=new Date(r.start).toISOString(),end=new Date(r.end).toISOString();
    const days=[
      {date:r.dates[0],sunrise:sr[0],sunset:at(r.dates[0],r.set[0]),nextSunrise:sr[1],
        tithis:[interval(2,sr[0],start,"शुक्ल पक्ष"),interval(3,start,sr[1],"शुक्ल पक्ष")]},
      {date:r.dates[1],sunrise:sr[1],sunset:at(r.dates[1],r.set[1]),nextSunrise:sr[2],
        tithis:[interval(3,sr[1],end,"शुक्ल पक्ष"),interval(4,end,sr[2],"शुक्ल पक्ष")]}
    ];
    const result=reviewVinayakaCycle(days);
    assert.ok(result.evidence.every(e=>e.coverageMs>0&&!e.full));
    assert.equal(result.sourceCandidateDate,r.dates[0]);
    assert.equal(result.purusharthaCandidateDate,r.dates[r.choice]);
    assert.equal(result.purusharthaReason,"unequal-partial-greater-coverage");
    assert.equal(result.textualDisagreement,r.choice===1);
    assert.equal(result.selectedDate,null);
    assert.equal(result.publishable,false);
    assert.equal(reviewVinayakaCycle(days.slice(1)).purusharthaCandidateDate,null);
  }
});

test("modular observance API preserves all legacy rule identities and exports",async()=>{
  const legacy=await import("../festival-observance-rules.mjs");
  const groups=await Promise.all(["dwadashi","jayanti","seasonal"].map(name=>import("../festival-observance-"+name+".mjs")));
  for(const group of groups)for(const [key,value] of Object.entries(group))
    assert.equal(legacy[key],value,key+" legacy export");
  assert.deepEqual(legacy.listObservanceRuleProfiles().map(p=>p.id),["akshaya-tritiya-purvahna-review","chhath-kartika-review","ekadashi-smarta-udaya","hanuman-jayanti-chaitra-review","janmashtami-smarta-nishita","kalki-jayanti-sayahna-review","kurma-jayanti-sayahna-review","mahashivaratri-nishita","masik-shivaratri-nishita","matsya-jayanti-aparahna","nag-panchami-special-review","narasimha-jayanti-smarta-review","navratri-maha-ashtami","navratri-navami-ashtami-viddha","navratri-navami-udaya","navratri-sandhi-puja","navratri-udaya","parashurama-jayanti-pradosha-review","pradosh-trayodashi","radha-ashtami-madhyahna-review","ram-navami-madhyahna","ratha-saptami-review","sankashti-moonrise","shani-jayanti-amavasya-review","shravana-yoga-dwadashi-review","skanda-shashthi-kartika-review","vamana-jayanti-madhyahna-review","varaha-jayanti-aparahna","vijayadashami-aparahna","vinayaka-chaturthi-madhyahna"]);
});


test("Aparahna Parana matches owner Pithoragarh 2028 reference with minute-precision inputs", async () => {
  const {calculateEkadashiParanaWindow: calculate}=await import("../ekadashi-parana.mjs");
  const result=calculate({sunrise:"2028-10-29T06:20:00+05:30",sunset:"2028-10-29T17:25:00+05:30",dwadashiStart:"2028-10-29T06:20:00+05:30",dwadashiEnd:"2028-10-30T08:50:00+05:30"});
  assert.equal(result.status,"afternoon-window");
  assert.equal(result.windowStart,"2028-10-29T07:29:00.000Z");
  assert.equal(result.windowEnd,"2028-10-29T09:42:00.000Z");
});

test("Aparahna Parana clips at Dwadashi end and holds when Hari Vasara ends after Aparahna", async()=>{
  const {calculateEkadashiParanaWindow: calculate}=await import("../ekadashi-parana.mjs");
  const day={sunrise:"2030-01-02T06:00:00+05:30",sunset:"2030-01-02T18:00:00+05:30"};
  const clip=calculate({...day,dwadashiStart:"2030-01-02T07:00:00+05:30",dwadashiEnd:"2030-01-02T14:00:00+05:30"});
  assert.equal(clip.status,"afternoon-window");
  assert.equal(clip.windowEnd,"2030-01-02T08:30:00.000Z");
  const held=calculate({...day,dwadashiStart:"2030-01-02T13:00:00+05:30",dwadashiEnd:"2030-01-03T13:00:00+05:30"});
  assert.equal(held.status,"manual-review");
  assert.equal(held.windowStart,null);
});

test("Missing Parana inputs never coerce null into the Unix epoch",async()=>{
  const {calculateEkadashiParanaWindow: calculate}=await import("../ekadashi-parana.mjs");
  const valid={sunrise:"2030-01-02T06:00:00+05:30",sunset:"2030-01-02T18:00:00+05:30",dwadashiStart:"2030-01-01T18:00:00+05:30",dwadashiEnd:"2030-01-02T15:00:00+05:30"};
  for(const key of Object.keys(valid))for(const value of [null,undefined,false," "]){
    const result=calculate({...valid,[key]:value});
    assert.equal(result.status,"insufficient-data",key);
    assert.equal(result.windowStart,null);
  }
});

test("missing first or second moonrise never masquerades as an epoch and selects Sankashti", () => {
  const tithis = [
    [interval(18, "2030-04-20T17:00:00Z", "2030-04-21T00:00:00Z", "कृष्ण पक्ष")],
    [interval(18, "2030-04-21T00:00:00Z", "2030-04-21T13:30:00Z", "कृष्ण पक्ष")]
  ];
  const days = [
    {date:"2030-04-20",moonrise:"2030-04-20T15:00:00Z",tithis:tithis[0]},
    {date:"2030-04-21",moonrise:"2030-04-21T17:00:00Z",tithis:tithis[1]}
  ];
  assert.equal(resolveObservanceCandidates("sankashti-moonrise",days).selectedDate,"2030-04-21");
  for (const invalid of [null,undefined,false,true,[],["2030-04-20T15:00:00Z"],{},NaN,Infinity," ","not-a-date"]) {
    for (const missingDay of [0,1]) {
      const contexts=days.map((d,i)=>i===missingDay?{...d,moonrise:invalid}:d);
      const result = resolveObservanceCandidates("sankashti-moonrise",contexts);
      assert.equal(result.status,"insufficient-data",String(invalid));
      assert.equal(result.selectedDate??null,null);
      assert.equal(result.finalDate,null);
      assert.equal(result.autoApproved,false);
    }
  }
});

test("shared festival clock keeps absent sun events insufficient without rejecting valid numeric or Date instants", () => {
  const start="2030-04-20T00:00:00Z",end="2030-04-20T12:00:00Z";
  const day={date:"2030-04-20",masa:"वैशाख",sunrise:start,sunset:end,
    tithis:[interval(3,"2030-04-20T04:00:00Z","2030-04-20T07:00:00Z","शुक्ल पक्ष")]};
  for(const key of ["sunrise","sunset"])for(const invalid of [null,false,true,undefined," ",[]]){
    assert.equal(evaluateObservanceRule("vinayaka-chaturthi-madhyahna",{...day,[key]:invalid}).status,"insufficient-data");
  }
  for(const clocks of [[start,end],[Date.parse(start),Date.parse(end)],[new Date(start),new Date(end)]]){
    assert.equal(evaluateObservanceRule("vinayaka-chaturthi-madhyahna",{...day,sunrise:clocks[0],sunset:clocks[1]}).status,"candidate-supported");
  }
});
