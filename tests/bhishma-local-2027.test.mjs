import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {createRequire} from "node:module";
const astronomy=createRequire(import.meta.url)("astronomy-engine");
import {reviewBhishmaAshtami,calculateDirectBhishma,localBhishmaCombinedBasis} from "../scripts/calculate-direct-bhishma.mjs";
import {calculateDirectAnnualScope} from "../scripts/calculate-direct-annual-scope.mjs";
import {auditDirectOccurrenceCoverage} from "../scripts/direct-occurrence-coverage.mjs";
const data=x=>JSON.parse(readFileSync(new URL("../data/"+x,import.meta.url),"utf8"));
const a=y=>data("ohd-annual-panchang-review-"+y+".json");
const annual=a(2027),catalogue=data("festival-content-master.json"),loc=annual.location;
test("2027 Bhishma combined card follows the verified local date without generalizing a Kumbha rule",()=>{
 const days=annual.dailyPanchang;
 assert.deepEqual(reviewBhishmaAshtami(days,{location:loc}),{kind:"common",date:"2027-02-14",combinedBasis:localBhishmaCombinedBasis});
 assert.deepEqual(reviewBhishmaAshtami(days),{kind:"held"});
 assert.deepEqual(reviewBhishmaAshtami(days,{location:{latitude:28.61,longitude:77.21}}),{kind:"held"});
 assert.deepEqual(reviewBhishmaAshtami(days.filter(d=>d.date!=="2027-02-13"),{location:loc}),{kind:"held"});
 const batch=calculateDirectBhishma({annual,catalogue});
 assert.deepEqual(batch.automatic.records.map(r=>[r.date,r.ruleId,r.calculationEvidence]),
  [["2027-02-14","bhishma-ashtami-common",localBhishmaCombinedBasis]]);
 const input={annual,previous:a(2026),next:a(2028),catalogue,astronomy};
 const scope=calculateDirectAnnualScope(input),c=scope.calculation;
 assert.deepEqual(scope.coverage.issues,[]);
 const row=c.automatic.records.find(r=>r.ruleId==="bhishma-ashtami-common");
 const altered={...c,automatic:{...c.automatic,records:c.automatic.records.map(r=>r===row?
  {...r,calculationEvidence:"both-rites-same-verified-local-day"}:r)}};
 assert.ok(auditDirectOccurrenceCoverage(input,altered,scope.adjacentOccurrences).issues.some(i=>
  i.occurrenceId===row.occurrenceId&&i.reason==="independent-bhishma-2027-local-combined-basis-mismatch"));
});
