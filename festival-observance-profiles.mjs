// Explicit observance metadata. Keep IDs, aliases and precedence unchanged.
export const PROFILES = {
  "akshaya-tritiya-purvahna-review": {
    id: "akshaya-tritiya-purvahna-review", aliases: ["akshaya-tritiya"],
    label: "अक्षय तृतीया — पूर्वाह्ण-व्याप्ति", tithiIndices: [2], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "स्थानीय सूर्योदय से मध्याह्न",
    calculationBasis: "vaishakha-shukla-tritiya-purvahna-source-variant-agreement",
    allowedMonths: ["वैशाख"], reviewOnly: true,
    reviewNote: "निर्णयसिन्धु और धर्मसिन्धु के पूर्वाह्ण एवं छह घटिका संबंधी विकल्पों का पृथक परीक्षण; समान निर्णय ही समीक्षा हेतु स्वीकार्य।",
    sourceReview: "nirnayasindhu-dharmasindhu-variant-comparison-review-only"
  },
  "pradosh-trayodashi": {
    id: "pradosh-trayodashi", aliases: ["pradosh", "pradosh-evening"],
    label: "प्रदोष व्रत", tithiIndices: [12, 27], paksha: null,
    decisionMoment: "pradosh", windowLabel: "प्रदोष काल",
    calculationBasis: "three-night-muhurtas-after-local-sunset-night-divided-into-fifteen",
    sourceReview: "secondary-source-crosscheck-complete-primary-source-pending"
  },
  "ekadashi-smarta-udaya": {
    id: "ekadashi-smarta-udaya", aliases: ["smarta-ekadashi", "ekadashi"],
    label: "स्मार्त एकादशी", tithiIndices: [10, 25], paksha: null,
    decisionMoment: "sunrise", windowLabel: "सूर्योदय",
    calculationBasis: "ekadashi-active-at-local-sunrise-first-sunrise-on-vriddhi",
    firstSunriseOnly: true,
    sourceReview: "secondary-source-crosscheck-complete-primary-source-pending"
  },
  "janmashtami-smarta-nishita": {
    id: "janmashtami-smarta-nishita", aliases: ["smarta-janmashtami", "janmashtami"],
    label: "स्मार्त जन्माष्टमी", tithiIndices: [22], paksha: "कृष्ण पक्ष",
    decisionMoment: "nishita", windowLabel: "निशीथ काल",
    calculationBasis: "krishna-ashtami-at-nishita-rohini-as-supporting-evidence",
    nakshatraIndices: [3], nakshatraLabel: "रोहिणी", nakshatraWarning: "rohini-at-nishita-not-confirmed", allowedMonths: ["भाद्रपद"],
    sourceReview: "primary-text-consulted-two-night-tie-break-pending"
  },
  "navratri-udaya": {
    id: "navratri-udaya", aliases: ["navratri-day-count"],
    label: "नवरात्रि — उदयव्यापिनी तिथि", tithiIndices: [0,1,2,3,4,5,6], paksha: "शुक्ल पक्ष",
    decisionMoment: "sunrise", windowLabel: "सूर्योदय",
    calculationBasis: "shukla-pratipada-to-navami-at-sunrise-first-sunrise-on-vriddhi",
    firstSunriseOnly: true, allowedMonths: ["चैत्र", "आश्विन"],
    sourceReview: "secondary-source-crosscheck-complete-primary-source-pending"
  },
  "navratri-maha-ashtami": {
    id: "navratri-maha-ashtami", aliases: ["maha-ashtami-navratri"],
    label: "नवरात्रि महाष्टमी", tithiIndices: [7], paksha: "शुक्ल पक्ष",
    decisionMoment: "sunrise", windowLabel: "सूर्योदय",
    calculationBasis: "ashwin-or-chaitra-shukla-ashtami-at-sunrise-saptami-vedha-review",
    allowedMonths: ["चैत्र", "आश्विन"],
    sourceReview: "primary-text-consulted-translation-review-pending"
  },
  "navratri-navami-udaya": {
    id: "navratri-navami-udaya", aliases: ["maha-navami-udaya"],
    label: "नवरात्रि महानवमी — उदयव्यापिनी", tithiIndices: [8], paksha: "शुक्ल पक्ष",
    decisionMoment: "sunrise", windowLabel: "सूर्योदय",
    calculationBasis: "shukla-navami-at-local-sunrise-fallback-candidate",
    allowedMonths: ["चैत्र", "आश्विन"],
    sourceReview: "primary-text-consulted-translation-review-pending"
  },
  "navratri-navami-ashtami-viddha": {
    id: "navratri-navami-ashtami-viddha", aliases: ["navratri-navami"],
    label: "नवरात्रि महानवमी — अष्टमी-विद्धा", tithiIndices: [7,8], paksha: "शुक्ल पक्ष",
    decisionMoment: "navami-ashtami-viddha", windowLabel: "सूर्यास्त के बाद छह घटिका",
    calculationBasis: "navami-covers-six-ghatis-after-sunset-on-ashtami-sunrise-day",
    requireAllTithis: true, requiredCoverageMs: 6 * 24 * 60000, allowedMonths: ["चैत्र", "आश्विन"],
    sourceReview: "primary-text-consulted-translation-review-pending"
  },
  "navratri-sandhi-puja": {
    id: "navratri-sandhi-puja", aliases: ["sandhi-puja-navratri"],
    label: "नवरात्रि संधि पूजा", tithiIndices: [7,8], paksha: "शुक्ल पक्ष",
    decisionMoment: "sandhi", windowLabel: "अष्टमी–नवमी संधि",
    calculationBasis: "exact-ashtami-navami-tithi-junction",
    requireAllTithis: true, allowedMonths: ["चैत्र", "आश्विन"],
    sourceReview: "primary-text-consulted-translation-review-pending"
  },
  "sankashti-moonrise": {
    id: "sankashti-moonrise", aliases: ["sankashti", "sakat-moonrise"],
    label: "संकष्टी चतुर्थी", tithiIndices: [18], paksha: "कृष्ण पक्ष",
    decisionMoment: "moonrise", windowLabel: "चन्द्रोदय",
    calculationBasis: "krishna-chaturthi-active-at-local-moonrise",
    sourceReview: "pending-primary-source-review"
  },
  "masik-shivaratri-nishita": {
    id: "masik-shivaratri-nishita", aliases: [],
    label: "मासिक शिवरात्रि", tithiIndices: [28], paksha: "कृष्ण पक्ष",
    decisionMoment: "nishita", windowLabel: "निशीथ काल",
    calculationBasis: "sunset-to-next-sunrise-seven-fifteenths-to-eight-fifteenths",
    sourceReview: "pending-primary-source-review"
  },
  "mahashivaratri-nishita": {
    id: "mahashivaratri-nishita", aliases: [],
    label: "महाशिवरात्रि", tithiIndices: [28], paksha: "कृष्ण पक्ष",
    decisionMoment: "nishita", windowLabel: "निशीथ काल",
    calculationBasis: "sunset-to-next-sunrise-seven-fifteenths-to-eight-fifteenths",
    allowedMonths: ["फाल्गुन"],
    sourceReview: "primary-text-consulted-two-night-tie-break-pending"
  },
  "ram-navami-madhyahna": {
    id: "ram-navami-madhyahna", aliases: ["rama-navami"],
    label: "रामनवमी", tithiIndices: [8], paksha: "शुक्ल पक्ष",
    decisionMoment: "madhyahna", windowLabel: "मध्याह्न काल",
    calculationBasis: "chaitra-shukla-navami-at-madhyahna-ashtami-vedha-review",
    allowedMonths: ["चैत्र"],
    sourceReview: "primary-digest-consulted-ashtami-vedha-review-pending"
  },
  // Dharmasindhu II, Chaitra, Jayanti; Nirnayasindhu II, Dashavatara.
  // Only the selected Chaitra Tritiya tradition. Other kalpa variants
  // and the equal-coverage tie rule are not inferred from a generic profile.
  "matsya-jayanti-aparahna": {
    id: "matsya-jayanti-aparahna", aliases: [],
    label: "मत्स्यावतार जयंती", tithiIndices: [2], paksha: "शुक्ल पक्ष",
    decisionMoment: "aparahna", windowLabel: "अपराह्ण काल",
    calculationBasis: "chaitra-shukla-tritiya-local-aparahna-unique-overlap",
    allowedMonths: ["चैत्र"],
    sourceReview: "dharmasindhu-and-nirnayasindhu-dashavatara-aparahna-full-window-precedence-review"
  },
  "vijayadashami-aparahna": {
    id: "vijayadashami-aparahna", aliases: ["vijayadashami", "dussehra"],
    label: "विजयादशमी", tithiIndices: [9], paksha: "शुक्ल पक्ष",
    decisionMoment: "aparahna", windowLabel: "दोपहर बाद का काल",
    calculationBasis: "ashwin-shukla-dashami-at-aparahna-shravana-as-supporting-evidence",
    allowedMonths: ["आश्विन"], nakshatraIndices: [21],
    nakshatraLabel: "श्रवण", nakshatraWarning: "shravana-at-aparahna-not-confirmed",
    sourceReview: "primary-text-consulted-two-day-shravana-tie-break-pending"
  },
  "nag-panchami-special-review": {
    id: "nag-panchami-special-review", aliases: ["nag-panchami", "nag-panchami-madhyahna"],
    label: "नाग पंचमी — धर्मसिंधु के तीन-मुहूर्त नियम से गणना", tithiIndices: [4], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "तीन मुहूर्त और तिथि-वेध",
    calculationBasis: "dharmasindhu-three-muhurta-para-viddha-and-short-tithi-exceptions",
    allowedMonths: ["श्रावण"], reviewOnly: true,
    reviewNote: "धर्मसिंधु (पृ. 44) के अनुसार बाद के दिन सूर्योदय पर पंचमी तीन मुहूर्त तक रहे तो वही दिन लें। यदि पंचमी दो से तीन मुहूर्त रहे तो पूर्वदिन की सूर्योदय-व्याप्त चतुर्थी तीन मुहूर्त से अधिक होने पर बाद का दिन; तीन से कम होने पर पूर्वदिन का पंचमी-स्पर्श जाँचें। एक मुहूर्त या अस्पष्ट सीमा पर अनुमान न लगाएँ। गणना-रिज़ॉल्वर केवल तारीख़ का candidate देता है; स्रोत-स्वीकृति अलग है।",
    sourceReview: "dharmasindhu-p44-and-nirnaya-sindhu-p164-rule-implemented-with-conservative-boundary-review"
  },
  "skanda-shashthi-kartika-review": {
    id: "skanda-shashthi-kartika-review", aliases: ["kanda-sashti", "soorasamharam"],
    label: "कार्तिक स्कन्द षष्ठी — परंपरा अनुसार जाँच", tithiIndices: [5], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "पञ्चमी-षष्ठी संयोग",
    calculationBasis: "panchami-shashthi-purva-viddha-with-regional-tradition-variation",
    allowedMonths: ["कार्तिक"], reviewOnly: true,
    reviewNote: "धर्मसिंधु में पञ्चमी से युक्त षष्ठी का विचार है, जबकि क्षेत्रीय मंदिर-परंपराओं में सूर्योदय और दिन के संयोग से निर्णय बदल सकता है। तमिल सूरसम्हारम् और सामान्य मासिक स्कन्द षष्ठी को एक नियम नहीं मानना चाहिए।",
    sourceReview: "dharmasindhu-and-regional-practice-crosscheck-manual-decision-required"
  },
  "ratha-saptami-review": {
    id: "ratha-saptami-review", aliases: ["ratha-saptami", "magha-saptami", "surya-jayanti"],
    label: "रथ सप्तमी — अरुणोदय और क्षय का निर्णय", tithiIndices: [6], paksha: "शुक्ल पक्ष",
    decisionMoment: "arunodaya-special", windowLabel: "सूर्योदय से 96 मिनट पूर्व अरुणोदय",
    calculationBasis: "magha-shukla-saptami-at-arunodaya-first-day-on-vriddhi-shashthi-yukta-kshaya-exception",
    allowedMonths: ["माघ"], reviewOnly: true,
    reviewNote: "धर्मसिंधु के अनुसार माघ शुक्ल सप्तमी अरुणोदयव्यापिनी होनी चाहिए; दो अरुणोदयों में हो तो पहला दिन। सप्तमी अगले अरुणोदय से पहले क्षीण हो तो षष्ठीयुक्त पूर्वदिन का विशेष अपवाद भी जाँचा जाता है।",
    sourceReview: "dharmasindhu-magha-ratha-saptami-primary-text-rule-implemented-source-approval-pending"
  },
  "chhath-kartika-review": {
    id: "chhath-kartika-review", aliases: ["chhath", "chhath-puja", "surya-shashthi-chhath"],
    label: "छठ पूजा — क्षेत्रीय परंपरा अनुसार जाँच", tithiIndices: [5], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "षष्ठी का सूर्यास्त और अगले दिन का सूर्योदय",
    calculationBasis: "kartika-shukla-shashthi-sunset-arghya-followed-by-saptami-sunrise-arghya",
    allowedMonths: ["कार्तिक"], reviewOnly: true,
    reviewNote: "छठ बिहार, मिथिला और पूर्वांचल की प्रमुख लोक-परंपरा है। संध्या अर्घ्य और अगले दिन उषा अर्घ्य इसके मुख्य अंग हैं। उपलब्ध धर्मसिंधु/निर्णयसिंधु संदर्भों में इसी नाम से एक सर्वमान्य तिथि-निर्णय नहीं मिला; इसलिए इसे केवल कार्तिक शुक्ल षष्ठी के सामान्य मिलान से स्वतः तय नहीं किया जाएगा।",
    sourceReview: "regional-folk-observance-source-crosscheck-primary-rule-not-established"
  },
  "hanuman-jayanti-chaitra-review": {
    id: "hanuman-jayanti-chaitra-review", aliases: ["hanuman-jayanti", "hanuman-janmotsav", "hanuman-jayanti-chaitra-purnima"],
    label: "हनुमान जन्मोत्सव — क्षेत्रीय परंपरा अनुसार जाँच", tithiIndices: [14], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "चैत्र पूर्णिमा",
    calculationBasis: "north-indian-chaitra-purnima-tradition-with-regional-date-variants",
    allowedMonths: ["चैत्र"], reviewOnly: true,
    reviewNote: "उत्तर भारत में चैत्र पूर्णिमा की परंपरा प्रचलित है, जबकि दक्षिण और कुछ अन्य क्षेत्रों में अलग तिथियाँ मानी जाती हैं। इसे एकमात्र सार्वभौमिक हनुमान-जयंती नियम न मानें; क्षेत्रीय परंपरा की पुष्टि के बाद ही तारीख़ तय करें।",
    sourceReview: "regional-traditions-crosschecked-classical-date-rule-not-established"
  },
  "narasimha-jayanti-smarta-review": {
    id: "narasimha-jayanti-smarta-review", aliases: ["narasimha-jayanti", "nrisimha-jayanti", "narasimha-chaturdashi"],
    label: "नृसिंह जयंती — प्रदोष-व्याप्ति का स्मार्त निर्णय", tithiIndices: [13], paksha: "शुक्ल पक्ष",
    decisionMoment: "pradosh", windowLabel: "सूर्यास्त से रात्रि के प्रथम तीन मुहूर्त",
    calculationBasis: "vaishakha-shukla-chaturdashi-pradosh-vyapti-dvaya-or-none-second-day",
    allowedMonths: ["वैशाख"], reviewOnly: true,
    reviewNote: "वैशाख शुक्ल चतुर्दशी प्रदोषव्यापिनी होनी चाहिए। दो दिनों में प्रदोषव्याप्ति हो या दोनों में न हो, तो त्रयोदशी-संसर्ग से बचने के लिए दूसरे दिन का निर्णय; एक ही दिन प्रदोषव्याप्ति हो तो वही दिन।",
    sourceReview: "dharmasindhu-narasimha-jayanti-pradosha-rule-and-two-day-fallback-implemented-source-approval-pending"
  },
  "parashurama-jayanti-pradosha-review": {
    id: "parashurama-jayanti-pradosha-review", aliases: ["parashurama-jayanti", "parashuram-jayanti", "parashurama-avatara-jayanti"],
    label: "परशुराम जयंती — प्रथम याम एवं प्रदोष का विशेष निर्णय", tithiIndices: [2], paksha: "शुक्ल पक्ष",
    decisionMoment: "pradosh", windowLabel: "प्रथम याम का तिथि-निर्णय एवं प्रदोष का पूजनकाल",
    calculationBasis: "vaishakha-shukla-tritiya-first-yama-and-pradosha-source-variant-gate",
    allowedMonths: ["वैशाख"], reviewOnly: true,
    reviewNote: "धर्मसिन्धु के प्रथम याम और निर्णयसिन्धु के प्रदोष एवं पूर्वदिन-विधान को अलग जाँचें। स्पष्ट समान निर्णय ही उम्मीदवार है; विवादित अथवा अनुपलब्ध व्याप्ति में शास्त्रीय समीक्षा आवश्यक है।",
    sourceReview: "nirnayasindhu-dharmasindhu-first-yama-pradosha-variant-comparison-review-only"
  },
  "radha-ashtami-madhyahna-review": {
    id: "radha-ashtami-madhyahna-review", aliases: ["radha-ashtami", "radhashtami", "radha-jayanti"],
    label: "राधाष्टमी — मध्याह्न-व्याप्ति की जाँच", tithiIndices: [7], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "मध्याह्न काल में अष्टमी-व्याप्ति",
    calculationBasis: "bhadrapada-shukla-ashtami-at-madhyahna",
    allowedMonths: ["भाद्रपद"], reviewOnly: true,
    reviewNote: "राधाष्टमी पर भाद्रपद शुक्ल अष्टमी में मध्याह्न काल की पूजा-परंपरा है। सप्तमी-वेध और तिथि के विशेष संयोगों की पूरी जाँच के बाद ही अंतिम दिन तय होगा।",
    sourceReview: "drik-madhyahna-purana-crosscheck-exception-review-pending"
  },
  "shravana-yoga-dwadashi-review": {
    id: "shravana-yoga-dwadashi-review", aliases: ["shravana-yoga-dwadashi", "shravan-dwadashi-yoga"],
    label: "श्रवण योग द्वादशी — संयोग और व्रत-दिन का विशेष निर्णय",
    tithiIndices: [11, 26], paksha: null,
    decisionMoment: "manual-review", windowLabel: "द्वादशी तिथि और श्रवण नक्षत्र का वास्तविक संयोग",
    calculationBasis: "dharma-sindhu-shravana-dwadashi-tithi-nakshatra-yoga-with-separate-ekadashi-dwadashi-fast-decision",
    reviewOnly: true,
    reviewNote: "धर्मसिंधु के विष्णुशृंखला योग में, यदि पहले दिन सूर्योदय पर एकादशी हो, उसी दिन द्वादशी आरम्भ होकर अगले सूर्योदय तक चले, दोनों सूर्योदय-दिनों में द्वादशी-श्रवण संयोग हो और दूसरे दिन द्वादशी दो घटिका से अधिक न बचे, तो पहले दिन का व्रत-निर्णय किया जाता है। रात्रि के प्रथम प्रहर तक श्रवण-संयोग स्वीकार करने वाले मत को अलग से लागू किया गया है। यह चयन स्रोत/प्रकाशन अनुमोदन के अधीन है; अन्य द्वादशी-पूजन अलग रहेंगे।",
    sourceReview: "dharmasindhu-vishnushrinkhala-rule-implemented-real-2030-pithoragarh-candidate-source-approval-pending"
  },
  "vamana-jayanti-madhyahna-review": {
    id: "vamana-jayanti-madhyahna-review", aliases: ["vamana-jayanti", "vamana-dwadashi", "vamana-avatara-jayanti"],
    label: "वामन जयंती — श्रवण नक्षत्र सहित जाँच", tithiIndices: [11], paksha: "शुक्ल पक्ष",
    decisionMoment: "manual-review", windowLabel: "मध्याह्न में द्वादशी और श्रवण नक्षत्र",
    calculationBasis: "bhadrapada-shukla-dwadashi-madhyahna-shravana-yoga-with-ekadashi-exception",
    allowedMonths: ["भाद्रपद"], reviewOnly: true,
    reviewNote: "धर्मसिंधु के अनुसार मध्याह्नव्यापिनी द्वादशी में मध्याह्न या अन्य काल का श्रवण संयोग देखा जाता है। द्वादशी में सर्वथा श्रवण का अभाव और एकादशी में श्रवण होने पर एकादशी का विशेष निर्णय है। वार्षिक गणना पूर्ण तिथि-नक्षत्र चक्र जाँचती है; अन्य संदिग्ध शाखाएँ और पारण समीक्षा में रहें।",
    sourceReview: "dharmasindhu-ii-bhadrapada-vamana-jayanti-annual-cycle-review"
  },
  // Dharmasindhu II, Chaitra, Jayanti; Nirnayasindhu II, Dashavatara.
  // The selected calendar tradition only. Alternative kalpa dates and
  // two-day tie or absence decisions must not be silently substituted.
  "varaha-jayanti-aparahna": {
    id: "varaha-jayanti-aparahna", aliases: ["varaha-jayanti"],
    label: "वराह जयंती", tithiIndices: [2], paksha: "शुक्ल पक्ष",
    decisionMoment: "aparahna", windowLabel: "अपराह्ण काल",
    calculationBasis: "bhadrapada-shukla-tritiya-local-aparahna-unique-overlap",
    allowedMonths: ["भाद्रपद"],
    sourceReview: "dharmasindhu-nirnayasindhu-dashavatara-aparahna-source-reviewed-ties-pending"
  },
  "kurma-jayanti-sayahna-review": {
    id: "kurma-jayanti-sayahna-review", aliases: ["kurma-jayanti"],
    label: "कूर्म जयंती", tithiIndices: [14], paksha: "शुक्ल पक्ष",
    decisionMoment: "sayahna", windowLabel: "सायाह्न काल",
    calculationBasis: "vaishakha-shukla-purnima-local-last-fifth-of-daylight-review",
    allowedMonths: ["वैशाख"],
    sourceReview: "dharmasindhu-nirnayasindhu-sayam-last-daylight-fifth-hypothesis-review"
  },
  "kalki-jayanti-sayahna-review": {
    id: "kalki-jayanti-sayahna-review", aliases: ["kalki-jayanti"],
    label: "कल्कि जयंती", tithiIndices: [5], paksha: "शुक्ल पक्ष",
    decisionMoment: "sayahna", windowLabel: "सायाह्न काल",
    calculationBasis: "shravana-shukla-shashthi-local-last-fifth-of-daylight-review",
    allowedMonths: ["श्रावण"],
    sourceReview: "dharmasindhu-nirnayasindhu-sayam-last-daylight-fifth-hypothesis-review"
  },
  "shani-jayanti-amavasya-review": {
    id: "shani-jayanti-amavasya-review", aliases: ["shani-jayanti", "shaneshchara-jayanti"],
    label: "शनि जयंती — ज्येष्ठ अमावस्या की जाँच", tithiIndices: [29], paksha: "कृष्ण पक्ष",
    decisionMoment: "manual-review", windowLabel: "ज्येष्ठ अमावस्या",
    calculationBasis: "jyeshtha-krishna-amavasya-regional-observance",
    allowedMonths: ["ज्येष्ठ"], reviewOnly: true,
    reviewNote: "शनि जयंती ज्येष्ठ कृष्ण अमावस्या पर मनाई जाती है। पूजा का कोई एक अनिवार्य मुहूर्त मानकर तारीख़ तय नहीं की जाएगी; अमावस्या और स्थानीय परंपरा का मिलान हाथ से होगा।",
    sourceReview: "common-calendar-convention-crosscheck-primary-rule-pending"
  },
  "vinayaka-chaturthi-madhyahna": {
    id: "vinayaka-chaturthi-madhyahna", aliases: ["vinayaka-chaturthi"],
    label: "विनायक चतुर्थी", tithiIndices: [3], paksha: "शुक्ल पक्ष",
    decisionMoment: "madhyahna", windowLabel: "मध्याह्न काल",
    calculationBasis: "sunrise-to-sunset-two-fifths-to-three-fifths",
    sourceReview: "pending-primary-source-review"
  }
};
