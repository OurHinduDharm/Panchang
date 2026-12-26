import test from "node:test";
import assert from "node:assert/strict";
import {publicMuhurtaBasis,isPublicMuhurtaActivity} from "../shubh-muhurta-categories.mjs";

test("each public activity exposes its own source basis",()=>{
 for(const id of ["homa","buy"]){
  const basis=publicMuhurtaBasis(id);
  assert.ok(isPublicMuhurtaActivity(id));
  assert.ok(basis?.source);
  assert.ok(basis?.summary);
 }
 assert.match(publicMuhurtaBasis("homa").source,/2\.35–36/);
 assert.match(publicMuhurtaBasis("buy").source,/2\.16/);
});

test("unapproved activities cannot borrow a public source basis",()=>{
 for(const id of ["vivaha","grihapravesha","vidyarambha","unknown"])assert.equal(publicMuhurtaBasis(id),null);
});
