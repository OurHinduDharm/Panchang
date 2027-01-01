import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../core/sphuta-v1.mjs";
import * as compatibility from "../muhurta-engine/sphuta-v1.mjs";
test("the muhurta compatibility path exposes one canonical implementation",()=>{
 assert.deepEqual(Object.keys(compatibility),Object.keys(core));
 for(const key of Object.keys(core))assert.equal(compatibility[key],core[key],key);
});
