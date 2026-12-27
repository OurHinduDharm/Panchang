import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {krishiCategories} from "../krishi-panchang-categories.mjs";
const html=readFileSync(new URL("../krishi-panchang.html",import.meta.url),"utf8");
const selector=html.match(/<select id="activity">([\s\S]*?)<\/select>/)?.[1]??"";

test("public selector exposes agricultural activities, not individual source rules",()=>{
 for(const id of ["seedSowing","ploughing","transplanting","treePlanting","harvest","mushtiGathering","threshing","storage"])assert.match(selector,new RegExp('value="'+id+'"'));
 for(const id of ["agni-hindi-seed","agni-hindi-plough","mcHarvest","kpHarvest","kpMushti","kpStorage"])assert.doesNotMatch(selector,new RegExp('value="'+id+'"'));
});

test("harvest shows two independent verified source profiles",()=>{
 const ids=krishiCategories.harvest.sources.filter(x=>x.status==="available").map(x=>x.id);
 assert.deepEqual(ids,["mcHarvest","kpHarvest"]);
 assert.notEqual(krishiCategories.harvest.sources[0].reference,krishiCategories.harvest.sources[1].reference);
});

test("seed sowing lists separate text traditions and marks incomplete rules as research",()=>{
 const rows=krishiCategories.seedSowing.sources;
 assert.ok(rows.some(x=>x.id==="agni-hindi-seed"&&x.status==="available"));
 for(const id of ["agniSeed","mcSeed","kpSeed"])assert.ok(rows.some(x=>x.id===id&&x.status==="research"));
});

test("mushti gathering is visible as a category but never presented as a calculated muhurta",()=>{
 assert.match(selector,/value="mushtiGathering"/);
 assert.ok(krishiCategories.mushtiGathering.sources.every(x=>x.status==="research"));
});

test("page keeps separate expandable folk and Sanskrit Parashara source notes",()=>{
 assert.match(html,/id="krishi-lokmat"/);
 assert.match(html,/id="krishi-parashara"/);
 assert.match(html,/कृषि-पाराशरः — संस्कृत शास्त्रीय कृषि-विधान/);
 assert.match(html,/कृषिखण्ड 121–129/);
});

test("only the explicit Shukla Shashthi plus Anuradha folk marker is selectable",()=>{
 assert.match(selector,/value="folkBhado"/);
 assert.doesNotMatch(selector,/value="folkArdra"/);
});
