# Manvadi/Yugadi independent decision-window evidence

Issue #545. Follow-up to research/manvadi-yugadi-shastric-review-2026-11-27.md; raw reference remains unchanged.

- Nirnayasindhu, second pariccheda, Chaitra Manvadi and Vaishakha Yugadi decisions: https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/kamalAkarabhaTTaH/nirNayasindhuH/ — explicitly distinguishes Shukla Purvahna and Krishna Aparahna; Yugadi section cites the two equal parts of daylight. It cites the both-month rule for intercalary Manvadi/Yugadi shraddha. It also records competing traditions; do not collapse them.
- Dharmasindhu, second pariccheda, Marathi Tithi-nirnaya: https://www.transliteral.org/pages/z80422070211/view — Shukla first half of daylight, Krishna fourth of five daylight parts. This alternative is narrower than the half-day hypothesis; compute both rather than silently choosing one.
- Matsya Purana 17.4–8, Sanskrit: https://vmlt.in/books/matsyapurana/mpur-17 and Hindi Gita Press edition https://sarvakosh.com/hi/granth/matsya-puran-gita-press/79 — independently confirms the category and many positions, but gives Phalguna Amavasya rather than the reference's Shravana Amavasya. Not a complete validation of the printed list.
- Drik New Delhi 2026 https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2026 lists Bhadrapada Krishna Ashtami, compatible with an amanta Shravana Krishna input. The original printed page is still unavailable. Compare both month-label hypotheses for Krishna entries, not two asserted traditions.

The offline generator uses the existing annual Panchang adapter, intersects each candidate tithi with the explicit windows, preserves adhika and regular month evidence and separates source name from normalized tithi. Outputs are research-only; no date selection or published data changes. A missing candidate is not proof of a missing observance: year boundaries, month-label transitions, missing interval evidence and tie/fallback decisions need further review. CI produces 2030/2031 candidate artifacts, not production files.

## Shukla Manvadi shraddha in the shared annual calculation

Dharmasindhu, second pariccheda, Chaitra, Manvadi-nirnaya defines the ordinary ritual period as “पूर्वाह्णोत्रद्वेधाविभक्तदिनपूर्वोभागः” (spacing normalized). It lists twelve Shukla month/tithi pairs. Individual Manu names follow the project's printed catalogue. [Sanskrit text, Chaitra](https://whm.cdsharma.in/dharma-nirnay?g=ds&p=8&t=path)

Nirnayasindhu records Hemadri's Garuda citation “पूर्वाह्णे तु सदा ग्राह्याः शुक्ला मनुयुगादयः” and the alternative Kaladarsha reading. It follows the paksha-specific reading and cites Smritichandrika for performing shraddha in both months of an intercalation. This calculation therefore keeps both cycles. An individual's inability to perform the morning rite cannot be inferred from an ephemeris. [Second pariccheda, Tithi-nirnaya](https://www.transliteral.org/pages/z130524060138/view)

Each occurrence uses positive overlap with the first half of local daylight. Two morning matches, missing coverage, an incomplete year boundary or conflicting month evidence leave the date open. The regular and intercalary cycles can differ from the modern festival list. For example the Delhi 2031 list has the regular Bhadrapada Tritiya on September 19. The extra Bhadrapada shraddha is independently required under the cited two-month provision. The Krishna Amavasya disagreement and Yugadi naming remain in the source review above. [Delhi 2031 comparison](https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?lang=en&year=2031)

### Pithoragarh, Chaitra 2028

The archived March 28 card labelled its tithi Tritiya but called it Dvitiya and Yugadi in the description. The annual tithi transition on March 28 is 13:03 IST, after the local daylight midpoint (about 12:14 IST). Tritiya covers the March 29 forenoon. The archive correction applies the site's Manvadi **shraddha** convention. The Delhi Drik calendar lists March 28; its displayed festival date is retained only as a comparison. [Delhi day listing](https://www.drikpanchang.com/nepali/calendar/nepali-day-patro.html?date=28%2F03%2F2028&time-format=24hour)


## 29 November: Krishna Manvadi, verified specific Aparahna definition

Dharmasindhu, II, Chaitra Manvadi-nirnaya, Sanskrit transcription https://whm.cdsharma.in/dharma-nirnay?g=ds&p=8&t=path (paragraph following the Manvadi list) explicitly defines Krishna Manvadi Aparahna as the fourth of five parts of daylight, for both deva and pitri rites: “पञ्चधाविभक्तदिनचतुर्थभागाख्यापराह्ण”. It lists Shravana Krishna Ashtami but Phalguna Amavasya, unlike the printed Taraprasad Shravana Amavasya. Nirnayasindhu II Chaitra https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/kamalAkarabhaTTaH/nirNayasindhuH/ confirms the paksha-specific principle and both-month shraddha in intercalation. Dharmasindhu I https://whm.cdsharma.in/dharma-nirnay?g=ds&p=1&t=path confirms both months for Manvadi/Yugadi shraddha.

The new annual review uses the exact fourth-fifth window (60–80% of local daylight) on validated sunrise partitions; preserves both intercalary and regular evidence. The existing 12 Shukla slots and behavior are retained. Printed Shravana Krishna slots are separately reviewed as Purnimanta Bhadrapada or literal Shravana; the alternative Phalguna Amavasya source is reviewed as Purnimanta Chaitra or literal Phalguna without assigning a disputed Manu name. These are month-label hypotheses, not six new observances. The alternative wider afternoon evidence remains in the older research script, not the selected window. Date candidates require a unique overlap; zero/two overlaps, incomplete data or conflicting month samples stay unresolved. The underlying month sampling assumes the Indian annual export (IST noon), not global timezone support. No generic Udaya fallback, no public dates/names changed, no final tradition chosen. Printed original not re-inspected. 


## Yugadi independent lunar-slot review

The four normalized Purnimanta slots are Vaishakha Shukla Tritiya, Kartika Shukla Navami, Ashwina Krishna Trayodashi and Phalguna Krishna Amavasya. The existing catalogue and printed reference attach different Yuga names to these slots; the new review uses stable slot IDs and exposes both names without selecting a naming authority. The literal printed Krishna month labels are retained as alternative hypotheses, not additional observances. The original printed page has not been re-inspected.

The shared validated cycle engine computes first-half daylight for Shukla and compares fourth-fifth Aparahna with broader half-day Aparahna as a diagnostic for Krishna. The latter is a hypothesis from the earlier research, not a claim of an established universal rule. Regular and intercalary occurrences remain separate for the shraddha context. Only unique positive overlap yields a diagnostic candidate; tie, absent overlap, incomplete chronology or ambiguous month remains unresolved. No generic Udaya fallback for shraddha, no publication or name change. Real 2030/2031 evidence and synthetic disagreement cases are covered by tests. The annual adapter's noon sample assumes the Indian export. See the earlier source citations in this document and the independent textual review. Further direct textual work is needed for Yugadi-specific tie/no-overlap and exact name assignments.

## Distinct evidence for Magha and for the Bhadrapada Dwadashi composite

Skandapurana, Kaumarikakhanda 5.121–123 assigns Krita to Kartika Shukla Navami, Treta to Vaishakha Shukla Tritiya, and Kali to Nabhasya Krishna Trayodashi. For Dvapara it gives Magha panchadashi without specifying paksha in this passage. Verses 125–128 independently attest Phalguna Amavasya for Manvadi without naming the Manu. [Sanskrit chapter](https://www.transliteral.org/pages/z240722210155/view)

Devanabhatta's Smritichandrika, Shraddhakanda, Shraddhakala, reports a Brahmapurana reading with Krita on Vaishakha Tritiya, Treta on Kartika Navami, Dvapara on Bhadrapada Krishna Trayodashi and Kali on **Magha Purnima**. The author also gives the Krishna interpretation of panchadashi for the preceding Vishnupurana passage. The review now computes the full moon separately using the existing Shukla window. It represents an alternative fourth rite. Only the citation in the nibandha was verified. [Shraddhakala, Yugadi](https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/devaNaH_smRti-chandrikA/Text/shrAddham/06_shrAddhakAlAH/)

Naradapurana I.121.35b reads “द्वादश्यामूर्जशुक्लायां”; 39 connects Nirajana by “चात्र” and specifies “निशागमे”. Urja is Kartika in Amarakosha, Kalavarga. Tagare translates 35b as Bhadrapada. The archived September 2030 card follows the translation. Both month hypotheses use the same local tithi partitions. A uniquely and entirely covered night suffices as diagnostic evidence. Partial coverage, incomplete cycles and intercalary months require review. The text gives no numeric twilight threshold. No date from this comparison is approved for either Damodara or Nirajana. Vamana and Kalki have separate sources. A printed edition/variant apparatus and the Damodara day-selection rule remain to be checked.
[Sanskrit chapter](https://www.wisdomlib.org/hinduism/book/narada-purana-sanskrit/d/doc1870056.html) · [Kalavarga](https://ashtadhyayi.com/amara/1.4?scroll=amara_1_4_33) · [Tagare translation](https://www.wisdomlib.org/hinduism/book/narada-purana-english/d/doc1857986.html)


## Further independent textual corroboration (29 November 2026)

Bhavishya Purana, Uttara-parva 71.28, Nirajana-dvadashi-vrata-varnana, explicitly gives Kartika Shukla Dwadashi at the opening of night: “कार्तिके शुक्लपक्षस्य द्वादश्यां रजनीमुखे”. This independently corroborates the Narada Sanskrit Urja reading, rather than the Bhadrapada translation. [Sanskrit chapter 71](https://sa.wikisource.org/wiki/भविष्यपुराणम्_/पर्व_४_(उत्तरपर्व)/अध्यायः_०७१). Vachaspatyam, s.v. vrata (p. 5023, Nirajana-dvadashi entry), also quotes this Bhavishyottara passage; it is a secondary witness, not an additional independent Purana. [Dictionary entry](https://upasanayoga.org/VacD-Pages/VacD-363_vrata.htm). The source month is much better corroborated; a numerical nightfall boundary and precedence when the tithi changes at dusk are not established by these passages. The existing review therefore exposes a separate local sunset-boundary diagnostic for Kartika, with overlap end and duration, and retains both original month hypotheses and the existing full-night diagnostic. No automatic publication or correction of historical cards.

Other unresolved named Krishna Dwadashis:
- Narasimha: Varaha Purana 42.1 in the accessible Sanskrit transcription specifies Phalguna Shukla. [Sanskrit text](https://sa.wikisource.org/wiki/वराहपुराणम्/अध्यायः_४२). Vachaspatyam, s.v. vrata (p. 5024, Narasimha-dvadashi entry), quotes a Dhara-vrata reading specifying Krishna instead. [Dictionary entry](https://upasanayoga.org/VacD-Pages/VacD-363_vrata.htm). This is a textual variant worth checking against editions, not yet sufficient to establish a separate annual Krishna vrata or whether Phalguna is amanta in the quoted reading (Chaitra in the corresponding Purnimanta convention). The archived 2030 date-role evidence remains separate.
- Vasudeva: the readily available Varaha-purana vrata account explicitly concerns Ashadha Shukla; do not transfer its prescription to Shravana Krishna simply because a modern calendar uses the related name. [Varaha account, Hindi](https://bharatkosha.org/granth/varaha-puran-gita-press/adhyay/४२-श्रीराम-एवं-श्रीकृष्ण-द्वादशीव्रत).
- Padmanabha: Tithyarka specifies Ashvina Shukla for Padmanabha and separately Kartika Krishna for Govatsa. [Tithyarka transcription](https://jainqq.org/booktext/Tirthyak/034647). This does not establish a distinct Kartika Krishna Padmanabha vrata; retain the existing Govatsa approval.
- Bhishma: Smriti-muktaphala, Shravana-dvadashi-nirnaya, quotes Narada for fasting on Shukla or Krishna Dwadashi joined with Shravana, followed by Trayodashi parana, with additional precedence and parana qualifications. [Transcription](https://sa.wikisource.org/wiki/पृष्ठम्:Smriti_mukta_phalam.pdf/८९४). This supports general Shravana-Dwadashi research, not the specific Krishna Bhishma name or a universal 48-minute fasting rule. Do not duplicate the existing yoga evidence or approve the named vrata on that basis.

## पुरुषार्थचिन्तामणि का युगादि-श्राद्ध कर्मकाल

[पुरुषार्थचिन्तामणि, वैशाखतृतीया प्रकरण](https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/viShNubhaTTaH/puruShArthachintAmaNiH/) में ब्रह्मपुराण के उद्धरण के बाद माघ पूर्णिमा और अमावस्या का कल्पभेद दिया है। लेखक कृष्ण त्रयोदशी और अमावस्या के लिए अमान्त मास स्पष्ट करते हैं। इसलिए इस मत की गणना में पूर्णिमान्त आश्विन और फाल्गुन लिए हैं। यह ताराप्रसाद की मास-पद्धति या किसी मनु का नाम तय करने का प्रमाण नहीं है।

स्थानीय दिनमान के 15 मुहूर्तों में शुक्ल कर्मकाल सातवें के आरम्भ से आठवें के मध्य तक और कृष्ण कर्मकाल वहाँ से नवें के अन्त तक है। शुक्ल में दोनों कर्मकाल मिलने पर उत्तर दिन है। यदि लगातार दो तिथियुक्त दिनों में किसी कर्मकाल की व्याप्ति न हो तो भी उत्तर दिन है। यदि केवल पहले का कर्मकाल मिले और दूसरे दिन गान्धर्व से पहले तिथि समाप्त हो तो पूर्व दिन है। कृष्ण में दसवें मुहूर्त से आरम्भ तिथि पहली अपराह्ण में रहकर भी इस कर्मकाल से चूक सकती है। कृष्ण के दो कर्मकालों की वरीयता इस अनुच्छेद से निर्धारित नहीं की गई।

पिथौरागढ़ के 2026–2030 के [20 संग्रहीत दृक् पंचांग युगादि दिवसों](../data/references/yugadi-maharatri-drik-crosscheck.md) से इस श्राद्धमत का मिलान 15 समान, 4 भिन्न और 1 अनिर्णीत है। भिन्न परिणाम (गणना / संदर्भ) वैशाख तृतीया 8 / 9 मई 2027, अमावस्या 8 / 7 मार्च 2027, त्रयोदशी 16 / 17 सितम्बर 2028 और 5 / 6 अक्टूबर 2029 हैं। फरवरी 2028 की अमावस्या दोनों कृष्ण कर्मकाल छूती है। आधुनिक दिवस-सूची स्वयं श्राद्धमत की साक्षी नहीं है।

## द्वादशी और कालाष्टमी के प्रमाण की सीमा

नृसिंह के लिए वार्षिक समीक्षा में वराह 42.1 का फाल्गुन शुक्ल और वाचस्पत्यम् में धरणीव्रत के फाल्गुन कृष्ण का अक्षरशः तथा अमान्त-परिवर्तित पाठ अलग तिथि-अंतराल देते हैं। एक ही स्रोत के पुनर्मुद्रण स्वतंत्र साक्षी नहीं हैं। इसी कोश की वासुदेव प्रविष्टि आषाढ़ कहती है और पद्मनाभ प्रविष्टि आश्विन शुक्ल। [व्रत, वाचस्पत्यम्](https://upasanayoga.org/VacD-Pages/VacD-363_vrata.htm)। [निर्णयसिन्धु, माघ](https://www.transliteral.org/pages/z130621065626/view) भीष्म के लिए माघ शुक्ल और पूर्वयुता कहता है। कृष्ण-भीष्म के लिए इस वेध को ग्रहण करने का प्रमाण नहीं मिला।

[नारदपूर्व 121.35b–39](https://vishvasa.github.io/purANam_vaiShNavam/nArada-purANam/01/121/) में ऊर्ज शुक्ल दामोदरार्चन, ब्राह्मणभोजन और कुम्भदान हैं। निशागम नीराजन का निर्देश है। दामोदर के लिए सूर्यास्त की शर्त इससे नहीं निकलती।

[काशीखण्ड 31.43,46](https://www.transliteral.org/pages/z241125191203/view) में मार्गशीर्ष कृष्णाष्टमी का उपवास, जागरण और पूजन है। [दृक् पंचांग का कालाष्टमी-विवरण](https://www.drikpanchang.com/vrats/masik-kalashtami-dates.html) व्रतराज के रात्रिव्याप्ति-विधान के बाद एक घटी को अपनी दिन-चयन पद्धति बताता है। उपलब्ध मूल वचन में प्रदोषारम्भ या प्रदोषान्त से 24 मिनट की सीमा नहीं मिली। दोनों गणनाओं का अंतर तथा वार्षिक और मासिक अनुष्ठानों का भेद बनाए रखा जाए।

**व्रतराज का प्रत्यक्ष पाठ मिलने पर पूरक निर्णय।** विश्वनाथशर्मा, अष्टमीव्रतानि, कालभैरवाष्टमी, [मुद्रित ग्रंथ का डिजिटलीकृत पाठ](https://archive.org/stream/in.ernet.dli.2015.281177/2015.281177.Shri-Krishnay_djvu.txt), प्रविष्टि “रात्रिव्यापिनी ग्राह्या” तथा साथ की हिन्दी टीका देखें। प्रसंग मार्गशीर्ष कृष्णाष्टमी का है। जागरण के कारण रात्रिव्रत बताया है। दोनों रातों में अंशतः व्याप्ति होने पर उत्तर दिन लेने का मत दर्ज है। टीका प्रदोष में उत्पत्ति के आधार को कुछ आचार्यों का कथन बताती है। उपलब्ध OCR में आगे के शब्द अस्पष्ट हैं। अतः एकमात्र व्याप्त रात और द्विरात्रि का उत्तरदिन-मत अलग निकाले गए हैं। एक घटी का संख्यात्मक मान इस अनुच्छेद से सिद्ध नहीं होता।

पिथौरागढ़ में 2027 की 21 नवम्बर वाली दूसरी रात में केवल 8 मिनट 50 सेकंड की अष्टमी बचती है। दोनों रातों में अंशव्याप्ति वाला उत्तरदिन-मत उस दिन को दिखाता है। 2028, 2029 में एक-एक रात है। 2026, 2027, 2030, 2031 में दोनों रातें आंशिक हैं। 2026–2030 में एकरात्रि अथवा उद्धृत उत्तरदिन विकल्प से प्राप्त दिवस दिल्ली की [पाँच-वर्षीय तुलना सूची](https://panchangtime.com/festivals/kalabhairav-jayanti) के समान हैं। नगर अलग हैं और समानता से परम्परा की वरीयता सिद्ध नहीं होती। अधिकमास का निर्णय और मासिक कालाष्टमी स्वतंत्र शोध के विषय हैं।


## 1 December 2026 — Shukla Manvadi tie-rule boundary

A further primary-text check separates the ordinary Shukla Manvadi rule from the special Vaishakha Tritiya/Yugadi rule.

### Ordinary Manvadi shraddha

Dharmasindhu, Dvitiya Pariccheda, Tithinirnaya, in the paragraph beginning “हीच तृतीया मन्वादि देखील”, explicitly states:

- The Shukla Manvadi tithis are to be taken for deva and pitri rites.
- “पूर्वाह्न” here means the first of the two equal halves of daylight.
- Shraddha should be performed in that Purvahna; if circumstances make Purvahna impossible, the text permits Aparahna as a fallback for the performer.
- For Krishna Manvadi, divide daylight into five equal parts and take the fourth part, called Aparahna, for both deva and pitri rites.

This is a fallback for inability to perform the rite, not a general date-selection tie-break when the tithi itself covers the same ritual window on two dates. The passage does not state a universal earlier-day/later-day choice for two Shukla Purvahna overlaps or for zero overlaps.

Nirnayasindhu, Dvitiya Pariccheda, Chaitra, Manvadi-nirnaya (printed page around the Chaitra Manvadi discussion), independently cites Garuda and Dipika for Shukla Manvadi/Yugadi as Purvahnika and Krishna as Aparahnika. It rejects applying Kaladarsha's Aparahna rule uniformly to all Manvadi. It also quotes Smritichandrika: “मन्वादिकं तैर्थिकं च कुर्यान्मासद्वयेऽपि च” — Manvadi and Tirtha rites are to be performed in both months when an intercalary month occurs. Therefore both regular and adhika-month occurrences must remain separate review candidates.

### Do not generalize the Akshaya Tritiya tie rule

Nirnayasindhu, Dvitiya Pariccheda, Vaishakha, Akshayya Tritiya/Yugadi decision, states that Vaishakha Shukla Tritiya is taken when it pervades Purvahna and, if it pervades Purvahna on both days, the later day is taken. In the same discussion it cites separate authorities for Shukla Manvadi/Yugadi shraddha as Purvahnika and Krishna as Aparahnika.

That later-day rule is explicitly attached to Akshayya Tritiya's observance decision. It must not be imported into every Shukla Manvadi merely because both use a Purvahna window. Likewise, Akshayya Tritiya's no-sunrise or adhika-Vaishakha handling is not a universal Manvadi exception.

### Engine consequence

- Keep the existing Shukla first-half-daylight and Krishna fourth-fifth-daylight windows.
- Preserve both regular and adhika occurrences.
- If a Shukla Manvadi has two Purvahna overlaps, no Purvahna overlap, incomplete interval coverage, or ambiguous month identity, retain `manual-review`; do not select earlier/later by analogy with Akshayya Tritiya.
- The Dharmasindhu fallback for an individual's inability to perform the rite does not authorize changing the calendar date.
- Do not change approved public cards or set `publishable:true` from this evidence alone.

Sources checked: [Dharmasindhu, Dvitiya Pariccheda, Tithinirnaya](https://www.transliteral.org/pages/z80422070211/view) (Manvadi discussion); [Nirnayasindhu, Dvitiya Pariccheda, Chaitra and Vaishakha](https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/kamalAkarabhaTTaH/nirNayasindhuH/) (Manvadi and Akshayya Tritiya/Yugadi passages).
