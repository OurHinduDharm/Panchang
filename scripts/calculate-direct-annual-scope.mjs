import {calculateDirectLateDaytime} from "./calculate-direct-late-daytime.mjs";
import {calculateDirectAhoi} from "./calculate-direct-ahoi.mjs";
import {calculateDirectGangaDashahara} from "./calculate-direct-ganga-dashahara.mjs";
// Offline composition of the direct rules already on main. This is not the
// independently enumerated full-year inventory or an alternate public reader.
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {calculateExtendedPermanentWithShravana,calculateMajorFestivalOccurrences} from "./calculate-bound-festival-occurrences.mjs";
import {calculateDirectManvadiBatch} from "./calculate-direct-manvadi-batch.mjs";
import {calculateDirectMonthlyVrataBatch} from "./calculate-direct-monthly-vrata-batch.mjs";
import {calculateDirectPradoshaShivaratriBatch} from "./calculate-direct-pradosha-shivaratri.mjs";
import {calculateDirectNamedVrataBatch,calculateGitaJayantiCompanion} from "./calculate-direct-named-vrata-batch.mjs";
import {calculateDirectLunarSolarOccurrences} from "./calculate-direct-purnima-vinayaka-sankranti.mjs";
import {calculateDirectBhishma} from "./calculate-direct-bhishma.mjs";
import {calculateDirectGovardhan} from "./calculate-direct-govardhan.mjs";
import {calculateDirectAnant} from "./calculate-direct-anant.mjs";
import {calculateGaneshVisarjanCompanion} from "./calculate-direct-ganesh-visarjan.mjs";
import {calculateDirectGauriTritiya} from "./calculate-direct-gauri-tritiya.mjs";
import {auditDirectOccurrenceCoverage} from "./direct-occurrence-coverage.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";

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
    const localBindings = new Map(batch.ruleBindings.map(row => [row.contentKey, row]));
    const sameRule = (left, right) => !!right && left.contentKey === right.contentKey &&
      left.ruleId === right.ruleId && left.ruleVersion === right.ruleVersion;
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
      if (!sameRule(row, localBindings.get(row.contentKey))) {
        issue(scope, "occurrence-rule-binding-mismatch", {occurrenceId: row.occurrenceId, contentKey: row.contentKey});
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
      // Validate held decisions as well as selected ones: the selected-only
      // assembler below cannot detect a mismatched unresolved identity.
      if (!sameRule(row, localSlots.get(row.occurrenceId))) {
        issue(scope, "calculation-occurrence-identity-mismatch", {occurrenceId: row.occurrenceId, contentKey: row.contentKey});
        compositionConflict = true;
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
  const permanent = calculateExtendedPermanentWithShravana({year, dailyPanchang: annual.dailyPanchang, location: annual.location, catalogue, astronomy});
  const manvadi = calculateDirectManvadiBatch(input);
  const monthly = calculateDirectMonthlyVrataBatch({...input, includeDarsha: true, includeAshtami: true, includeMahaAshtami: true});
  const shiva = calculateDirectPradoshaShivaratriBatch({...input, includeMahashivaratri: true});
  const named = calculateDirectNamedVrataBatch(input);
  const raw = [
    ...(input.previous && !monthly.issues.some(i => i.side === "previous") ? input.previous.dailyPanchang.slice(-4) : []),
    ...annual.dailyPanchang,
    ...(input.next && !monthly.issues.some(i => i.side === "next") ? input.next.dailyPanchang.slice(0, 4) : [])
  ];
  // Use only the adjacent evidence already validated by the monthly
  // calculation; other annual rites keep their existing year-only input.
  const major = calculateMajorFestivalOccurrences({year,dailyPanchang:annual.dailyPanchang,
    maghaBoundaryPanchang:raw,catalogue,astronomy,provenance:{library:annual.library,location:annual.location}});
  // For the witnessed Chaitra event, one named Aṣṭamī card takes
  // the exact same-date monthly card's place; do not collapse an
  // unresolved cycle or a different observance/date.
  const chaitra=major.automatic.records.find(r=>r.ruleId==="chaitra-mahagauri-navami-yuta-udaya"&&r.calculationStatus==="selected");
  const matchingMonthly=chaitra?monthly.automatic.records.filter(r=>r.contentKey==="मासिक दुर्गाष्टमी"&&
    r.hinduTithi===chaitra.hinduTithi&&r.date===chaitra.date&&r.calculationStatus==="selected"):[];
  const retireId=matchingMonthly.length===1?matchingMonthly[0].occurrenceId:null;
  const monthlyPublication=retireId?{...monthly,
    inventory:{...monthly.inventory,records:monthly.inventory.records.filter(r=>r.occurrenceId!==retireId)},
    automatic:{...monthly.automatic,records:monthly.automatic.records.filter(r=>r.occurrenceId!==retireId)}
  }:monthly;
  const crescentRaw=[
    ...(input.previous && !monthly.issues.some(i=>i.side==="previous")?input.previous.dailyPanchang.slice(-5):[]),
    ...annual.dailyPanchang,
    ...(input.next && !monthly.issues.some(i=>i.side==="next")?input.next.dailyPanchang.slice(0,5):[])
  ];
  const lunarSolar = calculateDirectLunarSolarOccurrences({annual, catalogue, raw, astronomy, crescentRaw});
  const anant = calculateDirectAnant(input);
  const ganga = calculateDirectGangaDashahara(input);
  const ahoi = calculateDirectAhoi(input);
  const late = calculateDirectLateDaytime(input);
  const batches = [
    ...(late?[late]:[]),
    ...(ganga?[ganga]:[]),
    ...(ahoi?[ahoi]:[]),
    {...manvadi, catalogue: {templates: catalogue.templates.filter(row => manvadi.ruleBindings.some(rule => rule.contentKey === row.key))}},
    monthlyPublication, shiva, named, calculateGitaJayantiCompanion(named,catalogue), calculateDirectBhishma(input), calculateDirectGovardhan(input), anant, calculateGaneshVisarjanCompanion(anant,catalogue), calculateDirectGauriTritiya(input), lunarSolar, {...major,scope:"major-festivals"}
  ];
  if (permanent.calculation) batches.unshift({...permanent.calculation, scope: "permanent-and-regular-shravana"});
  const combined = combineDirectFestivalScopes(year, batches);
  if (!permanent.calculation) {
    combined.calculation = null;
    combined.issues.push(...permanent.report.issues.map(row => ({...row, scope: "permanent-and-regular-shravana"})));
  }
  const boundKeys = new Set(batches.flatMap(batch => batch.ruleBindings.map(row => row.contentKey)));
  const catalogueOutsideBindings = catalogue.templates.filter(row => inPublicFestivalScope(row) && !boundKeys.has(row.key))
    .map(row => row.key);
  const adjacentOccurrences = [...monthly.adjacentOccurrences, ...shiva.adjacentOccurrences, ...named.adjacentOccurrences, ...lunarSolar.adjacentOccurrences];
  const coverage = combined.calculation && !combined.issues.some(row => row.side)
    ? auditDirectOccurrenceCoverage(input, combined.calculation, adjacentOccurrences) : null;
  if (coverage?.issues.length) {
    combined.issues.push(...coverage.issues);
    combined.calculation = null;
  }
  return {...combined, coverage, catalogueOutsideBindings, adjacentOccurrences};
}

/** Offline content reconciliation only. Historical mappings identify existing
 * research, never annual decisions. A shared title fragment is not ownership.
 * Return every master entry exactly once; never remove or approve a card. */
export function auditDirectCatalogueBindings(catalogue, calculation, manifests=[]) {
  if (!Array.isArray(catalogue?.templates)||!Array.isArray(calculation?.ruleBindings)||!Array.isArray(manifests))
    throw new Error("Catalogue, calculation and mapping manifests required");
  const normalize = s => String(s??"").normalize("NFKC").replace(/[।॥.,/()|–—-]/g," ").replace(/\s+/g," ").trim();
  const exactMappings = new Map();
  for (const manifest of manifests) {
    if (!Array.isArray(manifest?.mappings)) throw new Error("Invalid historical rule mapping manifest");
    for (const row of manifest.mappings) {
      const title=normalize(row.title);
      if (!title||typeof row.ruleId!=="string"||!row.ruleId.trim()) continue;
      if (!exactMappings.has(title)) exactMappings.set(title,new Set());
      exactMappings.get(title).add(row.ruleId);
    }
  }
  const owners=new Map();
  for (const rule of calculation.ruleBindings) {
    if (!rule.contentKey||owners.has(rule.contentKey)) throw new Error("Ambiguous direct content ownership");
    owners.set(rule.contentKey,rule.ruleId);
  }
  const knownTitles=calculation.catalogue?.templates??[];
  const boundNames=new Map();
  for (const row of knownTitles) if(owners.has(row.key)) {
    for (const name of [row.key,row.title].map(normalize).filter(Boolean)) {
      if(!boundNames.has(name))boundNames.set(name,new Set());
      boundNames.get(name).add(row.key);
    }
  }
  const seen=new Set();
  const entries=catalogue.templates.map(row=>{
    if (!row.key||seen.has(row.key)) throw new Error("Missing or duplicate master content key");
    seen.add(row.key);
    const base={contentKey:row.key,title:row.title,category:row.category??null};
    if (!inPublicFestivalScope(row)) return {...base,status:"outside-public-scope"};
    if (owners.has(row.key)) return {...base,status:"direct-binding",ruleId:owners.get(row.key)};
    // The two spellings refer to one already bound Sharad Tritiya rite.
    // Never create another occurrence or discard the original catalogue text.
    const canonicalKey = row.key==="शारदीय नवरात्र तृतीया माँ चन्द्रघण्टा" ? "शारदीय नवरात्र तृतीया माँ चन्द्रघंटा" : null;
    const canonical = canonicalKey && knownTitles.find(t=>t.key===canonicalKey);
    if(canonical && owners.get(canonicalKey)==="navratri-unique-udaya" && row.articleUrl && row.articleUrl===canonical.articleUrl)
      return {...base,status:"bound-alias",canonicalKey,ruleId:owners.get(canonicalKey)};
    // Historical approved title variants, not separate ritual occurrences.
    // Require the same article and the exact existing rule owner. For Nag
    // Panchami require its additional stotra link to be preserved too.
    const variants={
      "नाग पंचमी नाग पंचमी व्रत":["नाग पंचमी","dharmasindhu-nag-panchami","नाग पंचमी / नाग पंचमी व्रत"],
      "श्री वराह अवतार जयंती प्राकट्य":["वराह अवतार जयंती","varaha-jayanti-aparahna","श्री वराह अवतार जयंती / प्राकट्य"]
    };
    const variant=variants[row.key];
    if(variant){
      const [key,ruleId,title]=variant, target=knownTitles.find(t=>t.key===key);
      if(row.title===title&&owners.get(key)===ruleId&&row.articleUrl&&row.articleUrl===target?.articleUrl&&
         (!row.secondaryArticleUrl||row.secondaryArticleUrl===target.secondaryArticleUrl)&&
         (!row.secondaryArticleLabel||row.secondaryArticleLabel===target.secondaryArticleLabel))
        return {...base,status:"bound-alias",canonicalKey:key,ruleId};
    }
    const names=[...new Set([normalize(row.key),normalize(row.title)].filter(Boolean))];
    const historicalRuleIds=[...new Set(names.flatMap(name=>[...(exactMappings.get(name)??[])]))].sort();
    // Exact normalized title identity and delimiter-separated whole components
    // are leads for human rule reconciliation, not automatic aliases.
    const components=String(row.title??"").split(/[/|,]/).map(normalize).filter(Boolean);
    const overlappingBoundKeys=[...new Set([...names,...components].flatMap(name=>[...(boundNames.get(name)??[])]))].sort();
    const muhurtaRule=typeof row.muhurtaRule==="string"?row.muhurtaRule.trim():"";
    const status=overlappingBoundKeys.length?"bound-component-review":historicalRuleIds.length?"existing-date-rule-review":muhurtaRule?"muhurta-only-review":"unclassified-date-rule";
    return {...base,status,historicalRuleIds,overlappingBoundKeys,...(muhurtaRule&&{muhurtaRule})};
  });
  const counts=Object.fromEntries(["direct-binding","bound-alias","bound-component-review","existing-date-rule-review","muhurta-only-review","unclassified-date-rule","outside-public-scope"].map(status=>[status,entries.filter(row=>row.status===status).length]));
  return {completeYear:false,publishable:false,counts,entries};
}
