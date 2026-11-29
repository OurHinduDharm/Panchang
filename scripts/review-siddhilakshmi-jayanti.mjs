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
  if(!ordinary.candidateDate)return base;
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
