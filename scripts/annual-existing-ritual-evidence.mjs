// Offline review adapter: reuse the current muhurta rules, never auto-approve.
import {getFestivalMuhurta} from "../festival-muhurta.js";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
const MONTHS=["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"];
const PROFILES=[
 {title:"मासिक कालाष्टमी",ruleId:"kalashtami-pradosh",index:22,months:MONTHS,excludeRegular:"मार्गशीर्ष"},
 {title:"कालभैरव जयंती",ruleId:"kalashtami-pradosh",index:22,months:["मार्गशीर्ष"],annualBhairava:true},
 {title:"मासिक कृष्ण जन्माष्टमी",ruleId:"janmashtami-nishita",index:22,months:MONTHS,excludeRegular:"भाद्रपद"},
 {title:"गोवत्स द्वादशी",ruleId:"govatsa-dwadashi-pradosh-kala",index:26,months:["कार्तिक"]},
 {title:"देव दीपावली",ruleId:"dev-deepawali-pradosh",index:14,months:["कार्तिक"]},
 {title:"धनतेरस",ruleId:"dhanteras-muhurta",index:27,months:["कार्तिक"],requireCatalogueRule:true,
  pujaLabels:["मुख्य धनतेरस पूजन — प्रदोष काल","मुख्य धनतेरस पूजन — वृषभ स्थिर लग्न"]},
 {title:"काली चौदस",ruleId:"kali-chaudas-nishita",index:28,months:["कार्तिक"]},
 {title:"करवा चौथ",ruleId:"karwa-chauth-puja",index:18,months:["कार्तिक"]},
 {title:"लक्ष्मी-गणेश पूजन",ruleId:"diwali-lakshmi-puja",index:29,months:["कार्तिक"],primaryPradoshOnly:true},
 {title:"वसंत पंचमी",ruleId:"vasant-panchami-saraswati",index:4,months:["माघ"],daylight:true}
];
// Vrataraja, Kalabhairavashtami: the annual rite takes a night bearing
// Ashtami. A later-day view is reported when both nights are partly covered.
function reviewBhairavaNight(row, byDate) {
  const nights = row.windows;
  const regular = row.monthKind === "regular";
  const twoPartial = nights.length === 2 &&
    Date.parse(nights[1].date) - Date.parse(nights[0].date) === 86400000 &&
    nights.every(w => {
      const day = byDate.get(w.date);
      return Date.parse(w.start) > Date.parse(day.sunset) ||
        Date.parse(w.end) < Date.parse(day.nextSunrise);
    });
  return {
    candidateDate:regular && nights.length === 1 ? nights[0].date : null,
    laterNightVariantDate:regular && twoPartial ? nights[1].date : null,
    geometryReason:row.reason,
    publishable:false
  };
}
export function reviewExistingNightRituals(dailyPanchang){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const night=(day,next)=>[Date.parse(day.sunset),Date.parse(next.sunrise)];
 const daylight=(day)=>[Date.parse(day.sunrise),Date.parse(day.sunset)];
 const cache=new Map();
 return PROFILES.map(profile=>{
  const occurrences=profile.months.flatMap(month=>{
   const key=month+":"+profile.index+":"+(profile.daylight?"day":"night");
   if(!cache.has(key))cache.set(key,reviewTithiWindowCycles(days,[[month,month,profile.index]],profile.daylight?daylight:night,profile.daylight?"daylight":"night"));
   return cache.get(key).map(row=>{
    const suppressed=profile.excludeRegular===month&&row.monthKind==="regular";
    const evaluations=row.windows.map(w=>{
     const d=byDate.get(w.date);
     const result=getFestivalMuhurta({title:profile.title,muhurtaRule:profile.ruleId},
       {date:d.date+"T06:30:00Z",sunrise:d.sunrise,sunset:d.sunset,nextSunrise:d.nextSunrise,moonrise:d.moonrise,tithis:d.tithis.filter(t=>t.index===profile.index),timeZone:"Asia/Kolkata"});
     const calculatedWindows=result?.status==="calculated"?result.windows.map(v=>({label:v.label,start:v.start.toISOString(),end:v.end.toISOString()})):[];
     // This profile reviews evening worship; shopping windows do not select a puja day.
     const windows=profile.pujaLabels ? calculatedWindows.filter(w=>profile.pujaLabels.includes(w.label)) : calculatedWindows;
     const nightMs=Date.parse(w.end)-Date.parse(w.start);
     const pradoshEnd=Date.parse(d.sunset)+(Date.parse(d.nextSunrise)-Date.parse(d.sunset))/5;
     const pradoshOverlapMs=Math.max(0,Math.min(pradoshEnd,Date.parse(w.end))-Math.max(Date.parse(d.sunset),Date.parse(w.start)));
     return {date:w.date,...(profile.daylight?{daylightOverlapMs:nightMs}:{nightMs,pradoshOverlapMs}),windows,
       ...(profile.ruleId==="kalashtami-pradosh"?{legacyOneGhatiWithinPradosh:pradoshOverlapMs>=1440000,publicMuhurtaQualified:windows.length>0}:{})};
    });
    const qualified=evaluations.filter(e=>profile.primaryPradoshOnly?e.windows.some(w=>w.label==="लक्ष्मी-गणेश पूजन — प्रदोष काल"||w.label==="प्रदोष काल — अमावस्या-व्याप्ति"):e.windows.length);
    // Old Kalashtami audit and public muhurta qualification differ; preserve both.
    // A unique ritual window is only a diagnostic, not a festival-day decision.
    return {...row,selectedDate:null,status:"manual-review",publishable:false,
      suppressedByAnnualObservance:suppressed,evaluations,
      ...(profile.annualBhairava ? {vratarajaNightReview:reviewBhairavaNight(row,byDate)} : {}),
      ritualWindowCandidateDate:!suppressed&&row.monthKind==="regular"&&qualified.length===1?qualified[0].date:null,
      reason:suppressed?"regular-cycle-represented-by-annual-observance":profile.ruleId==="kalashtami-pradosh"?"separate-legacy-and-public-qualification-review":row.reason};
   });
  });
  return {...profile,occurrences,publishable:false};
 });
}
export function reviewAnnualBala(dailyPanchang){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const wholeDay=(day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)];
 return reviewTithiWindowCycles(days,[["श्री बाला सिद्धविद्या जयंती","मार्गशीर्ष",28]],wholeDay,"local-day").map(row=>{
  const sunriseDates=row.windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise)).map(w=>w.date);
  return {...row,sunriseDates,udayaCandidateDate:row.monthKind==="regular"&&sunriseDates.length===1?sunriseDates[0]:null,
   selectedDate:null,status:"manual-review",reason:"unique-udaya-hypothesis-primary-rule-pending",publishable:false};
 });
}

const localDate = time => Number.isFinite(Date.parse(time))
  ? new Date(Date.parse(time)+330*60000).toISOString().slice(0,10) : null;
const localDayWindow = (day,next) => [Date.parse(day.sunrise),Date.parse(next.sunrise)];
const serializeWindows = result => result?.status==="calculated" && Array.isArray(result.windows)
  ? result.windows.map(w=>({label:w.label,start:w.start.toISOString(),end:w.end.toISOString()})) : [];

// Missing Karana evidence must not be interpreted as the absence of Bhadra.
// Merge repeated/sunrise-split intervals without extending them across gaps.
export function completeKaranaEvidence(rows,start,end) {
  if (!(Number.isFinite(start)&&Number.isFinite(end)&&start<end)) return null;
  const aliases = [
    ["bava","बव"],["balava","बालव"],["kaulava","कौलव"],["taitila","तैतिल"],
    ["gara","garaja","गर","गरज"],["vanija","वणिज"],["vishti","विष्टि"],
    ["shakuni","शकुनि"],["chatushpada","चतुष्पद"],["naga","नाग"],
    ["kimstughna","kinstughna","किंस्तुघ्न"]
  ];
  const sorted = rows.flatMap(row=>{
    const a=Date.parse(row.startTime??row.start), b=Date.parse(row.endTime??row.end);
    const name=aliases.find(group=>group.includes(String(row.name??"").trim().toLowerCase()))?.[0];
    return a<b && b>start && a<end ? [{a,b,name}] : [];
  }).sort((a,b)=>a.a-b.a||a.b-b.b);
  let cursor=start;
  const merged=[];
  for (const item of sorted) {
    if (!item.name || item.a>cursor) return null;
    const last=merged.at(-1);
    if (last && item.a<last.b && item.name!==last.name) return null;
    if (last && item.name===last.name && item.a<=last.b) last.b=Math.max(last.b,item.b);
    else merged.push({...item});
    cursor=Math.max(cursor,item.b);
  }
  if(cursor<end) return null;
  return merged.map(row=>({name:row.name,start:new Date(row.a).toISOString(),end:new Date(row.b).toISOString()}));
}

// The existing muhurta function handles Bhadra, including the sunrise
// fallback. Evaluate the entire Purnima cycle, not just nights with overlap.
export function reviewAnnualHolika(dailyPanchang) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const raw=new Map(dailyPanchang.map(d=>[d.date,d]));
  const byDate=new Map(days.map((d,i)=>[d.date,i]));
  return reviewTithiWindowCycles(days,[["होलिका दहन","फाल्गुन",14]],localDayWindow,"local-day").map(row=>{
    const tithis=row.windows.length?[{index:14,startTime:row.windows[0].start,endTime:row.windows.at(-1).end}]:[];
    const evaluations=row.windows.map(w=>{
      const i=byDate.get(w.date),d=days[i];
      const start=Math.min(Date.parse(d.sunrise),Date.parse(tithis[0].startTime));
      const end=Math.max(Date.parse(d.nextSunrise),Date.parse(tithis[0].endTime));
      const rows=days.slice(Math.max(0,i-2),i+3).flatMap(day=>raw.get(day.date)?.karanaIntervals??[]);
      const karanas=completeKaranaEvidence(rows,start,end);
      const result=karanas?getFestivalMuhurta({title:"होलिका दहन",muhurtaRule:"holika-dahan-pradosh"},
        {date:d.date+"T06:30:00Z",sunrise:d.sunrise,sunset:d.sunset,nextSunrise:d.nextSunrise,tithis,karanas,timeZone:"Asia/Kolkata"}):null;
      return {date:d.date,karanaEvidenceComplete:karanas!==null,windows:serializeWindows(result)};
    });
    return {...row,evaluations,selectedDate:null,status:"manual-review",publishable:false};
  });
}

// The source-year card uses a special Kshaya branch. Future years must test
// the ordinary and Kshaya muhurta independently, never copy that exception.
export function reviewAnnualNarak(dailyPanchang) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate=new Map(days.map((d,i)=>[d.date,i]));
  return reviewTithiWindowCycles(days,[["नरक चतुर्दशी","कार्तिक",28]],localDayWindow,"local-day").map(row=>{
    const tithis=row.windows.length?[{index:28,startTime:row.windows[0].start,endTime:row.windows.at(-1).end}]:[];
    const indices=new Set(row.windows.flatMap(w=>{const i=byDate.get(w.date);return [i,i+1];}));
    const evaluations=[...indices].filter(i=>i>0&&i<days.length).map(i=>{
      const d=days[i],previous=days[i-1];
      const moonriseValid=localDate(d.moonrise)===d.date&&Date.parse(d.moonrise)<Date.parse(d.sunrise);
      const previousMoonriseValid=localDate(previous.moonrise)===previous.date;
      const context={date:d.date+"T06:30:00Z",sunrise:d.sunrise,moonrise:d.moonrise,
        previousSunrise:previous.sunrise,previousMoonrise:previous.moonrise,tithis,timeZone:"Asia/Kolkata"};
      const calculate=ruleId=>serializeWindows(getFestivalMuhurta({title:"नरक चतुर्दशी",muhurtaRule:ruleId},context));
      return {date:d.date,moonriseValid,previousMoonriseValid,
        ordinaryWindows:moonriseValid?calculate("narak-chaturdashi-abhyanga"):[],
        kshayaWindows:moonriseValid&&previousMoonriseValid?calculate("narak-chaturdashi-kshaya-abhyanga"):[]};
    });
    return {...row,evaluations,selectedDate:null,status:"manual-review",publishable:false};
  });
}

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

// The four Navratras share lunar geometry, NOT necessarily identical
// textual day-selection or parana rules. Keep all tithi parts and the
// number of sunrises; no fixed nine-day offsets or borrowed Gupt authority.
export function reviewAnnualNavratri(dailyPanchang) {
  const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate=new Map(days.map(d=>[d.date,d]));
  const raw=new Map(dailyPanchang.map(d=>[d.date,d]));
  const slots=NAVRATRI_MONTHS.flatMap(month=>TITHI_NAMES.map((name,index)=>[name,month,index]));
  slots.push(["शाकंभरी आरम्भ","पौष",7],["शाकंभरी समापन","पौष",14]);
  const rows=reviewTithiWindowCycles(days,slots,localDayWindow,"local-day").map(row=>{
    const sunriseDates=row.windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise)).map(w=>w.date);
    const sunriseCount=row.windows.length?sunriseDates.length:null;
    const result={...row,sunriseDates,sunriseCount,
      sunrisePattern:sunriseCount===null?"incomplete":sunriseCount===0?"kshaya":sunriseCount===1?"single":"vriddhi",
      selectedDate:null,status:"manual-review",publishable:false};
    if(row.index===0)result.ghataReview=row.windows.map(w=>reviewNavratriGhata(byDate.get(w.date),raw.get(w.date),w));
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
