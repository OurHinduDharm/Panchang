// Only sayings with explicit, computable Panchang conditions are selectable.
// Traditional attribution is recorded separately from proof of individual authorship.
import {getWeekdayForIsoDate} from "./location-timezone.mjs";
export const folkProfiles=Object.freeze({
 folkBhado:Object.freeze({
  title:"भादों की छठ और अनुराधा — अन्न की बुवाई",
  source:"प्रचलित लोकपाठ; देवनारायण द्विवेदी (2006) के उपलब्ध ऑनलाइन अंश में केवल अर्थ-संबंधी संकेत मिला, पूरा मूल पाठ अप्रमाणित।",
  fields:Object.freeze(["tithis","nakshatras"]),
  originalText:"भादों की छठ चांदनी, जो अनुराधा होय। ऊबड़ खाबड़ बोय दे, अन्न घनेरा होय।।",
  meaning:"भाद्रपद शुक्ल षष्ठी के दिन चन्द्रमा अनुराधा नक्षत्र में हो तो इसे अन्न की बुवाई के लिए लोक-परम्परा का अनुकूल संकेत माना गया है।",
  sourceRecord:Object.freeze({work:"घाघ और भड्डरी की कहावतें",compiler:"देवनारायण द्विवेदी",publisher:"डायमंड पॉकेट बुक्स",year:2006,printedPage:null,digitalLocator:"ऑनलाइन अंश में अर्थ का आंशिक संकेत; पूरा मूल पाठ और मुद्रित पृष्ठ अप्रमाणित",url:"https://prayog.pustak.org/index.php/books/bookdetails/3731",textVerification:"MEANING_ONLY_EXCERPT",attribution:"परम्परागत घाघ–भड्डरी संग्रह",attributionStatus:"INDIVIDUAL_AUTHORSHIP_UNPROVEN"}),
  panchangBasis:Object.freeze({type:"lunar-conjunction",masa:5,tithi:5,nakshatra:16})
 }),
 folkAkshaya:Object.freeze({
  title:"अक्षय तृतीया और गुरुवार — अन्नोत्पत्ति का लोकमत",
  source:"देवनारायण द्विवेदी सम्पादित ‘घाघ और भड्डरी की कहावतें’ (2006) के ऑनलाइन अंश में पाठ-भेद सहित उपलब्ध।",
  fields:Object.freeze(["tithis"]),
  originalText:"अखै तीज तिथि के दिना, गुरु होवे संजूत। तो भाखै यों भड्डरी, निपजै नाज बहुत।।",
  meaning:"वैशाख शुक्ल तृतीया (अक्षय तृतीया) गुरुवार को पड़े तो इसे अन्न की अच्छी उपज का पारम्परिक लोक-संकेत कहा गया है। गणना वैशाख मास, शुक्ल तृतीया और गुरुवार का संयोग जाँचती है।",
  sourceRecord:Object.freeze({work:"घाघ और भड्डरी की कहावतें",compiler:"देवनारायण द्विवेदी",publisher:"डायमंड पॉकेट बुक्स",year:2006,printedPage:null,digitalLocator:"ऑनलाइन अंश — पाठ-भेद ‘संजूत’",url:"https://prayog.pustak.org/index.php/books/bookdetails/3731",textVerification:"VARIANT_TEXT_VERIFIED",attribution:"भड्डरी के नाम से परम्परागत संग्रह",attributionStatus:"INDIVIDUAL_AUTHORSHIP_UNPROVEN"}),
  panchangBasis:Object.freeze({type:"lunar-weekday",masa:1,tithi:2,weekday:4})
 }),
 folkKanyaMeena:Object.freeze({
  title:"कन्या और मीन संक्रान्ति — धान एवं जौ की कटाई",
  source:"प्रचलित लोकपाठ (द्वितीयक लोक-स्रोत); देवनारायण द्विवेदी (2006) के उपलब्ध ऑनलाइन अंशों में इसकी उपस्थिति अप्रमाणित।",
  fields:Object.freeze(["sunSigns"]),
  originalText:"कन्या धान मीनै जौ। जहाँ चाहै तहँवै लौ।।",
  meaning:"कन्या राशि में सूर्य रहने के समय धान और मीन राशि में सूर्य रहने के समय जौ की कटाई का लोक-संकेत दिया गया है। गणना सूर्य की निरयन राशि के दिन के भीतर आने वाले समय को दिखाती है।",
  sourceRecord:Object.freeze({work:"घाघ और भड्डरी की कहावतें",compiler:"देवनारायण द्विवेदी",publisher:"डायमंड पॉकेट बुक्स",year:2006,printedPage:null,digitalLocator:"उपलब्ध ऑनलाइन अंशों में प्राप्त नहीं; पूरा पाठ और मुद्रित पृष्ठ अप्रमाणित",url:"https://prayog.pustak.org/index.php/books/bookdetails/3731",textVerification:"NOT_FOUND_IN_AVAILABLE_EXCERPTS",attribution:"परम्परागत घाघ–भड्डरी संग्रह",attributionStatus:"INDIVIDUAL_AUTHORSHIP_UNPROVEN"}),
  panchangBasis:Object.freeze({type:"solar-sign",signs:Object.freeze([5,11])})
 })
});
function pieces(rows,start,end,size){
 if(!Array.isArray(rows)||!rows.length)return false;
 let cursor=start;
 for(const row of rows){
  if(row?.start!==cursor||!Number.isSafeInteger(row.end)||row.end<=cursor||!Number.isInteger(row.index)||row.index<0||row.index>=size)return false;
  cursor=row.end;
 }
 return cursor===end;
}
export function folkDay({activity,date,sunrise,sunset,intervals,masa}){
 const profile=folkProfiles[activity],basis=profile?.panchangBasis;
 if(!profile||typeof date!=="string"||!Number.isSafeInteger(sunrise)||!Number.isSafeInteger(sunset)||sunrise>=sunset||!intervals)return null;
 const windows=[],result={status:"calculated",sunrise,sunset,windows,prohibited:[]};
 if(basis.type==="lunar-conjunction"){
  const {tithis,nakshatras}=intervals;
  if(!pieces(tithis,sunrise,sunset,30)||!pieces(nakshatras,sunrise,sunset,27)||!Number.isInteger(masa?.index)||typeof masa.isAdhika!=="boolean")return null;
  if(masa.index!==basis.masa||masa.isAdhika)return result;
  for(const t of tithis)for(const n of nakshatras){
   const start=Math.max(t.start,n.start),end=Math.min(t.end,n.end);
   if(t.index===basis.tithi&&n.index===basis.nakshatra&&start<end)windows.push({start,end,tithi:t.index,nakshatra:n.index,masaIndex:masa.index});
  }
  return result;
 }
 if(basis.type==="lunar-weekday"){
  const {tithis}=intervals;
  if(!pieces(tithis,sunrise,sunset,30)||!Number.isInteger(masa?.index)||typeof masa.isAdhika!=="boolean")return null;
  if(masa.index!==basis.masa||masa.isAdhika||getWeekdayForIsoDate(date)!==basis.weekday)return result;
  for(const t of tithis)if(t.index===basis.tithi)windows.push({start:t.start,end:t.end,tithi:t.index,weekday:basis.weekday,masaIndex:masa.index});
  return result;
 }
 if(basis.type==="solar-sign"){
  const {sunSigns}=intervals;
  if(!pieces(sunSigns,sunrise,sunset,12))return null;
  for(const row of sunSigns)if(basis.signs.includes(row.index))windows.push({start:row.start,end:row.end,solarSign:row.index,crop:row.index===5?"धान":"जौ"});
  return result;
 }
 return null;
}
