import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const guide=readFileSync(new URL("../panchang-shastriya-details.mjs",import.meta.url),"utf8");
const start=source.indexOf(' let bhadraPartsHtml = "";');
const end=source.indexOf('\n  let abhijitDisplay = "";',start);
assert.ok(start>=0&&end>start,"Bhadra card renderer must remain identifiable");
const block=source.slice(start,end);

test("daily Bhadra card retains the essential timing and traditional context",()=>{
  assert.match(block,/भद्रा काल/);
  assert.match(block,/formatTimeRange\(start,end\)/);
  assert.match(block,/सम्बद्ध तिथि/);
  assert.match(block,/bhadra\.bhadraHalf/);
  assert.match(block,/bhadra\.residences/);
  assert.match(block,/bhadra\.shastriyaPhal/);
  assert.match(block,/भद्रा-दोष काल/);
  assert.match(block,/दिन\/रात्रि परिहार/);
  assert.match(block,/मुख \/ पुच्छ/);
  assert.match(block,/नहीं है/);
  assert.doesNotMatch(block,/उपलब्ध नहीं|अभी शोध|अपूर्ण|सार्वभौम निषेध/);
});

test("detailed Bhadra knowledge remains in the dedicated Muhurta Gyan guide",()=>{
  const bhadra=guide.slice(guide.indexOf('if(kind === "bhadra")'),guide.indexOf('if(kind === "tithi")'));
  assert.match(source,/renderShastriyaDisclosure\("bhadra","भद्रा","भद्रा"\)/);
  assert.match(bhadra,/नारदपुराण के छह अंग/);
  assert.match(bhadra,/काश्यप अंग-काल गणना/);
  assert.match(bhadra,/रत्नमाला — मुख एवं पुच्छ/);
  assert.match(bhadra,/externalLinks:false/);
  assert.match(bhadra,/मुहूर्तचिन्तामणि, शुभाशुभ प्रकरण १\.४३–४५/);
  assert.match(bhadra,/नारदपुराण, पूर्वभाग ५६\.२२१–२२३/);
  assert.doesNotMatch(bhadra,/url:|extraSource:/);
});

test("Bhadra headings show a real time state, and all six timings use the Kashyapa limb calculation",()=>{
 const heading=source.slice(source.indexOf("const bhadraStatusTime"),source.indexOf("* कालशूल UI data"));
 for(const label of ["नहीं है","आगामी","चल रही है","समाप्त हो चुकी है"])assert.ok(heading.includes(label));
 assert.doesNotMatch(heading,/उपलब्ध/);
 assert.match(block,/bhadra\.parts\|\|\[\]/);
 assert.match(block,/data-ohd-bhadra-part/);
 assert.match(block,/सभी छह अंग दिखाएँ/);
 assert.match(block,/अंग छुपाएँ/);
 assert.match(block,/<details class="bhadra-limb-disclosure"/);
 assert.match(block,/const limbTimes=\(bhadra\.parts\|\|\[\]\)\s*\.map/);
 assert.match(block,/काश्यप अंग-विभाग/);
 assert.match(block,/रत्नमाला — मुख \/ पुच्छ/);
 assert.match(block,/a!==b\|\|spansCivilDays/);
 assert.doesNotMatch(guide,/इसे हर कर्म की स्वतः अनुमति न समझें|किसी व्यक्ति के जीवन में निश्चित घटना|आंशिक overlap/);
});
