// Only sayings with an explicit, calculable Panchang condition are selectable.
// A collection's traditional attribution is not proof of individual authorship.
export const folkProfiles=Object.freeze({
 folkBhado:Object.freeze({
  title:"भादों की छठ पर अन्न की बुवाई",
  source:"देवनारायण द्विवेदी के 2006 संग्रह में प्रकाशित पाठ; भाद्रपद शुक्ल षष्ठी और चन्द्र अनुराधा का संयोग।",
  fields:Object.freeze(["tithis","nakshatras"]),
  originalText:"भादों की छठ चांदनी, जो अनुराधा होय। ऊबड़ खाबड़ बोय दे, अन्न घनेरा होय।।",
  meaning:"संग्रह की व्याख्या के अनुसार भादो सुदी छठ को अनुराधा नक्षत्र पड़े तो उस दिन बुवाई का लोक-संकेत है।",
  sourceRecord:Object.freeze({
   work:"घाघ और भड्डरी की कहावतें",
   compiler:"देवनारायण द्विवेदी",
   publisher:"डायमंड पॉकेट बुक्स",
   year:2006,
   extentPages:95,
   isbn:"81-288-1368-4",
   printedPage:null,
   digitalLocator:"पुस्तक के ऑनलाइन अंश — ‘सुकाल’, ‘भादों की छठ’",
   url:"https://prayog.pustak.org/index.php/books/bookdetails/3731",
   textVerification:"ONLINE_EXCERPT_VERIFIED",
   attribution:"परम्परागत घाघ–भड्डरी संग्रह",
   attributionStatus:"INDIVIDUAL_AUTHORSHIP_UNPROVEN"
  }),
  panchangBasis:Object.freeze({
   month:"lunar-bhadrapada",
   tithi:"shukla-shashthi",
   nakshatra:"moon-anuradha"
  })
 })
});
function pieces(rows,start,end,size){
 if(!Array.isArray(rows)||!rows.length)return false;
 let cursor=start;
 for(const row of rows){
  if(row?.start!==cursor||!Number.isSafeInteger(row.end)||row.end<=cursor||
     !Number.isInteger(row.index)||row.index<0||row.index>=size)return false;
  cursor=row.end;
 }
 return cursor===end;
}
export function folkDay({activity,sunrise,sunset,intervals,masa}){
 if(!Object.hasOwn(folkProfiles,activity)||!Number.isSafeInteger(sunrise)||
    !Number.isSafeInteger(sunset)||sunrise>=sunset||!intervals)return null;
 const {tithis,nakshatras}=intervals;
 if(!pieces(tithis,sunrise,sunset,30)||!pieces(nakshatras,sunrise,sunset,27))return null;
 const windows=[],result={status:"calculated",sunrise,sunset,windows,prohibited:[]};
 if(!tithis.some(t=>t.index===5))return result;
 // A daylight Shukla Shashthi cannot span a lunar month boundary.
 if(!Number.isInteger(masa?.index)||masa.index<0||masa.index>11||typeof masa.isAdhika!=="boolean")return null;
 if(masa.index!==5||masa.isAdhika)return result;
 for(const t of tithis)for(const n of nakshatras){
  const start=Math.max(t.start,n.start),end=Math.min(t.end,n.end);
  if(t.index===5&&n.index===16&&start<end)windows.push({start,end,tithi:5,nakshatra:16});
 }
 return result;
}
