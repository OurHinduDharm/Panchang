// Selected, explicitly partial screens from Muhurta Chintamani.
// No function here certifies a complete muhurta. Indices: tithi 0..29,
// weekday 0..6, nakshatra 0..26, lagna and solar sign 1..12.
const valid=(v,min,max,name)=>{if(!Number.isInteger(v)||v<min||v>max)throw new RangeError(name);return v};
const mod=(x,n)=>(x%n+n)%n;
const dhruva=[3,11,20,25],mridu=[4,13,16,26],kshipra=[0,7,12],chara=[6,14,21,22,23];
const common=[...dhruva,...mridu,...kshipra,...chara];
const goodWeek=[1,3,4,5],rikta=[4,9,14];
const rules={
 // MC 5.11: delayed rites; commentary reads chara, not vara.
 namakarana:{source:"MC 5.11",nak:common,week:goodWeek,badTithi:[4,8,9,14,15],pending:["birth-day-and-ashaucha","parva-definition-and-other-exceptions"]},
 // MC 5.17–18. Birth-relative navamsa and house constraints are separate.
 annaprashana:{source:"MC 5.17–18",nak:common,week:goodWeek,badWeek:[0,2,6],badTithi:[1,4,6,8,9,11,12,14],badAmavasya:true,badLagna:[1,8,12],pending:["age-and-readiness","birth-relative-lagna-navamsa","planetary-houses","tithi-kshaya","source-exceptions"]},
 // MC 5.37, Piyushadhara 1945 printed p.197: movable lagnas (Aries,
 // Cancer, Libra, Capricorn), or non-movable signs with benefic lords
 // (Taurus, Gemini, Virgo, Sagittarius, Pisces). Fifth-year and wider
 // safeguards remain pending; the public activity is not approved.
 akshararambha:{source:"MC 5.37; Piyushadhara 1945 p.197",nak:[0,5,6,7,12,13,14,16,21,26],week:goodWeek,tithi:[2,3,5,6,10,11,12],lagna:[1,2,3,4,6,7,9,10,12],uttarayana:true,pending:["fifth-year","general-panchanga-and-exceptions"]},
 // MC 5.38, Piyushadhara 1945 printed pp.197–198: tithis 2,3,5,6,10,11,12;
 // the editor's p.198 footnote supports Dashami from "dik". The p.197
 // weekday note supports Sunday, Wednesday, Thursday, Friday.
 // The four cited nakshatra authorities remain separate witnesses; no
 // merged list is encoded. Piyushadhara pp.212–217 explicitly extends the
 // purpose of anadhyaya to all vidyarambha ("vedasyopalakshanat sakala-
 // vidyarambho'pi"), but its nitya/naimittika calendar mapping is unresolved.
 // Dhanurvidya is a separately headed subject, not part of this profile.
 // No partial screen can certify until these independent gates are resolved.
 vidyarambha:{
  source:"MC 5.38; Piyushadhara 1945 pp.197–198, 212–217",
  tithi:[2,3,5,6,10,11,12],week:[0,3,4,5],
  // Preserve the four named authorities as separate textual witnesses.
  // These are not merged into an executable nakshatra allow-list.
  tithiWitnesses:[
   {authority:"Muhurtachintamani 5.38, printed pp.197–198 / Jain Quantum Pages 213–214",rootText:"शिवार्कदिग्द्विके षट्शरत्रिके",rootDerived:[2,3,5,6,10,11,12],commentaryText:"षष्ठीपंचमीतृतीयैकादशीद्वितीयानामन्यतमतिथावधीतिः कार्या",editorialFootnote:"अत्र 'दशमी'युक्तः पाठो ह्युचितः, मूले शिवार्कदिगित्यत्र दिक्शब्दोपादानात् ।",scope:"मूल श्लोक से 2,3,5,6,10,11,12; मुख्य टीका में 2,3,5,6,11 हैं; पादटिप्पणी 10 जोड़ती है। द्वादशी (अर्क=12) मूल में है पर उपलब्ध मुख्य टीका-पाठ/पादटिप्पणी में उसका पृथक् स्पष्टीकरण नहीं मिला; इसे संपादकीय पाठांतर/टीका-लोप के रूप में खुला रखें।"}
  ],
  nakshatraWitnesses:[
   {authority:"Shripati",text:"मृगादिपंचस्वपि भेषु मूलहस्तादिके च त्रितयेऽश्विनीषु । पूर्वात्रये च श्रवणे च तद्वद्विद्यासमारंभमुशंति सिद्ध्यै ॥",note:"टीका पहले 'तद्वत्' का अर्थ श्रवणत्रय बताती है, फिर उसे विद्यासमारंभ से जोड़ने का अपना वैकल्पिक अन्वय देती है; दोनों व्याख्याएँ सुरक्षित रहें।"},
   {authority:"Maheshvara",text:"हस्तादित्रितये तथा निर्ऋतिभे पूर्वांत्यभेष्वश्विनीमित्रर्क्षे च मृगादिपंचसु शुभः प्रारंभ आद्यैः स्मृतः । विद्यानां हरिभात्रये च दिवसे सूरेर्भृगोर्वा विदोऽनध्यायाख्यतदाद्यवर्जिततिथौ केंद्रस्थितैः सद्ग्रहैः ॥",note:"स्कैन-पाठ के रूप में उपलब्ध संशोधन: पूर्वांत्यभेषु; डिजिटल OCR में पूर्वोत्यभेषु। टीका इसे ग्रन्थकार का अभिप्राय बताती है।"},
   {authority:"Vishvaprakasha",text:"मृगादिपंचके हस्तत्रिके विष्णुत्रिकाश्विभे । मैत्रांत्यमूलपूर्वासु विद्यारंभः शुभे दिने ॥",note:"स्वतंत्र पाठ; अन्य सूचियों में विलय नहीं।"},
   {authority:"Vasishtha",text:"पूर्वात्रये मूलमृगादिपंचके तथाश्विनीषु त्रितये च हस्तात् । सविष्णुधिष्ण्येष्वथ सर्वविद्याप्रारंभ इष्टः शुभवासरेषु ॥",note:"स्कैन-पाठ के रूप में उपलब्ध संशोधन: पूर्वात्रये; डिजिटल OCR में पूर्वानये। स्वतंत्र पाठ; शुभवार का निर्देश।"}
  ],
  planetaryHouseWitnesses:[
   {authority:"Piyushadhara on MC 5.38",text:"शुभैर्ग्रहैस्त्रिकोणकेंद्रगैः सद्भिरधीतिरुत्तमा स्मृता",scope:"सामान्य विद्यारम्भ में शुभग्रह केन्द्र/त्रिकोणस्थ हों।"},
   {authority:"Nrisimha, quoted in Piyushadhara",text:"शुभाः पापाश्च रंध्रस्थाः सर्वे नेष्टाः सदा ग्रहाः। भ्रातृषष्ठायकर्म्मस्थाः पापाः सर्वे शुभावहाः॥ शुभाः केंद्रत्रिकोणस्था धनभ्रातृगताः शुभाः। सर्वे लाभे प्रशस्ताः स्युरक्षरग्रहणे शिशोः॥",scope:"टीका 'अक्षरग्रहणं विद्योपलक्षणम्' कहती है; इसे विद्यारम्भ तक विस्तृत करने का स्पष्ट भाष्य-साक्ष्य। ग्रहों की वास्तविक स्थिति और नियम-प्राथमिकता का executable model अभी नहीं।"}
  ],
  // Anadhyaya witnesses are preserved as scope-specific evidence, not yet a date filter.
  anadhyayaWitnesses:[
   {authority:"Piyushadhara on MC 5.38, printed p.198",text:"अनध्यायाख्यतदाद्यवर्जिततिथौ",scope:"Maheshvara's nakshatra/weekday statement excludes a tithi identified as anadhyaya; the verse does not itself supply a full calendar map."},
   {authority:"Piyushadhara, printed p.212",text:"द्विविधा अनध्यायाः - नित्या नैमित्तिकाश्च",scope:"Distinguishes nitya and naimittika anadhyaya; the surrounding discussion first treats vrata-bandha and svadhyaya applicability."},
   {authority:"Piyushadhara, printed p.212",text:"मन्वादिराषाढशुक्ल दशमी स्वाध्याय एव",scope:"This Manvadi observance is stated as svadhyaya-only in the vrata-bandha discussion; do not automatically treat that sentence as a universal vidyarambha date ban."},
   {authority:"Piyushadhara, printed p.213",text:"अन्यासां मन्वादिस्वाध्यायतिथीनां दक्षिणायनगतानामनध्यायत्वं प्रथमवेदारंभो मा भूदिति प्रयोजनम् । 'ब्रह्म नाधीयते नरैः' इति वाक्यांतेऽभिधानात् । वेदस्योपलक्षणात्सकलविद्यारंभोऽपि ।",scope:"दक्षिणायनगत मन्वादि-स्वाध्याय तिथियों का विशेष प्रसंग; वेद को उपलक्षण मानकर सकल विद्यारम्भ तक विस्तार।"},
   {authority:"Piyushadhara, printed p.213",text:"एतच्च सामान्यतः सर्वासामप्यनध्यायतिथीनां प्रयोजनम्",scope:"टीका इसे सामान्यतः सभी अनध्याय तिथियों का प्रयोजन बताती है; तारीख़-मैपिंग सभी लागू अनध्याय-वर्गों के लिए चाहिए, केवल दक्षिणायन मन्वादियों के लिए नहीं।"},
   {authority:"Piyushadhara, printed p.216",text:"चतुर्दश्यादिषु तु पूर्वदिने प्रदोषसद्भावादेवाध्ययनाभावः",scope:"चतुर्दशी आदि के पूर्वदिन का अध्ययनाभाव प्रदोष-सद्भाव से बँधा है; इसे हर अनध्याय पर लागू न करें।"},
   {authority:"Piyushadhara, printed p.217",text:"नैमित्तिकानध्यायानां तर्हि किं प्रयोजनमिति चेत् । वेदाद्यध्ययननिवृत्तिरित्यवगच्छ",scope:"Naimittika anadhyaya का सामान्य प्रयोजन वेदादि-अध्ययन की निवृत्ति है; टीका इसके बाद अतीतकाल के बालक के आवश्यक उपनयन का विशेष अपवाद स्पष्ट करती है।"},
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed p.347 (scan collation supplied in this conversation)",text:"अनध्यायस्य पूर्वेद्युस्तस्य चैवापरेहनि । व्रतबन्धं विसर्गञ्च विद्यारम्भं न कारयेत्",scope:"वसिष्ठ-वचन, उपनयन-प्रकरण में उद्धृत; पूर्व और परवर्ती दिन का स्पष्ट विद्यारम्भ-निषेध। इसे पीयूषधारा के प्रदोष-सापेक्ष कथन में स्वतः न मिलाएँ।"},
   {authority:"Piyushadhara, MC 5.54, printed p.216",text:"शुचिशुक्रपौषतपसां दिगविरुद्रार्कसंख्यसिततिथयः । भूतादित्रितयाष्टमि संक्रमणं च व्रतेष्वनध्यायाः ॥",scope:"मूल श्लोक का अनध्याय-सूत्र; टीका इसे सोपपद तिथियों, भूतादित्रितय, अष्टमी और निरयन-संक्रान्ति से खोलती है।"},
   {authority:"Piyushadhara, printed p.216",text:"भूतं चतुर्दशी, तदादित्रितयं चतुर्दशीपूर्णिमाप्रतिपदः । कृष्णपक्षे च अमावास्या च तन्मध्ये । तथाष्टमी ... संक्रमणं सूर्यस्य निरयनसंक्रांतिदिनं",scope:"टीका में चतुर्दशी, पूर्णिमा, प्रतिपदा, कृष्ण अमावस्या, अष्टमी और निरयन-संक्रान्ति की व्याख्या; इसे तिथि/संक्रान्ति-क्षण की गणना से जोड़ने से पहले स्थानीय दिन-सीमा अलग निर्धारित करनी होगी।"},
   {authority:"Muhurtachintamani 1.57 with Piyushadhara, printed p.51 / Jain Quantum Page 67",text:"मन्वाद्यास्त्रितिथी मधौ तिथिरवी ऊर्जे शुचौ दिक्तिथी ज्येष्ठेऽन्त्ये च तिथिस्त्विषे नव तपस्यश्वाः सहस्से शिवा । भाद्रेऽग्निश्च सिते त्वमाष्ट नभसः कृष्णे युगाद्याः सिते गोऽग्नी बाहुलराधयोर्मदनदर्शी भाद्रमाघासिते ॥",scope:"टीका 14 मन्वादि तिथियाँ खोलती है: चैत्र शुक्ल तृतीया/पूर्णिमा; कार्तिक शुक्ल पूर्णिमा/द्वादशी; आषाढ़ शुक्ल दशमी/पूर्णिमा; ज्येष्ठ और फाल्गुन पूर्णिमा; आश्विन शुक्ल नवमी; माघ शुक्ल सप्तमी; पौष शुक्ल एकादशी; भाद्रपद शुक्ल तृतीया; श्रावण कृष्ण अष्टमी तथा उसके बाद की अमावस्या। चार युगादि अलग: कार्तिक शुक्ल नवमी, वैशाख शुक्ल तृतीया, भाद्रपद कृष्ण त्रयोदशी, माघ कृष्ण अमावस्या। तिथि-गणना में मास-पक्ष की पारम्परिक संज्ञा और स्थानीय दिन-सीमा अलग लागू करनी होगी।"},
   {authority:"Piyushadhara, printed p.217",text:"चातुर्मास्यद्वितीयासु मन्वादिषु युगादिषु । अष्टकासु च संक्रांतीः शयने बोधने हरेः ॥ अनध्यायं प्रकुर्वीत तथा सोपपदासु च ॥",scope:"वृद्धमनु उद्धरण: चातुर्मास्य-द्वितीया, मन्वादि/युगादि, अष्टका, संक्रान्ति, हरि-शयन/बोधन और सोपपदा; प्रत्येक उपवर्ग का तिथि-निर्धारण अलग शास्त्रीय स्रोत से चाहिए।"},
   {authority:"Piyushadhara, printed p.217",text:"अष्टका च समुद्दिष्टा सप्तम्यादिदिनत्रयम् । नाधीयीत च शास्त्राणि व्रतबंधं च वर्जयेत्",scope:"अष्टका के लिए सप्तमी से आरम्भ तीन-दिवसीय दायरा उद्धृत; सम्बद्ध मास/पक्ष-निर्धारण को उसी पृष्ठ के पूर्ववर्ती स्मृति-वचन से अलग मिलाना होगा।"},
   {authority:"Piyushadhara, printed p.217",text:"अत्रानध्याये इत्येतद्विहितानध्यायव्यतिरिक्तानध्यायविषयम्",scope:"वसिष्ठ के उपनयन-प्रसंग में प्रयुक्त 'अनध्याय' पद की सीमा पर टीका का स्पष्ट भेद; इसे सामान्य विद्यारम्भ के सभी अवरोधों के साथ बिना भेद न मिलाएँ।"}
  ],
  anadhyayaDateEvidence:[
   {kind:"manvadi",authority:"Muhurtachintamani 1.57, printed p.51 / Jain Quantum Page 67",monthBasis:"पाठ में निर्दिष्ट मास-पक्ष; Purnimanta/Amanta normalization अभी नहीं",events:[
    {month:"chaitra",paksha:"shukla",tithi:3},{month:"chaitra",paksha:"shukla",tithi:15},
    {month:"kartika",paksha:"shukla",tithi:15},{month:"kartika",paksha:"shukla",tithi:12},
    {month:"ashadha",paksha:"shukla",tithi:10},{month:"ashadha",paksha:"shukla",tithi:15},
    {month:"jyeshtha",paksha:"shukla",tithi:15},{month:"phalguna",paksha:"shukla",tithi:15},
    {month:"ashvina",paksha:"shukla",tithi:9},{month:"magha",paksha:"shukla",tithi:7},
    {month:"pausha",paksha:"shukla",tithi:11},{month:"bhadrapada",paksha:"shukla",tithi:3},
    {month:"shravana",paksha:"krishna",tithi:8},{month:"shravana",paksha:"krishna",tithi:15}
   ],note:"टीका इन्हें चतुर्दश मन्वादि कहती है; श्रावण कृष्ण अष्टमी जन्माष्टमी और उसके बाद की अमावस्या को ग्रहण करती है। मूल पाठ के मास-नाम को अभी astronomical month key न मानें।",scopeExceptions:[{month:"chaitra",paksha:"shukla",tithi:3,scope:"वसिष्ठ-वचन से व्रतबन्ध-विषयत्व वाचनिक"},{month:"vaishakha",paksha:"shukla",tithi:3,scope:"वसिष्ठ-वचन से व्रतबन्ध-विषयत्व वाचनिक"}]},
   {kind:"yugadi",authority:"Muhurtachintamani 1.57, printed p.51 / Jain Quantum Page 67",monthBasis:"पाठ में निर्दिष्ट मास-पक्ष; normalization लंबित",events:[
    {month:"kartika",paksha:"shukla",tithi:9},{month:"vaishakha",paksha:"shukla",tithi:3},
    {month:"bhadrapada",paksha:"krishna",tithi:13},{month:"magha",paksha:"krishna",tithi:15}
   ],note:"चार युगादि; कृष्णपक्षीय मास-नाम को project month convention में बदले बिना रखें।"},
   {kind:"sopapada",authority:"Piyushadhara on MC 5.54, printed p.216",events:[
    {month:"ashadha",paksha:"shukla",tithi:10},{month:"jyeshtha",paksha:"shukla",tithi:2},
    {month:"pausha",paksha:"shukla",tithi:11},{month:"magha",paksha:"shukla",tithi:12}
   ],note:"पृ.216 पर सोपपदा अनध्याय; पृ.213 का सामान्य प्रयोजन इन्हें विद्यारम्भ-विचार से जोड़ता है।"},
   {kind:"chaturmasya-dvitiya",authority:"Piyushadhara on MC 5.54, printed p.217",monthBasis:"कृष्णादि मास-गणना स्पष्टतः निर्दिष्ट",events:[
    {month:"ashadha",paksha:"krishna",tithi:2},{month:"kartika",paksha:"krishna",tithi:2},{month:"phalguna",paksha:"krishna",tithi:2}
   ],note:"गर्ग-वचन: आषाढ, ऊर्ज (कार्तिक), फाल्गुन कृष्ण द्वितीया; पृ.217 पर कृष्णादि मास-गणना स्पष्ट है।"},
   {kind:"ashtaka",authority:"Piyushadhara on MC 5.54, printed p.217",monthBasis:"स्मृति-पाठ के अनुसार कृष्णपक्ष; मास-विभाजन को मूल रूप में रखें",months:["pausha","magha","phalguna","ashvina"],paksha:"krishna",tithiPhases:[7,8,9],note:"तीन अष्टकाएँ पौषादि तीन मासों में, एक आश्विन में; प्रत्येक अष्टका सप्तमी-आदि तीन दिन कही गई है।"},
   {kind:"sankranti",authority:"Piyushadhara on MC 5.54, printed p.216",definition:"सूर्यस्य निरयनसंक्रांतिदिनम्",note:"सिर्फ राशि-परिवर्तन का क्षण नहीं; स्थानीय दिन-सीमा और संक्रान्ति-समय का निर्णय अलग आवश्यक।"},
   {kind:"hari-shayana-bodhana",authority:"Vriddha Manu quoted in Piyushadhara, printed p.217",events:["हरि-शयन","हरि-बोधन"],note:"उद्धरण में दोनों पर्वों पर अनध्याय कहा है; तिथि/व्रत-निर्णय का स्वतंत्र स्रोत-सामंजस्य आवश्यक।"}
  ],
  sectionWitnesses:[
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed p.343 (scan collation supplied in this conversation)",heading:"अथ विद्यारम्भः",scope:"मदनरत्न के नृसिंह का अक्षरस्वीकृति-वचन और श्रीधर का प्रोक्ताक्षरस्वीकृति-वचन इसी विद्यारम्भ-शीर्षक के अंतर्गत संकलित हैं; शीर्षक-संरचना से इन्हें अलग सार्वजनिक गतिविधि मानना उचित नहीं।"},
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed pp.343–344 (scan collation supplied in this conversation)",heading:"अथ धनुर्विद्या",scope:"धनुर्विद्या पृथक् शीर्षक है; दीपिका का शनिवार/अश्विनी पाठांतर विद्यारम्भ-नियम में न मिलाएँ।"}
  ],
  textualVariants:[
   {subject:"Shridhara akshara-svikriti",edition:"Muhurtachintamani 1945 p.197",reading:"पुरजित्; लग्ने"},
   {subject:"Shridhara akshara-svikriti",edition:"Nirnaya Sindhu 1913 p.343",reading:"पुरुजित्; राशौ"},
   {subject:"Dipika dhanurvidya",edition:"Muhurtachintamani 1945 p.198",reading:"मूलाश्वींदु; विशनिशशिबुधाहे"},
   {subject:"Dipika dhanurvidya",edition:"Nirnaya Sindhu 1913 p.343",reading:"मूलेष्विन्दु; शनिशशिबुधवारे"}
  ],
  missingEvidence:["nakshatra-selection-policy","anadhyaya-date-calendar","planetary-house-computation-and-priority"],
  pending:["nakshatra-variant-collation","anadhyaya-nitya-naimittika-date-mapping","grahabala-and-house-rules","dhanurvidya-independent-profile","general-panchanga-and-exceptions"]
 },
 // Common deity consecration rule; deity-specific alternative separate.
 devapratishtha:{source:"MC 2.61–63",badWeek:[2],badTithi:rikta,uttarayana:true,pending:["shukla-paksha-or-deity-specific-alternative","nakshatra-and-deity-lagna","guru-moon-shukra-visibility","planetary-houses","general-panchanga-and-exceptions"]}
};
export const ceremonyScreenIds=Object.freeze(Object.keys(rules));
export function ceremonyScreen(id,input={}){
 if(!Object.hasOwn(rules,id))throw new RangeError("Unknown ceremony");
 const r=rules[id],failed=[],missing=[];
 const {tithi,weekday,nakshatra,lagna,ayana,month}=input;
 for(const [value,min,max,name] of [[tithi,0,29,"tithi"],[weekday,0,6,"weekday"],[nakshatra,0,26,"nakshatra"],[lagna,1,12,"lagna"]])if(value!=null)valid(value,min,max,name);
 if(ayana!=null&&!["U","D"].includes(ayana))throw new RangeError("ayana");
 if(month!=null&&!["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"].includes(month))throw new RangeError("month");
 const phase=tithi==null?null:tithi%15+1;
 const check=(name,value,predicate)=>{if(value==null)missing.push(name);else if(!predicate(value))failed.push(name)};
 if(r.badTithi||r.tithi||r.badAmavasya)check("tithi",phase,v=>!r.badTithi?.includes(v)&&(!r.tithi||r.tithi.includes(v))&&!(r.badAmavasya&&tithi===29));
 if(r.week||r.badWeek)check("weekday",weekday,v=>(!r.week||r.week.includes(v))&&!r.badWeek?.includes(v));
 if(r.nak)check("nakshatra",nakshatra,v=>r.nak.includes(v));
 if(r.lagna||r.badLagna)check("lagna",lagna,v=>(!r.lagna||r.lagna.includes(v))&&!r.badLagna?.includes(v));
 if(r.uttarayana)check("ayana",ayana,v=>v==="U");
 if(r.months)check("month",month,v=>r.months.includes(v));
 if(r.missingEvidence)missing.push(...r.missingEvidence);
 return {source:r.source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending:[...r.pending],nakshatraWitnesses:r.nakshatraWitnesses??[],tithiWitnesses:r.tithiWitnesses??[],planetaryHouseWitnesses:r.planetaryHouseWitnesses??[],anadhyayaWitnesses:r.anadhyayaWitnesses??[],sectionWitnesses:r.sectionWitnesses??[],anadhyayaDateEvidence:r.anadhyayaDateEvidence??[],textualVariants:r.textualVariants??[]};
}
// MC vastu 12, verse numbering varies (Muhurtraj cites 19).
// Ritual foundation corner only; never structural or safety advice.
export function khataCorner({activity,sunRashi}){
 valid(sunRashi,1,12,"solar sign");
 const starts={house:5,temple:12,reservoir:10};
 if(!Object.hasOwn(starts,activity))throw new RangeError("construction activity");
 const sector=Math.floor(mod(sunRashi-starts[activity],12)/3),corners=["NE","NW","SW","SE"];
 return {activity,rahuMukha:corners[sector],khataCorner:corners[(sector+2)%4],source:"MC Vastu; Muhurtraj p.195"};
}
