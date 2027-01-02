import test from "node:test";
import assert from "node:assert/strict";
import {selectValidationScope} from "../scripts/select-validation-scope.mjs";

const diff=(...pairs)=>pairs.flat().join("\0")+"\0";
test("only explicitly reviewed presentation paths get focused validation",()=>{
 for(const path of ["related-muhurta-footer.mjs","blogger-content-links.mjs","blogger-content-links-init.mjs","docs/shubh-muhurat-blogger-snippet.html","docs/krishi-panchang-blogger-snippet.html","monthly-vrat-parv-widget.css","docs/monthly-vrat-parv-blogger-snippet.html"]){
  assert.equal(selectValidationScope(diff(["M",path])),"presentation");
 }
 assert.equal(selectValidationScope(diff(["M","related-muhurta-footer.mjs"],["M","docs/shubh-muhurat-blogger-snippet.html"])),"presentation");
});
test("shared runtime, tests, dependencies, workflows and unknown paths stay full",()=>{
 for(const path of ["app.js","public-reference-links.mjs","public-host-guard.mjs","monthly-vrat-parv.html","monthly-vrat-parv-widget.js","muhurta-engine/index.mjs","data/festivals/2027-01.json","package-lock.json","tests/related-muhurta-footer.test.mjs",".github/workflows/validate-panchang-feature.yml","scripts/select-validation-scope.mjs","unknown.css"]){
  assert.equal(selectValidationScope(diff(["M",path])),"full");
  assert.equal(selectValidationScope(diff(["M","related-muhurta-footer.mjs"],["M",path])),"full");
 }
});
test("empty malformed additions deletions and renames fail closed",()=>{
 for(const input of ["",null,"M","M\0","M\0related-muhurta-footer.mjs",diff(["A","related-muhurta-footer.mjs"]),diff(["D","related-muhurta-footer.mjs"]),diff(["R100","old.mjs","related-muhurta-footer.mjs"])]){
  assert.equal(selectValidationScope(input),"full");
 }
});
