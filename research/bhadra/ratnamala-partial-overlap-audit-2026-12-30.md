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

डिफ़ॉल्ट अवधि 2026-01-01 से 2040-12-31 (समावेशी), स्थान-प्रोफ़ाइल Pithoragarh (29.5828°N, 80.2182°E, 1650 m), timezone Asia/Kolkata और Panchang library @ishubhamx/panchangam-js@3.0.0 है। अलग तारीख़-सीमा देने के लिए --from=YYYY-MM-DD और --to=YYYY-MM-DD उपयोग करें। --strict ऐतिहासिक reference aggregate से मिलान करता है; mismatch होने पर exit code 1 लौटाता है।

## ऐतिहासिक aggregate — अभी पुनःपरीक्षण अपेक्षित

पूर्व शोध-रजिस्टर में इसी T/8 model के लिए 2,224 unique Vishti intervals, 1,992 non-partial और 232 partial परिणाम दर्ज हैं। यह aggregate न तो T/8 को शास्त्रीय रूप से सिद्ध करता है, न partial handling का नियम। नई script का strict mode इन्हीं संख्याओं को स्वतंत्र रूप से पुनःगणित करेगा; सफल execution और CSV के निरीक्षण से पहले इसे पुनरुत्पादित परिणाम न कहें।

## शास्त्रीय सीमा — अपरिवर्तित

Jain Quantum 1945 संस्करण, मुद्रित पृ. 35–37 (scan 51–53) की हालिया दृश्य जाँच में:
- तिथि-अवधि का T/8 बनाम स्थिर 7.5 घटी निर्णीत नहीं;
- रत्नमाला के 5/3 घटी खण्डों को वास्तविक विष्टि-अवधि के अनुपात में बदलने का सूत्र नहीं;
- वास्तविक विष्टि के साथ partial overlap को मान्य/अमान्य बताने का नियम नहीं।

काश्यपसंहिता की अलग 30-नाड़ी अंग-सारणी का त्रैराशिक रत्नमाला पर लागू नहीं किया जाएगा। कोई runtime calculation, public UI, approved window या activity gate इस audit के कारण नहीं बदलेगा।
