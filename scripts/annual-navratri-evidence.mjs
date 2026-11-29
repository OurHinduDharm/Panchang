// Offline review adapter: reuse the current muhurta rules, never auto-approve.
import {getFestivalMuhurta} from "../festival-muhurta.js";
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles} from "../festival-tithi-partitions.mjs";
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
