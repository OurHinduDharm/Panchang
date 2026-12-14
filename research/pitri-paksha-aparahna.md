# महालय, पितृपक्ष और भरणी श्राद्ध — गणना प्रमाण

- [धर्मसिन्धु, प्रथम परिच्छेद, दर्श-निर्णय, उद्देश 24](https://whm.cdsharma.in/dharma-nirnay?g=ds&p=5&t=path): पञ्चधा विभक्त दिन का चौथा भाग अपराह्ण; एक दिन में व्याप्ति हो तो वही, असमान आंशिक व्याप्ति में अधिक, पूर्ण व्याप्ति दोनों में हो तो उत्तर दिन। समान आंशिक व्याप्ति में क्षय/वृद्धि/साम्य की तुलना पूर्व तिथि से होती है, मात्र सूर्योदय-गणना नहीं। दोनों अपराह्णों में अभाव में साग्निक/निरग्निक भेद है।
- [धर्मसिन्धु, द्वितीय परिच्छेद, महालय](https://www.transliteral.org/pages/z80430224929/view): मृततिथौ सकृन्महालय में दर्शवत् अपराह्ण-व्याप्ति का मत। [अथ महालय](https://www.transliteral.org/pages/z80430224341/view): भाद्रपद अपरपक्ष (अमान्त नाम; परियोजना पूर्णिमान्त आश्विन कृष्ण) प्रतिपदा से दर्श तक; विशेष महालयों का पृथक विधान।
- [धर्मसिन्धु, श्राद्धे भरण्यादि नक्षत्र](https://www.transliteral.org/pages/z80628060117/view): अपराह्ण-व्यापिनी भरणी; महालय शुद्ध मास में। अन्य ग्रंथकारों के सूर्योदय/सूर्यास्त मत भी उल्लिखित हैं। [दृक् पंचांग भरणी श्राद्ध](https://www.drikpanchang.com/shraddha/nakshatra/bharani-shraddha-date-time.html?lang=hi) में अपराह्ण-व्याप्ति की पुष्टि।

गणना में एक दिन का साक्ष्य, पूर्ण बनाम आंशिक, अधिक असमान व्याप्ति तथा दोनों पूर्ण का दर्श-उपमान अलग दर्ज। समान/एक मिनट के निकट व्याप्ति, अभाव, शाखा-विशेष और संन्यासी/चतुर्दशी के विशेष अनुष्ठान स्वतः चयनित नहीं। पूर्णिमा श्राद्ध को कृष्ण महालय से अलग रखें; दर्श के नियम का पूर्णिमा पर प्रयोग अभी समीक्षा है। अपराह्ण के प्रत्येक खंड में पूर्ण नक्षत्र साक्ष्य अपेक्षित; रिक्ति होने पर भरणी की तिथि न चुनें। अधिक आश्विन महालय के लिए ग्राह्य नहीं। किसी प्रकाशित कार्ड की तारीख नहीं बदली गई। पितृपक्ष प्रारम्भ, मृततिथि श्राद्ध, सर्वपितृ अमावस्या, भरणी और संकष्टी/एकादशी जैसे संयुक्त कार्डों का निर्णय पृथक रखा गया है। `ritualCandidateDate` समीक्षा-प्रत्याशी है, न कि अंतिम चयन।

## वार्षिक नक्षत्र-अन्तराल सुधार
2030-09-22 (पुनर्वसु/पुष्य), 2030-09-27 (उत्तराफाल्गुनी/हस्त), 2031-10-08 (आर्द्रा/पुनर्वसु) के मूल JSON में क्रमागत सूचकांकों के बीच ठीक 60 सेकंड का cursor offset मिला। यह वही scanner pattern है जो तिथि में पहले दर्ज था। साझा normalizeAnnualIndexedIntervals केवल क्रमागत वैध सूचकांक, सकारात्मक मूल अन्तराल और ठीक 60000 ms के अंतर पर अगला आरम्भ पिछले अन्त से जोड़ता है। मूल JSON अपरिवर्तित; अन्य अंतर, असंगति व नक्षत्र-क्रम की त्रुटि strict coverage validator में अस्वीकृत रहेंगी। यह scanner boundary convention है, नई स्वतंत्र खगोलीय boundary refinement नहीं। महाभरणी की गणना समीक्षा-प्रत्याशी ही रहेगी।


## स्वतंत्र निर्णय का एकीकरण (#660 के बाद)
सामान्य मृततिथि महालय के प्रतिपदा–त्रयोदशी वाले निर्णय अब review-only selected dates हैं। महाभरणी के लिए शुद्ध महालय के पूर्ण 15 तिथि चक्र, अपराह्ण के भीतर सम्पूर्ण नक्षत्र-अन्तराल साक्ष्य और एकमात्र भरणी-व्याप्त दिन आवश्यक हैं। ऐतिहासिक कार्ड का पंचमी लेबल अगले वर्ष का तिथि-नियम नहीं है। सर्वपितृ अमावस्या के लिए पूर्ण शुद्ध पक्ष तथा अमावस्या का एकमात्र चक्र और सिद्ध दर्श-अपराह्ण प्राथमिकता ली जाती है; समान/अभाव के अपवाद अभी नहीं चुने जाते। धर्मसिन्धु द्वितीय परिच्छेद, [अथ महालय](https://www.transliteral.org/pages/z80430224341/view) तथा [महालय](https://www.transliteral.org/pages/z80430224929/view) अमावस्या, भरणी एवं दर्शवत् अपराह्ण का आधार देते हैं। तृतीय परिच्छेद के [मराठी अनुवाद](https://www.transliteral.org/pages/z80628060117/view) में भरणी की अपराह्ण-व्याप्ति तथा अन्य ग्रंथकारों के मत स्पष्ट हैं।

स्वतंत्र पिथौरागढ़ वार्षिक गणना में महाभरणी 2030-09-16, 2031-10-03; सर्वपितृ अमावस्या 2030-09-27, 2031-10-15 है। [सितम्बर 2030](https://www.drikpanchang.com/festivals/month/festivals-september.html?lang=en&year=2030) एवं [अक्टूबर 2031](https://www.drikpanchang.com/festivals/month/festivals-october.html?year=2031) की नई दिल्ली सूची में दोनों तिथियाँ समान हैं। यह अन्य स्थान का स्वतंत्र सहायक मिलान है, पिथौरागढ़ के स्थानीय मुहूर्तों का सत्यापन नहीं। पिथौरागढ़ की प्रत्यक्ष भरणी संदर्भ पृष्ठ इस समीक्षा में सुलभ नहीं हुए। चयन केवल review-only है; सामान्य अमावस्या, दर्श कार्ड, पूर्णिमा और विशेष चतुर्दशी के स्वतंत्र निर्णय अप्रभावित हैं।


## मासिक दर्श, अधिकमास और चक्र-पहचान (#664)
धर्मसिन्धु प्रथम परिच्छेद, उद्देश 4 [तत्रवर्ज्यावर्ज्यनिर्णय](https://whm.cdsharma.in/dharma-nirnay?g=ds&p=1&t=path) में “नित्यश्राद्धमूनमासिकादिश्राद्धानि दर्शश्राद्धञ्च मलेपिकुर्यात्” — दर्शश्राद्ध शुद्ध तथा अधिक दोनों मासों में करना है। महालय के शुद्ध-मास नियम को दर्श पर लागू नहीं करना है। [दर्श-निर्णय उद्देश 24](https://whm.cdsharma.in/dharma-nirnay?g=ds&p=5&t=path) के अपराह्ण नियम लागू हैं। दोनों अपराह्णों के अभाव में माधवमत में साग्निक सिनीवाली (पूर्व दिन), निरग्निक कुहू (उत्तर दिन); अन्य शाखागत मत भी हैं, अतः default चयन नहीं।

समान मास-नाम और प्रकार किसी चान्द्र घटना की अद्वितीय पहचान नहीं हैं। 2030 में दो सामान्य पौष अमावस्याएँ वास्तविक अलग चक्र हैं; 2031 में भाद्रपद के सामान्य और अधिक चक्र अलग हैं। प्रत्येक पूर्ण तिथि-चक्र की आरम्भ/अन्त सीमा से identity बनती है। केवल source-year में पुराने दिनांक का प्रयोग cycle membership पहचानने के लिए है, गणितीय तिथि चुनने के लिए नहीं। अनेक target-year cycles पर एक ऐतिहासिक कार्ड की मनमानी mapping नहीं। सभी गणितीय चक्र annual review में अलग रहते हैं; सामान्य अमावस्या, दर्श और अन्य पर्वों को एक ही नियम से नहीं चुनना है।

संदर्भ तुलना (अन्य स्थान, स्थानीय पिथौरागढ़ मुहूर्तों का प्रमाण नहीं):
- [दृक् पंचांग नई दिल्ली जनवरी 2030](https://www.drikpanchang.com/panchang/month-panchang.html?date=30%2F01%2F2030): दर्श 3 जनवरी; पौष अमावस्या 4 जनवरी।
- [दृक् पंचांग नई दिल्ली दिसम्बर 2030](https://www.drikpanchang.com/panchang/month-panchang.html?date=09%2F12%2F2030&lang=en): दर्श और पौष अमावस्या 24 दिसम्बर।
- [AstroSage नई दिल्ली 2030](https://panchang.astrosage.com/festival/amavasya/paush-amavasya?calview=1&date=2030&language=en): पौष अमावस्या 4 जनवरी और 24 दिसम्बर।
- [दृक् पंचांग नई दिल्ली सितम्बर 2031](https://www.drikpanchang.com/panchang/month-panchang.html?date=10%2F09%2F2031): अधिक दर्श एवं अधिक भाद्रपद अमावस्या 16 सितम्बर।

आवर्ती व्रत-पर्वों के लिए आगे यही चक्र-आधारित दृष्टि अपनानी है, पर अधिकमास में ग्राह्यता प्रत्येक अनुष्ठान के स्वतंत्र शास्त्रीय नियम से तय होगी। क्षयमास और वर्ष-सीमा के अपूर्ण चक्र में अनुमान नहीं। वार्षिक review गणना सार्वजनिक अनुमोदन नहीं है।


## 2026 स्थानीय प्रमाण और 2033–2034 पक्ष-सीमा

8 Dec 2026 owner-copied Drik Panchang references (local context: Pithoragarh). Source: https://www.drikpanchang.com/shraddha/tithi/pratipada-shraddha-date-time.html?year=2026 ; related yearly tithi and nakshatra detail pages.

- Sep 26 Purnima Shraddha; Sep 27 Pratipada; Sep 28 Dwitiya; Sep 29 Tritiya and Maha Bharani; Sep 30 Chaturthi and Panchami; Oct 1 Shashthi; Oct 2 Saptami; Oct 3 Ashtami; Oct 4 Navami; Oct 5 Dashami; Oct 6 Ekadashi; Oct 7 Dwadashi and Magha Shraddha; Oct 8 Trayodashi; Oct 9 Chaturdashi; Oct 10 Sarvapitri Amavasya.
- Pratipada Sep 26 22:18 to Sep 27 20:58 IST; Kutup 11:36–12:24; Rauhina 12:24–13:12; Aparahna 13:12–15:36 on Sep 27. Test reference only; never date/time inputs. Purnima, Chaturdashi and Magha Shraddha remain separate rules, not promoted by ordinary Mahalaya selection.
- #850 CI logs prove 2033 and 2034 lack regular index 15 while later physical tithis are present. Recover only an actual complete index-15 interval physically joining a uniquely contiguous, independently regular Ashwin index 16–29 sequence; require actual neighbouring index 14 and 16, complete daily partitions, and no explicit conflicting adhika interval. Preserve original month labels and recovery basis. Purnimanta month identity is constant within the Krishna paksha. No invented tithi boundaries. All 2026 ordinary reference dates and local daylight divisions are regression witnesses.
- Bharani 2038 and 2039 has two Aparahna dates. Retain both candidates until separate reference and source-specific precedence are confirmed.


## 2033–2039 local app comparison (owner screenshots, 8 Dec 2026)

Pithoragarh, IST. Reference witnesses only:
- 2033 Pratipada Shraddha Sep 9; tithi Sep 9 07:49 – Sep 10 04:14; Kutup 11:41–12:31, Rauhina 12:31–13:21, Aparahna 13:21–15:52.
- 2034 Pratipada Shraddha Sep 28; tithi Sep 28 08:26 – Sep 29 05:31; Kutup 11:36–12:24, Rauhina 12:24–13:11, Aparahna 13:11–15:35.
- 2038 Maha Bharani Sep 18; nakshatra Sep 17 15:07 – Sep 18 18:10; Aparahna Sep 18 13:17–15:44. Previous CI computed only ~37 minutes of Bharani in Sep 17 Aparahna, full ~147 minutes on Sep 18.
- 2039 Maha Bharani Sep 7; nakshatra Sep 7 11:04 – Sep 8 13:24; Aparahna Sep 7 13:23–15:54. Previous CI computed full ~151 minutes on Sep 7, only ~2 minutes on Sep 8.

Dharmasindhu, [Shraddhe Bharanyadi Nakshatra](https://www.transliteral.org/pages/z80628060117/view), directly supports Aparahna-vyapini Bharani and regular-month Mahalaya; the exact two-day full-over-partial priority is an inference corroborated by both local app comparisons, not a verbatim textual rule. Reuse measured interval intersections and select only a unique full Aparahna against one partial on consecutive days, after complete paksha and nakshatra validation. Both-full, both-partial or invalid coverage remain held. No reference date is an input to the resolver. 

## December 12 release audit: 2027–2030 monthly Darsha labels

- The existing annual monthly evaluator checked all 50 complete Pithoragarh new-moon cycles with both adjoining civil years. An independent Swiss Ephemeris 2.10.03 Moshier scan (geocentric apparent lunar elongation −12° to 0°, standard upper-limb solar rise/set for 29.5828°N, 80.2182°E, 1650 m) reproduced the 49 astronomical Aparahna selections; the one no-overlap cycle was the already published 24 November 2030 Siniwali calendar label, not a universal shraddha date. No new tradition-dependent dates were added.
- 29 separately missing Darsha cards were added; the 13/12/12/13 inventories for 2027–2030 now have one Darsha identity per physical cycle. 27 November 2027 Darsha (full local Aparahna) and the established 28 November Margashirsha Amavasya stay distinct; [Delhi Drik corroboration](https://www.drikpanchang.com/vrats/amavasyadates.html?lang=en&year=2027) is not a local muhurta reference. The Phalguna Darsha date is based on Aparahna, not inferred from the general new-moon date: on 24 and 25 February 2028 the local tithi covers both full Aparahnas, so the established Dharmasindhu rule selects 25 February ([dated Delhi cross-check](https://www.drikpanchang.com/panchang/month-panchang.html?date=25%2F02%2F2028&lang=en)). Adhika Chaitra Darsha 13 April 2029 is separate from ordinary Chaitra.
- With shared physical cycle and date evidence, the Darsha label stays on 31 May 2030 and is not repeated inside the existing 1 June composite. Its other rite names, card text, article and date remain intact. [Delhi cross-check](https://www.drikpanchang.com/telugu/panchanga/telugu-day-panchanga.html?date=31%2F05%2F2030). For 2028 Jyeshtha, 23 May has greater local overlap (about 124 minutes vs 17 on 24 May), but the existing composite on 24 May remains unchanged; no second Darsha is published. A local convention/source would be needed to revise this approved card. This release changes neither the underlying rule nor any already published civil date.
