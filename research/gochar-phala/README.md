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
- `notes/2026-12-31-phaladeepika-pre-1937-grantha-editions-bibliography.md` — Sastri 1937 preface और NCC catalogue से 1898/1905–06/1914/1928 pre-1937 editions की bibliography; अभी 26.6 scan-collation बाकी, इसलिए reading unresolved।
- `notes/2026-12-31-26-6-mercury-vedha-followup.md` — 26.6 `prāpti` vs `antya` re-audit, including Phaladīpikā 1.15–16 internal terminology and a *Muhūrta Cintāmaṇi* 11→12 parallel witness.
- `notes/2026-12-31-narada-samhita-chapter-12-mercury-vedha-source.md` — Nārada Saṃhitā 12.4 scan/OCR cross-check, Muhūrta Cintāmaṇi fifth-edition title page, edition-date and Hindi-gloss count issue; 11→12 traditional pair strongly supported while Phaladīpikā 26.6 remains textually unresolved.
- `notes/2026-12-31-narada-samhita-scan-collation-followup.md` — Nārada printed page-image reinspection confirms six Hindi gloss values (5,3,9,1,8,12); earlier OCR's extra 7 is rejected. MS_00000312 full scan PDF is accessible, but its exact Mercury Vedha passage remains unidentified.
- `notes/2026-12-31-ms-00000312-folio-scan-review.md` — MS_00000312 की 48-page scan और प्रारम्भिक folio review; पुराने `गोचरमार्ग` clue का marriage-section स्थान।
- `notes/2026-12-31-ms-00000312-gochar-adhyaya-mercury-vedha-collation.md` — Gemini-reported 1783 MS_00000312 folio 16 / PDF index 17 बुध-वेध 12.4; manuscript `अन्त्य` (12) and `अविधुभिः`; `त्रि` omission, chapter-index 16 vs colophon 12, dating and recension caveats. This is pre-print Nārada witness evidence, not an emendation of Phaladīpikā 26.6.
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


Latest manuscript collation follow-up: [MS_00000312 paleographic and chapter-structure report](notes/2026-12-31-ms-00000312-gochar-adhyaya-mercury-vedha-collation.md). It records the reported genuine `त्रि` omission, folio 16/index versus chapter 12 distinction, 13-verse sequence, and variant readings. Nārada 11→12 is strongly supported; Phaladīpikā 26.6 remains unresolved.

## 1 जनवरी 2027 — स्वतंत्र पृष्ठ-साक्ष्य और executable research checks
- [Ojha p.625 की प्रत्यक्ष scan जाँच](notes/2027-01-01-ojha-26-6-direct-image.md): Sanskrit में prāpti और Hindi युग्म-सूची में 11→12 दोनों प्रत्यक्ष दिखाई देते हैं। यह interpretation corroborates; मूल पाठ-विवाद अभी unresolved है।
- `fixtures/moon-vedha-research.mjs`: केवल 35 समर्थित pairs का testable seven-graha research evaluator; छहठा Mercury pair, nodes, predictions और अन्य layers excluded.
- `fixtures/moon-vedha-research.test.mjs`: `node --test research/gochar-phala/fixtures/*.test.mjs` — incomplete evidence, each blocker/exemption, unresolved pair and invalid data; कोई सार्वजनिक UI नहीं।

### 1 January 2027 — pre-Sastri primary Grantha witness located and inspected
The 1922 Madras edition is now independently identified from its direct [title image, DLI 2015.486184 n1](https://archive.org/download/in.ernet.dli.2015.486184/page/n1.jpg). Direct [printed p.89 / n95 JPEG](https://archive.org/download/in.ernet.dli.2015.486184/page/n95.jpg) and the target crop establish the word prāpti-gai (प्राप्तिगै–) in Mercury 26.6; OCR is unusable for this Grantha print. Comparison with separately rendered Grantha word forms distinguishes prāpti from antya. This establishes the reading before the 1937 Devanagari edition, not a late typo, but does not prove an authorial archetype or settle the meaning against the independently verified later Hindi 11→12 table. The sixth pair remains absent from the executable baseline. [Detailed source/collation note](notes/2027-01-01-grantha-1922-26-6-direct-image.md).

### Bhattotpala Mars prastara (independent research diagnostic)

[Direct scan verification and all twelve worked-example rows](notes/2027-01-01-bhattotpala-mars-prastara-neutral-diagnostic.md). The isolated fixture preserves the Moon-relative tenth neutral cell and fixed denominator eight; natal Lagna/Moon upachaya alternatives stay separate. Neither the standard BAV nor the public Moon-only transit evaluator is changed.

### Bhattotpala seven-graha prastara (source-specific research diagnostic)

[Complete direct-scan table, source variants and tests](notes/2027-01-01-bhattotpala-seven-prastara.md): 337 bindus, 334 rekhas, one neutral (Mars ← Moon tenth), fixed denominator eight. Run `node --test research/gochar-phala/fixtures/bhattotpala-seven-prastara-research.test.mjs`. No production defaults, binary BAV/SAV changes or override order.

### 2 January 2027 — Jupiter and Moon collation

[Independent Vimala and Gunakara page-image verification](notes/2027-01-02-bhattotpala-jupiter-moon-collation.md): confirms Jupiter from Mars seventh and Moon from Mercury fifth, with three independent twelve-sign regression vectors. The base table remains unchanged; the precise parallel-commentary reading remains unresolved.
