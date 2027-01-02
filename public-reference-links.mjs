import {bloggerContentAnchorUrl} from "./blogger-content-links.mjs";
import {bloggerContentAnchorUrl} from "./blogger-content-links.mjs";
// Only first-party pages and established public text/institutional collections
// belong in public source links. Research/benchmark provenance is not filtered.
const hosts = new Set([
  "ourhindudharm.blogspot.com", "ourhindudharm.github.io",
  "sa.wikisource.org", "hi.wikisource.org", "en.wikisource.org", "wikisource.org",
  "sa.wikipedia.org", "hi.wikipedia.org", "en.wikipedia.org", "wikipedia.org",
  "vishvasa.github.io",
  "www.transliteral.org", "transliteral.org", "archive.org", "www.archive.org",
  "ignca.gov.in", "nainital.nic.in"
]);
export function publicReferenceUrl(value, base) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, base);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port || !hosts.has(url.hostname)) return "";
    return bloggerContentAnchorUrl(url.href);
  } catch { return ""; }
}
