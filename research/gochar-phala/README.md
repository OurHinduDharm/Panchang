# वर्तमान गोचर फल — शोध कार्यक्षेत्र

यह निर्देशिका सार्वजनिक OurHinduDharm गोचर-फल परियोजना के शोध और साक्ष्य रजिस्टर के लिए है। सभी सामग्री सार्वजनिक repository में रखने योग्य होनी चाहिए।

## शोध के नियम

1. मूल ग्रंथ/प्रामाणिक टीका प्राथमिक; आधुनिक सारांश केवल खोज-सहायक, अंतिम प्रमाण नहीं।
2. हर नियम के साथ ग्रंथ, अध्याय/श्लोक/पृष्ठ, संस्करण/प्रकाशक, उपलब्ध मूल-पाठ और व्याख्या दर्ज करें।
3. परंपरा/मतभेद स्पष्ट रखें। पराशरी, जैमिनी और अन्य प्रणालियों के नियम बिना प्रमाण एक-दूसरे में न मिलाएँ।
4. केवल चन्द्र राशि आधारित प्रथम संस्करण और भविष्य के जन्मकुंडली-आधारित विस्तार को अलग रखें।
5. फलादेश को ग्रह-स्थिति, नियम-प्रयोग और व्याख्या में अलग-अलग चरणों में रखें।
6. फल की अवधि वास्तविक ज्योतिषीय घटना से तय हो; रोज़ तारीख बदलने पर नया फल न बनाएँ।
7. वेध, अष्टकवर्ग, दृष्टि, युति, वक्री/मार्गी, नक्षत्र और दशा को तभी लागू करें जब चुनी हुई परंपरा और स्रोत उनका स्पष्ट उपयोग बताते हों।
8. स्रोत या नियम अस्पष्ट होने पर स्थिति `unresolved` रखें; अनुमान से नियम पूरा न करें।
9. उपाय अलग शोध विषय है; केवल स्रोत-समर्थित, विषय/ग्रह के अनुरूप उपाय ही आगे विचाराधीन हों।
10. किसी भी निजी Kundli-Private सामग्री, ग्राहक डेटा या premium rules को यहाँ कॉपी न करें।

## सुझाई गई फाइलें

- `rule-register.md` — ग्रह/राशि/भाव/वेध/अष्टकवर्ग नियमों का स्रोत रजिस्टर।
- `notes/2026-12-31-phaladeepika-chapter-26-scan-collation-review.md` — 1950/1937 chapter 26 scan-collation report, independent digital-text cross-check and unresolved 26.6 Mercury Vedha issue.
- `notes/2026-12-31-26-6-mercury-vedha-followup.md` — 26.6 `prāpti` vs `antya` re-audit, including Phaladīpikā 1.15–16 internal terminology and a *Muhūrta Cintāmaṇi* 11→12 parallel witness.
- `notes/2026-12-31-narada-samhita-chapter-12-mercury-vedha-source.md` — Nārada Saṃhitā 12.4 scan/OCR cross-check, Muhūrta Cintāmaṇi fifth-edition title page, edition-date and Hindi-gloss count issue; 11→12 traditional pair strongly supported while Phaladīpikā 26.6 remains textually unresolved.
- `notes/2026-12-31-narada-samhita-scan-collation-followup.md` — Nārada printed page-image reinspection confirms six Hindi gloss values (5,3,9,1,8,12); earlier OCR's extra 7 is rejected. MS_00000312 full scan PDF is accessible, but its exact Mercury Vedha passage remains unidentified.
- `notes/2026-12-31-ms-00000312-folio-scan-review.md` — 1783 catalogue-listed MS_00000312 की वास्तविक 48-page scan PDF और folio screenshots की प्रारम्भिक समीक्षा; `गोचरमार्ग` जैसा provisional cue, लेकिन exact Mercury Vedha passage अभी unidentified; Nārada printed gloss की छह-संख्या reading और OCR extra-7 rejection भी दर्ज।
- `mvp-readiness-audit.md` — Moon-sign MVP की नियम-लागूता, exclusions, event model और implementation/test gates.
- `fixtures/phaladeepika-1950-ch26-vedha.json` — 1950 Phaladīpikā 26.3–8 का research-only machine-readable table; कोई production approval नहीं।
- `fixtures/phaladeepika-1950-ch26-vedha.test.mjs` — fixture integrity, 1,008 Moon-house placement cases, 420 resolved pair-house mappings, one unresolved Mercury pairing and four named exceptions की data checks। चलाएँ: `node --test research/gochar-phala/fixtures/phaladeepika-1950-ch26-vedha.test.mjs`; यह prediction engine test नहीं है.
- `event-model.md` — फलादेश बदलने वाले astronomical/astrological events और validity intervals।
- `test-vectors.md` — स्वतंत्र रूप से जाँचे गए representative cases।
- `open-questions.md` — स्रोत-विवाद, अपवाद और unresolved decisions।

## साक्ष्य स्थिति

- `verified`: प्राथमिक स्रोत, दायरा, अपवाद और परीक्षण उपलब्ध।
- `provisional`: स्रोत/व्याख्या मिली है, लेकिन cross-check या परीक्षण बाकी।
- `unresolved`: स्रोत-विरोध, अस्पष्टता या आवश्यक साक्ष्य अनुपस्थित।
- `rejected`: चुनी हुई परंपरा/दायरे में लागू नहीं; कारण दर्ज हो।

कोई भी नियम केवल दस्तावेज़ में दर्ज होने से production-approved नहीं होता।
