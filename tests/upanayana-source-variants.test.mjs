import test from "node:test";
import assert from "node:assert/strict";
import {upanayanaVenusTwelfthResearch} from "../scripts/upanayana-source-variants.mjs";
const row=(start,end,failed=[],missing=[])=>({start,end,decision:{failed,missing,pending:[],relieved:[],status:failed.length?"excluded":missing.length?"unresolved":"matched"}});
test("regional Venus variant preserves every other rejection and missing input",()=>{
 const original={activity:"upanayana",rows:[row(0,1,["venus-twelfth"]),row(1,2,["venus-twelfth","durmuhurta"]),row(2,3,["venus-twelfth"],["guru-puja"]),row(3,4)]};
 const a=upanayanaVenusTwelfthResearch(original);
 assert.deepEqual(a.windows,[{start:0,end:1},{start:3,end:4}]);
 assert.deepEqual(a.prohibited,[{start:1,end:2}]);assert.deepEqual(a.unresolved,[{start:2,end:3}]);
 assert.deepEqual(a.rows[1].decision.failed,["durmuhurta"]);
 assert.deepEqual(a.rows[2].decision.missing,["guru-puja"]);
 assert.deepEqual(a.rows[0].decision.pending,["venus-twelfth-regional-scope"]);
 assert.equal(a.publicationApproved,false);assert.deepEqual(original.rows[0].decision.failed,["venus-twelfth"]);
});
test("variant rejects unrelated activity",()=>assert.throws(()=>upanayanaVenusTwelfthResearch({activity:"vivaha",rows:[row(0,1)]})));
