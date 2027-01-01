// Shared interval primitives for observance evidence.
export function asDate(value) {
  // Null and booleans coerce to 1970 in Date(), but missing local
  // sunrise/moonrise is not an astronomical instant. Only accept an
  // explicit date object, non-empty string, or finite millisecond number.
  if (!(value instanceof Date) &&
      !(typeof value === "string" && value.trim()) &&
      !(typeof value === "number" && Number.isFinite(value))) return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}
export function asInterval(row) {
  const start = asDate(row?.startTime ?? row?.start);
  const end = asDate(row?.endTime ?? row?.end);
  if (!start || !end || end <= start) return null;
  return { start, end, index: Number(row?.index ?? row?.number ?? row?.value) };
}
export function overlap(a, b) {
  const start = new Date(Math.max(a.start.getTime(), b.start.getTime()));
  const end = new Date(Math.min(a.end.getTime(), b.end.getTime()));
  return end > start ? { start, end } : null;
}
