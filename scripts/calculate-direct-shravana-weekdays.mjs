// Scoped direct assembly: this covers only regular Purnimanta Shravana
// Mondays/Tuesdays, never an entire public calendar.
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {regularShravanaDays, selectShravanaWeekday} from "./annual-shared-slot-evidence.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {seasonalFestivalRules} from "./permanent-seasonal-festival-rules.mjs";

const dayMs = 86400000;
const civil = instant => new Date(instant).toISOString().slice(0, 10);
const ordinals = ["प्रथम", "द्वितीय", "तृतीय", "चतुर्थ", "पंचम"];
const families = [
  {day: 1, weekday: "सोमवार", suffix: "श्रावण सोमवार",
    description: "श्रावण सोमवार पर भगवान शिव का अभिषेक, बिल्वपत्र अर्पण और शिवमंत्र-जप करें।"},
  {day: 2, weekday: "मंगलवार", suffix: "मंगला गौरी व्रत",
    description: "श्रावण के मंगलवार को माता मंगला गौरी का पूजन, व्रत-कथा, दीपदान और जप करें।"}
];
const first = seasonalFestivalRules.find(rule => rule.contentKey === "प्रथम श्रावण सोमवार");
function slot(year, family, ordinal) {
  const contentKey = ordinals[ordinal - 1] + " " + family.suffix;
  return {occurrenceId: [year, first.ruleId, contentKey].join(":"), contentKey,
    ruleId: first.ruleId, ruleVersion: first.ruleVersion, mode: "automatic"};
}

export function enumerateShravanaWeekdayInventory({year, dailyPanchang}) {
  if (!Number.isInteger(year) || year < 1900 || year > 2200 || !Array.isArray(dailyPanchang))
    throw new Error("A supported year and target-year Panchanga are required");
  const jan = Date.UTC(year, 0, 1);
  if (dailyPanchang.length !== (Date.UTC(year + 1, 0, 1) - jan) / dayMs ||
      dailyPanchang.some((row, i) => row?.date !== civil(jan + i * dayMs))) return null;
  const days = regularShravanaDays(dailyPanchang);
  if (!days) return null;
  // Count physical weeks from the proved month boundaries, before selecting
  // dates or reading proposed cards. Never assume a fifth weekday exists.
  const start = Date.parse(days[0].date), end = Date.parse(days.at(-1).date);
  const firstDay = new Date(start).getUTCDay();
  const regularDates = new Set(days.map(d=>d.date));
  const records = families.flatMap(family => {
    const slots = [];
    for (let at = start + ((family.day - firstDay + 7) % 7) * dayMs, ordinal = 1;
         at <= end; at += 7 * dayMs) {
      const date=civil(at);
      if(regularDates.has(date))slots.push({...slot(year, family, ordinal++), expectedDate: date});
    }
    return slots;
  });
  return {year, records};
}

export function calculateDirectShravanaWeekdays(input) {
  const {year, dailyPanchang, catalogue} = input;
  if (!Array.isArray(catalogue?.templates)) throw new Error("Shared festival catalogue required");
  const records = [], automatic = [], ruleBindings = [], templates = [];
  for (const family of families) for (let ordinal = 1; ordinal <= 5; ordinal++) {
    const selected = selectShravanaWeekday(dailyPanchang, family.weekday, ordinal);
    if (!selected) continue;
    const identity = slot(year, family, ordinal);
    const {contentKey, ruleId, ruleVersion} = identity;
    const matches = catalogue.templates.filter(row => row?.key === contentKey);
    // The first Monday must keep its existing permanent template. Remaining
    // names reuse the already approved shared wording from the unified draft.
    const template = matches[0] ?? (contentKey === first.contentKey ? null :
      {key: contentKey, title: contentKey, category: "व्रत", description: family.description});
    if (matches.length > 1 || !template || template.title !== contentKey ||
        typeof template.description !== "string" || !template.description.trim() || !inPublicFestivalScope(template))
      throw new Error("Missing or changed Shravana content: " + contentKey);
    templates.push(template);
    ruleBindings.push({contentKey, ruleId, ruleVersion, source: contentKey === first.contentKey
      ? first.source : "स्थायी पूर्णिमान्त श्रावण वार-निर्णय; unified draft PR #752"});
    records.push(identity);
    const {date, sunriseTithi} = selected;
    const hinduTithi = contentKey === first.contentKey ? first.hinduTithi :
      sunriseTithi?.tithi && sunriseTithi.paksha
        ? "श्रावण " + sunriseTithi.paksha.replace(" पक्ष", "") + " " + sunriseTithi.tithi
        : "पूर्णिमान्त श्रावण का " + ordinals[ordinal - 1] + " " + family.weekday;
    automatic.push({...identity, date, selectedDate: date, hinduTithi, calculationStatus: "selected",
      calculationEvidence: "Complete regular Purnimanta Shravana, local civil weekday"});
  }
  return {year, inventory: {year, records}, automatic: {year, records: automatic},
    ruleBindings, catalogue: {...catalogue, templates}};
}

export function assembleDirectShravanaWeekdays(input, proposed) {
  const {year} = input;
  const blocked = issues => ({events: null, report: {year, status: "calculation-incomplete", issues}});
  const independent = enumerateShravanaWeekdayInventory(input);
  if (!independent) return blocked([{reason: "incomplete-regular-shravana-month"}]);
  const calculation = proposed ?? calculateDirectShravanaWeekdays(input);
  const expected = new Map(independent.records.map(record => [record.occurrenceId, record]));
  const observed = new Map(calculation.inventory.records.map(record => [record.occurrenceId, record]));
  const results = new Map(calculation.automatic.records.map(record => [record.occurrenceId, record]));
  if (observed.size !== calculation.inventory.records.length || results.size !== calculation.automatic.records.length)
    return blocked([{reason: "duplicate-shravana-occurrence"}]);
  const issues = [];
  for (const [id, reference] of expected) {
    const row = observed.get(id), result = results.get(id);
    if (!row || !result) issues.push({occurrenceId: id, reason: "missing-independently-expected-occurrence"});
    else if (["contentKey", "ruleId", "ruleVersion", "mode"].some(key => row[key] !== reference[key]))
      issues.push({occurrenceId: id, reason: "independent-occurrence-binding-mismatch"});
    else if (result.date !== reference.expectedDate)
      issues.push({occurrenceId: id, reason: "independent-shravana-date-mismatch"});
  }
  for (const id of new Set([...observed.keys(), ...results.keys()])) if (!expected.has(id))
    issues.push({occurrenceId: id, reason: "occurrence-outside-independent-inventory"});
  if (issues.length) return blocked(issues);
  const {annual, report} = assembleCalculatedFestivalYear({...calculation, year,
    exceptions: {year, schemaVersion: 1, records: []}});
  return {events: annual?.events ?? null, report};
}
