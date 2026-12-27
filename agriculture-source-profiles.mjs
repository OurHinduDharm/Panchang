// Source-specific rule primitives. No automatic union/intersection of texts.
// Panchang indices: lunar nakshatra 0..26, tithi 0..29, weekday 0..6.
// Lagna 1..12. Hala input uses an EXPLICIT sequence, not a guessed Abhijit arc.
const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const requireIndex=(v,a,b,name)=>{if(!integer(v,a,b))throw new RangeError(name);return v};
const mod=(v,n)=>(v%n+n)%n;
const includes=(a,v)=>a.includes(v);
const sources=Object.freeze({
 kpPlough:"Krishi Parashara 121–129",
 kpSeed:"Krishi Parashara 168–176",
 agniSeed:"Agni Purana 121.48cd–49ab (Indragni compound reading)",
 agniHindiSeed:"Agni Purana 121.48cd–49ab (selected Hindi translation)",
 mcSeed:"Muhurta Chintamani 2.29 + Piyushadhara",
 mcTransplant:"Muhurta Chintamani 2.32 + Piyushadhara (Nirnayasagar 1945, p.75)",
 bsTree:"Brihat Samhita 54.31 (55.31 in some editions)",
 mcHarvest:"Muhurta Chintamani 2.31 + Piyushadhara (Nirnayasagar 1945, p.74)",
 mcThresh:"Muhurta Chintamani 2.32 + Piyushadhara (Nirnayasagar 1945, p.75)",
 mcStorage:"Muhurta Chintamani 2.33 + Piyushadhara (Nirnayasagar 1945, p.75)",
 kpHarvest:"Krishi Parashara (Pandey 2002) 132",
 kpMushti:"Krishi Parashara (Pandey 2002) 133 — Hindi translation reads bhadre as Vishti/Bhadra",
 kpStorage:"Krishi Parashara (Pandey 2002) 161–162"
});
const rules={
 kpPlough:{nak:[3,4,6,7,11,12,14,18,20,21,25],week:[1,3,4,5],badWeek:[0,2,6],tithi:[2,3,5,7,10,11,13],badTithi:[1,4,6,8,9,12,14],badAmavasya:true,lagna:[2,3,6,8,9,12],badLagna:[1,4,5,7,10,11]},
 kpSeed:{nak:[3,4,9,11,12,16,17,18,20,25,26],badWeek:[2,6],badTithi:[4,9,14],pending:["season-grade","waning-moon-definition","ambuvachi-variant"]},
 agniSeed:{nak:[3,11,12,15,16,20,25,26],badWeek:[2,6],pending:["tithi-scope","personal-tara-chandra"]},
 agniHindiSeed:{nak:[2,3,11,12,16,17,20,25,26],badWeek:[2,6],pending:["tithi-scope","personal-tara-chandra"]},
 mcSeed:{nak:[0,3,4,7,9,11,12,13,14,16,18,20,22,25,26],badWeek:[2],pending:["phani","lagna-purity","ardra-first-pada"]},
 mcTransplant:{nak:[3,11,15,18,23,24],badWeek:[2,6]},
 bsTree:{nak:[0,3,4,7,11,12,13,15,16,18,20,21,25,26]},
 // MC 2.31: mature grain, 19 stars; Saturn/Mars and Rikta excluded; fixed ascendant.
 mcHarvest:{nak:[1,2,4,5,7,8,9,11,12,13,14,17,18,19,20,21,22,24,25],badWeek:[2,6],badTithi:[4,9,14],lagna:[2,5,8,11]},
 // MC 2.32a: nine stars for threshing/dehusking. No independent weekday, tithi or lagna condition is stated here.
 mcThresh:{nak:[3,9,10,11,16,17,18,21,26]},
 // MC 2.33: grain storage, not grain lending (dhanyavriddhi).
 // Nirnayasagar 1945, Piyushadhara p.75: the commentary identifies ten excluded
 // stars and explicitly says the remaining seventeen (saptadashasu), despite
 // the verse text reading shodashasu (sixteen). The public profile follows the gloss.
 mcStorage:{nak:[0,3,4,6,7,11,12,13,14,16,18,20,21,22,23,25,26],badNak:[1,2,5,8,9,10,15,17,19,24],week:[1,3,4,5],lagna:[2,3,5,6,8,9,10,11,12],badLagna:[1,4,7]},
 // KP Pandey 2002, Krishikhanda 132: grain cutting nakshatras only.
 kpHarvest:{nak:[4,5,7,9,11,12,14,18,20,21,25]},
 // KP Pandey 2002, Krishikhanda 133: first handful, not ordinary harvest.
 // "Bhadre" is read as Vishti/Bhadra per this edition's Hindi translation.
 // Zero-based half-tithi indices 6,13,...,55 are the recurring Vishti karanas.
 // Yoga 16 = Vyatipata; yoga 26 = Vaidhriti.
 kpMushti:{badWeek:[2,3,6],badTithi:[4,9,14],badYoga:[16,26],badKarana:[6,13,20,27,34,41,48,55],prohibitionOnly:true},
 // KP 161–162: storage; eighth-house malefic-free condition is not yet
 // represented by the present interval evaluator, so this remains partial.
 kpStorage:{nak:[1,3,6,7,9,11,12,18,20,21,22,23,25,26],week:[1,4,5],lagna:[12],pending:["eighth-house-malefic-free"]}
};
export const agricultureSourceIds=Object.freeze(Object.keys(rules));
export function agricultureSourceFields(id){
 if(!Object.hasOwn(rules,id))throw new RangeError("Unknown source");
 const r=rules[id],fields=[];
 if(r.nak)fields.push("nakshatras");
 if(r.tithi||r.badTithi||r.badAmavasya)fields.push("tithis");
 if(r.lagna||r.badLagna)fields.push("lagnas");
 if(r.badYoga)fields.push("yogas");
 if(r.badKarana)fields.push("karanaHalves");
 return fields;
}
/** Evaluate only the cited subset, never a final verdict with pending criteria. */
export function evaluateAgricultureSource(id,{nakshatra,weekday,tithi=null,lagna=null,yoga=null,karanaHalf=null}={}){
 if(!Object.hasOwn(rules,id))throw new RangeError("Unknown source");
 const r=rules[id];
 if(r.nak)requireIndex(nakshatra,0,26,"nakshatra");
 requireIndex(weekday,0,6,"weekday");
 if(tithi!==null)requireIndex(tithi,0,29,"tithi");
 if(lagna!==null)requireIndex(lagna,1,12,"lagna");
 if(yoga!==null)requireIndex(yoga,0,26,"yoga");
 if(karanaHalf!==null)requireIndex(karanaHalf,0,59,"karana half");
 const phase=tithi===null?null:tithi%15+1;
 const prohibited=[],notPrescribed=[],missing=[];
 if(r.badWeek?.includes(weekday))prohibited.push("weekday");
 if(r.week&&!r.week.includes(weekday)&&!prohibited.includes("weekday"))notPrescribed.push("weekday");
 if(r.nak){
  if(r.badNak?.includes(nakshatra))prohibited.push("nakshatra");
  else if(!r.nak.includes(nakshatra))notPrescribed.push("nakshatra");
 }
 if(r.badTithi||r.tithi||r.badAmavasya){
  if(tithi===null)missing.push("tithi");
  else if(r.badTithi?.includes(phase)||r.badAmavasya&&tithi===29)prohibited.push("tithi");
  else if(r.tithi&&!r.tithi.includes(phase))notPrescribed.push("tithi");
 }
 if(r.lagna){
  if(lagna===null)missing.push("lagna");
  else if(r.badLagna?.includes(lagna))prohibited.push("lagna");
  else if(!r.lagna.includes(lagna))notPrescribed.push("lagna");
 }
 if(r.badYoga){
  if(yoga===null)missing.push("yoga");
  else if(r.badYoga.includes(yoga))prohibited.push("yoga");
 }
 if(r.badKarana){
  if(karanaHalf===null)missing.push("karana");
  else if(r.badKarana.includes(karanaHalf))prohibited.push("karana");
 }
 const pending=[...(r.pending||[])];
 const status=prohibited.length?"prohibited":r.prohibitionOnly?(missing.length?"incomplete":"not-specified"):notPrescribed.length?"not-specified":missing.length||pending.length?"incomplete":"prescribed";
 return {source:sources[id],status,prohibited,notPrescribed,missing,pending};
}
// Piyushadhara printed pp 72–73 (digital 88–89): Rahu nakshatra is #1.
export function phaniChakra(rahuNakshatra,moonNakshatra){
 requireIndex(rahuNakshatra,0,26,"Rahu nakshatra");requireIndex(moonNakshatra,0,26,"Moon nakshatra");
 const position=mod(moonNakshatra-rahuNakshatra,27)+1;
 return {position,auspicious:includes([9,10,11,13,14,15,17,18,19,21,22,23],position)};
}
// 27-mode: 0..26. 28-mode: 0..20 Uttarashada; 21 Abhijit; 22 Shravana ... 27 Revati.
// Do not convert 28-mode to 27-mode with modulus. Provider of 28-index must
// define solar/lunar Abhijit membership and verify transition times separately.
export function halaChakra({sunIndex,moonIndex,mode}={}){
 const n=mode==="piyushadhara-28"?28:mode==="kashyapa-27"?27:0;
 if(!n)throw new RangeError("Explicit source mode required");
 requireIndex(sunIndex,0,n-1,"Sun nakshatra");requireIndex(moonIndex,0,n-1,"Moon nakshatra");
 const start=mod(sunIndex-1,n),position=mod(moonIndex-start,n)+1;
 return {mode,start,position,auspicious:(position>=4&&position<=11)||(position>=21&&position<=n)};
}
