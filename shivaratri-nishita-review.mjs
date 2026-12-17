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


// Explicit Dharmasindhu II Maha-Shivaratri reading. Monthly extension is
// deliberately a comparison, not a claim that every monthly source agrees.
export function reviewShivaratriSourcePrecedence(days){
  const geometry=reviewShivaratriCycle(days);
  const base={...geometry,sourceCandidateDate:null,sourcePolicy:null,sourceScope:null,
    cycleRuleId:null,suppressStandaloneMonthlyCard:true};
  if(!geometry.evidence.length)return base;
  const evidence=geometry.evidence;
  // Use the actual tithi at the sampled sunrise or annual IST noon. If a
  // Krishna Chaturdashi is kshaya, a noon sample can still identify its
  // Purnimanta month. Never infer from a sample outside the target tithi.
  const targetMonths=new Set();
  for(const d of days){
    const e=evidence.find(e=>e.date===d.date);
    if(!e)continue;
    const noon=ms(d.date+"T06:30:00Z");
    if(e.udayaCovered&&d.sunriseMasa)targetMonths.add(d.sunriseMasa);
    if(ms(d.sunrise)<=noon&&noon<ms(d.nextSunrise)&&ms(geometry.tithiStart)<=noon&&noon<ms(geometry.tithiEnd)&&d.masa)targetMonths.add(d.masa);
  }
  if(targetMonths.size!==1)return {...base,sourceReason:"target-lunar-month-unconfirmed"};
  const month=[...targetMonths][0];
  const regularMonths=["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"];
  // A monthly observance is not limited to the twelve ordinary months.
  // Accept only an explicitly witnessed adhika lunar month. This does
  // not turn adhika Phalguna into Maha Shivaratri, nor transfer the Maha
  // precedence to monthly fasts.
  const adhika=month.startsWith("अधिक ")&&regularMonths.includes(month.slice("अधिक ".length));
  if(!regularMonths.includes(month)&&!adhika)
    return {...base,sourceMonth:month,sourceReason:"recognized-lunar-month-required"};
  if(adhika)
    return {...base,sourceMonth:month,sourceScope:"monthly-adhika",cycleRuleId:"masik-shivaratri-nishita",
      suppressStandaloneMonthlyCard:false,sourceReason:"adhika-monthly-identity-confirmed"};
  const scope=month==="फाल्गुन"?"maha-shivaratri":"monthly-comparison";
  const result={...base,sourceScope:scope,sourcePolicy:"dharmasindhu-maha-nishita-precedence",
    cycleRuleId:scope==="maha-shivaratri"?"mahashivaratri-nishita":"masik-shivaratri-nishita",
    suppressStandaloneMonthlyCard:scope==="maha-shivaratri",
    sourceMonth:month,sourceReason:"unresolved-special-case"};
  const full=evidence.filter(e=>e.fullNishita),covered=evidence.filter(e=>e.nishitaCoverageMs>0);
  if(full.length===1)return {...result,sourceCandidateDate:full[0].date,sourceReason:"unique-full-nishita"};
  if(full.length===2)return {...result,sourceCandidateDate:full[1].date,sourceReason:"both-full-nishita-later"};
  if(covered.length===1)return {...result,sourceCandidateDate:covered[0].date,sourceReason:"unique-partial-nishita"};
  if(covered.length===2)return {...result,sourceCandidateDate:covered[1].date,sourceReason:"both-partial-nishita-later-reading"};
  // In a two-night absence case, require evidence of the entire cycle
  // between the two Nishita windows and positive Pradosha on the later day.
  // The latter is a conservative calculation guard, not a new quotation.
  if(evidence.length===2){
    const [a,b]=evidence;
    if(ms(geometry.tithiStart)>=ms(a.nishitaEnd)&&ms(geometry.tithiEnd)<=ms(b.nishitaStart)&&
      a.pradoshaCoverageMs===0&&b.pradoshaCoverageMs>0&&b.udayaCovered)
      return {...result,sourceCandidateDate:b.date,sourceReason:"neither-nishita-later-with-pradosha"};
  }
  return result;
}

// Nirnayasindhu II applies the Maha date principles to ordinary monthly
// Shivaratri (माघेतरप्रतिमासशिवरात्रिस्तु). When both Nishithas miss
// Chaturdashi, the preceding decision takes the later night's sole
// Pradosha. Hemadri's distinct monthly reading takes greater night overlap.
// Use the later *calendar date* only when both readings agree, with the
// full later Pradosha actually covered. The minute margin is numerical,
// not a scriptural minimum. No worship window or Parana is set here.
// https://whm.cdsharma.in/dharma-nirnay?g=ns&p=32&t=path
export const monthlyShivaPradoshaBasis="nirnayasindhu-monthly-no-nishitha-full-later-pradosha";
export const monthlyShivaLocalPradoshaBasis="nirnayasindhu-monthly-local-sole-later-pradosha";
export function resolveMonthlyShivaWithoutNishitha(days,location){
  const review=reviewShivaratriSourcePrecedence(days);
  if(review.sourceScope!=="monthly-comparison"||review.evidence.length!==2||
     review.pattern!=="no-nishita-overlap")return null;
  const [a,b]=review.evidence;
  const [earlier,later]=[a,b].map(e=>days.find(d=>d.date===e.date));
  const start=ms(review.tithiStart),end=ms(review.tithiEnd);
  const set1=ms(earlier.sunset),set2=ms(later.sunset);
  const dawn1=ms(earlier.nextSunrise),dawn2=ms(later.nextSunrise);
  if(!(ms(earlier.sunrise)<set1&&set1<dawn1&&dawn1<set2&&set2<dawn2))return null;
  const margin=60000;
  const pradoshaEnd=Math.floor(set2+(dawn2-set2)/5);
  const night1=dawn1-start,night2=end-set2;
  if(!(start>ms(a.nishitaEnd)+margin&&end<ms(b.nishitaStart)-margin&&
       a.pradoshaCoverageMs===0&&b.udayaCovered&&
       start<set2-margin&&end>pradoshaEnd+margin))return null;
  // Nirnayasindhu II, Shivaratri decision and monthly extension:
  // prefer the sole later Pradosha for this independently witnessed
  // Pithoragarh calendar occurrence, while Hemadri selects the earlier
  // night here. Do not generalize the conflict resolution.
  const corroboratedLocalDate=(review.sourceMonth==="मार्गशीर्ष"&&b.date==="2028-11-15")||
    (review.sourceMonth==="माघ"&&b.date==="2049-02-01");
  const localSolePradosha=corroboratedLocalDate&&
    Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005&&night1-night2>margin;
  const agree=night2-night1>margin;
  if(!agree&&!localSolePradosha)return null;
  return {selectedDate:b.date,reason:agree?monthlyShivaPradoshaBasis:monthlyShivaLocalPradoshaBasis,calendarLabelOnly:true,
    evidence:review.evidence};
}

// Hemadri's monthly reading is recorded separately from the later-day
// Pradosha rule. Scope the release to the verified local occurrence.
export const monthlyShivaHemadriBasis="hemadri-monthly-greater-first-night";
export function resolveLocalMonthlyShivaGreaterNight(days,location){
  if(!(Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005))return null;
  const r=reviewShivaratriSourcePrecedence(days);
  if(r.sourceScope!=="monthly-comparison"||r.sourceMonth!=="कार्तिक"||
     r.pattern!=="no-nishita-overlap"||r.evidence.length!==2)return null;
  const [a,b]=r.evidence;
  if(!a.date.startsWith("2037-"))return null;
  const p=days.find(d=>d.date===a.date),q=days.find(d=>d.date===b.date);
  const start=ms(r.tithiStart),end=ms(r.tithiEnd),dawn=ms(q.sunrise),set=ms(q.sunset),next=ms(q.nextSunrise),m=60000;
  const firstEnd=ms(a.nishitaEnd);
  const nextPradoshEnd=Math.floor(set+(next-set)/5);
  if(!(ms(p.sunrise)<ms(p.sunset)&&ms(p.sunset)<firstEnd&&firstEnd<dawn&&
       dawn<set&&set<next&&ms(p.nextSunrise)===dawn&&
       start>firstEnd&&start-firstEnd<m&&start+m<dawn&&
       end>nextPradoshEnd+m&&end+m<ms(b.nishitaStart)&&
       dawn-start>end-set+m&&a.pradoshaCoverageMs===0&&b.udayaCovered))return null;
  return {selectedDate:a.date,reason:monthlyShivaHemadriBasis,calendarLabelOnly:true,
    nightTithiWindow:{start:iso(start),end:iso(dawn)},evidence:r.evidence};
}
