# Selected agriculture muhurta source profiles and publication boundaries

Agni Purana 121.45–46 general agriculture, 121.46–48 ploughing-related conditions, 121.48–49 seed sowing. Sanskrit text: https://sa.wikisource.org/wiki/अग्निपुराणम्/अध्यायः_१२१ ; Hindi comparison: https://vadicjagat.co.in/अग्निपुराण-अध्याय-121/ . The Sanskrit witness has a variant at 121.48 (द्विपञ्च vs त्रिपञ्च); this profile follows the displayed main text, not a universal claim. Verse 57 additionally calls for Moon/star purity across works; this personal layer is not implemented. Distinct tasks and distinct source profiles must not be merged by union/intersection without textual authority.

General: Swati, three Uttaras, Rohini, Mrigashirsha, Mula, Punarvasu, Pushya, Shravana, Hasta.
Seed: Revati, Rohini, Jyeshtha, Krittika, Hasta, Anuradha, three Uttaras; exclude Tuesday and Saturday.
Ploughing: Punarvasu, three Uttaras, Swati, Purva Phalguni, Mula, Jyeshtha, Shatabhisha; Sun/Moon/Jupiter/Venus weekdays; Taurus/Gemini/Virgo rising; tithis 2/3/5/7/10/13. Actual lagna intervals and personal tara/chandra checks are pending. 27 nakshatras from Ashwini, weekday Sunday=0, tithi Shukla Pratipada=0; lagna Aries=1. Daylight-only selection is a deliberate product restriction, not claimed to be a verse mandate. Incomplete interval coverage returns unavailable; upstream small boundary discrepancies need independent reconciliation before wiring UI.

Compare Muhurta Chintamani 2.28–33, especially 2.29 seed-sowing and phani/hala chakras; separate profile pending exact commentary and counting. Sanskrit https://github.com/sanskrit/raw_etexts/blob/master/jyotiSham/muhurta_chintamani.md ; note conflicting modern explanations of 2.28, so do not use them to silently alter source conditions.

Panchaka-rahita (five remainder defects) is distinct from lunar Panchaka; no implementation until exact source/counter convention, rising-sign engine and interval transitions are verified.

Traditional timing is optional cultural information, not a crop-yield forecast. Actual sowing and field operations depend on local season, weather, soil moisture, crop guidance and safety. The public selector exposes only individually reviewed source conditions; a source profile with pending conditions is withheld or returns unavailable.

## Public wording decision
For seed sowing, distinguish prescribed (बीज बोएँ), explicit prohibited (मंगल/शनिवार — बीजवपन निषिद्ध), and no prescription in selected verse (इस नियम में विधान नहीं), with unavailable a separate calculation state. A non-listed nakshatra is not by itself an explicit prohibition. Other tasks must similarly distinguish source silence from prohibition. Do not treat timing as actual farm advice overriding local agronomy.

## Ghagh–Bhaddari separate editorial track
Locate the original Ramnaresh Tripathi compilation घाघ और भड्डरी (Hindustani Academy, 1931), noted by https://hindi.indiawaterportal.org/sabdkosh/ghaagha . Collect crop-specific proverbs with page, dialect, interpretation, and seasonal context. Do not interpret solar seasonal nakshatra as the daily lunar nakshatra; no automated crop-date or weather prediction until original text and meaning are verified. Historical local units not universal seeding rates. Separate optional folk-knowledge section at page end, not mixed with Purana or Muhurta Chintamani rules.

### Folk calendar source notes — eligibility assessed separately
The source is the displayed Hindi text of Devnarayan Dwivedi's घाघ और भड्डरी की कहावतें, https://prayog.pustak.org/index.php/books/bookdetails/3731 (locators भादों की छठ चांदनी, जोत, and बोवाई). See also ICCR Gagananchal, https://iccr.gov.in/sites/default/files/2024-10/GAGANANCHAL%20AUGUST%202024-final%20for%20print_compressed_0.pdf#page=73 for Sathi. The seasonal solar reading for Sathi is an editorial hypothesis, not a source-explicit solar/lunar identification, and is not a production selector item. The Bhado marker uses the intersection of ordinary Bhadrapada Shukla Shashthi and lunar Anuradha, and is retained as the sole Panchang-computable folk marker. The cloud observation is from Tripathi ed., 2017, p.157, https://www.hindwi.org/kahavaten/titar-barni-badari-bhaddari-kahavaten . No claim of collation with the first edition. These are optional calendar markers only. No weather, yield, prohibition, or classical ranking follows.


## 2026-12-27 — लोकमत का स्रोत-पृथक्करण और कृषि-पाराशर 132 का पृष्ठ-संयोजन

### गणना योग्य लोककहावत: भाद्रपद शुक्ल षष्ठी + चन्द्र अनुराधा

देवनारायण द्विवेदी के *घाघ और भड्डरी की कहावतें* (डायमंड पॉकेट बुक्स, 2006; ISBN 81-288-1368-4; पुस्तक-सूची में 95 पृष्ठ) के ऑनलाइन उपलब्ध अंश में “भादों की छठ चांदनी, जो अनुराधा होय” पाठ और उसका अर्थ स्पष्ट है: भादो सुदी षष्ठी को अनुराधा नक्षत्र पड़े तो उस दिन बुवाई का लोक-संकेत है। स्रोत-पृष्ठ पर इस अंश का मुद्रित पृष्ठांक प्रदर्शित नहीं है; इसलिए `printedPage` को null रखा गया है, अनुमानित पृष्ठ नहीं दिया गया।

संकलक की भूमिका घाघ और भड्डरी के एक व्यक्ति या दो व्यक्ति होने के विषय में मतभेद दर्ज करती है और स्वयं एक व्यक्ति होने का अनुमान देती है। अतः डेटा में पाठ को “परम्परागत घाघ–भड्डरी संग्रह” से सम्बद्ध किया गया है; व्यक्तिगत लेखकत्व प्रमाणित नहीं बताया गया। मूल कहावत का पाठ, संकलक/प्रकाशक/वर्ष, डिजिटल लोकेटर, पाठ-सत्यापन और attribution स्थिति अलग-अलग रखे गए हैं।

गणना-शर्त: सामान्य भाद्रपद (अधिक मास नहीं), शुक्ल षष्ठी और चन्द्र अनुराधा — केवल तीनों के साझा दिनकाल को दिखाना। संयोग न मिलना निषेध नहीं; यह पारम्परिक लोकमत है, मौसम पूर्वानुमान या उपज की गारंटी नहीं।

### शोधाधीन: “आद्रा में जौ बोवै साठी”

यह पाठ उसी 2006 संकलन के ऑनलाइन अंश में मिलता है, पर कहावत स्वयं यह स्पष्ट नहीं करती कि “आद्रा” से सौर नक्षत्र अभिप्रेत है या चन्द्र नक्षत्र। वर्षा-ऋतु के कारण इसे सौर आर्द्रा मानना अभी संपादकीय अनुमान है, मूल पाठ से सिद्ध नियम नहीं। इसलिए इसे चयन-सूची और स्वचालित गणना से हटाया गया है। भविष्य में स्पष्ट क्षेत्रीय/मुद्रित साक्ष्य मिलने पर पुनः विचार होगा।

### गणना विकल्प में जोड़ा गया: कृषि-पाराशर 132

प्रो. रामचन्द्र पाण्डेय सम्पादित *कृषि-पाराशरः*, मोतीलाल बनारसीदास, प्रथम संस्करण 2002, कृषिखण्ड 132 (मुद्रित पृ. 58) में परिपक्व धान्य की कटाई हेतु 11 नक्षत्रों का विधान अलग `kpHarvest` प्रोफाइल के रूप में उपलब्ध है। इसे मुहूर्तचिन्तामणि 2.31 की कटाई सूची में नहीं मिलाया गया।

UI इसे “परिपक्व धान्य की कटाई — नक्षत्र-संकेत” के रूप में दिखाता है। यह केवल उसी श्लोक का नक्षत्र-आधारित समय-संकेत है; फसल वास्तव में पक चुकी है या नहीं, कृषि-तैयारी, सामान्य दोष-शुद्धि या पूर्ण मुहूर्त का निर्णय नहीं करता। `kpMushti` (133) में विष्टि/व्यतीपात/वैधृति के interval अभी उपलब्ध नहीं और `kpStorage` (161–162) में अष्टम भाव की ग्रह-शुद्धि अभी गणना में नहीं है; ये दोनों प्रोफाइल शोध/अपूर्ण स्थिति में हैं और सार्वजनिक विकल्प नहीं बने हैं।

स्रोत सूची:
- देवनारायण द्विवेदी, *घाघ और भड्डरी की कहावतें*, डायमंड पॉकेट बुक्स, 2006, ऑनलाइन पुस्तक-अंश: https://prayog.pustak.org/index.php/books/bookdetails/3731
- *कृषि-पाराशरः*, प्रो. रामचन्द्र पाण्डेय, मोतीलाल बनारसीदास, 2002: https://gramvikas.net/PDF/कृषि%20पराशर%20ऋषि%20पुस्तक.pdf
