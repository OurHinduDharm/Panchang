// Offline composition of the direct rules already on main. This is not the
// independently enumerated full-year inventory or an alternate public reader.
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {calculateExtendedPermanentWithShravana} from "./calculate-bound-festival-occurrences.mjs";
import {calculateDirectManvadiBatch} from "./calculate-direct-manvadi-batch.mjs";
import {calculateDirectMonthlyVrataBatch} from "./calculate-direct-monthly-vrata-batch.mjs";
import {calculateDirectPradoshaShivaratriBatch} from "./calculate-direct-pradosha-shivaratri.mjs";

export function combineDirectFestivalScopes(year, batches) {
  const inventory = {year, records: []};
  const automatic = {year, records: []};
  const ruleBindings = [], templates = [], issues = [], scopes = [];
  const ownership = new Map(), occurrenceOwners = new Map(), calculationOwners = new Map();
  const issue = (scope, reason, detail) => issues.push({scope, reason, ...detail});
  const identifiers = new Set();
  let compositionConflict = false;
  for (const batch of batches) {
    const {scope} = batch;
    if (!scope || identifiers.has(scope) || batch.inventory?.year !== year ||
        batch.automatic?.year !== year) throw new Error("Invalid or duplicate direct scope");
    identifiers.add(scope);
    const localSlots = new Map(batch.inventory.records.map(row => [row.occurrenceId, row]));
    for (const row of batch.issues ?? []) {
      const contentKey = localSlots.get(row.occurrenceId)?.contentKey;
      issues.push({...row, ...(contentKey && {contentKey}), scope});
    }
    const localTemplates = new Map(batch.catalogue.templates.map(row => [row.key, row]));
    if (localTemplates.size !== batch.catalogue.templates.length) throw new Error("Duplicate scoped template: " + scope);
    for (const binding of batch.ruleBindings) {
      const {contentKey} = binding;
      const owner = ownership.get(contentKey);
      if (owner || !localTemplates.has(contentKey)) {
        issue(scope, owner ? "conflicting-content-ownership" : "missing-scoped-template", {contentKey, owner});
        compositionConflict = true;
        continue;
      }
      ownership.set(contentKey, scope);
      templates.push(localTemplates.get(contentKey));
      ruleBindings.push(binding);
    }
    for (const row of batch.inventory.records) {
      if (ownership.get(row.contentKey) !== scope) {
        issue(scope, "occurrence-outside-scope-binding", {occurrenceId: row.occurrenceId, contentKey: row.contentKey});
        compositionConflict = true;
      }
      if (occurrenceOwners.has(row.occurrenceId)) {
        issue(scope, "duplicate-occurrence-id", {occurrenceId: row.occurrenceId, owner: occurrenceOwners.get(row.occurrenceId)});
        compositionConflict = true;
        continue;
      }
      occurrenceOwners.set(row.occurrenceId, scope);
      inventory.records.push(row);
    }
    const localCalculations = new Map();
    for (const row of batch.automatic.records) {
      if (calculationOwners.has(row.occurrenceId) || !localSlots.has(row.occurrenceId)) {
        issue(scope, "duplicate-or-unowned-calculation", {occurrenceId: row.occurrenceId});
        compositionConflict = true;
        continue;
      }
      calculationOwners.set(row.occurrenceId, scope);
      localCalculations.set(row.occurrenceId, row);
      automatic.records.push(row);
    }
    for (const [id, row] of localSlots) {
      if (!localCalculations.has(id)) issue(scope, "missing-calculation", {occurrenceId: id, contentKey: row.contentKey});
      else if (localCalculations.get(id).calculationStatus !== "selected" &&
        !issues.some(item => item.scope === scope && item.occurrenceId === id))
        issue(scope, "calculation-unresolved", {occurrenceId: id, contentKey: row.contentKey});
    }
    const selected = [...localCalculations.values()].filter(row => row.calculationStatus === "selected").length;
    scopes.push({scope, expected: localSlots.size, selected, held: localSlots.size - selected});
  }
  let calculation = compositionConflict ? null : {year, inventory, automatic, ruleBindings, catalogue: {templates}};
  if (calculation) {
    // Validate the selected union for cross-scope date/title collisions even
    // if some other cycles remain held. Discard the assembler's card view.
    const selected = automatic.records.filter(row => row.calculationStatus === "selected");
    const ids = new Set(selected.map(row => row.occurrenceId));
    if (ids.size) {
      const {report} = assembleCalculatedFestivalYear({...calculation,
        inventory: {year, records: inventory.records.filter(row => ids.has(row.occurrenceId))},
        automatic: {year, records: selected}, exceptions: {year, schemaVersion: 1, records: []}});
      for (const row of report.issues) issue(occurrenceOwners.get(row.occurrenceId) ?? "combined", row.reason, row);
      if (report.issues.length) calculation = null;
    }
  }
  return {year, completeYear: false, publishable: false, calculation, scopes, issues};
}

export function calculateDirectAnnualScope(input) {
  const {annual, catalogue, astronomy} = input;
  const year = annual.year;
  const permanent = calculateExtendedPermanentWithShravana({year, dailyPanchang: annual.dailyPanchang, catalogue, astronomy});
  const manvadi = calculateDirectManvadiBatch(input);
  const monthly = calculateDirectMonthlyVrataBatch(input);
  const shiva = calculateDirectPradoshaShivaratriBatch(input);
  const batches = [
    {...manvadi, catalogue: {templates: catalogue.templates.filter(row => manvadi.ruleBindings.some(rule => rule.contentKey === row.key))}},
    monthly, shiva
  ];
  if (permanent.calculation) batches.unshift({...permanent.calculation, scope: "permanent-and-regular-shravana"});
  const combined = combineDirectFestivalScopes(year, batches);
  const unconnected = ["independent-full-year-coverage", "named-ekadashi-and-sankashti"];
  if (!permanent.calculation) {
    combined.calculation = null;
    combined.issues.push(...permanent.report.issues.map(row => ({...row, scope: "permanent-and-regular-shravana"})));
  }
  return {...combined, unconnected,
    reservations: shiva.excludedMaha.map(row => ({scope: shiva.scope,
      contentKey: "महाशिवरात्रि", firstEvidenceDate: row.firstEvidenceDate,
      reason: "reserved-for-separate-rule"}))};
}
