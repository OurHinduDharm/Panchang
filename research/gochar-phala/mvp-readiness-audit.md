# दैनिक गोचर MVP — नियम-लागूता और तत्परता ऑडिट

दिनांक: 31 दिसम्बर 2026  
स्थिति: research-only निर्णय-पत्र; production नियम, सार्वजनिक फलादेश या release approval नहीं।  
संबद्ध परियोजना: [वर्तमान गोचर फल परियोजना योजना](../../docs/CURRENT-GOCHAR-PHALA-PROJECT.md)  
संबद्ध शोध: [नियम-साक्ष्य रजिस्टर](./rule-register.md), [खुले प्रश्न](./open-questions.md)

## 1. इस ऑडिट का निर्णय

प्रथम सार्वजनिक संस्करण को **जन्म चन्द्र राशि-आधारित, सात पारम्परिक दृश्य ग्रहों का सीमित गोचर-संकेतक** माना जाए। यह पूर्ण जन्मकुण्डली या सार्वभौम फलादेश प्रणाली नहीं होगा।

मुख्य परंपरा: V. Subrahmanya Sastri, *Phaladeepika*, revised and enlarged 2nd edition (1950), अध्याय 26 और आवश्यक अध्याय 23 cross-references।

अलग स्रोत-प्रोफ़ाइल:
- *Praśna Mārga*, अध्याय 22 और 32: classical alternate profile। इसका स्पष्ट Vāma-Vedha और अपना BAV + Moon-Gochar + Vedha संयोजन Phaladīpikā baseline में स्वतः नहीं मिलाया जाएगा।
- B.V. Raman, Vinay Aditya, M.S. Mehta तथा Meenakshi Raut/K.N. Rao की आधुनिक व्याख्याएँ: अलग modern research profiles; इन्हें Phaladīpikā के मूल नियम नहीं कहा जाएगा।

इस ऑडिट से कोई code, prediction text, उपाय, Blogger UI या Android बदलाव स्वीकृत नहीं होता।

## 2. प्रथम संस्करण के लिए नियम-लागूता

| नियम-परिवार | संदर्भ | Moon-sign-only MVP में स्थिति | कारण / आगे की शर्त |
|---|---|---|---|
| जन्म चन्द्र राशि से गोचर-स्थान | Phaladīpikā 26.1 | **आधार के रूप में स्वीकार्य** | उपयोगकर्ता की चुनी चन्द्र राशि और वर्तमान गोचर राशि से 1–12 स्थान निकलेगा। मूल संस्करण/पृष्ठ-संदर्भ की final provenance सूची परीक्षण से पहले बाँधें। |
| सात ग्रहों के शुभ गोचर-स्थान | Phaladīpikā 26.2 | **उम्मीदवार; test-ready बनाने हैं** | सूर्य, चन्द्र, मंगल, बुध, गुरु, शुक्र, शनि की सूची 1950 baseline पर रखी जाए। इसे अंतिम फल न समझें; 26.3–8 के वेध के बिना अकेले लागू न करें। |
| ग्रहवार राशि-वेध | Phaladīpikā 26.3–8 | **आंशिक; एक pair unresolved** | 35 resolved pairs fixture में हैं। Mercury 26.6 का literal `prāpti` और Phaladīpikā 1.15 glossary 11वें की ओर हैं; Sastri translations, स्वतंत्र Nārada Saṃhitā 12.4 scan का `antya`, और *Muhūrta Cintāmaṇi* 11→12 pair 12वें को बहुत मजबूत करते हैं। Nārada Hindi gloss की page-image reinspection में छह values `5,3,9,1,8,12` मिलीं; OCR का अतिरिक्त `7` rejected है। 1783 MS_00000312 के reported folio 16 / PDF index 17 में Mercury Vedha 12.4 का manuscript पाठ मिला; अंतिम पद अन्त्य (12) है, अतः Nārada tradition का 11→12 pair pre-print manuscript-level पर strongly corroborated है। त्रि (3) omission और chapter index item 16 बनाम colophon 12 का अंतर खुला है; exact recension/direct descent भी पूर्णतः सिद्ध नहीं। Phaladīpikā का authorial text unresolved; sixth pair engine से बाहर। |
| विस्तृत 12-स्थान फल | Phaladīpikā 26.9–24 | **दो संस्करणों की visual collation रिपोर्ट; सार्वजनिक भाषा अभी hold** | Gemini-reported 1950/1937 page-image comparison और स्वतंत्र डिजिटल Sanskrit cross-check research note में दर्ज हैं। विशिष्ट शब्दार्थ, edition translation differences, neutral Hindi paraphrase और public-language review अभी शेष हैं। |
| राशि के भीतर 10° timing | Phaladīpikā 26.25 | **MVP से फिलहाल बाहर** | 10° भाग का फल-समय अर्थ है, calendar duration नहीं। boundary inclusion, retrograde re-entry और यह किन rule layers पर लागू है—ये अभी पूर्णतः तय नहीं। |
| अपना BAV / 26.41 | Phaladīpikā 23.2–11, 26.41 | **Moon-sign-only MVP से बाहर** | BAV जन्मकालीन ग्रह-स्थितियों और लग्न से बनता है। केवल चन्द्र राशि से नकली/आंशिक BAV बनाना अनुचित होगा। बाद में full birth-data आधारित अलग profile में विचार करें। |
| 23.10 dignity / Upachaya modifiers | Phaladīpikā 23.10–12 | **अभी hold** | ग्रह की अपनी जन्मराशि/BAV reference frame और Upachaya/Apachaya के संदर्भ पर अलग व्याख्याएँ हैं। Moon-relative house count के साथ एक ही score में न मिलाएँ। |
| dignity और combustion | Phaladīpikā 26.31–32 | **सीमित research; अभी लागू नहीं** | उपलब्ध matrix Moon-house result तक सीमित है। शत्रु-सम्बन्ध, मौढ्य/combustion की सटीक परिभाषा और BAV पर प्रभाव का दायरा अलग से तय करना होगा। |
| aspect cancellation | Phaladīpikā 26.30 | **लागू नहीं** | 2.23 की aspect geometry का आधार है, पर न्यूनतम fractional aspect, शत्रु की परिभाषा और BAV बनाम Moon-house ফল पर cancellation का दायरा खुला है। |
| कठोर विशेष योग | Phaladīpikā 26.33–34 | **सार्वजनिक MVP से निषिद्ध** | जीवन-हानि/मृत्यु/अत्यधिक भय वाली भाषा और unresolved precedence; इसे user-facing deterministic prediction नहीं बनाना। |
| राहु और केतु | Phaladīpikā 26.2, 26.24; Praśna Mārga 22.51 | **प्रथम सात-ग्रह संस्करण से बाहर** | Phaladīpikā में 26.2 का node संकेत और राहु का 26.24 फल है, पर केतु का समान पूर्ण 12-house फल स्पष्ट नहीं। Praśna Mārga की Saturn-like node Vedha mapping अलग named profile है। |
| नक्षत्र/तारा/लत्ता | Phaladīpikā 26.26 onward | **अलग चरण** | इन्हें राशि-वेध या सामान्य house count में न मिलाएँ। अलग नियम, गणना और tests चाहिए। |
| विषय-विशिष्ट फल और उपाय | परियोजना scope | **प्रथम MVP से बाहर** | career, धन, विवाह, स्वास्थ्य या उपाय के लिए अलग source-backed mapping और safety review चाहिए। बिना प्रमाण विषय-फ़िल्टर सक्रिय न करें। |

### 2.1 एक महत्त्वपूर्ण निषेध

अनुकूल गोचर की अनुपस्थिति अपने-आप किसी घटना को “अशुभ” सिद्ध नहीं करती। किसी ग्रह/भाव के लिए जो स्रोत स्पष्ट फल देता है, उसी सीमा में संकेत दिखे। विरोधी या अधूरे साक्ष्य पर परिणाम को **मिश्रित / अपर्याप्त साक्ष्य** रखा जाए; मनमाना net score, weighted score या universal hierarchy न बने।

## 3. दैनिक अनुभव का सही अर्थ

“दैनिक गोचर फल” का अर्थ रोज़ आधी रात नया राशिफल बनाना नहीं होगा।

- चन्द्रमा के राशि-परिवर्तन से अल्पकालिक संकेत बदल सकते हैं; वास्तविक sidereal ingress instant से validity शुरू हो।
- सूर्य, मंगल, बुध, गुरु, शुक्र और शनि के संकेत अपनी वास्तविक राशि-परिवर्तन/स्वीकृत event तक बने रहें। दिन बदलने से नया फल न बने।
- जब तक कोई प्रमाणित नियम अतिरिक्त trigger न माँगे, station, नक्षत्र, युति, दृष्टि या retrograde event को स्वतः prediction trigger न बनाएं।
- UI में स्पष्ट दिखे: **वर्तमान संकेत**, **किस नियम से**, **कब से प्रभावी**, **अगला प्रमाणित परिवर्तन**। हर ग्रह के लिए अलग validity interval रहे।
- चन्द्र-आधारित अल्पकालिक संकेत और धीमे ग्रहों की पृष्ठभूमि अलग sections में दिखें; इन्हें मिलाकर एक अस्पष्ट “आज का कुल score” न दें।

## 4. प्रथम MVP का न्यूनतम data contract

हर निकले हुए संकेत में कम-से-कम यह evidence सुरक्षित रहे:

- `profileId`: जैसे `phaladeepika-1950-moon-gochara`
- `birthMoonRashi`: 1–12
- `transitingGraha`: सात ग्रहों में से एक
- `transitSiderealLongitude` और `transitRashi`
- `moonRelativeHouse`: 1–12
- `ruleIds`: 26.2 तथा लागू 26.3–8 rule/exception IDs
- `vedhaStatus`: unobstructed / obstructed / exception / insufficient-evidence
- `activeFrom`, `activeUntil`, `nextRelevantEvent`
- `sourceEdition`, `sourceReference`, `evidenceStatus`
- `interpretationStatus`: supported / mixed / insufficient

एक ही फलादेश record में अलग reference frames (Moon-relative house, own-BAV, dignity, aspect, Nakṣatra) को एक संख्या में collapse न करें।

## 5. गणना के लिए तकनीकी सीमाएँ

1. जन्म-समय/स्थान MVP में नहीं माँगना है; आवश्यक input केवल उपयोगकर्ता की जन्म चन्द्र राशि है।
2. वर्तमान गोचर के लिए geocentric sidereal longitude और स्पष्ट ayanāṃśa/node नीति चाहिए। उपलब्ध `core/sphuta-v1.mjs` को उपयोग करने से पहले dependency, provenance और numerical validation की स्वीकृति अलग होगी।
3. `sphuta-v1` explicit TT−UTC offset माँगता है। किसी स्थिर/अनुमानित offset को बिना validity और source के hardcode न करें।
4. Mean और True Rahu/Ketu को एक ही calculation profile में चुपचाप न मिलाएँ। चूँकि nodes MVP से बाहर हैं, प्रथम चरण में node calculation की आवश्यकता नहीं।
5. राशि-परिवर्तन exact event/root से निकालें; केवल दिन में एक बार sampling से सटीक ingress समय न घोषित करें।
6. हर event में sign-boundary के ठीक पहले, boundary पर और ठीक बाद test करें। Retrograde re-entry और repeated crossing के tests तभी जोड़ें जब संबंधित rule सक्रिय हो।

## 6. अनिवार्य परीक्षण-द्वार

### A. राशि और house arithmetic
- 12 जन्म चन्द्र राशियाँ × 12 वर्तमान गोचर राशियाँ × 7 ग्रह = 1,008 deterministic placement cases।
- प्रत्येक case में 1–12 house index, ग्रह का शुभ-स्थान rule और missing/unsupported state जाँचे।
- एक ही house-relative परिणाम सभी 12 sign labels पर समान होना चाहिए; केवल राशि-नाम बदलेंगे।

### B. वेध
- 26.3–8 की हर ग्रहवार Vedhya→Vedha pair को अलग fixture में जाँचे।
- Sun–Saturn, Moon–Mercury और Mars/Saturn वाले श्लोकों के reciprocal/विशिष्ट exceptions को अलग tests दें।
- दूसरे ग्रह की occupancy, कोई occupancy नहीं, तथा exception वाली occupancy—तीनों स्थितियाँ जाँची जाएँ।
- Phaladīpikā profile में Vāma-Vedha लागू न हो; उसके tests अलग Praśna Mārga profile में ही बनें।

### C. घटना और समय
- प्रत्येक स्वीकृत graha-ingress के लिए pre-boundary / exact-boundary / post-boundary test।
- UTC, TT−UTC, IST display और तारीख-परिवर्तन के बीच reproducibility।
- केवल midnight गुजरने पर rule state अपरिवर्तित रहनी चाहिए।
- वास्तविक ingress पर केवल प्रभावित ग्रह के active interval और उससे जुड़े संकेत बदलें।

### D. स्वतंत्र सत्यापन
- deterministic reference instants पर sidereal longitude, rashi और ingress समय को independent ephemeris/reference से cross-check करें।
- ephemeris match, rule correctness और classical interpretation—तीन अलग validation claims हों; एक की सफलता दूसरे का प्रमाण नहीं है।

## 7. अभी के अगले कार्य — सही क्रम

1. **26.6 Mercury Vedha philology:** Sanskrit `prāpti` बनाम 1950 English/Nārada `antya` को स्वतंत्र स्रोत, छन्द, व्याकरण और पारिभाषिक प्रयोग से सुलझाएँ; तब तक छठा pair unresolved रहे। पुराने evidence को मिटाएँ नहीं।
2. **Phaladīpikā 26.3–8 fixtures:** 35 resolved Vedha pairs और चार named exceptions का research fixture `fixtures/phaladeepika-1950-ch26-vedha.json` में है। Mercury 26.6 का अंतिम pair unresolved है; fixture इसे अलग रखता है। Data-integrity test `fixtures/phaladeepika-1950-ch26-vedha.test.mjs` में है; यह production logic नहीं है। कोई reverse Vedha न जोड़ें।
3. **26.9–24 editorial pass:** दो संस्करणों की reported visual collation के बाद provisional शब्दार्थ, अनुवाद-भेद और भय/रोग-संबंधी भाषा का neutral Hindi paraphrase review; किसी ग्रहफल को medical diagnosis या मृत्यु-निश्चय न बनाएं।
4. **Calculation contract:** sidereal ayanāṃśa, provider versions, TT−UTC source/validity, ingress root precision और event serialization तय करें.
5. **Implementation gate:** उपर्युक्त स्रोत/परीक्षण-द्वार पूरे होने के बाद ही अलग production PR में engine और UI शुरू करें।
4. **Rule approval:** 12 राशियों के सभी 7×12 house cases और Vedha exceptions पर owner-review matrix बनाएं। कोई unresolved rule production में न जाए।
5. **Calculation contract:** sidereal ayanāṃśa, provider versions, TT−UTC source/validity, ingress root precision और event serialization तय करें।
6. **Implementation:** उपर्युक्त स्रोत/परीक्षण-द्वार पूरे होने के बाद अलग production PR में छोटा gochara engine और tests बनाएँ। Blogger और Android UI उससे बाद में आएँ।

## 8. वर्तमान repo और PR स्थिति

- मौजूदा research branch: `research/current-gochar-phala-foundation`।
- इस branch पर प्रारम्भिक rule-register में 1,200 से अधिक पंक्तियों का विस्तृत evidence है; इसे दोहराने के बजाय व्यवस्थित करना प्राथमिक है।
- 31 दिसम्बर 2026 के compare में branch `main` से diverged दिखी (80 commits ahead, 50 behind; merge-base `b543e936e437e1923286013216ca23ed0fc7faa8`)। इस कारण rebase/mergeable status की अलग समीक्षा आवश्यक है। बिना owner की स्पष्ट अनुमति history rewrite या merge नहीं करें।
- यह document research-only है। कोई production code, tests, workflow, deployment, Blogger content या Android entry point इस commit से नहीं बदलेगा।

## 9. स्रोत और cross-check

- Phaladīpikā 26.1–8: [verse-wise Sanskrit and translation](https://askjyotish.ai/library/phaladeepika/26) — secondary digital transcription; project के 1950 printed-page audit का विकल्प नहीं।
- Phaladīpikā 23.2–13: [Granthālayaḥ, Chapter 23](https://nithinpalal.com/granthalaya/jyotisha/phaladipika/23) — BAV जन्मकालीन ग्रह-स्थितियों से बनाए जाने और अलग reference frames के cross-check हेतु।
- Praśna Mārga 22.34–55: [Granthālayaḥ, Chapter 22](https://nithinpalal.com/granthalaya/jyotisha/prashna-marga/22) — स्वतंत्र Vedha/Vāma-Vedha profile के cross-check हेतु।
- [AstroKendra, Praśna Mārga 22 study guide](https://astrokendra.app/library/prashna-marga/chapter-22) — named edition, scan-based reading और verse numbering caveats के लिए; इसे मूल ग्रंथ का विकल्प न मानें।


## 7. 26.6 बुध-वेध — 31 दिसम्बर 2026 पुनः-परीक्षण

नया शोध-नोट: [26.6 बुध के छठे वेध का पुनः-परीक्षण](./notes/2026-12-31-26-6-mercury-vedha-followup.md)।

यहाँ एक स्वतंत्र parallel source मिला: *Muhūrta Cintāmaṇi*, गोचर-प्रकरण, printed p.141, बुध के लिए `lābha-vyaya = 11th–12th` pair और Nārada citation देता है। Sastri 1950 का अपना Chapter 1.15 glossary `prāpti` को 11वें और 1.16 `antya` को 12वें से जोड़ता है। परिणाम: 12th rule-reading अब अधिक समर्थित है, लेकिन फलदीपिका 26.6 के दोनों reported printed संस्कृत पाठों में `prāpti` होने से critical text resolution बाकी है। 35 resolved pairs, 420 resolved pair-house mappings और एक unresolved Mercury pair यथावत हैं। कोई public/production implementation approved नहीं।


## 8. 26.6 बुध-वेध — Nārada Saṃhitā scan-साक्ष्य

[विस्तृत शोध-नोट](./notes/2026-12-31-narada-samhita-chapter-12-mercury-vedha-source.md) में मुद्रित Nārada Saṃhitā, गोचराध्याय 12.4, p.101 / scan p.108 का पृष्ठ-चित्र देखा गया। संस्कृत पाद में अन्त्य-पाठ 12वें वेध का स्वतंत्र समर्थन करता है; साथ की हिन्दी टीका बुध के शुभ 2/4/6/8/10/11 स्थान और चन्द्रमा-अपवाद का आशय देती है। मगर उसी टीका की वेध-सूची में ५।३।९।१।७।८।१२ सात पद हैं; इसे बिना explanation छह पदों में normalize नहीं किया गया।

उपलब्ध e-Bharati प्रति के शीर्षक-पृष्ठ पर संवत् 1963 / शक 1828 अंकित है; Wikimedia Commons और NDLI 1906 date metadata देते हैं। *Muhūrta Cintāmaṇi* fifth-edition (1945) title page राम दैवज्ञ को मूल लेखक, गोविन्द को Pīyūṣadhārā टीकाकार और नारायण राम आचार्य को editor/reviser दिखाता है।

यह 11→12 को traditional/parallel Vedha pairing के रूप में बहुत मजबूत बनाता है, पर Phaladīpikā 26.6 के printed प्राप्ति और 1.15 glossary को emend नहीं करता। अतः MVP में छठा बुध-pair अभी लागू नहीं होगा।


## 31 दिसम्बर 2026 — Nārada gloss count evidence qualification

Gemini की नवीन 300-DPI crop रिपोर्ट छह संख्याएँ `5,3,9,1,8,12` बताती है; पूर्व OCR/search transcription सात `5,3,9,1,7,8,12` देता था। Crop इस सत्र में स्वतंत्र रूप से नहीं खुला, इसलिए अतिरिक्त `7` को resolved न मानें; scan-vs-OCR discrepancy खुली है। 1783 manuscript `MS_00000312` का catalogue metadata corroborated, पर folio scan और Gochar 12.4 text उपलब्ध नहीं। Mercury 11→12 traditional pair strongly supported; Phaladīpikā 26.6 remains unresolved and not executable. See `notes/2026-12-31-narada-samhita-scan-collation-followup.md`।

## 31 दिसम्बर 2026 — Nārada scan correction और manuscript review

Nārada Saṃhitā printed p.101 / scan p.108 की page-image पर हिन्दी gloss की सूची छह values `5,3,9,1,8,12` है। OCR में आया अतिरिक्त `7` मूल मुद्रण में नहीं है और rejected OCR error है। MS_00000312 की 48-page scan PDF उपलब्ध है और प्रारम्भिक पृष्ठ समीक्षा हुई; `गोचरमार्ग` जैसा पाठ-संकेत मिला, लेकिन exact Mercury Vedha/12.4-equivalent passage अभी पहचाना नहीं गया। Manuscript-level corroboration अभी स्थापित नहीं; कारण scan unavailability नहीं, passage identification बाकी होना है। Mercury 11→12 traditional pairing strong; Phaladīpikā 26.6 authorial reading unresolved और executable fixture से बाहर। नया note: `notes/2026-12-31-ms-00000312-folio-scan-review.md`।



## 31 दिसम्बर 2026 — MS_00000312 का pre-print Nārada manuscript witness

Gemini की नई scan-collation report MS_00000312, reported folio 16 / PDF page-index 17 में बुध-वेध 12.4 का पाठ देती है: अंतिम वेध-पद `अंत्य` (12) और Moon-exclusion `अविधुभिः`; manuscript का अंतिम colophon Śaka 1705 / Śobhakṛt कहता है। इससे Nārada tradition का बुध 11→12 वेध manuscript-level पर strongly corroborated है। Manuscript में preceding series से `त्रि` (3) reported missing है; contents index Gocharādhya item 16 दिखाता है जबकि chapter-ending formula 12 कहता है; ये variants / numbering open हैं। Shared Gochar text printed Nārada witness से textual-family relation मजबूत करता है, पर direct descent या exact same recension अभी सिद्ध नहीं।

यह नया Nārada witness Phaladīpikā 26.6 को emend नहीं करता। Phaladīpikā का printed `प्राप्तिगैः` और उसका 1.15 glossary 11वें का समर्थन करते हैं; उसका authorial reading unresolved और sixth Mercury Vedha pair MVP/engine से बाहर रहे। विस्तृत note: `notes/2026-12-31-ms-00000312-gochar-adhyaya-mercury-vedha-collation.md`।


### Manuscript follow-up (31 Dec 2026)
Nārada MS_00000312 crop report adds a genuine reported scribal omission of `त्रि` in 12.4 and clarifies index 16 as folio locator versus chapter 12 colophon. Reported 13-verse order matches the printed Nārada chapter, with variants supporting shared textual tradition but not direct descent. Strong Nārada 11→12 corroboration does not settle Phaladīpikā 26.6; the latter remains unresolved and excluded from executable Vedha pairs. Crop-level palaeography is recorded as user/Gemini evidence, not independently re-certified in this session.

## 1 January 2027 — new evidence and diagnostic implementation
- Independently inspected [Ojha printed p.625](https://archive.org/download/in.ernet.dli.2015.292174/page/n625.jpg): the Sanskrit retains prāpti, while his printed numeric Hindi table explicitly gives Mercury 11→12. See [direct-image note](notes/2027-01-01-ojha-26-6-direct-image.md). Named traditional interpretation is additionally corroborated; the Phaladīpikā authorial reading and broader node policy are not resolved.
- Research prototype `fixtures/moon-vedha-research.mjs` now evaluates the 35 resolved pairs and four exceptions, with 1,008 subject placements and 2,520 other-graha blocker tests over 420 resolved pair placements; insufficient inputs never imply a clear result. Mercury 11 still reports insufficient evidence; unenlisted houses are not declared adverse. No public prediction, ephemeris/event validity implementation or production contract approved.
- Remaining gates: primary older manuscript/Grantha witnesses, safe Hindi editorial review, node/source policy, ephemeris/time contract and independent root/event tests, owner review and UI release authorization. Draft remains research-only.

### 1 January 2027 — pre-Sastri primary Grantha witness located and inspected
The 1922 Madras edition is now independently identified from its direct [title image, DLI 2015.486184 n1](https://archive.org/download/in.ernet.dli.2015.486184/page/n1.jpg). Direct [printed p.89 / n95 JPEG](https://archive.org/download/in.ernet.dli.2015.486184/page/n95.jpg) and the target crop establish the word prāpti-gai (प्राप्तिगै–) in Mercury 26.6; OCR is unusable for this Grantha print. Comparison with separately rendered Grantha word forms distinguishes prāpti from antya. This establishes the reading before the 1937 Devanagari edition, not a late typo, but does not prove an authorial archetype or settle the meaning against the independently verified later Hindi 11→12 table. The sixth pair remains absent from the executable baseline. [Detailed source/collation note](notes/2027-01-01-grantha-1922-26-6-direct-image.md).
