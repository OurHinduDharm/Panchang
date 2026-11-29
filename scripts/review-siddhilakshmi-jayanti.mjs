// Siddhilakshmi: ordinary Udaya versus a possible Smarta-calendar linkage.
// The latter is a comparative date hypothesis, not a fasting prescription.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions,reviewTrisprishaSunriseCycle} from "../ekadashi-trisprisha.mjs";
import {reviewOrdinaryJayanti} from "../ordinary-jayanti-review.mjs";

export function buildSiddhilakshmiReview(annual){
  const contexts=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual?.dailyPanchang));
  const days=contexts.filter(d=>d.masa==="वैशाख"&&d.tithis.some(r=>r.index===10));
  const ordinary=reviewOrdinaryJayanti(days,"siddhilakshmi-jayanti");
  const base={...ordinary,ordinaryUdayaCandidateDate:ordinary.candidateDate,
    candidateDate:null,selectedDate:null,autoApproved:false,publishable:false,
    possibleSmartaCalendarDate:null,sourcePolicy:"ordinary-udaya-with-special-cycle-comparison"};
  // These are empirically observed reference patterns, not established
  // Shakta injunctions or an automatic Ekadashi fasting-rule transfer.
  if(!ordinary.candidateDate){
    const udayaDates=ordinary.variants?.udayaDates;
    if(!Array.isArray(udayaDates))return base;
    const start=Date.parse(ordinary.tithiStart),end=Date.parse(ordinary.tithiEnd);
    if(udayaDates.length===0&&days.length===1){
      const day=days[0],sunrise=Date.parse(day.sunrise),sunset=Date.parse(day.sunset);
      if(Math.max(start,sunrise)<Math.min(end,sunset)){
        return {...base,referencePatternReview:{pattern:"ekadashi-ksaya-one-daylight-overlap",
          candidateDate:day.date,publishable:false}};
      }
    }
    if(udayaDates.length===2){
      const last=days.at(-1),i=contexts.findIndex(d=>d.date===last.date),next=contexts[i+1];
      if(next&&Date.parse(next.date)-Date.parse(last.date)===86400000&&
        Date.parse(last.nextSunrise)===Date.parse(next.sunrise)){
        const sunrise=Date.parse(next.sunrise);
        const active=next.tithis.filter(r=>Date.parse(r.startTime)<=sunrise&&sunrise<Date.parse(r.endTime));
        if(active.length===1&&active[0].index===11){
          return {...base,referencePatternReview:{pattern:"ekadashi-vriddhi-followed-by-dwadashi-at-sunrise",
            candidateDate:udayaDates[1],publishable:false}};
        }
      }
    }
    return base;
  }
  const i=contexts.findIndex(d=>d.date===ordinary.candidateDate);
  if(i<1||i>=contexts.length-1)return {...base,status:"manual-review",reason:"adjacent-sunrise-context-required"};
  const cycle=reviewTrisprishaSunriseCycle(contexts.slice(i-1,i+2),10);
  if(cycle.status==="source-review-required"&&cycle.month==="वैशाख"){
    return {...base,status:"manual-review",reason:"ordinary-udaya-and-smarta-calendar-hypotheses-differ",
      possibleSmartaCalendarDate:cycle.candidates.smartaHouseholderEarlier,
      sunriseSequence:cycle.sunriseSequence,sunriseDates:cycle.sunriseDates,
      dwadashi:cycle.dwadashi};
  }
  if(cycle.status!=="not-this-pattern")return {...base,status:"manual-review",reason:"special-cycle-evidence-incomplete"};
  return {...base,candidateDate:ordinary.candidateDate,selectedDate:null};
}
