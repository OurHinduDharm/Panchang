// Research-only geometry: keep date-rule hypotheses separate from puja windows.
import {completeDay,nextIndex} from "./festival-tithi-partitions.mjs";
const ms=Date.parse, iso=n=>new Date(n).toISOString();
const DAY=86400000;
export function reviewShivaratriCycle(days){
  const fail=reason=>({status:"manual-review",reason,selectedDate:null,publishable:false,autoApproved:false,evidence:[]});
  if(!Array.isArray(days)||days.length<1||days.length>3)return fail("one-to-three-local-partitions-required");
  const ordered=days.slice().sort((a,b)=>String(a?.date).localeCompare(String(b?.date)));
  for(let i=0;i<ordered.length;i++){
    const d=ordered[i];
    if(!d||typeof d.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Number.isFinite(ms(d.date))||iso(ms(d.date)).slice(0,10)!==d.date)return fail("invalid-local-date");
    const next={date:iso(ms(d.date)+DAY).slice(0,10),sunrise:d.nextSunrise};
    if(!Array.isArray(d.tithis)||!d.tithis.length||!completeDay(d,next))return fail("incomplete-sunrise-partition");
    if(i){
      const p=ordered[i-1],a=p.tithis.at(-1).index,b=d.tithis[0].index;
      if(ms(d.date)-ms(p.date)!==DAY||ms(p.nextSunrise)!==ms(d.sunrise)||(a!==b&&nextIndex(a)!==b))return fail("inconsistent-adjacent-partitions");
    }
  }
  const parts=ordered.flatMap(d=>d.tithis.filter(r=>r.index===28).map(r=>[ms(r.startTime),ms(r.endTime)]));
  if(!parts.length||parts[0][0]<=ms(ordered[0].sunrise)||parts.at(-1)[1]>=ms(ordered.at(-1).nextSunrise)||parts.some((r,i)=>i&&r[0]!==parts[i-1][1]))return fail("complete-single-chaturdashi-required");
  const start=parts[0][0],end=parts.at(-1)[1];
  const overlap=(a,b)=>Math.max(0,Math.min(end,b)-Math.max(start,a));
  const evidence=ordered.map(d=>{
    const sunset=ms(d.sunset),next=ms(d.nextSunrise),night=next-sunset;
    const a=Math.floor(sunset+night*7/15),b=Math.floor(sunset+night*8/15),mid=Math.floor(sunset+night/2);
    const p=Math.floor(sunset+night/5);
    const amount=overlap(a,b);
    return {date:d.date,masa:d.masa??null,nishitaStart:iso(a),nishitaEnd:iso(b),nishitaCoverageMs:amount,
      fullNishita:amount===b-a,midnightCovered:start<=mid&&mid<end,
      pradoshaCoverageMs:overlap(sunset,p),udayaCovered:start<=ms(d.sunrise)&&ms(d.sunrise)<end};
  });
  const covered=evidence.filter(e=>e.nishitaCoverageMs>0),full=evidence.filter(e=>e.fullNishita),mid=evidence.filter(e=>e.midnightCovered);
  const max=Math.max(...evidence.map(e=>e.nishitaCoverageMs));
  const longest=evidence.filter(e=>max>0&&e.nishitaCoverageMs===max);
  const pick=arr=>arr.length===1?arr[0].date:null;
  return {status:"manual-review",selectedDate:null,publishable:false,autoApproved:false,
    tithiStart:iso(start),tithiEnd:iso(end),evidence,
    pattern:covered.length===2?"both-nishita-overlap":covered.length===0?"no-nishita-overlap":"one-nishita-overlap",
    variants:{positiveOverlapLater:covered.at(-1)?.date??null,positiveOverlapEarlier:covered[0]?.date??null,
      uniqueFullNishita:pick(full),uniqueMidnight:pick(mid),maximumNishitaCoverage:pick(longest)},
    reason:"comparison-only-monthly-and-maha-source-rules-not-equated"};
}
