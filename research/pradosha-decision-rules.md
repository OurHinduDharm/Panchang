# प्रदोष व्रत — स्वतंत्र निर्णय नियम और प्रमाण-अभिलेख

स्थिति: शोध और regression सत्यापन; सार्वजनिक अनुमोदन नहीं। Issue #546, PR #835।
## 1. शास्त्रीय विधान
धर्मसिन्धु, प्रथम परिच्छेद, त्रयोदशीनिर्णय, उद्देश 19 (डिजिटल मूलपाठ: https://whm.cdsharma.in/dharma-nirnay?g=ds&p=4&t=path ; मुद्रित संस्करण से पुनः मिलान शेष)।
- सूर्यास्त के बाद तीन मुहूर्त में त्रयोदशी की व्याप्ति विचारणीय।
- दोनों दिन समान व्याप्ति या दोनों में सर्वथा अव्याप्ति होने पर उत्तर दिन।
- पूर्व दिन की अधिक व्याप्ति तभी ग्राह्य जब शिवपूजा और भोजन के लिए पर्याप्त काल हो; अन्यथा उत्तर दिन।
- उत्तर दिन की अधिक व्याप्ति में उत्तर दिन।
- ग्रन्थ के इस प्रकरण में पर्याप्तता का निश्चित मिनट या घटिका-मान निर्दिष्ट नहीं मिला। 'तदाधिक्य' का अर्थ अधिक व्याप्ति है या दोनों की व्याप्ति का अन्तर, इस सूक्ष्म व्याख्या की भी समीक्षा शेष है।

## 2. स्वतंत्र गणितीय मॉडल
स्थानीय सूर्यास्त S, अगला सूर्योदय R, उसी त्रयोदशी के वास्तविक आरम्भ A और अन्त B। सभी समय एक ही absolute time scale पर।
- प्रदोष अन्त E = S + (R-S)/5 (रात्रि के 15 मुहूर्त में से तीन; यह स्थानीय रात्रिमान पर आधारित अपनाया गया गणना convention है)।
- व्याप्ति V = max(0, min(B,E)-max(A,S)).
- पहले और दूसरे दिन की व्याप्ति अलग निकालें। लगातार, पूर्ण, प्रमाणित सूर्योदय-से-सूर्योदय तिथि partitions अनिवार्य।
- समान व्याप्ति (दोनों पूर्ण होने सहित) में उत्तर; एक पूर्ण व्याप्ति को आंशिक पर प्राथमिकता; केवल उत्तर व्याप्ति में उत्तर। दोनों शून्य में उत्तर।
- आंशिक असमान व्याप्ति में उत्तर की स्पष्ट अधिकता हो तो उत्तर; पूर्व की स्पष्ट अधिकता में पर्याप्तता जाँचें।
- परीक्षणाधारित पर्याप्तता candidate G=(R-S)/30=प्रदोष अवधि/6; निकटतम पूर्ण मिनट में round(Vपूर्व/60s) ≥ round(G/60s) होने पर पूर्व, कम होने पर उत्तर। यह सामान्य नियम का गणितीय operational model है, न कि मूल ग्रन्थ का स्पष्ट घटिका-विधान। वास्तविक ऋतु/स्थान से G बदलेगा।
- एक मिनट की कृत्रिम रोक हटाई गई। सम्पूर्ण सतत खगोलीय intervals पर वास्तविक व्याप्ति तुलना से निर्णय; समान व्याप्ति में उत्तर। पर्याप्तता के लिए निकटतम पूर्ण मिनट की inclusive तुलना। एक मिनट के भीतर तुलना होने पर internal precision flags सुरक्षित, सार्वजनिक तिथि को केवल इस कारण अनिर्णीत नहीं करते। अधूरे/विरोधी खगोलीय inputs अब भी अस्वीकार।
- विकल्प: पूरा स्थानीय मुहूर्त (रात्रिमान/15), निश्चित 24 मिनट, स्थानीय रात्रि घटिका। पहले विकल्प को मुंबई 2026 के उदाहरण ने खण्डित किया; स्थानीय घटिका को कोटा का निर्णय समर्थन देता है, पर निश्चित 24 मिनट को निर्णायक रूप से खण्डित नहीं करता।
- भविष्य में स्पष्ट प्रथम-पाठ प्रमाण या मजबूत सीमा-विभेदक उदाहरण मिलने पर मॉडल बदला जा सकता है; production में नगर/वर्ष विशेष date overrides नहीं।

## 3. सत्यापन और निर्णय का कारण
निम्न संदर्भ केवल regression evidence हैं, calculator का input नहीं। सूर्य/चन्द्र के भूकेन्द्रीय तिथि संक्रमण तथा स्थानीय उदय-अस्त की गणना स्वतंत्र Swiss Ephemeris Moshier से की गई; नीचे के संदर्भ समय निकटतम प्रदर्शित मिनट हैं, न कि engine के exact परिणाम।
| स्थान / तिथि | संदर्भ में चयन | मॉडल में कारण |
|---|---|---|
| मुंबई 28 फरवरी 2026 | पूर्व | स्वतंत्र पूर्व व्याप्ति 26.865 min, उत्तर 25.589 min; पूरे स्थानीय मुहूर्त से कम, स्थानीय घटिका से अधिक |
| दिल्ली उसी चक्र में | उत्तर | 5.888 बनाम 48.635 min, उत्तर अधिक |
| मुंबई 20 जनवरी 2031 | पूर्व | स्थानीय प्रदोष में 43 मिनट संदर्भ व्याप्ति; पर्याप्त पूर्व |
| दिल्ली 21 जनवरी 2031 | उत्तर | पूर्व व्याप्ति स्वतंत्र लगभग 15.012 min; उत्तर शून्य; पूर्व अपर्याप्त |
| कोटा 21 जनवरी 2031 | उत्तर | स्वतंत्र पूर्व व्याप्ति 24.024 min, स्थानीय घटिका 26.375 min, उत्तर शून्य; पूर्व अपर्याप्त |
| कोलकाता 16 अक्टूबर 2028 | उत्तर | पूर्व में अल्प/अपर्याप्त व्याप्ति, उत्तर शून्य |
| पिथौरागढ़ 3 मई 2027 | पूर्व | संदर्भ पूर्व व्याप्ति 51 मिनट; पर्याप्त पूर्व और अधिक व्याप्ति |

कोटा में स्वतंत्र पूर्व व्याप्ति निश्चित 24 मिनट से केवल लगभग 1.4 सेकंड अधिक है। Ephemeris, observer, क्षितिज और मिनट rounding से निष्कर्ष बदल सकता है; इसलिए इसे अकेले निर्णायक प्रमाण न मानें। प्राथमिक स्वतंत्र audit के 75/75 परिणाम निश्चित 24 मिनट वाले पुराने मॉडल के थे, नवीनतम स्थानीय मॉडल के नहीं। नवीनतम head पर सारे परीक्षण पुनः चलना आवश्यक।

संदर्भ:
- https://www.drikpanchang.com/vrats/pradoshdates.html?geoname-id=1266049&year=2031 (कोटा, स्वामी द्वारा प्रदत्त)
- https://www.drikpanchang.com/vrats/pradoshdates.html?geoname-id=1275339 (मुंबई)
- https://github.com/OurHinduDharm/Panchang/issues/546#issuecomment-7491233338
- https://github.com/OurHinduDharm/Panchang/pull/835#issuecomment-7491551869

## 4. पूजा मुहूर्त और नाम
सामान्यतः पूजा अवधि [S,E] और [A,B] का intersection। जब दो-दिवसीय स्वतंत्र निर्णय उत्तर दिन चुनता है और वहाँ व्याप्ति शून्य है, तो संदर्भ में देखे गए आचार के अनुरूप पूरा स्थानीय प्रदोषकाल दिखाने का candidate; साथ में स्पष्ट अव्याप्ति सूचना। धर्मसिन्धु का उत्तर-दिन विधान दिन का आधार है; पूर्ण fallback पूजा अवधि की पृथक प्रत्यक्ष ग्रन्थ-प्रमाण पुष्टि शेष है। मनमाने कार्ड, गलत पक्ष, अधूरे partitions अथवा गलत स्थानीय दिन के लिए fallback नहीं।
वार चुने गए स्थानीय civil date से; पक्ष तिथि-चक्र 12 (शुक्ल) या 27 (कृष्ण) से। पुराने content keys और विवरण सुरक्षित। प्रकाशित लेख उपलब्ध न होने पर लिंक न बनाएँ।

## 5. Audit contract
प्रत्येक दो-दिवसीय परिणाम में selectedDate, reason, दोनों दिनों का coverageMs, windowMs, full तथा cycle identity संरक्षित। reason codes: dharmasindhu-neither-pradosha-later, dharmasindhu-later-only-pradosha, dharmasindhu-both-full-pradosha-later, dharmasindhu-earlier-full-pradosha-sufficient, dharmasindhu-later-full-pradosha, dharmasindhu-equal-pradosha-later, dharmasindhu-later-greater-pradosha, pradosha-earlier-sufficient-calibrated-local-night-ghati, pradosha-later-earlier-insufficient-calibrated-local-night-ghati, तथा incomplete-data holds; close comparisons carry precision evidence। कार्यान्वयन: pradosha-decision.mjs, annual adapter और festival-muhurta.js।
इस दस्तावेज को सार्वजनिक पंचांग कार्ड में न दिखाएँ। निर्णय तिथि और पूजा-अवधि दोनों के परीक्षण, local runtime input adapter और release gates सफल होने पर ही प्रकाशन।

## 6. स्वतंत्र पुनर्गणना और अतिरिक्त प्रमाण
IGNOU अध्ययन-सामग्री, व्रत निर्णय, मुद्रित पृष्ठ 278: https://egyankosh.ac.in/bitstream/123456789/80293/1/Block-4.pdf#page=28 — धर्मसिन्धु की व्याख्या में तिथि-समाप्ति से पहले पूजा/भोजन का पर्याप्त समय आवश्यक बताया गया है। डिजिटल parsed text जाँचा; पृष्ठ-चित्र retrieval असफल।
Swiss Ephemeris 2.10.03 Moshier, apparent geocentric ecliptic Sun/Moon, upper-limb rise/set, elevation 0, 15°C, default pressure, independent Brent root solving: पुनर्गणना (minutes, first/second/local night ghati): Mumbai Feb 2026 26.728 / 25.815 / 24.480; Delhi same cycle 5.743 / 48.876 / 24.877; Mumbai Jan 2031 42.202 / 0 / 25.686; Delhi 14.856 / 0 / 26.793; Kota 24.019 / 0 / 26.375; Kolkata Oct 2028 22.518 / 0 / 24.751; Pithoragarh May 2027 49.748 / 44.010 / 21.272. Seven reference dates agree. Mumbai earlier advantage is only 0.913 minute (~55 seconds): a blanket 60-second hold would discard a known correct decision. This refutes the blanket hold, not the need for sensitivity evidence. New regression fixture uses independently computed millisecond timestamps. Local ghati model remains an inferred policy, not unique proof. Bundi (24.643 / 26.405) and Jahazpur (25.890 / 26.426) have fixed-24 vs local-ghati predictions differing; their annual reference URLs did not open, so do not count them as verified. No reference dates enter the solver.

8 Dec 2026 update: minute comparator adopted in review-only shared resolver after 122 historic dates unchanged and six pinned-scanner boundary cases matched. Exact independent ephemeris may disagree within a minute; retain raw evidence and do not claim explicit textual prescription. See research/pradosha-bundi-jahazpur-2031-audit.md for rationale and final release gates.
