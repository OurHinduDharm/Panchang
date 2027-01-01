/*
 * OurHinduDharm festival muhurta engine.
 * Event dates stay in monthly JSON; local times are calculated at runtime.
 * Keep rule decisions isolated here so each festival can receive a reviewed rule.
 */

import {selectYamaDvitiyaDay} from "./yama-dvitiya.mjs";
import { getNightPraharWindows } from "./night-prahar.js";
import { calculateEkadashiParanaWindow } from "./ekadashi-parana.mjs";
import {resolvePradoshaFallbackWindow} from "./pradosha-decision.mjs";
import {completeDay,normalizeAnnualIndexedIntervals} from "./festival-tithi-partitions.mjs";

function validDate(value) {
  if (value == null || typeof value === "boolean" || (typeof value === "string" && !value.trim())) return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

const localTimeFormatterCache = new Map();

function localTimeParts(value, timeZone) {
  if (!localTimeFormatterCache.has(timeZone)) {
    localTimeFormatterCache.set(timeZone, new Intl.DateTimeFormat("en-CA-u-ca-iso8601-nu-latn", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    }));
  }
  const date = validDate(value);
  if (!date) throw new TypeError("A valid date is required");
  return Object.fromEntries(localTimeFormatterCache.get(timeZone).formatToParts(date)
    .filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
}

function localIsoDate(value, timeZone) {
  const parts = localTimeParts(value, timeZone);
  return String(parts.year).padStart(4, "0") + "-" +
    String(parts.month).padStart(2, "0") + "-" + String(parts.day).padStart(2, "0");
}

function addLocalIsoDays(isoDate, amount) {
  const match = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match || !Number.isInteger(amount)) throw new TypeError("A valid ISO date and integer day offset are required");
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + amount))
    .toISOString().slice(0, 10);
}

function localTimeZoneOffsetMinutes(value, timeZone) {
  const parts = localTimeParts(value, timeZone);
  const representedUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((representedUtc - new Date(value).getTime()) / 60000);
}

function localDateTimeToUtc(isoDate, hour, minute, timeZone) {
  const match = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match || !Number.isInteger(hour) || hour < 0 || hour > 23 ||
      !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new TypeError("A valid ISO date and local clock time are required");
  }
  const nominalUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hour, minute);
  let candidate = new Date(nominalUtc);
  for (let attempt = 0; attempt < 3; attempt++) {
    const offset = localTimeZoneOffsetMinutes(candidate, timeZone);
    const corrected = new Date(nominalUtc - offset * 60000);
    if (corrected.getTime() === candidate.getTime()) break;
    candidate = corrected;
  }
  return candidate;
}

function interval(startValue, endValue, label, note) {
  const start = validDate(startValue);
  const end = validDate(endValue);
  if (!start || !end || end <= start) return null;
  return { label, start, end, note: note || "" };
}

function fractionInterval(startValue, endValue, from, to, label) {
  const start = validDate(startValue);
  const end = validDate(endValue);
  if (!start || !end || end <= start || from < 0 || to > 1 || to <= from) return null;
  const duration = end.getTime() - start.getTime();
  return interval(
    start.getTime() + duration * from,
    start.getTime() + duration * to,
    label
  );
}

function localWeekday(dateValue, timeZone = "Asia/Kolkata") {
  const date = validDate(dateValue);
  if (!date) return null;
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone, weekday: "short"
  }).format(date);
  return ({ Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 })[weekday] ?? null;
}

function rawValue(value) {
  if (value && typeof value === "object") {
    return value.name ?? value.label ?? value.value ?? value.index ?? value.number ?? "";
  }
  return value;
}

function normalizedName(value) {
  return String(rawValue(value) ?? "").normalize("NFC").toLocaleLowerCase("hi").trim();
}

function isChitra(value) {
  const name = normalizedName(value);
  const numeric = Number(rawValue(value));
  return /chitra|चित्रा/.test(name) || numeric === 13 || numeric === 14;
}

function isVaidhriti(value) {
  const name = normalizedName(value);
  const numeric = Number(rawValue(value));
  return /vaidhriti|वैधृति/.test(name) || numeric === 26 || numeric === 27;
}

function isHasta(value) {
  const name = normalizedName(value);
  const raw = value && typeof value === "object"
    ? value.index ?? value.number ?? value.value ?? value.name
    : value;
  return /hasta|हस्त/.test(name) || Number(raw) === 12;
}

function laterDate(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() >= b.getTime() ? a : b;
}

function earlierDate(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a.getTime() <= b.getTime() ? a : b;
}

function tithiIndex(value) {
  if (value && typeof value === "object") {
    const raw = value.index ?? value.number ?? value.value;
    if (raw !== undefined && raw !== null && raw !== "") {
      const number = Number(raw);
      if (Number.isInteger(number)) return number;
    }
  }
  const name = normalizedName(value);
  if (/dwadashi|द्वादशी/.test(name)) return 11;
  if (/ekadashi|एकादशी/.test(name)) return 10;
  if (/trayodashi|त्रयोदशी/.test(name)) return 12;
  return null;
}

function isAmavasya(value) {
  const name = normalizedName(value);
  if (/amavasya|अमावस्या/.test(name)) return true;
  const raw = value && typeof value === "object"
    ? value.index ?? value.number ?? value.value
    : value;
  return Number(raw) === 29;
}

function isPurnima(value) {
  const name = normalizedName(value);
  if (/purnima|पूर्णिमा/.test(name)) return true;
  const raw = value && typeof value === "object"
    ? value.index ?? value.number ?? value.value
    : value;
  return Number(raw) === 14;
}

function collectNamedIntervals(list, predicate) {
  if (!Array.isArray(list)) return [];
  return list.flatMap(item => {
    if (!item || !predicate(item)) return [];
    const start = validDate(item.startTime ?? item.start);
    const end = validDate(item.endTime ?? item.end);
    return start && end && end > start ? [{ start, end, item }] : [];
  }).sort((a, b) => a.start - b.start);
}

// Adapt only actual indexed sunrise partitions. Missing/contradictory data
// must never turn a non-Pradosha date into a full evening worship window.
function verifiedPradoshaFallback(context){
  const raw=context.pradoshaDays;
  if(!Array.isArray(raw)||raw.length!==3)return null;
  const zone=context.timeZone||"Asia/Kolkata";
  const days=raw.slice(0,2).map((day,i)=>{
    const sunrise=validDate(day?.sunrise),sunset=validDate(day?.sunset),nextSunrise=validDate(raw[i+1]?.sunrise);
    if(!sunrise||!sunset||!nextSunrise||!Array.isArray(day.tithis))return null;
    const rows=day.tithis.flatMap(t=>{
      const index=t?.index;
      const a=validDate(t?.startTime??t?.start),b=validDate(t?.endTime??t?.end);
      if(!Number.isInteger(index)||index<0||index>29||!a||!b||b<=a)return [];
      const start=Math.max(+a,+sunrise),end=Math.min(+b,+nextSunrise);
      return start<end?[{index,startTime:new Date(start).toISOString(),endTime:new Date(end).toISOString()}]:[];
    });
    return {date:localDateKey(sunrise,zone),sunrise:sunrise.toISOString(),sunset:sunset.toISOString(),
      nextSunrise:nextSunrise.toISOString(),tithis:normalizeAnnualIndexedIntervals(rows,30)};
  });
  if(days.some(d=>!d))return null;
  const current=days[1],date=context.event?.date;
  if(date!==current.date||+validDate(context.sunset)!==Date.parse(current.sunset)||
     +validDate(context.nextSunrise)!==Date.parse(current.nextSunrise))return null;
  const candidates=[12,27].map(index=>resolvePradoshaFallbackWindow(days,index,date)).filter(Boolean);
  if(candidates.length!==1)return null;
  const selected=candidates[0];
  const expectedPaksha=selected.index===12?"शुक्ल":"कृष्ण";
  const declared=/^(शुक्ल|कृष्ण) त्रयोदशी$/u.exec(context.event?.hinduTithi??"")?.[1];
  if(declared&&declared!==expectedPaksha)return null;
  return selected;
}

function intersectIntervals(a, b, label, note) {
  if (!a || !b) return null;
  return interval(laterDate(a.start, b.start), earlierDate(a.end, b.end), label, note);
}

function windowWithin(start, end, intervals, label, note) {
  for (const candidate of intervals) {
    const result = intersectIntervals({ start, end }, candidate, label, note);
    if (result) return result;
  }
  return null;
}

function formatDateLabel(dateValue, timeZone = "Asia/Kolkata") {
  const date = validDate(dateValue);
  return date ? new Intl.DateTimeFormat("hi-IN", {
    timeZone, day: "numeric", month: "long", year: "numeric"
  }).format(date) : "";
}

function localDateKey(dateValue, timeZone = "Asia/Kolkata") {
  const date = validDate(dateValue);
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const part = type => (parts.find(item => item.type === type) || {}).value || "";
  return part("year") + "-" + part("month") + "-" + part("day");
}

/* Dharmasindhu Yama-Dvitiya day selection. */
export function getBhaiDoojDateDecision(previousDay, currentDay, nextDay, timeZone = "Asia/Kolkata") {
  const days = [previousDay, currentDay, nextDay].map(day => ({
    sunrise: validDate(day && day.sunrise),
    sunset: validDate(day && day.sunset),
    tithis: day && Array.isArray(day.tithis) ? day.tithis : []
  }));
  if (days.some(day => !day.sunrise || !day.sunset || day.sunset <= day.sunrise)) {
    return { status: "unavailable", message: "तीनों दिनों के स्थानीय सूर्योदय-सूर्यास्त उपलब्ध नहीं हैं; पर्व-दिन का स्वतः निर्णय नहीं किया गया।" };
  }
  const keys = days.map(day => localDateKey(day.sunrise, timeZone));
  const timestamps = keys.map(key => Date.parse(key + "T00:00:00Z"));
  if (timestamps.some((value, index) => index > 0 && value - timestamps[index - 1] !== 86400000)) {
    return { status: "unavailable", message: "लगातार तीन स्थानीय दिनों का पंचांग उपलब्ध नहीं है; पर्व-दिन का स्वतः निर्णय नहीं किया गया।" };
  }
  const tithis = collectNamedIntervals(days.flatMap(day => day.tithis), item => {
    const raw = item && typeof item === "object"
      ? item.index ?? item.number ?? item.value
      : item;
    return Number(raw) === 1 ||
      /shukla.*dwitiya|शुक्ल.*द्वितीया/.test(normalizedName(item));
  });
  if (!tithis.length) {
    return { status: "unavailable", message: "कार्तिक शुक्ल द्वितीया की वास्तविक अवधि उपलब्ध नहीं है; पर्व-दिन का स्वतः निर्णय नहीं किया गया।" };
  }
  // Input may repeat whole intervals or split them at sunrise. Only a
  // continuous Dvitiya can supply negative evidence for both afternoons.
  let end=tithis[0].end.getTime();
  for(const part of tithis.slice(1)){
    if(part.start.getTime()>end) return {status:"unavailable",message:"द्वितीया की पूरी अवधि उपलब्ध नहीं है।"};
    end=Math.max(end,part.end.getTime());
  }
  const selected=selectYamaDvitiyaDay(days.map((day,i)=>({...day,date:keys[i]})),tithis[0].start.getTime(),end);
  if(!selected) return {status:"unavailable",message:"स्थानीय अपराह्ण से पर्व-दिन निर्धारित नहीं हुआ।"};
  const {date:selectedDateKey,overlaps}=selected;
  const selectedIndex = keys.indexOf(selectedDateKey);
  return {
    status: "calculated",
    selectedDate: days[selectedIndex].sunrise,
    selectedDateKey,
    previousAparahnaOverlap: overlaps[0],
    currentAparahnaOverlap: overlaps[1],
    nextAparahnaOverlap: overlaps[2],
    rule: "dharmasindhu-yama-dvitiya"
  };
}

function collectTithiIntervals(...lists) {
  const intervals = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const index = tithiIndex(item);
      if ((item.startTime ?? item.start) == null || (item.endTime ?? item.end) == null) continue;
      const start = validDate(item.startTime ?? item.start);
      const end = validDate(item.endTime ?? item.end);
      if (index === null || !start || !end || end <= start) continue;
      if (index !== 11 && index !== 26) continue; // Shukla/Krishna Dwadashi
      intervals.push({ index, start, end });
    }
  }
  const merged = [];
  for (const interval of intervals.sort((a, b) => a.start - b.start)) {
    const previous = merged[merged.length - 1];
    if (previous && previous.index === interval.index && interval.start <= previous.end) {
      previous.end = laterDate(previous.end, interval.end);
    } else {
      merged.push(interval);
    }
  }
  return merged;
}

export function isNavratriMahashtamiEvent(event) {
  // Historic export name retained; ordinary Ashtami is also valid.
  const title = String(event?.title || "");
  if (!event || /^मासिक\s/.test(title) || !/महाष्टमी|महाअष्टमी|अष्टमी/.test(title)) return false;
  const familyIds = new Set(["sharad", "vasanta", "magha-gupta", "ashadha-gupta"]);
  if (familyIds.has(String(event.navratriFamily || ""))) return true;
  if (!/नवरात्र/.test(title)) return false;
  return /शारदीय|चैत्र|वासन्तिक|वसन्त|गुप्त/.test(title) ||
    /^(?:आश्विन|चैत्र|माघ|आषाढ़)\s+शुक्ल/.test(String(event.hinduTithi || ""));
}

// Backward-compatible export for older integrations; scope now includes all four Navratris.
export function isSharadiyaMahashtamiEvent(event) {
  return isNavratriMahashtamiEvent(event);
}

// The pinned browser Panchang scanner clips its timelines at local
// sunrise and advances the cursor by one minute after each transition.
// Accept only well-formed rows; normalize exactly that known cursor gap.
function indexedPanchangTimeline(rows, size) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const result = [];
  for (const row of rows) {
    const start = validDate(row?.startTime), end = validDate(row?.endTime);
    if (!Number.isInteger(row?.index) || row.index < 0 || row.index >= size ||
        !start || !end || start >= end) return null;
    result.push({index:row.index,startTime:start.toISOString(),endTime:end.toISOString()});
  }
  return normalizeAnnualIndexedIntervals(result, size);
}

function isClearGhataWindow(rows, start, end, excludedIndex) {
  const timeline = indexedPanchangTimeline(rows, 27);
  if (!timeline) return false;
  let cursor = start, previous = null;
  for (const part of timeline) {
    const a = Math.max(start, Date.parse(part.startTime));
    const b = Math.min(end, Date.parse(part.endTime));
    if (b <= a) continue;
    if (a !== cursor || part.index === excludedIndex ||
        (previous !== null && part.index !== (previous + 1) % 27)) return false;
    cursor = b;
    previous = part.index;
  }
  return cursor === end;
}

function ashadhaGhataPreferredWindow(context) {
  const timeZone = context.timeZone || "Asia/Kolkata";
  const [day, next] = context.ashadhaGhataDays ?? [];
  const date = validDate(context.date), rise = validDate(day?.sunrise);
  const set = validDate(day?.sunset), nextRise = validDate(next?.sunrise);
  if (timeZone !== "Asia/Kolkata" || !date || !rise || !set || !nextRise ||
      day?.masa?.index !== 3 || day.masa.isAdhika !== false) return null;
  const key = localIsoDate(date, timeZone), nextKey = addLocalIsoDays(key, 1);
  if (localIsoDate(rise, timeZone) !== key || localIsoDate(set, timeZone) !== key ||
      localIsoDate(nextRise, timeZone) !== nextKey) return null;
  const tithis = indexedPanchangTimeline(day.tithis, 30);
  if (!tithis || !completeDay({date:key,sunrise:rise.toISOString(),sunset:set.toISOString(),tithis},
    {date:nextKey,sunrise:nextRise.toISOString()})) return null;
  const firstNext = next.tithis?.[0];
  const last = tithis.at(-1).index;
  if (validDate(firstNext?.startTime)?.getTime() !== nextRise.getTime() ||
      ![last, (last + 1) % 30].includes(firstNext?.index)) return null;
  const starts = tithis.filter(part => part.index === 0);
  if (starts.length !== 1) return null;
  const start = Date.parse(starts[0].startTime), tithiEnd = Date.parse(starts[0].endTime);
  const daylight = set - rise;
  const end = Math.min(tithiEnd, Math.floor(rise.getTime() + daylight / 3));
  // A post-sunrise start must fit the independently reviewed skipped
  // Pratipada case, not an unreviewed choice between two civil days.
  if (start > rise.getTime() && !(tithis.length === 3 &&
      tithis[0].index === 29 && tithis[2].index === 1 && firstNext.index === 1 &&
      rise.getTime() + 60000 < start && tithiEnd + 60000 < nextRise.getTime() &&
      end - start >= daylight / 15)) return null;
  // Show only the exact preferred interval, no guessed Abhijit option.
  if (!(start < end) ||
      !isClearGhataWindow(day.nakshatras, start, end, 13) ||
      !isClearGhataWindow(day.yogas, start, end, 26)) return null;
  // Round toward the inside of the actual window for minute-only display.
  return interval(Math.ceil(start / 60000) * 60000, Math.floor(end / 60000) * 60000,
    "घटस्थापना मुहूर्त", "चुने हुए स्थान पर प्रतिपदा के दौरान, स्थानीय दिन के पहले तिहाई भाग में।");
}

/*
 * Rule IDs are attached to event records as muhurtaRule.
 * Add a new reviewed rule here; do not store location-specific clock times in JSON.
 */
const rules = {

  "sankashti-chaturthi-moonrise"(context) {
    const moonrise = validDate(context.moonrise);
    const chaturthi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 18 || /krishna.*chaturthi|कृष्ण.*चतुर्थी/.test(normalizedName(item));
    });
    if (!moonrise || !chaturthi.length) return { label: "संकष्टी चतुर्थी — चंद्रोदय समय", status: "unavailable", message: "स्थानीय चंद्रोदय और कृष्ण चतुर्थी की वास्तविक अवधि उपलब्ध नहीं है।" };
    if (!chaturthi.some(item => item.start <= moonrise && item.end > moonrise)) {
      // चंद्रोदय का वास्तविक समय उपयोगी संदर्भ है, लेकिन उसे व्रत-मुहूर्त न बताएं।
      const endedBeforeMoonrise = chaturthi.every(item => item.end <= moonrise);
      const beginsAfterMoonrise = chaturthi.every(item => item.start > moonrise);
      const note = endedBeforeMoonrise
        ? "कृष्ण चतुर्थी तिथि स्थानीय चंद्रोदय से पहले समाप्त हो चुकी है।"
        : beginsAfterMoonrise
          ? "कृष्ण चतुर्थी तिथि स्थानीय चंद्रोदय के बाद आरम्भ होती है।"
          : "स्थानीय चंद्रोदय पर कृष्ण चतुर्थी की व्याप्ति नहीं है।";
      return {
        label: "स्थानीय चंद्रोदय समय",
        status: "reference",
        time: moonrise,
        note
      };
    }
    return { label: "संकष्टी चतुर्थी — चंद्रोदय एवं पारण समय", status: "calculated", time: moonrise, note: "कृष्ण चतुर्थी की व्याप्ति में चंद्रदर्शन के बाद अर्घ्य देकर व्रत खोलें।" };
  },

  "vasant-panchami-calendar-only"() {
    return { label: "वसंत पंचमी", status: "rule-pending" };
  },

  "vasant-panchami-saraswati"(context) {
    const sunrise = validDate(context.sunrise), sunset = validDate(context.sunset);
    const panchami = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 4 || /shukla.*panchami|शुक्ल.*पंचमी/.test(normalizedName(item));
    });
    if (!sunrise || !sunset || sunset <= sunrise || !panchami.length) return { label: "वसंत पंचमी — सरस्वती पूजा मुहूर्त", status: "unavailable", message: "स्थानीय दिनमान और शुक्ल पंचमी की वास्तविक अवधि उपलब्ध नहीं है।" };
    const purvahna = interval(sunrise, new Date(sunrise.getTime() + (sunset.getTime() - sunrise.getTime()) / 2), "पूर्वाह्न — सरस्वती पूजा");
    const window = purvahna && windowWithin(purvahna.start, purvahna.end, panchami, "वसंत पंचमी — सरस्वती पूजा मुहूर्त", "स्थानीय सूर्योदय से मध्याह्न तक का पूर्वाह्न और शुक्ल पंचमी की संयुक्त व्याप्ति।");
    if (!window) return { label: "वसंत पंचमी — सरस्वती पूजा मुहूर्त", status: "unavailable", message: "पूर्वाह्न में शुक्ल पंचमी की व्याप्ति नहीं मिली; अनुमानित पूजा-समय नहीं दिखाया गया।" };
    return { label: "वसंत पंचमी — सरस्वती पूजा मुहूर्त", status: "calculated", windows: [window] };
  },

  // A partial Arunodaya must not show a bath at the start of Shashthi.
  "ratha-saptami-calendar-only"() {
    return { label: "रथ सप्तमी", status: "rule-pending" };
  },

  "ratha-saptami-arunodaya"(context) {
    const sunrise = validDate(context.sunrise);
    const saptami = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 6 || /shukla.*saptami|शुक्ल.*सप्तमी/.test(normalizedName(item));
    });
    if (!sunrise || !saptami.length) return { label: "रथ सप्तमी — अरुणोदय स्नान", status: "unavailable", message: "स्थानीय सूर्योदय और शुक्ल सप्तमी की वास्तविक अवधि उपलब्ध नहीं है।" };
    if (!saptami.some(item => item.start <= sunrise && item.end > sunrise)) return { label: "रथ सप्तमी — अरुणोदय स्नान", status: "unavailable", message: "स्थानीय सूर्योदय पर शुक्ल सप्तमी की व्याप्ति नहीं मिली; स्नान-समय अनुमानित नहीं किया गया।" };
    const arunodayaStart = new Date(sunrise.getTime() - 4 * 24 * 60000);
    return { label: "रथ सप्तमी — स्नान और सूर्य-अर्घ्य", status: "calculated", times: [
      { label: "अरुणोदय स्नान", time: arunodayaStart, note: "सूर्योदय से चार घटी (96 मिनट) पूर्व आरम्भ।" },
      { label: "सूर्यदेव को अर्घ्य", time: sunrise, note: "स्नान के बाद सूर्योदय पर अर्घ्य दें।" }
    ] };
  },

  "bhishma-tarpana-local-madhyahna"(context) {
    const label="भीष्म तर्पण — मध्याह्न काल";
    const unavailable={label,status:"unavailable",message:"इस स्थानीय तर्पण-काल की पुष्ट तिथि-व्याप्ति उपलब्ध नहीं है।"};
    const {event,location,timeZone}=context;
    const rise=validDate(context.sunrise),set=validDate(context.sunset),nextRise=validDate(context.nextSunrise);
    if(event?.title!=="भीष्म तर्पण"||!["2033-02-06","2035-02-15"].includes(event.date)||
       timeZone!=="Asia/Kolkata"||!(Math.abs((location?.lat??location?.latitude)-29.5828)<.005&&
       Math.abs((location?.lon??location?.longitude)-80.2182)<.005)||
       !rise||!set||!nextRise||!(rise<set&&set<nextRise)||
       localIsoDate(rise,timeZone)!==event.date)return unavailable;
    const mid=fractionInterval(rise,set,2/5,3/5,label);
    const spans=collectNamedIntervals(context.tithis,t=>Number(t.index??t.number??t.value)===7||
      /shukla.*ashtami|शुक्ल.*अष्टमी/.test(normalizedName(t)));
    const relevant=spans.filter(t=>t.end>rise&&t.start<nextRise);
    const [ashtami]=relevant;
    if(relevant.length!==1||!(+rise+60000<+ashtami.start&&+ashtami.end+60000<+nextRise&&
       +ashtami.start+60000<+mid.start&&+mid.end+60000<+ashtami.end))return unavailable;
    return {label,status:"calculated",windows:[{...mid,note:"पिथौरागढ़ के प्रकाशित मध्याह्न-मत के अनुसार; पूरे मध्याह्न में माघ शुक्ल अष्टमी व्याप्त है।"}]};
  },

  "ram-navami-madhyahna"(context) {
    const sunrise = validDate(context.sunrise), sunset = validDate(context.sunset);
    const navami = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 8 || /shukla.*navami|शुक्ल.*नवमी/.test(normalizedName(item));
    });
    if (!sunrise || !sunset || sunset <= sunrise || !navami.length) return { label: "श्रीराम नवमी — मध्याह्न पूजा मुहूर्त", status: "unavailable", message: "स्थानीय दिनमान और शुक्ल नवमी की वास्तविक अवधि उपलब्ध नहीं है।" };
    const madhyahna = fractionInterval(sunrise, sunset, 2 / 5, 3 / 5, "मध्याह्न काल");
    const window = madhyahna && windowWithin(madhyahna.start, madhyahna.end, navami, "श्रीराम नवमी — मध्याह्न पूजा मुहूर्त", "स्थानीय दिनमान के मध्य भाग (छह घटी) और चैत्र शुक्ल नवमी की संयुक्त व्याप्ति।");
    if (!window) return { label: "श्रीराम नवमी — मध्याह्न पूजा मुहूर्त", status: "unavailable", message: "मध्याह्न काल में शुक्ल नवमी की व्याप्ति नहीं मिली; पूजा-समय अनुमानित नहीं किया गया।" };
    return { label: "श्रीराम नवमी — मध्याह्न पूजा मुहूर्त", status: "calculated", windows: [window], note: "मध्याह्न के मध्य-बिंदु पर श्रीराम जन्मोत्सव मनाएँ।" };
  },

  "monthly-krishna-calendar-only"() {
    return { label: "मासिक कृष्ण जन्माष्टमी", status: "rule-pending" };
  },

  "kalashtami-calendar-only"() {
    return { label: "मासिक कालाष्टमी", status: "rule-pending" };
  },

  "kalashtami-pradosh"(context) {
    const label = /कालभैरव/.test(String(context.event?.title??"")) ? "कालभैरव जयंती — प्रदोष पूजा मुहूर्त" : "कालाष्टमी — प्रदोष पूजा मुहूर्त";
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const ashtami = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 22 || /krishna.*ashtami|कृष्ण.*अष्टमी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !ashtami.length) {
      return {
        label,
        status: "unavailable",
        message: "स्थानीय सूर्यास्त, अगले सूर्योदय और कृष्ण अष्टमी की वास्तविक अवधि उपलब्ध नहीं है; पूजा-समय अनुमानित नहीं किया गया।"
      };
    }
    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const pradoshEnd = new Date(sunset.getTime() + nightDuration / 5);
    const requiredEnd = new Date(pradoshEnd.getTime() + 24 * 60000);
    if (!ashtami.some(item => item.end >= requiredEnd && item.start < pradoshEnd)) {
      return {
        label,
        status: "unavailable",
        message: "प्रदोष काल के बाद कम-से-कम एक घटी तक कृष्ण अष्टमी की व्याप्ति नहीं मिली; अनुमानित पूजा-समय नहीं दिखाया गया।"
      };
    }
    const window = windowWithin(
      sunset, pradoshEnd, ashtami,
      label,
      "स्थानीय सूर्यास्त के बाद रात्रिमान के प्रथम पाँचवें भाग और कृष्ण अष्टमी की संयुक्त व्याप्ति।"
    );
    if (!window) {
      return {
        label,
        status: "unavailable",
        message: "स्थानीय प्रदोष काल में कृष्ण अष्टमी की व्याप्ति नहीं मिली; पूजा-समय अनुमानित नहीं किया गया।"
      };
    }
    return { label, status: "calculated", windows: [window] };
  },

  "janmashtami-nishita"(context) {
    const sunset = validDate(context.sunset), nextSunrise = validDate(context.nextSunrise);
    const eventTitle = String(context.event && context.event.title || "");
    const labelPrefix = /मासिक\s*कृष्ण\s*जन्माष्टमी/.test(eventTitle)
      ? "मासिक कृष्ण जन्माष्टमी"
      : "श्रीकृष्ण जन्माष्टमी";
    const label = labelPrefix + " — निशीथ पूजा मुहूर्त";
    const ashtami = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 22 || /krishna.*ashtami|कृष्ण.*अष्टमी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !ashtami.length) return { label, status: "unavailable", message: "स्थानीय रात्रिमान और कृष्ण अष्टमी की वास्तविक अवधि उपलब्ध नहीं है।" };
    const nishita = fractionInterval(sunset, nextSunrise, 7 / 15, 8 / 15, "निशीथ काल");
    const window = nishita && windowWithin(nishita.start, nishita.end, ashtami, label, "स्थानीय निशीथ काल और कृष्ण अष्टमी की संयुक्त व्याप्ति।");
    if (!window) return { label, status: "unavailable", message: "निशीथ काल में कृष्ण अष्टमी की व्याप्ति नहीं मिली; अनुमानित पूजा-समय नहीं दिखाया गया।" };
    return { label, status: "calculated", windows: [window] };
  },

  "raksha-bandhan-thread"(context) {
    const sunrise = validDate(context.sunrise), sunset = validDate(context.sunset), nextSunrise = validDate(context.nextSunrise);
    const uniqueIntervals = items => items.filter((item, index) =>
      items.findIndex(other => other.start.getTime() === item.start.getTime() && other.end.getTime() === item.end.getTime()) === index
    );
    const purnima = uniqueIntervals(collectNamedIntervals(context.tithis, isPurnima));
    const karanas = Array.isArray(context.karanas) ? context.karanas : [];
    const bhadra = uniqueIntervals(collectNamedIntervals(karanas, item => /vishti|विष्टि/.test(normalizedName(item))));
    if (!sunrise || !sunset || !nextSunrise || sunset <= sunrise || nextSunrise <= sunset || !purnima.length || !karanas.length) {
      return { label: "रक्षाबंधन सूत्रबंधन मुहूर्त", status: "unavailable", message: "स्थानीय दिनमान, पूर्णिमा और भद्रा-करण की पूरी गणना उपलब्ध नहीं है; अप्रमाणित समय नहीं दिखाया जा रहा है।" };
    }
    const subtractBhadra = base => {
      let segments = base ? [{ start: base.start, end: base.end }] : [];
      for (const blocked of bhadra) segments = segments.flatMap(segment => {
        if (blocked.end <= segment.start || blocked.start >= segment.end) return [segment];
        const next = [];
        if (blocked.start > segment.start) next.push({ start: segment.start, end: blocked.start });
        if (blocked.end < segment.end) next.push({ start: blocked.end, end: segment.end });
        return next;
      });
      return segments.filter(segment => segment.end > segment.start);
    };
    const dayPurnima = purnima.map(item => intersectIntervals({ start: sunrise, end: sunset }, item, "पूर्णिमा-व्याप्ति")).filter(Boolean);
    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const aparahna = fractionInterval(sunrise, sunset, 3 / 5, 4 / 5, "अपराह्न काल");
    const pradosh = interval(sunset, new Date(sunset.getTime() + nightDuration / 5), "प्रदोष काल");
    const cleanAparahna = purnima.map(item => intersectIntervals(aparahna, item, "अपराह्न में सूत्रबंधन")).filter(Boolean).flatMap(subtractBhadra);
    let selected = [], selectedLabel = "";
    if (cleanAparahna.length) {
      selected = cleanAparahna; selectedLabel = "रक्षाबंधन — अपराह्न सूत्रबंधन";
    } else if (purnima.every(item => item.end <= aparahna.start)) {
      selected = dayPurnima.flatMap(subtractBhadra); selectedLabel = "रक्षाबंधन — पूर्णिमा-व्याप्त उपलब्ध समय";
    } else {
      selected = purnima.map(item => intersectIntervals(pradosh, item, "प्रदोष में सूत्रबंधन")).filter(Boolean).flatMap(subtractBhadra);
      selectedLabel = "रक्षाबंधन — प्रदोष सूत्रबंधन";
    }
    // Dharmasindhu II, Rakshabandhana: prior day when the next
    // sunrise has less than three muhurtas (six ghatis) of Purnima.
    // Nirnayamrita, quoted in Vachaspatyam (Tantuparva), permits the
    // rite at night after Bhadra. Never label that interval Pradosha.
    // Narrow fallback: require a witnessed Vishti covering the entire
    // available Pradosha and known continuous non-Vishti Karana after it.
    if (!selected.length && purnima.length === 1 && pradosh) {
      const full = purnima[0];
      const remaining = full.end - nextSunrise;
      const evening = intersectIntervals(pradosh, full, "पूर्णिमा-व्याप्ति");
      const blocked = evening && bhadra.find(b => b.start <= evening.start && b.end >= evening.end);
      if (full.start >= sunrise && full.start < sunset && remaining > 60000 &&
          remaining < 143 * 60000 && blocked && blocked.end >= pradosh.end &&
          blocked.end < nextSunrise) {
        const end = earlierDate(full.end, nextSunrise);
        const knownNames = /^(?:bava|balava|kaulava|taitila|gara|garaja|vanija|shakuni|chatushpada|naga|kimstughna|kinstughna|बव|बालव|कौलव|तैतिल|गर|गरज|वणिज|शकुनि|चतुष्पद|नाग|किंस्तुघ्न)$/;
        const clean = collectNamedIntervals(karanas, k => knownNames.test(normalizedName(k)));
        let cursor = blocked.end.getTime();
        for (const k of clean) {
          if (k.end.getTime() <= cursor) continue;
          if (k.start.getTime() > cursor) break;
          cursor = Math.max(cursor, k.end.getTime());
        }
        if (cursor >= end.getTime() && !bhadra.some(b => b.end > blocked.end && b.start < end)) {
          selected = [{start: blocked.end, end}];
          selectedLabel = "रक्षाबंधन — भद्रा समाप्ति के बाद रात्रिकाल";
        }
      }
    }
    const format = value => new Intl.DateTimeFormat("hi-IN", { timeZone: context.timeZone || "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }).format(value);
    const relevantBhadra = bhadra.filter(blocked => purnima.some(fullMoon =>
      blocked.start < fullMoon.end && blocked.end > fullMoon.start
    ));
    const bhadraNote = relevantBhadra.length
      ? "भद्रा काल: " + relevantBhadra.map(item =>
        item.start.getTime() === sunrise.getTime()
          ? "सूर्योदय पर भद्रा है, " + format(item.end) + " तक"
          : format(item.start) + " – " + format(item.end)
      ).join("; ") + "। इस अवधि में रक्षा-सूत्र न बाँधें।"
      : "भद्रा की स्थिति: पूर्णिमा-व्याप्ति में भद्रा नहीं है।";
    if (!selected.length) return { label: "रक्षाबंधन सूत्रबंधन मुहूर्त", status: "unavailable", message: "पूर्णिमा, अपराह्न/प्रदोष और भद्रा-वर्जन के अनुसार कोई पूरा मान्य समय नहीं मिला।", note: bhadraNote };
    const windows = selected.map(item => interval(item.start, item.end, selectedLabel, "पूर्णिमा-व्याप्ति में; भद्रा काल छोड़कर।")).filter(Boolean);
    return { label: "रक्षाबंधन सूत्रबंधन मुहूर्त", status: "calculated", windows, note: bhadraNote };
  },

  "sharad-navami-homa-daylight"(context) {
    const label="नवमी हवन का दिनमान";
    const rise=validDate(context.sunrise),set=validDate(context.sunset);
    const tz=context.timeZone||"Asia/Kolkata",loc=context.location;
    if(localDateKey(context.date,tz)!=="2039-10-25"||
       !(Math.abs((loc?.latitude??loc?.lat)-29.5828)<.005&&Math.abs((loc?.longitude??loc?.lon)-80.2182)<.005)||
       !rise||!set||set<=rise||
       !collectNamedIntervals(context.tithis,row=>Number(row?.index??row?.number??row?.value)===8)
         .some(part=>part.start<=rise&&part.end.getTime()>set.getTime()+60000))
      return {label,status:"unavailable"};
    return {label,status:"calculated",windows:[interval(rise,set,label,
      "आश्विन शुक्ल नवमी पूरे दिनमान में है। हवन अपने कुलाचार के अनुसार करें।")]};
  },

  "sandhi-puja"(context) {
    // संधि पूजा का खगोलीय काल शुक्ल अष्टमी-नवमी की संधि है।
    const tithiValue = context.tithi && typeof context.tithi === "object"
      ? context.tithi.index ?? context.tithi.number ?? context.tithi.value ?? context.tithi.name
      : context.tithi;
    const tithiIndex = Number(tithiValue);
    const tithi = normalizedName(context.tithi);
    const paksha = normalizedName(context.paksha);
    const hasNumericIndex = Number.isInteger(tithiIndex);
    const isShukla = hasNumericIndex
      ? tithiIndex === 7 || tithiIndex === 8
      : /shukla|शुक्ल/.test(paksha);
    let isAshtami = hasNumericIndex ? tithiIndex === 7 : isShukla && /अष्टमी|ashtami/i.test(tithi);
    let isNavami = hasNumericIndex ? tithiIndex === 8 : isShukla && /नवमी|navami/i.test(tithi);
    let boundary = null;
    // Actual Shukla Ashtami may be entirely between two sunrises.
    // Use the exact Ashtami end backed by adjacent Navami; do not
    // interpret the day's scalar sunrise Saptami as the ritual tithi.
    const rise=validDate(context.sunrise),nextRise=validDate(context.nextSunrise);
    if(rise&&nextRise&&nextRise>rise&&Array.isArray(context.tithis)&&context.tithis.length){
      const isIndex=(row,index)=>Number(row?.index??row?.number??row?.value)===index;
      const ashtami=collectNamedIntervals(context.tithis,row=>isIndex(row,7));
      const navami=collectNamedIntervals(context.tithis,row=>isIndex(row,8));
      const transitions=new Set();
      for(const a of ashtami)for(const n of navami){
        const t=a.end.getTime(),gap=n.start.getTime()-t;
        if(t>=rise.getTime()&&t<=nextRise.getTime()&&Math.abs(gap)<=90000&&
          t-a.start.getTime()>=24*60000&&n.end.getTime()-t>=24*60000)transitions.add(t);
      }
      if(transitions.size===1)boundary=new Date([...transitions][0]);
      // Legacy/scalar Navami-ashtami references remain supported below;
      // conflicting interval evidence must not pick an arbitrary time.
      if(transitions.size>1)return {label:"संधि पूजा मुहूर्त",status:"unavailable",message:"तिथि-संधि के प्रमाण में विसंगति है।"};
    }
    if(!boundary&&isAshtami)boundary=validDate(context.tithiEndTime);
    else if(!boundary&&isNavami)boundary=validDate(context.tithiStartTime);
    if (!boundary) {
      return {
        label: "संधि पूजा मुहूर्त",
        status: "unavailable",
        message: "अष्टमी की समाप्ति / नवमी के आरम्भ का सटीक समय उपलब्ध नहीं है; अनुमानित मुहूर्त नहीं दिखाया गया।"
      };
    }
    const start = new Date(boundary.getTime() - 24 * 60 * 1000);
    const end = new Date(boundary.getTime() + 24 * 60 * 1000);
    const zone = context.timeZone || "Asia/Kolkata";
    const cardDay = localDateKey(context.date, zone);
    const startDay = localDateKey(start, zone);
    const endDay = localDateKey(end, zone);
    return {
      ...interval(start, end, "संधि पूजा मुहूर्त"),
      // A complete pre-sunrise window can fall on the next civil day
      // while the festival card still belongs to the previous Panchang day.
      ...(cardDay && startDay === endDay && startDay !== cardDay
        ? {dateLabel: formatDateLabel(start, zone)} : {}),
      status: "calculated",
      note: "अष्टमी के अंतिम 24 मिनट और नवमी के प्रथम 24 मिनट। तिथि-संधि का समय चयनित पंचांग-गणना पर निर्भर है।"
    };
  },

  "ashadha-ghata-pratipada"(context) {
    const preferred = ashadhaGhataPreferredWindow(context);
    return preferred ? {...preferred, status:"calculated"} :
      {label:"घटस्थापना मुहूर्त",status:"unavailable",message:"इस स्थान पर प्रतिपदा का स्पष्ट पूर्वाह्न मुहूर्त सत्यापित नहीं हुआ।"};
  },

  "sharad-navratri-calendar-only"() {
    return {label:"शारदीय नवरात्र प्रारम्भ",status:"rule-pending"};
  },

  "ghata-sthapana"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const pratipadaEnd = validDate(context.tithiEndTime);
    if (!sunrise || !sunset || !pratipadaEnd || sunset <= sunrise) {
      return {
        label: "घटस्थापना मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्योदय और प्रतिपदा की समाप्ति का समय उपलब्ध नहीं है।"
      };
    }

    let avoidUntil = sunrise;
    let missingAvoidEnd = false;
    const avoidNotes = [];
    if (isChitra(context.nakshatra)) {
      const end = validDate(context.nakshatraEndTime);
      if (end) avoidUntil = laterDate(avoidUntil, end);
      else missingAvoidEnd = true;
      avoidNotes.push("चित्रा नक्षत्र से बचने का प्रयास");
    }
    if (isVaidhriti(context.yoga)) {
      const end = validDate(context.yogaEndTime);
      if (end) avoidUntil = laterDate(avoidUntil, end);
      else missingAvoidEnd = true;
      avoidNotes.push("वैधृति योग से बचने का प्रयास");
    }

    // The preferred window is the first third of daylight, while Pratipada
    // remains in force. If the avoided yoga/nakshatra consumes that window,
    // the traditional fallback is Abhijit rather than an afternoon time.
    const firstThirdEnd = new Date(sunrise.getTime() + (sunset.getTime() - sunrise.getTime()) / 3);
    const preferredStart = laterDate(sunrise, avoidUntil);
    const preferredEnd = earlierDate(firstThirdEnd, earlierDate(sunset, pratipadaEnd));
    const preferred = missingAvoidEnd
      ? null
      : interval(preferredStart, preferredEnd, "घटस्थापना मुहूर्त");
    if (preferred) {
      return {
        ...preferred,
        status: "calculated",
        note: avoidNotes.length
          ? "प्रतिपदा-व्याप्ति में; " + avoidNotes.join(" तथा ") + " करते हुए।"
          : "प्रतिपदा-व्याप्ति में स्थानीय दिनमान के अनुसार।"
      };
    }

    // If the avoided period leaves no valid window, use Abhijit only when
    // the complete interval still falls within Pratipada and daylight. This
    // project also suppresses Abhijit on Wednesday.
    if (localWeekday(context.date, context.timeZone) === 3) {
      return {
        label: "घटस्थापना मुहूर्त",
        status: "not-applicable",
        message: "बुधवार को इस नियम के अनुसार अभिजित विकल्प लागू नहीं होता।"
      };
    }
    const fallback = fractionInterval(sunrise, sunset, 7 / 15, 8 / 15, "घटस्थापना — अभिजित मुहूर्त");
    if (fallback && fallback.start >= sunrise && fallback.end <= sunset && fallback.end <= pratipadaEnd) {
      return {
        ...fallback,
        status: "calculated",
        note: "चित्रा नक्षत्र/वैधृति योग से बचने का समय उपलब्ध न होने पर अभिजित मुहूर्त का विकल्प।"
      };
    }
    return {
      label: "घटस्थापना मुहूर्त",
      status: "unavailable",
      message: "प्रतिपदा-व्याप्ति में उपयुक्त समय उपलब्ध नहीं है; आवश्यक तिथि और योग-अवधि के बिना मुहूर्त अनुमानित नहीं किया जाएगा।"
    };
  },


  "samaveda-upakarma-aparahna"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const namedHasta = collectNamedIntervals(context.nakshatras, isHasta)[0];
    if (!sunrise || !sunset || sunset <= sunrise) {
      return {
        label: "सामवेदी उपाकर्म — अपराह्न काल",
        status: "unavailable",
        message: "स्थानीय सूर्योदय और सूर्यास्त उपलब्ध नहीं हैं; उपाकर्म-काल की गणना नहीं की गई।"
      };
    }

    const hastaStart = namedHasta && namedHasta.start;
    const hastaEnd = namedHasta && namedHasta.end;
    if (!hastaStart || !hastaEnd || hastaEnd <= hastaStart) {
      return {
        label: "सामवेदी उपाकर्म — अपराह्न काल",
        status: "unavailable",
        message: "हस्त नक्षत्र की आरम्भ और समाप्ति अवधि उपलब्ध नहीं है; अनुमानित समय नहीं दिखाया गया।"
      };
    }

    // Sāmaveda Upākarma is an Aparāhṇa rite. Aparāhṇa is the fourth
    // of five equal divisions of the local daylight interval.
    const dayDuration = sunset.getTime() - sunrise.getTime();
    const aparahnaStart = new Date(sunrise.getTime() + dayDuration * 3 / 5);
    const aparahnaEnd = new Date(sunrise.getTime() + dayDuration * 4 / 5);
    const window = interval(
      laterDate(hastaStart, aparahnaStart),
      earlierDate(hastaEnd, aparahnaEnd),
      "सामवेदी उपाकर्म — हस्त नक्षत्र अपराह्न व्याप्ति",
      "भाद्रपद शुक्ल पक्ष के हस्त नक्षत्र और स्थानीय दिनमान के चौथे भाग (अपराह्न) की संयुक्त अवधि।"
    );
    if (!window) {
      return {
        label: "सामवेदी उपाकर्म — अपराह्न काल",
        status: "unavailable",
        message: "इस दिन हस्त नक्षत्र और अपराह्न काल की संयुक्त व्याप्ति नहीं मिली।"
      };
    }
    return { ...window, status: "calculated" };
  },

  "navratri-parana"(context) {
    const sunrise=validDate(context.sunrise), sunset=validDate(context.sunset);
    const label="नवरात्र पारण समय";
    const unavailable={label,status:"unavailable"};
    if(!sunrise||!sunset||sunset<=sunrise)return unavailable;
    const intervals=collectNamedIntervals([
      ...(context.tithis||[]),
      {index:context.tithi,start:context.tithiStartTime,end:context.tithiEndTime}
    ],item=>tithiIndex(item)===9);
    // Nirnaya Sindhu: सा च दशम्यां कार्या। First daylight Dashami.
    // The current local day must actually contain a Dashami interval.
    const first=intervals.find(x=>x.start<sunset&&x.end>sunrise);
    if(!first)return unavailable;
    const time=laterDate(first.start,sunrise);
    return {label:label+" — इसके बाद",status:"calculated",time};
  },

  "ekadashi-parana"(context) {
    const sunrise = validDate(context.nextSunrise);
    const sunset = validDate(context.nextSunset);
    const sunriseIntervals = [
      { index: context.tithi, start: context.tithiStartTime, end: context.tithiEndTime },
      { index: context.nextTithi, start: context.nextTithiStartTime, end: context.nextTithiEndTime }
    ];
    // A late-starting Dwadashi can continue beyond the second daily array.
    // Its full bounds are then supplied by the following sunrise's Panchang.
    const finalIndex = tithiIndex(context.lastParanaDayTithi);
    if ([11, 26].includes(finalIndex) && Number(context.nextTithi) !== finalIndex &&
        context.nextTithi != null) {
      const following = context.getFollowingPanchang?.();
      if (!following || following.tithi !== finalIndex ||
          !following.tithiStartTime || !following.tithiEndTime) {
        return { label: "एकादशी पारण काल", status: "unavailable",
          message: "पारण के लिए द्वादशी की पूरी अवधि उपलब्ध नहीं है।" };
      }
      sunriseIntervals.push({ index: following.tithi, start: following.tithiStartTime, end: following.tithiEndTime });
    }
    const tithis = collectTithiIntervals(context.tithis, sunriseIntervals);
    if (!sunrise || !sunset || sunset <= sunrise || !tithis.length) {
      return {
        label: "एकादशी पारण काल",
        status: "unavailable",
        message: "पारण के लिए अगले दिन का स्थानीय सूर्योदय, सूर्यास्त और तिथि-अवधि उपलब्ध नहीं है।"
      };
    }

    // The event is dated on the Smarta fasting day. Use the actual Dwadashi
    // interval and the following local day's sunrise/sunset; never infer a clock time.
    const dwadashi = tithis.find(item =>
      item.end > new Date(sunrise.getTime() - 36 * 60 * 60 * 1000) &&
      item.start < new Date(sunrise.getTime() + 36 * 60 * 60 * 1000)
    );
    if (!dwadashi) {
      return {
        label: "एकादशी पारण काल",
        status: "unavailable",
        message: "द्वादशी की वास्तविक शुरुआत और समाप्ति नहीं मिली; अनुमानित पारण समय नहीं दिखाया जा रहा है।"
      };
    }

    // A kshaya Dwadashi can be wholly between two sunrises. The library's
    // daily rows may start one minute after the preceding tithi's exact end.
    // Use that measured transition only for the immediately following tithi,
    // and only when the two independently supplied bounds agree within 1 min.
    const precedingEnd = validDate(context.nextTithiEndTime);
    const nextIndex = Number(context.nextTithi);
    const startOffset = precedingEnd ? dwadashi.start - precedingEnd : Infinity;
    const exactStart = [10, 25].includes(nextIndex) && dwadashi.index === nextIndex + 1 &&
      precedingEnd && precedingEnd >= sunrise && precedingEnd < dwadashi.end &&
      startOffset >= 0 && startOffset <= 60000 ? precedingEnd : dwadashi.start;
    const calculation = calculateEkadashiParanaWindow({
      sunrise,
      sunset,
      dwadashiStart: exactStart,
      dwadashiEnd: dwadashi.end
    });
    const dateLabel = formatDateLabel(sunrise, context.timeZone);

    if (calculation.status === "parana-after-dwadashi-ended-before-sunrise") {
      return {
        label: "एकादशी पारण",
        status: "calculated",
        time: sunrise,
        date: sunrise,
        dateLabel,
        calculationStatus: calculation.status,
        note: "द्वादशी तिथि सूर्योदय से पहले समाप्त हो चुकी है। इस अपवाद में स्थानीय सूर्योदय के तुरंत बाद पारण करें।"
      };
    }

    const start = validDate(calculation.windowStart);
    const end = validDate(calculation.windowEnd);
    if (!start || !end || end <= start ||
        !["morning-window", "afternoon-window"].includes(calculation.status)) {
      return {
        label: "एकादशी पारण काल",
        status: "unavailable",
        message: "हरिवासर, प्रातःकाल, मध्याह्न और द्वादशी-समाप्ति के नियमों से पारण-अवधि निर्धारित नहीं हो सकी।"
      };
    }

    const window = interval(start, end, "एकादशी पारण काल");
    return {
      ...window,
      status: "calculated",
      date: sunrise,
      dateLabel,
      calculationStatus: calculation.status,
      hariVasaraEnd: validDate(calculation.hariVasaraEnd),
      note: calculation.status === "morning-window"
        ? "हरिवासर समाप्त होने के बाद, प्रातःकाल और द्वादशी तिथि के भीतर पारण करें।"
        : "हरिवासर के कारण प्रातःकाल का समय नहीं मिला। मध्याह्न से बचकर उसके बाद और द्वादशी समाप्त होने से पहले पारण करें।"
    };
  },

  "pradosh-trayodashi-overlap"(context) {
    return rules["pradosh-kala"](context);
  },

  "pradosh-kala"(context) {
    const overlapOnly = context.event?.muhurtaRule === "pradosh-trayodashi-overlap";
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const paksha = /^(शुक्ल|कृष्ण) त्रयोदशी$/u.exec(context.event?.hinduTithi ?? "")?.[1];
    const expectedIndex = paksha === "शुक्ल" ? 12 : paksha === "कृष्ण" ? 27 : null;
    const trayodashi = collectNamedIntervals(context.tithis, item => {
      const index = tithiIndex(item);
      if (overlapOnly) return expectedIndex !== null && Number(item?.index) === expectedIndex;
      return index === 12 || index === 27 || /trayodashi|त्रयोदशी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !trayodashi.length) {
      return {
        label: "प्रदोष व्रत — प्रदोषकाल",
        status: "unavailable",
        message: "स्थानीय सूर्यास्त, अगले सूर्योदय और त्रयोदशी की वास्तविक अवधि उपलब्ध नहीं है; अनुमानित पूजा-समय नहीं दिखाया गया।"
      };
    }
    const pradoshEnd = new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5);
    const window = windowWithin(
      sunset, pradoshEnd, trayodashi,
      "प्रदोष व्रत — प्रदोषकाल",
      "स्थानीय सूर्यास्त के बाद रात्रिमान के प्रथम पाँचवें भाग और त्रयोदशी की संयुक्त व्याप्ति।"
    );
    if (!window) {
      const fallback=overlapOnly ? null : verifiedPradoshaFallback(context);
      if(fallback){
        return {
          label:"प्रदोष व्रत — प्रदोषकाल",status:"calculated",
          windows:[interval(fallback.start,fallback.end,"प्रदोष व्रत — प्रदोषकाल")],
          note:"त्रयोदशी की प्रदोषकाल में व्याप्ति नहीं है; व्रत-निर्णय के अनुसार प्रदोषकाल में शिवपूजन करें।",
          calculationStatus:"verified-no-trayodashi-overlap"
        };
      }
      return {
        label: "प्रदोष व्रत — प्रदोषकाल",
        status: "unavailable",
        message: "स्थानीय प्रदोषकाल में त्रयोदशी की व्याप्ति नहीं मिली; पूजा-समय अनुमानित नहीं किया गया।"
      };
    }
    return {
      label: "प्रदोष व्रत — प्रदोषकाल",
      status: "calculated",
      windows: [window],
      note: "भगवान शिव का पूजन सूर्यास्त के बाद प्रदोषकाल में करें।"
    };
  },

  "govatsa-dwadashi-calendar-only"() {
    return {label:"गोवत्स द्वादशी",status:"rule-pending"};
  },

  "govatsa-dwadashi-pradosh-kala"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const dwadashi = collectNamedIntervals(context.tithis, item => {
      const index = tithiIndex(item);
      return index === 11 || index === 26 || /dwadashi|द्वादशी/.test(normalizedName(item));
    });
    const label = "गोवत्स द्वादशी — प्रदोषकाल";
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !dwadashi.length) {
      return {
        label,
        status: "unavailable",
        message: "स्थानीय सूर्यास्त, अगले सूर्योदय और द्वादशी की वास्तविक अवधि उपलब्ध नहीं है; गोवत्स पूजा-समय का अनुमान नहीं दिखाया गया।"
      };
    }
    const pradoshEnd = new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5);
    const window = windowWithin(
      sunset, pradoshEnd, dwadashi,
      label,
      "स्थानीय सूर्यास्त के बाद रात्रिमान के प्रथम पाँचवें भाग और कार्तिक कृष्ण द्वादशी की संयुक्त व्याप्ति।"
    );
    if (!window) {
      return {
        label,
        status: "unavailable",
        message: "स्थानीय प्रदोषकाल में द्वादशी की व्याप्ति नहीं मिली; गोवत्स पूजा-समय अनुमानित नहीं किया गया।"
      };
    }
    return {
      label,
      status: "calculated",
      windows: [window],
      note: "गाय और बछड़े का पूजन द्वादशी-व्याप्त प्रदोषकाल में करें।"
    };
  },

  // The later calendar day has no Trayodashi-Pradosha intersection.
  "dhanteras-calendar-only"() {
    return { label: "धनतेरस", status: "rule-pending" };
  },

  "dhanteras-muhurta"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const tithis = collectNamedIntervals(context.tithis, item => {
      const index = tithiIndex(item);
      return index === 12 || index === 27 || /trayodashi|त्रयोदशी/.test(normalizedName(item));
    });
    if (!sunrise || !sunset || !nextSunrise || sunset <= sunrise || nextSunrise <= sunset || !tithis.length) {
      return {
        label: "धनतेरस — खरीदारी और पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्योदय-सूर्यास्त और त्रयोदशी की वास्तविक समय-सीमा उपलब्ध नहीं है; अनुमानित मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }

    const windows = [];
    const dayDuration = sunset.getTime() - sunrise.getTime();
    const weekday = localWeekday(context.date, context.timeZone);
    const sequences = [
      ["Udveg","Chal","Labh","Amrit","Kaal","Shubh","Rog","Udveg"],
      ["Amrit","Kaal","Shubh","Rog","Udveg","Chal","Labh","Amrit"],
      ["Rog","Udveg","Chal","Labh","Amrit","Kaal","Shubh","Rog"],
      ["Labh","Amrit","Kaal","Shubh","Rog","Udveg","Chal","Labh"],
      ["Shubh","Rog","Udveg","Chal","Labh","Amrit","Kaal","Shubh"],
      ["Chal","Labh","Amrit","Kaal","Shubh","Rog","Udveg","Chal"],
      ["Kaal","Shubh","Rog","Udveg","Chal","Labh","Amrit","Kaal"]
    ];
    const names = { Amrit: "अमृत चौघड़िया", Shubh: "शुभ चौघड़िया", Labh: "लाभ चौघड़िया", Chal: "चर चौघड़िया" };
    const favorable = new Set(["Amrit","Shubh","Labh","Chal"]);
    if (dayDuration > 0 && Number.isInteger(weekday) && sequences[weekday]) {
      for (let i = 0; i < 8; i++) {
        const kind = sequences[weekday][i];
        if (!favorable.has(kind)) continue;
        const start = new Date(sunrise.getTime() + dayDuration * i / 8);
        const end = new Date(sunrise.getTime() + dayDuration * (i + 1) / 8);
        const overlap = windowWithin(start, end, tithis, names[kind], "दिनमान के आठ बराबर भागों पर आधारित स्थानीय चौघड़िया; त्रयोदशी-व्याप्ति के भीतर।");
        if (overlap) windows.push(overlap);
      }
    }

    // Night Choghadiya begins at local sunset. Its weekday sequence differs
    // from the daytime sequence; include only favourable slots overlapping Trayodashi.
    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const nightSequences = [
      ["Shubh","Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh"],
      ["Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh","Amrit"],
      ["Chal","Rog","Kaal","Labh","Udveg","Shubh","Amrit","Chal"],
      ["Labh","Udveg","Shubh","Amrit","Chal","Rog","Kaal","Labh"],
      ["Shubh","Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh"],
      ["Rog","Kaal","Labh","Udveg","Shubh","Amrit","Chal","Rog"],
      ["Kaal","Labh","Udveg","Shubh","Amrit","Chal","Rog","Kaal"]
    ];
    if (nightDuration > 0 && Number.isInteger(weekday) && nightSequences[weekday]) {
      for (let i = 0; i < 8; i++) {
        const kind = nightSequences[weekday][i];
        if (!favorable.has(kind)) continue;
        const start = new Date(sunset.getTime() + nightDuration * i / 8);
        const end = new Date(sunset.getTime() + nightDuration * (i + 1) / 8);
        const overlap = windowWithin(start, end, tithis, names[kind], "रात्रिमान के आठ बराबर भागों पर आधारित स्थानीय चौघड़िया; त्रयोदशी-व्याप्ति के भीतर।");
        if (overlap) windows.push(overlap);
      }
    }
    // Trayodashi may continue after the following sunrise. Include the next
    // morning's favourable Choghadiya only for the remaining Trayodashi interval.
    const nextSunset = validDate(context.nextSunset);
    const nextDayDuration = nextSunset && nextSunset.getTime() - nextSunrise.getTime();
    const nextWeekday = localWeekday(nextSunrise, context.timeZone);
    if (Number.isFinite(nextDayDuration) && nextDayDuration > 0 &&
        Number.isInteger(nextWeekday) && sequences[nextWeekday]) {
      for (let i = 0; i < 8; i++) {
        const kind = sequences[nextWeekday][i];
        if (!favorable.has(kind)) continue;
        const start = new Date(nextSunrise.getTime() + nextDayDuration * i / 8);
        const end = new Date(nextSunrise.getTime() + nextDayDuration * (i + 1) / 8);
        const overlap = windowWithin(start, end, tithis, names[kind],
          "अगले दिन के दिनमान पर आधारित शुभ चौघड़िया; त्रयोदशी-व्याप्ति के भीतर।");
        if (overlap) windows.push(overlap);
      }
    }

    windows.sort((a, b) => a.start - b.start);

    if (!windows.length) {
      const purchase = windowWithin(sunrise, sunset, tithis, "खरीदारी — त्रयोदशी-व्याप्ति", "यह समय केवल स्थानीय दिनमान और त्रयोदशी के साझा भाग को दर्शाता है; चौघड़िया उपलब्ध न होने से इसे विशेष चौघड़िया मुहूर्त न मानें।");
      if (purchase) windows.push(purchase);
    }

    const pradoshMinutes = Math.round((nextSunrise.getTime() - sunset.getTime()) / 5 / 60000);
    const pradoshEnd = new Date(sunset.getTime() + pradoshMinutes * 60000);
    const pradosh = windowWithin(sunset, pradoshEnd, tithis, "मुख्य धनतेरस पूजन — प्रदोष काल", "त्रयोदशी-व्याप्ति और प्रदोष काल का साझा समय।");
    const fixedLagna = (context.sthirLagnaWindows || []).find(w =>
      /vrishabha|वृषभ|taurus/i.test(String(w.name || w.rashi || "")) &&
      validDate(w.end) > sunset && validDate(w.start) < pradoshEnd
    );
    let fixed = null;
    if (pradosh && fixedLagna) {
      fixed = interval(
        laterDate(pradosh.start, validDate(fixedLagna.start)),
        earlierDate(pradosh.end, validDate(fixedLagna.end)),
        "मुख्य धनतेरस पूजन — वृषभ स्थिर लग्न",
        "त्रयोदशी, प्रदोष और उपलब्ध वृषभ स्थिर लग्न की संयुक्त व्याप्ति।"
      );
    }
    if (fixed) {
      windows.push(fixed);
      windows.push({
        ...pradosh,
        label: "वैकल्पिक धनतेरस पूजा — प्रदोष काल",
        note: "वृषभ स्थिर लग्न के मुख्य समय के अतिरिक्त प्रदोष में त्रयोदशी-व्याप्ति का वैकल्पिक समय।"
      });
    } else if (pradosh) {
      // जब वृषभ स्थिर लग्न का साझा समय उपलब्ध न हो, प्रदोष ही मुख्य पूजन विकल्प है।
      windows.push(pradosh);
    }

    if (!windows.length) {
      return {
        label: "धनतेरस — खरीदारी और पूजा मुहूर्त",
        status: "unavailable",
        message: "चुने गए नगर में त्रयोदशी के साथ खरीदारी या प्रदोष-पूजा की कोई साझा समयावधि इस गणना में नहीं मिली।"
      };
    }
    return {
      label: "धनतेरस — खरीदारी और पूजा मुहूर्त",
      status: "calculated",
      date: sunrise,
      dateLabel: formatDateLabel(sunrise, context.timeZone),
      windows,
      note: "खरीदारी के लिए त्रयोदशी-व्याप्ति में शुभ चौघड़िया विकल्प दिखाए गए हैं। पूजा का समय स्थानीय प्रदोष और त्रयोदशी के साझा भाग से निकाला गया है; वृषभ स्थिर लग्न तभी दिखेगा जब स्थानीय गणना उपलब्ध हो।"
    };
  },

  "diwali-lakshmi-puja"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const tithis = collectNamedIntervals(context.tithis, item => isAmavasya(item) || isAmavasya(item.name));
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !tithis.length) {
      return {
        label: "दीपावली में लक्ष्मी-गणेश पूजन के मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्यास्त, अगले सूर्योदय और अमावस्या की वास्तविक समय-सीमा उपलब्ध नहीं है।"
      };
    }

    const pradoshStart = sunset;
    const pradoshEnd = new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5);
    const pradosh = windowWithin(
      pradoshStart, pradoshEnd, tithis,
      "मुख्य लक्ष्मी-गणेश पूजन — प्रदोष काल",
      "कार्तिक अमावस्या और सूर्यास्त के बाद के प्रदोष काल का साझा समय।"
    );

    const windows = [];
    const sunrise = validDate(context.sunrise);
    const weekday = localWeekday(context.date, context.timeZone);
    const sequences = [
      ["Udveg","Chal","Labh","Amrit","Kaal","Shubh","Rog","Udveg"],
      ["Amrit","Kaal","Shubh","Rog","Udveg","Chal","Labh","Amrit"],
      ["Rog","Udveg","Chal","Labh","Amrit","Kaal","Shubh","Rog"],
      ["Labh","Amrit","Kaal","Shubh","Rog","Udveg","Chal","Labh"],
      ["Shubh","Rog","Udveg","Chal","Labh","Amrit","Kaal","Shubh"],
      ["Chal","Labh","Amrit","Kaal","Shubh","Rog","Udveg","Chal"],
      ["Kaal","Shubh","Rog","Udveg","Chal","Labh","Amrit","Kaal"]
    ];
    const nightSequences = [
      ["Shubh","Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh"],
      ["Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh","Amrit"],
      ["Chal","Rog","Kaal","Labh","Udveg","Shubh","Amrit","Chal"],
      ["Labh","Udveg","Shubh","Amrit","Chal","Rog","Kaal","Labh"],
      ["Shubh","Amrit","Chal","Rog","Kaal","Labh","Udveg","Shubh"],
      ["Rog","Kaal","Labh","Udveg","Shubh","Amrit","Chal","Rog"],
      ["Kaal","Labh","Udveg","Shubh","Amrit","Chal","Rog","Kaal"]
    ];
    const choghadiyaNames = {
      Amrit: "अमृत चौघड़िया", Shubh: "शुभ चौघड़िया",
      Labh: "लाभ चौघड़िया", Chal: "चर चौघड़िया"
    };
    const choghadiyaLabel = kind => kind === "Chal"
      ? "चर चौघड़िया — दीपावली पूजन का वैकल्पिक समय"
      : choghadiyaNames[kind] + " — वैकल्पिक शुभ समय";
    const choghadiyaNote = kind => kind === "Chal"
      ? "दीपावली पूजन के लिए एक वैकल्पिक चौघड़िया समय।"
      : "अमावस्या-व्याप्त चौघड़िया का वैकल्पिक समय।";
    const favourable = new Set(["Amrit","Shubh","Labh","Chal"]);
    const choghadiyaWindows = [];
    if (sunrise && sunset > sunrise && Number.isInteger(weekday) && sequences[weekday]) {
      const dayDuration = sunset.getTime() - sunrise.getTime();
      for (let i = 0; i < 8; i++) {
        const kind = sequences[weekday][i];
        if (!favourable.has(kind)) continue;
        const start = new Date(sunrise.getTime() + dayDuration * i / 8);
        const end = new Date(sunrise.getTime() + dayDuration * (i + 1) / 8);
        const overlap = windowWithin(start, end, tithis,
          choghadiyaLabel(kind),
          choghadiyaNote(kind));
        if (overlap) choghadiyaWindows.push(overlap);
      }
    }
    const nightDurationForChoghadiya = nextSunrise.getTime() - sunset.getTime();
    if (nightDurationForChoghadiya > 0 && Number.isInteger(weekday) && nightSequences[weekday]) {
      for (let i = 0; i < 8; i++) {
        const kind = nightSequences[weekday][i];
        if (!favourable.has(kind)) continue;
        const start = new Date(sunset.getTime() + nightDurationForChoghadiya * i / 8);
        const end = new Date(sunset.getTime() + nightDurationForChoghadiya * (i + 1) / 8);
        const overlap = windowWithin(start, end, tithis,
          choghadiyaLabel(kind),
          choghadiyaNote(kind));
        if (overlap) choghadiyaWindows.push(overlap);
      }
    }
    const fixedLagnaWindows = Array.isArray(context.sthirLagnaWindows)
      ? context.sthirLagnaWindows
      : [];
    const findLagna = pattern => fixedLagnaWindows.find(w =>
      pattern.test(String(w.name || w.rashi || ""))
    );
    const fixedLagna = findLagna(/vrishabha|वृषभ|taurus/i);
    let hasVrishabhaPradoshOverlap = false;
    if (fixedLagna) {
      const lagnaWindow = pradosh
        ? interval(
            laterDate(pradosh.start, validDate(fixedLagna.start)),
            earlierDate(pradosh.end, validDate(fixedLagna.end)),
            "सर्वोत्तम लक्ष्मी पूजन — वृषभ लग्न (स्थिर लग्न)",
            "प्रदोष काल, अमावस्या और वृषभ लग्न (स्थिर लग्न) की संयुक्त व्याप्ति।"
          )
        : windowWithin(
            validDate(fixedLagna.start),
            validDate(fixedLagna.end),
            tithis,
            "वृषभ लग्न (स्थिर लग्न) — अमावस्या में वैकल्पिक समय",
            "अमावस्या में वृषभ लग्न (स्थिर लग्न) का समय।"
          );
      if (lagnaWindow) {
        windows.push(lagnaWindow);
        hasVrishabhaPradoshOverlap = !!pradosh;
      }
    }

    // Show the other fixed signs as secondary Amavasya options. Vrishabha
    // during Pradosh remains the primary household recommendation.
    const additionalFixedLagnas = [
      {
        pattern: /vrishchika|वृश्चिक|scorpio/i,
        name: "वृश्चिक",
        label: "वृश्चिक स्थिर लग्न — वैकल्पिक पूजन समय",
        note: "अमावस्या में वृश्चिक स्थिर लग्न का वैकल्पिक समय।"
      },
      {
        pattern: /kumbha|कुम्भ|कुंभ|aquarius/i,
        name: "कुंभ",
        label: "कुंभ स्थिर लग्न — वैकल्पिक पूजन समय",
        note: "अमावस्या में कुंभ स्थिर लग्न का वैकल्पिक समय।"
      },
    ];
    for (const option of additionalFixedLagnas) {
      const lagna = findLagna(option.pattern);
      if (!lagna) continue;
      const overlap = windowWithin(
        validDate(lagna.start),
        validDate(lagna.end),
        tithis,
        option.label,
        option.note
      );
      if (overlap) windows.push(overlap);
    }

    // Daytime Abhijit (8th of 15) and Vijaya (11th of 15) are
    // supplementary task windows only when Amavasya is actually present.
    if (sunrise && sunset > sunrise) {
      const dayDuration = sunset.getTime() - sunrise.getTime();
      const weekdayForDayMuhurtas = localWeekday(context.date, context.timeZone);
      if (weekdayForDayMuhurtas !== 3) {
        const abhijit = windowWithin(
          new Date(sunrise.getTime() + dayDuration * 7 / 15),
          new Date(sunrise.getTime() + dayDuration * 8 / 15),
          tithis,
          "अभिजित् मुहूर्त — दिन के पूरक कार्य हेतु",
          "अमावस्या-व्याप्त दिन का अभिजित् मुहूर्त।"
        );
        if (abhijit) windows.push(abhijit);
      }
      const vijaya = windowWithin(
        new Date(sunrise.getTime() + dayDuration * 10 / 15),
        new Date(sunrise.getTime() + dayDuration * 11 / 15),
        tithis,
        "विजय मुहूर्त — दिन के पूरक व्यापार/लेखा कार्य हेतु",
        "अमावस्या-व्याप्त दिन का विजय मुहूर्त।"
      );
      if (vijaya) windows.push(vijaya);
    }

    // Hora follows the same sunrise/sunset-based 12 day + 12 night
    // sequence used by extra-panchang.js. Treat benefic horas as secondary
    // overlays inside the already Amavasya-qualified Pradosh interval.
    if (pradosh && sunrise && sunset > sunrise && nextSunrise > sunset) {
      const horaPlanets = ["सूर्य","शुक्र","बुध","चन्द्र","शनि","गुरु","मंगल"];
      const dayLordIndex = { 0:0, 1:3, 2:6, 3:2, 4:5, 5:1, 6:4 };
      const weekdayForHora = localWeekday(context.date, context.timeZone);
      const firstPlanetIndex = dayLordIndex[weekdayForHora];
      if (Number.isInteger(firstPlanetIndex)) {
        const dayHoraMs = (sunset.getTime() - sunrise.getTime()) / 12;
        const nightHoraMs = (nextSunrise.getTime() - sunset.getTime()) / 12;
        for (let i = 0; i < 24; i++) {
          const isDayHora = i < 12;
          const startMs = isDayHora
            ? sunrise.getTime() + i * dayHoraMs
            : sunset.getTime() + (i - 12) * nightHoraMs;
          const endMs = isDayHora
            ? sunrise.getTime() + (i + 1) * dayHoraMs
            : sunset.getTime() + (i - 11) * nightHoraMs;
          const planet = horaPlanets[(firstPlanetIndex + i) % horaPlanets.length];
          if (!["शुक्र","बुध","गुरु"].includes(planet)) continue;
          const overlap = windowWithin(
            new Date(startMs),
            new Date(endMs),
            [pradosh],
            planet + " होरा — प्रदोष में पूरक समय",
            "प्रदोष और अमावस्या के भीतर " + planet + " होरा।"
          );
          if (overlap) windows.push(overlap);
        }
      }
    }

    if (pradosh) {
      windows.push({
        ...pradosh,
        label: hasVrishabhaPradoshOverlap
          ? "प्रदोष काल — अमावस्या-व्याप्ति"
          : "लक्ष्मी-गणेश पूजन — प्रदोष काल",
        note: hasVrishabhaPradoshOverlap
          ? "मुख्य वृषभ मुहूर्त के साथ प्रदोष की पूरी अवधि।"
          : "अमावस्या-व्याप्त प्रदोष काल।"
      });
    }

    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const nishitaStart = new Date(sunset.getTime() + nightDuration * 7 / 15);
    const nishitaEnd = new Date(sunset.getTime() + nightDuration * 8 / 15);
    const nishita = windowWithin(
      nishitaStart, nishitaEnd, tithis,
      "महानिशीथ काल — विशेष परंपराओं के लिए",
      "विशेष निशीथ उपासना के लिए।"
    );
    const simhaLagna = (context.sthirLagnaWindows || []).find(w =>
      /simha|सिंह|leo/i.test(String(w.name || w.rashi || "")) &&
      validDate(w.end) > nishitaStart && validDate(w.start) < nishitaEnd
    );
    if (simhaLagna) {
      const simhaAmavasya = windowWithin(
        validDate(simhaLagna.start),
        validDate(simhaLagna.end),
        tithis,
        "सिंह लग्न (स्थिर लग्न) — विशेष पूजन का वैकल्पिक समय",
        "कार्तिक अमावस्या और सिंह लग्न (स्थिर लग्न) की पूरी संयुक्त व्याप्ति; इसे सामान्य गृहस्थों के मुख्य प्रदोष मुहूर्त के बराबर न मानें।"
      );
      if (simhaAmavasya) windows.push(simhaAmavasya);
    }
    if (nishita && simhaLagna) {
      const simhaNishita = interval(
        laterDate(nishita.start, validDate(simhaLagna.start)),
        earlierDate(nishita.end, validDate(simhaLagna.end)),
        "महानिशीथ काल — सिंह लग्न (स्थिर लग्न) का संयुक्त समय",
        "महानिशीथ और सिंह लग्न (स्थिर लग्न) की वास्तविक साझा अवधि; पूरी महानिशीथ और पूरी सिंह लग्न अवधि ऊपर अलग-अलग दी गई हैं।"
      );
      windows.push(nishita);
      if (simhaNishita) windows.push(simhaNishita);
    } else if (nishita) {
      windows.push(nishita);
    }

    // Godhuli is a separate twilight interval useful for lighting lamps.
    // Keep it distinct from the primary Lakshmi-Ganesha puja window.
    const godhuli = windowWithin(
      new Date(sunset.getTime() - 24 * 60 * 1000),
      new Date(sunset.getTime() + 24 * 60 * 1000),
      tithis,
      "गोधूलि काल — दीपदान",
      "सूर्यास्त के आसपास दीपदान का समय।"
    );
    if (godhuli) windows.push(godhuli);

    // Keep Choghadiya as separately labelled alternatives, never as the
    // primary Lakshmi-Ganesha puja recommendation.
    windows.push(...choghadiyaWindows.sort((a, b) => a.start - b.start));

    // सभी पूजा, लग्न और चौघड़िया विकल्प वास्तविक आरम्भ-समय के क्रम में दिखें।
    windows.sort((a, b) => a.start.getTime() - b.start.getTime());

    if (!windows.length) {
      return {
        label: "दीपावली में लक्ष्मी-गणेश पूजन के मुहूर्त",
        status: "unavailable",
        message: "चुने गए नगर में प्रदोष/निशीथ काल और अमावस्या की व्याप्ति के बीच कोई साझा समयावधि इस गणना में नहीं मिली।"
      };
    }
    return {
      label: "दीपावली में लक्ष्मी-गणेश पूजन के मुहूर्त",
      status: "calculated",
      date: sunset,
      dateLabel: formatDateLabel(sunset, context.timeZone),
      windows
    };
  },

  "bhai-dooj-tilak"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const decision = context.bhaiDoojDateDecision;
    const currentDateKey = localDateKey(sunrise, context.timeZone);
    if (!decision || decision.status !== "calculated" || !decision.selectedDateKey) {
      return {
        label: "भाई दूज तिलक मुहूर्त",
        status: "unavailable",
        message: "धर्मसिंधु के दिन-निर्णय के लिए दोनों दिनों की अपराह्न-व्याप्ति जाँची नहीं जा सकी; मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }
    if (decision.selectedDateKey !== currentDateKey) {
      return {
        label: "भाई दूज तिलक मुहूर्त",
        status: "unavailable",
        message: "धर्मसिंधु के दिन-निर्णय के अनुसार पर्व की तारीख़ इस प्रविष्टि से मेल नहीं खाती; स्वीकृत पर्व-तिथि की समीक्षा आवश्यक है।"
      };
    }
    const tithis = collectNamedIntervals(context.tithis, item => {
      const name = normalizedName(item);
      const raw = item && typeof item === "object"
        ? item.index ?? item.number ?? item.value
        : item;
      // The project's tithi indices are zero-based: Shukla Dvitiya = 1.
      return Number(raw) === 1 ||
        /shukla.*dwitiya|शुक्ल.*द्वितीया/.test(name);
    });
    if (!sunrise || !sunset || sunset <= sunrise || !tithis.length) {
      return {
        label: "भाई दूज तिलक मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्योदय-सूर्यास्त और कार्तिक शुक्ल द्वितीया की वास्तविक समय-सीमा उपलब्ध नहीं है; अनुमानित मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }

    // Aparahna is the fourth of five equal parts of local daytime.
    const dayDuration = sunset.getTime() - sunrise.getTime();
    const roundMinute = value => new Date(Math.round(value / 60000) * 60000);
    const aparahnaStart = roundMinute(sunrise.getTime() + dayDuration * 3 / 5);
    const aparahnaEnd = roundMinute(sunrise.getTime() + dayDuration * 4 / 5);
    const tilakWindow = windowWithin(
      aparahnaStart,
      aparahnaEnd,
      tithis,
      "भाई दूज तिलक मुहूर्त — अपराह्न",
      "स्थानीय दिनमान के पाँच बराबर भागों में चौथा भाग (अपराह्न) और कार्तिक शुक्ल द्वितीया की संयुक्त व्याप्ति।"
    );
    if (!tilakWindow) {
      return {
        label: "भाई दूज तिलक मुहूर्त",
        status: "unavailable",
        message: "चुनी गई तिथि पर अपराह्न काल और कार्तिक शुक्ल द्वितीया की साझा अवधि नहीं मिली।"
      };
    }
    return {
      label: "भाई दूज तिलक मुहूर्त",
      status: "calculated",
      date: sunrise,
      dateLabel: formatDateLabel(sunrise, context.timeZone),
      windows: [tilakWindow],
      note: "धर्मसिंधु के यमद्वितीया दिन-निर्णय में दोनों दिनों की अपराह्न-व्याप्ति जाँची गई है।"
    };
  },

  "karwa-chauth-puja"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const moonrise = validDate(context.moonrise);
    const tithis = collectNamedIntervals(context.tithis, item => {
      const name = normalizedName(item);
      const raw = item && typeof item === "object"
        ? item.index ?? item.number ?? item.value
        : item;
      // The project's tithi sequence uses 18 for Krishna Chaturthi.
      return Number(raw) === 18 ||
        /krishna.*chaturthi|कृष्ण.*चतुर्थी/.test(name);
    });
    if (!sunrise || !sunset || !nextSunrise || nextSunrise <= sunset || !tithis.length) {
      return {
        label: "करवा चौथ पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्योदय-सूर्यास्त, अगले सूर्योदय और कृष्ण चतुर्थी की वास्तविक समय-सीमा उपलब्ध नहीं है; अनुमानित मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }

    // Published 2025/2026 Drik Panchang examples match one-tenth of local night.
    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const pujaWindow = windowWithin(
      sunset,
      new Date(sunset.getTime() + Math.round(nightDuration / 10 / 60000) * 60000),
      tithis,
      "करवा चौथ पूजा मुहूर्त",
      "स्थानीय सूर्यास्त से अगले सूर्योदय तक के रात्रिमान का दसवाँ भाग, कृष्ण चतुर्थी-व्याप्ति के भीतर।"
    );
    if (!pujaWindow) {
      return {
        label: "करवा चौथ पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय रात्रि के प्रथम दसवें भाग और कृष्ण चतुर्थी की व्याप्ति में साझा समय नहीं मिला।"
      };
    }

    const windows = [pujaWindow];
    if (moonrise && moonrise > sunrise) {
      windows.push(interval(
        sunrise,
        moonrise,
        "करवा चौथ व्रत समय",
        "स्थानीय सूर्योदय से चंद्रोदय तक; चंद्र-दर्शन के बाद व्रत-पारण की परंपरा।"
      ));
    }
    return {
      label: "करवा चौथ — पूजा और व्रत समय",
      status: "calculated",
      date: sunset,
      dateLabel: formatDateLabel(sunset, context.timeZone),
      windows
    };
  },

  "narak-chaturdashi-kshaya-abhyanga"(context) {
    const moonrise = validDate(context.moonrise);
    const sunrise = validDate(context.sunrise);
    const previousSunrise = validDate(context.previousSunrise);
    const previousMoonrise = validDate(context.previousMoonrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    if (!moonrise || !previousMoonrise || !sunrise || !previousSunrise || sunrise <= moonrise || !chaturdashi.length) {
      return { label: "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", status: "unavailable", message: "क्षय-तिथि के विशेष स्नान-काल के लिए दोनों दिनों के चंद्रोदय, सूर्योदय और कृष्ण चतुर्दशी की अवधि उपलब्ध नहीं है; समय नहीं दिखाया जा रहा है।" };
    }
    const previousArunodayaStart = new Date(previousSunrise.getTime() - 96 * 60 * 1000);
    const currentArunodayaStart = new Date(sunrise.getTime() - 96 * 60 * 1000);
    const kshayaInterval = chaturdashi.find(candidate => {
      const missesPreviousArunodaya = candidate.end <= previousArunodayaStart || candidate.start >= previousSunrise;
      const missesCurrentArunodaya = candidate.end <= currentArunodayaStart || candidate.start >= sunrise;
      const missesPreviousChandrodaya = previousMoonrise <= candidate.start || previousMoonrise >= candidate.end;
      const missesCurrentChandrodaya = moonrise <= candidate.start || moonrise >= candidate.end;
      return missesPreviousArunodaya && missesCurrentArunodaya &&
        missesPreviousChandrodaya && missesCurrentChandrodaya &&
        candidate.end > previousSunrise.getTime() - 36 * 60 * 60 * 1000 &&
        moonrise > candidate.end && moonrise < sunrise;
    });
    if (!kshayaInterval) {
      return { label: "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", status: "unavailable", message: "दोनों दिनों के अरुणोदय तथा चंद्रोदय में चतुर्दशी की अनुपस्थिति और दूसरे दिन का स्नान-काल एक साथ सत्यापित नहीं हुआ; समय नहीं दिखाया जा रहा है।" };
    }
    const bath = interval(
      moonrise,
      sunrise,
      "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त",
      "धर्मसिंधु के विशेष क्षय-तिथि निर्णय के अनुसार दूसरे दिन चंद्रोदय से सूर्योदय तक का स्नान-काल।"
    );
    return { label: "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", status: "calculated", date: sunrise, dateLabel: formatDateLabel(sunrise, context.timeZone), windows: [bath] };
  },

  "narak-chaturdashi-abhyanga"(context) {
    const moonrise = validDate(context.moonrise);
    const sunrise = validDate(context.sunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    if (!moonrise || !sunrise || sunrise <= moonrise || !chaturdashi.length) {
      return { label: "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", status: "unavailable", message: "स्थानीय चंद्रोदय, सूर्योदय और कृष्ण चतुर्दशी की वास्तविक अवधि उपलब्ध नहीं है; समय नहीं दिखाया जा रहा है।" };
    }
    const bath = windowWithin(moonrise, sunrise, chaturdashi, "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", "स्थानीय चंद्रोदय से सूर्योदय तक और कृष्ण चतुर्दशी की वास्तविक व्याप्ति का साझा समय।");
    if (!bath) {
      return { label: "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", status: "unavailable", message: "चंद्रोदय से सूर्योदय के बीच कृष्ण चतुर्दशी की व्याप्ति नहीं मिली; अनुमानित समय नहीं दिखाया जा रहा है।" };
    }
    const { note: windowNote, ...bathResult } = bath;
    return { ...bathResult, status: "calculated", date: sunrise, dateLabel: formatDateLabel(sunrise, context.timeZone), windows: [bath] };
  },
  moonrise(context) {
    const time = validDate(context.moonrise);
    if (!time) {
      return {
        label: "स्थानीय चंद्रोदय / अर्घ्य का समय",
        status: "unavailable",
        message: "इस स्थान का चंद्रोदय समय उपलब्ध नहीं है।"
      };
    }
    return {
      label: "स्थानीय चंद्रोदय / अर्घ्य का समय",
      status: "calculated",
      time,
      note: "चंद्रोदय के बाद अर्घ्य दें।"
    };
  },

  abhijit(context) {
    if (localWeekday(context.date, context.timeZone) === 3) {
      return {
        label: "अभिजित मुहूर्त",
        status: "not-applicable",
        message: "बुधवार को अभिजित मुहूर्त मान्य नहीं।"
      };
    }
    const result = fractionInterval(context.sunrise, context.sunset, 7 / 15, 8 / 15, "अभिजित मुहूर्त");
    return result ? { ...result, status: "calculated" } : null;
  },

  "vinayaka-chaturthi-madhyahna"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const chaturthi = collectNamedIntervals(context.tithis, item => {
      const name = normalizedName(item);
      const raw = item && typeof item === "object"
        ? item.index ?? item.number ?? item.value
        : item;
      return Number(raw) === 3 ||
        /shukla.*chaturthi|शुक्ल.*चतुर्थी/.test(name);
    });
    if (!sunrise || !sunset || sunset <= sunrise || !chaturthi.length) {
      return {
        label: "विनायक चतुर्थी मध्याह्न पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्योदय-सूर्यास्त और शुक्ल चतुर्थी की वास्तविक समय-सीमा उपलब्ध नहीं है; अनुमानित पूजा-मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }
    const madhyahna = fractionInterval(sunrise, sunset, 2 / 5, 3 / 5, "मध्याह्न काल");
    const pujaWindow = madhyahna && windowWithin(
      madhyahna.start,
      madhyahna.end,
      chaturthi,
      "विनायक चतुर्थी पूजा मुहूर्त — मध्याह्न",
      "स्थानीय दिनमान के पाँच बराबर भागों में तीसरा भाग (मध्याह्न) और शुक्ल चतुर्थी की संयुक्त व्याप्ति।"
    );
    if (!pujaWindow) {
      return {
        label: "विनायक चतुर्थी मध्याह्न पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय मध्याह्न काल और शुक्ल चतुर्थी की साझा व्याप्ति नहीं मिली; पूजा-मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }
    return {
      label: "विनायक चतुर्थी — मध्याह्न पूजा मुहूर्त",
      status: "calculated",
      date: sunrise,
      dateLabel: formatDateLabel(sunrise, context.timeZone),
      windows: [pujaWindow]
    };
  },

  // A verified date-only card must not fall back to an unverified ritual time.
  "karka-sankranti-calendar-only"() {
    return { label: "कर्क संक्रान्ति", status: "rule-pending" };
  },

  "sankranti-punya-kala"(context) {
    const moment = validDate(context.sankrantiMoment);
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const nextSunset = validDate(context.nextSunset);
    const rashi = Number(context.sankrantiRashiIndex);
    const sankrantiType = rashi === 0 || rashi === 6 ? "विषुव संक्रान्ति"
      : rashi === 3 || rashi === 9 ? "अयन संक्रान्ति"
      : [1, 4, 7, 10].includes(rashi) ? "विष्णुपदी संक्रान्ति"
      : "षडशीति मुख संक्रान्ति";
    const isDaytimeKarka = rashi === 3 && moment >= sunrise && moment < sunset;
    const ghatiDescription = isDaytimeKarka ? "30 घटी पूर्व"
      : rashi === 0 || rashi === 6 ? "10 घटी पूर्व और 10 घटी पश्चात"
      : rashi === 3 || rashi === 9 ? "40 घटी पश्चात"
      : [1, 4, 7, 10].includes(rashi) ? "16 घटी पूर्व"
      : "16 घटी पश्चात";
    if (!moment || !sunrise || !sunset || !nextSunrise || sunset <= sunrise || nextSunrise <= sunset || !Number.isInteger(rashi) || rashi < 0 || rashi > 11) {
      return { label: "संक्रांति पुण्यकाल", status: "unavailable", message: "इस संक्रांति का स्थानीय संक्रमण-क्षण और दिनमान उपलब्ध नहीं है; समय नहीं दिखाया जा रहा है।" };
    }
    const timeZone = context.timeZone || "Asia/Kolkata";
    const currentDay = localDateKey(sunrise, timeZone);
    const followingDay = addLocalIsoDays(currentDay, 1);
    const requestedDay = validDate(context.date);
    // The supplied sunrise, sunset and subsequent sunrise must be the
    // intended consecutive local civil days, regardless of ingress branch.
    if (localDateKey(sunset, timeZone) !== currentDay ||
        localDateKey(nextSunrise, timeZone) !== followingDay ||
        (requestedDay && localDateKey(requestedDay, timeZone) !== currentDay)) {
      return { label: "संक्रांति पुण्यकाल", status: "unavailable", message: "गणना के लिए सही स्थानीय दिनों का सूर्योदय-सूर्यास्त उपलब्ध नहीं है; अनुमानित पुण्यकाल नहीं दिखाया जा रहा है।" };
    }
    // Drik's Sankranti rules use ghatis measured against the local day.
    // Mesha/Tula: 10 before + 10 after; Makara: 40 after.
    // Daytime Karka: 30 before (Nirnayasindhu, Ayana-nirnaya).
    // This does not decide Karka's distinct night/twilight observance dates.
    // Vishnupadi: 16 before; Shadashitimukhi: 16 after.
    const dayGhati = (sunset.getTime() - sunrise.getTime()) / 30;
    let before = 0;
    let after = 16;
    if (rashi === 0 || rashi === 6) {
      before = 10; after = 10;
    } else if (isDaytimeKarka) {
      before = 30; after = 0;
    } else if (rashi === 3 || rashi === 9) {
      before = 0; after = 40;
    } else if (rashi === 1 || rashi === 4 || rashi === 7 || rashi === 10) {
      before = 16; after = 0;
    }
    let start;
    let end;
    let mahaStart;
    let mahaEnd;
    if (moment < sunrise) {
      // A night-time ingress is observed in the following daylight period.
      start = sunrise;
      end = earlierDate(new Date(sunrise.getTime() + dayGhati * (rashi === 3 || rashi === 9 ? 40 : 16)), sunset);
      mahaStart = sunrise;
      mahaEnd = earlierDate(new Date(sunrise.getTime() + dayGhati * 5), sunset);
    } else if (moment >= sunset) {
      if (rashi === 3 || rashi === 9) {
        // Exact next-day windows need both actual local solar events.
        // Never reuse the preceding day's duration or accept a skipped day.
        if (!nextSunset || nextSunset <= nextSunrise || moment >= nextSunrise ||
            localDateKey(nextSunset, timeZone) !== followingDay) {
          return { label: "संक्रांति पुण्यकाल", status: "unavailable", message: "अगले स्थानीय दिन के वास्तविक सूर्योदय-सूर्यास्त उपलब्ध नहीं हैं; अनुमानित पुण्यकाल नहीं दिखाया जा रहा है।" };
        }
        start = nextSunrise;
        end = nextSunset;
        const nextDayGhati = (end.getTime() - nextSunrise.getTime()) / 30;
        mahaStart = nextSunrise;
        mahaEnd = new Date(nextSunrise.getTime() + nextDayGhati * 5);
      } else {
        start = new Date(Math.max(sunrise.getTime(), sunset.getTime() - dayGhati * 15));
        end = sunset;
        mahaStart = new Date(Math.max(sunrise.getTime(), sunset.getTime() - dayGhati * 5));
        mahaEnd = sunset;
      }
    } else {
      start = new Date(Math.max(sunrise.getTime(), moment.getTime() - dayGhati * before));
      end = new Date(Math.min(sunset.getTime(), moment.getTime() + dayGhati * after));
      if (rashi === 0 || rashi === 6) {
        mahaStart = new Date(Math.max(sunrise.getTime(), moment.getTime() - dayGhati * 5));
        mahaEnd = new Date(Math.min(sunset.getTime(), moment.getTime() + dayGhati * 5));
      } else if (before > 0) {
        mahaStart = new Date(Math.max(sunrise.getTime(), moment.getTime() - dayGhati * 5));
        mahaEnd = moment;
      } else {
        mahaStart = moment;
        mahaEnd = new Date(Math.min(sunset.getTime(), moment.getTime() + dayGhati * 5));
      }
    }
    const punya = interval(start, end, "स्नान-दान का पुण्यकाल");
    if (!punya) return { label: "संक्रांति पुण्यकाल", status: "unavailable", message: "स्थानीय दिनमान में पुण्यकाल की मान्य अवधि उपलब्ध नहीं हुई।" };
    const mahaPunya = interval(mahaStart, mahaEnd, "महापुण्यकाल");
    const ingressPeriod = moment < sunrise ? "सूर्योदय से पूर्व" : moment >= sunset ? "सूर्यास्त के बाद" : "दिन में";
    return { label: "संक्रांति पुण्यकाल", status: "calculated", date: moment, dateLabel: formatDateLabel(moment, context.timeZone),
      sankrantiType, ghatiDescription, ingressPeriod, windows: mahaPunya ? [punya, mahaPunya] : [punya] };
  },

  "dev-deepawali-pradosh"(context) {
    const purnima = collectNamedIntervals(context.tithis, isPurnima);
    const candidates = [
      {
        sunset: validDate(context.sunset),
        nextSunrise: validDate(context.nextSunrise),
        label: "देव दीपावली दीपदान — प्रदोषकाल"
      },
      {
        sunset: validDate(context.previousSunset),
        nextSunrise: validDate(context.sunrise),
        label: "देव दीपावली दीपदान — पूर्व संध्या का प्रदोषकाल"
      }
    ].filter(item => item.sunset && item.nextSunrise &&
      item.nextSunrise > item.sunset);
    if (!purnima.length || !candidates.length) {
      return { label: "देव दीपावली दीपदान का मुहूर्त", status: "unavailable", message: "स्थानीय सूर्यास्त, अगले सूर्योदय और पूर्णिमा की वास्तविक व्याप्ति उपलब्ध नहीं है; अनुमानित समय नहीं दिखाया जा रहा है।" };
    }
    const matches = candidates.flatMap(candidate => {
      const pradoshMinutes = Math.round((candidate.nextSunrise.getTime() - candidate.sunset.getTime()) / 5 / 60000);
      const pradoshEnd = new Date(candidate.sunset.getTime() + pradoshMinutes * 60000);
      const purnimaDuringPradosh = purnima.find(item =>
        item.end > candidate.sunset && item.start < pradoshEnd
      );
      if (!purnimaDuringPradosh) return [];
      const deepdan = interval(
        laterDate(candidate.sunset, purnimaDuringPradosh.start),
        earlierDate(pradoshEnd, purnimaDuringPradosh.end),
        candidate.label,
        "स्थानीय सूर्यास्त से प्रदोषकाल के अंत तक, केवल पूर्णिमा-व्याप्त अवधि।"
      );
      return deepdan ? [{...candidate, deepdan}] : [];
    });
    if (matches.length !== 1) {
      return {
        label: "देव दीपावली दीपदान का मुहूर्त",
        status: "unavailable",
        message: matches.length
          ? "पूर्णिमा एक से अधिक प्रदोषकाल में व्याप्त है; इस स्थिति में स्वतः मुहूर्त तय नहीं किया गया।"
          : "स्थानीय प्रदोषकाल में पूर्णिमा की व्याप्ति नहीं मिली; इस नियम से दीपदान का समय निर्धारित नहीं किया गया।"
      };
    }
    const selected = matches[0];
    return {
      label: "देव दीपावली दीपदान का मुहूर्त",
      status: "calculated",
      date: selected.deepdan.start,
      dateLabel: formatDateLabel(selected.deepdan.start, context.timeZone),
      windows: [selected.deepdan]
    };
  },

  "holika-dahan-pradosh"(context) {
    const sunrise = validDate(context.sunrise);
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const purnima = collectNamedIntervals(context.tithis, isPurnima);
    if (!sunrise || !sunset || !nextSunrise || sunset <= sunrise || nextSunrise <= sunset || !purnima.length) {
      return { label: "होलिका-दहन मुहूर्त", status: "unavailable", message: "स्थानीय दिनमान और पूर्णिमा की वास्तविक व्याप्ति उपलब्ध नहीं है; अनुमानित समय नहीं दिखाया जा रहा है।" };
    }

    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const pradoshEnd = new Date(sunset.getTime() + nightDuration / 5);
    const hinduMidnight = new Date(sunset.getTime() + nightDuration / 2);
    const purnimaAtSunrise = purnima.some(item => item.start <= sunrise && item.end > sunrise);
    const purnimaDuringPradosh = purnima.find(item => item.end > sunset && item.start < pradoshEnd);

    // Drik Panchang also publishes the special Udaya-vyapini case:
    // when Purnima prevails at this day's sunrise but ends before Pradosh,
    // Holika Dahan is still assigned to this evening's Pradosh.
    let baseStart = purnimaDuringPradosh
      ? laterDate(sunset, purnimaDuringPradosh.start)
      : purnimaAtSunrise ? sunset : null;
    let baseEnd = purnimaDuringPradosh
      ? earlierDate(pradoshEnd, purnimaDuringPradosh.end)
      : purnimaAtSunrise ? pradoshEnd : null;
    if (!baseStart || !baseEnd || baseEnd <= baseStart) {
      return { label: "होलिका-दहन मुहूर्त", status: "unavailable", message: "पूर्णिमा की स्थानीय व्याप्ति से होलिका-दहन का मान्य समय नहीं मिला।" };
    }

    const bhadra = collectNamedIntervals(context.karanas, item => /vishti|विष्टि/.test(normalizedName(item)));
    const overlap = bhadra.find(item => item.end > baseStart && item.start < baseEnd);
    const bhadraForDate = bhadra.find(item => item.end > sunrise && item.start < nextSunrise);
    const windows = [];
    let primary = null;

    if (!overlap) {
      primary = interval(baseStart, baseEnd, "होलिका-दहन — प्रदोष काल", "पूर्णिमा-व्याप्ति और प्रदोष काल का मान्य समय।");
    } else if (overlap.end <= hinduMidnight) {
      // When Bhadra ends before Hindu midnight, wait for its end.
      const afterBhadraStart = laterDate(baseStart, overlap.end);
      const afterBhadraLimit = overlap.end < pradoshEnd ? pradoshEnd : hinduMidnight;
      const afterBhadraEnd = earlierDate(afterBhadraLimit, purnimaDuringPradosh?.end ?? (purnimaAtSunrise ? pradoshEnd : null));
      primary = interval(afterBhadraStart, afterBhadraEnd, "होलिका-दहन — भद्रा समाप्ति के बाद", "प्रदोष में भद्रा होने पर उसके समाप्त होने के बाद का पूर्णिमा-व्याप्त समय।");
      if (!primary && purnimaDuringPradosh) {
        primary = interval(laterDate(pradoshEnd, overlap.end), earlierDate(hinduMidnight, purnimaDuringPradosh.end), "होलिका-दहन — भद्रा समाप्ति के बाद", "भद्रा समाप्ति के बाद उपलब्ध समय।");
      }
    } else {
      // Bhadra lasts beyond Hindu midnight. Its third-prahar tail (last
      // three ghatis) is preferred when it falls between Pradosh and midnight.
      const bhadraDuration = overlap.end.getTime() - overlap.start.getTime();
      const ghati = (nextSunrise.getTime() - sunrise.getTime()) / 60;
      const thirdPraharEnd = new Date(overlap.start.getTime() + bhadraDuration * 3 / 4);
      const puchhaStart = new Date(thirdPraharEnd.getTime() - 3 * ghati);
      const puchha = interval(
        laterDate(baseStart, puchhaStart),
        earlierDate(baseEnd, thirdPraharEnd),
        "होलिका-दहन — भद्रा पुच्छ",
        "भद्रा के तृतीय प्रहर के अंतिम तीन घटी; यह समय प्रदोष और हिन्दू मध्यरात्रि के भीतर होने पर ही ग्रहण किया जाता है।"
      );
      if (puchha && puchha.end <= hinduMidnight) {
        primary = puchha;
      } else {
        // If the tail is not available before Hindu midnight, Drik permits
        // Pradosh during Bhadra, but never during Bhadra Mukha.
        const mukhaStart = thirdPraharEnd;
        const mukhaEnd = new Date(mukhaStart.getTime() + 5 * ghati);
        if (baseStart < mukhaStart) {
          primary = interval(baseStart, earlierDate(baseEnd, mukhaStart), "होलिका-दहन — प्रदोष काल", "भद्रा मध्यरात्रि के बाद तक रहने पर प्रदोष में भद्रा पुच्छ उपलब्ध न होने की स्थिति; भद्रा मुख का समय वर्जित।");
        }
        if (!primary && baseEnd > mukhaEnd) {
          primary = interval(laterDate(baseStart, mukhaEnd), baseEnd, "होलिका-दहन — प्रदोष काल", "भद्रा मुख के बाद उपलब्ध प्रदोष-व्याप्त समय।");
        }
      }

      // Drik also lists the post-midnight alternative after Bhadra ends,
      // provided Purnima is still prevailing.
      const purnimaEnd = purnimaDuringPradosh?.end ?? purnima.find(item => item.end > overlap.end)?.end;
      if (purnimaEnd && overlap.end < nextSunrise) {
        const alternate = interval(overlap.end, earlierDate(nextSunrise, purnimaEnd), "वैकल्पिक मुहूर्त — भद्रा समाप्ति के बाद", "भद्रा समाप्त होने के बाद और सूर्योदय से पहले की पूर्णिमा-व्याप्त अवधि।");
        if (alternate) windows.push(alternate);
      }
    }

    if (!primary) {
      return { label: "होलिका-दहन मुहूर्त", status: "unavailable", message: "पूर्णिमा, प्रदोष और भद्रा के नियमों में कोई पूरा मान्य समय नहीं मिला; अधूरा मुहूर्त नहीं दिखाया जा रहा है।" };
    }
    windows.unshift(primary);
    const bhadraNote = bhadraForDate
      ? "पंचांगानुसार भद्रा: " + formatFestivalMuhurtaTime(bhadraForDate.start, context.timeZone) + " से " + formatFestivalMuhurtaTime(bhadraForDate.end, context.timeZone) + " तक। होलिका-दहन का समय भद्रा के नियमों के अनुसार चुना गया है।"
      : "";
    return { label: "होलिका-दहन मुहूर्त", status: "calculated", date: sunset, dateLabel: formatDateLabel(sunset, context.timeZone), windows, note: bhadraNote };
  },

  "kojagara-purnima-nishita"(context) {
    const label = "कोजागर पूजा: निशीथ काल";
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const nishita = sunset && nextSunrise && fractionInterval(sunset, nextSunrise, 7 / 15, 8 / 15, label);
    const purnima = collectNamedIntervals(context.tithis, item => tithiIndex(item) === 14);
    const puja = nishita && windowWithin(nishita.start, nishita.end, purnima, label);
    if (!puja || puja.start.getTime() !== nishita.start.getTime() ||
        puja.end.getTime() !== nishita.end.getTime()) return { label, status: "unavailable" };
    return { label, status: "calculated", date: sunset, dateLabel: formatDateLabel(sunset, context.timeZone), windows: [puja] };
  },

  "kali-chaudas-nishita"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    const label = "काली चौदस — निशीथकालीन माँ काली पूजन";
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !chaturdashi.length) {
      return { label, status: "unavailable", message: "स्थानीय रात्रिमान और कार्तिक कृष्ण चतुर्दशी की वास्तविक व्याप्ति उपलब्ध नहीं है; अनुमानित निशीथ समय नहीं दिखाया जा रहा है।" };
    }
    const nishita = fractionInterval(sunset, nextSunrise, 7 / 15, 8 / 15, "निशीथ काल");
    const pujaWindow = nishita && windowWithin(
      nishita.start, nishita.end, chaturdashi, label,
      "निशीथ काल और कार्तिक कृष्ण चतुर्दशी की संयुक्त व्याप्ति।"
    );
    if (!pujaWindow) {
      return { label, status: "unavailable", message: "निशीथ काल में कार्तिक कृष्ण चतुर्दशी की व्याप्ति नहीं मिली; समय नहीं दिखाया जा रहा है।" };
    }
    return { label, status: "calculated", date: sunset, dateLabel: formatDateLabel(sunset, context.timeZone), windows: [pujaWindow] };
  },

  "mahashivaratri-four-prahar"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !chaturdashi.length) {
      return { label: "महाशिवरात्रि — चार प्रहर पूजा समय", status: "unavailable", message: "स्थानीय रात्रिमान और कृष्ण चतुर्दशी की वास्तविक व्याप्ति उपलब्ध नहीं है; प्रहर-समय नहीं दिखाए जा रहे हैं।" };
    }
    const prahars = getNightPraharWindows(sunset, nextSunrise);
    const names = ["प्रथम प्रहर", "द्वितीय प्रहर", "तृतीय प्रहर", "चतुर्थ प्रहर"];
    const windows = [];
    for (let i = 0; i < prahars.length; i++) {
      const start = prahars[i].start;
      const end = prahars[i].end;
      const part = windowWithin(start, end, chaturdashi, names[i], "रात्रि को साझा स्थानीय प्रहर-मॉड्यूल से सूर्यास्त से अगले सूर्योदय तक चार समान भागों में बाँटा गया है।");
      // Do not publish a clipped/partial prahar as if it were a complete one.
      if (!part || part.start.getTime() !== start.getTime() || part.end.getTime() !== end.getTime()) {
        return { label: "महाशिवरात्रि — चार प्रहर पूजा समय", status: "unavailable", message: "कृष्ण चतुर्दशी की व्याप्ति चारों प्रहरों को पूरा नहीं ढकती; अधूरे प्रहर-समय नहीं दिखाए जा रहे हैं।" };
      }
      windows.push(part);
    }
    if (windows.length !== 4) return { label: "महाशिवरात्रि — चार प्रहर पूजा समय", status: "unavailable", message: "चारों प्रहरों में कृष्ण चतुर्दशी की पूरी व्याप्ति नहीं मिली; अधूरे समय नहीं दिखाए जा रहे हैं।" };
    return { label: "महाशिवरात्रि — चार प्रहर पूजा समय", status: "calculated", date: sunset, dateLabel: formatDateLabel(sunset, context.timeZone), windows };
  },

  "masik-shivaratri-four-prahar"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !chaturdashi.length) {
      return {
        label: "मासिक शिवरात्रि — चार प्रहर पूजा समय",
        status: "unavailable",
        message: "स्थानीय रात्रिमान और कृष्ण चतुर्दशी की वास्तविक व्याप्ति उपलब्ध नहीं है; प्रहर-समय नहीं दिखाए जा रहे हैं।"
      };
    }
    const nightDuration = nextSunrise.getTime() - sunset.getTime();
    const nishitaStart = new Date(sunset.getTime() + nightDuration * 7 / 15);
    const nishitaEnd = new Date(sunset.getTime() + nightDuration * 8 / 15);
    const nishitaOverlap = windowWithin(nishitaStart, nishitaEnd, chaturdashi, "निशीथ काल");
    if (!nishitaOverlap) {
      return {
        label: "मासिक शिवरात्रि — चार प्रहर पूजा समय",
        status: "unavailable",
        message: "निशीथ काल में कृष्ण चतुर्दशी की व्याप्ति नहीं मिली; चार प्रहरों का पूजा-समय नहीं दिखाया जा रहा है।"
      };
    }
    const names = ["प्रथम प्रहर", "द्वितीय प्रहर", "तृतीय प्रहर", "चतुर्थ प्रहर"];
    const prahars = getNightPraharWindows(sunset, nextSunrise);
    const windows = prahars.map((prahar, index) => interval(
      prahar.start,
      prahar.end,
      names[index],
      ""
    )).filter(Boolean);
    if (windows.length !== 4) {
      return {
        label: "मासिक शिवरात्रि — चार प्रहर पूजा समय",
        status: "unavailable",
        message: "स्थानीय रात्रि के चारों प्रहर पूरे निर्धारित नहीं हो सके।"
      };
    }
    return {
      label: "मासिक शिवरात्रि — चार प्रहर पूजा समय",
      status: "calculated",
      date: sunset,
      dateLabel: formatDateLabel(sunset, context.timeZone),
      windows,
      note: "कृष्ण चतुर्दशी की निशीथ-व्याप्ति के समय रात्रि-पूजन का विशेष महत्व है।"
    };
  },

  "mahashivaratri-nishita"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const raw = item && typeof item === "object" ? item.index ?? item.number ?? item.value : item;
      return Number(raw) === 28 || /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(normalizedName(item));
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !chaturdashi.length) {
      return { label: "महाशिवरात्रि — निशीथ पूजा मुहूर्त", status: "unavailable", message: "स्थानीय रात्रिमान और कृष्ण चतुर्दशी की वास्तविक व्याप्ति उपलब्ध नहीं है; निशीथ समय नहीं दिखाया जा रहा है।" };
    }
    const nishita = fractionInterval(sunset, nextSunrise, 7 / 15, 8 / 15, "निशीथ काल");
    const pujaWindow = nishita && windowWithin(nishita.start, nishita.end, chaturdashi, "महाशिवरात्रि — निशीथ पूजा मुहूर्त", "निशीथ काल और कृष्ण चतुर्दशी की संयुक्त व्याप्ति।");
    if (!pujaWindow) return { label: "महाशिवरात्रि — निशीथ पूजा मुहूर्त", status: "unavailable", message: "निशीथ काल और कृष्ण चतुर्दशी की साझा व्याप्ति नहीं मिली; समय नहीं दिखाया जा रहा है।" };
    return { label: "महाशिवरात्रि — निशीथ पूजा मुहूर्त", status: "calculated", date: sunset, dateLabel: formatDateLabel(sunset, context.timeZone), windows: [pujaWindow] };
  },

  "masik-shivaratri-nishita"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const chaturdashi = collectNamedIntervals(context.tithis, item => {
      const name = normalizedName(item);
      const raw = item && typeof item === "object"
        ? item.index ?? item.number ?? item.value
        : item;
      return Number(raw) === 28 ||
        /krishna.*chaturdashi|कृष्ण.*चतुर्दशी/.test(name);
    });
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !chaturdashi.length) {
      return {
        label: "मासिक शिवरात्रि निशीथ पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय सूर्यास्त, अगले सूर्योदय और कृष्ण चतुर्दशी की वास्तविक समय-सीमा उपलब्ध नहीं है; अनुमानित निशीथ मुहूर्त नहीं दिखाया जा रहा है।"
      };
    }
    const nishita = fractionInterval(sunset, nextSunrise, 7 / 15, 8 / 15, "निशीथ काल");
    const pujaWindow = nishita && windowWithin(
      nishita.start,
      nishita.end,
      chaturdashi,
      "मासिक शिवरात्रि निशीथ पूजा मुहूर्त",
      "स्थानीय सूर्यास्त से अगले सूर्योदय तक के रात्रिमान का आठवाँ मुहूर्त और कृष्ण चतुर्दशी की संयुक्त व्याप्ति।"
    );
    if (!pujaWindow) {
      return {
        label: "मासिक शिवरात्रि निशीथ पूजा मुहूर्त",
        status: "unavailable",
        message: "स्थानीय निशीथ काल और कृष्ण चतुर्दशी की साझा व्याप्ति नहीं मिली; समय नहीं दिखाया जा रहा है।"
      };
    }
    return {
      label: "मासिक शिवरात्रि — निशीथ पूजा मुहूर्त",
      status: "calculated",
      date: sunset,
      dateLabel: formatDateLabel(sunset, context.timeZone),
      windows: [pujaWindow]
    };
  },

  nishita(context) {
    const result = fractionInterval(context.sunset, context.nextSunrise, 7 / 15, 8 / 15, "निशीथ काल");
    return result ? { ...result, status: "calculated" } : null;
  },

  "chhath-arghya"(context) {
    const sunset = validDate(context.sunset);
    const nextSunrise = validDate(context.nextSunrise);
    const mainDate = validDate(context.date);
    if (!sunset || !nextSunrise || nextSunrise <= sunset || !mainDate) {
      return {
        label: "छठ महापर्व — चार दिवसीय अनुष्ठान",
        status: "unavailable",
        message: "स्थानीय तिथि, सूर्यास्त और अगले दिन का सूर्योदय उपलब्ध नहीं है; तिथियाँ या अर्घ्य समय अनुमान से नहीं दिखाए जा रहे हैं।"
      };
    }
    const timeZone = context.timeZone || "Asia/Kolkata";
    const mainDateKey = localIsoDate(mainDate, timeZone);
    if (!mainDateKey) return null;
    const day = offset => localDateTimeToUtc(addLocalIsoDays(mainDateKey, offset), 12, 0, timeZone);
    return {
      label: "छठ महापर्व — चार दिवसीय अनुष्ठान",
      status: "calculated",
      milestones: [
        { label: "नहाय-खाय (चतुर्थी)", date: day(-2), note: "स्नान-शुद्धि, कद्दू-भात सहित सात्विक भोजन और व्रत का संकल्प।" },
        { label: "खरना / लोहंडा (पंचमी)", date: day(-1), note: "दिनभर उपवास; संध्या में गुड़ की खीर का प्रसाद, इसके बाद निर्जला व्रत आरंभ।" }
      ],
      times: [
        { label: "संध्या अर्घ्य (षष्ठी)", time: sunset, note: "अस्ताचलगामी सूर्य को अर्घ्य।" },
        { label: "उषा अर्घ्य एवं पारण (सप्तमी)", time: nextSunrise, note: "उदयगामी सूर्य को अर्घ्य देकर व्रत का समापन और पारण।" }
      ],
      note: "अर्घ्य का समय स्थानीय सूर्यास्त और सूर्योदय के अनुसार है।"
    };
  },

  "moonlight-until-midnight"(context) {
    const moonrise = validDate(context.moonrise);
    const date = validDate(context.date);
    if (!moonrise || !date) return null;
    // The next local midnight can have a different UTC offset after DST.
    const timeZone = context.timeZone || "Asia/Kolkata";
    const localDate = localDateKey(date, timeZone);
    if (!localDate) return null;
    const nextLocalDate = addLocalIsoDays(localDate, 1);
    const midnight = localDateTimeToUtc(nextLocalDate, 0, 0, timeZone);
    const result = interval(moonrise, midnight, "चंद्रमा के उदय से मध्यरात्रि तक");
    return result ? {
      ...result,
      status: "calculated",
      note: "यह चांदनी में खीर रखने की गणना-सीमा है; पूजा निशिता मूहूर्त या शुभ चौघड़िया में उत्तम है।"
    } : null;
  }
};

// Render a shared muhurta title only once when its window repeats the same wording.
function normalizedMuhurtaLabelTokens(value) {
  return String(value || "")
    .normalize("NFC")
    .toLocaleLowerCase("hi")
    .replace(/[।॥,;:()\[\]{}·—–-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort();
}

export function areFestivalMuhurtaLabelsEquivalent(first, second) {
  const a = normalizedMuhurtaLabelTokens(first);
  const b = normalizedMuhurtaLabelTokens(second);
  return a.length > 0 && a.length === b.length && a.every((token, index) => token === b[index]);
}

export function registerFestivalMuhurtaRule(ruleId, calculate) {
  if (typeof ruleId !== "string" || !/^[a-z0-9-]+$/.test(ruleId)) {
    throw new TypeError("Rule ID must use lowercase letters, digits, or hyphens.");
  }
  if (typeof calculate !== "function") throw new TypeError("Rule calculator must be a function.");
  rules[ruleId] = calculate;
}

export function getFestivalMuhurta(event, context) {
  if (!event || !event.muhurtaRule) return null;
  const calculate = rules[event.muhurtaRule];
  if (!calculate) {
    return {
      label: "मुहूर्त",
      status: "rule-pending",
      message: "इस पर्व का मुहूर्त-नियम अभी निर्धारित नहीं किया गया है।"
    };
  }
  try {
    return calculate(Object.assign({}, context || {}, { event }));
  } catch (error) {
    console.warn("Festival muhurta calculation failed:", event.muhurtaRule, error);
    return {
      label: "मुहूर्त",
      status: "unavailable",
      message: "इस तिथि के मुहूर्त की गणना के लिए आवश्यक खगोलीय समय उपलब्ध नहीं हैं।"
    };
  }
}

export function formatFestivalMuhurtaTime(value, timeZone = "Asia/Kolkata") {
  const date = validDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  }).format(date);
}

export function formatFestivalMuhurtaInterval(result, timeZone = "Asia/Kolkata") {
  const start = formatFestivalMuhurtaTime(result.start, timeZone);
  const end = formatFestivalMuhurtaTime(result.end, timeZone);
  if (localDateKey(result.start, timeZone) !== localDateKey(result.end, timeZone)) {
    return formatDateLabel(result.start, timeZone) + " · " + start + " – " +
      formatDateLabel(result.end, timeZone) + " · " + end;
  }
  return (result.dateLabel ? result.dateLabel + " · " : "") + start + " – " + end;
}

export function getFestivalMuhurtaContext(panchang, nextPanchang, date, location, getFollowingPanchang, timeZone = "Asia/Kolkata") {
  return {
    timeZone,
    date: validDate(date),
    sunrise: panchang && panchang.sunrise,
    sunset: panchang && panchang.sunset,
    moonrise: panchang && panchang.moonrise,
    moonset: panchang && panchang.moonset,
    nextSunrise: nextPanchang && nextPanchang.sunrise,
    nextSunset: nextPanchang && nextPanchang.sunset,
    tithi: panchang && panchang.tithi,
    paksha: panchang && panchang.paksha,
    tithiStartTime: panchang && panchang.tithiStartTime,
    tithiEndTime: panchang && panchang.tithiEndTime,
    // Transition arrays cover the fast day and the following parana day.
    // Keep the full intervals: scalar sunrise tithi fields alone are insufficient.
    tithis: [
      ...(panchang && Array.isArray(panchang.tithis) ? panchang.tithis : []),
      ...(nextPanchang && Array.isArray(nextPanchang.tithis) ? nextPanchang.tithis : [])
    ],
    lastParanaDayTithi: nextPanchang?.tithis?.at(-1),
    getFollowingPanchang,
    nextTithi: nextPanchang && nextPanchang.tithi,
    nextTithiStartTime: nextPanchang && nextPanchang.tithiStartTime,
    nextTithiEndTime: nextPanchang && nextPanchang.tithiEndTime,
    nakshatra: panchang && panchang.nakshatra,
    nakshatraEndTime: panchang && panchang.nakshatraEndTime,
    nakshatras: [
      ...(panchang && Array.isArray(panchang.nakshatras) ? panchang.nakshatras : []),
      ...(nextPanchang && Array.isArray(nextPanchang.nakshatras) ? nextPanchang.nakshatras : [])
    ],
    nextNakshatra: nextPanchang && nextPanchang.nakshatra,
    nextNakshatraEndTime: nextPanchang && nextPanchang.nakshatraEndTime,
    yoga: panchang && panchang.yoga,
    yogaEndTime: panchang && panchang.yogaEndTime,
    karanas: [
      ...(panchang && Array.isArray(panchang.karanas) ? panchang.karanas : []),
      ...(nextPanchang && Array.isArray(nextPanchang.karanas) ? nextPanchang.karanas : [])
    ],
    location: location || null
  };
}


/*
 * Annual Sāmaveda Upākarma date nirṇaya.
 * Input is a chronological set of daily panchāṅga records already classified
 * by lunar month/pakṣa. It applies the Aparāhṇa overlap rule and the
 * Sāmaveda-specific fallback order; it does not infer missing astronomy.
 */
export function getSamavedaUpakarmaDateDecision(days, timeZone = "Asia/Kolkata") {
  const records = (Array.isArray(days) ? days : [])
    .map(day => ({
      ...day,
      sunrise: validDate(day && day.sunrise),
      sunset: validDate(day && day.sunset),
      date: validDate(day && (day.date || day.sunrise))
    }))
    .filter(day => day.date && day.sunrise && day.sunset && day.sunset > day.sunrise)
    .sort((a, b) => a.date - b.date);

  if (!records.length) {
    return { status: "unavailable", message: "स्थानीय दिनमान और पंचांग-अवधि उपलब्ध नहीं है; उपाकर्म-दिन निर्धारित नहीं किया गया।" };
  }

  const hasName = (value, pattern) => pattern.test(normalizedName(value));
  const isBhadrapada = day => hasName(day.month, /bhadrapada|भाद्रपद|प्रौष्ठपद/);
  const isShravana = day => hasName(day.month, /shravana|श्रावण/);
  const isShukla = day => hasName(day.paksha, /shukla|शुक्ल/);
  const isPanchami = day => hasName(day.tithi, /panchami|पञ्चमी|पंचमी/);

  function hastaInterval(day) {
    const named = collectNamedIntervals(day.nakshatras, isHasta);
    if (named.length) return { start: named[0].start, end: named[0].end };
    const explicitStart = validDate(day.hastaStartTime);
    const explicitEnd = validDate(day.hastaEndTime);
    if (explicitStart && explicitEnd && explicitEnd > explicitStart) {
      return { start: explicitStart, end: explicitEnd };
    }
    const current = day.nakshatra;
    const next = day.nextNakshatra;
    if (isHasta(current)) {
      const end = validDate(day.nakshatraEndTime);
      return end && end > day.sunrise ? { start: day.sunrise, end } : null;
    }
    if (isHasta(next)) {
      const start = validDate(day.nakshatraEndTime);
      const end = validDate(day.nextNakshatraEndTime);
      return start && end && end > start ? { start, end } : null;
    }
    return null;
  }

  function aparahna(day) {
    const duration = day.sunset.getTime() - day.sunrise.getTime();
    return {
      start: new Date(day.sunrise.getTime() + duration * 3 / 5),
      end: new Date(day.sunrise.getTime() + duration * 4 / 5)
    };
  }

  function hasHastaAparahna(day) {
    const hasta = hastaInterval(day);
    if (!hasta) return false;
    const afternoon = aparahna(day);
    return laterDate(hasta.start, afternoon.start) < earlierDate(hasta.end, afternoon.end);
  }

  function hasDosha(day) {
    const flags = day.dosha || {};
    const index = records.indexOf(day);
    const previous = index > 0 ? records[index - 1] : null;
    const next = index >= 0 && index + 1 < records.length ? records[index + 1] : null;
    const beforeMidnight = previous
      ? new Date((previous.sunset.getTime() + day.sunrise.getTime()) / 2)
      : null;
    const afterMidnight = next
      ? new Date((day.sunset.getTime() + next.sunrise.getTime()) / 2)
      : null;
    const occursInDay = values => {
      if (!beforeMidnight || !afterMidnight) return false;
      const items = Array.isArray(values) ? values : values ? [values] : [];
      return items.some(value => {
        if (value && typeof value === "object") {
          const start = validDate(value.startTime ?? value.start);
          const end = validDate(value.endTime ?? value.end);
          // Exact eclipse visibility is an interval, not a representative
          // midpoint. Any overlap with this Hindu day is sufficient.
          if (start && end && end > start) {
            return start < afterMidnight && end > beforeMidnight;
          }
          const time = validDate(value.time ?? value.date ?? value.startTime);
          return Boolean(time && time >= beforeMidnight && time < afterMidnight);
        }
        const time = validDate(value);
        return Boolean(time && time >= beforeMidnight && time < afterMidnight);
      });
    };
    const kalaDosha = Boolean(
      day.grahana || day.eclipse || day.sankranti ||
      flags.grahana || flags.eclipse || flags.sankranti ||
      occursInDay([
        ...(Array.isArray(day.grahanaTimes) ? day.grahanaTimes : day.grahanaTimes ? [day.grahanaTimes] : []),
        ...(Array.isArray(day.grahanaIntervals) ? day.grahanaIntervals : day.grahanaIntervals ? [day.grahanaIntervals] : []),
        ...(Array.isArray(day.eclipseTimes) ? day.eclipseTimes : day.eclipseTimes ? [day.eclipseTimes] : []),
        ...(Array.isArray(day.eclipseIntervals) ? day.eclipseIntervals : day.eclipseIntervals ? [day.eclipseIntervals] : []),
        ...(day.grahanaTime ? [day.grahanaTime] : []),
        ...(day.eclipseTime ? [day.eclipseTime] : [])
      ]) ||
      occursInDay(day.sankrantiTimes || day.sankrantiTime)
    );
    // Guru/Shukra Asta and Guru-in-Simha are intentionally excluded from
    // this annual resolver. They are being handled in a separate project task.
    return kalaDosha;
  }

  function chooseHasta(candidates, label, timeZone = "Asia/Kolkata") {
    const sorted = candidates.slice().sort((a, b) => a.date - b.date);
    if (!sorted.length) return null;
    // The śāstric two-day rule compares the Aparāhṇa overlap of the
    // same Hasta passage on consecutive days:
    // both days -> second; only first -> first; only second/neither -> second.
    for (let i = 0; i < sorted.length - 1; i++) {
      const first = sorted[i], second = sorted[i + 1];
      const gap = localDateKey(second.date, timeZone) === localDateKey(new Date(first.date.getTime() + 86400000), timeZone);
      if (!gap) continue;
      const firstHas = hasHastaAparahna(first);
      const secondHas = hasHastaAparahna(second);
      const selected = firstHas && !secondHas ? first : second;
      return { day: selected, label, note: "दो लगातार दिनों में हस्त नक्षत्र की अपराह्न-व्याप्ति की शास्त्रीय तुलना से चयन।" };
    }
    const only = sorted.find(day => hasHastaAparahna(day)) || sorted[0];
    return { day: only, label, note: "हस्त नक्षत्र की स्थानीय अपराह्न-व्याप्ति के आधार पर चयन।" };
  }

  const bhadrapadaHasta = records.filter(day =>
    isBhadrapada(day) && isShukla(day) && (isHasta(day.nakshatra) || isHasta(day.nextNakshatra) || hastaInterval(day))
  );
  const shravanaHasta = records.filter(day =>
    isShravana(day) && isShukla(day) && (isHasta(day.nakshatra) || isHasta(day.nextNakshatra) || hastaInterval(day))
  );
  const isKarkaSun = day => hasName(day.sunRashi ?? day.sunSign, /karka|cancer|कर्क/) ||
    Number(day.sunRashi ?? day.sunSign) === 3;
  const shravanaHastaRegular = shravanaHasta.filter(day => !isKarkaSun(day));
  const shravanaHastaKarka = shravanaHasta.filter(isKarkaSun);
  const bhadrapadaPanchami = records.filter(day => isBhadrapada(day) && isShukla(day) && isPanchami(day));
  const shravanaPanchami = records.filter(day => isShravana(day) && isShukla(day) && isPanchami(day));
  // When an intercalary Bhadrapada supplies an earlier Hasta passage,
  // do not mistake chronological order for precedence. The ordinary
  // Bhadrapada passage takes priority in the calendar's reference policy.
  // Keep all days in records for local dosha boundary checks.
  const isAdhika = day => hasName(day.month, /adhika|अधिक/);
  const regularBhadrapadaHasta = bhadrapadaHasta.filter(day => !isAdhika(day));
  const primary = chooseHasta(regularBhadrapadaHasta.length ? regularBhadrapadaHasta : bhadrapadaHasta,
    "भाद्रपद शुक्ल हस्त", timeZone);
  const ordered = [
    primary,
    chooseHasta(shravanaHastaRegular, "श्रावण शुक्ल हस्त", timeZone),
    ...bhadrapadaPanchami.map(day => ({ day, label: "भाद्रपद शुक्ल पंचमी", note: "सामवेदी उपाकर्म का पंचमी विकल्प।" })),
    ...shravanaPanchami.map(day => ({ day, label: "श्रावण शुक्ल पंचमी", note: "सामवेदी उपाकर्म का अगला पंचमी विकल्प।" })),
    chooseHasta(shravanaHastaKarka, "श्रावण शुक्ल हस्त — कर्कस्थ सूर्य में अंतिम विकल्प", timeZone)
  ].filter(Boolean);

  for (const candidate of ordered) {
    if (!hasDosha(candidate.day, candidate !== primary)) {
      return {
        status: "selected",
        date: localDateKey(candidate.day.date, timeZone),
        label: candidate.label,
        note: candidate.note,
        requiresShanti: false,
        sourceDay: candidate.day
      };
    }
  }

  if (primary) {
    return {
      status: "selected-with-shanti",
      date: localDateKey(primary.day.date, timeZone),
      label: primary.label,
      note: "सभी उपलब्ध विकल्पों में काल-दोष मिला; मुख्य भाद्रपद हस्त पर शान्ति-विधान सहित निर्णय।",
      requiresShanti: true,
      sourceDay: primary.day
    };
  }
  return {
    status: "unavailable",
    message: "भाद्रपद हस्त और शास्त्रीय वैकल्पिक कालों की पर्याप्त पंचांग-अवधि उपलब्ध नहीं है; तिथि अनुमानित नहीं की गई।"
  };
}

export function getFestivalMuhurtaRuleIds() {
  return Object.keys(rules);
}
