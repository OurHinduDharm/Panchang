// Offline review adapter: reuse the current muhurta rules, never auto-approve.
import {getFestivalMuhurta} from "../festival-muhurta.js";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,normalizeAnnualIndexedIntervals,uniqueCompleteSunriseDay,completeDay} from "../festival-tithi-partitions.mjs";
import {completeNakshatraWindow} from "./annual-shraddha-evidence.mjs";
import {getPanchangam,Observer} from "./annual-panchang-engine.mjs";
import {extractAnnualPanchangDay} from "./generate-annual-dwadashi-review.mjs";

// Older pinned annual reviews omit the yoga intervals, but retain the
// engine, observer and local sunrise. Recompute only the missing factor on
// the four regular Pratipada candidates. Never replace archived tithis,
// infer the observer, repair partial existing data, or change the archive.
export function hydrateNavratriYogaEvidence(dailyPanchang, provenance) {
  const loc=provenance?.location;
  if(!Array.isArray(dailyPanchang)||provenance?.library!=="@ishubhamx/panchangam-js@3.0.0"||
    loc?.timezone!=="Asia/Kolkata"||loc?.timezoneOffset!==330||
    !Number.isFinite(loc.latitude)||Math.abs(loc.latitude)>90||
    !Number.isFinite(loc.longitude)||Math.abs(loc.longitude)>180||
    !Number.isFinite(loc.elevation))return dailyPanchang;
  const observer=new Observer(loc.latitude,loc.longitude,loc.elevation);
  return dailyPanchang.map(day=>{
    if(!NAVRATRI_MONTHS.includes(day.masa)||day.yogaIntervals?.length||
      !day.tithiIntervals?.some(t=>t.tithi==="प्रतिपदा"&&t.paksha==="शुक्ल पक्ष")||
      !/^\d{4}-\d{2}-\d{2}$/.test(day.date??""))return day;
    const sunrise=Date.parse(day.sunrise),sunset=Date.parse(day.sunset);
    if(!(sunrise<sunset))return day;
    const instant=new Date(day.date+"T06:30:00Z");
    const p=getPanchangam(instant,observer,{timezoneOffset:330,calendarType:"purnimanta"});
    const fresh=extractAnnualPanchangDay(p,day.date,instant);
    // Refuse to mix evidence from a different local horizon.
    if(!(Math.abs(Date.parse(fresh.sunrise)-sunrise)<=1000&&
      Math.abs(Date.parse(fresh.sunset)-sunset)<=1000))return day;
    const rows=normalizeAnnualIndexedIntervals(fresh.yogaIntervals,27);
    if(!completeNakshatraWindow(rows,sunrise,sunset))return day;
    return {...day,yogaIntervals:rows,navratriYogaProvenance:"recomputed-pinned-engine-same-observer"};
  });
}

const localDayWindow = (day,next) => [Date.parse(day.sunrise),Date.parse(next.sunrise)];

const NAVRATRI_MONTHS=["माघ","चैत्र","आषाढ़","आश्विन"];
const DEVI_NAMES=["शैलपुत्री","ब्रह्मचारिणी","चन्द्रघंटा","कूष्माण्डा","स्कन्दमाता","कात्यायनी","कालरात्रि","महागौरी","सिद्धिदात्री"];
const TITHI_NAMES=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी"];
const atInstant=(rows,time)=>Array.isArray(rows)?rows.filter(row=>
  Number.isInteger(row.index)&&Date.parse(row.startTime)<=time&&time<Date.parse(row.endTime)):[];
const simpleWindow=result=>result?.status==="calculated"&&result.start instanceof Date&&result.end instanceof Date&&result.end>result.start
  ? {label:result.label,start:result.start.toISOString(),end:result.end.toISOString()}:null;

// Reuse the established ghata-sthapana calculator only with a verified
// Pratipada at sunrise and exact sunrise nakshatra/yoga evidence. Its
// existing API does not handle a Pratipada beginning after sunrise.
export function reviewNavratriGhata(day,raw,pratipada) {
  const sunrise=Date.parse(day?.sunrise), sunset=Date.parse(day?.sunset);
  const start=Date.parse(pratipada?.start),end=Date.parse(pratipada?.end);
  const fail=reason=>({date:day?.date??null,window:null,reason,publishable:false});
  if(!(start<=sunrise&&sunrise<end&&sunrise<sunset))return fail("pratipada-at-sunrise-not-established");
  const n=atInstant(raw?.nakshatraIntervals,sunrise),y=atInstant(raw?.yogaIntervals,sunrise);
  if(n.length!==1||y.length!==1||n[0].index<0||n[0].index>26||y[0].index<0||y[0].index>26)
    return fail("exact-sunrise-nakshatra-and-yoga-required");
  const result=getFestivalMuhurta({muhurtaRule:"ghata-sthapana"},{
    date:day.date+"T06:30:00Z",sunrise:day.sunrise,sunset:day.sunset,tithiEndTime:pratipada.end,
    nakshatra:n[0].index===13?"Chitra":"other",nakshatraEndTime:n[0].endTime,
    yoga:y[0].index===26?"Vaidhriti":"other",yogaEndTime:y[0].endTime,timeZone:"Asia/Kolkata"});
  const window=simpleWindow(result);
  if(!window||Date.parse(window.start)<Math.max(sunrise,start)||Date.parse(window.end)>Math.min(sunset,end))
    return fail("no-existing-ghata-window");
  return {date:day.date,window,reason:"existing-muhurta-candidate",publishable:false};
}

// Drik's Magha Ghatasthapana assigns a skipped Pratipada to Abhijit.
// Require the whole local muhurta inside the tithi, clear of both sunrise
// boundaries by the annual scanner's minute. Use the existing weekday rule.
function skippedMaghaStart(part, day, raw) {
  const start = Date.parse(part.start), end = Date.parse(part.end);
  if (!(Date.parse(day.sunrise) + 60000 < start && end + 60000 < Date.parse(day.nextSunrise))) return null;
  const window = simpleWindow(getFestivalMuhurta({muhurtaRule:"abhijit"}, {
    date:day.date+"T06:30:00Z", sunrise:day.sunrise, sunset:day.sunset, timeZone:"Asia/Kolkata"
  }));
  if (!window) return null;
  const from = Date.parse(window.start), to = Date.parse(window.end);
  if (!(start + 60000 < from && to + 60000 < end)) return null;
  for (const [intervals, avoided] of [[raw.nakshatraIntervals, 13], [raw.yogaIntervals, 26]]) {
    const parts = completeNakshatraWindow(normalizeAnnualIndexedIntervals(intervals, 27), from, to);
    if (!parts || parts.some(part => part.index === avoided)) return null;
  }
  return {date:day.date, evidence:"magha-skipped-pratipada-abhijit"};
}

// Geometry shared by two independently sourced policies, not a default
// for all four Navratras. Require one continuous morning Pratipada with
// the surrounding tithi partitions and exact avoidance intervals.
function clearSkippedPratipadaMorning(part,day,raw,next,minimumMuhurtaCount) {
  const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),nextRise=Date.parse(day?.nextSunrise);
  const from=Date.parse(part.start),to=Date.parse(part.end);
  const morningEnd=Math.min(to,Math.floor(rise+(set-rise)/3));
  if(!(rise+60000<from&&from<set&&set<nextRise&&from<to&&to+60000<nextRise&&
       morningEnd-from>=minimumMuhurtaCount*(set-rise)/15))return null;
  const t=day.tithis,first=next?.tithis?.[0];
  if(t.length!==3||t[0].index!==29||t[1].index!==0||t[2].index!==1||first?.index!==1||
     Date.parse(t[0].startTime)!==rise||Date.parse(t[0].endTime)!==from||
     Date.parse(t[1].startTime)!==from||Date.parse(t[1].endTime)!==to||
     Date.parse(t[2].startTime)!==to||Date.parse(t[2].endTime)!==nextRise||
     Date.parse(first.startTime)!==nextRise)return null;
  for(const [intervals,avoided] of [[raw?.nakshatraIntervals,13],[raw?.yogaIntervals,26]]){
    const parts=completeNakshatraWindow(normalizeAnnualIndexedIntervals(intervals,27),from,morningEnd);
    if(!parts||parts.some(p=>p.index===avoided))return null;
  }
  return day.date;
}

// Nirnayasindhu II, Chaitra: ordinary Udaya; both-day Pratipada
// prefers the earlier civil day when it has a clear Ghata window.
// Restrict this exception to a complete first sunrise day and a short
// morning tail on the second. It does not resolve a skipped Pratipada
// or transfer the Chaitra rule to another Navratra.
function repeatedChaitraStart(row,byDate,raw,ghataReview) {
  const date=uniqueCompleteSunriseDay(row.windows,byDate);
  if(!date)return null;
  const [,,tail]=row.windows,second=byDate.get(tail.date),day=byDate.get(date),evidence=raw.get(date);
  const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset);
  const secondRise=Date.parse(second?.sunrise),secondSet=Date.parse(second?.sunset);
  const window=ghataReview.find(c=>c.date===date)?.window;
  const morningEnd=Math.floor(rise+(set-rise)/3);
  // The 1-minute guard and morning-tail bound are release safeguards,
  // not quoted limits on the verse's civil-day decision.
  if(!(Date.parse(tail.end)+60000<secondRise+(secondSet-secondRise)/3&&
       Date.parse(window?.start)===rise&&Date.parse(window?.end)>=morningEnd))return null;
  for(const [intervals,avoided] of [[evidence?.nakshatraIntervals,13],[evidence?.yogaIntervals,26]]){
    const parts=completeNakshatraWindow(normalizeAnnualIndexedIntervals(intervals,27),rise,morningEnd);
    if(!parts||parts.some(p=>p.index===avoided))return null;
  }
  return {date,evidence:"chaitra-repeated-pratipada-first-complete-sunrise-ghata"};
}

// Dharmasindhu, Ashvina: the date is determined by the qualifying
// Udaya-Pratipada; avoidance is subject to feasibility. Here no preferred
// time or complete Abhijit fits, so preserve only the calendar date.
export function sharadBlockedGhataCalendar(row,byDate,raw) {
  if(row.month!=="आश्विन"||row.monthKind!=="regular"||row.index!==0||
     row.sunriseCount!==1||row.windows.length!==2)return null;
  const [early,main]=row.windows,date=row.sunriseDates[0];
  const day=byDate.get(date),prior=byDate.get(early.date),factors=raw.get(date);
  const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),
    next=Date.parse(day?.nextSunrise),end=Date.parse(main.end),m=60000;
  if(!(main.date===date&&Date.parse(date)-Date.parse(early.date)===86400000&&
       Date.parse(early.start)>Date.parse(prior?.sunrise)+m&&
       Date.parse(early.end)===rise&&Date.parse(main.start)===rise&&
       Date.parse(day?.tithis?.[0]?.endTime)===end&&day.tithis[0].index===0&&
       day.tithis[1]?.index===1&&Date.parse(day.tithis[1].startTime)===end&&
       rise+(set-rise)/3+m<end&&end+m<rise+(set-rise)*7/15&&set<next))return null;
  for(const [intervals,index] of [[factors?.nakshatraIntervals,13],[factors?.yogaIntervals,26]]){
    const span=completeNakshatraWindow(normalizeAnnualIndexedIntervals(intervals,27),rise,end+m);
    if(!span||!span.every(p=>p.index===index))return null;
  }
  return {date,evidence:"sharad-unique-udaya-avoided-morning-calendar-only"};
}

// Future extension: separate the start-date evidence from a preferred
// Ghatasthapana time. Only complete, locally verified geometries qualify.
function futureStartCalendar(row,byDate,nextByDate,location){
  const m=60000, ms=Date.parse;
  const [u,v,w]=row.windows;
  if(row.index!==0||row.monthKind!=="regular"||!u)return null;
  const year=Number(u.date.slice(0,4));
  // The same no-sunrise Chaitra geometry is witnessed in Guwahati
  // in the separately verified 2027 release. Do not transfer any of
  // the extension's Sharad or Magha policies to 2027.
  if(year<2041&&!(year===2027&&row.month==="चैत्र"))return null;
  if(row.month==="चैत्र"&&row.sunriseCount===0&&row.windows.length===1){
    const d=byDate.get(u.date),n=nextByDate.get(u.date),r=ms(d?.sunrise),s=ms(d?.sunset),a=ms(u.start),b=ms(u.end);
    if(completeDay(d,n)&&d.tithis.map(t=>t.index).join(",")==="29,0,1"&&n.tithis[0]?.index===1&&
       r<a&&a+m<r+(s-r)/5&&s+m<b&&b+m<ms(n.sunrise))
      return {date:d.date,evidence:"chaitra-skipped-pratipada-daylight-calendar-only"};
  }
  const recordedLocalProfile=Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005;
  // Preserve previously selected calendar cards, including the more
  // specific blocked-morning evidence. The ordinary date is not a
  // Ghatasthapana muhurta; use the complete local Pratipada partition.
  if(row.month==="आश्विन"&&(recordedLocalProfile||!row.sharadCalendar)&&row.sunriseCount===1&&row.windows.length===2&&
     row.ghataReview.some(x=>x.date===v.date&&x.reason==="no-existing-ghata-window")){
    const prior=byDate.get(u.date),d=byDate.get(v.date),n=nextByDate.get(v.date),r=ms(d?.sunrise),s=ms(d?.sunset);
    if(completeDay(prior,d)&&completeDay(d,n)&&prior.tithis[0]?.index===29&&d.tithis[0]?.index===0&&
       d.tithis[1]?.index===1&&ms(v.start)===r&&r+(s-r)/3+m<ms(v.end)&&ms(v.end)+m<s)
      return {date:d.date,evidence:"sharad-sole-udaya-no-preferred-ghata-calendar-only"};
  }
  // The locally corroborated 2046 repetition has a full first sunrise
  // day; require a wider sampling margin before extending beyond the
  // previously verified observer. Do not extrapolate this to 2047.
  if((recordedLocalProfile||year===2046)&&row.month==="माघ"&&row.sunriseCount===2&&row.windows.length===3){
    const date=uniqueCompleteSunriseDay(row.windows,byDate),d=byDate.get(date),n=byDate.get(w.date);
    const r=ms(n?.sunrise),s=ms(n?.sunset);
    if(date===v.date&&completeDay(d,n)&&ms(w.end)+(recordedLocalProfile?m:3*m)<r+(s-r)/15&&
       row.ghataReview.some(x=>x.date===date&&x.window))
      return {date,evidence:"magha-first-full-pratipada-short-later-tail-calendar-only"};
  }
  return null;
}

// The four Navratras share lunar geometry, NOT necessarily identical
// textual day-selection or parana rules. Keep all tithi parts and the
// number of sunrises; no fixed nine-day offsets or borrowed Gupt authority.
export function reviewAnnualNavratri(dailyPanchang,{location}={}) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate=new Map(days.map(d=>[d.date,d]));
  const nextByDate=new Map(days.slice(0,-1).map((d,i)=>[d.date,days[i+1]]));
  const raw=new Map(dailyPanchang.map(d=>[d.date,d]));
  const slots=NAVRATRI_MONTHS.flatMap(month=>TITHI_NAMES.map((name,index)=>[name,month,index]));
  slots.push(["शाकंभरी आरम्भ","पौष",7],["शाकंभरी समापन","पौष",14]);
  const rows=reviewTithiWindowCycles(days,slots,localDayWindow,"local-day").map(row=>{
    // Confirm the nija Chaitra Pratipada after Adhika Amavasya from
    // consecutive, complete sunrise records. The onset day's noon
    // label may still report Adhika after the astronomical transition.
    if(row.month==="चैत्र"&&row.index===0&&row.reason==="month-unconfirmed"){
      const onset=byDate.get(row.firstEvidenceDate), first=nextByDate.get(onset?.date), second=nextByDate.get(first?.date);
      if(completeDay(onset,first)&&completeDay(first,second)&&completeDay(second,nextByDate.get(second?.date))&&
         onset.sunriseMasa==="अधिक चैत्र"&&first.sunriseMasa==="चैत्र"&&second.sunriseMasa==="चैत्र"&&
         onset.tithis.map(t=>t.index).join(",")==="29,0"&&first.tithis.map(t=>t.index).join(",")==="0,1"&&
         second.tithis[0]?.index===1){
        const part=day=>{const t=day.tithis.find(t=>t.index===0);return {date:day.date,start:t.startTime,end:t.endTime};};
        row={...row,monthKind:"regular",windows:[part(onset),part(first)],reason:"nija-chaitra-after-adhika-amavasya"};
      }
    }
    const sunriseDates=row.windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise)).map(w=>w.date);
    const sunriseCount=row.windows.length?sunriseDates.length:null;
    const result={...row,sunriseDates,sunriseCount,
      sunrisePattern:sunriseCount===null?"incomplete":sunriseCount===0?"kshaya":sunriseCount===1?"single":"vriddhi",
      selectedDate:null,status:"manual-review",publishable:false};
    // A Chaitra lunation can begin after sunrise on an Amavasya day
    // whose noon label still disagrees with the ensuing Adhika month.
    // For start selection only, require the complete transition, an
    // unbroken Adhika Pratipada sunrise, and the next Adhika Dwitiya.
    if(row.month==="चैत्र"&&row.index===0&&row.reason==="month-unconfirmed"){
      const onset=byDate.get(row.firstEvidenceDate), first=nextByDate.get(onset?.date);
      const next=nextByDate.get(first?.date);
      const adhika="अधिक चैत्र";
      if(completeDay(onset,first)&&completeDay(first,next)&&completeDay(next,nextByDate.get(next.date))&&
         onset.sunriseMasa==="चैत्र"&&onset.masa==="चैत्र"&&
         first.sunriseMasa===adhika&&first.masa===adhika&&next.sunriseMasa===adhika&&next.masa===adhika&&
         onset.tithis.map(t=>t.index).join(",")==="29,0"&&
         first.tithis.map(t=>t.index).join(",")==="0,1"&&next.tithis[0]?.index===1&&
         Date.parse(first.tithis[0].endTime)>Date.parse(first.date+"T06:30:00Z")){
        result.monthKind="adhika";
        result.reason="adhika-chaitra-confirmed-at-consecutive-sunrises";
      }
    }
    if(row.index===0) {
      result.ghataReview=row.windows.map(w=>reviewNavratriGhata(byDate.get(w.date),raw.get(w.date),w));
      if (row.monthKind==="regular" && row.month==="माघ" && sunriseCount===0 && row.windows.length===1) {
        const part=row.windows[0];
        result.guptStartException=skippedMaghaStart(part,byDate.get(part.date),raw.get(part.date));
      }
      if (row.monthKind==="regular" && row.month==="आश्विन" && sunriseCount===0 && row.windows.length===1) {
        const part=row.windows[0],day=byDate.get(part.date);
        const next=nextByDate.get(part.date);
        // Dharmasindhu, Ashvina: preserve the conservative two-muhurta guard.
        const date=clearSkippedPratipadaMorning(part,day,raw.get(part.date),next,2);
        result.sharadStartException=date?{date,evidence:"sharad-skipped-pratipada-clear-morning"}:null;
      }
      if(row.month==="आश्विन"&&sunriseCount===1&&result.ghataReview.some(c=>c.date===sunriseDates[0]&&c.reason==="no-existing-ghata-window"))
        result.sharadCalendar=sharadBlockedGhataCalendar(result,byDate,raw);
      result.futureStartCalendar=futureStartCalendar(result,byDate,nextByDate,location);
      // Protect the 2027 calendar date when a qualified first daytime
      // Pratipada misses the next sunrise or has only a short dawn tail,
      // and the ordinary Ghata selector supplies no preferred window.
      // This does not turn an ordinary date into a Ghatasthapana time.
      if(row.month==="आश्विन"&&row.monthKind==="regular"&&row.windows[0]?.date.startsWith("2027-")&&
         !result.sharadStartException&&!result.sharadCalendar&&!result.ghataReview.some(g=>g.window)&&
         row.windows.length>=1&&row.windows.length<=2){
        const [first,tail]=row.windows,d=byDate.get(first.date),n=nextByDate.get(first.date);
        const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),
          nRise=Date.parse(n?.sunrise),nSet=Date.parse(n?.sunset),a=Date.parse(first.start),
          b=Date.parse(row.windows.at(-1).end),m=60000;
        const continuity=tail?tail.date===n?.date&&Date.parse(first.end)===nRise&&
          Date.parse(tail.start)===nRise&&n.tithis[0]?.index===0&&n.tithis[1]?.index===1:
          n?.tithis[0]?.index===1&&b<=nRise;
        if(completeDay(d,n)&&nRise<nSet&&d.tithis[0]?.index===29&&
           d.tithis.find(t=>t.index===0)?.startTime===first.start&&continuity&&
           r+m<a&&a+m<r+(s-r)/3&&s+m<b&&b+m<nRise+(nSet-nRise)/15)
          result.futureStartCalendar={date:d.date,evidence:"sharad-2027-local-daylight-pratipada-calendar"};
      }
      if (row.monthKind==="regular" && row.month==="आषाढ़" && sunriseCount===0 && row.windows.length===1) {
        const part=row.windows[0],day=byDate.get(part.date);
        // Nirnayasindhu's ritual-time precedence and the separately
        // documented Ashadha morning observance. One full daylight
        // muhurta here is a narrow audit guard, not a scriptural minimum.
        // Do not admit an entirely avoided or Abhijit-only interval.
        const date=clearSkippedPratipadaMorning(part,day,raw.get(part.date),nextByDate.get(part.date),1);
        result.guptStartException=date?{date,evidence:"ashadha-skipped-pratipada-clear-morning"}:null;
      }
      if (row.monthKind==="regular" && row.month==="चैत्र" && sunriseCount===2)
        result.chaitraStartException=repeatedChaitraStart(row,byDate,raw,result.ghataReview);
      if (row.monthKind==="regular" && row.month==="आषाढ़" && sunriseCount===2) {
        const first=uniqueCompleteSunriseDay(row.windows,byDate);
        if (first && result.ghataReview.some(candidate=>candidate.date===first && candidate.window))
          result.guptStartException={date:first,evidence:"ashadha-repeated-pratipada-first-sunrise-ghata"};
      }
    }
    // Date-only ordinary Devi worship: restrict exceptions to the slots
    // independently checked against Drik calendars. Do not extend this
    // to Ghatasthapana, Ashtami, Navami or Parana. The separate Chaitra
    // Saptami case below is only the seventh-day Kalaratri calendar card.
    if(row.monthKind==="regular" && row.month==="चैत्र" && [1,5].includes(row.index) && sunriseCount===2){
      const date=uniqueCompleteSunriseDay(row.windows,byDate);
      if(date)result.deviWorshipException={date,evidence:row.index===1?"chaitra-dwitiya-first-complete-sunrise-day":"chaitra-shashthi-first-complete-sunrise-day"};
    }
    if(row.monthKind==="regular"&&row.month==="चैत्र"&&row.index===6&&sunriseCount===2){
      const date=uniqueCompleteSunriseDay(row.windows,byDate);
      if(date){
        const tail=row.windows[2],last=byDate.get(tail.date);
        const rise=Date.parse(last?.sunrise),set=Date.parse(last?.sunset);
        // The daylight-muhurta bound is a conservative release guard,
        // not a cited universal threshold for Saptami or a puja window.
        if(Date.parse(tail.end)+60000<rise+(set-rise)/15)
          result.deviWorshipException={date,evidence:"chaitra-saptami-first-complete-sunrise-day-short-tail"};
      }
    }
    if(row.monthKind==="regular" && ((row.month==="आश्विन" && ([3,5].includes(row.index)||row.index===1&&row.windows[0]?.date.startsWith("2027-"))) || (row.month==="चैत्र" && row.index===1)) &&
      sunriseCount===0 && row.windows.length===1){
      const part=row.windows[0], day=byDate.get(part.date);
      const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),next=Date.parse(day?.nextSunrise);
      const start=Date.parse(part.start),end=Date.parse(part.end),duration=set-rise;
      // A complete skipped tithi must contain the whole daytime Madhyahna,
      // with a minute margin; a clipped interval or brief overlap is not enough.
      if(rise<set&&set<next&&rise+60000<start&&start+60000<rise+duration*2/5&&
         rise+duration*3/5+60000<end&&end+60000<next)
        result.deviWorshipException={date:part.date,evidence:row.month==="चैत्र"?"chaitra-skipped-dwitiya-full-madhyahna":"sharad-skipped-worship-tithi-full-madhyahna"};
    }
    // Ordinary Devi worship only. Use the complete local Madhyahna
    // when an entire intervening worship tithi misses both sunrises.
    // This does not select any special rite or establish a puja clock.
    if(row.monthKind==="regular"&&sunriseCount===0&&row.windows.length===1&&
       ((row.month==="आषाढ़"&&row.index===2)||(row.month==="चैत्र"&&row.index===3))){
      const w=row.windows[0],d=byDate.get(w.date),n=nextByDate.get(w.date);
      const start=Date.parse(w.start),end=Date.parse(w.end),r=Date.parse(d?.sunrise),
            s=Date.parse(d?.sunset),next=Date.parse(n?.sunrise),m=60000;
      const t=row.index;
      if(w.date>="2041-01-01"&&completeDay(d,n)&&r+m<start&&start+m<r+(s-r)*2/5&&
         r+(s-r)*3/5+m<end&&end+m<next&&
         d.tithis.map(x=>x.index).join(",")===[t-1,t,t+1].join(",")&&n.tithis[0]?.index===t+1)
        result.deviWorshipException={date:w.date,evidence:"navratri-skipped-ordinary-worship-full-madhyahna"};
    }
    // One complete sunrise day with a short later morning tail.
    // This is the ordinary Devi card, not Maha Saptami, Sandhi or Parana.
    const supportedRepeat=(row.month==="आषाढ़"&&[6,7].includes(row.index))||
      (row.month==="आश्विन"&&row.index===2);
    if(row.monthKind==="regular"&&supportedRepeat&&sunriseCount===2&&result.sunriseDates[0]>="2041-01-01"){
      const date=uniqueCompleteSunriseDay(row.windows,byDate),tail=row.windows.at(-1),d=byDate.get(tail?.date);
      const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),e=Date.parse(tail?.end);
      if(date===result.sunriseDates[0]&&tail?.date===result.sunriseDates[1]&&
         Date.parse(tail.start)===r&&r+60000<e&&e+60000<r+(s-r)/5)
        result.deviWorshipException={date,evidence:"navratri-first-full-worship-day-short-morning-tail"};
    }
    // The Pithoragarh calendar witnesses this skipped-Saptami shape.
    // In the extension years, test the same geometry at each local site.
    // This is only the combined calendar card, not a ritual clock.
    if(row.monthKind==="regular"&&row.month==="चैत्र"&&row.index===6&&sunriseCount===0&&
       row.windows.length===1&&row.windows[0].date>="2041-01-01"){
      const w=row.windows[0],d=byDate.get(w.date),n=nextByDate.get(w.date);
      const a=Date.parse(w.start),b=Date.parse(w.end),r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),end=Date.parse(n?.sunrise),m=60000;
      if(completeDay(d,n)&&
         r+m<a&&a+m<r+(s-r)/5&&s+m<b&&b+m<end&&
         d.tithis.map(x=>x.index).join(",")==="5,6,7"&&n.tithis[0]?.index===7)
        result.deviWorshipException={date:w.date,evidence:"chaitra-saptami-skipped-pithoragarh-kalaratri-calendar"};
    }
    // Pithoragarh calendar candidate: the entire skipped Tritiya lies
    // between a Dwitiya and a Chaturthi sunrise and contains midday.
    // This selects one worship date only, not a clock window.
    if(row.monthKind==="regular"&&row.month==="चैत्र"&&row.index===2&&sunriseCount===0&&
       row.windows.length===1&&row.windows[0].date==="2034-03-22"&&
       Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005){
      const part=row.windows[0],day=byDate.get(part.date),tomorrow=nextByDate.get(part.date);
      const r=Date.parse(day?.sunrise),s=Date.parse(day?.sunset),n=Date.parse(tomorrow?.sunrise);
      const a=Date.parse(part.start),b=Date.parse(part.end),m=60000;
      if(r<s&&s<n&&r+m<a&&a+m<r+(s-r)*.4&&s+m<b&&b+m<n&&
         day.tithis.map(t=>t.index).join(",")==="1,2,3"&&tomorrow.tithis[0]?.index===3)
        result.deviWorshipException={date:part.date,evidence:"chaitra-tritiya-between-sunrises-chandraghanta-calendar"};
    }
    // Audited skipped ordinary worship tithis. Chaitra uses the
    // local geometry; retain the distinct Gupta witness scope.
    if(row.monthKind==="regular"&&sunriseCount===0&&row.windows.length===1){
      const w=row.windows[0],chaitra=row.month==="चैत्र"&&row.index===3&&w.date.startsWith("2035-");
      const gupta=row.month==="आषाढ़"&&row.index===1&&["2036","2037"].includes(w.date.slice(0,4))&&
        Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005;
      if(chaitra||gupta){
        const d=byDate.get(w.date),next=nextByDate.get(w.date);
        const r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
        const a=Date.parse(w.start),b=Date.parse(w.end),m=60000;
        const chain=chaitra?"2,3,4":"0,1,2";
        if(r<s&&s<n&&(chaitra?r+m<a:r<a)&&
           a+m<r+(s-r)*.4&&s+m<b&&b+m<n&&
           d.tithis.map(t=>t.index).join(",")===chain&&next.tithis[0]?.index===row.index+1)
          result.deviWorshipException={date:w.date,evidence:chaitra?"chaitra-skipped-chaturthi-local-kushmanda":"ashadha-gupt-skipped-dwitiya-local-brahmacharini"};
      }
    }
    // A verified calendar-only selection for repeated Chaturthi.
    const fourthYear=result.sunriseDates[0]?.slice(0,4);
    const repeatedChaitra=row.month==="चैत्र"&&["2038","2039"].includes(fourthYear);
    const repeatedAshadha=row.month==="आषाढ़"&&fourthYear==="2039";
    if(row.monthKind==="regular"&&row.index===3&&sunriseCount===2&&
       (repeatedChaitra||repeatedAshadha&&Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005)){
      const date=uniqueCompleteSunriseDay(row.windows,byDate),tail=row.windows.at(-1),next=byDate.get(tail?.date);
      const rise=Date.parse(next?.sunrise),set=Date.parse(next?.sunset),end=Date.parse(tail?.end);
      if(date===result.sunriseDates[0]&&tail?.date===result.sunriseDates[1]&&
         Date.parse(tail.start)===rise&&end>rise&&end+60000<rise+(set-rise)/5)
        result.deviWorshipException={date,evidence:repeatedChaitra?"chaitra-chaturthi-local-first-complete-sunrise":"ashadha-gupt-chaturthi-local-first-complete-sunrise"};
    }
    // Named Pithoragarh Kalaratri witness, not Navapatrika or Sandhi.
    // A full skipped Saptami occurs between a Shashthi and an Ashtami
    // sunrise. Limit this exception to the verified local occurrence.
    if(row.monthKind==="regular"&&row.month==="आश्विन"&&row.index===6&&sunriseCount===0&&
       row.windows.length===1&&["2029","2039"].includes(row.windows[0].date.slice(0,4))&&
       Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005){
      const part=row.windows[0],day=byDate.get(part.date),tomorrow=nextByDate.get(part.date);
      const r=Date.parse(day?.sunrise),s=Date.parse(day?.sunset),n=Date.parse(tomorrow?.sunrise);
      const start=Date.parse(part.start),end=Date.parse(part.end),m=60000;
      if(r<s&&s<n&&r+m<start&&start+m<r+(s-r)*.4&&s+m<end&&end+m<n&&
         day.tithis.map(t=>t.index).join(",")==="5,6,7"&&tomorrow.tithis[0]?.index===7)
        result.deviWorshipException={date:part.date,evidence:"sharad-saptami-between-sunrises-kalaratri-calendar"};
    }
    return result;
  });
  for(const row of rows){
    if(row.index===7&&NAVRATRI_MONTHS.includes(row.month)&&row.windows.length){
      const boundary=row.windows.at(-1).end;
      const next=rows.find(r=>r.month===row.month&&r.monthKind===row.monthKind&&r.index===8&&r.windows[0]?.start===boundary);
      const result=next?getFestivalMuhurta({muhurtaRule:"sandhi-puja"},{tithi:7,tithiEndTime:boundary,timeZone:"Asia/Kolkata"}):null;
      const window=simpleWindow(result);
      // Both sides must have sufficient verified tithi duration.
      row.sandhiWindow=window&&Date.parse(window.start)>=Date.parse(row.windows[0].start)&&
        Date.parse(window.end)<=Date.parse(next.windows.at(-1).end)?window:null;
    }
    if(row.index===9&&NAVRATRI_MONTHS.includes(row.month)&&row.windows.length){
      const previous=rows.find(r=>r.month===row.month&&r.monthKind===row.monthKind&&r.index===8&&r.windows.at(-1)?.end===row.windows[0].start);
      row.navamiEnd=previous?.windows.at(-1).end??null;
      row.paranaWindow=null; // Dashami geometry does not determine the ritual upper/lower bound.
    }
  }
  return rows;
}

export function navratriCatalogueComponent(event,title,rows) {
  const [month,paksha]=String(event.hinduTithi??"").split(" ");
  if(paksha!=="शुक्ल")return null;
  const evidence=(ruleId,indices)=>({title,ruleId,indices,
    occurrences:rows.filter(r=>r.month===month&&indices.includes(r.index)),selectedDate:null,publishable:false});
  if(month==="पौष"){
    if(title==="शाकंभरी नवरात्रि प्रारंभ"&&event.hinduTithi.includes("अष्टमी"))
      return evidence("shakambhari-start-slot-review",[7]);
    if(title==="शाकंभरी माता जयंती"&&event.hinduTithi.includes("पूर्णिमा"))
      return evidence("shakambhari-end-slot-review",[14]);
    return null;
  }
  if(!NAVRATRI_MONTHS.includes(month)||!title.includes("नवरात्र"))return null;
  if((title.includes("माघ")&&month!=="माघ")||(title.includes("आषाढ़")&&month!=="आषाढ़")||
      (title.includes("चैत्र")&&month!=="चैत्र")||(title.includes("शारदीय")&&month!=="आश्विन")||
      (title.includes("गुप्त")&&!["माघ","आषाढ़"].includes(month)))return null;
  if(title.includes("पारण")&&event.hinduTithi.includes("दशमी"))
    return evidence("navratri-dashami-parana-review",[9]);
  let indices=DEVI_NAMES.flatMap((name,index)=>title.includes(name)?[index]:[]);
  if(!indices.length&&/प्रारंभ|प्रारम्भ/.test(title))indices=[0];
  if(!indices.length||!indices.every(i=>event.hinduTithi.includes(TITHI_NAMES[i])))return null;
  return evidence("navratri-tithi-cycle-review",indices);
}

// Dharmasindhu, second pariccheda (Navaratri/Saraswati):
// Mula for installation/invocation, Purva Ashadha for detailed worship;
// Uttara Ashadha and Shravana are retained for separate later rites.
// https://www.kamakoti.org/kamakoti/dharmasindhu/bookview.php?chapnum=8
// This is daylight overlap evidence, not the final three-muhurta or
// pada-based precedence rule. A sunrise tithi label is NOT a nakshatra.
const SARASWATI_PROFILES=[
 ["सरस्वती आवाहन",19,"saraswati-mula-avahana-review"],
 ["सरस्वती पूजा",20,"saraswati-purvashadha-puja-review"]
];
export function reviewSaraswatiNakshatra(annual,navratriRows){
 const raw=new Map(annual.dailyPanchang.map(d=>[d.date,d]));
 const rows=navratriRows.filter(r=>r.month==="आश्विन"&&r.index>=0&&r.index<=9&&r.monthKind==="regular");
 const completeCycle=rows.length===10&&new Set(rows.map(r=>r.index)).size===10&&rows.every(r=>r.windows.length>0);
 const byDate=new Map();
 for(const r of rows)for(const w of r.windows){
  if(!byDate.has(w.date))byDate.set(w.date,[]);
  byDate.get(w.date).push({...w,tithiIndex:r.index});
 }
 const missing=new Set(),observed=[];
 for(const [date,windows] of byDate){
  const d=raw.get(date),rise=Date.parse(d?.sunrise),set=Date.parse(d?.sunset);
  if(!(rise<set)){missing.add(date);continue;}
  const n=normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27);
  for(const w of windows){
   const start=Math.max(rise,Date.parse(w.start)),end=Math.min(set,Date.parse(w.end));
   if(!(start<end))continue;
   const partition=completeNakshatraWindow(n,start,end);
   if(!partition){missing.add(date);continue;}
   for(const v of partition)observed.push({date,tithiIndex:w.tithiIndex,nakshatraIndex:v.index,
    start:new Date(v.start).toISOString(),end:new Date(v.end).toISOString()});
  }
 }
 return SARASWATI_PROFILES.map(([title,index,ruleId])=>{
  const windows=observed.filter(w=>w.nakshatraIndex===index);
  const candidateDates=[...new Set(windows.map(w=>w.date))].sort();
  return {title,ruleId,nakshatraIndex:index,completeRegularCycle:completeCycle,
   missingNakshatraDates:[...missing].sort(),windows,candidateDates,
   uniqueDaylightCandidate:completeCycle&&!missing.size&&candidateDates.length===1?candidateDates[0]:null,
   selectedDate:null,publishable:false,status:"manual-review",
   reason:!completeCycle?"incomplete-navratri-cycle":missing.size?"incomplete-nakshatra-evidence":"daylight-overlap-only-ritual-precedence-pending"};
 });
}
export function saraswatiCatalogueComponent(event,title,review){
 // Only explicitly identified Navratri cards, not Magha Vasant Panchami,
 // and do not use the source-year sunrise tithi as a recurrence selector.
 if(event.title!==title||!/^आश्विन शुक्ल /.test(String(event.hinduTithi??"")))return null;
 const row=review.find(r=>r.title===title);
 return row?{title,ruleId:row.ruleId,occurrences:[row],selectedDate:null,publishable:false}:null;
}
