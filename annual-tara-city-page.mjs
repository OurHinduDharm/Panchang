import {TARA_FIRST_YEAR, TARA_LAST_YEAR, TARA_PREVIOUS_UI_LAST_YEAR} from "./research/tara-public-year-range.mjs";
import { connectAnnualBloggerCity, saveAnnualBloggerCity, installAnnualHeightPublisher } from "./annual-tara-blogger-city.mjs";
import { resolvePithoragarhSearch } from "./annual-tara-pithoragarh-identity.mjs";
import { buildPanchangEventUrl, panchangIsoDate } from "./panchang-event-links.mjs";
import { findTaraPlace, searchTaraPlaces } from "./annual-tara-place-search.mjs";
import { locations } from "./annual-tara-locations.mjs";
import { taraObserverKey } from "./research/tara-location-observer.mjs";

import {ensureRelatedMuhurtaFooter} from "./related-muhurta-footer.mjs";
import {installBloggerContentAnchors} from "./blogger-content-links.mjs";
import {permitPublicWidget} from "./public-host-guard.mjs";
if(!permitPublicWidget(window,document,"main","https://ourhindudharm.blogspot.com/p/guru-shukra-agastya-tara-uday-ast.html"))throw new Error("Unauthorized annual Panchang host");
installBloggerContentAnchors(document);
const element = id => document.getElementById(id);
ensureRelatedMuhurtaFooter(document.querySelector("main"),{currentPath:"/p/guru-shukra-agastya-tara-uday-ast.html"});
installAnnualHeightPublisher(document.querySelector("main"));
const city = element("city"), year = element("forecast-year");
const cards = element("city-events"), status = element("city-status"), retry = element("city-retry");
// Lightweight local control: no imports, network requests, or observers.
function installQueryClear(input, label) {
  if (!input) return () => {};
  const doc=input.ownerDocument;
  if (!doc.getElementById("ohd-query-clear-style")) {
    const style=doc.createElement("style");
    style.id="ohd-query-clear-style";
    style.textContent=".ohd-query-wrap{position:relative;display:block;flex:1 1 auto;min-width:0;width:100%}.ohd-query-wrap>input{box-sizing:border-box;width:100%;min-width:0;padding-inline-end:46px!important}.ohd-query-wrap>input::-webkit-search-cancel-button{appearance:none}.ohd-query-wrap>button.ohd-query-clear{position:absolute;inset-inline-end:3px;top:50%;transform:translateY(-50%);z-index:1;box-sizing:border-box;width:40px!important;min-width:40px!important;max-width:40px!important;height:40px!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:8px;background:#f4ede3!important;color:#72583e!important;font:400 24px/1 system-ui,sans-serif!important;display:grid!important;place-items:center;cursor:pointer}.ohd-query-wrap>button.ohd-query-clear[hidden]{display:none!important}.ohd-query-clear:focus-visible{outline:2px solid #a76522;outline-offset:1px}";
    doc.head.appendChild(style);
  }
  const parent=input.parentElement;
  if (parent.classList.contains("ohd-query-wrap")) {
    const existing=parent.querySelector(".ohd-query-clear");
    return () => { existing.hidden=!input.value; };
  }
  const wrap=doc.createElement("span");
  wrap.className="ohd-query-wrap";
  parent.insertBefore(wrap,input);
  wrap.appendChild(input);
  const button=doc.createElement("button");
  button.type="button";
  button.className="ohd-query-clear";
  button.textContent="\u00d7";
  button.setAttribute("aria-label",label);
  button.title=label;
  wrap.appendChild(button);
  input.dataset.ohdClearReady="1";
  const sync=()=>{button.hidden=!input.value;};
  input.addEventListener("input",sync);
  button.addEventListener("click",()=>{
    input.value="";
    input.dispatchEvent(new Event("input",{bubbles:true}));
    sync();
    input.focus();
  });
  sync();
  return sync;
}

const searchInput = element("place-search"), results = element("place-results");
const syncPlaceQueryClear=installQueryClear(searchInput,"स्थान खोज मिटाएँ");
const searchStatus = element("search-status"), selectedPlace = element("selected-place");
const embedded = window.top !== window.self;
const dailyPage = embedded ? "https://ourhindudharm.blogspot.com/p/panchang-today.html" : new URL("./", document.baseURI);
const cache = new Map();
let selectionVersion = 0, searchVersion = 0;
let chosenPlace, worker, searchDelay, pendingGeoName;
let followBlogger = false, waitingForBlogger = false;
const timeZone = "Asia/Kolkata";
const dateTime = new Intl.DateTimeFormat("hi-IN", {timeZone, day: "numeric", month: "long"});
const dateOnly = new Intl.DateTimeFormat("hi-IN", {timeZone, day: "numeric", month: "long", year: "numeric"});
const clock = new Intl.DateTimeFormat("en-GB", {timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"});

function formatClock(value) {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours < 4 ? "रात्रि" : hours < 12 ? "प्रातः" : hours < 16 ? "दोपहर" : hours < 20 ? "सायं" : "रात्रि";
  return period + " " + String(hours % 12 || 12).padStart(2, "0") + ":" + String(minutes).padStart(2, "0") + " बजे";
}

function addText(parent, tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  parent.append(node);
  return node;
}

function eventLink(card, label, date, location) {
  const link = addText(card, "a", label + " का पंचांग देखें");
  link.className = "event-link";
  try {
    link.href = buildPanchangEventUrl(dailyPage, date, location);
    if (embedded) link.target = "_top";
  } catch {
    link.remove();
  }
}

function show({year: calculatedYear, events, arghya = [], kanyaCalendar = null, unavailable = [], elevationSourceApproximate}, location) {
  const fragment = document.createDocumentFragment();
  for (const [body, name] of [["Jupiter", "गुरु"], ["Venus", "शुक्र"], ["Star1", "अगस्त्य"]]) {
    const card = document.createElement("section");
    card.className = "planet";
    addText(card, "h2", name);
    const bodyEvents = events.filter(e => e.body === body);
    for (const event of bodyEvents) {
      const label = event.event === "Udaya" ? "उदय" : "अस्त";
      const instant = new Date(Math.round(event.utcMilliseconds / 60000) * 60000);
      const row = document.createElement("div");
      row.className = "event";
      addText(row, "p", label + " — " + dateTime.format(instant) + " · " + formatClock(clock.format(instant)));
      eventLink(row, name + " " + label, panchangIsoDate(instant), location);
      card.append(row);
    }
    if (body === "Star1") {
      // Visibility is an astronomical result, not a reviewed ritual decision.
      if (bodyEvents.length) addText(card, "p", "दृश्यता-आधारित उदय-अस्त");
      // The worker suppresses ambiguous or missing crossings. Show a plain
      // availability message without exposing internal diagnostics or substituting dates.
      for (const [event, label] of [["Udaya", "उदय"], ["Asta", "अस्त"]]) {
        if (unavailable.some(issue => issue.event === event) && !bodyEvents.some(row => row.event === event)) {
          addText(card, "p", "अगस्त्य " + label + " का समय उपलब्ध नहीं है।");
        }
      }
      for (const window of arghya) {
        const start = new Date(window.startUtcMilliseconds);
        const end = new Date(window.endUtcMilliseconds);
        // Dawn is supported by Nirnayasindhu; the computed visibility date
        // itself is not a verified traditional Udaya. Keep that distinction.
        const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
        const morningWindow = panchangIsoDate(start) === panchangIsoDate(end) &&
          minutes > 0 && minutes <= 180 && Number(clock.format(end).split(":")[0]) < 12;
        if (morningWindow) addText(card, "h3", "अगस्त्यार्घ्य हेतु दृश्यता-आधारित दर्शनकाल");
        addText(card, morningWindow ? "p" : "h3", "उदय से सूर्योदय तक — " + dateOnly.format(start));
        addText(card, "p", "समय — " + formatClock(clock.format(start)) + " से " + formatClock(clock.format(end)) + " तक");
        if (minutes > 0) {
          const hours = Math.floor(minutes / 60), remainder = minutes % 60;
          addText(card, "p", "अवधि — " + [hours ? hours + " घंटा" : "", remainder ? remainder + " मिनट" : ""].filter(Boolean).join(" "));
        }
      }
      if (kanyaCalendar?.dawns?.length === 7 && Number.isFinite(kanyaCalendar.ingressUtcMilliseconds)) {
        const ingress = new Date(kanyaCalendar.ingressUtcMilliseconds);
        addText(card, "h3", "कन्या संक्रान्ति से पूर्व अगस्त्यार्घ्य");
        addText(card, "p", "भविष्यपुराण (निर्णयसिन्धु में उद्धृत) के अनुसार सात प्रातःकालीन अवसर");
        addText(card, "p", "कन्या संक्रान्ति — " + dateOnly.format(ingress) + " · " + formatClock(clock.format(ingress)));
        addText(card, "p", "इस विधान के अनुसार कन्या संक्रान्ति के बाद अर्घ्यकाल समाप्त।");
        const list = document.createElement("ol");
        for (const dawn of kanyaCalendar.dawns) {
          // Round inward so the published minute never extends past the bound.
          const from = new Date(Math.ceil(dawn.startUtcMilliseconds / 60000) * 60000);
          const to = new Date(Math.floor(dawn.endUtcMilliseconds / 60000) * 60000);
          if (from >= to) continue;
          const row = addText(list, "li", dateOnly.format(from) + " — " + formatClock(clock.format(from)) + " से " + formatClock(clock.format(to)) + " तक");
          row.style.marginBottom = "0.5em";
        }
        card.append(list);
        addText(card, "p", "समय-गणना: स्थानीय प्रभात (सूर्य क्षितिज से 12° नीचे) से सूर्योदय तक; संक्रान्ति पहले हो तो वहीं तक। यह गणितीय प्रभात-सीमा है।");
      }
      addText(card, "h3", "अगस्त्यार्घ्य के शास्त्रीय विधान");
      const rules = document.createElement("ul");
      addText(rules, "li", "स्कन्दपुराण — श्रावणमास माहात्म्य, अध्याय 28, श्लोक 2–3 एवं 31–32: अगस्त्योदय से पूर्व सात दिन प्रतिदिन अर्घ्यदान का विधान है। (एवं सप्तदिनं दत्त्वा अर्घ्यं प्रागुदयान्मुनेः॥ — 28.31 उत्तरार्ध)");
      addText(rules, "li", "पद्मपुराण — निर्णयसिन्धु, द्वितीय परिच्छेद, अगस्त्यार्घ्य प्रकरण में उद्धृत: अगस्त्योदय से सात रात्रियों तक अर्घ्यदान का विधान है। (आसप्तरात्रादुदयाद्यमस्य दातव्यमेतत्सकलं नरेण। — उद्धृत श्लोकांश)");
      addText(rules, "li", "भविष्यपुराण — व्रतहेमाद्रि के माध्यम से निर्णयसिन्धु में उद्धृत: कन्या संक्रान्ति से पूर्व सात दिन अर्घ्यकाल है; कन्या प्रवेश पर इसकी समाप्ति होती है। (कन्यायामागते सूर्येऽर्वाग्वै सप्तमे दिने। कन्यायां समनुप्राप्ते ह्यर्घकालो निवर्तते॥)");
      card.append(rules);
      addText(card, "p", "इच्छानुसार इन तीनों में से किसी एक विधान के अनुसार अगस्त्यार्घ्य दें।");
    }
    fragment.append(card);
  }
  cards.replaceChildren(fragment);
  const elevationNote = elevationSourceApproximate
    ? "शहर की उपलब्ध मानक ऊँचाई का उपयोग किया गया है।"
    : "शहर की दर्ज ऊँचाई का उपयोग किया गया है।";
  status.textContent = elevationNote + (calculatedYear > TARA_PREVIOUS_UI_LAST_YEAR ? " स्थानीय खगोलीय मॉडल से गणना। इन वर्षों के परिणामों का स्वतंत्र पंचांग-सत्यापन अभी नहीं हुआ है।" : "");
  cards.setAttribute("aria-busy", "false");
}

function calculateSelection(sync = true) {
  const location = chosenPlace || locations[city.value];
  if (!location) return;
  const version = ++selectionVersion;
  worker?.terminate();
  worker = undefined;
  const selectedYear = Number(year.value);
  selectedPlace.textContent = location.name + " · भारतीय मानक समय";
  cards.replaceChildren();
  cards.setAttribute("aria-busy", "true");
  status.textContent = "गणना हो रही है…";
  retry.hidden = true;
  if (sync) {
    const url = new URL(window.location.href);
    if (!followBlogger) {
      url.searchParams.delete("geoname");
      url.searchParams.delete("city");
      url.searchParams.set(chosenPlace ? "geoname" : "city", chosenPlace ? chosenPlace.id : city.value);
    }
    url.searchParams.set("year", selectedYear);
    history.replaceState(null, "", url);
  }
  function failed(message) {
    if (version !== selectionVersion) return;
    worker?.terminate();
    worker = undefined;
    status.textContent = message || "गणना लोड नहीं हो पाई।";
    cards.setAttribute("aria-busy", "false");
    retry.hidden = false;
  }
  const key = taraObserverKey(location) + "/" + selectedYear;
  const render = data => {
    if (!data || data.error) return failed("अभी परिणाम उपलब्ध नहीं हैं। कृपया दोबारा प्रयास करें।");
    try {
      show(data, location);
      return true;
    } catch {
      failed("गणना परिणाम दिखाने में समस्या आई।");
    }
  };
  if (cache.has(key)) {
    if (!render(cache.get(key))) cache.delete(key);
    return;
  }
  try {
    worker = new Worker(new URL("./annual-tara-city-worker.mjs", import.meta.url), {type: "module"});
    worker.onmessage = ({data}) => {
      if (version !== selectionVersion) return;
      worker.terminate();
      worker = undefined;
      // Cache only results that rendered successfully so Retry can start a new worker.
      if (render(data)) {
        if (cache.size >= 40) cache.delete(cache.keys().next().value);
        cache.set(key, data);
      }
    };
    worker.onerror = () => failed();
    worker.postMessage({location, year: selectedYear});
  } catch { failed(); }
}

function clearSearch() {
  ++searchVersion;
  clearTimeout(searchDelay);
  results.replaceChildren();
  results.hidden = true;
  searchStatus.textContent = "";
}

function selectPlace(place, remember = true) {
  clearSearch();
  pendingGeoName = undefined;
  if (remember) {
    followBlogger = false;
    saveAnnualBloggerCity("geonames:" + place.id);
  }
  chosenPlace = resolvePithoragarhSearch(place) ?? place;
  const preset = "geoname:" + chosenPlace.id;
  city.value = [...city.options].some(o => o.value === preset) ? preset : "";
  searchInput.value = city.value ? "" : chosenPlace.city;
  syncPlaceQueryClear();
  calculateSelection();
}

// Use the identical indexed observer as text search; no duplicate city
// coordinates or second elevation value. Load the index only on demand.
async function loadIndexedCity(id, remember = false) {
  pendingGeoName = {id, remember};
  const version = ++selectionVersion;
  worker?.terminate();
  worker = undefined;
  chosenPlace = undefined;
  cards.replaceChildren();
  cards.setAttribute("aria-busy", "true");
  selectedPlace.textContent = "";
  status.textContent = "स्थान लोड हो रहा है…";
  retry.hidden = true;
  try {
    const place = await findTaraPlace(id);
    if (version !== selectionVersion) return;
    if (!place) {
      pendingGeoName = undefined;
      if (followBlogger) {
        city.value = "pithoragarh-project-target";
        calculateSelection(false);
        return;
      }
      cards.setAttribute("aria-busy", "false");
      status.textContent = "स्थान नहीं मिला। कृपया स्थान चुनें।";
      return;
    }
    selectPlace(place, remember);
  } catch {
    if (version !== selectionVersion) return;
    cards.setAttribute("aria-busy", "false");
    status.textContent = "स्थान लोड नहीं हो पाया। कृपया फिर प्रयास करें।";
    retry.hidden = false;
  }
}

async function runSearch() {
  clearSearch();
  const version = searchVersion;
  if (searchInput.value.trim().length < 2) {
    searchStatus.textContent = "कम से कम दो अक्षर लिखें।";
    return;
  }
  searchStatus.textContent = "खोज जारी है…";
  try {
    const matches = await searchTaraPlaces(searchInput.value);
    if (version !== searchVersion) return;
    for (const place of matches) {
      const li = document.createElement("li");
      const button = addText(li, "button", place.city);
      button.type = "button";
      addText(button, "small", [place.admin2, place.admin1, "भारत"].filter(Boolean).join(" · "));
      button.onclick = () => { selectPlace(place); searchInput.focus(); };
      results.append(li);
    }
    results.hidden = !matches.length;
    searchStatus.textContent = matches.length ? matches.length + " स्थान मिले।" : "इस नाम का स्थान नहीं मिला।";
  } catch {
    if (version === searchVersion) searchStatus.textContent = "खोज लोड नहीं हो पाई। फिर प्रयास करें।";
  }
}

searchInput.oninput = () => {
  clearSearch();
  if (searchInput.value.trim().length >= 2) searchDelay = setTimeout(runSearch, 160);
};
element("place-form").onsubmit = event => { event.preventDefault(); runSearch(); };
element("place-form").onkeydown = event => {
  if (event.key === "Escape") { clearSearch(); searchInput.focus(); }
};
city.onchange = () => {
  clearSearch();
  pendingGeoName = undefined;
  chosenPlace = undefined;
  searchInput.value = "";
  syncPlaceQueryClear();
  followBlogger = false;
  if (city.value.startsWith("geoname:")) {
    loadIndexedCity(city.value.slice(8), true);
  } else {
    if (city.value) saveAnnualBloggerCity("profile:" + city.value);
    calculateSelection();
  }
};
year.onchange = () => {
  if ((!waitingForBlogger || !followBlogger) && pendingGeoName === undefined) calculateSelection();
};
retry.onclick = () => {
  if (pendingGeoName !== undefined) loadIndexedCity(pendingGeoName.id, pendingGeoName.remember);
  else calculateSelection();
};

const params = new URLSearchParams(window.location.search);
const currentYear = Number(panchangIsoDate(new Date()).slice(0, 4));
const firstYear = TARA_FIRST_YEAR, lastYear = TARA_LAST_YEAR;
const defaultYear = Math.min(lastYear, Math.max(firstYear, currentYear));
for (let y = firstYear; y <= lastYear; y++) year.add(new Option(String(y), String(y)));
year.value = [...year.options].some(o => o.value === params.get("year")) ? params.get("year") : String(defaultYear);
if (params.has("geoname")) {
  connectAnnualBloggerCity();
  const geoName = params.get("geoname");
  const preset = "geoname:" + geoName;
  city.value = [...city.options].some(o => o.value === preset) ? preset : "";
  loadIndexedCity(geoName);
} else if (params.has("city")) {
  connectAnnualBloggerCity();
  const requestedCity = params.get("city");
  city.value = Object.hasOwn(locations, requestedCity) ? requestedCity : "";
  if (city.value) calculateSelection(false);
  else status.textContent = "कृपया स्थान चुनें।";
} else {
  const initialSearch = searchVersion;
  function showDefault() {
    waitingForBlogger = false;
    if (followBlogger && city.value) calculateSelection(false);
  }
  followBlogger = waitingForBlogger = connectAnnualBloggerCity(id => {
    if (!followBlogger || initialSearch !== searchVersion) {
      if (waitingForBlogger) showDefault();
      return;
    }
    waitingForBlogger = false;
    if (id.startsWith("geonames:")) {
      const geoname = id.slice(9);
      const preset = "geoname:" + geoname;
      if ([...city.options].some(o => o.value === preset)) city.value = preset;
      loadIndexedCity(geoname);
    } else {
      city.value = id.slice(8);
      calculateSelection(false);
    }
  }, showDefault);
  if (!waitingForBlogger) {
    if (city.value) calculateSelection(false);
    else status.textContent = "कृपया स्थान चुनें।";
  }
}
