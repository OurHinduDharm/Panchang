import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {generateYear} from "../scripts/generate-annual-dwadashi-review.mjs";
import {getHybridFestivalMonth} from "../scripts/assemble-hybrid-festival-year.mjs";
import {calculateDirectAnnualScope, combineDirectFestivalScopes} from "../scripts/calculate-direct-annual-scope.mjs";

import {auditDirectOccurrenceCoverage} from "../scripts/direct-occurrence-coverage.mjs";

const astronomy = createRequire(import.meta.url)("astronomy-engine");
const get = name => JSON.parse(readFileSync(new URL("../data/" + name, import.meta.url)));
const annual = year => get("ohd-annual-panchang-review-" + year + ".json");
const catalogue = get("festival-content-master.json");

test("enumerate the direct annual scopes through 2032 with adjacent Panchanga evidence", {timeout: 240000}, async () => {
  const years = new Map();
  for (let year = 2026; year <= 2031; year++) years.set(year, annual(year));
  for (const year of [2032, 2033]) years.set(year, (await generateYear(year)).annualReview);
  const owners = new Map(), transfers = [];
  for (let year = 2026; year <= 2032; year++) {
    const input = {annual: years.get(year), previous: years.get(year - 1), next: years.get(year + 1), catalogue, astronomy};
    const result = calculateDirectAnnualScope(input);
    assert.equal(result.completeYear, false);
    assert.equal(result.publishable, false);
    assert.equal(getHybridFestivalMonth(result, year, 1), null);
    const data = result.calculation;
    assert.ok(data, JSON.stringify(result.issues));
    assert.equal(result.scopes.length, 5);
    assert.equal(data.inventory.records.length, result.scopes.reduce((sum, scope) => sum + scope.expected, 0));
    if (year === 2026) assert.equal(result.coverage, null);
    else {
      assert.deepEqual(result.coverage.issues, []);
      assert.equal(result.coverage.expected, data.inventory.records.length);
    }
    for (const key of ["प्रथम श्रावण सोमवार", "विकट संकष्टी चतुर्थी", "महाशिवरात्रि मासिक शिवरात्रि व्रत"])
      assert.equal(data.inventory.records.filter(row => row.contentKey === key).length, 1);
    for (const row of data.automatic.records) {
      assert.ok(!owners.has(row.occurrenceId), "duplicate across years: " + row.occurrenceId);
      owners.set(row.occurrenceId, {year, date: row.date});
    }
    transfers.push(...result.adjacentOccurrences);
    if (year >= 2030) {
      const totals = {2030: 162, 2031: 159, 2032: 160};
      const darsha = data.automatic.records.filter(row => row.ruleId === "darsha-amavasya-aparahna");
      assert.equal(darsha.length, year === 2030 ? 13 : 12);
      const pendingDarsha = result.issues.find(row => row.contentKey === "दर्श अमावस्या");
      if (year === 2031) {
        assert.equal(pendingDarsha, undefined);
        const adhika = darsha.filter(row => row.contentKey === "अधिक दर्श अमावस्या");
        assert.deepEqual(adhika.map(row => row.date), ["2031-09-16"]);
      } else {
        assert.equal(pendingDarsha.reason, "no-aparahna-tradition-dependent");
        assert.deepEqual(pendingDarsha.traditionAlternatives.map(row => row.tradition), ["sagni-madhava", "niragni-madhava"]);
        assert.equal(darsha.find(row => row.occurrenceId === pendingDarsha.occurrenceId).date, undefined);
      }
      if (year === 2030) assert.equal(darsha.filter(row => row.hinduTithi?.startsWith("पौष ")).length, 2);
      assert.equal(result.coverage.expected, totals[year]);
      const held = data.automatic.records.filter(row => row.calculationStatus !== "selected");
      assert.equal(held.length, year === 2031 ? 2 : 3);
      assert.deepEqual(held.map(r => r.occurrenceId).sort(), result.issues.map(i => i.occurrenceId).sort());
      console.log(JSON.stringify({year, independentlyExpected: result.coverage.expected,
        held: result.issues, catalogueKeysOutsideBindings: result.catalogueOutsideBindings.length}));
    }
    if (year === 2031) {
      for (const key of ["पद्मिनी एकादशी", "परमा एकादशी", "विभुवन संकष्टी चतुर्थी"])
        assert.ok(data.automatic.records.some(row => row.contentKey === key && row.date));
      // Dropping the same rite from the plan and its decisions used to pass a self-comparison.
      for (const key of ["गोवत्स द्वादशी व्रत", "पद्मिनी एकादशी", "दक्षसावर्णि मन्वादि तिथि", "अधिक दर्श अमावस्या"]) {
        const omit = rows => rows.filter(row => row.contentKey !== key);
        const partial = {inventory: {records: omit(data.inventory.records)}, automatic: {records: omit(data.automatic.records)}};
        const audit = auditDirectOccurrenceCoverage(input, partial, result.adjacentOccurrences);
        assert.ok(audit.issues.some(i => i.reason === "missing-independently-expected-occurrence" && i.occurrenceId ===
          data.inventory.records.find(row => row.contentKey === key).occurrenceId));
      }
    }
    if (year === 2031) {
      // The independent check must validate both streams, including held
      // records, rather than let Map collapse duplicates or ignore extras.
      const selected = data.automatic.records.find(row => row.calculationStatus === "selected");
      const held = data.automatic.records.find(row => row.calculationStatus === "unresolved");
      const slot = data.inventory.records.find(row => row.occurrenceId === selected.occurrenceId);
      const replace = (rows, id, fields) => rows.map(row => row.occurrenceId === id ? {...row, ...fields} : row);
      const check = (inventory, automatic, occurrenceId, reason) => {
        const audit = auditDirectOccurrenceCoverage(input, {inventory:{records:inventory}, automatic:{records:automatic}},
          result.adjacentOccurrences);
        assert.ok(audit.issues.some(issue => issue.occurrenceId === occurrenceId && issue.reason === reason),
          JSON.stringify({occurrenceId, reason, actual:audit.issues}));
      };
      const inv = data.inventory.records, auto = data.automatic.records;
      check([...inv, slot], auto, slot.occurrenceId, "duplicate-scoped-inventory-id");
      check(inv, [...auto, selected], selected.occurrenceId, "duplicate-scoped-calculation-id");
      check(inv, [...auto, {...selected, occurrenceId:"orphan"}], "orphan", "unexpected-scoped-calculation");
      check(inv, replace(auto, held.occurrenceId, {ruleVersion:"wrong"}),
        held.occurrenceId, "independent-calculation-binding-mismatch");
      check(inv, replace(auto, selected.occurrenceId, {selectedDate:"2032-01-01"}),
        selected.occurrenceId, "invalid-scoped-calculation-date");
    }
    if (year === 2031) {
      // Agreement between the plan and result cannot stand in for agreement
      // with the independently registered content and rule.
      const cases = [
        ["गोवत्स द्वादशी व्रत", {ruleId: "other-rule"}, "independent-registered-rule-mismatch"],
        ["पद्मिनी एकादशी", {ruleVersion: "99"}, "independent-registered-rule-mismatch"],
        ["प्रथम श्रावण सोमवार", {ruleId: "other-rule"}, "independent-registered-rule-mismatch"],
        ["दक्षसावर्णि मन्वादि तिथि", {ruleVersion: "99"}, "independent-registered-rule-mismatch"],
        ["विकट संकष्टी चतुर्थी", {ruleVersion: "99"}, "independent-registered-rule-mismatch"]
      ];
      for (const [key, change, reason] of cases) {
        const id = data.inventory.records.find(row => row.contentKey === key).occurrenceId;
        const alter = records => records.map(row => row.occurrenceId === id ? {...row, ...change} : row);
        const audit = auditDirectOccurrenceCoverage(input, {
          inventory: {records: alter(data.inventory.records)},
          automatic: {records: alter(data.automatic.records)}
        }, result.adjacentOccurrences);
        assert.ok(audit.issues.some(issue => issue.occurrenceId === id && issue.reason === reason),
          JSON.stringify({key, change, issues:audit.issues}));
      }
    }
    if (year === 2032) {
      const row = data.automatic.records.find(r => r.contentKey === "परशुराम जयंती");
      assert.equal(row.date, "2032-05-12");
      assert.equal(row.calculationEvidence, "parashurama-dharmasindhu-first-yama-explicit");
    }
  }
  assert.ok(transfers.some(row => row.firstEvidenceDate === "2031-12-31" && row.ownerYear === 2032));
  for (const row of transfers.filter(r => r.ownerYear >= 2026 && r.ownerYear <= 2032)) {
    const id = row.cycleId ? row.ruleId + "::" + row.cycleId : [row.ruleId, row.targetTithiIndex, row.firstEvidenceDate].join("::");
    assert.deepEqual(owners.get(id), {year: row.ownerYear, date: row.selectedDate});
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
