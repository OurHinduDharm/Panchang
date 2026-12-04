/**
 * Produce the occurrence inventory and decisions for this batch of settled
 * rules. The results are inputs to assembleCalculatedFestivalYear.
 */
import {resolveAnnualYamaDvitiya} from "../festival-rule-engine.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

const rules = [
  {
    contentKey: "भाई दूज",
    ruleId: "dharmasindhu-yama-dvitiya",
    ruleVersion: "1",
    source: "धर्मसिन्धु, कार्तिक कृत्य, यमद्वितीया; research/yama-dvitiya-annual-rule.md",
    hinduTithi: "कार्तिक शुक्ल द्वितीया",
    calculate({dailyPanchang}) {
      const result = resolveAnnualYamaDvitiya(dailyPanchang);
      return {date: result.selectedDate, evidence: "Regular Kartika Dvitiya; local Aparahna precedence"};
    }
  }
];

function hasCompleteCalendar(year, days) {
  const start = Date.UTC(year, 0, 1);
  const dayMs = 86400000;
  return Array.isArray(days) && days.length === (Date.UTC(year + 1, 0, 1) - start) / dayMs &&
    days.every((day, index) => day?.date === new Date(start + index * dayMs).toISOString().slice(0, 10));
}

export function calculateBoundFestivalOccurrences({year, dailyPanchang, catalogue}) {
  if (!Number.isInteger(year) || year < 1900 || year > 2200 || !Array.isArray(catalogue?.templates)) {
    throw new Error("A supported year and shared festival catalogue are required");
  }
  if (!hasCompleteCalendar(year, dailyPanchang)) {
    throw new Error("A complete, consecutive target-year Panchanga is required");
  }
  const inventory = {year, records: []};
  const automatic = {year, records: []};
  const ruleBindings = [];
  const boundTemplates = [];
  for (const {contentKey, ruleId, ruleVersion, source, hinduTithi, calculate} of rules) {
    const templates = catalogue.templates.filter(template => template?.key === contentKey);
    if (templates.length !== 1 || templates[0].title !== contentKey ||
        typeof templates[0].description !== "string" || !templates[0].description.trim() ||
        !inPublicFestivalScope(templates[0])) {
      throw new Error("Missing or changed festival content: " + contentKey);
    }
    boundTemplates.push(templates[0]);
    // Each binding describes one regular seasonal lunar slot. Retain its
    // inventory entry even if the tithi or ritual-window evidence is missing.
    const occurrenceId = [year, ruleId, contentKey].join(":");
    const identity = {occurrenceId, contentKey, ruleId, ruleVersion};
    ruleBindings.push({contentKey, ruleId, ruleVersion, source});
    inventory.records.push({...identity, mode: "automatic"});
    const {date, evidence} = calculate({year, dailyPanchang});
    automatic.records.push(date
      ? {...identity, date, selectedDate: date, hinduTithi, calculationStatus: "selected", calculationEvidence: evidence}
      : {...identity, calculationStatus: "unresolved"});
  }
  return {year, inventory, automatic, ruleBindings, catalogue: {...catalogue, templates: boundTemplates}};
}
