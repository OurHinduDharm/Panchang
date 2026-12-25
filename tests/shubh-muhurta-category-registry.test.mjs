import test from "node:test";
import assert from "node:assert/strict";
import {PUBLIC_MUHURTA_ACTIVITIES,isPublicMuhurtaActivity} from "../shubh-muhurta-categories.mjs";
import {MUHURTA_ROADMAP_CATEGORIES,MUHURTA_ACTIVITY_ROADMAP,muhurtaRoadmapByCategory} from "../research/shubh-muhurta-category-registry.mjs";

test("roadmap registry has unique categories and activity identities",()=>{
  assert.equal(new Set(MUHURTA_ROADMAP_CATEGORIES.map(x=>x.id)).size,MUHURTA_ROADMAP_CATEGORIES.length);
  assert.equal(new Set(MUHURTA_ACTIVITY_ROADMAP.map(x=>x.id)).size,MUHURTA_ACTIVITY_ROADMAP.length);
  const ids=new Set(MUHURTA_ROADMAP_CATEGORIES.map(x=>x.id));
  for(const item of MUHURTA_ACTIVITY_ROADMAP)assert.ok(ids.has(item.category),item.id);
});

test("only the two already-approved activities are marked public",()=>{
  const publicIds=MUHURTA_ACTIVITY_ROADMAP.filter(x=>x.status==="public").map(x=>x.id).sort();
  assert.deepEqual(publicIds,PUBLIC_MUHURTA_ACTIVITIES.map(x=>x.id).sort());
  for(const item of MUHURTA_ACTIVITY_ROADMAP){
    assert.equal(item.publicationApproved,item.status==="public",item.id);
    if(item.status!=="public")assert.equal(isPublicMuhurtaActivity(item.id),false,item.id);
  }
});

test("agriculture is explicitly assigned to a separate calendar",()=>{
  const crop=MUHURTA_ROADMAP_CATEGORIES.find(x=>x.id==="agriculture");
  assert.equal(crop.pageScope,"separate-calendar");
  assert.ok(muhurtaRoadmapByCategory("agriculture").length>=5);
});

test("each roadmap category has an activity and all research entries remain unpublished",()=>{
  for(const group of MUHURTA_ROADMAP_CATEGORIES)assert.ok(muhurtaRoadmapByCategory(group.id).length>0,group.id);
  assert.ok(MUHURTA_ACTIVITY_ROADMAP.length>=50);
  assert.ok(MUHURTA_ACTIVITY_ROADMAP.filter(x=>x.status!=="public").every(x=>x.publicationApproved===false));
});
