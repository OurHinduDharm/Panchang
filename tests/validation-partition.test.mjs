import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync} from "node:fs";
import {partitionValidationTests,preflightFiles,balanceFullRemainder,weightForTest} from "../scripts/run-validation-partition.mjs";

test("full validation covers every top-level module test exactly once",()=>{
  const names=readdirSync(new URL("./",import.meta.url), {withFileTypes:true})
    .filter(entry=>entry.isFile()&&entry.name.endsWith(".test.mjs")).map(entry=>entry.name).sort();
  const partitions=partitionValidationTests(names);
  const combined=Object.values(partitions).flat();
  assert.equal(combined.length,names.length);
  assert.equal(new Set(combined).size,names.length);
  assert.deepEqual(combined.sort(),names);
  assert.deepEqual(partitions.preflight,[...preflightFiles]);
  assert.ok(partitions["full-remainder"].includes("direct-annual-scope.test.mjs"));
  assert.ok(partitions.separate.includes("validation-partition.test.mjs"));
});

test("new test files are included by default; missing preflight files fail closed",()=>{
  const names=[...preflightFiles,"select-validation-scope.test.mjs","validation-partition.test.mjs","future-calendar.test.mjs"];
  assert.deepEqual(partitionValidationTests(names)["full-remainder"],["future-calendar.test.mjs"]);
  assert.throws(()=>partitionValidationTests(names.slice(1)),/Required validation test missing/);
  assert.throws(()=>partitionValidationTests(names.filter(x=>x!=="select-validation-scope.test.mjs")),/Required validation test missing/);
});

test("weighted shards cover every remaining test exactly once, including future files",()=>{
  const names=readdirSync(new URL("./",import.meta.url), {withFileTypes:true})
    .filter(entry=>entry.isFile()&&entry.name.endsWith(".test.mjs")).map(entry=>entry.name);
  const remainder=partitionValidationTests(names)["full-remainder"];
  const additional=[...remainder,"new-unmeasured.test.mjs"];
  const shards=balanceFullRemainder(additional);
  const merged=shards.flatMap(s=>s.files);
  assert.equal(shards.length,4);
  assert.ok(shards.every(s=>s.files.length>0&&s.weight>0));
  assert.equal(merged.length,additional.length);
  assert.equal(new Set(merged).size,additional.length);
  assert.deepEqual(merged.sort(),additional.sort());
  assert.deepEqual(shards,balanceFullRemainder([...additional].reverse()));
  assert.equal(weightForTest("new-unmeasured.test.mjs"),1);
  for(const name of ["direct-annual-scope.test.mjs","direct-annual-scope-2026-2032.test.mjs",
    "direct-annual-scope-2033-2040.test.mjs","local-future-calendar.test.mjs",
    "local-future-calendar-observances.test.mjs","local-future-calendar-late-years.test.mjs"]) {
    assert.ok(merged.includes(name),"split annual regression missing: "+name);
  }
  const heavy=["direct-annual-scope-2033-2040.test.mjs","direct-annual-scope.test.mjs",
    "local-future-calendar-observances.test.mjs","festival-extension-boundaries.test.mjs"];
  assert.equal(new Set(heavy.map(name=>shards.findIndex(s=>s.files.includes(name)))).size,4,
    "the four largest weighted inputs must have separate runner slots");
});
test("invalid shard inputs fail closed",()=>{
  assert.throws(()=>balanceFullRemainder(["a.test.mjs"],4));
  assert.throws(()=>balanceFullRemainder(["a.test.mjs","a.test.mjs"],2));
  assert.throws(()=>balanceFullRemainder(["a.js"],1));
});
