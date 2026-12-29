# OurHinduDharm — Research Index

> स्थिति: प्रारम्भिक केंद्रीय सूचकांक। यह उपलब्ध GitHub अभिलेखों और वर्तमान कार्य-संदर्भ से सत्यापित प्रविष्टियों का सूचक है; इसे सभी पुराने Gemini prompts/रिपोर्टों की पूर्ण सूची न माना जाए। जहाँ मूल रिपोर्ट, संस्करण-पृष्ठ या स्वतंत्र जाँच उपलब्ध नहीं है, वहाँ स्थिति स्पष्ट रूप से लंबित रखी गई है।

## साझा शोध एवं सत्यापन नीति

1. सार्वजनिक शास्त्रीय दावों का आधार मूल संस्कृत ग्रंथ, पारम्परिक टीका और निबन्ध-ग्रंथ होंगे।
2. Gemini से प्राप्त निष्कर्ष शोध-सहायक सामग्री हैं; मूल पाठ/विश्वसनीय संस्करण और प्रसंग से स्वतंत्र जाँच के बिना उन्हें अंतिम प्रमाण न मानें।
3. आधुनिक पंचांग, वेबसाइट, सोशल मीडिया, शोध-पत्र और शैक्षणिक सामग्री तुलनात्मक/तकनीकी QA के लिए उपयोग हो सकती है; इन्हें अपने-आप शास्त्रीय प्रमाण न बनाया जाए।
4. समान पाठ की पुनरावृत्ति करने वाले परवर्ती ग्रंथों को स्वतंत्र प्रमाण न गिनें; जहाँ सम्भव हो स्रोत-वंशावली लिखें।
5. शोध-नोट, production नियम और UI परिवर्तन अलग रखें। किसी अनिर्णीत नियम को अनुमान से कोड में लागू न करें।
6. हर नई रिपोर्ट को विषय, prompt/report पहचान, मूल स्रोत, सत्यापन स्थिति, खुले प्रश्न, GitHub स्थान और implementation status सहित दर्ज करें।

## सत्यापित GitHub अभिलेख

| विषय | दर्ज कार्य | GitHub स्थान | वर्तमान स्थिति |
|---|---|---|---|
| शुभ मुहूर्त — गतिविधि एवं श्रेणी सूची | सात मुख्य शुभ-मुहूर्त श्रेणियाँ, गतिविधि-सूची, स्रोत/परीक्षण रजिस्टर, चरणबद्ध प्रकाशन नीति; कृषि अलग कार्यधारा | [PR #1174](https://github.com/OurHinduDharm/Panchang/pull/1174) | Merged. दस्तावेज़/रिसर्च रजिस्टर; नई गतिविधियाँ स्वतः production में स्वीकृत नहीं। |
| भद्रा — प्राथमिक ग्रंथ एवं पाठ-वंशावली | बृहत्संहिता, मुहूर्तचिन्तामणि, मुहूर्तगणपति, मुहूर्तमार्तण्ड, धर्मसिन्धु/निर्णयसिन्धु आदि पर स्रोत-स्थिति और पाठ-भेद | [PR #1191](https://github.com/OurHinduDharm/Panchang/pull/1191), `docs/research/bhadra/RESEARCH-LOG.md` | Merged. कई दावे अभी संस्करण/पृष्ठ सत्यापन के अधीन। |
| भद्रा — आधुनिक पंचांग तुलना | अवधि, समय-अंतर, मुख-पुच्छ प्रदर्शन, निवास-परिवर्तन और सोशल-मीडिया दावों का तुलनात्मक सर्वेक्षण | [PR #1191](https://github.com/OurHinduDharm/Panchang/pull/1191) | Merged as internal comparison. उपयोगकर्ता-प्रदत्त सर्वेक्षण; सभी स्रोतों का स्वतंत्र पुनःपरीक्षण पूर्ण नहीं। |
| भद्रा — मुहूर्त परिहार policy | दैनिक पंचांग display यथावत; मुहूर्त इंजन में दिन/रात्रि परिहार conditional, निवास unknown; रत्नमाला पुच्छ लागू नहीं | [PR #1192](https://github.com/OurHinduDharm/Panchang/pull/1192) | Merged; PR workflows और regression suite सफल। |
| भद्रा — रत्नमाला पुच्छ | पीयूषधारा पृ. 36–37 (डिजिटल पृ. 52–53): `समस्तकार्येषु` वचन, व्यवहारसमुच्चय उद्धरण, याम/प्रहर क्रम और अलग 30-नाड़ी अंग-सारणी | [PR #1174](https://github.com/OurHinduDharm/Panchang/pull/1174), [PR #1191](https://github.com/OurHinduDharm/Panchang/pull/1191), [PR #1198](https://github.com/OurHinduDharm/Panchang/pull/1198) | पुच्छ का शुभत्व पाठ-स्तर पर दर्ज; याम-अवधि और partial overlap unresolved, production में लागू नहीं। |
| भद्रा — रत्नमाला 2026–2040 case-level audit | प्रत्येक unique विष्टि-अंतराल के लिए T/8 मॉडल के मुख/पुच्छ overlap की CSV/JSON जाँच | [Audit method and verified results](../../research/bhadra/ratnamala-partial-overlap-audit-2026-12-30.md), `scripts/audit-ratnamala-bhadra-overlaps.mjs` | CI: 1,484 unique (1,221 complete / 263 partial), 2,231 civil-day observations; legacy 2,224 / 1,992 / 232 mismatch दर्ज, शास्त्रीय सीमाएँ unresolved। |
| भद्रा — रत्नमाला अवधि-विकल्प sensitivity | T/8 अनुपातिक, T/8 प्रहर + स्थिर 5/3 घटी, तथा स्थिर 7.5 घटी प्रहर की घटना-वार तुलना | [तीन गणितीय विकल्पों की तुलना](../../research/bhadra/ratnamala-duration-model-sensitivity-2026-12-30.md), sensitivity CSV/JSON in CI artifact | तुलना शोध-मात्र; T/8/7.5 घटी का शास्त्रीय निर्णय नहीं और runtime unchanged। |

## भद्रा शोध: प्रमुख खुले प्रश्न

- मुहूर्तचिन्तामणि 1.44 के दिन/रात्रि परिहार का अत्यावश्यकता-शर्त से सटीक सम्बन्ध और अलग अंग-पुच्छ मतों पर उसका दायरा।
- मुहूर्तचिन्तामणि 1.45 के स्वर्ग/पाताल निवास-वचन का सामान्य भद्रा-निषेध से समन्वय; मुहूर्तगणपति 6.24 के अलग मत को उसी में न मिलाना।
- रत्नमाला के आठ प्रहरों की वास्तविक अवधि और कटे हुए/आंशिक पुच्छ overlap का नियम।
- काश्यप तथा मुहूर्तगणपति की 30-नाड़ी अंग-सारणियों के पाठ और परम्परा-भेद।
- बृहत्संहिता के श्लोक-संख्या/संस्करण भेद और भट्टोत्पल-विवृति का सटीक मुद्रित संदर्भ।
- होलिका/श्रावणी/रक्षाबन्धन के लिए धर्मसिन्धु और निर्णयसिन्धु के पूर्ण मूल पाठ/पृष्ठ।
- आधुनिक पंचांगों के समय-अंतर के लिए exact seconds, ephemeris settings और upstream data की स्वतंत्र पुष्टि।

## अन्य शोध-धाराएँ — सूचीकरण की स्थिति

| शोध-धारा | अभी उपलब्ध जानकारी | अगला अभिलेखीय कदम |
|---|---|---|
| शुभ मुहूर्त के कर्म-विशिष्ट नियम | PR #1174 में गतिविधि-सूची और कुछ स्रोत-विशिष्ट निष्कर्ष दर्ज हैं; व्यापार/विपणि में MC 1.32 बनाम 2.17 का दायरा unresolved है। | प्रत्येक गतिविधि के मूल श्लोक, टीका, संस्करण-पृष्ठ, अपवाद, गणना-अनुकूलक और परीक्षण को अलग प्रविष्टि देना। |
| TKS Lab / पर्व-तिथि तुलना | पूर्व कार्य-संदर्भ में TKS festival data को reference material के रूप में सुरक्षित रखने का प्रस्ताव दर्ज है; उपलब्ध संदर्भ से पूर्ण डेटा-फाइल/सभी परिणाम GitHub में सहेजे होने की पुष्टि नहीं होती। | मूल डेटा/रिपोर्ट मिलने पर `data/references/` में स्रोत, पर्व, श्लोक/नियम, चुनी तिथि, वैकल्पिक तिथियाँ और निर्णय-कारण सहित दर्ज करना। |
| कृषि पंचांग / घाघ-भड्डरी कहावतें | यह अलग कृषि-पंचांग कार्यधारा है; इसे शुभ मुहूर्त की सात श्रेणियों में न मिलाएँ। | केवल मुहूर्त/बुवाई संकेत देने वाली चुनी कहावतें, स्रोत-स्थिति और अगला/पिछला संयोग नेविगेशन अलग अभिलेख में रखें। |
| अन्य पुराने Gemini prompts | इस सूचकांक के निर्माण के समय सभी अलग prompt conversations और उनके पूर्ण मूल उत्तर एक साथ उपलब्ध/सत्यापित नहीं थे। | नई रिपोर्ट या पुराने prompt का नाम/विषय मिलते ही उसी विषय की प्रविष्टि जोड़ें; अनुमान से पूर्णता घोषित न करें। |

## प्रत्येक नई Gemini रिपोर्ट के लिए अनिवार्य रिकॉर्ड

- Prompt/report का विषय और तारीख/चरण (यदि ज्ञात हो)।
- बताए गए मूल ग्रंथ, अध्याय/श्लोक, संस्करण, संपादक, प्रकाशक और मुद्रित पृष्ठ।
- प्रत्यक्ष उपलब्ध मूल पाठ/स्कैन तथा स्वतंत्र सत्यापन की स्थिति।
- टीका/निबन्ध का अन्वय और कर्म-विशिष्ट प्रसंग।
- विरोधी पाठ/मत और स्रोत-वंशावली।
- आधुनिक तुलनात्मक स्रोत अलग चिह्नित।
- निष्कर्ष: `verified`, `partially-verified`, `unverified`, या `rejected`।
- खुले प्रश्न और production पर प्रभाव: `no-change`, `research-only`, `candidate`, या अलग परीक्षण-सहित implementation PR।

## अद्यतन नियम

इस फाइल को हर नए शोध PR में संबंधित प्रविष्टि/लिंक के साथ अपडेट करें। केवल prompt पर चर्चा हो जाने से उसे completed न लिखें। Merged documentation, verified primary-text claim और production implementation — ये तीन अलग अवस्थाएँ हैं।

## 28 दिसम्बर 2026 — repository-wide शोध सूचीकरण विस्तार

मुख्य शाखा की recursive file-tree जाँच में नीचे दिए गए अतिरिक्त शोध-अभिलेख मिले। ये फाइलें पहले से repository में थीं; इस सूचकांक में अब उनका विषय और सत्यापन-सीमा भी दर्ज की जा रही है।

### कृषि पंचांग और Gemini चरण-3

| शोध अभिलेख | विषय/निष्कर्ष | स्थिति |
|---|---|---|
| [agriculture-gemini-audit-2026-12-26.md](../../research/agriculture-gemini-audit-2026-12-26.md) | Gemini के कृषि-पाराशर दावों का संस्करण/श्लोक-संख्या ऑडिट; 2002 पाण्डेय संस्करण में कृषिखण्ड 97–100, 132–133, 134–135, 161–163; कुछ Gemini उद्धरण source mismatch; घाघ-भड्डरी स्कैन सत्यापन लंबित। | शोध-ऑडिट मौजूद; सभी कहावतों के मूल स्कैन-पृष्ठ अभी प्रमाणित नहीं। |
| [agriculture-phase3-review-2026-12-26.md](../../research/agriculture-phase3-review-2026-12-26.md) | Gemini के krishi-panchang-final-phase3.md और krishi-panchang-muhurta-v3.json की समीक्षा; सात गतिविधियों का पृथक्करण; पुराने source profiles का पुनःउपयोग; संस्करण क्रमांकन और unresolved नियम। | समीक्षा मौजूद; Gemini JSON को सीधे production data मानने की अनुमति नहीं। |
| [agriculture-muhurta.md](../../research/agriculture-muhurta.md) | कृषि मुहूर्त के स्रोत-आधारित नियम/कार्यधारा। | मौजूदा शोध दस्तावेज़; प्रत्येक rule का स्रोत-विशिष्ट status उसके मूल रिकॉर्ड से पढ़ें। |
| [agriculture-source-profiles.md](../../research/agriculture-source-profiles.md) | कृषि-पाराशर, अग्निपुराण, मुहूर्तचिन्तामणि आदि के गतिविधि-विशिष्ट source profiles। | मौजूदा profiles; pending पाठ/शर्तों को verified न मानें। |

**कृषि के लिए सुरक्षित निष्कर्ष:** कृषि-पाराशर 2002 संस्करण के 132–133 कटाई/मुष्टि-संग्रहण, 134–135 मेधि स्थापना, 161–162 धान्यस्थापन और 163 मंत्र अलग रिकॉर्ड हैं। इन्हें एक नियम न बनाएं। घाघ–भड्डरी के GH-001–015 के लिए 1931 स्कैन का प्रत्यक्ष पृष्ठ-पाठ अभी शेष है। UNSPECIFIED पंचांग आधार वाले लोकवाक्य को स्वतः सूर्य/चन्द्र नक्षत्र न दें। लोकमत, सांस्कृतिक अभ्यास, शास्त्रीय मुहूर्त और आधुनिक कृषि सलाह अलग वर्ग रहें।

### शुभ मुहूर्त — अतिरिक्त स्रोत ऑडिट

| शोध अभिलेख | विषय/निष्कर्ष | स्थिति |
|---|---|---|
| [shubh-muhurta-category-roadmap.md](../../research/shubh-muhurta-category-roadmap.md) | सात शुभ मुहूर्त श्रेणियों के लिए गतिविधि-विस्तार और चरणबद्ध roadmap। | PR #1174 के category inventory के साथ पढ़ें; यह अपने-आप public approval नहीं। |
| [shubh-muhurta-evidence-register.md](../../research/shubh-muhurta-evidence-register.md) | गतिविधि-विशिष्ट शास्त्रीय साक्ष्य/विश्वसनीयता रजिस्टर। | प्रत्येक प्रविष्टि का अपना evidence status लागू होगा। |
| [shubh-muhurta-consolidated-source-decisions-2026-12-29.md](../../research/shubh-muhurta-consolidated-source-decisions-2026-12-29.md) | MC अध्याय 1 दोष-ऑडिट, भद्रा काश्यप बनाम रत्नमाला, व्यापार 2.16–2.17 और नारद/मानसार/धर्मसिन्धु गृहप्रवेश का समेकित निर्णय। | शोध-समेकन; Ratnamala clipping, विपणि चन्द्र-विरोध, मानसार उभयोः और गृहप्रवेश के पूर्ण operational gates unresolved; कोई public approval नहीं। |
| [shubh-muhurta-griha-pravesha-source-audit.md](../../research/shubh-muhurta-griha-pravesha-source-audit.md) | गृहप्रवेश के स्रोत-ऑडिट और तीन प्रकारों के fail-closed आन्तरिक adapter का निर्णय। | अपूर्व/सुपूर्व/द्वन्द्वाभय अलग; unresolved नियम pending; कोई public approval नहीं। [Implementation record](../../research/shubh-muhurta-griha-pravesha-implementation-2026-12-28.md). |
| [shubh-muhurta-griha-pravesha-implementation-2026-12-28.md](../../research/shubh-muhurta-griha-pravesha-implementation-2026-12-28.md) | तीन स्वतंत्र गृहप्रवेश प्रकारों के internal rule adapter, लागू/लंबित शर्तें और fail-closed व्यवहार। | Internal engine only; public selector/allowlist unchanged. |
| [shubh-muhurta-griha-pravesha-gemini-audit-2026-12-28.md](../../research/shubh-muhurta-griha-pravesha-gemini-audit-2026-12-28.md) | धर्मसिन्धु, मानसार और नारदपुराण के Gemini स्रोत-दावों का पुनः परीक्षण। | आगे मिले scan locators और पाठांतर अब scan-collation addendum में दर्ज; कोई नियम production-approved नहीं। [PR #1200](https://github.com/OurHinduDharm/Panchang/pull/1200) merged. |
| [shubh-muhurta-griha-pravesha-ocr-supplement-2026-12-28.md](../../research/shubh-muhurta-griha-pravesha-ocr-supplement-2026-12-28.md) | मानसार Vol. III और नारदपुराण के प्रारम्भिक OCR/page locator चरणों का ऐतिहासिक पूरक; बाद में scan locator अद्यतन। | नवीनतम page/leaf mapping scan-collation addendum में; कठिन पाठ और अर्थ pending; कोई production नियम नहीं। |
| [shubh-muhurta-griha-pravesha-scan-collation-2026-12-28.md](../../research/shubh-muhurta-griha-pravesha-scan-collation-2026-12-28.md) | धर्मसिन्धु 1888 §135/136, मानसार 37 तथा नारदपुराण 1.56.713–720 के printed page/Archive leaf locators और रिपोर्टेड पाठ-मिलान। | धर्मसिन्धु वृष-वास्तु/घटचक्र अलग; मानसार उभयोः unresolved; नारद हिमांशुना/द्वियांशुना पाठांतर निर्णायक रूप से सुलझना बाकी; production unchanged. |
| [shubh-muhurta-primary-source-audit-mc132-mc144.md](../../research/shubh-muhurta-primary-source-audit-mc132-mc144.md) | मुहूर्तचिन्तामणि 1.32 और 1.44 के प्राथमिक स्रोत/टीका का परीक्षण। | MC 1.32 के सामान्य दोष बनाम 2.17 के विपणि निर्देश का दायरा unresolved; भद्रा निष्कर्ष PR #1191/#1192 से जुड़ता है। |
| [shubh-muhurta-gemini-response-audit-2026-12-28.md](../../research/shubh-muhurta-gemini-response-audit-2026-12-28.md) | 1945 पीयूषधारा के पृष्ठ 40–44 और 79–80 से Gemini उत्तर का पुनः परीक्षण। | MC 1.32–1.33 ग्रहण/उत्पात पाठ के कई दावे स्पष्ट; विपणि-चन्द्र लग्न विरोध और भद्रा-पुच्छ गणना अभी unresolved। [PR #1196](https://github.com/OurHinduDharm/Panchang/pull/1196) merged.
| [shubh-muhurta-eclipse-bhadra-vipani-audit-2026-12-28.md](../../research/shubh-muhurta-eclipse-bhadra-vipani-audit-2026-12-28.md) | ग्रहण के आचार्य-मत, MC 1.44–1.45 भद्रा-पुच्छ और MC 1.32/2.17 विपणि-विरोध पर नई रिपोर्ट का परीक्षण। | उद्धरणों की edition/page/attribution जाँच शेष; अलग मतों को universal profile न मानें; कोई production बदलाव नहीं। [PR #1202](https://github.com/OurHinduDharm/Panchang/pull/1202) merged.
| [shubh-muhurta-source-audit-2026-12.md](../../research/shubh-muhurta-source-audit-2026-12.md) | दिसम्बर 2026 का विस्तृत स्रोत ऑडिट। | संबंधित दावे के स्तर पर ही उपयोग करें; केवल शोध-फाइल में होने से runtime approval नहीं मिलता। |

### पर्व-तिथि, पंचांग मिलान और अन्य शोध

| शोध अभिलेख | विषय/निष्कर्ष | स्थिति |
|---|---|---|
| [2026-festival-catalog-integrity-audit.md](../../data/references/2026-festival-catalog-integrity-audit.md) | 2026 पर्व सूची की integrity जाँच। | reference audit; exact मुहूर्त/पारण की स्वीकृति अलग है। |
| [2027-festival-source-crosscheck.md](../../data/references/2027-festival-source-crosscheck.md), [2028-festival-source-crosscheck.md](../../data/references/2028-festival-source-crosscheck.md), [2029-2030-festival-source-crosscheck.md](../../data/references/2029-2030-festival-source-crosscheck.md) | 2027–2030 पर्व तिथियों का वार्षिक/समर्पित स्रोत मिलान। | फाइलों में दी गई approval scope तक; अनजाँचे exact muhurta/parana को स्वीकृत न मानें। |
| [yugadi-maharatri-drik-crosscheck.md](../../data/references/yugadi-maharatri-drik-crosscheck.md) | चार युगादि दिवस और महारात्रि के शास्त्रीय/Drik cross-check; पिथौरागढ़ 2026–2030 तिथियाँ। | local date set और वैकल्पिक परंपरा अलग दर्ज; संस्कृत मूल का प्रत्यक्ष संस्करण-पृष्ठ सत्यापन जहाँ लंबित है, वहीं लंबित। |
| [DRIK-GANITA-TIME-SEPARATION.md](../../research/DRIK-GANITA-TIME-SEPARATION.md) | दृक्-गणित, समय और स्थान-आधारित परिणामों का पृथक्करण। | तकनीकी/reference शोध; इसे शास्त्रीय प्रमाण न कहें। |
| [FREE-ASTRONOMY-ENGINE-LICENSE-AND-TARA-BOUNDARY-RESEARCH.md](../../docs/FREE-ASTRONOMY-ENGINE-LICENSE-AND-TARA-BOUNDARY-RESEARCH.md) | Guru/Shukra/Agastya समय के लिए मुक्त astronomy stack, license boundary और local horizon validation। | तकनीकी शोध; छोटे holdout और प्रतिनिधि coordinates की सीमाएँ दस्तावेज़ में स्पष्ट हैं। |
| [2027-navratri-local-closeout.md](../../research/2027-navratri-local-closeout.md) | 2027 नवरात्र स्थानीय closeout। | विषय-विशिष्ट closeout; अन्य वर्षों/स्थानों पर स्वतः लागू नहीं। |

### TKS Lab और Vrat Parichay — वास्तविक स्थिति

- TKS Lab (https://tksephemeris.com/tks-lab) से उपयोगकर्ता द्वारा साझा किए गए उदाहरण: मत्स्य जयन्ती (21 मार्च 2026), लक्ष्मी पंचमी (23 मार्च 2026), कामदा एकादशी (29 मार्च 2026)। उदाहरणों में तिथि, संस्कृत/स्रोत पंक्तियाँ, चुना गया नियम, profile, interval और candidate scoring जैसे fields थे।
- इन रिकॉर्डों को पूर्ण TKS dataset या स्वतंत्र रूप से सत्यापित शास्त्रीय प्रमाण नहीं मानना है। पुराने संदर्भ में उपयोगकर्ता ने उपलब्ध TKS details को reference file में सुरक्षित रखने की सहमति दी थी, लेकिन मौजूदा repository tree में कोई स्पष्ट tks-comparison.md नहीं मिला। इसलिए TKS data को “GitHub में पूरा दर्ज” नहीं कहा जा सकता।
- Gita Press की व्रत परिचय पुस्तक का Archive.org PDF संदर्भ पहले साझा हुआ था: https://archive.org/details/610-vrat-parichay । पहले दिया गया raw-text संदर्भ data/vrat-parichay.txt उस समय खाली बताया गया था; वर्तमान repository tree में भी उस path की फ़ाइल नहीं मिली। पुस्तक से कोई श्लोक/विवरण बिना मूल PDF पृष्ठ जाँचे न जोड़ें।
- अगला कदम: TKS के प्रत्येक उपलब्ध पर्व रिकॉर्ड को अलग-अलग capture करें—पर्व/वर्ष/profile, exact Sanskrit line और उसका ग्रंथ/पृष्ठ, tithi/interval, चुनी तिथि, सभी candidates और चयन-कारण। अनुपलब्ध field खाली/unknown रहे; अनुमान न भरें। व्रत परिचय के लिए PDF पृष्ठ और उद्धरण का प्रत्यक्ष मिलान अलग रखें।

### पुराने Gemini prompts का हिसाब — क्या मिला, क्या नहीं

- **मिला और repository में audit के रूप में दर्ज:** कृषि Gemini Phase-3 JSON/Markdown की समीक्षा और 26 दिसम्बर 2026 का स्वतंत्र कृषि-पाराशर/लोकमत ऑडिट।
- **दर्ज, लेकिन सभी मूल prompt responses का पूर्ण archive नहीं:** शुभ मुहूर्त गतिविधि-सूची, स्रोत-ऑडिट, गृहप्रवेश, MC 1.32/1.44, और भद्रा के चरणबद्ध शोध।
- **केवल संदर्भ/उदाहरण उपलब्ध, पूर्ण dataset नहीं:** TKS Lab के तीन पर्व उदाहरण।
- **मूल सामग्री/पृष्ठ के बिना अधूरा:** व्रत परिचय का पूर्ण text extraction; GH-001–015 के मूल 1931 scan pages; कुछ कृषि-पाराशर/काश्यपीय/सुरपाल दावों के संस्करण-पृष्ठ।
- **सीमा:** पुराने ChatGPT/Gemini conversations के सभी prompt bodies और सभी Gemini output attachments का complete export उपलब्ध नहीं था। इसलिए यह repository audit है, पूर्ण conversation archive नहीं।

## अतिरिक्त repository शोध-क्षेत्र — Gemini attribution सत्यापित नहीं

नीचे की फाइलें repository में मौजूद हैं और शोध/तकनीकी निर्णय दर्ज करती हैं। उपलब्ध conversation evidence से इन्हें Gemini द्वारा उत्पन्न बताना सुरक्षित नहीं है; इसलिए इन्हें “repository research” के रूप में सूचीबद्ध किया गया है, Gemini prompt completion के रूप में नहीं।

| क्षेत्र | मौजूद अभिलेख | विषय/सीमा |
|---|---|---|
| अगस्ता अर्घ्य एवं दृश्यता | [traditional-arghya-source-provenance-audit.md](../../research/agastya/traditional-arghya-source-provenance-audit.md), [latitude-depression-audit.md](../../research/agastya/latitude-depression-audit.md), [traditional-decision-2026-11-28.md](../../research/agastya/traditional-decision-2026-11-28.md) | पारम्परिक अर्घ्य निर्णय, स्रोत-वंशावली और latitude/depression audit अलग हैं; astronomical visibility को शास्त्रीय विधान का विकल्प न बनाएं। |
| करण कुतूहल | [karana-kutuhula-udaya-asta-formula-audit.md](../../research/karana-kutuhula-udaya-asta-formula-audit.md) | उदय/अस्त सूत्रों का audit; इसे बिना स्रोत/गणना सत्यापन के अन्य सिद्धान्तों पर सामान्यीकृत न करें। |
| महापात | [event-definition-and-validation.md](../../research/paatadhikar/event-definition-and-validation.md), [independent-contact-audit.md](../../research/paatadhikar/independent-contact-audit.md), [drik-style-mahapat-method.md](../../research/paatadhikar/drik-style-mahapat-method.md), [taraprasad-reference-audit.md](../../research/paatadhikar/taraprasad-reference-audit.md) | घटना-परिभाषा, contact convention, गणना और स्रोत-मिलान अलग-अलग दर्ज हैं; तारीख़/समय तभी स्वीकारें जब चुनी परिभाषा स्पष्ट हो। |
| मन्वादि/युगादि | [manvadi-yugadi-shastra-decisions-2026-11-30.md](../../research/manvadi-yugadi-shastra-decisions-2026-11-30.md), [manvadi-yugadi-shastric-review-2026-11-27.md](../../research/manvadi-yugadi-shastric-review-2026-11-27.md), [krishna-manvadi-primary-witness-matrix-2026-11-30.md](../../research/krishna-manvadi-primary-witness-matrix-2026-11-30.md), [manvadi-annual-backtest-2026-2031.md](../../research/manvadi-annual-backtest-2026-2031.md) | शास्त्रीय निर्णय, primary-witness matrix और annual backtest अलग हैं; गणना परीक्षण किसी शास्त्रीय मत को अपने-आप प्रमाणित नहीं करता। |
| चतुर्मास/अधिकमास | [chaturmas-2027-2028-release-review.md](../../research/chaturmas-2027-2028-release-review.md), [chaturmas-adhika-month-review-2031.md](../../research/chaturmas-adhika-month-review-2031.md) | वर्ष-विशिष्ट release/review records; अलग वर्ष और परम्परा के लिए पुनःजाँच आवश्यक। |
| एकादशी/द्वादशी एवं मासिक व्रत | [ekadashi-trisprisha-sunrise-cycle.md](../../research/ekadashi-trisprisha-sunrise-cycle.md), [krishna-padmanabha-dwadashi-scope-decision.md](../../research/krishna-padmanabha-dwadashi-scope-decision.md), [siddha-tithi-special-observances-review.md](../../data/references/siddha-tithi-special-observances-review.md), [ohd-dwadashi annual review JSON files](../../data/references/) | तिथि-सीमा, त्रिस्पृशा, विशेष व्रत और वर्षवार समीक्षा अलग रखें; JSON review का अर्थ सभी स्थानीय/परम्परागत स्थितियों की सार्वभौम स्वीकृति नहीं। |
| चन्द्रदर्शन/संकष्टी/प्रदोष/मासिक observances | [chandra-darshan-shastriya-decision.md](../../research/chandra-darshan-shastriya-decision.md), [sankashti-both-moonrise-audit.md](../../research/sankashti-both-moonrise-audit.md), [pradosha-decision-rules.md](../../research/pradosha-decision-rules.md), [monthly-purnima-decision.md](../../research/monthly-purnima-decision.md) | पर्व-विशिष्ट निर्णय और स्थानीय चन्द्रोदय/प्रदोष गणना के records; दूसरे पर्व पर नियम स्वतः न ले जाएँ। |
| तारा/ग्रह दृश्यता एवं दृक्-गणित | [drik-ganita-time-separation.mjs](../../research/drik-ganita-time-separation.mjs), [drik-local-visibility-formula.md](../../research/drik-local-visibility-formula.md), [ss-ch9-classical-visibility-almora-ramnagar-2018-2027.json](../../research/ss-ch9-classical-visibility-almora-ramnagar-2018-2027.json), [printed-panchang-guru-shukra-agastya-2019-2026.json](../../research/printed-panchang-guru-shukra-agastya-2019-2026.json) | स्थानीय दृश्यता, पारम्परिक सीमाएँ और printed Panchang comparisons; empirical fit को सार्वभौम शास्त्रीय नियम न मानें। |
| अन्य पर्व-विशिष्ट निर्णय | [pitri-paksha-aparahna.md](../../research/pitri-paksha-aparahna.md), [shivaratri-nishita-reference-review.md](../../research/shivaratri-nishita-reference-review.md), [parashurama-jayanti-multiyear-audit.md](../../research/parashurama-jayanti-multiyear-audit.md), [vinayaka-madhyahna-review.md](../../research/vinayaka-madhyahna-review.md), [matangi-jayanti-window-review.md](../../research/matangi-jayanti-window-review.md) | प्रत्येक पर्व का अपना शास्त्रीय/काल-निर्णय; इन्हें एक सामान्य नियम-समूह न मानें। |

### Conversation-only या attribution-अस्पष्ट काम

- अक्टूबर 2026 का TKS Lab काम तीन पर्वों के उदाहरणों और capture format तक ज्ञात है; पूर्ण dataset repository में नहीं मिला।
- अक्टूबर 2026 का Gemini/Blogger CSS audit (date-column width और grid wrapping) conversation में दर्ज है, लेकिन उस समय कोई GitHub/live change नहीं किया गया था। यह Panchang shastric research नहीं है; इसलिए इसे ऊपर की शास्त्रीय शोध-सूची में शामिल नहीं किया गया।
- पुराने hardcopy Panchang review JSON के लिए अलग `data/reviewed/` folder का प्रस्ताव conversation में था; उपलब्ध evidence से यह पुष्टि नहीं होती कि वह proposal Gemini research output था।
- ऊपर सूचीबद्ध अन्य repository files का Gemini attribution तब तक “unknown” रहेगा जब तक मूल prompt/report या स्पष्ट conversation record न मिले।
