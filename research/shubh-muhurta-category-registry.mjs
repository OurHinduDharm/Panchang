// Research roadmap only. This is deliberately separate from the public
// activity registry: a listed idea is not an implemented or approved Muhurta.
const category = (id,label,pageScope="shared") => Object.freeze({id,label,pageScope});
export const MUHURTA_ROADMAP_CATEGORIES = Object.freeze([
  category("devotional","पूजा, साधना एवं धार्मिक अनुष्ठान"),
  category("sanskar","विवाह एवं संस्कार"),
  category("griha","भूमि, गृह एवं निर्माण"),
  category("commerce","व्यापार, वित्त एवं सम्पत्ति"),
  category("vehicle-travel","वाहन एवं यात्रा"),
  category("education-art","शिक्षा, कला एवं कौशल"),
  category("agriculture","कृषि, पशुपालन एवं उद्यान","separate-calendar"),
  category("special","तीर्थ, व्रत एवं विशेष प्रयोजन")
]);

const activity = (id,categoryId,label,status="research",note="") => Object.freeze({
  id, category:categoryId, label, status, note, publicationApproved:status==="public"
});

export const MUHURTA_ACTIVITY_ROADMAP = Object.freeze([
  activity("homa","devotional","काम्य हवन","public","मौजूदा स्वीकृत सार्वजनिक गतिविधि"),
  activity("devapratishtha","devotional","देवप्रतिष्ठा"),
  activity("pranapratistha","devotional","प्राणप्रतिष्ठा एवं मूर्ति स्थापना"),
  activity("yajnashala","devotional","यज्ञशाला एवं मण्डप आरम्भ"),
  activity("japa-anushthana","devotional","जप एवं पुरश्चरण आरम्भ"),
  activity("shanti-karma","devotional","शान्ति एवं विशेष अनुष्ठान"),

  activity("vivaha","sanskar","विवाह"),
  activity("vagdana","sanskar","वाग्दान एवं सगाई"),
  activity("pumsavana","sanskar","पुंसवन संस्कार"),
  activity("simantonnayana","sanskar","सीमन्तोन्नयन संस्कार"),
  activity("jatakarma","sanskar","जातकर्म संस्कार"),
  activity("namakarana","sanskar","नामकरण संस्कार"),
  activity("nishkramana","sanskar","निष्क्रमण संस्कार"),
  activity("annaprashana","sanskar","अन्नप्राशन संस्कार"),
  activity("chudakarana","sanskar","चूड़ाकर्म एवं मुंडन"),
  activity("karnavedha","sanskar","कर्णवेध संस्कार"),
  activity("upanayana","sanskar","उपनयन संस्कार"),
  activity("vedarambha","sanskar","वेदारम्भ"),
  activity("samavartana","sanskar","समावर्तन संस्कार"),

  activity("bhumi-kraya","griha","भूमि क्रय"),
  activity("bhumi-pujana","griha","भूमि पूजन","research","मयमत, त. गणपति शास्त्री १९१९, मुद्रित पृ. ७–८ (४.८–१०), २४ (८.२३), मूल स्कैन निरीक्षित। बिना खात के बलिकर्म में केवल प्रभात का सामान्य संकेत; विशिष्ट तिथि-वार-नक्षत्र-लग्न अथवा प्रभात का गणनीय समय-खंड सिद्ध नहीं। खात, शिलान्यास और गृहप्रवेश के नियम स्वतः न जोड़ें; स्वतंत्र पूर्ण भूमि-पूजन मुहूर्त सार्वजनिक नहीं।"),
  activity("griharambha","griha","गृह आरम्भ एवं नींव पूजन","research","मयमत ४.८–१० में भूमि-परिग्रह बलि के बाद परीक्षण-खात है। मुहूर्तचिन्तामणि १२.१९ के खात-दिशा और शिलान्यास के अलग आंशिक स्रोत-प्रोफाइल पूर्ण गृह आरम्भ मुहूर्त नहीं।"),
  activity("griha-nirmana","griha","गृह निर्माण के प्रमुख चरण"),
  activity("grihapravesha","griha","गृहप्रवेश"),
  activity("vastu-shanti","griha","वास्तुशान्ति"),
  activity("jalasrota-nirmana","griha","कुआँ, बावड़ी एवं जलस्रोत निर्माण"),
  activity("mandira-nirmana","griha","देवालय निर्माण आरम्भ"),

  activity("buy","commerce","वस्तु क्रय","public","मौजूदा स्वीकृत सार्वजनिक गतिविधि"),
  activity("sell","commerce","वस्तु विक्रय","research","व्यापार PR के स्रोत-दायरे की समीक्षा आवश्यक"),
  activity("vipani","commerce","दुकान में बैठकर क्रय-विक्रय","research","सामान्य नियम से विरोध का समाधान शेष"),
  activity("business-start","commerce","व्यापार एवं उद्योग आरम्भ"),
  activity("shop-opening","commerce","दुकान उद्घाटन"),
  activity("office-opening","commerce","कार्यालय उद्घाटन"),
  activity("first-sale","commerce","प्रतिष्ठान की प्रथम बिक्री"),
  activity("equipment-installation","commerce","मशीनरी एवं उपकरण स्थापना"),
  activity("accounting-start","commerce","बही-खाता एवं लेखा आरम्भ"),
  activity("business-contract","commerce","व्यावसायिक अनुबन्ध"),

  activity("vehicle-purchase","vehicle-travel","वाहन क्रय"),
  activity("vehicle-puja","vehicle-travel","वाहन पूजन एवं प्रथम उपयोग"),
  activity("journey-start","vehicle-travel","यात्रा आरम्भ"),
  activity("long-journey","vehicle-travel","दीर्घ यात्रा"),
  activity("foreign-travel","vehicle-travel","विदेश यात्रा एवं प्रवास आरम्भ"),

  activity("school-admission","education-art","विद्यालय एवं गुरुकुल प्रवेश"),
  activity("study-start","education-art","नियमित स्वाध्याय एवं अध्ययन-सत्र आरम्भ"),
  activity("akshararambha","education-art","अक्षरारम्भ — नवीन अक्षर-लेखन का आरम्भ","research","मुहूर्तचिन्तामणि ५.३७; पीयूषधारा, निर्णयसागर प्रेस १९४५, मुद्रित पृ. १९७। टीका में चार चर लग्न (मेष, कर्क, तुला, मकर) अथवा पाँच अन्य शुभ-स्वामी लग्न स्पष्ट हैं। मूल श्लोक में षष्ठी सम्मिलित है, पर उसी टीका में मार्कण्डेय का षष्ठी-निषेध उद्धृत कर पाठ को विचारणीय कहा है; श्रीधर का वैकल्पिक पाठ भी अलग है। नक्षत्र-पदों और तिथि-मतभेद का पृथक scan-collation, पंचम-वर्ष की शर्त तथा सामान्य पंचांग-शुद्धि शेष; सार्वजनिक नहीं।"),
  activity("vidyarambha","education-art","विद्यारम्भ — विद्या-अध्ययन का आरम्भ","research","मुहूर्तचिन्तामणि ५.३८; पीयूषधारा, निर्णयसागर प्रेस १९४५, मुद्रित पृ. १९७–१९८। अक्षरारम्भ से पृथक कर्म। श्रीपति, महेश्वर, विश्वप्रकाश और वसिष्ठ के नक्षत्र-पाठ अलग हैं; मुख्य टीका इन्हें सम्प्रदायानुसार व्यवस्थित करती है। तिथि-सूची, बुध सहित शुभवार-पाठान्तर, अनध्याय, ग्रहबल और धनुर्विद्या-विशेष नियम का अलगाव आवश्यक; सामान्य पंचांग-शुद्धि और कर्म-विशिष्ट अपवादों की जाँच शेष। सार्वजनिक नहीं।"),
  activity("writing-start","education-art","लेखन एवं पुस्तक-रचना आरम्भ"),
  activity("music-learning","education-art","संगीत एवं वाद्य-शिक्षा आरम्भ"),
  activity("skill-training","education-art","शिल्प एवं कौशल-प्रशिक्षण आरम्भ"),

  activity("first-ploughing","agriculture","खेत की प्रथम जुताई","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("seed-sowing","agriculture","बीजारोपण","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("transplanting","agriculture","रोपाई एवं प्रत्यारोपण","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("tree-planting","agriculture","पौधरोपण एवं वृक्षारोपण","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("harvesting","agriculture","फसल कटाई","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("grain-storage","agriculture","अन्न भण्डारण","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),
  activity("livestock-entry","agriculture","पशुधन क्रय एवं प्रवेश","separate-project","कृषि-पंचांग का पृथक पृष्ठ"),

  activity("tirtha-yatra","special","तीर्थयात्रा आरम्भ"),
  activity("vrata-sankalpa","special","व्रत एवं नियम का संकल्प"),
  activity("special-purashcharana","special","विशेष पुरश्चरण एवं अनुष्ठान"),
  activity("personal-muhurta","special","व्यक्तिगत जन्मपत्रिका-आधारित मुहूर्त","research","सामान्य सार्वजनिक सूची से पृथक")
]);

export function muhurtaRoadmapByCategory(categoryId) {
  return MUHURTA_ACTIVITY_ROADMAP.filter(item => item.category === categoryId);
}
