// Public catalogue scope applies equally to static cards and engine output.
const excludedTradition = /iskcon|इ[सष]्?क[ॉोा]न/i;
// Panchang name only; no independently established Kartika Krishna vrata.
function isKrishnaPadmanabha(value) {
  if (typeof value !== "string") return false;
  const key = value.normalize("NFC").replace(/[\s\-–—_]+/g, "").toLowerCase();
  return /^(?:कृष्णपद्मनाभ(?:द्वादशी)?(?:व्रत)?|krishnapadmanabha(?:dwadashi)?(?:vrata)?)$/.test(key);
}
export function inPublicFestivalScope(event) {
  if (typeof event === "string") return !excludedTradition.test(event) && !isKrishnaPadmanabha(event);
  if (!event || typeof event !== "object") return false;
  if ([event.observanceId, event.ruleId, event.name, event.title, event.festival, event.label].some(isKrishnaPadmanabha)) return false;
  return ![event.tradition, event.calendarVariant, event.observanceId, event.ruleId,
    event.name, event.title, event.festival, event.label, event.description,
    event.articleLabel, event.secondaryArticleLabel].some(value =>
      typeof value === "string" && excludedTradition.test(value));
}
