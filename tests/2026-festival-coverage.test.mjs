import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reviewAnnualPurnima } from "../scripts/annual-purnima-evidence.mjs";

const month = async (name) => JSON.parse(await readFile(new URL("../data/festivals/2026-" + name + ".json", import.meta.url), "utf8"));
const find = (data, date, pattern) => data.events.find(event => event.date === date && pattern.test(event.title || ""));
const urls = (event) => [
  event.articleUrl,
  event.secondaryArticleUrl,
  ...[...String(event.description || "").matchAll(/href=["']([^"']+)["']/g)].map(match => match[1])
].filter(Boolean);

test("2026 February includes Kumbha Sankranti", async () => {
  const data = await month("02");
  assert.ok(find(data, "2026-02-13", /कुम्भ संक्रांति/));
});

test("2026 March includes Gauri Puja and Yamuna Chhath", async () => {
  const data = await month("03");
  assert.ok(find(data, "2026-03-21", /गौरी पूजा/));
  assert.ok(find(data, "2026-03-24", /यमुना छठ/));
});

test("2026 April restores Akshaya Tritiya and both original article links", async () => {
  const data = await month("04");
  const akshaya = find(data, "2026-04-19", /^अक्षय तृतीया$/);
  const parashurama = find(data, "2026-04-19", /^परशुराम जयंती$/);
  assert.ok(akshaya && parashurama);
  assert.match(akshaya.articleUrl || "", /About-Akshaya-Triteeya/);
  assert.match(parashurama.articleUrl || "", /About-Lord-Parshuram/);
});

test("2026 April separates Shankaracharya-Surdas and Ramanuja Jayantis", async () => {
  const data = await month("04");
  assert.ok(find(data, "2026-04-21", /^आदि शंकराचार्य जयंती$/));
  assert.ok(find(data, "2026-04-21", /^सूरदास जयंती$/));
  assert.ok(find(data, "2026-04-22", /रामानुजाचार्य/));
});

test("2026 August includes Raksha Bandhan and the Hayagriva article", async () => {
  const data = await month("08");
  const rakhi = find(data, "2026-08-28", /रक्षाबंधन/);
  assert.ok(rakhi);
  assert.ok(find(data, "2026-08-27", /हयग्रीव/).articleUrl);
});

test("2026 October includes Saraswati Avahan and Saraswati Puja", async () => {
  const data = await month("10");
  assert.ok(find(data, "2026-10-16", /सरस्वती.*आवाहन/));
  assert.ok(find(data, "2026-10-17", /सरस्वती पूजा/));
  assert.ok(find(data, "2026-10-19", /सरस्वती विसर्जन/));
});

test("2026 September includes Agastya Arghya and preserves Varaha article", async () => {
  const data = await month("09");
  assert.ok(find(data, "2026-09-04", /अगस्त्य अर्घ्य/));
  assert.match(find(data, "2026-09-13", /वराह अवतार/).articleUrl || "", /About-Lord-Varah/);
});

test("2026 November preserves the Rama Ekadashi article", async () => {
  const data = await month("11");
  assert.match(find(data, "2026-11-05", /रमा एकादशी/).articleUrl || "", /About-Rama-Ekadashi/);
});

test("2026 April confirms Hanuman and Bagalamukhi dates and separates Chaturdashi observances", async () => {
  const data = await month("04");
  const hanuman = find(data, "2026-04-02", /हनुमान जयंती/);
  assert.equal(hanuman.hinduTithi, "चैत्र शुक्ल पूर्णिमा");
  const bagalamukhi = find(data, "2026-04-24", /बगलामुखी/);
  assert.equal(bagalamukhi.hinduTithi, "वैशाख शुक्ल अष्टमी");
  assert.equal(bagalamukhi.reviewStatus, "approved");
  const narasimha = find(data, "2026-04-30", /नृसिंह जयंती \/ नृसिंह चतुर्दशी व्रत/);
  assert.match(narasimha.articleUrl, /About-lord-Nrisimha/);
  assert.ok(find(data, "2026-04-30", /छिन्नमस्ता/).articleUrl);
  assert.ok(find(data, "2026-04-30", /शरभ अवतार/));
  assert.ok(find(data, "2026-04-30", /ब्लॉग स्थापना दिवस/));
  assert.equal(data.events.filter(e => e.date === "2026-04-30" && /नृसिंह/.test(e.title)).length, 1);
});
test("2026 May separates Vat Savitri and Shani Jayanti cards", async () => {
  const data = await month("05");
  const vat = find(data, "2026-05-16", /वट सावित्री व्रत$/);
  const shani = find(data, "2026-05-16", /शनि जयन्ती/);
  assert.ok(vat && /सावित्री-सत्यवान/.test(vat.description));
  assert.match(shani.articleUrl || "", /About-Shanidev-On-ShanidevJayanti/);
  assert.match(shani.secondaryArticleUrl || "", /About-Shani-dev-shatarchan/);
  assert.equal(data.events.filter(e => e.date === "2026-05-16" && e.title.includes("वट सावित्री व्रत / शनि जयंती")).length, 0);
});
test("2026 Gayatri Jayanti preserves the listed traditional observances", async () => {
  const june = find(await month("06"), "2026-06-25", /वेदमाता गायत्री/);
  const august = find(await month("08"), "2026-08-28", /गायत्री जयन्ती/);
  const bhadrapada = find(await month("09"), "2026-09-22", /गायत्री जयंती/);
  assert.equal(june.hinduTithi, "ज्येष्ठ शुक्ल एकादशी");
  assert.equal(august.hinduTithi, "श्रावण शुक्ल पूर्णिमा");
  assert.equal(bhadrapada.hinduTithi, "भाद्रपद शुक्ल एकादशी");
  assert.ok(june.articleUrl && august.articleUrl && bhadrapada.articleUrl);
});
test("2026 Vindhyavasini Jayanti is retained on Bhadrapada Krishna Ashtami", async () => {
  const august = await month("08");
  const september = await month("09");
  assert.equal(find(september, "2026-09-04", /विन्ध्यवासिनी/).hinduTithi, "भाद्रपद कृष्ण अष्टमी");
  assert.equal(august.events.filter(e => /विन्ध्यवासिनी/.test(e.title)).length, 0);
});

test("2026 March Drik Pithoragarh calendar anchors retain exact date and tithi", async () => {
  const data = await month("03");
  const lakshmi = find(data, "2026-03-03", /श्री महालक्ष्मी जयंती/);
  assert.equal(lakshmi.hinduTithi, "फाल्गुन शुक्ल पूर्णिमा");
  assert.equal(lakshmi.reviewStatus, "approved");
  const sankranti = find(data, "2026-03-15", /मीन संक्रांति/);
  assert.equal(sankranti.reviewStatus, "approved");
  const ugadi = find(data, "2026-03-19", /^उगादी$/);
  const gudi = find(data, "2026-03-19", /^गुड़ी पड़वा$/);
  assert.equal(ugadi.hinduTithi, "चैत्र शुक्ल प्रतिपदा");
  assert.equal(gudi.hinduTithi, "चैत्र शुक्ल प्रतिपदा");
  assert.equal(ugadi.reviewStatus, "approved");
  assert.equal(gudi.reviewStatus, "approved");
  const samvatsara = find(data, "2026-03-19", /हिंदू नवसंवत्सर/);
  assert.equal(samvatsara.hinduTithi, "चैत्र शुक्ल प्रतिपदा");
  assert.equal(samvatsara.reviewStatus, "approved");
});


test("Jayanti and Vrat-Parv index article links are attached to their 2026 cards", async () => {
  const march = await month("03");
  assert.match(find(march, "2026-03-26", /श्रीरामनवमी/).description, /About-Birthday-Of-Lord-Ram-on-Shree-RamNavami/);
  const august = await month("08");
  assert.match(find(august, "2026-08-28", /लव-कुश जयंती/).description, /About-RakshaBandhan-SanskritDiwas-LavKushJayanti/);
  const july = await month("07");
  assert.match(find(july, "2026-07-25", /देवशयनी/).description, /About-Chaaturmaas/);
  const november = await month("11");
  assert.match(find(november, "2026-11-21", /तुलसी विवाह/).description, /About-Tulsi-vivah-On-Prabodhini-Ekadashi/);
  const december = await month("12");
  assert.match(find(december, "2026-12-20", /गीता जयंती/).description, /About-ShimadbhagvatGita/);
  assert.match(find(december, "2026-12-23", /दत्तात्रेय जयंती/).description, /About-Lord-Dattatreya/);
  assert.match(find(december, "2026-12-23", /त्रिपुरभैरवी/).description, /About-Goddess-TripurBhairavi/);
});
test("2026 Ekadashi cards expose the general vrat and udyapan guides", async () => {
  const url1 = "About-Ekadashi-Vrat-Vidhan";
  const url2 = "About-Ekadashi-Vrat-Udyapan-vidhi";
  for (const m of ["01","02","03","04","05","06","07","08","09","10","11","12"]) {
    const data = await month(m);
    for (const event of data.events.filter(item => /एकादशी/.test(item.title || "") && !/गायत्री/.test(item.title || ""))) {
      assert.match(event.description || "", new RegExp(url1));
      assert.match(event.description || "", new RegExp(url2));
    }
  }
});

test("2026 Mahavidya Jayanti cards link the newer stotratmak upasana articles", async () => {
  const shodashi = find(await month("02"), "2026-02-01", /षोडशी महाविद्या जयंती/);
  assert.match(shodashi.description || "", /Stotratmak-Worship-of-Shri-vidya-Shodashi-Lalita-Tripursundari-Shuddhashakti-khadgamala/);
  const tara = find(await month("03"), "2026-03-26", /श्री तारा महाविद्या जयंती/);
  assert.match(tara.description || "", /About-Stotratmak-Sadhana-Of-Tara-Mahavidya/);
  const matangi = find(await month("04"), "2026-04-20", /श्री मातंगी महाविद्या जयन्ती/);
  assert.match(matangi.description || "", /About-MatangiMahavidya-ki-Stotratmak-upasana/);
  const bhuvaneshwari = find(await month("09"), "2026-09-23", /श्री भुवनेश्वरी महाविद्या जयंती/);
  assert.match(bhuvaneshwari.description || "", /About-Stotratmak-worship-of-Bhuvaneshwari-Mahavidya/);
});

test("Every legacy OurHinduDharm article link remains attached to the 2026 catalog", async () => {
  const legacy = JSON.parse(await readFile(new URL("../data/festivals/legacy-source-preserved.json", import.meta.url), "utf8"));
  const names = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
  const current = await Promise.all(names.map(month));
  const present = new Set(current.flatMap(data => data.events.flatMap(urls)));
  const legacyLinks = new Set((legacy.events || []).filter(event => /^2026-/.test(event.date || "")).flatMap(urls).filter(url => /ourhindudharm\.blogspot\.com/.test(url)));
  const missing = [...legacyLinks].filter(url => !present.has(url));
  assert.deepEqual(missing, []);
});

test("Monthly footer navigation creates its next-month button before appending it", async () => {
  const widget = await readFile(new URL("../monthly-vrat-parv-widget.js", import.meta.url), "utf8");
  assert.match(widget, /var nextButton\s*=\s*document\.createElement\("button"\)/);
  assert.match(widget, /nav\.appendChild\(prev\);\s*nav\.appendChild\(nextButton\)/);
  assert.doesNotMatch(widget, /nav\.appendChild\(prev\);\s*nav\.appendChild\(next\)/);
});

test("Festival year selector only includes published years, not unfinished 2031",async()=>{
  const html=await readFile(new URL("../monthly-vrat-parv.html",import.meta.url),"utf8");
  for(const year of [2026,2027,2028,2029,2030])assert.match(html,new RegExp('option value="'+year+'"'));
  assert.doesNotMatch(html,/option value="2031"/);
  const widget=await readFile(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
  assert.match(widget,/publishedYearNavigation\.has\(requestedYear\)/);
  assert.match(widget,/syncPublishedYearOptions\(yearSelect\)/);
});

test("2026 Purnima titles include the corresponding lunar month names", async () => {
  assert.ok(find(await month("03"), "2026-03-03", /फाल्गुन पूर्णिमा/));
  assert.ok(find(await month("05"), "2026-05-01", /वैशाख पूर्णिमा/));
  assert.ok(find(await month("07"), "2026-07-29", /आषाढ़ पूर्णिमा/));
});

test("2026 non-visible eclipses are classified as visibility events, not puja muhurta", async () => {
  const feb = await month("02");
  const aug = await month("08");
  const cases = [
    [find(feb, "2026-02-17", /वलयाकार सूर्यग्रहण/), "फाल्गुन कृष्ण अमावस्या"],
    [find(aug, "2026-08-12", /पूर्ण सूर्यग्रहण/), "श्रावण कृष्ण अमावस्या"],
    [find(aug, "2026-08-28", /आंशिक चंद्रग्रहण/), "श्रावण शुक्ल पूर्णिमा"]
  ];
  for (const [event, tithi] of cases) {
    assert.ok(event);
    assert.equal(event.timingType, "eclipse-visibility");
    assert.equal(event.hinduTithi, tithi);
    assert.equal(event.reviewStatus, "approved");
    assert.match(event.description, /भारत में.*दिखाई नहीं देता/);
  }
});

test("2026 Pithoragarh Drik annual-calendar anchor observances are present on their published dates", async () => {
  const checks = [
    ["01-03", /पौष पूर्णिमा/], ["01-06", /संकट चौथ/], ["01-14", /मकर संक्रांति/],
    ["01-14", /पोंगल/], ["01-14", /षट्तिला एकादशी/], ["01-18", /मौनी अमावस्या/],
    ["01-23", /वसंत पंचमी/], ["01-25", /रथ सप्तमी/], ["01-26", /भीष्माष्टमी/], ["01-29", /जया एकादशी/],
    ["02-01", /माघ पूर्णिमा/], ["02-13", /कुम्भ संक्रांति/], ["02-13", /विजया एकादशी/],
    ["02-15", /महाशिवरात्रि/], ["02-17", /वलयाकार सूर्यग्रहण/], ["02-27", /आमलकी एकादशी/],
    ["03-03", /होलिका-दहन/], ["03-03", /चंद्रग्रहण/], ["03-04", /होली/], ["03-11", /शीतला अष्टमी/],
    ["03-15", /पापमोचनी एकादशी/], ["03-19", /चैत्र नवरात्रि प्रारंभ/], ["03-21", /गौरी पूजा/],
    ["03-24", /यमुना छठ/], ["03-26", /श्रीरामनवमी \(स्मार्त\)/],
    ["03-27", /श्रीरामनवमी \(वैष्णव/], ["03-29", /कामदा एकादशी/],
    ["04-02", /हनुमान जयंती/], ["04-13", /वरुथिनी एकादशी/], ["04-14", /मेष संक्रांति/],
    ["04-19", /अक्षय तृतीया/], ["04-19", /परशुराम जयंती/], ["04-23", /गंगा सप्तमी/],
    ["04-25", /सीता नवमी/], ["04-27", /मोहिनी एकादशी/], ["04-30", /नृसिंह जयंती/],
    ["05-01", /बुद्ध पूर्णिमा/], ["05-02", /नारद/], ["05-13", /अपरा एकादशी/],
    ["05-15", /वृषभ संक्रांति/], ["05-16", /वट सावित्री/], ["05-16", /शनि जयन्ती/],
    ["05-25", /गंगा दशहरा/], ["05-27", /पद्मिनी एकादशी/], ["05-31", /ज्येष्ठ अधिक पूर्णिमा/],
    ["06-11", /परमा एकादशी/], ["06-15", /मिथुन संक्रांति/], ["06-25", /निर्जला एकादशी/],
    ["06-29", /वट पूर्णिमा/], ["07-10", /योगिनी एकादशी/],
    ["07-16", /जगन्नाथ रथयात्रा/], ["07-16", /कर्क संक्रान्ति/], ["07-25", /देवशयनी/],
    ["07-29", /गुरु पूर्णिमा/], ["08-09", /कामिका एकादशी/], ["08-12", /पूर्ण सूर्यग्रहण/],
    ["08-15", /हरियाली तीज/], ["08-17", /नाग पंचमी/], ["08-17", /सिंह संक्रांति/],
    ["08-23", /श्रावण पुत्रदा/], ["08-26", /ओणम/], ["08-28", /वरलक्ष्मी व्रत/],
    ["08-28", /रक्षाबंधन/], ["08-28", /गायत्री जयन्ती/], ["08-28", /आंशिक चंद्रग्रहण/],
    ["08-31", /कजरी तीज/], ["09-04", /जन्माष्टमी/], ["09-04", /अगस्त्य अर्घ्य/],
    ["09-07", /अजा एकादशी/], ["09-14", /हरतालिका तीज/], ["09-14", /गणेश चतुर्थी/],
    ["09-15", /ऋषि पंचमी/], ["09-16", /बलराम जयंती/], ["09-17", /कन्या संक्रांति/],
    ["09-17", /विश्वकर्मा पूजा/], ["09-19", /राधाष्टमी/], ["09-22", /पार्श्व.*एकादशी/],
    ["09-25", /अनंत चतुर्दशी/], ["09-26", /भाद्रपद पूर्णिमा/], ["09-27", /पितृपक्ष प्रारंभ/],
    ["10-06", /इंदिरा एकादशी/], ["10-10", /पितृ विसर्जन अमावास्या/],
    ["10-11", /नवरात्र प्रारम्भ/], ["10-16", /सरस्वती का आवाहन/], ["10-17", /सरस्वती पूजा/],
    ["10-19", /महानवमी/], ["10-19", /महाष्टमी/], ["10-20", /विजयादशमी/],
    ["10-22", /पापांकुशा एकादशी/], ["10-25", /शरद पूर्णिमा/], ["10-29", /करकचतुर्थी/],
    ["11-01", /अहोई अष्टमी/], ["11-05", /रमा एकादशी/], ["11-06", /धनतेरस/],
    ["11-08", /दीपावली/], ["11-08", /नरक चतुर्दशी/], ["11-10", /गोवर्धन पूजा/],
    ["11-11", /भाई दूज/], ["11-15", /छठ पूजा/], ["11-20", /देवोत्थानी एकादशी \(स्मार्त\)/],
    ["11-21", /तुलसी विवाह/], ["11-24", /कार्तिक पूर्णिमा/],
    ["12-01", /कालभैरव जयंती/], ["12-04", /उत्पन्ना एकादशी/], ["12-14", /विवाह पंचमी/],
    ["12-16", /धनु संक्रांति/], ["12-20", /गीता जयंती/], ["12-20", /मोक्षदा एकादशी/],
    ["12-23", /दत्तात्रेय जयंती/]
  ];
  const months = await Promise.all(Array.from({ length: 12 }, (_, i) => month(String(i + 1).padStart(2, "0"))));
  const missing = [];
  const unapproved = [];
  for (const [md, pattern] of checks) {
    const date = "2026-" + md;
    const event = months[Number(md.slice(0, 2)) - 1].events.find(item => item.date === date && pattern.test(item.title || ""));
    if (!event) missing.push({ date, pattern: String(pattern) });
    else if (event.reviewStatus !== "approved") unapproved.push({ date, title: event.title, reviewStatus: event.reviewStatus });
  }
  assert.deepEqual(missing, []);
  assert.deepEqual(unapproved, []);
  assert.equal(
    months[10].events.filter(item => /वैष्णव|गौण/.test(item.title || "") && /एकादशी/.test(item.title || "")).length,
    0,
    "2026 public calendar must contain Smarta Devotthani Ekadashi only"
  );
});


test("Jyeshtha keeps independently established Batuka Bhairava Dashami", async () => {
  const june = await month("06");
  const batuka = find(june, "2026-06-24", /बटुक भैरव जयंती/);
  assert.equal(batuka.reviewStatus, "approved");
  assert.match(batuka.hinduTithi || "", /ज्येष्ठ शुक्ल दशमी/);
  assert.ok(!june.events.some(e=>/बटुक भैरवी.*जय(?:ं|न्)ती/.test(e.title)));
});


test("Gupta Navratri has all nine Navadurga cards and the corresponding article links", async () => {
  const data = await month("07");
  const checks = [
    ["2026-07-15", /गुप्त नवरात्र प्रारम्भ.*शैलपुत्री/, "About-Gupt-Navratris.html"],
    ["2026-07-16", /गुप्त नवरात्र द्वितीया.*ब्रह्मचारिणी/, "About-Brahmacharini-Ma-On-Navaratri.html"],
    ["2026-07-17", /गुप्त नवरात्र तृतीया.*चन्द्रघंटा/, "About-ChadraghantaMaa-On-Navaratri.html"],
    ["2026-07-17", /क्षय चतुर्थी.*कूष्माण्डा/, "About-KooshmandaMata-On-Navaratri.html"],
    ["2026-07-18", /गुप्त नवरात्र पंचमी.*स्कन्दमाता/, "About-BhagwatiSkandaMata-On-Navratri.html"],
    ["2026-07-19", /गुप्त नवरात्र षष्ठी.*कात्यायनी/, "About-GodessKaatyaayani-On-Navratri.html"],
    ["2026-07-20", /गुप्त नवरात्र सप्तमी.*कालरात्रि/, "About-KalratriMaa-On-Navratri.html"],
    ["2026-07-21", /गुप्त नवरात्र अष्टमी.*महागौरी/, "About-GoddessMahagauri-On-Mahaashtami-Of-Navratri.html"],
    ["2026-07-22", /गुप्त नवरात्र नवमी.*सिद्धिदात्री/, "About-Goddess-Siddhidaatri-On-MahaNavami-Of-Navratri.html"]
  ];
  for (const [date, pattern, article] of checks) {
    const event = find(data, date, pattern);
    assert.ok(event, date + " " + pattern);
    assert.ok(String(event.description || "").includes(article), article);
    assert.equal(event.reviewStatus, "approved");
  }
  const start = find(data, "2026-07-15", /गुप्त नवरात्र प्रारम्भ.*शैलपुत्री/);
  assert.match(start.description, /kalash-sthapan\.html/);
  const navami = find(data, "2026-07-22", /गुप्त नवरात्र नवमी.*सिद्धिदात्री/);
  assert.match(navami.description, /navratrihavanvidhi\.html/);
  const chandraghanta = find(data, "2026-07-17", /गुप्त नवरात्र तृतीया.*चन्द्रघंटा/);
  const kushmanda = find(data, "2026-07-17", /क्षय चतुर्थी.*कूष्माण्डा/);
  assert.equal(chandraghanta.hinduTithi, "आषाढ़ शुक्ल तृतीया");
  assert.equal(kushmanda.hinduTithi, "आषाढ़ शुक्ल तृतीया");
  assert.match(kushmanda.description || "", /क्षय तिथि/);
});


test("All ten Mahavidya Jayanti observances are represented with their legacy article links", async () => {
  const checks = [
    ["02", "2026-02-01", /षोडशी महाविद्या/, "About-Goddess-Lalita-Or-Shodashi-Mahavidya"],
    ["03", "2026-03-26", /तारा महाविद्या जयंती/, "About-Godess-Tara-On-Tara-Mahavidya-Jayanti"],
    ["04", "2026-04-20", /मातंगी महाविद्या/, "About-Godess-Matangi"],
    ["04", "2026-04-24", /बगलामुखी महाविद्या/, "About-Goddess-Bagalamukhi"],
    ["04", "2026-04-30", /छिन्नमस्ता महाविद्या/, "About-Goddess-Chhinnamastika"],
    ["06", "2026-06-22", /धूमावती महाविद्या/, "about-godess-dhoomawati"],
    ["09", "2026-09-04", /काली \(आद्याकाली\) महाविद्या जयंती/, "About-Mahavidya-MahaKali"],
    ["09", "2026-09-23", /भुवनेश्वरी महाविद्या/, "About-Goddess-Bhuvaneshvari"],
    ["11", "2026-11-08", /कमला महाविद्या जयंती/, "About-Kamla-Mahavidya"],
    ["12", "2026-12-23", /त्रिपुरभैरवी महाविद्या जयंती/, "About-Goddess-TripurBhairavi"]
  ];
  for (const [monthNo, date, title, article] of checks) {
    const data = await month(monthNo);
    const event = find(data, date, title);
    assert.ok(event, date + " " + title);
    assert.equal(event.reviewStatus, "approved");
    assert.ok(urls(event).some(url => url.includes(article)), article);
  }
});


test("Independent Devi observances remain in the catalogue", async () => {
  const checks = [
    ["01", "2026-01-23", /सरस्वती पूजन/],
    ["08", "2026-08-28", /गायत्री जयन्ती/],
    ["09", "2026-09-04", /विन्ध्यवासिनी जयंती/],
    ["10", "2026-10-20", /अपराजिता पूजन/],
    ["12", "2026-12-23", /अन्नपूर्णा जयंती/]
  ];
  for (const [monthNo, date, title] of checks) {
    const data = await month(monthNo);
    const event = find(data, date, title);
    assert.ok(event, date + " " + title);
    assert.equal(event.reviewStatus, "approved");
  }
});

test("Dashavatara calendar includes Buddha and keeps Balarama as an alternate tradition", async () => {
  const checks = [
    ["03", "2026-03-21", /मत्स्य-अवतार/],
    ["03", "2026-03-26", /श्रीरामनवमी/],
    ["04", "2026-04-19", /परशुराम जयंती/],
    ["04", "2026-04-30", /नृसिंह जयंती/],
    ["05", "2026-05-01", /कूर्म अवतार/],
    ["08", "2026-08-18", /कल्कि अवतार जयंती/],
    ["09", "2026-09-04", /कृष्ण जयंती/],
    ["09", "2026-09-13", /वराह.*जयंती/],
    ["09", "2026-09-16", /बलराम जयंती/],
    ["09", "2026-09-23", /वामनावतार/],
    ["10", "2026-10-20", /बुद्ध अवतार जयंती/]
  ];
  for (const [monthNo, date, title] of checks) {
    const data = await month(monthNo);
    const event = find(data, date, title);
    assert.ok(event, date + " " + title);
    assert.equal(event.reviewStatus, "approved");
  }
  const september = await month("09");
  const varaha = find(september, "2026-09-13", /वराह अवतार जयंती/);
  assert.match(varaha.hinduTithi || "", /द्वितीया.*तृतीया 07:08/);
  assert.ok(urls(varaha).some(url => url.includes("About-Lord-Varah-On-ShreeVarahJayanti")));
  const may = await month("05");
  assert.ok(find(may, "2026-05-01", /बुद्ध पूर्णिमा/));
});


test("2026 preserves the Drik Chandra Darshan dates and additional special observances", async () => {
  const chandra = [
    ["01", "2026-01-20"], ["02", "2026-02-18"], ["03", "2026-03-20"],
    ["05", "2026-05-17"], ["06", "2026-06-16"], ["07", "2026-07-15"],
    ["08", "2026-08-14"], ["09", "2026-09-13"], ["10", "2026-10-12"],
    ["11", "2026-11-11"], ["12", "2026-12-10"]
  ];
  for (const [monthNo, date] of chandra) {
    const data = await month(monthNo);
    const event = find(data, date, /चन्द्र दर्शन/);
    assert.ok(event, date + " Chandra Darshan");
    assert.equal(event.reviewStatus, "approved");
  }
  const special = [
    ["01", "2026-01-25", /रथ सप्तमी.*भानु सप्तमी/],
    ["02", "2026-02-08", /भानु सप्तमी/],
    ["03", "2026-03-23", /लक्ष्मी पंचमी/],
    ["06", "2026-06-07", /अधिक भानु सप्तमी/],
    ["06", "2026-06-21", /भानु सप्तमी/],
    ["07", "2026-07-27", /जया पार्वती व्रत प्रारम्भ/],
    ["07", "2026-07-28", /कोकिला व्रत/],
    ["08", "2026-08-01", /जया पार्वती व्रत समापन/],
    ["09", "2026-09-05", /दही हांडी/],
    ["09", "2026-09-07", /बछ बारस/],
    ["09", "2026-09-18", /ललिता सप्तमी/],
    ["09", "2026-09-18", /दूर्वाष्टमी/],
    ["09", "2026-09-19", /महालक्ष्मी व्रत प्रारम्भ/],
    ["10", "2026-10-03", /जीवित्पुत्रिका व्रत/],
    ["10", "2026-10-03", /महालक्ष्मी व्रत समापन/],
    ["10", "2026-10-15", /उपांग ललिता व्रत/],
    ["11", "2026-11-01", /भानु सप्तमी/],
    ["11", "2026-11-01", /राधा कुण्ड स्नान/],
    ["11", "2026-11-10", /द्यूत क्रीड़ा/],
    ["11", "2026-11-14", /लाभ पंचमी/],
    ["11", "2026-11-20", /भीष्म पंचक प्रारम्भ/],
    ["11", "2026-11-22", /विश्वेश्वर व्रत/],
    ["11", "2026-11-23", /वैकुण्ठ चतुर्दशी/],
    ["11", "2026-11-23", /मणिकर्णिका स्नान/],
    ["12", "2026-12-15", /चम्पा षष्ठी/]
  ];
  for (const [monthNo, date, title] of special) {
    const data = await month(monthNo);
    const event = find(data, date, title);
    assert.ok(event, date + " " + title);
    assert.equal(event.reviewStatus, "approved");
  }
});


test("2026 Sharadiya Navratri has all nine forms with the Ashtami-Navami overlap", async () => {
  const data = await month("10");
  const checks = [
    ["2026-10-11", /शारदीय नवरात्र प्रारम्भ/],
    ["2026-10-12", /द्वितीया.*ब्रह्मचारिणी/],
    ["2026-10-13", /तृतीया.*चन्द्रघंटा/],
    ["2026-10-14", /चतुर्थी.*कूष्माण्डा/],
    ["2026-10-15", /पंचमी.*स्कन्दमाता/],
    ["2026-10-16", /षष्ठी.*कात्यायनी/],
    ["2026-10-17", /सप्तमी.*कालरात्रि/],
    ["2026-10-19", /महाष्टमी.*महागौरी/],
    ["2026-10-19", /महानवमी.*सिद्धिदात्री/]
  ];
  for (const [date, title] of checks) {
    assert.ok(find(data, date, title), date + " " + title);
  }
  const siddhidatri = find(data, "2026-10-19", /महानवमी.*सिद्धिदात्री/);
  assert.equal(siddhidatri.hinduTithi, "आश्विन शुक्ल अष्टमी (नवमी व्याप्ति)");
  assert.ok(urls(siddhidatri).some(url => url.includes("About-Goddess-Siddhidaatri")));
  assert.equal(data.events.some(e => e.date === "2026-10-18" && /कालरात्रि/.test(e.title || "")), false);
  assert.ok(find(data, "2026-10-20", /शारदीय नवरात्र पारण/));
  assert.ok(find(data, "2026-10-20", /दुर्गा विसर्जन/));
});

test("2026 December includes Matsya Dwadashi and Soma Pradosh on their respective tithis", async () => {
  const data = await month("12");
  const matsya = find(data, "2026-12-21", /मत्स्य द्वादशी/);
  const pradosh = find(data, "2026-12-21", /सोम प्रदोष व्रत/);
  assert.ok(matsya);
  assert.equal(matsya.hinduTithi, "मार्गशीर्ष शुक्ल द्वादशी");
  assert.equal(matsya.reviewStatus, "approved");
  assert.ok(pradosh);
  assert.equal(pradosh.hinduTithi, "मार्गशीर्ष शुक्ल त्रयोदशी");
  assert.equal(pradosh.reviewStatus, "approved");
  assert.ok(data.events.indexOf(matsya) < data.events.indexOf(pradosh));
});


test("2026 December descriptions do not repeat the same article URL", async () => {
  const data = await month("12");
  for (const event of data.events) {
    const links = [...String(event.description || "").matchAll(/<a\\b[^>]*href=["']([^"']+)["']/gi)]
      .map(match => match[1].replace(/^http:/i, "https:").replace(/\\?m=1$/i, "").toLowerCase());
    assert.equal(links.length, new Set(links).size,
      String(event.date) + ": duplicate article URL in " + event.title);
  }
});


test("2026 December includes verified regional observances without duplicate same-date titles", async () => {
  const data = await month("12");
  const checks = [
    ["2026-12-14", /^विवाह पंचमी$/, "मार्गशीर्ष शुक्ल पंचमी"],
    ["2026-12-14", /^नाग पंचमी \(तेलुगु परंपरा\)$/, "मार्गशीर्ष शुक्ल पंचमी"],
    ["2026-12-22", /हनुमान जयंती \(कन्नड़ परंपरा\)/, "मार्गशीर्ष शुक्ल त्रयोदशी"],
    ["2026-12-27", /मंडल पूजा \(सबरीमला\)/, undefined]
  ];
  for (const [date, title, tithi] of checks) {
    const event = find(data, date, title);
    assert.ok(event, date + " " + title);
    assert.equal(event.reviewStatus, "approved");
    if (tithi) assert.equal(event.hinduTithi, tithi);
    assert.ok(event.sourceUrl, date + " source URL");
  }
  const distinctMargashirshaObservances = data.events.filter(event =>
    event.date === "2026-12-01" && event.hinduTithi === "मार्गशीर्ष कृष्ण अष्टमी"
  );
  assert.deepEqual(
    distinctMargashirshaObservances.map(event => event.title).sort(),
    ["कालभैरवाष्टमी (कालभैरव जयंती)", "मासिक कृष्ण जन्माष्टमी"].sort(),
    "Kalabhairava Jayanti and monthly Krishna Janmashtami are distinct observances and retain separate cards"
  );
  const seen = new Set();
  for (const event of data.events) {
    const key = event.date + "|" + event.title;
    assert.ok(!seen.has(key), "Duplicate same-date/title card: " + key);
    seen.add(key);
  }
});

test("December keeps distinct Shashthi and Ekadashi observances in separate cards", async () => {
  const data = await month("12");
  const skanda = find(data, "2026-12-15", /^मासिक स्कन्द षष्ठी \/ सुब्रह्मण्य षष्ठी$/);
  const champa = find(data, "2026-12-15", /^चम्पा षष्ठी$/);
  const mokshada = find(data, "2026-12-20", /^मोक्षदा एकादशी$/);
  const gita = find(data, "2026-12-20", /^गीता जयंती$/);
  assert.ok(skanda && champa && mokshada && gita);
  assert.doesNotMatch(skanda.description, /खंडोबा/);
  assert.match(champa.description, /खंडोबा/);
  assert.doesNotMatch(champa.title, /स्कन्द|सुब्रह्मण्य/);
  assert.equal(mokshada.muhurtaRule, "ekadashi-parana");
  assert.equal(gita.muhurtaRule, undefined);
  assert.match(gita.articleUrl, /About-ShimadbhagvatGita/);
  assert.match(mokshada.articleUrl, /About-Ekadashi-Vrat-Udyapan-vidhi/);
  assert.match(mokshada.secondaryArticleUrl, /About-Ekadashi-Vrat-Vidhan/);
  assert.equal(data.events.filter(e => /स्कन्द.*चम्पा|मोक्षदा.*गीता/.test(e.title)).length, 0);
});

test("December Margashirsha Purnima and its fast retain their independently selected date", async () => {
  const annual = JSON.parse(await readFile(new URL("../data/ohd-annual-panchang-review-2026.json", import.meta.url), "utf8"));
  const cycle = reviewAnnualPurnima(annual).find(c => c.month === "मार्गशीर्ष");
  assert.equal(cycle.fastingReason, "purnima-kshaya-full-madhyahna");
  assert.equal(cycle.fastingDate, "2026-12-23");
  const dec = await month("12");
  assert.ok(find(dec, cycle.generalDate, /^मार्गशीर्ष पूर्णिमा$/));
  assert.ok(find(dec, cycle.fastingDate, /^मार्गशीर्ष पूर्णिमा व्रत$/));
  for (const title of [/दत्तात्रेय/, /अन्नपूर्णा/, /त्रिपुरभैरवी/]) {
    assert.ok(find(dec, "2026-12-23", title));
  }
});
