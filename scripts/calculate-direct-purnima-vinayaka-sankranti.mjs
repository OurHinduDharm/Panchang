// Bind existing cycle decisions to the shared annual assembler.
import {buildFestivalRuleContexts} from "../festival-rule-engine.mjs";
import {normalizeAnnualTrisprishaPartitions} from "../ekadashi-trisprisha.mjs";
import {reviewTithiWindowCycles,uniqueCompleteSunriseDay} from "../festival-tithi-partitions.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {reviewVinayakaCycle, selectMaghaGaneshDate, selectMonthlyVinayakaDate} from "../vinayaka-madhyahna-review.mjs";
import {reviewAnnualChandraDarshan} from "./annual-chandra-darshan-evidence.mjs";
import {reviewAnnualPurnima,generalPurnimaCard} from "./annual-purnima-evidence.mjs";
import {reviewAnnualSankranti, sankrantiContentKey} from "./annual-catalogue-evidence.mjs";
import {months} from "./named-recurring-content.mjs";

const purnima = "purnima-general-udaya-review", fasting = "purnima-vrat-madhyahna-review";
const shakambhari = "ordinary-annual-shakambhari-purnima";
const crescent = "chandra-darshan-first-visible-crescent";
const namedAmavasya = "named-amavasya-unique-udaya";
const vinayaka = "vinayaka-chaturthi-madhyahna", solar = "sankranti-punya-kala";
const maghaGaneshKey = "गौरी गणेश चतुर्थी गणेश जयंती";
const maghaGaneshTitle = "गौरी गणेश चतुर्थी / गणेश जयंती";
// Approved named monthly Vinayaka cards, same ritual and cycle ownership.
// Never add an additional generic Vinayaka card for these regular months.
const namedVinayaka = new Map([
  ["फाल्गुन","ढुण्ढिराज चतुर्थी"],["चैत्र","वासुदेव चतुर्थी"],
  ["श्रावण","दूर्वा गणपति चतुर्थी"],["कार्तिक","लाभ चतुर्थी"],
  ["वैशाख","संकर्षण चतुर्थी"],["ज्येष्ठ","प्रद्युम्न चतुर्थी विनायक चतुर्थी"],
  ["आषाढ़","अनिरुद्ध चतुर्थी"],["आश्विन","कपर्दीश चतुर्थी"],["मार्गशीर्ष","कृच्छ्र चतुर्थी"]
]);
const sources = {
  [crescent]: "Yallop NAO Technical Note 69; first A/B estimated naked-eye crescent after conjunction; separate geometric-center display moonset; Pithoragarh 2031–2032 comparison, research/chandra-darshan-shastriya-decision.md",
  [namedAmavasya]: "Approved local named Amavasya and calendar-only Pithoragarh day coverage; Dharmasindhu general distinction between complete tithi and ritual-specific time; not Darsha, fasting, Somavati or Lakshmi Puja",
  [purnima]: "धर्मसिन्धु, प्रथम परिच्छेद, उद्देश 21; एक उदयव्यापिनी अथवा एक सम्पूर्ण सावन दिन वाली पूर्णिमा",
  [fasting]: "दृक् पंचांग की पूर्णिमा उपवास पद्धति; research/monthly-purnima-decision.md",
  [shakambhari]: "Sakrai Dham temple tradition https://shakambharimata-sakrai.in/pous-purnima-jayanti/; approved local 2026–2030 cards and general regular Pausha Purnima decision, not fasting. Temple source establishes lunar date, not an exceptional ritual precedence.",
  [vinayaka]: "धर्मसिन्धु और पुरुषार्थचिन्तामणि; research/vinayaka-madhyahna-review.md",
  [solar]: "स्थानीय राशि-प्रवेश और स्वीकृत संक्रान्ति पुण्यकाल; festival-muhurta.js"
};

// This selector labels a lunar calendar date, not the time or date of
// any separate rite. The three named months and two shapes below are
// the witnessed subset; Mauni and intercalary rules are not extended.
export function selectNamedAmavasyaCalendar(c,byDate,location){
  const ms=Date.parse,guard=60000;
  const {windows}=c;
  const rises=windows.filter(w=>ms(w.start)===ms(byDate.get(w.date)?.sunrise));
  const sunriseDates=rises.map(w=>w.date);
  let date=rises.length===1?rises[0].date:null;
  let selectionBasis=date?"named-amavasya-unique-sunrise":null;
  const localPhalguna=c.month==="फाल्गुन"&&location?.latitude===29.5828&&location?.longitude===80.2182&&
    location?.elevation===1650&&windows.length===1&&["2048-02-13","2049-03-03"].includes(windows[0].date);
  if(c.monthKind==="regular"&&(["श्रावण","कार्तिक","मार्गशीर्ष"].includes(c.month)||localPhalguna)){
    if(rises.length===2){
      const full=uniqueCompleteSunriseDay(windows,byDate);
      const other=byDate.get(rises[1].date),rise=ms(other?.sunrise),set=ms(other?.sunset);
      if(full===rises[0].date&&ms(rises[1].end)<rise+(set-rise)/5-guard){
        date=full;selectionBasis="named-amavasya-complete-first-day-calendar";
      }
    }else if(!rises.length&&windows.length===1){
      const [w]=windows,d=byDate.get(w.date);
      const next=byDate.get(new Date(ms(w.date)+86400000).toISOString().slice(0,10));
      const a=ms(d?.sunrise),b=ms(d?.sunset),n=ms(next?.sunrise),start=ms(w.start),end=ms(w.end);
      if(d?.tithis[0]?.index===28&&next?.tithis[0]?.index===0&&
         a+guard<start&&start<a+(b-a)/5-guard&&b+guard<end&&end+guard<n){
        date=w.date;selectionBasis="named-amavasya-sole-day-without-sunrise-calendar";
      }
    }
  }
  return {date,sunriseDates,selectionBasis,
    ...(date&&rises.length!==1&&{calendarLabelOnly:true})};
}

// A date marker is safe for the verified early-evening Karka geometry, not
// a new clock-time rule. The inner 1–24 minute window is an evidence guard,
// not a scriptural threshold or an extension to dawn or late-night cases.
export function selectEarlyEveningKarkaCalendar(c, byDate, location) {
  if (c.index !== 3 || !c.ingressDate || c.candidates.length !== 1 || c.transitions.length !== 1) return null;
  const {moment,before,after}=c.candidates[0];
  const day=byDate.get(before), next=byDate.get(after);
  if (before!==c.ingressDate || Date.parse(after)-Date.parse(before)!==86400000 ||
      day?.sunRashiIndex!==2 || next?.sunRashiIndex!==3) return null;
  const [rise,set,ingress,nextRise,nextSet]=[day.sunrise,day.sunset,moment,next.sunrise,next.sunset].map(Date.parse);
  if (!(rise<set && set+60000<ingress && ingress<nextRise && nextRise<nextSet)) return null;
  // Dharmasindhu's night Karka exception. Only the three independently
  // corroborated Pithoragarh cases are opened here; no ritual time is set.
  const witnessed=["2041-07-16","2045-07-16","2049-07-16"].includes(before)&&
    location?.latitude===29.5828&&location?.longitude===80.2182&&location?.elevation===1650&&
    (location.timezone===undefined||location.timezone==="Asia/Kolkata")&&
    ingress+60000<set+(nextRise-set)/2;
  if(ingress>=set+24*60000&&!witnessed)return null;
  return {selectionBasis:"karka-early-evening-ingress-calendar",calendarLabelOnly:true,
    moment,ingressDate:before,sunset:day.sunset,nextSunrise:next.sunrise,ritualDate:null,windows:[]};
}

export function calculateDirectLunarSolarOccurrences({annual, catalogue, raw, astronomy, crescentRaw=raw}) {
  const {year} = annual;
  const belongs = date => date?.startsWith(year + "-");
  const inventory = {year, records: []}, automatic = {year, records: []};
  const issues = [], adjacentOccurrences = [], ruleBindings = [], templates = new Map();
  const sourceTemplates = new Map(catalogue.templates.map(t => [t.key, t]));
  if (sourceTemplates.size !== catalogue.templates.length) throw Error("Duplicate shared content key");

  function add({ruleId, cycleId, firstEvidenceDate, key, date, hinduTithi, evidence, reason, fallback}) {
    // An undecided cycle has no ritual owner yet. Count the pending decision
    // once in the year of its first local partition, without assigning a date.
    if (!date && firstEvidenceDate && !belongs(firstEvidenceDate)) return;
    if (date && !belongs(date)) {
      adjacentOccurrences.push({ruleId, cycleId, selectedDate: date, ownerYear: Number(date.slice(0, 4))});
      return;
    }
    const occurrenceId = ruleId + "::" + cycleId;
    const identity = {occurrenceId, contentKey: key, ruleId, ruleVersion: key === maghaGaneshKey ? "3" : [vinayaka,purnima,fasting,namedAmavasya].includes(ruleId) || (ruleId === solar && ["मकर","कर्क"].some(sign=>key===sankrantiContentKey(sign))) ? "2" : "1"};
    if (!templates.has(key)) {
      const template = sourceTemplates.get(key) ?? (fallback && {key, title: key, ...fallback});
      if (!template?.title?.trim() || (ruleId !== solar && template.title !== (key === maghaGaneshKey ? maghaGaneshTitle : key === "प्रद्युम्न चतुर्थी विनायक चतुर्थी" ? "प्रद्युम्न चतुर्थी / विनायक चतुर्थी" : ["चैत्र","वैशाख","आषाढ़","आश्विन","अधिक ज्येष्ठ"].map(generalPurnimaCard).find(card=>card.key===key)?.title ?? key)) ||
          !template.description?.trim() || !inPublicFestivalScope(template))
        throw Error("Missing or invalid festival content: " + key);
      templates.set(key, ruleId === solar ? {...template, muhurtaRule: solar} : ruleId === crescent ? {...template, description: "अमावस्या के बाद नवचन्द्र के प्रथम सम्भावित दर्शन का पर्व। चन्द्रमा के दर्शन एवं अर्घ्य देने की परंपरा है।"} : template);
      ruleBindings.push({contentKey: key, ruleId, ruleVersion: identity.ruleVersion, source: ruleId === solar && key === sankrantiContentKey("मकर") ? sources[ruleId] + "; निर्णयसिन्धु अयननिर्णय; दृक् पंचांग मकर संक्रान्ति नियम" : ruleId === solar && key === sankrantiContentKey("कर्क") ? sources[ruleId] + "; धर्मसिन्धु प्रथम परिच्छेद, संक्रान्तिनिर्णय; आरम्भिक रात्रि में केवल संक्रान्ति की तारीख़" : key === maghaGaneshKey ? sources[ruleId] + "; माघ गणेश जयंती: पुरुषार्थचिन्तामणि का अधिक मध्याह्न-व्याप्ति निर्णय; स्थानीय और अलग शहरों के प्रचलित पर्व-दिनों से पुष्ट" : sources[ruleId]});
    }
    inventory.records.push({...identity, mode: "automatic"});
    if (!date) {
      automatic.records.push({...identity, calculationStatus: "unresolved"});
      issues.push({occurrenceId, reason, evidence});
    } else {
      automatic.records.push({...identity, date, selectedDate: date, hinduTithi,
        calculationStatus: "selected", calculationEvidence: JSON.stringify(evidence)});
    }
  }

  for (const c of reviewAnnualPurnima({...annual, dailyPanchang: raw})) {
    if (!c.windows.some(w => belongs(w.date))) continue;
    const month = (c.monthKind === "adhika" ? "अधिक " : "") + c.month;
    const title = month + " पूर्णिमा";
    const evidence = {windows: c.windows, sunriseDates: c.sunriseDates, madhyahnaEnd: c.madhyahnaEnd};
    const common = {cycleId: c.cycleId, firstEvidenceDate: c.firstEvidenceDate, hinduTithi: month + " शुक्ल पूर्णिमा"};
    const generalCard=generalPurnimaCard(month);
    add({...common, ruleId: purnima, key: generalCard.key, date: c.generalDate, reason: c.generalReason,
      evidence: {...evidence, selectionBasis: c.generalReason},
      fallback: generalCard.key===title ? {category: "पूर्णिमा", description: "पूर्णिमा पर स्नान, दान, जप और चंद्र-पूजन की परंपरा है।"} : undefined});
    // Each physical regular Pausha Purnima is independent: a Gregorian year
    // can contain zero, one or two. Keep the same local general Purnima
    // decision, never the previous-day fast or an intercalary cycle.
    if(c.month==="पौष"&&c.monthKind==="regular"){
      add({...common,ruleId:shakambhari,key:"श्री शाकंभरी माता जयंती",date:c.generalDate,reason:c.generalReason,
        evidence:{...evidence,selectionBasis:c.generalReason,observance:"shakambhari-navratri-conclusion"}});
    }
    add({...common, ruleId: fasting, key: title + " व्रत", date: c.fastingDate, reason: c.fastingReason,
      evidence: {...evidence, selectionBasis: c.fastingReason},
      fallback: {category: "व्रत", description: "पूर्णिमा व्रत का दिन पूर्णिमा की तिथि-व्याप्ति के अनुसार निर्धारित होता है।"}});
  }
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(raw));
  const byDate = new Map(days.map(d => [d.date, d]));
  // Restore named calendar cards only; Darsha Shraddha and special rites
  // have their own independent decision pathways.
  const namedMonths=new Map([["माघ","मौनी अमावस्या"],["फाल्गुन","फाल्गुन अमावस्या"],
    ["वैशाख","वैशाख अमावस्या"],["आषाढ़","आषाढ़ अमावस्या"],["श्रावण","श्रावण अमावस्या"],
    ["भाद्रपद","भाद्रपद अमावस्या"],["कार्तिक","कार्तिक अमावस्या"],["मार्गशीर्ष","मार्गशीर्ष अमावस्या"],
    ["अधिक ज्येष्ठ","अधिक ज्येष्ठ अमावस्या"]]);
  const newMoons=reviewTithiWindowCycles(days,months.map(m=>["named-amavasya",m,29]),
    (d,n)=>[Date.parse(d.sunrise),Date.parse(n.sunrise)],"local-day");
  for(const c of newMoons){
    if(!c.windows.some(w=>belongs(w.date))||!["regular","adhika"].includes(c.monthKind))continue;
    const month=(c.monthKind==="adhika"?"अधिक ":"")+c.month,key=namedMonths.get(month);
    if(!key)continue;
    const {date,...decision}=selectNamedAmavasyaCalendar(c,byDate,annual.location);
    add({ruleId:namedAmavasya,key,cycleId:c.windows[0].start+"/"+c.windows.at(-1).end,
      firstEvidenceDate:c.firstEvidenceDate,date,
      hinduTithi:month+" कृष्ण अमावस्या",reason:"named-amavasya-calendar-evidence-unresolved",
      evidence:{windows:c.windows,...decision}});
  }
  const cycles = reviewTithiWindowCycles(days, months.map(m => ["monthly-vinayaka", m, 3]),
    (d, n) => [Date.parse(d.sunrise), Date.parse(n.sunrise)], "local-day");
  for (const c of cycles) {
    if (!c.windows.some(w => belongs(w.date)) || (c.monthKind === "regular" && c.month === "भाद्रपद")) continue;
    const decision = reviewVinayakaCycle(c.windows.map(w => byDate.get(w.date)));
    const prefix = c.monthKind === "adhika" ? "अधिक " : "";
    // The regular Magha cycle already exists in monthly Vinayaka. Restore
    // its specific approved historical card instead of adding a duplicate.
    const maghaGanesh = c.monthKind === "regular" && c.month === "माघ";
    // Approved adhika Jyeshtha 2026 and adhika Chaitra 2029 cards
    // both use Varada Chaturthi with this same Madhyahna rule.
    const named = c.monthKind === "adhika" ? "वरद चतुर्थी" :
      c.monthKind === "regular" ? namedVinayaka.get(c.month) : undefined;
    if(named && sourceTemplates.get(named)?.muhurtaRule!==vinayaka)
      throw Error("Missing named Vinayaka ritual binding: "+named);
    const maghaDecision = maghaGanesh ? selectMaghaGaneshDate(decision,{allowFullAmidPartial:year>=2041&&year<=2050}) : null;
    const date = maghaGanesh ? maghaDecision?.date : selectMonthlyVinayakaDate(decision);
    add({ruleId: vinayaka, firstEvidenceDate: c.firstEvidenceDate, cycleId: c.windows[0].start + "/" + c.windows.at(-1).end,
      key: maghaGanesh ? maghaGaneshKey : named ?? prefix + "विनायक चतुर्थी", hinduTithi: prefix + c.month + " शुक्ल चतुर्थी",
      date,
      reason: maghaGanesh ? "magha-ganesh-jayanti-unresolved-madhyahna" : decision.textualDisagreement ? "vinayaka-textual-precedence-disagreement" : decision.sourceReason ?? decision.reason,
      evidence: {windows: decision.evidence, dharmasindhu: decision.sourceCandidateDate,
        purusharthachintamani: decision.purusharthaCandidateDate, selectionBasis: maghaGanesh ? maghaDecision?.basis : decision.purusharthaReason},
      fallback: maghaGanesh ? undefined : {category: "व्रत", description: "शुक्ल पक्ष की चतुर्थी को भगवान गणेश की पूजा और व्रत किया जाता है।",
        muhurtaRule: vinayaka}});
  }
  // One physical conjunction cycle, one optical calendar occurrence. The
  // current direct scope is offline, not a public approval of a prediction.
  // Actual evening tithi is kept distinct from the traditional Pratipada label.
  const crescentDays=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(crescentRaw));
  const crescentRows=reviewAnnualChandraDarshan({...annual,dailyPanchang:crescentRaw},astronomy);
  const localDate=t=>new Date(Date.parse(t)+330*60000).toISOString().slice(0,10);
  for(let i=0;i<crescentDays.length;i++){
    if(!crescentDays[i].tithis.some(t=>t.index===0))continue;
    const first=i;
    while(i+1<crescentDays.length&&crescentDays[i+1].tithis.some(t=>t.index===0))i++;
    const parts=crescentDays.slice(first,i+1).flatMap(d=>d.tithis.filter(t=>t.index===0));
    const onset=parts[0].startTime,end=parts.at(-1).endTime;
    const firstDate=localDate(onset);
    const candidates=crescentRows.filter(r=>r.firstEvidenceDate===crescentDays[first].date&&
      r.pratipadaBoundary===onset&&["regular","adhika"].includes(r.monthKind));
    const row=candidates.length===1?candidates[0]:null;
    const e=row?.evenings.find(v=>v.date===row.physicalCandidateDate);
    const tithi=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी"][e?.sunsetTithiIndex];
    const date=e?.displayMoonset&&tithi?e.date:null;
    if(!belongs(firstDate)&&!belongs(date))continue;
    const prefix=row?.monthKind==="adhika"?"अधिक ":"";
    const key=prefix?prefix+row.month+" चन्द्र दर्शन":"चन्द्र दर्शन";
    add({ruleId:crescent,cycleId:onset+"/"+end,firstEvidenceDate:firstDate,key,date,
      hinduTithi:date?prefix+row.month+" शुक्ल "+tithi:undefined,
      reason:row?.reason??"complete-crescent-cycle-required",
      evidence:{selectionBasis:"yallop-first-estimated-naked-eye-crescent",predictedVisibility:true,
        newMoon:row?.newMoon,evenings:row?.evenings,displayWindow:date?{start:e.sunset,end:e.displayMoonset}:null,
        actualSunsetTithiIndex:e?.sunsetTithiIndex,publicationReviewRequired:true},
      fallback:{category:"पर्व",description:"अमावस्या के बाद नवचन्द्र के प्रथम सम्भावित दर्शन का पर्व।"}});
  }
  const solarDays=new Map(annual.dailyPanchang.map(day=>[day.date,day]));
  for (const c of reviewAnnualSankranti(annual.dailyPanchang, {fromEphemeris: true})) {
    if (c.rashi === "मीन") continue; // Owned by the permanent single-occurrence rule.
    // Makara's religious observance follows its already calculated daylight
    // punya window, not necessarily the civil date of the physical ingress.
    // Keep other divergent signs held until their own policy is verified.
    const calendarOnly=selectEarlyEveningKarkaCalendar(c,solarDays,annual.location);
    const selected = calendarOnly?.ingressDate ?? (c.ingressDate && c.ritualCandidateDate && c.windows.length &&
      (c.rashi === "मकर" || c.ingressDate === c.ritualCandidateDate) ? c.ritualCandidateDate : null);
    add({ruleId: solar, cycleId: year + "/" + c.index, key: sankrantiContentKey(c.rashi),
      date: selected, hinduTithi: "सूर्य का " + c.rashi + " राशि में प्रवेश",
      reason: c.ritualCandidateDate ? "distinct-ingress-and-punya-day-policy-required" : c.reason,
      evidence: calendarOnly ?? {moment: c.candidates[0]?.moment, ingressDate: c.ingressDate, ritualDate: c.ritualCandidateDate, windows: c.windows}});
  }
  return {scope: "purnima-vinayaka-sankranti", inventory, automatic, ruleBindings,
    catalogue: {templates: [...templates.values()]}, issues, adjacentOccurrences};
}
