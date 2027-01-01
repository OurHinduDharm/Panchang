import test from "node:test";
import assert from "node:assert/strict";
import {createCategoryAudit,recordCategoryDay,finalizeCategoryAudit,homaCategoryDay} from "../scripts/muhurta-category-diagnostics.mjs";
const minute=60000;
const row=(a,b,failed=[],missing=[],pending=[])=>({start:a*minute,end:b*minute,decision:{status:failed.length?"excluded":missing.length?"unresolved":"matched",failed,missing,pending,relieved:[]}});
const w=(a,b)=>({start:a*minute,end:b*minute});
const fixture={start:0,sunrise:0,sunset:100*minute,end:150*minute,nextSunrise:150*minute,
 rows:[row(0,10,[],["birth"]),row(10,30,["z","a"]),row(30,55,[],[],["source-scope"]),row(55,95),row(95,110,["z"]),row(110,150)],
 windows:[w(30,95),w(110,150)],prohibited:[w(10,30),w(95,110)],unresolved:[w(0,10)]};
test("daylight audit separates missing context, known exclusions, and incomplete matches; combines adjacent windows",()=>{
 const a=createCategoryAudit();recordCategoryDay(a,fixture);const f=finalizeCategoryAudit(a);
 assert.deepEqual(f.total,{rows:5,ms:100*minute});
 assert.deepEqual(f.status.matched,{rows:2,ms:65*minute});
 assert.deepEqual(f.matchedWithPending,{rows:1,ms:25*minute});
 assert.deepEqual(f.matchedWithoutPending,{rows:1,ms:40*minute});
 assert.deepEqual(f.missingWithoutFailure.birth,{rows:1,ms:10*minute});
 assert.deepEqual(f.windows.matched.atLeast["60"],{count:1,ms:65*minute});
 assert.deepEqual(f.funnel.map(x=>[x.rule,x.drop.rows,x.remaining.rows]),[["a",1,4],["z",1,3]]);
 assert.equal(f.publicationApproved,false);
});
test("gap, incorrect statuses or inconsistent merged windows fail instead of manufacturing no result",()=>{
 for(const bad of [{...fixture,windows:[]},{...fixture,rows:fixture.rows.slice(1)},{...fixture,rows:[{...fixture.rows[0],decision:{...fixture.rows[0].decision,status:"matched"}},...fixture.rows.slice(1)]}])
  assert.throws(()=>recordCategoryDay(createCategoryAudit(),bad));
});
test("homa distinguishes both actual source rejections and verifies public adapter parity",()=>{
 const day={...fixture,weekday:2,parts:{Sun:[{start:0,end:150*minute,index:0}],Moon:[{start:0,end:150*minute,index:0}]},rows:[{start:0,end:150*minute,tithi:2}]};
 const source=()=>({status:"calculated",rows:[{...w(0,150),agnivasaGood:false,status:"pratikula",eligible:false}]});
 const pub=()=>({status:"calculated",windows:[],prohibited:[w(0,150)]});
 const a=createCategoryAudit();recordCategoryDay(a,homaCategoryDay(day,source,pub));
 assert.deepEqual(a.failures.agnivasa,{rows:1,ms:100*minute});
 assert.deepEqual(a.failures.grahamukha,{rows:1,ms:100*minute});
 assert.throws(()=>homaCategoryDay(day,source,()=>({status:"calculated",windows:[w(0,150)],prohibited:[]})));
});

test("separate night research counts do not inflate daylight occurrence; sole failure with missing input is kept distinct",()=>{
 const a=createCategoryAudit();recordCategoryDay(a,fixture,{period:"night"});const f=finalizeCategoryAudit(a);
 assert.deepEqual(f.total,{rows:2,ms:50*minute});
 assert.equal(f.windows.matched.ms,40*minute);
 assert.deepEqual(f.soleFailureWithoutMissing.z,{rows:1,ms:10*minute});
 const b=createCategoryAudit();
 const d={...fixture,rows:[row(0,10,["x"],["personal"]),...fixture.rows.slice(1)],prohibited:[w(0,30),w(95,110)],unresolved:[]};
 recordCategoryDay(b,d);
 assert.equal(b.soleFailure.x.rows,1);assert.equal(b.soleFailureWithoutMissing.x,undefined);
});

test("review samples record exact continuous interval, distinct dates and pending decisions; day counts track any versus all",()=>{
 const a=createCategoryAudit();
 recordCategoryDay(a,fixture,{date:"2027-01-01"});
 recordCategoryDay(a,fixture,{date:"2027-01-01"});
 assert.equal(a.reviewSamples.length,1);
 const r=a.reviewSamples[0];
 assert.deepEqual([r.start,r.end,r.at],[30*minute,95*minute,62.5*minute]);
 assert.deepEqual(r.pending,["source-scope"]);assert.equal(r.publicationApproved,false);
 assert.deepEqual(a.ruleDayCounts.z,{any:2,all:0});
 const b=createCategoryAudit();
 const d={...fixture,rows:[row(0,150,["always"])],windows:[],prohibited:[w(0,150)],unresolved:[]};
 recordCategoryDay(b,d,{date:"2027-01-02"});
 assert.deepEqual(b.ruleDayCounts.always,{any:1,all:1});assert.equal(b.reviewSamples.length,0);
});
