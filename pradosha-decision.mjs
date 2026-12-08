import {completeDay} from "./festival-tithi-partitions.mjs";

// Dharmasindhu I, Trayodashi-nirnaya, uddesha 19:
// https://whm.cdsharma.in/dharma-nirnay?g=ds&p=4&t=path
// Equal coverage favors the later day. The earlier greater-coverage day
// requires enough time for worship and food. One local night ghati
// (one sixth of the three-muhurta Pradosha window) is the calibrated
// criterion. Mumbai rejects a whole muhurta; Owner-confirmed Kota annual
// reference favors a local ghati over a fixed 24-minute minimum.
// This is empirical calibration, not a numerical quotation from Dharmasindhu.
// Require normalized, complete consecutive sunrise partitions and one
// bounded continuous Trayodashi. Close comparisons retain precision evidence.
export function resolvePradoshaTwoDayPrecedence(days,index){
  const hold=(reason,evidence=[])=>({selectedDate:null,reason,evidence});
  if(![12,27].includes(index)||!Array.isArray(days)||days.length!==2)return hold("two-trayodashi-days-required");
  const [a,b]=days;
  if(!a||!b||Date.parse(b.date)-Date.parse(a.date)!==86400000||
    !completeDay(a,b)||!completeDay(b,{date:new Date(Date.parse(b.date)+86400000).toISOString().slice(0,10),sunrise:b.nextSunrise}))
    return hold("incomplete-pradosha-partitions");
  // The first night must end at the same sunrise used to validate its partition.
  if(Date.parse(a.nextSunrise)!==Date.parse(b.sunrise))return hold("inconsistent-pradosha-sunrise-boundary");
  if(!days.every(d=>d.tithis.some(t=>t.index===index)))return hold("two-trayodashi-days-required");
  const parts=days.flatMap(d=>d.tithis.filter(t=>t.index===index).map(t=>[Date.parse(t.startTime),Date.parse(t.endTime)]));
  if(!parts.length||parts[0][0]<=Date.parse(a.sunrise)||parts.at(-1)[1]>=Date.parse(b.nextSunrise)||
    parts.some((p,i)=>!(p[0]<p[1])||(i>0&&p[0]!==parts[i-1][1])))
    return hold("complete-single-trayodashi-required");
  const start=parts[0][0],end=parts.at(-1)[1];
  const evidence=days.map(d=>{
    const sunset=Date.parse(d.sunset),next=Date.parse(d.nextSunrise);
    if(!Number.isFinite(sunset)||!Number.isFinite(next)||next<=sunset)
      return {date:d.date,coverageMs:NaN,windowMs:NaN,full:false};
    const finish=Math.floor(sunset+(next-sunset)/5);
    const coverageMs=Math.max(0,Math.min(end,finish)-Math.max(start,sunset));
    return {date:d.date,coverageMs,windowMs:finish-sunset,full:coverageMs===finish-sunset,
      localNightGhatiMs:(next-sunset)/30,pradoshaStart:new Date(sunset).toISOString(),pradoshaEnd:new Date(finish).toISOString()};
  });
  if(evidence.some(e=>!Number.isFinite(e.windowMs)||e.windowMs<=0||!Number.isFinite(e.coverageMs)))
    return hold("invalid-pradosha-windows",evidence);
  const [first,later]=evidence;
  const overlapDifferenceMs=first.coverageMs-later.coverageMs;
  const sufficiencyMarginMs=first.coverageMs-first.localNightGhatiMs;
  const precision={overlapDifferenceMs,sufficiencyMarginMs,
    nearPartialTie:!first.full&&!later.full&&first.coverageMs>0&&later.coverageMs>0&&Math.abs(overlapDifferenceMs)<=60000,
    nearSufficiencyBoundary:!first.full&&first.coverageMs>0&&overlapDifferenceMs>0&&Math.abs(sufficiencyMarginMs)<=60000};
  const pick=(day,reason)=>({selectedDate:day.date,reason,evidence,precision});
  // Dharmasindhu I, uddesha 19: ubhayatra sarvatha vyaptyabhave api paraiva.
  // Requires a fully bounded actual Trayodashi cycle; this is date-only.
  if(first.coverageMs===0&&later.coverageMs===0)return pick(later,"dharmasindhu-neither-pradosha-later");
  if(first.coverageMs===0)return pick(later,"dharmasindhu-later-only-pradosha");
  if(first.full&&later.full)return pick(later,"dharmasindhu-both-full-pradosha-later");
  if(first.full)return pick(first,"dharmasindhu-earlier-full-pradosha-sufficient");
  if(later.full)return pick(later,"dharmasindhu-later-full-pradosha");
  const delta=later.coverageMs-first.coverageMs;
  if(delta===0)return pick(later,"dharmasindhu-equal-pradosha-later");
  if(delta>0)return pick(later,"dharmasindhu-later-greater-pradosha");
  // One local night ghati is the cross-city calibrated sufficiency criterion.
  // This is an inferred operational rule, not a numerical shastric quotation.
  // Compare the normalized transition itself, not the scanner's +1 min cursor.
  // The Mumbai 2026 case has only ~1.28 minutes difference between the
  // two overlaps but 26.865 minutes of earlier coverage: compare total
  // available worship time, not the difference of the two overlaps.
  // Compare sufficient ritual duration at whole-minute resolution, matching
  // the validated reference resolution without shifting any astronomical time.
  // Raw overlap ordering and the actual worship window remain unrounded.
  // Calibrated for the pinned scanner, not an explicit shastric minute rule.
  const coverageMinutes=Math.round(first.coverageMs/60000);
  const sufficientMinutes=Math.round(first.localNightGhatiMs/60000);
  precision.sufficiencyComparison={unit:"nearest-minute",coverageMinutes,sufficientMinutes};
  return coverageMinutes>=sufficientMinutes
    ?pick(first,"pradosha-earlier-sufficient-calibrated-local-night-ghati")
    :pick(later,"pradosha-later-earlier-insufficient-calibrated-local-night-ghati");
}

// A fallback must be proven by the same local two-day rule, not by a card title.
export function resolvePradoshaFallbackWindow(days,index,date){
  const decision=resolvePradoshaTwoDayPrecedence(days,index);
  const selected=decision.evidence.find(e=>e.date===date);
  if(decision.selectedDate!==date||!selected||selected.coverageMs!==0||
     !["dharmasindhu-neither-pradosha-later","pradosha-later-earlier-insufficient-calibrated-local-night-ghati"].includes(decision.reason))return null;
  const day=days.find(d=>d.date===date);
  const start=Date.parse(day.sunset),end=start+selected.windowMs;
  return {date,index,start:new Date(start).toISOString(),end:new Date(end).toISOString(),reason:decision.reason};
}
