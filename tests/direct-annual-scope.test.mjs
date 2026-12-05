import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as astronomy from "astronomy-engine";
import {generateYear} from "../scripts/generate-annual-dwadashi-review.mjs";
import {getHybridFestivalMonth} from "../scripts/assemble-hybrid-festival-year.mjs";
import {calculateDirectAnnualScope, combineDirectFestivalScopes} from "../scripts/calculate-direct-annual-scope.mjs";

const get = name => JSON.parse(readFileSync(new URL("../data/" + name, import.meta.url)));
const annual = year => get("ohd-annual-panchang-review-" + year + ".json");
const catalogue = get("festival-content-master.json");

test("compose actual 2026–2031 direct scopes without serving any year", {timeout: 90000}, async () => {
  const next2032 = (await generateYear(2032)).annualReview;
  for (let year = 2026; year <= 2031; year++) {
    const result = calculateDirectAnnualScope({annual: annual(year),
      previous: year > 2026 ? annual(year - 1) : null,
      next: year < 2031 ? annual(year + 1) : next2032, catalogue, astronomy});
    assert.equal(result.completeYear, false);
    assert.equal(result.publishable, false);
    assert.equal(getHybridFestivalMonth(result, year, 1), null);
    const data = result.calculation;
    assert.ok(data, JSON.stringify(result.issues));
    assert.equal(data.inventory.records.length, result.scopes.reduce((sum, scope) => sum + scope.expected, 0));
    assert.equal(result.scopes.length, 4);
    assert.equal(data.inventory.records.filter(row => row.contentKey === "प्रथम श्रावण सोमवार").length, 1);
    assert.equal(result.reservations.filter(row => row.contentKey === "महाशिवरात्रि").length, 1);
    assert.ok(!data.inventory.records.some(row => row.contentKey === "महाशिवरात्रि"));
    assert.ok(result.unconnected.includes("independent-full-year-coverage"));
    if (year === 2031) {
      assert.ok(!result.issues.some(row => row.side), JSON.stringify(result.issues));
      assert.equal(data.inventory.records.length, 110);
      assert.equal(data.automatic.records.filter(row => row.calculationStatus === "selected").length, 109);
      assert.deepEqual(result.issues.map(({contentKey, reason}) => ({contentKey, reason})), [
        {contentKey: "प्रदोष व्रत", reason: "earlier-partial-pradosha-ritual-sufficiency-unconfirmed"}
      ]);
      assert.equal(data.automatic.records.filter(row => row.contentKey.endsWith("मंगला गौरी व्रत")).length, 4);
      assert.ok(data.automatic.records.some(row => row.contentKey === "अधिक मासिक दुर्गाष्टमी" && row.date === "2031-08-26"));
      console.log("DIRECT_ANNUAL_SCOPES_2031=" + JSON.stringify({scopes: result.scopes, issues: result.issues,
        reservations: result.reservations, unconnected: result.unconnected}));
    }
  }
});

function synthetic(scope, contentKey, occurrenceId, title = contentKey) {
  const year = 2031, date = "2031-02-03";
  const common = {contentKey, ruleId: scope + "-rule", ruleVersion: "1"};
  return {scope, inventory: {year, records: [{...common, occurrenceId, mode: "automatic"}]},
    automatic: {year, records: [{...common, occurrenceId, date, selectedDate: date,
      calculationEvidence: "verified evidence", calculationStatus: "selected"}]},
    ruleBindings: [{...common, source: "verified source"}], catalogue: {templates: [{key: contentKey, title, description: "विवरण"}]}};
}

test("reject duplicate content ownership, duplicate IDs and cross-scope date/title collisions", () => {
  const a = synthetic("first", "a", "1", "एक पर्व");
  const run = b => combineDirectFestivalScopes(2031, [a, b]);
  let result = run(synthetic("second", "a", "2"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "conflicting-content-ownership"));
  result = run(synthetic("second", "b", "1"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "duplicate-occurrence-id"));
  result = run(synthetic("second", "b", "2", "एक पर्व"));
  assert.equal(result.calculation, null);
  assert.ok(result.issues.some(row => row.reason === "duplicate-date-title"));
  result = run(synthetic("second", "b", "2", "दूसरा पर्व"));
  assert.deepEqual(result.issues, []);
  assert.equal(result.calculation.inventory.records.length, 2);
  assert.equal(getHybridFestivalMonth(result, 2031, 2), null);
});
