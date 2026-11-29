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
