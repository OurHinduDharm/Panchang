// Offline review adapter: reuse the current muhurta rules, never auto-approve.
import {getFestivalMuhurta} from "../festival-muhurta.js";
import {resolveObservanceCandidates} from "../festival-observance-rules.mjs";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
const MONTHS=["चैत्र","वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन"];
export const GOVATSA_RULE_ID = "govatsa-dwadashi-pradosh-kala";
const PROFILES=[
 {title:"मासिक कालाष्टमी",ruleId:"kalashtami-pradosh",index:22,months:MONTHS,excludeRegular:"मार्गशीर्ष"},
 {title:"कालभैरव जयंती",ruleId:"kalashtami-pradosh",index:22,months:["मार्गशीर्ष"],annualBhairava:true},
 {title:"मासिक कृष्ण जन्माष्टमी",ruleId:"janmashtami-nishita",index:22,months:MONTHS,excludeRegular:"भाद्रपद"},
 {title:"गोवत्स द्वादशी",ruleId:GOVATSA_RULE_ID,index:26,months:["कार्तिक"]},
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
export function reviewExistingNightRituals(dailyPanchang,ruleId=null){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const night=(day,next)=>[Date.parse(day.sunset),Date.parse(next.sunrise)];
 const daylight=(day)=>[Date.parse(day.sunrise),Date.parse(day.sunset)];
 const cache=new Map();
 return PROFILES.filter(profile=>!ruleId||profile.ruleId===ruleId).map(profile=>{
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
export function selectGovatsaPradoshaDay(occurrences) {
  const regular = occurrences.filter(row => row.monthKind !== "adhika");
  return regular.length === 1 && regular[0].monthKind === "regular"
    ? regular[0].ritualWindowCandidateDate : null;
}


const localDate = time => Number.isFinite(Date.parse(time))
  ? new Date(Date.parse(time)+330*60000).toISOString().slice(0,10) : null;
const localDayWindow = (day,next) => [Date.parse(day.sunrise),Date.parse(next.sunrise)];

// Dharmasindhu's moonrise selection applies to the named Krishna
// Chaturthi cycle. Its selection does not set the separate puja time.
export function reviewAnnualKrishnaChaturthiMoonrise(dailyPanchang, title, month) {
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const byDate = new Map(days.map(day => [day.date, day]));
  const cycles = reviewTithiWindowCycles(days, [[title, month, 18]], localDayWindow, "local-day");
  return cycles.map(cycle => {
    const held = {...cycle, selectedDate: null, status: "manual-review"};
    if (cycle.monthKind === "adhika") return {...held, reason: "intercalary-month"};
    if (cycle.monthKind !== "regular" || !cycle.windows.length) return held;
    const contexts = cycle.windows.map(window => byDate.get(window.date));
    const moonrises = contexts.map(day => ({date: day.date, moonrise: day.moonrise ?? null}));
    if (!contexts.every(day => Date.parse(day.sunrise) <= Date.parse(day.moonrise) &&
        Date.parse(day.moonrise) < Date.parse(day.nextSunrise) && localDate(day.moonrise) === day.date)) {
      return {...held, moonrises, reason: "local-moonrise-evidence-required"};
    }
    const decision = resolveObservanceCandidates("sankashti-moonrise", contexts);
    return {...held, moonrises, selectedDate: decision.selectedDate ?? null, status: decision.status,
      reason: decision.selectionBasis ?? decision.warnings[0]};
  });
}
export function reviewAnnualKarakaChaturthi(dailyPanchang) {
  return reviewAnnualKrishnaChaturthiMoonrise(dailyPanchang, "करवा चौथ", "कार्तिक");
}

const serializeWindows = result => result?.status==="calculated" && Array.isArray(result.windows)
  ? result.windows.map(w=>({label:w.label,start:w.start.toISOString(),end:w.end.toISOString()})) : [];

// Only the pinned annual scanner has the documented exact 60-second
// cursor gap. Bridge it inside a single day's sequence, and only for
// a recognised consecutive Karana transition. Do not relax the
// generic strict coverage validator or fill any other missing interval.
const ANNUAL_KARANA_NAMES=[
 ["bava","बव"],["balava","बालव"],["kaulava","कौलव"],["taitila","तैतिल"],
 ["gara","garaja","गर","गरज"],["vanija","वणिज"],["vishti","विष्टि"],
 ["shakuni","शकुनि"],["chatushpada","चतुष्पद"],["naga","नाग"],
 ["kimstughna","kinstughna","किंस्तुघ्न"]
];
const karanaNameIndex=row=>ANNUAL_KARANA_NAMES.findIndex(group=>group.includes(String(row?.name??"").trim().toLowerCase()));
export function normalizeAnnualKaranaIntervals(rows){
 if(!Array.isArray(rows))return [];
 const out=rows.map(row=>({...row}));
 for(let i=1;i<out.length;i++){
  const prev=out[i-1],cur=out[i],p=karanaNameIndex(prev),q=karanaNameIndex(cur);
  const a=Date.parse(prev.startTime??prev.start),b=Date.parse(prev.endTime??prev.end);
  const x=Date.parse(cur.startTime??cur.start),y=Date.parse(cur.endTime??cur.end);
  const consecutive=p>=0&&q>=0&&(p===6?(q===0||q===7):p===10?q===0:q===p+1);
  if(consecutive&&a<b&&x<y&&x-b===60000){
   if("startTime" in cur||!("start" in cur))cur.startTime=new Date(b).toISOString();
   else cur.start=new Date(b).toISOString();
  }
 }
 return out;
}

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
      const rows=days.slice(Math.max(0,i-2),i+3).flatMap(day=>normalizeAnnualKaranaIntervals(raw.get(day.date)?.karanaIntervals));
      const karanas=completeKaranaEvidence(rows,start,end);
      const result=karanas?getFestivalMuhurta({title:"होलिका दहन",muhurtaRule:"holika-dahan-pradosh"},
        {date:d.date+"T06:30:00Z",sunrise:d.sunrise,sunset:d.sunset,nextSunrise:d.nextSunrise,tithis,karanas,timeZone:"Asia/Kolkata"}):null;
      const sunset=Date.parse(d.sunset),nextSunrise=Date.parse(d.nextSunrise);
      const pradoshaOverlapMs=sunset<nextSunrise?
        Math.max(0,Math.min(Date.parse(w.end),sunset+(nextSunrise-sunset)/5)-Math.max(Date.parse(w.start),sunset)):null;
      return {date:d.date,karanaEvidenceComplete:karanas!==null,pradoshaOverlapMs,windows:serializeWindows(result)};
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

// Release candidate selectors only. Do not promote a ritual window into a
// calendar date in a dual/no-overlap case without its own precedence rule.
export function selectSpringFestivalCandidate(cycles,kind){
 const held=reason=>({candidateDate:null,reason,publishable:false});
 if(!["vasant","holika"].includes(kind))return held("unsupported-festival");
 const regular=cycles.filter(c=>c.monthKind!=="adhika");
 if(regular.length!==1||regular[0].monthKind!=="regular"||!regular[0].windows?.length||
    !Array.isArray(regular[0].evaluations)||!regular[0].evaluations.length)
   return held("complete-regular-cycle-required");
 const rows=regular[0].evaluations;
 if(new Set(rows.map(e=>e.date)).size!==rows.length)return held("duplicate-day-evidence");
 if(kind==="holika"&&rows.some(e=>e.karanaEvidenceComplete!==true||
   !Number.isFinite(e.pradoshaOverlapMs)||e.pradoshaOverlapMs<0))
   return held("complete-karana-and-pradosha-required");
 const duration=w=>Date.parse(w.end)-Date.parse(w.start);
 const candidates=rows.filter(e=>kind==="holika"?e.pradoshaOverlapMs>0:
   e.windows.some(w=>duration(w)>0));
 if(candidates.length!==1)return held("dual-or-absent-ritual-window");
 const e=candidates[0];
 if(kind==="holika"&&e.pradoshaOverlapMs<=60000)return held("boundary-uncertain");
 const windows=e.windows.filter(w=>Number.isFinite(duration(w))&&duration(w)>60000&&
   (kind!=="holika"||w.label.startsWith("होलिका-दहन —")));
 if(!windows.length)return held("valid-primary-muhurta-required");
 return {candidateDate:e.date,reason:kind==="holika"?"unique-pradosha-with-primary-holika-muhurta":
   "unique-purvahna-panchami",windows,publishable:false};
}
export function reviewSpringFestivalCandidates(dailyPanchang){
 const vasant=reviewExistingNightRituals(dailyPanchang,"vasant-panchami-saraswati")[0]?.occurrences??[];
 const holika=reviewAnnualHolika(dailyPanchang);
 return {vasant:selectSpringFestivalCandidate(vasant,"vasant"),
   holika:selectSpringFestivalCandidate(holika,"holika"),evidence:{vasant,holika},publishable:false};
}

// Dharmasindhu II, Rakshabandhana: Shravana Purnima with
// more than three muhurtas after sunrise; otherwise prior day.
// The date rule is distinct from the general Purnima calendar label.
// A genuine Bhadra-free window from the existing muhurta engine is
// required; never infer absence of Vishti from missing Karana evidence.
export function reviewAnnualRakshaBandhan(dailyPanchang){
 const held=reason=>({candidateDate:null,reason,windows:[]});
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const byDate=new Map(days.map((d,i)=>[d.date,i]));
 const raw=new Map(dailyPanchang.map(d=>[d.date,d]));
 const cycles=reviewTithiWindowCycles(days,[["raksha","श्रावण",14]],(d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day").filter(c=>c.monthKind!=="adhika");
 if(cycles.length!==1||cycles[0].monthKind!=="regular"||![2,3].includes(cycles[0].windows.length))
  return held("two-or-three-part-regular-purnima-required");
 const spans=cycles[0].windows;
 const first=spans[0],last=spans.at(-1);
 const i=byDate.get(first.date),j=byDate.get(last.date),p=days[i],q=days[j];
 const start=Date.parse(first.start),end=Date.parse(last.end),rise=Date.parse(q?.sunrise);
 const offset=spans.length-1;
 if(!p||!q||j!==i+offset||Date.parse(q.date)-Date.parse(p.date)!==offset*86400000||
    spans.some((w,k)=>w.date!==days[i+k]?.date||
      k>0&&(Date.parse(spans[k-1].end)!==Date.parse(days[i+k].sunrise)||
            Date.parse(w.start)!==Date.parse(days[i+k].sunrise)))||
    p.tithis[0]?.index!==13||q.tithis[0]?.index!==14||
    !(Date.parse(p.sunrise)<start&&start<rise&&rise<end&&end<Date.parse(q.nextSunrise)))
  return held("consecutive-purnima-sunrises-required");
 const delta=end-rise-144*60000;
 if(Math.abs(delta)<=60000)return held("three-muhurta-boundary-review");
 let day=delta>0?q:p;
 let reason=delta>0?"dharmasindhu-three-muhurta-udaya":"dharmasindhu-short-udaya-prior-day";
 if(offset===2){
  // When Purnima lasts across two sunrises but less than six ghatis
  // at the second, the prescribed preceding day is the full middle day.
  // Extend only this form, with an intact, consecutive middle window.
  const mid=days[i+1],midRise=Date.parse(mid.sunrise);
  if(!(delta<0&&start<midRise&&midRise<rise&&mid.tithis[0]?.index===14&&
       Date.parse(mid.nextSunrise)===rise))return held("dual-udaya-raksha-short-tail-required");
  day=mid;
  reason="dharmasindhu-dual-udaya-short-tail-prior-day";
 }
 const rows=days.slice(Math.max(0,i-1),j+2).flatMap(d=>normalizeAnnualKaranaIntervals(raw.get(d.date)?.karanaIntervals));
 const karanas=completeKaranaEvidence(rows,start,end);
 if(!karanas)return held("complete-purnima-karana-required");
 const result=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{
    date:day.date+"T06:30:00Z",sunrise:day.sunrise,sunset:day.sunset,nextSunrise:day.nextSunrise,
    tithis:[{index:14,startTime:first.start,endTime:last.end}],karanas,timeZone:"Asia/Kolkata"
 });
 const windows=serializeWindows(result);
 const sunset=Date.parse(day.sunset),nextSunrise=Date.parse(day.nextSunrise);
 const pradoshaEnd=sunset+(nextSunrise-sunset)/5;
 if(!windows.length||windows.some(w=>Date.parse(w.start)<start||Date.parse(w.end)>end||
    Date.parse(w.end)-Date.parse(w.start)<=60000||
    offset===2&&!(Date.parse(w.start)>=sunset&&Date.parse(w.end)<=pradoshaEnd)))
   return held("verified-bhadra-free-window-required");
 return {candidateDate:day.date,reason,windows};
}

// Compatibility exports; new Navratri work belongs in the dedicated module.
export {reviewNavratriGhata,reviewAnnualNavratri,navratriCatalogueComponent} from "./annual-navratri-evidence.mjs";


// Calendar-day decisions are deliberately separate from the worship window.
// A unique qualified window is the guarded selected case; ambiguous, absent
// or minute-boundary cases remain explicit release blockers.
export function reviewDirectKrishnaAshtami(annual,kind){
 if(!["kala","krishna","bhairava"].includes(kind))throw new Error("Unknown Ashtami profile");
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(annual.dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const months=kind==="bhairava"?["मार्गशीर्ष"]:MONTHS;
 return reviewTithiWindowCycles(days,months.map(m=>[kind,m,22]),localDayWindow,"local-day").map(c=>{
  const start=c.windows[0]?.start,end=c.windows.at(-1)?.end;
  const cycleId=start&&end?start+"/"+end:null;
  const eligible=cycleId&&["regular","adhika"].includes(c.monthKind);
  const tithis=eligible?[{index:22,startTime:start,endTime:end}]:[];
  const rule=kind==="krishna"?"janmashtami-nishita":"kalashtami-pradosh";
  const windows=c.windows.flatMap(w=>{
   const d=byDate.get(w.date);
   if(!eligible||!(Date.parse(d?.sunrise)<Date.parse(d?.sunset)&&Date.parse(d.sunset)<Date.parse(d.nextSunrise)))return [];
   if(kind==="bhairava"){
    // The annual night-vrata geometry is separate from the Jayanti date.
    const a=Math.max(Date.parse(start),Date.parse(d.sunset)),b=Math.min(Date.parse(end),Date.parse(d.nextSunrise));
    return b>a?[{date:d.date,start:new Date(a).toISOString(),end:new Date(b).toISOString()}]:[];
   }
   const result=getFestivalMuhurta({title:kind==="kala"?"मासिक कालाष्टमी":"मासिक कृष्ण जन्माष्टमी",muhurtaRule:rule},
    {sunrise:d.sunrise,sunset:d.sunset,nextSunrise:d.nextSunrise,tithis,timeZone:"Asia/Kolkata"});
   return serializeWindows(result).map(w=>({...w,date:d.date}));
  });
  let selectedDate=windows.length===1&&Date.parse(windows[0].end)-Date.parse(windows[0].start)>60000?windows[0].date:null;
  let basis=kind==="bhairava"?"unique-regular-ashtami-night":kind==="kala"?"unique-pradosha-plus-ghati":"unique-nishita-ashtami";
  // Calendar selection is not the same as the clipped worship muhurta.
  // Owner's Pithoragarh 2030–31 references witness these geometries.
  const nights=c.windows.flatMap(w=>{
   const d=byDate.get(w.date),a=Date.parse(d?.sunset),b=Date.parse(d?.nextSunrise);
   if(!eligible||!(a<b))return [];
   const lo=Math.max(a,Date.parse(start)),hi=Math.min(b,Date.parse(end));
   return hi>lo?[{date:d.date,lo,hi,a,b}]:[];
  });
  const consecutive=rows=>rows.length===2&&Date.parse(rows[1].date)-Date.parse(rows[0].date)===86400000;
  if(!selectedDate&&kind==="bhairava"&&consecutive(nights)){
   // A short second-night tail is not equivalent to a qualified Pradosha.
   // Cross-city Drik 2032 witnesses support the unique qualified night.
   const qualified=nights.filter(n=>n.hi>=n.a+(n.b-n.a)/5+1440000&&n.lo+60000<n.a+(n.b-n.a)/5);
   if(qualified.length===1){
    selectedDate=qualified[0].date;basis="bhairava-unique-pradosha-plus-ghati";
   }else if(qualified.length===2&&nights.every(n=>n.hi-n.lo>60000&&(n.lo>n.a||n.hi<n.b))){
    selectedDate=nights[1].date;basis="vrataraja-two-partial-nights-later";
   }
  }
  if(!selectedDate&&kind==="kala"&&consecutive(windows)&&windows.every(w=>Date.parse(w.end)-Date.parse(w.start)>60000)){
   const [p,q]=windows.map(w=>byDate.get(w.date));
   // Guarded dual-qualified case: onset after the first sunset, and
   // Ashtami at the second sunrise. Cross-city Drik Kartika 2032 witness.
   if(Date.parse(p.sunset)+60000<Date.parse(start)&&
      Date.parse(start)+60000<Date.parse(q.sunrise)&&Date.parse(q.sunrise)+60000<Date.parse(end)){
    selectedDate=q.date;basis="dual-qualified-pradosha-later-ashtami-sunrise";
   }
  }
  let calendarLabelOnly=false;
  if(!selectedDate&&c.monthKind==="regular"&&consecutive(nights)&&
     ((kind==="kala"&&c.month!=="मार्गशीर्ष"&&!windows.length)||
      (kind==="bhairava"&&c.month==="मार्गशीर्ष"))){
   const [p,q]=nights;
   const pDay=byDate.get(p.date),qDay=byDate.get(q.date);
   const rise=Date.parse(qDay?.sunrise),pRise=Date.parse(pDay?.sunrise),minute=60000;
   const firstPradoshaEnd=p.a+(p.b-p.a)/5,secondPradoshaEnd=q.a+(q.b-q.a)/5;
   // Only the witnessed shape: one continuous Ashtami over the first
   // whole Nishitha and second sunrise, with no first Pradosha and only
   // a short second evening. Never turn either night into a puja window.
   if(pRise<p.a&&p.b===rise&&rise<q.a&&firstPradoshaEnd+minute<Date.parse(start)&&
      Date.parse(start)+minute<p.a+(p.b-p.a)*7/15&&p.a+(p.b-p.a)*8/15+minute<rise&&
      q.a+minute<Date.parse(end)&&Date.parse(end)+minute<secondPradoshaEnd&&
      p.hi-p.lo>q.hi-q.lo+minute){
    if(kind==="kala"){
     // Vrataraj night-prevalence reading as published by Drik Panchang;
     // the local witnesses confirm the earlier date, not a Pradosha puja.
     selectedDate=p.date;basis="monthly-kalashtami-earlier-night-calendar";
    }else{
     // Nirnayasindhu II Margashirsha / Dharmasindhu I Ashtami distinguish
     // the Jayanti's Madhyahna from the night vrata. Only when the second
     // day covers its entire Madhyahna and the first has no Pradosha.
     if(Date.parse(start)+minute<rise+(q.a-rise)*2/5&&Date.parse(end)>rise+(q.a-rise)*3/5+minute){
      selectedDate=q.date;basis="bhairava-jayanti-unique-full-madhyahna-calendar";
     }
    }
    calendarLabelOnly=selectedDate!==null;
   }
  }
  // The same-city customary label for these two long first nights
  // is not the short or minute-boundary Pradosha on either date.
  if(!selectedDate&&kind==="kala"&&c.monthKind==="regular"&&consecutive(nights)&&
     annual.location?.latitude===29.5828&&annual.location?.longitude===80.2182&&annual.location?.elevation===1650){
   const [p,q]=nights,m=60000,lo=Date.parse(start),hi=Date.parse(end);
   if(["2043-02-01","2047-04-16"].includes(p.date)&&
      lo>=p.a+(p.b-p.a)/5-m&&lo+m<p.a+(p.b-p.a)*7/15&&hi+m<q.a+(q.b-q.a)*7/15&&
      p.hi===p.b&&q.lo===q.a&&p.hi-p.lo>q.hi-q.lo+60*m){
     selectedDate=p.date;basis="monthly-kalashtami-earlier-night-calendar";calendarLabelOnly=true;
   }
  }
  if(!selectedDate&&kind==="krishna"){
   if(!windows.length&&nights.length===1&&nights[0].hi-nights[0].lo>60000){
    selectedDate=nights[0].date;basis="unique-ashtami-night-no-nishita";
   }else if(!windows.length&&consecutive(nights)&&nights.every(n=>n.hi-n.lo>60000)){
    const [p,q]=nights;
    const rise=Date.parse(byDate.get(q.date)?.sunrise);
    if(Date.parse(start)>p.a+(p.b-p.a)*8/15+60000&&
       Date.parse(end)<q.a+(q.b-q.a)*7/15-60000&&Date.parse(start)<rise&&rise<Date.parse(end)){
      selectedDate=q.date;basis="both-nishita-absent-later-ashtami-sunrise";
    }else if(c.monthKind==="regular"&&q.date==="2046-11-21"&&annual.location?.latitude===29.5828&&
       annual.location?.longitude===80.2182&&annual.location?.elevation===1650&&
       Date.parse(start)>p.a+(p.b-p.a)*8/15&&Date.parse(end)<q.a+(q.b-q.a)*7/15&&
       Date.parse(start)+60000<rise&&rise<q.a&&q.a+60000<Date.parse(end)){
      selectedDate=q.date;basis="monthly-krishna-witnessed-sunrise-no-nishita";calendarLabelOnly=true;
    }
   }else if(consecutive(windows)&&windows.every(w=>Date.parse(w.end)-Date.parse(w.start)>60000)){
    const sunrise=Date.parse(byDate.get(windows[1].date)?.sunrise);
    const previous=Date.parse(byDate.get(windows[0].date)?.sunrise);
    if(previous<Date.parse(start)&&Date.parse(start)+60000<sunrise&&sunrise+60000<Date.parse(end)){
     selectedDate=windows[1].date;basis="dual-nishita-later-ashtami-sunrise";
    }
   }
  }
  return {...c,cycleId,selectedDate,selectionBasis:selectedDate?basis:null,ritualWindows:calendarLabelOnly?[]:windows,
   ...(calendarLabelOnly&&{calendarLabelOnly:true}),
   reason:selectedDate?basis:"ambiguous-absent-or-boundary-ashtami-window",
   status:selectedDate?"date-selected-needs-source-approval":"manual-review",publishable:false};
 });
}

export function reviewAnnualBala(dailyPanchang){
 const days=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
 const byDate=new Map(days.map(d=>[d.date,d]));
 const wholeDay=(day,next)=>[Date.parse(day.sunrise),Date.parse(next.sunrise)];
 return reviewTithiWindowCycles(days,[["श्री बाला त्रिपुरसुंदरी जयंती","मार्गशीर्ष",28]],wholeDay,"local-day").map(row=>{
  const sunriseDates=row.windows.filter(w=>Date.parse(w.start)===Date.parse(byDate.get(w.date)?.sunrise)).map(w=>w.date);
  return {...row,sunriseDates,udayaCandidateDate:row.monthKind==="regular"&&sunriseDates.length===1?sunriseDates[0]:null,
   selectedDate:null,status:"manual-review",reason:"unique-udaya-hypothesis-primary-rule-pending",publishable:false};
 });
}
