// Offline review: explicit source interpretation and reference hypothesis.
// No public import, no Gregorian-date override, no Puja-time fabrication.
import {completeDay,nextIndex} from "./festival-tithi-partitions.mjs";
const ms=Date.parse, iso=n=>new Date(n).toISOString(), DAY=86400000;

export function reviewVinayakaCycle(days){
  const fail=reason=>({status:"manual-review",reason,sourceCandidateDate:null,maximumCoverageCandidateDate:null,purusharthaCandidateDate:null,purusharthaReason:null,textualDisagreement:false,
    selectedDate:null,publishable:false,autoApproved:false,evidence:[]});
  if(!Array.isArray(days)||days.length<1||days.length>3)return fail("one-to-three-local-partitions-required");
  const ordered=days.slice().sort((a,b)=>String(a?.date).localeCompare(String(b?.date)));
  for(let i=0;i<ordered.length;i++){
    const d=ordered[i];
    if(!d||typeof d.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Number.isFinite(ms(d.date))||iso(ms(d.date)).slice(0,10)!==d.date)return fail("invalid-local-date");
    if(!Array.isArray(d.tithis)||!d.tithis.length||!completeDay(d,{date:iso(ms(d.date)+DAY).slice(0,10),sunrise:d.nextSunrise}))return fail("incomplete-sunrise-partition");
    if(i){
      const prev=ordered[i-1],a=prev.tithis.at(-1).index,b=d.tithis[0].index;
      if(ms(d.date)-ms(prev.date)!==DAY||ms(prev.nextSunrise)!==ms(d.sunrise)||(a!==b&&nextIndex(a)!==b))return fail("inconsistent-adjacent-partitions");
    }
  }
  const parts=ordered.flatMap(d=>d.tithis.filter(r=>r.index===3).map(r=>[ms(r.startTime),ms(r.endTime)]));
  if(!parts.length||parts[0][0]<=ms(ordered[0].sunrise)||parts.at(-1)[1]>=ms(ordered.at(-1).nextSunrise)||parts.some((r,i)=>i&&r[0]!==parts[i-1][1]))return fail("complete-single-shukla-chaturthi-required");
  const start=parts[0][0],end=parts.at(-1)[1];
  const evidence=ordered.map(d=>{
    const sr=ms(d.sunrise),ss=ms(d.sunset);
    const a=Math.floor(sr+(ss-sr)*2/5),b=Math.floor(sr+(ss-sr)*3/5),mid=Math.floor(sr+(ss-sr)/2);
    const coverage=Math.max(0,Math.min(end,b)-Math.max(start,a));
    return {date:d.date,madhyahnaStart:iso(a),madhyahnaEnd:iso(b),coverageMs:coverage,
      full:coverage===b-a,midpointCovered:start<=mid&&mid<end,udayaCovered:start<=sr&&sr<end};
  });
  const covered=evidence.filter(e=>e.coverageMs>0),full=covered.filter(e=>e.full);
  let sourceCandidateDate=null,sourceReason="unresolved",maximumCoverageCandidateDate=null;
  if(covered.length===1){sourceCandidateDate=covered[0].date;sourceReason="unique-positive-madhyahna";}
  else if(covered.length===2&&evidence.length===2){
    if(full.length===1){sourceCandidateDate=full[0].date;sourceReason="unique-full-madhyahna-interpretation";}
    else{sourceCandidateDate=covered[0].date;sourceReason=full.length===2?"both-full-earlier":"both-partial-earlier";}
  }else if(covered.length===0&&evidence.length===2&&start>=ms(evidence[0].madhyahnaEnd)&&end<=ms(evidence[1].madhyahnaStart)){
    sourceCandidateDate=evidence[0].date;sourceReason="neither-madhyahna-earlier";
  }
  if(covered.length){
    const max=Math.max(...covered.map(e=>e.coverageMs));
    const longest=covered.filter(e=>e.coverageMs===max);
    if(longest.length===1)maximumCoverageCandidateDate=longest[0].date;
  }
  // Purusharthachintamani, Vinayaka vrata: "द्वितीयमध्याह्नेऽधिकव्याप्तावेव".
  // Only unequal partial coverage changes the earlier-day reading.
  // Preserve both-full earlier, neither earlier and unique full preference.
  let purusharthaCandidateDate=sourceCandidateDate;
  let purusharthaReason=sourceReason;
  if(covered.length===2&&evidence.length===2&&full.length===0){
    purusharthaCandidateDate=maximumCoverageCandidateDate??covered[0].date;
    purusharthaReason=maximumCoverageCandidateDate?"unequal-partial-greater-coverage":"equal-partial-earlier";
  }
  return {status:"manual-review",reason:"source-and-reference-hypotheses-not-public-approval",
    sourcePolicy:"dharmasindhu-I-vinayaka-madhyahna-reading",sourceCandidateDate,sourceReason,
    purusharthaSourcePolicy:"purusharthachintamani-vinayaka-adhika-vyapti",
    purusharthaCandidateDate,purusharthaReason,
    textualDisagreement:!!sourceCandidateDate&&!!purusharthaCandidateDate&&sourceCandidateDate!==purusharthaCandidateDate,
    maximumCoverageCandidateDate,sourceDisagreement:!!sourceCandidateDate&&!!maximumCoverageCandidateDate&&sourceCandidateDate!==maximumCoverageCandidateDate,
    selectedDate:null,publishable:false,autoApproved:false,tithiStart:iso(start),tithiEnd:iso(end),evidence};
}

// The full-over-partial interpretation still requires an explicit policy.
// Otherwise the two documented readings must independently choose the same day.
export function agreedMonthlyVinayakaDate(review) {
  return review.sourceCandidateDate && review.sourceCandidateDate === review.purusharthaCandidateDate &&
    review.sourceReason !== "unique-full-madhyahna-interpretation" ? review.sourceCandidateDate : null;
}

// Owner-selected annual policy: use the documented Purusharthachintamani
// greater-coverage reading, including unique full coverage, with earlier
// precedence for equal/both-full/neither. Keep the diagnostic agreement API
// unchanged. Never substitute Gregorian reference dates for local evidence.
export function selectMonthlyVinayakaDate(review) {
  if (!review.sourceCandidateDate || !review.purusharthaCandidateDate) return null;
  return review.purusharthaCandidateDate;
}


// The named Magha rite has a separately corroborated local convention.
// Admit only a unique overlap or a clearly unequal pair of partial overlaps.
// The two-minute guard excludes borderline cases, not a scriptural threshold.
export function selectMaghaGaneshDate(review,{allowFullAmidPartial=false}={}) {
  const windows=review?.evidence??[], active=windows.filter(w=>w.coverageMs>0);
  if(active.length===1)return {date:active[0].date,basis:"magha-ganesh-jayanti-unique-madhyahna"};
  if(allowFullAmidPartial&&windows.length===2&&active.length===2&&active.filter(w=>w.full).length===1&&
     review.purusharthaReason==="unique-full-madhyahna-interpretation"){
    const full=active.find(w=>w.full),partial=active.find(w=>!w.full);
    if(full.coverageMs-partial.coverageMs>120000&&full.date===review.purusharthaCandidateDate)
      return {date:full.date,basis:"magha-ganesh-jayanti-full-over-partial-madhyahna"};
  }
  if(windows.length!==2||active.length!==2||active.some(w=>w.full)||
     Math.abs(active[1].coverageMs-active[0].coverageMs)<=120000||
     review.purusharthaReason!=="unequal-partial-greater-coverage")return null;
  return {date:review.purusharthaCandidateDate,basis:"magha-ganesh-jayanti-greater-partial-madhyahna"};
}
