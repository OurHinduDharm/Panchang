import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const guide=readFileSync(new URL("../panchang-shastriya-details.mjs",import.meta.url),"utf8");
const start=source.indexOf(' let bhadraPartsHtml = "";');
const end=source.indexOf('\n  let abhijitDisplay = "";',start);
assert.ok(start>=0&&end>start,"Bhadra card renderer must remain identifiable");
const block=source.slice(start,end);

test("daily Bhadra card shows only the interval or that Bhadra is absent",()=>{
  assert.match(block,/भद्रा/);
  assert.match(block,/formatTimeRange\(bhadra.start,bhadra.end\)/);
  assert.match(block,/नहीं है/);
  assert.doesNotMatch(block,/सम्बद्ध तिथि|चन्द्र-निवास|परिहार|दोष|३० नाड़ी|रत्नमाला/);
});

test("detailed Bhadra knowledge remains in the dedicated Muhurta Gyan guide",()=>{
  const bhadra=guide.slice(guide.indexOf('if(kind === "bhadra")'),guide.indexOf('if(kind === "tithi")'));
  assert.match(source,/renderShastriyaDisclosure\("bhadra","भद्रा","भद्रा"\)/);
  assert.match(bhadra,/नारदपुराण के छह अंग/);
  assert.match(bhadra,/काश्यप अंग-काल गणना/);
  assert.match(bhadra,/रत्नमाला — मुख एवं पुच्छ/);
});
