// Only share public catalogue IDs between the specific Blogger embed and its GitHub Pages iframe.
const BLOG_ORIGIN = "https://ourhindudharm.blogspot.com";
const BLOG_PATH = "/p/guru-shukra-agastya-tara-uday-ast.html";
const FRAME_ORIGIN = "https://ourhindudharm.github.io";
const FRAME_PATH = "/Panchang/planetary-asta-udaya.html";
const STORAGE_KEY = "ohdPanchangCityId";
const MESSAGE = "ohd:annual-city:v1";
const HEIGHT_MESSAGE = "ohd:annual-height:v1";
let relayInstalled = false;
let heightPublisherInstalled = false;
const PROFILES = new Set(["pithoragarh-project-target", "drikpanchang-almora",
  "drikpanchang-ramnagar", "delhi", "dehradun"]);

function validCityId(id) {
  return typeof id === "string" && (id.startsWith("profile:")
    ? PROFILES.has(id.slice(8)) : /^geonames:[1-9]\d{0,9}$/.test(id));
}

function annualFrames() {
  return [...document.querySelectorAll("iframe[src]")].filter(frame => {
    try {
      const url = new URL(frame.src);
      return url.origin === FRAME_ORIGIN && url.pathname === FRAME_PATH;
    } catch { return false; }
  });
}

export function installAnnualCityRelay() {
  if (relayInstalled || location.origin !== BLOG_ORIGIN || location.pathname !== BLOG_PATH) return;
  relayInstalled = true;
  window.addEventListener("message", event => {
    if (event.origin !== FRAME_ORIGIN || ![MESSAGE, HEIGHT_MESSAGE].includes(event.data?.type)) return;
    const frame = annualFrames().find(candidate => candidate.contentWindow === event.source);
    if (!frame) return;
    if (event.data.type === HEIGHT_MESSAGE) {
      const {height, action} = event.data;
      // Accept layout geometry only, and only from the exact annual frame.
      // Keep the original scrollable fallback until a valid measurement arrives.
      if (action !== "size" || !Number.isFinite(height) || height < 200 || height > 20000) return;
      const size = Math.ceil(height) + "px";
      if (frame.style.height !== size) frame.style.height = size;
      frame.setAttribute("scrolling", "no");
      frame.style.overflow = "hidden";
      return;
    }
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
  // If the iframe initialized first, its first request might have been missed.
  for (const frame of annualFrames()) {
    frame.contentWindow?.postMessage({type: MESSAGE, action: "ready"}, FRAME_ORIGIN);
    frame.contentWindow?.postMessage({type: HEIGHT_MESSAGE, action: "measure"}, FRAME_ORIGIN);
  }
  // Lazy frames or a later reload may finish after the relay initialized.
  document.addEventListener("load", event => {
    if (annualFrames().includes(event.target)) {
      event.target.contentWindow?.postMessage({type: HEIGHT_MESSAGE, action: "measure"}, FRAME_ORIGIN);
    }
  }, true);
}

function hasBloggerParent() {
  if (window.parent === window) return false;
  try { return new URL(document.referrer).origin === BLOG_ORIGIN; }
  catch { return false; }
}

let connecting = false;
let pendingCityId;

export function connectAnnualBloggerCity(onCity = () => {}, onFallback = () => {}) {
  if (!hasBloggerParent()) return false;
  connecting = true;
  let showedFallback = false;

  function fallback() {
    if (showedFallback) return;
    showedFallback = true;
    onFallback();
  }
  function finish() {
    connecting = false;
    window.removeEventListener("message", onMessage);
    clearTimeout(fallbackTimer);
    clearTimeout(stopTimer);
  }
  function onMessage(event) {
    if (event.source !== window.parent || event.origin !== BLOG_ORIGIN ||
      event.data?.type !== MESSAGE) return;
    if (event.data.action === "ready") {
      request();
    } else if (event.data.action === "result") {
      finish();
      const chosen = pendingCityId;
      pendingCityId = undefined;
      if (chosen) saveAnnualBloggerCity(chosen);
      if (validCityId(event.data.id)) onCity(event.data.id);
      else fallback();
    }
  }
  const request = () => window.parent.postMessage({type: MESSAGE, action: "read"}, BLOG_ORIGIN);
  window.addEventListener("message", onMessage);
  // Show the ordinary default promptly, but still accept a delayed connection.
  const fallbackTimer = setTimeout(fallback, 900);
  const stopTimer = setTimeout(() => { finish(); pendingCityId = undefined; }, 8000);
  request();
  return true;
}

export function saveAnnualBloggerCity(id) {
  if (!hasBloggerParent() || !validCityId(id)) return;
  if (connecting) pendingCityId = id;
  else window.parent.postMessage({type: MESSAGE, action: "save", id}, BLOG_ORIGIN);
}

// Measure the actual content, not document.scrollHeight (which is at least
// the current iframe viewport height and would prevent shrinking).
export function installAnnualHeightPublisher(main) {
  if (heightPublisherInstalled || !main || window.parent === window ||
      location.origin !== FRAME_ORIGIN || location.pathname !== FRAME_PATH) return;
  heightPublisherInstalled = true;
  let last = null, queued = false, force = false;
  function measure() {
    queued = false;
    // The auto-height body includes padding and collapsed footer margins.
    const bottom = Math.max(document.body.getBoundingClientRect().bottom,
      main.getBoundingClientRect().bottom) + window.scrollY;
    const height = Math.ceil(bottom + 2);
    if (force || height !== last) {
      force = false;
      last = height;
      window.parent.postMessage({type: HEIGHT_MESSAGE, action: "size", height}, BLOG_ORIGIN);
    }
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(measure);
    }
  }
  window.addEventListener("message", event => {
    if (event.origin !== BLOG_ORIGIN || event.source !== window.parent ||
        event.data?.type !== HEIGHT_MESSAGE || event.data.action !== "measure") return;
    force = true;
    schedule();
  });
  if (typeof ResizeObserver === "function") new ResizeObserver(schedule).observe(document.body);
  else if (typeof MutationObserver === "function") {
    new MutationObserver(schedule).observe(main, {subtree:true,childList:true,attributes:true,characterData:true});
  }
  window.addEventListener("resize", schedule, {passive:true});
  document.fonts?.ready.then(schedule);
  schedule();
}
