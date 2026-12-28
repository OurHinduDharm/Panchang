# गृहप्रवेश — तीन स्वतंत्र प्रकारों का आन्तरिक rule adapter

तिथि: 2026-12-28  
स्थिति: **आन्तरिक शोध/गणना adapter; सार्वजनिक मुहूर्त नहीं।**  
कोड: `muhurta-engine/griha-pravesha.mjs`

## उद्देश्य

पुराने `grihapraveshaNew` और `grihapraveshaRestored` identifiers में सुपूर्व और द्वन्द्वाभय एक ही restored mode में मिल रहे थे। यह शास्त्रीय तीन-प्रकार वर्गीकरण के विपरीत था। अब engine में तीन स्पष्ट activity identifiers हैं:

| Identifier | हिन्दी प्रकार | आवश्यक पुष्टि |
|---|---|---|
| `grihapraveshaApoorva` | अपूर्व — नवीन गृह में प्रथम प्रवेश | activity चयन ही पर्याप्त |
| `grihapraveshaSupoorva` | सुपूर्व — यात्रा से लौटकर प्रवेश | `journeyReturnConfirmed: true`; कालशुद्धि पर Vasistha/Narada में स्पष्ट चयन |
| `grihapraveshaDvandvabhaya` | द्वन्द्वाभय — आपदा से क्षतिग्रस्त गृह के पुनर्निर्माण/पुनर्स्थापन के बाद प्रवेश | `restorationConfirmed: true` और वास्तविक आपदा का कारण |

साधारण renovation को द्वन्द्वाभय नहीं माना जाता। नववधूप्रवेश तीन मुख्य प्रकारों से अलग है और इस adapter में शामिल नहीं।

## लागू किए गए सीमित नियम

1. **तीनों प्रकार:** मुहूर्तचिन्तामणि अध्याय 13 के वसिष्ठ-वचन में स्पष्ट त्रिविध-दायरे वाले रिक्ता तिथि और अमावस्या निषेध लागू किए गए हैं।
2. **तीनों प्रकार:** पंचांगशुद्धि, सुलग्न और वास्तुपूजा को आवश्यक सिद्धान्त/ritual metadata के रूप में रखा गया है। वास्तुपूजा स्वयं गणना-फिल्टर नहीं।
3. **अपूर्व:** MC 13.1 के पहले से दर्ज नवीन-गृह profile के अनुसार माघ, फाल्गुन, वैशाख, ज्येष्ठ lunar months और उत्तरायण जाँचे जाते हैं। गुरु/शुक्र की दृश्यता (clear phase) भी अपेक्षित है। अन्य कालदोष—बाल्य, वार्धक्य, सिंहस्थ/मकरस्थ गुरु, लुप्तसंवत्सर आदि—अभी pending हैं।
4. **सुपूर्व:** वसिष्ठ कालशुद्धि-छूट देते हैं, जबकि नारद का मत कालशुद्धि अपेक्षित मानता है। कोई default नहीं: caller को `kalashuddhiTradition: "vasistha" | "narada"` चुनना होगा। नारद विकल्प पर गुरु/शुक्र phase जाँचा जाता है; वसिष्ठ विकल्प पर यह छूट दर्ज होती है। MC 11.106 का मूल प्रसंग विजययात्रा से लौटे राजा का है; सामान्य व्यक्ति पर विस्तार अभी pending है।
5. **द्वन्द्वाभय:** केवल अग्नि, अतिवृष्टि/जलप्लावन या राजकोप जैसे वास्तविक उपद्रव से क्षतिग्रस्त और पुनर्स्थापित गृह के लिए mode स्वीकार है। वसिष्ठानुसार कालशुद्धि-छूट और गुरु/शुक्र/अन्य निर्दिष्ट कालदोषों की छूट profile में दर्ज है। सामान्य renovation अस्वीकृत है।

## जानबूझकर लागू नहीं किए गए नियम

- द्वार-दिशा के अनुसार तिथि/नक्षत्र/सूर्यचक्र।
- कलशचक्र के फल।
- चन्द्रमा का 1/6/8/12 भाव, जन्मलग्न/जन्मराशि से अष्टम, भाव 4/8 शुद्धि।
- चरांश/नवांश और कठिन वसिष्ठ पदों की अनुमानित व्याख्या।
- क्रूरग्रहाधिष्ठित या विद्ध नक्षत्र का निषेध — algorithm अभी परिभाषित नहीं।
- धर्मसिन्धु 26.27–28 के OCR नियमों को MC में मिलाकर कोई संयुक्त सूची।
- मानसार 37 के `उभयोः स्थिरराशौ` को लग्न-चन्द्र या किसी दूसरी जोड़ी का अर्थ देना।
- नारदपुराण 56.718 के 6/8/12 चन्द्रस्थान को scan-matched मानना।

इन शर्तों के लिए module `pending` और `missing` देता है; मनमाने निषेध या शुभता नहीं बनाता।

## Fail-closed व्यवहार

- हर row में `griha-pravesha-rule-set-not-yet-public-approved` missing रहता है।
- इसलिए engine कोई `matched` interval या शुभ window नहीं देता; परिणाम unresolved/partial रहता है।
- इन तीन identifiers को `PUBLIC_MUHURTA_ACTIVITIES` में नहीं जोड़ा गया।
- Blogger page, public selector, public date feed और public calculation नहीं बदले।
- पुराने `entry.mjs` के unverified direction/kalasha/birth-house hard filters हटाए गए हैं।

## परीक्षण

- तीनों identifiers की अलग validation।
- सभी प्रकारों में रिक्ता/अमावस्या निषेध।
- अपूर्व के lunar month, उत्तरायण और गुरु-शुक्र phase।
- सुपूर्व में journey confirmation और Vasistha/Narada मतभेद।
- द्वन्द्वाभय में वास्तविक calamity confirmation, ordinary renovation rejection और कालशुद्धि-छूट।
- Engine integration: तीनों modes unresolved रहें, कोई legacy door/kalasha/birth-house hard filter न लगे।

**प्रकाशन निर्णय:** यह implementation शास्त्रीय वर्गीकरण और प्रमाणित सीमित शर्तों को code में संरक्षित करती है; पूर्ण गृहप्रवेश मुहूर्त उपलब्ध कराने या सार्वजनिक करने की अनुमति नहीं है।


## 2026-12-29 — अलग स्रोत-प्रोफाइल के रूप में धर्मसिन्धु और नारद के परीक्षण

नए code में धर्मसिन्धु 1888 §§135–136 और नारदपुराण 1.56.718 के checks को MC के तीन प्रकारों में स्वतः नहीं मिलाया गया है। उनका परिणाम प्रत्येक row में `profile.sourceChecks` के अंतर्गत diagnostic रूप में उपलब्ध है। Default व्यवहार में ये checks `failed` में नहीं जुड़ते; किसी स्रोत-परम्परा को चुनने पर ही संबंधित source-specific conditions `failed` में लागू होते हैं। किसी भी स्थिति में `griha-pravesha-rule-set-not-yet-public-approved` missing रहता है।

### 1. धर्मसिन्धु 1888

Internal request fields:
- `grihaEntrySourceProfile: "dharmasindhu1888"`
- `dharmasindhuVrishaVariant: "four-four-five" | "seven-eleven-ten"`

दोनों वृष-वास्तु विकल्प परस्पर वैकल्पिक हैं; एक साथ नहीं लगाए जाते।

- **4/4/5, 27 नक्षत्र:** सूर्य-नक्षत्र से प्रवेश-नक्षत्र तक inclusive दूरी 4–7, 15–18 या 23–27 होने पर चुना गया विकल्प उस cycle से excluded बताता है। यह §135.7 के `यद्वा` विकल्प और मुहूर्तमार्तण्ड 6.6 की टीका से लिया गया।
- **7/11/10, 28 नक्षत्र:** Abhijit को उत्तराषाढ़ा के बाद 22वाँ स्थान देकर cycle distance 1–7 और 19–28 को निषिद्ध समूह, 8–18 को इस cycle से not-excluded रखा गया। यह §135.6 के “सप्त / एकादश / दश” विभाजन का अलग विकल्प है।
- **घट/कुम्भ/कलश चक्र, 27 निरभिजित नक्षत्र:** सूर्य-नक्षत्र से प्रवेश-नक्षत्र की inclusive दूरी 1 = मुख/अग्निदाह, 2–5 = पूर्व/उद्वास-चिन्ता, 6–9 = दक्षिण/लाभ, 10–13 = पश्चिम/लक्ष्मीप्राप्ति, 14–17 = उत्तर/कलह, 18–21 = गर्भ/विनाश, 22–24 = गुदा/स्थिरता और 25–27 = कण्ठ/स्थिरता। पहले 5 और 14–21 excluded हैं। यह §136.4 के अलग प्रवेश-चक्र पर मुहूर्तमार्तण्ड की “मार्तण्डप्रिया” हिन्दी टीका और उत्तराखण्ड मुक्त विश्वविद्यालय के DVS-103 (2021), इकाई 1.5, printed pp.132–134 की व्याख्या से आया है। इसे वृष-वास्तु के साथ एक चक्र नहीं माना गया।

पहले दोनों checks के लिए cycle distance और blocked range code में स्पष्ट लौटते हैं। “Not excluded by this cycle” को शुभ मुहूर्त का प्रमाण नहीं माना जाता। §135.6 के 28-star विकल्प में Abhijit-indexing assumption और §136.4 की commentarial interpretation अभी source-review pending हैं।

### 2. नारदपुराण

Internal request field:
- `grihaEntrySourceProfile: "naradaPurana"`

56.718 के reported `हिमांशुना` पाठ के आधार पर लग्न से 1, 12, 8 और 6 भावों में चन्द्रमा होने को candidate exclusion के रूप में जोड़ा गया। वैकल्पिक transcription `द्वियांशुना` और मूल scan-reading की finality लंबित है। इसीलिए default में यह केवल diagnostic है; चुने जाने पर ही `narada-moon-house-<भाव>` failed condition बनता है। अन्य ग्रहों के `त्रिकोणकेन्द्र` तथा `त्र्यायारिग` placement को अभी code नहीं किया गया है।

### 3. अभी भी लागू सुरक्षा सीमाएँ

- Source profile न चुनने पर धर्मसिन्धु/नारद checks सिर्फ diagnostic रहते हैं।
- धर्मसिन्धु चुनने पर भी एक ही वृष-वास्तु विकल्प स्पष्ट चुनना होगा; अज्ञात variant पर result missing रहता है।
- किसी cycle से not-excluded होना शुभता का प्रमाण नहीं।
- मानसार 37.3 का `उभयोः स्थिरराशौ` अभी unimplemented है।
- कोई नया public selector, allowlist, Blogger UI या annual feed नहीं बदला।
- प्रत्येक Griha Pravesha row fail-closed है और publication approval के बिना कोई matched window नहीं देती।

### 4. परीक्षण

- 27-star cyclic distance और wrap-around।
- 4/4/5 और 7/11/10 वृष-वास्तु variants की अलग boundaries।
- Abhijit को 28-star क्रम में insert करने का परीक्षण।
- घटचक्र की 1–5 और 14–21 सीमा।
- Default diagnostic-only व्यवहार तथा explicit source selection पर ही exclusions।
- नारद चन्द्र-भाव 1/12/8/6 का explicit-selection व्यवहार।


### Applicability सीमा — केवल अपूर्व

धर्मसिन्धु §§135–136 और नारदपुराण 1.56.713–720 के उद्धृत प्रसंग MC के अपूर्व/सुपूर्व/द्वन्द्वाभय तीनों प्रकारों का अलग-अलग वर्गीकरण नहीं देते। नारद का प्रसंग स्पष्टतः नववास्तु-प्रवेशनम् है। अतः इन दो source profiles को code में अभी केवल grihapraveshaApoorva पर लागू किया गया है। सुपूर्व या द्वन्द्वाभय पर चयन करने पर source result diagnostic ही रहेगा और *-scope-not-established-for-* missing स्थिति आएगी; कोई निषेध लागू नहीं होगा। इसे आगे के प्रमाण के बिना व्यापक न करें।


नारद profile में केवल `grihaEntrySourceProfile: "naradaPurana"` देना पर्याप्त नहीं है। चूँकि `हिमांशुना` बनाम `द्वियांशुना` पाठांतर अभी निर्णायक रूप से समाप्त नहीं हुआ, Moon-house निषेध सक्रिय करने के लिए caller को अतिरिक्त रूप से `narada5618Reading: "himanshuna"` स्पष्ट चुनना होगा। विकल्प न देने पर `narada-56-718-reading-choice` missing रहता है और कोई Moon-house exclusion लागू नहीं होता। दूसरे पाठ को चुनने का कोई code path फिलहाल नहीं है, क्योंकि उसका व्याकरणिक/ज्योतिषीय अन्वय अभी स्थापित नहीं किया गया।
