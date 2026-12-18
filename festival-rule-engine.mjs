/**
 * OurHinduDharm — year-independent festival observance resolver.
 *
 * This is the publication-facing adapter over the existing Panchanga evidence
 * profiles. It never infers a rule from an event title and never auto-approves
 * a date. Callers must provide the explicit ruleId and calculated local-day
 * contexts. Fixed Gregorian dates are accepted only when explicitly declared
 * by the observance catalogue with a source reference.
 */
import {
  getObservanceRuleProfile,
  resolveObservanceCandidates
} from "./festival-observance-rules.mjs";

import {normalizeAnnualTrisprishaPartitions,reviewTrisprishaSunriseCycle,resolveTrisprishaSourcePrecedence} from "./ekadashi-trisprisha.mjs";

import {completeDay,reviewTithiWindowCycles} from "./festival-tithi-partitions.mjs";
import {reviewVamanaJayanti} from "./vamana-jayanti.mjs";
import {selectYamaDvitiyaDay} from "./yama-dvitiya.mjs";
import {resolveShuklaManvadiCycles,reviewKrishnaManvadiCycles,reviewYugadiCycles} from "./manvadi-observances.mjs";

// Narada Purana I.121.35,39: the Sanskrit and Tagare translation
// disagree on the month. Test each independently, keeping dates diagnostic.
export function reviewAnnualNirajana(dailyPanchang) {
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const night = (day,next) => [Date.parse(day.sunset),Date.parse(next.sunrise)];
  const sources = [["कार्तिक","narada-sanskrit-urja"],["भाद्रपद","tagare-translation"]];
  return sources.flatMap(([month,source]) =>
    reviewTithiWindowCycles(days,[["नीराजन-व्रत",month,11]],night,"night").map(row => {
      // A full night establishes nightfall under either twilight boundary.
      // Partial coverage alone cannot fix the meaning of nishagama.
      const window = row.windows.length === 1 ? row.windows[0] : null;
      const day = window && days.find(d => d.date === window.date);
      const fullNight = day && Date.parse(window.start) === Date.parse(day.sunset)
        && Date.parse(window.end) === Date.parse(day.nextSunrise);
      // Bhavishya Uttara 71.28 independently specifies Kartika Shukla
      // Dwadashi at rajanimukha. Sunset is a geometric boundary diagnostic,
      // not an asserted textual definition of nightfall or a tie-break.
      const sunsetCoverage=row.windows.filter(w=>{
        const d=days.find(item=>item.date===w.date);
        return d&&Date.parse(w.start)===Date.parse(d.sunset)&&Date.parse(w.end)>Date.parse(w.start);
      }).map(w=>({date:w.date,start:w.start,end:w.end,coverageMs:Date.parse(w.end)-Date.parse(w.start)}));
      return {...row,source,selectedDate:null,status:"manual-review",autoApproved:false,
        candidateDate:fullNight && row.monthKind === "regular" ? window.date : null,
        ...(source==="narada-sanskrit-urja"?{
          corroboratingSource:"bhavishya-uttara-71-28-kartika-rajanimukha",
          sunsetBoundaryEvidence:sunsetCoverage,
          sunsetBoundaryCandidateDate:row.monthKind==="regular"&&sunsetCoverage.length===1?sunsetCoverage[0].date:null,
          sunsetBoundaryPolicy:"geometric-sunset-diagnostic-not-approved-nightfall"
        }:{}),
        reason:"source-month-disagreement",windowReason:row.reason};
    }));
}

// The witnesses identify lunar positions, but do not establish a common fast
// day when Dwadashi spans two local dates. Retain the actual tithi parts only.
export function reviewAnnualNarasimhaDwadashi(dailyPanchang) {
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  const localDay = (day,next) => [Date.parse(day.sunrise),Date.parse(next.sunrise)];
  const variants = [
    ["varaha-42-1-shukla", "फाल्गुन", 11],
    ["dharani-vrata-krishna-literal", "फाल्गुन", 26],
    ["dharani-vrata-krishna-amanta-converted", "चैत्र", 26]
  ];
  return reviewTithiWindowCycles(days,variants,localDay,"local-day").map(row => ({
    sourceReading:row.name, month:row.month, index:row.index, monthKind:row.monthKind,
    firstEvidenceDate:row.firstEvidenceDate, tithiParts:row.windows, geometryReason:row.reason,
    selectedDate:null, publishable:false
  }));
}

export function reviewAnnualYugadi(dailyPanchang) {
  const contexts=normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  return reviewYugadiCycles(contexts);
}

export function reviewAnnualKrishnaManvadi(dailyPanchang) {
  const contexts = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  return reviewKrishnaManvadiCycles(contexts);
}

export function resolveAnnualShuklaManvadi(dailyPanchang) {
  const contexts = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  return resolveShuklaManvadiCycles(contexts);
}

// Only regular Kartika Shukla Dvitiya supplies this occurrence.
export function resolveAnnualYamaDvitiya(dailyPanchang) {
  const ruleId = "dharmasindhu-yama-dvitiya";
  const pending = {ruleId, contentKey:"भाई दूज", selectedDate:null, status:"manual-review", publishable:false};
  const days = normalizeAnnualTrisprishaPartitions(buildFestivalRuleContexts(dailyPanchang));
  // Identify the regular lunar month using samples *inside* Dvitiya.
  // A noon label outside a kshaya tithi cannot establish its month.
  const aparahna = day => {
    const sunrise=Date.parse(day.sunrise), daylight=Date.parse(day.sunset)-sunrise;
    return [sunrise+daylight*3/5,sunrise+daylight*4/5];
  };
  const cycles=reviewTithiWindowCycles(days,[["यम द्वितीया","कार्तिक",1]],aparahna,"aparahna")
    .filter(row=>row.monthKind!=="adhika");
  if(cycles.length!==1 || cycles[0].monthKind!=="regular" || cycles[0].reason==="incomplete-cycle")return pending;
  const first=days.findIndex(day=>day.date===cycles[0].firstEvidenceDate);
  let last=first;
  while(days[last+1]?.tithis.some(row=>row.index===1))last++;
  const around = days.slice(first-1,last+2);
  if (!around.slice(0,-1).every((day,i) => completeDay(day,around[i+1]))) return pending;
  const parts = around.flatMap(day => day.tithis).filter(t => t.index === 1);
  if (parts.length !== last-first+1 || !parts.every((p,i) => i === 0 || p.startTime === parts[i-1].endTime)) return pending;
  const all = around.flatMap(day => day.tithis);
  if (all[all.indexOf(parts[0])-1]?.index !== 0 || all[all.indexOf(parts.at(-1))+1]?.index !== 2) return pending;
  const decision = selectYamaDvitiyaDay(around,Date.parse(parts[0].startTime),Date.parse(parts.at(-1).endTime));
  return decision ? {...pending,selectedDate:decision.date,status:"date-selected-needs-source-approval"} : pending;
}

export const FESTIVAL_RULE_ENGINE_VERSION = "1.0.0";

const TITHI_ORDINAL = new Map([
  ["प्रतिपदा", 0], ["द्वितीया", 1], ["द्वितिया", 1], ["तृतीया", 2],
  ["चतुर्थी", 3], ["पञ्चमी", 4], ["पंचमी", 4], ["षष्ठी", 5], ["सप्तमी", 6],
  ["अष्टमी", 7], ["नवमी", 8], ["दशमी", 9], ["एकादशी", 10],
  ["द्वादशी", 11], ["त्रयोदशी", 12], ["चतुर्दशी", 13], ["पूर्णिमा", 14], ["अमावस्या", 14]
]);

function normalizePaksha(value) {
  const text = String(value ?? "");
  if (/कृष्ण|krishna/i.test(text)) return "कृष्ण पक्ष";
  if (/शुक्ल|shukla/i.test(text)) return "शुक्ल पक्ष";
  return null;
}

function normalizeTithiInterval(row) {
  if (!row || typeof row !== "object") return null;
  if (row.index !== undefined && row.index !== null && row.index !== "" &&
      Number.isInteger(Number(row.index))) {
    const index = Number(row.index);
    if (index < 0 || index > 29) return null;
    const suppliedPaksha = normalizePaksha(row.paksha);
    const expectedPaksha = index >= 15 ? "कृष्ण पक्ष" : "शुक्ल पक्ष";
    if (suppliedPaksha && suppliedPaksha !== expectedPaksha) return null;
    return { ...row, index, paksha: suppliedPaksha ?? expectedPaksha };
  }
  const name = String(row.tithi ?? row.name ?? "").trim();
  const ordinal = TITHI_ORDINAL.get(name);
  if (ordinal === undefined) return null;
  const paksha = normalizePaksha(row.paksha);
  // Apart from the two lunation endpoints, a name alone cannot identify
  // which half of the month supplied this tithi.
  if ((!paksha && ordinal !== 14) || (name === "पूर्णिमा" && paksha === "कृष्ण पक्ष") ||
      (name === "अमावस्या" && paksha === "शुक्ल पक्ष")) return null;
  const index = name === "अमावस्या" ? 29 :
    name === "पूर्णिमा" ? 14 : ordinal + (paksha === "कृष्ण पक्ष" ? 15 : 0);
  return { ...row, index, paksha };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validIsoDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function fail(status, observance, warnings, extra = {}) {
  return {
    engineVersion: FESTIVAL_RULE_ENGINE_VERSION,
    observanceId: observance?.id ?? null,
    ruleId: observance?.ruleId ?? null,
    status,
    selectedDate: null,
    finalDate: null,
    autoApproved: false,
    publishable: false,
    warnings,
    ...extra
  };
}

/**
 * Adapt the annual Panchanga generator's daily records to rule-engine
 * contexts. The source records carry Hindi tithi names; this adapter maps
 * them to the zero-based tithi indices used by the existing rule profiles.
 */
/**
 * The pinned annual scanner resumes 60 seconds after a tithi boundary.
 * When that boundary is less than a minute before the following sunrise,
 * it may omit the final short segment. Recover it only when the separate
 * next-sunrise calculation corroborates the same transition and tithi.
 * The 500 ms limit bounds agreement between repeated roots,
 * not a permission to bridge arbitrary missing data.
 */
export function recoverAnnualSunriseTithiTail(day,next){
  const rows=(Array.isArray(day?.tithiIntervals)?day.tithiIntervals:[]).map(normalizeTithiInterval).filter(Boolean);
  const previous=rows.at(-1);
  const nextRows=(Array.isArray(next?.tithiIntervals)?next.tithiIntervals:[]).map(normalizeTithiInterval).filter(Boolean);
  const following=nextRows[0];
  const evidence=normalizeTithiInterval(next?.sunriseTithi);
  const boundary=Date.parse(previous?.endTime),sunrise=Date.parse(next?.sunrise);
  const evidenceStart=Date.parse(evidence?.tithiStartTime),evidenceEnd=Date.parse(evidence?.tithiEndTime);
  const firstStart=Date.parse(following?.startTime),firstEnd=Date.parse(following?.endTime);
  const rootAgreementMs=500;
  if(!previous||!following||!evidence||
    Date.parse(next?.date)-Date.parse(day?.date)!==86400000||
    !(Date.parse(previous.startTime)<boundary&&sunrise-boundary>0&&sunrise-boundary<60000)||
    !(evidenceStart<sunrise&&sunrise<evidenceEnd)||
    Math.abs(evidenceStart-boundary)>rootAgreementMs||
    firstStart!==sunrise||!(firstEnd>sunrise&&firstEnd<=evidenceEnd+rootAgreementMs)||
    following.index!==(previous.index+1)%30||evidence.index!==following.index)
    return rows;
  // As with the existing exact 60 s internal cursor normalization,
  // retain the preceding computed end as the canonical boundary.
  return [...rows,{index:following.index,tithi:following.tithi??evidence.tithi,
    paksha:following.paksha,startTime:previous.endTime,endTime:next.sunrise,
    recovery:"corroborated-next-sunrise-scanner-tail",
    corroboratingStartTime:evidence.tithiStartTime}];
}

export function buildFestivalRuleContexts(dailyPanchang) {
  if (!Array.isArray(dailyPanchang)) return [];
  const days = dailyPanchang.slice().sort((a, b) => String(a?.date ?? "").localeCompare(String(b?.date ?? "")));
  return days.map((day, index) => {
    const previous = days[index - 1];
    const next = days[index + 1];
    return {
      date: day?.date ?? null,
      masa: day?.masa ?? null,
      sunriseMasa: day?.sunriseTithi?.masa ?? null,
      paksha: day?.paksha ?? null,
      sunrise: day?.sunrise ?? undefined,
      sunset: day?.sunset ?? undefined,
      moonrise: day?.moonrise ?? undefined,
      nextSunrise: next?.sunrise ?? undefined,
      previousSunrise: previous?.sunrise ?? undefined,
      tithis: recoverAnnualSunriseTithiTail(day,next),
      previousTithis: recoverAnnualSunriseTithiTail(previous,day),
      nakshatraIntervals: Array.isArray(day?.nakshatraIntervals) ? day.nakshatraIntervals : []
    };
  });
}

/**
 * Resolve directly from the annual generator output. Candidate days are
 * selected only by the explicit profile's tithi/month constraints; the
 * observance rule still makes the actual date decision.
 */
export function resolveFestivalObservanceFromAnnualPanchang(observance, year, dailyPanchang) {
  if (observance?.dateType === "fixed-gregorian") {
    return resolveFestivalObservance(observance, year, []);
  }
  if (!observance?.ruleId) {
    return fail("manual-review", observance, ["explicit-observance-rule-id-required"]);
  }
  const profile = getObservanceRuleProfile(observance.ruleId);
  if (!profile) {
    return fail("manual-review", observance, ["unknown-or-unregistered-rule-id"]);
  }
  const contexts = buildFestivalRuleContexts(dailyPanchang);
  if (!contexts.length) {
    return fail("insufficient-data", observance, ["annual-daily-panchang-data-required"]);
  }
  const targetIndices = observance.targetTithiIndices ??
    (Number.isInteger(observance.targetTithiIndex) ? [observance.targetTithiIndex] : profile.tithiIndices);
  if (!Array.isArray(targetIndices) || !targetIndices.length ||
      targetIndices.some(index => !Number.isInteger(index) || !profile.tithiIndices.includes(index))) {
    return fail("manual-review", observance, ["target-tithi-selector-outside-rule-profile"]);
  }
  const requestedMonth = String(observance.lunarMonth ?? "").trim();
  const requestedPaksha = String(observance.paksha ?? "").trim();
  if (observance.monthKind != null && !["regular", "adhika", "any"].includes(observance.monthKind)) {
    return fail("manual-review", observance, ["invalid-month-kind-selector"]);
  }
  if (requestedMonth === "अधिक") return fail("manual-review",observance,["explicit-lunar-month-required"]);
  const requestsAdhika = /^अधिक\s+/.test(requestedMonth);
  if (observance.monthKind != null && observance.monthKind !== "any" && !requestedMonth) {
    return fail("manual-review", observance, ["lunar-month-required-for-month-kind-selector"]);
  }
  if (observance.monthKind != null && observance.monthKind !== "adhika" && requestsAdhika) {
    return fail("manual-review", observance, ["conflicting-month-kind-and-prefixed-lunar-month"]);
  }
  const monthKind = observance.monthKind ?? (requestsAdhika ? "adhika" : requestedMonth ? "regular" : "any");
  if (requestedPaksha && !["शुक्ल पक्ष", "कृष्ण पक्ष"].includes(requestedPaksha)) {
    return fail("manual-review", observance, ["invalid-paksha-selector"]);
  }
  if (requestedPaksha && profile.paksha && requestedPaksha !== profile.paksha) {
    return fail("manual-review", observance, ["paksha-selector-outside-rule-profile"]);
  }
  // The annual export partitions tithi intervals at sunrise. The Arunodaya
  // rule also needs the previous day's partition, which covers the time
  // immediately before today's sunrise.
  const ruleContexts = profile.id === "ratha-saptami-review"
    ? contexts.map(context => {
      const sunrise = Date.parse(context.sunrise);
      const arunodaya = sunrise - 96 * 60_000;
      const beforeSunrise = context.previousTithis.filter(row =>
        Date.parse(row.startTime) <= arunodaya && arunodaya < Date.parse(row.endTime)
      );
      return { ...context, tithis: [...beforeSunrise, ...context.tithis] };
    })
    : contexts;
  if(profile.id==="vamana-jayanti-madhyahna-review"){
    if(monthKind==="adhika"||(requestedMonth&&requestedMonth!=="भाद्रपद"))
      return fail("manual-review",observance,["vamana-regular-bhadrapada-only"]);
    const evidence=reviewVamanaJayanti(normalizeAnnualTrisprishaPartitions(contexts));
    return {...fail(evidence.status,observance,evidence.warnings),...evidence,
      ruleType:"tithi",ruleVersion:profile.ruleVersion};
  }
  // An annual scanner transition can straddle sunset inside the first yama.
  // Restore its documented one-minute cursor offset before testing coverage.
  const candidateSource = profile.id === "parashurama-jayanti-pradosha-review"
    ? normalizeAnnualTrisprishaPartitions(ruleContexts) : ruleContexts;
  const candidateContexts = candidateSource.filter(context => {
    const rawMonth = String(context.masa ?? "").trim();
    const normalizedMonth = rawMonth.replace(/^अधिक\s+/, "").trim();
    // Ordinary named festivals must not silently match an intercalary month.
    // Explicit adhika observances retain their exact month selector.
    const isAdhika = /^अधिक\s+/.test(rawMonth);
    if (monthKind === "regular" && isAdhika) return false;
    if (monthKind === "adhika" && !isAdhika) return false;
    if (requestedMonth && requestedMonth !== rawMonth && requestedMonth !== normalizedMonth) return false;
    if (profile.allowedMonths?.length && !profile.allowedMonths.includes(normalizedMonth)) return false;
    return targetIndices.every(index => context.tithis.some(row =>
      row.index === index &&
      (!profile.paksha || !row.paksha || row.paksha === profile.paksha) &&
      (!requestedPaksha || row.paksha === requestedPaksha)
    ));
  });
  if (!candidateContexts.length) {
    return fail("candidate-not-supported", observance, ["no-annual-day-contains-the-profile-tithi"]);
  }
  // Vaishakha Chaturdashi can begin after sunrise and end before the next
  // sunrise, but still contain the entire Pradosha. The profile needs two
  // days so compare with the real preceding day; do not invent a day or
  // activate the both/neither-day fallback in this single-partition case.
  if (profile.id === "narasimha-jayanti-smarta-review" && candidateContexts.length === 1 &&
      monthKind === "regular" && targetIndices.length === 1 && targetIndices[0] === 13) {
    const normalized = normalizeAnnualTrisprishaPartitions(contexts);
    const i = normalized.findIndex(day => day.date === candidateContexts[0].date);
    const [before, day, after] = [normalized[i-1], normalized[i], normalized[i+1]];
    if (completeDay(before, day) && completeDay(day, after)) {
      const position = day.tithis.findIndex(row => row.index === 13);
      const tithi = day.tithis[position];
      const set = Date.parse(day.sunset), nextRise = Date.parse(after.sunrise);
      const start = Date.parse(tithi?.startTime), end = Date.parse(tithi?.endTime);
      const pradoshEnd = set + (nextRise - set) / 5;
      const margin = 60000; // scanner uncertainty, not a ritual minimum
      const localNoon = Date.parse(day.date + "T06:30:00Z");
      if (day.date.startsWith(String(year) + "-") &&
          before.masa === "वैशाख" && day.masa === "वैशाख" && start <= localNoon && localNoon < end &&
          before.tithis.at(-1)?.index === 12 && !before.tithis.some(row => row.index === 13) &&
          day.tithis[position-1]?.index === 12 && day.tithis[position+1]?.index === 14 &&
          after.tithis[0]?.index === 14 &&
          Date.parse(day.sunrise) + margin <= start && start + margin <= set &&
          pradoshEnd + margin <= end && end + margin <= nextRise) {
        const decision = resolveFestivalObservance(observance, year, [before, day]);
        if (decision.selectedDate === day.date && decision.selectionBasis === "unique-pradosh-vyapini-chaturdashi")
          return {...decision, selectionBasis: "dharmasindhu-narasimha-single-day-full-pradosha"};
      }
    }
  }
  // A sunrise-only rule must not silently approve a Dvadashi-ksaya exception.
  // Only an explicitly scoped, single-cycle Smarta householder policy can
  // select the earlier candidate; other traditions remain separate evidence.
  if(profile.id==="ekadashi-smarta-udaya"&&targetIndices.length===1){
    const index=targetIndices[0];
    const normalized=normalizeAnnualTrisprishaPartitions(contexts);
    const candidateDates=new Set(candidateContexts.map(d=>d.date));
    const special=[];
    for(let i=1;i<normalized.length-1;i++){
      const day=normalized[i];
      if(!candidateDates.has(day.date))continue;
      const result=reviewTrisprishaSunriseCycle(normalized.slice(i-1,i+2),index);
      if(result.status==="source-review-required"||
         result.status==="manual-review"&&result.sunriseSequence?.join(",")===[index-1,index,index+2].join(","))special.push(result);
    }
    if(special.length){
      const evidence=special[0];
      const cycleOnly=special.length===1&&evidence.sunriseDates&&candidateContexts.every(d=>evidence.sunriseDates.slice(0,2).includes(d.date));
      const decision=resolveTrisprishaSourcePrecedence(evidence,observance.ekadashiTradition);
      if(cycleOnly&&decision.status==="date-selected-needs-source-approval"&&candidateDates.has(decision.selectedDate)){
        const selectedDate=decision.selectedDate;
        return {...fail("date-selected-needs-source-approval",observance,[observance.ekadashiTradition==="smarta-householder"?"trisprisha-householder-date-only-special-parana-review-required":"trisprisha-special-parana-review-required","source-and-publication-approval-required"]),
          selectedDate,finalDate:selectedDate,selectionBasis:decision.selectionBasis,precedence:decision.precedence,
          evaluations:special,ruleType:"tithi",ruleVersion:profile.ruleVersion};
      }
      return fail("manual-review",observance,["trisprisha-dwadashi-ksaya-explicit-tradition-and-complete-cycle-required"],{evaluations:special,ruleType:"tithi",ruleVersion:profile.ruleVersion});
    }
  }
  return resolveFestivalObservance(observance, year, candidateContexts);
}

/**
 * Resolve one catalogue observance for a requested year.
 *
 * Supported descriptors:
 * - { id, dateType:"tithi", ruleId } + calculated candidateContexts
 * - { id, dateType:"fixed-gregorian", fixedDate:{month,day,source} }
 *
 * The resolver intentionally does not accept a title as a substitute for a
 * rule ID. A selected candidate remains unpublished until external review.
 */
export function resolveFestivalObservance(observance, year, candidateContexts = []) {
  if (!observance || typeof observance !== "object" || !observance.id) {
    return fail("manual-review", observance, ["observance-id-required"]);
  }
  if (!Number.isInteger(year) || year < 1 || year > 9999) {
    return fail("insufficient-data", observance, ["valid-target-year-required"]);
  }

  if (observance.dateType === "fixed-gregorian") {
    const month = Number(observance.fixedDate?.month);
    const day = Number(observance.fixedDate?.day);
    const source = String(observance.fixedDate?.source ?? "").trim();
    if (!Number.isInteger(month) || month < 1 || month > 12 ||
        !Number.isInteger(day) || day < 1 || day > 31 || !source) {
      return fail("manual-review", observance, [
        "fixed-gregorian-rule-requires-valid-month-day-and-source"
      ]);
    }
    const date = String(year).padStart(4, "0") + "-" +
      String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    if (!validIsoDate(date)) {
      return fail("manual-review", observance, [
        "fixed-gregorian-date-does-not-exist-in-target-year"
      ], { ruleType: "fixed-gregorian", source });
    }
    return {
      engineVersion: FESTIVAL_RULE_ENGINE_VERSION,
      observanceId: observance.id,
      ruleId: observance.ruleId ?? "fixed-gregorian",
      ruleType: "fixed-gregorian",
      ruleVersion: observance.ruleVersion ?? "1.0.0",
      status: "date-selected-needs-source-approval",
      selectedDate: date,
      finalDate: date,
      selectionBasis: "explicit-fixed-gregorian-month-day",
      source,
      autoApproved: false,
      publishable: false,
      warnings: ["fixed-date-exception-explicitly-declared", "source-and-publication-approval-required"]
    };
  }

  if (observance.dateType !== "tithi") {
    return fail("manual-review", observance, [
      "date-type-must-be-explicitly-tithi-or-fixed-gregorian"
    ]);
  }
  if (!observance.ruleId) {
    return fail("manual-review", observance, ["explicit-observance-rule-id-required"]);
  }
  const profile = getObservanceRuleProfile(observance.ruleId);
  if (!profile) {
    return fail("manual-review", observance, ["unknown-or-unregistered-rule-id"]);
  }
  if (!Array.isArray(candidateContexts) || candidateContexts.length === 0) {
    return fail("insufficient-data", observance, ["calculated-local-day-contexts-required"], {
      ruleType: "tithi",
      ruleVersion: profile.ruleVersion
    });
  }
  const resolved = resolveObservanceCandidates(profile.id, candidateContexts, {
    targetTithiIndex: observance.targetTithiIndex,
    targetTithiIndices: observance.targetTithiIndices,
    parashuramaSourcePolicy: observance.parashuramaSourcePolicy
  });
  return {
    engineVersion: FESTIVAL_RULE_ENGINE_VERSION,
    observanceId: observance.id,
    ruleId: profile.id,
    ruleType: "tithi",
    ruleVersion: profile.ruleVersion,
    tradition: profile.tradition,
    sourceReview: profile.sourceReview,
    reviewOnly: profile.reviewOnly,
    selectionPolicy: profile.selectionPolicy,
    status: resolved.status,
    selectedDate: resolved.selectedDate ?? null,
    finalDate: resolved.finalDate ?? null,
    selectionBasis: resolved.selectionBasis ?? null,
    evaluations: resolved.evaluations ?? [],
    ...(resolved.udayaFallbackReview ? {udayaFallbackReview: resolved.udayaFallbackReview} : {}),
    warnings: resolved.warnings ?? [],
    autoApproved: false,
    publishable: false
  };
}
