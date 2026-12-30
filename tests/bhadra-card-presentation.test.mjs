import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const start=source.indexOf(' let bhadraPartsHtml = "";');
const end=source.indexOf('\n  let abhijitDisplay = "";',start);
assert.ok(start>=0&&end>start,"Bhadra card renderer must remain identifiable");
const block=source.slice(start,end);

test("daily Bhadra card keeps only concise summary fields by default",()=>{
  assert.match(block,/भद्रा का समय/);
  assert.match(block,/सम्बद्ध तिथि/);
  assert.match(block,/चन्द्र-निवास/);
  assert.match(block,/सामान्य शुभ एवं मांगलिक आरम्भ के लिए त्याज्य/);
  assert.doesNotMatch(block,/<details open/);
});

test("Bhadra limbs and Ratnamala face-tail details stay collapsed",()=>{
  assert.match(block,/<details style="margin-top:10px;">/);
  assert.match(block,/भद्रा के छह अंग — ३० नाड़ी विभाग/);
  assert.match(block,/रत्नमाला — मुख एवं पुच्छ/);
  assert.match(block,/अनुमानित घड़ी-समय नहीं निकाले गए/);
});
