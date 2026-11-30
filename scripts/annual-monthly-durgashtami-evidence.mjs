// Ordinary monthly Shukla Ashtami only. Dharmasindhu I, uddesha 14
// and Nirnayasindhu I, Ashtami: Shukla Ashtami para. Do not import
// Navaratri-specific or other Ashtami rite rules. The six-ghati general
// morning-vedha interval is used conservatively as a review guard,
// not asserted as the final special threshold for monthly Durgashtami.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const ms=Date.parse,minute=60000,guard=144*minute;
export function selectMonthlyDurgashtamiCycle(c,byDate){
 const cycleStart=c.windows[0]?.start??null,cycleEnd=c.windows.at(-1)?.end??null;
 const cycleId=cycleStart&&cycleEnd?cycleStart+"/"+cycleEnd:null;
 const valid=!!cycleId&&["regular","adhika"].includes(c.monthKind);
 const evaluations=c.windows.map(w=>{
  const d=byDate.get(w.date),rise=ms(d?.sunrise),set=ms(d?.sunset),start=ms(w.start),end=ms(w.end);
  if(!(rise<set&&start<end&&rise<=start))return null;
  const daylightMs=Math.max(0,Math.min(end,set)-start);
  return {date:w.date,atSunrise:start===rise,daylightMs,sunriseRemainingMs:start===rise?end-rise:null};
 });
 const sunriseDates=evaluations.filter(e=>e?.atSunrise).map(e=>e.date);
 const daytimeDates=evaluations.filter(e=>e?.daylightMs>0).map(e=>e.date);
 let selectedDate=null,reason=c.reason??"incomplete-or-unconfirmed-cycle",candidateDates=[];
 if(valid&&evaluations.every(Boolean)){
  const sunriseRows=evaluations.filter(e=>e.atSunrise);
  if(sunriseRows.length===1&&sunriseRows[0].sunriseRemainingMs>guard+minute){
   selectedDate=sunriseRows[0].date;reason="unique-sunrise-without-short-morning-vedha";
  }else if(!sunriseRows.length&&c.windows.length===1&&daytimeDates.length===1){
   // Entire Ashtami lies in one complete local sunrise-to-sunrise day.
   // No other day can be the fasting day; keep this explicit basis.
   selectedDate=daytimeDates[0];reason="kshaya-only-local-day-with-daylight";
  }else if(sunriseRows.length>1){
   reason="vriddhi-para-vs-full-day-precedence-review";
  }else if(sunriseRows.length===1){
   reason="short-sunrise-morning-vedha-precedence-review";
  }else reason="no-unique-daylight-or-sunrise-review";
  candidateDates=selectedDate?[selectedDate]:[...new Set([...sunriseDates,...daytimeDates])].sort();
 }
 return {...c,cycleId,cycleStart,cycleEnd,evaluations,sunriseDates,daytimeDates,candidateDates,selectedDate,
  selectionBasis:selectedDate?(reason.startsWith("kshaya")?"single-complete-kshaya-day-review":"dharmasindhu-shukla-ashtami-para-conservative-review"):null,
  status:selectedDate?"date-selected-needs-source-approval":"manual-review",reason,publishable:false};
}
export function reviewAnnualMonthlyDurgashtami(annual){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 return reviewTithiWindowCycles(days,months.map(m=>["monthly-durgashtami",m,7]),(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day")
  .map(c=>selectMonthlyDurgashtamiCycle(c,byDate)).sort((a,b)=>a.firstEvidenceDate.localeCompare(b.firstEvidenceDate));
}
export function monthlyDurgashtamiCatalogueComponent(event,title,cycles){
 if(!["मासिक दुर्गाष्टमी","अधिक मासिक दुर्गाष्टमी"].includes(title))return null;
 const match=String(event.hinduTithi??"").match(/^(अधिक )?(\S+) शुक्ल (?:अष्टमी|सप्तमी\s*\/\s*अष्टमी(?: व्याप्ति)?)(?:$|[ ;/])/);
 if(!match||!months.includes(match[2])||(title.startsWith("अधिक ")&&!match[1]))return null;
 const occurrences=cycles.filter(c=>c.month===match[2]&&c.monthKind===(match[1]?"adhika":"regular"));
 const sourceMatches=occurrences.filter(c=>c.windows.some(w=>w.date===event.date));
 const chosen=occurrences.length===1?occurrences[0]:sourceMatches.length===1?sourceMatches[0]:null;
 return {title,ruleId:"monthly-durgashtami-shukla-para-review",occurrences,
  selectedCycleId:chosen?.cycleId??null,selectedDate:chosen?.selectedDate??null,
  selectionBasis:chosen?.selectionBasis??null,status:chosen?.selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false};
}
