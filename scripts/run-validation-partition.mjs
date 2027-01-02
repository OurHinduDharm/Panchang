// Validate every existing module test exactly once on a full PR run.
// The scope-selection suite runs separately in the workflow. Fast link tests
// run before any astronomy installation or expensive annual calculation.
import {readdirSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";

export const preflightFiles = Object.freeze([
  "blogger-content-links.test.mjs",
  "festival-widget-link-deduplication.test.mjs",
  "monthly-year-and-eclipse-link-dedup.test.mjs",
  "muhurta-blogger-embed.test.mjs",
  "public-reference-links.test.mjs",
  "related-muhurta-footer.test.mjs",
  "review-page-html-syntax.test.mjs"
]);
const separateFiles = Object.freeze(["select-validation-scope.test.mjs", "validation-partition.test.mjs"]);

export function partitionValidationTests(names) {
  const all = [...new Set(names.filter(name => name.endsWith(".test.mjs")))].sort();
  const early = [...preflightFiles, ...separateFiles];
  for (const name of early) {
    if (!all.includes(name)) throw Error("Required validation test missing: " + name);
  }
  const remainder = all.filter(name => !early.includes(name));
  return {preflight: [...preflightFiles], separate: [...separateFiles], "full-remainder": remainder};
}


// Relative scheduling hints from completed public runs 53243125414 and
// 53244293729. Values are rounded sums of identifiable subtest durations,
// not exact file wall time. Split-file weights preserve the previous group totals,
// apportioned using per-test durations from run 53245131330.
// New/unknown files always receive a positive weight.
export const historicalWeights=Object.freeze({
  "direct-annual-scope.test.mjs": 138,
  "direct-annual-scope-2026-2032.test.mjs": 57,
  "direct-annual-scope-2033-2040.test.mjs": 154,
  "local-future-calendar.test.mjs": 83,
  "local-future-calendar-observances.test.mjs": 128,
  "local-future-calendar-late-years.test.mjs": 92,
  "festival-extension-boundaries.test.mjs": 100,
  "annual-festival-review.test.mjs": 53,
  "mahapat-discovery-audit.test.mjs": 27,
  "samaveda-annual-review.test.mjs": 24,
  "annual-dwadashi-source-review.test.mjs": 20,
  "special-punya-kaal-engine-integration.test.mjs": 19,
  "hybrid-festival-year.test.mjs": 18,
  "chandra-darshan-evidence.test.mjs": 16,
  "bhishma-local-2027.test.mjs": 15,
  "navratri-local-2027.test.mjs": 15,
  "mahapat-contact-model.test.mjs": 6,
  "mahapat-exception-diagnostics.test.mjs": 5,
  "mahapat-taraprasad-backtest.test.mjs": 5,
  "annual-tara-prediction.test.mjs": 5,
  "muhurta-engine-rules.test.mjs": 3
});
const defaultWeight=1;
export function weightForTest(name) {
  return Object.hasOwn(historicalWeights,name)?historicalWeights[name]:defaultWeight;
}

// Deterministic whole-file greedy balancing: place the heaviest remaining
// test in the currently lightest shard. Never split a test file by title,
// never omit an unknown file, and keep a stable order for equal weights.
export function balanceFullRemainder(names,shardCount=4) {
  if(!Number.isInteger(shardCount)||shardCount<1||names.length<shardCount)
    throw Error("Invalid regression shard count");
  if(new Set(names).size!==names.length||names.some(n=>typeof n!=="string"||!n.endsWith(".test.mjs")))
    throw Error("Invalid or duplicate regression file");
  const files=[...names].sort((a,b)=>weightForTest(b)-weightForTest(a)||(a<b?-1:a>b?1:0));
  const shards=Array.from({length:shardCount},()=>({files:[],weight:0}));
  for(const name of files) {
    let index=0;
    for(let i=1;i<shards.length;i++) {
      if(shards[i].weight<shards[index].weight||
         (shards[i].weight===shards[index].weight&&shards[i].files.length<shards[index].files.length))index=i;
    }
    shards[index].files.push(name);
    shards[index].weight+=weightForTest(name);
  }
  return shards.map(shard=>({files:shard.files.sort(),weight:shard.weight}));
}

function main(mode, shard) {
  if (!["preflight", "full-remainder"].includes(mode)) throw Error("Invalid validation partition");
  const entries = readdirSync("tests", {withFileTypes:true});
  for (const entry of entries) {
    if (entry.name.endsWith(".test.mjs") && !entry.isFile()) throw Error("Non-regular module test: " + entry.name);
  }
  const names = entries.filter(entry=>entry.isFile()).map(entry=>entry.name);
  let selected = partitionValidationTests(names)[mode];
  if (!selected.length) throw Error("Empty validation partition: " + mode);
  if (shard !== undefined) {
    if (mode !== "full-remainder" || !/^[1-4]\/4$/.test(shard) || selected.length < 4) throw Error("Invalid full regression shard");
    const assigned=balanceFullRemainder(selected,4)[Number(shard[0])-1];
    selected=assigned.files;
    console.log("Regression shard",shard,"estimated relative weight",assigned.weight);
  }
  const paths=selected.map(name=>"tests/"+name);
  console.log("Validation partition:", mode, paths.length, "files");
  // Node 22 accepts the existing module-default flag; Node 24 removed it.
  const flags = process.allowedNodeEnvironmentFlags.has("--experimental-default-type=module")
    ? ["--experimental-default-type=module"] : [];
  const result = spawnSync(process.execPath, [...flags, "--test", ...paths], {stdio:"inherit"});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv[2], process.argv[3]);
