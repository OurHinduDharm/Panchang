const formatterCache = new Map();

function formatterFor(timeZone) {
  if (!formatterCache.has(timeZone)) {
    formatterCache.set(timeZone, new Intl.DateTimeFormat("en-CA-u-ca-iso8601-nu-latn", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }));
  }
  return formatterCache.get(timeZone);
}

function partsOf(value, timeZone) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError("A valid date is required");
  const parts = Object.fromEntries(formatterFor(timeZone).formatToParts(date)
    .filter(part => part.type !== "literal")
    .map(part => [part.type, Number(part.value)]));
  return parts;
}

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function getTimeZoneOffsetMinutes(value, timeZone) {
  if (!isValidTimeZone(timeZone)) throw new RangeError("A valid IANA time zone is required");
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError("A valid date is required");
  const parts = partsOf(date, timeZone);
  const represented = new Date(0);
  represented.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  const representedUtc = represented.setUTCHours(parts.hour, parts.minute, parts.second, 0);
  return Math.round((representedUtc - date.getTime()) / 60000);
}

export function getIsoDateInTimeZone(value, timeZone) {
  if (!isValidTimeZone(timeZone)) throw new RangeError("A valid IANA time zone is required");
  const parts = partsOf(value, timeZone);
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

function utcCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new TypeError("A valid ISO date is required");
  const date = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) throw new RangeError("Invalid calendar date");
  return date;
}

export function addIsoCalendarDays(value, amount) {
  const date = utcCalendarDate(value);
  if (!Number.isInteger(amount)) throw new TypeError("An integer day offset is required");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().split("T")[0];
}

export function zonedDateTimeToUtc(isoDate, hour, minute, timeZone) {
  const date = utcCalendarDate(isoDate);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 ||
      !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new TypeError("A valid local clock time is required");
  }
  if (!isValidTimeZone(timeZone)) throw new RangeError("A valid IANA time zone is required");
  const nominalUtc = date.setUTCHours(hour, minute);
  let previous;
  let candidate = new Date(nominalUtc);
  // Iteration resolves the offset at the target instant, including DST changes.
  for (let attempt = 0; attempt < 3; attempt++) {
    const offset = getTimeZoneOffsetMinutes(candidate, timeZone);
    const corrected = new Date(nominalUtc - offset * 60000);
    if (corrected.getTime() === candidate.getTime()) break;
    // A skipped wall time alternates between the instants on either side of the gap.
    if (corrected.getTime() === previous) return new Date(Math.max(+candidate, +corrected));
    previous = candidate.getTime();
    candidate = corrected;
  }
  return candidate;
}

// Legacy name retained for compatibility. Resolve the offset at the supplied
// calculation instant (for example, local noon), not automatically at midnight.
// The offset can change during a DST transition day.
export function getTimeZoneOffsetForLocalDay(value, timeZone) {
  return getTimeZoneOffsetMinutes(value, timeZone);
}

export function getWeekdayForIsoDate(isoDate) {
  return utcCalendarDate(isoDate).getUTCDay();
}
