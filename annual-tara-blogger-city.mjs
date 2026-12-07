// Only share public catalogue IDs between the specific Blogger embed and its GitHub Pages iframe.
const BLOG_ORIGIN = "https://ourhindudharm.blogspot.com";
const BLOG_PATH = "/p/guru-shukra-agastya-tara-uday-ast.html";
const FRAME_ORIGIN = "https://ourhindudharm.github.io";
const FRAME_PATH = "/Panchang/planetary-asta-udaya.html";
const STORAGE_KEY = "ohdPanchangCityId";
const MESSAGE = "ohd:annual-city:v1";
const PROFILES = new Set(["pithoragarh-project-target", "drikpanchang-almora",
  "drikpanchang-ramnagar", "delhi", "dehradun"]);

function validCityId(id) {
  return typeof id === "string" && (id.startsWith("profile:")
    ? PROFILES.has(id.slice(8)) : /^geonames:[1-9]\d{0,9}$/.test(id));
}

export function installAnnualCityRelay() {
  if (location.origin !== BLOG_ORIGIN || location.pathname !== BLOG_PATH) return;
  window.addEventListener("message", event => {
    if (event.origin !== FRAME_ORIGIN || event.data?.type !== MESSAGE) return;
    const frame = [...document.querySelectorAll("iframe[src]")].find(candidate => {
      if (candidate.contentWindow !== event.source) return false;
      const url = new URL(candidate.src);
      return url.origin === FRAME_ORIGIN && url.pathname === FRAME_PATH;
    });
    if (!frame) return;
    try {
      if (event.data.action === "read") {
        const params = new URL(location.href).searchParams;
        const linked = params.has("geoname") ? "geonames:" + params.get("geoname")
          : "profile:" + params.get("city");
        const id = validCityId(linked) ? linked : localStorage.getItem(STORAGE_KEY);
        frame.contentWindow.postMessage({type: MESSAGE, action: "result",
          id: validCityId(id) ? id : null}, FRAME_ORIGIN);
      } else if (event.data.action === "save" && validCityId(event.data.id)) {
        localStorage.setItem(STORAGE_KEY, event.data.id);
      }
    } catch {
      // Storage can be disabled; the annual page retains its normal default.
      if (event.data.action === "read") frame.contentWindow.postMessage(
        {type: MESSAGE, action: "result", id: null}, FRAME_ORIGIN);
    }
  });
}

function hasBloggerParent() {
  if (window.parent === window) return false;
  try { return new URL(document.referrer).origin === BLOG_ORIGIN; }
  catch { return false; }
}

export function readAnnualBloggerCity() {
  if (!hasBloggerParent()) return null;
  return new Promise(resolve => {
    function finish(id) {
      window.removeEventListener("message", onMessage);
      clearTimeout(timeout);
      clearInterval(retry);
      resolve(id);
    }
    function onMessage(event) {
      if (event.source !== window.parent || event.origin !== BLOG_ORIGIN ||
        event.data?.type !== MESSAGE || event.data.action !== "result") return;
      finish(validCityId(event.data.id) ? event.data.id : null);
    }
    const request = () => window.parent.postMessage({type: MESSAGE, action: "read"}, BLOG_ORIGIN);
    window.addEventListener("message", onMessage);
    // The lazy frame and the parent module can finish in either order.
    const retry = setInterval(request, 150);
    const timeout = setTimeout(() => finish(null), 900);
    request();
  });
}

export function saveAnnualBloggerCity(id) {
  if (hasBloggerParent() && validCityId(id)) {
    window.parent.postMessage({type: MESSAGE, action: "save", id}, BLOG_ORIGIN);
  }
}
