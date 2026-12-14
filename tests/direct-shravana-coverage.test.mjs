import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {getHybridFestivalMonth} from "../scripts/assemble-hybrid-festival-year.mjs";
import {calculateExtendedPermanentWithShravana} from "../scripts/calculate-bound-festival-occurrences.mjs";
import {assembleDirectShravanaWeekdays, calculateDirectShravanaWeekdays, enumerateShravanaWeekdayInventory}
  from "../scripts/calculate-direct-shravana-weekdays.mjs";

const read = async name => JSON.parse(await readFile(new URL("../data/" + name, import.meta.url)));
const catalogue = await read("festival-content-master.json");
const input = async year => ({year, catalogue, dailyPanchang: (await read("ohd-annual-panchang-review-" + year + ".json")).dailyPanchang});
const isTuesday = row => row.contentKey.endsWith("मंगला गौरी व्रत");

test("real 2026–2031 regular Shravana weekday scope assembles without per-year approval", async () => {
  for (let year = 2026; year <= 2031; year++) {
    const data = await input(year);
    const {records} = enumerateShravanaWeekdayInventory(data);
    const result = assembleDirectShravanaWeekdays(data);
    assert.equal(result.report.status, "approved", JSON.stringify(result.report));
    assert.deepEqual(result.events.map(row => row.date), records.map(row => row.expectedDate).sort());
    assert.equal(getHybridFestivalMonth(result, year, 8), null, "not a public year");
    const combined = calculateExtendedPermanentWithShravana(data);
    assert.deepEqual(combined.shravanaIndependentInventory.records, records);
    const inventory = combined.calculation.inventory.records;
    const isPurnimaShraddha = row => row.contentKey === "पूर्णिमा श्राद्ध";
    assert.deepEqual(inventory.filter(isPurnimaShraddha).map(row => row.occurrenceId),
      [year + ":proshthapadi-purnima-shraddha-aparahna:पूर्णिमा श्राद्ध"]);
    const isMaghaShraddha = row => row.contentKey === "मघा श्राद्ध";
    assert.deepEqual(inventory.filter(isMaghaShraddha).map(row => row.occurrenceId),
      [year + ":magha-shraddha-nakshatra-aparahna:मघा श्राद्ध"]);
    const isChaturdashiShraddha = row => row.contentKey === "चतुर्दशी श्राद्ध";
    assert.deepEqual(inventory.filter(isChaturdashiShraddha).map(row=>row.occurrenceId),
      [year + ":dharmasindhu-chaturdashi-shraddha-aparahna:चतुर्दशी श्राद्ध"]);
    assert.equal(inventory.filter(row => !isPurnimaShraddha(row) && !isMaghaShraddha(row)
      && !isChaturdashiShraddha(row)).length, 27 + records.length);
    assert.deepEqual(inventory.filter(row => row.ruleId === "shravana-month-weekday").map(row => row.occurrenceId),
      records.map(row => row.occurrenceId));
    const first = inventory.filter(row => row.contentKey === "प्रथम श्रावण सोमवार");
    assert.equal(first.length, 1);
    assert.equal(first[0].occurrenceId, year + ":shravana-month-weekday:प्रथम श्रावण सोमवार");
  }
});

test("2030 has five Tuesdays, 2031 has four; omission from both proposed streams is detected", async () => {
  const a = await input(2030), b = await input(2031);
  assert.equal(enumerateShravanaWeekdayInventory(a).records.filter(isTuesday).length, 5);
  const expected = enumerateShravanaWeekdayInventory(b).records.filter(isTuesday);
  assert.equal(expected.length, 4);
  assert.ok(!expected.some(row => row.contentKey.startsWith("पंचम")));
  const original = calculateDirectShravanaWeekdays(b);
  assert.equal(assembleDirectShravanaWeekdays(b, original).events.length, 8);
  const id = expected[1].occurrenceId, incomplete = structuredClone(original);
  for (const name of ["inventory", "automatic"])
    incomplete[name].records = incomplete[name].records.filter(row => row.occurrenceId !== id);
  assert.deepEqual(assembleDirectShravanaWeekdays(b, incomplete).report.issues, [
    {occurrenceId: id, reason: "missing-independently-expected-occurrence"}
  ]);
  const wrong = structuredClone(original);
  const record = wrong.automatic.records.find(row => row.occurrenceId === id);
  record.date = record.selectedDate = expected[0].expectedDate;
  assert.deepEqual(assembleDirectShravanaWeekdays(b, wrong).report.issues, [
    {occurrenceId: id, reason: "independent-shravana-date-mismatch"}
  ]);
  const dup = structuredClone(original);
  dup.automatic.records.push(dup.automatic.records[0]);
  assert.equal(assembleDirectShravanaWeekdays(b, dup).report.issues[0].reason, "duplicate-shravana-occurrence");
});

test("an incomplete civil year, broken Shravana boundary, or adhika-only labels cannot certify coverage", async () => {
  const data = await input(2031);
  const days = data.dailyPanchang;
  const first = days.findIndex(row => row.sunriseTithi?.masa === "श्रावण");
  const broken = structuredClone(data);
  broken.dailyPanchang[first - 1].tithiIntervals = [];
  const adhika = days.map(row => row.sunriseTithi?.masa !== "श्रावण" ? row :
    {...row, sunriseTithi: {...row.sunriseTithi, masa: "अधिक श्रावण"}});
  for (const incomplete of [{...data, dailyPanchang: days.slice(1)}, broken, {...data, dailyPanchang: adhika}]) {
    assert.equal(enumerateShravanaWeekdayInventory(incomplete), null);
    assert.equal(assembleDirectShravanaWeekdays(incomplete).events, null);
  }
});
