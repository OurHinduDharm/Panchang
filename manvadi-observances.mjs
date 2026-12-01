import {completeDay,reviewTithiWindowCycles} from "./festival-tithi-partitions.mjs";

// Dharmasindhu II, Chaitra, Manvadi-nirnaya. The names identify catalogue
// slots; only the month and zero-based tithi enter the calculation.
export const shuklaManvadi = Object.freeze([
  ["स्वायम्भुव","चैत्र",2], ["स्वरोचिष","चैत्र",14],
  ["वैवस्वत","ज्येष्ठ",14], ["रैवत","आषाढ़",9], ["चाक्षुष","आषाढ़",14],
  ["रुद्रसावर्णि","भाद्रपद",2], ["दक्षसावर्णि","आश्विन",8],
  ["तामस","कार्तिक",11], ["औत्तम","कार्तिक",14], ["धर्मसावर्णि","पौष",10],
  ["ब्रह्मसावर्णि","माघ",6], ["सावर्णि","फाल्गुन",14]
].map(Object.freeze));

// Site policy: Manvadi is a dana/shraddha observance, not an upavasa.
// Nirnayasindhu II, Vaishakha, Anantabhatta (danadau antima) and
// Shraddhasangraha (shraddha included in dana); Dharmasindhu II, Chaitra
// determines the specific local ritual windows. Keep this policy separate
// from other rites sharing the tithi and from publication/source approval.
export function selectManvadiShraddhaDate(row,windowName) {
  const unresolved={shraddhaCandidateDate:null,shraddhaDecision:"unresolved",
    shraddhaPolicy:"nirnayasindhu-dana-shraddha-later-day",
    upavasaCandidateDate:null,upavasaNote:null};
  if (!["purvahna","aparahna"].includes(windowName) ||
      !["regular","adhika"].includes(row.monthKind) ||
      !Array.isArray(row.windows)) return unresolved;
  const windows=row.windows;
  if (!windows.every(w=>typeof w.date==="string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(w.date) &&
      Date.parse(w.start)<Date.parse(w.end))) return unresolved;
  if (row.reason==="unique-"+windowName+"-overlap" && windows.length===1)
    return {...unresolved,shraddhaCandidateDate:windows[0].date,
      shraddhaDecision:"unique-covered-ritual-window"};
  if (row.reason==="two-"+windowName+"-overlaps" && windows.length===2 &&
      Date.parse(windows[1].date)-Date.parse(windows[0].date)===86400000)
    return {...unresolved,shraddhaCandidateDate:windows[1].date,
      shraddhaDecision:"later-of-two-covered-ritual-windows",
      // Conditional earlier-date interpretation of Anantabhatta, not a
      // general fasting resolver or an obligation to fast.
      upavasaCandidateDate:windows[0].date,
      upavasaNote:"निर्णयसिन्धु में उद्धृत अनन्तभट्ट के मतानुसार उपवास के लिए पूर्व दिन ("+windows[0].date+") ग्राह्य है। अतः यदि इस मन्वादि पर उपवास करना हो तो उसी दिन करें। श्राद्ध एवं दान मन्वादि की प्रदर्शित तिथि पर करें।"};
  return unresolved;
}

export function resolveShuklaManvadiCycles(days) {
  return resolveManvadiCycles(days,shuklaManvadi,0,0.5,"purvahna")
    .map(row=>({...row,...selectManvadiShraddhaDate(row,"purvahna")}));
}

function resolveManvadiCycles(days,slots,from,to,windowName) {
  const windowForDay = day => {
    const sunrise = Date.parse(day.sunrise), daylight = Date.parse(day.sunset)-sunrise;
    return [sunrise+daylight*from,sunrise+daylight*to];
  };
  return reviewTithiWindowCycles(days,slots,windowForDay,windowName)
    .map(row => ({...row,contentKey:row.name+" मन्वादि तिथि"}));
}

// Primary-source witnesses expose a real Amavasya recension difference.
// Dharmasindhu II, Chaitra (p. 8), Matsya Purana 17.6–8 in the Gita Press
// reading, and Narada Purana Purvabhaga 25.54 read Phalguna Amavasya.
// Narada Samhita 4.33 / Narada Purana 56.151 preserve Shravana Amavasya
// after Janmashtami. Muhurtachintamani 1.57, Piyushadhara tika, explicitly
// reads Narada's Nabhasya Ashtami by Krishnadi reckoning, but the following
// Amavasya by Shukladi reckoning. Narada Samhita 4.81 also defines its lunar
// month as ending at Amavasya. Thus the Shravana Amavasya witness normalizes
// to Purnimanta Bhadrapada Amavasya; it is not an unresolved month candidate.
// The tika quotes a Matsya Shravana-Amavasya variant too. The separate
// Phalguna-Amavasya recension remains a distinct lunation, not erased by this.
// The primary texts enumerate the 14 tithis but do not explicitly pair the
// last two tithis with Deva/Indra-Savarni names. Those names remain unresolved.
export const krishnaManvadiSourceWitnesses=Object.freeze([
  Object.freeze({id:"dharmasindhu-phalguna-amavasya",source:"Dharmasindhu II, Chaitra, Manvadi-nirnaya, p. 8",
    text:"फाल्गुनस्य पौर्णमास्यमावास्या च",sourceMonth:"फाल्गुन",
    monthConvention:"Dharmasindhu states Shukladi is primary; Krishnaadi is regional",
    normalizedPurnimantaMonth:"चैत्र",tithiIndex:29,reading:"phalguna-amavasya"}),
  Object.freeze({id:"matsya-gita-press-phalguna-amavasya",source:"Matsya Purana 17.7–8, Gita Press reading",
    text:"फाल्गुनस्य ह्यमावास्या",sourceMonth:"फाल्गुन",
    monthConvention:"Shukladi reading in the cited edition",normalizedPurnimantaMonth:"चैत्र",
    tithiIndex:29,reading:"phalguna-amavasya"}),
  Object.freeze({id:"narada-purana-purvabhaga-phalguna-amavasya",source:"Narada Purana, Purvabhaga 25.54",
    text:"फाल्गुनस्य त्वमावास्या",sourceMonth:"फाल्गुन",
    monthConvention:"Shukladi inferred from the paired Shravana Krishna Ashtami reading, parallel to the Matsya Shukladi variant classified in Muhurta Chintamani tika",
    normalizationStatus:"parallel-reading-inference-review-only",
    normalizedPurnimantaMonth:"चैत्र",tithiIndex:29,reading:"phalguna-amavasya"}),
  Object.freeze({id:"narada-samhita-shravana-amavasya",source:"Narada Samhita 4.33",
    text:"श्रावणे मास्यमावास्या",sourceMonth:"श्रावण",
    monthConvention:"Muhurta Chintamani tika treats the post-Janmashtami Amavasya as Shukladi",
    normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:29,reading:"shravana-amavasya"}),
  Object.freeze({id:"narada-purana-uttarabhaga-shravana-amavasya",source:"Narada Purana 56.151",
    text:"श्रावणे मास्यमावास्या",sourceMonth:"श्रावण",
    monthConvention:"Piyushadhara tika explicitly reads Narada's Amavasya by Shukladi reckoning; Narada Samhita 4.81 says lunar month ends at Amavasya",
    normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:29,reading:"shravana-amavasya"}),
  Object.freeze({id:"muhurta-chintamani-tika-matsya-variant",source:"Muhurta Chintamani 1.57, Piyushadhara tika, Matsya quotation",
    text:"श्रावणस्य त्वमावास्या",sourceMonth:"श्रावण",
    monthConvention:"tika identifies the Amavasya following Janmashtami",
    normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:29,reading:"shravana-amavasya"}),
  Object.freeze({id:"narada-matsya-ashtami-month-equivalence",source:"Muhurta Chintamani 1.57, Piyushadhara tika",
    text:"नभस्येऽप्यसिताष्टमी / श्रावणस्याष्टमी कृष्णा",
    sourceMonth:"नभस्य / श्रावण",monthConvention:"Krishnadi / Shukladi respectively",
    normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:22,reading:"same-janmashtami-interval"})
]);

// Name traditions for the final two Manu ordinals. The tithi-to-ordinal
// link is an inference from the ordered 14-item Manvadi list in the
// Muhurta Chintamani Satika (which explicitly names Manu 1 and 2, then
// enumerates the remaining tithis); it is NOT a direct Purana verse pairing.
// Keep it review-only. Puranic name traditions themselves are explicit.
export const krishnaManvadiNameTraditions=Object.freeze([
  Object.freeze({
    manuNumber:13,normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:29,
    tithiDescription:"भाद्रपद कृष्ण अमावस्या",
    candidateNames:Object.freeze([
      Object.freeze({name:"रौच्य",reference:"Vishnu Purana 3.2.37",
        text:"त्रयोदशो रौच्यनामा भविष्यति मुने मनुः"}),
      Object.freeze({name:"देवसावर्णि",reference:"Bhagavata Purana 8.13.30",
        text:"मनुस्त्रयोदशो भाव्यो देवसावर्णिरात्मवान्"})
    ]),
    // Same ordinal and normalized tithi; slash joins source-tradition names.
    // It deliberately does not assert that the names are lexical synonyms.
    displayName:"रौच्य / देवसावर्णि",
    namePresentation:"same-ordinal-and-tithi-tradition-variants-not-synonym-claim",
    ordinalEvidence:"Muhurta Chintamani Satika 1.57 tika: 14 Manvadi tithis; first two explicitly named; final pair listed as Shravana Krishna Amavasya then Ashtami.",
    status:"ordinal-tithi-link-inference-review-only"
  }),
  Object.freeze({
    manuNumber:14,normalizedPurnimantaMonth:"भाद्रपद",tithiIndex:22,
    tithiDescription:"भाद्रपद कृष्ण अष्टमी",
    candidateNames:Object.freeze([
      Object.freeze({name:"भौत्य",reference:"Vishnu Purana 3.2.42",
        text:"भौत्यश्चतुर्दशश्चात्र मैत्रेय भविता मनुः"}),
      Object.freeze({name:"इन्द्रसावर्णि",reference:"Bhagavata Purana 8.13.33",
        text:"मनुर्वा इन्द्रसावर्णिश्चतुर्दशम एष्यति"})
    ]),
    // Same ordinal and normalized tithi; slash joins source-tradition names.
    // It deliberately does not assert that the names are lexical synonyms.
    displayName:"भौत्य / इन्द्रसावर्णि",
    namePresentation:"same-ordinal-and-tithi-tradition-variants-not-synonym-claim",
    ordinalEvidence:"Muhurta Chintamani Satika 1.57 tika: 14 Manvadi tithis; first two explicitly named; final pair listed as Shravana Krishna Amavasya then Ashtami.",
    status:"ordinal-tithi-link-inference-review-only"
  })
]);

export const krishnaManvadiHypotheses=Object.freeze([
  ["printed-amanta-converted","इन्द्रसावर्णि","भाद्रपद",22],
  ["printed-amanta-converted","देवसावर्णि","भाद्रपद",29],
  ["printed-already-purnimanta","इन्द्रसावर्णि","श्रावण",22],
  ["printed-already-purnimanta","देवसावर्णि","श्रावण",29],
  ["muhurta-chintamani-shravana-source-normalized","श्रावण कृष्ण अष्टमी मन्वादि","भाद्रपद",22],
  ["muhurta-chintamani-shravana-source-normalized","श्रावण कृष्ण अमावस्या मन्वादि","भाद्रपद",29],
  ["narada-shravana-shukladi-normalized","नारद श्रावण अमावस्या मन्वादि","भाद्रपद",29],
  ["narada-phalguna-shukladi-normalized","नारद फाल्गुन अमावस्या मन्वादि","चैत्र",29],
  ["dharmasindhu-shukladi-normalized","अमावस्या मन्वादि","चैत्र",29],
  ["dharmasindhu-text-direct","अमावस्या मन्वादि","फाल्गुन",29],
].map(Object.freeze));

export function reviewKrishnaManvadiCycles(days){
  return krishnaManvadiHypotheses.flatMap(([hypothesis,name,month,index])=>
    resolveManvadiCycles(days,[[name,month,index]],3/5,4/5,"aparahna").map(r=>{
      const {selectedDate,...evidence}=r;
      const shraddha=selectManvadiShraddhaDate(r,"aparahna");
      const printedName = hypothesis.startsWith("printed-");
      const orderedNameMapping = ["printed-amanta-converted","muhurta-chintamani-shravana-source-normalized"].includes(hypothesis)
        ? krishnaManvadiNameTraditions.find(item=>item.tithiIndex===index&&item.normalizedPurnimantaMonth===month)
        : null;
      return {...evidence,hypothesis,
        nameEvidenceStatus:orderedNameMapping
          ? "puranic-name-traditions-explicit; tithi-link-ordinal-inference-only"
          : printedName
            ? "reference-name-not-independently-established"
            : "tithi-and-month-reading-only",
        ...(orderedNameMapping ? {manuNameMapping:orderedNameMapping} : {}),
        windowPolicy:"dharmasindhu-fourth-fifth-daylight",
        ...shraddha,
        candidateDate:shraddha.shraddhaCandidateDate,selectedDate:null,
        status:"manual-review",autoApproved:false,publishable:false};
    }));
}


// Preferred shraddha recension for this site. Dharmasindhu I uses Shukladi
// as its primary month convention; II Chaitra agrees with Matsya 17.7–8,
// Smritichandrika Shraddhakala and Smritimuktaphala Manvadi-shraddha.
// The Narada Shravana-Amavasya recension remains distinct review evidence.
// Never transplant the disputed Manu ordinal/name from the alternate list.
export const krishnaManvadiShraddhaPreference=Object.freeze([
  Object.freeze({id:"bhadrapada-krishna-ashtami",hypothesis:"muhurta-chintamani-shravana-source-normalized",
    month:"भाद्रपद",index:22,amantaMonth:"श्रावण",tithiLabel:"कृष्ण अष्टमी",sourceMonth:"श्रावण (अमान्त)",name:"भाद्रपद कृष्ण अष्टमी मन्वादि",
    nameNote:"विष्णुपुराण (3.2.42) में चौदहवें मनु का नाम भौत्य और श्रीमद्भागवत महापुराण (8.13.33) में इन्द्रसावर्णि है। मुहूर्तचिन्तामणि की टीका में मन्वादि तिथियों के सूचीक्रम के आधार पर इस अष्टमी को चौदहवें मनु से जोड़ा जाता है; नाम और तिथि का प्रत्यक्ष संयुक्त विधान इन पुराण-वचनों में नहीं है।",
    description:"धर्मसिन्धु तथा स्मृतिमुक्ताफलम् के मन्वादि-श्राद्ध प्रकरण में श्रावण कृष्ण अष्टमी का विधान है। इस दिन श्राद्ध, तर्पण एवं दान का विशेष महत्त्व है।",
    scripturalReferences:Object.freeze(["धर्मसिन्धु, द्वितीय परिच्छेद, मन्वादि निर्णय","स्मृतिमुक्ताफलम्, मन्वादिश्राद्धानि","मुहूर्तचिन्तामणि, पीयूषधारा टीका 1.57"])}),
  Object.freeze({id:"chaitra-krishna-amavasya",hypothesis:"dharmasindhu-shukladi-normalized",
    month:"चैत्र",index:29,amantaMonth:"फाल्गुन",tithiLabel:"कृष्ण अमावस्या",sourceMonth:"फाल्गुन (अमान्त)",name:"चैत्र कृष्ण अमावस्या मन्वादि",
    nameNote:"विष्णुपुराण (3.2.37) में तेरहवें मनु का नाम रौच्य और श्रीमद्भागवत महापुराण (8.13.30) में देवसावर्णि है। मुहूर्तचिन्तामणि के श्रावण-अमावस्या वाले भिन्न तिथि-पाठ से इनका क्रमाधारित संबंध माना जाता है; यहाँ ग्राह्य फाल्गुन अमावस्या से इनका प्रत्यक्ष नाम-तिथि संबंध सिद्ध नहीं है।",
    description:"धर्मसिन्धु, मत्स्यपुराण तथा स्मृतिमुक्ताफलम् के अनुसार फाल्गुन अमावस्या मन्वादि तिथि है। इस दिन श्राद्ध, तर्पण एवं दान का विशेष महत्त्व है। नारदसंहिता में श्रावण अमावस्या का भिन्न मत भी मिलता है।",
    scripturalReferences:Object.freeze(["धर्मसिन्धु, द्वितीय परिच्छेद, मन्वादि निर्णय","मत्स्यपुराण 17.7–8","स्मृतिमुक्ताफलम्, मन्वादिश्राद्धानि","नारदसंहिता 4.33 (भिन्न मत)"])})
]);

// A Krishna tithi's actual Amanta month is the label of the Shukla half
// of the SAME lunation. Follow continuous normalized tithi partitions
// backwards to its 29 -> 0 boundary. Interior Shukla samples avoid labels
// taken at a civil day or month boundary. Never infer from a month-name
// offset or from the adhika flag of the Krishna/Purnimanta half.
export function actualAmantaMonthForKrishnaCycle(days,row) {
  if(!Number.isInteger(row.index)||row.index<15||row.index>29)return null;
  const first=days.findIndex(day=>day.date===row.firstEvidenceDate);
  if(first<0)return null;
  let nextPart=null;
  const samples=new Map();
  const finish=()=>{
    if(samples.size!==1)return null;
    const [label,evidenceDate]=samples.entries().next().value;
    const adhika=label.startsWith("अधिक ");
    return {month:adhika?label.slice("अधिक ".length):label,
      monthKind:adhika?"adhika":"regular",label,evidenceDate};
  };
  for(let d=first;d>=0;d--){
    const day=days[d],nextDay=days[d+1];
    if(!nextDay||!completeDay(day,nextDay))return null;
    const parts=day.tithis;
    const last=d===first?parts.findIndex(part=>part.index===row.index):parts.length-1;
    if(last<0)return null;
    for(let k=last;k>=0;k--){
      const part=parts[k];
      const start=Date.parse(part.startTime),end=Date.parse(part.endTime);
      if(nextPart){
        if(end!==Date.parse(nextPart.startTime))return null;
        if(part.index===29&&nextPart.index===0)return finish();
        if(part.index!==nextPart.index&&part.index+1!==nextPart.index)return null;
      }
      if(part.index>=1&&part.index<=13){
        const sunrise=Date.parse(day.sunrise),noon=Date.parse(day.date+"T06:30:00Z");
        for(const [instant,label] of [[sunrise,day.sunriseMasa],[noon,day.masa]]){
          if(start<=instant&&instant<end&&typeof label==="string"&&label.trim())
            samples.set(label.trim(),day.date);
        }
      }
      nextPart=part;
    }
  }
  return null; // incomplete lunation, including a missing adjacent year
}

export function preferredKrishnaManvadiShraddha(days) {
  // Discover all observed Purnimanta months, not only the usual normalized
  // one: a true adhika source lunation can have another Krishna month label.
  const months=[...new Set(days.flatMap(day=>[day.masa,day.sunriseMasa])
    .filter(label=>typeof label==="string"&&label.trim())
    .map(label=>label.trim().replace(/^अधिक /,"")))];
  return krishnaManvadiShraddhaPreference.flatMap(slot=>
    resolveManvadiCycles(days,months.map(month=>[slot.id,month,slot.index]),3/5,4/5,"aparahna")
      .flatMap(row=>{
        const amanta=actualAmantaMonthForKrishnaCycle(days,row);
        if(amanta?.month!==slot.amantaMonth||!row.monthKind)return [];
        const shraddha=selectManvadiShraddhaDate(row,"aparahna");
        const purnimantaLabel=(row.monthKind==="adhika"?"अधिक ":"")+row.month;
        const conversion="इस चान्द्र मास की अमान्त संज्ञा "+amanta.label+" और इस तिथि की पूर्णिमान्त संज्ञा "+purnimantaLabel+" है।";
        return [{id:slot.id,name:purnimantaLabel+" "+slot.tithiLabel+" मन्वादि",
          month:row.month,index:slot.index,monthKind:amanta.monthKind,
          purnimantaMonthKind:row.monthKind,sourceMonth:amanta.label+" (अमान्त)",
          amantaMonthEvidence:amanta,hypothesis:"actual-amanta-lunation",
          description:[slot.description,conversion,slot.nameNote,shraddha.upavasaNote].filter(Boolean).join("\n\n"),
          nameNote:slot.nameNote,scripturalReferences:slot.scripturalReferences,
          upavasaCandidateDate:shraddha.upavasaCandidateDate,upavasaNote:shraddha.upavasaNote,
          firstEvidenceDate:row.firstEvidenceDate,windows:row.windows,reason:row.reason,
          candidateDate:shraddha.shraddhaCandidateDate,
          sourcePolicy:"dharmasindhu-shraddha-preferred-shukladi-recension",
          nameEvidenceStatus:"generic-manvadi-no-disputed-manu-name",
          status:"manual-review",selectedDate:null,autoApproved:false,publishable:false}];
      }));
}

// Stable lunar slots, not a claim that all Purana/kalpa traditions share one
// name mapping. The directly attested Smarta/default mapping is separated from
// the Taraprasad transcription; source-specific alternatives remain visible.
export const yugadiSlots=Object.freeze([
  Object.freeze({
    id:"vaishakha-shukla-tritiya",month:"वैशाख",index:2,
    existingName:"त्रेतायुग",printedName:"सत्ययुग",
    scripturalNameEvidence:{
      name:"त्रेतायुग",
      sources:[
        {text:"वैशाखस्य तृतीया या शुक्ला त्रेतादिरुच्यते",reference:"Skanda Purana, Maheshvarakhanda, Kaumarikakhanda 5.122"},
        {text:"त्रेतादिर्माधवे शुक्ला तृतीया",reference:"Muhurta Chintamani Satika, commentary on 1.57"},
        {text:"चैत्रादिमाघवे शुक्ला तृतीया पुण्यसंज्ञिता",reference:"Narada Samhita, chapter 4, verse 30"}
      ],
      status:"explicit-source-agreement"
    }
  }),
  Object.freeze({
    id:"kartika-shukla-navami",month:"कार्तिक",index:8,
    existingName:"सतयुग",printedName:"त्रेतायुग",
    scripturalNameEvidence:{
      name:"कृतयुग (सत्ययुग)",
      sources:[
        {text:"नवमी कार्तिके शुक्ला कृतादिः परिकीर्तिता",reference:"Skanda Purana, Maheshvarakhanda, Kaumarikakhanda 5.121"},
        {text:"कार्तिक शुक्लनवमी चादिः कृतयुगस्य सा",reference:"Muhurta Chintamani Satika, commentary on 1.57"},
        {text:"कार्तिके शुक्लनवमी स्यादादिः कृतयुगस्य सा",reference:"Narada Samhita, chapter 4, verse 29"}
      ],
      status:"explicit-source-agreement"
    }
  }),
  Object.freeze({
    id:"ashwina-krishna-trayodashi",month:"आश्विन",index:27,
    existingName:"कलियुग",printedName:"द्वापरयुग",literalMonth:"भाद्रपद",
    scripturalNameEvidence:{
      name:"कलियुग",
      sourceMonth:"नभस्य / भाद्र",
      normalizedPurnimantaMonth:"आश्विन",
      sources:[
        {text:"त्रयोदशी नभस्ये च कृष्णा सा हि कलेः स्मृता",reference:"Skanda Purana, Maheshvarakhanda, Kaumarikakhanda 5.123"},
        {text:"कल्पादि स्यात् कृष्णपक्षे नभस्येव त्रयोदशी",reference:"Muhurta Chintamani Satika, commentary on 1.57, citing Narada"}
      ],
      status:"explicit-source-agreement"
    }
  }),
  Object.freeze({
    id:"phalguna-krishna-amavasya",month:"फाल्गुन",index:29,
    existingName:"द्वापरयुग",printedName:"कलियुग",literalMonth:"माघ",
    scripturalNameEvidence:{
      name:"द्वापरयुग",
      sourceMonth:"माघ",
      normalizedPurnimantaMonth:"फाल्गुन",
      sources:[
        {text:"कृष्णा पञ्चदशी माघे द्वापरादिरुदीरिता",reference:"Muhurta Chintamani Satika, commentary on 1.57"},
        {text:"कृष्णा पंचदशी माघे द्वापरादिकरी तु सा",reference:"Narada Samhita, chapter 4, verse 30"},
        {text:"दर्शे तु माघमासस्य प्रवृत्तं द्वापरं युगम्",reference:"Bhavishya Purana, quoted in Nirnayasindhu II, Vaishakha Yugadi discussion"}
      ],
      status:"supported-default-with-explicit-kalpa-variant"
    }
  })
]);

export const yugadiShraddhaWindows = Object.freeze({
  // Dharmasindhu II Vaishakha and Purusharthachintamani: three ghatis,
  // Shukla Gandharva–Kutupa (13th–16th); Krishna Kutupa–Rauhina (16th–19th).
  shukla:Object.freeze({from:13/30,to:16/30,id:"shukla-13th-to-16th-ghati"}),
  krishna:Object.freeze({from:16/30,to:19/30,id:"krishna-16th-to-19th-ghati"})
});

export function reviewYugadiCycles(days){
  // Smritichandrika, Shraddhakala, quotes a Brahmapurana reading for Kali
  // on Magha Purnima. It is an alternative source tradition, not a fifth
  // catalogue event and not silently merged with Magha Amavasya/Dvapara.
  const fullMoonVariant = {
    id:"magha-shukla-purnima", month:"माघ", index:14,
    source:"smritichandrika-brahmapurana", sourceName:"कलियुग",
    sourceText:"पौर्णमास्यां तु घोरं कलियुगं स्मृतम्",
    sourceReference:"Smritichandrika, Shraddhakanda, Shraddhakala, quoting Brahmapurana",
    scripturalNameEvidence:{
      name:"कलियुग",
      sources:[
        {text:"पौर्णमास्यां तु घोरं कलियुगं स्मृतम्",reference:"Brahmapurana, as quoted in Smritichandrika, Shraddhakala"}
      ],
      status:"alternative-kalpa-reading"
    },
    alternativeTo:"phalguna-krishna-amavasya"
  };
  return [...yugadiSlots,fullMoonVariant].flatMap(slot=>{
    const monthOptions=[{month:slot.month,monthConvention:"purnimanta-normalized"}];
    if(slot.literalMonth)monthOptions.push({month:slot.literalMonth,monthConvention:"printed-already-purnimanta"});
    const windows=slot.index<15?[{from:0,to:.5,id:"purvahna-first-half-daylight"}]:[
      {from:.6,to:.8,id:"dharmasindhu-fourth-fifth-daylight"},
      {from:.5,to:1,id:"nirnayasindhu-half-day-aparahna-hypothesis"}
    ];
    // Purusharthachintamani's special Yugadi-shraddha periods remain
    // separate from the general tithi observance window.
    const shukla = slot.index < 15;
    // Purusharthachintamani, Vaishakha Tritiya: Gandharva–Kutupa–Rauhina
    // are the three muhurta period. Dharmasindhu gives the corresponding
    // 13th–16th ghatis (Shukla) and 16th–19th ghatis (Krishna), out of 30
    // daylight ghatis. Keep this shraddha window independent of the broader
    // observance's Purvahna/Aparahna selection window.
    const shraddhaWindow = shukla ? yugadiShraddhaWindows.shukla : yugadiShraddhaWindows.krishna;
    const narrowCycles = resolveManvadiCycles(days, [[slot.id,slot.month,slot.index]],
      shraddhaWindow.from, shraddhaWindow.to, "yugadi-shraddha");
    const narrowByCycle = new Map(narrowCycles.map(cycle => {
      const {windows,reason} = cycle;
      let candidateDate = cycle.selectedDate;
      let decision = reason;
      if (shukla && reason === "two-yugadi-shraddha-overlaps" && windows.length === 2 &&
          Date.parse(windows[1].date) - Date.parse(windows[0].date) === 86400000) {
        candidateDate = windows[1].date;
        decision = "later-of-two-covered-ritual-periods";
      }
      if (shukla && reason === "no-yugadi-shraddha-overlap") {
        // The later-day exception is source-supported for the Yugadi
        // observance decision; require an actual adjacent-day tithi interval.
        const first = days.findIndex(day => day.date === cycle.firstEvidenceDate);
        const later = days[first+1];
        if (later?.tithis.some(row => row.index === slot.index)) {
          candidateDate = later.date;
          decision = "later-of-two-uncovered-ritual-periods";
        }
      }
      return [cycle.firstEvidenceDate, {candidateDate,reason:decision,windows,publishable:false}];
    }));
    return monthOptions.flatMap(({month,monthConvention})=>windows.flatMap(w=>
      resolveManvadiCycles(days,[[slot.id,month,slot.index]],w.from,w.to,slot.index<15?"purvahna":"aparahna").map(r=>{
        const {name,contentKey,selectedDate,...evidence}=r;
        return {...evidence,slotId:slot.id,monthConvention,windowPolicy:w.id,
          ...(monthConvention === "purnimanta-normalized" ? {
            purusharthachintamaniShraddha:narrowByCycle.get(r.firstEvidenceDate)
          } : {}),
          ...(slot.source ? {source:slot.source,sourceName:slot.sourceName,sourceText:slot.sourceText,
            sourceReference:slot.sourceReference,alternativeTo:slot.alternativeTo}
            : {namingAlternatives:{
                existingCatalogue:slot.existingName,printedReference:slot.printedName,
                scripturalName:slot.scripturalNameEvidence?.name??null,
                scripturalSources:slot.scripturalNameEvidence?.sources??[],
                scripturalStatus:slot.scripturalNameEvidence?.status??"unresolved"
              }}),
          ...(slot.scripturalNameEvidence ? {scripturalNameEvidence:slot.scripturalNameEvidence} : {}),
          candidateDate:selectedDate,selectedDate:null,status:"manual-review",autoApproved:false,publishable:false};
      })));
  });
}
