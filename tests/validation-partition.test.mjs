import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync} from "node:fs";
import {partitionValidationTests,preflightFiles} from "../scripts/run-validation-partition.mjs";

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
