// Monthly Skanda fasting: Dharmasindhu first pariccheda uddesha 11–12;
// explicit daylight conjunction policy documented by Drik Panchang.
// Complete astronomical cycles, not source Gregorian dates, drive selection.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,uniqueCompleteSunriseDay} from "../festival-tithi-partitions.mjs";
const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const ms=Date.parse;
const minute=60000;
export function selectMonthlySkandaCycle(c,byDate){
 const cycleStart=c.windows[0]?.start??null,cycleEnd=c.windows.at(-1)?.end??null;
 const cycleId=cycleStart&&cycleEnd?cycleStart+"/"+cycleEnd:null;
 const valid=!!cycleId&&["regular","adhika"].includes(c.monthKind);
 const sunriseDates=[...new Set(c.windows.filter(w=>ms(w.start)===ms(byDate.get(w.date)?.sunrise)).map(w=>w.date))];
 let selectedDate=null,reason="incomplete-or-unconfirmed-cycle";
 if(valid){
  const first=c.windows[0],day=byDate.get(first.date),start=ms(cycleStart);
  const rise=ms(day?.sunrise),set=ms(day?.sunset);
  if(rise<set&&Number.isFinite(start)){
   // A real consecutive Panchami -> Shashthi boundary, not just a noon label.
   const preceding=(day.tithis??[]).some(t=>t.index===4&&ms(t.endTime)===start&&ms(t.startTime)<start);
   const nearBoundary=Math.abs(start-rise)<=minute||Math.abs(start-set)<=minute;
   if(nearBoundary)reason="sunrise-sunset-boundary-refinement-required";
   else if(rise<start&&start<set){
    if(preceding){selectedDate=first.date;reason="daylight-panchami-shashthi-conjunction";}
    else reason="missing-panchami-transition-evidence";
   }else if(sunriseDates.length===1){selectedDate=sunriseDates[0];reason="unique-shashthi-sunrise-no-daylight-conjunction";}
   else if(sunriseDates.length===2&&uniqueCompleteSunriseDay(c.windows,byDate)){
    selectedDate=uniqueCompleteSunriseDay(c.windows,byDate);reason="unique-complete-shashthi-sunrise-day";
   }else reason="absent-or-multiple-shashthi-sunrises";
  }
 }
 return {...c,cycleId,cycleStart,cycleEnd,sunriseDates,selectedDate,
  selectionBasis:selectedDate?"skanda-panchami-shashthi-daylight-policy":null,
  status:selectedDate?"date-selected-needs-source-approval":"manual-review",reason,publishable:false};
}
export function reviewAnnualMonthlySkanda(annual){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 return reviewTithiWindowCycles(days,months.map(m=>["monthly-skanda-shashthi",m,5]),(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day")
  .map(c=>selectMonthlySkandaCycle(c,byDate)).sort((a,b)=>a.firstEvidenceDate.localeCompare(b.firstEvidenceDate));
}
export function monthlySkandaCatalogueComponent(event,title,cycles){
 if(!["मासिक स्कन्द षष्ठी","अधिक मासिक स्कन्द षष्ठी"].includes(title))return null;
 const match=String(event.hinduTithi??"").match(/^(अधिक )?(\S+) शुक्ल (?:षष्ठी|पंचमी\s*\/\s*षष्ठी(?: व्याप्ति)?)(?:$|[ ;/])/);
 if(!match||!months.includes(match[2])||(title.startsWith("अधिक ")&&!match[1]))return null;
 const occurrences=cycles.filter(c=>c.month===match[2]&&c.monthKind===(match[1]?"adhika":"regular"));
 const sourceMatches=occurrences.filter(c=>c.windows.some(w=>w.date===event.date));
 const chosen=occurrences.length===1?occurrences[0]:sourceMatches.length===1?sourceMatches[0]:null;
 return {title,ruleId:"monthly-skanda-panchami-shashthi-review",occurrences,
  selectedCycleId:chosen?.cycleId??null,selectedDate:chosen?.selectedDate??null,
  selectionBasis:chosen?.selectionBasis??null,status:chosen?.selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false};
}
