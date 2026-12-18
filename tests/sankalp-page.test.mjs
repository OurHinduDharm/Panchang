import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {generateSankalpPages} from "../scripts/generate-sankalp-pages.mjs";
test("Sankalp views use identical shared daily controls and module",()=>{
 const {preview,blogger}=generateSankalpPages(readFileSync("index.html","utf8"));
 assert.equal(preview,readFileSync("sankalp.html","utf8"));
 assert.equal(blogger,readFileSync("docs/sankalp-blogger-snippet.html","utf8"));
 for(const html of [preview,blogger]){
  assert.match(html,/data-ohd-view="sankalp"/);
  assert.match(html,/id="dateInput"/);
  assert.match(html,/id="selectedCity"/);
  assert.match(html,/id="result"/);
  assert.doesNotMatch(html,/src="[^"]*extra-panchang\.js"/);
 }
 assert.match(blogger,/cdn\.jsdelivr\.net\/gh\/OurHinduDharm\/Panchang@main\/app\.js/);
});

