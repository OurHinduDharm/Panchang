import {asDate,asInterval,overlap} from "./festival-observance-intervals.mjs";

/**
 * Resolve the two-day Shravana Shukla Nag Panchami rule described in
 * Dharmasindhu (p.44) and Nirnaya Sindhu (p.164). Muhurtas are 1/15 of
 * each local day's daylight. Ambiguous or incomplete cases stay in review.
 */
/**
 * Resolve Magha Shukla Ratha Saptami from local Arunodaya (96 minutes
 * before sunrise). Dharmasindhu: if Saptami covers Arunodaya on both days,
 * take the first; if it has kshaya and ends before the following Arunodaya,
 * the preceding Shashthi-yukta day is a separate source-backed exception.
 * Results remain candidates and are never auto-approved.
 */
export function resolveRathaSaptamiCandidates(candidateDays) {
  const fail = (status, warnings, evaluations = []) => ({
    status, ruleId: "ratha-saptami-review", evaluations,
    selectedDate: null, finalDate: null, autoApproved: false, warnings
  });
  if (!Array.isArray(candidateDays) || candidateDays.length !== 2) {
    return fail("insufficient-data", ["exactly-two-consecutive-local-days-required"]);
  }
  const days = candidateDays.slice().sort((a, b) => String(a?.date ?? "").localeCompare(String(b?.date ?? "")));
  const info = days.map(day => {
    const date = String(day?.date ?? "");
    const sunrise = asDate(day?.sunrise);
    const masa = String(day?.masa ?? "").replace(/^अधिक\s+/, "").trim();
    const paksha = String(day?.paksha ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !sunrise ||
        masa !== "माघ" || !["शुक्ल", "शुक्ल पक्ष"].includes(paksha) ||
        !Array.isArray(day?.tithis) || !day.tithis.length) return null;
    const arunodaya = new Date(sunrise.getTime() - 96 * 60000);
    const intervals = day.tithis.map(asInterval).filter(Boolean);
    const saptami = intervals.filter(item => item.index === 6);
    const shashthi = intervals.filter(item => item.index === 5);
    const activeAt = (items, point) => items.find(item => item.start <= point && item.end > point) ?? null;
    return {
      date, sunrise, arunodaya,
      saptamiAtArunodaya: activeAt(saptami, arunodaya),
      shashthiAtSunrise: activeAt(shashthi, sunrise),
      shashthiRemainingAtSunriseMs: activeAt(shashthi, sunrise)
        ? activeAt(shashthi, sunrise).end.getTime() - sunrise.getTime() : 0,
      saptami,
      saptamiIntervals: saptami.map(item => ({ start: item.start.toISOString(), end: item.end.toISOString() }))
    };
  });
  if (info.some(item => !item)) return fail("insufficient-data", [
    "local-sunrise-magha-shukla-paksha-or-tithi-interval-missing"
  ]);
  const nextExpected = new Date(info[0].sunrise.getTime());
  nextExpected.setUTCDate(nextExpected.getUTCDate() + 1);
  if (nextExpected.toISOString().slice(0, 10) !== info[1].sunrise.toISOString().slice(0, 10)) {
    return fail("insufficient-data", ["candidate-days-are-not-consecutive"]);
  }
  const evaluations = info.map(day => ({
    date: day.date,
    arunodaya: day.arunodaya.toISOString(),
    sunrise: day.sunrise.toISOString(),
    saptamiAtArunodaya: Boolean(day.saptamiAtArunodaya),
    shashthiAtSunrise: Boolean(day.shashthiAtSunrise),
    shashthiRemainingAtSunriseMs: day.shashthiRemainingAtSunriseMs,
    saptamiIntervals: day.saptamiIntervals
  }));
  const arunodayaDays = info.filter(day => day.saptamiAtArunodaya);
  if (arunodayaDays.length) {
    const selected = arunodayaDays[0];
    return {
      status: "date-selected-needs-source-approval",
      ruleId: "ratha-saptami-review",
      selectedDate: selected.date, finalDate: selected.date,
      selectionBasis: arunodayaDays.length > 1
        ? "dharmasindhu-arunodaya-vyapti-on-two-days-first-day"
        : "magha-shukla-saptami-at-local-arunodaya",
      evaluations,
      warnings: [
        "arunodaya-is-four-ghatis-96-minutes-before-local-sunrise",
        ...(arunodayaDays.length > 1 ? ["both-arunodaya-days-covered-first-day-selected"] : []),
        "dharmasindhu-primary-text-rule-applied-source-and-publication-approval-required"
      ],
      autoApproved: false
    };
  }
  const earlier = info[0], later = info[1];
  const earlyEndingSaptami = earlier.saptami.filter(item =>
    item.start > earlier.sunrise && item.end <= later.arunodaya
  );
  if (earlier.shashthiAtSunrise &&
      earlier.shashthiRemainingAtSunriseMs > 0 &&
      earlier.shashthiRemainingAtSunriseMs <= 24 * 60000 &&
      earlyEndingSaptami.length === 1) {
    return {
      status: "date-selected-needs-source-approval",
      ruleId: "ratha-saptami-review",
      selectedDate: earlier.date, finalDate: earlier.date,
      selectionBasis: "dharmasindhu-shashthi-yukta-saptami-kshaya-before-next-arunodaya",
      evaluations,
      warnings: [
        "special-shashthi-yukta-saptami-kshaya-exception-applied",
        "one-ghati-or-so-shashthi-at-sunrise-and-saptami-kshaya-before-next-arunodaya-confirmed",
        "primary-source-and-publication-approval-still-required"
      ],
      autoApproved: false
    };
  }
  return fail("manual-review", [
    "saptami-does-not-cover-either-local-arunodaya",
    "dharmasindhu-one-ghati-shashthi-yukta-kshaya-exception-not-unambiguously-satisfied"
  ], evaluations);
}

export function resolveNagPanchamiCandidates(candidateDays) {
  const fail = (status, warnings, evidence = []) => ({
    status, ruleId: "nag-panchami-special-review", evaluations: evidence,
    selectedDate: null, finalDate: null, autoApproved: false, warnings
  });
  if (!Array.isArray(candidateDays) || !candidateDays.length || candidateDays.length > 2) {
    return fail("insufficient-data", ["one-or-two-consecutive-local-days-required"]);
  }
  const days = candidateDays.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const dateValid = date => /^\d{4}-\d{2}-\d{2}$/.test(String(date ?? ""));
  const dayInfo = days.map(day => {
    const sunrise = asDate(day?.sunrise);
    const sunset = asDate(day?.sunset);
    const tithis = Array.isArray(day?.tithis) ? day.tithis : [];
    const masa = String(day?.masa ?? "").replace(/^अधिक\s+/, "").trim();
    const paksha = String(day?.paksha ?? "").trim();
    if (!dateValid(day?.date) || !sunrise || !sunset || sunset <= sunrise ||
        masa !== "श्रावण" || !["शुक्ल", "शुक्ल पक्ष"].includes(paksha) || !tithis.length) return null;
    const daylightMs = sunset.getTime() - sunrise.getTime();
    const muhurtaMs = daylightMs / 15;
    const intervals = tithis.map((row, index) => ({ row, interval: asInterval(row), index })).filter(x => x.interval);
    const active = index => intervals.find(x => x.interval.index === index && x.interval.start <= sunrise && x.interval.end > sunrise);
    const afterSunrise = index => {
      const item = active(index);
      return item ? item.interval.end.getTime() - sunrise.getTime() : 0;
    };
    const panchamiDuringDay = intervals.some(x => x.interval.index === 4 &&
      overlap(x.interval, { start: sunrise, end: sunset }));
    return {
      date: day.date, sunrise, sunset, muhurtaMs,
      chaturthiAfterSunriseMs: afterSunrise(3),
      panchamiAfterSunriseMs: afterSunrise(4),
      panchamiDuringDay
    };
  });
  if (dayInfo.some(item => !item)) return fail("insufficient-data", [
    "local-sunrise-sunset-shravana-masa-shukla-paksha-or-tithi-interval-missing"
  ]);
  if (dayInfo.length === 1) {
    const day = dayInfo[0];
    if (day.panchamiAfterSunriseMs >= 3 * day.muhurtaMs) return {
      status: "date-selected-needs-source-approval",
      ruleId: "nag-panchami-special-review", selectedDate: day.date, finalDate: day.date,
      selectionBasis: "panchami-prevails-three-muhurtas-after-local-sunrise",
      evaluations: dayInfo.map(x => ({
        date: x.date, panchamiAfterSunriseMs: x.panchamiAfterSunriseMs,
        threeMuhurtaMs: 3 * x.muhurtaMs, chaturthiAfterSunriseMs: x.chaturthiAfterSunriseMs
      })),
      warnings: ["unique-three-muhurta-candidate", "primary-source-and-publication-approval-still-required"],
      autoApproved: false
    };
    return fail("manual-review", ["single-day-candidate-does-not-meet-three-muhurta-rule"], dayInfo);
  }
  const earlier = dayInfo[0], later = dayInfo[1];
  // Consecutive local date labels need not be consecutive UTC dates:
  // a local sunrise moving past 05:30 IST can straddle UTC midnight.
  const elapsed=+later.sunrise-+earlier.sunrise;
  if (Date.parse(later.date+"T00:00:00Z")-Date.parse(earlier.date+"T00:00:00Z")!==86400000 ||
      elapsed<43200000 || elapsed>129600000) {
    return fail("insufficient-data", ["candidate-days-are-not-consecutive"]);
  }
  const laterPanchami = later.panchamiAfterSunriseMs;
  const laterThree = 3 * later.muhurtaMs;
  const laterTwo = 2 * later.muhurtaMs;
  let selectedDate = null, selectionBasis = null;
  if (laterPanchami >= laterThree) {
    selectedDate = later.date;
    selectionBasis = "later-day-panchami-prevails-three-muhurtas-after-sunrise";
  } else if (laterPanchami >= laterTwo && earlier.chaturthiAfterSunriseMs > 3 * earlier.muhurtaMs) {
    selectedDate = later.date;
    selectionBasis = "later-day-two-muhurta-panchami-with-earlier-chaturthi-over-three-muhurtas";
  } else if (laterPanchami >= laterTwo &&
      earlier.chaturthiAfterSunriseMs > 0 &&
      earlier.chaturthiAfterSunriseMs < 3 * earlier.muhurtaMs &&
      earlier.panchamiDuringDay) {
    selectedDate = earlier.date;
    selectionBasis = "earlier-day-panchami-when-earlier-chaturthi-is-under-three-muhurtas";
  }
  const evaluations = dayInfo.map(x => ({
    date: x.date, panchamiAfterSunriseMs: x.panchamiAfterSunriseMs,
    twoMuhurtaMs: 2 * x.muhurtaMs, threeMuhurtaMs: 3 * x.muhurtaMs,
    chaturthiAfterSunriseMs: x.chaturthiAfterSunriseMs,
    earlierDayPanchamiPresent: x.panchamiDuringDay
  }));
  if (!selectedDate) return fail("manual-review", [
    laterPanchami < laterTwo
      ? "later-day-panchami-shorter-than-two-muhurtas"
      : "source-tie-break-not-satisfied-or-exact-three-muhurta-boundary",
    "no-date-selected-without-explicit-dharmasindhu-exception"
  ], evaluations);
  return {
    status: "date-selected-needs-source-approval",
    ruleId: "nag-panchami-special-review", selectedDate, finalDate: selectedDate,
    selectionBasis, evaluations,
    warnings: ["dharmasindhu-three-muhurta-rule-applied", "primary-source-and-publication-approval-still-required"],
    autoApproved: false
  };
}
