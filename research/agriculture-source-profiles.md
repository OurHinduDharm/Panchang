# Source audit following owner-supplied Gemini report
Draft research only; existing public/preview UI remains unchanged.

Directly inspected:
- https://sa.wikisource.org/wiki/कृषिपराशरम् (121–129 and 168–176)
- https://sa.wikisource.org/wiki/अग्निपुराणम्/अध्यायः_१२१ (45–61)
- https://jainqq.org/explore/002342/88 (Nirnayasagar 1945, printed p72, Piyushadhara 2.29)
- https://jainqq.org/explore/002342/89 (printed p73, Hala example, Kashyapa variant)
- https://jainqq.org/explore/002342/92 (2.32–33)
- https://sa.wikisource.org/wiki/बृहत्संहिता/अध्यायः_५४ (54.6,31)
- https://ptvaishnavi.blogspot.com/2024/05/Agni-Puran-chapter-121.html (online Hindi translation; attribution to printed Gita Press not independently verified)

Decisions:
1. Agni Purana Indragni is ordinarily the joint deity of Vishakha, yielding eight stars, not nine. The inspected Hindi translation splits it into Jyeshtha and Krittika, yielding nine; existing agriculture-muhurta.mjs uses that reading. Keep both explicit profiles in research; do not silently change or publish a definitive verdict until printed/commentary comparison. Tithi verse scope remains ambiguous; never impose a hybrid tithi restriction.
2. KP 121–129 supports plough rule. KP 128 actually says Leo serpent fear, Aquarius thief fear (Gemini swapped); omit predictive omens. Source 152–155 seasonal context is separate, not an arbitrary all-season combined Hala filter.
3. KP sowing 170 says excellent, 171 additional weaker result, not blanket prohibition. Verses 174–176 contain distinct month, solar sign and Ardra variants; compute exact ingress/time duration after textual choice, not fixed approximate 56.5–63 degrees. 173 waning moon definition pending. Agni 121.61 defines own weak/full moon period across ashtamis, not Gemini's guessed Krishna threshold. Do not transplant that definition automatically into KP.
4. MC 2.29 Phani: Rahu counted as one; 27 positions. Hala: previous solar star as one; 28 including Abhijit in commentary example; Kashyapa 27 distinct. Do not mod 28 indices by 27. Mean/true Rahu and actual 28-star boundary convention not certified.
5. MC sowing Saturday not explicitly excluded; KP and Hindi Agni exclude it. No union or intersection of traditions unless individually disclosed. MC lagna purity and Phani are pending for final seed verdict. Tree sources with Shravana versus Shatabhisha must remain separate; currently only directly verified Brihat Samhita is implemented. MC transplantation source matches six stars.
6. Agni 57–60 personal checks general; no default good result when birth data absent. Do not conflate nitya Vyatipata/Vaidhriti yoga with Mahapata.
7. Remaining owner report: storage, harvest, ritual first handful, seasonal crop advice, Ghagh–Bhaddari printed edition, Surapala and Kashyapiya sources need direct verification before implementation. Keep folk crop and weather observations separate from modern agronomy; no yield or weather guarantees.
8. A point decision is not an interval. Next: shared interval engine for exact lunar, solar, node, ascendant and tithi boundaries, then browser display after source review. Draft no release. Existing preview's Agni seed heading should be clarified as selected Hindi reading at release.

## Directly verified harvest and grain storage (follow-up)
- Nirnayasagar 1945, printed p.75 / digital p.91: https://jainqq.org/explore/002342/91 . MC 2.31 and Piyushadhara specify 19 stars (Tikshna four, Purvabhadra, Hasta, Krittika, Dhanishtha, Shravana, Mrigashirsha, Swati, Magha, Uttara three, Purvashada, Bharani, Chitra, Pushya), exclusion of Saturn/Mars weekdays and Rikta in either paksha, fixed ascendant. This is for mature grain, not a crop maturity determination. Unlisted stars/ascendants are not prescribed by this verse; no fabricated yield predictions.
- Printed p.76 / digital p.92: https://jainqq.org/explore/002342/92 . MC 2.33 and Piyushadhara specify 17 stars excluding the 10 named stars, Capricorn plus fixed and dual signs (nine), benefic weekdays. The commentary separately defines dhanyavriddhi as lending grain for interest; not a crop-growth or storage recommendation. Do not include it as a separate public feature. No tithi constraint added to this particular source profile; no claim of general exemption from other rules.
- Both are daylight source-profile interval screens; agricultural readiness, moisture and safe storage are separate practical criteria. No universal auspiciousness claim. The existing UI has not been changed by this research branch.


## कृषिपाराशर — 2002 पाण्डेय संस्करण: कटाई, मुष्टिग्रहण और धान्यस्थापन (प्रत्यक्ष पाठ-जाँच)

स्रोत: *कृषि-पाराशरः*, सम्पादक/अनुवादक प्रो. रामचन्द्र पाण्डेय, मोतीलाल बनारसीदास, प्रथम संस्करण 2002. उपलब्ध PDF: https://gramvikas.net/PDF/कृषि%20पराशर%20ऋषि%20पुस्तक.pdf . यह संस्करण-विशिष्ट सत्यापन है; इसे अन्य संस्करणों के सतत श्लोक-क्रम से स्वतः न मिलाएँ।

1. **कृषिखण्ड 132 — धान्यच्छेद (कटाई):** मुद्रित पृ. 58. पाठ में 11 नक्षत्र हैं: आर्द्रा, मघा, मृगशिरा, पुष्य, हस्त, स्वाती, उत्तराफाल्गुनी, उत्तराषाढ़ा, उत्तराभाद्रपदा, मूल और श्रवण। यह परिपक्व धान्य काटने के समय का स्रोत-नियम है; खेत में फसल वास्तव में पक चुकी है या नहीं, इसका निर्धारण नहीं।
2. **कृषिखण्ड 133 — मुष्टिसंग्रहण:** मुद्रित पृ. 58. यह श्लोक सामान्य कटाई नहीं, पहली मुट्ठी/मुष्टिग्रहण पर निषेध बताता है: व्यतीपात, भद्रा (विष्टि), रिक्ता तिथि, वैधृति तथा मंगलवार, शनिवार और बुधवार। मौजूदा interval evaluator में करण और योग की सीमाएँ अभी उपलब्ध नहीं हैं; अतः केवल वार/रिक्ता शर्तों के आधार पर पूर्ण मुहूर्त घोषित नहीं किया जा सकता। इन दोनों श्लोकों को एक नियम में न मिलाएँ।
3. **कृषिखण्ड 161–162 — धान्यस्थापन:** मुद्रित पृ. 62. नक्षत्र: भरणी, रोहिणी, पुनर्वसु, पुष्य, हस्त, मघा, उत्तराफाल्गुनी, उत्तराषाढ़ा, उत्तराभाद्रपदा, मूल, श्रवण, धनिष्ठा, शतभिषा और रेवती। वार: सोमवार, गुरुवार और शुक्रवार। लग्न: मीन। पाठ/अनुवाद में अष्टम भाव को क्रूर ग्रहों से रहित रखने की शर्त भी है। वर्तमान engine उस ग्रहस्थिति को interval रूप में नहीं जाँचता; इसलिए यह प्रोफाइल incomplete रहेगी, पूर्णतः computable नहीं।
4. **कृषिखण्ड 163 — धान्यागार मन्त्र:** यह धान्यागार में मन्त्र लिखकर रखने और लक्ष्मी-पूजन का अनुष्ठानिक निर्देश है; इसे नक्षत्र/लग्न-आधारित भंडारण मुहूर्त न समझें।

कार्यान्वयन:
- kpHarvest केवल श्लोक 132 के 11 नक्षत्रों का अलग स्रोत-प्रोफाइल है।
- kpMushti श्लोक 133 का अलग प्रोफाइल है। रिक्ता तिथि और निषिद्ध वार पर निषेध दिख सकता है; विष्टि, व्यतीपात और वैधृति interval उपलब्ध न होने के कारण शेष मामलों में परिणाम incomplete रहेगा।
- kpStorage श्लोक 161–162 का अलग प्रोफाइल है। नक्षत्र/वार/मीन लग्न मिल जाने पर भी अष्टम भाव की ग्रह-शुद्धि जाँचे बिना परिणाम incomplete रहेगा।
- KP 163 का मन्त्र UI-मुहूर्त गणना में शामिल नहीं है।
- यह पारंपरिक पाठ-आधारित समय-सूचना है, आधुनिक कृषि सलाह नहीं। फसल की वास्तविक परिपक्वता, नमी, मौसम, सुरक्षित कटाई और भंडारण के व्यावहारिक मानदंड अलग हैं।
