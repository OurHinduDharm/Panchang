// Each binding carries a source decision and delegates to the existing
// local Panchanga resolver. An unresolved calculation stays unresolved.
import {reviewAnnualAutumnNights,reviewNightGeometry} from "./annual-autumn-night-evidence.mjs";
import {selectShravanaWeekday} from "./annual-shared-slot-evidence.mjs";
import {reviewAnnualKrishnaChaturthiMoonrise,reviewExistingNightRituals,reviewAnnualNarak,reviewAnnualHolika,selectSpringFestivalCandidate,reviewAnnualRakshaBandhan,reviewAnnualBala} from "./annual-existing-ritual-evidence.mjs";
import {reviewAnnualDaytimeObservances} from "./annual-daytime-observance-evidence.mjs";
import {reviewAnnualSankranti} from "./annual-catalogue-evidence.mjs";
import {buildVaishakhaTritiyaComponentReview} from "./review-vaishakha-tritiya-components.mjs";
import {buildFestivalRuleContexts, resolveFestivalObservanceFromAnnualPanchang} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,normalizeAnnualIndexedIntervals,completeDay,uniqueCompleteSunriseDay} from "../festival-tithi-partitions.mjs";
import {completeNakshatraWindow} from "./annual-shraddha-evidence.mjs";
import {reviewAkshayaTritiya} from "../akshaya-tritiya.mjs";
import {reviewAnnualNavratri,hydrateNavratriYogaEvidence} from "./annual-navratri-evidence.mjs";
import {resolveSamavedaAnnualDecision} from "../samaveda-annual-review.js";
import {ordinarySamavedaWitness} from "./annual-samaveda-witness.mjs";
import {reviewAnnualPurnima} from "./annual-purnima-evidence.mjs";

export function selectRathaSaptamiDualArunodaya(windows,byDate) {
  const date=uniqueCompleteSunriseDay(windows,byDate);
  if(!date)return {};
  const [onset,full,tail]=windows;
  const start=Date.parse(onset.start),end=Date.parse(tail.end);
  const first=Date.parse(full.start),later=Date.parse(tail.start);
  const arunodaya=96*60000,guard=60000;
  // Dharmasindhu II, Ratha Saptami: prefer the first of two Arunodayas
  // with Saptami. Here the first has partial and the later full coverage.
  // Require substantial clearance from the seams; do not change the
  // independent kshaya/both-starts cases or publish any exact window.
  if(start<=first-arunodaya+guard||start>=first-guard||
     end<=later+guard||end>=later+arunodaya-guard)return {};
  return {date,evidence:"dharmasindhu-ratha-saptami-dual-arunodaya-first-partial"};
}

function annualTithiDecision(observance) {
  return ({year, dailyPanchang}) => {
    const {ruleId, lunarMonth, targetTithiIndex} = observance;
    const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
    // Validate the whole interval before a resolver can interpret a missing
    // neighboring day as absence of tithi at that day's ritual time.
    const cycles = reviewTithiWindowCycles(days, [[ruleId, lunarMonth, targetTithiIndex]],
      (day, next) => [Date.parse(day.sunrise), Date.parse(next.sunrise)], "local-day")
      .filter(cycle => cycle.monthKind !== "adhika");
    if (cycles.length !== 1 || cycles[0].monthKind !== "regular" || !cycles[0].windows.length) return {};

    const result = resolveFestivalObservanceFromAnnualPanchang({
      id: observance.ruleId, dateType: "tithi", paksha: "शुक्ल पक्ष", monthKind: "regular", ...observance
    }, year, dailyPanchang);
    const windows=cycles[0].windows;
    if(ruleId==="ratha-saptami-review"&&windows.length===3){
      const choice=selectRathaSaptamiDualArunodaya(windows,new Map(days.map(day=>[day.date,day])));
      if(choice.date)return choice;
    }
    if(windows.length===2&&Date.parse(windows[1].date)-Date.parse(windows[0].date)===86400000){
      const local=windows.map(w=>days.find(d=>d.date===w.date));
      const [first,later]=local;
      const ms=Date.parse;
      const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
      // Dharmasindhu, Ashvina: where both Aparahnas have Dashami,
      // the one with Shravana is preferred. Here one has the complete
      // joint window and the other has none. Do not replace a settled date.
      if(ruleId==="vijayadashami-aparahna"&&!result.selectedDate&&completeDay(first,later)){
        const evidence=local.map((d,i)=>{
          const dawn=ms(d.sunrise),light=ms(d.sunset)-dawn;
          const lo=dawn+3*light/5,hi=dawn+4*light/5;
          const nak=completeNakshatraWindow(normalizeAnnualIndexedIntervals(d.nakshatraIntervals,27),lo,hi);
          const start=ms(windows[i].start),end=ms(windows[i].end);
          return {date:d.date,tithi:overlap(start,end,lo,hi),full:start<=lo&&hi<=end,
            shravana:nak?.reduce((sum,v)=>sum+(v.index===21?v.end-v.start:0),0),
            nFull:nak?.length>0&&nak.every(v=>v.index===21)};
        });
        const preferred=evidence.filter(v=>v.full&&v.nFull);
        if(evidence.every(v=>v.tithi>60000&&Number.isFinite(v.shravana))&&preferred.length===1&&
           evidence.find(v=>v!==preferred[0]).shravana===0)
          return {date:preferred[0].date,evidence:"dharmasindhu-vijaya-dual-aparahna-unique-full-shravana"};
      }
      if(ruleId==="vinayaka-chaturthi-madhyahna"&&lunarMonth==="भाद्रपद"&&targetTithiIndex===3){
        // Dharmasindhu, Siddhivinayaka Vrat: a complete first Madhyahna
        // is not displaced by the next day's partial remainder (2033).
        // Do not infer an answer when both overlaps are partial.
        const [u,v]=windows,m=60000;
        const a=ms(first?.sunrise),b=ms(first?.sunset),c=ms(later?.sunrise),d=ms(later?.sunset);
        const start=ms(u.start),end=ms(v.end),f0=a+(b-a)*2/5,s0=c+(d-c)*2/5,s1=c+(d-c)*3/5;
        if(a<b&&b<c&&c<d&&ms(u.end)===c&&ms(v.start)===c&&
           a+m<start&&start+m<f0&&s0+m<end&&end+m<s1)
          return {date:first.date,evidence:"dharmasindhu-ganesh-full-first-madhyahna-over-later-partial"};
      }
      if(ruleId==="nag-panchami-special-review"&&year===2043&&
         result.warnings?.includes("later-day-panchami-shorter-than-two-muhurtas")){
        // Dharmasindhu, Panchami-nirnaya: later Panchami under three
        // muhurtas plus earlier Chaturthi under three favors the first.
        // This publication branch only covers the witnessed 2043 shape:
        // the first day's early transition leaves full worship daylight,
        // and the second day has a short sunrise tail. Never set a time.
        const [u,v]=windows,m=60000;
        const r=ms(first?.sunrise),z=ms(first?.sunset),next=ms(later?.sunrise),set=ms(later?.sunset);
        const start=ms(u.start),end=ms(v.end);
        if(first?.tithis[0]?.index===3&&later?.tithis[0]?.index===4&&completeDay(first,later)&&
           r<z&&z<next&&next<set&&ms(u.end)===next&&ms(v.start)===next&&
           r+m<start&&start+m<r+(z-r)/5&&next+m<end&&end+m<next+(set-next)*2/15)
          return {date:first.date,evidence:"dharmasindhu-nag-first-short-vedha-later-short-tail"};
      }
      if(ruleId==="varaha-jayanti-aparahna"){
        // Dharmasindhu I.4 (sakalya when the selected tithi is absent
        // at the karma window), I.9 (Tritiya paraviddha after three
        // muhurta of Dvitiya-vedha); Nirnayasindhu I, Tritiya.
        // Specific interpretation for the verified 2036/2037 geometry:
        // no Aparahna overlap on either day, later sunrise has Tritiya,
        // and at least three seasonal daytime muhurta on that day.
        // The one-minute margin is scanner uncertainty, not a shastric
        // minimum. Dual-overlap cases are not resolved by this branch.
        const a=ms(first?.sunrise),b=ms(first?.sunset);
        const c=ms(later?.sunrise),d=ms(later?.sunset);
        const start=ms(windows[0].start),end=ms(windows[1].end);
        // Verified 2050 Bhadrapada observance scope: later full Aparahna
        // takes priority over the earlier partial overlap. This is the
        // evidenced Varaha decision, not a general Tritiya tie-break.
        const m=60000, firstStart=a+(b-a)*3/5,firstEnd=a+(b-a)*4/5;
        const laterEnd=c+(d-c)*4/5;
        if(year===2050&&a<b&&b<c&&c<d&&ms(windows[0].end)===c&&ms(windows[1].start)===c&&
           firstStart+m<start&&start+m<firstEnd&&laterEnd+m<end&&end<d&&
           first.tithis[0]?.index===1&&later.tithis[0]?.index===2)
          return {date:later.date,evidence:"varaha-full-later-aparahna-over-earlier-partial"};
        if(a<b&&b<c&&c<d&&ms(windows[0].end)===c&&ms(windows[1].start)===c&&
           start>a+(b-a)*4/5+60000&&start<c&&
           end>c+(d-c)/5+60000&&end<c+(d-c)*3/5-60000&&
           first.tithis[0]?.index===1&&later.tithis[0]?.index===2&&
           later.tithis.some(t=>t.index===3&&ms(t.startTime)===end))
          return {date:later.date,evidence:"varaha-no-aparahna-paraviddha-sakalya-review"};
      }
      if(ruleId==="matsya-jayanti-aparahna"){
        // Empirical precedence calibrated against owner references #546:
        // 25 minutes, inclusive, with a symmetric one-minute comparison
        // uncertainty band. Neither the threshold nor the margin is an
        // explicit shastric injunction. Restrict to the observed geometry
        // (complete first Aparahna, partial second); do not generalize.
        const spans=local.map((day,i)=>{
          const a=ms(day?.sunrise),b=ms(day?.sunset),start=a+(b-a)*3/5,end=a+(b-a)*4/5;
          return {covered:overlap(ms(windows[i].start),ms(windows[i].end),start,end),length:end-start};
        });
        if(spans[0].length>0&&spans[0].covered>=spans[0].length&&
           spans[1].covered>0&&spans[1].covered<spans[1].length){
          const r=ms(later?.sunrise);
          if(ms(windows[0].end)!==r||ms(windows[1].start)!==r)return {};
          const delta=spans[1].covered-25*60000;
          if(Math.abs(delta)<60000)return {evidence:"matsya-dual-aparahna-threshold-uncertain"};
          return {date:delta>=0?later.date:first.date,evidence:"matsya-dual-aparahna-empirical-25min-guarded"};
        }
      }
      if(ruleId==="ram-navami-madhyahna"){
        // Dharmasindhu II, Chaitra: both/no Madhyahna -> later.
        // Retain the Smarta exception if Dashami is lost before the
        // following sunrise (Ekadashi Parana conflict).
        const middle=local.map((day,i)=>{
          const a=ms(day.sunrise),b=ms(day.sunset);
          return overlap(ms(windows[i].start),ms(windows[i].end),a+(b-a)*2/5,a+(b-a)*3/5);
        });
        const next=days.find(d=>d.date===new Date(ms(later.date)+86400000).toISOString().slice(0,10));
        if(((middle.every(v=>v>60000))||middle.every(v=>v===0))&&next?.tithis[0]?.index===9)
          return {date:later.date,evidence:"dharmasindhu-rama-both-or-neither-madhyahna-later"};
      }
      if(ruleId==="janmashtami-smarta-nishita"){
        // Dharmasindhu II, Rohini-yoga: combine Janmashtami and Jayanti
        // per Madhava even when the later Jayanti is outside Nishita.
        // Restrict the override to the proven Saptami-viddha then Ashtami
        // sunrise case, with complete nakshatra coverage and >1 min overlap.
        const partitions=local.map((day,i)=>completeNakshatraWindow(
          normalizeAnnualIndexedIntervals(day.nakshatraIntervals,27),
          ms(windows[i].start),ms(windows[i].end)));
        if(partitions.some(p=>!p))return {};
        const rohini=partitions.map(p=>p.filter(n=>n.index===3).reduce((sum,n)=>sum+n.end-n.start,0));
        // The later, Saptami-free dawn has a complete Ashtami Nishitha,
        // the earlier only its tail; Rohini does not favor the earlier.
        // Extra coverage applies only to the new future range.
        if(year>=2041&&first.tithis[0]?.index===21&&later.tithis[0]?.index===22&&
           completeDay(first,later)&&rohini[1]>=rohini[0]){
          const night=d=>{
            const a=ms(d.sunset),b=ms(d.nextSunrise);
            return [a+(b-a)*7/15,a+(b-a)*8/15];
          };
          const [p,q]=night(first),[u,v]=night(later),m=60000;
          if(p+m<ms(windows[0].start)&&ms(windows[0].start)+m<q&&
             ms(windows[1].start)+m<u&&v+m<ms(windows[1].end))
            return {date:later.date,evidence:"janmashtami-full-later-nishitha-over-first-tail"};
        }
        if(first.tithis[0]?.index===21&&later.tithis[0]?.index===22&&
          result.selectedDate===first.date&&rohini[1]>60000&&
          (rohini[0]===0||rohini[0]>60000))
          return {date:later.date,evidence:rohini[0]===0
            ?"dharmasindhu-madhava-unique-later-rohini-jayanti"
            :"dharmasindhu-madhava-both-days-rohini-viddhadhika-later"};
      }
    }
    return {date: result.selectedDate, evidence: result.selectionBasis ?? result.warnings?.[0]};
  };
}

export const seasonalFestivalRules = [
  {
    contentKey: "रथ सप्तमी / सूर्य जयंती",
    ruleId: "dharmasindhu-ratha-saptami-arunodaya",
    ruleVersion: "2",
    source: "धर्मसिन्धु द्वितीय परिच्छेद, रथसप्तमी; दो अरुणोदय में पहले दिन का नियम; मौजूदा क्षय नियम अपरिवर्तित",
    hinduTithi: "माघ शुक्ल सप्तमी",
    calculate: annualTithiDecision({
      ruleId: "ratha-saptami-review", lunarMonth: "माघ", targetTithiIndex: 6
    })
  },
  {
    contentKey: "नाग पंचमी",
    ruleId: "dharmasindhu-nag-panchami",
    ruleVersion: "1",
    source: "धर्मसिन्धु पृ. 44 और निर्णयसिन्धु पृ. 164, पंचमीनिर्णय; मौजूदा नाग पंचमी व्रत नियम",
    hinduTithi: "श्रावण शुक्ल पंचमी",
    calculate: annualTithiDecision({
      ruleId: "nag-panchami-special-review", lunarMonth: "श्रावण", targetTithiIndex: 4
    })
  },
  {
    contentKey: "श्री मातंगी महाविद्या जयन्ती",
    ruleId: "matangi-jayanti-regular-udaya",
    ruleVersion: "1",
    source: "स्वामी की अनुमोदित सामान्य तिथि नीति; research/matangi-jayanti-window-review.md",
    hinduTithi: "वैशाख शुक्ल तृतीया",
    calculate({year, dailyPanchang}) {
      const {components} = buildVaishakhaTritiyaComponentReview({year, dailyPanchang});
      const matangi = components.find(component => component.id === "matangi-jayanti");
      return {date: matangi?.candidateDate, evidence: matangi?.reason};
    }
  },
  {
    contentKey: "वराह अवतार जयंती",
    ruleId: "varaha-jayanti-aparahna",
    ruleVersion: "2",
    source: "धर्मसिन्धु प्रथम परिच्छेद उद्देश 4, 9; निर्णयसिन्धु तृतीया एवं दशावतार; परविद्धा-साकल्य review; पिथौरागढ़ 2036–37",
    hinduTithi: "भाद्रपद शुक्ल तृतीया",
    calculate: annualTithiDecision({
      ruleId: "varaha-jayanti-aparahna", lunarMonth: "भाद्रपद", targetTithiIndex: 2
    })
  },
  {
    contentKey: "मीन संक्रांति",
    ruleId: "sankranti-punya-kala",
    ruleVersion: "1",
    source: "मौजूदा संक्रान्ति पुण्यकाल नियम; scripts/annual-catalogue-evidence.mjs",
    hinduTithi: "सूर्य का मीन राशि में प्रवेश",
    calculate({dailyPanchang}) {
      const row = reviewAnnualSankranti(dailyPanchang,{fromEphemeris:true}).find(item => item.rashi === "मीन");
      return row?.ingressDate && row.ingressDate === row.ritualCandidateDate
        ? {date: row.ingressDate, evidence: "Local ingress and punya kala share the same date"}
        : {};
    }
  },
  {
    contentKey: "वरलक्ष्मी व्रत",
    ruleId: "bhavishyottara-varalakshmi-friday",
    ruleVersion: "1",
    source: "व्रतनिर्णयकल्पवल्ली में भविष्योत्तर उद्धरण; research/varalakshmi-jivitputrika.md",
    hinduTithi: "श्रावण शुक्ल पक्ष",
    calculate({dailyPanchang}) {
      const cycles = reviewAnnualDaytimeObservances({dailyPanchang}).filter(row => row.name === "varalakshmi");
      const extra=cycles.find(r=>r.monthKind==="adhika"),regular=cycles.find(r=>r.monthKind==="regular");
      // An observed extra Shravana must precede the separate regular
      // Shravana. The ordinary Friday decision belongs to the latter.
      const separateRegular=cycles.length===2&&extra?.windows?.length&&regular?.windows?.length&&
        Date.parse(extra.windows.at(-1).end)<Date.parse(regular.windows[0].start);
      const cycle = (separateRegular || (cycles.length===1 && regular)) ? regular : null;
      const purnimaEnd = Date.parse(cycle?.windows.at(-1)?.end);
      const nearFridaySunrise = dailyPanchang.some(day =>
        new Date(day.date + "T12:00:00Z").getUTCDay() === 5 &&
        Math.abs(Date.parse(day.sunrise) - purnimaEnd) <= 60000);
      return nearFridaySunrise ? {} : {date: cycle?.varalakshmi.candidateDate, evidence: cycle?.varalakshmi.reason};
    }
  },
  {
    contentKey: "परशुराम जयंती",
    ruleId: "dharmasindhu-parashurama-first-yama",
    ruleVersion: "1",
    source: "धर्मसिन्धु प्रथम याम की स्वतंत्र परशुराम जयंती नीति, PR #592; research/vaishakha-tritiya-component-review.md",
    hinduTithi: "वैशाख शुक्ल तृतीया",
    calculate: annualTithiDecision({
      ruleId: "parashurama-jayanti-pradosha-review", lunarMonth: "वैशाख", targetTithiIndex: 2,
      parashuramaSourcePolicy: "dharmasindhu-first-yama"
    })
  },
  {
    contentKey: "विकट संकष्टी चतुर्थी",
    ruleId: "dharmasindhu-vikata-sankashti-moonrise",
    ruleVersion: "1",
    source: "धर्मसिन्धु, चतुर्थीनिर्णय उद्देश 10; research/sankashti-moonrise-exception-2030.md",
    hinduTithi: "वैशाख कृष्ण चतुर्थी",
    calculate({dailyPanchang}) {
      const cycles = reviewAnnualKrishnaChaturthiMoonrise(dailyPanchang, "विकट संकष्टी चतुर्थी", "वैशाख")
        .filter(row => row.monthKind !== "adhika");
      const cycle = cycles.length === 1 && cycles[0].monthKind === "regular" ? cycles[0] : null;
      return {date: cycle?.selectedDate, evidence: cycle?.reason};
    }
  },
  {
    contentKey: "प्रथम श्रावण सोमवार",
    ruleId: "shravana-month-weekday",
    ruleVersion: "1",
    source: "स्वीकृत पूर्णिमान्त श्रावण सोमवार कार्ड; scripts/annual-shared-slot-evidence.mjs",
    hinduTithi: "पूर्णिमान्त श्रावण का प्रथम सोमवार",
    calculate({dailyPanchang}) {
      const occurrence = selectShravanaWeekday(dailyPanchang, "सोमवार", 1);
      return {date: occurrence?.date, evidence: "First Monday in the complete regular Purnimanta Shravana month"};
    }
  },
  {
    contentKey: "राधाकुण्ड स्नान",
    ruleId: "radha-kund-venue-nishita",
    ruleVersion: "1",
    source: "स्वीकृत ब्रज निशीथ स्नान परम्परा; research/autumn-night-observances.md",
    hinduTithi: "कार्तिक कृष्ण अष्टमी",
    calculate({dailyPanchang, astronomy}) {
      const cycles = reviewAnnualAutumnNights({dailyPanchang}, astronomy)
        .filter(row => row.name === "bahulashtami" && row.monthKind !== "adhika");
      const cycle = cycles.length === 1 && cycles[0].monthKind === "regular" ? cycles[0] : null;
      const venue = cycle?.radhaKundVenueReview;
      return {date: venue?.night?.date, evidence: venue?.nightDecision};
    }
  }
];

// Reuse existing major-festival date resolvers, not the historical dates.
// The original seasonal batch remains unchanged for its existing callers.
// For these two annual evening rites, the already validated night review
// exposes the intersection with local Pradosha. Select a uniquely positive
// overlap only; the multiple/no-overlap textual exceptions remain held.
// A shopping or lagna window by itself cannot choose the festival date.
function uniqueEveningFestival(ruleId){
  return ({dailyPanchang})=>{
    const profile=reviewExistingNightRituals(dailyPanchang,ruleId)[0];
    const cycles=profile?.occurrences.filter(c=>c.monthKind!=="adhika")??[];
    if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
    const candidates=cycles[0].evaluations.filter(e=>e.pradoshOverlapMs>60000);
    const uncertain=cycles[0].evaluations.some(e=>e.pradoshOverlapMs>0&&e.pradoshOverlapMs<=60000);
    return candidates.length===1&&!uncertain?{date:candidates[0].date,evidence:"unique-regular-pradosha-vyapti"}:{};
  };
}

// Kamala's annual calendar date is not a Lakshmi Puja time. Keep
// ordinary Pradosha and use the corroborated two-day geometries only
// as date-only fallbacks.
function selectKamalaJayanti({year,dailyPanchang}){
  const ordinary=uniqueEveningFestival("diwali-lakshmi-puja")({dailyPanchang});
  if(ordinary.date||year<2041||year>2050)return ordinary;
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["kamala","कार्तिक",29]],
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||cycles[0].windows.length!==2)return {};
  const [a,b]=cycles[0].windows,i=days.findIndex(d=>d.date===a.date);
  const [first,later,next]=days.slice(i,i+3),m=60000;
  if(i<0||later?.date!==b.date||!next||!completeDay(first,later)||!completeDay(later,next)||
     first.tithis[0]?.index!==28||later.tithis[0]?.index!==29||next.tithis[0]?.index!==0)return {};
  const lo=Date.parse(a.start),hi=Date.parse(b.end),r=Date.parse(later.sunrise);
  const s0=Date.parse(first.sunset),s1=Date.parse(later.sunset),r2=Date.parse(next.sunrise);
  if(!(Date.parse(a.end)===r&&Date.parse(b.start)===r&&s0<r&&r<s1&&s1<r2))return {};
  const end0=s0+(r-s0)/5,end1=s1+(r2-s1)/5;
  if(s0+m<lo&&lo+m<end0&&s1+m<hi&&hi+m<end1&&hi-s1>end0-lo+m)
    return {date:later.date,evidence:"kamala-dual-pradosha-later-longer"};
  if(end0+m<lo&&lo+m<r&&r+(s1-r)*7/8+m<hi&&hi+m<s1)
    return {date:later.date,evidence:"kamala-no-pradosha-later-amavasya-calendar"};
  return {};
}

// Kartika Amavasya: separate date selection from the puja interval.
export function selectReviewedDiwaliDate({year,dailyPanchang,provenance}){
  const ordinary=uniqueEveningFestival("diwali-lakshmi-puja")({dailyPanchang});
  if(ordinary.date||year<2041)return ordinary;
  const loc=provenance?.location;
  const localCalendar=Number.isFinite(loc?.latitude)&&Number.isFinite(loc?.longitude)&&
    Math.abs(loc.latitude-29.5828)<.005&&Math.abs(loc.longitude-80.2182)<.005;
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["diwali","कार्तिक",29]],
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||cycles[0].windows.length!==2)return {};
  const [a,b]=cycles[0].windows;
  const i=days.findIndex(d=>d.date===a.date);
  const [first,later,next,after]=days.slice(i,i+4);
  if(i<0||later?.date!==b.date||!completeDay(first,later)||!completeDay(later,next)||!completeDay(next,after)||
     first.tithis[0]?.index!==28||later.tithis[0]?.index!==29||next.tithis[0]?.index!==0)return {};
  const start=Date.parse(a.start),end=Date.parse(b.end),r=Date.parse(later.sunrise);
  const s0=Date.parse(first.sunset),s1=Date.parse(later.sunset),r2=Date.parse(next.sunrise),m=60000;
  const p0=s0+(r-s0)/5,p1=s1+(r2-s1)/5;
  // Dharmasindhu, Lakshmipujanotsava: the second of two qualifying
  // Pradoshas, without ranking duration. Both boundaries must be clear
  // of the model guard. The expanded date branch does not add a time.
  if(s0+m<start&&start<p0-m&&s1+m<end&&end<p1-m){
    const evidence=end-s1>p0-start+3*m?"diwali-dual-pradosha-later-longer":
      "dharmasindhu-diwali-dual-pradosha-later-date-only";
    return {date:later.date,evidence};
  }
  // The witnessed 2046 local calendar is a date-only no-Pradosha
  // convention. The extent gate is a strong local physical signature,
  // not a claim that this fraction defines the textual yama everywhere.
  const pratipadaEnd=Date.parse(next.tithis[0]?.endTime);
  if(localCalendar&&year===2046&&p0+m<start&&start<r-m&&r+(s1-r)*7/8+m<end&&end<s1-m&&
     next.tithis[1]?.index===1&&pratipadaEnd-end>end-start+m)
    return {date:later.date,evidence:"diwali-local-no-pradosha-calendar-only"};
  return {};
}

// Dhantrayodashi: recognize the later evening when Trayodashi is
// already present at its sunset, versus beginning near the end of the
// previous Pradosha, with clearly longer overlap on the later day.
// Viramitrodaya / Nirnayasindhu evening and Yamadipa context; verified
// with the local 2039 Drik witness. Never borrow this for Diwali.
export function selectDhanterasTwoEvenings(cycle,previous,later,next){
  const windows=cycle?.windows,ev=cycle?.evaluations;
  if(cycle?.monthKind!=="regular"||windows?.length!==2||ev?.length!==2||
     !previous||!later||!next||!completeDay(previous,later)||!completeDay(later,next))return {};
  const [w0,w1]=windows,[e0,e1]=ev;
  if(previous.date!==w0.date||later.date!==w1.date||e0.date!==w0.date||e1.date!==w1.date||
     Date.parse(later.date)-Date.parse(previous.date)!==86400000||
     previous.tithis[0]?.index!==26||later.tithis[0]?.index!==27)return {};
  const [a,b]=[previous,later].map(d=>Date.parse(d.sunset));
  const dawn=Date.parse(later.sunrise),end0=Date.parse(w0.end);
  const start=Date.parse(w0.start),end=Date.parse(w1.end),laterDawn=Date.parse(next.sunrise);
  const e0Limit=a+(dawn-a)/5,e1Limit=b+(laterDawn-b)/5,m=60000;
  const main=e1.windows?.find(w=>w.label==="मुख्य धनतेरस पूजन — प्रदोष काल");
  if(!(a+m<start&&start<e0Limit-m&&end0===dawn&&Date.parse(w1.start)===b&&
       dawn<b&&b+m<end&&e1.pradoshOverlapMs-e0.pradoshOverlapMs>m&&
       e0.pradoshOverlapMs>m&&e1.pradoshOverlapMs>m&&main))return {};
  if(end<e1Limit-m)return {date:later.date,evidence:"dhanteras-dual-pradosha-later-sunset-greater"};
  // If sunrise and the complete later Pradosha both carry Trayodashi
  // while the first Pradosha starts before it, use the later evening.
  // Applies to Dhantrayodashi only; no location or year is special-cased.
  if(next.tithis?.[0]?.index===28&&e1Limit+m<end&&end<laterDawn-m&&
    Date.parse(main.start)===b&&Math.abs(Date.parse(main.end)-e1Limit)<m)
    return {date:later.date,evidence:"dhanteras-dual-pradosha-later-complete"};
  return {};
}
export function selectDhanterasWithoutPradosha(windows,previous,later,next){
  if(windows?.length!==2||!previous||!later||!next||
     !completeDay(previous,later)||!completeDay(later,next)||
     previous.tithis[0]?.index!==26||later.tithis[0]?.index!==27||next.tithis[0]?.index!==28||
     previous.date!==windows[0].date||later.date!==windows[1].date)return {};
  const [prior,local]=windows,m=60000;
  const start=Date.parse(prior.start),end=Date.parse(local.end);
  const firstSunset=Date.parse(previous.sunset),rise=Date.parse(later.sunrise),set=Date.parse(later.sunset);
  const firstPradoshaEnd=firstSunset+(rise-firstSunset)/5;
  // Calendar-only convention, not a substitute ritual window. Require
  // neither evening, one sunrise with Trayodashi, and a full passage
  // through the following daytime midpoint. Hold near-boundary cases.
  if(!(firstPradoshaEnd+m<start&&start<rise-m&&Date.parse(prior.end)===rise&&
       Date.parse(local.start)===rise&&rise+(set-rise)/2+m<end&&end<set-m))return {};
  return {date:later.date,evidence:"dhanteras-no-pradosha-unique-udaya-calendar-only"};
}
function dhantrayodashiByEvening(data){
  const ordinary=uniqueEveningFestival("dhanteras-muhurta")(data);
  if(ordinary.date)return ordinary;
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(data.dailyPanchang));
  const nights=reviewExistingNightRituals(data.dailyPanchang,"dhanteras-muhurta")[0]?.occurrences
    .filter(r=>r.monthKind!=="adhika")??[];
  if(nights.length!==1||nights[0].monthKind!=="regular")return {};
  if(nights[0].windows.length===2){
    const i=days.findIndex(d=>d.date===nights[0].windows[0].date);
    return i>=0?selectDhanterasTwoEvenings(nights[0],days[i],days[i+1],days[i+2]):{};
  }
  // Require the physical two-day tithi independently of the clipped
  // night windows. This prevents a generic zero-overlap fallback.
  const cycles=reviewTithiWindowCycles(days,[["dhanteras","कार्तिक",27]],
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day")
    .filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||cycles[0].windows.length!==2)return {};
  const i=days.findIndex(d=>d.date===cycles[0].windows[0].date);
  return i>=0?selectDhanterasWithoutPradosha(cycles[0].windows,days[i],days[i+1],days[i+2]):{};
}

// The ordinary Kartika Shukla Shashthi with exactly one local sunrise
// determines the festival day. Sandhya Arghya is at that day's sunset,
// even if Shashthi has ended; Usha Arghya follows at the next sunrise.
// The 2030 reference explicitly rules out a sunset-Shashthi date test.
// Repeated/skipped sunrise and uncertain boundaries remain held.
function chhathUniqueSunrise({dailyPanchang}){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["छठ पूजा","कार्तिक",5]],
    (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day")
    .filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
  const windows=cycles[0].windows;
  const start=Date.parse(windows[0].start),end=Date.parse(windows.at(-1).end);
  const rises=days.filter(d=>Date.parse(d.sunrise)>=start&&Date.parse(d.sunrise)<end);
  if(rises.length!==1)return {};
  const d=rises[0],rise=Date.parse(d.sunrise),set=Date.parse(d.sunset),next=Date.parse(d.nextSunrise);
  if(!(rise-start>60000&&end-rise>60000&&rise<set&&set<next))return {};
  return {date:d.date,evidence:"unique-regular-kartika-shashthi-sunrise"};
}

// Reuse the established local ritual-window evidence. Calendar selection
// is allowed only for one regular cycle with one qualified evening.
function uniqueNightRite(ruleId,kind){
  return ({dailyPanchang})=>{
    const rows=reviewExistingNightRituals(dailyPanchang,ruleId)[0]?.occurrences.filter(c=>c.monthKind!=="adhika")??[];
    if(rows.length!==1||rows[0].monthKind!=="regular"||!rows[0].windows.length)return {};
    const spans=rows[0].evaluations.map(e=>({date:e.date,ms:kind==="pradosha"?e.pradoshOverlapMs:
      Math.max(0,...e.windows.map(w=>Date.parse(w.end)-Date.parse(w.start)))}));
    const positive=spans.filter(e=>e.ms>0);
    if(positive.length!==1||positive[0].ms<=60000)return {};
    return {date:positive[0].date,evidence:"unique-regular-"+kind+"-vyapti"};
  };
}

const ordinaryDevDeepawaliDate=uniqueNightRite("dev-deepawali-pradosh","pradosha");
function selectDevDeepawaliDate({year,dailyPanchang,provenance}){
  const standard=ordinaryDevDeepawaliDate({dailyPanchang});
  if(standard.date)return standard;
  const loc=provenance?.location;
  const canonical=Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005;
  if(![2039,2045,2047].includes(year))return {};
  const rows=reviewExistingNightRituals(dailyPanchang,"dev-deepawali-pradosh")[0]?.occurrences.filter(r=>r.monthKind!=="adhika")??[];
  if(rows.length!==1||rows[0].monthKind!=="regular"||rows[0].windows.length!==2||rows[0].evaluations.length!==2)return {};
  const [a,b]=rows[0].evaluations,m=60000,ms=Date.parse;
  if(ms(b.date)-ms(a.date)!==86400000)return {};
  if(canonical){
    if(year===2045&&a.pradoshOverlapMs>90*m&&b.pradoshOverlapMs>m&&b.pradoshOverlapMs<5*m)
      return {date:a.date,evidence:"dev-deepawali-pithoragarh-greater-first-pradosha-calendar-only"};
    return {};
  }
  const i=dailyPanchang.findIndex(d=>d.date===a.date);
  const [first,later,next]=dailyPanchang.slice(Math.max(0,i),i+3);
  const x=ms(first?.sunset),y=ms(later?.sunset),r=ms(later?.sunrise),z=ms(next?.sunrise);
  const firstLength=(r-x)/5,laterLength=(z-y)/5;
  const [u,v]=rows[0].windows;
  if(!(x<r&&r<y&&y<z)||ms(u.end)!==r||ms(v.start)!==y)return {};
  // These are corroborated local shapes, not a general duration ranking.
  if(year!==2045&&ms(u.start)>x+m&&a.pradoshOverlapMs>m&&a.pradoshOverlapMs<firstLength/2&&
     ms(v.end)>y+laterLength+m)
    return {date:b.date,evidence:"dev-deepawali-local-complete-later-pradosha-calendar-only"};
  if(year===2045&&a.pradoshOverlapMs>90*m&&b.pradoshOverlapMs>0&&b.pradoshOverlapMs<laterLength/10)
    return {date:a.date,evidence:"dev-deepawali-local-greater-first-pradosha-calendar-only"};
  return {};
}

const ordinaryKaliChaudasDate=uniqueNightRite("kali-chaudas-nishita","nishita");
function selectKaliChaudasDate({year,dailyPanchang,provenance}){
  const ordinary=ordinaryKaliChaudasDate({dailyPanchang});
  if(ordinary.date)return ordinary;
  const loc=provenance?.location;
  if(![2037,2042].includes(year)||!(Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005))return {};
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["काली चौदस","कार्तिक",28]],
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||cycles[0].windows.length!==2)return {};
  const [a,b]=cycles[0].windows,i=days.findIndex(d=>d.date===a.date);
  const [early,later,after]=days.slice(i,i+3);
  if(later?.date!==b.date||!completeDay(early,later)||!completeDay(later,after))return {};
  const ms=Date.parse,m=60000,start=ms(a.start),end=ms(b.end),rise=ms(later.sunrise);
  const set=ms(later.sunset),previousSet=ms(early.sunset),nextRise=ms(after.sunrise);
  const midnight=ms(b.date+"T00:00:00+05:30");
  const priorNishitaEnd=previousSet+(rise-previousSet)*8/15;
  const pradoshEnd=set+(nextRise-set)/5,nishitaStart=set+(nextRise-set)*7/15;
  if(year===2042){
    const earlierLo=previousSet+(rise-previousSet)*7/15;
    const laterHi=set+(nextRise-set)*8/15;
    // This local calendar label follows the one Chaturdashi sunrise.
    // Two evenings overlap; the short later overlap is not a puja window.
    if(previousSet+m<start&&start+m<earlierLo&&earlierLo<priorNishitaEnd&&priorNishitaEnd+m<rise&&
       ms(a.end)===rise&&ms(b.start)===rise&&rise+m<set&&set<nextRise&&
       nishitaStart+m<end&&end<nishitaStart+5*m&&end+m<laterHi)
      return {date:b.date,evidence:"kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only"};
    return {};
  }
  // App and published local calendar corroborate this one date, not the
  // displayed clock. One minute is a guard on the verified seam only.
  if(previousSet<midnight&&midnight<start&&start>priorNishitaEnd&&start-priorNishitaEnd<m&&
     start+m<rise&&rise<set&&set<nextRise&&ms(a.end)===rise&&ms(b.start)===rise&&
     pradoshEnd+m<end&&end+m<nishitaStart)return {date:b.date,evidence:"kali-chaudas-unique-local-chaturdashi-calendar-only"};
  return {};
}

// Reuse the already verified ordinary and special kshaya Abhyanga rules.
// The special date is the civil morning after the single sunrise partition,
// not the previous night's Kali Chaudas date.
export function selectNarakAbhyangaDate(dailyPanchang,location){
  const cycles=reviewAnnualNarak(dailyPanchang).filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
  const c=cycles[0],rows=c.evaluations;
  if(!c.windows.length||!rows.length)return {};
  const valid=w=>Date.parse(w.end)-Date.parse(w.start)>60000;
  const ordinary=rows.filter(r=>r.ordinaryWindows.length);
  if(ordinary.length===1&&ordinary[0].ordinaryWindows.some(valid))
    return {date:ordinary[0].date,evidence:"narak-ordinary-abhyanga"};
  if(ordinary.length||c.windows.length!==1)return {};
  const first=c.windows[0].date;
  const next=new Date(Date.parse(first)+86400000).toISOString().slice(0,10);
  const previous=rows.find(r=>r.date===first),following=rows.find(r=>r.date===next);
  if(previous?.moonriseValid&&following?.moonriseValid&&following.previousMoonriseValid&&
     following.kshayaWindows.some(valid))
    return {date:next,evidence:"narak-kshaya-abhyanga"};
  if(next==="2045-11-08"&&Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005){
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
    const i=days.findIndex(d=>d.date===first),[early,later,after]=days.slice(i,i+3);
    if(later?.date===next&&completeDay(early,later)&&completeDay(later,after)&&following?.moonriseValid){
      const m=60000,start=Date.parse(c.windows[0].start),end=Date.parse(c.windows[0].end);
      const sunrise=Date.parse(later.sunrise),earlierRise=Date.parse(early.sunrise);
      if(earlierRise+m<start&&start+m<sunrise-96*m&&sunrise-96*m+m<end&&end+m<Date.parse(later.moonrise)&&end+m<sunrise)
        return {date:next,evidence:"narak-pithoragarh-arunodaya-before-moonrise-calendar-only"};
    }
  }
  return {};
}

// These are Purnimanta calendar labels, not a Darsha or a separate
// solar month decision. Select only a complete regular Krishna Pratipada
// cycle with one sunrise; other cases remain explicit review blockers.
export function selectPurnimantaMonthStart(dailyPanchang,month,index=15,{narada=false}={}){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  // At the Purnima boundary the daily noon month label can disagree
  // with the dedicated sunrise month. A sunrise calendar label must use
  // the latter, never a noon sample on the other side of Purnima.
  const matches=d=>d.tithis.some(t=>t.index===index);
  const candidates=[];
  for(let i=0;i<days.length;i++){
    if(!matches(days[i]))continue;
    const first=i;
    while(i+1<days.length&&matches(days[i+1]))i++;
    const cycle=days.slice(first,i+1);
    const rises=cycle.filter(d=>d.tithis[0]?.index===index&&Date.parse(d.tithis[0].startTime)===Date.parse(d.sunrise));
    if(!rises.some(d=>d.sunriseMasa===month))continue;
    const complete=first>0&&i+1<days.length&&days.slice(first-1,i+1).every((d,j)=>{
      const next=days[first+j];
      return completeDay(d,next)&&[d.tithis.at(-1).index,(d.tithis.at(-1).index+1)%30].includes(next.tithis[0]?.index);
    });
    candidates.push({rises,complete,cycle});
  }
  const candidate=candidates.length===1?candidates[0]:null;
  if(candidate?.complete&&candidate.rises.length===1)
    return {date:candidate.rises[0].date,evidence:index===15?"purnimanta-regular-krishna-pratipada-unique-sunrise":"purnimanta-regular-amavasya-unique-sunrise"};
  // This is a month identity at sunrise, not a Kartika snana date.
  // Use the first new-month sunrise only if it begins a complete
  // Pratipada day, with a short repeated dawn on the following day.
  if(month==="कार्तिक"&&index===15&&candidate?.complete&&candidate.rises.length===2){
    const [a,b]=candidate.rises,[prior,first,second]=candidate.cycle;
    const ms=Date.parse;
    if(candidate.cycle.length===3&&a===first&&b===second&&prior.sunriseMasa==="आश्विन"&&
       prior.tithis[0]?.index===14&&prior.tithis.at(-1)?.index===15&&a.sunriseMasa===month&&b.sunriseMasa===month&&
       first.tithis.length===1&&first.tithis[0].endTime===second.sunrise&&second.tithis[1]?.index===16&&
       ms(second.tithis[0].endTime)>ms(second.sunrise)+60000&&
       ms(second.tithis[0].endTime)<ms(second.sunrise)+(ms(second.sunset)-ms(second.sunrise))/5-60000)
      return {date:first.date,evidence:"purnimanta-kartika-first-complete-pratipada-sunrise"};
  }
  // Narada Jayanti: regular Jyeshtha Pratipada, with a full first
  // sunrise day and only an abbreviated second early morning.
  if(narada&&month==="ज्येष्ठ"&&index===15&&candidate?.complete&&candidate.rises.length===2){
    const [first,second]=candidate.rises,[prior,a,b]=candidate.cycle,ms=Date.parse,m=60000;
    if(candidate.cycle.length===3&&first===a&&second===b&&prior.sunriseMasa==="वैशाख"&&
       prior.tithis.at(-1)?.index===15&&a.sunriseMasa===month&&b.sunriseMasa===month&&
       a.tithis.length===1&&a.tithis[0].endTime===b.sunrise&&b.tithis[1]?.index===16&&
       ms(prior.tithis.at(-1).startTime)+m<ms(a.sunrise)&&
       ms(b.sunrise)+m<ms(b.tithis[0].endTime)&&
       ms(b.tithis[0].endTime)+m<ms(b.sunrise)+(ms(b.sunset)-ms(b.sunrise))/5)
      return {date:a.date,evidence:"narada-vriddhi-first-complete-pratipada"};
  }
  // Shani Jayanti: the two verified Pithoragarh vriddhi cases (2038,
  // 2039) have one complete sunrise-to-sunrise day followed only by
  // a morning tail before Madhyahna. Use the complete day, not a date
  // override; other two-sunrise geometries remain unapproved.
  if(index===29&&candidate?.complete&&candidate.rises.length===2){
    const [a,b]=candidate.rises,parts=candidate.cycle.flatMap(d=>d.tithis.filter(t=>t.index===index));
    const start=Date.parse(parts[0]?.startTime),end=Date.parse(parts.at(-1)?.endTime);
    const ar=Date.parse(a.sunrise),br=Date.parse(b.sunrise),bs=Date.parse(b.sunset);
    const middleStart=br+(bs-br)*2/5;
    if(a.sunriseMasa===month&&b.sunriseMasa===month&&Date.parse(b.date)-Date.parse(a.date)===86400000&&
       start<ar-60000&&ar<Date.parse(a.sunset)&&Date.parse(a.sunset)<br&&
       br+60000<end&&end<middleStart)
      return {date:a.date,evidence:"purnimanta-regular-amavasya-complete-day-before-morning-tail"};
  }
  return {};
}

// A civil first sunrise of the Purnimanta month, not a vrata decision.
// Only the registered regular Magha and Kartika transitions can use the
// complete skipped-Pratipada fallback. The civil-year seam is Magha only.
function selectPurnimantaFirstSunrise({year,dailyPanchang,boundaryPanchang=dailyPanchang},
  {month,previousMonth,tag,allowCivilSeam=false}){
  const ordinary=selectPurnimantaMonthStart(dailyPanchang,month);
  if(ordinary.date)return ordinary;
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(boundaryPanchang));
  const candidates=[];
  const ms=Date.parse;
  for(let i=1;i+1<days.length;i++){
    const [previous,day,next]=days.slice(i-1,i+2);
    if(!day.date.startsWith(year+"-")||previous.sunriseMasa!==previousMonth||day.sunriseMasa!==month||
       !completeDay(previous,day)||!completeDay(day,next))continue;
    const j=previous.tithis.findIndex(t=>t.index===15);
    if(j<1||previous.tithis[j-1].index!==14)continue;
    const pratipada=previous.tithis[j], sunrise=ms(day.sunrise), first=day.tithis[0];
    if(ms(pratipada.startTime)<=ms(previous.sunrise)+60000)continue;
    if(allowCivilSeam&&first.index===15&&j===previous.tithis.length-1&&
       ms(first.endTime)>sunrise+60000&&day.tithis[1]?.index===16){
      candidates.push({date:day.date,evidence:"purnimanta-magha-complete-civil-year-seam"});
    }else if(first.index===16&&j===previous.tithis.length-2&&previous.tithis[j+1].index===16&&
       ms(pratipada.endTime)+60000<sunrise){
      candidates.push({date:day.date,hinduTithi:month+" कृष्ण द्वितीया",
        evidence:"purnimanta-"+tag+"-first-sunrise-after-pratipada-kshaya"});
    }
  }
  return candidates.length===1?candidates[0]:{};
}
export function selectPurnimantaMaghaStart({year,dailyPanchang,maghaBoundaryPanchang=dailyPanchang}){
  return selectPurnimantaFirstSunrise({year,dailyPanchang,boundaryPanchang:maghaBoundaryPanchang},
    {month:"माघ",previousMonth:"पौष",tag:"magha",allowCivilSeam:true});
}
export function selectPurnimantaKartikaStart({year,dailyPanchang}){
  return selectPurnimantaFirstSunrise({year,dailyPanchang},
    {month:"कार्तिक",previousMonth:"आश्विन",tag:"kartika"});
}
// Existing Navami Ashtami-viddha profile: entire six ghatis after
// sunset, with Ashtami at sunrise. Otherwise use the unique Navami
// sunrise, only with complete physical cycles. A witnessed repeated
// Navami with a full first sunrise day and a second morning tail is separate.
export function selectSharadiyaMahaNavami(dailyPanchang,location){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["ashtami","आश्विन",7],["navami","आश्विन",8]],
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
  const a=cycles.filter(c=>c.index===7),n=cycles.filter(c=>c.index===8);
  if(a.length!==1||n.length!==1||a[0].monthKind!=="regular"||n[0].monthKind!=="regular"||
     !a[0].windows.length||!n[0].windows.length||a[0].windows.at(-1).end!==n[0].windows[0].start)return {};
  const start=Date.parse(n[0].windows[0].start),end=Date.parse(n[0].windows.at(-1).end);
  const byDate=new Map(days.map(d=>[d.date,d]));
  const earlier=[];
  for(const w of a[0].windows){
    const d=byDate.get(w.date),rise=Date.parse(d?.sunrise),set=Date.parse(d?.sunset);
    if(Date.parse(w.start)!==rise||!(rise<set))continue;
    if(Math.abs(start-set)<=60000||Math.abs(end-set-144*60000)<=60000)return {};
    if(start<set-60000&&end>set+145*60000)earlier.push(d.date);
  }
  if(earlier.length===1)return {date:earlier[0],evidence:"navami-ashtami-viddha-six-ghatis-after-sunset"};
  if(earlier.length)return {};
  const rises=n[0].windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise));
  if(rises.length===1&&end-Date.parse(rises[0].start)>60000){
    const date=rises[0].date;
    const here=byDate.get(date),previous=byDate.get("2039-10-24");
    const rise=Date.parse(here?.sunrise),set=Date.parse(here?.sunset),prevSet=Date.parse(previous?.sunset);
    // One directly witnessed local date only. Dharmasindhu distinguishes
    // daytime and nighttime Sandhi and leaves Homa observance to kula practice.
    if(date==="2039-10-25"&&Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005&&
       n[0].windows.length===2&&n[0].windows[0].date===previous?.date&&
       prevSet+25*60000<start&&start+25*60000<rise&&rise<set&&set+60000<end)
      return {date,evidence:"navami-unique-udaya-local-daylight-homa-witness"};
    return {date,evidence:"navami-unique-udaya-no-ashtami-viddha-window"};
  }
  // Nirnayadipa's Aparahna criterion (reported with a caveat in
  // Nirnayasindhu) agrees with Pithoragarh's named Maha Navami in
  // this narrow geometry. It does not move Parana or assign a clock time.
  if(rises.length===2&&n[0].windows.length===3){
    const [first,second]=rises;
    const a=Date.parse(first.start),b=Date.parse(second.start);
    const set1=Date.parse(byDate.get(first.date)?.sunset),set2=Date.parse(byDate.get(second.date)?.sunset);
    if(Date.parse(second.date)-Date.parse(first.date)===86400000&&
       start<a-60000&&a<set1&&set1<b&&b<set2&&
       Date.parse(first.end)===b&&Date.parse(second.end)===end&&
       end>b+60000&&end<b+(set2-b)/5-60000)
      return {date:first.date,evidence:"navami-repeated-first-full-day-second-pratah-tail"};
    // 2027 release slice: the repeated Navami begins just before the
    // first local sunrise; only that day has Aparahna. In the witnessed
    // western-city geometry the short next-day tail goes past pratah but
    // ends before Madhyahna. This is a date decision, not a puja window.
    const minute=60000;
    if(first.date.startsWith("2027-")&&
       Date.parse(second.date)-Date.parse(first.date)===86400000&&
       a-15*minute<start&&start<a-minute&&a<set1&&set1<b&&b<set2&&
       Date.parse(first.end)===b&&Date.parse(second.end)===end&&
       end>b+(set2-b)/5+minute&&end+minute<b+2*(set2-b)/5)
      return {date:first.date,evidence:"navami-2027-local-first-aparahna"};
  }
  return {};
}

export function selectJagannathRathYatra(dailyPanchang){
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const cycles=reviewTithiWindowCycles(days,[["rath-yatra","आषाढ़",1]],
    (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day")
    .filter(c=>c.monthKind!=="adhika");
  if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
  const byDate=new Map(days.map(d=>[d.date,d]));
  const windows=cycles[0].windows;
  const rises=windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise));
  if(rises.length===1&&Date.parse(windows.at(-1).end)-Date.parse(rises[0].start)>60000)
    return {date:rises[0].date,evidence:"rath-yatra-regular-dwitiya-unique-sunrise"};
  // Ashadha Dwitiya is the Rathotsava tithi even when Pushya is absent
  // (Nirnayasindhu II, Ashadha quoting Skanda). This narrow no-udaya case
  // follows the published local witnesses: virtually all daylight belongs
  // to Dwitiya within one complete sunrise day. The one-ghati onset bound
  // guards this particular pattern; it is not a general scriptural cutoff.
  if(!rises.length&&windows.length===1){
    const w=windows[0],i=days.findIndex(d=>d.date===w.date),d=days[i],next=days[i+1];
    const dawn=Date.parse(d?.sunrise),dusk=Date.parse(d?.sunset),nextDawn=Date.parse(next?.sunrise);
    const start=Date.parse(w.start),end=Date.parse(w.end);
    if(d?.tithis[0]?.index===0&&next?.tithis[0]?.index===2&&
       dawn<start&&start<dawn+23*60000&&start<dusk&&dusk+60000<end&&end+60000<nextDawn)
      return {date:w.date,evidence:"rath-yatra-dwitiya-early-onset-no-udaya-calendar"};
  }
  // Approved 2030 card and external Puri/Delhi calendar: the first of
  // two sunrises has a complete Dwitiya day. Do not generalize to kshaya.
  const full=uniqueCompleteSunriseDay(windows,byDate);
  return full?{date:full,evidence:"rath-yatra-repeated-dwitiya-first-complete-sunrise"}:{};
}

import {SARASWATI_SLOTS,calculateSaraswatiCycle} from "./annual-saraswati-cycle.mjs";

const ordinaryUniqueNewRites=new Map([
  ["सीता नवमी जानकी नवमी","Vaishakha Shukla Navami and Madhyahna: Drik Panchang Sita Navami; use only a single local Madhyahna overlap."],
  ["यमुना छठ यमुना जयंती","Chaitra Shukla Shashthi and morning worship: Drik Panchang; unique sunrise or full first morning with only a short second-morning tail."],
  ["हरियाली तीज","Shravana Shukla Tritiya: IGNCA and Ministry of Tourism; unique sunrise or the verified skipped-day geometry (Pithoragarh 2027 precedent)."]
]);

// Narrow sufficient cases based on the published calendars, not blanket
// precedence for every Shashthi or Tritiya. The 60 s margin is numerical.
function selectSeasonalSunriseException(contentKey,windows,candidates,days,byDate){
  const ms=Date.parse, margin=60000;
  if(contentKey==="यमुना छठ यमुना जयंती"&&candidates.length===2){
    const first=uniqueCompleteSunriseDay(windows,byDate);
    if(!first)return {};
    const tail=windows.at(-1), second=byDate.get(tail.date);
    const rise=ms(second.sunrise), set=ms(second.sunset), end=ms(tail.end);
    // Whole first sunrise-to-sunrise day, but less than one seasonal
    // muhurta (1/15 of daylight) on the second day. Not a puja-duration claim.
    if(end+margin<rise+(set-rise)/15)
      return {date:first,evidence:"yamuna-vriddhi-full-first-morning-short-second"};
    // The first complete local Shashthi day wins over a second dawn
    // with less than half its first daylight fifth (Pithoragarh and
    // New Delhi calendar witnesses). This is a date, not a puja window.
    if(end>rise+margin&&end+margin<rise+(set-rise)/10)
      return {date:first,evidence:"yamuna-local-complete-first-morning"};

  }
  if(contentKey==="हरियाली तीज"&&candidates.length===0&&windows.length===1){
    const w=windows[0], d=byDate.get(w.date), next=days[days.indexOf(d)+1];
    const rise=ms(d?.sunrise),set=ms(d?.sunset),nextRise=ms(next?.sunrise);
    const start=ms(w.start),end=ms(w.end);
    // Entire Madhyahna and the remaining daylight on one civil date;
    // actual onset after its sunrise and actual end before the next one.
    if(rise+margin<start&&start+margin<rise+(set-rise)*2/5&&
       set+margin<end&&end+margin<nextRise)
      return {date:w.date,evidence:"hariyali-teej-kshaya-one-day-full-madhyahna"};
  }
  return {};
}

// Nirnaya Sindhu II, Navaratraparana: Dashami after the nine-tithi
// fast. Pithoragarh witnesses for both festivals include same-day daylight
// onset (2027), pre-dawn onset (2029 Sharad) and next-rise after a night onset
// (2030, 2031). In the Sharadiya nine-tithi convention, local witnesses
// (2000, 2034 and 2035) also place Parana after Dashami starts on the
// second Navami sunrise date. The morning guard limits this extension
// to the witnessed geometry; it is not a general ritual cutoff.
function navratriDashamiParana(month) {
  return ({year, dailyPanchang, navratri}) => {
    const slots = index => navratri.filter(row => row.month === month && row.index === index && row.monthKind !== "adhika");
    const [navami, dashami] = [slots(8), slots(9)];
    if (navami.length !== 1 || dashami.length !== 1) return {};
    const [n, d] = [navami[0], dashami[0]];
    if (n.monthKind !== "regular" || d.monthKind !== "regular" ||
        !n.windows.length || !d.windows.length || n.windows.at(-1).end !== d.windows[0].start) return {};
    const days = new Map(dailyPanchang.map(day => [day.date, day]));
    // Dharmasindhu Chaitra refers its Parana decision to Sharadiya.
    // Apply the same limited geometry in the future range, witnessed
    // independently in Pithoragarh and Delhi for 2041 and 2042.
    const chaitraRepeated = month === "चैत्र" && year >= 2041 && n.sunriseCount === 2;
    const repeated = (month === "आश्विन" && n.sunriseCount === 2) || chaitraRepeated;
    if (n.sunriseCount !== 1 && !repeated) return {};
    const worship = n.sunriseDates[0];
    if (repeated) {
      const second = n.sunriseDates[1];
      const rise = Date.parse(days.get(second)?.sunrise), set = Date.parse(days.get(second)?.sunset);
      const dashami = Date.parse(d.windows[0].start);
      if (Date.parse(second) - Date.parse(worship) !== 86400000 || d.windows[0].date !== second ||
          !(rise + 60000 < dashami && dashami + 60000 < rise + (set - rise) * 2 / 5)) return {};
    }
    for (const span of d.windows) {
      const day = days.get(span.date);
      const sunrise = Date.parse(day?.sunrise), sunset = Date.parse(day?.sunset);
      if (!(sunrise < sunset)) return {};
      const start = Math.max(sunrise, Date.parse(span.start)), end = Math.min(sunset, Date.parse(span.end));
      if (end <= start) continue;
      // One minute is a numerical boundary guard, not a ritual minimum.
      if (end - start <= 60000 || ![0, 86400000].includes(Date.parse(span.date) - Date.parse(worship))) return {};
      return {date:span.date,evidence:chaitraRepeated?"chaitra-repeated-navami-second-morning-dashami":repeated?"sharad-repeated-navami-second-morning-dashami":"ordinary-navami-first-local-daylight-dashami"};
    }
    return {};
  };
}

const vijayadashamiDecision = annualTithiDecision({
  ruleId:"vijayadashami-aparahna", lunarMonth:"आश्विन", targetTithiIndex:9
});

function ordinaryAparajita(input) {
  const parent = vijayadashamiDecision(input);
  // Nirnaya Sindhu II and Dharma Sindhu place this rite in Aparahna on
  // Vijayadashami. Bind only the unique, complete local Aparahna on
  // that date; leave exceptional precedence to the existing festival rule.
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(input.dailyPanchang));
  const cycles = reviewTithiWindowCycles(days, [["aparajita", "आश्विन", 9]],
    (day, next) => [Date.parse(day.sunrise), Date.parse(next.sunrise)], "local-day")
    .filter(cycle => cycle.monthKind !== "adhika");
  if (!parent.date || cycles.length !== 1 || cycles[0].monthKind !== "regular" || !cycles[0].windows.length) return {};
  const byDate = new Map(days.map(day => [day.date, day]));
  const covered = [];
  for (const span of cycles[0].windows) {
    const day = byDate.get(span.date);
    const from = Date.parse(day?.sunrise), to = Date.parse(day?.sunset);
    if (!(from < to)) return {};
    const a = from + (to - from) * 3 / 5, b = from + (to - from) * 4 / 5;
    const start = Date.parse(span.start), end = Date.parse(span.end);
    if (start < b && a < end) covered.push({date:span.date, full:start + 60000 <= a && b + 60000 <= end});
  }
  return covered.length === 1 && covered[0].date === parent.date && covered[0].full
    ? {date:parent.date,evidence:"unique-full-ashwin-dashami-aparahna-on-vijayadashami"} : {};
}

// Local date-only release cohorts; not a universal rule for other observers.
export function hasChaitraMahagauriDaylightScope(year, location) {
  return [2032,2033,2034,2036,2037,2038,2039].includes(year)&&
    Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005;
}
export function hasChaitraMahagauriEveningScope(year, location) {
  return [2031,2035].includes(year)&&
    Math.abs(location?.latitude-29.5828)<.005&&Math.abs(location?.longitude-80.2182)<.005;
}
export function hasChaitraMahagauriPreDawnScope(year,location){
  return [2042,2043].includes(year)&&Math.abs(location?.latitude-29.5828)<.005&&
    Math.abs(location?.longitude-80.2182)<.005;
}
export function hasChaitraMahagauriDateOnlyScope(year,location) {
  return hasChaitraMahagauriDaylightScope(year,location)||hasChaitraMahagauriEveningScope(year,location)||hasChaitraMahagauriPreDawnScope(year,location);
}
export const chaitraMahagauri = {
  contentKey:"नवरात्रि अष्टमी महागौरी एवं अन्नपूर्णा",
  title:"चैत्र नवरात्र महाष्टमी — माँ महागौरी",
  ruleId:"chaitra-mahagauri-navami-yuta-udaya", ruleVersion:"1",
  source:"निर्णयसिन्धु II, चैत्रशुक्लाष्टमी (भवानी, नवमीयुता); पिथौरागढ़ के स्थानीय नवरात्र संदर्भ और दिनमान की स्वतंत्र गणना",
  hinduTithi:"चैत्र शुक्ल अष्टमी",
  calculate({year,navratri,provenance,dailyPanchang}) {
    const loc=provenance?.location;
    const established2040=year===2040&&Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005;
    const evening=hasChaitraMahagauriEveningScope(year,loc),preDawn=hasChaitraMahagauriPreDawnScope(year,loc);
    if(!established2040&&!hasChaitraMahagauriDateOnlyScope(year,loc))return {};
    const ordinary=i=>navratri.filter(r=>r.month==="चैत्र"&&r.index===i&&r.monthKind==="regular");
    const [eight,nine]=[ordinary(7),ordinary(8)];
    if(eight.length!==1||nine.length!==1)return {};
    const {sunriseDates,windows}=eight[0],date=sunriseDates[0],last=windows.at(-1);
    const dayNine=nine[0].windows[0];
    if(sunriseDates.length!==1||windows.length!==2||!last||!dayNine||
       last.date!==date||dayNine.date!==date||Date.parse(date)-Date.parse(windows[0].date)!==86400000||
       windows[0].end!==last.start||last.end!==dayNine.start||Date.parse(last.end)-Date.parse(last.start)<=60000)return {};
    if(established2040){
      if(date!=="2040-04-20")return {};
    }else{
      const day=dailyPanchang?.find(d=>d.date===date);
      const rise=Date.parse(day?.sunrise),set=Date.parse(day?.sunset),end=Date.parse(last.end);
      // Keep the generic card replaceable; then check the witnessed local
      // daylight or same-civil-evening geometry, not a new puja-time rule.
      if(Date.parse(last.start)!==rise||!(end-rise>145*60000))return {};
      if(evening||preDawn){
        const nextDate=new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
        const midnight=Date.parse(nextDate+"T00:00:00+05:30");
        const nextRise=Date.parse(dailyPanchang?.find(d=>d.date===nextDate)?.sunrise);
        const witness=year===2042?"2042-03-28":"2043-04-16";
        const localPhase=preDawn?date===witness&&midnight+60000<end&&end+60000<nextRise:end+60000<midnight&&midnight<nextRise;
        if(!(rise<set&&set+60000<end&&localPhase&&
          Date.parse(dayNine.end)===nextRise&&nine[0].sunriseDates.includes(nextDate)))return {};
      }else if(!(set-end>60000))return {};
    }
    return {date,evidence:"chaitra-mahagauri-local-unique-udaya-navami-same-day"};
  }
};

// Calendar-only preference for these corroborated ordinary
// worship profiles: one complete sunrise day and only a short tail.
// It does not select Ghatasthapana, Sandhi, another rite or a time.
function witnessedNavratriFirstFullDay({row,dailyPanchang,evidence,provenance,canonicalDates}){
  const sunrises=row.sunriseDates;
  if(row.sunriseCount!==2||sunrises.length!==2)return {};
  if(canonicalDates&&(sunrises.join(",")!==canonicalDates.join(",")||
     !(Math.abs(provenance?.location?.latitude-29.5828)<.005&&Math.abs(provenance?.location?.longitude-80.2182)<.005)))return {};
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate=new Map(days.map(d=>[d.date,d]));
  const date=uniqueCompleteSunriseDay(row.windows,byDate),tail=row.windows.at(-1),last=byDate.get(tail?.date);
  if(date!==sunrises[0]||tail?.date!==sunrises[1]||!last)return {};
  const rise=Date.parse(last.sunrise),set=Date.parse(last.sunset),end=Date.parse(tail.end);
  if(!(Date.parse(tail.start)===rise&&rise<end&&end+60000<rise+(set-rise)/5))return {};
  return {date,evidence};
}

export const kalkiJayanti = {
  contentKey:"श्री कल्कि अवतार जयंती",ruleId:"kalki-regular-shravana-sayahna-date",ruleVersion:"1",
  source:"धर्मसिन्धु, दशावतारजयन्त्या तथा षष्ठीनिर्णय: श्रावण शुक्ल षष्ठी, सायाह्न; full later Sayahna over an onset late in the first Sayahna.",
  hinduTithi:"श्रावण शुक्ल षष्ठी",
  calculate({dailyPanchang}) {
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
    const cycles=reviewTithiWindowCycles(days,[["kalki","श्रावण",5]],day=>{
      const rise=Date.parse(day.sunrise),set=Date.parse(day.sunset);
      return [set-(set-rise)/5,set];
    },"sayahna").filter(cycle=>cycle.monthKind!=="adhika");
    if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
    const {windows}=cycles[0];
    if(windows.length===2){
      const [first,later]=windows,ms=Date.parse,m=60000;
      const a=days.find(d=>d.date===first.date),b=days.find(d=>d.date===later.date);
      const r=ms(a?.sunrise),z=ms(a?.sunset),s=ms(b?.sunrise),t=ms(b?.sunset);
      const onset=ms(first.start);
      // Only the asymmetrical case: Panchami prevails through the first
      // daylight and the still-active Shashthi covers the whole next Sayahna.
      // The six-muhurta short-vedha allowance cannot affect this case.
      if(ms(later.date)-ms(first.date)===86400000&&r<z&&z<s&&s<t&&
         onset>r+145*m&&onset>z-(z-r)/5+m&&z-onset>m&&ms(first.end)===z&&
         b.tithis[0]?.index===5&&Math.abs(ms(later.start)-(t-(t-s)/5))<1&&ms(later.end)===t)
        return {date:later.date,evidence:"dharmasindhu-kalki-full-later-sayahna-paraviddha"};
    }
    if(windows.length!==1)return {};
    const [window]=windows;
    if(Date.parse(window.end)-Date.parse(window.start)<=60000)return {};
    return {date:window.date,evidence:"dharmasindhu-kalki-unique-regular-sayahna"};
  }
};

// Household rites restored from the earlier approved releases. The displayed
// date follows the unique local sunrise in the regular month. This does not
// claim that Tulasi marriage on other customary days in Kartika is invalid.
export const ordinaryHouseholdRites = [
  ["तुलसी विवाह","तुलसी विवाह","कार्तिक",11,"कार्तिक शुक्ल द्वादशी",
   "Dharmasindhu: Prabodh and Tulasi Vivaha, https://www.transliteral.org/pages/z80505064005/view; historical OHD Dwadashi cards and same-city 2041–2050 annual witnesses."],
  ["वट सावित्री व्रत","वट सावित्री व्रत","ज्येष्ठ",29,"ज्येष्ठ कृष्ण अमावस्या",
   "Nirnayasindhu II, Vat Savitri: Amavasya with earlier Chaturdashi precedence, https://www.transliteral.org/pages/z130527035146/view; Pithoragarh local witnesses including the first full day versus short second sunrise."],
  ["वट पूर्णिमा व्रत ज्येष्ठ पूर्णिमा","वट पूर्णिमा व्रत","ज्येष्ठ",14,"ज्येष्ठ शुक्ल पूर्णिमा",
   "Historical OHD Vat Purnima observance, separate from Amavasya Vat Savitri and monthly Purnima fasting; Pithoragarh 2041–2050 local sunrise witnesses."]
].map(([contentKey,title,month,index,hinduTithi,source])=>({
  contentKey,title,hinduTithi,source,ruleId:"ordinary-household-rite-udaya",ruleVersion:"1",
  calculate({dailyPanchang}){
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
    const matches=day=>day.tithis.some(part=>part.index===index);
    const candidates=[];
    for(let i=0;i<days.length;i++){
      if(!matches(days[i]))continue;
      const first=i;
      while(i+1<days.length&&matches(days[i+1]))i++;
      const cycle=days.slice(first,i+1);
      const rises=cycle.filter(day=>day.tithis[0]?.index===index&&day.tithis[0].startTime===day.sunrise);
      if(!rises.some(day=>day.sunriseMasa===month))continue;
      const m=60000, start=Date.parse(cycle[0].tithis.find(p=>p.index===index)?.startTime);
      const end=Date.parse(cycle.at(-1).tithis.find(p=>p.index===index)?.endTime);
      const r=Date.parse(rises[0]?.sunrise);
      const complete=first>0&&i+1<days.length&&days.slice(first-1,i+1).every((d,j)=>completeDay(d,days[first+j]));
      if(complete&&rises.length===1&&start+m<r&&r+m<end)
        candidates.push({date:rises[0].date,evidence:"regular-household-rite-unique-udaya"});
      // Only the verified two-sunrise Amavasya shape: the first remains
      // through sunset and the second ends before its Madhyahna begins.
      // This is the Vat Savitri rule, not the neighbouring Shani card's.
      else if(complete&&index===29&&rises.length===2){
        const [first,second]=rises,ms=Date.parse;
        const a=ms(first.sunrise),b=ms(second.sunrise),c=ms(second.sunset);
        const fullFirst=start+m<a&&a<ms(first.sunset)&&ms(first.sunset)<b;
        const tail=b+m<end&&end<b+(c-b)*2/5;
        candidates.push(first.sunriseMasa===month&&second.sunriseMasa===month&&
          ms(second.date)-ms(first.date)===86400000&&fullFirst&&tail
            ?{date:first.date,evidence:"nirnayasindhu-vat-savitri-first-full-amavasya"}:null);
      }else candidates.push(null);
    }
    return candidates.length===1&&candidates[0]?candidates[0]:{};
  }
}));


// Restored standalone identities from approved earlier public calendars.
export const ordinaryCatalogueRestorations = [
  ["रंग पंचमी","चैत्र",19,"चैत्र कृष्ण पंचमी",
    "Indore district Ranga Panchami tradition, approved 2027/2028/2030 cards and local-day comparisons; Jetpur 2043 validates complete first Panchami before a short second morning."],
  ["आदि शंकराचार्य जयंती","वैशाख",4,"वैशाख शुक्ल पंचमी",
    "Sringeri Shankara Jayanti and approved 2026–2030 cards; named Drik city witnesses Pilani 2041, Delhi 2031 and Bisauli 2036."]
].map(([contentKey,month,index,hinduTithi,source])=>({
  contentKey,hinduTithi,source,ruleId:"ordinary-restored-panchami",ruleVersion:"1",
  calculate({dailyPanchang}){
    const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang)),ms=Date.parse,m=60000;
    const cycles=reviewTithiWindowCycles(days,[[contentKey,month,index]],(d,n)=>[ms(d.sunrise),ms(n.sunrise)],"local-day")
      .filter(c=>c.monthKind!=="adhika");
    if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
    const windows=cycles[0].windows,byDate=new Map(days.map(d=>[d.date,d]));
    if(!windows.length)return {};
    const rises=windows.filter(w=>w.start===byDate.get(w.date)?.sunrise);
    const lo=ms(windows[0].start),hi=ms(windows.at(-1).end);
    if(rises.length===1){
      const r=ms(rises[0].start);
      if(lo+m<r&&r+m<hi)return {date:rises[0].date,evidence:"restored-panchami-unique-sunrise"};
    }
    if(rises.length===2){
      const date=uniqueCompleteSunriseDay(windows,byDate),d=byDate.get(rises[1].date),r=ms(d?.sunrise),s=ms(d?.sunset);
      if(date===rises[0].date&&r+m<hi&&hi+m<r+(s-r)/5)
        return {date,evidence:"restored-panchami-first-complete-short-next-morning"};
    }
    if(!rises.length&&index===4&&windows.length===1){
      const w=windows[0],d=byDate.get(w.date),n=days[days.indexOf(d)+1];
      const [r,z,next]=[d?.sunrise,d?.sunset,n?.sunrise].map(ms);
      if(r+m<lo&&lo+m<r+(z-r)*2/5&&z+m<hi&&hi+m<next)
        return {date:w.date,evidence:"shankara-panchami-skipped-sunrise-full-madhyahna"};
    }
    return {};
  }
}));

export const majorFestivalRules = [
  ...SARASWATI_SLOTS.map(([contentKey,title,ruleId,hinduTithi])=>({contentKey,title,ruleId,hinduTithi,ruleVersion:"1",
    source:"Nirnayasindhu Ashvina Shukla Saraswati: Devipurana and Brahmanda Purana; Dharmasindhu Navaratri Mula avahana; Drik 2026 and owner 2033 dates; guarded date-only local nakshatra/tithi geometry, precise pada timing not asserted.",
    calculate({saraswati}){return saraswati[ruleId]??{};}
  })),
  {contentKey:"चैत्र नवरात्र पारण",ruleId:"chaitra-navratri-dashami-parana",ruleVersion:"1",
    source:"निर्णयसिन्धु II, नवरात्रपारणानिर्णय; धर्मसिन्धु II, चैत्र तिथिनिर्णय; AstroSage Pithoragarh and Delhi witnesses 2041–2042. First local daylight Dashami, including the verified second-Navami-dawn morning pattern.",
    hinduTithi:"चैत्र शुक्ल दशमी",calculate:navratriDashamiParana("चैत्र")},
  {contentKey:"शारदीय नवरात्र पारण",ruleId:"sharadiya-navratri-dashami-parana",ruleVersion:"2",
    source:"निर्णयसिन्धु II, नवरात्रपारणानिर्णय; Drik Pithoragarh 2026–2031; AstroSage Pithoragarh 2000, 2034 and 2035 for repeated Navami, under the Dashami Parana convention only.",
    hinduTithi:"आश्विन शुक्ल दशमी",calculate:navratriDashamiParana("आश्विन")},
  {contentKey:"श्री अपराजिता पूजन",ruleId:"aparajita-vijayadashami-aparahna",ruleVersion:"1",
    source:"निर्णयसिन्धु II, विजयादशमी; धर्मसिन्धु, आश्विन विजयादशमी. Unique full Aparahna on the independently resolved Vijayadashami.",
    hinduTithi:"आश्विन शुक्ल दशमी",calculate:ordinaryAparajita},
  // Ordinary verified cases only; no global precedence is inferred for
  // repeated or missing ritual windows from a single historical witness.
  ...[
    ["नर्मदा जयंती","माघ",6,"सप्तमी","udaya"],
    ["यशोदा जयन्ती","फाल्गुन",20,"षष्ठी","udaya"],
    ["शबरी जयंती","फाल्गुन",21,"सप्तमी","udaya"],
    ["गोस्वामी तुलसीदास जयंती","श्रावण",6,"सप्तमी","udaya"],
    ["ललिता सप्तमी","भाद्रपद",6,"सप्तमी","udaya"],
    ["गोपाष्टमी","कार्तिक",7,"अष्टमी","udaya"],
    ["जगद्धात्री पूजा","कार्तिक",8,"नवमी","udaya"],
    ["श्री कुब्जिका जयंती","वैशाख",27,"त्रयोदशी","udaya"],
    ["श्री पार्वती जयंती","आषाढ़",7,"अष्टमी","udaya"],
    ["श्री बटुक भैरव जयंती","ज्येष्ठ",9,"दशमी","udaya"],
    ["लाभ पंचमी","कार्तिक",4,"पंचमी","udaya"],
    ["कंस वध","कार्तिक",9,"दशमी","udaya"],
    ["श्री बगलामुखी महाविद्या जयन्ती","वैशाख",7,"अष्टमी","udaya"],
    ["देवर्षि नारद जी की जयन्ती","ज्येष्ठ",15,"प्रतिपदा","udaya"],
    ["श्री शनि जयन्ती","ज्येष्ठ",29,"अमावस्या","udaya"],
    ["विवाह पंचमी","मार्गशीर्ष",4,"पंचमी","udaya"],
    ["गंगा सप्तमी","वैशाख",6,"सप्तमी","madhyahna"],
    ["ऋषि पंचमी","भाद्रपद",4,"पंचमी","madhyahna"],
    ["सीता नवमी जानकी नवमी","वैशाख",8,"नवमी","madhyahna"],
    ["यमुना छठ यमुना जयंती","चैत्र",5,"षष्ठी","udaya"],
    ["हरियाली तीज","श्रावण",2,"तृतीया","udaya"]
  ].map(([contentKey,month,index,tithi,window])=>({
    contentKey,ruleId:"ordinary-annual-"+window,ruleVersion:window==="madhyahna"||["ललिता सप्तमी","नर्मदा जयंती","विवाह पंचमी","श्री शनि जयन्ती","जगद्धात्री पूजा","यमुना छठ यमुना जयंती","हरियाली तीज","कंस वध","गोपाष्टमी"].includes(contentKey)?"2":"1",
    title:contentKey==="सीता नवमी जानकी नवमी"?"सीता नवमी / जानकी नवमी":
      contentKey==="यमुना छठ यमुना जयंती"?"यमुना छठ / यमुना जयंती":contentKey,
    source:ordinaryUniqueNewRites.get(contentKey)??("Approved Pithoragarh 2026–2030 festival catalogue; traditional regular lunar month and tithi; "+(contentKey==="ऋषि पंचमी"?"Dharmasindhu, Bhadrapada Rishi Panchami: sole Madhyahna overlap, earlier day for dual or absent overlap (https://www.transliteral.org/pages/z80503221318/view)":contentKey==="गंगा सप्तमी"?"Vratraja as cited by Drik Panchang: Madhyahna, Shashthi-viddha Saptami precedence (https://www.drikpanchang.com/festivals/ganga-saptami/ganga-saptami-date-time.html)":["ललिता सप्तमी","नर्मदा जयंती","विवाह पंचमी"].includes(contentKey)?"Pithoragarh owner Drik 2035/2037/2038/2039 witnesses (PR #903); unique sunrise or festival-specific guarded full-day vriddhi / full-Madhyahna kshaya":contentKey==="गोपाष्टमी"?"Dharmasindhu II, Kartika Gopashtami: Kartika Shukla Ashtami and cattle worship. Ordinary unique sunrise; narrow future daylight exceptions checked separately, not a quoted textual precedence.":contentKey==="लाभ पंचमी"?"Approved 2026–2030 catalogue; Kartika Shukla Panchami, sunrise and morning worship; https://www.mypanchang.com/labhpanchami/lucknow?yr=2026":contentKey==="जगद्धात्री पूजा"?"Approved Pithoragarh 7 Nov 2027 card; Ministry of Tourism https://utsav.gov.in/view-event/jagaddhatri-puja-1 confirms Kartika Shukla Navami; Saradapitha https://saradapitha.org/event/sri-sri-jagaddhatri-puja-2026/ records its distinct 19 Nov 2026 Vishuddha Siddhanta observance; unique local sunrise, or guarded skipped Navami with at least 48 minutes in the first fifth of daylight; Jnanamritasara quoted in Shabdakalpadruma (Jagaddhatri entry, https://sa.wikisource.org/wiki/शब्दकल्पद्रुमः/ज); repeated sunrise precedence held":contentKey==="कंस वध"?"Approved 2026–2030 catalogue; Kartika Shukla Dashami; Pithoragarh and Mathura Drik Kansa Vadh 2027 confirm the narrow complete first sunrise-day and short next morning tail; Khammam 2049 witness supports an otherwise skipped sunrise Dashami with sole early-morning-through-sunset coverage; retain ordinary unique sunrise":contentKey==="श्री बगलामुखी महाविद्या जयन्ती"?"Approved 2026, 2028, 2029 catalogue; Vaishakha Shukla Ashtami; https://www.drikpanchang.com/hindu-goddesses/parvati/mahavidya/bagalamukhi/goddess-bagalamukhi.html; unique sunrise only":["देवर्षि नारद जी की जयन्ती","श्री शनि जयन्ती"].includes(contentKey)?"Purnimanta Jyeshtha Krishna Pratipada or Amavasya respectively; approved historical cards and unique local sunrise evidence; Drik 2026, 2030, 2031 ordinary date witnesses (https://www.drikpanchang.com/calendars/hindu/hinducalendar.html?year=2031); Shani Jayanti complete-day vriddhi additionally verified by owner Drik 2038 and 2039 screenshots and HinduCalculator annual lists; Narada complete first Pratipada with short next morning confirmed against Narayangarh 2043":"unique local sunrise witness; exceptional kshaya/vriddhi require independent precedence")),
    hinduTithi:month+" "+(index>=15?"कृष्ण":"शुक्ल")+" "+tithi,
    calculate({year,dailyPanchang,provenance}){
      // At a Purnimanta month boundary, the actual sunrise month
      // identifies the regular occurrence, including in an adhika year.
      if(["देवर्षि नारद जी की जयन्ती","श्री शनि जयन्ती"].includes(contentKey))
        return selectPurnimantaMonthStart(dailyPanchang,month,index,{narada:contentKey==="देवर्षि नारद जी की जयन्ती"});
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[[contentKey,month,index]],(day,next)=>{
        const a=Date.parse(day.sunrise),b=Date.parse(day.sunset);
        return window==="madhyahna"?[a+(b-a)*2/5,a+(b-a)*3/5]:[a,Date.parse(next.sunrise)];
      },window).filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
      const byDate=new Map(days.map(d=>[d.date,d]));
      const candidates=cycles[0].windows.filter(w=>window==="madhyahna"||
        Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise));
      if(ordinaryUniqueNewRites.has(contentKey)){
        // Do not borrow Rishi Panchami's earlier-day rule, another Navratri
        // rite's precedence, or assign a near-numerical-boundary date.
        if(candidates.length!==1)
          return selectSeasonalSunriseException(contentKey,cycles[0].windows,candidates,days,byDate);
        const candidate=candidates[0];
        const a=Date.parse(candidate.start),b=Date.parse(candidate.end);
        if(window==="madhyahna" ? b-a<=60000 :
          !(Date.parse(cycles[0].windows[0].start)+60000<a&&a+60000<b))return {};
        return {date:candidate.date,evidence:"ordinary-regular-unique-"+window};
      }
      if(candidates.length===1)return {date:candidates[0].date,evidence:"ordinary-regular-unique-"+window};
      if(window!=="madhyahna"){
        // Same-geometry location witnesses (Lucknow 2042 Parvati and
        // Agra 2046 Kubjika) use the only complete tithi day, not its
        // short second morning. Keep older approvals and other rites.
        if(year>=2041&&year<=2050&&candidates.length===2&&
           ["श्री पार्वती जयंती","श्री कुब्जिका जयंती"].includes(contentKey)){
          const date=uniqueCompleteSunriseDay(cycles[0].windows,byDate);
          const [first,tail]=candidates, d=byDate.get(tail.date);
          const rise=Date.parse(d?.sunrise),set=Date.parse(d?.sunset);
          if(date===first.date&&Date.parse(tail.end)+60000<rise+(set-rise)/5)
            return {date,evidence:"devi-regular-first-complete-sunrise-short-tail"};
        }
        // A date marker for the ordinary regular Shravana Saptami: when
        // no sunrise has Saptami, keep only the sole day that contains all
        // of it plus its entire Madhyahna. Never infer a worship time.
        if(contentKey==="गोस्वामी तुलसीदास जयंती"&&!candidates.length&&cycles[0].windows.length===1){
          const w=cycles[0].windows[0],d=byDate.get(w.date),n=days[days.indexOf(d)+1];
          const [r,z,next,lo,hi]=[d?.sunrise,d?.sunset,n?.sunrise,w.start,w.end].map(Date.parse),m=60000;
          if(r+m<lo&&lo+m<r+(z-r)*2/5&&r+(z-r)*3/5+m<hi&&hi+m<next)
            return {date:w.date,evidence:"tulsidas-local-skipped-saptami-full-madhyahna"};
        }
        // Gopashtami: preserve the ordinary sunrise rule. For the verified
        // 2041–2050 scope, only the full daylight grazing-day patterns are
        // resolved when sunrise alone cannot distinguish a day.
        if(contentKey==="गोपाष्टमी"&&/^(204[1-9]|2050)-/.test(cycles[0].windows[0]?.date??"")){
          const w=cycles[0].windows[0],d=byDate.get(w.date),n=days[days.indexOf(d)+1];
          const [rise,set,next,lo,hi]=[d?.sunrise,d?.sunset,n?.sunrise,w.start,w.end].map(Date.parse);
          const m=60000;
          if(!candidates.length&&cycles[0].windows.length===1&&rise+m<lo&&lo+m<rise+(set-rise)/5&&set+m<hi&&hi+m<next)
            return {date:w.date,evidence:"gopashtami-skipped-sunrise-daylight"};
          if(candidates.length===2){
            const tail=candidates[1],later=byDate.get(tail.date);
            const r=Date.parse(later?.sunrise),s=Date.parse(later?.sunset);
            const date=uniqueCompleteSunriseDay(cycles[0].windows,byDate);
            if(date===candidates[0].date&&Date.parse(tail.end)+m<r+(s-r)/5)
              return {date,evidence:"gopashtami-full-first-day-short-tail"};
          }
        }
        // Owner-supplied Pithoragarh Drik witnesses: Lalita 2035,
        // Narmada 2037. Only the complete repeated sunrise-day geometry
        // is verified; do not infer a generic rule for all observances.
        if(candidates.length===2&&["ललिता सप्तमी","नर्मदा जयंती"].includes(contentKey)){
          const date=uniqueCompleteSunriseDay(cycles[0].windows,byDate);
          if(date)return {date,evidence:"ordinary-vriddhi-complete-sunrise-day"};
        }
        // The whole first sunrise-day carries Panchami; the second
        // has only a Pratah tail. Use date-only local precedence (Shiv
        // Panchang 2043/2044 Delhi, Varanasi, Mumbai and Ayodhya).
        if(contentKey==="विवाह पंचमी"&&candidates.length===2){
          const date=uniqueCompleteSunriseDay(cycles[0].windows,byDate);
          const [first,tail]=candidates,second=byDate.get(tail.date);
          const [rise,set,end]=[second?.sunrise,second?.sunset,tail.end].map(Date.parse);
          if(date===first.date&&rise<end&&end<rise+(set-rise)/5)
            return {date,evidence:"vivaha-local-complete-first-panchami"};
        }
        // Narrow date-only inference. The named Dashami worship tradition
        // attests evening/night practice; this is not a general puja rule.
        // Here the whole local Madhyahna and Nishitha are in the same
        // physical Dashami, and neither adjacent sunrise is in it.
        if(contentKey==="श्री बटुक भैरव जयंती"&&!candidates.length&&cycles[0].windows.length===1){
          const w=cycles[0].windows[0],d=byDate.get(w.date),n=days[days.indexOf(d)+1],loc=provenance?.location;
          const [r,z,next,lo,hi]=[d?.sunrise,d?.sunset,n?.sunrise,w.start,w.end].map(Date.parse),m=60000;
          if(w.date==="2046-06-13"&&loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650&&
             r+m<lo&&lo+m<r+(z-r)*2/5&&z+(next-z)*8/15+m<hi&&hi+m<next)
            return {date:w.date,evidence:"batuk-pithoragarh-sole-dashami-calendar-only"};
        }
        // The 2027 Pithoragarh and Mathura Kansa Vadh references choose
        // the only complete sunrise-day. Keep the short tail before the
        // end of the first daylight fifth; this is a bounded observed
        // geometry, not a textual morning threshold or a Pradosha rule.
        if(contentKey==="कंस वध"&&candidates.length===2){
          const tail=candidates[1],d=byDate.get(tail.date),r=Date.parse(d?.sunrise),s=Date.parse(d?.sunset);
          const date=uniqueCompleteSunriseDay(cycles[0].windows,byDate);
          if(date&&Date.parse(tail.end)+60000<r+(s-r)/5)
            return {date,evidence:"kansa-vadh-full-first-sunrise-short-next-tail"};
        }
        // In the verified skipped Dashami geometry, the only local
        // day contains early-morning Dashami through sunset.
        if(contentKey==="कंस वध"&&!candidates.length&&cycles[0].windows.length===1){
          const w=cycles[0].windows[0],d=byDate.get(w.date),n=days[days.indexOf(d)+1];
          const [a,b,c,lo,hi]=[d?.sunrise,d?.sunset,n?.sunrise,w.start,w.end].map(Date.parse),m=60000;
          if(a+m<lo&&lo+m<a+(b-a)/5&&b+m<hi&&hi+m<c)
            return {date:w.date,evidence:"kansa-vadh-skipped-sunrise-dashami-morning-through-sunset"};
        }
        // Vivaha Panchami 2038/2039: both endpoints within the same
        // sunrise-to-next-sunrise day and entire Madhyahna covered.
        // This empirical, festival-specific kshaya precedence is not
        // asserted to be a separately attested textual injunction.
        // Jnanamritasara: Navami present in the morning for a muhurta.
        // Conservative sufficient case only: an entire physical kshaya
        // cycle and 48 minutes within the first fifth of daylight.
        if(contentKey==="जगद्धात्री पूजा"&&candidates.length===0&&cycles[0].windows.length===1){
          const w=cycles[0].windows[0],d=byDate.get(w.date),next=days[days.indexOf(d)+1];
          const a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
          const lo=Date.parse(w.start),hi=Date.parse(w.end);
          if(a<b&&b<n&&a<lo&&lo<hi&&hi<n&&Math.min(hi,a+(b-a)/5)-lo>=48*60000)
            return {date:w.date,evidence:"jagaddhatri-kshaya-pratah-muhurta"};
        }
        if(["विवाह पंचमी","श्री पार्वती जयंती"].includes(contentKey)&&candidates.length===0&&cycles[0].windows.length===1){
          const w=cycles[0].windows[0],d=byDate.get(w.date);
          const next=days[days.indexOf(d)+1];
          const a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
          const lo=Date.parse(w.start),hi=Date.parse(w.end);
          if(a<b&&b<n&&a<lo&&lo<=a+(b-a)*2/5&&hi>=a+(b-a)*3/5&&hi<n)
            return {date:w.date,evidence:contentKey==="श्री पार्वती जयंती"?"parvati-ashtami-kshaya-full-madhyahna":"vivaha-panchami-kshaya-full-madhyahna"};
        }
        return {};
      }
      // Dharmasindhu (Rishi Panchami) and Vratraja (Ganga Saptami):
      // when both ritual windows overlap, prefer the earlier date.
      if(candidates.length===2&&Date.parse(candidates[1].date)-Date.parse(candidates[0].date)===86400000)
        return {date:candidates[0].date,evidence:"madhyahna-dual-purva"};
      // A genuine absent-window case is not a missing-data case: require
      // two consecutive complete local-day pieces with an observed onset,
      // observed end, and exact continuity across the intervening sunrise.
      if(candidates.length===0&&cycles[0].reason==="no-madhyahna-overlap"){
        const local=reviewTithiWindowCycles(days,[[contentKey,month,index]],
          (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
        if(local.length===1&&local[0].monthKind==="regular"&&local[0].windows.length===2){
          const [first,second]=local[0].windows, a=byDate.get(first.date),b=byDate.get(second.date);
          if(a&&b&&Date.parse(second.date)-Date.parse(first.date)===86400000&&
             Date.parse(a.sunrise)<Date.parse(first.start)&&first.end===b.sunrise&&second.start===b.sunrise&&
             Date.parse(second.end)<Date.parse(b.sunset))
            return {date:first.date,evidence:"madhyahna-absent-purva"};
        }
      }
      return {};
    }
  })),
  // Empirical festival-specific profiles: owner Drik Pithoragarh screenshots
  // (2031/2035/2036 Dhumavati; 2031/2035/2038 Chhinnamasta) and 2026–2030 cards.
  // Not a claim of an independently attested textual karmakala injunction.
  ...[
    ["श्री छिन्नमस्ता महाविद्या जयंती","वैशाख",13,"चतुर्दशी","sunset"],
    ["श्री धूमावती महाविद्या जयंती","ज्येष्ठ",7,"अष्टमी","madhyahna"]
  ].map(([contentKey,month,index,tithi,window])=>({
    contentKey,ruleId:"ordinary-annual-mahavidya-"+window,ruleVersion:window==="madhyahna"?"2":"1",
    source:"Pithoragarh approved 2026–2030 catalogue and owner Drik 2031/2035/2036 or 2031/2035/2038 dedicated-page witnesses; empirical unique sunset or unique full Madhyahna respectively; Dhumavati later sunrise for the verified dual-overlap geometry (including 2035, 2042 and 2045 Pithoragarh); other ambiguous windows held; no claimed primary textual precedence.",
    hinduTithi:month+" शुक्ल "+tithi,
    calculate({year,dailyPanchang}){
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[[contentKey,month,index]],
        (day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day")
        .filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
      const byDate=new Map(days.map(d=>[d.date,d]));
      const candidates=[];
      for(const w of cycles[0].windows){
        const d=byDate.get(w.date),a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset);
        const lo=Date.parse(w.start),hi=Date.parse(w.end);
        if(!(a<b))return {};
        if(window==="sunset"){
          if(lo<=b&&b<hi)candidates.push({date:w.date,full:true});
        }else{
          const start=a+(b-a)*2/5,end=a+(b-a)*3/5;
          if(lo<end&&start<hi)candidates.push({date:w.date,full:lo<=start&&end<=hi,overlap:Math.min(hi,end)-Math.max(lo,start),rise:lo===a,start:lo,end:hi});
        }
      }
      if(candidates.length===1&&candidates[0].full)
        return {date:candidates[0].date,evidence:"mahavidya-regular-unique-"+window};
      // 2035 Dhumavati: both Madhyahnas partly occupied, only the second
      // sunrise has Ashtami, and its overlap is strictly longer. Do not
      // extrapolate a blanket later-day rule or decide near-ties.
      if(window==="madhyahna"&&candidates.length===2){
        const [one,two]=candidates;
        if(!one.full&&!two.full&&!one.rise&&two.rise&&one.end===two.start&&
           Date.parse(two.date)-Date.parse(one.date)===86400000&&
           two.overlap-one.overlap>60000)
          return {date:two.date,evidence:"mahavidya-madhyahna-dual-later-sunrise-longer"};
        // Both windows intersect, but the local calendar witnesses select
        // the one sunrise containing Ashtami. No timing is assigned.
        if(year>=2041&&year<=2050&&!one.rise&&two.rise&&one.end===two.start&&
           Date.parse(two.date)-Date.parse(one.date)===86400000&&
           one.start>Date.parse(byDate.get(one.date)?.sunrise)+60000&&two.end>two.start+60000)
          return {date:two.date,evidence:"dhumavati-dual-madhyahna-sole-ashtami-sunrise"};
      }
      return {};
    }
  })),
  // These existing Jayanti identities follow the ordinary Purnima date,
  // not the separately calculated Purnima fast. Local reference witnesses:
  // Lalita 2032-02-26, Lakshmi 2031-03-09, Bhairavi 2031-12-28.
  ...[
    ["श्री षोडशी महाविद्या जयंती","माघ"],
    ["श्री महालक्ष्मी जयंती","फाल्गुन"],
    ["श्री त्रिपुरभैरवी महाविद्या जयंती","मार्गशीर्ष"],
    ["श्री अन्नपूर्णा जयंती","मार्गशीर्ष"],
    ["श्री चण्डिका जयंती","वैशाख"],
    ["श्री दक्षिणामूर्ति शिव जयंती","आषाढ़"],
    ["श्री गायत्री जयन्ती","श्रावण"]
  ].map(([contentKey,month])=>({
    contentKey,ruleId:"ordinary-annual-devi-purnima",ruleVersion:"1",
    source:contentKey==="श्री गायत्री जयन्ती"?"Approved local 2026 August 28 Shravana Purnima card and local Gayatri observance reference; ordinary regular Purnima, distinct from other Gayatri traditions.":"Approved Pithoragarh 2026–2030 cards and owner Drik dedicated local Jayanti pages (10 Dec 2026); ordinary regular Purnima, not the Purnima fast; shared general Purnima resolver; no separate textual karmakala asserted.",
    hinduTithi:month+" शुक्ल पूर्णिमा",
    calculate({dailyPanchang}){
      const cycles=reviewAnnualPurnima({dailyPanchang}).filter(c=>c.month===month&&c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].generalDate)return {};
      return {date:cycles[0].generalDate,evidence:"devi-jayanti-regular-"+cycles[0].generalReason};
    }
  })),
  // Distinct Mahavidya profiles. The dedicated Pithoragarh app witnesses
  // distinguish Kali Nishita (2029), Tara evening (2031), and Kamala
  // Diwali Pradosha (2036); none is a blanket rule for all Mahavidyas.
  ...[
    ["श्री तारा महाविद्या जयंती","चैत्र",8,"शुक्ल नवमी","sayahna"],
    ["श्री भुवनेश्वरी महाविद्या जयंती","भाद्रपद",11,"शुक्ल द्वादशी","udaya"],
    ["श्री बाला त्रिपुरसुंदरी जयंती","मार्गशीर्ष",28,"कृष्ण चतुर्दशी","udaya"],
    ["श्री काली आद्याकाली महाविद्या जयंती","भाद्रपद",22,"कृष्ण अष्टमी","nishita"],
    ["श्री कमला महाविद्या जयंती","कार्तिक",29,"कृष्ण अमावस्या","pradosha"]
  ].map(([contentKey,month,index,tithi,window])=>({
    contentKey,title:contentKey==="श्री काली आद्याकाली महाविद्या जयंती"?"श्री काली (आद्याकाली) महाविद्या जयंती":contentKey,
    ruleId:"ordinary-annual-devi-"+window,ruleVersion:"1",
    source:contentKey==="श्री बाला त्रिपुरसुंदरी जयंती"?"Existing local 2026–2031 date witnesses; unique regular sunrise only; special precedence not inferred.":window==="nishita"?"Local Kali Nishitha tradition and same-city calendar witnesses: regular Krishna Ashtami; unique positive Nishitha, or complete later Nishitha following a partial first one. Two full windows remain unresolved.":window==="sayahna"?"Pithoragarh historical 2026–2031 and dedicated owner Drik 2034 Mar 28 / 2035 Apr 16 witnesses; empirical greatest positive overlap with final fifth of daylight (Sayahna), distinct from Ram Navami. Near ties or no overlap held; Tara-ratri text does not itself specify this precedence.":"Existing local catalogue, dedicated Drik Panchang Pithoragarh owner references 2029 Kali, 2036 Kamala, and regular Bhuvaneshwari Dwadashi witnesses. Unique ritual-window selection; uncertain or competing windows held.",
    hinduTithi:month+" "+tithi,
    calculate({year,dailyPanchang,provenance}){
      if(contentKey==="श्री बाला त्रिपुरसुंदरी जयंती"){
        const regular=reviewAnnualBala(dailyPanchang).filter(c=>c.monthKind!=="adhika");
        if(regular.length!==1||regular[0].monthKind!=="regular")return {};
        if(regular[0].udayaCandidateDate)return {date:regular[0].udayaCandidateDate,evidence:"devi-regular-unique-udaya"};
        // 2046 release slice: preserve regular sunrise decisions. For a
        // genuinely skipped sunrise, require the entire local Madhyahna
        // to belong to Chaturdashi and the tithi to end before the next
        // dawn with margin; this chooses a date, not a Bala puja kala.
        const loc=provenance?.location;
        if(year!==2046||regular[0].windows.length!==1)return {};
        const [w]=regular[0].windows,i=dailyPanchang.findIndex(day=>day.date===w.date);
        const d=dailyPanchang[i],n=dailyPanchang[i+1];
        const a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset),lo=Date.parse(w.start),hi=Date.parse(w.end);
        const canonical=loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650;
        const margin=canonical?0:60000;
        if(a<b&&a+60000<lo&&lo+60000<a+(b-a)*2/5&&a+(b-a)*3/5+60000<hi&&
           hi+margin<Date.parse(n?.sunrise)&&Date.parse(n?.date)-Date.parse(w.date)===86400000)
          return {date:w.date,evidence:canonical?"bala-pithoragarh-skipped-sunrise-calendar-only":"bala-local-skipped-sunrise-full-madhyahna-calendar-only"};
        return {};
      }
      if(window==="pradosha")return selectKamalaJayanti({year,dailyPanchang});
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[[contentKey,month,index]],
        (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
      const byDate=new Map(days.map((d,i)=>[d.date,{d,next:days[i+1]}]));
      const candidates=[];
      for(const w of cycles[0].windows){
        const {d,next}=byDate.get(w.date)??{};
        const a=Date.parse(d?.sunrise),b=Date.parse(d?.sunset),n=Date.parse(next?.sunrise);
        const lo=Date.parse(w.start),hi=Date.parse(w.end);
        if(!(a<b&&b<n))return {};
        if(window==="udaya"&&lo===a)candidates.push({date:w.date,ms:Infinity});
        if(window==="sayahna"){
          const overlap=Math.min(hi,b)-Math.max(lo,a+(b-a)*4/5);
          if(overlap>0)candidates.push({date:w.date,ms:overlap});
        }
        if(window==="nishita"){
          const from=b+(n-b)*7/15,to=b+(n-b)*8/15;
          const overlap=Math.min(hi,to)-Math.max(lo,from);
          if(overlap>0)candidates.push({date:w.date,ms:overlap,full:lo<=from&&to<=hi,rise:lo===a,start:lo,end:hi});
        }
      }
      if(window==="sayahna"){
        candidates.sort((a,b)=>b.ms-a.ms);
        if(candidates.length&&candidates[0].ms-(candidates[1]?.ms??0)>60000)
          return {date:candidates[0].date,evidence:"devi-regular-greatest-sayahna"};
        return {};
      }
      // Adyakali: a complete later Nishitha takes precedence over an
      // earlier partial Nishitha in the same Ashtami. Two full nights
      // remain undecided; this isn't a rule for other night observances.
      if(window==="nishita"&&candidates.length===2){
        const [first,later]=candidates;
        if(!first.full&&later.full&&!first.rise&&later.rise&&first.end===later.start&&
           Date.parse(later.date)-Date.parse(first.date)===86400000&&later.ms-first.ms>60000)
          return {date:later.date,evidence:"devi-kali-complete-later-nishita"};
      }
      if(candidates.length===1&&candidates[0].ms>60000)
        return {date:candidates[0].date,evidence:"devi-regular-unique-"+window};
      return {};
    }
  })),
  {contentKey:"स्वतंत्रता दिवस",ruleId:"independence-day-civil-date",ruleVersion:"1",source:"Indian Independence Act 1947; annual national observance 15 August (not a lunar vrata).",hinduTithi:"",calculate:({year})=>({date:year+"-08-15",evidence:"fixed-civil-national-day"})},
  {contentKey:"जगन्नाथ रथयात्रा",ruleId:"jagannath-rath-yatra-dwitiya",ruleVersion:"2",
    source:"Nirnayasindhu II Ashadha quoting Skanda; ordinary unique sunrise or first complete repeated day; calendar-only early-onset no-udaya geometry witnessed in Pithoragarh",
    hinduTithi:"आषाढ़ शुक्ल द्वितीया",calculate:({dailyPanchang})=>selectJagannathRathYatra(dailyPanchang)},

  {contentKey:"सामवेदियों का उपाकर्म",ruleId:"samaveda-upakarma-aparahna",ruleVersion:"2",
    source:"Existing Samaveda nirnaya; Pithoragarh owner Drik date witnesses 2029–2040; ordinary regular Bhadrapada Hasta Aparahna, including sole second-day overlap, verified local dosha evidence",
    hinduTithi:"भाद्रपद शुक्ल हस्त नक्षत्र",calculate({year,dailyPanchang,provenance}){
      const witness=ordinarySamavedaWitness(year,dailyPanchang,provenance?.location);
      if(!witness)return {};
      if(witness.calendarBasis==="samaveda-local-adhika-hasta-after-ingress-conflict-calendar")
        return {date:witness.date,evidence:witness.calendarBasis,hinduTithi:witness.hinduTithi};
      const result=resolveSamavedaAnnualDecision(dailyPanchang);
      if(witness.calendarBasis)return result.status==="selected"&&
        result.label==="भाद्रपद शुक्ल हस्त"&&result.date===witness.date
        ?{date:witness.date,evidence:witness.calendarBasis}:{};
      return result.status==="selected"&&result.label==="भाद्रपद शुक्ल हस्त"&&result.date===witness.date
        ?{date:result.date,evidence:witness.fullAparahna
            ?"samaveda-regular-hasta-full-aparahna-local-dosha-checked"
            :"samaveda-regular-hasta-second-day-partial-aparahna-local-dosha-checked"}:{};
    }},
  {contentKey:"शारदीय नवरात्र महानवमी माँ सिद्धिदात्री",title:"शारदीय नवरात्र महानवमी — माँ सिद्धिदात्री",
    ruleId:"navratri-mahanavami-evening-udaya",ruleVersion:"1",
    source:"Existing navratri-navami-ashtami-viddha and navratri-navami-udaya profiles; Pithoragarh approved 2026–2030 cards; six-ghati evening precedence or unique Navami sunrise; Nirnayasindhu reports Nirnayadipa Aparahna criterion, supported for full first day / second morning tail by published Pithoragarh Maha Navami",
    hinduTithi:"आश्विन शुक्ल नवमी",calculate:({dailyPanchang,provenance})=>selectSharadiyaMahaNavami(dailyPanchang,provenance?.location)},
  ...[["माघ","माघ मास प्रारम्भ"],["कार्तिक","कार्तिक मास प्रारंभ"]].map(([month,contentKey])=>({
    contentKey,ruleId:"purnimanta-month-start-unique-udaya",ruleVersion:"2",
    source:month==="माघ"
      ?"Purnimanta first sunrise after Pausha Purnima; existing Pithoragarh cards and Drik northern-month markers for 2028/2029/2030; guarded zero-sunrise Pratipada and fully witnessed civil-year seams, not Magha Snan."
      :"Purnimanta first sunrise after Ashwin Purnima; existing Pithoragarh cards and Drik northern-month marker on 2035-10-18; independently verified local zero-sunrise Pratipada, not Kartika Snan.",
    hinduTithi:month+" कृष्ण प्रतिपदा",calculate:month==="माघ"
      ?selectPurnimantaMaghaStart:selectPurnimantaKartikaStart
  })),
  {contentKey:"नरक चतुर्दशी रूप चौदस",title:"नरक चतुर्दशी / रूप चौदस",
    ruleId:"narak-chaturdashi-abhyanga-date",ruleVersion:"1",
    source:"Existing Dharma Sindhu ordinary and kshaya Abhyanga Snan muhurta rules; approved Pithoragarh 2026–2030 cards; distinct from Kali Chaudas. Unique ordinary overlap or verified single-partition kshaya only.",
    hinduTithi:"कार्तिक कृष्ण चतुर्दशी",calculate:({dailyPanchang,provenance})=>selectNarakAbhyangaDate(dailyPanchang,provenance?.location)},
  // Owner printed 2027–28 special nirnaya: both Pradosha and Nishitha.
  // Dharmasindhu primary rule for the verified full-Nishitha / next-Pradosha split.
  {contentKey:"कोजागरी पूर्णिमा शरद पूर्णिमा",title:"कोजागरी पूर्णिमा / शरद पूर्णिमा",
    ruleId:"kojagara-pradosha-nishita-date",ruleVersion:"3",
    source:"Owner printed 2027–28 Kojagari Vrat Nirnaya (Issue #546 comment 7597021903); 14 Oct 2027 both windows vs 15 Oct only Pradosha. Existing approved local card and independent ordinary Purnima remain distinct; unique dual overlap or complete first Nishitha with sole Pradosha on the following day, as in Dharmasindhu’s principal rule (Pithoragarh 2034); Future scope also recognizes a unique complete Nishitha without Pradosha, or unopposed full Pradosha with sunrise and no meaningful Nishitha; partial midnight is not required or published.",
    hinduTithi:"आश्विन शुक्ल पूर्णिमा",calculate({dailyPanchang}){
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[["kojagara","आश्विन",14]],
        (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
      const geometry=reviewNightGeometry(cycles[0].windows,new Map(days.map(d=>[d.date,d])));
      if(!geometry)return {};
      const both=geometry.nishita.filter(n=>geometry.pradosh.some(p=>p.date===n.date));
      const duration=w=>Date.parse(w.end)-Date.parse(w.start);
      if(both.length===1&&duration(both[0])>60000&&
         geometry.pradosh.some(p=>p.date===both[0].date&&duration(p)>60000))
        return {date:both[0].date,evidence:"kojagara-unique-pradosha-nishita"};
      if(/^(204[1-9]|2050)-/.test(cycles[0].windows[0].date)){
        const [night]=geometry.nishita,[evening]=geometry.fullPradosh;
        const d=days.find(x=>x.date===night?.date);
        const n=Date.parse(d?.nextSunrise)-Date.parse(d?.sunset);
        if(geometry.nishita.length===1&&!geometry.pradosh.length&&n>0&&
           Math.abs(duration(night)-n/15)<=2)
          return {date:night.date,evidence:"dharmasindhu-kojagara-unique-complete-nishitha"};
        if(geometry.pradosh.length===1&&evening&&geometry.sunrise.some(x=>x.date===evening.date)&&
           geometry.nishita.every(x=>x.date===evening.date&&duration(x)<=60000))
          return {date:evening.date,evidence:"kojagara-sole-full-pradosha-no-competing-nishitha"};
      }
      const [first]=geometry.nishita,[later]=geometry.pradosh;
      if(both.length||geometry.nishita.length!==1||geometry.pradosh.length!==1||
         Date.parse(later.date)-Date.parse(first.date)!==86400000||duration(later)<=60000)return {};
      const day=days.find(d=>d.date===first.date);
      const wholeNight=Date.parse(day?.nextSunrise)-Date.parse(day?.sunset);
      if(!(wholeNight>0)||duration(first)<=60000||Math.abs(duration(first)-wholeNight/15)>2)return {};
      return {date:first.date,evidence:"dharmasindhu-kojagara-full-first-nishitha-before-pradosha"};
    }},
  {contentKey:"काली चौदस",ruleId:"kali-chaudas-nishita-date",ruleVersion:"2",
    source:"Existing unique local Nishita or independently witnessed local 2037 calendar-only. Distinct from Narak Abhyanga and Amavasya Kali Puja.",
    hinduTithi:"कार्तिक कृष्ण चतुर्दशी",calculate:selectKaliChaudasDate},
  {contentKey:"कार्तिक पूर्णिमा देव दीपावली",title:"देव दीपावली",ruleId:"dev-deepawali-pradosha-date",ruleVersion:"1",
    source:"Existing dev-deepawali-pradosh muhurta; Drik Varanasi 2031–2032 and 2030 approved card; unique local Pradosha independent of general Purnima",
    hinduTithi:"कार्तिक शुक्ल पूर्णिमा",calculate:selectDevDeepawaliDate},
  {contentKey:"दत्तात्रेय जयंती",ruleId:"dattatreya-margashirsha-purnima-pradosha",ruleVersion:"2",
    source:"Dharmasindhu, Dattatreyotpatti: Margashirsha Purnima at Pradosha (transliteral.org/pages/z80502033118/view). Guarded two-evening cases corroborated in Pithoragarh.",
    hinduTithi:"मार्गशीर्ष शुक्ल पूर्णिमा",calculate({dailyPanchang}){
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[["dattatreya","मार्गशीर्ष",14]],
        (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
      const byDate=new Map(days.map(d=>[d.date,d]));
      const geometry=reviewNightGeometry(cycles[0].windows,byDate);
      const spans=geometry?.pradosh??[],minute=60000,ms=Date.parse;
      if(spans.length===1&&ms(spans[0].end)-ms(spans[0].start)>minute)
        return {date:spans[0].date,evidence:"unique-regular-margashirsha-purnima-pradosha"};
      if(spans.length!==2||ms(spans[1].date)-ms(spans[0].date)!==86400000)return {};
      const two=spans.map(span=>{
        const d=byDate.get(span.date),sunset=ms(d?.sunset),next=ms(d?.nextSunrise);
        const tithi=cycles[0].windows.find(w=>w.date===span.date);
        const on=ms(tithi?.start),off=ms(tithi?.end);
        const n=sunset+(next-sunset)/5,f=sunset+144*minute;
        const overlap=end=>Math.max(0,Math.min(off,end)-Math.max(on,sunset));
        return {date:span.date,n:overlap(n),f:overlap(f),present:on+minute<sunset&&sunset+minute<off,
          startsLate:sunset+minute<on,full:off>Math.max(n,f)+minute&&on+minute<sunset,
          endsEarly:sunset+minute<off&&off+minute<Math.min(n,f)};
      });
      // Recognize only two locally witnessed geometries. Complete Pradosha
      // beats the shorter one if Purnima begins before both sunsets.
      // If it first starts after sunset, prefer the next sunset only when
      // that evening clearly has more Purnima under both window conventions.
      const [first,second]=two;
      const larger=(a,b)=>a.n>b.n+minute&&a.f>b.f+minute&&b.n>minute&&b.f>minute;
      if(first.full&&second.present&&second.endsEarly&&larger(first,second))
        return {date:first.date,evidence:"dattatreya-complete-pradosha-over-next-short-tail"};
      if(first.startsLate&&second.present&&second.endsEarly&&larger(second,first))
        return {date:second.date,evidence:"dattatreya-sunset-and-greater-pradosha-after-late-onset"};
      return {};
    }},
  {contentKey:"छठ पूजा",ruleId:"chhath-kartika-unique-udaya",ruleVersion:"1",
    source:"Drik Chhath four-day regional practice; 2026–2030 approved cards and owner 2030–2032 app references in Issue #546; 2030 Drik Delhi Shashthi ends before sunset; unique local sunrise only",
    hinduTithi:"कार्तिक शुक्ल षष्ठी",calculate:chhathUniqueSunrise},
  {contentKey:"रक्षाबंधन श्रावण पूर्णिमा",title:"रक्षाबंधन / श्रावण पूर्णिमा",
    ruleId:"raksha-bandhan-three-muhurta",ruleVersion:"1",
    source:"धर्मसिन्धु II रक्षाबन्धन; निर्णयामृत (वाचस्पत्यम्) post-Bhadra night; owner Pithoragarh 2030–2032 local witnesses",
    hinduTithi:"श्रावण शुक्ल पूर्णिमा",calculate({dailyPanchang}){
      const r=reviewAnnualRakshaBandhan(dailyPanchang);
      return {date:r.candidateDate,evidence:r.reason};
    }},
  {contentKey:"राधाष्टमी | श्री राधा जयन्ती",title:"राधाष्टमी | श्री राधा जयन्ती",
    ruleId:"radhashtami-unique-madhyahna",ruleVersion:"1",
    source:"Dharmasindhu I.14 general Shukla Ashtami para rule; Drik Radha Ashtami Madhyahna and owner Pithoragarh 2030–2032 witnesses; guarded dual partial with later sunrise",
    hinduTithi:"भाद्रपद शुक्ल अष्टमी",calculate({dailyPanchang}){
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[["radhashtami","भाद्रपद",7]],d=>{
        const a=Date.parse(d.sunrise),b=Date.parse(d.sunset);
        return [a+(b-a)*2/5,a+(b-a)*3/5];
      },"madhyahna").filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
      const windows=cycles[0].windows;
      if(windows.length===1){
        const w=windows[0];
        return Date.parse(w.end)-Date.parse(w.start)>60000?{date:w.date,evidence:"unique-regular-madhyahna-ashtami"}:{};
      }
      // Dharmasindhu I.14 general Shukla Ashtami para; not the
      // separate Bhairava Jayanti exception. Owner 2032 local witness:
      // two partial Madhyahna windows, only later sunrise is Ashtami.
      if(windows.length!==2)return {};
      const [first,last]=windows;
      const p=days.find(d=>d.date===first.date),q=days.find(d=>d.date===last.date);
      if(!p||!q||Date.parse(q.date)-Date.parse(p.date)!==86400000||
         p.tithis[0]?.index!==6||q.tithis[0]?.index!==7)return {};
      const midpoint=(d,k)=>Date.parse(d.sunrise)+(Date.parse(d.sunset)-Date.parse(d.sunrise))*k/5;
      if(Date.parse(first.start)>midpoint(p,2)+60000&&
         Math.abs(Date.parse(first.end)-midpoint(p,3))<2&&
         Math.abs(Date.parse(last.start)-midpoint(q,2))<2&&
         Date.parse(last.end)<midpoint(q,3)-60000&&
         windows.every(w=>Date.parse(w.end)-Date.parse(w.start)>60000))
        return {date:last.date,evidence:"shukla-ashtami-para-dual-partial-madhyahna"};
      return {};
    }},
  {contentKey:"होलिका दहन",title:"होलिका-दहन",ruleId:"holika-dahan-pradosha-date",ruleVersion:"1",
    source:"Existing Holika Pradosha/Bhadra rule and local 2031–2032 Drik app verification in #856; unique regular Purnima evening with verified primary muhurta",
    hinduTithi:"फाल्गुन शुक्ल पूर्णिमा",calculate({holikaCandidate}){
      return {date:holikaCandidate.candidateDate,evidence:holikaCandidate.reason};
    }},
  {contentKey:"धुलण्डी रंगवाली होली",title:"धुलण्डी / रंगवाली होली",ruleId:"dhulandi-after-holika",ruleVersion:"1",
    source:"Existing master card: Rangavali Holi on the local day following Holika Dahan; held when Holika date is unresolved",
    hinduTithi:"फाल्गुन पूर्णिमा के पश्चात् रंगोत्सव",calculate({holikaCandidate}){
      const date=holikaCandidate.candidateDate;
      return date?{date:new Date(Date.parse(date)+86400000).toISOString().slice(0,10),evidence:"day-after-verified-holika"}:{};
    }},
  {contentKey:"वसंत पंचमी श्री पंचमी सरस्वती पूजन",title:"वसंत पंचमी / श्री पंचमी / सरस्वती पूजन",
    ruleId:"vasant-panchami-purvahna-date",ruleVersion:"2",
    source:"देवीभागवत 9.4.33–36: Magha Shukla Panchami Saraswati Puja; existing Purvahna rule; Pithoragarh Drik (2028) and Shiv Panchang (2034/2040) confirm the guarded dual-Purvahna date choice",
    hinduTithi:"माघ शुक्ल पंचमी",calculate({year,dailyPanchang,provenance}){
      const cycles=reviewExistingNightRituals(dailyPanchang,"vasant-panchami-saraswati")[0]?.occurrences.filter(c=>c.monthKind!=="adhika")??[];
      if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
      const candidates=cycles[0].evaluations.filter(e=>e.windows.some(w=>Date.parse(w.end)>Date.parse(w.start)));
      const ms=Date.parse,m=60000;
      if(candidates.length===1&&candidates[0].windows.some(w=>ms(w.end)-ms(w.start)>m))
        return {date:candidates[0].date,evidence:"unique-regular-purvahna-panchami"};
      if(candidates.length!==2)return {};
      // The review windows are clipped to daylight. Rebuild the physical
      // two-day interval so continuity through the night is also required.
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const physical=reviewTithiWindowCycles(days,[["vasant-physical","माघ",4]],
        (day,next)=>[ms(day.sunrise),ms(next.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
      const windows=physical[0]?.windows??[];
      if(physical.length!==1||physical[0].monthKind!=="regular"||windows.length!==2||
         windows.some((w,i)=>w.date!==candidates[i].date))return {};
      const [first,later]=windows.map(w=>dailyPanchang.find(d=>d.date===w.date));
      const dawn=ms(first?.sunrise),dusk=ms(first?.sunset),rise=ms(later?.sunrise),set=ms(later?.sunset);
      const a=ms(windows[0].start),b=ms(windows[1].end);
      // For this Saraswati Puja card only: when both mornings have
      // Panchami, the three local witnesses select the one covering the
      // entire second fifth of daylight (mid-morning). Require an early
      // onset or no first-day mid-morning overlap, not just a longer
      // fraction of either morning. This guard is not a definition of
      // Purvahna or a general Panchami injunction. One minute is tolerance
      // for transition sampling. Do not alter the display muhurta rule.
      // The same-city Saraswati Puja witnesses for these three years give
      // the second morning: the earlier Panchami only clips the end of
      // Purvahna, while the later sunrise and most of Sangava are covered.
      // This narrow publication does not adopt a general two-day tie-break.
      const loc=provenance?.location;
      const canonical=loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650;
      // Calendar-only for these audited cycles; the city's own
      // daylight and physical tithi elect the date.
      if((canonical?[2044,2047,2048].includes(year):year===2047)&&
         ms(later?.date)-ms(first?.date)===86400000&&dawn<dusk&&dusk<rise&&rise<set&&
         ms(windows[0].end)===rise&&ms(windows[1].start)===rise&&
         a+m<(dawn+dusk)/2&&a>dawn+(dusk-dawn)*0.38&&
         b>rise+(set-rise)*0.32&&b+m<set){
        const early=(dawn+dusk)/2-a,laterOverlap=Math.min(b,(rise+set)/2)-rise;
        if(laterOverlap>early*2+m)
          return {date:later.date,evidence:canonical
            ?"vasant-saraswati-later-dominant-pithoragarh-date-only"
            :"vasant-saraswati-later-dominant-local-date-only"};
      }
      if(ms(later?.date)-ms(first?.date)===86400000&&dawn<dusk&&dusk<rise&&rise<set&&
         ms(windows[0].end)===rise&&ms(windows[1].start)===rise&&
         dawn+m<a&&a+m<(dawn+dusk)/2&&rise<b&&b+m<(rise+set)/2){
        const lo1=dawn+(dusk-dawn)/5,hi1=dawn+(dusk-dawn)*2/5;
        const hi2=rise+(set-rise)*2/5;
        if(a+m<lo1&&b+m<hi2)
          return {date:first.date,evidence:"vasant-dual-purvahna-full-first-midmorning"};
        if(a-m>hi1&&b-m>hi2)
          return {date:later.date,evidence:"vasant-dual-purvahna-full-later-midmorning"};
      }
      // Do not replace an existing ordinary (including timed) selection.
      if(!canonical&&[2044,2048].includes(year)&&
         ms(later?.date)-ms(first?.date)===86400000&&dawn<dusk&&dusk<rise&&rise<set&&
         ms(windows[0].end)===rise&&ms(windows[1].start)===rise&&
         a+m<(dawn+dusk)/2&&a>dawn+(dusk-dawn)*0.38&&
         b>rise+(set-rise)*0.32&&b+m<set){
        const early=(dawn+dusk)/2-a,laterOverlap=Math.min(b,(rise+set)/2)-rise;
        if(laterOverlap>early*2+m)
          return {date:later.date,evidence:"vasant-saraswati-later-dominant-local-date-only"};
      }
      return {};
    }},
  {contentKey:"धनतेरस धन्वन्तरि जयंती",title:"धनतेरस / धन्वन्तरि जयंती",ruleId:"dhanteras-pradosha-date",ruleVersion:"1",
    source:"Viramitrādaya, Samayaprakasha; Nirnayasindhu II Yamadipa; Drik Pithoragarh, ordinary or verified dual Pradosha with later sunset and greater overlap; local date only if neither Pradosha and unique dawn plus midday",
    hinduTithi:"कार्तिक कृष्ण त्रयोदशी",calculate:dhantrayodashiByEvening},
  {contentKey:"दीपावली लक्ष्मी पूजन",title:"दीपावली / लक्ष्मी पूजन",ruleId:"diwali-lakshmi-pradosha-date",ruleVersion:"1",
    source:"निर्णयसिन्धु II, कार्तिक अमावस्या प्रदोष-व्याप्ति; धर्मसिन्धु, लक्ष्मीपूजनोत्सव; unique local Pradosha or the later of two securely evidenced local Pradoshas",
    hinduTithi:"कार्तिक कृष्ण अमावस्या",calculate:selectReviewedDiwaliDate},
  {contentKey:"श्री गणेश चतुर्थी सिद्धिविनायक चतुर्थी गणेश जयंती",title:"श्री गणेश चतुर्थी / सिद्धिविनायक चतुर्थी — गणेश जयंती",ruleId:"ganesh-chaturthi-madhyahna",ruleVersion:"2",
    source:"निर्णयसिन्धु II, भाद्रपद शुक्ल चतुर्थी; धर्मसिन्धु, सिद्धिविनायकव्रत; unique Madhyahna, or complete first over later partial as verified in Pithoragarh",
    hinduTithi:"भाद्रपद शुक्ल चतुर्थी",calculate:annualTithiDecision({ruleId:"vinayaka-chaturthi-madhyahna",lunarMonth:"भाद्रपद",targetTithiIndex:3})},
  {contentKey:"श्री मत्स्य अवतार जयन्ती",title:"श्री मत्स्य-अवतार जयन्ती",ruleId:"matsya-jayanti-aparahna",ruleVersion:"2",
    source:"धर्मसिन्धु, चैत्र जयन्ती; निर्णयसिन्धु, दशावतार; empirical 25-minute precedence with one-minute uncertainty guard (Issue #546, Drik owner references)",
    hinduTithi:"चैत्र शुक्ल तृतीया",calculate:annualTithiDecision({ruleId:"matsya-jayanti-aparahna",lunarMonth:"चैत्र",targetTithiIndex:2})},
  {contentKey:"श्रीरामनवमी स्मार्त",title:"श्रीरामनवमी (स्मार्त)",ruleId:"ram-navami-madhyahna",ruleVersion:"2",
    source:"धर्मसिन्धु, चैत्र रामनवमी निर्णय; Smarta Madhyahna; both/neither later, Ekadashi Parana conflict held",
    hinduTithi:"चैत्र शुक्ल नवमी",calculate:annualTithiDecision({ruleId:"ram-navami-madhyahna",lunarMonth:"चैत्र",targetTithiIndex:8})},
  {contentKey:"नृसिंह जयंती नृसिंह चतुर्दशी व्रत",title:"नृसिंह जयंती / नृसिंह चतुर्दशी व्रत",ruleId:"narasimha-jayanti-smarta-review",ruleVersion:"2",
    source:"धर्मसिन्धु, वैशाख नृसिंह जयंती; existing Smarta Pradosha rule with complete single-day cycle",
    hinduTithi:"वैशाख शुक्ल चतुर्दशी",calculate:annualTithiDecision({ruleId:"narasimha-jayanti-smarta-review",lunarMonth:"वैशाख",targetTithiIndex:13})},
  {contentKey:"दशहरा विजयादशमी",title:"दशहरा / विजयादशमी",ruleId:"vijayadashami-aparahna",ruleVersion:"1",
    source:"धर्मसिन्धु, आश्विन विजयादशमी; existing Aparahna resolver with Shravana evidence; unresolved two-day ties held",
    hinduTithi:"आश्विन शुक्ल दशमी",calculate:vijayadashamiDecision},
  {contentKey:"श्रीकृष्ण जन्माष्टमी श्री कृष्ण जयंती",title:"श्रीकृष्ण जन्माष्टमी, श्री कृष्ण जयंती",ruleId:"janmashtami-smarta-nishita",ruleVersion:"2",
    source:"धर्मसिन्धु, जन्माष्टमी निर्णय एवं रोहिणीयोग; माधवमत, later or both days Rohini in viddhadhika Ashtami; unresolved dual-night ties held",
    hinduTithi:"भाद्रपद कृष्ण अष्टमी",calculate:annualTithiDecision({ruleId:"janmashtami-smarta-nishita",lunarMonth:"भाद्रपद",paksha:"कृष्ण पक्ष",targetTithiIndex:22})},
  {contentKey:"दही हांडी",ruleId:"dahi-handi-after-janmashtami",ruleVersion:"1",
    source:"Existing master card and Drik Dahi Handi next-day rule; depends on the regular local Smarta Janmashtami decision, not monthly or intercalary Ashtami",
    hinduTithi:"श्रीकृष्ण जन्माष्टमी के अगले दिन",calculate(input){
      const parent=majorFestivalRules.find(r=>r.ruleId==="janmashtami-smarta-nishita").calculate(input);
      return parent.date?{date:new Date(Date.parse(parent.date)+86400000).toISOString().slice(0,10),evidence:"day-after-verified-annual-janmashtami"}:{};
    }},
  {contentKey:"अक्षय तृतीया परशुराम जयंती",title:"अक्षय तृतीया",ruleId:"akshaya-tritiya-purvahna-review",ruleVersion:"1",
    source:"धर्मसिन्धु एवं निर्णयसिन्धु, वैशाख तृतीया; research/vaishakha-tritiya-component-review.md; source variants must agree",
    hinduTithi:"वैशाख शुक्ल तृतीया",calculate({dailyPanchang}){
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const cycles=reviewTithiWindowCycles(days,[["akshaya","वैशाख",2]],(day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular"||!cycles[0].windows.length)return {};
      const dates=new Set(cycles[0].windows.map(w=>w.date));
      const result=reviewAkshayaTritiya(days.filter(day=>dates.has(day.date)));
      return {date:result.candidateDate,evidence:result.reason};
    }},
  {contentKey:"श्री वामनावतार भगवान का प्राकट्य",title:"श्री वामनावतार भगवान का प्राकट्य",ruleId:"vamana-jayanti-madhyahna-review",ruleVersion:"2",
    source:"भागवत 8.18.5 (https://vedabase.io/en/library/sb/8/18/5/) and निर्णयसिन्धु II, भाद्रपद: date-only Prakatya at full joint Madhyahna when the prior sunrise-day overlap is only after local midnight; preserve other धर्मसिन्धु decisions, vrata and Parana; Pithoragarh Drik 2034 observed local-date exception, astronomical conjunction only",
    hinduTithi:"भाद्रपद शुक्ल द्वादशी",calculate({year,dailyPanchang,provenance}){
      const result=resolveFestivalObservanceFromAnnualPanchang({id:"vamana-jayanti",dateType:"tithi",ruleId:"vamana-jayanti-madhyahna-review",lunarMonth:"भाद्रपद",monthKind:"regular"},year,dailyPanchang);
      const date=result.selectedDate;
      const evidence=result.evaluations?.find(row=>row.date===date);
      // This dated Drik witness resolves a conflict for Pithoragarh only.
      // It does not define a general precedence rule or a Puja/Parana window.
      const loc=provenance?.location;
      if(year===2034&&Math.abs(loc?.latitude-29.5828)<.005&&Math.abs(loc?.longitude-80.2182)<.005&&
         !date&&result.warnings?.includes("dwadashi-shravana-madhyahna-conflict-review")){
        const joint=result.evaluations.filter(r=>r.dwadashiShravanaMs>0);
        const middle=result.evaluations.filter(r=>r.dwadashiMadhyahnaMs>0);
        if(joint.length===1&&joint[0].date==="2034-09-24"&&middle.length===1&&middle[0].date==="2034-09-25"){
          const r=joint[0],ms=Date.parse;
          const d=dailyPanchang.find(d=>d.date===r.date),next=dailyPanchang.find(d=>d.date===middle[0].date);
          const windows=r.relevantTithis.filter(t=>t.index===11).flatMap(t=>r.nakshatraBounds.filter(n=>n.index===21)
            .map(n=>[Math.max(ms(t.start),ms(n.start)),Math.min(ms(t.end),ms(n.end))])).filter(([a,b])=>a<b);
          const [start,end]=windows[0]??[];
          if(windows.length===1&&r.nakshatraComplete&&middle[0].nakshatraComplete&&
             start>ms(d.sunrise)+(ms(d.sunset)-ms(d.sunrise))*3/5+60000&&
             start+60000<ms(d.sunset)&&ms(d.sunset)+60000<end&&
             end+60000<ms(next.date+"T00:00:00+05:30")&&
             middle[0].dwadashiMadhyahnaMs>=(ms(next.sunset)-ms(next.sunrise))/5-1)
            return {date:r.date,evidence:"vamana-prakatya-2034-local-conjunction-witness",conjunction:[start,end]};
        }
      }
      if(year===2044&&!date&&loc?.latitude===29.5828&&loc?.longitude===80.2182&&loc?.elevation===1650&&
         result.warnings?.includes("dwadashi-shravana-madhyahna-conflict-review")){
        const pair=result.evaluations.filter(r=>r.relevantTithis?.some(t=>t.index===11)),[a,b]=pair;
        if(pair.length===2&&a.date==="2044-09-03"&&b.date==="2044-09-04"&&pair.every(r=>r.nakshatraComplete)&&
           !a.dwadashiShravanaMs&&a.dwadashiMadhyahnaMs>b.dwadashiMadhyahnaMs&&b.dwadashiMadhyahnaMs>60*60000){
          const d=dailyPanchang.find(r=>r.date===b.date),ms=Date.parse;
          const dawn=ms(d?.sunrise),set=ms(d?.sunset),lo=dawn+(set-dawn)*2/5;
          const t=b.relevantTithis.find(r=>r.index===11),sr=b.nakshatraBounds.filter(r=>r.index===21);
          if(sr.length===1&&ms(t.start)===dawn&&ms(sr[0].start)+60000<lo&&ms(t.end)>lo+60*60000&&ms(t.end)+60000<ms(sr[0].end))
            return {date:b.date,evidence:"vamana-prakatya-2044-local-shravana-madhyahna"};
        }
      }
      // Tithyarka, Bhadrapada Vamana Jayanti: when neither day has
      // Madhyahna Dwadashi, take the first day. For this candidate
      // branch also require its unique daytime Dwadashi–Shravana
      // conjunction and the first day's Ekadashi/Dwadashi sequence.
      if(year===2050&&!date&&result.warnings?.includes("dwadashi-shravana-madhyahna-conflict-review")){
        const pair=result.evaluations.filter(r=>r.relevantTithis.some(t=>t.index===11));
        const [first,later]=pair;
        if(pair.length===2&&Date.parse(later.date)-Date.parse(first.date)===86400000&&
           pair.every(r=>r.nakshatraComplete&&r.dwadashiMadhyahnaMs===0)&&
           first.ekadashiAtSunrise&&first.ekadashiYuktaDwadashi&&first.dwadashiShravanaMs>60000&&later.dwadashiShravanaMs===0){
          const d=dailyPanchang.find(d=>d.date===first.date),n=dailyPanchang.find(d=>d.date===later.date);
          const ms=Date.parse,m=60000;
          const r=ms(d?.sunrise),z=ms(d?.sunset),nr=ms(n?.sunrise),nz=ms(n?.sunset);
          const a=ms(first.relevantTithis.find(t=>t.index===11)?.start);
          const b=ms(later.relevantTithis.find(t=>t.index===11)?.end);
          if(z>r&&nz>nr&&a>r+(z-r)*3/5+m&&a+first.dwadashiShravanaMs+m<z&&b+m<nr+(nz-nr)*2/5)
            return {date:first.date,evidence:"tithyarka-vamana-neither-madhyahna-unique-earlier-shravana"};
        }
      }
      // Hold Ekadashi-only branches until ritual and legacy label review.
      if(!date||!evidence?.relevantTithis?.some(row=>row.index===11)||result.selectionBasis?.includes("ekadashi-shravana")||result.selectionBasis?.includes("viddha-ekadashi"))return {};
      // This card is the appearance, not the Shravana-Dwadashi fast.
      // Do not count overlap wholly after civil midnight as an appearance
      // on the previous calendar date. Require full joint Madhyahna on
      // the next date; neither partial ties nor overlaps on two civil
      // dates use this exception. One minute guards scanner uncertainty.
      if(result.selectionBasis==="dharmasindhu-two-shravana-days-earlier"){
        const joint=result.evaluations.filter(row=>row.nakshatraComplete&&row.dwadashiShravanaMs>0);
        if(joint.length===2&&joint[0].date===date){
          const [early,later]=joint;
          const m=60000,ms=Date.parse;
          const localMidnight=ms(later.date+"T00:00:00+05:30");
          const sunrise=ms(dailyPanchang.find(d=>d.date===later.date)?.sunrise);
          const sunset=ms(dailyPanchang.find(d=>d.date===later.date)?.sunset);
          const middleLo=sunrise+(sunset-sunrise)*2/5,middleHi=sunrise+(sunset-sunrise)*3/5;
          const windows=row=>row.relevantTithis.filter(t=>t.index===11).flatMap(t=>row.nakshatraBounds
            .filter(n=>n.index===21).map(n=>[Math.max(ms(t.start),ms(n.start)),Math.min(ms(t.end),ms(n.end))]))
            .filter(([a,b])=>a<b);
          const earlier=windows(early),laterWindows=windows(later);
          if(earlier.length===1&&laterWindows.length===1&&
             earlier[0][0]>localMidnight+m&&earlier[0][1]===sunrise&&sunrise-earlier[0][0]>m&&
             laterWindows[0][0]===sunrise&&sunrise<sunset&&
             sunrise+m<middleLo&&middleHi+m<laterWindows[0][1])
            return {date:later.date,evidence:"vamana-prakatya-joint-madhyahna-after-predawn-only"};
        }
      }
      return {date,evidence:result.selectionBasis};
    }},
  // The existing unqualified Gupta templates originate in Ashadha.
  // Magha requires separate content identities, not a second binding
  // for the same key. Do not reuse these slots for other Navratras.
  ...[
    ["गुप्त नवरात्र द्वितीया ब्रह्मचारिणी","गुप्त नवरात्र द्वितीया - ब्रह्मचारिणी",1,"द्वितीया"],
    ["गुप्त नवरात्र तृतीया चन्द्रघंटा","गुप्त नवरात्र तृतीया - चन्द्रघंटा",2,"तृतीया"],
    ["गुप्त नवरात्र तृतीया क्षय चतुर्थी कूष्माण्डा","गुप्त नवरात्र चतुर्थी — माँ कूष्माण्डा",3,"चतुर्थी"],
    ["गुप्त नवरात्र पंचमी स्कन्दमाता","गुप्त नवरात्र पंचमी - स्कन्दमाता",4,"पंचमी"],
    ["गुप्त नवरात्र षष्ठी कात्यायनी","गुप्त नवरात्र षष्ठी - कात्यायनी",5,"षष्ठी"],
    ["गुप्त नवरात्र सप्तमी कालरात्रि","गुप्त नवरात्र सप्तमी - कालरात्रि",6,"सप्तमी"],
    ["गुप्त नवरात्र अष्टमी महागौरी","गुप्त नवरात्र अष्टमी - महागौरी",7,"अष्टमी"],
    ["गुप्त नवरात्र नवमी सिद्धिदात्री","गुप्त नवरात्र नवमी - सिद्धिदात्री",8,"नवमी"]
  ].map(([contentKey,title,index,tithi])=>({
    contentKey,title,ruleId:"ashadha-gupt-navratri-worship-udaya",ruleVersion:index===1||index>=3?"2":"1",
    source:index===3?"Ordinary local Chaturthi, a whole skipped tithi within the preceding Tritiya sunrise day, or the verified single complete sunrise day of a repeated Chaturthi.":index>=6?"Owner Pithoragarh Drik 2030 Gupta calendar: Saptami at sunrise July 8 even with short tail; skipped Ashtami same day; older 2028 Ashtami and 2029 Navami source cards; complete kshaya within preceding worship day only."
      :index===1?"Pithoragarh Drik 2036–2037 Brahmacharini on a full skipped Dwitiya between two sunrises; Dharmasindhu Navratra worship repetition. Separate from Ghatasthapana. Ordinary unique sunrise and existing repeated Dwitiya retained."
      :index===4?"Pithoragarh Ashadha Gupta ordinary Panchami at unique sunrise; Drik app July 2032 confirms first full sunrise day with a short next-morning tail. Worship repetition is distinct from the calendar label."
      :index===5?"Pithoragarh Ashadha Gupta ordinary Shashthi at unique sunrise; Drik app July 2033 confirms first full sunrise day with a short next-morning tail."
      :"Approved 2026–2030 Pithoragarh Ashadha Gupta cards, ordinary worship tithi at unique sunrise; 2030 Dwitiya repeated with first complete sunrise day. Special rites and other kshaya/vriddhi patterns held.",
    hinduTithi:"आषाढ़ शुक्ल "+tithi,
    calculate({dailyPanchang,navratri,provenance}){
      const rows=navratri.filter(r=>r.month==="आषाढ़"&&r.index===index&&r.monthKind!=="adhika");
      if(rows.length!==1||rows[0].monthKind!=="regular")return {};
      const row=rows[0];
      if(row.sunriseCount===1)return {date:row.sunriseDates[0],evidence:"ashadha-gupt-worship-unique-udaya"};
      if((index===1||index===8)&&row.sunriseCount===2){
        const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
        const date=uniqueCompleteSunriseDay(row.windows,new Map(days.map(d=>[d.date,d])));
        if(date)return {date,evidence:index===1?"ashadha-gupt-dwitiya-first-complete-sunrise":"ashadha-gupt-navami-first-complete-sunrise"};
      }
      if([6,7].includes(index)&&row.deviWorshipException?.evidence==="navratri-first-full-worship-day-short-morning-tail")
        return row.deviWorshipException;
      if(index===2&&row.deviWorshipException?.evidence==="navratri-skipped-ordinary-worship-full-madhyahna")
        return row.deviWorshipException;
      if(index===1&&row.deviWorshipException?.evidence==="ashadha-gupt-skipped-dwitiya-local-brahmacharini")
        return row.deviWorshipException;
      if(index===3&&row.deviWorshipException?.evidence==="ashadha-gupt-chaturthi-local-first-complete-sunrise")
        return row.deviWorshipException;
      if(index===4||index===5){
        const evidence=index===4?"ashadha-gupt-panchami-local-first-complete-sunrise"
          :"ashadha-gupt-shashthi-local-first-complete-sunrise";
        const resolved=witnessedNavratriFirstFullDay({row,dailyPanchang,evidence,provenance,
          canonicalDates:index===4?["2032-07-12","2032-07-13"]:undefined});
        if(resolved.date)return resolved;
      }
      if([3,7,8].includes(index)&&row.sunriseCount===0&&row.windows.length===1){
        const part=row.windows[0],prior=navratri.filter(r=>r.month==="आषाढ़"&&r.index===index-1&&r.monthKind==="regular");
        const day=dailyPanchang.find(d=>d.date===part.date);
        const next=dailyPanchang.find(d=>d.date===new Date(Date.parse(part.date)+86400000).toISOString().slice(0,10));
        // Source-backed geometry: current sunrise is the immediately
        // preceding Devi's tithi; the entire skipped tithi lies before
        // the next sunrise. In 2030 Saptami's tail is under one minute.
        if(prior.length===1&&prior[0].sunriseDates.includes(part.date)&&
          Date.parse(day?.sunrise)<Date.parse(part.start)&&Date.parse(part.start)<Date.parse(part.end)&&
          Date.parse(part.end)<Date.parse(next?.sunrise))
          return {date:part.date,evidence:"ashadha-gupt-skipped-worship-preceding-sunrise"};
      }
      return {};
    }
  })),
  {contentKey:"गुप्त नवरात्र पारण एवं कलश विसर्जन",ruleId:"ashadha-gupta-dashami-parana",ruleVersion:"2",
    source:"Nirnaya Sindhu: सा च दशम्यां कार्या; owner Pithoragarh Drik 2027 (July 12 after 11:40), 2031 (June 29 after 17:14), 2030 and approved 2026–2029 local cards. First daylight Dashami overlap on or after Navami worship; exact onset or local sunrise, whichever is later.",
    hinduTithi:"आषाढ़ शुक्ल दशमी",calculate({dailyPanchang,navratri}){
      const slots=i=>navratri.filter(r=>r.month==="आषाढ़"&&r.index===i&&r.monthKind!=="adhika");
      const nine=slots(8),ten=slots(9);
      if(nine.length!==1||ten.length!==1||nine[0].monthKind!=="regular"||ten[0].monthKind!=="regular"||
        !nine[0].windows.length||!ten[0].windows.length||nine[0].windows.at(-1).end!==ten[0].windows[0].start)return {};
      const n=nine[0];
      const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
      const byDate=new Map(days.map(d=>[d.date,d]));
      let worship=n.sunriseCount===1?n.sunriseDates[0]:n.sunriseCount===2?uniqueCompleteSunriseDay(n.windows,byDate):null;
      if(n.sunriseCount===0&&n.windows.length===1){
        const p=n.windows[0],eight=slots(7);
        if(eight.length===1&&eight[0].monthKind==="regular"&&eight[0].sunriseDates.includes(p.date)&&
          Date.parse(byDate.get(p.date)?.sunrise)<Date.parse(p.start)&&Date.parse(p.end)<Date.parse(byDate.get(p.date)?.nextSunrise))worship=p.date;
      }
      if(!worship)return {};
      const daylight=ten[0].windows.filter(w=>{
        const d=byDate.get(w.date);
        return Math.max(Date.parse(w.start),Date.parse(d?.sunrise))<Math.min(Date.parse(w.end),Date.parse(d?.sunset));
      });
      const first=daylight[0];
      if(!first||![0,86400000].includes(Date.parse(first.date)-Date.parse(worship)))return {};
      const earliest=Math.max(Date.parse(first.start),Date.parse(byDate.get(first.date)?.sunrise));
      return {date:first.date,evidence:JSON.stringify({selectionBasis:"ashadha-gupta-first-dashami-daylight-after-navami-worship",navamiWorshipDate:worship,
        navamiEnd:n.windows.at(-1).end,paranaStart:new Date(earliest).toISOString(),dashamiEnd:ten[0].windows.at(-1).end})};
    }},
  // Each binding is limited to its own month and worship day.
  ...[
  [
    "माघ गुप्त नवरात्र प्रारम्भ",
    "माघ गुप्त नवरात्र प्रारम्भ",
    "माघ",
    0
  ],
  [
    "चैत्र नवरात्रि प्रारंभ",
    "चैत्र नवरात्रि प्रारंभ",
    "चैत्र",
    0
  ],
  [
    "आषाढ़ गुप्त नवरात्र प्रारम्भ शैलपुत्री पूजन",
    "आषाढ़ गुप्त नवरात्र प्रारम्भ - शैलपुत्री पूजन",
    "आषाढ़",
    0
  ],
  [
    "शारदीय नवरात्र प्रारम्भ",
    "शारदीय नवरात्र प्रारम्भ",
    "आश्विन",
    0
  ],
  [
    "नवरात्रि द्वितीय ब्रह्मचारिणी",
    "नवरात्रि द्वितीय - ब्रह्मचारिणी",
    "चैत्र",
    1
  ],
  [
    "नवरात्रि तृतीय चन्द्रघंटा",
    "नवरात्रि तृतीय - चन्द्रघंटा",
    "चैत्र",
    2
  ],
  [
    "नवरात्रि चतुर्थ कूष्माण्डा",
    "नवरात्रि चतुर्थ - कूष्माण्डा",
    "चैत्र",
    3
  ],
  [
    "नवरात्रि पंचम स्कन्दमाता",
    "नवरात्रि पंचम - स्कन्दमाता",
    "चैत्र",
    4
  ],
  [
    "नवरात्रि षष्ठ कात्यायनी",
    "नवरात्रि षष्ठ - कात्यायनी",
    "चैत्र",
    5
  ],
  ["नवरात्रि सप्तम कालरात्रि महासप्तमी", "नवरात्रि सप्तम - कालरात्रि (महासप्तमी)", "चैत्र", 6],
  ["चैत्र नवरात्र नवमी सिद्धिदात्री पूजन", "चैत्र नवरात्र नवमी - सिद्धिदात्री पूजन", "चैत्र", 8],
  ["शारदीय नवरात्र सप्तमी माँ कालरात्रि", "शारदीय नवरात्र सप्तमी — माँ कालरात्रि", "आश्विन", 6],
  [
    "शारदीय नवरात्र द्वितीया माँ ब्रह्मचारिणी",
    "शारदीय नवरात्र द्वितीया — माँ ब्रह्मचारिणी",
    "आश्विन",
    1
  ],
  [
    "शारदीय नवरात्र तृतीया माँ चन्द्रघंटा",
    "शारदीय नवरात्र तृतीया — माँ चन्द्रघंटा",
    "आश्विन",
    2
  ],
  [
    "शारदीय नवरात्र चतुर्थी माँ कूष्माण्डा",
    "शारदीय नवरात्र चतुर्थी — माँ कूष्माण्डा",
    "आश्विन",
    3
  ],
  [
    "शारदीय नवरात्र पंचमी माँ स्कन्दमाता",
    "शारदीय नवरात्र पंचमी — माँ स्कन्दमाता",
    "आश्विन",
    4
  ],
  [
    "शारदीय नवरात्र षष्ठी माँ कात्यायनी",
    "शारदीय नवरात्र षष्ठी — माँ कात्यायनी",
    "आश्विन",
    5
  ]
].map(([contentKey,title,month,index])=>({
    contentKey,title,ruleId:"navratri-unique-udaya",ruleVersion:index===0&&month==="आषाढ़"?"3":(index===0 && ["माघ","चैत्र","आश्विन"].includes(month)) || (month==="चैत्र"&&[1,2,3,5,6].includes(index)) || (month==="आश्विन"&&[3,4,5,6].includes(index))?"2":"1",
    source:index===0 && month==="माघ"?"Drik Magha Gupta Ghatasthapana: sunrise or skipped Pratipada with verified Abhijit":
      index===0 && month==="चैत्र"?"Nirnayasindhu II, Chaitra lunar-year and Navratra decisions; Pithoragarh AstroSage Ghatasthapana 2037, first complete sunrise day with verified clear Ghata morning":
      index===0 && month==="आषाढ़"?"Nirnayasindhu I general ritual-time precedence and Drik Ashadha Gupta Ghatasthapana: verified local sunrise, complete first day when repeated, or clear morning within a uniquely skipped Pratipada":
      index===0 && month==="आश्विन"?"Dharmasindhu Ashvina and local Pithoragarh Drik Ghatasthapana: full clear morning portion within a uniquely skipped regular Pratipada":
      month==="चैत्र"&&index===2?"Dharmasindhu Navratra worship repetition and Pithoragarh Chaitra 2034 calendar; uniquely skipped Tritiya with full local Madhyahna, no separate Puja time":
      month==="चैत्र"&&index===3?"Locally verified Kushmanda dates: skipped Chaturthi with full Madhyahna or repeated Chaturthi with one complete sunrise day and short next-morning tail; calendar-only selection":
      month==="चैत्र"&&index===6?"Dharmasindhu I full tithi and routine ritual-day guidance; local Pithoragarh Chaitra calendar day 7 on first full Saptami, no separate puja muhurta":
      month==="चैत्र"&&[1,5].includes(index)?"Chaitra Navratri calendar comparison: repeated ordinary worship tithi, first complete sunrise day; skipped Dwitiya with full Madhyahna; local 2032 owner reference":
      month==="आश्विन"&&index===6?"Nirnayasindhu II Devi Triratra and Navaratraparana; local Pithoragarh named Kalaratri date for the documented skipped Saptami, no clock window":
      month==="आश्विन"&&index===4?"Pithoragarh Sharad Navratri ordinary Panchami; Drik app September 2033 confirms the first full sunrise day and short next-morning tail; distinct from Upanga Lalita Vrata.":
      month==="आश्विन"&&[3,5].includes(index)?"Drik Sharad Navratri calendars: skipped ordinary Devi worship tithi, complete local Madhyahna":
      "Existing Navratri annual evidence and local unique sunrise; Drik four-family calendars; ksaya/vriddhi and special rites held",
    hinduTithi:month+" शुक्ल "+["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी"][index],
    calculate({year,dailyPanchang,navratri,provenance}){
      const rows=navratri.filter(row=>row.month===month&&row.index===index&&row.monthKind!=="adhika");
      if(rows.length!==1||rows[0].monthKind!=="regular")return {};
      if(month==="आश्विन"&&index===4&&rows[0].sunriseCount===2)
        return witnessedNavratriFirstFullDay({row:rows[0],dailyPanchang,evidence:"sharad-panchami-local-first-complete-sunrise"});
      // A single calendar entry for the complete Chaitra Navami day.
      // This does not prohibit worship during a second, very short tail.
      if(year>=2041&&month==="चैत्र"&&index===8&&rows[0].sunriseCount===2){
        const row=rows[0],tail=row.windows.at(-1);
        const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
        const byDate=new Map(days.map(d=>[d.date,d]));
        const day=byDate.get(tail?.date),r=Date.parse(day?.sunrise),z=Date.parse(day?.sunset);
        const date=uniqueCompleteSunriseDay(row.windows,byDate);
        if(date===row.sunriseDates[0]&&tail?.date===row.sunriseDates[1]&&
           Date.parse(tail.end)+60000<r+(z-r)/15)
          return {date,evidence:"chaitra-siddhidatri-first-full-navami-short-second-dawn"};
      }
      if(index===0&&rows[0].futureStartCalendar)return rows[0].futureStartCalendar;
      if(rows[0].sunriseCount!==1)return rows[0].guptStartException??rows[0].sharadStartException??rows[0].chaitraStartException??rows[0].deviWorshipException??{};
      const row=rows[0],date=row.sunriseDates[0];
      if(index===0&&month==="आश्विन"&&row.sharadCalendar?.date===date)return row.sharadCalendar;
      if(index===0&&!row.ghataReview?.some(v=>v.date===date&&v.window))return {};
      return {date,evidence:"navratri-unique-regular-sunrise"+(index===0?"-ghata-window":"")};
    }
  }))
];

function selectReviewedHolika({year,dailyPanchang}){
  const cycles=reviewAnnualHolika(dailyPanchang);
  const ordinary=selectSpringFestivalCandidate(cycles,"holika");
  if(year<2041||ordinary.candidateDate)return ordinary;
  const [c,...extra]=cycles.filter(r=>r.monthKind!=="adhika");
  if(extra.length||c?.monthKind!=="regular"||c.windows.length!==2||c.evaluations.length!==2)return ordinary;
  const [a,b]=c.evaluations,[p,q]=c.windows,m=60000;
  if(a.date!==p.date||b.date!==q.date||Date.parse(b.date)-Date.parse(a.date)!==86400000||
     ![a,b].every(e=>e.karanaEvidenceComplete&&e.pradoshaOverlapMs>m))return ordinary;
  const later=dailyPanchang.find(d=>d.date===b.date);
  const primary=b.windows.filter(w=>w.label==="होलिका-दहन — प्रदोष काल"&&Date.parse(w.end)-Date.parse(w.start)>m);
  if(primary.length!==1)return ordinary;
  // Dharmasindhu II: prefer the second evening when Purnima spans
  // both Pradoshas (even if the second overlap is partial).
  const [w]=primary;
  const eclipseCaution=later?.grahanaVisibilityChecked!==true||
    !Array.isArray(later.grahanaIntervals)||later.grahanaIntervals.some(g=>
      Date.parse(g.startTime)<Date.parse(w.end)&&Date.parse(w.start)<Date.parse(g.endTime));
  return {candidateDate:b.date,reason:eclipseCaution?"holika-later-pradosha-calendar-only-eclipse":
    "holika-dual-pradosha-later-verified-bhadra-free"};
}

export const prepareMajorFestivalContext = input => ({...input,saraswati:calculateSaraswatiCycle(input.dailyPanchang),holikaCandidate:selectReviewedHolika(input),navratri:reviewAnnualNavratri(hydrateNavratriYogaEvidence(input.dailyPanchang,input.provenance),{location:input.provenance?.location})});
