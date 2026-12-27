import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../krishi-panchang.html",import.meta.url),"utf8");
const selector=html.match(/<select id="activity">([\s\S]*?)<\/select>/)?.[1]??"";

test("public selector exposes the verified Parashara 132 source-specific harvest rule",()=>{
 assert.match(selector,/value="kpHarvest"/);
 assert.match(selector,/कृषि-पाराशर 132/);
});

test("public selector withholds incomplete Parashara profiles and ambiguous Sathi basis",()=>{
 for(const id of ["kpMushti","kpStorage","folkArdra"])assert.doesNotMatch(selector,new RegExp('value="'+id+'"'));
});

test("page keeps separate expandable folk and Sanskrit Parashara sections",()=>{
 assert.match(html,/id="krishi-lokmat"/);
 assert.match(html,/id="krishi-parashara"/);
 assert.match(html,/कृषि-पाराशरः — संस्कृत शास्त्रीय कृषि-विधान/);
 assert.match(html,/कृषिखण्ड 121–129/);
});
test("only the explicit Shukla Shashthi plus Anuradha folk marker is selectable",()=>{
 assert.match(selector,/value="folkBhado"/);
 assert.doesNotMatch(selector,/value="folkArdra"/);
});
