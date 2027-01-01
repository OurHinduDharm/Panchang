import test from "node:test";
import assert from "node:assert/strict";
import {compareReferenceInterval} from "../scripts/muhurta-reference-comparison.mjs";
const r=(start,end,failed=[],missing=[],pending=[])=>({start,end,decision:{failed,missing,pending,status:failed.length?"excluded":missing.length?"unresolved":"matched"}});
test("same-place external interval is split into mutually exclusive outcomes and overlapping causes",()=>{
 const day={start:0,end:50,rows:[r(0,10,["a","b"]),r(10,20,[],["birth"]),r(20,50,[],[],["review"])]};
 const a=compareReferenceInterval(day,{start:5,end:55});
 assert.deepEqual(a.compared,{start:5,end:50});
 assert.deepEqual(a.totals,{matched:30,excluded:5,unresolved:10});
 assert.deepEqual(a.failed,{a:5,b:5});assert.deepEqual(a.missing,{birth:10});assert.deepEqual(a.pending,{review:30});
 assert.equal(a.publicationApproved,false);
});
test("rejects gaps or an interval outside the engine day",()=>{
 assert.throws(()=>compareReferenceInterval({start:0,end:10,rows:[r(0,4),r(5,10)]},{start:0,end:10}));
 assert.throws(()=>compareReferenceInterval({start:0,end:10,rows:[r(0,10)]},{start:10,end:20}));
});
