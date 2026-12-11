import { bisectRoot } from "../mahapata-root-solver.mjs";

// Browser / Node ESM. Supply the same pinned providers the host already uses.
export const VERSION = "1.0.0-draft.1";
export const PLANETS = Object.freeze([
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"
]);
export const NODES = Object.freeze(["MeanRahu", "MeanKetu", "TrueRahu", "TrueKetu"]);
export const PROVENANCE = Object.freeze({
  version: VERSION, astronomy: "astronomy-engine@2.1.19", panchang: "@ishubhamx/panchangam-js@3.0.0",
  frame: "geocentric true ecliptic and equinox of date", units: "degrees",
  ayanamsa: "panchangam-js Lahiri mean polynomial + Astronomy Engine nutation in longitude",
  time: "Unix UTC milliseconds + caller-supplied TT minus UTC (seconds)"
});

export function normalizeDegrees(value) {
  if (!Number.isFinite(value)) throw new RangeError("Expected finite degrees");
  const remainder = value % 360;
  if (remainder === 0) return 0;
  if (remainder > 0) return remainder;
  const positive = 360 + remainder;
  // A tiny negative angle still belongs to the last sector when addition rounds up.
  return positive === 360 ? 360 - 2 ** -44 : positive;
}

export function signedDegrees(value) {
  const angle = normalizeDegrees(value);
  return angle >= 180 ? angle - 360 : angle;
}

export function subdivisions(longitude) {
  const angle = normalizeDegrees(longitude);
  let quarter = Math.floor(angle * 108 / 360);
  // Compare the input against the representable boundary itself. Multiplying
  // a recurring-third angle back by 108 can round into the previous sector.
  if (angle >= (quarter + 1) * 360 / 108) quarter++;
  else if (angle < quarter * 360 / 108) quarter--;
  return { rashi: Math.floor(angle / 30) + 1, nakshatra: Math.floor(quarter / 4) + 1, pada: quarter % 4 + 1 };
}

// Integer arcseconds form the portable Panchang/Kundli interchange record.
// Sector membership always comes from the unrounded angles.
export function toArcsecondRecord(position) {
  const longitude = value => Math.round(normalizeDegrees(value) * 3600) % 1296000;
  const result = {
    tropicalArcsec: longitude(position.tropical), siderealArcsec: longitude(position.sidereal),
    rashi: position.rashi, nakshatra: position.nakshatra, pada: position.pada
  };
  if (position.siderealSpeedDegPerDay !== undefined)
    result.siderealArcsecPerDay = Math.round(position.siderealSpeedDegPerDay * 3600) || 0;
  return result;
}

export function createSphutaCore(astronomy, panchang) {
  // Cross product r x v defines the instantaneous lunar orbital plane.
  function osculatingNode(time) {
    const state = astronomy.RotateState(astronomy.Rotation_EQJ_ECT(time), astronomy.GeoMoonState(time));
    const hx = state.y * state.vz - state.z * state.vy;
    const hy = state.z * state.vx - state.x * state.vz;
    return Math.atan2(hx, -hy) * 180 / Math.PI;
  }

  function at(utc, ttMinusUtcSeconds) {
    if (!(utc instanceof Date) || !Number.isFinite(utc.getTime()) || !Number.isFinite(ttMinusUtcSeconds)) {
      throw new TypeError("Supply a valid Date and an explicit TT minus UTC offset in seconds");
    }
    const ms = utc.getTime();
    const ttMs = ms + ttMinusUtcSeconds * 1000;
    const time = astronomy.AstroTime.FromTerrestrialTime((ttMs - Date.UTC(2000, 0, 1, 12)) / 86400000);
    // The provider reads a Date as a Julian day label for its time polynomials.
    const ttLabel = new Date(ttMs);
    const nutation = astronomy.e_tilt(time).dpsi / 3600;
    const meanAyanamsa = panchang.getAyanamsa(ttLabel);
    const ayanamsa = meanAyanamsa + nutation;

    function longitude(body) {
      if (PLANETS.includes(body)) return astronomy.Ecliptic(astronomy.GeoVector(body, time, true)).elon;
      if (!NODES.includes(body)) throw new RangeError("Unknown sphuta body or unspecified node convention");
      const ascending = body.startsWith("Mean")
        ? panchang.getRahuPosition(ttLabel, 0).longitude + nutation
        : osculatingNode(time);
      return normalizeDegrees(ascending + (body.endsWith("Ketu") ? 180 : 0));
    }

    function position(body, { speed = false } = {}) {
      const tropical = normalizeDegrees(longitude(body));
      const sidereal = normalizeDegrees(tropical - ayanamsa);
      const result = { tropical, sidereal, ...subdivisions(sidereal) };
      if (speed) {
        // One-hour central difference at constant TT minus UTC, in sidereal degrees per day.
        const before = at(new Date(ms - 1800000), ttMinusUtcSeconds).position(body);
        const after = at(new Date(ms + 1800000), ttMinusUtcSeconds).position(body);
        result.siderealSpeedDegPerDay = signedDegrees(after.sidereal - before.sidereal) * 24;
      }
      return result;
    }
    function angle(kind) {
      if (kind === "Nakshatra" || kind === "Pada") return position("Moon").sidereal;
      if (kind === "Yoga") return normalizeDegrees(longitude("Moon") + longitude("Sun") - 2 * ayanamsa);
      if (kind === "Karana" || kind === "Tithi") return normalizeDegrees(longitude("Moon") - longitude("Sun"));
      return position(kind).sidereal;
    }
    return { position, angle, meanAyanamsa, ayanamsa, ttDaysSinceJ2000: time.tt, ttMinusUtcSeconds, provenance: PROVENANCE };
  }
  // Caller supplies a short monotonic bracket around one candidate transition.
  // Both endpoint residuals must be on the same local branch of the circle.
  function crossing({ kind, target, lo, hi, offset, direction }) {
    if (![lo, hi, target, offset].every(Number.isFinite) || hi <= lo || ![1, -1].includes(direction))
      throw new RangeError("Invalid UTC millisecond bracket, angle, offset or direction");
    const residual = ms => signedDegrees(at(new Date(ms), offset).angle(kind) - target) * direction;
    const left = residual(lo), right = residual(hi);
    if (left > 0 || right < 0 || right - left >= 180) return null;
    return bisectRoot(residual, lo, hi, {timeTolerance: 16, valueTolerance: 0});
  }
  return { at, crossing, provenance: PROVENANCE };
}
