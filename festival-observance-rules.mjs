/**
 * OurHinduDharm — observance-specific date evidence profiles.
 *
 * These profiles reuse calculation windows already covered by project tests.
 * They are candidate evidence only: no profile certifies a shastriya rule,
 * chooses a final public date, or auto-approves a festival.
 */
import {reviewAkshayaTritiya} from "./akshaya-tritiya.mjs";

import {PROFILES} from "./festival-observance-profiles.mjs";
import {asDate,asInterval,overlap} from "./festival-observance-intervals.mjs";
import {evaluateShravanaDwadashiYoga,resolveShravanaDwadashiCandidates} from "./festival-observance-dwadashi.mjs";
import {resolveParashuramaJayantiCandidates,resolveNarasimhaJayantiCandidates} from "./festival-observance-jayanti.mjs";
import {resolveRathaSaptamiCandidates,resolveNagPanchamiCandidates} from "./festival-observance-seasonal.mjs";

// Stable legacy API for existing scripts and the annual review UI.
export {evaluateShravanaDwadashiYoga,resolveShravanaDwadashiCandidates,resolveParashuramaJayantiCandidates,resolveNarasimhaJayantiCandidates,resolveRathaSaptamiCandidates,resolveNagPanchamiCandidates};

const ALIAS_TO_ID = new Map();
for (const profile of Object.values(PROFILES)) {
  ALIAS_TO_ID.set(profile.id, profile.id);
  for (const alias of profile.aliases) ALIAS_TO_ID.set(alias, profile.id);
}

function makeWindow(profile, context) {
  if (profile.decisionMoment === "sunrise") {
    const point = asDate(context.sunrise);
    return point ? { start: point, end: new Date(point.getTime() + 1), point } : null;
  }
  if (profile.decisionMoment === "navami-ashtami-viddha") {
    const sunset = asDate(context.sunset);
    return sunset ? { start: sunset, end: new Date(sunset.getTime() + 6 * 24 * 60000), point: sunset } : null;
  }
  if (profile.decisionMoment === "sandhi") {
    const rows = Array.isArray(context.tithis) ? context.tithis.map(asInterval).filter(Boolean) : [];
    const ashtami = rows.filter(row => row.index === 7);
    const navami = rows.filter(row => row.index === 8);
    for (const a of ashtami) for (const n of navami) {
      if (Math.abs(a.end.getTime() - n.start.getTime()) <= 90000) {
        const transition = new Date((a.end.getTime() + n.start.getTime()) / 2);
        return { start: transition, end: new Date(transition.getTime() + 1), transition };
      }
    }
    return null;
  }
  if (profile.decisionMoment === "moonrise") {
    const point = asDate(context.moonrise);
    return point ? { start: point, end: new Date(point.getTime() + 1), point } : null;
  }
  if (profile.decisionMoment === "aparahna") {
    const sunrise = asDate(context.sunrise), sunset = asDate(context.sunset);
    if (!sunrise || !sunset || sunset <= sunrise) return null;
    const span = sunset.getTime() - sunrise.getTime();
    return { start: new Date(sunrise.getTime() + span * 3 / 5), end: new Date(sunrise.getTime() + span * 4 / 5) };
  }
  if (profile.decisionMoment === "sayahna") {
    const sunrise = asDate(context.sunrise), sunset = asDate(context.sunset);
    if (!sunrise || !sunset || sunset <= sunrise) return null;
    const span = sunset.getTime() - sunrise.getTime();
    return { start: new Date(sunrise.getTime() + span * 4 / 5), end: sunset };
  }
  if (profile.decisionMoment === "madhyahna") {
    const sunrise = asDate(context.sunrise), sunset = asDate(context.sunset);
    if (!sunrise || !sunset || sunset <= sunrise) return null;
    const span = sunset.getTime() - sunrise.getTime();
    return { start: new Date(sunrise.getTime() + span * 2 / 5), end: new Date(sunrise.getTime() + span * 3 / 5) };
  }
  const sunset = asDate(context.sunset), nextSunrise = asDate(context.nextSunrise);
  if (!sunset || !nextSunrise || nextSunrise <= sunset) return null;
  const night = nextSunrise.getTime() - sunset.getTime();
  if (profile.decisionMoment === "nishita") {
    return { start: new Date(sunset.getTime() + night * 7 / 15), end: new Date(sunset.getTime() + night * 8 / 15) };
  }
  if (profile.decisionMoment === "pradosh") {
    return { start: sunset, end: new Date(sunset.getTime() + night * 3 / 15) };
  }
  return null;
}

/** Resolve a reviewed profile ID without inferring rules from a festival title. */
export function getObservanceRuleProfile(ruleId) {
  const id = ALIAS_TO_ID.get(String(ruleId ?? "").trim().toLowerCase());
  if (!id) return null;
  const profile = PROFILES[id];
  return Object.freeze({
    id: profile.id, label: profile.label, tithiIndices: [...profile.tithiIndices],
    paksha: profile.paksha, allowedMonths: profile.allowedMonths ? [...profile.allowedMonths] : null, decisionMoment: profile.decisionMoment, nakshatraLabel: profile.nakshatraLabel ?? null, reviewOnly: Boolean(profile.reviewOnly), reviewNote: profile.reviewNote ?? null,
    windowLabel: profile.windowLabel, calculationBasis: profile.calculationBasis,
    sourceReview: profile.sourceReview, ruleVersion: "0.3.0",
    selectionPolicy: profile.reviewOnly ? "manual-review" : "unique-karmakala-match-only",
    tradition: "smarta-review-default"
  });
}

/** Return a stable, read-only snapshot of every registered observance profile. */
export function listObservanceRuleProfiles() {
  return Object.keys(PROFILES).sort().map(id => getObservanceRuleProfile(id));
}

/**
 * Evaluate one day against an explicit profile. A match is only candidate
 * evidence; source review and festival-specific exceptions remain separate.
 */
export function evaluateObservanceRule(ruleId, context) {
  const profileId = ALIAS_TO_ID.get(String(ruleId ?? "").trim().toLowerCase());
  if (!profileId) return {
    status: "manual-review", ruleId: String(ruleId ?? ""),
    warnings: ["unknown-or-unassigned-observance-rule"],
    evidence: [], finalDate: null, autoApproved: false
  };
  const profile = PROFILES[profileId];
  const selectedTithiIndices = Array.isArray(context?.targetTithiIndices) && context.targetTithiIndices.length
    ? context.targetTithiIndices
    : Number.isInteger(context?.targetTithiIndex) ? [context.targetTithiIndex] : profile.tithiIndices;
  const day = context?.date;
  if (profile.allowedMonths) {
    const month = String(context?.masa ?? "").replace(/^अधिक\s+/, "").trim();
    if (!month) return {
      status: "insufficient-data", ruleId: profile.id, date: day ?? null,
      decisionMoment: profile.decisionMoment, warnings: ["lunar-month-missing"],
      evidence: [], finalDate: null, autoApproved: false
    };
    if (!profile.allowedMonths.includes(month)) return {
      status: "candidate-not-supported", ruleId: profile.id, date: day ?? null,
      decisionMoment: profile.decisionMoment, warnings: ["lunar-month-outside-profile"],
      evidence: [], finalDate: null, autoApproved: false
    };
  }
  if (profile.reviewOnly) return {
    status: "manual-review", ruleId: profile.id, ruleVersion: "0.3.0",
    date: day ?? null, label: profile.label, decisionMoment: profile.decisionMoment,
    calculationBasis: profile.calculationBasis, sourceReview: profile.sourceReview,
    reviewNote: profile.reviewNote,
    warnings: ["special-rule-not-fully-implemented", "manual-source-and-tradition-review-required"],
    evidence: [], finalDate: null, autoApproved: false
  };
  const window = makeWindow(profile, context || {});
  if (!day || !window) return {
    status: "insufficient-data", ruleId: profile.id, date: day ?? null,
    decisionMoment: profile.decisionMoment,
    warnings: ["decision-window-or-date-missing"],
    evidence: [], finalDate: null, autoApproved: false
  };
  const rows = Array.isArray(context?.tithis) ? context.tithis : [];
  if (!rows.length) return {
    status: "insufficient-data", ruleId: profile.id, date: day,
    decisionMoment: profile.decisionMoment,
    warnings: ["tithi-intervals-missing"],
    evidence: [], finalDate: null, autoApproved: false
  };
  if (profile.firstSunriseOnly && context.previousSunrise && Array.isArray(context.previousTithis)) {
    const previousPoint = asDate(context.previousSunrise);
    const repeated = previousPoint && context.previousTithis.some(row => {
      const interval = asInterval(row);
      return interval && selectedTithiIndices.includes(interval.index) && interval.start <= previousPoint && interval.end > previousPoint;
    });
    if (repeated) return {
      status: "candidate-not-supported", ruleId: profile.id, date: day,
      decisionMoment: profile.decisionMoment,
      warnings: ["vriddhi-tithi-first-sunrise-only"],
      evidence: [], finalDate: null, autoApproved: false
    };
  }
  if (profile.decisionMoment === "navami-ashtami-viddha") {
    const sunrise = asDate(context.sunrise);
    const ashtamiAtSunrise = sunrise && rows.some(row => {
      const interval = asInterval(row);
      return interval && interval.index === 7 && interval.start <= sunrise && interval.end > sunrise;
    });
    if (!ashtamiAtSunrise) return {
      status: "candidate-not-supported", ruleId: profile.id, date: day,
      decisionMoment: profile.decisionMoment,
      warnings: ["ashtami-not-active-at-sunrise"],
      evidence: [], finalDate: null, autoApproved: false
    };
    const navamiCoversEvening = rows.some(row => {
      const interval = asInterval(row);
      return interval && interval.index === 8 && interval.start <= window.start &&
        interval.end.getTime() - window.start.getTime() >= profile.requiredCoverageMs;
    });
    if (!navamiCoversEvening) return {
      status: "candidate-not-supported", ruleId: profile.id, date: day,
      decisionMoment: profile.decisionMoment,
      warnings: ["navami-less-than-six-ghatis-after-sunset"],
      evidence: [], finalDate: null, autoApproved: false
    };
  }
  const evidence = [];
  if (profile.decisionMoment === "sandhi") {
    const ashtami = rows.map(asInterval).filter(interval => interval && interval.index === 7);
    const navami = rows.map(asInterval).filter(interval => interval && interval.index === 8);
    for (const a of ashtami) for (const n of navami) {
      if (Math.abs(a.end.getTime() - n.start.getTime()) <= 90000) {
        evidence.push({
          tithiIndex: 7, start: a.start.toISOString(), end: a.end.toISOString(),
          decisionMoment: "sandhi-junction", transitionTime: window.transition.toISOString()
        });
        evidence.push({
          tithiIndex: 8, start: n.start.toISOString(), end: n.end.toISOString(),
          decisionMoment: "sandhi-junction", transitionTime: window.transition.toISOString()
        });
      }
    }
  } else {
    for (const row of rows) {
      const interval = asInterval(row);
      if (!interval || !selectedTithiIndices.includes(interval.index)) continue;
      if (profile.paksha && row.paksha && row.paksha !== profile.paksha) continue;
      let matched = profile.decisionMoment === "moonrise"
        ? (interval.start <= window.point && interval.end > window.point
          ? { start: window.point, end: window.point } : null)
        : overlap(interval, window);
      if (profile.decisionMoment === "navami-ashtami-viddha") {
        if (interval.index === 7) {
          const sunrise = asDate(context.sunrise);
          matched = sunrise && interval.start <= sunrise && interval.end > sunrise
            ? { start: sunrise, end: new Date(sunrise.getTime() + 1) } : null;
        }
      }
      if (matched) evidence.push({
        tithiIndex: interval.index,
        tithiName: row.name ?? row.tithi ?? null,
        start: matched.start.toISOString(), end: matched.end.toISOString(),
        decisionMoment: profile.decisionMoment,
        windowStart: window.start.toISOString(), windowEnd: window.end.toISOString()
      });
    }
  }
  const matchedTithis = new Set(evidence.map(item => item.tithiIndex));
  const allRequired = !profile.requireAllTithis || profile.tithiIndices.every(index => matchedTithis.has(index));
  const nakshatraEvidence = profile.nakshatraIndices && Array.isArray(context.nakshatraIntervals)
    ? context.nakshatraIntervals.filter(item => profile.nakshatraIndices.includes(Number(item.index)) && (() => {
      const interval = asInterval(item);
      return interval && overlap(interval, window);
    })()).map(item => ({ index: Number(item.index), name: item.name ?? null }))
    : [];
  return {
    status: evidence.length && allRequired ? "candidate-supported" : "candidate-not-supported",
    ruleId: profile.id, ruleVersion: "0.3.0", date: day,
    label: profile.label, decisionMoment: profile.decisionMoment,
    calculationBasis: profile.calculationBasis,
    sourceReview: profile.sourceReview,
    evidence, nakshatraEvidence, nakshatraLabel: profile.nakshatraLabel ?? null,
    warnings: ["candidate-evidence-only", "primary-source-and-exception-review-required", ...(profile.nakshatraIndices && !nakshatraEvidence.length ? [profile.nakshatraWarning ?? "required-nakshatra-not-confirmed"] : []), ...(profile.requireAllTithis && !allRequired ? ["both-transition-tithis-not-confirmed"] : [])],
    finalDate: null, autoApproved: false
  };
}


/**
 * Resolve a set of consecutive local-day candidates for one explicit rule.
 * A unique karmakala match can select a date, but never certifies publication:
 * source approval and any observance-specific tie-break remain separate gates.
 */
export function resolveObservanceCandidates(ruleId, candidateContexts, options = {}) {
  const profileId = ALIAS_TO_ID.get(String(ruleId ?? "").trim().toLowerCase());
  if (!profileId) return {
    status: "manual-review", ruleId: String(ruleId ?? ""),
    warnings: ["unknown-or-unassigned-observance-rule"],
    evaluations: [], finalDate: null, autoApproved: false
  };
  if (!Array.isArray(candidateContexts) || !candidateContexts.length) return {
    status: "insufficient-data", ruleId: profileId,
    warnings: ["candidate-contexts-missing"],
    evaluations: [], finalDate: null, autoApproved: false
  };
  const profile = PROFILES[profileId];
  const targetIndices = options.targetTithiIndices ??
    (Number.isInteger(options.targetTithiIndex) ? [options.targetTithiIndex] : null);
  if (targetIndices && (!Array.isArray(targetIndices) || !targetIndices.length ||
      targetIndices.some(index => !Number.isInteger(index) || !profile.tithiIndices.includes(index)))) {
    return {
      status: "manual-review", ruleId: profileId,
      warnings: ["target-tithi-selector-outside-rule-profile"],
      evaluations: [], finalDate: null, autoApproved: false
    };
  }
  const scopedContexts = candidateContexts.map(context => ({
    ...context,
    ...(targetIndices ? { targetTithiIndices: targetIndices } : {})
  }));
  if (profileId === "akshaya-tritiya-purvahna-review") {
    const r = reviewAkshayaTritiya(scopedContexts);
    return {status:r.candidateDate?"date-selected-needs-source-approval":"manual-review",
      ruleId:profileId, selectedDate:r.candidateDate, finalDate:r.candidateDate,
      selectionBasis:r.candidateDate?"akshaya-purvahna-source-variants-agree":null,
      evaluations:r.evidence, warnings:[r.reason,"source-and-publication-approval-required"],
      autoApproved:false, publishable:false};
  }
  if (profileId === "nag-panchami-special-review") return resolveNagPanchamiCandidates(scopedContexts);
  if (profileId === "ratha-saptami-review") return resolveRathaSaptamiCandidates(scopedContexts);
  if (profileId === "narasimha-jayanti-smarta-review") return resolveNarasimhaJayantiCandidates(scopedContexts);
  if (profileId === "parashurama-jayanti-pradosha-review") return resolveParashuramaJayantiCandidates(scopedContexts, options.parashuramaSourcePolicy);
  if (profileId === "shravana-yoga-dwadashi-review") return resolveShravanaDwadashiCandidates(scopedContexts);
  const dates = scopedContexts.map(item => String(item?.date ?? ""));
  if (dates.some(date => !/^\d{4}-\d{2}-\d{2}$/.test(date)) || new Set(dates).size !== dates.length) {
    return {
      status: "insufficient-data", ruleId: profileId,
      warnings: ["candidate-dates-missing-or-duplicated"],
      evaluations: [], finalDate: null, autoApproved: false
    };
  }
  const evaluations = scopedContexts
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(context => evaluateObservanceRule(profileId, context));
  if (evaluations.some(item => item.status === "insufficient-data")) return {
    status: "insufficient-data", ruleId: profileId,
    warnings: ["at-least-one-candidate-day-has-incomplete-calculation-data"],
    evaluations, finalDate: null, autoApproved: false
  };
  if (evaluations.some(item => item.status === "manual-review")) return {
    status: "manual-review", ruleId: profileId,
    warnings: ["observance-has-unimplemented-or-source-dependent-special-rule"],
    evaluations, finalDate: null, autoApproved: false
  };
  const supported = evaluations.filter(item => item.status === "candidate-supported");
  // Dharmasindhu I, Chaturthi-nirnaya: if both moonrises are covered,
  // prefer the earlier day (Tritiya-yuta). Apply only to one continuous
  // Krishna Chaturthi with two consecutive, ordered local moonrises.
  if (profileId === "sankashti-moonrise" && supported.length === 2 && scopedContexts.length === 2) {
    const days=scopedContexts.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const [first,second]=days;
    const a=first.moonrise==null?null:asDate(first.moonrise);
    const b=second.moonrise==null?null:asDate(second.moonrise);
    const validDate=d=>Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
    const rows=days.flatMap(d=>d.tithis.map(raw=>({raw,interval:asInterval(raw)})));
    const valid=rows.every(({raw,interval:r})=>r&&Number.isInteger(r.index)&&r.index>=0&&r.index<=29&&
      (!raw.paksha||raw.paksha===(r.index>=15?"कृष्ण पक्ष":"शुक्ल पक्ष")));
    if(validDate(first.date)&&validDate(second.date)&&Date.parse(second.date)-Date.parse(first.date)===86400000&&a&&b&&a<b&&valid){
      const parts=rows.map(r=>r.interval).filter(r=>r.index===18).sort((x,y)=>x.start-y.start);
      if(parts.length){
        const start=parts[0].start;
        let end=parts[0].end,continuous=true;
        for(const part of parts.slice(1)){
          if(part.start>end){continuous=false;break;}
          if(part.end>end)end=part.end;
        }
        const conflicting=rows.some(({interval:r})=>r.index!==18&&r.start<end&&r.end>start);
        if(continuous&&!conflicting&&start<=a&&b<end)return {
          status:"date-selected-needs-source-approval",ruleId:profileId,
          selectedDate:first.date,finalDate:first.date,
          selectionBasis:"dharmasindhu-both-moonrises-earlier-day",
          warnings:["chaturthi-covers-both-moonrises","primary-source-and-publication-approval-still-required"],
          evaluations,autoApproved:false,publishable:false
        };
      }
    }
  }
  // Dharmasindhu, first pariccheda, Chaturthi-nirnaya: when neither
  // moonrise is covered, select the later of the two days. Require
  // an actual single, continuous Chaturthi bracketed by both moonrises.
  // This is a date candidate, not evidence of Chaturthi at moonrise.
  if (profileId === "sankashti-moonrise" && supported.length === 0) {
    const days = scopedContexts.slice().sort((a,b) => a.date.localeCompare(b.date));
    if (days.length === 2) {
      const [first, second] = days;
      const a = asDate(first.moonrise), b = asDate(second.moonrise);
      const adjacent = Date.parse(second.date) - Date.parse(first.date) === 86400000;
      const parts = days.flatMap(day => (day.tithis || [])
        .filter(row => !row.paksha || row.paksha === "कृष्ण पक्ष")
        .map(asInterval).filter(row => row && row.index === 18))
        .sort((x,y) => x.start - y.start);
      if (adjacent && a && b && a < b && parts.length) {
        const start = parts[0].start;
        let end = parts[0].end, continuous = true;
        for (const part of parts.slice(1)) {
          if (part.start > end) { continuous = false; break; }
          if (part.end > end) end = part.end;
        }
        if (continuous && a < start && end <= b) return {
          status: "date-selected-needs-source-approval", ruleId: profileId,
          selectedDate: second.date, finalDate: second.date,
          selectionBasis: "dharmasindhu-neither-moonrise-later-day",
          warnings: ["chaturthi-absent-at-both-moonrises",
            "primary-source-and-publication-approval-still-required"],
          evaluations, autoApproved: false
        };
      }
    }
  }
  if (!supported.length) return {
    status: "candidate-not-supported", ruleId: profileId,
    warnings: ["no-candidate-day-covers-the-required-karmakala"],
    evaluations, finalDate: null, autoApproved: false
  };
  // Nirnayasindhu II, Dashavatara, Purana-samuchchaya: कालसाम्ये च पूर्वा.
  // One complete birth window is preferred to a partial one as a
  // review candidate, not a universal tie rule. Two partial windows
  // (or missing evidence) remain unresolved. Never apply this to Rama,
  // Nrisimha, or other observances with specific contrary injunctions.
  if (profileId === "matsya-jayanti-aparahna" && supported.length === 2) {
    const [a,b] = supported;
    const first = scopedContexts.find(d => d.date === a.date);
    const second = scopedContexts.find(d => d.date === b.date);
    const parts = d => (d.tithis ?? []).map(asInterval).filter(t => t && t.index === 2);
    const p = parts(first), q = parts(second);
    const boundary = asDate(second.sunrise);
    const adjacent = Date.parse(b.date) - Date.parse(a.date) === 86400000;
    const continuous = adjacent && boundary && p.length === 1 && q.length === 1 &&
      +p[0].end === +boundary && +q[0].start === +boundary;
    const full = x => x.evidence.length === 1 &&
      x.evidence[0].start === x.evidence[0].windowStart &&
      x.evidence[0].end === x.evidence[0].windowEnd;
    if (continuous && (full(a) || full(b))) {
      const both = full(a) && full(b);
      const selected = full(a) ? a : b;
      return {
        status:"date-selected-needs-source-approval",ruleId:profileId,
        selectedDate:selected.date,finalDate:selected.date,
        selectionBasis:both ? "nirnayasindhu-equal-full-birth-windows-earlier" :
          "matsya-complete-over-partial-birth-window-review",
        evaluations,autoApproved:false,
        warnings:[both ? "equal-full-birth-windows-earlier-day" :
          "complete-over-partial-window-interpretation-review-required",
          "primary-source-and-publication-approval-still-required"]
      };
    }
  }
  if (supported.length > 1) return {
    status: "manual-review", ruleId: profileId,
    warnings: ["multiple-days-cover-karmakala-explicit-shastriya-tie-break-required"],
    evaluations, finalDate: null, autoApproved: false
  };
  return {
    status: "date-selected-needs-source-approval", ruleId: profileId,
    selectedDate: supported[0].date, finalDate: supported[0].date,
    warnings: ["unique-karmakala-match", "primary-source-and-publication-approval-still-required"],
    evaluations, autoApproved: false
  };
}


/**
 * Calculate the Smarta Ekadashi parana window from the local Dwadashi interval.
 * Hari Vasara is the first quarter of Dwadashi. Prefer the first fifth of the
 * local day (Pratahkal); if Hari Vasara runs beyond it, avoid Madhyahna and
 * use the post-Madhyahna window. This function never changes the fast date.
 */
export { calculateEkadashiParanaWindow } from "./ekadashi-parana.mjs";
