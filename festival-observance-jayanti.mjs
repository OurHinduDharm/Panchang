import {asDate,asInterval,overlap} from "./festival-observance-intervals.mjs";
import {reviewKarmakalaUdayaFallback} from "./karmakala-udaya-review.mjs";

/**
 * Dharmasindhu distinguishes first-night-yama date evidence and Pradosha
 * worship. Nirnayasindhu has a differently worded earlier-day fallback.
 * Compare explicit readings; only common candidates are returned.
 * Keep the existing profile id for catalogue compatibility.
 */
export function resolveParashuramaJayantiCandidates(candidateDays, sourcePolicy = "source-agreement") {
  const ruleId="parashurama-jayanti-pradosha-review";
  const fail=(status,warnings,evaluations=[])=>({status,ruleId,evaluations,selectedDate:null,finalDate:null,autoApproved:false,warnings});
  if(!["source-agreement","dharmasindhu-first-yama"].includes(sourcePolicy))return fail("manual-review",["unknown-parashurama-source-policy"]);
  const explicit=sourcePolicy==="dharmasindhu-first-yama";
  if(!Array.isArray(candidateDays)||!(candidateDays.length===2||explicit&&candidateDays.length===1))
    return fail("insufficient-data",["one-complete-or-two-consecutive-local-days-required-for-explicit-policy"]);
  const days=candidateDays.slice().sort((a,b)=>String(a?.date??"").localeCompare(String(b?.date??"")));
  const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  if(!days.every(d=>validDate(d?.date))||(days.length===2&&Date.parse(days[1].date)-Date.parse(days[0].date)!==86400000))
    return fail("insufficient-data",["candidate-days-are-not-consecutive"]);
  const union=parts=>{
    const merged=[];
    for(const [a,b] of parts.slice().sort((x,y)=>x[0]-y[0])){
      const last=merged.at(-1);
      if(last&&a<=last[1])last[1]=Math.max(last[1],b);
      else merged.push([a,b]);
    }
    return merged;
  };
  const coverage=(parts,a,b)=>union(parts.map(([x,y])=>[Math.max(x,a),Math.min(y,b)]).filter(([x,y])=>x<y)).reduce((sum,[x,y])=>sum+y-x,0);
  const info=days.map(day=>{
    const sunset=asDate(day.sunset),next=asDate(day.nextSunrise);
    const masa=String(day.masa??"").replace(/^अधिक\s+/,"").trim();
    const paksha=String(day.paksha??"").trim();
    if(!sunset||!next||next<=sunset||masa!=="वैशाख"||!["शुक्ल","शुक्ल पक्ष"].includes(paksha)||!Array.isArray(day.tithis)||!day.tithis.length)return null;
    const rows=day.tithis.map(asInterval);
    if(rows.some(row=>!row||!Number.isInteger(row.index)||row.index<0||row.index>29))return null;
    const a=+sunset,b=+next,yama=Math.floor(a+(b-a)/4),pradosh=Math.floor(a+(b-a)*3/15);
    const parts=rows.filter(row=>row.index===2).map(row=>[+row.start,+row.end]);
    const all=rows.map(row=>[+row.start,+row.end]);
    // Absence of Tritiya is meaningful only with a fully known ritual window.
    if(coverage(all,a,yama)!==yama-a)return null;
    // Reject simultaneous conflicting tithis, not repeated identical partitions.
    const other=rows.filter(row=>row.index!==2).map(row=>[+row.start,+row.end]);
    if(parts.some(([x,y])=>coverage(other,Math.max(x,a),Math.min(y,yama))>0))return null;
    return {date:day.date,sunset:a,next:b,parts,
      pradoshStart:sunset.toISOString(),pradoshEnd:new Date(pradosh).toISOString(),
      firstYamaEnd:new Date(yama).toISOString(),
      tritiyaPradoshaCoverageMs:coverage(parts,a,pradosh),
      tritiyaFirstYamaCoverageMs:coverage(parts,a,yama),
      tritiyaIntervals:parts.map(([x,y])=>({start:new Date(x).toISOString(),end:new Date(y).toISOString()}))};
  });
  if(info.some(x=>!x)||(info.length===2&&info[0].next>info[1].sunset))
    return fail("insufficient-data",["complete-chronological-local-night-tithi-evidence-required"]);
  const parts=union(info.flatMap(x=>x.parts));
  if(parts.length!==1||parts[0][0]>=info.at(-1).next)
    return fail("insufficient-data",["one-continuous-vaishakha-tritiya-cycle-required"]);
  if(info.length===1){
    // A tithi may begin and end between two consecutive sunrises. A single
    // clipped/missing day is NOT proof: require a complete sunrise partition
    // with both neighbouring tithis and the entire Tritiya strictly inside it.
    const day=days[0],sunrise=day.sunrise==null?null:asDate(day.sunrise);
    const rows=day.tithis.map(asInterval).sort((a,b)=>+a.start-+b.start);
    const [from,to]=parts[0];
    let cursor=+sunrise,previous=null;
    if(!sunrise||!(cursor<info[0].sunset&&cursor<from&&to<info[0].next))
      return fail("insufficient-data",["single-day-complete-tritiya-required"]);
    for(const row of rows){
      if(+row.start!==cursor||(previous!==null&&row.index!==(previous+1)%30))
        return fail("insufficient-data",["single-day-contiguous-sunrise-partition-required"]);
      cursor=+row.end;previous=row.index;
    }
    if(cursor!==info[0].next||
      !rows.some(r=>r.index===1&&+r.end===from)||
      !rows.some(r=>r.index===3&&+r.start===to))
      return fail("insufficient-data",["single-day-neighbouring-tithis-required"]);
  }else if(parts[0][1]<=info[0].sunset)
    return fail("insufficient-data",["one-continuous-vaishakha-tritiya-cycle-required"]);
  const evaluations=info.map(({parts,sunset,next,...row})=>row);
  const yamaDays=evaluations.filter(x=>x.tritiyaFirstYamaCoverageMs>0);
  const pradoshaDays=evaluations.filter(x=>x.tritiyaPradoshaCoverageMs>0);
  const firstYamaCandidate=yamaDays.at(-1)?.date??null;
  const nirnayaFallbackReading=pradoshaDays.length===2?info[1].date:info[0].date;
  // Explicit source preference only, not an implicit reinterpretation of Nirnayasindhu.
  // Dharmasindhu distinguishes the date's first-yama criterion from Pradosha worship.
  // Do not invent a fallback when neither first yama has Tritiya.
  if(sourcePolicy==="dharmasindhu-first-yama"){
    if(days.some(d=>d.masa!=="वैशाख"))return fail("manual-review",["regular-vaishakha-only-for-explicit-policy"],evaluations);
    if(!firstYamaCandidate){
      const udayaFallbackReview=reviewKarmakalaUdayaFallback({
        days,targetTithiIndex:2,ruleId,reviewPolicy:"parashurama-dharmasindhu-first-yama",
        windows:evaluations.map(e=>({date:e.date,start:e.pradoshStart,end:e.firstYamaEnd}))
      });
      // Evidence only: the scope of Nirnayasindhu's earlier-day wording
      // still needs source review. Do not silently publish the Udaya proposal.
      return {...fail("manual-review",["neither-first-yama-covered"],evaluations),
        publishable:false,udayaFallbackReview};
    }
    return {status:"date-selected-needs-source-approval",ruleId,selectedDate:firstYamaCandidate,finalDate:firstYamaCandidate,
      selectionBasis:"parashurama-dharmasindhu-first-yama-explicit",
      evaluations,warnings:["explicit-dharmasindhu-source-preference","pradosha-puja-window-separate","source-and-publication-approval-required"],
      autoApproved:false,publishable:false};
  }
  // Second-only and neither-day cases cannot be settled by assuming the
  // scope of "anyathā pūrvā"; do not promote the legacy earlier-day guess.
  if(!firstYamaCandidate||firstYamaCandidate!==nirnayaFallbackReading||
      (pradoshaDays.length===0)||
      (yamaDays.length===2&&pradoshaDays.length!==2))
    return fail("manual-review",["parashurama-first-yama-pradosha-source-interpretation-unresolved"],evaluations);
  const selectionBasis=yamaDays.length===2
    ?"parashurama-both-night-windows-later-day"
    :"parashurama-first-night-window-common-earlier-day";
  return {status:"date-selected-needs-source-approval",ruleId,selectedDate:firstYamaCandidate,finalDate:firstYamaCandidate,
    selectionBasis,evaluations,warnings:["parashurama-source-variant-candidate-only","source-and-publication-approval-required"],autoApproved:false};
}

export function resolveNarasimhaJayantiCandidates(candidateDays) {
  const fail = (status, warnings, evaluations = []) => ({
    status, ruleId: "narasimha-jayanti-smarta-review", evaluations,
    selectedDate: null, finalDate: null, autoApproved: false, warnings
  });
  if (!Array.isArray(candidateDays) || candidateDays.length !== 2) {
    return fail("insufficient-data", ["exactly-two-consecutive-local-days-required"]);
  }
  const days = candidateDays.slice().sort((a, b) => String(a?.date ?? "").localeCompare(String(b?.date ?? "")));
  const info = days.map(day => {
    const date = String(day?.date ?? "");
    const sunset = asDate(day?.sunset);
    const nextSunrise = asDate(day?.nextSunrise);
    const masa = String(day?.masa ?? "").replace(/^अधिक\s+/, "").trim();
    const paksha = String(day?.paksha ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !sunset || !nextSunrise ||
        nextSunrise <= sunset || masa !== "वैशाख" ||
        !["शुक्ल", "शुक्ल पक्ष"].includes(paksha) ||
        !Array.isArray(day?.tithis) || !day.tithis.length) return null;
    const nightMs = nextSunrise.getTime() - sunset.getTime();
    const pradosh = { start: sunset, end: new Date(sunset.getTime() + nightMs * 3 / 15) };
    const chaturdashi = day.tithis.map((row, index) => ({
      row, interval: asInterval(row), index
    })).filter(item => item.interval && item.interval.index === 13 &&
      (!item.row?.paksha || ["शुक्ल", "शुक्ल पक्ष"].includes(String(item.row.paksha))));
    const covered = chaturdashi.map(item => overlap(item.interval, pradosh)).filter(Boolean);
    const coverageMs = covered.reduce((sum, item) => sum + item.end.getTime() - item.start.getTime(), 0);
    return {
      date, sunset, nextSunrise, pradosh,
      chaturdashi, coverageMs,
      intervals: chaturdashi.map(item => ({
        start: item.interval.start.toISOString(), end: item.interval.end.toISOString()
      }))
    };
  });
  if (info.some(item => !item)) return fail("insufficient-data", [
    "local-sunset-next-sunrise-vaishakha-shukla-paksha-or-chaturdashi-data-missing"
  ]);
  const expected = new Date(info[0].sunset.getTime());
  expected.setUTCDate(expected.getUTCDate() + 1);
  if (expected.toISOString().slice(0, 10) !== info[1].sunset.toISOString().slice(0, 10)) {
    return fail("insufficient-data", ["candidate-days-are-not-consecutive"]);
  }
  const allTithis = info.flatMap(day => day.chaturdashi.map(item => item.interval));
  const cycleStart = info[0].sunset;
  const cycleEnd = info[1].nextSunrise;
  const anyChaturdashiInCycle = allTithis.some(item => overlap(item, { start: cycleStart, end: cycleEnd }));
  const evaluations = info.map(day => ({
    date: day.date,
    pradoshStart: day.pradosh.start.toISOString(),
    pradoshEnd: day.pradosh.end.toISOString(),
    chaturdashiPradoshCoverageMs: day.coverageMs,
    chaturdashiIntervals: day.intervals
  }));
  if (!anyChaturdashiInCycle) return fail("insufficient-data", [
    "vaishakha-shukla-chaturdashi-interval-not-found-in-candidate-cycle"
  ], evaluations);
  const coveredDays = info.filter(day => day.coverageMs > 0);
  let selectedDate, selectionBasis;
  if (coveredDays.length === 1) {
    selectedDate = coveredDays[0].date;
    selectionBasis = "unique-pradosh-vyapini-chaturdashi";
  } else if (coveredDays.length === 2) {
    selectedDate = info[1].date;
    selectionBasis = "dharmasindhu-both-pradoshas-later-day-to-avoid-trayodashi-contact";
  } else {
    selectedDate = info[1].date;
    selectionBasis = "dharmasindhu-no-pradosh-vyapti-second-day-to-avoid-trayodashi-contact";
  }
  return {
    status: "date-selected-needs-source-approval",
    ruleId: "narasimha-jayanti-smarta-review",
    selectedDate, finalDate: selectedDate, selectionBasis,
    evaluations,
    warnings: [
      "smarta-vaishakha-shukla-chaturdashi-pradosha-rule-applied",
      "dharmasindhu-second-day-fallback-applied-only-when-both-or-neither-pradosha-days",
      "source-and-publication-approval-required"
    ],
    autoApproved: false
  };
}
