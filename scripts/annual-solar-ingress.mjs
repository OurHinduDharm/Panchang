// The annual sign is sampled at sunrise. The Sun's instantaneous sidereal
// longitude must cross the same sign boundary inside those two sunrises.
import {getAyanamsa, getPlanetaryPosition} from "./annual-panchang-engine.mjs";

export function findAnnualSolarIngress(previous, current) {
  const from = previous.sunRashiIndex, to = current.sunRashiIndex;
  let low = Date.parse(previous.sunrise), high = Date.parse(current.sunrise);
  if (!Number.isInteger(from) || from < 0 || from > 11 || to !== (from + 1) % 12 ||
      Date.parse(current.date) - Date.parse(previous.date) !== 86400000 || !(low < high)) return null;
  const signAt = time => {
    const date = new Date(time);
    return getPlanetaryPosition("Sun", date, getAyanamsa(date)).rashi;
  };
  if (signAt(low) !== from || signAt(high) !== to) return null;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (signAt(middle) === to) high = middle;
    else low = middle;
  }
  return new Date(high).toISOString();
}
