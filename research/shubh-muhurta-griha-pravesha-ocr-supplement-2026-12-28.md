# गृहप्रवेश स्रोत-खोज का OCR पूरक — 2026-12-28

**स्थिति:** OCR-स्तर का पूरक अभिलेख; scan verification नहीं। कोई नया गृहप्रवेश नियम/production filter स्वीकृत नहीं।

## 1. इस चरण की समग्र स्थिति

उपयोगकर्ता द्वारा साझा खोज-रिपोर्ट के अनुसार धर्मसिन्धु 1888 और मानसार Vol. 3 के Archive.org metadata/files endpoints से file-name और page-number index नहीं मिल सके; नारदपुराण पूर्वभाग 56 के Venkateswara Press संस्कृत मूल का स्पष्ट Archive identifier भी नहीं मिला। किसी भी पुस्तक का संबंधित मुद्रित page scan इस चरण में प्रत्यक्ष पढ़ा नहीं गया।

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
