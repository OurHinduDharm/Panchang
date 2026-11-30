# मन्वादि वार्षिक बैक-टेस्ट : 2026–2031

**स्थिति:** केवल शोध-समीक्षा; कोई तिथि/नाम प्रकाशन-स्वीकृत नहीं।  
**इनपुट:** `data/ohd-annual-panchang-review-2026.json` से `2031.json`; पिथौरागढ़ (29.5828° N, 80.2182° E, 1650 m, Asia/Kolkata)।  
**नियम:** `manvadi-observances.mjs`, `festival-tithi-partitions.mjs`; समीक्षा 1 दिसंबर 2026।

## 1. उद्देश्य और विधि

दो प्रश्न अलग हैं: (1) क्या तिथि-अंतराल का धर्मसिन्धु के कर्मकाल में वास्तविक overlap है? (2) क्या उससे प्रकाशन योग्य दिन सिद्ध होता है? पहला गणना-परीक्षण है; दूसरा शास्त्रीय निर्णय। एक/दो overlap मिलने से अपने-आप तिथि प्रकाशित नहीं होगी।

वार्षिक डेटा सूर्योदय-से-अगले-सूर्योदय के तिथि-खंड देता है। क्रमागत सही तिथि-सूचकांकों के बीच scanner का ठीक एक मिनट का cursor-offset मौजूदा normalizer से हटाया गया; अन्य gap/overlap को नहीं छुआ गया। शुक्ल कर्मकाल = दिनमान का प्रथम आधा; कृष्ण = चौथा-पाँचवाँ भाग (3/5–4/5)।

## 2. वर्षवार inventory

| वर्ष | शुक्ल occurrences | दो पूर्वाह्ण overlap | कृष्ण source-hypothesis rows | दो अपराह्ण overlap |
|---:|---:|---:|---:|---:|
| 2026 | 12 | 6 | 10 | 0 |
| 2027 | 12 | 6 | 10 | 1 |
| 2028 | 13 | 4 | 10 | 2 |
| 2029 | 13 | 6 | 12 | 1 |
| 2030 | 12 | 3 | 10 | 1 |
| 2031 | 13 | 3 | 15 | 0 |

कृष्ण की पंक्तियाँ 14 अलग मन्वादि नहीं हैं। वे अलग मूल-पाठ/मास-परंपराओं के hypotheses हैं; एक ही खगोलीय तिथि पर कई witnesses आ सकते हैं। इन्हें जोड़कर कुल मन्वादि संख्या निकालना गलत होगा।

## 3. शुक्ल : दो पूर्वाह्ण overlap वाले मामले

समय/तिथि-परीक्षण पिथौरागढ़ के स्थानीय वार्षिक इनपुट पर है। बाहरी पंचांग की तारीख केवल cross-check है, tie-break का प्रमाण नहीं।

| वर्ष | मन्वादि | पिथौरागढ़ में पूर्वाह्ण-व्याप्ति | Drik सूची में तारीख |
|---:|---|---|---|
| 2026 | स्वरोचिष | 1–2 अप्रैल | 1 अप्रैल |
| 2026 | वैवस्वत (अधिक ज्येष्ठ) | 30–31 मई | अलग अधिकमास entry नहीं |
| 2026 | वैवस्वत (नियमित ज्येष्ठ) | 29–30 जून | 29 जून |
| 2026 | रैवत | 23–24 जुलाई | 24 जुलाई |
| 2026 | रुद्रसावर्णि | 13–14 सितंबर | 13 सितंबर |
| 2026 | दक्षसावर्णि | 19–20 अक्टूबर | 20 अक्टूबर |
| 2027 | वैवस्वत | 18–19 जून | 18 जून |
| 2027 | रैवत | 12–13 जुलाई | 13 जुलाई |
| 2027 | दक्षसावर्णि | 8–9 अक्टूबर | 9 अक्टूबर |
| 2027 | तामस | 10–11 नवंबर | 11 नवंबर |
| 2027 | औत्तम | 13–14 नवंबर | 14 नवंबर |
| 2027 | धर्मसावर्णि | 18–19 जनवरी | 18 जनवरी |
| 2028 | दक्षसावर्णि | 26–27 सितंबर | 26 सितंबर |
| 2028 | तामस | 29–30 अक्टूबर | 29 अक्टूबर |
| 2028 | ब्रह्मसावर्णि | 2–3 फरवरी | 3 फरवरी |
| 2028 | सावर्णि | 10–11 मार्च | 10 मार्च |
| 2029 | स्वायम्भुव (नियमित चैत्र) | 16–17 अप्रैल | 17 अप्रैल |
| 2029 | स्वरोचिष (अधिक चैत्र) | 29–30 मार्च | अलग अधिकमास entry नहीं |
| 2029 | वैवस्वत | 25–26 जून | 26 जून |
| 2029 | रुद्रसावर्णि | 10–11 सितंबर | 10 सितंबर |
| 2029 | औत्तम | 20–21 नवंबर | 21 नवंबर |
| 2029 | ब्रह्मसावर्णि | 21–22 जनवरी | 22 जनवरी |
| 2030 | स्वायम्भुव | 5–6 अप्रैल | 6 अप्रैल |
| 2030 | चाक्षुष | 14–15 जुलाई | 14 जुलाई |
| 2030 | औत्तम | 9–10 नवंबर | 10 नवंबर |
| 2031 | स्वायम्भुव | 25–26 मार्च | 26 मार्च |
| 2031 | धर्मसावर्णि | 3–4 जनवरी | 4 जनवरी |
| 2031 | सावर्णि | 8–9 मार्च | 9 मार्च |

### तुलना का निष्कर्ष

बाहरी सूची कभी पहले दिन और कभी दूसरे दिन चुनती है। 2026 में स्वरोचिष/रुद्रसावर्णि पर पहला दिन, रैवत/दक्षसावर्णि पर दूसरा दिन; 2028 में भी दोनों प्रकार। इसलिए “हमेशा पहले दिन” या “हमेशा परदिन” जैसा सामान्य tie-rule इन आँकड़ों से सिद्ध नहीं होता।

Drik के वर्ष-पृष्ठ अलग-अलग स्थानों (New Delhi, Gudivada, Jalarpet आदि) के हैं; पिथौरागढ़ के सूर्योदय/ऊँचाई और कर्मकाल से सीधा एक-से-एक निर्णय नहीं माना जा सकता। अधिकमास की अलग प्रविष्टि बाहरी सूची में न दिखना, हमारे दोनों-मास श्राद्ध-नियम को निरस्त नहीं करता। सभी दो-overlap मामले `manual-review` रहें। अक्षय तृतीया का विशेष परदिन नियम इनमें लागू न करें।

## 4. कृष्ण : दो अपराह्ण overlap वाले मामले

| वर्ष | स्रोत hypothesis / normalized slot | अपराह्ण-व्याप्ति |
|---:|---|---|
| 2027 | फाल्गुन कृष्ण अमावस्या (धर्मसिन्धु प्रत्यक्ष पाठ) | 7–8 मार्च |
| 2028 | श्रावण कृष्ण अष्टमी (printed already-Purnimanta reading) | 14–15 जुलाई |
| 2028 | फाल्गुन कृष्ण अमावस्या (धर्मसिन्धु प्रत्यक्ष पाठ) | 24–25 फरवरी |
| 2029 | फाल्गुन कृष्ण अमावस्या (धर्मसिन्धु प्रत्यक्ष पाठ) | 12–13 फरवरी |
| 2030 | श्रावण कृष्ण अमावस्या (printed already-Purnimanta reading) | 29–30 जुलाई |

सभी कृष्ण पंक्तियाँ अभी `manual-review` हैं, भले एक अपराह्ण overlap मिला हो। कारण: अमावस्या के फाल्गुन/श्रावण पाठ-भेद, शुक्लादि/कृष्णादि मास-गणना और अंतिम दो मनुओं के नाम को तिथि से जोड़ने का ordinal inference अलग स्रोत-प्रश्न हैं।

### एक interval पर कई witnesses क्यों आते हैं

- भाद्रपद कृष्ण अष्टमी: “नभस्ये कृष्णाष्टमी” और “श्रावणस्याष्टमी कृष्णा” का मास-भेद मुहूर्तचिन्तामणि-सटीका द्वारा समझाया गया है; दोनों एक ही जन्माष्टमी interval में normalize होते हैं।
- नारदसंहिता 4.33 / नारदपुराण उत्तरभाग 56.151 की श्रावण कृष्ण अमावस्या को पीयूषधारा-टीका शुक्लादि अभिप्राय बताती है; पूर्णिमान्त रूप भाद्रपद है।
- फाल्गुन कृष्ण अमावस्या धर्मसिन्धु, मत्स्यपुराण 17.7–8 और नारदपुराण पूर्वभाग 25.54 में अलग पाठ-समूह है। पूर्वभाग 25.54 का शुक्लादि normalization समानांतर-पाठ से निकला inference है, प्रत्यक्ष टीका-निर्देश नहीं।
- भाद्रपद अमावस्या और चैत्र/फाल्गुन अमावस्या को एक तिथि समझकर merge न करें; वे अलग lunation हो सकती हैं।
- 13वें/14वें मनु के नाम रौच्य/देवसावर्णि और भौत्य/इन्द्रसावर्णि पुराणों में मिलते हैं; अंतिम दो तिथियों से उनका संबंध क्रमाधारित inference है, प्रत्यक्ष नाम-तिथि श्लोक नहीं।

## 5. बाहरी cross-check की सीमा

Drik Panchang की 2026–2031 सूचियों में सामान्यतः वही शुक्ल तिथि-स्थान और भाद्रपद कृष्ण अष्टमी/अमावस्या दिखती हैं। एक-overlap शुक्ल candidate dates भी सूचीबद्ध तारीखों से मेल खाते हैं। दो-overlap मामलों में चयन कभी पहली और कभी दूसरी तारीख है। इससे केवल तिथि-स्थान/खगोलीय खोज की सामान्य संगति corroborate होती है; Drik का चयन-नियम या सार्वभौमिक tie-break सिद्ध नहीं होता।

एक दूसरा स्वतंत्र cross-check, MyPanchang Bangalore 2026, अपनी सूची में 13 प्रविष्टियाँ देता है और 18 मार्च की फाल्गुन अमावस्या (Manvadi 14) शामिल करता है, जबकि Drik New Delhi की 2026 सूची 10 सितंबर की भाद्रपद कृष्ण अमावस्या (Daiva Savarni) दिखाती है और 18 मार्च वाली प्रविष्टि नहीं। MyPanchang उसी 2026 सूची में 31 मई की वैवस्वत प्रविष्टि भी देता है; हमारी पिथौरागढ़ गणना में यह अधिक ज्येष्ठ के interval से मेल खाती है, जबकि Drik सूची 29 जून की नियमित ज्येष्ठ प्रविष्टि देती है। इसलिए अधिकमास में दोनों मासों की गणना/प्रदर्शन-नीति अलग से जाँचना आवश्यक है। यह अंतर केवल तारीख-गणना का नहीं, कृष्ण अमावस्या के स्रोत-पाठ/मास-परंपरा का भी हो सकता है। दोनों सूचियों में से किसी एक को स्वतः निर्णायक न मानें; मूल-पाठ मैट्रिक्स में दर्ज अलग witnesses को अलग ही रखें।

यह निजी शोध-सत्यापन है। इसे public UI में source-link, “verified” badge या प्रकाशन-प्रमाण न बनाएँ।

## 6. निर्णय / अगला शोध चरण

1. शुक्ल के unique-overlap candidates भी `date-selected-needs-source-approval` ही रहें; `selectedDate:null`, `publishable:false`।
2. दो-overlap मामलों में कोई सामान्य earlier/later rule न जोड़ें।
3. कृष्ण की सभी rows `manual-review` रहें; `candidateDate` अंतिम तारीख नहीं है।
4. नियमित और अधिक मास की occurrences अलग रहें। दोनों-मास नियम केवल उन मन्वादि/श्राद्ध प्रसंगों तक सीमित रखें जहाँ स्रोत स्पष्ट है; सामान्य पर्व-व्रतों पर न फैलाएँ।
5. अगला प्राथमिक शोध: दो-overlap शुक्ल मामलों में क्षेत्रीय/मुद्रित पंचांगों के exact tithi-start/end और स्थानीय सूर्योदय का मिलान, विशेषतः पिथौरागढ़ के साथ। मतभेद हों तो स्थान, कर्मकाल, मास-पद्धति और पाठ-परंपरा को अलग दर्ज करें; बहुमत से तारीख न तय करें।

## स्रोत

- धर्मसिन्धु, द्वितीय परिच्छेद, चैत्र मन्वादि निर्णय: https://whm.cdsharma.in/dharma-nirnay?g=ds&p=8&t=path
- निर्णयसिन्धु, द्वितीय परिच्छेद, चैत्र/वैशाख: https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/kamalAkarabhaTTaH/nirNayasindhuH/
- मुहूर्तचिन्तामणि-सटीका 1.57, पीयूषधारा टीका: https://jainqq.org/booktext/Muhurt_Chintamani_Satik/034207
- कृष्ण मन्वादि मूल-पाठ मैट्रिक्स: [krishna-manvadi-primary-witness-matrix-2026-11-30.md](krishna-manvadi-primary-witness-matrix-2026-11-30.md)
- कर्मकाल साक्ष्य: [manvadi-yugadi-window-evidence.md](manvadi-yugadi-window-evidence.md)
- MyPanchang Bangalore 2026: https://www.mypanchang.com/newsite/manvaditithi.php
- Drik 2026: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2026
- Drik 2027: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2027
- Drik 2028: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2028
- Drik 2029: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2029
- Drik 2030: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2030
- Drik 2031: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2031

कोई public festival data, approved date, public name या UI नहीं बदला गया।

## 7. Drik Panchang output audit — rule discovery status

### 7.1 What Drik publishes explicitly

Drik's Manvadi tutorial publishes the fourteen month/tithi identities and their traditional labels. In its listed order these include:
- Chaitra Shukla Tritiya — Swayambhuva
- Chaitra Shukla Purnima — Swarochisha
- Kartika Shukla Purnima — Uttama
- Kartika Shukla Dwadashi — Tamasa
- Ashadha Shukla Dashami — Raivata
- Ashadha Shukla Purnima — Chakshusha
- Jyeshtha Shukla Purnima — Vaivaswata
- Phalguna Shukla Purnima — Savarni
- Ashwina Shukla Navami — Daksha Savarni
- Magha Shukla Saptami — Brahma Savarni
- Pausha Shukla Ekadashi — Dharma Savarni
- Bhadrapada Shukla Tritiya — Rudra Savarni
- Shravana Krishna Amavasya — Daiva Savarni
- Shravana Krishna Ashtami — Indra Savarni

The calendar page displays the corresponding dates and says that the Panchang day begins and ends at sunrise. It does **not** publish a Manvadi-specific rule for selecting between two dates when the tithi touches both days. Nor does the tutorial explain a Purvahna/Aparahna tie-break for Manvadi. Therefore the date list is an output benchmark, not a complete, documented algorithm.

### 7.2 Public output samples captured for comparison

- 2026 New Delhi: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?year=2026
- 2027 Gudivada: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?lang=en&year=2027
- 2031 New Delhi: https://www.drikpanchang.com/panchang/tithi/manvadi/manvadi-days.html?lang=en&year=2031
- Definition and tithi identity list: https://www.drikpanchang.com/tutorials/tithis/manvadi-tithis.html

These pages are retained as privately used research references only. Their locations differ, so their civil dates must not be compared to Pithoragarh without recomputing the same tithi intervals and local sunrise.

### 7.3 What can and cannot be inferred

1. The fourteen tithi identities can be used as a separate Drik reference set. The month labels shown in the calendar are Purnimanta-style for Krishna Paksha (for example, Bhadrapada Krishna Amavasya), while the tutorial's underlying identity list names Shravana Krishna Amavasya. This is a month-label convention, not a different tithi.
2. The calendar's sunrise-to-sunrise day definition does not, by itself, prove that a Manvadi date is selected by sunrise presence. A date can be printed even when the relevant tithi starts after sunrise, so the exact daily tithi interval must be checked.
3. The public pages do not document how Drik resolves a two-day Purvahna/Aparahna overlap, a tithi that is absent at both sunrises but intersects a ritual window, or month identity in an adhika month.
4. We will not encode a guessed rule as Drik logic. A Drik-compatible candidate resolver may be added only after its outputs across multiple years and cities are matched to the underlying local tithi intervals and the inferred rule survives counterexamples.
5. Until that reverse-engineering is complete, the shastric resolver remains separate, all ambiguous cases remain manual-review, and no public Manvadi date is auto-approved from the Drik comparison.

### 7.4 Implementation boundary

This audit is documentation-only. It does not change the festival engine, annual dates, public cards, selectedDate, autoApproved, or publishable fields. Drik is used as a private comparison target; no Drik links or attribution are added to the public Panchang UI.
