// Offline source-card bindings. A measured lunar slot is evidence for a
// component; in particular it does not prescribe a fast, bath or parana day.
import {buildFestivalRuleContexts, reviewAnnualNarasimhaDwadashi, reviewAnnualNirajana} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {completeDay,nextIndex,reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
import {reviewVinayakaCycle} from "../vinayaka-madhyahna-review.mjs";
import {lunarSlots,sourceConfirmedLunarSlots} from "./annual-lunar-slots.mjs";
import {reviewManikarnikaAnnualCycle} from "./manikarnika-arunodaya-review.mjs";

const rulesUrl=new URL("../data/dwadashi-vrata-rules.json",import.meta.url);
const rules=typeof process!=="undefined"&&process.versions?.node
  ? JSON.parse(await (await import("node:fs/promises")).readFile(rulesUrl,"utf8"))
  : await (async()=>{const response=await fetch(rulesUrl);if(!response.ok)throw new Error("Shared festival rules unavailable");return response.json();})();
export {rules as annualDwadashiRules};
const months = "चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" ");
const names = "प्रतिपदा द्वितीया तृतीया चतुर्थी पंचमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी चतुर्दशी पूर्णिमा".split(" ");
const normalize = name => name.replaceAll("-", " ");
const aliases = new Map([
  ["रूप-व्रत — द्वादशी प्रातः पूजन","रूप-व्रत"],
  ["वराह-द्वादशी व्रत","वराह-द्वादशी"]
]);
const ordinals = ["प्रथम","द्वितीय","तृतीय","चतुर्थ","पंचम"];

function crossesFortnight(day, next, closing) {
  if (!day || !next || !completeDay(day, next)) return false;
  const before = day.tithis.at(-1)?.index;
  const after = next.tithis[0];
  // A kshaya Pratipada can put Krishna Dvitiya at the next sunrise.
  return day.tithis.some(tithi => tithi.index === closing) &&
    [nextIndex(closing), nextIndex(nextIndex(closing))].includes(after?.index) &&
    Date.parse(after.startTime) === Date.parse(next.sunrise) &&
    (before === after.index || nextIndex(before) === after.index);
}

export function regularShravanaDays(dailyPanchang) {
  const monthDays = dailyPanchang.filter(day => day.sunriseTithi?.masa === "श्रावण");
  if (monthDays.length < 28 || monthDays.length > 31) return null;

  const first = dailyPanchang.indexOf(monthDays[0]);
  const last = dailyPanchang.indexOf(monthDays.at(-1));
  const boundaries = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang.slice(Math.max(0, first - 1), last + 2)));
  if (first < 1 || last + 1 >= dailyPanchang.length || !crossesFortnight(boundaries[0], boundaries[1], 14) ||
      !crossesFortnight(boundaries.at(-2), boundaries.at(-1), 14)) return null;
  if (last-first+1===monthDays.length) return monthDays.every((d,i)=>!i||
    Date.parse(d.date)-Date.parse(monthDays[i-1].date)===86400000)?monthDays:null;

  // A Purnimanta regular month can have its two fortnights separated
  // by a whole Adhika lunation. Exclude that intervening lunation, not
  // the surrounding regular weekdays. No fixed month or festival dates.
  const body=boundaries.slice(1,-1);
  const adhika=body.filter(d=>d.sunriseMasa==="अधिक श्रावण");
  const a=body.indexOf(adhika[0]), b=body.indexOf(adhika.at(-1));
  if(a<=0||b>=body.length-1||adhika.length<28||adhika.length>31||b-a+1!==adhika.length||
     body.length!==monthDays.length+adhika.length||
     !boundaries.slice(0,-1).every((d,i)=>completeDay(d,boundaries[i+1]))||
     !crossesFortnight(body[a-1],body[a],29)||!crossesFortnight(body[b],body[b+1],29)||
     !body.slice(0,a).every(d=>d.sunriseMasa==="श्रावण"&&d.tithis[0]?.index>=15)||
     !body.slice(b+1).every(d=>d.sunriseMasa==="श्रावण"&&d.tithis[0]?.index<=14)) return null;
  return monthDays;
}

export function selectShravanaWeekday(dailyPanchang, weekday, ordinal) {
  const monthDays = regularShravanaDays(dailyPanchang);
  const weekdays = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
  return monthDays?.filter(day => weekdays[new Date(day.date + "T12:00:00Z").getUTCDay()] === weekday)[ordinal - 1] ?? null;
}

export function sharedSlotEvidence(annual,astronomy=null) {
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
  const raw = new Map(annual.dailyPanchang.map(day => [day.date,day]));
  const slots = new Map(lunarSlots.map(([title,month,index,reference]) => [title,{month,index,reference}]));
  const sourceSlots = new Map(sourceConfirmedLunarSlots.map(([title,month,index,source]) => [title,{month,index,source}]));
  const cache = new Map();
  function cycles(month,index) {
    const key = month+"-"+index;
    if (!cache.has(key)) {
      const overlaps = reviewTithiWindowCycles(days,[[key,month,index]],
        (day,next) => [Date.parse(day.sunrise),Date.parse(next.sunrise)],"local-day");
      cache.set(key,overlaps.map(row => {
        const sunriseDates = row.windows.filter(w => Date.parse(w.start)===Date.parse(raw.get(w.date).sunrise)).map(w=>w.date);
        return {...row,sunriseDates,selectedDate:null,status:"manual-review"};
      }));
    }
    return cache.get(key);
  }
  return function component(event,title) {
    const label = event.hinduTithi ?? "";
    const evidence = (ruleId,occurrences,extra={}) => ({title,ruleId,occurrences,selectedDate:null,publishable:false,...extra});
    // The Peeth's history dates the original event. The local observance
    // report identifies the lunar slot; neither source sets a sunrise tie rule.
    if (title==="पूज्यपाद श्री स्वामी जी महाराज महानिर्वाण दिवस" && event.title===title &&
        event.sourceUrl==="https://pitambarapeethdatia.in/आगामी-कार्यक्रम-एवम-पर्व/" &&
        (!label || label==="ज्येष्ठ शुक्ल अष्टमी")) {
      return evidence("datia-swami-jyeshtha-ashtami-review",cycles("ज्येष्ठ",7),{
        historicalSource:event.sourceUrl,
        observanceSource:"https://www.naidunia.com/madhya-pradesh/datia-datia-pitambra-news-6905326",
        calculationLocation:annual.location??null,observanceVenue:"श्री पीताम्बरा पीठ, दतिया"
      });
    }
    // The 2024 Gita Vatika observance is explicitly reported on Dwadashi.
    // The biography's birth reference to pradosha does not set a festival cutoff.
    if (title==="हनुमान प्रसाद पोद्दार जयंती" && event.title===title &&
        event.category==="संत-महापुरुष स्मृति" && (!label || label==="आश्विन कृष्ण द्वादशी")) {
      return evidence("poddar-jayanti-ashwina-krishna-dwadashi-review",cycles("आश्विन",26),{
        observanceSource:"https://hindbhaskar.in/Shri-Hanuman-Prasad-Poddar-jayanti",
        organiserWitness:"https://www.youtube.com/watch?v=IaFVObNU2V4",
        observanceVenue:"गीता वाटिका, गोरखपुर",
        calculationLocation:annual.location??null
      });
    }
    // Nati Imli, Kashi: the organisers traditionally stage the meeting on
    // Papankusha Ekadashi, but the public programme can be changed.
    if(title==="काशी भरत मिलाप"&&event.title===title&&!label){
      const rows=cycles("आश्विन",10).map(row=>{
        const parts=row.windows??[], loc={name:"काशी, वाराणसी",lat:25.3176,lon:82.9739,elevation:0,elevationMethod:"standard-horizon-review"};
        let dates=[],reason="complete-venue-ephemeris-required";
        if(astronomy&&row.monthKind==="regular"&&parts.length&&parts.every((p,i)=>Date.parse(p.start)<Date.parse(p.end)&&(!i||Date.parse(parts[i-1].end)===Date.parse(p.start)))){
          try {
            const a=Date.parse(parts[0].start),b=Date.parse(parts.at(-1).end),observer=new astronomy.Observer(loc.lat,loc.lon,loc.elevation);
            for(let d=new Date(a+330*60000).toISOString().slice(0,10),last=new Date(b+330*60000).toISOString().slice(0,10);d<=last;d=new Date(Date.parse(d)+86400000).toISOString().slice(0,10)){
              const rise=astronomy.SearchRiseSet("Sun",observer,1,new Date(d+"T00:00:00+05:30"),1,0)?.date;
              if(!rise||new Date(rise.getTime()+330*60000).toISOString().slice(0,10)!==d)throw new Error("invalid venue sunrise");
              if(a<=rise.getTime()&&rise.getTime()<b)dates.push(d);
            }
            reason=dates.length===1?"unique-kashi-ekadashi-sunrise-organiser-review": "ambiguous-or-absent-sunrise";
          } catch {dates=[];reason="venue-ephemeris-unavailable";}
        }
        return {...row,location:loc,kashiSunriseDates:dates,traditionalCandidateDate:dates.length===1?dates[0]:null,reason,selectedDate:null,publishable:false};
      });
      return evidence("kashi-bharat-milap-ekadashi-review",rows,{sourceWitness:"https://ignca.gov.in/coilnet/kv_0016.htm",
        organiserExceptionWitness:"https://www.amarujala.com/amp/uttar-pradesh/jaunpur/first-time-date-bharat-milap-enactment-changed-staged-two-days-after-vijayadashami-ashtami-and-navami-2026-10-17?src=ampnext"});
    }
    const ordinal = ordinals.indexOf(title.split(" ")[0]);
    const monday = title===ordinals[ordinal]+" श्रावण सोमवार";
    if (ordinal>=0 && (monday || title===ordinals[ordinal]+" मंगला गौरी व्रत") &&
        (label.startsWith("श्रावण ") || event.title.includes("श्रावण मासारम्भ (पूर्णिमान्त)"))) {
      const weekday = monday ? "सोमवार" : "मंगलवार";
      const occurrence = selectShravanaWeekday(annual.dailyPanchang, weekday, ordinal + 1);
      return evidence("shravana-month-weekday",occurrence?[{date:occurrence.date,weekday,ordinal:ordinal+1}]:[],
        {selectedDate:occurrence?.date??null});
    }
    if (title==="ओणम" && label==="श्रवण नक्षत्र एवं सिंह राशि का सूर्य") {
      const occurrences=annual.dailyPanchang.filter(d=>d.sunRashiIndex===4).flatMap(d=>
        (d.nakshatraIntervals??[]).filter(n=>n.index===21 && Date.parse(n.startTime)<=Date.parse(d.sunrise) &&
          Date.parse(d.sunrise)<Date.parse(n.endTime)).map(n=>({date:d.date,sunrise:d.sunrise,nakshatra:n})));
      return evidence("simha-shravana-sunrise-observation",occurrences);
    }
    const [month,paksha] = label.split(" ");
    if (!months.includes(month) || !["शुक्ल","कृष्ण"].includes(paksha)) return null;
    const matches = index => paksha===(index>=15?"कृष्ण":"शुक्ल") && label.includes(index===29?"अमावस्या":names[index%15]);
    if (matches(paksha==="कृष्ण"?26:11)) {
      const entry=rules.unifiedTithiIndex.tithis.find(r=>r.month===month && r.paksha===paksha);
      const known=[...(entry?.displayNames??[]),...(entry?.crossReferences??[]).map(r=>r.name)];
      if (known.some(name=>normalize(name)===normalize(aliases.get(title)??title))) {
        if(title==="नीराजन-व्रत") return evidence("nirajana-source-month-review",reviewAnnualNirajana(annual.dailyPanchang));
        if(["नृसिंह द्वादशी","कृष्ण नृसिंह द्वादशी"].includes(title))
          return evidence("narasimha-dwadashi-source-readings",reviewAnnualNarasimhaDwadashi(annual.dailyPanchang));
        return evidence("named-dwadashi-slot",cycles(month,paksha==="कृष्ण"?26:11),{sourceSlot:entry.id});
      }
    }
    const vinayakaNames=["गौरी गणेश चतुर्थी","ढुण्ढिराज चतुर्थी","वासुदेव चतुर्थी","दूर्वा गणपति चतुर्थी","लाभ चतुर्थी"];
    if (vinayakaNames.includes(title) && event.muhurtaRule==="vinayaka-chaturthi-madhyahna" && matches(3)) {
      const rows=cycles(month,3).map(row=>{
        const dates=new Set(row.windows.map(w=>w.date));
        return {...row,sourceReview:dates.size ? reviewVinayakaCycle(days.filter(d=>dates.has(d.date))) : null};
      });
      return evidence(event.muhurtaRule,rows);
    }
    const fixed=slots.get(title);
    if (fixed?.month===month && matches(fixed.index))
      return evidence("catalogue-lunar-slot",cycles(month,fixed.index),{catalogueWitness:fixed.reference});
    const sourced=sourceSlots.get(title);
    if (sourced?.month===month && matches(sourced.index)) {
      let rows=cycles(month,sourced.index);
      if(title==="श्री गुरु गोबिंद सिंह जयंती") {
        // Vikram lunar tradition only. Unique sunrise takes precedence;
        // a kshaya Saptami wholly between consecutive sunrises has one
        // civil-day candidate. Ambiguity and incomplete cycles stay unresolved.
        rows=rows.map(row=>{
          const dates=[...new Set(row.windows.map(w=>w.date))];
          const complete=row.monthKind==="regular" && dates.length>0;
          const sunrise=row.sunriseDates;
          const candidate=complete && sunrise.length===1 ? sunrise[0] :
            complete && sunrise.length===0 && dates.length===1 ? dates[0] : null;
          return {...row,vikramCandidateDate:candidate,
            vikramCandidateBasis:!candidate ? "manual-review" :
              sunrise.length===1 ? "unique-sunrise" : "kshaya-single-local-day",
            selectedDate:null,publishable:false};
        });
      }
      if(title==="मणिकर्णिका स्नान") rows=rows.map(row=>({...row,kashiArunodaya:reviewManikarnikaAnnualCycle(row,astronomy)}));
      return evidence("source-confirmed-lunar-slot",rows,{sourceWitness:sourced.source});
    }
    const monthly=new Map([[month+" पूर्णिमा",14],[month+" अमावस्या",29],["दर्श अमावस्या",29],
      ["मासिक स्कन्द षष्ठी",5],["मासिक दुर्गाष्टमी",7],["सोमवती अमावस्या",29],
      ["भानु सप्तमी",paksha==="कृष्ण"?21:6]]);
    const index=monthly.get(title);
    if(index===undefined || !matches(index)) return null;
    const rows=cycles(month,index);
    const weekday=title==="भानु सप्तमी"?"रविवार":title==="सोमवती अमावस्या"?"सोमवार":null;
    if(!weekday) return evidence("monthly-tithi-slot",rows);
    return evidence("weekday-tithi-overlap",rows.map(r=>({...r,weekday,
      weekdayWindows:r.windows.filter(w=>raw.get(w.date).weekday===weekday)})));
  };
}
