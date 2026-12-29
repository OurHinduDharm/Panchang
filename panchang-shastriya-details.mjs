import {getJanmaNakshatraProfile} from "./janma-nakshatra-knowledge.mjs";
export {getJanmaNakshatraProfile};
// Static traditional muhurta guidance. Loaded only on explicit disclosure.
// Text references: Muhurta Chintamani, Shubhashubha 2, 4;
// Brihat Samhita, Nakshatra-karmaguna 4–11 and Tithi-karmaguna 2.
// Lazy static guidance and bounded interval calculations; no universal suitability claims.
const tithis = ["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा"];
const tithiDeities = ["अग्नि","ब्रह्मा","गौरी","गणेश","नाग","कार्तिकेय","सूर्य","शिव","दुर्गा","यम","विश्वेदेव","विष्णु","कामदेव","शिव","चंद्रमा"];
const tithiClasses = ["नन्दा","भद्रा","जया","रिक्ता","पूर्णा"];
const tithiMeanings = ["आनन्द या प्रसन्नता का भाव। प्रतिपदा, षष्ठी और एकादशी।","कल्याण का भाव। द्वितीया, सप्तमी और द्वादशी।","विजय का भाव। तृतीया, अष्टमी और त्रयोदशी।","रिक्त अर्थात् खाली। चतुर्थी, नवमी और चतुर्दशी इस वर्ग में आती हैं। सामान्य मांगलिक आरम्भ में अलग विचार होता है; विहित व्रत-पूजा का निषेध नहीं।","पूर्णता का भाव। पंचमी, दशमी और पक्ष की पन्द्रहवीं तिथि इस वर्ग में आती हैं।"];
const siddhaWeekdays = ["शुक्रवार","बुधवार","मंगलवार","शनिवार","गुरुवार"];

const stars = [
  ["अश्विनी","अश्विनीकुमार","लघु"],["भरणी","यम","उग्र"],["कृत्तिका","अग्नि","मिश्र"],
  ["रोहिणी","ब्रह्मा","ध्रुव"],["मृगशीर्ष","चंद्रमा","मृदु"],["आर्द्रा","रुद्र","तीक्ष्ण"],
  ["पुनर्वसु","अदिति","चर"],["पुष्य","बृहस्पति","लघु"],["आश्लेषा","सर्प","तीक्ष्ण"],
  ["मघा","पितर","उग्र"],["पूर्वाफाल्गुनी","भग","उग्र"],["उत्तराफाल्गुनी","अर्यमा","ध्रुव"],
  ["हस्त","सविता","लघु"],["चित्रा","त्वष्टा","मृदु"],["स्वाती","वायु","चर"],
  ["विशाखा","इन्द्राग्नि","मिश्र"],["अनुराधा","मित्र","मृदु"],["ज्येष्ठा","इन्द्र","तीक्ष्ण"],
  ["मूल","निर्ऋति","तीक्ष्ण"],["पूर्वाषाढ़ा","जल देवता","उग्र"],["उत्तराषाढ़ा","विश्वेदेव","ध्रुव"],
  ["श्रवण","विष्णु","चर"],["धनिष्ठा","वसु","चर"],["शतभिषा","वरुण","चर"],
  ["पूर्वाभाद्रपद","अजैकपाद","उग्र"],["उत्तराभाद्रपद","अहिर्बुध्न्य","ध्रुव"],["रेवती","पूषा","मृदु"]
];
const starGroups = {
  "ध्रुव": ["स्थिर","दीर्घकालिक कार्यों का आरम्भ, गृह निर्माण, वृक्षारोपण, बीजवपन एवं शान्तिकर्म।",6],
  "तीक्ष्ण": ["तीव्र या कठोर","विशेष तीक्ष्ण कर्मों का विधान; सामान्य मांगलिक आरम्भ के लिए इसे अकेले अनुकूल न मानें।",7],
  "उग्र": ["प्रबल या कठोर","कठोर प्रकृति के कर्मों का वर्ग; सामान्य मांगलिक आरम्भ में अलग विचार। नित्य पूजा या विहित व्रत का निषेध नहीं।",8],
  "लघु": ["क्षिप्र (शीघ्र)","विद्या, कला, शिल्प, दुकान आरम्भ और आभूषण निर्माण।",9],
  "मृदु": ["मैत्र (कोमल)","मैत्री, गायन, अध्ययन, वस्त्राभूषण धारण, क्रीड़ा एवं मांगलिक उत्सव।",10],
  "मिश्र": ["साधारण (मिश्र)","अग्नि-संबंधी तथा मिश्र प्रकृति के कर्म।",11],
  "चर": ["गतिशील या चल","यात्रा, सवारी और गतिशील प्रकृति के कार्य।",11]
};

const naradaUrl="https://sa.wikisource.org/wiki/नारदपुराणम्-_पूर्वार्धः/अध्यायः_५६";
const brihatKaranaUrl="https://sa.wikisource.org/wiki/बृहत्संहिता/अध्यायः_९९";
const muhurtaUrl="https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-1";
const weekdays=[
 ["रविवार","सूर्य","स्थिर","कठोर प्रकृति के कर्मों का विचार"],
 ["सोमवार","चन्द्रमा","चर","सामान्य शुभ कर्मों में अनुकूल माना गया"],
 ["मंगलवार","मंगल","क्रूर","कठोर प्रकृति के कर्मों का विचार"],
 ["बुधवार","बुध","अखिल (सामान्य कर्म)","सामान्य शुभ कर्मों में अनुकूल माना गया"],
 ["गुरुवार","बृहस्पति","लघु","सामान्य शुभ कर्मों में अनुकूल माना गया"],
 ["शुक्रवार","शुक्र","मृदु","सामान्य शुभ कर्मों में अनुकूल माना गया"],
 ["शनिवार","शनि","तीक्ष्ण","कठोर प्रकृति के कर्मों का विचार"]
];
// Ganeshmartand printed Panchang, owner-supplied reference, 14 Dec 2026.
// These are traditional general work categories, not independent muhurta approvals.
const ganeshMartandVaraSource={label:"गणेशमार्तण्ड पंचांग — सूर्यादि सात वारों में कार्याकार्य विवरण"};
const ganeshMartandNakshatraSource={label:"गणेशमार्तण्ड पंचांग — नक्षत्र-संज्ञा एवं तदनुसार कार्यों का विवरण"};
const varaKarma=Object.freeze({
 "रविवार":"संगीत-शिक्षा, वाहन एवं पशु क्रय, व्यापार, औषध-संबंधी कार्य, हवन, मन्त्र-उपदेश, नवीन पदभार ग्रहण और न्यायालय-संबंधी परामर्श।",
 "सोमवार":"कृषि उपकरण क्रय, बीजवपन, वृक्षारोपण, औषध क्रय-विक्रय, यात्रा, कला, आभूषण धारण और पशुपालन।",
 "मंगलवार":"सैन्य-संगठन, नीति-विचार, साहसिक कार्य तथा ऋण देना। ऋण लेना प्रशस्त नहीं बताया गया है।",
 "बुधवार":"विद्यारम्भ, अध्ययन, शिल्प, लेखा-व्यवहार, निर्माण, सेवा-वृत्ति, गृहप्रवेश एवं ऋण देना। ऋण लेना प्रशस्त नहीं बताया गया है।",
 "गुरुवार":"ज्ञान-विज्ञान का अध्ययन, धार्मिक अनुष्ठान, वेदाभ्यास, ग्रहशान्ति, मांगलिक कार्य, पदभार ग्रहण, यात्रा, वस्त्राभूषण धारण तथा निर्माण।",
 "शुक्रवार":"मैत्री, वस्त्र निर्माण, रत्नाभूषण धारण, सुगन्ध-संबंधी कार्य, संगीत, भण्डारण, हल चलाना, धान्यरोपण एवं विद्याभ्यास।",
 "शनिवार":"गृह निर्माण एवं प्रवेश, सेवक रखना, धातु तथा मशीनरी-संबंधी कार्य और वाद-विवाद। इस संदर्भ में कृषि कार्य प्रशस्त नहीं माने गए हैं।"
});
const sameClassVara=Object.freeze({
 "ध्रुव":"रविवार (ध्रुव/स्थिर)","चर":"सोमवार (चर/चल)",
 "उग्र":"मंगलवार (उग्र/क्रूर)","मिश्र":"बुधवार (मिश्र/साधारण)",
 "लघु":"गुरुवार (क्षिप्र/लघु)","मृदु":"शुक्रवार (मृदु/मैत्र)",
 "तीक्ष्ण":"शनिवार (तीक्ष्ण/दारुण)"
});

const yogaNames=["विष्कम्भ","प्रीति","आयुष्मान","सौभाग्य","शोभन","अतिगण्ड","सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात","हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान","परिघ","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","इन्द्र","वैधृति"];
// Narada Purana 56.211–213: deity order is source-specific.
const yogaDeities=["यम","विश्वेदेव","चन्द्रमा","ब्रह्मा","बृहस्पति","चन्द्रमा","इन्द्र","जल","सर्प","अग्नि","सूर्य","पृथ्वी","रुद्र","ब्रह्मा","वरुण","गणेश","रुद्र","कुबेर","त्वष्टा","मित्र","कार्तिकेय","सावित्री","लक्ष्मी","गौरी","अश्विनीकुमार","पितर","अदिति"];
const yogaAvoid=new Map([[0,3],[5,6],[8,5],[9,6],[12,9],[14,3]]);
const yogaAccepted=name=>name+" योग सामान्य शुभ मुहूर्त में स्वीकार्य है (योग की दृष्टि से)।";
// On-demand elapsed-time fraction of the complete physical yoga interval.
// The proportional convention is consistent with the owner's Drik sample
// (2026-12-01 12:15 to 2026-12-02 10:32; 3/60 = 66.85 min).
// Never anchor the vish-ghati to sunrise or a clipped day-list interval.
// Full geocentric sector boundaries, computed only inside a disclosure.
// A two-hour step cannot cross a whole lunar/nitya-yoga sector.
export function getGyanInterval(anchor,longitudeAt,divisions,index){
  const u=anchor==null?NaN:new Date(anchor).getTime();
  if(!Number.isFinite(u)||typeof longitudeAt!=="function"||![27,30].includes(divisions)||!Number.isInteger(index)||index<0||index>=divisions)return null;
  const sector=t=>{
    const lon=longitudeAt(t);
    if(!Number.isFinite(lon))throw Error("invalid longitude");
    return Math.floor(((lon%360+360)%360)/(360/divisions));
  };
  try{
    if(sector(u)!==index)return null;
    const step=2*3600000,limit=36*3600000;
    const crossing=direction=>{
      let inside=u;
      for(let n=1;n<=limit/step;n++){
        let outside=u+direction*n*step;
        const other=sector(outside);
        if(other===index){inside=outside;continue;}
        if(other!==(index+direction+divisions)%divisions)return null;
        let lo=Math.min(inside,outside),hi=Math.max(inside,outside);
        while(hi-lo>1000){
          const mid=Math.floor((lo+hi)/2);
          if((sector(mid)===index)===(direction===1))lo=mid;else hi=mid;
        }
        return hi;
      }
      return null;
    };
    const start=crossing(-1),end=crossing(1);
    if(start==null||end==null||!(start<=u&&u<end)||end-start<12*3600000||end-start>36*3600000)return null;
    return {start:new Date(start),end:new Date(end),sunrise:new Date(u)};
  }catch{return null;}
}
function elapsedInterval({start,end,sunrise}={}){
  const a=start==null?NaN:new Date(start).getTime(),b=end==null?NaN:new Date(end).getTime(),u=sunrise==null?NaN:new Date(sunrise).getTime();
  if(!Number.isFinite(a)||!Number.isFinite(b)||b-a<12*3600000||b-a>36*3600000||!Number.isFinite(u)||u<a||u>=b)return null;
  return {a,b,u,elapsedAtSunrise:(u-a)/(b-a)*100};
}
export function getYogaVishGhati(name,input={}){
  const i=yogaNames.indexOf(name);
  if(i<0)return null;
  const fraction=yogaAvoid.has(i)?yogaAvoid.get(i)/60:i===18?0.5:[16,26].includes(i)?1:0;
  const interval=elapsedInterval(input);
  if(!fraction)return {status:"not-specified",elapsedAtSunrise:interval?.elapsedAtSunrise};
  if(!interval)return {status:"unavailable"};
  const {a,b,u,elapsedAtSunrise}=interval,limit=a+(b-a)*fraction;
  return {status:"calculated",start:new Date(a),end:new Date(limit),yogaEnd:new Date(b),fraction,elapsedAtSunrise,endedAtSunrise:u>=limit};
}
// Muhurta Chintamani, Vivaha 49–51: 60-part bhabhoga, four-part Vishaghati.
const starVishOffsets=[50,24,30,40,14,21,30,20,32,30,20,18,21,20,14,14,10,14,56,24,20,10,10,18,16,24,30];
export function getNakshatraVishGhati(name,input={}){
  const i=stars.findIndex(row=>row[0]===name),interval=elapsedInterval(input);
  if(i<0)return null;
  if(!interval)return {status:"unavailable"};
  const {a,b,u,elapsedAtSunrise}=interval,offset=starVishOffsets[i],start=a+(b-a)*offset/60,end=a+(b-a)*(offset+4)/60;
  return {status:"calculated",start:new Date(start),end:new Date(end),offset,elapsedAtSunrise,state:u<start?"upcoming":u>=end?"ended":"active"};
}
// Muhurta Chintamani, Vivaha, gandanta rule (verse 43 in Pramitakshara
// edition): two ghatis at the end of Ashlesha/Jyeshtha/Revati, two
// at the beginning of Magha/Mula/Ashwini. Scale to actual bhabhoga.
export function getNakshatraGandanta(name,input={}){
  const i=stars.findIndex(row=>row[0]===name);
  const atStart=[0,9,18].includes(i),atEnd=[8,17,26].includes(i);
  if(!atStart&&!atEnd)return null;
  const interval=elapsedInterval(input);
  if(!interval)return {status:"unavailable"};
  const {a,b,u}=interval,d=(b-a)*2/60;
  const start=atStart?a:b-d,end=atStart?a+d:b;
  return {status:"calculated",start:new Date(start),end:new Date(end),state:u<start?"upcoming":u>=end?"ended":"active"};
}
export function getGyanTone(kind,name,paksha,interval){
  if(kind==="muhurta-card")return {tone:"neutral",text:"काल का अर्थ और कर्म-विचार"};
  if(kind==="yoga"){
    const i=yogaNames.indexOf(name);
    if([16,26].includes(i))return {tone:"avoid",text:name+" योग सामान्य मांगलिक आरम्भ में सम्पूर्ण अवधि के लिए वर्जित है।"};
    if(yogaAvoid.has(i)||i===18)return interval?.status==="calculated"&&!interval.endedAtSunrise?{tone:"avoid",text:"सूर्योदय पर शुभ कर्मों के लिए वर्ज्य काल"}:{tone:"mixed",text:interval?.endedAtSunrise?"योग का वर्ज्य काल सूर्योदय से पहले समाप्त हो चुका है।":i===18?"योग का पूर्वार्ध शुभ कर्मों में वर्जित है।":"योग की आरम्भिक "+yogaAvoid.get(i)+" घटी शुभ कर्मों में वर्जित हैं।"};
    return i>=0?{tone:"favorable",text:yogaAccepted(name)}:{tone:"neutral",text:"योग का निर्णय उपलब्ध नहीं"};
  }
  if(kind==="nakshatra"){
    if(interval?.state==="active")return {tone:"avoid",text:"सूर्योदय पर विष घटी"};
    const nature=stars.find(r=>r[0]===name)?.[2];
    if(!nature)return {tone:"neutral",text:"नक्षत्र का कर्म-विचार उपलब्ध नहीं"};
    const summaries={
      "लघु":"लघु (क्षिप्र) — विद्या, कला और व्यापार संबंधी कर्मों में अनुकूल।",
      "मृदु":"मृदु (कोमल) — मैत्री, वस्त्र, आभूषण और मांगलिक उत्सवों में अनुकूल।",
      "ध्रुव":"ध्रुव (स्थिर) — दीर्घकालिक कार्यों, बीजारोपण और शान्तिकर्म में अनुकूल।",
      "चर":"चर (चल) — यात्रा और गतिशील कार्यों में अनुकूल।",
      "उग्र":"उग्र — कठोर प्रकृति के विशेष कर्मों में अनुकूल; सामान्य मांगलिक आरम्भ में अलग विचार करें।",
      "तीक्ष्ण":"तीक्ष्ण — कठोर प्रकृति के विशेष कर्मों में अनुकूल; सामान्य मांगलिक आरम्भ में अलग विचार करें।",
      "मिश्र":"मिश्र — कोमल और तीव्र कर्मों का मिश्रित वर्ग; कार्य के अनुसार मुहूर्त विचार करें।"
    };
    return {tone:["लघु","मृदु","ध्रुव"].includes(nature)?"favorable":"mixed",text:summaries[nature]};
  }
  if(kind==="vara"){
    const row=weekdays.find(r=>r[0]===name);
    if(!row)return {tone:"neutral",text:"वार का कर्म-विचार उपलब्ध नहीं"};
    const favorable=["सोमवार","बुधवार","गुरुवार","शुक्रवार"].includes(name);
    return {tone:favorable?"favorable":"mixed",text:favorable?name+" सामान्य शुभ कर्मों में अनुकूल है।":name+" कठोर प्रकृति के कर्मों में अनुकूल; सामान्य मांगलिक आरम्भ में अलग विचार करें।"};
  }
  if(kind==="karana"){
    const i=karanas.findIndex(r=>r[0]===name);
    if(i<0)return {tone:"neutral",text:"करण का कर्म-विचार उपलब्ध नहीं"};
    if(i===6)return {tone:"avoid",text:"विष्टि (भद्रा) सामान्य मांगलिक आरम्भ में वर्जित है।"};
    if(i<6)return {tone:"favorable",text:name+" करण सामान्य शुभ कर्मों में स्वीकार्य है।"};
    return {tone:i===10?"favorable":"mixed",text:karanas[i][2]};
  }
  if(kind==="tithi"){
    const i=name==="अमावस्या"?14:tithis.indexOf(name);
    if(i<0||!["शुक्ल पक्ष","कृष्ण पक्ष"].includes(paksha)||(name==="अमावस्या"&&paksha!=="कृष्ण पक्ष")||(name==="पूर्णिमा"&&paksha!=="शुक्ल पक्ष"))return {tone:"neutral",text:"तिथि का कर्म-विचार उपलब्ध नहीं"};
    const k=i%5;
    if(name==="अमावस्या")return {tone:"mixed",text:"अमावस्या — पितृकर्म के लिए विशेष तिथि; सामान्य मांगलिक आरम्भ में वर्जित।"};
    if(k===3)return {tone:"mixed",text:"रिक्ता तिथि — सामान्य मांगलिक आरम्भ में विशेष विचार करें।"};
    return {tone:"neutral",text:tithiClasses[k]+" तिथि — कार्य के अनुसार मुहूर्त विचार करें।"};
  }
  return {tone:"neutral",text:"शास्त्रीय कर्म-विचार"};
}

const karanas=[
 ["बव","इन्द्र","शुभ आरम्भ, चल एवं स्थिर कार्य तथा पुष्टि संबंधी कर्म।"],
 ["बालव","ब्रह्मा","धार्मिक अनुष्ठान और द्विजहित के कार्य।"],
 ["कौलव","मित्र","मैत्री, पारस्परिक प्रीति एवं संबंधों का विचार।"],
 ["तैतिल","अर्यमा","सौभाग्य, आश्रय और गृह संबंधी कर्म।"],
 ["गर","पृथ्वी","कृषि, बीज बोना एवं गृह संबंधी कर्म।"],
 ["वणिज","श्री (लक्ष्मी)","व्यापार एवं स्थिर प्रकृति के कर्म।"],
 ["विष्टि","यम","सामान्य मांगलिक आरम्भ में त्याज्य; भद्रा के विशेष परिहार अलग से देखें।"],
 ["शकुनि","कलि","पौष्टिक कर्म, औषधि और मन्त्र संबंधी अनुष्ठान।"],
 ["चतुष्पद","वृषभ","गोसेवा, पितृकर्म एवं राजकार्य।"],
 ["नाग","सर्प","स्थावर एवं कठोर प्रकृति के कर्मों का विचार।"],
 ["किंस्तुघ्न","मरुत् (वायु)","इष्टि, पुष्टि और मांगल्य संबंधी कर्म।"]
];
// Source-specific additions from the owner's historical daily Panchang notes.
// Public names only: not a prescription of initiatory worship or mantra.
const tithiNityas=["कामेश्वरी","भगमालिनी","नित्यक्लिन्ना","भेरुण्डा","वह्निवासिनी","महावज्रेश्वरी","शिवदूती","त्वरिता","कुलसुन्दरी","नित्या","नीलपताका","विजया","सर्वमङ्गला","ज्वालामालिनी","चित्रा"];
const nityaNameSource={label:"नित्या-नाम — ब्रह्माण्डपुराण, ललितोपाख्यान ३.३७.३३–३५",url:"https://vishvasa.github.io/purANam/brahmANDa-purANam/sarva-prastutiH/3/37/"};
const nityaOrderSource={label:"पक्षक्रम — नित्याषोडशिकार्णव, सेतुबन्ध टीका (तिथिनित्या-पूजन, श्लोक १२१ की व्याख्या)",url:"https://vishvasa.github.io/AgamaH_shaivaH/sampradAyaH/kaulaH_shAktaH/sampradAyaH/daxiNAmnAyaH_shrI-kulam/AgamaH/nityA-ShoDashikArNavaH/bhAskara-rAya-TIkA/8/"};
const foodSource={label:"आहार-वर्ज्यता — ब्रह्मवैवर्तपुराण, ब्रह्मखण्ड २७.२१, २९–३६",url:"https://vishvasa.github.io/purANam_vaiShNavam/brahma-vaivarta-purANam/01/027/"};
const dantunSource={label:"दन्तकाष्ठ-वर्ज्यता — स्मृतिचन्द्रिका, आह्निक, दन्तधावनविधि",url:"https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/devaNaH_smRti-chandrikA/Text/Ahnikam/01_shaucham/05_dantadhAvanavidhiH/"};
const dantunTithis=new Set([0,5,7,8,13,14]);
const tulsiTithis=new Set(["द्वादशी","अमावस्या","पूर्णिमा"]);
const bilvaTithis=new Set(["चतुर्थी","अष्टमी","नवमी","चतुर्दशी","अमावस्या"]);
const tulsiWeekdays=new Set(["रविवार","मंगलवार","शुक्रवार"]);
const tulsiSource={label:"तुलसीग्रहणम् — निर्णयसिन्धु, तृतीय परिच्छेद (पूर्वार्ध)",url:"https://whm.cdsharma.in/dharma-nirnay?g=ns&p=49&t=path"};
const padmaTulsiSource={label:"द्वादशी में तुलसी-दल चयन — पद्मपुराण, उत्तरखण्ड १०५.२५",url:"https://sa.wikisource.org/wiki/पद्मपुराणम्/खण्डः_६_(उत्तरखण्डः)/अध्यायः_१०५"};
const bilvaSource={label:"लिङ्गपुराण",url:null}
// Short display labels; retain Sanskrit names. Botanical names are modern identifications, not part of the Purana verse.
// Brihati, Shimbi and Putika: Kew MPNS (Solanum anguivi, Lablab purpureus, Basella alba).
// Tala: IISc India Trees Portal (Borassus flabellifer).
// Kalambika: eFlora of India and the food-context Hindi translation identify water spinach;
// Kew MPNS also records other name usages, so the display explicitly says प्रचलित पहचान.
// The source passage is framed as Brahmin dietary guidance; 27.35 explicitly says meat is inedible for householders on the fifteenth tithi, and 27.36 separately mentions consecrated meat on other days.
const tithiFood=["कूष्माण्ड (कुम्हड़ा)","बृहती (वनभाँटा, बड़ी कटेरी — Solanum anguivi)","पटोल (परवल)","मूलक (मूली)","बिल्व (बेल)","निम्ब (नीम)","तालफल (ताड़ का फल — Borassus flabellifer)","नारिकेल (नारियल)","तुम्बी (लौकी)","कलम्बिका शाक (प्रचलित पहचान: कलमी/करमी साग — Ipomoea aquatica)","शिम्बी (सेम — Lablab purpureus)","पूतिका शाक (पोई साग, Malabar Spinach — Basella alba)","वार्ताकी (बैंगन)","माष (उड़द)","मांस"];
const faceGroups=[
 {name:"अधोमुख",indices:[1,2,8,9,10,15,18,19,24],work:"कूप, जलाशय तथा भूमि-खुदाई जैसे अधोमुखी कर्मों का विचार।"},
 {name:"ऊर्ध्वमुख",indices:[3,5,7,11,20,21,22,23,25],work:"ऊँचाई की ओर होने वाले निर्माण, ध्वज आदि ऊर्ध्वमुखी कर्मों का विचार।"},
 {name:"तिर्यङ्मुख",indices:[0,4,6,12,13,14,16,17,26],work:"वाहन, आवागमन तथा क्षैतिज गति वाले कर्मों का विचार।"}
];
const faceSource={label:"मुख-संज्ञा — मुहूर्त चिन्तामणि, नक्षत्र प्रकरण २.९ (सटीक पाठ)",url:"https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-2/verse-9"};

const SHASTRIYA_SOURCE_WORKS = [
  {id:"muhurta-chintamani",title:"मुहूर्त चिन्तामणि",match:/मुहूर्त\s*चिन्तामणि|मुहूर्तचिन्तामणि/u,defaultUrl:"https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/muhUrtachintAmaNiH/"},
  {id:"narada-purana",title:"नारदपुराण",match:/नारद\s*पुराण|नारदपुराण/u,defaultUrl:naradaUrl},
  {id:"surya-siddhanta",title:"सूर्यसिद्धान्त",match:/सूर्य\s*सिद्धान्त|सूर्यसिद्धान्त/u,defaultUrl:"https://sa.wikisource.org/wiki/सूर्यसिद्धान्तः/अध्यायः_१२"},
  {id:"brihat-samhita",title:"बृहत्संहिता",match:/बृहत्\s*संहिता|बृहत्संहिता/u,defaultUrl:null},
  {id:"brihat-jataka",title:"बृहज्जातक",match:/बृहज्जातक/u,defaultUrl:"https://sa.wikisource.org/wiki/बृहज्जातकम्/अध्यायः_१६"},
  {id:"brahmanda-purana",title:"ब्रह्माण्डपुराण",match:/ब्रह्माण्ड\s*पुराण|ब्रह्माण्डपुराण/u,defaultUrl:"https://vishvasa.github.io/purANam/brahmANDa-purANam/sarva-prastutiH/3/37/"},
  {id:"nityashodashikarnava",title:"नित्याषोडशिकार्णव",match:/नित्याषोडशिकार्णव/u,defaultUrl:"https://vishvasa.github.io/AgamaH_shaivaH/sampradAyaH/kaulaH_shAktaH/sampradAyaH/daxiNAmnAyaH_shrI-kulam/AgamaH/nityA-ShoDashikArNavaH/bhAskara-rAya-TIkA/8/"},
  {id:"brahma-vaivarta-purana",title:"ब्रह्मवैवर्तपुराण",match:/ब्रह्मवैवर्त\s*पुराण|ब्रह्मवैवर्तपुराण/u,defaultUrl:"https://vishvasa.github.io/purANam_vaiShNavam/brahma-vaivarta-purANam/01/027/"},
  {id:"smriti-chandrika",title:"स्मृतिचन्द्रिका",match:/स्मृति\s*चन्द्रिका|स्मृतिचन्द्रिका/u,defaultUrl:"https://vishvasa.github.io/kalpAntaram/dharmaH/nibandhaH/devaNaH_smRti-chandrikA/Text/Ahnikam/01_shaucham/05_dantadhAvanavidhiH/"},
  {id:"nirnaya-sindhu",title:"निर्णयसिन्धु",match:/निर्णय\s*सिन्धु|निर्णयसिन्धु/u,defaultUrl:"https://whm.cdsharma.in/dharma-nirnay?g=ns&p=49&t=path"},
  {id:"padma-purana",title:"पद्मपुराण",match:/पद्म\s*पुराण|पद्मपुराण/u,defaultUrl:"https://sa.wikisource.org/wiki/पद्मपुराणम्/खण्डः_६_(उत्तरखण्डः)/अध्यायः_१०५"},
  {id:"linga-purana",title:"लिङ्गपुराण",match:/लिङ्ग\s*पुराण|लिङ्गपुराण/u,defaultUrl:null},
  {id:"ganesh-martand-panchang",title:"गणेशमार्तण्ड पंचांग",match:/गणेश\s*मार्तण्ड\s*पंचांग/u,defaultUrl:null,kind:"text"},
  {id:"ourhindudharm",title:"OurHinduDharm — संबंधित आंतरिक पृष्ठ",match:/OurHinduDharm/u,defaultUrl:null,kind:"internal"}
];

function normalizeCitationText(value){
  return String(value||"").normalize("NFC").replace(/\s+/gu," ").replace(/[\s।,;:]+$/gu,"").trim().toLocaleLowerCase("hi");
}
function sourceUrlMatchesWork(url,workId){
  if(!url)return false;
  const value=String(url).toLocaleLowerCase("en");
  const checks={
    "muhurta-chintamani":/muhurtachintamani|muhurta-chintamani|muhurt_chintamani/u,
    "narada-purana":/नारदपुराण|naradapurana/u,
    "surya-siddhanta":/सूर्यसिद्धान्त|suryasiddhanta/u,
    "brihat-samhita":/बृहत्संहिता|brihat-samhita/u,
    "brihat-jataka":/बृहज्जातकम्|brihajjatakam/u,
    "brahmanda-purana":/brahmANDa-purANam|brahmanda-purana/u,
    "nityashodashikarnava":/nitya-shodashikarnava|nityashodashikarnava/u,
    "brahma-vaivarta-purana":/brahma-vaivarta-purANam|brahma-vaivarta-purana/u,
    "smriti-chandrika":/smRti-chandrikA|smriti-chandrika/u,
    "nirnaya-sindhu":/dharma-nirnay|nirnaya-sindhu|निर्णयसिन्धु/u,
    "padma-purana":/पद्मपुराणम्|padma-purana/u,
    "linga-purana":/लिङ्गपुराणम्|linga-purana/u,
    "ourhindudharm":/ourhindudharm\.blogspot\.com/u
  };
  return Boolean(checks[workId]?.test(value));
}
function sourceUrlPriority(url,workId){
  if(!url)return 0;
  if(workId==="muhurta-chintamani"){
    if(/vishvasa\.github\.io.*muhurtachintamani/iu.test(url))return 30;
    if(/vedicpupil\.in.*muhurta-chintamani/u.test(url))return 20;
  }
  return 10;
}

/**
 * Render citations once per named work, not once per URL.
 * Distinct chapter/verse references remain visible inside the work group.
 * The first recognized work claims continuation fragments until another work
 * is named explicitly; this supports compact labels such as "Work A; chapter X".
 */
export function getShastriyaSourceGroups(data){
  if(!data||typeof data!=="object")return [];
  const groups=new Map();
  const addWorkFragment=(label,url,continuationWork=null)=>{
    const text=String(label||"").trim();
    if(!text)return continuationWork;
    const namedWork=SHASTRIYA_SOURCE_WORKS.find(item=>item.match.test(text));
    const work=namedWork||continuationWork||SHASTRIYA_SOURCE_WORKS.find(item=>sourceUrlMatchesWork(url,item.id));
    const known=Boolean(work);
    const id=work?.id||(url?"url:"+String(url):"text:"+normalizeCitationText(text));
    const title=work?.title||(url?"अन्य ग्रंथ-संदर्भ":text.split(/[—–-]/u)[0].trim());
    const matchForUrl=known?sourceUrlMatchesWork(url,work.id):Boolean(url);
    let group=groups.get(id);
    if(!group){
      group={id,title,url:work?.defaultUrl||null,kind:work?.kind||"text",references:[],_urlPriority:0,_seen:new Set()};
      groups.set(id,group);
    }
    const key=normalizeCitationText(text);
    if(key&&!group._seen.has(key)){group._seen.add(key);group.references.push(text);}
    if(matchForUrl){
      const priority=sourceUrlPriority(url,work?.id);
      if(priority>group._urlPriority){group.url=url;group._urlPriority=priority;}
      else if(!group.url){group.url=url;}
    }
    return work||continuationWork||null;
  };
  const addCitation=(label,url)=>{
    const pieces=String(label||"").split(/\s*;\s*/u).map(part=>part.trim()).filter(Boolean);
    let continuation=null;
    for(const piece of pieces)continuation=addWorkFragment(piece,url,continuation);
  };
  addCitation(data.source,data.url);
  if(data.extraSource)addCitation(data.extraSource.label,data.extraSource.url);
  for(const item of Array.isArray(data.additionalSources)?data.additionalSources:[]){
    if(item)addCitation(item.label,item.url);
  }
  return [...groups.values()].map(({_urlPriority,_seen,...group})=>group);
}
// Card-level guide: calculation descriptions follow the existing daily reader.
// Scriptural references are included only where the specific text was checked.
const muhurtaGuides = {
  "शुभ-अशुभ समय": [
    ["अभिजीत मुहूर्त","दिनमान के १५ समान मुहूर्तों में आठवाँ। सामान्य शुभ आरम्भ में प्रशस्त; बुधवार को इस पंचांग में शुभ प्रयोग नहीं दिखाया जाता।"],
    ["राहुकाल","वार के अनुसार स्थानीय दिनमान के आठ भागों में निर्धारित काल। नए मांगलिक कार्य और शुभ यात्रा का आरम्भ टालें। परम्परानुसार इस काल में भगवती दुर्गा की उपासना एवं दुर्गा सप्तशती का पाठ भी किया जाता है।"],
    ["यमगण्ड","वारानुसार दिनमान के आठ भागों में निर्धारित त्याज्य काल। नए शुभ कार्य का आरम्भ टालें।"],
    ["अमृत काल","नक्षत्र पर आधारित अनुकूल काल। सामान्य शुभ आरम्भ में इसका विचार किया जाता है।"],
    ["वर्ज्यम्","नक्षत्र पर आधारित त्याज्य काल। नए मांगलिक आरम्भ में इसका विचार करें। यह नक्षत्र की विष घटी से संबंधित काल है।"],
    ["गुलिक काल","वारानुसार दिनमान के आठ भागों में निर्धारित काल। सामान्य मांगलिक आरम्भ में प्रचलित पंचांग-पद्धति के अनुसार त्याज्य माना जाता है।"]
  ],
  "विशेष मुहूर्त": [
    ["ब्रह्म मुहूर्त","सूर्योदय से पहले का काल। उठकर धर्म-अर्थ और वेदतत्त्व का चिन्तन करें। मनुस्मृति ४.९२।"],
    ["प्रातः संध्या","इस पंचांग में सूर्योदय से पहले एक रात्रि-मुहूर्त। संध्यावन्दन, गायत्री-जप। मनुस्मृति २.१०१।"],
    ["मध्याह्न संध्या","स्थानीय दिनमान के मध्य का एक मुहूर्त। मध्याह्न संध्योपासना का समय।"],
    ["विजय मुहूर्त","दिनमान के १५ मुहूर्तों में ग्यारहवाँ। कार्यसिद्धि के लिए शुभ आरम्भ का विचार किया जाता है।"],
    ["गोधूलि मुहूर्त","सूर्यास्त के समीप की बेला। विवाह आदि मांगलिक कार्यों में गोधूलि का विशेष विचार होता है।"],
    ["सायं संध्या","इस पंचांग में सूर्यास्त से एक रात्रि-मुहूर्त तक। संध्यावन्दन और गायत्री-जप। मनुस्मृति २.१०१।"],
    ["निशीथ काल","रात्रिमान के १५ मुहूर्तों में आठवाँ। जिन व्रतों और पूजाओं में निशीथ का विधान है, उनके लिए उपयोगी।"],
    ["दुर्मुहूर्त","वार के अनुसार दिन या रात्रि के निर्दिष्ट मुहूर्त। सामान्य शुभ एवं मांगलिक आरम्भ में त्याज्य।"]
  ]
};
export function getShastriyaDetails(kind, name, paksha){
  if(kind==="muhurta-card"){
    if(!Object.hasOwn(muhurtaGuides,name))return null;
    return {rows:muhurtaGuides[name].map(row=>[...row])};
  }
  if(kind==="vara"){
    const row=weekdays.find(r=>r[0]===name);
    if(!row)return null;
    const rows=[["वाराधिपति",row[1]],["संज्ञा",row[2]],["परंपरागत कार्य-विधान",varaKarma[name]],["वार का मान","पारंपरिक दैनिक पंचांग में स्थानीय सूर्योदय से अगले सूर्योदय तक।"]];
    if(name==="रविवार")rows.push(["दातुन-वर्ज्यता","रविवार को दन्तकाष्ठ वर्जित।"]);
    if(tulsiWeekdays.has(name))rows.push(["तुलसी-दल चयन",name+" को तुलसी न तोड़ें।"]);
    if(name==="सोमवार")rows.push(["बिल्वपत्र चयन","सोमवार को बिल्वपत्र न तोड़ें।"]);
    return {rows,source:"नारदपुराण, पूर्वभाग ५६.१५६, १६१; वाराधिपति — सूर्यसिद्धान्त १२.७८–७९।",url:naradaUrl,extraSource:{label:"सूर्यसिद्धान्त १२.७८–७९",url:"https://sa.wikisource.org/wiki/सूर्यसिद्धान्तः/अध्यायः_१२"},additionalSources:[ganeshMartandVaraSource,...(name==="रविवार"?[dantunSource]:[]),...(tulsiWeekdays.has(name)?[tulsiSource]:[]),...(name==="सोमवार"?[bilvaSource]:[])]};
  }
  if(kind==="yoga"){
    const i=yogaNames.indexOf(name);
    if(i<0)return null;
    const restriction=yogaAvoid.has(i)?"आरम्भ की "+yogaAvoid.get(i)+" घटी शुभ कर्म में त्याज्य बताई गई हैं। समय वास्तविक योगमान के ६० भाग मानकर निकाला जाता है।":i===18?"पूर्वार्ध त्याज्य बताया गया है।":[16,26].includes(i)?"सामान्य शुभ एवं मांगलिक आरम्भ में सम्पूर्ण नित्ययोग त्याज्य माना गया है। पुण्यकर्म के पृथक विधान लागू होते हैं।":null;
    const rows=[["अधिदेवता",yogaDeities[i]]];
    if(restriction)rows.push(["मुहूर्त-विचार",restriction]);
    else rows.push(["मुहूर्त-विचार",yogaAccepted(name)]);
    if([16,26].includes(i))rows.push(["तुलसी-दल चयन","व्यतीपात/वैधृति योग में तुलसी न तोड़ें।"]);
    return {rows,...([16,26].includes(i)?{caution:"नित्य व्यतीपात/वैधृति और महापात के गणितीय काल अलग हैं।"}:{}),source:"नारदपुराण, पूर्वभाग ५६.२११–२१५; मुहूर्त चिन्तामणि १.३४–३५।",url:naradaUrl,extraSource:{label:"मुहूर्त चिन्तामणि १.३४–३५",url:muhurtaUrl},...([16,26].includes(i)?{additionalSources:[tulsiSource]}:{})};
  }
  if(kind==="karana"){
    const i=karanas.findIndex(r=>r[0]===name);
    if(i<0)return null;
    const row=karanas[i];
    return {rows:[["अधिदेवता",row[1]],["संज्ञा",i<7?"चर करण":"स्थिर करण"],["कर्म-विचार",row[2]],["गणना","सूर्य-चन्द्र के देशान्तर में ६° की वृद्धि का काल एक करण है। कुल ११ नाम — ७ चर, ४ स्थिर।"]],source:"बृहत्संहिता, करणगुणाध्याय ९९.१–५ (विकिस्रोत पाठ)।",url:brihatKaranaUrl,...(i<=6?{extraSource:{label:"नारदपुराण, पूर्वभाग ५६."+(i<6?"२२०":"२२१"),url:naradaUrl}}:{})};
  }
  if(kind === "bhadra"){
    return {
      rows:[
        ["क्या है?","विष्टि सात चर करणों में से एक है; इसी विष्टि करण को भद्रा भी कहते हैं। एक करण सूर्य-चन्द्र के देशान्तर-अन्तर में ६ अंश की वृद्धि का काल है। ‘भद्रा तिथि’ की संज्ञा और ‘भद्रा/विष्टि करण’ अलग विषय हैं।"],
        ["भद्रा वाली आठ तिथियाँ","शुक्ल चतुर्थी — उत्तरार्ध; शुक्ल अष्टमी — पूर्वार्ध; शुक्ल एकादशी — उत्तरार्ध; शुक्ल पूर्णिमा — पूर्वार्ध। कृष्ण तृतीया — उत्तरार्ध; कृष्ण सप्तमी — पूर्वार्ध; कृष्ण दशमी — उत्तरार्ध; कृष्ण चतुर्दशी — पूर्वार्ध।"],
        ["चन्द्र-निवास","चन्द्रमा की निरयण राशि मेष, वृषभ, मिथुन या वृश्चिक हो तो स्वर्ग; कन्या, तुला, धनु या मकर हो तो पाताल; कर्क, सिंह, कुम्भ या मीन हो तो मृत्युलोक। निवास-परिवर्तन भद्रा के बीच हो तो समयानुसार अलग खण्ड बनते हैं।"],
        ["दिन-रात्रि परिहार","उत्तरार्ध की भद्रा स्थानीय दिन में तथा पूर्वार्ध की भद्रा स्थानीय रात्रि में होने पर मुहूर्तचिन्तामणि १.४४ के अनुसार परिहार का विचार है। इसे हर कर्म की स्वतः अनुमति न समझें; पीयूषधारा की व्याख्या में अत्यावश्यकता और कर्म-क्षेत्र का विचार भी महत्त्वपूर्ण है।"],
        ["नारदपुराण के छह अंग","पूर्वभाग ५६.२२१–२२३ में क्रमशः मुख, गल, वक्ष, नाभि, कटि और पुच्छ के लिए ५, १, ११, ४, ६, ३ नाड़ी का उल्लेख है। ‘गल’ और ‘वक्ष’ मूल पाठ के नाम हैं।"],
        ["अंगों के परम्परागत फल","मुख — कार्यहानि; गल — मृत्यु-फल; वक्ष — निःस्वता/धन-हानि; नाभि — च्युति; कटि — उन्मत्तता; पुच्छ — ध्रुव जय। ये शास्त्रीय फल-वर्णन हैं, किसी व्यक्ति के जीवन में निश्चित घटना की भविष्यवाणी नहीं।"],
        ["काश्यप अंग-काल गणना","मुहूर्तचिन्तामणि की पीयूषधारा ३०-नाड़ी वाली काश्यप अंग-सारणी के लिए वास्तविक भद्रा-भोग कम या अधिक होने पर त्रैराशिक से अंगों की अवधि निकालती है। यह अंग-विभाग की गणना है, रत्नमाला के आठ प्रहरों का विकल्प नहीं।"],
        ["मंगलवार का उल्लेख","नारदपुराण ५६.२२१ में ‘विष्टिर्नेष्टा तु मङ्गले’ कहा गया है। यह विष्टि करण के मंगलवार-संबंधी निषेध का पाठ है; इसे बिना अलग प्रमाण पूरे मंगलवार के सभी कर्मों पर सार्वभौम निषेध न बनाएं।"],
        ["रत्नमाला — मुख एवं पुच्छ","मुहूर्तचिन्तामणि १.४३–४४ की तिथि-प्रहर सारणी: शुक्ल चतुर्थी ५/८; अष्टमी २/१; एकादशी ७/६; पूर्णिमा ४/३; कृष्ण तृतीया ८/७; सप्तमी ३/२; दशमी ६/५; चतुर्दशी १/४। प्रत्येक जोड़ी में पहला अंक मुख-प्रहर और दूसरा पुच्छ-प्रहर है। प्रहर तिथि के आरम्भ से गिने जाते हैं।"],
        ["रत्नमाला के समय-खंड","मुख नामित प्रहर की पहली ५ घटी और पुच्छ नामित प्रहर की अन्तिम ३ घटी है। पीयूषधारा के अनुसार पूरा निर्दिष्ट पुच्छ-खंड ‘समस्तकार्येषु’ शुभकर है; इसका अर्थ पूरी भद्रा को शुभ मानना नहीं है। आंशिक overlap का परिणाम मूल पाठ से निर्णीत नहीं है।"],
        ["प्रहर की अवधि — पाठ-सीमा","निर्णयसागर १९४५, पीयूषधारा, मुद्रित पृ. ३६–३७ में मुख-प्रहर की आरम्भिक ५ घटी, पुच्छ-प्रहर की अन्तिम ३ घटी और तिथि के आरम्भ से प्रहर-क्रम स्पष्ट है। करण आधी तिथि है; टीका भद्रा के प्रहर-क्रम को चार प्रहर आगे रखकर समझाती है, जिससे तिथि में आठ प्रहरों का क्रम बनता है। परन्तु इन पृष्ठों में छोटी-बड़ी वास्तविक तिथि के अनुसार मुख की ५ और पुच्छ की ३ घटी को बदलने का स्पष्ट अनुपात नहीं दिया गया। इसलिए अनुमानित घड़ी-समय नहीं निकाले जाते। काश्यप की ३०-नाड़ी अंग-सारणी का त्रैराशिक अलग पद्धति है; उसे रत्नमाला के ५/३ घटी-खंडों पर लागू न करें।"],
        ["स्रोत-भेद व उपयोग","नारदपुराण का अंग-नाम/फल, काश्यप की ३०-नाड़ी अंग-काल गणना और मुहूर्तचिन्तामणि/रत्नमाला की तिथि-प्रहर पद्धति अलग-अलग विषय हैं। दैनिक पंचांग में निवास और दिन-रात्रि की स्थिति सूचना के लिए है; विवाह, गृहप्रवेश, व्यापार या अन्य कर्म का पूर्ण मुहूर्त-निर्णय अलग नियमों और परम्पराओं के अनुसार किया जाता है।"]
      ],
      source:"मुहूर्तचिन्तामणि, शुभाशुभ प्रकरण १.४३–४५; पीयूषधारा, निर्णयसागर प्रेस, १९४५, मुद्रित पृ. ३५–३७; नारदपुराण, पूर्वभाग ५६.२२१–२२३।",
      url:"https://jainqq.org/pagetext/Muhurt_Chintamani/002342/51",
      extraSource:{label:"नारदपुराण, पूर्वभाग ५६.२२१–२२३",url:naradaUrl}
    };
  }
  if(kind === "tithi"){
    const i = name === "अमावस्या" ? 14 : tithis.indexOf(name);
    if(i < 0 || !["शुक्ल पक्ष","कृष्ण पक्ष"].includes(paksha) ||
      (name === "अमावस्या" && paksha !== "कृष्ण पक्ष") ||
      (name === "पूर्णिमा" && paksha !== "शुक्ल पक्ष")) return null;
    const k = i % 5;
    const quality = (paksha === "शुक्ल पक्ष" ? ["अशुभ","मध्यम","शुभ"] : ["शुभ","मध्यम","अधम"])[Math.floor(i/5)];
    const rows = [
      ["संज्ञा व अर्थ",tithiClasses[k] + " — " + tithiMeanings[k]],
      ["देवता",name === "अमावस्या" ? "पितर (बृहत्संहिता)" : tithiDeities[i]],
      ["पक्षगत मुहूर्त-विचार",quality],
      ["सिद्ध संयोग का वार",siddhaWeekdays[k]]
    ];
    if(name === "अमावस्या") rows.push(["विशेष","पितृकर्म का पृथक विधान है।"]);
    const nitya=tithiNityas[paksha==="शुक्ल पक्ष"?i:14-i];
    rows.push(["श्रीविद्या की तिथि-नित्या",nitya+" — श्रीविद्या परम्परा के दीक्षित साधक इस दिन इनकी आराधना करते हैं।"]);
    if(tithiFood[i]){
      // 27.21 introduces the prohibitions for Brahmins; 27.29 gives Hari-remembrance as a remedy, not an instruction to eat.
      // 27.35 says pañcadaśī (the fifteenth tithi); use the actual paksha-specific name.
      if(i===14)rows.push(["आहार-वर्ज्यता","ब्रह्मवैवर्तपुराण १.२७.३५ के अनुसार गृहस्थों के लिए "+name+" को मांस का सेवन निषिद्ध है। अगले श्लोक (१.२७.३६) में अन्य दिनों के प्रोक्षित मांस का पृथक उल्लेख है।"]);
      else rows.push(["आहार-वर्ज्यता",tithiFood[i]+" का सेवन निषिद्ध है।"+(i===1?" भूलवश सेवन हो जाए तो श्रीहरि का स्मरण करें।":"")]);
    }
    if(dantunTithis.has(i))rows.push(["दातुन-वर्ज्यता","दन्तकाष्ठ वर्जित।"]);
    const leafSources=[];
    if(tulsiTithis.has(name)){
      rows.push(["तुलसी-दल चयन","इस तिथि को तुलसी न तोड़ें।"]);
      leafSources.push(tulsiSource,...(name==="द्वादशी"?[padmaTulsiSource]:[]));
    }
    if(bilvaTithis.has(name)){
      rows.push(["बिल्वपत्र चयन","इस तिथि को बिल्वपत्र न तोड़ें।"]);
      leafSources.push(bilvaSource);
    }

    return {rows,additionalSources:[nityaNameSource,nityaOrderSource,...(tithiFood[i]?[foodSource]:[]),...(dantunTithis.has(i)?[dantunSource]:[]),...leafSources],source:"मुहूर्तचिन्तामणि, शुभाशुभ प्रकरण 2, 4।",url:"https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-1",...(name === "अमावस्या" ? {extraSource:{label:"अमावस्या — बृहत्संहिता 99.2।",url:"https://vedicpupil.in/hi/library/books/brihat-samhita/chapter-99"}} : {})};
  }
  if(kind === "nakshatra"){
    const star = stars.find(s=>s[0]===name);
    if(!star) return null;
    const [nature,work,verse] = starGroups[star[2]];
    const i=stars.indexOf(star);
    const face=faceGroups.find(group=>group.indices.includes(i));
    const janma=getJanmaNakshatraProfile(i);
    const counts=[3,3,6,5,3,1,4,3,5,5,2,2,5,1,1,4,4,3,11,2,2,3,4,100,2,2,32];
    const shapes=["अश्वमुख","योनि","क्षुर","शकट","मृगमुख","मणि","गृह","बाण","चक्र","सभा भवन","मंच","शय्या","हस्त","मोती","प्रवाल","तोरण","बलि","कुण्डल","सिंहपुच्छ","गजदन्त","मंच","तीन पदचिह्न","मर्दल","वृत्त","मंच","युग्म","मर्दल"];
    return {rows:[["देवता",star[1]],["संज्ञा व अर्थ",star[2] + " — " + nature],["पारंपरिक आकृति",shapes[i]],["पारंपरिक तारा संख्या",String(counts[i])],["मुख-संज्ञा",face.name+" — "+face.work],["कर्म-विचार",work],["समान संज्ञा वाला वार",sameClassVara[star[2]]],...(janma?[["जन्मफल (परंपरागत)",janma.short]]:[])],additionalSources:[faceSource,ganeshMartandNakshatraSource,...(janma?[{label:"जन्मफल — "+janma.source,url:janma.url},{label:"विस्तृत जन्मफल, नामाक्षर एवं हिन्दू नाम देखें",url:"https://ourhindudharm.blogspot.com/p/janma-nakshatra.html?nakshatra="+(i+1)+"#jnProfileCard"}]:[])],extraSource:{label:"मुहूर्त चिन्तामणि, नक्षत्र प्रकरण ५७–५९; विवाह प्रकरण ४९–५१ (विष घटी)",url:"https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/muhUrtachintAmaNiH/"},source:"बृहत्संहिता, नक्षत्रकर्मगुण 98.4–5, 98."+verse+"।",url:"https://vedicpupil.in/hi/library/books/brihat-samhita/chapter-98"};
  }
  return null;
}
