import test from "node:test";
import assert from "node:assert/strict";
import {MUHURTA_CATEGORIES,PUBLIC_MUHURTA_ACTIVITIES,publicMuhurtaCategories,activitiesForCategory,isPublicMuhurtaActivity} from "../shubh-muhurta-categories.mjs";
test("visible categories are ordered by priority and contain only implemented activities",()=>{
 assert.deepEqual(publicMuhurtaCategories().map(c=>c.id),["devotional","commerce"]);
 assert.equal(new Set(MUHURTA_CATEGORIES.map(c=>c.id)).size,MUHURTA_CATEGORIES.length);
 assert.equal(new Set(PUBLIC_MUHURTA_ACTIVITIES.map(a=>a.id)).size,PUBLIC_MUHURTA_ACTIVITIES.length);
 for(const a of PUBLIC_MUHURTA_ACTIVITIES){
  assert.ok(MUHURTA_CATEGORIES.some(c=>c.id===a.category));
  assert.equal(isPublicMuhurtaActivity(a.id),true);
  assert.ok(activitiesForCategory(a.category).includes(a));
 }
 assert.equal(isPublicMuhurtaActivity("vivaha"),false);
 assert.deepEqual(activitiesForCategory("sanskar"),[]);
 assert.deepEqual(activitiesForCategory("__proto__"),[]);
});

test("education category is registered but remains hidden until an approved activity exists",()=>{
 assert.ok(MUHURTA_CATEGORIES.some(c=>c.id==="education-art"&&c.label==="शिक्षा एवं कला"));
 assert.equal(activitiesForCategory("education-art").length,0);
 assert.ok(!publicMuhurtaCategories().some(c=>c.id==="education-art"));
});
