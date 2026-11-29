// Review-only diagnostic for a missing prescribed karmakala.
// The caller must first apply the observance-specific source rule/exception.
// This helper supplies evidence, never a selected or publishable date.
import {completeDay,nextIndex} from "./festival-tithi-partitions.mjs";

const DAY_MS=86400000;
const ms=value=>typeof value==="string"||value instanceof Date?new Date(value).getTime():NaN;
const iso=value=>new Date(value).toISOString();
const validDate=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&iso(Date.parse(value)).slice(0,10)===value;
const overlap=(a,b,c,d)=>Math.max(a,c)<Math.min(b,d);

export function reviewKarmakalaUdayaFallback({days,windows,targetTithiIndex}={}){
  const fail=reason=>({status:"manual-review",candidateDate:null,selectedDate:null,publishable:false,autoApproved:false,reason});
  if(!Array.isArray(days)||days.length!==2||!Array.isArray(windows)||windows.length!==2||
     !Number.isInteger(targetTithiIndex)||targetTithiIndex<0||targetTithiIndex>29)
    return fail("two-local-days-and-explicit-karmakala-required");
  const ordered=days.slice().sort((a,b)=>String(a?.date??"").localeCompare(String(b?.date??"")));
  if(!ordered.every(d=>validDate(d?.date))||Date.parse(ordered[1].date)-Date.parse(ordered[0].date)!==DAY_MS)
    return fail("consecutive-local-days-required");
  const contexts=ordered.map(day=>{
    const a=ms(day.sunrise),b=ms(day.sunset),c=ms(day.nextSunrise);
    const matching=windows.filter(w=>w?.date===day.date);
    const s=ms(matching[0]?.start),e=ms(matching[0]?.end);
    if(![a,b,c,s,e].every(Number.isFinite)||!(a<b&&b<c&&a<=s&&s<e&&e<=c)||
       matching.length!==1||!Array.isArray(day.tithis)||!day.tithis.length)return null;
    const rows=day.tithis.map(r=>{
      const start=ms(r?.startTime??r?.start),end=ms(r?.endTime??r?.end);
      if(!Number.isFinite(start)||!Number.isFinite(end)||!(start<end)||!Number.isInteger(r?.index))return null;
      return {index:r.index,startTime:iso(start),endTime:iso(end)};
    });
    if(rows.some(r=>r===null))return null;
    rows.sort((x,y)=>Date.parse(x.startTime)-Date.parse(y.startTime));
    const context={date:day.date,sunrise:iso(a),sunset:iso(b),tithis:rows};
    const next={date:iso(Date.parse(day.date)+DAY_MS).slice(0,10),sunrise:iso(c)};
    if(!completeDay(context,next))return null;
    return {date:day.date,a,c,s,e,rows};
  });
  if(contexts.some(x=>!x)||contexts[0].c!==contexts[1].a)
    return fail("complete-contiguous-sunrise-partitions-required");
  const [first,second]=contexts;
  const left=first.rows.at(-1).index,right=second.rows[0].index;
  if(right!==left&&right!==nextIndex(left))return fail("inconsistent-sunrise-tithi-sequence");
  // Require a single target cycle with both boundaries witnessed, not a clipped
  // interval, and no overlap with either prescribed karmakala.
  const parts=contexts.flatMap(d=>d.rows.filter(r=>r.index===targetTithiIndex)
    .map(r=>[Date.parse(r.startTime),Date.parse(r.endTime)]));
  if(!parts.length||parts[0][0]<=first.a||parts.at(-1)[1]>=second.c||
     parts.some((p,i)=>i>0&&p[0]!==parts[i-1][1]))
    return fail("one-complete-target-tithi-cycle-required");
  const [start,end]=[parts[0][0],parts.at(-1)[1]];
  if(contexts.some(d=>overlap(start,end,d.s,d.e)))
    return fail("prescribed-karmakala-is-covered");
  const matches=contexts.filter(d=>start<=d.a&&d.a<end);
  if(matches.length!==1)return fail("unique-udaya-tithi-not-established");
  return {status:"udaya-candidate-needs-source-review",candidateDate:matches[0].date,
    selectedDate:null,publishable:false,autoApproved:false,
    reason:"both-karmakala-windows-empty-unique-udaya-tithi",
    targetTithiIndex,tithiStart:iso(start),tithiEnd:iso(end),
    evidence:contexts.map(d=>({date:d.date,sunrise:iso(d.a),karmakalaStart:iso(d.s),karmakalaEnd:iso(d.e),
      karmakalaCoverageMs:0,udayaTithi:start<=d.a&&d.a<end}))};
}
