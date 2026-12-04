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

test("Shivavasa exceptions are clearly scoped without inventing a primary text locator", () => {
  const start = source.indexOf('title:"शिववास का विचार"');
  const end = source.indexOf('\n  };', start);
  const shiva = source.slice(start, end);
  assert.match(shiva, /नित्य आराधना और निष्काम शिवपूजा/);
  assert.match(shiva, /शिवजी के निमित्त किए जाने वाले व्रतों में, व्रत-विधान के अंग के रूप में निर्धारित पूजा, रुद्राभिषेक एवं अन्य अनुष्ठानों के लिए भी प्रतिकूल शिववास के कारण निषेध नहीं माना जाता/);
  assert.match(shiva, /सोमवार की सामान्य पूजा, महाशिवरात्रि\/मासिक शिवरात्रि, प्रदोष-व्रत और नित्य शिव-अर्चना/);
  assert.match(shiva, /प्रदोष/);
  assert.match(shiva, /शिवरात्रि आदि पर्वों/);
  assert.match(shiva, /नित्याराधनकाले च शिववासं न चिन्तयेत्/);
  assert.match(shiva, /श्रावणेऽधिकमासे च आर्द्रायाश्च गते रवौ/);
  assert.match(shiva, /निश्चित मूल ग्रंथ, अध्याय और श्लोक-संख्या अभी किसी उपलब्ध प्राथमिक संस्करण से पुष्ट नहीं हुई है/);
  assert.doesNotMatch(shiva, /निर्णयसिन्धु [०-९]+\.[०-९]+|शिवपुराण [०-९]+\.[०-९]+|मेरुतन्त्र [०-९]+\.[०-९]+/);
});
