import {TARA_LAST_YEAR, TARA_PREVIOUS_UI_LAST_YEAR, isSupportedTaraYear} from "./research/tara-public-year-range.mjs";
import { dailyCardOrder, normalizeDailyCardOrder, insertDailyCard } from "./panchang-card-order.mjs";
// Load the independent classical-yoga engine here so Blogger, GitHub Pages,
// and CDN consumers do not need a separate script tag.
import "./ads-layout-print-safety.js";
import "./classical-yogas.js";
import "./festivals.js";
import { calculateNivasa, normalizeTithiIndex } from "./nivas.js";
import { addIsoCalendarDays, getIsoDateInTimeZone, getTimeZoneOffsetForLocalDay, isValidTimeZone, zonedDateTimeToUtc } from "./location-timezone.mjs";
import tzLookup from "./vendor/tz-lookup-11.8.0.mjs";

import {
  Observer,
  SearchRiseSet
} from "https://esm.sh/astronomy-engine@2.1.19";

import {
  getPanchangam
} from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";


/* =========================================
   ग्रह सूची
   ========================================= */

import {permitPublicWidget} from "./public-host-guard.mjs";
if(!permitPublicWidget(window,document,"#ohdPanchang","https://ourhindudharm.blogspot.com/p/panchang-today.html"))throw new Error("Unauthorized Panchang host");
const PLANETS = [
  // सप्ताह के वार-क्रम में: मंगल, बुध, गुरु, शुक्र, शनि।
  {
    key: "mars",
    name: "मंगल",
    body: "Mars"
  },
  {
    key: "mercury",
    name: "बुध",
    body: "Mercury"
  },
  {
    key: "jupiter",
    name: "गुरु",
    body: "Jupiter"
  },
  {
    key: "venus",
    name: "शुक्र",
    body: "Venus"
  },
  {
    key: "saturn",
    name: "शनि",
    body: "Saturn"
  }
];
/* =========================================================
   HORA
   वैदिक होरा — दिन 12 + रात्रि 12
   ========================================================= */

const HORA_PLANETS = [
  {
    key: "sun",
    name: "सूर्य",
    symbol: "☀️"
  },
  {
    key: "venus",
    name: "शुक्र",
    symbol: "♀️"
  },
  {
    key: "mercury",
    name: "बुध",
    symbol: "☿"
  },
  {
    key: "moon",
    name: "चन्द्र",
    symbol: "🌙"
  },
  {
    key: "saturn",
    name: "शनि",
    symbol: "♄"
  },
  {
    key: "jupiter",
    name: "गुरु",
    symbol: "♃"
  },
  {
    key: "mars",
    name: "मंगल",
    symbol: "♂️"
  }
];

/*
 * वारेश
 *
 * 0 = रविवार
 * 1 = सोमवार
 * ...
 * 6 = शनिवार
 */
const HORA_DAY_LORD = {
  0: 0, // सूर्य
  1: 3, // चन्द्र
  2: 6, // मंगल
  3: 2, // बुध
  4: 5, // गुरु
  5: 1, // शुक्र
  6: 4  // शनि
};
function formatHoraTime(date, timeZone = getLocation()?.timeZone || "Asia/Kolkata"){
  if(!date) return "—";

  try{
    return new Intl.DateTimeFormat(
      "hi-IN",
      {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      }
    ).format(date);
  }catch(error){
    console.warn("Hora timezone formatting failed:", error);
    return "—";
  }
}

function calculateHoraDetails(
  sunrise,
  sunset,
  nextSunrise,
  selectedDate,
  referenceNow = null
){
  const parseBoundary = value => value == null || typeof value === "boolean" || value === "" ? null : new Date(value);
  const sunriseTime = parseBoundary(sunrise);
  const sunsetTime = parseBoundary(sunset);
  const nextSunriseTime = parseBoundary(nextSunrise);
  if(!sunriseTime || !sunsetTime || !nextSunriseTime || !(sunriseTime < sunsetTime && sunsetTime < nextSunriseTime)){
    return {
      available: false,
      horas: [],
      current: null
    };
  }

  // Use the ISO calendar date directly; browser timezone must not alter weekday.
  const weekday =
    new Date(selectedDate + "T00:00:00.000Z").getUTCDay();

  const firstPlanetIndex =
    HORA_DAY_LORD[weekday];

  const dayHoraMs =
    (
      sunsetTime.getTime() -
      sunriseTime.getTime()
    ) / 12;

  const nightHoraMs =
    (
      nextSunriseTime.getTime() -
      sunsetTime.getTime()
    ) / 12;

  const horas = [];

  /*
   * 12 दिन की Horas
   */
  for(let i = 0; i < 12; i++){

    const startMs =
      sunriseTime.getTime() +
      i * dayHoraMs;

    const endMs =
      sunriseTime.getTime() +
      (i + 1) * dayHoraMs;

    const planetIndex =
      (
        firstPlanetIndex + i
      ) % HORA_PLANETS.length;

    horas.push({
      number: i + 1,
      part: "दिन",
      planet:
        HORA_PLANETS[planetIndex],
      cycleDate: selectedDate,
      start: new Date(startMs),
      end: new Date(endMs)
    });
  }

  /*
   * 12 रात्रि की Horas
   *
   * Hora planetary cycle दिन की 12वीं
   * Hora के बाद लगातार चलता है।
   */
  for(let i = 0; i < 12; i++){

    const startMs =
      sunsetTime.getTime() +
      i * nightHoraMs;

    const endMs =
      sunsetTime.getTime() +
      (i + 1) * nightHoraMs;

    const planetIndex =
      (
        firstPlanetIndex + 12 + i
      ) % HORA_PLANETS.length;

    horas.push({
      number: i + 13,
      part: "रात्रि",
      planet:
        HORA_PLANETS[planetIndex],
      cycleDate: selectedDate,
      start: new Date(startMs),
      end: new Date(endMs)
    });
  }

   let current = null;

  if(referenceNow){

    /*
     * सामान्य स्थिति:
     * selected date के sunrise → next sunrise
     */
    current =
      horas.find(hora =>
        referenceNow >= hora.start &&
        referenceNow < hora.end
      ) || null;
  }

  return {
    available: true,
    horas,
    current
  };
}

/* =========================================
   Location
   ========================================= */

function getLocation() {
  try {
    // app.js publishes the selected observer in page memory only.
    const location = window.__ohdPanchangLocation;
    if (!location || typeof location !== "object") return null;
    if (location.lat == null || String(location.lat).trim() === "" ||
        location.lon == null || String(location.lon).trim() === "") return null;
    const lat = Number(location.lat);
    const lon = Number(location.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lon) || lon < -180 || lon > 180) return null;

    const rawElevation = Number(location.elevation);
    const elevation = Number.isFinite(rawElevation) && rawElevation >= -500 && rawElevation <= 9000
      ? rawElevation : 0;
    const timeZone = tzLookup(lat, lon);
    if (!isValidTimeZone(timeZone)) return null;
    const cleanText = value => String(value == null ? "" : value)
      .replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 240);

    return {
      latitude: lat,
      longitude: lon,
      elevation,
      name: cleanText(location.name),
      city: cleanText(location.city),
      state: cleanText(location.state),
      elevationStatus: location.elevationStatus,
      cityProfileKey: typeof location.cityProfileKey === "string" ? location.cityProfileKey : "",
      cityId: Number.isSafeInteger(location.cityId) && location.cityId > 0 ? location.cityId : null,
      timeZone,
      country: cleanText(location.country),
      countryCode: /^[a-z]{2}$/i.test(String(location.countryCode || "")) ? String(location.countryCode).toLowerCase() : ""
    };
  } catch (error) {
    console.error("Extra Panchang location error:", error);
    return null;
  }
}


/* =========================================
   Selected date
   ========================================= */

function getSelectedDate() {

  return (
    document.getElementById(
      "dateInput"
    )?.value || null
  );
}


/* दैनिक सूर्य/चंद्र उदय-अस्त का स्थानीय IST समय */
function formatEventDateTime(instant) {
  if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: getLocation()?.timeZone || "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  }).format(instant);
}


/* =========================================
   Daily planetary windows from the annual calculation model
   ========================================= */

let planetReferenceRenderVersion = 0;
const TARA_ASTA_PLANETS = PLANETS.filter(planet => planet.key === "jupiter" || planet.key === "venus");
const dailyPlanetResults = new Map();
let dailyPlanetWorker = null, dailyPlanetWorkerLocation = "", dailyPlanetPending = null, dailyPlanetRequestId = 0;

function stopDailyPlanetWorker() {
  dailyPlanetWorker?.terminate();
  dailyPlanetWorker = null;
  dailyPlanetWorkerLocation = "";
  if (dailyPlanetPending) {
    clearTimeout(dailyPlanetPending.timer);
    dailyPlanetPending.resolve(null);
  }
  dailyPlanetPending = null;
}

function requestDailyPlanetWindows(location, date) {
  if (location.timeZone !== "Asia/Kolkata" ||
      !["provided","estimated"].includes(location.elevationStatus) ||
      ![location.latitude,location.longitude,location.elevation].every(Number.isFinite) ||
      window.__ohdPanchangLocation?.elevation == null ||
      String(window.__ohdPanchangLocation.elevation).trim() === "") return Promise.resolve(null);
  const year = Number(String(date).slice(0,4));
  if (!isSupportedTaraYear(year)) return Promise.resolve(null);
  const observerKey = [location.latitude,location.longitude,location.elevation].join("/");
  const key = observerKey+"/"+date;
  if (dailyPlanetResults.has(key)) return Promise.resolve(dailyPlanetResults.get(key));
  if (dailyPlanetPending?.key === key) return dailyPlanetPending.promise;
  // Only one request is active. A different selection must not publish a stale response.
  if (dailyPlanetPending || dailyPlanetWorkerLocation !== observerKey) stopDailyPlanetWorker();
  try {
    if (!dailyPlanetWorker) {
      const url = new URL("./daily-tara-planet-worker.mjs", import.meta.url);
      // Blogger embeds this module from a CDN. A same-origin blob bootstrap
      // imports the pinned module; the observer remains inside the browser.
      let bootstrap = null;
      try {
        if (url.origin !== window.location.origin) {
          bootstrap = URL.createObjectURL(new Blob(["import "+JSON.stringify(url.href)+";"],{type:"text/javascript"}));
        }
        dailyPlanetWorker = new Worker(bootstrap || url,{type:"module"});
      } finally { if (bootstrap) URL.revokeObjectURL(bootstrap); }
      dailyPlanetWorkerLocation = observerKey;
      dailyPlanetWorker.onmessage = ({data}) => {
        const pending = dailyPlanetPending;
        if (!pending || pending.id !== data.id) return;
        clearTimeout(pending.timer);
        dailyPlanetPending = null;
        if (data.windows) {
          if (dailyPlanetResults.size >= 32) dailyPlanetResults.delete(dailyPlanetResults.keys().next().value);
          dailyPlanetResults.set(pending.key,data.windows);
        }
        pending.resolve(data.windows);
      };
      const activeWorker = dailyPlanetWorker;
      const onWorkerError = () => { if (dailyPlanetWorker === activeWorker) stopDailyPlanetWorker(); };
      dailyPlanetWorker.onerror = onWorkerError;
      dailyPlanetWorker.onmessageerror = onWorkerError;
    }
    const id = ++dailyPlanetRequestId;
    let resolve;
    const promise = new Promise(done=>{resolve=done;});
    const timer = setTimeout(() => { if (dailyPlanetPending?.id === id) stopDailyPlanetWorker(); }, 30000);
    dailyPlanetPending = {id,key,promise,resolve,timer};
    dailyPlanetWorker.postMessage({id,date,location:{latitude:location.latitude,longitude:location.longitude,elevation:location.elevation}});
    return promise;
  } catch (_) {
    stopDailyPlanetWorker();
    return Promise.resolve(null);
  }
}

function formatCalculatedPlanetBoundary(ms, timeZone) {
  if (!Number.isFinite(ms)) return null;
  const instant = new Date(Math.round(ms / 60000) * 60000);
  return {
    date: new Intl.DateTimeFormat("hi-IN",{timeZone,day:"numeric",month:"long",year:"numeric"}).format(instant),
    time: new Intl.DateTimeFormat("hi-IN",{timeZone,hour:"2-digit",minute:"2-digit",hour12:true}).format(instant)
  };
}

function renderCalculatedPlanetCard(location, selectedDate, dailyEvents) {
  const renderVersion = ++planetReferenceRenderVersion;
  const loadingCard = createPlanetCard(TARA_ASTA_PLANETS.map(planet => ({
    name: planet.name, status: "loading", asta: null, udaya: null
  })), dailyEvents);
  replaceOrPlacePanchangCard("planetRiseSetCard", loadingCard);
  requestDailyPlanetWindows(location,selectedDate).then(windows=>{
    if (renderVersion !== planetReferenceRenderVersion || getSelectedDate() !== selectedDate) return;
    const latest = getLocation();
    if (!latest || latest.latitude !== location.latitude || latest.longitude !== location.longitude ||
        latest.elevation !== location.elevation || latest.elevationStatus !== location.elevationStatus ||
        latest.timeZone !== location.timeZone) return;
    const rows = TARA_ASTA_PLANETS.map(planet=>{
      const interval=windows?.[planet.body];
      return {name:planet.name,status:interval?.status || "unavailable",
        asta:formatCalculatedPlanetBoundary(interval?.astaUtcMilliseconds,location.timeZone),
        udaya:formatCalculatedPlanetBoundary(interval?.udayaUtcMilliseconds,location.timeZone)};
    });
    replaceOrPlacePanchangCard("planetRiseSetCard",createPlanetCard(rows,dailyEvents));
    normalizePanchangCardOrder();
    showNextAgastyaEvents(latest,selectedDate,renderVersion);
  });
}

// Only the annual Canopus rise and set are computed, after the main card
// renders. No worker, reference dates, network location lookup or storage.
const agastyaEventCache = new Map();
async function showNextAgastyaEvents(location, selectedDate, version) {
  try {
    if (location.timeZone !== "Asia/Kolkata" ||
        !["provided","estimated"].includes(location.elevationStatus) ||
        window.__ohdPanchangLocation?.elevation == null ||
        String(window.__ohdPanchangLocation.elevation).trim() === "") return;
    const year = Number(selectedDate.slice(0,4));
    if (!isSupportedTaraYear(year)) return;
    const [engine, runtime, {profiles}] = await Promise.all([
      import("https://esm.sh/astronomy-engine@2.1.19"),
      import("./research/annual-tara-runtime.mjs"),
      import("./research/annual-tara-profiles.mjs")
    ]);
    // Yield to the UI before the seasonal single-star calculation.
    await new Promise(resolve => setTimeout(resolve, 0));
    const stillCurrent = () => {
      const latest = getLocation();
      return version === planetReferenceRenderVersion && getSelectedDate() === selectedDate &&
        latest?.latitude === location.latitude && latest?.longitude === location.longitude &&
        latest?.elevation === location.elevation && latest?.elevationStatus === location.elevationStatus;
    };
    if (!stillCurrent()) return;
    const selectedStart = Date.parse(selectedDate+"T00:00:00+05:30");
    if (!Number.isFinite(selectedStart)) return;
    const getAnnual = y => {
      const key = [location.latitude,location.longitude,location.elevation,y].join("/");
      if (!agastyaEventCache.has(key)) {
        const events = runtime.calculateAnnualAgastyaEvents(engine,location,y,profiles);
        if (agastyaEventCache.size>=24) agastyaEventCache.delete(agastyaEventCache.keys().next().value);
        agastyaEventCache.set(key,events);
      }
      return agastyaEventCache.get(key);
    };
    const current = getAnnual(year);
    const needsFollowing = Object.values(current).some(value => Number.isFinite(value) && value < selectedStart);
    const following = needsFollowing && year < TARA_LAST_YEAR ? getAnnual(year+1) : null;
    const next = runtime.nextAgastyaEvents(current,following,selectedStart);
    if (!stillCurrent()) return;
    const formatter = new Intl.DateTimeFormat("hi-IN",{timeZone:location.timeZone,day:"numeric",month:"long",year:"numeric"});
    for (const [type,label] of [["Asta","आगामी अस्त"],["Udaya","आगामी उदय"]]) {
      const row = document.querySelector(`#planetRiseSetCard [data-agastya-next="${type}"]`);
      if (!row || !Number.isFinite(next[type])) continue;
      row.textContent = label+" — "+formatter.format(new Date(next[type]));
      row.hidden = false;
    }
    const available = Object.values(next).filter(Number.isFinite);
    const link = document.querySelector("#planetRiseSetCard [data-agastya-link]");
    if (link && available.length) {
      const y = Number(new Intl.DateTimeFormat("en",{timeZone:location.timeZone,year:"numeric"}).format(new Date(Math.min(...available))));
      const url = new URL(link.href);
      url.searchParams.set("year",String(y));
      link.href=url.href;
    }
  } catch (_) {
    // Preserve the annual link if the calculated date is unavailable.
  }
}

/* =========================================
   Card creation
   ========================================= */

// Forward only a verified public city identifier, never private GPS coordinates.
function annualTaraPageUrl() {
  const url = new URL("https://ourhindudharm.blogspot.com/p/guru-shukra-agastya-tara-uday-ast.html");
  const location = getLocation();
  const selectedYear = Number(String(getSelectedDate() || "").slice(0, 4));
  if (isSupportedTaraYear(selectedYear)) {
    url.searchParams.set("year", String(selectedYear));
  }
  if (location?.cityProfileKey && Object.hasOwn({
    "pithoragarh-project-target": true, "drikpanchang-almora": true,
    "drikpanchang-ramnagar": true, delhi: true, dehradun: true
  }, location.cityProfileKey)) {
    url.searchParams.set("city", location.cityProfileKey);
  } else if (location?.cityId) {
    url.searchParams.set("geoname", String(location.cityId));
  }
  return url.href;
}

function createPlanetCard(data, dailyEvents = {}) {
  const card = document.createElement("div");
  card.className = "card full";
  card.id = "planetRiseSetCard";

  const rows = data.map(planet => {
    if (planet.status === "loading") {
      return `<div class="planet-rise-set-row"><strong>${planet.name}</strong><span>लोड हो रहा है…</span></div>`;
    }
    if (planet.status === "unavailable" && planet.reason === "city-not-covered") {
      return `<div class="planet-rise-set-row"><strong>${planet.name}</strong><span>इस स्थान के लिए जानकारी उपलब्ध नहीं</span></div>`;
    }
    if (planet.status === "no-upcoming-reference") {
      return `<div class="planet-rise-set-row"><strong>${planet.name}</strong><span>आगामी अस्त-अवधि उपलब्ध नहीं</span></div>`;
    }
    if (planet.status === "unavailable") {
      return `<div class="planet-rise-set-row"><strong>${planet.name}</strong><span>जानकारी उपलब्ध नहीं हो पाई</span></div>`;
    }

    const label = planet.status === "active" ? "वर्तमान अस्त-अवधि" : "आगामी अस्त-अवधि";
    return `
      <div class="planet-rise-set-row" style="display:grid;gap:7px;padding:12px;border:1px solid var(--border-color,#d8dce2);border-radius:8px">
        <strong style="font-size:1.02em">${planet.name}</strong>
        <span style="font-size:.82em;color:var(--muted-color,#777)">${label}</span>
        <span>अस्त प्रारम्भ — <b>${planet.asta ? `${planet.asta.date}, ${planet.asta.time}` : "—"}</b></span>
        <span>पुनः उदय — <b>${planet.udaya ? `${planet.udaya.date}, ${planet.udaya.time}` : "—"}</b></span>
      </div>
    `;
  }).join("");

  const selectedYear=Number(String(getSelectedDate()||"").slice(0,4));
  const modelNote=isSupportedTaraYear(selectedYear)&&selectedYear>TARA_PREVIOUS_UI_LAST_YEAR
    ?'<p class="desc">स्थानीय खगोलीय मॉडल की गणना; इन वर्षों का स्वतंत्र पंचांग-सत्यापन बाकी है।</p>':"";
  card.innerHTML = `
    <h3>🌟 गुरु, शुक्र एवं अगस्त्य तारा उदय-अस्त</h3>
    ${modelNote}
    <div class="planet-rise-set-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px">${rows}<div class="planet-rise-set-row" style="display:grid;gap:7px;padding:12px;border:1px solid var(--border-color,#d8dce2);border-radius:8px"><strong style="font-size:1.02em">अगस्त्य तारा</strong><span data-agastya-next="Asta" hidden></span><span data-agastya-next="Udaya" hidden></span><a href="${annualTaraPageUrl()}" data-agastya-link>गुरु, शुक्र एवं अगस्त्य की वर्षवार सूची देखें</a></div></div>
  `;
  return card;
}

function horaLiveKey(details, date){
  return JSON.stringify([date, details.available, details.current?.start?.getTime() ?? null, details.current?.end?.getTime() ?? null]);
}

// Reuse an already rendered half-open Hora interval on clock ticks.
function rememberHoraLiveState(card, details, date){
  const active = Boolean(details.available && details.current);
  card.dataset.ohdHoraState = horaLiveKey(details, date);
  card.dataset.ohdHoraActive = active ? "1" : "0";
  card.dataset.ohdHoraDate = date;
  card.dataset.ohdHoraFrom = active ? String(details.current.start?.getTime() ?? "") : "";
  card.dataset.ohdHoraUntil = active ? String(details.current.end?.getTime() ?? "") : "";
}

function refreshHoraCardInPlace(details, date){
  const card = document.getElementById("horaCard");
  if(!card) return;
  const key = horaLiveKey(details, date);
  if(card.dataset.ohdHoraState === key) return;
  const panel = card.querySelector("[data-ohd-current-hora]");
  const fresh = createHoraCard(details);
  const nextPanel = fresh.querySelector("[data-ohd-current-hora]");
  if(Boolean(panel) !== Boolean(nextPanel)){
    card.replaceChildren(...fresh.childNodes);
  }else if(panel && nextPanel){
    panel.replaceWith(nextPanel);
    // Update only the emphasis and number labels, not the open disclosure.
    const rows = card.querySelectorAll("details .time-row");
    const nextRows = fresh.querySelectorAll("details .time-row");
    if(rows.length === nextRows.length){
      rows.forEach((row,index)=>{
        const next = nextRows[index];
        row.style.fontWeight = next.style.fontWeight;
        row.style.borderRadius = next.style.borderRadius;
        const label = row.querySelector("b");
        const nextLabel = next.querySelector("b");
        if(label && nextLabel && label.textContent !== nextLabel.textContent){
          label.textContent = nextLabel.textContent;
        }
      });
    }
  }
  rememberHoraLiveState(card, details, date);
}

function formatHoraCalendarDate(isoDate, includeWeekday = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || ""))) return "";
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: "UTC", day: "numeric", month: "long", year: "numeric",
    ...(includeWeekday ? { weekday: "long" } : {})
  }).format(date);
}

function getHoraCycleDate(hora) {
  return hora.cycleDate;
}

function createHoraCard(
  horaDetails
){
  const card =
    document.createElement("div");

  card.className =
    "card full";

  card.id =
    "horaCard";

  if(!horaDetails.available){
    card.innerHTML = `
      <div class="label">
        🕐 होरा
      </div>

      <div class="time-row">
        <b>स्थिति</b>
        <span>
          ⚪ होरा गणना उपलब्ध नहीं
        </span>
      </div>
    `;

    return card;
  }

  const current =
    horaDetails.current;

  /*
   * =========================================
   * वर्तमान होरा
   *
   * यह details के बाहर रहेगा।
   * इसलिए पूरा chart collapsed होने पर भी
   * वर्तमान होरा हमेशा दिखाई देगा।
   * =========================================
   */

  const currentText =
    current
      ? `
        <div data-ohd-current-hora style="
          margin:0 0 8px 0;
          padding:8px 10px;
          border-radius:7px;
          background:rgba(76,175,80,0.09);
          border:1px solid rgba(76,175,80,0.28);
        ">

          <div class="time-row" style="
            margin:0;
            font-weight:600;
          ">

            <b>
              🟢 वर्तमान होरा
            </b>
            <span style="font-size:11px;color:var(--muted-color,#777);font-weight:500">
              ${formatHoraCalendarDate(getHoraCycleDate(current), true)}
            </span>

            <span>
              ${current.planet.symbol}
              <b>
                ${current.planet.name} होरा
              </b>
              —
              ${formatHoraTime(current.start)}
              से
              ${formatHoraTime(current.end)}
              तक
            </span>

          </div>

        </div>
      `
      : `
        <div data-ohd-current-hora style="
          margin:0 0 8px 0;
          padding:6px 9px;
          border-radius:6px;
          background:rgba(128,128,128,0.045);
          color:#777;
          font-size:11px;
        ">
          🕐 चयनित तिथि के लिए वर्तमान समय लागू नहीं है।
        </div>
      `;


  /*
   * =========================================
   * पूरी 24 होरा
   * =========================================
   */

  const rows =
    horaDetails.horas
      .map(hora => {

        const isCurrent =
          current &&
          hora.start.getTime() ===
            current.start.getTime();

        return `
          <div
            class="time-row"
            ${
              isCurrent
                ? `
                  style="
                    font-weight:700;
                    border-radius:6px;
                  "
                `
                : ""
            }
          >

            <b>
              ${
                isCurrent
                  ? "🟢 "
                  : ""
              }

              ${hora.number}.
              ${hora.part}
            </b>

            <span>
              ${hora.planet.symbol}

              <b>
                ${hora.planet.name}
              </b>

              —
              ${formatHoraTime(hora.start)}
              से
              ${formatHoraTime(hora.end)}
              तक
            </span>

          </div>
        `;
      })
      .join("");


  /*
   * =========================================
   * दिन / रात की heading
   * =========================================
   */

  const dayRows =
    horaDetails.horas
      .filter(
        hora => hora.part === "दिन"
      )
      .map(hora => {

        const isCurrent =
          current &&
          hora.start.getTime() ===
            current.start.getTime();

        return `
          <div
            class="time-row"
            ${
              isCurrent
                ? `
                  style="
                    font-weight:700;
                    border-radius:6px;
                  "
                `
                : ""
            }
          >

            <b>
              ${
                isCurrent
                  ? "🟢 "
                  : ""
              }

              ${hora.number}.
              ${hora.part}
            </b>

            <span>
              ${hora.planet.symbol}

              <b>
                ${hora.planet.name}
              </b>

              —
              ${formatHoraTime(hora.start)}
              से
              ${formatHoraTime(hora.end)}
              तक
            </span>

          </div>
        `;
      })
      .join("");


  const nightRows =
    horaDetails.horas
      .filter(
        hora => hora.part === "रात्रि"
      )
      .map(hora => {

        const isCurrent =
          current &&
          hora.start.getTime() ===
            current.start.getTime();

        return `
          <div
            class="time-row"
            ${
              isCurrent
                ? `
                  style="
                    font-weight:700;
                    border-radius:6px;
                  "
                `
                : ""
            }
          >

            <b>
              ${
                isCurrent
                  ? "🟢 "
                  : ""
              }

              ${hora.number}.
              ${hora.part}
            </b>

            <span>
              ${hora.planet.symbol}

              <b>
                ${hora.planet.name}
              </b>

              —
              ${formatHoraTime(hora.start)}
              से
              ${formatHoraTime(hora.end)}
              तक
            </span>

          </div>
        `;
      })
      .join("");


  /*
   * =========================================
   * Card
   *
   * वर्तमान होरा बाहर
   * बाकी chart details में collapsed
   * =========================================
   */

  card.innerHTML = `

<div class="label">
  🕐 होरा
</div>

<div style="
  margin:2px 0 8px;
  font-size:11px;
  color:#777;
">
  ℹ️ होरा क्या है?
  <a
    href="https://ourhindudharm.blogspot.com/2026/10/about-hora-chakra-what-is-hora-in-astrology.html"
    target="_blank"
    rel="noopener noreferrer"
    style="
      color:inherit;
      text-decoration:underline;
    "
  >
    संक्षेप में जानें
  </a>
</div>

${currentText}

    <details>

      <summary style="
        cursor:pointer;
        font-weight:700;
        list-style-position:inside;
      ">

        📅 चयनित तिथि की 24 होरा

        <span style="
          float:right;
          font-size:11px;
          font-weight:400;
          color:#777;
        ">
          विस्तार करें
        </span>

      </summary>


      <div style="
        margin-top:10px;
      ">

        <div style="
          margin:4px 0 6px;
          font-size:12px;
          font-weight:700;
        ">
          🌞 दिन की 12 होरा (${formatHoraCalendarDate(getSelectedDate())})
        </div>

        ${dayRows}


        <div style="
          margin:12px 0 6px;
          font-size:12px;
          font-weight:700;
        ">
          🌙 रात्रि की 12 होरा (${formatHoraCalendarDate(getSelectedDate())})
        </div>

        ${nightRows}

      </div>

    </details>


<div class="yatra-note">
  <b>📌 नोट:</b>
  रात्रि की होरा सूर्यास्त से अगले सूर्योदय तक चलती है; मध्यरात्रि के बाद भी इसे सूर्यास्त वाले दिन की रात्रि माना जाता है।
</div>

  `;

  return card;
}

/* =========================================
   Agnivasa & Shivavasa
   Daily convention: tithi at local sunrise.
   Tithi index from the library is 0–29; formulas use 1–30.
   ========================================= */


function getNivasaKnowledge(kind){
  if(kind === "agni"){
    return {
      title:"अग्निवास का विचार",
      basis:"तिथि संख्या में १ जोड़कर वार संख्या जोड़ें (रविवार १ से शनिवार ७ तक)। योग को ४ से भाग देने पर शेष ० या ३ में पृथ्वी, १ में आकाश और २ में पाताल का अग्निवास माना जाता है।",
      meaning:"यह विचार विशेषतः काम्य हवन के मुहूर्त में उपयोगी है। पृथ्वी-वास को अनुकूल तथा आकाश और पाताल-वास को प्रतिकूल माना गया है।",
      exceptions:"उपनयन-विवाह आदि संस्कारों तथा नित्य-नैमित्तिक कर्मों में अग्निवास-विचार नहीं किया जाता।",
      source:"मुहूर्त्तचिन्तामणि, नक्षत्रप्रकरण २.३६ — “उपनयनविवाहादौ त्वग्निवासविचारो न” (पीयूषधारा-टीका)"
    };
  }
  return {
    title:"शिववास का विचार",
    basis:"तिथि संख्या को २ से गुणा करके उसमें ५ जोड़ें और ७ से भाग दें। शेष १ से ६ तथा ० के अनुसार क्रमशः कैलाश, गौरी-सान्निध्य, वृषभारूढ़, सभा, भोजन, क्रीड़ा और श्मशान का शिववास माना जाता है।",
    meaning:"काम्य रुद्राभिषेक, हवन एवं अन्य विशेष शिव-अनुष्ठानों के मुहूर्त में शिववास का विचार किया जाता है।",
    exceptions:"परंपरागत व्यवहार में श्रावण, अधिकमास, सोमवार, ब्रह्ममुहूर्त, प्रदोष, अभिजित् मुहूर्त, महाशिवरात्रि एवं मासिक शिवरात्रि, उत्सव, नैमित्तिक कर्म, नित्य आराधना और निष्काम शिवपूजा में शिववास का विचार नहीं किया जाता। शिव-व्रत के अंगरूप विहित पूजा, रुद्राभिषेक एवं अन्य अनुष्ठान भी इससे वर्जित नहीं होते।"
  };
}

function openNivasaKnowledge(kind, trigger){
  const info = getNivasaKnowledge(kind);
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby","ohd-nivasa-knowledge-title");
  dialog.style.cssText = "box-sizing:border-box;width:min(92vw,520px);max-height:82vh;max-height:82dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #ead9c4;border-radius:16px;padding:0;color:#3b2415;background:#fffdf9;box-shadow:0 18px 60px rgba(0,0,0,.25);";
  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px 16px 10px;border-bottom:1px solid #eee2d4;";
  const heading = document.createElement("div");
  const brand = document.createElement("div");
  brand.textContent = "OurHinduDharm";
  brand.style.cssText = "font-size:12px;font-weight:700;color:#986225;margin-bottom:3px;";
  const title = document.createElement("h2");
  title.id = "ohd-nivasa-knowledge-title";
  title.textContent = info.title;
  title.style.cssText = "font-size:20px;line-height:1.4;margin:0;";
  heading.append(brand,title);
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label","बंद करें");
  close.style.cssText = "border:0;background:transparent;font-size:28px;line-height:1;cursor:pointer;color:#6b4a2b;padding:0 4px;min-width:44px;min-height:44px;flex:0 0 auto;";
  header.append(heading,close);
  const body = document.createElement("div");
  body.style.cssText = "padding:14px 16px 18px;line-height:1.7;font-size:16px;overflow-wrap:anywhere;";
  for(const [label,value] of [
    ["गणना का आधार",info.basis],
    ["इसका उपयोग",info.meaning],
    ["कब विचार नहीं किया जाता",info.exceptions],
    ...(info.source ? [["ग्रंथ-संदर्भ",info.source]] : [])
  ]){
    const block = document.createElement("section");
    block.style.cssText = label === "ग्रंथ-संदर्भ" ? "margin-top:11px;font-size:13px;line-height:1.6;" : "margin-top:11px;";
    const h = document.createElement("b"); h.textContent = label;
    const p = document.createElement("p"); p.textContent = value; p.style.cssText = "margin:3px 0 0;";
    block.append(h,p); body.append(block);
  }
  dialog.append(header,body);
  document.body.append(dialog);
  const previousOverflow = document.body.style.overflow;
  const cleanup = () => {
    dialog.remove();
    document.body.style.overflow = previousOverflow;
    if(trigger?.isConnected) trigger.focus({preventScroll:true});
  };
  dialog.addEventListener("close",cleanup,{once:true});
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{
    if(event.target === dialog){
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close();
    }
  });
  try{
    dialog.showModal();
    document.body.style.overflow="hidden";
    close.focus();
  }catch(error){
    cleanup();
  }
}

function createNivasCard(tithiIndex, selectedDate) {
  const card = document.createElement("section");
  card.className = "card full";
  card.id = "nivasCard";

  // Use the selected Indian calendar date, independent of device timezone.
  const weekdayIndex = new Date(`${selectedDate}T00:00:00Z`).getUTCDay();
  const normalizedTithiIndex = normalizeTithiIndex(tithiIndex);
  const result = normalizedTithiIndex === null
    ? null
    : calculateNivasa(normalizedTithiIndex, weekdayIndex);

  if (!result) {
    card.innerHTML = `
      <div class="label">🔥 अग्निवास एवं 🔱 शिववास</div>
      <div class="value">गणना उपलब्ध नहीं।</div>
    `;
    return card;
  }

  card.innerHTML = `
    <div class="label">🔥 अग्निवास एवं 🔱 शिववास</div>
    <div class="time-row">
      <b>अग्निवास</b>
      <span>${result.agni.name} — ${result.agni.note}</span>
      <button type="button" class="nivas-gyan" data-nivasa-knowledge="agni" aria-label="अग्निवास का पंचांग ज्ञान पढ़ें" title="पंचांग ज्ञान">📖</button>
    </div>
    <div class="time-row">
      <b>शिववास</b>
      <span>${result.shiva.name} — ${result.shiva.note}</span>
      <button type="button" class="nivas-gyan" data-nivasa-knowledge="shiva" aria-label="शिववास का पंचांग ज्ञान पढ़ें" title="पंचांग ज्ञान">📖</button>
    </div>
  `;
  for(const trigger of card.querySelectorAll("[data-nivasa-knowledge]")){
    trigger.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-width:38px;min-height:38px;padding:3px;border:0;border-radius:8px;background:transparent;color:#7a2500;font-size:18px;cursor:pointer;flex:0 0 auto;";
    trigger.addEventListener("click",()=>openNivasaKnowledge(trigger.getAttribute("data-nivasa-knowledge"),trigger));
  }
  return card;
}

/* =========================================
   Card placement
   ========================================= */

function getPanchangResultsGrid() {
  return document.querySelector("#result > .grid");
}

/*
 * सभी कार्ड एक ही परिणाम-ग्रिड में रहें।
 * अंतिम क्रम normalizePanchangCardOrder() तय करता है,
 * ताकि अलग-अलग मॉड्यूल के render timing से क्रम न बिगड़े।
 */
function placePlanetCard(newCard) {
  const grid = getPanchangResultsGrid();
  if (!grid) return;
  insertDailyCard(grid,newCard);
}

function placeHoraCard(newCard) {
  const grid = getPanchangResultsGrid();
  if (!grid) return;
  insertDailyCard(grid,newCard);
}

function placeClassicalYogaCard(newCard) {
  const grid = getPanchangResultsGrid();
  if (!grid || !newCard) return;
  insertDailyCard(grid,newCard);
}

function getPanchangCardOrder(card) {
  return dailyCardOrder(card);
}
function normalizePanchangCardOrder() {
  normalizeDailyCardOrder(getPanchangResultsGrid());
}

function replaceOrPlacePanchangCard(id, newCard) {
  const oldCard = document.getElementById(id);

  if (!newCard) {
    if (oldCard) oldCard.remove();
    return;
  }

  if (oldCard) {
    oldCard.replaceWith(newCard);
    return;
  }

  const grid = getPanchangResultsGrid();
  if (grid) insertDailyCard(grid,newCard);
}

function capturePanchangDisclosureState() {
  const state = {};

  ["horaCard", "classicalYogasCard"].forEach(id => {
    const card = document.getElementById(id);
    if (!card) return;

    state[id] = Array.from(card.querySelectorAll("details"))
      .map(detail => Boolean(detail.open));
  });

  return state;
}

function restorePanchangDisclosureState(state) {
  Object.keys(state || {}).forEach(id => {
    const card = document.getElementById(id);
    if (!card) return;

    const details = card.querySelectorAll("details");
    (state[id] || []).forEach((wasOpen, index) => {
      if (details[index]) details[index].open = wasOpen;
    });
  });
}

/* =========================================
   Main update
   ========================================= */

// Only immutable-in-time, observer-specific calculation inputs are memoized.
// The current Hora is still determined from the live clock on every refresh.
const extraSnapshotCache = new Map();
const EXTRA_SNAPSHOT_LIMIT = 12;
function memoExtraSnapshot(kind, instant, location, compute, cacheable = () => true) {
  const key = JSON.stringify([kind, instant.getTime(), location.latitude,
    location.longitude, location.elevation, location.timeZone || "Asia/Kolkata"]);
  if (extraSnapshotCache.has(key)) {
    const value = extraSnapshotCache.get(key);
    extraSnapshotCache.delete(key);
    extraSnapshotCache.set(key, value);
    return value;
  }
  const value = compute();
  if (cacheable(value)) {
    extraSnapshotCache.set(key, value);
    while (extraSnapshotCache.size > EXTRA_SNAPSHOT_LIMIT) {
      extraSnapshotCache.delete(extraSnapshotCache.keys().next().value);
    }
  }
  return value;
}
function validExtraPanchangSnapshot(p) {
  return p != null && p.sunrise != null && p.sunset != null && p.tithi != null &&
    Number.isFinite(new Date(p.sunrise).getTime()) && Number.isFinite(new Date(p.sunset).getTime());
}
function extraPanchangAt(instant, location, observer, timezoneOffset) {
  return memoExtraSnapshot("panchang:" + timezoneOffset, instant, location,
    () => getPanchangam(instant, observer, {timezoneOffset}), validExtraPanchangSnapshot);
}

function updatePlanetRiseSet(horaOnly = false) {
  const __ohdPerfEnabled = new URLSearchParams(window.location.search).get("perf") === "1";
  const __ohdPerfStart = performance.now();
  let __ohdPerfLast = __ohdPerfStart;
  const __ohdPerfPhases = [];
  const __ohdPerfMark = label => {
    if (!__ohdPerfEnabled) return;
    const now = performance.now();
    __ohdPerfPhases.push({
      phase: label,
      milliseconds: Number((now - __ohdPerfLast).toFixed(2))
    });
    __ohdPerfLast = now;
  };

  // Preserve reader-opened sections when the cards are refreshed.
  const disclosureState = horaOnly ? null : capturePanchangDisclosureState();

  const location =
    getLocation();

  const selectedDate =
    getSelectedDate();

  if (
    !location ||
    !selectedDate
  ) {
    console.warn(
      "Extra Panchang: location/date unavailable."
    );
    return;
  }


  /*
   * =========================================================
   * HORA
   * =========================================================
   */

  const timeZone = location.timeZone || "Asia/Kolkata";
  const horaDate = zonedDateTimeToUtc(selectedDate, 0, 0, timeZone);
  const horaTimezoneOffset = getTimeZoneOffsetForLocalDay(horaDate, timeZone);

  const horaObserver =
    new Observer(
      location.latitude,
      location.longitude,
      location.elevation
    );

  const pHora = extraPanchangAt(horaDate, location, horaObserver, horaTimezoneOffset);

  const nextSelectedHoraDate = addIsoCalendarDays(selectedDate, 1);
  const nextHoraDate = zonedDateTimeToUtc(nextSelectedHoraDate, 0, 0, timeZone);
  const nextHoraTimezoneOffset = getTimeZoneOffsetForLocalDay(nextHoraDate, timeZone);

  const nextPHora = extraPanchangAt(nextHoraDate, location, horaObserver, nextHoraTimezoneOffset);

const now =
  new Date();

const localToday = getIsoDateInTimeZone(now, timeZone);
const horaReferenceNow = selectedDate === localToday ? now : null;

let horaDetails = calculateHoraDetails(
  pHora.sunrise,
  pHora.sunset,
  nextPHora.sunrise,
  selectedDate,
  horaReferenceNow
);

/*
 * =========================================================
 * CURRENT HORA — MIDNIGHT AWARE
 *
 * यदि अभी today's sunrise से पहले है,
 * तो वर्तमान समय previous Panchang day की
 * रात्रि की Horā में है।
 *
 * UI की 24-Hora list selected date की ही रहेगी।
 * केवल CURRENT Horā previous astronomical day
 * से resolve होगी।
 * =========================================================
 */

if(
  horaReferenceNow &&
  horaReferenceNow < new Date(pHora.sunrise)
){

  try{

    const previousSelectedDate = addIsoCalendarDays(selectedDate, -1);
    const previousDateObj = zonedDateTimeToUtc(previousSelectedDate, 0, 0, timeZone);
    const previousTimezoneOffset = getTimeZoneOffsetForLocalDay(previousDateObj, timeZone);

    const previousPanchang = extraPanchangAt(previousDateObj, location, horaObserver, previousTimezoneOffset);

    const previousHoraDetails =
      calculateHoraDetails(
        previousPanchang.sunrise,
        previousPanchang.sunset,
        pHora.sunrise,
        previousSelectedDate,
        horaReferenceNow
      );

    /*
     * Selected date की 24-Hora list preserve रहेगी।
     * केवल current को previous night से लिया जाएगा।
     */
    horaDetails.current =
      previousHoraDetails.current || null;

  }catch(e){

    console.warn(
      "Previous-day current Hora calculation failed:",
      e
    );

    horaDetails.current =
      null;
  }
}

  if(horaOnly){
    refreshHoraCardInPlace(horaDetails, selectedDate);
    return;
  }
  const horaCard =
    createHoraCard(
      horaDetails
    );
  rememberHoraLiveState(horaCard, horaDetails, selectedDate);
  __ohdPerfMark("hora calculations and card");

  const classicalYogaDetails =
    getClassicalYogaDetails(
      selectedDate,
      location,
      horaObserver
    );

  const classicalYogaCard =
    createClassicalYogaCard(
      classicalYogaDetails,
      selectedDate,
      location
    );
  __ohdPerfMark("classical yoga calculation and card");

  // Nivasa is determined from the tithi prevailing at local sunrise,
  // not from the selected date's midnight input instant.
  const sunriseInstant = pHora.sunrise ? new Date(pHora.sunrise) : null;
  const sunrisePanchang = sunriseInstant
    ? extraPanchangAt(sunriseInstant, location, horaObserver, getTimeZoneOffsetForLocalDay(sunriseInstant, timeZone))
    : null;
  const nivasCard = createNivasCard(sunrisePanchang?.tithi, selectedDate);
  __ohdPerfMark("Nivasa calculation and card");


  /*
   * =========================================================
   * ग्रह उदय-अस्त
   * =========================================================
   */

  // Selected date ke baad ke agle local Mars horizon rise/set events.
  // Yeh daily topocentric horizon crossings hain, Tara-Asta visibility boundaries nahi.
  const marsRiseEvent = memoExtraSnapshot("mars-rise", horaDate, location, () => SearchRiseSet("Mars", horaObserver, 1, horaDate, 3, 0));
  const marsSetEvent = memoExtraSnapshot("mars-set", horaDate, location, () => SearchRiseSet("Mars", horaObserver, -1, horaDate, 3, 0));
  const dailyEvents = {
    sunrise: pHora.sunrise ? formatEventDateTime(new Date(pHora.sunrise)) : null,
    sunset: pHora.sunset ? formatEventDateTime(new Date(pHora.sunset)) : null,
    moonrise: pHora.moonrise ? formatEventDateTime(new Date(pHora.moonrise)) : null,
    moonset: pHora.moonset ? formatEventDateTime(new Date(pHora.moonset)) : null,
    marsrise: marsRiseEvent?.date ? formatEventDateTime(marsRiseEvent.date) : null,
    marsset: marsSetEvent?.date ? formatEventDateTime(marsSetEvent.date) : null
  };
  renderCalculatedPlanetCard(location, selectedDate, dailyEvents);
  __ohdPerfMark("planetary Asta/Udaya worker scheduling and card");


  /*
   * =========================================================
   * Cards को उनकी मौजूदा grid position पर replace करें।
   * इससे refresh के दौरान सभी cards को हटाकर दोबारा जोड़ने
   * और पूरे grid को अनावश्यक रूप से हिलाने से बचा जाता है।
   * =========================================================
   */

  replaceOrPlacePanchangCard("horaCard", horaCard);
  replaceOrPlacePanchangCard("classicalYogasCard", classicalYogaCard);
  replaceOrPlacePanchangCard("nivasCard", nivasCard);

  normalizePanchangCardOrder();
  restorePanchangDisclosureState(disclosureState);
  __ohdPerfMark("DOM card replacement and disclosure restore");

  if (__ohdPerfEnabled) {
    const report = {
      label: "Extra Panchang update",
      date: selectedDate,
      totalMilliseconds: Number((performance.now() - __ohdPerfStart).toFixed(2)),
      phases: __ohdPerfPhases,
      planetaryReference: "independent-annual-model; Mars daily horizon rise/set"
    };
    console.info("[OHD performance] Extra Panchang update", report);
    let panel = document.getElementById("ohd-perf-panel");
    if (!panel) {
      panel = document.createElement("pre");
      panel.id = "ohd-perf-panel";
      panel.setAttribute("aria-label", "OHD performance diagnostics");
      panel.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;max-height:42vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:12px;border:2px solid #555;border-radius:8px;background:#fff;color:#111;font:12px/1.45 monospace;box-shadow:0 2px 16px #0005";
      document.body.appendChild(panel);
    }
    panel.textContent += (panel.textContent ? "\n\n" : "") +
      "[OHD performance] Extra Panchang update\n" + JSON.stringify(report, null, 2);
  }
}
    
function nextSelectedDate(isoDate) {
  const match = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

let classicalYogaCacheKey = null;
let classicalYogaCacheDetails = null;

function getClassicalYogaDetails(selectedDate, location, observer) {
  const engine = window.OHDPanchangClassicalYogas;

  if (
    !engine ||
    typeof engine.getClassicalYogas !== "function" ||
    typeof engine.buildSunNakshatraSegments !== "function"
  ) {
    return {
      available: false,
      error: "शास्त्रीय योग गणना मॉड्यूल उपलब्ध नहीं है।",
      yogas: []
    };
  }

  const cacheKey = [
    selectedDate,
    location.latitude,
    location.longitude,
    location.elevation,
    location.timeZone || "Asia/Kolkata"
  ].join("|");

  if (cacheKey === classicalYogaCacheKey && classicalYogaCacheDetails) {
    return classicalYogaCacheDetails;
  }

  try {
    const nextDate = nextSelectedDate(selectedDate);
    if (!nextDate) {
      return { available: false, error: "चयनित तिथि अमान्य है।", yogas: [] };
    }

    const timeZone = location.timeZone || "Asia/Kolkata";
    const selectedDateInstant = zonedDateTimeToUtc(selectedDate, 12, 0, timeZone);
    const nextDateInstant = zonedDateTimeToUtc(nextDate, 12, 0, timeZone);
    const p = getPanchangam(selectedDateInstant, observer, {
      timezoneOffset:getTimeZoneOffsetForLocalDay(selectedDateInstant, timeZone)
    });
    const nextP = getPanchangam(nextDateInstant, observer, {
      timezoneOffset:getTimeZoneOffsetForLocalDay(nextDateInstant, timeZone)
    });

    if (!p?.sunrise || !nextP?.sunrise) {
      return {
        available: false,
        error: "सूर्योदय का समय उपलब्ध नहीं है।",
        yogas: []
      };
    }

    const sunSegments = engine.buildSunNakshatraSegments(
      p.sunrise,
      nextP.sunrise,
      instant => {
        const snapshot = getPanchangam(
          new Date(instant),
          observer,
          { timezoneOffset:getTimeZoneOffsetForLocalDay(new Date(instant), timeZone) }
        );
        const longitude = snapshot?.planetaryPositions?.sun?.longitude;
        return Number.isFinite(longitude) ? longitude : null;
      }
    );

    const details = engine.getClassicalYogas(p, {
      selectedDate,
      nextSunrise: nextP.sunrise,
      sunSegments
    });

    // If Sun-segment calculation itself failed, don't misreport Ravi Yoga
    // as absent; Amrit/Sarvartha can still be reported from Moon intervals.
    details.raviCalculationAvailable =
      Array.isArray(sunSegments) && sunSegments.length > 0;

    if (details?.available) {
      classicalYogaCacheKey = cacheKey;
      classicalYogaCacheDetails = details;
    }

    return details;
  } catch (error) {
    console.error("Classical yoga calculation failed:", error);
    return {
      available: false,
      error: "शास्त्रीय योगों की गणना नहीं हो सकी।",
      yogas: []
    };
  }
}

function formatClassicalYogaDateTime(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";

  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: getLocation()?.timeZone || "Asia/Kolkata",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  }).format(date);
}

function formatClassicalYogaIntervals(details, name) {
  if (!details?.available) return "गणना उपलब्ध नहीं";
  if (name === "रवि योग" && details.raviCalculationAvailable === false) {
    return "गणना उपलब्ध नहीं";
  }

  const yoga = (details.yogas || []).find(item => item.name === name);
  if (!yoga) return "गणना उपलब्ध नहीं";
  if (!Array.isArray(yoga.intervals) || yoga.intervals.length === 0) return "नहीं है";

  return yoga.intervals.map(interval =>
    `${formatClassicalYogaDateTime(interval.start)} से ${formatClassicalYogaDateTime(interval.end)} तक`
  ).join("<br>");
}

const CLASSICAL_YOGA_KNOWLEDGE = {
  "अमृत सिद्धि योग": {
    "meaning": "नए शुभ कार्यों का आरम्भ करने के लिए प्रशस्त। पीयूषधारा में उद्धृत राजमार्तण्ड के अनुसार इसका योग वैधृति, विष्टि और व्यतीपात का दोष नहीं मिटाता।",
    "note": "रविवार-हस्त-पंचमी, सोमवार-मृगशीर्ष-षष्ठी, मंगलवार-अश्विनी-सप्तमी, बुधवार-अनुराधा-अष्टमी, गुरुवार-पुष्य-नवमी, शुक्रवार-रेवती-दशमी और शनिवार-रोहिणी-एकादशी का संयोग शुभ कर्मों में त्याज्य है। मंगल-अश्विनी में गृहप्रवेश, शनि-रोहिणी में यात्रा और गुरु-पुष्य में विवाह न करें।",
    "source": "मुहूर्त्तचिन्तामणि १.२०–२२"
  },
  "सर्वार्थ सिद्धि योग": {
    "meaning": "कार्यसिद्धि और शुभ कार्यारम्भ के लिए प्रशस्त।",
    "note": "गुरुवार-पुष्य में विवाह, मंगलवार-अश्विनी में गृहप्रवेश तथा शनिवार-रोहिणी में यात्रा का विशेष निषेध है।",
    "source": "मुहूर्त्तचिन्तामणि १.२२, २८–२९"
  },
  "रवि योग": {
    "meaning": "शुभ कर्मों में अन्य कुयोगों के दोष का परिहार करने वाला योग कहा गया है।",
    "source": "मुहूर्त्तचिन्तामणि १.२७"
  },
  "रवि पुष्य योग": {
    "meaning": "परम्परा में शुभ कार्यारम्भ, आभूषण क्रय एवं निर्माण के लिए प्रशस्त।",
    "source": "मुहूर्त्तचिन्तामणि, नक्षत्रप्रकरण — भूषणघटन मुहूर्त"
  },
  "गुरु पुष्य योग": {
    "meaning": "परम्परा में विद्यारम्भ, पूजन तथा आभूषण निर्माण एवं संग्रह के लिए प्रशस्त।",
    "note": "गुरुवार के पुष्य में विवाह वर्जित है। नवमी का भी संयोग हो तो शुभ कर्मों में उसका त्याग करें।",
    "source": "मुहूर्त्तचिन्तामणि १.२०–२२; नक्षत्रप्रकरण — भूषणघटन मुहूर्त"
  },
  "द्विपुष्कर योग": {
    "meaning": "परम्परा में वृद्धि या हानि का द्विगुण फल कहा गया है।",
    "note": "जिन कार्यों की पुनरावृत्ति वांछित न हो, उनमें त्याज्य।",
    "source": "मुहूर्त्तचिन्तामणि, नक्षत्रप्रकरण — द्विपुष्कर एवं त्रिपुष्कर फल"
  },
  "त्रिपुष्कर योग": {
    "meaning": "शास्त्रीय मान्यता में वृद्धि या हानि का त्रिगुण फल बताया गया है। वसिष्ठ के मत में त्रिपुष्कर में आभूषण निर्माण प्रशस्त है।",
    "note": "जिन कार्यों की पुनरावृत्ति वांछित न हो, उनमें त्याज्य।",
    "source": "मुहूर्त्तचिन्तामणि, नक्षत्रप्रकरण — त्रिपुष्कर फल एवं भूषणघटन (वसिष्ठ उद्धरण)"
  },
  "सिद्धा तिथि-वार योग": {
    "meaning": "शुभ कार्यों के आरम्भ के लिए प्रशस्त तिथि-वार संयोग।",
    "source": "मुहूर्त्तचिन्तामणि — शुभाशुभ प्रकरण"
  },
  "मृत्यु योग": {
    "meaning": "शुभ कार्य आरम्भ करने में त्याज्य तिथि-वार संयोग। यह आनन्दादि के मृत्यु योग से अलग है।",
    "source": "मुहूर्त्तचिन्तामणि १.५; पीयूषधारा, निर्णयसागर प्रेस, पृ. १२–१३।"
  },
  "दग्ध योग — तिथि-वार": {
    "meaning": "शुभ कार्यारम्भ में त्याज्य तिथि-वार संयोग।",
    "relief": "१.४१ में अनुकूल गोचर चन्द्र, प्रथम प्रहर बीतने और केवल यात्रा में दोष होने के अलग-अलग आचार्य-मत हैं।",
    "source": "मुहूर्त्तचिन्तामणि १.४१"
  },
  "दग्ध योग — नक्षत्र-वार": {
    "meaning": "शुभ कार्यारम्भ में त्याज्य नक्षत्र-वार संयोग।",
    "source": "मुहूर्त्तचिन्तामणि — शुभाशुभ प्रकरण"
  },
  "क्रकच योग": {
    "meaning": "शुभ कार्यारम्भ के लिए त्याज्य।",
    "relief": "१.४१ में अनुकूल गोचर चन्द्र, प्रथम प्रहर बीतने और केवल यात्रा में दोष होने के अलग-अलग आचार्य-मत हैं।",
    "source": "मुहूर्त्तचिन्तामणि १.४१"
  },
  "विषाख्य योग": {
    "meaning": "विष संज्ञक वार-तिथि संयोग शुभ कार्यारम्भ में त्याज्य माना जाता है।",
    "relief": "पीयूषधारा १.४१ में विष और हुताशन भी शामिल हैं। अनुकूल गोचर चन्द्र, प्रथम याम के बाद और केवल यात्रा में दोष होने के अलग-अलग आचार्य-मत हैं।",
    "source": "मुहूर्त्तचिन्तामणि, शुभाशुभ प्रकरण १.८, १.४१; पीयूषधारा, निर्णयसागर प्रेस, पञ्चम संस्करण, पृ. १५–१६, ३४।"
  },
  "हुताशन योग": {
    "meaning": "हुताशन का अर्थ अग्नि है। इस वार-तिथि संयोग में नया शुभ कार्य आरम्भ करना त्याज्य माना जाता है।",
    "relief": "पीयूषधारा १.४१ में विष और हुताशन भी शामिल हैं। अनुकूल गोचर चन्द्र, प्रथम याम के बाद और केवल यात्रा में दोष होने के अलग-अलग आचार्य-मत हैं।",
    "source": "मुहूर्त्तचिन्तामणि, शुभाशुभ प्रकरण १.८, १.४१; पीयूषधारा, निर्णयसागर प्रेस, पञ्चम संस्करण, पृ. १५–१६, ३४।"
  },
  "संवर्तक योग": {
    "meaning": "नए शुभ कर्म का आरम्भ इस अवधि में टालें।",
    "source": "मुहूर्त्तचिन्तामणि — शुभाशुभ प्रकरण"
  },
  "यमघंट योग": {
    "meaning": "शुभ कार्यारम्भ में त्याज्य, विशेषतः यात्रा प्रारम्भ करने में। गर्ग के उद्धृत मत में विन्ध्य से हिमालय तक उत्तर भाग का विशेष उल्लेख है।",
    "relief": "अलग मत: लग्न से केन्द्र या त्रिकोण में शुभ ग्रह अथवा चन्द्रमा का होना; दीपिका में आरम्भिक आठ घटी का त्याग; वसिष्ठ के मत में रात्रि का दोष नहीं, पर शुभ कार्यारम्भ में त्याग का निर्देश है।",
    "source": "मुहूर्त्तचिन्तामणि १.९ एवं पीयूषधारा, निर्णयसागर प्रेस, पञ्चम संस्करण, पृ. १५–१६।"
  },
  "निन्दित योग": {
    "meaning": "इन तीनों अंगों (तिथि, वार और नक्षत्र) का एक साथ संयोग शुभ कर्मों में त्याज्य है।",
    "source": "मुहूर्त्तचिन्तामणि १.२०–२१"
  }
};

// MC 1.23–24: फलदाः स्वनाम्ना. These are brief name interpretations,
// not separately quoted predictions or a travel-specific fruit table.
// Ambiguous names keep the general source statement instead of guessed results.
function classicalYogaFormation(name, weekday){
  const days=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
  const tithis=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा/अमावस्या"];
  const nakshatras=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशिरा","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपदा","उत्तराभाद्रपदा","रेवती"];
  const sanjna={Nanda:["नन्दा",[1,6,11]],Bhadra:["भद्रा",[2,7,12]],Jaya:["जया",[3,8,13]],Rikta:["रिक्ता",[4,9,14]],Purna:["पूर्णा",[5,10,15]]};
  const tables=window.OHDPanchangClassicalYogas?.tables;
  const day=days[weekday];
  const names=(values,labels,offset=0)=>(values||[]).map(i=>labels[i-offset]).filter(Boolean).join(", ");
  const rule=(key,labels,offset,kind)=>{
    const values=tables?.[key]?.[weekday];
    return day&&values?.length ? day+" + "+names(values,labels,offset)+" "+kind+"।" : "विशिष्ट वार और "+kind+" का संयोग।";
  };
  const tithi=key=>rule(key,tithis,1,"तिथि"), nak=key=>rule(key,nakshatras,0,"नक्षत्र");
  const group=key=>{
    const g=sanjna[tables?.[key]?.[weekday]];
    return day&&g ? day+" + "+g[0]+" संज्ञक तिथि ("+names(g[1],tithis,1)+")।" : "विशिष्ट वार और तिथि-संज्ञा का संयोग।";
  };
  switch(name){
    case "अमृत सिद्धि योग":return nak("amritSiddhi");
    case "सर्वार्थ सिद्धि योग":return nak("sarvarthaSiddhi");
    case "रवि योग":return "सूर्य के नक्षत्र से चन्द्रमा का नक्षत्र गिनने पर ४, ६, ९, १०, १३ या २० वाँ हो (सूर्य का नक्षत्र पहला)।";
    case "रवि पुष्य योग":return "रविवार + पुष्य नक्षत्र।";
    case "गुरु पुष्य योग":return "गुरुवार + पुष्य नक्षत्र।";
    case "द्विपुष्कर योग":
    case "त्रिपुष्कर योग":{
      const values=tables?.[name==="द्विपुष्कर योग"?"dwipushkar":"tripushkar"];
      return "रविवार, मंगलवार या शनिवार + द्वितीया, सप्तमी या द्वादशी।"+(values?.length?" इनके साथ "+names(values,nakshatras)+" में से कोई नक्षत्र।":"");
    }
    case "सिद्धा तिथि-वार योग":return group("siddhaTithi");
    case "मृत्यु योग":return group("mrityuTithi");
    case "दग्ध योग — तिथि-वार":return tithi("dagdhaTithi");
    case "दग्ध योग — नक्षत्र-वार":return nak("dagdhaNakshatra");
    case "क्रकच योग":return tithi("krakacha");
    case "विषाख्य योग":return tithi("vishakhya");
    case "हुताशन योग":return tithi("hutashana");
    case "संवर्तक योग":return tithi("samvartaka");
    case "यमघंट योग":return nak("yamaghanta");
    case "निन्दित योग":{
      const entry=tables?.nindita?.find(row=>row.weekday===weekday);
      return day&&entry ? day+" + "+tithis[entry.tithi-1]+" तिथि + "+nakshatras[entry.nakshatra]+" नक्षत्र।" : "विशिष्ट वार, तिथि और चन्द्र नक्षत्र का एक साथ संयोग।";
    }
    default:return null;
  }
}

function classicalYogaKnowledgeFor(item, section, weekday){
  if(section === "आनन्दादि योग"){
    const meanings = {
      "आनन्द":"आनन्द और प्रसन्नता",
      "कालदण्ड":"दण्ड और कष्ट",
      "धूम्र":"धूमिलता और अस्पष्टता",
      "धाता":"धारण और पोषण",
      "सौम्य":"सौम्यता और शान्ति",
      "ध्वाङ्क्ष":"कौए का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "केतु":"ध्वज का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "श्रीवत्स":"श्री का मंगलचिह्न",
      "वज्र":"वज्र का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "मुद्गर":"प्रहार करने वाले आयुध का बोधक नाम",
      "छत्र":"छत्र और संरक्षण",
      "मित्र":"मैत्री और सौहार्द",
      "मानस":"मन से सम्बन्धित नाम; विशिष्ट फल निश्चित नहीं",
      "पद्म":"कमल और समृद्धि का संकेत",
      "लुम्बक":"नाम का विशिष्ट फल निश्चित नहीं",
      "उत्पात":"उपद्रव",
      "मृत्यु":"नाश का संकेत",
      "काण":"दृष्टिदोष का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "सिद्धि":"कार्यसिद्धि",
      "शुभ":"मंगल और कल्याण",
      "अमृत":"अमृतत्व का मंगलसूचक नाम",
      "मुसल":"प्रहार करने वाले आयुध का बोधक नाम",
      "गद":"रोग का संकेत",
      "मातंग":"हाथी का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "राक्षस":"राक्षस का बोधक नाम; विशिष्ट फल निश्चित नहीं",
      "चर":"गति और परिवर्तन",
      "सुस्थिर":"स्थिरता",
      "प्रवर्धमान":"वृद्धि"
    };
    const nameMeaning = Object.hasOwn(meanings,item.name) ? meanings[item.name] : null;
    const rule = window.OHDPanchangClassicalYogas?.anandadiTyajya?.(item.name,item.intervals);
    if(typeof window.OHDPanchangClassicalYogas?.anandadiTyajya !== "function" || !nameMeaning){
      return {heading:section,nameMeaning,meaning:"इस योग का त्याज्य काल निर्धारित नहीं हो सका।",source:"मुहूर्त्तचिन्तामणि १.२३–२६"};
    }
    if(rule){
      const meaning = rule.ghati === null
        ? "शुभ कार्यारम्भ में इस योग की सम्पूर्ण अवधि त्याज्य है।"
        : "शुभ कर्मों में इस योग की आरम्भिक " + rule.ghati + " घटी (" + rule.ghati*24 + " मिनट) त्याज्य हैं।";
      const relief = item.name === "मृत्यु"
        ? "पीयूषधारा १.४१ में आनन्दादि मृत्यु के लिए अनुकूल गोचर चन्द्र, प्रथम याम के बाद और केवल यात्रा में दोष होने के अलग आचार्य-मत हैं।"
        : undefined;
      return {heading:section,nameMeaning,meaning,tyajyaPeriods:rule.periods,relief,source:item.name === "चर" ? "मुहूर्त्तचिन्तामणि १.२३–२४; ज्योतिःसारसागर — मुहूर्त्तचिन्तामणि १.२६ की टीका में उद्धृत" : item.name === "मृत्यु" ? "मुहूर्त्तचिन्तामणि १.२३–२६, १.४१; पीयूषधारा, पृ. ३४।" : "मुहूर्त्तचिन्तामणि १.२३–२६"};
    }
    return {heading:section,nameMeaning,meaning:"मुहूर्त्तचिन्तामणि में आनन्दादि योग अपने नाम के अनुरूप फल देने वाले कहे गए हैं। इस योग के लिए उक्त विधान में कोई विशिष्ट त्याज्य घटी नहीं बताई गई है।",source:"मुहूर्त्तचिन्तामणि १.२३–२६"};
  }
  const info = {...(CLASSICAL_YOGA_KNOWLEDGE[item.name] || {}),formation:classicalYogaFormation(item.name,weekday),heading:"शास्त्रीय योग"};
  if(item.category === "अशुभ" && !item.unavailable && Array.isArray(item.intervals)){
    const intervals = item.intervals.filter(x => x && x.start != null && x.end != null)
      .map(x => ({start:new Date(x.start),end:new Date(x.end)}))
      .filter(x => Number.isFinite(+x.start) && Number.isFinite(+x.end) && x.end > x.start);
    info.tyajyaPeriods = intervals.map(x => ({...x,remaining:null,title:"मुख्य विधान — योग का समय"}));
    // MC 1.9 Piyushadhara quotes Dipika's eight-ghati alternative. Keep
    // its timing separate from the main prohibition and all personal relief.
    if(item.name === "यमघंट योग"){
      for(const {start,end} of intervals){
        const boundary = new Date(Math.min(+end,+start + 8*24*60000));
        info.tyajyaPeriods.push({start,end:boundary,remaining:boundary < end ? {start:boundary,end} : null,
          title:"दीपिका-मत — आरम्भ की ८ घटी (३ घंटे १२ मिनट)",
          greenLabel:"दीपिका-मतानुसार यमघंट के दोष से मुक्त समय"});
      }
    }
  }
  return info;
}

function classicalYogaDisplayCategory(item,section){
  if(item.unavailable) return "गणना उपलब्ध नहीं";
  if(section === "आनन्दादि योग"){
    const rule = window.OHDPanchangClassicalYogas?.anandadiTyajya?.(item.name,item.intervals);
    if(rule && rule.periods.length && rule.periods.every(period => !period.remaining)) return "अशुभ";
    if(rule && rule.ghati !== null) return "आंशिक त्याज्य";
  }
  return item.category || "शास्त्रीय";
}

// The green segment means only freedom from this particular yoga's tyajya
// interval, not a certification of the complete muhurta.
function createClassicalYogaTyajyaTimeline(period){
  const start = new Date(period.start).getTime();
  const boundary = new Date(period.end).getTime();
  const end = period.remaining ? new Date(period.remaining.end).getTime() : boundary;
  if(![start,boundary,end].every(Number.isFinite) || boundary <= start || end < boundary) return null;
  if(period.remaining && new Date(period.remaining.start).getTime() !== boundary) return null;

  const block = document.createElement("section");
  block.className = "classical-yoga-tyajya-timeline";
  block.style.cssText = "margin-top:12px;";
  const title = document.createElement("b");
  title.textContent = period.title || "चयनित दिन का समय";
  const bar = document.createElement("div");
  bar.setAttribute("aria-hidden","true");
  bar.style.cssText = "display:flex;width:100%;max-width:320px;height:10px;overflow:hidden;border-radius:4px;background:#ead9c4;margin:8px 0;";
  const red = document.createElement("span");
  red.style.cssText = "min-width:0;flex:0 0 " + ((boundary-start)/(end-start)*100) + "%;background:#b42318;";
  bar.append(red);
  if(end > boundary){
    const green = document.createElement("span");
    green.style.cssText = "min-width:0;flex:1;background:#188038;";
    bar.append(green);
  }

  const addLegend = (label,from,to,color) => {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:baseline;gap:7px;margin-top:6px;line-height:1.6;font-size:15px;";
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden","true");
    dot.style.cssText = "display:inline-block;flex:0 0 9px;height:9px;border-radius:50%;background:" + color + ";";
    const text = document.createElement("div");
    text.style.cssText = "min-width:0;overflow-wrap:anywhere;";
    const heading = document.createElement("b");
    heading.textContent = label;
    heading.style.cssText = "display:block;color:" + color + ";";
    const times = document.createElement("span");
    times.textContent = formatClassicalYogaDateTime(from) + " से " + formatClassicalYogaDateTime(to) + " तक";
    text.append(heading,times);
    row.append(dot,text);
    block.append(row);
  };
  block.append(title,bar);
  addLegend("त्याज्य समय",start,boundary,"#b42318");
  if(end > boundary){
    addLegend(period.greenLabel || "इस योग के दोष से मुक्त शेष समय",boundary,end,"#188038");
  }
  return block;
}

function openClassicalYogaKnowledge(item, section, trigger, weekday){
  const info = classicalYogaKnowledgeFor(item, section, weekday);
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby","ohd-classical-yoga-title");
  dialog.style.cssText = "box-sizing:border-box;width:min(92vw,520px);max-height:82vh;max-height:82dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #ead9c4;border-radius:16px;padding:0;color:#3b2415;background:#fffdf9;box-shadow:0 18px 60px rgba(0,0,0,.25);";
  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px 16px 10px;border-bottom:1px solid #eee2d4;";
  const heading = document.createElement("div");
  const brand = document.createElement("div");
  brand.textContent = "OurHinduDharm";
  brand.style.cssText = "font-size:12px;font-weight:700;color:#986225;margin-bottom:3px;";
  const title = document.createElement("h2");
  title.id = "ohd-classical-yoga-title";
  title.textContent = item.name;
  title.style.cssText = "font-size:20px;line-height:1.4;margin:0;";
  heading.append(brand,title);
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label","बंद करें");
  close.style.cssText = "border:0;background:transparent;font-size:28px;line-height:1;cursor:pointer;color:#6b4a2b;padding:0 4px;min-width:44px;min-height:44px;flex:0 0 auto;";
  header.append(heading,close);
  const body = document.createElement("div");
  body.style.cssText = "padding:14px 16px 18px;line-height:1.7;font-size:16px;overflow-wrap:anywhere;";
  const status = document.createElement("div");
  const displayCategory = classicalYogaDisplayCategory(item,section);
  status.textContent = displayCategory + " • " + info.heading;
  status.style.cssText = "font-weight:700;color:" + (displayCategory === "अशुभ" ? "#b42318" : displayCategory === "शुभ" ? "#188038" : displayCategory === "आंशिक त्याज्य" ? "#b45309" : "#666") + ";margin-bottom:10px;";
  body.append(status);
  for(const [label,value] of [["योग कैसे बनता है?",info.formation],["नामानुसार अर्थ / फल",info.nameMeaning],["शास्त्रीय विधान एवं उपयोग",info.meaning],["tyajya-timeline",info.tyajyaPeriods],["विशेष निषेध",info.note],["परिहार के भिन्न आचार्य-मत",info.relief],["ग्रंथ-संदर्भ",info.source]]){
    if(label === "tyajya-timeline"){
      for(const period of value || []){
        const timeline = createClassicalYogaTyajyaTimeline(period);
        if(timeline) body.append(timeline);
      }
      continue;
    }
    if(!value) continue;
    const block = document.createElement("section");
    block.style.cssText = label === "ग्रंथ-संदर्भ" ? "margin-top:11px;font-size:13px;line-height:1.6;" : "margin-top:11px;";
    const h = document.createElement("b"); h.textContent = label;
    const p = document.createElement("p"); p.textContent = value; p.style.cssText = "margin:3px 0 0;";
    block.append(h,p); body.append(block);
  }
  dialog.append(header,body);
  document.body.append(dialog);
  const previousOverflow = document.body.style.overflow;
  const cleanup = () => {
    dialog.remove();
    document.body.style.overflow = previousOverflow;
    if(trigger?.isConnected) trigger.focus({preventScroll:true});
  };
  dialog.addEventListener("close",cleanup,{once:true});
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{
    if(event.target === dialog){
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close();
    }
  });
  try{
    dialog.showModal();
    document.body.style.overflow="hidden";
    close.focus();
  }catch(error){
    cleanup();
  }
}

function createClassicalYogaCard(details, selectedDate, location) {
  const card = document.createElement("div");
  card.className = "card full";
  card.id = "classicalYogasCard";

  const primaryNames = [
    "अमृत सिद्धि योग",
    "सर्वार्थ सिद्धि योग",
    "रवि योग",
    "रवि पुष्य योग",
    "गुरु पुष्य योग",
    "द्विपुष्कर योग",
    "त्रिपुष्कर योग"
  ];

  const yogaByName = new Map(
    (Array.isArray(details?.yogas) ? details.yogas : [])
      .map(item => [item.name, item])
  );

  const day = selectedDate || getSelectedDate();
  const timeZone = location?.timeZone || getLocation()?.timeZone || "Asia/Kolkata";
  const isToday = day === getIsoDateInTimeZone(new Date(), timeZone);
  const now = Date.now();
  const renderRows = (items, section) => items.map(item => {
    const displayCategory = classicalYogaDisplayCategory(item,section);
    const dotClass = displayCategory === "शुभ"
      ? "is-auspicious"
      : displayCategory === "अशुभ"
        ? "is-inauspicious"
        : "is-neutral";
    const intervals = Array.isArray(item.intervals) ? item.intervals : [];
    const active = isToday && intervals.some(interval => {
      const start = new Date(interval.start).getTime();
      const end = new Date(interval.end).getTime();
      return Number.isFinite(start) && Number.isFinite(end) && start <= now && now < end;
    });
    const timeText = item.unavailable
      ? "गणना उपलब्ध नहीं"
      : intervals.map(interval =>
          `${formatClassicalYogaDateTime(interval.start)} से ${formatClassicalYogaDateTime(interval.end)} तक`
        ).join("<br>");

    return `
      <div class="time-row">
        <b class="classical-yoga-name">
          <span class="classical-yoga-dot ${dotClass}" ${displayCategory === "आंशिक त्याज्य" ? 'style="color:#b45309"' : ""} aria-hidden="true">●</span>
          <span>${item.name}${displayCategory === "आंशिक त्याज्य" ? " (आंशिक त्याज्य)" : ""}</span>
          ${active ? '<span class="classical-yoga-current" style="font-size:11px;color:#76552d;font-weight:700;margin-left:5px;">अभी चल रहा है</span>' : ""}
          <button type="button" class="classical-yoga-gyan" data-yoga-knowledge="${item.name}" data-yoga-section="${section}" aria-label="${item.name} का पंचांग ज्ञान पढ़ें" title="पंचांग ज्ञान">📖</button>
        </b>
        <span class="classical-yoga-time">${timeText}</span>
      </div>
    `;
  }).join("");

  const sectionUnavailable = details?.error || "गणना उपलब्ध नहीं है।";
  const primaryItems = primaryNames.map(name => {
    const item = yogaByName.get(name);
    if (name === "रवि योग" && details?.raviCalculationAvailable === false) {
      return { name, category: "शुभ", intervals: [], unavailable: true };
    }
    return item && Array.isArray(item.intervals) && item.intervals.length > 0 ? item : null;
  }).filter(Boolean);

  const anandadiItems = Array.isArray(details?.anandadi)
    ? details.anandadi.filter(item => Array.isArray(item.intervals) && item.intervals.length > 0)
    : [];
  const otherItems = (Array.isArray(details?.yogas) ? details.yogas : [])
    .filter(item => !primaryNames.includes(item.name) && Array.isArray(item.intervals) && item.intervals.length > 0);

  const sections = [];
  if (!details?.available) {
    sections.push(`<section class="classical-yoga-section"><div class="label">🌟 शास्त्रीय योग</div><div class="time-row"><span>${sectionUnavailable}</span></div></section>`);
  } else {
    if (primaryItems.length) {
      sections.push(`<section class="classical-yoga-section"><div class="label">🌟 विशेष शुभ योग 🌟</div>${renderRows(primaryItems,"विशेष शुभ योग")}</section>`);
    }
    if (anandadiItems.length) {
      sections.push(`<section class="classical-yoga-section"><div class="label">🌼 आनन्दादि योग</div>${renderRows(anandadiItems,"आनन्दादि योग")}</section>`);
    }
    if (otherItems.length) {
      sections.push(`<details class="classical-yoga-details"><summary><span class="classical-yoga-toggle-arrow" aria-hidden="true">▼</span><span>अन्य शास्त्रीय योग (<span style="color:#188038;">शुभ</span>-<span style="color:#d93025;">अशुभ</span>)</span></summary>${renderRows(otherItems,"अन्य शास्त्रीय योग")}</details>`);
    }
  }

  if (details?.available && sections.length === 0) return null;

  card.innerHTML = `
    ${sections.join("")}
    <div class="yatra-note">
      स्रोत: मुहूर्त्तचिन्तामणि — दैवज्ञ राम। योगों का समय चयनित स्थानीय सूर्योदय से अगले सूर्योदय तक सीमित है। हरा चिह्न शुभ और लाल चिह्न अशुभ योग दर्शाता है। वर्तमान योग के साथ ‘अभी चल रहा है’ लिखा जाता है।
    </div>
  `;

  const itemByKey = new Map();
  for(const [section,items] of [
    ["विशेष शुभ योग",primaryItems],
    ["आनन्दादि योग",anandadiItems],
    ["अन्य शास्त्रीय योग",otherItems]
  ]){
    for(const item of items) itemByKey.set(section + "|" + item.name,item);
  }
  for(const trigger of card.querySelectorAll("[data-yoga-knowledge]")){
    trigger.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-width:38px;min-height:38px;padding:3px;border:0;border-radius:8px;background:transparent;color:#7a2500;font-size:18px;cursor:pointer;flex:0 0 auto;";
    trigger.addEventListener("click",()=>{
      const key=trigger.getAttribute("data-yoga-section")+"|"+trigger.getAttribute("data-yoga-knowledge");
      const item=itemByKey.get(key);
      if(item) openClassicalYogaKnowledge(item,trigger.getAttribute("data-yoga-section"),trigger,details?.weekday);
    });
  }

  return card;
}
/* =========================================
   Initialization
   ========================================= */

function initExtraPanchang() {

  updatePlanetRiseSet();

  window.addEventListener(
    "ohd:panchangUpdated",
    () => {
      updatePlanetRiseSet();
    }
  );

  window.addEventListener(
    "ohd:locationChanged",
    () => {
      updatePlanetRiseSet();
    }
  );

  function refreshCurrentHora(){
    if (document.hidden) return;
    const selectedDate = getSelectedDate();
    if (!selectedDate) return;
    const now = new Date();
    const localToday = getIsoDateInTimeZone(now, getLocation()?.timeZone || "Asia/Kolkata");
    // The full extra-card update is only for date/location changes. On a
    // clock tick refresh Hora alone; clear a stale current label at midnight.
    const card = document.getElementById("horaCard");
    if (selectedDate === localToday) {
      const data = card?.dataset;
      if(data?.ohdHoraActive === "1" && data.ohdHoraDate === selectedDate &&
        data.ohdHoraFrom && data.ohdHoraUntil){
        const start = Number(data.ohdHoraFrom), end = Number(data.ohdHoraUntil);
        if(Number.isFinite(start) && Number.isFinite(end) &&
          start <= now.getTime() && now.getTime() < end) return;
      }
      updatePlanetRiseSet(true);
    } else if(card?.dataset.ohdHoraActive === "1") {
      updatePlanetRiseSet(true);
    }
  }
  setInterval(refreshCurrentHora, 30000);
  // A background tab need not calculate; immediately catch up when visible.
  document.addEventListener("visibilitychange", refreshCurrentHora);

}


/* =========================================
   Start
   ========================================= */

if (
  document.readyState ===
  "loading"
) {

  document.addEventListener(
    "DOMContentLoaded",
    initExtraPanchang
  );

} else {

  initExtraPanchang();

}
