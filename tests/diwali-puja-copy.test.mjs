import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("All existing Diwali cards link the festival article and Mahalakshmi-Kamala upasana", async () => {
  const records = [
    ["2026-11","2026-11-08"],
    ["2027-10","2027-10-29"],
    ["2028-10","2028-10-17"],
    ["2029-11","2029-11-05"]
  ];
  for (const [monthFile, date] of records) {
    const month = JSON.parse(await readFile(new URL("../data/festivals/" + monthFile + ".json", import.meta.url), "utf8"));
    const diwali = month.events.find(event => event.date === date && /दीपावली/.test(event.title));
    assert.ok(diwali, "Diwali card should exist for " + date);
    assert.equal(diwali.articleUrl, "https://ourhindudharm.blogspot.com/2013/11/About-Deepawali.html");
    assert.equal(diwali.secondaryArticleUrl, "https://ourhindudharm.blogspot.com/2022/10/About-Mahalakshmi-Kamla-mahavidya-stotratmak-upasana.html");
    assert.equal(diwali.articleLabel, "दीपावली का महत्व");
    assert.equal(diwali.secondaryArticleLabel, "महालक्ष्मी-कमला की स्तोत्रात्मक उपासना");
    assert.match(diwali.description, /दीपावली का महत्व/);
    assert.match(diwali.description, /महालक्ष्मी-कमला की स्तोत्रात्मक उपासना/);
  }
  const current = JSON.parse(await readFile(new URL("../data/festivals/2026-11.json", import.meta.url), "utf8"));
  const diwali = current.events.find(event => event.date === "2026-11-08" && /दीपावली/.test(event.title));
  assert.match(diwali.description, /प्रदोष में वृषभ लग्न \(स्थिर लग्न\) और अमावस्या/);
  assert.doesNotMatch(diwali.description, /राहुकाल/);
  const muhurtaRule = await readFile(new URL("../festival-muhurta.js", import.meta.url), "utf8");
  assert.match(muhurtaRule, /label: "दीपावली में लक्ष्मी-गणेश पूजन के मुहूर्त"/);
  assert.doesNotMatch(muhurtaRule, /दीपावली का शुभ समय/);
  assert.match(muhurtaRule, /चर चौघड़िया — दीपावली पूजन का वैकल्पिक समय/);
  assert.match(muhurtaRule, /सर्वोत्तम लक्ष्मी पूजन — वृषभ लग्न \(स्थिर लग्न\)/);
  assert.match(muhurtaRule, /सिंह लग्न \(स्थिर लग्न\) — विशेष पूजन का वैकल्पिक समय/);
  assert.match(muhurtaRule, /Labh: "लाभ चौघड़िया"/);
  assert.match(muhurtaRule, /choghadiyaNames\[kind\] \+ " — वैकल्पिक शुभ समय"/);
  assert.doesNotMatch(muhurtaRule, /द्वितीयक समय-विकल्प/);
  assert.doesNotMatch(muhurtaRule, /चर चौघड़िया यात्रा और गतिशील कार्यों के लिए है/);
  assert.match(muhurtaRule, /windows\.sort\(\(a, b\) => a\.start\.getTime\(\) - b\.start\.getTime\(\)\)/);
  const monthlyStyle = await readFile(new URL("../monthly-vrat-parv-widget.css", import.meta.url), "utf8");
  const monthlyPage = await readFile(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");
  assert.match(monthlyStyle, /\.muhurta-box\{/);
  assert.match(monthlyStyle, /\.muhurta-window-time\{/);
  assert.match(monthlyStyle, /\.muhurta-window\.primary\{/);
  assert.match(monthlyPage, /className="muhurta-window"/);
});
