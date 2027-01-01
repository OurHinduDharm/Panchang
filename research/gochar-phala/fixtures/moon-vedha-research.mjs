// Research-only Phaladīpikā 26.2–8 evaluator, never a public prediction engine.
// This profile tests precisely the seven visible grahas in the reviewed fixture.
// The missing sixth Mercury pair and the node policy remain explicit gaps.
import fixture from "./phaladeepika-1950-ch26-vedha.json" with { type: "json" };

const grahas = Object.freeze(Object.keys(fixture.grahas));
const validRashi = value => Number.isInteger(value) && value >= 1 && value <= 12;

export function moonRelativeHouse(moonRashi, transitRashi) {
  if (!validRashi(moonRashi) || !validRashi(transitRashi)) {
    throw new RangeError("Rashi must be an integer from 1 to 12");
  }
  return ((transitRashi - moonRashi + 12) % 12) + 1;
}

function evaluateKnownPair(graha, vedhaHouse, houses) {
  const blockers = [], exceptions = [], missingPotentialBlockers = [];
  for (const other of grahas) {
    if (other === graha) continue;
    const exempt = fixture.exceptions.some(rule =>
      rule.blockedGraha === graha && rule.obstructingGraha === other);
    if (houses[other] === null) {
      // A missing exempt graha cannot block this subject.
      if (!exempt) missingPotentialBlockers.push(other);
    } else if (houses[other] === vedhaHouse) {
      (exempt ? exceptions : blockers).push(other);
    }
  }
  const status = blockers.length ? "obstructed"
    : missingPotentialBlockers.length ? "insufficient-evidence"
    : exceptions.length ? "exception" : "unobstructed";
  const reason = blockers.length ? "known-blocker"
    : missingPotentialBlockers.length ? "missing-potential-blocker"
    : exceptions.length ? "only-exempt-occupants" : "no-blockers-in-seven-graha-profile";
  return {vedhaHouse, blockers, exceptions,
    missingPotentialBlockers, status, reason};
}

// A missing or null placement is unknown, never Aries/0 and never absence.
// All results are base Vedha diagnostics, not a complete phala, score or
// prediction. The fixture has no approved node, BAV, strength or aspect layer.
export function evaluateMoonVedha(moonRashi, transitRashis) {
  if (!validRashi(moonRashi)) throw new RangeError("Invalid Moon rashi");
  if (!transitRashis || typeof transitRashis !== "object" || Array.isArray(transitRashis)) {
    throw new TypeError("Expected seven-graha transit placement object");
  }
  for (const key of Object.keys(transitRashis)) {
    if (!grahas.includes(key)) throw new RangeError("Unsupported graha: " + key);
    const value = transitRashis[key];
    if (value !== null && value !== undefined && !validRashi(value)) {
      throw new RangeError("Invalid transit rashi: " + key);
    }
  }
  const houses = Object.fromEntries(grahas.map(graha => {
    const rashi = Object.hasOwn(transitRashis, graha) ? transitRashis[graha] : null;
    return [graha, rashi == null ? null : moonRelativeHouse(moonRashi, rashi)];
  }));
  const results = grahas.map(graha => {
    const record = fixture.grahas[graha];
    const house = houses[graha];
    const base = {
      graha,
      moonRelativeHouse: house,
      auspiciousHouse: house === null ? null : record.auspiciousTransitHouses.includes(house),
      vedhaHouse: null,
      blockers: [],
      exceptions: [],
      missingPotentialBlockers: [],
      status: "insufficient-evidence",
      reason: "missing-subject-placement"
    };
    if (house === null) return base;
    if (!base.auspiciousHouse) {
      return {...base, status: "not-listed", reason: "not-listed-in-26.2"};
    }
    const pair = record.vedhaPairs.find(item => item.goodHouse === house);
    if (!pair) {
      // Mercury 11→11 or 11→12: both are witnesses, neither executable here.
      return {...base, reason: "unresolved-26.6-pair"};
    }
    return {...base, ...evaluateKnownPair(graha, pair.vedhaHouse, houses)};
  });
  return {
    profileId: fixture.profile.id,
    status: "research-only-not-production-approved",
    moonRashi,
    reference: "Phaladīpikā 26.2–8; limited seven-graha profile",
    excludedLayers: ["Rahu/Ketu", "Vāma-Vedha", "BAV", "dignity", "aspects", "combustion", "nakshatra", "timing", "prediction"],
    results
  };
}


// Explicit comparison of the disputed sixth Mercury pair, not an executable
// default profile or public approval. The 35-pair baseline remains unchanged.
// Both branches use the same seven-graha boundary and Moon exception; the
// literal branch is a lexical hypothesis, not an authorial-text decision.
export function compareMercuryEleventhVedha(moonRashi, transitRashis) {
  const baseline = evaluateMoonVedha(moonRashi, transitRashis);
  const houses = Object.fromEntries(baseline.results.map(row =>
    [row.graha, row.moonRelativeHouse]));
  const mercuryHouse = houses.Mercury;
  const base = {
    status: "research-only-not-production-approved",
    mercuryHouse,
    applicable: mercuryHouse === null ? null : mercuryHouse === 11,
    authorialReading: "unresolved",
    candidates: []
  };
  if (mercuryHouse !== 11) return base;
  return {...base, candidates: [
    {
      sourceId: "phaladeepika-26.6-literal-prapti",
      evidenceStatus: "literal-text-supported-authorial-meaning-unresolved",
      source: "Phaladipika 26.6 and 1.15; BL EAP729/1/1/82 image 118; Madras 1922 p.89",
      ...evaluateKnownPair("Mercury", 11, houses)
    },
    {
      sourceId: "narada-sastri-ojha-11-12",
      evidenceStatus: "corroborated-interpretive-tradition",
      source: "Narada Samhita 12.4; Sastri 1950 p.288; Ojha Bhavarthabodhini p.625",
      ...evaluateKnownPair("Mercury", 12, houses)
    }
  ]};
}
