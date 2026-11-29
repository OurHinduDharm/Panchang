// Review-only ordinary Shuddha-masa Udaya policy; explicit established slots only.
import {completeDay,nextIndex} from "./festival-tithi-partitions.mjs";
const ms=v=>typeof v==="string"||v instanceof Date?new Date(v).getTime():NaN;
const iso=v=>new Date(v).toISOString();
const DAY=86400000;
// Ordinary Jayanti policy is explicitly scoped to established tithi slots.
// Special karmakala observances and unknown Jayantis must use separate review.
const JAYANTI_SLOTS=Object.freeze({
  "matangi-jayanti":Object.freeze({masa:"वैशाख",index:2}),
  "siddhilakshmi-jayanti":Object.freeze({masa:"वैशाख",index:10})
});
export function reviewOrdinaryJayanti(days,id,sourcePolicy="regular-udaya"){
  const slot=typeof id==="string"&&Object.hasOwn(JAYANTI_SLOTS,id)?JAYANTI_SLOTS[id]:null;
  const fail=reason=>({status:"manual-review",candidateDate:null,reason,variants:null,evidence:[],publishable:false});
  if(!slot)return fail("ordinary-jayanti-not-explicitly-enabled");
  if(!["comparison","regular-udaya"].includes(sourcePolicy))return fail("unknown-matangi-source-policy");
  if(!Array.isArray(days)||!days.length||days.length>3)return fail("one-to-three-local-tithi-days-required");
  const ordered=days.slice().sort((a,b)=>String(a?.date??"").localeCompare(String(b?.date??"")));
  const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(ms(d))&&iso(ms(d)).slice(0,10)===d;
  if(ordered.some(d=>!validDate(d?.date)||d.masa!==slot.masa||
     (d.sunriseMasa!=null&&d.sunriseMasa!==slot.masa)||
     !["शुक्ल","शुक्ल पक्ष"].includes(d.paksha)))return fail("regular-vaishakha-shukla-required");
  if(ordered.some((d,i)=>i>0&&ms(d.date)-ms(ordered[i-1].date)!==DAY))return fail("nonconsecutive-local-days");
  const contexts=ordered.map(d=>{
    const a=ms(d.sunrise),b=ms(d.sunset),c=ms(d.nextSunrise);
    if(!(a<b&&b<c)||!Array.isArray(d.tithis)||!d.tithis.length)return null;
    const rows=d.tithis.map(r=>{
      const x=ms(r?.startTime??r?.start),y=ms(r?.endTime??r?.end);
      return Number.isInteger(r?.index)&&x<y?{index:r.index,startTime:iso(x),endTime:iso(y)}:null;
    });
    if(rows.some(r=>!r))return null;
    rows.sort((x,y)=>ms(x.startTime)-ms(y.startTime));
    if(!completeDay({date:d.date,sunrise:iso(a),sunset:iso(b),tithis:rows},{date:iso(ms(d.date)+DAY).slice(0,10),sunrise:iso(c)}))return null;
    return {date:d.date,a,b,c,rows};
  });
  if(contexts.some(d=>!d))return fail("complete-local-sunrise-partitions-required");
  for(let i=1;i<contexts.length;i++){
    const a=contexts[i-1],b=contexts[i],prev=a.rows.at(-1).index,next=b.rows[0].index;
    if(a.c!==b.a||(next!==prev&&next!==nextIndex(prev)))return fail("inconsistent-sunrise-boundary");
  }
  const parts=contexts.flatMap(d=>d.rows.filter(r=>r.index===slot.index).map(r=>[ms(r.startTime),ms(r.endTime)]));
  if(!parts.length||parts[0][0]<=contexts[0].a||parts.at(-1)[1]>=contexts.at(-1).c||
     parts.some((p,i)=>i>0&&p[0]!==parts[i-1][1]))return fail("one-complete-target-tithi-cycle-required");
  const start=parts[0][0],end=parts.at(-1)[1];
  const evidence=contexts.map(d=>{
    const a=Math.floor(d.a+(d.b-d.a)*3/5),b=Math.floor(d.a+(d.b-d.a)*4/5);
    return {date:d.date,sunrise:iso(d.a),udayaTithi:start<=d.a&&d.a<end,
      aparahnaStart:iso(a),aparahnaEnd:iso(b),aparahnaCoverageMs:Math.max(0,Math.min(end,b)-Math.max(start,a))};
  });
  const udaya=evidence.filter(d=>d.udayaTithi).map(d=>d.date);
  const aparahna=evidence.filter(d=>d.aparahnaCoverageMs>0).map(d=>d.date);
  // Owner-selected ordinary Tithi convention: only a unique sunrise match.
  // The Aparahna reading remains diagnostic, not a condition for this choice.
  const candidateDate=sourcePolicy==="regular-udaya"&&udaya.length===1?udaya[0]:null;
  return {status:candidateDate?"date-selected-needs-source-approval":"manual-review",candidateDate,publishable:false,
    sourcePolicy,autoApproved:false,
    reason:candidateDate?"explicit-regular-udaya-policy":sourcePolicy==="comparison"?"independent-jayanti-karmakala-source-required":
      udaya.length===0?"no-udaya-tithi-ksaya-review":"multiple-udaya-tithi-vriddhi-review",
    tithiStart:iso(start),tithiEnd:iso(end),evidence:id==="matangi-jayanti"?evidence:evidence.map(({date,sunrise,udayaTithi})=>({date,sunrise,udayaTithi})),
    variants:{uniqueUdaya:udaya.length===1?udaya[0]:null,udayaDates:udaya,
      ...(id==="matangi-jayanti"?{aparahnaPurvaviddha:aparahna[0]??null,aparahnaDates:aparahna}:{})}};
}
