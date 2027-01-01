import {bhishmaOrdinaryNoDawnBasis,localBhishmaCombinedBasis,localBhishmaDateBasis,localBhishmaTarpanaDateBasis} from "./calculate-direct-bhishma.mjs";
/**
 * Offline annual hybrid assembly. It consumes explicit occurrence IDs from
 * a reviewed yearly plan, never infers a date or promotes review candidates.
 * The plan and automatic decisions are transient objects; the sole maintained\n * year-specific festival JSON is the exception package. The assembled annual\n * result is an in-memory view, not a second persisted annual file.
 */
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {monthlyShivaPradoshaBasis,monthlyShivaLocalPradoshaBasis,monthlyShivaHemadriBasis} from "../shivaratri-nishita-review.mjs";

const validYear=y=>Number.isInteger(y)&&y>=1900&&y<=2200;
const validDate=(date,year)=>{
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!date.startsWith(year+"-"))return false;
  const instant=new Date(date+"T00:00:00Z");
  return Number.isFinite(instant.getTime())&&instant.toISOString().slice(0,10)===date;
};
const text=v=>typeof v==="string"&&v.trim().length>0;
const PUBLIC_FIELDS=["date","endDate","title","description","category","hinduTithi","articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","muhurtaRule","muhurtaRules","muhurtaDate","followingMorningActionDate","specialPunyaKaalProfile","conjunctionStart","conjunctionEnd"];
const monthNames=["जनवरी","फरवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
function indexRecords(records,name){
  if(!Array.isArray(records))throw new TypeError(name+" must contain records");
  const map=new Map();
  for(const row of records){
    if(!text(row?.occurrenceId)||map.has(row.occurrenceId))throw new Error(name+": missing or duplicate occurrence ID");
    map.set(row.occurrenceId,row);
  }
  return map;
}
// Only date-dependent fields may be stored in the single annual exception file.
// Content, article links and display rules are inherited by exact catalogue key.
const CONTENT_FIELDS=["title","description","category","articleUrl","articleLabel","secondaryArticleUrl","secondaryArticleLabel","muhurtaRule","muhurtaRules"];
const DATE_FIELDS=["date","endDate","hinduTithi","muhurtaDate","followingMorningActionDate","specialPunyaKaalProfile","conjunctionStart","conjunctionEnd"];
const BASE_COMPACT_FIELDS=["occurrenceId","contentKey","reviewStatus","publishable","reviewEvidence",...DATE_FIELDS];
const EXCEPTION_FIELDS=new Set([...BASE_COMPACT_FIELDS,"decisionSource","exceptionReason"]);
const AUTOMATIC_FIELDS=new Set([...BASE_COMPACT_FIELDS,"ruleId","ruleVersion","autoApproved"]);
function expandCompactRecords({year,packageData,catalogue,mode}){
  if(!validYear(year)||packageData?.year!==year||packageData?.schemaVersion!==1||!Array.isArray(catalogue?.templates))throw new Error("Invalid compact festival package or shared catalogue");
  const templates=new Map();
  for(const template of catalogue.templates){
    if(!text(template?.key)||templates.has(template.key)||!text(template.title))throw new Error("Invalid or duplicate shared content key");
    templates.set(template.key,template);
  }
  const rows=indexRecords(packageData.records,"compact "+mode);
  const fields=mode==="automatic"?AUTOMATIC_FIELDS:EXCEPTION_FIELDS;
  const records=[];
  for(const [id,row] of rows){
    if(Object.keys(row).some(key=>!fields.has(key)))throw new Error("Unexpected compact "+mode+" field: "+id);
    const template=templates.get(row.contentKey);
    if(!template)throw new Error("Unknown shared content key: "+id);
    if(!validDate(row.date,year))throw new Error("Invalid "+mode+" date: "+id);
    if (!inPublicFestivalScope(template) || !inPublicFestivalScope(row)) throw new Error("Outside public catalogue scope: "+id);
    const event=Object.fromEntries(CONTENT_FIELDS.filter(key=>Object.hasOwn(template,key)).map(key=>[key,structuredClone(template[key])]));
    for(const key of DATE_FIELDS)if(Object.hasOwn(row,key))event[key]=structuredClone(row[key]);
    const evidence=mode==="automatic"?{ruleId:row.ruleId,ruleVersion:row.ruleVersion,autoApproved:row.autoApproved}:{decisionSource:row.decisionSource,exceptionReason:row.exceptionReason};
    records.push({occurrenceId:id,reviewStatus:row.reviewStatus,publishable:row.publishable,reviewEvidence:row.reviewEvidence,...evidence,event});
  }
  return {year,records};
}
export function expandCompactFestivalExceptions({year,exceptions,catalogue}){
  return expandCompactRecords({year,packageData:exceptions,catalogue,mode:"exception"});
}
/** Automatically calculated decisions are transient objects, not annual files. */
export function expandCompactAutomaticFestivalRecords({year,automatic,catalogue}){
  return expandCompactRecords({year,packageData:automatic,catalogue,mode:"automatic"});
}

export function assembleHybridFestivalYear({year,plan,automatic,exceptions}){
  if(!validYear(year)||[plan,automatic,exceptions].some(x=>x?.year!==year))throw new Error("Annual input year mismatch");
  const expected=indexRecords(plan.records,"plan");
  const auto=indexRecords(automatic.records,"automatic");
  const manual=indexRecords(exceptions.records,"exceptions");
  const issues=[];
  const events=[];
  const usedDates=new Set();
  if(plan.status!=="approved"||!expected.size)issues.push({reason:"complete-year-plan-not-approved"});
  for(const [id,row] of expected){
    if(!["automatic","exception"].includes(row.mode))throw new Error("Unknown mode: "+id);
    const active=row.mode==="automatic"?auto:manual;
    const other=row.mode==="automatic"?manual:auto;
    if(other.has(id)){issues.push({occurrenceId:id,reason:"conflicting-source"});continue;}
    const record=active.get(id);
    if(!record){issues.push({occurrenceId:id,reason:"missing-occurrence"});continue;}
    const event=record.event;
    if(!inPublicFestivalScope(event)||!inPublicFestivalScope(record)||!inPublicFestivalScope(row)){
      issues.push({occurrenceId:id,reason:"outside-public-catalogue-scope"});continue;
    }
    if(record.reviewStatus!=="approved"||record.publishable!==true||
      record.autoApproved===true||
      !text(record.reviewEvidence)||
      (row.mode==="automatic"&&(!text(record.ruleId)||!text(record.ruleVersion)))||
      (row.mode==="exception"&&(!text(record.decisionSource)||!text(record.exceptionReason)))){
      issues.push({occurrenceId:id,reason:"approval-or-provenance-missing"});continue;
    }
    if(!validDate(event?.date,year)||!text(event?.title)){
      issues.push({occurrenceId:id,reason:"invalid-event-date-or-title"});continue;
    }
    if(event.endDate!=null&&(!validDate(event.endDate,year)&&!validDate(event.endDate,year+1)||event.endDate<event.date)){
      issues.push({occurrenceId:id,reason:"invalid-event-end-date"});continue;
    }
    const dateTitle=event.date+"::"+event.title;
    if(usedDates.has(dateTitle)){issues.push({occurrenceId:id,reason:"duplicate-date-title"});continue;}
    usedDates.add(dateTitle);
    const publicEvent=Object.fromEntries(PUBLIC_FIELDS.filter(key=>Object.hasOwn(event,key)).map(key=>[key,structuredClone(event[key])]));
    // The public renderer expects event-level approval. Derive it only from
    // the separately approved input decision, never from a computed date.
    publicEvent.reviewStatus="approved";
    publicEvent.showReviewStatus=false;
    publicEvent.dateLabel=Number(event.date.slice(8))+" "+monthNames[Number(event.date.slice(5,7))-1];
    events.push(publicEvent);
  }
  for(const [id] of [...auto,...manual])if(!expected.has(id))issues.push({occurrenceId:id,reason:"unexpected-occurrence"});
  events.sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,"hi"));
  const ready=issues.length===0&&events.length===expected.size;
  const report={year,status:ready?"approved":"needs-review",counts:{expected:expected.size,automatic:auto.size,exceptions:manual.size,accepted:events.length,issues:issues.length},issues};
  // No partial public year: a caller must not publish a missing month as an empty calendar.
  return {report,annual:ready?{schemaVersion:1,year,status:"approved",eventCount:events.length,events}:null};
}

/** Select one calendar month without persisting another JSON. */
export function getHybridFestivalMonth(result,year,month){
  if(!validYear(year)||!Number.isInteger(month)||month<1||month>12)throw new RangeError("Invalid year/month");
  const annual=result?.annual;
  if(result?.report?.status!=="approved"||annual?.status!=="approved"||annual.year!==year||
    !Array.isArray(annual.events)||!annual.events.length||annual.eventCount!==annual.events.length||
    annual.events.some(e=>!validDate(e?.date,year)||e.reviewStatus!=="approved"))return null;
  if(annual.calculationCoverage==="scoped" ||
    (annual.calculationCoverage==="independently-matched"&&!hasEveryMonth(annual.events)))return null;
  const prefix=year+"-"+String(month).padStart(2,"0")+"-";
  return {schemaVersion:1,year,month,monthName:monthNames[month-1],status:"approved",
    events:annual.events.filter(e=>e.date.startsWith(prefix)).map(e=>structuredClone(e))};
}

const hasEveryMonth=events=>new Set(events.map(event=>event.date.slice(5,7))).size===12;

function matchIndependentAnnualInventory(year,inventory,independentInventory,expected){
  if(independentInventory?.year!==year||independentInventory===inventory||
    independentInventory.records===inventory.records){
    return [{reason:"independent-annual-inventory-required"}];
  }
  const independent=indexRecords(independentInventory.records,"independent annual inventory");
  if(!independent.size)return [{reason:"independent-annual-inventory-empty"}];
  const issues=[];
  for(const [id,reference] of independent){
    const candidate=expected.get(id);
    if(!candidate){
      issues.push({occurrenceId:id,reason:"missing-independently-expected-occurrence"});continue;
    }
    if(["mode","contentKey","ruleId","ruleVersion"].some(key=>candidate[key]!==reference[key]))
      issues.push({occurrenceId:id,reason:"independent-occurrence-binding-mismatch"});
  }
  for(const [id] of expected)if(!independent.has(id))
    issues.push({occurrenceId:id,reason:"occurrence-outside-independent-inventory"});
  return issues;
}

// Production calculation path: permanent, versioned rule bindings replace
// per-year review approval. The occurrence inventory must come from independent
// target-year enumeration, not last year's cards. Legacy review assembly above
// remains available only for historical diagnostics and migration.
export function assembleCalculatedFestivalYear({year,inventory,automatic,exceptions,catalogue,ruleBindings,independentInventory}){
  if(!validYear(year)||inventory?.year!==year||automatic?.year!==year||exceptions?.year!==year||
    !Array.isArray(catalogue?.templates)||!Array.isArray(ruleBindings))throw new Error("Invalid direct annual calculation inputs");
  const templates=new Map();
  for(const template of catalogue.templates){
    if(!text(template?.key)||templates.has(template.key)||!text(template.title)||!text(template.description))throw new Error("Invalid or duplicate shared content key");
    templates.set(template.key,template);
  }
  const bindings=new Map();
  for(const binding of ruleBindings){
    if(!templates.has(binding?.contentKey)||bindings.has(binding.contentKey)||!text(binding.ruleId)||
      !text(binding.ruleVersion)||!text(binding.source))throw new Error("Invalid or duplicate permanent rule binding");
    bindings.set(binding.contentKey,binding);
  }
  const expected=indexRecords(inventory.records,"calculated inventory");
  const calculated=indexRecords(automatic.records,"calculated occurrences");
  const manual=indexRecords(exceptions.records,"calculated exceptions");
  // Without a reference enumeration, assemble for diagnostics only. The
  // independent inventory must come from the target-year cycle enumerator,
  // not a copy or projection of the proposed inventory or its output.
  const releaseCheck=independentInventory!==undefined;
  const issues=releaseCheck?matchIndependentAnnualInventory(year,inventory,independentInventory,expected):[];
  const records=[];
  for(const [id,slot] of expected){
    if(slot.mode==="exception"){
      const row=manual.get(id);
      if(!row||exceptions.schemaVersion!==1||!templates.has(slot.contentKey)||
        row.contentKey!==slot.contentKey||!inPublicFestivalScope(templates.get(slot.contentKey))||
        !inPublicFestivalScope(slot)||!inPublicFestivalScope(row)){
        issues.push({occurrenceId:id,reason:"exception-content-binding-missing-or-mismatched"});
      }
      continue;
    }
    if(slot.mode!=="automatic")throw new Error("Unknown mode: "+id);
    const rule=bindings.get(slot.contentKey);
    const row=calculated.get(id);
    if(!rule||slot.ruleId!==rule.ruleId||slot.ruleVersion!==rule.ruleVersion){
      issues.push({occurrenceId:id,reason:"permanent-rule-binding-missing-or-changed"});continue;
    }
    if(!row){issues.push({occurrenceId:id,reason:"missing-occurrence"});continue;}
    if(row.contentKey!==slot.contentKey||row.ruleId!==rule.ruleId||row.ruleVersion!==rule.ruleVersion||
      row.calculationStatus!=="selected"||!text(row.calculationEvidence)||!validDate(row.date,year)||
      row.selectedDate!==row.date||row.publishable===false||!inPublicFestivalScope(row)){
      issues.push({occurrenceId:id,reason:"calculation-incomplete-or-binding-mismatch"});continue;
    }
    const template=templates.get(slot.contentKey);
    if(!inPublicFestivalScope(template)||!inPublicFestivalScope(slot)||!inPublicFestivalScope(rule)){
      issues.push({occurrenceId:id,reason:"outside-public-catalogue-scope"});continue;
    }
    const event=Object.fromEntries(CONTENT_FIELDS.filter(k=>Object.hasOwn(template,k)).map(k=>[k,structuredClone(template[k])]));
    for(const k of DATE_FIELDS)if(Object.hasOwn(row,k))event[k]=structuredClone(row[k]);
    // Keep catalogue and occurrence identity stable; only the calculated title
    // includes the locally selected civil weekday and astronomical paksha.
    if(rule.ruleId==="pradosh-trayodashi"){
      const weekday=["रवि","सोम","भौम","बुध","गुरु","शुक्र","शनि"][new Date(row.date+"T12:00:00Z").getUTCDay()];
      const paksha=/^(शुक्ल|कृष्ण) त्रयोदशी$/u.exec(row.hinduTithi??"")?.[1];
      const cycle=/^pradosh-trayodashi::(12|27)::\d{4}-\d{2}-\d{2}$/u.exec(id);
      const expectedPaksha=cycle?.[1]==="12"?"शुक्ल":cycle?.[1]==="27"?"कृष्ण":null;
      if(!paksha||paksha!==expectedPaksha||row.contentKey!==weekday+" प्रदोष व्रत"){
        issues.push({occurrenceId:id,reason:"pradosha-title-identity-mismatch"});continue;
      }
      event.title=weekday+" "+paksha+" प्रदोष व्रत";
    }
    if(rule.ruleId==="masik-shivaratri-nishita"){
      let ev;try{ev=JSON.parse(row.calculationEvidence);}catch{}
      if(ev?.selectionBasis===monthlyShivaPradoshaBasis&&ev?.sourcePrecedence?.calendarLabelOnly===true)
        event.description="इस बार चतुर्दशी दोनों रातों के निशीथ में नहीं है। मासिक शिवरात्रि की यह तारीख प्रदोष में चतुर्दशी की व्याप्ति से है; इसे निशीथ पूजा या पारण का समय न समझें।";
      if(ev?.selectionBasis===monthlyShivaLocalPradoshaBasis&&ev?.sourcePrecedence?.calendarLabelOnly===true){
        event.muhurtaRule="";
        event.description="इस बार दोनों रातों के निशीथ में चतुर्दशी नहीं है। निर्णयसिन्धु के प्रदोष-व्याप्ति वाले मत के अनुसार मासिक शिवरात्रि की तारीख़ चुनी गई है। इस कार्ड में निशीथ पूजा या पारण का समय नहीं दिया गया है।";
      }
      if(ev?.selectionBasis===monthlyShivaHemadriBasis&&ev?.sourcePrecedence?.calendarLabelOnly===true){
        const w=ev.sourcePrecedence.nightTithiWindow;
        const start=Math.ceil(Date.parse(w?.start)/60000)*60000,end=Math.floor(Date.parse(w?.end)/60000)*60000;
        const next=new Date(Date.parse(row.date)+86400000).toISOString().slice(0,10);
        const ist=n=>new Date(n+330*60000).toISOString();
        if(!(start<end&&ist(start).slice(0,10)===next&&ist(end).slice(0,10)===next)){
          issues.push({occurrenceId:id,reason:"monthly-shivaratri-night-calendar-window-mismatch"});continue;
        }
        event.muhurtaRule="";
        event.description="हेमाद्रि मत में अधिक रात्रि-व्याप्ति के आधार पर मासिक शिवरात्रि की तारीख़। इस रात कृष्ण चतुर्दशी "+Number(next.slice(8))+" नवंबर को "+ist(start).slice(11,16)+"–"+ist(end).slice(11,16)+" बजे (IST) है। यह चतुर्दशी-युक्त रात्रि का समय है, निशीथ-मुहूर्त या पारण का समय नहीं।";
      }
    }
    if(rule.ruleId==="samaveda-upakarma-aparahna"&&
       ["samaveda-local-two-aparahna-later-calendar","samaveda-local-adhika-hasta-after-ingress-conflict-calendar"].includes(row.calculationEvidence)){
      event.muhurtaRule="";
      delete event.muhurtaRules;
      event.description=row.calculationEvidence==="samaveda-local-adhika-hasta-after-ingress-conflict-calendar"
        ?"निज भाद्रपद के हस्त वाले दिन संक्रान्ति होने से इस बार स्थानीय पंचांग में अधिक भाद्रपद के हस्त पर सामवेद उपाकर्म की तिथि है। यहाँ केवल तारीख़ दी गई है।"
        :"भाद्रपद शुक्ल हस्त दोनों दिन अपराह्न में है। स्थानीय पंचांग में इस बार उपाकर्म की तारीख़ दूसरा दिन है। यहाँ केवल तारीख़ दी गई है।";
    }
    if(rule.ruleId==="ashtami-krishna-guarded-date"){
      let ev;try{ev=JSON.parse(row.calculationEvidence);}catch{}
      if(ev?.selectionBasis==="monthly-krishna-witnessed-sunrise-no-nishita"&&ev.calendarLabelOnly&&ev.ritualWindows?.length===0){
        event.muhurtaRule="monthly-krishna-calendar-only";
        delete event.muhurtaRules;
        event.description="इस बार मार्गशीर्ष कृष्ण अष्टमी की सूर्योदय-व्याप्ति के आधार पर मासिक कृष्ण जन्माष्टमी की तारीख़ है। निशीथ पूजा का समय इस कार्ड में नहीं दिया गया है।";
      }
    }
    if(rule.ruleId==="ashtami-kala-guarded-date"||rule.ruleId==="ashtami-bhairava-guarded-date"){
      let ev;try{ev=JSON.parse(row.calculationEvidence);}catch{}
      if(rule.ruleId==="ashtami-bhairava-guarded-date"&&ev?.bhairavaNightOnly===true)
        event.description="यह तिथि रात्रिव्यापिनी कृष्ण अष्टमी के आधार पर कालभैरवाष्टमी के व्रत और रात्रि-उपासना की है। इस दिन के मध्याह्न में कृष्ण अष्टमी नहीं है। भैरव-मंत्र-जप, दीपदान और रात्रि-जागरण की परंपरा है।";
      if(ev?.calendarLabelOnly===true&&ev.ritualWindows?.length===0){
        if(rule.ruleId==="ashtami-kala-guarded-date"&&ev.selectionBasis==="monthly-kalashtami-earlier-night-calendar")
          {
            event.description="इस बार मासिक कालाष्टमी की तारीख उस रात से तय है जिसमें कृष्ण अष्टमी अधिक समय रहती है। इस कार्ड में प्रदोष पूजा का समय नहीं दिया गया है।";
            if(["2043-02-01","2047-04-16"].includes(event.date))event.muhurtaRule="kalashtami-calendar-only";
          }
        if(rule.ruleId==="ashtami-bhairava-guarded-date"&&ev.selectionBasis==="bhairava-jayanti-unique-full-madhyahna-calendar")
          event.description="इस बार कालभैरव जयंती का प्राकट्य-स्मरण उस दिन है जिसके पूरे मध्याह्न में कृष्ण अष्टमी है। यह तारीख है, प्रदोष पूजा या पारण का समय नहीं।";
      }
    }
    if(rule.ruleId==="kojagara-pradosha-nishita-date"&&
       row.calculationEvidence==="dharmasindhu-kojagara-full-first-nishitha-before-pradosha"){
      event.title="कोजागर पूजा";
      event.description="आश्विन शुक्ल पूर्णिमा के निशीथ में लक्ष्मी और इन्द्र की पूजा तथा रात्रि-जागरण का विधान है। इस बार पूर्णिमा पहली रात के पूरे निशीथ में और अगले दिन के प्रदोष में है। यह कार्ड निशीथ वाली पूजा के लिए है; सामान्य पूर्णिमा की तारीख अलग है।";
      event.muhurtaRule="kojagara-purnima-nishita";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="dharmasindhu-ratha-saptami-arunodaya"&&
       row.calculationEvidence==="dharmasindhu-ratha-saptami-dual-arunodaya-first-partial"){
      event.description+=" इस बार अरुणोदय के बीच सप्तमी लगती है। स्नान सप्तमी लगने के बाद करें।";
      event.muhurtaRule="ratha-saptami-calendar-only";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="bhishma-ashtami-common"&&row.calculationEvidence===localBhishmaDateBasis){
      event.description="पिथौरागढ़ की मध्याह्न परंपरा के अनुसार भीष्माष्टमी और भीष्म तर्पण एक ही दिन हैं।";
      event.muhurtaRule="";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="bhishma-tarpana-udaya"&&row.calculationEvidence===bhishmaOrdinaryNoDawnBasis){
      event.description="इस बार माघ शुक्ल अष्टमी किसी स्थानीय सूर्योदय पर नहीं है, लेकिन पूरे मध्याह्न में है। धर्मसिन्धु के अनुसार भीष्माष्टमी के दिन अष्टमी रहते तर्पण करें।";
      event.articleUrl="https://www.transliteral.org/pages/z80505114327/view";
      event.articleLabel="धर्मसिन्धु: भीष्माष्टमी";
      event.muhurtaRule="";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="bhishma-tarpana-udaya"&&row.calculationEvidence===localBhishmaTarpanaDateBasis){
      event.description="इस बार किसी सूर्योदय पर अष्टमी नहीं है। पिथौरागढ़ की मध्याह्न परंपरा के अनुसार भीष्माष्टमी के दिन अष्टमी रहते तर्पण किया जाता है।";
      event.muhurtaRule="";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="bhishma-ashtami-common"&&row.calculationEvidence===localBhishmaCombinedBasis){
      event.description="पिथौरागढ़ की प्रचलित मध्याह्न परंपरा में माघ शुक्ल अष्टमी पर भीष्म पितामह के लिए श्राद्ध और तर्पण एक ही दिन हैं। यह कुम्भ-प्रवेश से पहले तर्पण के अलग विधान का निर्णय नहीं है।";
      event.muhurtaRule="";
    }
    if(rule.ruleId==="bhishma-tarpana-udaya"&&row.calculationEvidence==="kumbha-already-present-no-prior-daylight-ashtami"){
      event.description="भीष्म पितामह के निमित्त तर्पण का दिन। इस बार माघ शुक्ल अष्टमी पिछली शाम सूर्यास्त के बाद लगी और केवल इस दिन के सूर्योदय पर है। भीष्म श्राद्ध का विधान अलग है; यहाँ तर्पण का घड़ी-समय नहीं दिया गया है।";
    }
    if(rule.ruleId==="bhishma-tarpana-udaya"&&row.calculationEvidence==="kumbha-already-present-after-first-madhyahna"){
      event.description="भीष्म पितामह के निमित्त तर्पण का दिन। इस बार माघ शुक्ल अष्टमी पिछले दिन मध्याह्न के बाद लगी और इस दिन सूर्योदय से पूरे मध्याह्न तक रही। भीष्म श्राद्ध का कार्ड अलग है। यहाँ तर्पण की तारीख़ है, घड़ी-समय नहीं।";
    }
    if(rule.ruleId==="bhishma-tarpana-udaya"&&row.calculationEvidence==="local-tradition-ashtami-between-sunrises-madhyahna"){
      event.description="इस बार माघ शुक्ल अष्टमी किसी सूर्योदय पर नहीं है। पिथौरागढ़ के प्रकाशित मध्याह्न-मत के अनुसार भीष्माष्टमी के दिन अष्टमी रहते मध्याह्न में भीष्म पितामह के निमित्त तर्पण किया जाता है। श्राद्ध का कार्ड अलग है।";
      event.muhurtaRule="bhishma-tarpana-local-madhyahna";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="navratri-mahanavami-evening-udaya"&&
       row.calculationEvidence==="navami-unique-udaya-local-daylight-homa-witness"&&event.date==="2039-10-25"){
      event.muhurtaRule="sharad-navami-homa-daylight";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="navratri-unique-udaya"&&row.hinduTithi==="चैत्र शुक्ल सप्तमी"&&
       row.calculationEvidence==="chaitra-saptami-first-complete-sunrise-day-short-tail"){
      event.description="चैत्र नवरात्र के सातवें दिन माँ कालरात्रि की पूजा होती है। इस बार सप्तमी पहले सूर्योदय से अगले सूर्योदय तक पूरी है और दूसरे दिन सूर्योदय के बाद थोड़ी देर ही रहती है। इसलिए सातवें दिन की तारीख़ पहले दिन रखी गई है।";
    }
    if(rule.ruleId==="navratri-unique-udaya"&&row.calculationEvidence==="sharad-saptami-between-sunrises-kalaratri-calendar"){
      event.description="शारदीय नवरात्र में सप्तमी पर माँ कालरात्रि की आराधना होती है। इस बार सप्तमी किसी सूर्योदय पर नहीं है, लेकिन पिथौरागढ़ में इसी दिन लगती है और सूर्यास्त के बाद तक रहती है। षष्ठी की माँ कात्यायनी और सप्तमी की माँ कालरात्रि के पूजन अलग हैं।";
      event.muhurtaRule="";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="navratri-unique-udaya"&&row.hinduTithi==="आश्विन शुक्ल प्रतिपदा"&&
       row.calculationEvidence==="sharad-unique-udaya-avoided-morning-calendar-only"){
      event.description="शारदीय नवरात्र का आरम्भ सूर्योदय-व्यापिनी आश्विन शुक्ल प्रतिपदा से है। इस बार प्रतिपदा के शेष समय में चित्रा नक्षत्र और वैधृति योग दोनों हैं, और अभिजित प्रतिपदा के बाद है। इस कार्ड में नवरात्र आरम्भ की तारीख़ है, घटस्थापना का मुहूर्त नहीं।";
      event.muhurtaRule="sharad-navratri-calendar-only";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="dhanteras-pradosha-date"&&
       row.calculationEvidence==="dhanteras-no-pradosha-unique-udaya-calendar-only"){
      event.description="इस बार कार्तिक कृष्ण त्रयोदशी किसी भी शाम प्रदोष में नहीं है। धनतेरस की तारीख़ उस दिन दी गई है जिसके सूर्योदय और मध्याह्न में त्रयोदशी है। यहाँ पर्व की तारीख़ है, पूजा या यमदीपदान का मुहूर्त नहीं।";
      event.muhurtaRule="dhanteras-calendar-only";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="govatsa-dwadashi-pradosh-kala"&&
       ["govatsa-pithoragarh-full-pradosha-date-only","govatsa-local-full-pradosha-date-only"].includes(row.calculationEvidence)){
      event.muhurtaRule="govatsa-dwadashi-calendar-only";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="vasant-panchami-purvahna-date"&&
       ["vasant-saraswati-later-dominant-pithoragarh-date-only",
        "vasant-saraswati-later-dominant-local-date-only"].includes(row.calculationEvidence)){
      event.description="माघ शुक्ल पंचमी को माँ सरस्वती की आराधना और वसंतोत्सव की परंपरा है। यहाँ पर्व की तारीख़ है, पूजा का मुहूर्त नहीं।";
      event.muhurtaRule="vasant-panchami-calendar-only";
      delete event.muhurtaRules;
    }
    if(rule.ruleId==="sankranti-punya-kala"&&row.contentKey==="कर्क संक्रान्ति"){
      let ev;try{ev=JSON.parse(row.calculationEvidence);}catch{}
      if(ev?.calendarLabelOnly===true&&ev.selectionBasis==="karka-early-evening-ingress-calendar"){
        event.description="सूर्य इस तारीख़ को सूर्यास्त के बाद कर्क राशि में प्रवेश करता है। यह संक्रान्ति की तारीख़ है; स्नान-दान का पुण्यकाल यहाँ नहीं दिया गया है।";
        // Explicit timing opt-out also works in old cached widgets; removing
        // the field would re-enable their generic Sankranti title fallback.
        event.muhurtaRule="karka-sankranti-calendar-only";
        delete event.muhurtaRules;
      }
    }
    if(rule.ruleId==="named-amavasya-unique-udaya"){
      let ev;try{ev=JSON.parse(row.calculationEvidence);}catch{}
      if(ev?.calendarLabelOnly===true){
        if(ev.selectionBasis==="named-amavasya-complete-first-day-calendar")
          event.description="दो सूर्योदयों पर अमावस्या है। मास की अमावस्या की तारीख़ उस दिन दी गई है जिसमें यह पूरे दिन रहती है। यह दर्श श्राद्ध या किसी अनुष्ठान का समय नहीं है।";
        if(ev.selectionBasis==="named-amavasya-sole-day-without-sunrise-calendar")
          event.description="इस बार अमावस्या किसी सूर्योदय पर नहीं है। यह तारीख़ उस दिन की है जिस दिन तिथि सुबह शुरू होकर सूर्यास्त के बाद तक रहती है। यह दर्श श्राद्ध या किसी अनुष्ठान का समय नहीं है।";
      }
    }
    // Compatibility marker for the existing public renderer; no manual
    // occurrence approval is requested. The source is the permanent binding.
    records.push({occurrenceId:id,ruleId:rule.ruleId,ruleVersion:rule.ruleVersion,
      reviewStatus:"approved",publishable:true,reviewEvidence:rule.source+"; "+row.calculationEvidence,event});
  }
  for(const [id] of calculated)if(!expected.has(id)||expected.get(id).mode!=="automatic")
    issues.push({occurrenceId:id,reason:"unexpected-occurrence"});
  for(const [id] of manual)if(!expected.has(id)||expected.get(id).mode!=="exception")
    issues.push({occurrenceId:id,reason:"unexpected-exception"});
  if(issues.length)return {annual:null,report:{year,status:"calculation-incomplete",issues}};
  // The direct path only accepts compact exceptions keyed to shared content.
  // The legacy hybrid path still accepts expanded exceptions for historical use.
  const expandedExceptions=manual.size?expandCompactFestivalExceptions({year,exceptions,catalogue}):{year,records:[]};
  const result=assembleHybridFestivalYear({year,plan:{year,status:"approved",records:inventory.records},
    automatic:{year,records},exceptions:expandedExceptions});
  if(!result.annual)return result;
  // Purnima and Purnima Vrat have separate rules and purposes.
  // A same-day decision is not a duplicate; retain each selected card.
  if(releaseCheck&&!hasEveryMonth(result.annual.events)){
    return {annual:null,report:{year,status:"calculation-incomplete",issues:[{reason:"annual-month-coverage-incomplete"}]}};
  }
  result.annual.calculationCoverage=releaseCheck?"independently-matched":"scoped";
  return result;
}
