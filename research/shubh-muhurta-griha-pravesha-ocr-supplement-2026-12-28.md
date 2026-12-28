# गृहप्रवेश स्रोत-खोज का OCR पूरक — 2026-12-28

**स्थिति:** OCR-स्तर का पूरक अभिलेख; scan verification नहीं। कोई नया गृहप्रवेश नियम/production filter स्वीकृत नहीं।

## 1. इस चरण की समग्र स्थिति

धर्मसिन्धु 1888 और मानसार Vol. 3 के Archive.org metadata/files endpoints से file-name और page-number index नहीं मिले; नारदपुराण पूर्वभाग 56 के Venkateswara Press संस्कृत मूल का स्पष्ट Archive identifier भी नहीं मिला। किसी भी पुस्तक का संबंधित मुद्रित page scan इस चरण में प्रत्यक्ष पढ़ा नहीं गया।

इसलिए तीनों में से किसी का भी दावा scan-verified नहीं है। निम्न OCR खोज केवल मानसार Vol. 3 के उपलब्ध text stream के बारे में एक सीमित नया तथ्य जोड़ती है।

## 2. मानसार Vol. 3 — उपलब्ध OCR stream की प्रत्यक्ष जाँच

Archive.org का सीधा OCR text stream इस URL पर खुलता है:

https://archive.org/stream/in.gov.ignca.22948/22948_djvu.txt

उस stream का शीर्षक इसे Manasara on Architecture and Sculpture: Sanskrit Text with Critical Notes, Vol. 3 कहता है। उसी उपलब्ध OCR में:
- पुस्तक के title-page text में Prasanna Kumar Acharya और Oxford University Press का उल्लेख है।
- CRITICAL NOTES: CHAPTER XXXVII 226 शीर्षक OCR stream में मौजूद है।
- इसके बाद अध्याय XXXVII से संबद्ध numbered critical-note entries (उदाहरणतः 59, 64, 66, 67 आदि) दिखाई देते हैं।
- उसके बाद OCR में अगले अध्याय XXXVIII की critical-notes heading भी आती है।

इससे Gemini रिपोर्ट का यह व्यापक कथन कि Vol. 3 में Chapter XXXVII के critical notes का कोई OCR साक्ष्य नहीं मिला, संशोधित होना चाहिए: कम-से-कम Chapter XXXVII critical-notes section और कुछ apparatus entries OCR stream में उपलब्ध हैं।

**लेकिन इसकी सीमा महत्वपूर्ण है:**
- यह Archive.org का OCR/DJVU text है, मुद्रित page image नहीं।
- OCR में संस्कृत/IAST अक्षरों और punctuation का स्पष्ट विकार है।
- OCR heading में 226 मुद्रित पृष्ठ-संख्या का संकेत देता है; Archive digital page number या page-number index इससे स्थापित नहीं होता।
- इस उपलब्ध excerpt से Chapter XXXVII के श्लोक 1–6 का मूल संस्कृत पाठ, उन शुरुआती श्लोकों के पाठान्तर या उभयोः स्थिरराशौ का पाठ-रूप स्थापित नहीं किया गया।
- critical-notes heading की उपस्थिति को अध्याय 37 के श्लोक 1–6 के scan verification के बराबर न माना जाए।

संबंधित प्रत्यक्ष OCR evidence:
- पुस्तक शीर्षक/लेखक/प्रकाशक: https://archive.org/stream/in.gov.ignca.22948/22948_djvu.txt
- Chapter XXXVII critical-notes heading और entries: उसी OCR stream में CRITICAL NOTES: CHAPTER XXXVII 226 खोजें।

## 3. धर्मसिन्धु 1888

Identifier: https://archive.org/details/in.ernet.dli.2015.513461

इस चरण में:
- metadata/files endpoint से PDF या JP2 ZIP का वास्तविक filename और page index नहीं मिला।
- 26.27–26.28 या वृष-वास्तुचक्र के संबंधित मुद्रित पृष्ठ/डिजिटल पृष्ठ की पहचान नहीं हुई।
- पूर्व repository audit में अध्याय 26 का online Sanskrit transcription पहले से दर्ज है; वह 1888 मुद्रित प्रति की scan verification नहीं है।

वृष-वास्तुचक्र को गृहप्रवेश के production filter में शामिल न करें, जब तक 1888 प्रति में उसका वास्तविक प्रसंग प्रत्यक्ष न मिले।

## 4. नारदपुराण पूर्वभाग 56

इस चरण में Venkateswara Press के संस्कृत मूल का स्पष्ट Archive identifier या संबंधित scan page नहीं मिला। Motilal Banarsidass अंग्रेज़ी अनुवाद भाग 2 का OCR stream उपलब्ध होना, अपने-आप Venkateswara Press संस्कृत मूल के मुद्रित पाठ का प्रमाण नहीं है।

56.713–720, विशेषतः 56.718 के 6/8/12 चन्द्र-स्थान, transcription/translation-स्तर पर ही शोधाधीन रहेंगे। कोई पाठ-निर्णय scan-verified नहीं है।

## 5. स्थिति-सारणी

| स्रोत | इस चरण में उपलब्ध नया साक्ष्य | क्या स्थापित नहीं हुआ | स्थिति |
|---|---|---|---|
| धर्मसिन्धु 1888 | Archive item identifier; पुराने audit में chapter 26 transcription | 26.27–26.28 के मुद्रित पृष्ठ, page index, वृष-वास्तुचक्र का गृहप्रवेश-प्रसंग | scan-pending |
| मानसार Vol. 3 | सीधा OCR stream; Chapter XXXVII critical-notes heading और कुछ note entries | श्लोक 1–6 का मूल पाठ, शुरुआती पाठान्तर, scan page/image, उभयोः स्थिरराशौ का प्रमाण | OCR-evidence only; scan-pending |
| नारदपुराण पूर्वभाग 56 | Venkateswara Press-आधारित अनुवाद का संदर्भ; संस्कृत transcription पूर्व रिपोर्ट में | Venkateswara Sanskrit identifier, 56.713–720 का मूल scan, 56.718 का scan-matched पाठ | scan-pending |

## 6. आगे का कार्य

1. मानसार Vol. 3 के OCR stream को page-image locator मानें; अध्याय XXXVII के मूल श्लोक 1–6 के लिए वास्तविक scan pages खोजें। उपलब्ध OCR में Chapter XXXVII critical-notes block की उपस्थिति दर्ज करें, लेकिन उसके आधार पर कोई संस्कृत पाठ पुनर्निर्मित न करें।
2. धर्मसिन्धु के लिए 1888 identifier से अलग किसी public catalogue/scan mirror या स्थानीय डाउनलोड प्रति का पता लगाएँ; filename/page index अनुमान से न लिखें।
3. नारदपुराण के संस्कृत मूल के लिए Venkateswara Press की स्पष्ट edition identity और Archive/catalogue record खोजें; अंग्रेज़ी अनुवाद को संस्कृत scan का विकल्प न मानें।
4. scan image वास्तव में पढ़े जाने तक तीनों स्रोतों का status scan-pending रहे।

**अंतिम निर्णय:** OCR stream की एक उपयोगी खोज के अतिरिक्त कोई scan-level प्रमाण नहीं जुड़ा। गृहप्रवेश के तीन प्रकार, MC-आधारित स्रोत-सीमाएँ और production calculation यथावत रहेंगे।


## 7. मानसार अध्याय 37 — 1979 पुनर्मुद्रित प्रति के पृष्ठ-स्तरीय पाठ-साक्ष्य (नया परीक्षण)

इस चरण में Jain Quantum पर P. K. Acharya की *Manasara on Architecture and Sculpture: Sanskrit Text with Critical Notes*, Vol. III की 1979 दूसरी edition (Oriental Books Reprint Corporation; मूल Oxford University Press edition 1934) का page-level text उपलब्ध मिला। पुस्तक का संस्करण-विवरण Jain Quantum के पृष्ठ #3–4 में दिया है; यह Archive.org के 1932 metadata record से अलग edition statement है।

**गृहप्रवेश अध्याय का page map:**

| Jain Quantum digital page | मुद्रित पृष्ठ | सामग्री |
|---:|---:|---|
| 296 | 260 | अध्याय 36 का समापन |
| 297 | 261 | अध्याय 37 आरम्भ; श्लोक 1–11 |
| 298 | 262 | श्लोक 12–25 |
| 299 | 263 | श्लोक 26–38 |
| 300 | 264 | श्लोक 39–45 और अध्याय-समाप्ति |

सीधे page-level records:
- https://jainqq.org/explore/032595/296
- https://jainqq.org/explore/032595/297
- https://jainqq.org/explore/032595/298
- https://jainqq.org/explore/032595/299
- https://jainqq.org/explore/032595/300

इन pages पर Image/zoom link भी उपलब्ध है; इस चरण में OCR/page text पढ़ा गया, पर image को zoom करके प्रत्यक्ष अक्षर-मिलान नहीं किया गया। इसलिए इसे **page-located transcription/OCR evidence** कहें, scan-image verified नहीं।

### 7.1 श्लोक 1–3 और पाठान्तर

Jain Quantum digital page 297 / मुद्रित p.261 पर अध्याय का आरम्भ इस पाठ से होता है:
- श्लोक 1: अथ वक्ष्ये नराणां च गृहवेशस्य लक्षणम् । सर्वेषां जातिहर्म्याणां चोक्तवत् क्रियान्वितम् ॥
- श्लोक 2: उत्तरायणमासे तु दक्षिणायनमेव वा । मिथुनं धनुः कन्यां च मीनं चैव विवर्जयेत् ॥
- श्लोक 3: प्रशस्तपक्षनक्षत्रे सुमुहूर्ते सुलग्नके । उभयोः स्थिरराशौ च शुक्लपक्षे प्रवेशयेत् ॥

श्लोक 1 के पहले पाद में critical apparatus (Jain Quantum digital page 772, Chapter XXXVII notes) बताता है:
- B और D पाण्डुलिपियाँ पूरा अध्याय छोड़ती हैं।
- C में नराणां, जबकि I और J में गृहाणां पाठ दिया है।

उसी apparatus में श्लोक 2 के लिए I का क्रियतात् गृहम् पाठ क्रिययान्वितम् के स्थान पर दर्ज है। उपलब्ध notes excerpt में श्लोक 3 के लिए अलग पाठान्तर-टिप्पणी नहीं दिखती। इसे सभी पाण्डुलिपियों की पूर्ण सहमति का प्रमाण न कहें; केवल इतना कहें कि इस apparatus entry में verse 3 का variant note सूचीबद्ध नहीं है।

Critical notes के page-level records:
- https://jainqq.org/explore/032595/772
- https://jainqq.org/explore/032595/773

### 7.2 उभयोः स्थिरराशौ — वर्तमान निर्णय

1979 reprint के page 297 text और Wikisource transcription दोनों में उभयोः स्थिरराशौ ही पढ़ा जाता है। Jain Quantum के उपलब्ध Chapter XXXVII critical-notes block में verse 3 का अलग variant note नहीं दिखता।

फिर भी:
- Acharya का यह भाग critical apparatus है, इस पद का भाष्य/व्याकरणिक निरुक्ति नहीं।
- उभयोः के दो referents कौन हैं, उपलब्ध पृष्ठ-टिप्पणी उन्हें स्पष्ट नहीं करती।
- इसे बिना भाष्य या समानांतर प्रामाणिक प्रयोग के स्वतः “लग्न और चन्द्रमा दोनों स्थिर राशि में” लिखना अभी अनुमान होगा।
- इसलिए पाठ-रूप को transcription evidence के रूप में दर्ज करें; इसका operational meaning और गणना-नियम unresolved रखें।

Wikisource पाठ का cross-reference:
https://sa.wikisource.org/wiki/मानसारम्#गृहप्रवेशविधानम्

### 7.3 गृहप्रवेश नियमों पर प्रभाव

अध्याय 37 स्पष्ट रूप से गृहप्रवेश/नवीन गृह-प्रवेश की विधि प्रस्तुत करता है। प्रथम तीन श्लोक आयन/मास, कुछ राशियों का वर्जन, पक्ष-नक्षत्र-मुहूर्त-लग्न और स्थिरराशि-पद का उल्लेख करते हैं। इसके बाद के श्लोकों में मण्डप, अंकुरार्पण, बलि, वास्तुहोम, शुद्धि, कलश, अग्निकार्य, अभिषेक, प्रवेश, प्रदक्षिणा, भोजन और शिल्पियों को दक्षिणा आदि विधियाँ आती हैं।

यह साक्ष्य:
- अध्याय 37 को नए/निर्मित गृह के प्रवेश-विधान का प्राथमिक तुलनात्मक स्रोत बनाता है।
- मुहूर्तचिन्तामणि के अपूर्व/सुपूर्व/द्वन्द्वाभय वर्गों का विकल्प नहीं बनता; मानसार अध्याय 37 में इन तीनों का स्पष्ट वर्गीकरण इस पाठ से स्थापित नहीं होता।
- उभयोः स्थिरराशौ का अर्थ तय नहीं करता।
- कोई production filter या date calculation स्वीकृत नहीं करता।

**स्थिति:** संस्करण-पृष्ठ स्तर पर उपयोगी OCR/page-text साक्ष्य मिला; scan image का zoomed visual verification, कठिन पाठ का भाष्यगत अर्थ और runtime applicability अभी शेष हैं।
