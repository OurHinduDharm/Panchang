// Public catalogue scope applies equally to static cards and engine output.
const excludedTradition = /iskcon|इ[सष]्?क[ॉोा]न/i;
// Panchang name only; no independently established Kartika Krishna vrata.
function isKrishnaPadmanabha(value) {
  if (typeof value !== "string") return false;
  const key = value.normalize("NFC").replace(/[\s\-–—_]+/g, "").toLowerCase();
  return /^(?:कृष्णपद्मनाभ(?:द्वादशी)?(?:व्रत)?|krishnapadmanabha(?:dwadashi)?(?:vrata)?)$/.test(key);
}
// A deity's existence does not establish a particular annual Jayanti.
// Retain source/research records; this policy applies to every public reader.
const heldDeviJayanti = /^(?:श्री\s+)?(?:[बव]टुक\s+भैरवी)(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/;
const deviGroupLabel=/सिद्धि?विद्या/;
const normalizedTitle=value=>String(value??"").normalize("NFC").trim().replace(/\s+/g," ");
export function publicDeviJayantiCard(event){
  if(!event||typeof event!=="object"||typeof event.title!=="string")return event;
  const title=normalizedTitle(event.title);
  const parts=title.split(/\s*\/\s*/);
  const kept=parts.filter(part=>!heldDeviJayanti.test(part)&&!( /^(?:श्री\s+)?बटुक भैरव\s+जय(?:ं|न्)ती$/.test(part)&&!/ज्येष्ठ शुक्ल दशमी/.test(String(event.hinduTithi??"")) ));
  if(!kept.length)return null;
  let copy=event;
  if(kept.length!==parts.length){
    // Only known mixed cards: keep their independent observances and links,
    // never the disputed ritual or date claim in the old description.
    const safeDescriptions=new Map([
      ["वैशाख पूर्णिमा / बुद्ध पूर्णिमा / कूर्म अवतार जयंती","वैशाख पूर्णिमा पर स्नान, दान, ध्यान और जप करें। भगवान बुद्ध एवं कूर्म अवतार का स्मरण करें।"],
      ["गुरु पूर्णिमा / आषाढ़ पूर्णिमा / गौरी व्रत समापन","आषाढ़ पूर्णिमा पर गुरुजनों और आचार्यों का पूजन, व्यास-पूजा तथा गौरी व्रत का समापन करें।"],
      ["मासिक दुर्गाष्टमी","माँ दुर्गा की पूजा, दुर्गा-सप्तशती पाठ और जप करें।"],
      ["मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी — माँ महागौरी","माँ दुर्गा की पूजा और गुप्त नवरात्र में माँ महागौरी की आराधना करें।"],
      ["मोहिनी एकादशी","एकादशी पर भगवान विष्णु की उपासना, व्रत, जप और दान करें।"],
      ["ज्येष्ठ पूर्णिमा / वट पूर्णिमा व्रत / मिथुन संक्रांति","ज्येष्ठ पूर्णिमा पर वटवृक्ष का पूजन करें। मिथुन संक्रांति पर स्नान, दान और सूर्योपासना करें।"]
    ]);
    const remaining=kept.join(" / ");
    // Unknown mixed title: preserve the other identities, not the combined
    // religious instructions. Existing linked articles on known cards remain.
    copy={...event,title:remaining,description:safeDescriptions.get(remaining)??""};
    if(!safeDescriptions.has(remaining)){
      for(const key of ["articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","muhurtaRule","muhurtaRules","muhurtaStart","muhurtaEnd","muhurtaDate"])delete copy[key];
    }
  }
  const current=normalizedTitle(copy.title);
  const independent=[
    [/^(?:श्री\s+)?कुब्जिका(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/,"श्री कुब्जिका जयंती","भगवती कुब्जिका पश्चिमाम्नाय की कौल-शाक्त उपासना-परंपरा की अधिष्ठात्री देवी हैं। कुब्जिकामत तंत्र और मन्थानभैरव तंत्र में उनकी उपासना का विस्तृत निरूपण है। इस अवसर पर अपने सम्प्रदाय की मर्यादा के अनुसार देवी का पूजन और स्तोत्र-पाठ करें।","देवी जयंती"],
    [/^(?:श्री\s+)?(?:चण्डिका|चंडिका)(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/,"श्री चण्डिका जयंती","मार्कण्डेय पुराण के देवीमाहात्म्य (दुर्गासप्तशती) में भगवती चण्डिका की महिमा और असुरों पर उनकी विजय का वर्णन है। इस अवसर पर माँ चण्डिका का पूजन, दुर्गासप्तशती पाठ तथा देवी-स्तुति करें।","देवी जयंती"],
    [/^(?:श्री\s+)?पार्वती(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/,"श्री पार्वती जयंती","भगवती पार्वती हिमालय की पुत्री तथा भगवान शिव की अर्धांगिनी हैं। शिव-शक्ति की अभिन्नता का स्मरण करते हुए शिव-पार्वती का पूजन और देवी-स्तुति करें।","देवी जयंती"],
    [/^(?:श्री\s+)?दक्षिणामूर्ति(?:\s+शिव|\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/,"श्री दक्षिणामूर्ति शिव जयंती","भगवान दक्षिणामूर्ति शिव के ज्ञानमय गुरु-स्वरूप हैं। दक्षिणामूर्तिस्तोत्र में उनका वर्णन मौन-उपदेश से परब्रह्मतत्त्व प्रकट करने वाले गुरु के रूप में है। इस अवसर पर दक्षिणामूर्ति स्तोत्र का पाठ और गुरु-स्मरण करें।","देव जयंती"]
  ];
  for(const [pattern,title,description,category] of independent)if(pattern.test(current))return {...copy,title,description,category};
  if(/^(?:श्री\s+)?बटुक भैरव\s+जय(?:ं|न्)ती$/.test(current)){
    if(!/ज्येष्ठ शुक्ल दशमी/.test(String(copy.hinduTithi??"")))return null;
    return {...copy,title:"श्री बटुक भैरव जयंती",category:"देव जयंती",description:"श्री बटुक भैरव भगवान शिव के भैरव स्वरूप का बालरूप हैं। काशी में उनका प्रसिद्ध मंदिर है। इस अवसर पर बटुक भैरव का पूजन, स्तोत्र-पाठ और अपनी उपासना-परंपरा के अनुसार नैवेद्य अर्पण करें।"};
  }
  // Keep these two independently named observances, including stale cached titles.
  if(/^(?:श्री\s+)?बाला(?:\s+त्रिपुरसुंदरी)?(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/.test(current))
    return {...copy,title:"श्री बाला त्रिपुरसुंदरी जयंती",category:"देवी जयंती",description:"श्रीविद्या की उपासना-परंपरा में भगवती त्रिपुरसुंदरी की बालारूप में आराधना की जाती है। इस अवसर पर श्री बाला त्रिपुरसुंदरी का पूजन और स्तोत्रात्मक उपासना करें। मंत्र-साधना अपने गुरु के उपदेश के अनुसार करें।"};
  if(/^(?:श्री\s+)?सिद्धि?लक्ष्मी(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/.test(current))
    return {...copy,title:"श्री सिद्धिलक्ष्मी जयंती",category:"देवी जयंती",description:"भगवती सिद्धिलक्ष्मी शाक्त तांत्रिक परंपराओं की पूजित देवी हैं। नेपाल की ऐतिहासिक शाक्त उपासना-परंपरा में भी उनका विशिष्ट स्थान रहा है। इस अवसर पर देवी का स्मरण, पूजन तथा सम्प्रदायानुसार स्तोत्रात्मक उपासना करें।"};
  if(/(?:वसंत|वसन्त) पंचमी/.test(current)&&/सरस्वती\s+सिद्धि?विद्या/.test(current)){
    return {...copy,title:"वसंत पंचमी / श्री पंचमी / सरस्वती पूजन",
      description:"वसंत पंचमी पर माँ सरस्वती की पूजा, विद्यारम्भ, पुस्तक-पूजन और पीले वस्त्र एवं भोग की परंपरा है। इसे श्री पंचमी भी कहते हैं।"};
  }
  if(/^(?:श्री\s+)?अपराजिता(?:\s+सिद्धि?विद्या)?\s+(?:जय(?:ं|न्)ती|पूजन)$/.test(current))
    return {...copy,title:"श्री अपराजिता पूजन",category:"पर्व",description:"विजयादशमी के अवसर पर देवी अपराजिता का पूजन विजय की मंगलकामना से किया जाता है। कुछ परंपराओं में शमी-पूजन और सीमोल्लंघन के साथ अपराजिता पूजन का विधान है।"};
  if(/^(?:श्री\s+)?अन्नपूर्णा(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/.test(current))
    return {...copy,title:"श्री अन्नपूर्णा जयंती",category:"देवी जयंती",description:"माँ अन्नपूर्णा अन्न और पोषण की अधिष्ठात्री देवी हैं। अन्नपूर्णा स्तोत्र में उनसे ज्ञान और वैराग्य की सिद्धि के लिए भिक्षा की प्रार्थना की गई है। इस अवसर पर देवी का पूजन, अन्नपूर्णा स्तोत्र का पाठ और अन्नदान करें।"};
  if(/^(?:श्री\s+)?(?:विन्ध्यवासिनी|विंध्यवासिनी)(?:\s+सिद्धि?विद्या)?\s+जय(?:ं|न्)ती$/.test(current))
    return {...copy,title:"श्री विन्ध्यवासिनी जयंती",category:"देवी जयंती",description:"देवीमाहात्म्य के नारायणी-स्तुति अध्याय में भगवती के नन्दगोप के घर यशोदा से जन्म लेने और विन्ध्याचल में निवास करने का वर्णन है। इस अवसर पर माँ विन्ध्यवासिनी का पूजन और देवी-स्तुति करें।"};
  if(/^(?:श्री\s+)?गायत्री\s+जय(?:ं|न्)ती$/.test(current)&&/श्रावण शुक्ल पूर्णिमा/.test(String(copy.hinduTithi??"")))
    return {...copy,title:"श्री गायत्री जयन्ती",description:"वेदमाता गायत्री की उपासना में ऋग्वेद के सावित्री मंत्र (३.६२.१०) द्वारा बुद्धि की सद्प्रेरणा के लिए प्रार्थना की जाती है। श्रावण पूर्णिमा की इस परंपरा में गायत्री का पूजन, संध्या-वंदन और अधिकारानुसार मंत्र-जप करें।"};
  // Other independently supported traditions are unaffected. Unknown
  // Siddhavidya classifications are held rather than generically relabelled.
  if(deviGroupLabel.test(current)||deviGroupLabel.test(String(copy.category??""))||
     deviGroupLabel.test(String(copy.description??"")))return null;
  return copy;
}
export function publicDeviJayantiCards(events){
  return (Array.isArray(events)?events:[]).map(publicDeviJayantiCard).filter(Boolean);
}

export function inPublicFestivalScope(event) {
  if (typeof event === "string") return !excludedTradition.test(event) && !isKrishnaPadmanabha(event);
  if (!event || typeof event !== "object") return false;
  if ([event.observanceId, event.ruleId, event.name, event.title, event.festival, event.label].some(isKrishnaPadmanabha)) return false;
  return ![event.tradition, event.calendarVariant, event.observanceId, event.ruleId,
    event.name, event.title, event.festival, event.label, event.description,
    event.articleLabel, event.secondaryArticleLabel].some(value =>
      typeof value === "string" && excludedTradition.test(value));
}


// Display identity only: never select a new festival date here. Older
// approved catalogues sometimes put two independent Krishna-Ashtami
// observances on one card. Split the exact legacy composite, assigning
// only its own ritual and article to each resulting card.
const kalaTitle="मासिक कालाष्टमी";
const krishnaTitle="मासिक कृष्ण जन्माष्टमी";
const kalaRule="kalashtami-pradosh";
const krishnaRule="janmashtami-nishita";
const titleOf=e=>String(e?.title??"").normalize("NFC").trim();
const isMonthlyPair=t=>/^(?:मासिक कालाष्टमी\s*\/\s*मासिक कृष्ण जन्माष्टमी|मासिक कृष्ण जन्माष्टमी\s*\/\s*मासिक कालाष्टमी)$/.test(t);
const isBhairava=t=>/^(?:कालभैरव जयंती|कालभैरवाष्टमी)(?:\s*\(कालभैरव जयंती\)|\s*\/\s*मासिक कालाष्टमी)?$/.test(t);
const isAnnualKrishna=t=>/^श्री\s*कृष्ण जन्माष्टमी(?:$|[\s,(/—-])/.test(t)&&!/वैष्णव|गौण|इस्कॉन/i.test(t);
function ownAshtamiRule(event,rule){
  if(rule===kalaRule&&event.muhurtaRule==="kalashtami-calendar-only")return event;
  if(rule===krishnaRule&&event.muhurtaRule==="monthly-krishna-calendar-only")return event;
  const other=rule===kalaRule?krishnaRule:kalaRule;
  const ids=Array.isArray(event.muhurtaRules)?event.muhurtaRules:[event.muhurtaRule];
  const cleaned=[...new Set([rule,...ids.filter(id=>id&&id!==other)])];
  const {muhurtaRules:ignored,...copy}=event;
  return cleaned.length===1?{...copy,muhurtaRule:rule}:{...copy,muhurtaRule:rule,muhurtaRules:cleaned};
}
function splitAshtamiEvent(event,title,rule){
  const {description,articleUrl,articleLabel,secondaryArticleUrl,secondaryArticleLabel,
    muhurtaRules,muhurtaRule,muhurtaStart,muhurtaEnd,muhurtaTime,muhurtaDate,
    ...copy}=event;
  const kala=rule===kalaRule;
  const result={...copy,title,category:"व्रत",muhurtaRule:rule,description:kala?
    "कृष्ण पक्ष की अष्टमी पर भगवान भैरव की पूजा, मंत्र-जप, शिवपूजन और रात्रि-उपासना करें।":
    "मासिक कृष्ण जन्माष्टमी पर कृष्ण पक्ष की अष्टमी को भगवान श्रीकृष्ण का स्मरण, पूजन और व्रत किया जाता है। रात्रिव्यापिनी अष्टमी में निशीथकालीन पूजा का विशेष महत्व है।"};
  const pattern=kala?/AboutBhairavashtamiOn-BhairavaJayanti/i:/About-Shree-Krishna-Janmaashtami-On-Lord-Krishna-Jayanti/i;
  const links=[[articleUrl,articleLabel],[secondaryArticleUrl,secondaryArticleLabel],
    ...[...String(description??"").matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([^<]*)<\/a>/gi)].map(m=>[m[1],m[2]])];
  const link=links.find(([url,label])=>typeof url==="string"&&/^https?:\/\/ourhindudharm\.blogspot\.com\//i.test(url)&&pattern.test(url)&&label);
  if(link){result.articleUrl=link[0];result.articleLabel=link[1];}
  return result;
}
export function separateAshtamiCards(events){
  if(!Array.isArray(events))return [];
  const out=[];
  const key=(event,title)=>[event.date,event.reviewStatus??"",title].join("|");
  const existing=new Set(), annual=new Set();
  for(const e of events){
    const t=titleOf(e);
    if(!isMonthlyPair(t)){
      existing.add(key(e,t));
      // Do not manufacture a second monthly card when an existing annual
      // card already represents the same deity's rite on that day.
      if(isBhairava(t)){existing.add(key(e,kalaTitle));annual.add(key(e,kalaTitle));}
      if(isAnnualKrishna(t)){existing.add(key(e,krishnaTitle));annual.add(key(e,krishnaTitle));}
    }
  }
  for(const e of events){
    const t=titleOf(e);
    if(isMonthlyPair(t)){
      for(const [title,rule] of [[kalaTitle,kalaRule],[krishnaTitle,krishnaRule]]){
        const id=key(e,title);
        if(existing.has(id))continue;
        out.push(splitAshtamiEvent(e,title,rule));existing.add(id);
      }
    }else if(t===kalaTitle||isBhairava(t)){
      if(t===kalaTitle&&annual.has(key(e,kalaTitle)))continue;
      const row=ownAshtamiRule(e,kalaRule);
      if(t==="कालभैरव जयंती / मासिक कालाष्टमी")row.title="कालभैरव जयंती";
      out.push(row);
    }else if(t===krishnaTitle||isAnnualKrishna(t)){
      if(t===krishnaTitle&&annual.has(key(e,krishnaTitle)))continue;
      out.push(ownAshtamiRule(e,krishnaRule));
    }else out.push(e);
  }
  return out;
}


// Presentation-only decomposition of reviewed legacy compound cards.
// Exact source titles, not a general slash split: aliases such as
// "शीतला अष्टमी / बसोड़ा" remain one observance. Never change a date.
// Each component has its own copy and only its own article links.
const crescent=["चन्द्र दर्शन","अमावस्या के बाद नवचन्द्र के प्रथम दर्शन का पर्व।","पर्व"];
const skanda=["मासिक स्कन्द षष्ठी","भगवान स्कन्द (कार्तिकेय) की पूजा और व्रत करें।","व्रत","षष्ठी"];
const durga=["मासिक दुर्गाष्टमी","माँ दुर्गा की पूजा, दुर्गा-सप्तशती पाठ और जप करें।","व्रत","अष्टमी"];
const nav=(title,description)=>[title,description,"नवरात्रि",null,true];
const rath=["जगन्नाथ रथयात्रा","भगवान जगन्नाथ, बलभद्र और सुभद्रा की रथयात्रा का पर्व। प्रमुख उत्सव पुरी में होता है।","पर्व","द्वितीया"];
const aniruddha=["अनिरुद्ध चतुर्थी / विनायक चतुर्थी","मध्याह्न में भगवान गणेश की पूजा, दूर्वा और मोदक अर्पण करें।","व्रत","चतुर्थी"];
const bhanu=["भानु सप्तमी","सूर्यदेव को अर्घ्य देकर आदित्य-पूजन और सूर्य-मंत्र जप करें।","पर्व","सप्तमी"];
const mahagauri="माँ महागौरी की पूजा, दुर्गा-सप्तशती पाठ और कन्या-पूजन करें। संधि-पूजा वास्तविक अष्टमी-नवमी संधि में करें।";
const brahmacharini="माँ ब्रह्मचारिणी की पूजा, जप और साधना करें।";
const skandamata="माँ स्कन्दमाता की आराधना और पूजन करें।";
const katyayani="माँ कात्यायनी की पूजा, ध्यान और जप करें।";
const splitNavratriTitles=new Map([
 ["चन्द्र दर्शन / माघ गुप्त नवरात्र प्रारंभ — माँ शैलपुत्री",[crescent,nav("माघ गुप्त नवरात्र प्रारम्भ — माँ शैलपुत्री","माघ गुप्त नवरात्र में माँ दुर्गा के नौ स्वरूपों की उपासना, जप और साधना करें। प्रथम दिन माँ शैलपुत्री की पूजा और घटस्थापना करें।")]],
 ["मासिक स्कन्द षष्ठी / माघ गुप्त नवरात्र षष्ठी — माँ कात्यायनी",[skanda,nav("माघ गुप्त नवरात्र षष्ठी — माँ कात्यायनी",katyayani)]],
 ["मासिक दुर्गाष्टमी / माघ गुप्त नवरात्र अष्टमी — माँ महागौरी",[durga,nav("माघ गुप्त नवरात्र अष्टमी — माँ महागौरी",mahagauri)]],
 ["हिंदू नववर्ष / युगादि / गुड़ी पड़वा / चैत्र नवरात्रि प्रारम्भ",[["हिंदू नववर्ष / युगादि / गुड़ी पड़वा","चैत्र शुक्ल प्रतिपदा से नववर्ष आरम्भ होता है। विभिन्न क्षेत्रों में युगादि और गुड़ी पड़वा के रूप में मनाया जाता है।","पर्व"],nav("चैत्र नवरात्रि प्रारम्भ","वासन्तिक नवरात्र में घटस्थापना और माँ दुर्गा की उपासना करें।")]],
 ["चैत्र नवरात्र पंचमी — माँ स्कन्दमाता / मासिक स्कन्द षष्ठी",[nav("चैत्र नवरात्र पंचमी — माँ स्कन्दमाता",skandamata),skanda,["लक्ष्मी पंचमी","देवी लक्ष्मी का पूजन और स्तोत्र-पाठ करें।","पर्व","पंचमी",false,"About-Mahalakshmi-Kamla"]]],
 ["मासिक दुर्गाष्टमी / चैत्र नवरात्र महाष्टमी — माँ महागौरी",[durga,nav("चैत्र नवरात्र अष्टमी — माँ महागौरी",mahagauri)]],
 ["जगन्नाथ रथयात्रा / चन्द्र दर्शन / गुप्त नवरात्र द्वितीया — माँ ब्रह्मचारिणी",[rath,crescent,nav("आषाढ़ गुप्त नवरात्र द्वितीया — माँ ब्रह्मचारिणी",brahmacharini)]],
 ["अनिरुद्ध चतुर्थी / विनायक चतुर्थी / गुप्त नवरात्र तृतीया — माँ चन्द्रघंटा",[aniruddha,nav("आषाढ़ गुप्त नवरात्र तृतीया — माँ चन्द्रघंटा","माँ चन्द्रघंटा की आराधना करें।")]],
 ["मासिक स्कन्द षष्ठी / गुप्त नवरात्र पंचमी — माँ स्कन्दमाता",[skanda,nav("आषाढ़ गुप्त नवरात्र पंचमी — माँ स्कन्दमाता",skandamata)]],
 ["भानु सप्तमी / गुप्त नवरात्र षष्ठी-सप्तमी — माँ कात्यायनी एवं कालरात्रि",[bhanu,nav("आषाढ़ गुप्त नवरात्र षष्ठी-सप्तमी — माँ कात्यायनी एवं कालरात्रि","षष्ठी पर माँ कात्यायनी और सप्तमी पर माँ कालरात्रि की आराधना करें।")]],
 ["मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी — माँ महागौरी",[durga,nav("आषाढ़ गुप्त नवरात्र अष्टमी — माँ महागौरी",mahagauri)]],
 ["मासिक दुर्गाष्टमी / गुप्त नवरात्र अष्टमी — माँ महागौरी / पार्वती जयंती",[durga,nav("आषाढ़ गुप्त नवरात्र अष्टमी — माँ महागौरी",mahagauri),["पार्वती जयंती","भगवती पार्वती का पूजन करें।","देवी जयंती","अष्टमी"]]],
 ["गुप्त नवरात्र नवमी — माँ सिद्धिदात्री / भड़ली नवमी",[nav("आषाढ़ गुप्त नवरात्र नवमी — माँ सिद्धिदात्री","माँ सिद्धिदात्री का पूजन, जप और हवन करें।"),["भड़ली नवमी","इस तिथि का विवाह आदि मांगलिक कार्यों के लिए पारंपरिक महत्व माना जाता है।","पर्व","नवमी"]]],
 ["आषाढ़ गुप्त नवरात्र पारण एवं कलश विसर्जन / आशा दशमी व्रत",[nav("आषाढ़ गुप्त नवरात्र पारण एवं कलश विसर्जन","साधना पूर्ण होने पर हवन, कन्या-पूजन, व्रत-पारण और कलश-विसर्जन करें।"),["आशा दशमी व्रत","आशा दशमी पर देवी की आराधना करें।","व्रत","दशमी"]]],
 ["महाराजा अग्रसेन जयंती / शारदीय नवरात्रि प्रारम्भ — माँ शैलपुत्री",[["महाराजा अग्रसेन जयंती","महाराजा अग्रसेन की जयंती।","जयंती"],nav("शारदीय नवरात्र प्रारम्भ — माँ शैलपुत्री","घटस्थापना के साथ नवरात्र आरम्भ होते हैं। माँ शैलपुत्री की पूजा करें।")]],
 ["चन्द्र दर्शन / शारदीय नवरात्र द्वितीया — माँ ब्रह्मचारिणी",[crescent,nav("शारदीय नवरात्र द्वितीया — माँ ब्रह्मचारिणी",brahmacharini)]],
 ["कपर्दीश चतुर्थी / शारदीय नवरात्र तृतीया-चतुर्थी — माँ चन्द्रघंटा एवं कूष्माण्डा",[["कपर्दीश चतुर्थी","भगवान गणेश की पूजा और व्रत करें।","व्रत","चतुर्थी"],nav("शारदीय नवरात्र तृतीया-चतुर्थी — माँ चन्द्रघंटा एवं कूष्माण्डा","तृतीया पर माँ चन्द्रघंटा और चतुर्थी-व्याप्ति में माँ कूष्माण्डा की पूजा करें।")]],
 ["शारदीय नवरात्र पंचमी पूजा — माँ स्कन्दमाता / उपांग ललिता व्रत",[nav("शारदीय नवरात्र पंचमी — माँ स्कन्दमाता",skandamata),["उपांग ललिता व्रत","माँ ललिता की उपासना करें।","व्रत","पंचमी"]]],
 ["मासिक स्कन्द षष्ठी / शारदीय नवरात्र षष्ठी — माँ कात्यायनी",[skanda,nav("शारदीय नवरात्र षष्ठी — माँ कात्यायनी",katyayani)]],
 ["मासिक दुर्गाष्टमी / शाकंभरी नवरात्रि प्रारंभ",[durga,nav("शाकंभरी नवरात्रि प्रारम्भ","पौष शुक्ल अष्टमी से माँ शाकंभरी की स्तोत्रात्मक उपासना, जप और साधना करें।")]],
 ["विजयादशमी / नवरात्रि पारण",[["विजयादशमी","अधर्म पर धर्म की विजय का पर्व। शस्त्र-पूजन और रामलीला की परंपराएँ क्षेत्रानुसार प्रचलित हैं।","पर्व","दशमी"],nav("शारदीय नवरात्र पारण","नवरात्र-साधना का समापन और विधिपूर्वक कलश-विसर्जन करें।")]]
]);
function componentCard(event,definition){
  const [title,description,category,tithi,ownNavratri,linkPattern]=definition;
  const {articleUrl,articleLabel,secondaryArticleUrl,secondaryArticleLabel,description:old,
    muhurtaRule,muhurtaRules,muhurtaDate,muhurtaStart,muhurtaEnd,muhurtaTime,muhurtaInstant,muhurtaLabel,...rest}=event;
  const result={...rest,title,description,category};
  if(tithi){
    const prefix=/^((?:अधिक )?\S+ शुक्ल )/.exec(String(event.hinduTithi||""))?.[1];
    if(prefix)result.hinduTithi=prefix+tithi;
  }
  const links=[[articleUrl,articleLabel],[secondaryArticleUrl,secondaryArticleLabel],
    ...[...String(old??"").matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([^<]*)<\/a>/gi)].map(m=>[m[1],m[2]])];
  const seen=new Set();
  const ownLinks=links.filter(([url,label])=>{
    if(typeof url!=="string"||!label||!/^https?:\/\/ourhindudharm\.blogspot\.com\//i.test(url)||seen.has(url))return false;
    if(linkPattern?!url.includes(linkPattern):!ownNavratri||/About-Mahalakshmi-Kamla/i.test(url))return false;
    seen.add(url);return true;
  });
  if(ownLinks[0])[result.articleUrl,result.articleLabel]=ownLinks[0];
  if(ownLinks[1])[result.secondaryArticleUrl,result.secondaryArticleLabel]=ownLinks[1];
  // Preserve additional relevant links through the renderer's safe anchor path.
  for(const [url,label] of ownLinks.slice(2)){
    if(!/["<>]/.test(url)&&!/["<>]/.test(label))result.description+=' <a href="'+url+'">'+label+'</a>';
  }
  if(ownNavratri&&/प्रारम्भ|प्रारंभ/.test(title)&&!/शाकंभरी/.test(title))result.muhurtaRule="ghata-sthapana";
  if(ownNavratri&&/प्रारम्भ|प्रारंभ/.test(title)&&!/शाकंभरी/.test(title)&&!ownLinks.some(([u])=>u.includes("kalash-sthapan"))){
    result.description+=' <a href="https://ourhindudharm.blogspot.com/p/kalash-sthapan.html">घटस्थापना की संपूर्ण विधि</a>';
  }
  return result;
}
const approvedCard=e=>["approved","user-confirmed-hard-copy"].includes(e?.reviewStatus);
export function uniqueMonthlyFestivalCards(events){
  const out=[],positions=new Map();
  for(const e of events??[]){
    if(!e||!e.title){out.push(e);continue;}
    const title=titleOf(e).replace(/\s+/g," ");
    const alias=/^शारदीय नवरात्र तृतीया — माँ चन्द्रघंटा$/.test(title);
    const canonicalTitle=alias?title.replace("चन्द्रघंटा","चन्द्रघण्टा"):title;
    const key=String(e.date)+"|"+canonicalTitle;
    if(!positions.has(key)){positions.set(key,out.length);out.push(e);continue;}
    const i=positions.get(key),old=out[i];
    if((approvedCard(e)&&!approvedCard(old))||
      (approvedCard(e)===approvedCard(old)&&title===canonicalTitle&&titleOf(old)!==canonicalTitle))out[i]=e;
    // Preserve the reviewed source, then the canonical spelling for exact aliases.
  }
  return out;
}
export function separateMonthlyNavratriCards(events){
  const originals=events??[];
  const standalone=new Set(originals.filter(e=>!splitNavratriTitles.has(titleOf(e))).map(e=>e.date+"|"+titleOf(e)));
  const result=[];
  for(const event of originals){
    const definitions=splitNavratriTitles.get(titleOf(event));
    if(!definitions){result.push(event);continue;}
    for(const definition of definitions){
      const card=componentCard(event,definition);
      if(!standalone.has(card.date+"|"+card.title))result.push(card);
    }
  }
  return uniqueMonthlyFestivalCards(result);
}
export function navratriCardKeys(item){
  const title=titleOf(item);
  if(/शाकंभरी|शाकम्भरी/.test(title))return [];
  const monthText=title+" "+String(item?.hinduTithi??"");
  const family=item?.navratriFamily??(/माघ/.test(monthText)?"magha-gupta":/आषा[ढ़ढ]/.test(monthText)?"ashadha-gupta":/चैत्र|वास[न्]त|वसंत/.test(monthText)?"vasanta":/आश्विन|शारदीय/.test(monthText)?"sharad":null);
  if(!family)return [];
  if(Number.isInteger(item?.navratriTithiIndex))return [family+":"+item.navratriTithiIndex];
  if(!/नवरात्र|नवदुर्गा|महाष्टमी|महानवमी|माँ महागौरी|माँ सिद्धिदात्री/.test(title))return [];
  if(/प्रारम्भ|प्रारंभ|आरम्भ|आरंभ|घटस्थापना/.test(title))return [family+":0"];
  if(/पारण|समापन|कलश.?विसर्जन|दशमी.*विजयादशमी/.test(title))return [family+":9"];
  const patterns=[/शैलपुत्री/,/ब्रह्मचारिणी/,/चन्द्रघ[णं]्टा|चन्द्रघंटा/,/कूष्माण्डा/,/स्क[न्]दमाता/,/कात्यायनी/,/कालरात्रि/,/महागौरी|महाष्टमी/,/सिद्धिदात्री|महानवमी/];
  const roles=patterns.flatMap((re,i)=>re.test(title)?[i]:[]);
  if(!roles.length){
    const idx=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी"].findIndex(t=>title.includes(t));
    if(idx>=0)roles.push(idx);
  }
  return roles.map(i=>family+":"+i);
}
// The reviewed Pithoragarh July 2030 sequence (#899) supersedes only
// the obsolete joint Shashthi/Saptami display and preserves the same-day
// skipped Ashtami label. This is not a date calculation or catalogue edit.
function hasReviewedAshadha2030Sequence(original,computed){
  const shashthi="2030-07-07", saptami="2030-07-08";
  if(!original.some(e=>e.date===shashthi&&approvedCard(e)&&
    navratriCardKeys(e).join(",")==="ashadha-gupta:5,ashadha-gupta:6"))return false;
  return [[5,5,shashthi],[6,6,saptami],[7,6,saptami]].every(([role,sunrise,date])=>{
    const matches=computed.filter(e=>navratriCardKeys(e).includes("ashadha-gupta:"+role));
    return matches.length===1&&matches[0].date===date&&matches[0].calculationStatus==="tithi-derived"&&
      matches[0].navratriSunriseTithiIndex===sunrise;
  });
}
export function mergeMonthlyNavratriCards(stored,dynamic,preferReviewed=true){
  const original=separateMonthlyNavratriCards(stored);
  const computed=dynamic?.recognized?dynamic.events??[]:[];
  if(!computed.length)return original;
  const computedKeys=new Map(computed.flatMap(e=>navratriCardKeys(e).map(k=>[k,e])));
  const reviewedSplit=preferReviewed&&hasReviewedAshadha2030Sequence(original,computed);
  const kept=original.filter(e=>{
    const keys=navratriCardKeys(e);
    if(!keys.length||!keys.every(k=>computedKeys.has(k)))return true;
    // Verified local Dashami timing also determines the Parana card date.
    if(keys.length===1&&keys[0].endsWith(":9")&&computedKeys.get(keys[0]).navratriParanaVerified&&
       computedKeys.get(keys[0]).date!==e.date)return false;
    if(reviewedSplit&&((e.date==="2030-07-07"&&keys.join(",")==="ashadha-gupta:5,ashadha-gupta:6")||
       (e.date==="2030-07-08"&&keys.join(",")==="ashadha-gupta:7")))return false;
    // Preserve reviewed local/source cards (including kshaya and combined
    // worship days). For other cities retain the existing local date
    // behavior for a single role when its computed date differs.
    return keys.length>1||keys.every(k=>computedKeys.get(k).date===e.date)||preferReviewed&&approvedCard(e);
  });
  const represented=new Set(kept.flatMap(navratriCardKeys));
  for(const e of computed){
    const keys=navratriCardKeys(e);
    if(keys.length&&keys.some(k=>represented.has(k)))continue;
    kept.push(e);keys.forEach(k=>represented.add(k));
  }
  return uniqueMonthlyFestivalCards(kept);
}
export function saraswatiCardKey(e){
  const ritual=e?.saraswatiRitual;
  if(["avahana","avahana-fallback","puja","balidan","visarjana","south-puja","vidyarambham"].includes(ritual))return ritual==="avahana-fallback"?"avahana":ritual;
  const title=titleOf(e);
  if(/^(?:विद्यारम्भम्?|विद्यारंभम्?)(?:\s+का दिन)?$/.test(title))return "vidyarambham";
  if(!/सरस्वती/.test(title)||/जयंती|वसंत|बसंत|पंचमी/.test(title))return null;
  if(/दक्षिण(?:\s+भारतीय)?\s+सरस्वती/.test(title))return "south-puja";
  if(/आवाहन|स्थापना/.test(title))return "avahana";
  if(/उत्तरपूजा|बलिदान/.test(title))return "balidan";
  if(/विसर्जन|उद्वासन/.test(title))return "visarjana";
  if(/पूजा|पूजन/.test(title))return "puja";
  return null;
}
export function mergeMonthlySaraswatiCards(stored,computed,preferReviewed=true){
  const out=[...(stored??[])];
  for(const item of computed??[]){
    const key=saraswatiCardKey(item);
    if(!key){out.push(item);continue;}
    const matches=out.filter(e=>saraswatiCardKey(e)===key);
    const source=matches.find(e=>approvedCard(e)&&e.date===item.date)??matches.find(approvedCard);
    if(source&&source.date===item.date){
      // Add only matching local timing metadata, not a second card or
      // review-status downgrade. Never transfer timing across dates.
      const {muhurtaStart,muhurtaEnd,muhurtaLabel,muhurtaInstant,saraswatiRitual,saraswatiNakshatra,saraswatiLocation}=item;
      const merged={...source,muhurtaStart,muhurtaEnd,muhurtaLabel,muhurtaInstant,saraswatiRitual,saraswatiNakshatra,saraswatiLocation};
      out.splice(out.indexOf(source),1,merged);
      for(const e of matches)if(e!==source)out.splice(out.indexOf(e),1);
    }else if(source&&preferReviewed){
      continue;
    }else{
      for(const e of matches)out.splice(out.indexOf(e),1);
      out.push(item);
    }
  }
  return uniqueMonthlyFestivalCards(out);
}

const kumaonSolarAssociations = new Map([
  ["मकर","उत्तरायणी / घुघुतिया"],["मीन","फूलदेई"],["मेष","बिखौती"],
  ["कर्क","श्रावणी हरेला"],["सिंह","घी संक्रांति / ओलगिया"],["कन्या","खतड़ुवा"]
]);
const kumaonKnownPlaces = /^(?:almora|pithoragarh|nainital|haldwani|bageshwar|champawat|rudrapur|kashipur|udham singh nagar|ramnagar|अल्मोड़ा|अल्मोड़ा|पिथौरागढ़|पिथौरागढ़|नैनीताल|हल्द्वानी|बागेश्वर|चम्पावत|चंपावत|रुद्रपुर|काशीपुर|ऊधम सिंह नगर|उधम सिंह नगर|रामनगर)(?:\s+district|\s+जिला)?$/iu;
const kumaonPlaceKey = value => String(value??"").normalize("NFC").trim().replace(/\s+/g," ");
// Regional solar-month associations, not a date rule or a puṇyakāla.
// https://ignca.gov.in/coilnet/utrn0005.htm
// https://ignca.gov.in/coilnet/utrn0036.htm
// https://nainital.nic.in/culture-heritage/
export function kumaonSolarFestivalNote(event, location) {
  if(!location||kumaonPlaceKey(location.countryCode).toLowerCase()!=="in"||
     !/^(?:uttarakhand|उत्तराखण्ड|उत्तराखंड)$/iu.test(kumaonPlaceKey(location.state)))return "";
  const place=kumaonPlaceKey(location.city||location.name?.split(",")[0]);
  if(!kumaonKnownPlaces.test(place)&&!kumaonKnownPlaces.test(kumaonPlaceKey(location.district)))return "";
  const primary=kumaonPlaceKey(event?.title).split(/\s*\/\s*/)[0];
  const sign=/^(मकर|मीन|मेष|कर्क|सिंह|कन्या) संक्रा(?:ंति|न्ति)$/.exec(primary)?.[1];
  const association=kumaonSolarAssociations.get(sign);
  return association?"कुमाऊँ की परम्परा: "+association+" इस सौर मास के आरम्भ से जुड़ा है। लोकपर्व का दिन स्थानीय परम्परा से तय होता है।":"";
}
