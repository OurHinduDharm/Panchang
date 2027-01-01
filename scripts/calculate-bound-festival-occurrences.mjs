/**
 * Produce the occurrence inventory and decisions for this batch of settled
 * rules. The results are inputs to assembleCalculatedFestivalYear.
 */
import {resolveAnnualYamaDvitiya} from "../festival-rule-engine.mjs";
import {inPublicFestivalScope} from "../festival-public-scope.mjs";
import {assembleCalculatedFestivalYear} from "./assemble-hybrid-festival-year.mjs";
import {GOVATSA_RULE_ID, reviewAnnualKarakaChaturthi, reviewExistingNightRituals, selectGovatsaPradoshaDay} from "./annual-existing-ritual-evidence.mjs";
import {reviewAnnualShraddha, selectPurnimaShraddhaAparahna, selectSarvapitriAparahna} from "./annual-shraddha-evidence.mjs";
import {seasonalFestivalRules,majorFestivalRules,ordinaryHouseholdRites,ordinaryCatalogueRestorations,kalkiJayanti,chaitraMahagauri,hasChaitraMahagauriDateOnlyScope,hasChaitraMahagauriEveningScope,hasChaitraMahagauriPreDawnScope,prepareMajorFestivalContext} from "./permanent-seasonal-festival-rules.mjs";
import {assembleDirectShravanaWeekdays, calculateDirectShravanaWeekdays, enumerateShravanaWeekdayInventory} from "./calculate-direct-shravana-weekdays.mjs";

function mahalayaDeathTithiRule(tithi, index) {
  return {
    contentKey: tithi + " श्राद्ध",
    ruleId: "dharmasindhu-mahalaya-darsha-aparahna",
    ruleVersion: "1",
    source: "धर्मसिन्धु, मृततिथौ सकृन्महालय और दर्श-निर्णय; research/pitri-paksha-aparahna.md",
    hinduTithi: "आश्विन कृष्ण " + tithi,
    calculate({mahalaya}) {
      const cycles = mahalaya.tithis.filter(cycle => cycle.index === index && cycle.monthKind !== "adhika" &&
        (!mahalaya.bharani.completeRegularPaksha || cycle.mahalayaPakshaMember === true));
      const cycle = cycles.length === 1 && cycles[0].monthKind === "regular" ? cycles[0] : null;
      return {date: cycle?.selectedDate, evidence: cycle?.reason};
    }
  };
}

const rules = [
  {
    contentKey: "भाई दूज",
    ruleId: "dharmasindhu-yama-dvitiya",
    ruleVersion: "1",
    source: "धर्मसिन्धु, कार्तिक कृत्य, यमद्वितीया; research/yama-dvitiya-annual-rule.md",
    hinduTithi: "कार्तिक शुक्ल द्वितीया",
    calculate({dailyPanchang}) {
      const result = resolveAnnualYamaDvitiya(dailyPanchang);
      return {date: result.selectedDate, evidence: "Regular Kartika Dvitiya; local Aparahna precedence"};
    }
  },
  {
    contentKey: "गोवत्स द्वादशी व्रत",
    ruleId: GOVATSA_RULE_ID,
    ruleVersion: "1",
    source: "कार्तिक कृष्ण गोवत्स प्रदोष निर्णय; data/references/ohd-dwadashi-2030-review.json; PR #702",
    hinduTithi: "कार्तिक कृष्ण द्वादशी",
    calculate({year,dailyPanchang,location}) {
      const [profile] = reviewExistingNightRituals(dailyPanchang, GOVATSA_RULE_ID);
      const date=selectGovatsaPradoshaDay(profile.occurrences);
      if(date)return {date,evidence:"Unique local Pradosha window in regular Kartika"};
      if(![2042,2043,2049].includes(year))return {};
      const canonical=location?.latitude===29.5828&&location?.longitude===80.2182&&location?.elevation===1650;
      const cycles=profile.occurrences.filter(c=>c.monthKind!=="adhika");
      if(cycles.length!==1||cycles[0].monthKind!=="regular")return {};
      const {windows}=cycles[0],ms=Date.parse,m=60000;
      if(windows.length!==2||ms(windows[1].date)-ms(windows[0].date)!==86400000)return {};
      const spans=windows.map(w=>{
        const i=dailyPanchang.findIndex(d=>d.date===w.date);
        const set=ms(dailyPanchang[i]?.sunset),rise=ms(dailyPanchang[i+1]?.sunrise);
        const len=(rise-set)/5,start=ms(w.start),end=ms(w.end);
        return {date:w.date,start,end,set,rise,len,overlap:Math.min(set+len,end)-Math.max(set,start)};
      });
      const [a,b]=spans;
      if(!spans.every(v=>v.set<v.rise&&v.overlap>m)||a.end!==a.rise)return {};
      // One evening has the whole local Pradosha. The other does not.
      // Preserve the canonical witness path; do not settle dual-partial evenings.
      const full=v=>v.start===v.set&&v.end>=v.set+v.len+m;
      const partial=v=>v.overlap<(canonical?v.len/2:v.len)-m;
      const match=full(a)&&partial(b)&&b.start===b.set?a:
        full(b)&&partial(a)&&a.start>a.set+m?b:null;
      return match?{date:match.date,evidence:canonical
        ?"govatsa-pithoragarh-full-pradosha-date-only":"govatsa-local-full-pradosha-date-only"}:{};
    }
  },
  {
    contentKey: "करवा चौथ",
    ruleId: "karaka-chaturthi-moonrise",
    ruleVersion: "1",
    source: "धर्मसिन्धु, करकचतुर्थी; research/manvadi-release-2026-2031.md; PR #701",
    hinduTithi: "कार्तिक कृष्ण चतुर्थी",
    calculate({dailyPanchang}) {
      const cycles = reviewAnnualKarakaChaturthi(dailyPanchang).filter(row => row.monthKind !== "adhika");
      const cycle = cycles.length === 1 && cycles[0].monthKind === "regular" ? cycles[0] : null;
      return {date: cycle?.selectedDate, evidence: cycle?.reason};
    }
  },
  {
    contentKey: "महा भरणी श्राद्ध",
    ruleId: "dharmasindhu-bharani-aparahna",
    ruleVersion: "1",
    source: "धर्मसिन्धु, महालय और श्राद्धे भरण्यादि नक्षत्र; research/pitri-paksha-aparahna.md",
    hinduTithi: "आश्विन कृष्ण पक्ष — भरणी नक्षत्र",
    calculate({mahalaya}) {
      return {date: mahalaya.bharani.selectedDate, evidence: mahalaya.bharani.reason};
    }
  },
  {
    contentKey: "सर्वपितृ अमावस्या",
    ruleId: "dharmasindhu-mahalaya-darsha-amavasya-aparahna",
    ruleVersion: "1",
    source: "धर्मसिन्धु, अथ महालय और दर्श-निर्णय; research/pitri-paksha-aparahna.md",
    hinduTithi: "आश्विन कृष्ण अमावस्या",
    calculate({mahalaya}) {
      const cycle = selectSarvapitriAparahna(mahalaya);
      return {date: cycle?.ritualCandidateDate, evidence: cycle?.reason};
    }
  },
  mahalayaDeathTithiRule("चतुर्थी", 18),
  mahalayaDeathTithiRule("पंचमी", 19),
  mahalayaDeathTithiRule("एकादशी", 25),
  mahalayaDeathTithiRule("द्वादशी", 26),
  mahalayaDeathTithiRule("त्रयोदशी", 27)
];

function hasCompleteCalendar(year, days) {
  const start = Date.UTC(year, 0, 1);
  const dayMs = 86400000;
  if (!Array.isArray(days) || days.length !== (Date.UTC(year + 1, 0, 1) - start) / dayMs) return false;
  for (const [index, day] of days.entries()) {
    if (day?.date !== new Date(start + index * dayMs).toISOString().slice(0, 10)) return false;
  }
  return true;
}

function calculateFestivalOccurrences(input, bindings, prepare) {
  const {year, dailyPanchang, catalogue} = input;
  if (!Number.isInteger(year) || year < 1900 || year > 2200 || !Array.isArray(catalogue?.templates)) {
    throw new Error("A supported year and shared festival catalogue are required");
  }
  if (!hasCompleteCalendar(year, dailyPanchang)) {
    throw new Error("A complete, consecutive target-year Panchanga is required");
  }
  const keys = bindings.map(binding => binding.contentKey);
  if (new Set(keys).size !== keys.length) {
    throw new Error("Duplicate permanent festival content binding");
  }
  const context = prepare(input);
  const inventory = {year, records: []};
  const automatic = {year, records: []};
  const ruleBindings = [];
  const boundTemplates = [];
  for (const {contentKey, title = contentKey, ruleId, ruleVersion, source, hinduTithi, calculate} of bindings) {
    const templates = catalogue.templates.filter(template => template?.key === contentKey);
    if (templates.length !== 1 || templates[0].title !== title ||
        typeof templates[0].description !== "string" || !templates[0].description.trim() ||
        !inPublicFestivalScope(templates[0])) {
      throw new Error("Missing or changed festival content: " + contentKey);
    }
    // The approved 2026 Nag Panchami card includes a second article.
    // Preserve that link in the one existing annual card, not a duplicate.
    const template=templates[0];
    const nagAlias=contentKey==="नाग पंचमी"?catalogue.templates.find(t=>t.key==="नाग पंचमी नाग पंचमी व्रत"):null;
    const restoredNag=nagAlias&&nagAlias.title==="नाग पंचमी / नाग पंचमी व्रत"&&
      nagAlias.articleUrl===template.articleUrl&&nagAlias.secondaryArticleUrl&&nagAlias.secondaryArticleLabel;
    boundTemplates.push(restoredNag?{...template,secondaryArticleUrl:nagAlias.secondaryArticleUrl,
      secondaryArticleLabel:nagAlias.secondaryArticleLabel}:template);
    // Each binding describes one annual occurrence. Retain its
    // inventory entry even if the tithi or ritual-window evidence is missing.
    const occurrenceId = [year, ruleId, contentKey].join(":");
    const identity = {occurrenceId, contentKey, ruleId, ruleVersion};
    ruleBindings.push({contentKey, ruleId, ruleVersion, source});
    inventory.records.push({...identity, mode: "automatic"});
    const {date, evidence, hinduTithi: selectedTithi, conjunction} = calculate(context);
    if(evidence==="vamana-prakatya-2034-local-conjunction-witness"){
      const time=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit"});
      const [start,end]=conjunction.map(ms=>time.format(new Date(Math.round(ms/60000)*60000)));
      boundTemplates[boundTemplates.length-1]={...template,muhurtaRule:"",
        description:"पिथौरागढ़ में भाद्रपद शुक्ल द्वादशी और श्रवण नक्षत्र का संयोग लगभग "+start+"–"+end+" बजे (IST)।"};
    }
    if(evidence==="vamana-prakatya-2044-local-shravana-madhyahna")
      boundTemplates[boundTemplates.length-1]={...template,muhurtaRule:""};
    automatic.records.push(date
      ? {...identity, date, selectedDate: date, hinduTithi: selectedTithi ?? hinduTithi, calculationStatus: "selected", calculationEvidence: evidence}
      : {...identity, calculationStatus: "unresolved"});
  }
  return {year, inventory, automatic, ruleBindings, catalogue: {...catalogue, templates: boundTemplates}};
}


export function calculateBoundFestivalOccurrences(input) {
  return calculateFestivalOccurrences(input, rules, ({dailyPanchang}) => ({
    dailyPanchang, mahalaya: reviewAnnualShraddha({dailyPanchang})
  }));
}

export function calculateSeasonalFestivalOccurrences(input) {
  return calculateFestivalOccurrences(input, seasonalFestivalRules, context => context);
}

// Keep this scoped result separate from the complete-year shape used by
// the public monthly reader.
function assembleFestivalBatch(input) {
  const {year} = input;
  const {annual, report} = assembleCalculatedFestivalYear({
    ...input, exceptions: {year, schemaVersion: 1, records: []}
  });
  return {events: annual?.events ?? null, report};
}

export function assembleBoundFestivalBatch(input) {
  return assembleFestivalBatch(calculateBoundFestivalOccurrences(input));
}

export function assembleSeasonalFestivalBatch(input) {
  return assembleFestivalBatch(calculateSeasonalFestivalOccurrences(input));
}

/**
 * Unified scoped calculation of the currently wired annual single-occurrence
 * rules. Manvadi and other recurring rules need independent multi-slot
 * enumeration and are intentionally not inferred from this batch.
 */
export function calculatePermanentFestivalOccurrences(input) {
  return calculateFestivalOccurrences(input, [...rules, ...seasonalFestivalRules], context => ({
    ...context, mahalaya: reviewAnnualShraddha({dailyPanchang: context.dailyPanchang,location:context.location??context.provenance?.location})
  }));
}

/** A diagnostic inventory, not a claim of complete annual coverage. */
export function auditPermanentFestivalCoverage(input) {
  const result = calculatePermanentFestivalOccurrences(input);
  const bound = new Set(result.ruleBindings.map(row => row.contentKey));
  const selected = result.automatic.records.filter(row => row.calculationStatus === "selected");
  const unresolved = result.automatic.records.filter(row => row.calculationStatus === "unresolved");
  return {
    year: result.year,
    scope: "wired-single-occurrence-rules",
    completeYear: false,
    publishable: false,
    counts: {expected: result.inventory.records.length, selected: selected.length, unresolved: unresolved.length},
    selected: selected.map(row => ({contentKey: row.contentKey, ruleId: row.ruleId, date: row.selectedDate})),
    unresolved: unresolved.map(row => ({contentKey: row.contentKey, ruleId: row.ruleId})),
    catalogueKeysOutsideBatch: input.catalogue.templates.filter(template =>
      inPublicFestivalScope(template) && !bound.has(template.key)).map(template => template.key)
  };
}

export function assemblePermanentFestivalBatch(input) {
  return assembleFestivalBatch(calculatePermanentFestivalOccurrences(input));
}


/**
 * The remaining ordinary Mahalaya death-tithi rules use the same settled
 * Aparahna selector as the five existing bindings. These eight standalone
 * content identities were already rendered by the unified draft using
 * Chaturthi's shared wording pattern, not copied composite-card descriptions.
 * Keep the historical catalogue unchanged; derive only the missing exact
 * standalone templates, never override an existing one.
 */
const additionalMahalayaRules = [
  ["प्रतिपदा", 15], ["द्वितीया", 16], ["तृतीया", 17], ["षष्ठी", 20],
  ["सप्तमी", 21], ["अष्टमी", 22], ["नवमी", 23], ["दशमी", 24]
].map(([tithi, index]) => mahalayaDeathTithiRule(tithi, index));

function withAdditionalMahalayaContent(catalogue) {
  if (!Array.isArray(catalogue?.templates)) throw new Error("Shared festival catalogue required");
  const base = catalogue.templates.filter(t => t?.key === "चतुर्थी श्राद्ध");
  if (base.length !== 1 || base[0].title !== "चतुर्थी श्राद्ध" ||
      !inPublicFestivalScope(base[0]) || typeof base[0].description !== "string" ||
      !base[0].description.trim()) throw new Error("Missing verified Mahalaya content pattern");
  const templates = [...catalogue.templates];
  for (const rule of additionalMahalayaRules) {
    if (templates.some(t => t.key === rule.contentKey)) continue;
    const tithi = rule.contentKey.slice(0, -" श्राद्ध".length);
    templates.push({
      key: rule.contentKey, title: rule.contentKey, category: base[0].category,
      description: "पितृपक्ष की आश्विन कृष्ण " + tithi + " पर जिन पितरों का निधन " +
        tithi + " तिथि को हुआ हो, उनके निमित्त श्राद्ध, तर्पण और दान किया जाता है।"
    });
  }
  return {...catalogue, templates};
}

export function calculateAdditionalMahalayaOccurrences(input) {
  return calculateFestivalOccurrences({...input, catalogue: withAdditionalMahalayaContent(input.catalogue)},
    additionalMahalayaRules, ({dailyPanchang}) => ({
      dailyPanchang, mahalaya: reviewAnnualShraddha({dailyPanchang})
    }));
}

// Settled one-per-year contracts. Ordinal Shravana weekdays have a separate
// physical-week enumerator, including the first Monday.
const purnimaShraddha = {
  contentKey:"पूर्णिमा श्राद्ध",
  ruleId:"proshthapadi-purnima-shraddha-aparahna",
  ruleVersion:"1",
  source:"निर्णयसिन्धु, महालयप्रकरण; धर्मसिन्धु, पार्वण श्राद्ध का अपराह्ण निर्णय",
  hinduTithi:"भाद्रपद शुक्ल पूर्णिमा",
  calculate({mahalaya}) {
    const row=selectPurnimaShraddhaAparahna(mahalaya);
    return {date:row?.ritualCandidateDate,evidence:row?.reason};
  }
};

function withPurnimaShraddhaContent(catalogue) {
  if (catalogue.templates.some(t=>t.key===purnimaShraddha.contentKey)) return catalogue;
  const shared=catalogue.templates.find(t=>t.key==="चतुर्थी श्राद्ध");
  return {...catalogue,templates:[...catalogue.templates,{
    key:purnimaShraddha.contentKey,title:purnimaShraddha.contentKey,category:"श्राद्ध",
    description:"भाद्रपद शुक्ल पूर्णिमा का प्रौष्ठपदी श्राद्ध पितृपक्ष की कृष्ण प्रतिपदा से पहले होता है। इस दिन पितरों के निमित्त श्राद्ध और तर्पण की परंपरा है।",
    articleUrl:shared?.articleUrl,articleLabel:shared?.articleLabel,
    secondaryArticleUrl:shared?.secondaryArticleUrl,secondaryArticleLabel:shared?.secondaryArticleLabel
  }]};
}

const maghaShraddha = {
  contentKey:"मघा श्राद्ध",
  ruleId:"magha-shraddha-nakshatra-aparahna",
  ruleVersion:"1",
  source:"निर्णयसिन्धु, त्रयोदशीश्राद्धम्; पितृपक्ष में मघा नक्षत्र का अपराह्ण",
  hinduTithi:"आश्विन कृष्ण मघा नक्षत्र",
  calculate({mahalaya}) {
    return {date:mahalaya.magha.selectedDate,evidence:mahalaya.magha.reason};
  }
};

function withMaghaShraddhaContent(catalogue) {
  if (catalogue.templates.some(t=>t.key===maghaShraddha.contentKey)) return catalogue;
  const shared=catalogue.templates.find(t=>t.key==="चतुर्थी श्राद्ध");
  return {...catalogue,templates:[...catalogue.templates,{
    key:maghaShraddha.contentKey,title:maghaShraddha.contentKey,category:"श्राद्ध",
    description:"पितृपक्ष में अपराह्ण-व्यापिनी मघा नक्षत्र पर पितरों के निमित्त मघा श्राद्ध किया जाता है। इसका दिन नक्षत्र से तय होता है, किसी एक तिथि से नहीं।",
    articleUrl:shared?.articleUrl,articleLabel:shared?.articleLabel,
    secondaryArticleUrl:shared?.secondaryArticleUrl,secondaryArticleLabel:shared?.secondaryArticleLabel
  }]};
}

const chaturdashiShraddha = {
  contentKey:"चतुर्दशी श्राद्ध",
  ruleId:"dharmasindhu-chaturdashi-shraddha-aparahna",
  ruleVersion:"2",
  source:"धर्मसिन्धु, चतुर्दशीश्राद्ध; https://www.transliteral.org/pages/z80503222830/view",
  hinduTithi:"आश्विन कृष्ण चतुर्दशी",
  calculate({mahalaya}) {
    return {date:mahalaya.chaturdashi.selectedDate,evidence:mahalaya.chaturdashi.reason};
  }
};

function withChaturdashiShraddhaContent(catalogue) {
  if (catalogue.templates.some(t=>t.key===chaturdashiShraddha.contentKey)) return catalogue;
  return {...catalogue,templates:[...catalogue.templates,{
    key:chaturdashiShraddha.contentKey,title:chaturdashiShraddha.contentKey,category:"श्राद्ध",
    description:"पितृपक्ष की अपराह्ण-व्यापिनी कृष्ण चतुर्दशी पर शस्त्रादि से दुर्मरण पाए पितरों के निमित्त यह विशेष श्राद्ध है। केवल चतुर्दशी तिथि को निधन होने से यह विशेष विधान लागू नहीं होता।",
    articleUrl:"https://www.transliteral.org/pages/z80503222830/view",
    articleLabel:"धर्मसिन्धु में चतुर्दशी श्राद्ध का विधान",
    secondaryArticleUrl:"https://whm.cdsharma.in/dharma-nirnay?g=ns&p=19&t=path",
    secondaryArticleLabel:"निर्णयसिन्धु का महालय प्रकरण"
  }]};
}

const permanentRules = [...rules, ...seasonalFestivalRules, ...additionalMahalayaRules, purnimaShraddha, maghaShraddha, chaturdashiShraddha];
export function enumeratePermanentAnnualSlots(year) {
  return permanentRules.filter(rule => rule.contentKey !== "प्रथम श्रावण सोमवार")
    .map(({ruleId, ruleVersion, contentKey}) => ({occurrenceId: [year, ruleId, contentKey].join(":"),
      ruleId, ruleVersion, contentKey}));
}

/** Scoped direct assembly of annual bindings, not a full year. */
export function calculateExtendedPermanentFestivalOccurrences(input) {
  const catalogue = withChaturdashiShraddhaContent(withMaghaShraddhaContent(
    withPurnimaShraddhaContent(withAdditionalMahalayaContent(input.catalogue))));
  const result=calculateFestivalOccurrences({...input, catalogue},
    permanentRules, context => ({
      ...context, mahalaya: reviewAnnualShraddha({dailyPanchang: context.dailyPanchang,location:context.location??context.provenance?.location})
    }));
  if(result.automatic.records.some(r=>r.calculationEvidence==="pratipada-pithoragarh-no-aparahna-calendar-only")){
    result.catalogue={...result.catalogue,templates:result.catalogue.templates.map(t=>{
      if(t.key!=="प्रतिपदा श्राद्ध")return t;
      const {muhurtaRules:unused,...template}=t;
      return {...template,muhurtaRule:"",description:"पितृपक्ष में प्रतिपदा तिथि पर दिवंगत पितरों के निमित्त श्राद्ध और तर्पण की परंपरा है। यहाँ केवल पंचांग की तारीख़ दी गई है, श्राद्ध का मुहूर्त नहीं।"};
    })};
  }
  if(result.automatic.records.some(r=>r.calculationEvidence==="chaturdashi-sayahna-calendar-only")){
    result.catalogue={...result.catalogue,templates:result.catalogue.templates.map(t=>t.key===chaturdashiShraddha.contentKey?
      {...t,muhurtaRule:"",description:"पितृपक्ष में शस्त्रादि से दुर्मरण पाए पितरों के निमित्त चतुर्दशी श्राद्ध की पंचांग-तारीख़। इस स्थान पर दोनों दिन अपराह्ण में चतुर्दशी नहीं है, इसलिए यहाँ श्राद्ध का मुहूर्त नहीं दिया गया है।"}:t)};
  }
  return result;
}

export function assembleExtendedPermanentFestivalBatch(input) {
  return assembleFestivalBatch(calculateExtendedPermanentFestivalOccurrences(input));
}

/** Composition for the next annual stage; this remains a scoped batch. */
export function calculateExtendedPermanentWithShravana(input) {
  const ordinary = calculateExtendedPermanentFestivalOccurrences(input);
  const reference = enumerateShravanaWeekdayInventory(input);
  const shravana = reference && calculateDirectShravanaWeekdays(input);
  const check = assembleDirectShravanaWeekdays(input, shravana);
  if (!check.events) return {calculation: null, report: check.report};
  const firstMonday = "प्रथम श्रावण सोमवार";
  const old = ordinary.automatic.records.find(row => row.contentKey === firstMonday);
  const replacement = shravana.automatic.records.find(row => row.contentKey === firstMonday);
  if (old?.occurrenceId !== replacement?.occurrenceId || old?.date !== replacement?.date ||
      old?.ruleId !== replacement?.ruleId || old?.ruleVersion !== replacement?.ruleVersion)
    throw new Error("Existing permanent first Shravana Monday disagrees with the weekday batch");
  const other = rows => rows.filter(row => row.contentKey !== firstMonday);
  return {calculation: {
    ...ordinary,
    inventory: {year: input.year, records: [...other(ordinary.inventory.records), ...shravana.inventory.records]},
    automatic: {year: input.year, records: [...other(ordinary.automatic.records), ...shravana.automatic.records]},
    ruleBindings: [...other(ordinary.ruleBindings), ...shravana.ruleBindings],
    catalogue: {...ordinary.catalogue, templates: [
      ...ordinary.catalogue.templates.filter(template => template.key !== firstMonday), ...shravana.catalogue.templates
    ]}
  }, shravanaIndependentInventory: reference};
}

export function calculateMajorFestivalOccurrences(input) {
  const decade=input.year>=2041&&input.year<=2050;
  const householdScope=input.year>=2031&&input.year<=2050;
  const mahagauri2040=input.year===2040;
  const mahagauri=mahagauri2040||hasChaitraMahagauriDateOnlyScope(input.year,input.provenance?.location);
  const mahagauriEvening=hasChaitraMahagauriEveningScope(input.year,input.provenance?.location);
  // The existing Smarta Rama card is article-only. Preserve its original
  // link and exact identity; supply a short description in the transient
  // calculation template only. Do not relax other content validation.
  const catalogue = {...input.catalogue, templates: input.catalogue.templates.map(row =>
    mahagauri&&row.key===chaitraMahagauri.contentKey
      ? {...row,title:chaitraMahagauri.title,muhurtaRule:mahagauri2040?"sandhi-puja":"",articleLabel:"माँ महागौरी की पूजा पढ़ें",
          description:mahagauri2040
            ?"चैत्र नवरात्र की अष्टमी पर माँ महागौरी की पूजा और कन्या-पूजन किया जाता है। पिथौरागढ़ में इस दिन सूर्योदय पर अष्टमी है और उसी सुबह नवमी लगती है। श्रीरामनवमी का विधान अलग है।"
            :hasChaitraMahagauriPreDawnScope(input.year,input.provenance?.location)
              ?"चैत्र नवरात्र की अष्टमी पर माँ महागौरी की पूजा और कन्या-पूजन की परंपरा है। पिथौरागढ़ में सूर्योदय से सूर्यास्त तक अष्टमी रहती है और अगले सूर्योदय से पहले नवमी लगती है। श्रीरामनवमी का विधान अलग है।"
            :mahagauriEvening
              ?"चैत्र नवरात्र की अष्टमी पर माँ महागौरी की पूजा और कन्या-पूजन किया जाता है। पिथौरागढ़ में इस दिन सूर्योदय पर अष्टमी है और उसी तारीख़ को सूर्यास्त के बाद नवमी लगती है। श्रीरामनवमी का विधान अलग है।"
              :"चैत्र नवरात्र की अष्टमी पर माँ महागौरी की पूजा और कन्या-पूजन किया जाता है। पिथौरागढ़ में इस दिन सूर्योदय पर अष्टमी है और सूर्यास्त से पहले नवमी लगती है। श्रीरामनवमी का विधान अलग है।"}
      : row.key==="गुप्त नवरात्र तृतीया क्षय चतुर्थी कूष्माण्डा"&&row.title==="गुप्त नवरात्र तृतीया (क्षय चतुर्थी) - कूष्माण्डा"&&row.description===""
      ? {...row,title:"गुप्त नवरात्र चतुर्थी — माँ कूष्माण्डा",description:"माँ कूष्माण्डा की आराधना, जप और स्तोत्र-पाठ करें।"}
      : row.key==="सामवेदियों का उपाकर्म"&&row.title==="सामवेदियों का उपाकर्म"&&row.description===""&&row.muhurtaRule==="samaveda-upakarma-aparahna"
      ? {...row,description:"सामवेदियों का उपाकर्म भाद्रपद शुक्ल पक्ष के हस्त नक्षत्र में अपराह्न-काल के विधान से किया जाता है।"}
      : row.key === "श्रीरामनवमी स्मार्त" && row.title === "श्रीरामनवमी (स्मार्त)" &&
    row.description === "" && row.articleUrl === "http://ourhindudharm.blogspot.com/2014/04/About-Birthday-Of-Lord-Ram-on-Shree-RamNavami.html"
      ? {...row, description: "चैत्र शुक्ल नवमी को भगवान श्रीराम का प्राकट्य उत्सव मनाया जाता है।"}
      : row.key==="अक्षय तृतीया परशुराम जयंती" && row.title==="अक्षय तृतीया / परशुराम जयंती" &&
        row.articleUrl==="http://ourhindudharm.blogspot.com/2014/05/About-Akshaya-Triteeya.html"
      ? {...row,title:"अक्षय तृतीया",
          description:"वैशाख शुक्ल तृतीया को अक्षय तृतीया मनाई जाती है। इस दिन भगवान विष्णु का पूजन, जप और दान किया जाता है।",
          secondaryArticleUrl:"",secondaryArticleLabel:""}
      : householdScope&&row.key==="वट पूर्णिमा व्रत ज्येष्ठ पूर्णिमा"
      ? {...row,title:"वट पूर्णिमा व्रत",category:"व्रत",description:"ज्येष्ठ शुक्ल पूर्णिमा को वट पूर्णिमा व्रत की परंपरा है। सावित्री और सत्यवान की कथा सुनकर वटवृक्ष का पूजन और परिक्रमा की जाती है। यह अमावस्या के वट सावित्री व्रत से अलग तिथि है।"}
      : row.key==="कार्तिक पूर्णिमा देव दीपावली" && row.title==="कार्तिक पूर्णिमा / देव दीपावली" &&
        row.muhurtaRule==="dev-deepawali-pradosh"
      ? {...row,title:"देव दीपावली"}
      : row)};
  if(householdScope){
    // Do not relabel the older Shankara–Surdas composite or its archive.
    const restored=[
      {key:"रंग पंचमी",title:"रंग पंचमी",category:"पर्व",description:"चैत्र कृष्ण पंचमी को रंग पंचमी मनाई जाती है। मालवा और महाराष्ट्र सहित कई क्षेत्रों में इस दिन रंगोत्सव की परंपरा है।"},
      {key:"आदि शंकराचार्य जयंती",title:"आदि शंकराचार्य जयंती",category:"आचार्य जयंती",description:"वैशाख शुक्ल पंचमी पर आदि शंकराचार्य की जयंती मनाई जाती है। इस दिन उनके अद्वैत वेदांत-दर्शन और ग्रंथों का स्मरण किया जाता है।"}
    ];
    for(const row of restored)if(!catalogue.templates.some(t=>t.key===row.key))catalogue.templates.push(row);
  }
  const bindings=[...majorFestivalRules,...(mahagauri?[chaitraMahagauri]:[]),...(decade?[kalkiJayanti]:[]),...(householdScope?[...ordinaryHouseholdRites,...ordinaryCatalogueRestorations]:[])];
  const result=calculateFestivalOccurrences({...input,catalogue},bindings,prepareMajorFestivalContext);
  result.catalogue.templates=result.catalogue.templates.map(t=>t.key==="शारदीय नवरात्र महानवमी माँ सिद्धिदात्री"?{
    ...t,description:t.description.replace("सूर्योदय पर अष्टमी और दिन में नवमी तिथि की व्याप्ति होने से माँ महागौरी के साथ माँ सिद्धिदात्री का पूजन तथा महानवमी का विधान इसी दिन है।","महानवमी पर माँ सिद्धिदात्री की आराधना और नवमी हवन का विधान है।")
  }:t);
  for(const row of result.automatic.records.filter(r=>r.ruleId==="navratri-unique-udaya"&&
    ["chaitra-skipped-pratipada-daylight-calendar-only","sharad-sole-udaya-no-preferred-ghata-calendar-only",
     "magha-first-full-pratipada-short-later-tail-calendar-only"].includes(r.calculationEvidence))){
    result.catalogue.templates=result.catalogue.templates.map(t=>{
      if(t.key!==row.contentKey)return t;
      const {muhurtaRules:unused,...template}=t;
      return {...template,muhurtaRule:"",description:"शुक्ल प्रतिपदा से नवरात्र का आरम्भ होता है। यहाँ पर्व की तारीख़ दी गई है, घटस्थापना का मुहूर्त नहीं।"};
    });
  }
  const holika=result.automatic.records.find(r=>r.calculationEvidence==="holika-later-pradosha-calendar-only-eclipse");
  if(holika)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===holika.contentKey?
    {...t,muhurtaRule:"",description:"फाल्गुन पूर्णिमा की स्थानीय होलिका-दहन तिथि। यहाँ दहन का निश्चित समय नहीं दिया गया है।"}:t);
  const diwali=result.automatic.records.find(r=>r.calculationEvidence==="diwali-local-no-pradosha-calendar-only");
  if(diwali)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===diwali.contentKey?{...t,muhurtaRule:"",
    description:"दीपावली पर माँ लक्ष्मी और भगवान गणेश का पूजन तथा दीपदान किया जाता है। इस वर्ष दोनों संध्याओं में अमावस्या प्रदोष में नहीं है। यहाँ पर्व की तारीख़ है, लक्ष्मी-पूजन का मुहूर्त नहीं।"}:t);
  const diwaliTwoDays=result.automatic.records.find(r=>r.calculationEvidence==="dharmasindhu-diwali-dual-pradosha-later-date-only");
  if(diwaliTwoDays)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===diwaliTwoDays.contentKey?{...t,muhurtaRule:"",
    description:"दीपावली पर माँ लक्ष्मी और भगवान गणेश का पूजन तथा दीपदान किया जाता है। दोनों दिन प्रदोष में अमावस्या होने पर लक्ष्मी-पूजन के लिए दूसरा दिन लिया गया है। यहाँ पर्व की तारीख़ है, पूजन का मुहूर्त नहीं।"}:t);
  const kojagara=result.automatic.records.find(r=>r.ruleId==="kojagara-pradosha-nishita-date"&&
    ["kojagara-sole-full-pradosha-no-competing-nishitha","dharmasindhu-kojagara-unique-complete-nishitha"].includes(r.calculationEvidence));
  if(kojagara)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===kojagara.contentKey?
    {...t,muhurtaRule:"",description:t.description.split("कोजागरी लक्ष्मी-पूजा निशीथ काल में करें।")[0]+
      (kojagara.calculationEvidence==="kojagara-sole-full-pradosha-no-competing-nishitha"
        ?"इस स्थान पर पर्व की तारीख़ प्रदोष में पूर्णिमा की व्याप्ति से दी गई है। यहाँ निशीथ पूजा का मुहूर्त नहीं दिया गया है।"
        :"यह पर्व उस रात है जब निशीथ में पूर्णिमा रहती है। आश्विन पूर्णिमा व्रत की तारीख़ अलग से देखें।")}:t);
  const kali=result.automatic.records.find(r=>r.calculationEvidence==="kali-chaudas-unique-local-chaturdashi-calendar-only");
  if(kali)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===kali.contentKey?
    {...t,muhurtaRule:"",description:"कार्तिक कृष्ण चतुर्दशी की काली चौदस की स्थानीय तारीख़। इस वर्ष चतुर्दशी निशीथ में नहीं है, इसलिए निशीथ पूजा का समय नहीं दिया गया है। नरक चतुर्दशी का अभ्यंग-स्नान अलग अनुष्ठान है।"}:t);
  const kaliSunrise=result.automatic.records.find(r=>r.calculationEvidence==="kali-chaudas-pithoragarh-single-sunrise-two-nights-calendar-only");
  if(kaliSunrise)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===kaliSunrise.contentKey?
    {...t,muhurtaRule:"",description:"कार्तिक कृष्ण चतुर्दशी की काली चौदस की स्थानीय तारीख़। नरक चतुर्दशी का अभ्यंग-स्नान अलग अनुष्ठान है।"}:t);
  const devDiwali=result.automatic.records.find(r=>["dev-deepawali-pithoragarh-greater-first-pradosha-calendar-only","dev-deepawali-local-complete-later-pradosha-calendar-only","dev-deepawali-local-greater-first-pradosha-calendar-only"].includes(r.calculationEvidence));
  if(devDiwali)result.catalogue.templates=result.catalogue.templates.map(t=>t.key===devDiwali.contentKey?
    {...t,muhurtaRule:"",description:"कार्तिक पूर्णिमा की प्रदोष-व्याप्ति के आधार पर देव दीपावली की स्थानीय तारीख़। कार्तिक पूर्णिमा व्रत और स्नान की तारीख़ अलग हो सकती है।"}:t);
  const narak=result.automatic.records.find(r=>r.ruleId==="narak-chaturdashi-abhyanga-date");
  if(narak?.calculationEvidence==="narak-kshaya-abhyanga"){
    // A single annual occurrence can use the already implemented special
    // muhurta rule without mutating shared catalogue or archived cards.
    result.catalogue.templates=result.catalogue.templates.map(t=>t.key===narak.contentKey?
      {...t,muhurtaRule:"narak-chaturdashi-kshaya-abhyanga"}:t);
  }
  if(narak?.calculationEvidence==="narak-pithoragarh-arunodaya-before-moonrise-calendar-only")
    result.catalogue.templates=result.catalogue.templates.map(t=>t.key===narak.contentKey?
      {...t,muhurtaRule:"",description:"नरक चतुर्दशी को रूप चौदस भी कहते हैं। यह स्थानीय तारीख़ अरुणोदय में कृष्ण चतुर्दशी की व्याप्ति पर आधारित है। काली चौदस की निशीथकालीन पूजा इससे अलग अनुष्ठान है।"}:t);
  return result;
}
