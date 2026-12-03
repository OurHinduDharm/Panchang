import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const data=JSON.parse(await readFile(new URL("../data/janma-nakshatra-knowledge.json",import.meta.url),"utf8"));
test("27 indexed profiles and 108 consecutive pada intervals",()=>{assert.equal(data.records.length,27);for(const [i,r] of data.records.entries()){assert.equal(r.index,i);assert.equal(r.startArcmin,i*800);assert.equal(r.endArcmin,(i+1)*800);assert.equal(r.padas.length,4);for(const [j,p] of r.padas.entries()){assert.equal(p.pada,j+1);assert.equal(p.startArcmin,i*800+j*200);assert.equal(p.endArcmin,p.startArcmin+200);assert.ok(p.letter&&p.rashi&&p.navamsha);}assert.ok(r.birth.sanskrit&&r.birth.meaning&&data.sources[r.birth.source]);}});
test("traditional matching classifications retain nine members per gana and nadi",()=>{for(const key of ["gana","nadi"]){const groups={};for(const r of data.records)(groups[r.traditional[key]]??=[]).push(r);assert.equal(Object.keys(groups).length,3);for(const v of Object.values(groups))assert.equal(v.length,9);}assert.equal(data.records[0].traditional.yoni,"अश्व");assert.equal(data.records[20].traditional.yoni,"नकुल");});
