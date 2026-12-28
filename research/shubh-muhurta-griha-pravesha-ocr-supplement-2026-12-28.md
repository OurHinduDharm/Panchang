# गृहप्रवेश स्रोत-खोज का OCR पूरक — 2026-12-28

**स्थिति:** OCR-स्तर का पूरक अभिलेख; scan verification नहीं। कोई नया गृहप्रवेश नियम/production filter स्वीकृत नहीं।

## 1. इस चरण की समग्र स्थिति

धर्मसिन्धु 1888 के लिए इस चरण में file-name/page index अब भी नहीं मिला। मानसार Vol. 3 के लिए बाद में Jain Quantum पर मुद्रित पृष्ठों के page-level text मिले (विवरण §7)। नारदपुराण के लिए आगे की खोज में Venkateshwar Steam Press से मुद्रित संस्कृत मूल का स्पष्ट Archive.org item मिला (विवरण §8)। किसी भी पुस्तक के संबंधित scan image को इस चरण में zoom करके प्रत्यक्ष अक्षर-मिलान नहीं किया गया।

इसलिए किसी भी ग्रंथ का दावा अभी scan-image verified नहीं है। मानसार का page-located OCR और नारदपुराण का exact printer-identified Archive item, दोनों उपयोगी नए स्रोत-स्थान हैं; इनके बावजूद प्रत्यक्ष scan-reading बाकी है।

## 2. मानसार Vol. 3 — उपलब्ध OCR stream की प्रत्यक्ष जाँच

Archive.org का सीधा OCR text stream इस URL पर खुलता है:

https://archive.org/stream/in.gov.ignca.22948/22948_djvu.txt

उस stream का शीर्षक इसे Manasara on Architecture and Sculpture: Sanskrit Text with Critical Notes, Vol. 3 कहता है। उसी उपलब्ध OCR में:
- पुस्तक के title-page text में Prasanna Kumar Acharya और Oxford University Press का उल्लेख है।
- CRITICAL NOTES: CHAPTER XXXVII 226 शीर्षक OCR stream में मौजूद है।
- इसके बाद अध्याय XXXVII से संबद्ध numbered critical-note entries (उदाहरणतः 59, 64, 66, 67 आदि) दिखाई देते हैं।
- उसके बाद OCR में अगले अध्याय XXXVIII की critical-notes heading भी आती है।

इससे Gemini रिपोर्ट का यह व्यापक कथन कि Vol. 3 में Chapter XXXVII के critical notes का कोई OCR साक्ष्य नहीं मिला, संशोधित होना चाहिए: critical-notes section और कुछ apparatus entries OCR stream में उपलब्ध हैं। इसके अतिरिक्त, 1979 पुनर्मुद्रित प्रति के Jain Quantum digital pages 297–300 पर अध्याय 37 का page-level text भी मिला है (विवरण §7)।

**लेकिन इसकी सीमा महत्वपूर्ण है:**
- यह Archive.org का OCR/DJVU text है, मुद्रित page image नहीं।
- OCR में संस्कृत/IAST अक्षरों और punctuation का स्पष्ट विकार है।
- OCR heading में 226 मुद्रित पृष्ठ-संख्या का संकेत देता है; Archive digital page number या page-number index इससे स्थापित नहीं होता।
- यह Archive.org OCR stream अकेले अध्याय के श्लोक 1–6 का विश्वसनीय पाठ नहीं देता; उनके लिए अलग 1979 page-level transcription साक्ष्य §7 में दर्ज है।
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

बाद की खोज में Archive.org पर यह item मिला:

https://archive.org/details/naradiyapurana

Archive item metadata स्पष्ट रूप से देता है:
- Title: Naradiya Purana (Sanskrit Text Only)
- Publisher: Khemraj ShriKrishnadas
- Printer: Venkateshwar Steam Press, Bombay (Mumbai)
- Language: Sanskrit
- Scan: 600 PPI; OCR Tesseract, Devanagari
- Identifier: naradiyapurana; ARK: ark:/13960/t62547h5b

Archive directory में निम्न वास्तविक file names भी सूचीबद्ध हैं:
- naradiya_purana.pdf
- naradiya_purana_text.pdf
- naradiya_purana_djvu.txt
- naradiya_purana_djvu.xml
- naradiya_purana_jp2.zip
- naradiya_purana_scandata.xml
- naradiya_purana_page_numbers.json

Directory listing: https://archive.org/download/naradiyapurana

सीधा OCR stream:
https://archive.org/stream/naradiyapurana/naradiya_purana_djvu.txt

OCR stream के प्रारम्भिक भाग में भूमिका/प्रकाशकीय पाठ Khemraj ShriKrishnadas और Venkateshwar Steam Press का उल्लेख करता है। अतः पहले “Venkateswara Press संस्कृत मूल का identifier नहीं मिला” वाला निष्कर्ष अब superseded है। यह exact printer-identified Sanskrit item है।

**अभी क्या शेष है:**
- Archive file list से filenames सत्यापित हैं, पर इस चरण में page_numbers.json/scandata.xml की सामग्री पढ़कर 1,56.713–720 का scan-page index नहीं निकाला गया।
- OCR stream में पृष्ठ-विशेष की खराब Devanagari recognition के कारण 56.713–720 का अक्षरशः पाठ उससे अभी निर्णीत नहीं है।
- Wikisource/अन्य digital transcription में 1,56.718 का पाठ “लग्नान्त्याष्टमषष्ठस्थवर्जितेन हिमांशुना” है; यह transcription-level reading है, scan-match नहीं।
- इसलिए 6/8/12 चन्द्र-स्थान का अर्थ Sanskrit transcription से समर्थित है, पर इस Venkateshwar scan से प्रत्यक्ष मिलान और मुद्रित पृष्ठ संख्या अभी लंबित है।

## 5. स्थिति-सारणी

| स्रोत | इस चरण में उपलब्ध नया साक्ष्य | क्या स्थापित नहीं हुआ | स्थिति |
|---|---|---|---|
| धर्मसिन्धु 1888 | Archive item identifier; पुराने audit में chapter 26 transcription | 26.27–26.28 के मुद्रित पृष्ठ, page index, वृष-वास्तुचक्र का गृहप्रवेश-प्रसंग | scan-pending |
| मानसार Vol. III | 1979 reprint के digital pp. 297–300 / printed pp. 261–264 पर अध्याय 37 का पाठ; pp. 772–773 पर critical apparatus | scan-image visual check; उभयोः स्थिरराशौ के referents/अर्थ | page-located OCR/transcription; scan-image verification pending |
| नारदपुराण पूर्वभाग 56 | Archive item naradiyapurana में Khemraj ShriKrishnadas publisher और Venkateshwar Steam Press printer; PDF/JP2/OCR/scandata/page-number files सूचीबद्ध | 56.713–720 का printed page और scan-page index; scan-image visual match; 56.718 पाठ का प्रत्यक्ष मिलान | scan-pending; exact source located |

## 6. आगे का कार्य

1. मानसार के लिए Jain Quantum digital pp. 297–300 के image/zoom links खोलकर मुद्रित pp. 261–264 का प्रत्यक्ष अक्षर-मिलान करें; विशेषतः श्लोक 1, 2 और 3 तथा critical apparatus pp. 772–773 के variants जाँचें।
2. धर्मसिन्धु के लिए 1888 identifier से अलग किसी public catalogue/scan mirror या स्थानीय डाउनलोड प्रति का पता लगाएँ; filename/page index अनुमान से न लिखें।
3. नारदपुराण item naradiyapurana के page_numbers.json और scandata.xml से 1,56.713–720 का exact scan-page index निकालें; फिर JP2/PDF में उसी page का zoomed visual reading करें।
4. scan image वास्तव में पढ़े जाने तक तीनों स्रोतों का status scan-pending रहे।

**अंतिम निर्णय:** मानसार अध्याय 37 के लिए page-located text और नारदपुराण के लिए Venkateshwar Steam Press का exact Archive scan item खोज लिया गया है। फिर भी किसी संबंधित पृष्ठ का zoomed visual scan verification अभी नहीं हुआ। गृहप्रवेश के तीन प्रकार, MC-आधारित स्रोत-सीमाएँ और production calculation यथावत रहेंगे।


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


## 8. नारदपुराण — Venkateshwar Steam Press मूल प्रति का Archive locator (नया परीक्षण)

Archive item page:
https://archive.org/details/naradiyapurana

Archive directory:
https://archive.org/download/naradiyapurana

इस item की metadata में Publisher Khemraj ShriKrishnadas और Printer Venkateshwar Steam Press, Bombay स्पष्ट हैं। यह उपयोगकर्ता के पूर्व लक्ष्य—Venkateswara Press Sanskrit original—से मेल खाने वाला प्राथमिक मुद्रित-स्रोत scan है; इसे Motilal Banarsidass अंग्रेज़ी अनुवाद से अलग रखें।

Directory में PDF, OCR text/XML, JP2 ZIP, scandata XML और page-number JSON के filenames मौजूद हैं। अभी file-list स्तर पर ही पुष्टि हुई है; page-number JSON और scandata का actual mapping नहीं निकला। अतः 1,56.713–720 का मुद्रित page number या scan index अनुमान से न लिखें।

Wikisource अध्याय 56 में 713–720 का पाठ उपलब्ध है:
https://sa.wikisource.org/wiki/नारदपुराणम्-_पूर्वार्धः/अध्यायः_५६

इस transcription में 717–720 गृहप्रवेश-योग की निरन्तर शृंखला है। 718 में पढ़ा गया पद “लग्नान्त्याष्टमषष्ठस्थवर्जितेन हिमांशुना” है। इसे Archive scan से अभी मिलाया नहीं गया है। विशेषतः Archive OCR stream में Devanagari recognition बहुत विकृत है; OCR अकेले से अक्षर-निर्णय न करें।

**अगला सटीक काम:** naradiya_purana_page_numbers.json और naradiya_purana_scandata.xml को पढ़कर 1,56.713–720 का image/page locator निकालना; फिर उसी JP2 page को zoom करके 718 के पाठ और 6/8/12 संदर्भ का प्रत्यक्ष मिलान करना।


## 9. 2026-12-28 — scan-inspection report से मिले page locators और संशोधन

पुराने §§1 और 8 उस समय की स्थिति दर्ज करते हैं जब scan page mapping नहीं मिला था। नीचे दिया गया नया विवरण उन ऐतिहासिक प्रविष्टियों को अद्यतन करता है; पुराने चरणों को मिटाया नहीं गया है। पूरा source-wise record: [shubh-muhurta-griha-pravesha-scan-collation-2026-12-28.md](shubh-muhurta-griha-pravesha-scan-collation-2026-12-28.md)।

- **धर्मसिन्धु 1888:** printed pp.241–242 = Archive leaves 263–264; मूल section §135 “गृहारम्भः” और §136 “अथ गृहप्रवेशः” हैं। 26.27/26.28 VedicPupil transcription labels हैं, 1888 edition numbering नहीं। §135.7 का गृहारम्भप्रवेशयोः दोनों activities का dual reference है; §136.4 में प्रवेश के लिए अलग घटचक्रकम् है।
- **मानसार 37:** printed p.261 = Jain Quantum digital 297; Critical Notes printed pp.224–225 = digital 772–773 (1932 Archive leaves 770–771)। उभयोः स्थिरराशौ का अर्थ अभी unresolved है। 1932/1979 photo-offset identity इस report में supplied collation claim के रूप में दर्ज है; यहाँ स्वतंत्र रूप से image-to-image पुनःजाँच नहीं हुई।
- **नारदपुराण 1.56.713–720:** printed folio 117 recto/verso = Archive leaves 247–248। 56.718 के अंतिम पद पर reported scan-reading हिमांशुना और Sanskrit Vidya transcription द्वियांशुना में भेद है; यह अर्थ-निर्णायक है और पुनःपुष्टि लंबित है।

**प्रमाण-सीमा:** ऊपर के locators और scan पाठ उपयोगकर्ता द्वारा साझा inspection report से आए। इस निष्पादन में image endpoints load न होने के कारण इन्हें assistant की स्वतंत्र visual verification न कहें। कोई rule या filter production-approved नहीं।
