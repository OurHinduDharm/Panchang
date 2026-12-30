import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html=readFileSync(new URL("../shubh-muhurat.html",import.meta.url),"utf8");
const controller=readFileSync(new URL("../shubh-punya-gyan.mjs",import.meta.url),"utf8");

test("Shubh Muhurat exposes only a compact on-demand Muhurta Gyan button",()=>{
  assert.match(html,/<h1 id="muhurta-title">शुभ मुहूर्त<\/h1>/);
  assert.match(html,/<details id="muhurta-knowledge" hidden>/);
  assert.match(html,/<details id="panchaka-knowledge" hidden>/);
  assert.match(html,/क्रियाकलापप्रतिपत्तिहेतुं संक्षिप्तसारार्थविलासगर्भम्/);
  assert.match(html,/मुहूर्तचिन्तामणि, शुभाशुभ-प्रकरण १\.२/);
  assert.match(html,/एके मृत्युर्द्वयोर्वह्निश्चतुर्थे राजपञ्चकम्/);
  assert.match(html,/मुहूर्तचिन्तामणि, विवाह-प्रकरण ६\.७२/);
  assert.match(html,/यह पद्य शेषों के नाम बताता है/);
  assert.match(controller,/connect\(muhurta,document\.getElementById\("muhurta-title"\),"मुहूर्त","मुहूर्त"\)/);
  assert.match(controller,/OurHinduDharm · /);
  assert.match(controller,/punya-gyan-button-brand/);
  assert.match(controller,/panchakaKnowledge,heading,"पंचक-रहित मुहूर्त","मुहूर्त"/);
  assert.match(controller,/button\.setAttribute\("aria-haspopup","dialog"\)/);
  assert.match(controller,/dialog\.showModal\(\)/);
  assert.match(controller,/close\.focus\(\{preventScroll:true\}\)/);
});

test("Muhurta Gyan explains only essential distinctions without changing calculations",()=>{
  for(const phrase of [
    "हर कार्य के लिए एक ही समय शुभ नहीं होता",
    "तिथि, वार, नक्षत्र, योग और करण",
    "कार्य के अनुसार नियम बदलते हैं",
    "सूर्योदय, दिनमान और लग्न स्थान के अनुसार बदलते हैं",
    "व्यक्तिगत जन्मकुंडली",
    "हर कार्य का पूर्ण शुभ मुहूर्त सिद्ध नहीं होता"
  ]) assert.ok(html.includes(phrase),phrase);
  assert.doesNotMatch(controller,/publicMuhurtaDay|searchPublicMuhurta|evaluateRow/);
});
