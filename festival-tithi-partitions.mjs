const ms = Date.parse;
const dayMs = 86400000;
export const nextIndex = index => (index + 1) % 30;

// Input consists of sunrise-to-sunrise partitions, after the annual adapter
// has removed the scanner's documented one-minute cursor offset.
export function completeDay(day, next) {
  const start = ms(day.sunrise), end = ms(next.sunrise), sunset = ms(day.sunset);
  if (!(start < sunset && sunset < end) || ms(next.date)-ms(day.date) !== dayMs) return false;
  let cursor = start, previous;
  for (const row of day.tithis) {
    const a = ms(row.startTime), b = ms(row.endTime);
    if (a !== cursor || !(b > a) || !Number.isInteger(row.index) ||
        row.index < 0 || row.index > 29 ||
        (previous !== undefined && row.index !== nextIndex(previous))) return false;
    cursor = b;
    previous = row.index;
  }
  return cursor === end;
}

const iso = value => new Date(value).toISOString();
export function reviewTithiWindowCycles(days,slots,windowForDay,windowName) {
  const results = [];
  for (const [name, month, index] of slots) {
    const matches = day => day.tithis.some(row => row.index === index);
    for (let i = 0; i < days.length; i++) {
      if (!matches(days[i])) continue;
      const first = i;
      while (i+1 < days.length && matches(days[i+1])) i++;
      const cycle = days.slice(first,i+1);
      // A day's noon masa can already be the next Purnimanta month on
      // Purnima. Assign month only from a sample inside the target tithi.
      const knownMonths = new Set();
      for (const day of cycle) {
        const noon = ms(day.date+"T06:30:00Z"); // annual Indian local noon sample
        for (const row of day.tithis.filter(row => row.index === index)) {
          if (ms(row.startTime) <= noon && noon < ms(row.endTime) && day.masa)
            knownMonths.add(day.masa);
          if (ms(row.startTime) === ms(day.sunrise) && day.sunriseMasa)
            knownMonths.add(day.sunriseMasa);
        }
      }
      const belongs = m => m === month || m === "अधिक "+month;
      const plausibleMonths = knownMonths.size ? [...knownMonths] : cycle.map(d => d.masa);
      if (!plausibleMonths.some(belongs)) continue;
      const before = days[first-1], after = days[i+1];
      const checked = before && after && [before,...cycle].every((day,offset) => {
        const next = days[first+offset];
        if (!completeDay(day,next)) return false;
        const lastIndex = day.tithis.at(-1).index;
        const firstIndex = next.tithis[0]?.index;
        return lastIndex === firstIndex || nextIndex(lastIndex) === firstIndex;
      });
      const windows = [];
      if (checked && knownMonths.size === 1) {
        for (const [offset,d] of cycle.entries()) {
          const [windowStart,windowEnd] = windowForDay(d,days[first+offset+1]);
          for (const row of d.tithis.filter(row => row.index === index)) {
            const start = Math.max(windowStart,ms(row.startTime));
            const end = Math.min(windowEnd,ms(row.endTime));
            if (end > start) windows.push({date:d.date,start:iso(start),end:iso(end)});
          }
        }
      }
      results.push({name,month,index,monthKind:knownMonths.size !== 1 ? null :
        knownMonths.has(month) ? "regular" : "adhika", firstEvidenceDate:cycle[0].date,
        selectedDate:windows.length === 1 ? windows[0].date : null, windows,
        status:windows.length === 1 ? "date-selected-needs-source-approval" : "manual-review",
        reason:!checked ? "incomplete-cycle" : knownMonths.size !== 1 ? "month-unconfirmed" :
          windows.length === 0 ? "no-"+windowName+"-overlap" : windows.length > 1 ? "two-"+windowName+"-overlaps" : "unique-"+windowName+"-overlap",
        publishable:false});
    }
  }
  return results;
}
