# वर्तमान गोचर फल — परियोजना योजना

स्थिति: शोध/योजना; कोई सार्वजनिक फलादेश या नई गणना सुविधा अभी स्वीकृत नहीं।

## 1. उद्देश्य

OurHinduDharm के सार्वजनिक Panchang और Android ऐप के लिए ऐसा वर्तमान गोचर-आधारित समयफल विकसित करना जो उपयोगकर्ता को वर्तमान ग्रहस्थितियों के पारंपरिक, स्रोत-समर्थित अर्थ समझाए। यह Janam Kundli ऐप से अलग सार्वजनिक सुविधा होगी।

इसका लक्ष्य हर तारीख को नया राशिफल प्रकाशित करना नहीं है। फलादेश केवल तब बदलेगा जब किसी प्रमाणित नियम के अनुसार प्रासंगिक ज्योतिषीय स्थिति, सक्रिय अवधि या घटना में वास्तविक परिवर्तन हो।

## 2. प्रथम संस्करण का दायरा

- प्रारंभिक इनपुट: जन्म चन्द्र राशि (१२ राशियों में से चयन)।
- जन्म समय, जन्म स्थान और लग्न प्रथम संस्करण के लिए अनिवार्य नहीं होंगे।
- वर्तमान गोचर की गणना निर्धारित sidereal/drik-ganita पद्धति और स्पष्ट ayanāṃśa नीति के अनुसार होगी; सटीक गणना नीति शोध के बाद तय होगी।
- चन्द्रमा के तेज गोचर और अन्य ग्रहों के अपेक्षाकृत दीर्घ गोचर को अलग समय-स्तरों में समझाया जाएगा।
- फलादेश की वैधता अवधि स्पष्ट दिखाई जाएगी।
- उपयोगकर्ता वैकल्पिक रूप से विषय चुन सकेगा: कार्य/करियर, व्यापार/धन, विवाह/संबंध, परिवार, यात्रा, साधना/धर्म और सामान्य जीवन। स्वास्थ्य विषय को केवल सामान्य सावधानी/कल्याण सूचना तक सीमित रखा जाएगा; रोग-निदान या उपचार नहीं।
- विषय चयन केवल प्रस्तुति/फ़िल्टर होगा; संबंधित भाव, ग्रह, दृष्टि, वर्ग, दशा या अन्य ज्योतिषीय mapping स्रोत-समीक्षा और परीक्षण के बिना सक्रिय नहीं होगी।
- परिणाम में गणना का आधार, प्रभावी अवधि, लागू नियम/स्रोत और अनिश्चितता/अपर्याप्त साक्ष्य की स्थिति बताई जाएगी।

## 2A. न्यूनतम आवश्यक फीचर — scope control

इस परियोजना का उद्देश्य “जितनी संभव हो उतनी ज्योतिषीय गणनाएँ” जोड़ना नहीं है। केवल वे inputs और नियम implement होंगे जिनके बिना चुने हुए वर्तमान गोचर फल का सही निष्कर्ष नहीं निकलता।

### प्रथम संस्करण में आवश्यक
- चुनी हुई sidereal गणना-पद्धति के अनुसार वर्तमान ग्रहों की geocentric sidereal longitude; राशि परिवर्तन की सटीक घटना और उसकी validity interval।
- जन्म चन्द्र राशि से प्रत्येक ग्रह का गोचर-स्थान (चन्द्र राशि से गिनती)।
- चुनी हुई शास्त्रीय परंपरा में उस ग्रह/स्थान का स्रोत-समर्थित फल।
- यदि उसी नियम-समूह में वेध/अवेध अनिवार्य संशोधक है, तो उसका पूरा ग्रहवार नियम और अपवाद।
- फल बदलने वाले केवल वही अतिरिक्त modifiers (जैसे वक्री/मार्गी, अस्त, दृष्टि/युति, राशि-स्वामित्व/बल) जिन्हें चुना गया प्राथमिक स्रोत स्पष्ट रूप से फल में संशोधन करने को कहता हो।
- हर फल का कारण, लागू ग्रह/स्थान, प्रभावी अवधि, स्रोत-संदर्भ और अगली वास्तविक घटना।
- सभी 12 चन्द्र राशियों और event-boundary के लिए reproducible tests।

### आवश्यकता सिद्ध होने पर ही
- **अष्टकवर्ग:** तभी शामिल करें जब प्रथम संस्करण के चुने हुए नियमों में बिन्दु-आधारित संशोधन आवश्यक हो और उसकी गणना/व्याख्या प्राथमिक स्रोत से पूरी तरह सत्यापित हो। केवल इसलिए नहीं कि किसी ग्रंथ में उसका उल्लेख है।
- **वक्री/मार्गी station, नक्षत्र, युति/दृष्टि:** तभी event trigger या फल modifier बनें जब चुने हुए नियम में स्पष्ट उपयोग हो।
- **विषय-विशिष्ट mapping:** तभी जब चन्द्र राशि-आधारित सार्वजनिक दायरे में प्रमाणित mapping संभव हो; अन्यथा इसे बाद के जन्मकुंडली-आधारित चरण के लिए छोड़ें।

### प्रथम संस्करण से बाहर — जब तक अलग आवश्यकता प्रमाणित न हो
- पूर्ण जन्मकुंडली, लग्न/भाव, वर्ग कुंडली, षड्बल/सम्पूर्ण बल-गणना।
- दशा/अन्तर्दशा/प्रत्यन्तरदशा।
- जन्मस्थान, जन्म समय और व्यक्तिगत कुंडली डेटा।
- सभी ग्रहों के हर प्रकार के नक्षत्र/उप-नक्षत्र, ग्रह-युद्ध, सूक्ष्म दृष्टि-orb या अन्य जटिल गणनाएँ।
- अनिवार्य उपाय, रत्न, दान या भय-आधारित निष्कर्ष।

कोई गणना “अच्छी होगी” या “भविष्य में काम आ सकती है” इतना कारण पर्याप्त नहीं। हर अतिरिक्त component के लिए यह दर्ज करना होगा: (1) कौन-सा फलादेश प्रश्न हल करता है, (2) कौन-सा प्राथमिक स्रोत इसे आवश्यक करता है, (3) उसके बिना कौन-सी त्रुटि होगी, और (4) उसका स्वतंत्र test कैसे होगा। यदि इन चारों का उत्तर नहीं है तो उसे implement नहीं करेंगे।

## 3. फलादेश के स्तर

1. **अल्पकालिक:** मुख्यतः चन्द्र गोचर और वे अन्य तेज घटनाएँ जिनके लिए स्रोत-आधारित फल नियम उपलब्ध हों।
2. **मध्यम अवधि:** सूर्य, मंगल, बुध, शुक्र आदि के गोचर; वास्तविक गति, वक्री/मार्गी स्थिति और नियम के अनुसार अवधि।
3. **दीर्घ अवधि:** गुरु, शनि, राहु-केतु के गोचर; इन्हें रोज़ बदलते फल की तरह नहीं दिखाना।
4. **संयुक्त व्याख्या:** अनेक ग्रहों के संकेतों का समन्वय केवल स्पष्ट प्राथमिकता/संयोजन नियम और परीक्षण के बाद। विरोधी संकेतों को छिपाया नहीं जाएगा।
5. **भविष्य का वैकल्पिक विस्तार:** जन्मकुंडली/दशा आधारित निजीकरण अलग चरण होगा; यह प्रथम संस्करण की निर्भरता नहीं है और Kundli-Private का डेटा या प्रीमियम सामग्री सार्वजनिक नहीं होगी।

## 4. फलादेश कब बदलेगा

कैलेंडर की तारीख बदलना अपने-आप नया फल बनाने का कारण नहीं है। संभावित trigger केवल शोध से स्वीकृत घटनाएँ होंगी, जैसे:
- ग्रह का राशि/भाव-सापेक्ष स्थान बदलना;
- ग्रह का वक्री/मार्गी होना या station, यदि संबंधित फल नियम में उसका महत्व प्रमाणित हो;
- चन्द्र राशि/नक्षत्र परिवर्तन, जहाँ नियम इसकी अपेक्षा करता हो;
- महत्वपूर्ण युति/दृष्टि का आरम्भ/समाप्ति, केवल प्रमाणित परिभाषा और orb के साथ;
- गोचर वेध/अवेध या अष्टकवर्ग बिंदु-आधारित स्थिति बदलना, जब चुनी हुई परंपरा में उसका नियम स्पष्ट हो।

हर trigger पर नया पाठ बनाना अनिवार्य नहीं। यदि फल का निष्कर्ष नहीं बदलता, तो वही फल और नई गणितीय अवधि/अगली घटना दिखाई जा सकती है। अस्पष्ट या सीमांत स्थिति में नया निश्चित फलादेश न दें।

## 5. सार्वजनिक तकनीकी वास्तुकला

- **स्रोत कोड:** सार्वजनिक `OurHinduDharm/Panchang` repository में।
- **गणना:** जहाँ व्यावहारिक हो, browser-side JavaScript; अनावश्यक paid API/backend नहीं।
- **प्रस्तुति/विज्ञापन:** Blogger पर मुख्य हिंदी पेज और AdSense; GitHub Pages/JS modules गणना और versioned assets दे सकते हैं।
- **Android:** ऐप से Blogger पेज को समर्थित browser surface के माध्यम से खोलना; मौजूदा free Kundli integration को बिना अलग audit/approval न बदलें।
- **डेटा:** छोटे, versioned, cache-friendly rule/data assets; भारी दैनिक precomputed datasets या अनावश्यक API calls नहीं।
- **सुरक्षा:** Blogger/iframe/app embedding, CSP/CORS, caching, origin handling, AdSense placement और Google policy की अलग जाँच। इस दस्तावेज़ से मौजूदा विज्ञापन implementation की policy compliance प्रमाणित नहीं होती।

## 6. सार्वजनिक/निजी सीमा

इस सार्वजनिक परियोजना में केवल सार्वजनिक रूप से प्रकाशित की जा सकने वाली गणना, नियम-सार, स्रोत-संदर्भ, परीक्षण और सामान्य फलादेश सामग्री होगी।

निम्न सामग्री कभी इस repository, GitHub Pages bundle, Blogger public HTML/JS या public API में नहीं जाएगी:
- Kundli-Private ग्राहक डेटा या रिपोर्ट;
- प्रीमियम निजी नियम/टेम्पलेट/फलादेश;
- निजी शोध नोट्स या अप्रकाशित सामग्री;
- व्यक्तिगत जन्म-विवरण।

Kundli-Private से कोड/डेटा साझा करने से पहले स्पष्ट सार्वजनिक-लाइसेंस और सुरक्षा समीक्षा आवश्यक है। समान गणितीय विचार होने मात्र से निजी implementation कॉपी नहीं होगा।

## 7. चरणबद्ध कार्य

### चरण A — आधार और inventory
- वर्तमान repository में उपलब्ध sidereal graha positions, rashi/nakshatra, speed/station, ayanāṃśa और time utilities का audit।
- `muhurta-engine/personal.mjs` में मौजूद personal-strength/vedha/guru-bala functions का स्रोत, इनपुट और सीमा सहित audit। यह मुहूर्त संदर्भ में है; इसे स्वतः सामान्य गोचर फलादेश का स्वीकृत नियम न मानें।
- मौजूदा daily Kundli/astronomy code और निर्भरता का पुनःउपयोग मूल्यांकन।
- duplicate engine बनाने से बचें; कोई production import/behavior तब तक न बदलें जब तक review और tests न हों।

### चरण B — शास्त्रीय नियमावली
- प्रत्येक ग्रह और प्रत्येक चयनित birth-rashi के लिए स्रोत-आधारित नियम register।
- राशि-आधारित गोचर, वेध, अष्टकवर्ग, वक्री/मार्गी, दृष्टि/युति और अवधि की परंपरा स्पष्ट करना।
- स्रोत-पाठ/अध्याय/श्लोक या पृष्ठ, संस्करण, व्याख्या, परंपरा, अपवाद और confidence दर्ज करना।
- अलग-अलग परंपराओं के मतभेदों को मिलाकर एक काल्पनिक सार्वभौमिक नियम न बनाना।

### चरण C — गणना/evidence model
- शुद्ध ग्रह स्थिति और event boundaries।
- नियम-विशिष्ट evidence objects: ग्रह, जन्म चन्द्र राशि, भाव-सापेक्ष स्थान, नियम ID, स्रोत, आरम्भ/समाप्ति, प्रभावी अवधि और unresolved flags।
- अलग-अलग नियमों के अनुकूल/प्रतिकूल/मिश्रित संकेत सुरक्षित रखना।
- तारीख-आधारित random text generation नहीं।

### चरण D — फलादेश लेखन और संयोजन
- प्रत्येक फल में: क्या संकेत है, क्यों है, किन विषयों पर लागू है, कब तक लागू है, किन स्थितियों में संशोधित होगा।
- एक-शब्द labels के बजाय स्पष्ट, संतुलित, उपयोगी हिंदी व्याख्या।
- विरोधी योगों/गोचर संकेतों का स्रोत-समर्थित reconciliation।
- उपाय तभी जब प्राथमिक स्रोत और कर्म-उपयुक्तता सत्यापित हो; कोई भय-आधारित या अनिवार्य महँगा उपाय नहीं।

### चरण E — Blogger UI और monetization
- responsive Hindi page, राशि चयन, वैकल्पिक विषय फ़िल्टर, अवधि/अगली घटना और स्रोत विवरण।
- Blogger मुख्य content surface; ads सामग्री को बाधित न करें और policy review के अधीन हों।
- GitHub Pages assets को versioned और cache-friendly रखना।
- accessibility, slow network, offline/error states, mobile browser और embedded-app behavior परीक्षण।

### चरण F — Android integration और release
- ऐप में स्पष्ट “वर्तमान गोचर फल” प्रवेश बिंदु।
- सही external/custom-tab behavior और वापसी navigation।
- Blogger/AdSense policy review।
- production enablement से पहले owner approval।

## 8. अनिवार्य गुणवत्ता-द्वार

- हर सक्रिय नियम का प्राथमिक स्रोत और सटीक संदर्भ।
- प्रत्येक राशि/ग्रह/मुख्य event के representative test vectors।
- sidereal longitude, rashi boundary, station, retrograde loop और timezone edge tests।
- स्वतंत्र ephemeris/reference cross-check; rounding से राशि/घटना boundary न बदले।
- हर परिणाम का reproducible evidence record।
- unknown/missing/conflicting evidence पर सुरक्षित abstention।
- सार्वजनिक फलादेश में कोई निजी डेटा या अप्रकाशित premium content नहीं।
- कोई भी नई सुविधा मौजूदा Panchang regressions पास किए बिना release नहीं होगी।

## 9. इस PR में क्या शामिल नहीं है

- कोई production UI, Blogger template, app code या live public forecast नहीं।
- कोई नया ज्योतिषीय नियम स्वीकृत नहीं।
- कोई दैनिक राशिफल/उपाय स्वतः प्रकाशित नहीं।
- कोई Kundli-Private सामग्री या dependency नहीं।
- कोई GitHub Pages deployment, workflow run, CI trigger या release नहीं।

## 10. अगला ठोस कार्य

पहले चरण A का code inventory पूरा करें; फिर चरण B के लिए source register भरना शुरू करें। जब तक नियमावली और गणना साक्ष्य स्वीकृत न हों, public prediction text न लिखें।

## 11. चरण A — प्रारंभिक कोड inventory (25 दिसम्बर 2026)

यह प्रारंभिक source review है; कोई production integration या test execution इस समीक्षा में नहीं हुआ।

### उपलब्ध पुनःउपयोग योग्य आधार

- `core/sphuta-v1.mjs`: साझा geocentric true-ecliptic position core; sidereal longitude, राशि/नक्षत्र/पाद, optional signed speed, mean/true Rahu-Ketu convention और provenance उपलब्ध। Core को UTC instant तथा स्पष्ट TT−UTC offset चाहिए। इसकी घोषित dependencies `astronomy-engine@2.1.19` और `@ishubhamx/panchangam-js@3.0.0` हैं।
- `daily-kundli-core.mjs`: एक instant पर ग्रह-स्थिति/कुंडली बनाता है और speed ले सकता है। वर्तमान helper sunrise और observer coordinates माँगता है; इसलिए इसे सीधे राशि-आधारित public gochara API न मानें।
- `muhurta-engine/astronomy.mjs`: `createSky` में explicit time provider, node model, ephemeris provenance और time-scale metadata हैं। लेकिन वर्तमान `createSky` India observer अनिवार्य करता है और lagna/house-oriented snapshot बनाता है। केवल geocentric transit positions के लिए इसका observer/lagna wrapper सीधे उपयोग करने के बजाय shared sphuta core या अलग छोटा adapter बेहतर होगा।
- `muhurta-engine/kundli/kundli.mjs`: shared core से सात ग्रह और चुने हुए Mean/True Rahu-Ketu positions, sidereal longitude, राशि, नक्षत्र, पाद और वैकल्पिक speed देता है। इसकी validation metadata स्वयं इसे draft/not-certified कहती है; इसे बिना अतिरिक्त audit certified forecast engine न मानें।
- `muhurta-engine/kundli/graha-classical.mjs`: dignity, natural/compound relationship और discrete full-sign graha aspects की गणना है। File स्वयं इन्हें descriptive placement बताती है, predictive certainty या exact angular drishti-bala नहीं।
- `muhurta-engine/strength.mjs` तथा `muhurta-engine/kundli/shadbala.mjs`: कुछ अलग-अलग bala components उपलब्ध हैं; aggregate Shadbala total जानबूझकर नहीं बनाया गया। ये मौजूदा draft Kundli/Muhurta architecture के components हैं, transit फलादेश में स्वतः लागू नहीं।
- `muhurta-source-rules.mjs` और `muhurta-engine/personal.mjs`: Tara, Chandra-bala, Surya-bala, Guru-bala और कुछ vedha screening हैं। Comments में Muhurta Chintamani संदर्भ दिए हैं; Guru-bala को स्पष्ट रूप से ritual Guru-bala और general gochara vedha से अलग कहा गया है। इसलिए इन्हें सामान्य राशि-आधारित दीर्घकालिक गोचर फल का पूर्ण नियम-संग्रह न मानें।

### अभी नहीं मिला / अलग शोध आवश्यक

- Repository code search और उपलब्ध source inventory में Ashtakavarga / Bhinnashtakavarga / Sarvashtakavarga का स्पष्ट implementation नहीं मिला। प्रथम संस्करण में इसे स्वतः शामिल नहीं करेंगे; केवल तभी अलग स्रोत-आधारित implementation और tests बनाएँगे जब चुने हुए फलादेश नियमों के लिए इसकी आवश्यकता सिद्ध हो।
- इस feature के लिए स्वीकृत, पूर्ण ग्रहवार राशि-गोचर फलादेश नियमावली नहीं मिली।
- विषयवार (करियर, व्यापार, संबंध आदि) फल mapping अभी स्वीकृत नहीं।
- दशा-गोचर संयोजन का सार्वजनिक नियम/engine अभी इस परियोजना में उपलब्ध नहीं माना जाएगा।
- ग्रहों की गति/वक्री स्थिति गणना में निकाली जा सकती है, पर उससे फल बदलने का नियम अलग से प्रमाणित होना चाहिए।

### महत्वपूर्ण तकनीकी निर्णय — आगे के लिए प्रस्ताव

1. प्रथम संस्करण में केवल geocentric sidereal ग्रह-स्थिति चाहिए; इसलिए उपयोगकर्ता से जन्म स्थान/observer न माँगें।
2. एक स्पष्ट, versioned time-scale policy आवश्यक है। किसी fixed TT−UTC constant को वर्तमान तारीखों पर चुपचाप लागू न करें; चुने गए epoch के लिए offset source/provenance और validity दर्ज हो।
3. Mean बनाम True nodes का निर्णय नियमावली और UI/engine contract में स्पष्ट हो; दोनों को एक ही फलादेश में चुपचाप न मिलाएँ।
4. ग्रहों के event boundaries (राशि परिवर्तन, station आदि) shared core से निकले position/speed और robust root/bracketing tests से तय हों; केवल daily sampling से exact event time घोषित न करें।
5. मौजूदा Muhurta personal-bala functions को सीधे import करने से पहले उनकी source interpretation, input requirements, test vectors और इस feature के scope से संगति की स्वतंत्र समीक्षा करें।
6. वर्तमान code में उपलब्ध ग्रह स्थिति को “फलादेश” न समझें। गणना layer, classical rule/evidence layer और Hindi interpretation layer अलग रहें।

### Audit की सीमा

यह समीक्षा source files पढ़ने और repository code search पर आधारित है। इस चरण में test suite नहीं चलाया गया, ephemeris की स्वतंत्र numerical cross-check नहीं की गई, और कोई नया code path नहीं जोड़ा गया। अगला कार्य न्यूनतम आवश्यक rule set तय करना है; अतिरिक्त गणनाएँ तभी जोड़ें जब उनके बिना चुना हुआ फलादेश अधूरा/गलत हो।
