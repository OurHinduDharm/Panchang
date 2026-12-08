// Offline monthly Purnima review. General Purnima and fasting are different rites.
// Dharmasindhu, first pariccheda uddesha 21: general Purnima is para,
// excluding specific rites. Drik Panchang explicitly uses the preceding
// Chaturdashi day for fasting if Purnima begins by the end of Madhyahna.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,uniqueCompleteSunriseDay} from "../festival-tithi-partitions.mjs";
const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
// Explicit catalogue ownership for the four existing north-Indian
// Purnima cards. No independent occurrence is added for the same rite.
// Adhika Purnima and fasting keep their separate content identities.
const regularPurnimaCards=Object.freeze({
 "अधिक ज्येष्ठ":{key:"ज्येष्ठ अधिक पूर्णिमा",title:"ज्येष्ठ अधिक पूर्णिमा"},
 "चैत्र":{key:"श्री हनुमान जयंती चैत्र पूर्णिमा",title:"श्री हनुमान जयंती / चैत्र पूर्णिमा"},
 "वैशाख":{key:"वैशाख पूर्णिमा बुद्ध पूर्णिमा",title:"वैशाख पूर्णिमा / बुद्ध पूर्णिमा"},
 "आषाढ़":{key:"आषाढ़ पूर्णिमा गुरु पूर्णिमा",title:"आषाढ़ पूर्णिमा / गुरु पूर्णिमा"},
 "आश्विन":{key:"आश्विन पूर्णिमा वाल्मीकि जयंती एवं मीराबाई जयंती",title:"आश्विन पूर्णिमा / वाल्मीकि जयंती एवं मीराबाई जयंती"}
});
export function generalPurnimaCard(month){
 return regularPurnimaCards[month]??{key:month+" पूर्णिमा",title:month+" पूर्णिमा"};
}
const ms=Date.parse;
export function selectPurnimaCycle(c,byDate){
 const cycleStart=c.windows[0]?.start??null,cycleEnd=c.windows.at(-1)?.end??null;
 const cycleId=cycleStart&&cycleEnd?cycleStart+"/"+cycleEnd:null;
 const sunriseDates=[...new Set(c.windows.filter(w=>ms(w.start)===ms(byDate.get(w.date)?.sunrise)).map(w=>w.date))];
 const valid=!!cycleId&&["regular","adhika"].includes(c.monthKind);
 const fullDay=valid&&sunriseDates.length===2?uniqueCompleteSunriseDay(c.windows,byDate):null;
 // A skipped tithi lies completely inside one local sunrise partition.
 // Require complete Madhyahna with a minute safety margin, not merely
 // the civil date of a UTC timestamp or a clipped annual boundary.
 const part=c.windows[0],day=byDate.get(part?.date);
 const rise=ms(day?.sunrise),set=ms(day?.sunset),next=ms(day?.nextSunrise);
 const start=ms(cycleStart),end=ms(cycleEnd);
 const skipped=valid&&sunriseDates.length===0&&c.windows.length===1&&
   rise<set&&set<next&&rise+60000<start&&
   start+60000<rise+(set-rise)*2/5&&rise+(set-rise)*3/5+60000<end&&end+60000<next
   ?part.date:null;
 const generalDate=valid&&sunriseDates.length===1?sunriseDates[0]:fullDay??skipped;
 let fastingDate=null,fastingReason="sunrise-precedence-or-incomplete-cycle-review",madhyahnaEnd=null;
 if(generalDate){
  const first=c.windows[0].date,day=byDate.get(first);
  if(first===generalDate){
   fastingDate=generalDate;fastingReason=skipped?"purnima-kshaya-full-madhyahna":"same-day-unique-sunrise";
  }else if(ms(generalDate)-ms(first)===86400000&&ms(day?.sunrise)<ms(day?.sunset)){
   const cutoff=ms(day.sunrise)+(ms(day.sunset)-ms(day.sunrise))*3/5;
   madhyahnaEnd=new Date(Math.floor(cutoff)).toISOString();
   // The annual scanner is not reliable to sub-minute precision.
   // Hold near-cutoff cases instead of asserting a false exact tie.
   if(Math.abs(ms(cycleStart)-cutoff)<=60000)fastingReason="madhyahna-boundary-refinement-required";
   else if(ms(cycleStart)<cutoff){fastingDate=first;fastingReason="purnima-begins-before-madhyahna-end";}
   else {fastingDate=generalDate;fastingReason="chaturdashi-persists-beyond-madhyahna";}
  }
 }
 return {...c,cycleId,cycleStart,cycleEnd,sunriseDates,generalDate,fastingDate,madhyahnaEnd,fastingReason,
  generalReason:skipped?"purnima-kshaya-full-madhyahna":fullDay?"unique-complete-sunrise-day":generalDate?"unique-purnima-sunrise":"sunrise-precedence-or-incomplete-cycle-review",
  selectedDate:null,publishable:false,status:"review-only-not-approved"};
}
export function reviewAnnualPurnima(annual){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 return reviewTithiWindowCycles(days,months.map(m=>["purnima",m,14]),(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day")
  .map(c=>selectPurnimaCycle(c,byDate)).sort((a,b)=>a.firstEvidenceDate.localeCompare(b.firstEvidenceDate));
}
export function purnimaCatalogueComponent(event,title,cycles){
 const match=String(event.hinduTithi??"").match(/^(अधिक )?(\S+) शुक्ल (?:पूर्णिमा|चतुर्दशी\s*\/\s*पूर्णिमा व्याप्ति)(?:$|[ ;/])/);
 if(!match||!months.includes(match[2]))return null;
 const prefix=(match[1]??"")+match[2]+" पूर्णिमा";
 if(title!==prefix&&title!==prefix+" व्रत")return null;
 const fasting=title.endsWith(" व्रत");
 const occurrences=cycles.filter(c=>c.month===match[2]&&c.monthKind===(match[1]?"adhika":"regular"));
 // Multiple same-name cycles remain in the independent annual series.
 // A same-year source card may identify its cycle by actual membership.
 const sourceMatches=occurrences.filter(c=>c.windows.some(w=>w.date===event.date));
 const chosen=occurrences.length===1?occurrences[0]:sourceMatches.length===1?sourceMatches[0]:null;
 const selectedDate=chosen?.[fasting?"fastingDate":"generalDate"]??null;
 return {title,ruleId:fasting?"purnima-vrat-madhyahna-review":"purnima-general-udaya-review",
  occurrences,selectedCycleId:chosen?.cycleId??null,selectedDate,
  selectionBasis:selectedDate?(fasting?"drik-purnima-vrat-madhyahna":chosen.generalReason):null,
  status:selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false};
}
