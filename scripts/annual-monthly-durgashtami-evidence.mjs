// Ordinary monthly Shukla Ashtami only. Dharmasindhu I, uddesha 14
// and Nirnayasindhu I, Ashtami: Shukla Ashtami para. Do not import
// Navaratri-specific or other Ashtami rite rules. The six-ghati general
// morning-vedha interval is used conservatively as a review guard,
// not asserted as the final special threshold for monthly Durgashtami.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,reviewTithiWindowCycles,uniqueCompleteSunriseDay} from "../festival-tithi-partitions.mjs";
const months="चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const ms=Date.parse,minute=60000,guard=144*minute;
// General Shukla Ashtami para is textually supported. The numeric cutoffs
// below are sensitivity hypotheses only, NOT authenticated monthly-rite
// traditions. They cannot approve a date or overwrite the selected date.
export function reviewMonthlyAshtamiPrecedence(evaluations,complete=true){
 const thresholds=[0,24,48,144];
 const held=reason=>({policy:"research-only-no-default-change",udayaRemainingMs:null,paraCandidateDate:null,
  alternatives:thresholds.map(minutes=>({minutes,date:null,reason,sourceStatus:"sensitivity-only"})),disagreement:false});
 if(!complete||!Array.isArray(evaluations)||!evaluations.length||!evaluations.every(e=>e&&typeof e.date==="string"&&Number.isFinite(e.daylightMs)&&e.daylightMs>=0))return held("incomplete-cycle");
 const rows=[...evaluations].sort((a,b)=>a.date.localeCompare(b.date));
 if(new Set(rows.map(e=>e.date)).size!==rows.length||rows.some((e,i)=>i&&ms(e.date)-ms(rows[i-1].date)!==86400000))return held("nonconsecutive-cycle");
 const rises=rows.filter(e=>e.atSunrise);
 const daylight=rows.filter(e=>e.daylightMs>0);
 if(!rises.length){
  if(rows.length!==1||daylight.length!==1)return held("kshaya-or-no-daylight-review");
  return {...held("sole-complete-kshaya-day"),alternatives:thresholds.map(minutes=>({minutes,date:daylight[0].date,reason:"sole-complete-kshaya-day",sourceStatus:"sensitivity-only"}))};
 }
 const later=rises.at(-1),remaining=later.sunriseRemainingMs;
 if(!Number.isFinite(remaining)||remaining<=0)return held("invalid-udaya-coverage");
 const earlier=daylight.filter(e=>e.date<later.date);
 const previous=earlier.length===1?earlier[0].date:null;
 const alternatives=thresholds.map(minutes=>{
  let date=null,reason;
  const threshold=minutes*minute;
  if(Math.abs(remaining-threshold)<=minute)reason="minute-boundary-refinement-required";
  else if(remaining>threshold){date=later.date;reason="para-udaya-coverage";}
  else if(previous){date=previous;reason="hypothetical-earlier-daylight-fallback";}
  else reason="no-unique-earlier-daylight";
  return {minutes,date,reason,sourceStatus:"sensitivity-only"};
 });
 return {policy:"research-only-no-default-change",udayaRemainingMs:remaining,
  paraCandidateDate:alternatives[0].date,alternatives,
  disagreement:new Set(alternatives.map(a=>a.date)).size>1};
}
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
   // Viramitrodaya Samanyatithinirnaya: when the first day is
   // shuddha and the second has less than three muhurtas, the
   // ordinary upavasa belongs to the first day. This differs from
   // the preceding-tithi-contaminated case below.
   const [first,later]=sunriseRows;
   const d1=byDate.get(first.date),d2=byDate.get(later.date);
   const w1=c.windows.find(w=>w.date===first.date),w2=c.windows.find(w=>w.date===later.date);
   const verified=sunriseRows.length===2&&w1&&w2&&
    ms(later.date)-ms(first.date)===86400000&&
    d1?.tithis?.[0]?.index===7&&d2?.tithis?.[0]?.index===7&&
    ms(d1.tithis[0].startTime)===ms(d1.sunrise)&&ms(d2.tithis[0].startTime)===ms(d2.sunrise)&&
    ms(w1.start)===ms(d1.sunrise)&&ms(w1.end)===ms(d2.sunrise)&&
    ms(w2.start)===ms(d2.sunrise)&&ms(w2.end)===ms(cycleEnd)&&
    ms(d1.tithis[0].endTime)===ms(d2.sunrise)&&
    ms(d2.tithis[0].endTime)===ms(cycleEnd)&&
    d2.tithis?.[1]?.index===8&&ms(d2.tithis[1].startTime)===ms(cycleEnd);
   if(verified&&later.sunriseRemainingMs>minute&&later.sunriseRemainingMs<guard-minute){
    selectedDate=first.date;reason="vriddhi-shuddha-first-day-short-later-upavasa";
   }else reason="vriddhi-para-vs-full-day-precedence-review";
  }else if(sunriseRows.length===1){
   // Viramitrodaya, Samanyatithinirnaya pp. 26–27: Hemadri and
   // Madanaratna admit even short later sunrise coverage for upavasa
   // when the earlier day is prohibited by preceding-tithi vedha.
   // This is the chosen ordinary recurring fast policy, not a claim
   // that all rituals or traditions share a numerical minimum.
   const later=sunriseRows[0],earlier=new Date(ms(later.date)-86400000).toISOString().slice(0,10);
   const prior=byDate.get(earlier),current=byDate.get(later.date);
   const previousWindow=c.windows.find(w=>w.date===earlier);
   const nextTithi=current?.tithis?.[1];
   const confirmed=c.windows.length===2&&previousWindow&&
    prior?.tithis?.[0]?.index===6&&ms(prior.tithis[0].startTime)===ms(prior.sunrise)&&
    current?.tithis?.[0]?.index===7&&ms(current.tithis[0].startTime)===ms(current.sunrise)&&
    nextTithi?.index===8&&ms(nextTithi.startTime)===ms(cycleEnd)&&
    ms(previousWindow.end)===ms(current.sunrise)&&ms(previousWindow.start)>ms(prior.sunrise);
   if(confirmed&&later.sunriseRemainingMs>minute){
    selectedDate=later.date;reason="para-upavasa-saptami-vedha-verified";
   }else reason="short-sunrise-morning-vedha-precedence-review";
  }else reason="no-unique-daylight-or-sunrise-review";
  candidateDates=selectedDate?[selectedDate]:[...new Set([...sunriseDates,...daytimeDates])].sort();
 }
 return {...c,cycleId,cycleStart,cycleEnd,evaluations,sunriseDates,daytimeDates,candidateDates,selectedDate,
  precedenceEvidence:reviewMonthlyAshtamiPrecedence(evaluations,valid),
  selectionBasis:selectedDate?(reason.startsWith("kshaya")?"single-complete-kshaya-day-review":reason==="para-upavasa-saptami-vedha-verified"?"viramitrodaya-hemadri-madanaratna-para-upavasa":reason==="vriddhi-shuddha-first-day-short-later-upavasa"?"viramitrodaya-shuddha-first-upavasa":"dharmasindhu-shukla-ashtami-para-conservative-review"):null,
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


// Ashwin Mahashtami only: Purashcharanarnava 11.238 and commentary
// distinguish the one-ghati sunrise opinion from the three-muhurta
// opinion of Samayaprakasha and others. Keep disagreement explicit;
// do not reinterpret these passages as a universal monthly Ashtami rule.
// Dharmasindhu, Ashvina Mahashtami, separately chooses the complete first
// day when Ashtami is present at both sunrises without Saptami vedha.
export function reviewMahaAshtamiSourcePrecedence(c,byDate,location){
 const nextDate=(date,delta)=>new Date(ms(date)+delta*86400000).toISOString().slice(0,10);
 const atRise=(date,index)=>{
  const d=byDate.get(date);
  return !!d&&d.tithis?.[0]?.index===index&&ms(d.tithis[0].startTime)===ms(d.sunrise);
 };
 const policies=[["nirnayasindhu-one-ghati",24*minute],["samayaprakasha-three-muhurta",144*minute]];
 const hold=(reason)=>({cycleId:c.cycleId??null,month:c.month,monthKind:c.monthKind,alternatives:policies.map(([policy,thresholdMs])=>({policy,thresholdMs,date:null,reason})),selectedDate:null,reason,publishable:false});
 if(c.month!=="आश्विन"||c.monthKind!=="regular"||!c.cycleId||!c.evaluations?.length||!c.evaluations.every(Boolean))return hold("complete-regular-ashwin-cycle-required");
 const riseRows=c.evaluations.filter(e=>e.atSunrise);
 const daytime=c.evaluations.filter(e=>e.daylightMs>0);
 if(riseRows.length>1){
  const date=riseRows.length===2?uniqueCompleteSunriseDay(c.windows,byDate):null;
  if(date===null)return hold("multiple-sunrise-precedence-review");
  const [onset,full,tail]=c.windows;
  const prior=byDate.get(onset.date),middle=byDate.get(full.date),later=byDate.get(tail.date);
  const nextDateAfterTail=nextDate(tail.date,1),after=byDate.get(nextDateAfterTail);
  const start=ms(onset.start),end=ms(tail.end);
  if(date!==riseRows[0].date||tail.date!==riseRows[1].date||
     c.cycleId!==onset.start+"/"+tail.end||!completeDay(prior,middle)||
     !completeDay(middle,later)||!completeDay(later,after)||
     !atRise(onset.date,6)||!atRise(full.date,7)||!atRise(tail.date,7)||!atRise(nextDateAfterTail,8)||
     prior.tithis.length!==2||prior.tithis[1].index!==7||
     ms(prior.tithis[1].startTime)!==start||middle.tithis.length!==1||
     later.tithis[1]?.index!==8||ms(later.tithis[1].startTime)!==end)
   return hold("multiple-sunrise-precedence-review");
  const reason="dharmasindhu-mahashtami-shuddha-complete-first-day";
  return {cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,
   alternatives:[{policy:"dharmasindhu-shuddhadhika",date,reason}],
   selectedDate:date,reason,publishable:false};
 }
 if(!riseRows.length){
  const only=c.windows.length===1&&daytime.length===1?daytime[0].date:null;
  if(!only||!atRise(only,6)||!atRise(nextDate(only,1),8))return hold("kshaya-or-navami-sequence-needs-review");
  const reason="ashtami-kshaya-saptami-day-exception";
  return {cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,alternatives:policies.map(([policy,thresholdMs])=>({policy,thresholdMs,date:only,reason})),selectedDate:only,reason,publishable:false};
 }
 const later=riseRows[0],earlier=nextDate(later.date,-1);
 // The separate Navami-kshaya exception must never be treated as
 // the ordinary Saptami-vedha case.
 const after=nextDate(later.date,1);
 if(!atRise(after,8))return hold("saptami-or-navami-sequence-needs-review");
 if(!atRise(earlier,6)){
  // A sunrise-skipped Saptami can still be the actual preceding tithi.
  // Dharmasindhu Mahashtami: the later sunrise Ashtami is not Saptami-
  // vedha when Ashtami already started before dawn and lasts all daytime.
  // Require intact Shashthi → Saptami → Ashtami → Navami partitions.
  const p=byDate.get(earlier),d=byDate.get(later.date),n=byDate.get(after);
  const [onset,finish]=c.windows;
  const start=ms(onset?.start),end=ms(finish?.end),dawn=ms(d?.sunrise);
  if(!atRise(earlier,5)||!atRise(later.date,7)||!completeDay(p,d)||!completeDay(d,n)||
     p.tithis.length!==3||d.tithis.length!==2||c.windows.length!==2||
     onset.date!==earlier||finish.date!==later.date||
     ms(p.tithis[2].startTime)!==start||ms(p.tithis[2].endTime)!==dawn||
     ms(onset.end)!==dawn||ms(finish.start)!==dawn||
     ms(d.tithis[0].endTime)!==end||d.tithis[1].index!==8||
     c.cycleId!==onset.start+"/"+finish.end||
     !(ms(p.sunset)+minute<start&&start+minute<dawn&&ms(d.sunset)+minute<end&&end+minute<ms(n.sunrise))||
     later.sunriseRemainingMs!==end-dawn||end-dawn<=145*minute)
   return hold("saptami-or-navami-sequence-needs-review");
  const reason="dharmasindhu-mahashtami-after-skipped-saptami";
  return {cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,
   alternatives:policies.map(([policy,thresholdMs])=>({policy,thresholdMs,date:later.date,reason})),
   selectedDate:later.date,reason,publishable:false};
 }
 const earlierDaylight=daytime.some(e=>e.date===earlier);
 const alternatives=policies.map(([policy,thresholdMs])=>{
  const remaining=later.sunriseRemainingMs;
  if(!Number.isFinite(remaining)||Math.abs(remaining-thresholdMs)<=minute)return {policy,thresholdMs,date:null,reason:"minute-boundary-refinement-required"};
  if(remaining>thresholdMs)return {policy,thresholdMs,date:later.date,reason:"saptami-vedha-free-later-ashtami"};
  // The one-ghati reading is not a license to infer the rule for
  // sub-ghati lesha: competing texts require further review there.
  if(policy==="samayaprakasha-three-muhurta"&&earlierDaylight)return {policy,thresholdMs,date:earlier,reason:"later-ashtami-below-three-muhurta"};
  return {policy,thresholdMs,date:null,reason:"short-udaya-coverage-needs-source-review"};
 });
 const selectedDate=alternatives.every(a=>a.date&&a.date===alternatives[0].date)?alternatives[0].date:null;
 // The Pithoragarh calendar follows the Dharmasindhu one-ghati
 // reading here. Keep both source alternatives visible. This selects
 // Mahashtami only, never Sandhi, Mahanavami, or a puja time.
 const [onset,tail]=c.windows;
 const p=byDate.get(earlier),d=byDate.get(later.date),n=byDate.get(after);
 const start=ms(onset?.start),end=ms(tail?.end),dawn=ms(d?.sunrise);
 const localOneGhati=!selectedDate&&alternatives[0].date===later.date&&alternatives[1].date===earlier&&
  Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005&&
  c.windows.length===2&&onset?.date===earlier&&tail?.date===later.date&&
  completeDay(p,d)&&completeDay(d,n)&&atRise(later.date,7)&&
  p.tithis.map(t=>t.index).join(",")==="6,7"&&d.tithis.map(t=>t.index).join(",")==="7,8"&&
  ms(p.sunrise)+minute<start&&start+minute<ms(p.sunset)&&
  ms(p.tithis[1].startTime)===start&&ms(onset.end)===dawn&&ms(tail.start)===dawn&&
  ms(d.tithis[1].startTime)===end&&c.cycleId===onset.start+"/"+tail.end&&
  later.sunriseRemainingMs===end-dawn&&end+minute<ms(n.sunrise);
 if(localOneGhati)return {cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,alternatives,
  selectedDate:later.date,reason:"dharmasindhu-mahashtami-local-one-ghati",publishable:false};
 return {cycleId:c.cycleId,month:c.month,monthKind:c.monthKind,alternatives,selectedDate,
  reason:selectedDate?"source-policies-agree":"source-policy-disagreement-or-insufficient-coverage",publishable:false};
}
export function reviewAnnualMahaAshtami(annual,cycles=reviewAnnualMonthlyDurgashtami(annual)){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 return cycles.filter(c=>c.month==="आश्विन"&&c.monthKind==="regular").map(c=>reviewMahaAshtamiSourcePrecedence(c,byDate,annual.location));
}
