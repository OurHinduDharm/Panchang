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

function main(mode, shard) {
  if (!["preflight", "full-remainder"].includes(mode)) throw Error("Invalid validation partition");
  const entries = readdirSync("tests", {withFileTypes:true});
  for (const entry of entries) {
    if (entry.name.endsWith(".test.mjs") && !entry.isFile()) throw Error("Non-regular module test: " + entry.name);
  }
  const names = entries.filter(entry=>entry.isFile()).map(entry=>entry.name);
  const paths = partitionValidationTests(names)[mode].map(name=>"tests/"+name);
  if (!paths.length) throw Error("Empty validation partition: " + mode);
  if (shard !== undefined && (mode !== "full-remainder" || !/^[1-4]\/4$/.test(shard) || paths.length < 4)) throw Error("Invalid full regression shard");
  console.log("Validation partition:", mode, paths.length, "files");
  // Node 22 accepts the existing module-default flag; Node 24 removed it.
  const flags = process.allowedNodeEnvironmentFlags.has("--experimental-default-type=module")
    ? ["--experimental-default-type=module"] : [];
  if (shard) flags.push("--test-shard=" + shard);
  const result = spawnSync(process.execPath, [...flags, "--test", ...paths], {stdio:"inherit"});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv[2], process.argv[3]);
