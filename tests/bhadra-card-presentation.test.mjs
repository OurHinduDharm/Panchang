import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const guide=readFileSync(new URL("../panchang-shastriya-details.mjs",import.meta.url),"utf8");
const start=source.indexOf(' let bhadraPartsHtml = "";');
const end=source.indexOf('\n  let abhijitDisplay = "";',start);
assert.ok(start>=0&&end>start,"Bhadra card renderer must remain identifiable");
const block=source.slice(start,end);

test("daily Bhadra card keeps only concise summary fields by default",()=>{
  assert.match(block,/भद्रा का समय/);
  assert.match(block,/सम्बद्ध तिथि/);
  assert.match(block,/चन्द्र-निवास/);
  assert.match(block,/सामान्य शुभ एवं मांगलिक आरम्भ के लिए त्याज्य/);
  assert.doesNotMatch(block,/<details/);
  assert.doesNotMatch(block,/bhadraSuggestion/);
  assert.doesNotMatch(block,/३० नाड़ी विभाग|रत्नमाला — मुख एवं पुच्छ/);
});

test("expanded Bhadra knowledge remains in the dedicated Muhurta Gyan guide",()=>{
  const bhadra=guide.slice(guide.indexOf('if(kind === "bhadra")'),guide.indexOf('if(kind === "tithi")'));
  assert.match(source,/renderShastriyaDisclosure\("bhadra","भद्रा","भद्रा"\)/);
  assert.match(bhadra,/नारदपुराण के छह अंग/);
  assert.match(bhadra,/काश्यप अंग-काल गणना/);
  assert.match(bhadra,/रत्नमाला — मुख एवं पुच्छ/);
  assert.match(bhadra,/अनुमानित घड़ी-समय नहीं निकाले जाते/);
});
