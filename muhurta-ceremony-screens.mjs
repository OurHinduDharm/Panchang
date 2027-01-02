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
 // MC 5.17 root categories; Piyushadhara 1945 p.178 (direct scan n182) explicitly adds Dwadashi (12), citing Narada and Kashyapa.
 annaprashana:{source:"MC 5.17–18; Piyushadhara p.178",nak:common,week:goodWeek,badWeek:[0,2,6],badTithi:[1,4,6,8,9,11,12,14],badAmavasya:true,badLagna:[1,8,12],pending:["age-and-readiness","birth-relative-lagna-navamsa","planetary-houses","tithi-kshaya","source-exceptions"]},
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
  sourceScanProvenance:[
   {work:"Muhurtachintamani with Piyushadhara",edition:"Nirnaysagar Press, 1945, fifth edition, edited by Narayanram Acharya",archiveId:"in.ernet.dli.2015.553968",printedPages:"pp.50–52, 197–198, 212–217",scanLeaves:["n62","n63","n64","n197","n198","n212","n213","n216","n217"]},
   {work:"Nirnaya Sindhu with Setu Bhashatika",edition:"Khemraj Shrikrishnadas, Mumbai, 1913, commentary by Pt. Jwalaprasad Mishra",archiveId:"YIiA_nirnaya-sindhu-of-shri-kamalakar-bhatta-with-setu-commentary-by-pt.-jwala-prasad",printedPages:"pp.343–344, 347–348",scanLeaves:["n386","n387","n390","n391"]}
  ],
  tithi:[2,3,5,6,10,11,12],week:[0,3,4,5],
  // Preserve the four named authorities as separate textual witnesses.
  // A named witness-only diagnostic below does not select a public allow-list.
  weekdayWitnesses:[
   {authority:"Piyushadhara on Muhurtachintamani 5.38, printed p.197 / Archive.org leaf n197",rootText:"गुरुद्वयेऽर्कजीववित्सितेऽह्नि",commentaryText:"तथा सूर्यगुरुशुक्रवाराणां",editorialFootnote:"अत्र 'सूर्यगुरुबुधशुक्रवाराणां' इति पाठो युक्तः । मूले प्रमाणोक्तौ च विच्छब्ददर्शनात् ।",weekdays:[0,3,4,5],weekdayNames:["रविवार","बुधवार","गुरुवार","शुक्रवार"],scope:"मूल में 'अर्कजीववित्' (सूर्य, गुरु, बुध) और टीका की पादटिप्पणी में बुध-सहित पाठ का स्पष्ट समर्थन; मुख्य टीका-पंक्ति में बुध छूटा है।"},
  ],
  tithiWitnesses:[
   {authority:"Muhurtachintamani 5.38, printed pp.197–198 / Archive.org leaves n197–n198",rootText:"शिवार्कदिग्द्विके षट्शरत्रिके",rootDerived:[2,3,5,6,10,11,12],commentaryText:"षष्ठीपंचमीतृतीयैकादशीद्वितीयानामन्यतमातिथावधीतिः कार्या",previousVerseTithiGloss:"शिव एकादशी, अर्को द्वादशी, दिक् दशमी, द्वौ द्वितीया, षट् षष्ठी, शराः पंचमी, त्रयस्तृतीया; एतासामन्यतमातिथौ च सति",editorialFootnote:"अत्र 'दशमी'युक्तः पाठो ह्युचितः, मूले शिवार्कदिगित्यत्र दिक्शब्दोपादानात् ।",sourceNote:"MC 5.37 की पृ.197 टीका उसी 'शिवार्कदिग्द्वि' पदावली का स्पष्ट विग्रह करती है: अर्क=द्वादशी, दिक्=दशमी; इसलिए 5.38 के मूल पाठ से दोनों तिथियाँ आती हैं।",scope:"मूल श्लोक और पृ.197 के पूर्ववर्ती टीका-विग्रह से 2,3,5,6,10,11,12। पृ.198 की मुख्य टीका में केवल 2,3,5,6,11 लिखे हैं; दशमी 10 की अनुपस्थिति पादटिप्पणी से सुधारी गई है, जबकि द्वादशी 12 का लोप मुख्य टीका में है और उसके लिए पृथक पादटिप्पणी नहीं। इसे 5.38 मूल-पाठ और 5.37 टीका के आधार पर रखें; मुद्रित टीका-असंगति स्पष्ट दिखाएँ।"}
  ],
  nakshatraWitnesses:[
   {authority:"Shripati",text:"मृगादिपंचस्वपि भेषु मूलहस्तादिके च त्रितयेऽश्विनीषु । पूर्वात्रये च श्रवणे च तद्वद्विद्यासमारंभमुशंति सिद्ध्यै ॥",note:"टीका पहले 'तद्वत्' का अर्थ श्रवणत्रय बताती है, फिर 'वयं तु' कहकर उसे विद्यासमारंभ से जोड़ने का अपना वैकल्पिक अन्वय देती है; दोनों व्याख्याएँ सुरक्षित रहें। मुहूर्तराज (जयप्रभविजय, 1996), पृ.97 के प्रत्यक्ष अन्वय में मूल और हस्तत्रय अलग हैं; श्रवणत्रय स्पष्ट है।"},
   {authority:"Maheshvara",text:"हस्तादित्रितये तथा निर्ऋतिभे पूर्वांत्यभेष्वश्विनीमित्रर्क्षे च मृगादिपंचसु शुभः प्रारंभ आद्यैः स्मृतः । विद्यानां हरिभात्रये च दिवसे सूरेर्भृगोर्वा विदोऽनध्यायाख्यतदाद्यवर्जिततिथौ केंद्रस्थितैः सद्ग्रहैः ॥",note:"1945 पृ.198 के स्कैन में पूर्वांत्यभेषु; संस्काररत्नमाला भाग 2 पृ.905 के स्कैन में पूर्वान्त्यभे चाश्विभे और हरिभत्रये। दोनों अन्त्य (रेवती) का समर्थन करते हैं। एक डिजिटल प्रतिलेख पूर्वात्रयेषु देता है; उसे स्वतन्त्र स्कैन के बिना अलग पाठ-संदेह रखें।"},
   {authority:"Vishvaprakasha",text:"मृगादिपंचके हस्तत्रिके विष्णुत्रिकाश्विभे । मैत्रांत्यमूलपूर्वासु विद्यारंभः शुभे दिने ॥",note:"स्वतंत्र उद्धरण; पृ.197 का श्रवणत्रय-विग्रह और पृ.198 की टीका विष्णुत्रिक = श्रवण, धनिष्ठा, शतभिषा का समर्थन करती है। स्वतंत्र मूल विश्वप्रकाशपद्धति अभी सत्यापित नहीं है।"},
   {authority:"Vasishtha",text:"पूर्वात्रये मूलमृगादिपंचके तथाश्विनीषु त्रितये च हस्तात् । सविष्णुधिष्ण्येष्वथ सर्वविद्याप्रारंभ इष्टः शुभवासरेषु ॥",note:"स्कैन-पाठ के रूप में उपलब्ध संशोधन: पूर्वात्रये; डिजिटल OCR में पूर्वानये। स्वतंत्र पाठ; शुभवार का निर्देश। पीयूषधारा इसे केवल श्रवण वाले अन्वय के समर्थन में उद्धृत करती है; स्वतंत्र वसिष्ठ-पाठ अब भी अप्रमाणित है।"}
  ],
  planetaryHouseWitnesses:[
   {authority:"Piyushadhara on MC 5.38, printed p.198 / Archive.org leaf n198",text:"शुभैर्ग्रहैस्त्रिकोणकेंद्रगैः सद्भिरधीतिरुत्तमा स्मृता",scope:"सामान्य विद्यारम्भ-विधान: शुभ ग्रह केन्द्र और त्रिकोण में हों; यह नृसिंह के अधिक विशिष्ट भाव-वचन से अलग सामान्य टीका-वाक्य है।"},
   {authority:"Nrisimha, quoted in Piyushadhara on MC 5.38, printed p.198 / Archive.org leaf n198",text:"शुभा पापाश्च रंध्रस्था सर्वे नेष्टा सदा ग्रहा । भ्रातृषष्ठायकर्मस्था पापा सर्वे शुभावहा ॥ शुभा केंद्रत्रिकोणस्था धनभ्रातृगता शुभा । सर्वे लाभे प्रशस्ताः स्युरक्षरग्रहणे शिशोः ॥",commentary:"अक्षरग्रहणं विद्योपलक्षणम् । इति विद्यारंभः ॥",scope:"टीका इसे सामान्य विद्यारम्भ तक स्पष्ट रूप से बढ़ाती है।"},
   {authority:"Nrisimha house-word interpretation, Piyushadhara 1945 printed p.198",houseRules:[
    {group:"all planets",houses:[8],result:"inauspicious",sourceTerm:"रंध्रस्था"},
    {group:"malefic planets",houses:[3,6,10],result:"auspicious",sourceTerm:"भ्रातृषष्ठायकर्मस्था"},
    {group:"benefic planets",houses:[1,2,3,4,5,7,9,10],result:"auspicious",sourceTerm:"केंद्रत्रिकोणस्था धनभ्रातृगता"},
    {group:"all planets",houses:[11],result:"praised",sourceTerm:"सर्वे लाभे प्रशस्ताः"}
   ],scope:"भाव-संज्ञा: भ्रातृ=3, षष्ठ=6, कर्म=10, लाभ=11, धन=2; केन्द्र=1,4,7,10 और त्रिकोण=1,5,9। 8वाँ सभी ग्रहों के लिए अनिष्ट; 11वाँ सभी ग्रहों के लिए प्रशस्त।"},
   {authority:"Source silence, Piyushadhara 1945 printed p.198",notSpecified:["natural-vs-functional-benefic-or-malefic","planetary-strength","planetary-aspect","planetary-conjunction","priority-between-general-benefic-kendra-trikona-rule-and-Nrisimha-house-rule"],scope:"इन विषयों का इस उद्धरण/टीका में स्पष्ट विधान नहीं; आधुनिक या अन्य परम्परा के नियम स्वतः न जोड़ें।"}
  ],
  anadhyayaPolicyProfiles:{
   defaultProfile:null,
   profiles:[
    {id:"piyushadhara_pradosha_only",enabledByDefault:false,source:"Muhurtachintamani 1945, Piyushadhara, printed p.216",previousDayRequires:"प्रदोषसद्भाव",followingDay:false,scope:"चतुर्दशी आदि के पूर्वदिन का अध्ययनाभाव तभी जब उस पूर्वदिन प्रदोष-सद्भाव हो।"},
    {id:"strict_vasishtha_prev_next_day",enabledByDefault:false,source:"Nirnaya Sindhu 1913, Vasishtha quoted in Upanayana, printed p.347 / Archive.org leaf n390",previousDayRequires:null,followingDay:true,scope:"अनध्याय के पूर्वेद्यु और अपरेहनि दोनों में व्रतबन्ध, विसर्ग और विद्यारम्भ न कराने का पृथक् पाठ।"}
   ],
   note:"कोई default profile सक्रिय नहीं; दो स्रोतों को स्वतः न मिलाएँ। स्पष्ट रूप से चुनी गई परम्परा/config के बिना runtime blocker न बनाएं।"
  },
  anadhyayaRuleMatrix:[
   {kind:"nitya",printedPages:"212,216",texts:["द्विविधा अनध्यायाः—नित्या नैमित्तिकाश्च । नित्या अष्टम्यादयः ।","भूतं चतुर्दशी, तदादित्रितयं चतुर्दशीपूर्णिमाप्रतिपत् । कृष्णपक्षे च अमावास्या च तन्मध्ये । तथाष्टमी ..."],scope:"नित्य अनध्याय तिथियाँ; पृ.213 का 'एतच्च सामान्यतः सर्वासामप्यनध्यायतिथीनां प्रयोजनम्' सकल विद्यारम्भ तक विस्तार देता है। पूर्ण तिथि-मास मैपिंग अलग जाँच के अधीन।",previousDay:"चतुर्दशी आदि के पूर्वदिन पर प्रदोष-सद्भाव की शर्त अलग नियम है।"},
   {kind:"naimittika",printedPages:"212–213,217",texts:["द्विविधा अनध्यायाः—नित्या नैमित्तिकाश्च ।","नैमित्तिका मन्वाद्याः ।","नैमित्तिकानध्यायानां तर्हि किं प्रयोजनमिति चेत् । वेदाद्यध्ययननिवृत्तिरित्यवगच्छ ।"],scope:"नैमित्तिक अनध्याय का सामान्य प्रयोजन वेदादि-अध्ययन की निवृत्ति; पृ.213 का उपलक्षण-विस्तार सामान्यतः सकल विद्यारम्भ तक है।",exception:"नार्तः कालमपेक्षते; कालान्तर-प्रतीक्षामसहमानस्य अतीतकालस्य बटोः आवश्यक-उपनयन-प्रसंग में विशेष अपवाद। इसे सामान्य विद्यारम्भ की छूट न मानें।"},
   {kind:"sopapada",printedPages:"212,216–217",texts:["सिता ज्येष्ठे द्वितीया च आषाढे दशमी सिता । चतुर्थी द्वादशी माघे एता सोपपदाः स्मृताः","आषाढशुक्लदशमी ज्येष्ठशुक्लद्वितीया पौषशुक्लैकादशी मन्वादि माघशुक्लद्वादशी"],scope:"सोपपदा तिथियाँ अनध्याय-सूची का भाग; सामान्य प्रयोजन-विस्तार के कारण विद्यारम्भ में भी विचारणीय।"},
   {kind:"manvadi-yugadi",printedPages:"50–52,212–217",texts:["मन्वाद्यास्त्रितिथी मधौ तिथिरवी ऊर्जे शुचौ दिक्तिथी ज्येष्ठेऽन्त्ये च तिथिस्त्वपे नव तपस्याश्वाः सहस्ये शिवा । भाद्रेऽग्निश्च सिते त्वमाष्ट नभसः कृष्णे युगाद्याः सिते गोऽग्नी बाहुलराधयोर्मदनदशौ भाद्रमाघासिते ॥","चकारात् 'मन्वाद्यास्त्रितिथी मधौ' (1।57) इति पद्योक्ता मन्वादयो युगादयश्चानध्याया ज्ञेयाः ।"],scope:"14 मन्वादि और 4 युगादि तिथियाँ; चैत्र शुक्ल तृतीया तथा वैशाख शुक्ल तृतीया वसिष्ठ के विशेष वाचनिक व्रतबन्ध-विधान में हैं। अन्य दक्षिणायनगत मन्वादि स्वाध्याय-तिथियों पर अनध्याय का विशेष उल्लेख है; पृ.213 इसे सामान्यतः सभी अनध्याय तिथियों के प्रयोजन से जोड़ती है।",previousDay:"हारीत-वचन में 'श्वोऽनध्यायाद्यशर्वर्याम्' मन्वादि आदि के पूर्वरात्रि प्रसंग में; चतुर्दशी-पूर्वदिन का पृथक प्रदोष नियम।"},
   {kind:"chaturmasya-dvitiya",printedPages:"216–217",texts:["आषाढफाल्गुनोर्जेषु या द्वितीया विधुक्षये । चातुर्मास्यद्वितीयास्ताः ...","कृष्णादिमासगणनया चैत्रश्रावणमार्गशीर्षमासकृष्णपक्षसंबन्धिन्यो द्वितीयाश्चातुर्मास्यद्वितीया इत्यर्थः"],scope:"गर्ग-वचन में आषाढ, ऊर्ज/कार्तिक और फाल्गुन कृष्ण द्वितीया; टीका कृष्णादि मास-गणना से चैत्र, श्रावण, मार्गशीर्ष कहती है। मास convention को बिना normalization न मिलाएँ।"},
   {kind:"ashtaka",printedPages:"217",texts:["पौषादित्रिषु मासेषु कृष्णे चैवाष्टकात्रयम् । एका ज्ञेयाश्विने मासि हायने चतुरष्टकाः","अष्टका च समुद्दिष्टा सप्तम्यादिदिनत्रयम् । नाधीयीत च शास्त्राणि व्रतबंधं च वर्जयेत्"],scope:"पौष, माघ, फाल्गुन तथा आश्विन की अष्टकाएँ; सप्तमी से नवमी तक तीन दिन। उद्धरण शास्त्र-अध्ययन और व्रतबन्ध दोनों को स्पष्टतः रोकता है; प्रदोष-शर्त नहीं।"},
   {kind:"nirayana-sankranti",printedPages:"216",texts:["तथा संक्रमणं सूर्यस्य निरयनसंक्रांतिदिनम्"],scope:"निरयन संक्रान्ति-दिन अनध्याय; स्थानीय दिन-निर्णय/संक्रान्ति-समय का executable mapping अलग है।"},
   {kind:"hari-shayana-bodhana",printedPages:"216–217",texts:["चातुर्मास्यद्वितीयासु मन्वादिषु युगादिषु । अष्टकासु च संक्रांतीः शयने बोधने हरेः ॥ अनध्यायं प्रकुर्वीत तथा सोपपदासु च ॥"],scope:"वृद्धमनु उद्धरण में हरि-शयन और हरि-बोधन पर अनध्याय; तिथि/व्रत-निर्णय को इस श्लोक से आगे स्वयं अनुमानित न करें।"},
   {kind:"pradosha-previous-day",printedPages:"216–217",texts:["प्रतिपत्सु चतुर्दश्यामष्टम्यां पर्वणोर्द्वयोः । श्वोऽनध्यायाद्यशर्वर्याम् नाधीयीत कदाचन ।","श्वोऽनध्यायाद्यशर्वर्यामिति मन्वाद्याद्यनध्यायविषयम् । चतुर्दश्यादिषु तु पूर्वदिने प्रदोषसद्भावादेवाध्ययनाभावः ।"],scope:"चतुर्दशी आदि के पूर्वदिन में अध्ययनाभाव प्रदोष-सद्भाव पर निर्भर; हारीत-वाक्य का 'श्वः' मन्वादि आदि के प्रसंग में अलग। इसे पूरे पूर्वदिन का सार्वभौम निषेध न बनाएं।"},
   {kind:"nirnaya-sindhu-vasishtha-prev-next",printedPages:"347–348",scanLeaves:["n390","n391"],texts:["अनध्यायस्य पूर्वेद्युस्तस्य चैवापरेहनि । व्रतबन्धं विसर्गं च विद्यारम्भं न कारयेत्"],scope:"निर्णयसिन्धु 1913 में उपनयन-प्रकरण के भीतर वसिष्ठ-वचन; शब्दशः पूर्वदिन और परवर्ती दिन दोनों में व्रतबन्ध, विसर्ग और विद्यारम्भ निषिद्ध। पीयूषधारा के प्रदोष-सापेक्ष नियम से पृथक् स्रोत-नियम।"}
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
   {authority:"Piyushadhara, printed p.217",text:"नार्तः कालमपेक्षते",scope:"अनध्याय में आवश्यक उपनयन का सीमित अपवाद; टीका इसे कालान्तर-प्रतीक्षा न सह सकने वाले अतीतकाल के बटु के आवश्यक उपनयन तक सीमित करती है। यह सामान्य विद्यारम्भ के लिए blanket exemption नहीं।"},
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed p.347 / Archive.org leaf n390",text:"अनध्यायस्य पूर्वेद्युस्तस्य चैवापरेहनि । व्रतबन्धं विसर्गं च विद्यारम्भं न कारयेत्",scope:"वसिष्ठ-वचन, अथोपनयनम् प्रकरण में उद्धृत; सेतु टीका पृ.348/leaf n391 भी इसे अनध्याय के पहले और बाद के दिन से जोड़ती है। पूर्व और परवर्ती दिन का स्पष्ट विद्यारम्भ-निषेध। इसे पीयूषधारा के प्रदोष-सापेक्ष कथन में स्वतः न मिलाएँ।"},
   {authority:"Piyushadhara, MC 5.54, printed p.216",text:"शुचिशुक्रपौषतपसां दिगश्विरुद्रार्कसंख्यसिततिथयः । भूतादित्रितयाष्टमि संक्रमणं च व्रतेष्वनध्यायाः ॥",scope:"मूल श्लोक का अनध्याय-सूत्र; टीका इसे सोपपद तिथियों, भूतादित्रितय, अष्टमी और निरयन-संक्रान्ति से खोलती है।"},
   {authority:"Piyushadhara, printed p.216",text:"भूतं चतुर्दशी, तदादित्रितयं चतुर्दशीपूर्णिमाप्रतिपदः । कृष्णपक्षे च अमावास्या च तन्मध्ये । तथाष्टमी ... संक्रमणं सूर्यस्य निरयनसंक्रांतिदिनं",scope:"टीका में चतुर्दशी, पूर्णिमा, प्रतिपदा, कृष्ण अमावस्या, अष्टमी और निरयन-संक्रान्ति की व्याख्या; इसे तिथि/संक्रान्ति-क्षण की गणना से जोड़ने से पहले स्थानीय दिन-सीमा अलग निर्धारित करनी होगी।"},
   {authority:"Muhurtachintamani 1.57 with Piyushadhara, printed p.51 / Jain Quantum Page 67",text:"मन्वाद्यास्त्रितिथी मधौ तिथिरवी ऊर्जे शुचौ दिक्तिथी ज्येष्ठेऽन्त्ये च तिथिस्त्वपे नव तपस्याश्वाः सहस्ये शिवा । भाद्रेऽग्निश्च सिते त्वमाष्ट नभसः कृष्णे युगाद्याः सिते गोऽग्नी बाहुलराधयोर्मदनदशौ भाद्रमाघासिते ॥",scope:"टीका 14 मन्वादि तिथियाँ खोलती है: चैत्र शुक्ल तृतीया/पूर्णिमा; कार्तिक शुक्ल पूर्णिमा/द्वादशी; आषाढ़ शुक्ल दशमी/पूर्णिमा; ज्येष्ठ और फाल्गुन पूर्णिमा; आश्विन शुक्ल नवमी; माघ शुक्ल सप्तमी; पौष शुक्ल एकादशी; भाद्रपद शुक्ल तृतीया; श्रावण कृष्ण अष्टमी तथा उसके बाद की अमावस्या। चार युगादि अलग: कार्तिक शुक्ल नवमी, वैशाख शुक्ल तृतीया, भाद्रपद कृष्ण त्रयोदशी, माघ कृष्ण अमावस्या। तिथि-गणना में मास-पक्ष की पारम्परिक संज्ञा और स्थानीय दिन-सीमा अलग लागू करनी होगी।"},
   {authority:"Piyushadhara, printed p.217",text:"चातुर्मास्यद्वितीयासु मन्वादिषु युगादिषु । अष्टकासु च संक्रांतीः शयने बोधने हरेः ॥ अनध्यायं प्रकुर्वीत तथा सोपपदासु च ॥",scope:"वृद्धमनु उद्धरण: चातुर्मास्य-द्वितीया, मन्वादि/युगादि, अष्टका, संक्रान्ति, हरि-शयन/बोधन और सोपपदा; प्रत्येक उपवर्ग का तिथि-निर्धारण अलग शास्त्रीय स्रोत से चाहिए।"},
   {authority:"Piyushadhara, printed p.217",text:"अष्टका च समुद्दिष्टा सप्तम्यादिदिनत्रयम् । नाधीयीत च शास्त्राणि व्रतबंधं च वर्जयेत्",scope:"अष्टका के लिए सप्तमी से आरम्भ तीन-दिवसीय दायरा उद्धृत; सम्बद्ध मास/पक्ष-निर्धारण को उसी पृष्ठ के पूर्ववर्ती स्मृति-वचन से अलग मिलाना होगा।"},
   {authority:"Piyushadhara, printed p.217",text:"अत्रानध्याये इत्येतद्विहितानध्यायव्यतिरिक्तानध्यायविषयम्",scope:"वसिष्ठ के उपनयन-प्रसंग में प्रयुक्त 'अनध्याय' पद की सीमा पर टीका का स्पष्ट भेद; इसे सामान्य विद्यारम्भ के सभी अवरोधों के साथ बिना भेद न मिलाएँ।"}
  ],
  anadhyayaDateEvidence:[
   {kind:"manvadi",authority:"Muhurtachintamani 1.57, printed pp.50–52 / Archive.org leaves n62–n64",monthBasis:"मूल पाठ के निर्दिष्ट मास-पक्ष; Purnimanta/Amanta normalization जानबूझकर नहीं",events:[
    {month:"chaitra",paksha:"shukla",tithi:3},{month:"chaitra",paksha:"shukla",tithi:15},
    {month:"kartika",paksha:"shukla",tithi:15},{month:"kartika",paksha:"shukla",tithi:12},
    {month:"ashadha",paksha:"shukla",tithi:10},{month:"ashadha",paksha:"shukla",tithi:15},
    {month:"jyeshtha",paksha:"shukla",tithi:15},{month:"phalguna",paksha:"shukla",tithi:15},
    {month:"ashvina",paksha:"shukla",tithi:9},{month:"magha",paksha:"shukla",tithi:7},
    {month:"pausha",paksha:"shukla",tithi:11},{month:"bhadrapada",paksha:"shukla",tithi:3},
    {month:"shravana",paksha:"krishna",tithi:8},{month:"shravana",paksha:"krishna",tithi:15}
   ],note:"टीका इन्हें चतुर्दश मन्वादि कहती है। श्रावण/नभस् कृष्ण अष्टमी और उसके बाद की अमावस्या के लिए टीका शुक्लादि (अमान्त) मास बताती है; साधारण मास के स्पष्ट convention पर ही normalization करें।",monthConventionNotes:["नारदवाक्ये—'नभस्येऽप्यसिताष्टमी' इति, तत् कृष्णादिमासाभिप्रायेण । मत्स्यपुराणवचनं तु—'श्रावणस्याष्टमी कृष्णा' इति तच्छुक्लादिमासाभिप्रायेण ।","उभयमते अमावास्या शुक्लामासाभिप्रायेण जन्माष्टम्यनन्तरभाविनी गृह्यते ।"],scopeExceptions:[{month:"chaitra",paksha:"shukla",tithi:3,scope:"वसिष्ठ-वचन से व्रतबन्ध-विषयत्व वाचनिक"}]},
   {kind:"yugadi",authority:"Muhurtachintamani 1.57, printed pp.50–52 / Archive.org leaves n62–n64",monthBasis:"मूल पाठ के निर्दिष्ट मास-पक्ष; शुक्लादि/कृष्णादि परम्परा का normalization लंबित",events:[
    {month:"kartika",paksha:"shukla",tithi:9},{month:"vaishakha",paksha:"shukla",tithi:3},
    {month:"bhadrapada",paksha:"krishna",tithi:13},{month:"magha",paksha:"krishna",tithi:15}
   ],note:"चार युगादि; कृष्णपक्षीय तारीखों को टीका शुक्लादि (अमान्त) मास के श्राद्धपक्ष और शिवरात्रि के बाद की अमावस्या से पहचानती है; साधारण मास के स्पष्ट convention पर ही normalization करें।",monthConventionNotes:["शुक्लादिमासाभिप्रायेण श्राद्धपक्षत्रयोदशी प्रसिद्धशिवरात्र्यनन्तरभाविन्यमावास्या च गृह्यते ।"],scopeExceptions:[{month:"vaishakha",paksha:"shukla",tithi:3,scope:"वसिष्ठ-वचन से व्रतबन्ध-विषयत्व वाचनिक"}]},
   {kind:"sopapada",authority:"Piyushadhara on MC 5.54, printed p.216",events:[
    {month:"ashadha",paksha:"shukla",tithi:10},{month:"jyeshtha",paksha:"shukla",tithi:2},
    {month:"pausha",paksha:"shukla",tithi:11},{month:"magha",paksha:"shukla",tithi:12}
   ],note:"पृ.216 पर सोपपदा अनध्याय; पृ.213 का सामान्य प्रयोजन इन्हें विद्यारम्भ-विचार से जोड़ता है।"},
   {kind:"chaturmasya-dvitiya",authority:"Piyushadhara on MC 5.54, printed p.217",monthBasis:"कृष्णादि मास-गणना; टीका मूल मास-संज्ञाओं का रूपान्तर स्वयं देती है",sourceMonthLabels:["आषाढ","फाल्गुन","ऊर्ज"],events:[
    {month:"chaitra",paksha:"krishna",tithi:2,sourceMonth:"फाल्गुन",amantaMonth:"phalguna"},{month:"shravana",paksha:"krishna",tithi:2,sourceMonth:"आषाढ",amantaMonth:"ashadha"},{month:"margashirsha",paksha:"krishna",tithi:2,sourceMonth:"ऊर्ज",amantaMonth:"kartika"}
   ],note:"गर्ग-वचन के आषाढ, ऊर्ज और फाल्गुन कृष्ण द्वितीया को टीका कृष्णादि मास-गणना में चैत्र, श्रावण और मार्गशीर्ष कृष्ण द्वितीया कहती है; event month इसी टीका-निर्दिष्ट mapping पर है।"},
   {kind:"ashtaka",authority:"Piyushadhara on MC 5.54, printed p.217",monthBasis:"स्मृति-पाठ के अनुसार कृष्णपक्ष; मास-विभाजन को मूल रूप में रखें",months:["pausha","magha","phalguna","ashvina"],paksha:"krishna",tithiPhases:[7,8,9],note:"तीन अष्टकाएँ पौषादि तीन मासों में, एक आश्विन में; प्रत्येक अष्टका सप्तमी-आदि तीन दिन कही गई है।"},
   {kind:"sankranti",authority:"Piyushadhara on MC 5.54, printed p.216",definition:"सूर्यस्य निरयनसंक्रांतिदिनम्",note:"सिर्फ राशि-परिवर्तन का क्षण नहीं; स्थानीय दिन-सीमा और संक्रान्ति-समय का निर्णय अलग आवश्यक।"},
   {kind:"hari-shayana-bodhana",authority:"Vriddha Manu quoted in Piyushadhara, printed p.217",events:["हरि-शयन","हरि-बोधन"],note:"उद्धरण में दोनों पर्वों पर अनध्याय कहा है; तिथि/व्रत-निर्णय का स्वतंत्र स्रोत-सामंजस्य आवश्यक।"}
  ],
  nirnayaSindhuVidyarambhaWitnesses:[
   {authority:"Madanaratna quoting Nrisimha, Nirnaya Sindhu 1913 printed p.343 / Archive.org leaf n386",text:"अक्षरस्वक्रितिं कुर्यात्प्राप्ते पञ्चमहायने । उत्तरायणगे सूर्ये कुम्भमासं विवर्जयेत् ॥",printedReadingNote:"स्कैन में 'स्वक्रितिं' मुद्रित; अर्थानुमान से मूल उद्धरण को 'स्वीकृतिं' करके न बदलें।",scope:"अथ विद्यारम्भः शीर्षक के भीतर अक्षरस्वीकृति-संबंधी उद्धरण।"},
   {authority:"Dipika, Nirnaya Sindhu 1913 printed p.343 / Archive.org leaf n386",text:"वर्षे पर्जन्यके काले षष्ठीं रिक्तां शनिं कुजम् । अनध्यायान्विना नत्वा देवं ग्रन्थकृतं गुरुम् ॥",scope:"विद्यारम्भ के अंतर्गत अनध्याय-त्याग का निर्देश; इस उद्धरण में पूर्व/परवर्ती दिन का पृथक् निषेध नहीं।"},
   {authority:"Shridhara, Nirnaya Sindhu 1913 printed p.343 / Archive.org leaf n386",text:"हस्तादित्यसमीरमित्रपुरुजित्पौष्णाश्विचित्राच्युतेष्वारार्क्यशदिनोदयादिरहिते राशौ स्थिरे चोभये । पक्षे पूर्णनिशाकरे प्रतिपदं रिक्तां विहायाष्टमीं षष्ठीमष्टमशुद्धिभाजि भवने प्रोक्ताक्षरस्वीकृतिः ॥",printedVariants:["पुरुजित्","राशौ"],comparison:"Muhurtachintamani 1945 p.197 gives 'पुरजित्' and 'लग्ने'; preserve the edition difference.",scope:"अथ विद्यारम्भः शीर्षक के भीतर श्रीधर का अक्षरस्वीकृति-वचन।"},
   {authority:"Vishnudharmottara, Nirnaya Sindhu 1913 printed p.343 / Archive.org leaf n386",text:"पूजयित्वा हरिं लक्ष्मीं तथा देवीं सरस्वतीम् । स्वविद्यासूत्रकारांश्च स्वां विद्यां च विशेषतः ॥ एतेषामेव देवानां नाम्ना तु जुहुयाद्धृतम् । दक्षिणाभिर्द्विजेन्द्राणां कर्तव्यं चात्र पूजनम् ॥",scope:"विद्यारम्भ के पूजन-विधान का उद्धरण।"}
  ],
  sectionWitnesses:[
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed p.343 / Archive.org leaf n386",heading:"अथ विद्यारम्भः",scope:"मदनरत्न के नृसिंह का अक्षरस्वीकृति-वचन और श्रीधर का प्रोक्ताक्षरस्वीकृति-वचन इसी विद्यारम्भ-शीर्षक के अंतर्गत संकलित हैं; शीर्षक-संरचना से इन्हें अलग सार्वजनिक गतिविधि मानना उचित नहीं।"},
   {authority:"Nirnaya Sindhu, Setu commentary, 1913 printed pp.343–344 / Archive.org leaves n386–n387",heading:"अथ धनुर्विद्या",scope:"धनुर्विद्या पृथक् शीर्षक है; दीपिका का शनिवार/अश्विनी पाठांतर विद्यारम्भ-नियम में न मिलाएँ।"}
  ],
  dhanurvidyaWitnesses:[
   {authority:"Dipika as cited under 'अथ धनुर्विद्या', Nirnaya Sindhu 1913 printed pp.343–344 / Archive.org leaves n386–n387",scope:"केवल धनुर्विद्या-प्रदान का पृथक् विधान; विद्यारम्भ में उपयोग न करें।"},
   {subject:"Saturday",edition:"Muhurtachintamani 1945 p.198",reading:"विशनिशशिबुधाहे",effect:"शनिवार-वर्जन"},
   {subject:"Saturday",edition:"Nirnaya Sindhu 1913 p.343",reading:"शनिशशिबुधवारे",effect:"शनिवार-ग्रहण"},
   {subject:"Ashvini",edition:"Muhurtachintamani 1945 p.198",reading:"मूलाश्वींदु",effect:"मूल तथा अश्विनी-पाठ"},
   {subject:"Ashvini",edition:"Nirnaya Sindhu 1913 p.343",reading:"मूलेष्विन्दु",effect:"अश्विनी-पद का अभाव"}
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
 // Return independent evidence snapshots. Nested witness arrays and policy data
 // are part of the source record; consumers must not mutate a subsequent result.
 return structuredClone({source:r.source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending:[...r.pending],sourceScanProvenance:r.sourceScanProvenance??[],nakshatraWitnesses:r.nakshatraWitnesses??[],weekdayWitnesses:r.weekdayWitnesses??[],tithiWitnesses:r.tithiWitnesses??[],planetaryHouseWitnesses:r.planetaryHouseWitnesses??[],anadhyayaRuleMatrix:r.anadhyayaRuleMatrix??[],anadhyayaPolicyProfiles:r.anadhyayaPolicyProfiles??null,anadhyayaWitnesses:r.anadhyayaWitnesses??[],sectionWitnesses:r.sectionWitnesses??[],nirnayaSindhuVidyarambhaWitnesses:r.nirnayaSindhuVidyarambhaWitnesses??[],dhanurvidyaWitnesses:r.dhanurvidyaWitnesses??[],anadhyayaDateEvidence:r.anadhyayaDateEvidence??[],textualVariants:r.textualVariants??[]});
}
// Piyushadhara MC 5.17–18, direct printed pp.179–180 (n183–184).
// Separate commentarial witnesses, not overrides of the partial root engine.
// The exact quantitative meaning of purna/kshina is not supplied by this text.
export function annaprashanaMoonLagnaWitnessScreen({moonHouse,moonCondition}={}){
 if(moonHouse!=null)valid(moonHouse,1,12,"moonHouse");
 if(moonCondition!=null&&!["purna","kshina"].includes(moonCondition))throw new RangeError("moonCondition");
 const missing=[];
 if(moonHouse==null)missing.push("moon-house");
 if(moonHouse===1&&moonCondition==null)missing.push("source-defined-moon-condition");
 const finding=moonHouse!==1||moonCondition==null?null:moonCondition==="purna"?"praised":"prohibited";
 return {source:"Piyushadhara on MC 5.18, Nirnaysagar 1945 p.180",scope:"moon-in-lagna-commentarial-witness-only",
  status:"incomplete",finding,missing,pending:["purna-kshina-definition","source-selection","other-annaprashana-conditions"]};
}
// Narada is quoted on p.179 specifically for shukla paksha and purvahna.
// The forenoon boundary must be supplied by the selected source/calendar policy.
export function annaprashanaNaradaTimeWitnessScreen({tithi,sunriseMs,forenoonEndMs,instantMs}={}){
 if(tithi!=null)valid(tithi,0,29,"tithi");
 const missing=[];
 if(tithi==null)missing.push("tithi");
 const times=[sunriseMs,forenoonEndMs,instantMs];
 if(times.some(x=>x!=null&&!Number.isSafeInteger(x)))throw new RangeError("time");
 if(sunriseMs!=null&&forenoonEndMs!=null&&sunriseMs>=forenoonEndMs)throw new RangeError("forenoon interval");
 if(times.some(x=>x==null))missing.push("forenoon-boundary-and-instant");
 const matches=missing.length?null:tithi<15&&instantMs>=sunriseMs&&instantMs<forenoonEndMs;
 return {source:"Narada quoted in Piyushadhara on MC 5.17, Nirnaysagar 1945 p.179",scope:"paksha-forenoon-witness-only",
  status:"incomplete",matches,missing,pending:["forenoon-definition","source-selection","other-annaprashana-conditions"]};
}
// Independent nakshatra witnesses ONLY; no default, no union, and no public
// activation. The cited Piyushadhara quotation is not an independent manuscript
// of the named authority. Source lists are 1..27, API input is 0..26.
const vidyarambhaNakshatraProfiles=Object.freeze({
 "shripati_shravana_traya":Object.freeze({
  authority:"Shripati",source:"Piyushadhara on MC 5.38, Nirnaysagar 1945 pp.197–198 (first interpretation); Muhurtraj, Jayaprabhavijay 1996 p.97",
  evidenceStatus:"verified-scan-commentarial-reading",numbers:Object.freeze([1,5,6,7,8,9,11,13,14,15,19,20,22,23,24,25])
 }),
 "shripati_shravana_only":Object.freeze({
  authority:"Shripati",source:"Govinda Daivajna's own alternate interpretation, Piyushadhara on MC 5.38, Nirnaysagar 1945 p.198",
  evidenceStatus:"verified-scan-commentarial-reading",numbers:Object.freeze([1,5,6,7,8,9,11,13,14,15,19,20,22,25])
 }),
 maheshvara:Object.freeze({
  authority:"Maheshvara",source:"Piyushadhara on MC 5.38, Nirnaysagar 1945 pp.197–198; Samskararatnamala II p.905, PDF page 97",
  evidenceStatus:"verified-scan-quotation",numbers:Object.freeze([1,5,6,7,8,9,11,13,14,15,17,19,20,22,23,24,25,27])
 }),
 vishvaprakasha:Object.freeze({
  authority:"Vishvaprakasha",source:"Piyushadhara on MC 5.38, Nirnaysagar 1945 pp.197–198 (quotation from Vishvaprakasha-paddhati)",
  evidenceStatus:"verified-scan-quotation",numbers:Object.freeze([1,5,6,7,8,9,11,13,14,15,17,19,20,22,23,24,25,27])
 }),
 vasishtha:Object.freeze({
  authority:"Vasishtha",source:"Piyushadhara on MC 5.38, Nirnaysagar 1945 p.198 (support for Shravana-only interpretation)",
  evidenceStatus:"corroborated-commentarial-reading",numbers:Object.freeze([1,5,6,7,8,9,11,13,14,15,19,20,22,25])
 })
});
export const vidyarambhaNakshatraSourceIds=Object.freeze(Object.keys(vidyarambhaNakshatraProfiles));
export function vidyarambhaNakshatraWitnessScreen(id,{nakshatra}={}){
 if(typeof id!=="string"||!Object.hasOwn(vidyarambhaNakshatraProfiles,id))throw new RangeError("Unknown Vidyarambha nakshatra source");
 if(nakshatra!=null)valid(nakshatra,0,26,"nakshatra");
 const {authority,source,evidenceStatus,numbers}=vidyarambhaNakshatraProfiles[id];
 return {
  sourceProfile:id,authority,source,evidenceStatus,scope:"nakshatra-witness-only",status:"incomplete",
  nakshatra:nakshatra??null,nakshatraNumber:nakshatra==null?null:nakshatra+1,
  matches:nakshatra==null?null:numbers.includes(nakshatra+1),
  missing:nakshatra==null?["nakshatra"]:[],
  pending:["nakshatra-selection-policy","anadhyaya-date-calendar","planetary-house-computation-and-priority","other-vidyarambha-conditions"]
 };
}
// MC 5.54, Piyushadhara (1945), printed pp.216–217; Gautama and Garga
// quotations. A match concerns the supplied tithi, not a civil day, sunrise,
// pradosha, or a complete Vidyarambha prohibition. No default source.
// MC 5.54 root/commentary and the two Smriti readings are not interchangeable.
const sopapadaProfiles=Object.freeze({
 "mc554-listed-tithis":Object.freeze({
  source:"MC 5.54, Piyushadhara, fifth NSP edition, printed p.216 (n233)",
  events:rules.vidyarambha.anadhyayaDateEvidence.find(w=>w.kind==="sopapada").events,
  scopeNote:"Four dates in the root gloss; Pausha Shukla 11 is explicitly labelled Manvadi."
 }),
 "piyushadhara-smriti-sopapada":Object.freeze({
  source:"Smriti quoted in Piyushadhara on MC 5.54, fifth NSP edition, printed p.216 (n233)",
  events:[{month:"jyeshtha",tithi:2},{month:"ashadha",tithi:10},{month:"magha",tithi:4},{month:"magha",tithi:12}],
  scopeNote:"Smriti quotation; not the identical list to the root gloss."
 }),
 "nirnaya-sindhu-smrityarthasara-sopapada":Object.freeze({
  source:"Smrityarthasara quoted in Nirnaya Sindhu, Setu 1913, printed p.348 (n391)",
  events:[{month:"jyeshtha",tithi:2},{month:"ashvina",tithi:10},{month:"magha",tithi:4},{month:"magha",tithi:12}],
  scopeNote:"Upanayana context; Ashvina differs from the Piyushadhara quotation. No automatic Vidyarambha policy."
 })
});
const anadhyayaTithiIds=Object.freeze(["gautama-nitya","garga-chaturmasya-dvitiya","mc-manvadi","mc-yugadi",...Object.keys(sopapadaProfiles)]);
const lunarMonthKeys=Object.freeze(["chaitra","vaishakha","jyeshtha","ashadha","shravana","bhadrapada","ashvina","kartika","margashirsha","pausha","magha","phalguna"]);
const chaturmasyaPairs=Object.freeze(rules.vidyarambha.anadhyayaDateEvidence
 .find(w=>w.kind==="chaturmasya-dvitiya").events.map(w=>Object.freeze({amanta:w.amantaMonth,purnimanta:w.month})));
export const vidyarambhaAnadhyayaTithiSourceIds=anadhyayaTithiIds;
export function vidyarambhaAnadhyayaTithiWitnessScreen(id,{tithi,month,monthConvention,monthKind}={}){
 if(!anadhyayaTithiIds.includes(id))throw new RangeError("Unknown Vidyarambha anadhyaya tithi source");
 if(tithi!=null)valid(tithi,0,29,"tithi");
 if(month!=null&&!lunarMonthKeys.includes(month))throw new RangeError("lunar month");
 if(monthConvention!=null&&!["amanta","purnimanta"].includes(monthConvention))throw new RangeError("month convention");
 if(monthKind!=null&&!["ordinary","adhika","kshaya"].includes(monthKind))throw new RangeError("month kind");
 const nitya=id==="gautama-nitya",missing=[],pending=["civil-day-and-tithi-overlap","pradosha-and-scope-policy","other-anadhyaya-rules","other-vidyarambha-conditions"];
 if(tithi==null)missing.push("tithi");
 // Month-specific witnesses are deliberately limited to ordinary months.
 // Do not silently extrapolate the source to intercalary or missing months.
 if(!nitya){
  if(month==null)missing.push("month");
  if(monthConvention==null)missing.push("monthConvention");
  if(monthKind==null)missing.push("monthKind");
  if(monthKind==="adhika"||monthKind==="kshaya")pending.push("exceptional-lunar-month-policy");
 }
 const resolved=missing.length===0&&(nitya||monthKind==="ordinary");
 const garga=id==="garga-chaturmasya-dvitiya";
 const pair=resolved&&garga&&tithi===16?chaturmasyaPairs.find(p=>p[monthConvention]===month):null;
 // MC 1.57 Piyushadhara p.51 explicitly identifies the Krishna cases
 // by amanta month: Shravan Janmashtami and following Amavasya;
 // Bhadrapada ancestral fortnight Trayodashi and Magha Shivaratri's following Amavasya.
 // For Shukla the month labels agree; for Krishna move purnimanta back one.
 const amantaMonth=resolved&&!nitya?(monthConvention==="purnimanta"&&tithi>=15?
  lunarMonthKeys[mod(lunarMonthKeys.indexOf(month)-1,12)]:month):null;
 const sopapada=Object.hasOwn(sopapadaProfiles,id)?sopapadaProfiles[id]:null;
 const namedEvents=!nitya&&!garga&&!sopapada?rules.vidyarambha.anadhyayaDateEvidence.find(w=>w.kind===id.slice(3)).events:null;
 const namedMatch=resolved&&namedEvents?namedEvents.some(e=>e.month===amantaMonth&&e.tithi===tithi%15+1&&e.paksha===(tithi<15?"shukla":"krishna")):false;
 const sopapadaMatch=resolved&&sopapada?tithi<15&&sopapada.events.some(e=>e.month===amantaMonth&&e.tithi===tithi+1):false;
 if(sopapada)pending.push("sopapada-source-selection-and-ritual-scope");
 return {
  sourceProfile:id,source:sopapada?sopapada.source:nitya?"Gautama quoted in Piyushadhara on MC 5.54 (1945), printed p.216":garga?"Garga quoted in Piyushadhara on MC 5.54 (1945), printed pp.216–217":"MC 1.57, Piyushadhara (1945), printed pp.50–52",
  evidenceStatus:"verified-scan",scope:"tithi-witness-only",status:"incomplete",
  matches:resolved?(nitya?[0,7,13,14,15,22,28,29].includes(tithi):garga?Boolean(pair):sopapada?sopapadaMatch:namedMatch):null,
  amantaEventMonth:pair?.amanta??(namedMatch||sopapadaMatch?amantaMonth:null),missing,pending,
  ...(sopapada?{scopeNote:sopapada.scopeNote}:{})
 };
}
// MC 5.54 commentary p.217: these are the four literal month labels,
// with Saptami, Ashtami and Navami in the quoted three-day definition.
// The caller must already have a source-labelled month; no calendar
// normalization, Adhika/Kshaya policy or civil-day decision is inferred.
export function vidyarambhaAshtakaWitnessScreen({sourceMonth,tithi,monthKind}={}){
 const missing=[],pending=["ashtaka-month-convention","civil-day-and-tithi-overlap","other-vidyarambha-conditions"];
 if(sourceMonth!=null&&!lunarMonthKeys.includes(sourceMonth))throw new RangeError("source month");
 if(tithi!=null)valid(tithi,0,29,"tithi");
 if(monthKind!=null&&!["ordinary","adhika","kshaya"].includes(monthKind))throw new RangeError("month kind");
 for(const [k,v] of Object.entries({sourceMonth,tithi,monthKind}))if(v==null)missing.push(k);
 if(monthKind==="adhika"||monthKind==="kshaya")pending.push("exceptional-lunar-month-policy");
 const resolved=missing.length===0&&monthKind==="ordinary";
 return {source:"Smriti quoted in Piyushadhara on MC 5.54 (1945), printed p.217",scope:"source-month-label-witness-only",status:"incomplete",matches:resolved?["pausha","magha","phalguna","ashvina"].includes(sourceMonth)&&[21,22,23].includes(tithi):null,missing,pending};
}
// Two explicit arithmetic conventions for the MC 5.55 two-ghati window.
// Neither convention is a verified universal ritual default. Keep the actual
// Pradosha witness caller-supplied and preserve uncertainty at both edges.
export function vidyarambhaNishithaWindow({sunsetMs,nextSunriseMs,mode}={}){
 const modes=["fixed_2_ghati","ratrimana_15th"];
 if(mode!=null&&!modes.includes(mode))throw new RangeError("Nishitha mode");
 for(const t of [sunsetMs,nextSunriseMs])if(t!=null&&!Number.isSafeInteger(t))throw new RangeError("timestamp milliseconds");
 const missing=Object.entries({sunsetMs,nextSunriseMs,mode}).filter(([,v])=>v==null).map(([k])=>k);
 const result={status:"incomplete",scope:"nishitha-arithmetic-comparison-only",mode:mode??null,
  nishithaStartMs:null,nishithaEndMs:null,missing,pending:["ghati-convention-source-policy"]};
 if(sunsetMs==null||nextSunriseMs==null)return result;
 const night=nextSunriseMs-sunsetMs;
 if(night<=0||night>=86400000)throw new RangeError("night interval");
 if(missing.length)return result;
 const halfWidth=mode==="fixed_2_ghati"?24*60000:night/30;
// Round outwards at sub-millisecond boundaries, never narrowing uncertainty.
 const start=sunsetMs+Math.floor(night/2-halfWidth);
 const end=sunsetMs+Math.ceil(night/2+halfWidth);
 if(!(sunsetMs<start&&start<end&&end<nextSunriseMs))throw new RangeError("Nishitha interval");
 return {...result,nishithaStartMs:start,nishithaEndMs:end};
}
// MC 5.55, Piyushadhara pp.217–218: source-specific night-transition
// diagnostic only. The commentary defines Nishitha as two ghatis spanning
// the second/third prahara boundary, expressly not an equal half-night.
// Do not infer its edges from the midpoint or choose a ghati convention.
export function vidyarambhaPradoshaWitnessScreen({fromTithi,toTithi,sunsetMs,nextSunriseMs,transitionMs,nishithaStartMs,nishithaEndMs}={}){
 const source="MC 5.55, Piyushadhara (1945), printed pp.217–218";
 const pending=["civil-day-and-tithi-overlap","pradosha-and-scope-policy","other-vidyarambha-conditions"];
 const fields={fromTithi,toTithi,sunsetMs,nextSunriseMs,transitionMs};
 const missing=Object.keys(fields).filter(k=>fields[k]==null);
 for(const t of [fromTithi,toTithi])if(t!=null)valid(t,0,29,"tithi");
 for(const t of [sunsetMs,nextSunriseMs,transitionMs,nishithaStartMs,nishithaEndMs]){
  if(t!=null&&!Number.isSafeInteger(t))throw new RangeError("timestamp milliseconds");
 }
 const result={source,scope:"night-transition-witness-only",status:"incomplete",matches:null,missing,pending,thresholdMs:null};
 if(missing.length)return result;
 if(nextSunriseMs<=sunsetMs||nextSunriseMs-sunsetMs>=86400000)throw new RangeError("night interval");
 if(toTithi!==(fromTithi+1)%30)throw new RangeError("non-consecutive tithi transition");
 // Cannot classify a night from a transition outside it.
 if(transitionMs<=sunsetMs||transitionMs>=nextSunriseMs)return result;
 const phase=fromTithi%15+1,night=nextSunriseMs-sunsetMs;
 if(![3,6,12].includes(phase)){result.matches=false;return result}
 if(phase===12){
  for(const [k,v] of Object.entries({nishithaStartMs,nishithaEndMs}))if(v==null)missing.push(k);
  if(missing.length){pending.push("nishitha-two-ghati-boundaries");return result}
  const midpoint=sunsetMs+night/2;
  if(!(sunsetMs<nishithaStartMs&&nishithaStartMs<midpoint&&midpoint<nishithaEndMs&&nishithaEndMs<nextSunriseMs))throw new RangeError("Nishitha interval");
  result.thresholdMs=nishithaStartMs;
  if(transitionMs<nishithaStartMs)result.matches=true;
  else if(transitionMs>nishithaEndMs)result.matches=false;
  else pending.push("nishitha-boundary-policy");
  return result;
 }
 result.thresholdMs=sunsetMs+night*(phase===3?1/4:3/8);
 if(transitionMs===result.thresholdMs)pending.push("exact-prahara-boundary-policy");
 else result.matches=transitionMs<result.thresholdMs;
 return result;
}
// Dharmasindhu 1904, printed p.3: Vishuva/Ayana teaching/study witness.
// Rashi numbering is 0=Aries. Caller must supply consecutive local solar
// events for the ingress's sunrise-to-sunrise day. This is NOT a complete
// Vidyarambha prohibition or ordinary-Sankranti punya-kala calculation.
export function vidyarambhaPaksiniSankrantiWitnessScreen({
 sign,ingressMs,previousSunsetMs,sunriseMs,sunsetMs,nextSunriseMs,nextSunsetMs
}={}){
 const source="Dharmasindhu 1904, first pariccheda, printed p.3";
 const result={source,scope:"paksini-study-witness-only",status:"incomplete",
  matches:null,interval:null,missing:[],pending:["vidyarambha-application-policy","other-anadhyaya-rules"]};
 if(sign!=null)valid(sign,0,11,"sidereal ingress sign");
 const edges={previousSunsetMs,sunriseMs,sunsetMs,nextSunriseMs,nextSunsetMs};
 for(const [key,value] of Object.entries({sign,ingressMs,...edges})){
  if(value==null)result.missing.push(key);
  else if(!Number.isSafeInteger(value))throw new RangeError("integer timestamp or sign");
 }
 if(result.missing.length)return result;
 const times=Object.values(edges);
 if(times.some((t,i)=>i>0&&(t<=times[i-1]||t-times[i-1]>=86400000)))throw new RangeError("solar event order");
 if(ingressMs<sunriseMs||ingressMs>nextSunriseMs)throw new RangeError("ingress outside supplied day");
 if(![0,3,6,9].includes(sign)){
  result.pending.push("ordinary-sankranti-punya-day-policy");
  return result;
 }
 if([sunriseMs,sunsetMs,nextSunriseMs].includes(ingressMs)){
  result.pending.push("exact-day-night-boundary-policy");
  return result;
 }
 result.matches=true;
 result.interval=ingressMs<sunsetMs?
  {startMs:previousSunsetMs,endMs:nextSunriseMs,segments:["previous-night","day","following-night"]}:
  {startMs:sunriseMs,endMs:nextSunsetMs,segments:["day","night","following-day"]};
 return result;
}
// Ordinary nighttime Sankranti: p.2 assigns the punya day to the
// previous or following daytime according to the local night midpoint;
// p.151 links anadhyaya to the punya day. No fixed civil midnight.
export function vidyarambhaOrdinaryNightSankrantiWitnessScreen({sign,ingressMs,sunsetMs,nextSunriseMs}={}){
 const result={source:"Dharmasindhu 1904, printed pp.2,151",scope:"ordinary-night-punya-day-witness-only",
  status:"incomplete",days:null,missing:[],pending:["vidyarambha-application-policy","daylight-sankranti-policy","other-anadhyaya-rules"]};
 if(sign!=null)valid(sign,0,11,"sidereal ingress sign");
 for(const [key,value] of Object.entries({sign,ingressMs,sunsetMs,nextSunriseMs})){
  if(value==null)result.missing.push(key);
  else if(!Number.isSafeInteger(value))throw new RangeError("integer timestamp or sign");
 }
 if(result.missing.length)return result;
 if(nextSunriseMs<=sunsetMs||nextSunriseMs-sunsetMs>=86400000)throw new RangeError("night interval");
 // The four Vishuva/Ayana signs have a separate paksini witness.
 if([0,3,6,9].includes(sign)||ingressMs<=sunsetMs||ingressMs>=nextSunriseMs)return result;
 const before=ingressMs-sunsetMs,after=nextSunriseMs-ingressMs;
 result.days=before===after?["previous-day","following-day"]:before<after?["previous-day"]:["following-day"];
 return result;
}
// Dharmasindhu pp.151,165: two-day three-muhurta overlap witness.
// The supplied thresholds are explicitly source/policy-derived by caller;
// no default fixed 144-minute or daylight-scaled threshold is inferred.
// Match only the literal two-day case, not any single-day exclusion.
export function vidyarambhaTrimuhurtaWitnessScreen({
 tithiStartMs,tithiEndMs,firstSunsetMs,secondSunriseMs,firstTrimuhurtaStartMs,secondTrimuhurtaEndMs
}={}){
 const fields={tithiStartMs,tithiEndMs,firstSunsetMs,secondSunriseMs,firstTrimuhurtaStartMs,secondTrimuhurtaEndMs};
 const result={source:"Dharmasindhu 1904, third pariccheda, printed pp.151,165",scope:"two-day-tithi-overlap-witness-only",
  status:"incomplete",matches:null,missing:[],pending:["vidyarambha-application-policy","tithi-kind-and-exceptions","muhurta-duration-policy","single-day-and-kshaya-vriddhi-policy"]};
 for(const [key,value] of Object.entries(fields)){
  if(value==null)result.missing.push(key);
  else if(!Number.isSafeInteger(value))throw new RangeError("integer timestamp");
 }
 if(result.missing.length)return result;
 if(!(tithiStartMs<tithiEndMs&&firstTrimuhurtaStartMs<firstSunsetMs&&firstSunsetMs<secondSunriseMs&&secondSunriseMs<secondTrimuhurtaEndMs))throw new RangeError("tithi/solar threshold order");
 if(secondTrimuhurtaEndMs-firstTrimuhurtaStartMs>=86400000)throw new RangeError("two-day threshold span");
 result.matches=tithiStartMs<=firstTrimuhurtaStartMs&&tithiEndMs>=secondTrimuhurtaEndMs;
 return result;
}
// Nirnaya Sindhu, Setu 1913, pp.347–348: Vasishtha explicitly names
// Vidyarambha on either adjacent day. Inputs are independently adjudicated
// local calendar day labels, NOT tithi labels or recursively expanded bans.
// Only date-label arithmetic is performed; no day-boundary policy is invented.
export function vidyarambhaVasishthaAdjacentDayWitnessScreen({candidateDate,days}={}){
 const result={sourceProfile:"strict_vasishtha_prev_next_day",
  source:"Nirnaya Sindhu, Setu 1913, printed pp.347–348, Vasishtha",
  status:"incomplete",scope:"adjacent-day-prohibition-witness-only",
  prohibited:null,matchedDates:[],missing:[],
  pending:["base-anadhyaya-day-policy","source-selection","other-vidyarambha-conditions"]};
 const dateMs=value=>{
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith("0000-"))throw new RangeError("local calendar date");
  const ms=Date.parse(value+"T00:00:00Z");
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==value)throw new RangeError("local calendar date");
  return ms;
 };
 if(days!=null&&!Array.isArray(days))throw new RangeError("days");
 const evidence=new Map();
 for(const row of days??[]){
  if(row==null||typeof row!=="object"||Array.isArray(row))throw new RangeError("day evidence");
  dateMs(row.date);
  if(evidence.has(row.date))throw new RangeError("duplicate day evidence");
  if(row.anadhyaya!==null&&typeof row.anadhyaya!=="boolean")throw new RangeError("anadhyaya evidence");
  evidence.set(row.date,row.anadhyaya);
 }
 if(candidateDate==null){result.missing.push("candidateDate");return result;}
 const candidate=dateMs(candidateDate);
 const adjacent=[-1,1].map(offset=>{
  const date=new Date(candidate+offset*86400000).toISOString().slice(0,10);
  dateMs(date);
  return date;
 });
 for(const date of adjacent){
  if(evidence.get(date)===true)result.matchedDates.push(date);
  else if(evidence.get(date)!==false)result.missing.push(date);
 }
 // A known match suffices for this prohibition. A negative requires both
 // neighboring days to be independently known non-Anadhyaya.
 result.prohibited=result.matchedDates.length?true:result.missing.length?null:false;
 return result;
}
// Nrisimha as quoted in Piyushadhara on MC 5.38 (1945, printed p.198).
// A single caller-supplied house/nature, not a graha classifier or a full
// Vidyarambha decision. Unlisted combinations are not prohibitions.
export function vidyarambhaNrisimhaHouseScreen({house,nature}={}){
 if(house!=null)valid(house,1,12,"house");
 if(nature!=null&&!["benefic","malefic"].includes(nature))throw new RangeError("nature");
 const witnesses=rules.vidyarambha.planetaryHouseWitnesses;
 const witness=witnesses.find(w=>Array.isArray(w.houseRules));
 const silence=witnesses.find(w=>Array.isArray(w.notSpecified));
 const group=nature==null?null:nature+" planets";
 const match=house==null?null:witness.houseRules.find(r=>r.houses.includes(house)&&(r.group==="all planets"||r.group===group));
 const missing=[];
 if(house==null)missing.push("house");
 // Universal 8/11 clauses require no benefic/malefic classification.
 if(house!=null&&!match&&nature==null)missing.push("nature");
 return {
  source:witness.authority,
  scope:"individual-graha-house-only",
  status:"incomplete",
  house:house??null,nature:nature??null,
  indication:match?.result??(missing.length?null:"not-specified"),
  sourceTerm:match?.sourceTerm??null,
  missing,
  pending:["graha-selection","house-computation",...silence.notSpecified,"other-vidyarambha-conditions"]
 };
}
// MC Vastu 12.19: same solar-group/Rahu-face mapping, two distinct
// interpretations of the first excavation corner. Text witnesses:
// https://jainqq.org/pagetext/Muhurtraj/001933/264 (printed p.195, opposite)
// https://jainqq.org/pagetext/Muhurt_Chintamani/002342/447 (Piyushadhara p.431, fourth)
// https://jainqq.org/pagetext/Muhurtraj/001933/266 (p.197 distinguishes them).
// These are ritual direction-only profiles, not full timing rules or
// structural/safety advice. No scan-image verification is claimed.
const khataProfiles=Object.freeze({
 "muhurtraj-p195":Object.freeze({source:"Muhurtraj p.195 / Pitambara interpretation of MC 12.19",offset:2}),
 "piyushadhara-mc12-19":Object.freeze({source:"Muhurtachintamani 12.19, Piyushadhara p.431",offset:3})
});
export const khataCornerSourceIds=Object.freeze(Object.keys(khataProfiles));
export function khataCornerForSource(id,{activity,sunRashi}={}){
 if(typeof id!=="string"||!Object.hasOwn(khataProfiles,id))throw new RangeError("Unknown khata direction source");
 valid(sunRashi,1,12,"solar sign");
 const starts={house:5,temple:12,reservoir:10};
 if(typeof activity!=="string"||!Object.hasOwn(starts,activity))throw new RangeError("construction activity");
 const sector=Math.floor(mod(sunRashi-starts[activity],12)/3),corners=["NE","NW","SW","SE"];
 const profile=khataProfiles[id];
 return {activity,rahuMukha:corners[sector],khataCorner:corners[(sector+profile.offset)%4],source:profile.source,sourceProfile:id,scope:"ritual-first-excavation-corner-only",evidenceStatus:"corroborated-text"};
}
// Legacy API preserves its existing opposite-corner result; new callers
// must select a named source using khataCornerForSource.
export function khataCorner(input){
 const {activity,rahuMukha,khataCorner,source}=khataCornerForSource("muhurtraj-p195",input);
 return {activity,rahuMukha,khataCorner,source};
}

// First foundation-stone only. These source screens intentionally stay
 // outside ceremonyScreenIds: the generic muhurta engine applies additional
 // MC rules that must not silently be attributed to these distinct sources.
 // https://sa.wikisource.org/wiki/समराङ्गणसूत्रधार_अध्याय_३५
// https://jainqq.org/explore/034200/201 (Jyotirnibandha p.175 v.17)
// https://whm.cdsharma.in/dharma-nirnay?g=ns&p=51&t=path (Nirnayasindhu, Griharambha)
// Mandavya as quoted in Piyushadhara (1945 p.431, leaf 447), with
// face classes defined in MC 2.9 and its commentary (pp.56–57, leaves 72–73).
// This is only a nakshatra indication, not a complete timing rule or
// a universal prohibition. Never combine it with the first-stone profiles
// below or with solar-sign corner selection by default.
const mandavyaFaceGroups=Object.freeze({
 down:Object.freeze([18,8,2,15,1,9,10,19,24]),
 up:Object.freeze([5,7,21,22,23,...dhruva]),
 lateral:Object.freeze([...mridu,12,14,6,17,0])
});
const mandavyaActivities=Object.freeze({khata:"down",shilanyasa:"up",patta:"up"});
export const mandavyaNakshatraActivityIds=Object.freeze(Object.keys(mandavyaActivities));
export function mandavyaNakshatraScreen(activity,{nakshatra}={}){
 if(typeof activity!=="string"||!Object.hasOwn(mandavyaActivities,activity))throw new RangeError("Unknown Mandavya activity");
 const requiredFace=mandavyaActivities[activity];
 if(nakshatra!=null)valid(nakshatra,0,26,"nakshatra");
 const face=nakshatra==null?null:Object.keys(mandavyaFaceGroups).find(key=>mandavyaFaceGroups[key].includes(nakshatra));
 return {
  activity,face,requiredFace,
  matches:face==null?null:face===requiredFace,
  status:face==null||face===requiredFace?"incomplete":"not-indicated-by-source",
  source:"Piyushadhara 1945 p.431 (Mandavya), MC 2.9 pp.56–57",
  evidenceStatus:"verified-scan",
  scope:"nakshatra-face-only",
  missing:nakshatra==null?["nakshatra"]:[],
  pending:["other-muhurta-conditions-not-established"]
 };
}

const shilanyasaNine=Object.freeze([0,3,7,11,12,20,21,25,26]);
 const shilanyasaProfiles=Object.freeze({
  samarangana:{source:"Samarangana Sutradhara 35.1–4",pending:["uttarayana-reading-and-definition","sthira-graha-weekday","auspicious-day-and-karana","benefic-friend-aspects","ritual-and-other-conditions"]},
  "vyavaharasara-nirnayasindhu":{source:"Nirnayasindhu, Vyavaharasara quotation (common corroborated text)",pending:["other-muhurta-conditions-not-stated"]},
  "vyavaharasara-jyotirnibandha":{source:"Jyotirnibandha p.175 v.17, Vyavaharasara quotation",pending:["other-muhurta-conditions-not-stated"]}
 });
 export const shilanyasaScreenIds=Object.freeze(Object.keys(shilanyasaProfiles));
 export function shilanyasaScreen(id,{nakshatra,tithi,lagna}={}){
  if(!Object.hasOwn(shilanyasaProfiles,id))throw new RangeError("Unknown shilanyasa source");
  const r=shilanyasaProfiles[id],failed=[],missing=[];
  for(const [value,min,max,name] of [[tithi,0,29,"tithi"],[nakshatra,0,26,"nakshatra"],[lagna,1,12,"lagna"]])if(value!=null)valid(value,min,max,name);
  const check=(name,value,predicate)=>{if(value==null)missing.push(name);else if(!predicate(value))failed.push(name)};
  // Both quoted common texts support mrge (Mrigashira, index 4).
  // This is textual corroboration, not a claim of an inspected 1940 scan.
  check("nakshatra",nakshatra,v=>shilanyasaNine.includes(v)||(id!=="samarangana"&&v===4));
  if(id==="samarangana"){
   check("paksha",tithi,v=>v<15);
   check("lagna",lagna,v=>[2,5,8,11].includes(v));
  }
  return {source:r.source,status:failed.length?"base-conditions-not-met":"incomplete",failed,missing,pending:[...r.pending]};
 }
