import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../extra-panchang.js", import.meta.url), "utf8");

test("Agnivasa and Shivavasa each expose a dedicated Panchang Gyan button", () => {
  assert.match(source, /data-nivasa-knowledge="agni"/);
  assert.match(source, /data-nivasa-knowledge="shiva"/);
  assert.match(source, /aria-label="अग्निवास का पंचांग ज्ञान पढ़ें"/);
  assert.match(source, /aria-label="शिववास का पंचांग ज्ञान पढ़ें"/);
  assert.match(source, /openNivasaKnowledge\(trigger\.getAttribute\("data-nivasa-knowledge"\),trigger\)/);
});

test("Agnivasa exceptions cite Muhurta Chintamani 2.36 and distinguish nitya/naimittika rites", () => {
  const start = source.indexOf('if(kind === "agni")');
  const end = source.indexOf('return {', source.indexOf('  }\n  return {', start) + 1);
  const agni = source.slice(start, end > start ? end : start + 1800);
  assert.match(agni, /उपनयन-विवाह आदि संस्कारों तथा नित्य-नैमित्तिक कर्मों में अग्निवास-विचार नहीं किया जाता/);
  assert.match(agni, /मुहूर्त्तचिन्तामणि, नक्षत्रप्रकरण २\.३६/);
  assert.match(agni, /उपनयनविवाहादौ त्वग्निवासविचारो न/);
});

test("Shivavasa retains traditional guidance without an unverified verse or source", () => {
  const start = source.indexOf('title:"शिववास का विचार"');
  const end = source.indexOf('\n  };', start);
  const shiva = source.slice(start, end);
  assert.match(shiva, /नित्य आराधना और निष्काम शिवपूजा/);
  assert.match(shiva, /नैमित्तिक कर्म/);
  assert.match(shiva, /शिव-व्रत के अंगरूप विहित पूजा, रुद्राभिषेक एवं अन्य अनुष्ठान भी इससे वर्जित नहीं होते/);
  assert.match(shiva, /सोमवार/);
  assert.match(shiva, /परंपरागत व्यवहार/);
  assert.match(shiva, /प्रदोष/);
  assert.match(shiva, /महाशिवरात्रि एवं मासिक शिवरात्रि/);
  assert.doesNotMatch(shiva, /exceptionVerse\s*:|source\s*:|प्रचलित परिहार-वचन|निश्चित मूल ग्रंथ/);
  assert.ok(source.includes('...(info.source ? [["ग्रंथ-संदर्भ",info.source]] : [])'));
  assert.doesNotMatch(shiva, /निर्णयसिन्धु [०-९]+\.[०-९]+|शिवपुराण [०-९]+\.[०-९]+|मेरुतन्त्र [०-९]+\.[०-९]+/);
});


test("Nivasa knowledge matches mobile Gyan sizing and concise exceptions", () => {
  const start = source.indexOf("function openNivasaKnowledge(");
  const end = source.indexOf("function createNivasCard(", start);
  const dialog = source.slice(start,end);
  assert.match(dialog,/max-height:82dvh/);
  assert.match(dialog,/min-width:44px;min-height:44px/);
  assert.match(dialog,/font-size:16px;overflow-wrap:anywhere/);
  assert.doesNotMatch(source.slice(source.indexOf("function getNivasaKnowledge("),start),/अतः दैनिक नित्य होम|प्रतिकूल शिववास के कारण निषिद्ध नहीं होती/);
});
