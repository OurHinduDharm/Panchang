# रत्नमाला भद्रा — 2026–2040 case-level audit workflow

**उद्देश्य:** 1945 निर्णयसागर मुहूर्तचिन्तामणि / पीयूषधारा के रत्नमाला 8-प्रहर मॉडल के अंतर्गत वास्तविक विष्टि-करण और नामित मुख/पुच्छ समय-खंडों के गणितीय overlap को प्रत्येक occurrence के लिए पुनरुत्पाद्य बनाना। यह स्रोत-विवाद का निर्णय या public muhurta approval नहीं है।

## क्या जाँचा जाएगा

हर unique वास्तविक Vishti interval के लिए audit:
1. आस-पास के तीन स्थानीय पंचांग-दिनों से contiguous karana rows जोड़ता है।
2. उसी वास्तविक interval से पूरा सम्बद्ध तिथि-आरम्भ/अन्त और पूर्वार्ध/उत्तरार्ध findBhadraTithi() से खोजता है।
3. 1945 पीयूषधारा की आठ Ratnamala मुख/पुच्छ प्रहर-संख्याओं को जस का तस रखता है।
4. मौजूदा गणितीय model को पुनर्निर्मित करता है: एक प्रहर T/8, मुख T/12, पुच्छ T/20। यह केवल audit model है, शास्त्रीय रूप से निर्णीत अवधि नहीं।
5. हर नामित window को contained, partial या no-overlap वर्ग देता है। यदि किसी एक window में वास्तविक विष्टि-अन्तराल के बाहर भी हिस्सा जाता है, तो उस occurrence का outcome partial है। कोई भाग आंशिक होने से अन्य भाग स्वतः निषिद्ध नहीं होता।

## चलाने की विधि

Repository root से:

```sh
npm install --no-save @ishubhamx/panchangam-js@3.0.0
node scripts/audit-ratnamala-bhadra-overlaps.mjs --csv=/tmp/ratnamala-bhadra-2026-2040.csv --json=/tmp/ratnamala-bhadra-2026-2040-summary.json --strict
```

डिफ़ॉल्ट अवधि 2026-01-01 से 2040-12-31 (समावेशी), स्थान-प्रोफ़ाइल Pithoragarh (29.5828°N, 80.2182°E, 1650 m), timezone Asia/Kolkata और Panchang library @ishubhamx/panchangam-js@3.0.0 है। अलग तारीख़-सीमा देने के लिए --from=YYYY-MM-DD और --to=YYYY-MM-DD उपयोग करें। --strict पुनरुत्पाद्य CI baseline से unique तथा civil-day गणना मिलाता है; mismatch होने पर exit code 1 लौटाता है।

## CI में पुनरुत्पादित परिणाम

61,000 ms tithi-boundary tolerance वाले संशोधन के बाद 2026-01-01 से 2040-12-31 की पूरी गणना में:
- **1,484 unique विष्टि-अंतराल**: 1,221 complete, 263 partial, 0 unresolved।
- **2,231 civil-day observations**: 1,829 complete, 402 partial, 0 unresolved।
- 747 अतिरिक्त day observations वही unique interval दूसरी स्थानीय तारीख़ पर overlap करने से हैं; उन्हें अलग खगोलीय घटना नहीं गिना गया।
- किसी unique start के लिए परस्पर-विरोधी end-time नहीं मिला।

पूर्व शोध-रजिस्टर का 2,224 / 1,992 / 232 aggregate इस पुनरुत्पाद्य गणना से **मेल नहीं खाता**। इसलिए उसे सत्यापित परिणाम नहीं माना जा रहा और न ही उसे baseline को जबरन पास कराने के लिए इस्तेमाल किया गया है। नया baseline exact engine/version, interval de-duplication और civil-day scope के साथ CI में जाँचा जाता है।

## शास्त्रीय सीमा — अपरिवर्तित

Jain Quantum 1945 संस्करण, मुद्रित पृ. 35–37 (scan 51–53) की हालिया दृश्य जाँच में:
- तिथि-अवधि का T/8 बनाम स्थिर 7.5 घटी निर्णीत नहीं;
- रत्नमाला के 5/3 घटी खण्डों को वास्तविक विष्टि-अवधि के अनुपात में बदलने का सूत्र नहीं;
- वास्तविक विष्टि के साथ partial overlap को मान्य/अमान्य बताने का नियम नहीं।

काश्यपसंहिता की अलग 30-नाड़ी अंग-सारणी का त्रैराशिक रत्नमाला पर लागू नहीं किया जाएगा। runtime में केवल तिथि-सीमा मिलान की तकनीकी tolerance 60,000 ms से 61,000 ms की गई है: pinned Panchang engine के कुछ Vishti आरम्भ पूर्ण तिथि-सीमा से 60.1 s बाद निकलते हैं। यह एक सेकंड का rounding cushion है; इससे T/8, 5/3 घटी की अवधि, prahara pairing, overlap का अर्थ, niwas/parihara या किसी गतिविधि की eligibility नहीं बदली गई।
