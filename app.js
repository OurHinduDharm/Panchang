import {ensureRelatedMuhurtaFooter} from "./related-muhurta-footer.mjs";
import { bhadraDisplayState, bhadraPartDisplaySegments, selectBhadraInterval, findBhadraTithi, bhadraResidencePeriods, bhadraDisplayWithResidence } from "./bhadra-display-policy.mjs";
import { normalizeDailyCardOrder, insertDailyCard } from "./panchang-card-order.mjs";
import { resolveCityObserver } from "./panchang-city-observer.mjs";
import {normalizeSavedCityId} from "./annual-tara-pithoragarh-identity.mjs";
import { findTaraPlace } from "./annual-tara-place-search.mjs";
import { locations as annualCityProfiles } from "./annual-tara-locations.mjs";
import { buildPanchangEventUrl, clearPanchangLinkLocation, hasPanchangLinkLocation, readPanchangLinkLocation, validPanchangDate as isValidIsoDate } from "./panchang-event-links.mjs";
import { getPanchangam, Observer } from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import * as PanchangLibrary from "https://esm.sh/@ishubhamx/panchangam-js@3.0.0";
import { addIsoCalendarDays, getIsoDateInTimeZone, getTimeZoneOffsetForLocalDay, isValidTimeZone, zonedDateTimeToUtc } from "./location-timezone.mjs";
import tzLookup from "./vendor/tz-lookup-11.8.0.mjs";
import { getNightPraharWindows } from "./night-prahar.js";
import {
  Body as AstroBody,
  Observer as AstroObserver,
  SearchAltitude,
  EclipticGeoMoon,
  SunPosition
} from "https://esm.sh/astronomy-engine@2.1.19";

import {permitPublicWidget} from "./public-host-guard.mjs";
if(!permitPublicWidget(window,document,"#ohdPanchang","https://ourhindudharm.blogspot.com/p/panchang-today.html"))throw new Error("Unauthorized Panchang host");
const dedicatedSankalpView = document.getElementById("ohdPanchang")?.dataset?.ohdView === "sankalp";
// Keep the older Android preview's direct GitHub hash working during migration.
const legacySankalpView = window.location?.origin === "https://ourhindudharm.github.io" &&
  window.location.hash === "#sankalpGeneratorCard";
const showSankalpForm = dedicatedSankalpView || legacySankalpView;
let selectedLocation = null;
let currentSankalpContext = null;
let liveTimePeriodContext = null;
let liveTimePeriodTimer = null;

/* =========================================================
   YATRA SHULA — UI STYLES
   ========================================================= */

const yatraShoolaStyles = document.createElement("style");

yatraShoolaStyles.textContent = `
.yatra-section {
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 8px;
  padding: 9px 10px;
  margin-top: 9px;
  background: rgba(0, 0, 0, 0.018);
}

.yatra-section-title {
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 700;
}

.yatra-section-title span {
  font-size: 11px;
  font-weight: 400;
  color: #777;
}

.yatra-remedy {
  margin-top: 10px;
  padding: 8px 10px;
  border-left: 3px solid #4caf50;
  border-radius: 4px;
  background: rgba(76, 175, 80, 0.07);
  font-size: 12px;
  line-height: 1.5;
}

.yatra-source {
  margin-top: 8px;
}

.yatra-note {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.025);
  color: #666;
  font-size: 11px;
  line-height: 1.5;
}
`;

document.head.appendChild(yatraShoolaStyles);

/* COMPACT PANCHANG UI — presentation only; no calculation changes. */
const compactPanchangStyles = document.createElement("style");
compactPanchangStyles.textContent = `
#result > .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; align-items:stretch; }
.special-punya-kaal-card{grid-column:1/-1;border:1px solid rgba(169,93,24,.25);border-radius:10px;padding:10px;background:#fffaf2}
.special-punya-kaal-card .label{font-weight:750;margin-bottom:5px}
.special-punya-kaal-card .value{font-size:13px;line-height:1.55}
.special-punya-kaal-card a{display:inline-block;margin-top:7px;color:#8c4810;font-weight:700;text-decoration:none}
.special-punya-kaal-card .warning{margin-top:7px;padding:7px;border-radius:7px;background:#fff2df;color:#80501f;font-size:12px}
.sankranti-upcoming-card{grid-column:1/-1}

#result > .grid > .card { box-sizing:border-box; min-width:0; margin:0; padding:10px; overflow-wrap:anywhere; }
#result > .grid > .card.full { grid-column:1 / -1; }
#result > .grid > .card:not(.full) .label { line-height:1.4; overflow-wrap:anywhere; }
#result > .grid > .card:not(.full) .value { line-height:1.45; overflow-wrap:anywhere; }
#result > .grid .sankalp-personal.three-col { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
#result > .grid .sankalp-personal .sp-item { min-width:0; }
#result > .grid .sankalp-personal input, #result > .grid .sankalp-personal select { box-sizing:border-box; width:100%; max-width:100%; }
#result > .grid .time-row { gap:8px; }
#classicalYogasCard .time-row { display:flex; flex-direction:column; align-items:flex-start; gap:3px; }
#classicalYogasCard .time-row > .classical-yoga-name { display:inline-flex; flex-wrap:wrap; align-items:center; gap:4px 6px; min-width:0; max-width:100%; white-space:normal; overflow-wrap:anywhere; word-break:normal; }
#classicalYogasCard .time-row > .classical-yoga-name > span:last-child { white-space:inherit; overflow-wrap:inherit; word-break:inherit; }
#classicalYogasCard .time-row > span:not(.classical-yoga-dot) { min-width:0; width:100%; overflow-wrap:anywhere; word-break:normal; }
#classicalYogasCard .classical-yoga-dot { flex:0 0 auto; font-size:11px; }
#classicalYogasCard .classical-yoga-dot.is-auspicious { color:#16a34a; }
#classicalYogasCard .classical-yoga-dot.is-inauspicious { color:#dc2626; }
#classicalYogasCard .classical-yoga-dot.is-neutral { color:#888; }
#classicalYogasCard .classical-yoga-section + .classical-yoga-section, #classicalYogasCard .classical-yoga-details { margin-top:10px; }
#classicalYogasCard .classical-yoga-section > .label { line-height:1.4; }
#classicalYogasCard .classical-yoga-details > summary { display:flex !important; align-items:center; gap:7px; cursor:pointer; color:#1769aa !important; text-decoration:underline !important; text-underline-offset:3px; font-weight:600; list-style:none !important; }
#classicalYogasCard .classical-yoga-details > summary::marker { content:""; }
#classicalYogasCard .classical-yoga-details > summary::-webkit-details-marker { display:none !important; }
#classicalYogasCard .classical-yoga-toggle-arrow { display:inline-block; flex:0 0 auto; color:#1769aa !important; text-decoration:none !important; transition:transform .18s ease; }
#classicalYogasCard .classical-yoga-details[open] > summary .classical-yoga-toggle-arrow { transform:rotate(180deg); }
.sun-moon-time-grid { display:grid !important; grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:6px 10px; }
.sun-moon-time-item { display:flex; align-items:center; justify-content:space-between; gap:5px; min-width:0; padding:6px 7px; border:1px solid rgba(128,128,128,.18); border-radius:7px; background:rgba(128,128,128,.035); font-size:12px; line-height:1.4; }
.sun-moon-time-item > span { min-width:0; }
.sun-moon-time-item > b { flex:0 0 auto; white-space:nowrap; font-size:12px; }
@media (max-width:360px) { .sun-moon-time-grid { gap:5px; } .sun-moon-time-item { padding:5px 4px; gap:3px; font-size:11px; } .sun-moon-time-item > b { font-size:11px; } }
.special-muhurta-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.special-muhurta-item { min-width:0; padding:8px; border:1px solid rgba(128,128,128,.22); border-radius:8px; background:rgba(128,128,128,.04); }
.special-muhurta-item .label { line-height:1.35; margin-bottom:5px; }
.special-muhurta-item .time-row { margin:0; font-size:13px; }
@media (max-width:360px) { .special-muhurta-grid { gap:6px; } .special-muhurta-item { padding:7px; } }
@media (max-width:360px) { #result > .grid { gap:7px; } #result > .grid > .card { padding:8px; } #result > .grid .sankalp-personal.three-col { grid-template-columns:minmax(0,1fr); } }
#ohdPanchang #suggestions button.city { display:block; width:100%; min-height:44px; padding:11px; border:0; border-bottom:1px solid #eee; border-radius:0; background:#fff; color:inherit; font:inherit; text-align:start; overflow-wrap:anywhere; }
#ohdPanchang #suggestions button.city:hover, #ohdPanchang #suggestions button.city:focus-visible { background:#fff3df; }
#ohdPanchang #suggestions button.city:focus-visible { outline:2px solid #a76522; outline-offset:-2px; }
`;
document.head.appendChild(compactPanchangStyles);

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

const cityInput = document.getElementById("cityInput");
const syncCityQueryClear = installQueryClear(cityInput,"स्थान खोज मिटाएँ");
const dateInput = document.getElementById("dateInput");
const suggestions = document.getElementById("suggestions");
const selectedCity = document.getElementById("selectedCity");
const result = document.getElementById("result");

/* TODAY */
function todayString(){
  const timeZone = selectedLocation?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  try{ return getIsoDateInTimeZone(new Date(), timeZone); }
  catch(e){
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
  }
}

function syncDateToUrl(){
  const url = new URL(window.location.href);
  if(isValidIsoDate(dateInput.value)) url.searchParams.set("date", dateInput.value);
  else url.searchParams.delete("date");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}
const locationParams = new URLSearchParams(window.location.search);
const hasEventLocation = hasPanchangLinkLocation(locationParams);
const requestedDate = locationParams.getAll("date").length === 1 ? locationParams.get("date") : null;
// An explicit date stays selected while a saved, searched or GPS city resolves.
let followLocationToday = !isValidIsoDate(requestedDate) && !hasEventLocation;

function updateTodayForLocation(){
  if (!followLocationToday) return;
  const today = todayString();
  if (dateInput.value === today) return;
  dateInput.value = today;
  if (new URL(window.location.href).searchParams.has("date")) syncDateToUrl();
}

const sharedLocationKeys = ["locLat", "locLon", "locTz", "locElevation", "locElevationStatus", "locName", "locState", "locCity", "locCountry", "locCountryCode"];
const hasSharedLocation = sharedLocationKeys.some(key => locationParams.has(key));
// Only default/restored catalogue cities or explicitly selected public search results may be shared.
let publicCityShareAllowed = !hasEventLocation && !hasSharedLocation;

function canSharePublicPanchang() {
  return publicCityShareAllowed && selectedLocation && selectedLocation.observerSource !== "gps" &&
    ["provided", "estimated"].includes(selectedLocation.elevationStatus) && isValidIsoDate(dateInput.value);
}

result.addEventListener("click", event => {
  if (!event.target.closest("[data-ohd-whatsapp-share]") || !canSharePublicPanchang()) return;
  const location = selectedLocation;
  try {
    const link = buildPanchangEventUrl("https://ourhindudharm.blogspot.com/p/panchang-today.html", dateInput.value, {
      latitude: location.lat, longitude: location.lon, elevation: location.elevation,
      elevationStatus: location.elevationStatus
    });
    const message = ["OurHinduDharm — दैनिक हिन्दू पंचांग", location.city || location.name,
      dateInput.value.split("-").reverse().join("-"), link].join("\n");
    window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  } catch {
    // Do not share incomplete observer details or fall back to an unrelated city.
    alert("इस स्थान का पंचांग लिंक साझा नहीं हो सका। कृपया शहर फिर से चुनें।");
  }
});
dateInput.value = isValidIsoDate(requestedDate) ? requestedDate : (hasEventLocation ? "" : todayString());

/* HINDI DATA */
const pakshaHindi = {
  Shukla:"शुक्ल पक्ष",
  Krishna:"कृष्ण पक्ष",
  shukla:"शुक्ल पक्ष",
  krishna:"कृष्ण पक्ष"
};

const tithiHindi = [
  "प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी",
  "षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी",
  "एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","पूर्णिमा",
  "प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी",
  "षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी",
  "एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी","अमावस्या"
];

const nakshatraHindi = [
  "अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशीर्ष","आर्द्रा",
  "पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी",
  "उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा",
  "अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा",
  "श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद",
  "उत्तराभाद्रपद","रेवती"
];

const yogaHindi = [
  "विष्कम्भ","प्रीति","आयुष्मान","सौभाग्य","शोभन","अतिगण्ड",
  "सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात",
  "हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान","परिघ","शिव",
  "सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","इन्द्र","वैधृति"
];

const karanaHindi = {
  Bava:"बव", Balava:"बालव", Kaulava:"कौलव", Taitila:"तैतिल",
  Gara:"गर", Vanija:"वणिज", Vishti:"विष्टि", Shakuni:"शकुनि",
  Chatushpada:"चतुष्पद", Naga:"नाग", Kimstughna:"किंस्तुघ्न"
};

const masaHindi = {
  Chaitra:"चैत्र", Vaishakha:"वैशाख", Jyeshtha:"ज्येष्ठ", Ashadha:"आषाढ़",
  Shravana:"श्रावण", Bhadrapada:"भाद्रपद", Ashwin:"आश्विन", Kartika:"कार्तिक",
  Margashirsha:"मार्गशीर्ष", Pausha:"पौष", Magha:"माघ", Phalguna:"फाल्गुन",
  Bhadra:"भाद्रपद",
  Ashwina:"आश्विन",
  Kartik:"कार्तिक",
  Margashir:"मार्गशीर्ष",
  Paush:"पौष",
  Phalgun:"फाल्गुन",
  Ashwayuja:"आश्विन",
  Agrahayana:"मार्गशीर्ष",
  Aghrayana:"मार्गशीर्ष"
};

const rituHindi = {
  Vasanta:"वसंत ऋतु", Grishma:"ग्रीष्म ऋतु", Varsha:"वर्षा ऋतु",
  Sharad:"शरद ऋतु", Hemanta:"हेमंत ऋतु", Shishira:"शिशिर ऋतु"
};

const ayanaHindi = {
  Uttarayana:"उत्तरायण",
  Dakshinayana:"दक्षिणायन"
};

const rashiHindi = {
  0: "मेष", 1: "वृषभ", 2: "मिथुन", 3: "कर्क",
  4: "सिंह", 5: "कन्या", 6: "तुला", 7: "वृश्चिक",
  8: "धनु", 9: "मकर", 10: "कुम्भ", 11: "मीन"
};

const directionHindi = {
  East: "पूर्व",
  West: "पश्चिम",
  North: "उत्तर",
  South: "दक्षिण"
};

/* =========================================================
   YATRA SHULA — MUHURTA CHINTAMANI
   यात्रा प्रकरण, श्लोक १०–११
   ========================================================= */

/*
 * नक्षत्रशूल
 *
 * पूर्व     → ज्येष्ठा
 * दक्षिण   → पूर्वाभाद्रपदा
 * पश्चिम   → रोहिणी
 * उत्तर    → उत्तराफाल्गुनी
 */
const nakshatraShoolaByDirection = {
  East: 17,   // ज्येष्ठा
  South: 24,  // पूर्वाभाद्रपदा
  West: 3,    // रोहिणी
  North: 11   // उत्तराफाल्गुनी
};

/*
 * कालशूल के लिए नक्षत्र-गण
 *
 * मुहूर्त चिन्तामणि यात्रा प्रकरण, श्लोक ११
 */
const kalaShoolaGroups = {
  Dhruva: {
    hindi: "ध्रुव",
    nakshatras: [
      "रोहिणी",
      "उत्तराफाल्गुनी",
      "उत्तराषाढ़ा",
      "उत्तराभाद्रपद"
    ]
  },

  Mishra: {
    hindi: "मिश्र",
    nakshatras: [
      "कृत्तिका",
      "विशाखा"
    ]
  },

  Tikshna: {
    hindi: "तीक्ष्ण",
    nakshatras: [
      "आर्द्रा",
      "आश्लेषा",
      "ज्येष्ठा",
      "मूल"
    ]
  },

  Laghu: {
    hindi: "लघु",
    nakshatras: [
      "अश्विनी",
      "पुष्य",
      "हस्त"
    ]
  },

  Mridu: {
    hindi: "मृदु",
    nakshatras: [
      "मृगशीर्ष",
      "चित्रा",
      "अनुराधा",
      "रेवती"
    ]
  },

  Ugra: {
    hindi: "उग्र",
    nakshatras: [
      "भरणी",
      "मघा",
      "पूर्वाफाल्गुनी",
      "पूर्वाषाढ़ा",
      "पूर्वाभाद्रपद"
    ]
  },

  Chara: {
    hindi: "चर",
    nakshatras: [
      "पुनर्वसु",
      "स्वाती",
      "श्रवण",
      "धनिष्ठा",
      "शतभिषा"
    ]
  }
};

/*
 * विशेष शुभ नक्षत्र
 *
 * श्रवण, हस्त, पुष्य, मृगशीर्ष
 * → श्लोक ११ में सर्वकाले शुभ
 */
const specialYatraShubhaNakshatras = [
  "श्रवण",
  "हस्त",
  "पुष्य",
  "मृगशीर्ष"
];

/*
 * वारशूल परिहार
 * गुरु के मत के अनुसार
 */
const varShoolaRemedy = {
  0: "घी",     // रविवार
  1: "दूध",    // सोमवार
  2: "गुड़",   // मंगलवार
  3: "तिल",    // बुधवार
  4: "दही",    // गुरुवार
  5: "जौ",     // शुक्रवार
  6: "उड़द"    // शनिवार
};

/*
 * चयनित दिन का relevant नक्षत्र निकालना।
 *
 * आज की तारीख पर referenceNow उपलब्ध है।
 * पुराने/भविष्य के दिन पर दोपहर 12 बजे के आसपास
 * चयनित दिन का Panchang nakshatra लिया जाएगा।
 */
function getYatraNakshatra(
  p,
  referenceNow
){
  const fallback =
    getNakshatraName(p.nakshatra);

  const baseTime =
    referenceNow ||
    zonedDateTimeToUtc(dateInput.value, 12, 0, selectedLocation?.timeZone || "Asia/Kolkata");

  if(
    Array.isArray(p.nakshatras)
  ){
    const found =
      p.nakshatras.find(item => {

        if(
          !item ||
          typeof item.index !== "number"
        ){
          return false;
        }

        const start =
          new Date(item.startTime);

        const end =
          new Date(item.endTime);

        if(
          isNaN(start.getTime()) ||
          isNaN(end.getTime())
        ){
          return false;
        }

        return (
          baseTime >= start &&
          baseTime < end
        );
      });

    if(found){
      return getNakshatraName(
        found.index
      );
    }
  }

  return fallback || "—";
}

function getNakshatraSanjna(
  nakshatraName
){
  for(
    const group of Object.values(
      kalaShoolaGroups
    )
  ){
    if(
      group.nakshatras.includes(
        nakshatraName
      )
    ){
      return group.hindi;
    }
  }

  return null;
}
/*
 * कालशूल के 6 काल
 *
 * दिन = 3 भाग
 * रात्रि = 3 भाग
 */
 function getKalaShoolaDetails(
  p,
  nextSunrise,
  nakshatraName,
  referenceNow
){
  const sunrise =
    new Date(p.sunrise);

  const sunset =
    new Date(p.sunset);

  const nextRise =
    nextSunrise
      ? new Date(nextSunrise)
      : null;

  if(
    isNaN(sunrise.getTime()) ||
    isNaN(sunset.getTime()) ||
    !nextRise ||
    isNaN(nextRise.getTime())
  ){
    return {
      available:false,
      periods:[],
      active:null,
      activeBlocked:false,
      blockedPeriods:[],
      upcoming:null,
      specialShubha:false
    };
  }

  /*
   * कालशूल के 6 काल
   *
   * दिन = 3 भाग
   * रात्रि = 3 भाग
   */
  const dayPartMs =
    (sunset.getTime() -
      sunrise.getTime()) / 3;

  const nightPartMs =
    (nextRise.getTime() -
      sunset.getTime()) / 3;

  const periods = [
    {
      name:"पूर्वाह्न",
      start:new Date(sunrise),
      end:new Date(
        sunrise.getTime() + dayPartMs
      ),
      groups:["ध्रुव","मिश्र"]
    },
    {
      name:"मध्याह्न",
      start:new Date(
        sunrise.getTime() + dayPartMs
      ),
      end:new Date(
        sunrise.getTime() + dayPartMs * 2
      ),
      groups:["तीक्ष्ण"]
    },
    {
      name:"अपराह्न",
      start:new Date(
        sunrise.getTime() + dayPartMs * 2
      ),
      end:new Date(sunset),
      groups:["लघु"]
    },
    {
      name:"पूर्वरात्रि",
      start:new Date(sunset),
      end:new Date(
        sunset.getTime() + nightPartMs
      ),
      groups:["मृदु"]
    },
    {
      name:"मध्यरात्रि",
      start:new Date(
        sunset.getTime() + nightPartMs
      ),
      end:new Date(
        sunset.getTime() + nightPartMs * 2
      ),
      groups:["उग्र"]
    },
    {
      name:"रात्र्यन्त",
      start:new Date(
        sunset.getTime() + nightPartMs * 2
      ),
      end:new Date(nextRise),
      groups:["चर"]
    }
  ];

  /*
   * वर्तमान 6 काल
   */
  let active = null;

  if(referenceNow){
    active =
      periods.find(period =>
        referenceNow >= period.start &&
        referenceNow < period.end
      ) || null;
  }

  /*
   * नक्षत्र-संज्ञा → कालशूल group
   */
  const getGroupForNakshatra =
    name => {

      for(
        const group of Object.values(
          kalaShoolaGroups
        )
      ){
        if(
          group.nakshatras.includes(name)
        ){
          return group;
        }
      }

      return null;
    };

  /*
   * वास्तविक नक्षत्र intervals को
   * 6 कालों के साथ intersect करें।
   *
   * इससे नक्षत्र बदलने के समय
   * कालशूल भी सही बदलता है।
   */
  const blockedPeriods = [];

  if(
    Array.isArray(p.nakshatras)
  ){

    p.nakshatras.forEach(item => {

      if(
        !item ||
        typeof item.index !== "number"
      ){
        return;
      }

      const nakStart =
        new Date(item.startTime);

      const nakEnd =
        new Date(item.endTime);

      if(
        isNaN(nakStart.getTime()) ||
        isNaN(nakEnd.getTime()) ||
        nakEnd <= nakStart
      ){
        return;
      }

      const actualNakshatra =
        getNakshatraName(item.index);

      const group =
        getGroupForNakshatra(
          actualNakshatra
        );

      if(!group){
        return;
      }

      const specialShubha =
        specialYatraShubhaNakshatras.includes(
          actualNakshatra
        );

      /*
       * विशेष शुभ नक्षत्र पर कालशूल लागू नहीं।
       */
      if(specialShubha){
        return;
      }

      periods.forEach(period => {

        /*
         * केवल overlapping समय लें।
         */
        const startMs =
          Math.max(
            period.start.getTime(),
            nakStart.getTime()
          );

        const endMs =
          Math.min(
            period.end.getTime(),
            nakEnd.getTime()
          );

        if(
          endMs <= startMs
        ){
          return;
        }

        /*
         * इस काल में यह नक्षत्र
         * उसी कालशूल group में है या नहीं।
         */
        if(
          !period.groups.includes(
            group.hindi
          )
        ){
          return;
        }

        blockedPeriods.push({
          periodName:period.name,
          start:new Date(startMs),
          end:new Date(endMs),
          nakshatraName:actualNakshatra,
          sanjna:group.hindi
        });

      });

    });

  }

  /*
   * यदि p.nakshatras उपलब्ध न हो,
   * तो वर्तमान स्थिति के लिए पुराना
   * fallback logic रखें।
   */
  let activeBlocked = false;
  let activeSegment = null;

  if(
    referenceNow &&
    active
  ){

    activeSegment =
      blockedPeriods.find(item =>
        referenceNow >= item.start &&
        referenceNow < item.end
      ) || null;

    if(activeSegment){
      activeBlocked = true;
    }
    else{

      const currentGroup =
        getGroupForNakshatra(
          nakshatraName
        );

      const specialShubha =
        specialYatraShubhaNakshatras.includes(
          nakshatraName
        );

      activeBlocked =
        !specialShubha &&
        !!currentGroup &&
        active.groups.includes(
          currentGroup.hindi
        );
    }
  }

  /*
   * वर्तमान नक्षत्र के लिए
   * special-shubha status।
   */
  const specialShubha =
    specialYatraShubhaNakshatras.includes(
      nakshatraName
    );

  /*
   * आज के वर्तमान समय के बाद आने वाला
   * अगला वास्तविक कालशूल।
   */
  let upcoming = null;

  if(referenceNow){

    upcoming =
      blockedPeriods
        .filter(item =>
          item.start > referenceNow
        )
        .sort(
          (a,b) =>
            a.start.getTime() -
            b.start.getTime()
        )[0] || null;

  }

  /*
   * Selected date के लिए chronological order।
   */
  blockedPeriods.sort(
    (a,b) =>
      a.start.getTime() -
      b.start.getTime()
  );

  return {
    available:true,
    periods,
    active,
    activeBlocked,
    activeSegment,
    blockedPeriods,
    upcoming,
    specialShubha
  };
}

/*
 * पूरी यात्रा-विचार जानकारी
 */
function getYatraShoolaDetails(
  p,
  nextSunrise,
  referenceNow,
  previousPanchang
){
  const selectedDate =
    new Date(dateInput.value + "T12:00:00Z");

  /*
   * वर्तमान तारीख पर सूर्योदय से पहले,
   * अभी चल रहे सूर्योदय-से-सूर्योदय वार
   * के लिए पिछले दिन का पंचांग लें।
   * चुनी हुई पुरानी/भविष्य की तारीख नहीं बदलें।
   */
  const isPreSunriseToday = !!(
    referenceNow &&
    dateInput.value === todayString() &&
    p.sunrise &&
    referenceNow < new Date(p.sunrise)
  );

  const effectivePanchang =
    isPreSunriseToday && previousPanchang
      ? previousPanchang
      : p;

  let weekday = selectedDate.getUTCDay();

  if (isPreSunriseToday && previousPanchang) {
    const weekdayNames = [
      "रविवार", "सोमवार", "मंगलवार", "बुधवार",
      "गुरुवार", "शुक्रवार", "शनिवार"
    ];
    const previousVara = getVara(previousPanchang);
    const previousVaraIndex = weekdayNames.indexOf(previousVara);

    if (previousVaraIndex >= 0) {
      weekday = previousVaraIndex;
    } else if (typeof previousPanchang.vara === "number") {
      weekday = previousPanchang.vara;
    }
  }

  /*
   * दिशाशूल और वारशूल परिहार एक ही
   * प्रभावी वार से लें, ताकि सूर्योदय से पहले
   * दोनों अलग-अलग वार न दिखाएँ।
   */
  const direction =
    effectivePanchang.dishaShoola?.inauspiciousDirection ||
    null;

  const directionHindiName =
    directionHindi[direction] ||
    "—";

  // Both lists must describe the same sunrise-based weekday.
  const safeDirections = directionHindi[direction]
    ? [...new Set((Array.isArray(effectivePanchang.dishaShoola?.safeDirections)
        ? effectivePanchang.dishaShoola.safeDirections
        : Object.keys(directionHindi))
        .filter(d => directionHindi[d] && d !== direction))]
    : [];

  const nakshatraName =
    getYatraNakshatra(
      p,
      referenceNow
    );

  const nakshatraIndex =
    nakshatraHindi.indexOf(
      nakshatraName
    );

  const nakshatraShoolaDirection =
    Object.keys(
      nakshatraShoolaByDirection
    ).find(
      d =>
        nakshatraShoolaByDirection[d] ===
        nakshatraIndex
    ) || null;

  const nakshatraShoola =
    nakshatraShoolaDirection
      ? directionHindi[
          nakshatraShoolaDirection
        ]
      : null;

  const nakshatraShoolaActive =
    !!nakshatraShoolaDirection &&
    nakshatraShoolaDirection === direction;

  const kalaShoola =
    getKalaShoolaDetails(
      p,
      nextSunrise,
      nakshatraName,
      referenceNow
    );

  return {
    weekday,
    direction,
    directionHindiName,
    safeDirections,
    nakshatraName,
    nakshatraShoola,
    nakshatraShoolaDirection,
    nakshatraShoolaActive,
    kalaShoola,
    remedy:
      varShoolaRemedy[weekday] ||
      null
  };
}
const gowriHindi = {
  Shunya: "शून्य",
  Udyoga: "उद्योग",
  Visha: "विष",
  Amrita: "अमृत",
  Roga: "रोग",
  Laabha: "लाभ",
  Dhana: "धन",
  Shubha: "शुभ"
};

 function getGowriDisplay(item){
  if(!item){
    return "—";
  }

  const name =
    gowriHindi[item.name] ||
    item.name ||
    "—";

  const rating =
    String(item.rating || "")
      .toLowerCase();

  const indicator =
    rating === "good"
      ? "🟢"
      : rating === "bad"
        ? "🔴"
        : "";

  return `${indicator}${name}`;
}


// Live selection uses absolute instants; the end belongs to the next slot.
function findActiveTimePeriod(items, now){
  if(!now || !Number.isFinite(now.getTime()) || !Array.isArray(items)) return null;
  const instant = now.getTime();
  return items.find(item => {
    if(item?.startTime == null || item?.endTime == null) return false;
    const start = new Date(item.startTime).getTime();
    const end = new Date(item.endTime).getTime();
    return Number.isFinite(start) && Number.isFinite(end) &&
      start <= instant && instant < end;
  }) || null;
}

function getChoghadiyaDisplay(item){
  const names = {
    Shubh:"🟢शुभ", Rog:"🔴रोग", Udveg:"🔴उद्वेग", Chal:"🟢चल",
    Labh:"🟢लाभ", Amrit:"🟢अमृत", Kaal:"🔴काल"
  };
  return names[item.name] || item.name || "—";
}

function createTimePeriodContext(p, previousPanchang, date, location, referenceNow){
  const timeZone = location.timeZone || "Asia/Kolkata";
  const previousDate = addIsoCalendarDays(date, -1);
  const previousNightDateText = new Intl.DateTimeFormat("hi-IN", {
    timeZone, weekday:"long", year:"numeric", month:"long", day:"numeric"
  }).format(zonedDateTimeToUtc(previousDate, 12, 0, timeZone));
  const specs = [
    {key:"day-choghadiya", title:"🕐 दिन के चौघड़िया", list:p.choghadiya?.day, display:getChoghadiyaDisplay},
    {key:"day-gowri", title:"🌞 दिन का गौरी काल", list:p.gowri?.day, display:getGowriDisplay},
    {key:"night-choghadiya", title:"🌙 रात्रि के चौघड़िया", list:p.choghadiya?.night,
      previous:previousPanchang?.choghadiya?.night || [], night:true, display:getChoghadiyaDisplay},
    {key:"night-gowri", title:"🌙 रात्रि का गौरी काल", list:p.gowri?.night,
      previous:previousPanchang?.gowri?.night || [], night:true, display:getGowriDisplay}
  ];
  return {date, location, timeZone, sunrise:p.sunrise, previousNightDateText,
    specs, states:new Map()};
}

function getTimePeriodState(context, spec, now){
  const sunrise = context.sunrise == null ? NaN : new Date(context.sunrise).getTime();
  const previousNight = !!(spec.night && now && Number.isFinite(sunrise) && now.getTime() < sunrise);
  const items = previousNight ? spec.previous : spec.list;
  return {items, current:findActiveTimePeriod(items, now), live:!!now, previousNight};
}

function renderTimePeriodSpec(context, spec, state, now){
  return renderCollapsibleTimePeriods(spec.list, spec.title, now, spec.display,
    state.items, spec.key, state.previousNight ? context.previousNightDateText : "");
}

function initialTimePeriodMarkup(context, now){
  return context.specs.map(spec => {
    const state = getTimePeriodState(context, spec, now);
    context.states.set(spec.key, state);
    return renderTimePeriodSpec(context, spec, state, now);
  }).join("");
}

function stopLiveTimePeriods(){
  clearTimeout(liveTimePeriodTimer);
  liveTimePeriodTimer = null;
  liveTimePeriodContext = null;
}

function scheduleLiveTimePeriods(){
  clearTimeout(liveTimePeriodTimer);
  liveTimePeriodTimer = null;
  const context = liveTimePeriodContext;
  if(!context || document.hidden) return;
  const now = new Date();
  // Recheck the wall clock at least every 30 seconds; wake at the exact
  // known interval boundary or local midnight when it is closer.
  let delay = 30000;
  const consider = value => {
    if(value == null) return;
    const instant = new Date(value).getTime();
    if(Number.isFinite(instant) && instant > now.getTime()){
      delay = Math.min(delay, instant - now.getTime() + 20);
    }
  };
  const localToday = getIsoDateInTimeZone(now, context.timeZone);
  if(context.date < localToday) return;
  if(context.date === localToday){
    consider(context.sunrise);
    consider(zonedDateTimeToUtc(addIsoCalendarDays(context.date, 1), 0, 0, context.timeZone));
    for(const spec of context.specs){
      for(const item of [...(spec.list || []), ...(spec.previous || [])]){
        consider(item.startTime);
        consider(item.endTime);
      }
    }
  }
  liveTimePeriodTimer = setTimeout(refreshLiveTimePeriods, Math.max(20, delay));
}

function refreshLiveTimePeriods(){
  clearTimeout(liveTimePeriodTimer);
  liveTimePeriodTimer = null;
  const context = liveTimePeriodContext;
  if(!context || document.hidden || context.location !== selectedLocation ||
    context.date !== dateInput.value) return;
  const now = new Date();
  const localToday = getIsoDateInTimeZone(now, context.timeZone);
  // Keep the reader-selected date fixed; never reload the page at midnight.
  const referenceNow = localToday === context.date ? now : null;
  for(const spec of context.specs){
    const state = getTimePeriodState(context, spec, referenceNow);
    const prior = context.states.get(spec.key);
    if(prior && prior.current === state.current && prior.live === state.live &&
      prior.previousNight === state.previousNight) continue;
    const card = result.querySelector('[data-ohd-card="' + spec.key + '"]');
    if(!card) continue;
    const panel = card.querySelector("[data-ohd-current-period]");
    if(!panel) continue;
    const template = document.createElement("template");
    template.innerHTML = renderTimePeriodSpec(context, spec, state, referenceNow).trim();
    const nextPanel = template.content.querySelector("[data-ohd-current-period]");
    if(!nextPanel) continue;
    // Keep the card, its details, focus and scroll anchor in place.
    panel.replaceWith(nextPanel);
    const activeIndex = Array.isArray(spec.list) ? spec.list.indexOf(state.current) : -1;
    for(const row of card.querySelectorAll("[data-ohd-period-index]")){
      row.style.fontWeight = Number(row.dataset.ohdPeriodIndex) === activeIndex ? "600" : "";
    }
    context.states.set(spec.key, state);
  }
  scheduleLiveTimePeriods();
}

/* =========================================================
   COLLAPSIBLE TIME PERIODS
   चौघड़िया / गौरी काल
   ========================================================= */
function renderCollapsibleTimePeriods(
  items,
  title,
  referenceNow,
  displayNameFn,
  currentItems = null,
  cardKey = "",
  previousNightDateText = ""
){
  const list =
    Array.isArray(items)
      ? items
      : [];

  if(!list.length){
    return `
      <div class="card full" data-ohd-card="${cardKey}">
        <div class="label">
          ${title}
        </div>
        <div style="color:#777;">
          उपलब्ध नहीं
        </div>
      </div>
    `;
  }

  /*
   * केवल आज के वास्तविक वर्तमान समय पर
   * वर्तमान चौघड़िया / गौरी निकालें।
   *
   * पुराने/भविष्य के दिन में referenceNow = null
   * रहता है, इसलिए वहाँ कोई कालखंड
   * "अभी चल रहा है" नहीं बताया जाएगा।
   */
  const currentList =
    Array.isArray(currentItems) ? currentItems : list;

  const current = findActiveTimePeriod(currentList, referenceNow);

  /*
   * वर्तमान item का नाम
   * और उसके अनुसार हल्का रंग।
   *
   * 🟢 = शुभ
   * 🔴 = अशुभ
   * अन्य = neutral
   */
  const currentDisplay =
    current
      ? displayNameFn(current)
      : "";

  const isGood =
    currentDisplay.startsWith("🟢");

  const isBad =
    currentDisplay.startsWith("🔴");

  const currentBg =
    isGood
      ? "rgba(76,175,80,0.09)"
      : isBad
        ? "rgba(244,67,54,0.08)"
        : "rgba(128,128,128,0.06)";

  const currentBorder =
    isGood
      ? "rgba(76,175,80,0.28)"
      : isBad
        ? "rgba(244,67,54,0.25)"
        : "rgba(128,128,128,0.18)";

  /*
   * वर्तमान चौघड़िया / गौरी
   * details के बाहर रहेगा।
   *
   * इसलिए section collapsed होने पर भी
   * यह हमेशा दिखाई देगा।
   */
  const currentText =
    current
      ? `
        <div data-ohd-current-period style="
          margin:0 0 7px 0;
          padding:7px 9px;
          border-radius:7px;
          background:${currentBg};
          border:1px solid ${currentBorder};
        ">
          <div style="font-size:11px;margin-bottom:3px;">वर्तमान कालखंड${!list.includes(current) && previousNightDateText ? ` (${previousNightDateText} की रात्रि)` : ""}</div>
          <div class="time-row" style="
            margin:0;
            font-weight:600;
          ">
            <b>${currentDisplay}</b>
            <span>
              ${formatTimeRange(
                current.startTime,
                current.endTime
              )}
            </span>
          </div>
        </div>
      `
      : `
        <div data-ohd-current-period style="
          margin:0 0 7px 0;
          padding:6px 9px;
          border-radius:6px;
          background:rgba(128,128,128,0.045);
          color:#777;
          font-size:11px;
        ">
          ${referenceNow
            ? "इस समय यह कालखंड नहीं चल रहा है।"
            : "चयनित तिथि के लिए वर्तमान समय लागू नहीं है।"
          }
        </div>
      `;

  /*
   * पूरी सूची
   */
  const allRows =
    list
      .map((item, index) => {

        const isCurrent =
          current === item;

        return `
          <div class="time-row" data-ohd-period-index="${index}"
            ${isCurrent
              ? `style="font-weight:600;"`
              : ""
            }
          >
            <b>${displayNameFn(item)}</b>
            <span>
              ${formatTimeRange(
                item.startTime,
                item.endTime
              )}
            </span>
          </div>
        `;

      })
      .join("");

  return `
    <div class="card full" data-ohd-card="${cardKey}">

      <!-- वर्तमान काल हमेशा दिखाई देगा -->
      ${currentText}

      <!-- पूरी सूची collapsed रहेगी -->
      <details>

        <summary style="
          cursor:pointer;
          font-weight:700;
          list-style-position:inside;
        ">
          ${title}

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
          margin-top:8px;
        ">
          ${allRows}
        </div>

      </details>

    </div>
  `;
}
/* =========================================================
   SANKALP STATE (persists across type switches & date changes)
   ========================================================= */
const sankalpState = {
  type: "sandhya",

  /* Sandhya */
  sandhyaType: "",
  sandhyaManualOverride: false,
  sandhyaDevta: "श्रीगायत्री",
  sandhyaDevtaCustom: "",

  /* Daan */
  daanDevta: "श्रीपरमेश्वर",
  daanDevtaCustom: "",
  daanKamna: "",
  daanItem: "अन्न",
  daanItemCustom: "",

  /* Tarpana */
  tarpanaType: "tilanjali",
  tarpanaTypeCustom: "",
  
  /* Rudrabhishek */
  rudraMode: "nishkam",
  rudraPurpose: "आरोग्यप्राप्त्यर्थं",
  rudraDravya: "जल",
  rudraDravyaCustom: "",
  rudraPath: "",
  rudraPathCustom: "",

  /* Satyanarayan */
  satyaMode: "nishkam",
  satyaStory: "listen",

  /* Puja */
  pujaDevta: "",
  pujaKamna: "भगवत्प्रीत्यर्थम्",
  pujaExtraPurposes: [],

  /* Vrat */
  vratMode: "vrat",
  vratName: "एकादशी",
  vratNameCustom: "",
  vratDevta: "",

  /* पाठ, जप और कुलाचार */
  devotionAct: "stotra",
  devotionDevta: "",
  customKarmaMode: "phrase",
  customKarmaTail: "",

    /* Common identity */
  gotra: "",
  naam: "",
  varna: "शर्मा",
  kartaMode: "self",
  brahminGotra: "",
  brahminNaam: "",

  /* Sankalp — optional night Prahar */
  includeNightPrahar: false
};

 function getPartEffect(part){

  switch(part){

    case "मुख":
      return {
        text:
          "कार्यहानि — सामान्य शुभ कार्यों के आरंभ में त्याज्य।",
        type:"avoid"
      };

    case "गल":
      return {
        text:
          "मृत्यु-फल से संबद्ध — यह परम्परागत फल-वर्णन है।",
        type:"avoid"
      };

    case "वक्ष":
      return {
        text:
          "निःस्वता अर्थात् धन-हानि/दरिद्रता का फल-वर्णन।",
        type:"avoid"
      };

    case "नाभि":
      return {
        text:
          "च्युति अर्थात् स्थान या स्थिति से विचलन का फल।",
        type:"avoid"
      };

    case "कटि":
      return {
        text:
          "उन्मत्तता अर्थात् अस्थिरता का फल।",
        type:"avoid"
      };

    case "पुच्छ":
      return {
        text:
          "ध्रुव जय अर्थात् विजय और कार्यसिद्धि का फल।",
        type:"good"
      };

    default:
      return null;
  }
 }

/* =========================================================
   STAGE 3 HELPERS
   ========================================================= */
  function getBhadraDetails(
  p, referenceNow, nextSunrise, previousSunset, previousPanchang, nextPanchang
){
  const sources=[previousPanchang,p,nextPanchang];
  const timeZone=selectedLocation?.timeZone||"Asia/Kolkata";
  const dayStartCivil=zonedDateTimeToUtc(dateInput.value,0,0,timeZone);
  const dayEndCivil=zonedDateTimeToUtc(addIsoCalendarDays(dateInput.value,1),0,0,timeZone);
  const vishti=selectBhadraInterval(sources,dayStartCivil,dayEndCivil,referenceNow);
  if(!vishti)return {available:false,reason:"Vishti not found"};
  const {start,end}=vishti;
  const actualTithi=findBhadraTithi(sources,vishti);
  const tithiIndex=actualTithi?.index??null;
  const pakshaKey=tithiIndex===null?null:tithiIndex<15?"Shukla":"Krishna";
  const bhadraHalf=actualTithi?.half??null;

  const totalMs =
    end.getTime() -
    start.getTime();

  if(totalMs <= 0){

    return {
      available:false
    };

  }

  /*
   * =========================================================
   * भद्रा के 6 अंग
   *
   * मुख  5 नाड़ी
   * गल   1 नाड़ी
   * वक्ष 11 नाड़ी
   * नाभि  4 नाड़ी
   * कटि   6 नाड़ी
   * पुच्छ 3 नाड़ी
   *
   * कुल = 30 नाड़ी
   *
   * अंगों का नाम/फल नारदपुराण 56.221–223 में;
   * 30-नाड़ी त्रैराशिक काश्यप-वचन की पीयूषधारा-व्याख्या में।
   * =========================================================
   */

  const partNames = [
    "मुख",
    "गल",
    "वक्ष",
    "नाभि",
    "कटि",
    "पुच्छ"
  ];

  const partRatios = [
    5,
    1,
    11,
    4,
    6,
    3
  ];

  const ratioTotal = 30;

  const parts = [];

  let activeIndex = -1;

  let cursor =
    start.getTime();

  for(
    let i = 0;
    i < partNames.length;
    i++
  ){

    const partMs =
      totalMs *
      partRatios[i] /
      ratioTotal;

    const pStart =
      new Date(cursor);

    const pEnd =
      new Date(
        i === partNames.length - 1
          ? end.getTime()
          : cursor + partMs
      );

    const isActive = !!(
      referenceNow &&
      referenceNow >= pStart &&
      referenceNow < pEnd
    );

    if(isActive){
      activeIndex = i;
    }

    parts.push({
      name:partNames[i],
      nadi:partRatios[i],
      start:pStart,
      end:pEnd,
      isActive
    });

    cursor =
      pEnd.getTime();
  }

  /*
   * =========================================================
   * भद्रा मुख / पुच्छ
   *
   * मुहूर्त चिन्तामणि के अनुसार:
   *
   * पूर्ण तिथि-मान = 60 घटी मानकर
   *
   * 1 प्रहर = तिथि का 1/8
   *
   * मुख = 5 घटी
   *      = तिथि का 5/60
   *      = तिथि का 1/12
   *
   * पुच्छ = 3 घटी
   *       = तिथि का 3/60
   *       = तिथि का 1/20
   *
   * वास्तविक तिथि छोटी/बड़ी हो तो
   * यही अनुपात वास्तविक तिथि पर लगाया जाता है।
   * =========================================================
   */

  const bhadraPraharRules = {

    Shukla:{
      3:{
        mukha:5,
        puccha:8
      },

      7:{
        mukha:2,
        puccha:1
      },

      10:{
        mukha:7,
        puccha:6
      },

      14:{
        mukha:4,
        puccha:3
      }
    },

    Krishna:{
      17:{
        mukha:8,
        puccha:7
      },

      21:{
        mukha:3,
        puccha:2
      },

      24:{
        mukha:6,
        puccha:5
      },

      28:{
        mukha:1,
        puccha:4
      }
    }

  };

  const praharRule =
    bhadraPraharRules[pakshaKey]?.[
      tithiIndex
    ] || null;

  const tithiStart=actualTithi?.start??null;
  const tithiEnd=actualTithi?.end??null;

  // रत्नमाला के नामित प्रहरों का क्रम तिथ्यारम्भ से पढ़ा जाता है।
  // 1945 पीयूषधारा पृ. 35–37 में वास्तविक तिथि के लिए T/8 बनाम
  // स्थिर 7.5 घटी का निर्णय नहीं है; इसलिए अनुमानित घड़ी-समय न निकालें।
  // काश्यप की 30-नाड़ी अंग-सारणी का त्रैराशिक इस रत्नमाला गणना से अलग है।

  /*
   * =========================================================
   * भद्रा निवास
   *
   * मेष, वृषभ, मिथुन, वृश्चिक → स्वर्ग
   * कन्या, तुला, धनु, मकर → पाताल
   * कुम्भ, मीन, कर्क, सिंह → मृत्युलोक
   * =========================================================
   */

  const getAyanamsa=PanchangLibrary.getAyanamsa;
  const moonAt=typeof getAyanamsa==="function"?ms=>{
    const date=new Date(ms);
    return EclipticGeoMoon(date).lon-getAyanamsa(date);
  }:null;
  const residences=bhadraResidencePeriods(start,end,moonAt);
  const niwas=[...new Set(residences.map(row=>row.niwas))].join(" → ")||"—";
  const niwasColor="#777";
  const isActiveOverall=!!(referenceNow&&referenceNow>=start&&referenceNow<end);

  /*
   * =========================================================
   * भद्रा — दिन / रात्रि एवं परिहार
   *
   * मुख्य आधार:
   * मुहूर्त चिन्तामणि — भद्रा विचार, श्लोक ४४
   *
   * तिथि के उत्तरार्ध की भद्रा यदि दिन में हो
   * तथा तिथि के पूर्वार्ध की भद्रा यदि रात्रि में हो,
   * तो विशेष परिहार माना गया है।
   * =========================================================
   */

  const sunrise =
    p.sunrise
      ? new Date(p.sunrise)
      : null;

  const sunset =
    p.sunset
      ? new Date(p.sunset)
      : null;

  const previousSunsetDate =
    previousSunset
      ? new Date(previousSunset)
      : null;

  const nextSunriseDate =
    nextSunrise
      ? new Date(nextSunrise)
      : null;

  const validTime =
    date => (
      date &&
      !isNaN(date.getTime())
    );

  /*
   * भद्रा का वास्तविक interval
   * दिन/रात्रि से overlap।
   */
  const dayStart =
    validTime(sunrise)
      ? sunrise
      : null;

  const dayEnd =
    validTime(sunset)
      ? sunset
      : null;

  const nightStart =
    validTime(sunset)
      ? sunset
      : previousSunsetDate;

  const nightEnd =
    validTime(nextSunriseDate)
      ? nextSunriseDate
      : null;

  const overlaps =
    (aStart, aEnd, bStart, bEnd) =>
      validTime(aStart) &&
      validTime(aEnd) &&
      validTime(bStart) &&
      validTime(bEnd) &&
      aStart.getTime() < bEnd.getTime() &&
      aEnd.getTime() > bStart.getTime();

  const bhadraDayOverlap =
    overlaps(
      start,
      end,
      dayStart,
      dayEnd
    );

  const bhadraNightOverlap =
    overlaps(
      start,
      end,
      nightStart,
      nightEnd
    );

  /*
   * विशेष शास्त्रीय परिहार
   *
   * उत्तरार्ध + दिन
   * पूर्वार्ध + रात्रि
   */
  const displayPeriods = bhadraDisplayWithResidence({
    start,end,niwas,bhadraHalf,sunrise,sunset,
    previousSunset:previousSunsetDate,nextSunrise:nextSunriseDate
  },residences);
  const specialParihara = displayPeriods.some(period => period.reason==="day-night");

  /*
   * शास्त्रीय फल
   */
  let shastriyaPhal = "";

  if(niwas === "मृत्युलोक"){
    shastriyaPhal =
      "मृत्युलोकवासी भद्रा पृथ्वी के सामान्य शुभ एवं मांगलिक कार्यों में दोषकारी मानी गई है; ऐसे कार्यों में भद्रा का त्याग उचित माना जाता है।";
  }
  else if(niwas === "स्वर्ग"){
    shastriyaPhal =
      "स्वर्गवासी भद्रा का फल स्वर्ग के लिए माना गया है; पृथ्वी पर इसके भद्रा-दोष का प्रभाव सामान्यतः नहीं माना जाता।";
  }
  else if(niwas === "पाताल"){
    shastriyaPhal =
      "पातालवासी भद्रा का फल पाताल में माना गया है; शास्त्रीय मत में इसे धनागम से संबद्ध माना गया है।";
  }

  /*
   * यदि शास्त्रीय परिहार लागू है,
   * तो उसे अलग और स्पष्ट रखें।
   */
  let pariharaText = "";

  if(specialParihara){

    if(bhadraHalf === "उत्तरार्ध"){
      pariharaText =
        "तिथि के उत्तरार्ध की यह भद्रा दिन में है; मुहूर्त चिन्तामणि के अनुसार ऐसी स्थिति में भद्रा-दोष का परिहार माना गया है।";
    }
    else if(bhadraHalf === "पूर्वार्ध"){
      pariharaText =
        "तिथि के पूर्वार्ध की यह भद्रा रात्रि में है; मुहूर्त चिन्तामणि के अनुसार ऐसी स्थिति में भद्रा-दोष का परिहार माना गया है।";
    }

  }

  return {

    available:true,

    start,
    end,

    parts,
    activeIndex,

    niwas,
    niwasColor,

    isActive:
      isActiveOverall,

    bhadraHalf,
    tithiStart,
    tithiEnd,
    pakshaKey,

    // Ratnamala prahara numbers are provided; unverified wall-clock windows are not.
    mukha:null,
    puccha:null,

    mukhaPrahar:
      praharRule?.mukha ||
      null,

    pucchaPrahar:
      praharRule?.puccha ||
      null,

    /*
     * दिन / रात्रि स्थिति
     */
    bhadraDayOverlap,
    bhadraNightOverlap,

    /*
     * शास्त्रीय परिहार
     */
    specialParihara,
    pariharaText,
    displayPeriods,
    residences,
    tithiIndex,

    /*
     * शास्त्रीय फल
     */
    shastriyaPhal,

    source:
      "मुहूर्त चिन्तामणि — शुभाशुभ प्रकरण, श्लोक ४४–४५"

  };
}

/* =========================================================
   GODHULI — seasonal solar-altitude convention
   Muhurta Chintamani 6.101 describes seasonal solar-disc states:
   Hemanta (whole disc visible), hot season (half-set), and rains
   (fully set). The 48-minute window is the TKS-style fixed-Muhurta
   convention used by this project; verse 6.101 itself describes the
   seasonal instant, not the duration. Other Panchang traditions use
   shorter windows, so this is a declared convention, not a universal
   claim. SearchAltitude uses the Sun's geometric center without
   atmospheric refraction, as documented by Astronomy Engine.
   ========================================================= */
function getGodhuliMuhurta(p, sunset, location, dependencies = {}){
  const fallback = () => ({
    start:new Date(sunset.getTime() - 12 * 60 * 1000),
    end:new Date(sunset.getTime() + 12 * 60 * 1000)
  });

  // The Panchang library may not return a direct ritu field. The UI
  // already derives the six seasons from the Sun's rashi, so use the same
  // mapping as a fallback instead of silently treating every missing ritu
  // as the 0-degree (half-set) case.
  const rituBySunRashiIndex = {
    11: "वसंत", 0: "वसंत",
    1: "ग्रीष्म", 2: "ग्रीष्म",
    3: "वर्षा", 4: "वर्षा",
    5: "शरद", 6: "शरद",
    7: "हेमंत", 8: "हेमंत",
    9: "शिशिर", 10: "शिशिर"
  };
  const rawRitu = String(p?.ritu || "")
    .trim()
    .replace(/(?:ऋतु|ऋतौ|ritu)\s*$/i, "")
    .trim()
    .toLowerCase();
  const rituAliases = {
    "vasanta": "वसंत", "vasant": "वसंत", "वसन्त": "वसंत", "वसंत": "वसंत",
    "grishma": "ग्रीष्म", "ग्रीष्म": "ग्रीष्म",
    "varsha": "वर्षा", "वर्षा": "वर्षा",
    "sharad": "शरद", "शरद": "शरद",
    "hemanta": "हेमंत", "hemant": "हेमंत", "हेमन्त": "हेमंत", "हेमंत": "हेमंत",
    "shishira": "शिशिर", "shishir": "शिशिर", "शिशिर": "शिशिर"
  };
  // Keep Godhuli aligned with the season shown by the UI,
  // which is derived from the Sun rashi. A conflicting library p.ritu
  // must not silently select a different seasonal threshold.
  const ritu = rituBySunRashiIndex[p?.sunRashi?.index] ||
    rituAliases[rawRitu] ||
    "";

  // Approximate solar semidiameter: 16 arcminutes.
  // Apply only the three seasonal states explicitly named in Muhurta
  // Chintamani 6.101: Hemanta = whole disc visible, hot season (Grishma)
  // = half-set, and rains (Varsha) = fully set. The verse does not assign
  // thresholds to Vasanta, Sharad, or Shishira; preserve the prior ±12-minute
  // window for those seasons rather than extrapolating an unverified rule.
  // The 48-minute duration is this project's declared convention, not a
  // duration specified by 6.101. SearchAltitude uses geometric center,
  // without atmospheric refraction.
  let targetAltitude = null;
  if(ritu === "हेमन्त" || ritu === "हेमंत"){
    targetAltitude = 16 / 60;
  }else if(ritu === "ग्रीष्म"){
    targetAltitude = 0;
  }else if(ritu === "वर्षा"){
    targetAltitude = -16 / 60;
  }

  // Keep the established window for seasons not explicitly assigned a
  // solar-disc state by this verse; do not infer a threshold by analogy.
  if(targetAltitude === null){
    return fallback();
  }

  const latitude = Number(location?.lat ?? location?.latitude);
  const longitude = Number(location?.lon ?? location?.longitude);
  const elevation = Number(location?.elevation ?? 0);

  if(
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(elevation)
  ){
    return fallback();
  }

  try{
    const searchAltitude = dependencies.SearchAltitude || SearchAltitude;
    const body = dependencies.Body || AstroBody;
    const ObserverClass = dependencies.Observer || AstroObserver;
    const observer = new ObserverClass(latitude, longitude, elevation);

    // Start well before sunset so SearchAltitude finds this evening's
    // descending crossing, not a following day's event.
    const searchStart = new Date(sunset.getTime() - 4 * 60 * 60 * 1000);
    const event = searchAltitude(
      body.Sun,
      observer,
      -1,
      searchStart,
      0.5,
      targetAltitude
    );
    const start = event?.date ? new Date(event.date) : null;
    const delta = start ? sunset.getTime() - start.getTime() : NaN;

    // A missing, post-sunset, or implausibly distant event should not
    // break the whole card. SearchRiseSet sunset includes the visible solar
    // limb and typical refraction, so the geometric -16' center crossing
    // should still precede that apparent sunset.
    if(
      !start ||
      Number.isNaN(start.getTime()) ||
      delta < 0 ||
      delta > 90 * 60 * 1000
    ){
      return fallback();
    }

    return {
      start,
      end:new Date(start.getTime() + 48 * 60 * 1000)
    };
  }catch(e){
    console.warn("Seasonal Godhuli calculation failed; using fallback window:", e);
    return fallback();
  }
}

/* =========================================================
   SPECIAL KAAL / MUHURTA
   ========================================================= */
function getSpecialKaalDetails(
  p,
  nextSunriseTime
){
  const sunrise = new Date(p.sunrise);
  const sunset = new Date(p.sunset);
  const nextSunrise = nextSunriseTime
    ? new Date(nextSunriseTime)
    : null;

  if(
    isNaN(sunrise.getTime()) ||
    isNaN(sunset.getTime()) ||
    !nextSunrise ||
    isNaN(nextSunrise.getTime())
  ){
    return {
      pratahSandhya:null,
      madhyahnaSandhya:null,
      vijayaMuhurta:null,
      godhuliMuhurta:null,
      sayahnaSandhya:null,
      nishitaKaal:null
    };
  }

  /* दिनमान */
  const dayMs =
    sunset.getTime() -
    sunrise.getTime();

  /* रात्रिमान */
  const nightMs =
    nextSunrise.getTime() -
    sunset.getTime();

  /*
   * दिन के 15 मुहूर्त
   */
  const dayMuhurtaMs =
    dayMs / 15;

  /*
   * रात के 15 मुहूर्त
   */
  const nightMuhurtaMs =
    nightMs / 15;

  /*
   * प्रातः संध्या — परियोजना की पहले से प्रयुक्त दिन/रात्रि-मुहूर्त
   * पद्धति सुरक्षित रखें: सूर्योदय से पहले अंतिम रात्रि-मुहूर्त।
   * संध्या की परंपरागत सीमाएँ ग्रंथों/परंपराओं में भिन्न हैं;
   * समान संदर्भ-पद्धति की पुष्टि के बिना fixed 48-minute नियम न थोपें।
   */
  const pratahSandhya = {
    start:new Date(
      sunrise.getTime() - nightMuhurtaMs
    ),
    end:new Date(
      sunrise.getTime()
    )
  };

  /*
   * मध्याह्न संध्या — स्थानीय दिनमान के मध्य पर केंद्रित एक दिन-मुहूर्त।
   * दिन-मुहूर्त = स्थानीय दिनमान / 15; अवधि ऋतु के अनुसार बदलती है।
   */
  const dayMidpointMs = sunrise.getTime() + dayMs / 2;
  const madhyahnaSandhya = {
    start:new Date(dayMidpointMs - dayMuhurtaMs / 2),
    end:new Date(dayMidpointMs + dayMuhurtaMs / 2)
  };

  /*
   * विजय मुहूर्त
   * दिन के 15 मुहूर्तों में 11वाँ मुहूर्त
   */
  const vijayaMuhurta = {
    start:new Date(
      sunrise.getTime() + dayMuhurtaMs * 10
    ),
    end:new Date(
      sunrise.getTime() + dayMuhurtaMs * 11
    )
  };

  /*
   * गोधूलि मुहूर्त — ऋतु के अनुसार सूर्य-बिम्ब की स्थिति से आरम्भ;
   * इसके बाद एक निश्चित 48-मिनट मुहूर्त। Astronomical event उपलब्ध न
   * हो तो पुराने ±12 मिनट वाले window पर सुरक्षित fallback रहेगा।
   */
  const godhuliMuhurta = getGodhuliMuhurta(
    p,
    sunset,
    selectedLocation
  );

  /*
   * सायं संध्या — परियोजना की पहले से प्रयुक्त पद्धति:
   * सूर्यास्त से अगले एक रात्रि-मुहूर्त तक।
   */
  const sayahnaSandhya = {
    start:new Date(
      sunset.getTime()
    ),
    end:new Date(
      sunset.getTime() + nightMuhurtaMs
    )
  };

  /*
   * निशीथ काल
   * रात्रि के 15 मुहूर्तों में 8वाँ मुहूर्त
   */
  const nishitaKaal = {
    start:new Date(
      sunset.getTime() + nightMuhurtaMs * 7
    ),
    end:new Date(
      sunset.getTime() + nightMuhurtaMs * 8
    )
  };

  return {
    pratahSandhya,
    madhyahnaSandhya,
    vijayaMuhurta,
    godhuliMuhurta,
    sayahnaSandhya,
    nishitaKaal
  };
}
function getPraharDetails(
  p,
  nextSunriseTime,
  previousSunsetTime,
  referenceNow
){

  const sunrise =
    new Date(p.sunrise);

  const sunset =
    new Date(p.sunset);

  const now =
    referenceNow;

  if(!nextSunriseTime){

    return {
      nightPrahar:[],
      currentPrahar:null,
      error:"अगला सूर्योदय उपलब्ध नहीं"
    };
  }

  const nextSunrise =
    new Date(nextSunriseTime);

  const shouldHighlight =
    !!(
      now &&
      dateInput.value === todayString()
    );

  /*
   * ---------------------------------------------------------
   * वर्तमान रात्रि की सही सीमा
   *
   * यदि अभी today's sunrise से पहले है,
   * तो current astronomical night पिछली sunset से
   * today's sunrise तक है।
   *
   * अन्यथा today's sunset से next sunrise तक।
   * ---------------------------------------------------------
   */

  let nightStart;
  let nightEnd;

  if(
    shouldHighlight &&
    now < sunrise &&
    previousSunsetTime
  ){

    nightStart =
      new Date(
        previousSunsetTime
      );

    nightEnd =
      sunrise;

  }else{

    nightStart =
      sunset;

    nightEnd =
      nextSunrise;
  }

  const nightDuration =
    nightEnd.getTime() -
    nightStart.getTime();

  if(nightDuration <= 0){

    return {
      nightPrahar:[],
      currentPrahar:null,
      error:"रात्रि अवधि अमान्य"
    };
  }

  const nightPrahar = getNightPraharWindows(
    nightStart,
    nightEnd,
    now,
    shouldHighlight
  );

  let currentPrahar = null;

  if(shouldHighlight){

    currentPrahar =
      nightPrahar.find(
        item => item.isActive
      ) || null;
  }

  return {
    nightPrahar,
    currentPrahar
  };
}
function getGhatiPal(
  p,
  nextSunriseTime,
  previousSunriseTime,
  referenceNow
){

  if(!referenceNow){

    return {
      ghati:null,
      pal:null,
      error:"चयनित तिथि आज नहीं है"
    };
  }

  if(!nextSunriseTime){

    return {
      ghati:null,
      pal:null,
      error:"अगला सूर्योदय उपलब्ध नहीं"
    };
  }

  const sunrise =
    new Date(p.sunrise);

  const nextSunrise =
    new Date(nextSunriseTime);

  const previousSunrise =
    previousSunriseTime
      ? new Date(previousSunriseTime)
      : null;

  const now =
    referenceNow;

  /*
   * ---------------------------------------------------------
   * सामान्य स्थिति:
   * आज के sunrise से अगले sunrise तक
   * ---------------------------------------------------------
   */

  let dayStart =
    sunrise;

  let dayEnd =
    nextSunrise;

  /*
   * ---------------------------------------------------------
   * Midnight → today's sunrise
   *
   * अभी current astronomical day पिछली sunrise से
   * चल रहा है।
   * ---------------------------------------------------------
   */

  if(
    now < sunrise
  ){

    if(!previousSunrise){

      return {
        ghati:null,
        pal:null,
        error:"पिछला सूर्योदय उपलब्ध नहीं"
      };
    }

    dayStart =
      previousSunrise;

    dayEnd =
      sunrise;
  }

  const totalMs =
    dayEnd.getTime() -
    dayStart.getTime();

  if(totalMs <= 0){

    return {
      ghati:null,
      pal:null,
      error:"अहोरात्र अवधि अमान्य"
    };
  }

  const diffMs =
    now.getTime() -
    dayStart.getTime();

  if(
    diffMs < 0 ||
    diffMs >= totalMs
  ){

    return {
      ghati:null,
      pal:null,
      error:"वर्तमान समय अहोरात्र सीमा से बाहर"
    };
  }

  /*
   * पूर्ण अहोरात्र = 60 घटी
   * 1 घटी = 60 पल
   */

  const ghatiMs =
    totalMs / 60;

  const palMs =
    ghatiMs / 60;

  const ghatiIndex =
    Math.floor(
      diffMs / ghatiMs
    );

  const remainingMs =
    diffMs % ghatiMs;

  const pal =
    Math.floor(
      remainingMs / palMs
    );

  return {
    ghati:
      ghatiIndex + 1,

    pal,

    dayStart,
    dayEnd
  };
}
 
 function getBhadraSuggestion(bhadraDetails,referenceNow){
  if(!bhadraDetails?.available||!referenceNow)return null;
  const now=referenceNow.getTime();
  if(now>=bhadraDetails.end.getTime())return null;
  const display=bhadraDisplayState(bhadraDetails.displayPeriods,referenceNow);
  const upcoming=now<bhadraDetails.start.getTime();
  const prefix=upcoming?"आगामी भद्रा":"वर्तमान भद्रा";
  if(display.state==="relief")return {type:"neutral",text:prefix+" में इस नियम के अनुसार पृथ्वी पर भद्रा-दोष का परिहार है।"};
  if(display.state==="avoid")return {type:"avoid",text:prefix+" में सामान्य मांगलिक कार्यों का आरंभ टालना उचित माना जाता है।"};
  if(display.state==="mixed")return {type:"neutral",text:"आगामी भद्रा में दोष और परिहार के समय अलग हैं; ऊपर दिए समय देखें।"};
  return {type:"neutral",text:prefix+" का दोष-परिहार पूर्ण रूप से निर्धारित नहीं है।"};
}

/* =========================================================
   NAME FUNCTIONS
   ========================================================= */
/*
 * Sankalp के लिए वर्तमान तिथि-अंग चुनें।
 * लाइब्रेरी के scalar Panchang fields सूर्योदय-आधारित हैं;
 * exact time के लिए interval arrays का उपयोग करें।
 * सूर्योदय से पहले आज के लिए पिछले दिन की intervals लागू होती हैं।
 */
function getActiveSankalpElements(p, previousPanchang, referenceNow, isPreSunriseToday){
  if(!(referenceNow instanceof Date) || !Number.isFinite(referenceNow.getTime())){
    return null;
  }

  const source = isPreSunriseToday && previousPanchang
    ? previousPanchang
    : p;

  if(!source) return null;

  const instant = referenceNow.getTime();

  const findActive = key => {
    const items = source[key];
    if(!Array.isArray(items)) return null;

    return items.find(item => {
      if(!item || item.startTime == null || item.endTime == null) return false;

      const start = item.startTime instanceof Date
        ? item.startTime.getTime()
        : new Date(item.startTime).getTime();

      const end = item.endTime instanceof Date
        ? item.endTime.getTime()
        : new Date(item.endTime).getTime();

      return Number.isFinite(start) &&
        Number.isFinite(end) &&
        start <= instant &&
        instant < end;
    }) || null;
  };

  const activeTithi = findActive("tithis");
  const activeNakshatra = findActive("nakshatras");
  const activeYoga = findActive("yogas");
  const activeKarana = findActive("karanas");

  const tithiIndex = Number.isInteger(activeTithi?.index) &&
    activeTithi.index >= 0 &&
    activeTithi.index < 30
      ? activeTithi.index
      : null;

  return {
    tithi: activeTithi
      ? getTithiName(activeTithi.index)
      : getTithiName(source.tithi),

    paksha: tithiIndex !== null
      ? (tithiIndex < 15 ? pakshaHindi.Shukla : pakshaHindi.Krishna)
      : getSimpleHindi(source.paksha, pakshaHindi),

    nakshatra: activeNakshatra
      ? getNakshatraName(activeNakshatra.index)
      : getNakshatraName(source.nakshatra),

    yoga: activeYoga
      ? getYogaName(activeYoga.index)
      : getYogaName(source.yoga),

    karana: activeKarana
      ? (karanaHindi[activeKarana.name] || activeKarana.name || "")
      : (
          source.karana != null
            ? getSimpleHindi(source.karana, karanaHindi)
            : ""
        )
  };
}

// मुहूर्तचिन्तामणि, शुभाशुभ प्रकरण 4 — तिथि की पाँच संज्ञाएँ.
// Direct geocentric sidereal longitude boundaries, using the same ayanamsa
// convention as the daily Panchang; no interpolation of calendar dates.
function siderealSector(longitude, divisions){
  if(!Number.isFinite(longitude) || !Number.isInteger(divisions) || divisions < 1) throw new Error("Invalid longitude or sector count");
  const normalized = ((longitude % 360) + 360) % 360;
  return Math.min(divisions - 1, Math.floor(normalized / (360 / divisions)));
}

function findNextSiderealBoundary(longitudeAt, start, limit, divisions, step){
  if(![start,limit,step].every(Number.isFinite) || limit <= start || step <= 0) return null;
  const first = siderealSector(longitudeAt(start), divisions);
  let lo = start;
  while(lo < limit){
    let hi = Math.min(limit, lo + step);
    const index = siderealSector(longitudeAt(hi), divisions);
    if(index === first){ lo = hi; continue; }
    // A correctly bounded step for Sun/Moon cannot skip an entire sector.
    if(index !== (first + 1) % divisions) throw new Error("Unexpected sidereal sector progression");
    while(hi - lo > 1000){
      const mid = Math.floor((lo + hi) / 2);
      if(siderealSector(longitudeAt(mid), divisions) === first) lo = mid;
      else hi = mid;
    }
    return {time:hi, from:first, to:index};
  }
  return null;
}

function calculateDailySiderealTransitions(sunrise, nextSunrise, moonAt, sunAt){
  const start = sunrise == null ? NaN : new Date(sunrise).getTime();
  const end = nextSunrise == null ? NaN : new Date(nextSunrise).getTime();
  if(!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end-start > 48*3600000) return null;
  const hour = 3600000, day = 24*hour;
  const moonPhase = siderealSector(moonAt(start),108);
  const phaseEnds = [];
  let cursor = start;
  // Include all phase endings within the local Panchang day and the first
  // actual phase ending beyond it. No sunrise-clipped fake ending.
  for(let i=0;i<16;i++){
    const e = findNextSiderealBoundary(moonAt,cursor,end+2*day,108,hour);
    if(!e) break;
    phaseEnds.push(e);
    if(e.time >= end) break;
    cursor = e.time;
  }
  return {
    moonPhase, phaseEnds, end,
    moonRashi: findNextSiderealBoundary(moonAt,start,start+4*day,12,3*hour),
    sunRashi: findNextSiderealBoundary(sunAt,start,start+40*day,12,day),
    sunNakshatra: findNextSiderealBoundary(sunAt,start,start+20*day,27,day)
  };
}

function bindDailySiderealTransitions(p, nextSunrise){
  const phases = ["प्रथम चरण","द्वितीय चरण","तृतीय चरण","चतुर्थ चरण"];
  const phaseLabel = index => nakshatraHindi[Math.floor(index/4)] + " — " + phases[index%4];
  let data;
  function getData(){
    if(data !== undefined) return data;
    const getAyanamsa = PanchangLibrary.getAyanamsa;
    if(typeof getAyanamsa !== "function") return (data = null);
    const moonAt = ms => { const date = new Date(ms); return EclipticGeoMoon(date).lon - getAyanamsa(date); };
    const sunAt = ms => { const date = new Date(ms); return SunPosition(date).elon - getAyanamsa(date); };
    return (data = calculateDailySiderealTransitions(p.sunrise,nextSunrise,moonAt,sunAt));
  }
  function bind(selector, render){
    const details = result.querySelector(selector);
    if(!details) return;
    const output = details.querySelector("[data-ohd-sidereal-output]");
    if(!output) return;
    let rendered = false;
    const summaryLabel = details.querySelector("[data-ohd-disclosure-label]");
    details.addEventListener("toggle", () => {
      if(summaryLabel) summaryLabel.textContent = details.open ? summaryLabel.dataset.closeLabel : summaryLabel.dataset.openLabel;
      if(!details.open || rendered) return;
      rendered = true;
      const addLine = (label, value, heading = false) => {
        const line = document.createElement("div");
        line.className = "end-time";
        if(heading){line.style.fontWeight = "bold"; line.style.marginTop = "5px";}
        line.textContent = label + value;
        output.appendChild(line);
      };
      try{
        const d = getData();
        if(!d){output.textContent = "परिवर्तन समय उपलब्ध नहीं है।";return;}
        render(d, addLine);
      }catch(error){
        output.replaceChildren();
        output.textContent = "परिवर्तन समय उपलब्ध नहीं है।";
        console.warn("Sidereal transition calculation failed",error);
      }
    });
  }
  bind("[data-ohd-sidereal-transitions]", (d, addLine) => {
    addLine("सूर्योदय पर: ", phaseLabel(d.moonPhase), true);
    let previousNakshatra = -1;
    for(const e of d.phaseEnds){
      if(e.time >= d.end){
        addLine("अगले सूर्योदय के बाद की पहली समाप्ति: ","",true);
      }
      const index = Math.floor(e.from/4);
      if(index !== previousNakshatra){
        addLine(nakshatraHindi[index], "", true);
        previousNakshatra = index;
      }
      addLine(phases[e.from%4] + " — ",formatDateTimeHindi(e.time) + " तक");
    }
    if(!d.phaseEnds.length) addLine("चरण समाप्ति — ","उपलब्ध नहीं");
  });
  bind("[data-ohd-sidereal-ingresses]", (d, addLine) => {
    addLine("चयनित दिन के सूर्योदय से पहला परिवर्तन: ", "");
    for(const [label,e,names,suffix] of [
      ["चंद्र राशि",d.moonRashi,rashiHindi," राशि में प्रवेश"],
      ["सूर्य राशि",d.sunRashi,rashiHindi," राशि में प्रवेश"],
      ["सूर्य नक्षत्र",d.sunNakshatra,nakshatraHindi," नक्षत्र में प्रवेश"]
    ]){
      addLine(label + " परिवर्तन","",true);
      addLine("",e ? names[e.to] + suffix + " — " + formatDateTimeHindi(e.time) : "उपलब्ध नहीं");
    }
  });
}

// Share one on-demand module request across cards and date changes.
let shastriyaDetailsPromise;
function loadShastriyaDetails(){
  if(!shastriyaDetailsPromise){
    shastriyaDetailsPromise = import("./panchang-shastriya-details.mjs").catch(error=>{
      shastriyaDetailsPromise = undefined;
      throw error;
    });
  }
  return shastriyaDetailsPromise;
}
function renderShastriyaDisclosure(kind, name, sanjna){
  if(!sanjna) return "";
  const showSanjna=kind==="tithi"||kind==="nakshatra";
  const tag=showSanjna?"div":"span";
  return `<${tag} style="${showSanjna?"margin-top:4px;":""}font-size:13px;">${showSanjna?`संज्ञा — ${escapeHtmlAttr(sanjna)}`:""}
    <button type="button" data-ohd-shastriya="${escapeHtmlAttr(kind)}" data-ohd-gyan-name="${escapeHtmlAttr(name)}" aria-haspopup="dialog" aria-label="${escapeHtmlAttr(sanjna)} का अर्थ जानें" title="पंचांग ज्ञान" style="display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;min-width:44px;min-height:44px;padding:4px;border:0;background:transparent;color:#7a2500;font:inherit;cursor:pointer;">
      <svg aria-hidden="true" focusable="false" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6C9 3.8 5.5 3.8 2.5 5v14c3-1.2 6.5-1.2 9.5 1 3-2.2 6.5-2.2 9.5-1V5c-3-1.2-6.5-1.2-9.5 1Zm0 0v14"/></svg>
    </button></${tag}>`;
}
function bindShastriyaDetails(tithi, nakshatra, paksha, panchang){
  for(const trigger of result.querySelectorAll("[data-ohd-shastriya]")){
    const kind=trigger.getAttribute("data-ohd-shastriya");
    const name=kind==="tithi"?tithi:kind==="nakshatra"?nakshatra:trigger.getAttribute("data-ohd-gyan-name");
    if(!name)continue;
    trigger.addEventListener("click", async ()=>{
      if(document.getElementById("ohd-panchang-gyan")) return;
      const dialog = document.createElement("dialog");
      dialog.id = "ohd-panchang-gyan";
      dialog.setAttribute("aria-labelledby","ohd-gyan-title");
      dialog.style.cssText = "box-sizing:border-box;width:min(100%,520px);max-width:calc(100% - 16px);max-height:82vh;max-height:82dvh;margin:auto auto 0;padding:16px;border:1px solid #d6b47c;border-radius:16px 16px 0 0;background:#fff9ed;color:#3b2415;overflow:auto;overscroll-behavior:contain;font:16px/1.7 Arial,\"Noto Sans Devanagari\",sans-serif;z-index:2147483647;";
      const header = document.createElement("div");
      header.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:12px;";
      const title = document.createElement("h2");
      title.id = "ohd-gyan-title";
      title.textContent = "📖 पंचांग ज्ञान";
      title.style.cssText = "margin:0;color:#7a2500;font-size:20px;";
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "बंद करें";
      close.style.cssText = "min-height:44px;padding:6px 10px;border:1px solid #d6b47c;border-radius:8px;background:#fff;color:#7a2500;cursor:pointer;font:inherit;";
      const subtitle = document.createElement("h3");
      subtitle.textContent = kind === "bhadra" ? "भद्रा (विष्टि करण)" : kind === "tithi" ? paksha + " — " + name : kind === "vara" ? name : name + " " + ({nakshatra:"नक्षत्र",yoga:"योग",karana:"करण"}[kind]||"");
      subtitle.style.cssText = "margin:12px 0 8px;font-size:18px;color:#7a2500;";
      const output = document.createElement("div");
      output.setAttribute("data-ohd-shastriya-output","");
      output.setAttribute("aria-live","polite");
      output.textContent = "जानकारी लोड हो रही है…";
      const heading = document.createElement("div");
      const brand = document.createElement("div");
      brand.textContent = "OurHinduDharm";
      brand.setAttribute("data-ohd-gyan-brand","");
      brand.style.cssText = "font-size:12px;font-weight:700;color:#986225;line-height:1.4;letter-spacing:.15px;margin-bottom:3px;";
      heading.append(brand,title);
      header.append(heading,close);
      dialog.append(header,subtitle,output);
      document.body.appendChild(dialog);
      const previousOverflow = document.body.style.overflow;
      const cleanup = ()=>{
        dialog.remove();
        document.body.style.overflow = previousOverflow;
        if(trigger.isConnected) trigger.focus({preventScroll:true});
      };
      dialog.addEventListener("close",cleanup,{once:true});
      close.addEventListener("click",()=>dialog.close());
      dialog.addEventListener("click",event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
      try{dialog.showModal();document.body.style.overflow="hidden";close.focus();}
      catch(error){cleanup();return;}
      try{
        if(kind==="daily-kundli"){
          const card=trigger.closest("#dailyKundliCard");
          if(card?.showKundliKnowledge)await card.showKundliKnowledge(output);
          else output.textContent="कुण्डली विवरण उपलब्ध नहीं है।";
          return;
        }
        const mod = await loadShastriyaDetails();
        if(!dialog.isConnected || !dialog.open) return;
        const data = mod.getShastriyaDetails(kind,name,paksha);
        output.replaceChildren();
        if(!data){output.textContent = "शास्त्रीय विवरण उपलब्ध नहीं है।";return;}
        const rows=[...data.rows];
        let interval,gandanta,gyanFullInterval;
        if(kind==="yoga"||kind==="nakshatra"||kind==="tithi"){
          const ayanamsa=PanchangLibrary.getAyanamsa;
          const index=kind==="yoga"?yogaHindi.indexOf(name):kind==="nakshatra"?nakshatraHindi.indexOf(name):tithiHindi.indexOf(name);
          const longitudeAt=typeof ayanamsa==="function"?ms=>{
            const date=new Date(ms),moon=EclipticGeoMoon(date).lon,sun=SunPosition(date).elon;
            return kind==="yoga"?moon+sun-2*ayanamsa(date):kind==="nakshatra"?moon-ayanamsa(date):moon-sun;
          }:null;
          const full=mod.getGyanInterval(panchang?.sunrise,longitudeAt,kind==="tithi"?30:27,index);
          gyanFullInterval=full;
          if(kind==="yoga"||kind==="nakshatra"){
            interval=kind==="yoga"?mod.getYogaVishGhati(name,full||{}):mod.getNakshatraVishGhati(name,full||{});
            if(Number.isFinite(interval?.elapsedAtSunrise))rows.unshift(["सूर्योदय पर व्यतीत",interval.elapsedAtSunrise.toFixed(1)+"%"]);
            const label=kind==="yoga"?"योग-वर्ज्य काल":"विष घटी (वर्ज्य काल)";
            if(interval?.status==="calculated"){
              rows.splice(1,0,[label,formatDateTimeHindi(interval.start)+" से "+formatDateTimeHindi(interval.end)+" तक"],
                ["सूर्योदय पर वर्ज्यता",kind==="yoga"?(interval.endedAtSunrise?"समाप्त":"शेष"):({active:"चल रही है",upcoming:"आगामी",ended:"समाप्त"}[interval.state])]);
            }else if(interval?.status==="unavailable")rows.push([label,"सम्पूर्ण अंतराल उपलब्ध नहीं है।"]);
            if(kind==="nakshatra"){
              gandanta=mod.getNakshatraGandanta(name,full||{});
              if(gandanta?.status==="calculated")rows.splice(1,0,["नक्षत्र गण्डान्त (इस नक्षत्र का भाग)",formatDateTimeHindi(gandanta.start)+" से "+formatDateTimeHindi(gandanta.end)+" तक"],
                ["गण्डान्त का प्रमाण","मुहूर्त चिन्तामणि, विवाह प्रकरण — गण्डान्त निर्णय (प्रमिताक्षरा टीका)।"]);
            }
          }else if(full){
            rows.unshift(["सूर्योदय पर तिथि व्यतीत",((+full.sunrise-+full.start)/(+full.end-+full.start)*100).toFixed(1)+"%"]);
          }
        }
        const tone=gandanta?.state==="active"?{tone:"avoid",text:"सूर्योदय पर नक्षत्र गण्डान्त"}:mod.getGyanTone(kind,name,paksha,interval);
        const palette={favorable:["#28643c","#edf7e9"],avoid:["#a82020","#fce8e6"],mixed:["#86510c","#fff2da"],neutral:["#7a2500","#f7eddf"]};
        const [foreground,background]=palette[tone.tone]||palette.neutral;
        subtitle.style.color=foreground;
        subtitle.style.background=background;
        subtitle.style.padding="8px 10px";
        subtitle.style.borderRadius="8px";
        const status=document.createElement("div");
        status.setAttribute("data-ohd-gyan-tone",tone.tone);
        status.style.cssText="font-size:14px;font-weight:600;margin-top:4px;";
        status.textContent=tone.text;
        subtitle.appendChild(status);
        const varjyaTimeline=(kind==="yoga"||kind==="nakshatra")?createGyanVarjyaTimeline(kind,gyanFullInterval,interval):null;
        if(varjyaTimeline) output.appendChild(varjyaTimeline);
        for(const [label,value] of rows){
          if(varjyaTimeline && label===(kind==="yoga"?"योग-वर्ज्य काल":"विष घटी (वर्ज्य काल)")) continue;
          const line = document.createElement("div");
          line.style.marginBottom = kind==="muhurta-card"?"12px":"6px";
          if(kind==="muhurta-card")line.style.cssText+=";border-bottom:1px solid #eadcc8;padding-bottom:8px;line-height:1.6;";
          const labelNode = document.createElement("b");
          labelNode.textContent = label + (kind==="muhurta-card"?"":" — ");
          if(kind==="muhurta-card")labelNode.style.cssText="display:block;color:#7a2500;margin-bottom:2px;";
          line.append(labelNode,document.createTextNode(value));
          output.appendChild(line);
        }
        if(data.caution){
          const note = document.createElement("div");
          note.style.cssText = "font-size:13px;margin-top:8px;";
          note.textContent = data.caution;
          output.appendChild(note);
        }
        const citations = mod.getShastriyaSourceGroups(data);
        if(citations.length){
          const sourcesHeading = document.createElement("div");
          sourcesHeading.textContent = "शास्त्रीय प्रमाण-स्रोत";
          sourcesHeading.style.cssText = "font-size:14px;font-weight:700;color:#7a2500;margin-top:10px;";
          output.appendChild(sourcesHeading);
        }
        for(const citation of citations){
          const group = document.createElement("div");
          group.style.cssText = "margin-top:6px;font-size:13px;";
          const sourceLabel = citation.kind === "internal" ? "🔗 " : "📖 ";
          if(citation.url){
            const link = document.createElement("a");
            link.href = citation.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.style.cssText = "color:#7a2500;font-weight:600;";
            link.textContent = sourceLabel + citation.title;
            group.appendChild(link);
          }else{
            const title = document.createElement("span");
            title.style.cssText = "color:#7a2500;font-weight:600;";
            title.textContent = sourceLabel + citation.title;
            group.appendChild(title);
          }
          if(citation.references?.length){
            const references = document.createElement("div");
            references.style.cssText = "color:#66513e;margin-top:2px;line-height:1.5;";
            references.textContent = citation.kind === "internal"
              ? citation.references.join(" · ")
              : "संदर्भ: " + citation.references.join(" · ");
            group.appendChild(references);
          }
          output.appendChild(group);
        }
      }catch(error){
        if(dialog.isConnected) output.textContent = "जानकारी नहीं खुल सकी। बंद करके पुनः खोलें।";
      }
    });
  }
}

// Visualise the already calculated prohibition against the full ang interval.
// The green segments describe this prohibition only, not a complete muhurta.
function getGyanVarjyaSegments(full, interval){
  if(!full || interval?.status !== "calculated") return [];
  const [a,b,x,y]=[full.start,full.end,interval.start,interval.end].map(v=>v == null ? NaN : new Date(v).getTime());
  if(![a,b,x,y].every(Number.isFinite) || !(a<=x && x<y && y<=b)) return [];
  return [[a,x,false],[x,y,true],[y,b,false]].filter(([start,end])=>end>start)
    .map(([start,end,avoid])=>({start,end,avoid,percent:(end-start)/(b-a)*100}));
}

function createGyanVarjyaTimeline(kind,full,interval){
  const segments=getGyanVarjyaSegments(full,interval);
  if(!segments.length) return null;
  const block=document.createElement("section");
  block.setAttribute("data-ohd-gyan-varjya-timeline",kind);
  block.style.cssText="margin:10px 0 14px;";
  const bar=document.createElement("div");
  bar.setAttribute("aria-hidden","true");
  bar.style.cssText="display:flex;width:80%;max-width:220px;height:8px;overflow:hidden;border-radius:4px;margin:8px 0;";
  const freeLabel=kind==="nakshatra"?"विषघटी से मुक्त समय":"इस योग के वर्ज्य काल से मुक्त समय";
  for(const segment of segments){
    const color=segment.avoid?"#b42318":"#188038";
    const part=document.createElement("span");
    part.style.cssText="min-width:0;flex:0 0 "+segment.percent+"%;background:"+color+";";
    bar.append(part);
  }
  block.append(bar);
  for(const segment of segments){
    const line=document.createElement("div");
    line.style.cssText="margin:5px 0;font-size:15px;line-height:1.6;";
    const label=document.createElement("b");
    label.style.cssText="display:block;color:"+(segment.avoid?"#b42318":"#188038")+";";
    label.textContent=segment.avoid?(kind==="nakshatra"?"विषघटी (वर्ज्य काल)":"योग-वर्ज्य काल"):freeLabel;
    const time=document.createElement("span");
    time.textContent=formatDateTimeHindi(new Date(segment.start))+" से "+formatDateTimeHindi(new Date(segment.end))+" तक";
    line.append(label,time);
    block.append(line);
  }
  return block;
}

function getTithiSanjna(name){
  const index = tithiHindi.indexOf(name);
  return index < 0 ? "" : ["नन्दा", "भद्रा", "जया", "रिक्ता", "पूर्णा"][index % 5];
}

// Fixed traditional units: 1 घटी = 24 minutes, 1 पल = 24 seconds.
function formatPanchangDuration(start,end){
  if(start == null || end == null || start === "" || end === "") return "—";
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if(!Number.isFinite(ms) || ms <= 0) return "—";
  const minutes = Math.round(ms / 60000);
  const pal = Math.round(ms / 24000);
  return `${Math.floor(minutes / 60)} घंटे ${minutes % 60} मिनट (लगभग ${Math.floor(pal / 60)} घटी ${pal % 60} पल)`;
}

// Same Chaitradi year convention as the displayed Vikram era; not the civil national calendar.
function getChaitradiEraDetails(year){
  if(!Number.isSafeInteger(year) || year < 135) return null;
  return {shaka:year-135,kali:year+3044};
}

function getTithiName(value){
  if(
    typeof value === "object" &&
    value !== null
  ){
    value = value.index ??
      value.number ??
      value.value ??
      value.name;
  }

  if(typeof value === "number"){
    return (
      tithiHindi[value] ||
      tithiHindi[value-1] ||
      "—"
    );
  }

  return (
    tithiHindi[value] ||
    value ||
    "—"
  );
}

function getNakshatraName(value){
  if(
    typeof value === "object" &&
    value !== null
  ){
    value = value.index ??
      value.number ??
      value.value ??
      value.name;
  }

  if(typeof value === "number"){
    return (
      nakshatraHindi[value] ||
      nakshatraHindi[value-1] ||
      "—"
    );
  }

  return (
    nakshatraHindi[value] ||
    value ||
    "—"
  );
}

function getYogaName(value){
  if(
    typeof value === "object" &&
    value !== null
  ){
    value = value.index ??
      value.number ??
      value.value ??
      value.name;
  }

  if(typeof value === "number"){
    return (
      yogaHindi[value] ||
      yogaHindi[value-1] ||
      "—"
    );
  }

  return (
    yogaHindi[value] ||
    value ||
    "—"
  );
}

function getSimpleHindi(value,map){
  if(
    value === null ||
    value === undefined
  ){
    return "—";
  }

  if(typeof value === "object"){
    value = value.name ??
      value.value ??
      value.index ??
      value.number;
  }

  return (
    map[value] ||
    value ||
    "—"
  );
}

/* --- NEW: RASHI HELPER (safe for library object or number) --- */
function getRashiHindi(rashi){
  if(rashi == null || rashi === "") return "—";
  if(typeof rashi === "number"){
    return rashiHindi[rashi] || "—";
  }
  if(typeof rashi === "object"){
    const idx = rashi.index ?? rashi.number ?? rashi.value;
    if(typeof idx === "number" && rashiHindi[idx]){
      return rashiHindi[idx];
    }
    return rashi.name || "—";
  }
  return rashiHindi[rashi] || String(rashi) || "—";
}

/* Live planetaryPositions में राशि का नाम अंग्रेज़ी में भी मिल सकता है। */
function getPlanetaryRashiHindi(position, fallback){
  if(position){
    const rashiValue = position.rashi;
    const index =
      typeof rashiValue === "number"
        ? rashiValue
        : rashiValue && typeof rashiValue === "object"
          ? (rashiValue.index ?? rashiValue.number ?? rashiValue.value)
          : (position.rashiIndex ?? position.rashiNumber);

    if(Number.isInteger(index) && index >= 0 && index < 12){
      return rashiHindi[index];
    }

    const rawName = position.rashiName ??
      (typeof rashiValue === "string" ? rashiValue :
        (rashiValue && typeof rashiValue === "object" ? rashiValue.name : ""));
    const name = String(rawName || "").trim().toLowerCase();
    const names = {
      aries:0, mesha:0, मेष:0,
      taurus:1, vrishabha:1, वृषभ:1,
      gemini:2, mithuna:2, मिथुन:2,
      cancer:3, karka:3, कर्क:3,
      leo:4, simha:4, सिंह:4,
      virgo:5, kanya:5, कन्या:5,
      libra:6, tula:6, तुला:6,
      scorpio:7, vrishchika:7, वृश्चिक:7,
      sagittarius:8, dhanu:8, धनु:8,
      capricorn:9, makara:9, मकर:9,
      aquarius:10, kumbha:10, कुम्भ:10, कुंभ:10,
      pisces:11, meena:11, मीन:11
    };

    if(Object.prototype.hasOwnProperty.call(names, name)){
      return rashiHindi[names[name]];
    }
  }

  return getRashiHindi(fallback);
}

/* --- NEW: MASA HELPER (handles object, isAdhika, case-insensitive fallback) --- */
function getMasaHindi(masa){
  if(!masa) return "—";

  let name = "";
  let isAdhika = false;

  if(typeof masa === "object"){
    name = masa.name ?? masa.value ?? "";
    isAdhika = masa.isAdhika === true;
  } else {
    name = String(masa);
  }

  if(!name) return "—";

  // exact match
  let hindiName = masaHindi[name];

  // case-insensitive fallback
  if(!hindiName){
    const lowerName = name.toLowerCase();
    for(const [key, val] of Object.entries(masaHindi)){
      if(key.toLowerCase() === lowerName){
        hindiName = val;
        break;
      }
    }
  }

  hindiName = hindiName || name;

  return isAdhika ? `अधिक ${hindiName}` : hindiName;
}

/* =========================================================
   CITY SEARCH
   ========================================================= */
let citySearchAbortController = null;
let citySearchTimer = null;
let gpsRequest = 0;

function cancelCitySearch(){
  if(citySearchTimer !== null) clearTimeout(citySearchTimer);
  citySearchTimer = null;
  citySearchAbortController?.abort();
  citySearchAbortController = null;
}

async function performCitySearch(){
  const q = cityInput.value.trim();

  if(q.length < 2){
    alert(
      "कम से कम 2 अक्षर शहर का नाम लिखें।"
    );
    return;
  }

  if(citySearchAbortController){
    citySearchAbortController.abort();
  }

  citySearchAbortController = new AbortController();
  const searchController = citySearchAbortController;

  suggestions.innerHTML =
    `<div class="loading">🔎 शहर खोजा जा रहा है...</div>`;

  try{
    const url =
      "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&accept-language=hi&q=" +
      encodeURIComponent(q);

    const response = await fetch(
      url,
      {
        headers:{
          "Accept":"application/json"
        },
        signal: searchController.signal
      }
    );

    if(response.status === 429){
      throw new Error("RATE_LIMIT");
    }

    if(!response.ok){
      throw new Error("HTTP_" + response.status);
    }

    const places = await response.json();
    // A slower previous search must not replace results for newer input.
    if (searchController.signal.aborted || citySearchAbortController !== searchController ||
        cityInput.value.trim() !== q) return;

    if(!places.length){
      suggestions.innerHTML =
        `<div class="error">❌ शहर नहीं मिला। दूसरा नाम आज़माएँ।</div>`;
      return;
    }

    suggestions.innerHTML = "";

    places.forEach(place => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "city";
      button.textContent = "📍 " + place.display_name;
      button.onclick = () => selectCity(place);
      suggestions.appendChild(button);
    });

  }catch(error){
    if(error.name === "AbortError" || searchController.signal.aborted ||
        citySearchAbortController !== searchController || cityInput.value.trim() !== q){
      return;
    }

    console.error(error);

    let msg =
      "❌ शहर खोजने में समस्या हुई। कृपया Internet connection जाँचें।";

    if(error.message === "RATE_LIMIT"){
      msg =
        "❌ बहुत अधिक खोजें की गईं। कृपया कुछ क्षण रुककर पुनः प्रयास करें।";
    }else if(error.message && error.message.startsWith("HTTP_")){
      msg =
        "❌ सर्वर से प्रतिक्रिया नहीं मिली। कृपया कुछ देर बाद प्रयास करें।";
    }

    suggestions.innerHTML =
      `<div class="error">${msg}</div>`;
  }
}

window.searchCity = function(){
  if(citySearchTimer !== null) clearTimeout(citySearchTimer);
  citySearchTimer = setTimeout(() => {
    citySearchTimer = null;
    return performCitySearch();
  }, 500);
};

cityInput.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  window.searchCity();
});

// Editing invalidates both a queued search and a request already in flight.
cityInput.addEventListener("input", () => {
  cancelCitySearch();
  suggestions.innerHTML = "";
});

/* =========================================================
   SELECT CITY (stores state & city for Sankalp)
   ========================================================= */
const LOCATION_TIMEZONE_DATA_VERSION = "11.8.0";

function resolveLocationTimeZone(location){
  if(
    location?.timeZoneSourceVersion === LOCATION_TIMEZONE_DATA_VERSION &&
    isValidTimeZone(location?.timeZone)
  ) return location.timeZone;
  const timeZone = tzLookup(Number(location.lat), Number(location.lon));
  if(!isValidTimeZone(timeZone)) throw new Error("TIMEZONE_LOOKUP_INVALID_RESULT");
  location.timeZone = timeZone;
  location.timeZoneSourceVersion = LOCATION_TIMEZONE_DATA_VERSION;
  return timeZone;
}

// URL और localStorage दोनों को अविश्वसनीय इनपुट मानकर एक ही validation path से गुजारें।
function sanitizeLocationRecord(value){
  if(!value || typeof value !== "object" || Array.isArray(value)) return null;
  if(value.lat == null || String(value.lat).trim() === "" ||
     value.lon == null || String(value.lon).trim() === "") return null;
  const lat = Number(value.lat);
  const lon = Number(value.lon);
  if(!Number.isFinite(lat) || lat < -90 || lat > 90 ||
     !Number.isFinite(lon) || lon < -180 || lon > 180) return null;

  const cleanText = (input, maxLength = 160) =>
    String(input == null ? "" : input)
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .trim()
      .slice(0, maxLength);
  const rawElevation = Number(value.elevation);
  const hasElevation = value.elevation != null && String(value.elevation).trim() !== "" &&
    Number.isFinite(rawElevation) && rawElevation >= -500 && rawElevation <= 9000;
  // The daily engine retains its reference-height fallback for unmatched and GPS observers.
  // Elevation-dependent records require separately sourced elevation.
  const elevation = hasElevation && value.elevationStatus !== "unknown" ? rawElevation : 0;
  const countryCodeRaw = cleanText(value.countryCode, 2).toLowerCase();
  const location = {
    name: cleanText(value.name, 240) || cleanText(value.city, 120) || "चुना हुआ स्थान",
    lat,
    lon,
    elevation,
    elevationStatus: hasElevation && ["estimated", "provided"].includes(value.elevationStatus)
      ? value.elevationStatus : "unknown",
    observerSource: value.observerSource === "gps" ? "gps" : undefined,
    cityProfileKey: Object.hasOwn(annualCityProfiles, value.cityProfileKey) ? value.cityProfileKey : undefined,
    cityId: Number.isSafeInteger(value.cityId) && value.cityId > 0 ? value.cityId : undefined,
    state: cleanText(value.state, 120),
    city: cleanText(value.city, 120),
    country: cleanText(value.country, 120),
    countryCode: /^[a-z]{2}$/.test(countryCodeRaw) ? countryCodeRaw : ""
  };

  // Stored/URL timezone is never authoritative; derive it from the coordinates.
  resolveLocationTimeZone(location);
  return location;
}

// सटीक स्थान केवल सक्रिय पेज-सत्र की मेमोरी में रखें; localStorage में नहीं।
function publishSelectedLocation(){
  const safeLocation = sanitizeLocationRecord(selectedLocation);
  if(!safeLocation){
    window.__ohdPanchangLocation = null;
    return null;
  }
  selectedLocation = safeLocation;
  window.__ohdPanchangLocation = {
    name: safeLocation.name,
    lat: safeLocation.lat,
    lon: safeLocation.lon,
    elevation: safeLocation.elevation,
    elevationStatus: safeLocation.elevationStatus,
    observerSource: safeLocation.observerSource,
    cityProfileKey: safeLocation.cityProfileKey,
    cityId: safeLocation.cityId,
    state: safeLocation.state,
    city: safeLocation.city,
    country: safeLocation.country,
    countryCode: safeLocation.countryCode,
    timeZone: safeLocation.timeZone
  };
  return selectedLocation;
}

function clearEventLocation() {
  const url = new URL(window.location.href);
  clearPanchangLinkLocation(url);
  for (const key of sharedLocationKeys) url.searchParams.delete(key);
  if (url.href !== window.location.href) history.replaceState(null, "", url);
}

async function selectCity(place){
  cancelCitySearch();
  const version = ++gpsRequest;
  const addr = place.address || {};
  const pendingLocation = {
    name: place.display_name,
    lat: Number(place.lat),
    lon: Number(place.lon),
    elevation: 0,
    elevationStatus: "unknown",
    state: addr.state || addr.state_district || addr.region || "",
    city: addr.city || addr.town || addr.village || addr.county || addr.municipality || place.name || "",
    country: addr.country || "",
    countryCode: addr.country_code || ""
  };

  selectedLocation = null;
  publishSelectedLocation();
  clearEventLocation();
  rememberPublicCity(pendingLocation);
  result.innerHTML = '<div class="loading">चुने हुए स्थान की गणना हो रही है...</div>';
  cityInput.value = place.name || place.display_name;
  syncCityQueryClear();
  selectedCity.style.display = "block";
  selectedCity.textContent = pendingLocation.name;
  suggestions.innerHTML = "";

  const resolvedLocation = await resolveCityObserver(pendingLocation);
  if (version !== gpsRequest) return;
  try {
    selectedLocation = resolvedLocation;
    if (!publishSelectedLocation()) throw new Error("LOCATION_INVALID");
    publicCityShareAllowed = true;
    updateTodayForLocation();
    rememberPublicCity(selectedLocation);
    selectedCity.textContent = "✅ चुना गया स्थान: " + selectedLocation.name;
    calculatePanchang();
  } catch (error) {
    selectedLocation = null;
    publishSelectedLocation();
    selectedCity.textContent = "⚠️ इस स्थान का समय क्षेत्र निर्धारित नहीं हो सका।";
    result.textContent = "कृपया सही शहर चुनें।";
    console.warn("Location timezone lookup failed:", error);
  }
}

// Curated city picker: resolve the selected GeoNames record through the same
// observer/time-zone path as a searched city, then persist only its public ID.
const presetCitySelect = document.getElementById("presetCitySelect");
presetCitySelect?.addEventListener("change", async () => {
  const option = presetCitySelect.selectedOptions?.[0];
  const id = presetCitySelect.value;
  if (!id || !option) return;
  const selectionAtLookup = gpsRequest;
  presetCitySelect.disabled = true;
  try {
    const place = await findTaraPlace(id);
    if (selectionAtLookup !== gpsRequest) return;
    if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
      throw new Error("PRESET_CITY_NOT_FOUND");
    }
    const cityLabel = option.dataset.city || place.city;
    const stateLabel = option.dataset.state || place.admin1;
    await selectCity({
      name: cityLabel,
      display_name: [cityLabel, stateLabel, "भारत"].filter(Boolean).join(", "),
      lat: String(place.latitude),
      lon: String(place.longitude),
      address: {
        city: place.city,
        state: place.admin1,
        country: "भारत",
        country_code: "in"
      }
    });
  } catch (error) {
    if (selectionAtLookup !== gpsRequest) return;
    console.error("Preset city selection failed:", error);
    suggestions.textContent = "चुना हुआ शहर उपलब्ध नहीं है। कृपया नाम लिखकर खोजें।";
  } finally {
    presetCitySelect.value = "";
    presetCitySelect.disabled = false;
  }
});

/* =========================================================
   DEFAULT PITHORAGARH
   ========================================================= */
const defaultPithoragarh = {
  name:"पिथौरागढ़, उत्तराखंड, भारत",
  lat:29.5828,
  lon:80.2182,
  elevation:1650,
  elevationStatus:"provided",
  cityProfileKey:"pithoragarh-project-target",
  state:"उत्तराखंड",
  city:"पिथौरागढ़",
  country:"भारत",
  countryCode:"in",
  timeZone:"Asia/Kolkata"
};

// Persist only an identifier from our PUBLIC city catalogue, never coordinates.
// Device GPS and unmatched free-form locations are never saved.
const cityPreferenceKey = "ohdPanchangCityId";
try { localStorage.removeItem("ohdPanchangLocation"); } catch {}
function rememberPublicCity(location) {
  try {
    if (location.observerSource === "gps") {
      localStorage.removeItem(cityPreferenceKey);
    } else if (location.cityProfileKey && Object.hasOwn(annualCityProfiles, location.cityProfileKey)) {
      localStorage.setItem(cityPreferenceKey, "profile:" + location.cityProfileKey);
    } else if (Number.isSafeInteger(location.cityId) && location.cityId > 0) {
      localStorage.setItem(cityPreferenceKey, "geonames:" + location.cityId);
    } else {
      localStorage.removeItem(cityPreferenceKey);
    }
  } catch {}
}
async function restorePublicCity() {
  let saved;
  try { saved = localStorage.getItem(cityPreferenceKey); } catch { return; }
  if (!saved || (hasEventLocation || hasSharedLocation)) return;
  const version = gpsRequest;
  let place = null;
  const publicId = normalizeSavedCityId(saved);
  if (publicId.startsWith("profile:")) {
    const key = publicId.slice(8);
    if (Object.hasOwn(annualCityProfiles, key)) {
      const p = annualCityProfiles[key];
      place = {name: p.name || p.city || key, city: p.city || p.name || key,
        state: p.admin1, country: "भारत", countryCode: "in",
        lat: p.latitude, lon: p.longitude, elevation: p.elevation,
        elevationStatus: "provided", cityProfileKey: key};
    }
  } else if (/^geonames:[1-9]\d*$/.test(saved)) {
    try {
      const p = await findTaraPlace(saved.slice(9));
      if (p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) {
        place = {name: p.name, city: p.city, state: p.admin1,
          country: "भारत", countryCode: p.countryCode,
          lat: p.latitude, lon: p.longitude, elevation: p.elevation,
          elevationStatus: p.elevationStatus, elevationSource: p.elevationSource,
          cityId: p.id};
      }
    } catch {
      // A catalogue outage is not proof that the saved city no longer exists.
      return;
    }
  }
  if (version !== gpsRequest || (hasEventLocation || hasSharedLocation)) return;
  if (!place) {
    try {
      if (localStorage.getItem(cityPreferenceKey) === saved) localStorage.removeItem(cityPreferenceKey);
    } catch {}
    return;
  }
  return place;
}

function readMonthlyLinkLocation(params){
  if (sharedLocationKeys.some(key => params.getAll(key).length > 1) ||
      !isValidTimeZone(params.get("locTz"))) return null;
  const elevation = params.get("locElevation");
  // Older monthly links used zero for both sea level and an unknown height.
  const status = params.get("locElevationStatus") ?? (Number(elevation) ? "provided" : "unknown");
  return sanitizeLocationRecord({
    name: params.get("locName") || params.get("locCity"),
    lat: params.get("locLat"),
    lon: params.get("locLon"),
    elevation,
    elevationStatus: ["provided","estimated"].includes(status) ? status : "unknown",
    state: params.get("locState"),
    city: params.get("locCity"),
    country: params.get("locCountry"),
    countryCode: params.get("locCountryCode")
  });
}

try{
  if (hasEventLocation) {
    selectedLocation = isValidIsoDate(requestedDate)
      ? sanitizeLocationRecord(readPanchangLinkLocation(locationParams))
      : null;
  } else if (hasSharedLocation) {
    selectedLocation = readMonthlyLinkLocation(locationParams);
  } else {
    selectedLocation = defaultPithoragarh;
  }
}catch(e){
  selectedLocation = null;
}
selectedCity.style.display = "block";
selectedCity.textContent = selectedLocation ? "📍 " + selectedLocation.name
  : "स्थान या तारीख की जानकारी सही नहीं है। कृपया शहर चुनें।";
publishSelectedLocation();

// Location is initialized after the date field; derive the default date
// again using the selected location's timezone, not the browser timezone.
if(!hasEventLocation && !isValidIsoDate(requestedDate)) dateInput.value = todayString();

/* =========================================================
   FORMAT FUNCTIONS
   ========================================================= */
function formatTime(value){
  if(!value) return "—";
  try{
    return new Intl.DateTimeFormat("hi-IN", {
      timeZone:selectedLocation?.timeZone || "Asia/Kolkata",
      hour:"2-digit", minute:"2-digit", hour12:true
    }).format(new Date(value));
  }catch(e){ return "—"; }
}

function formatTimeRange(start,end){
  if(!start || !end) return "—";

  return (
    `${formatTime(start)} से ${formatTime(end)} तक`
  );
}

function formatDateTimeHindi(value){
  if(!value) return "—";

  try{
    const d = new Date(value);

    const timeZone = selectedLocation?.timeZone || "Asia/Kolkata";
    const date = new Intl.DateTimeFormat("hi-IN", {
      timeZone, day:"numeric", month:"long"
    }).format(d);
    const time = new Intl.DateTimeFormat("hi-IN", {
      timeZone, hour:"2-digit", minute:"2-digit", hour12:true
    }).format(d);

    return date + ", " + time;
  }catch(e){
    return "—";
  }
}

function formatDateTimeRangeHindi(start,end){
  if(!start || !end) return "—";

  try{
    const startDate = new Date(start);
    const endDate = new Date(end);

    if(
      isNaN(startDate.getTime()) ||
      isNaN(endDate.getTime())
    ){
      return "—";
    }

    return (
      `${formatDateTimeHindi(startDate)} से ` +
      `${formatDateTimeHindi(endDate)} तक`
    );

  }catch(e){
    return "—";
  }
}

/* =========================================================
   SAMVAT PARTS
   ========================================================= */

const samvatsaraHindiMap = {
  Prabhava:"प्रभव", Vibhava:"विभव", Shukla:"शुक्ल", Pramoda:"प्रमोद",
  Prajapati:"प्रजापति", Angirasa:"आंगिरस", Shrimukha:"श्रीमुख", Bhava:"भाव",
  Yuva:"युवा", Dhata:"धाता", Ishvara:"ईश्वर", Bahudhanya:"बहुधान्य",
  Pramathi:"प्रमाथी", Vikrama:"विक्रम", Vrisha:"वृष", Chitrabhanu:"चित्रभानु",
  Svabhanu:"स्वभानु", Tarana:"तारण", Parthiva:"पार्थिव", Vyaya:"व्यय",
  Sarvajit:"सर्वजित", Sarvadhari:"सर्वधारी", Virodhi:"विरोधी", Vikrita:"विकृति",
  Khara:"खर", Nandana:"नंदन", Vijaya:"विजय", Jaya:"जय", Manmatha:"मन्मथ",
  Durmukha:"दुर्मुख", Hevilambi:"हेमलंब", Vilambi:"विलंबी", Vikari:"विकारी",
  Sharvari:"शार्वरी", Plava:"प्लव", Shubhakrit:"शुभकृत", Shobhana:"शोभन",
  Krodhi:"क्रोधी", Vishvavasu:"विश्वावसु", Parabhava:"पराभव", Plavanga:"प्लवंग",
  Kilaka:"कीलक", Saumya:"सौम्य", Sadharana:"साधारण", Virodhikrit:"विरोधकृत",
  Paridhavi:"परिधावी", Pramadin:"प्रमादी", Ananda:"आनंद", Rakshasa:"राक्षस",
  Nala:"नल", Pingala:"पिंगल", Kalayukti:"कालयुक्ति", Siddharthi:"सिद्धार्थी",
  Raudra:"रौद्र", Durmati:"दुर्मति", Dundubhi:"दुन्दुभि", Rudhirodgari:"रुधिरोद्गारी",
  Raktakshi:"रक्ताक्षी", Krodhana:"क्रोधन", Kshaya:"क्षय"
};

const samvatsaraList = Object.values(samvatsaraHindiMap);

// Chaitradi, Purnimanta year: Chaitra Krishna remains in the old year.
function getChaitradiVikramYear(dateString, masaName, pakshaName, kshayaPratipada = false){
  if(typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const year = Number(dateString.slice(0,4));
  const month = Number(dateString.slice(5,7));
  if(month < 1 || month > 12) return null;
  if(month <= 2) return year + 56;
  if(month >= 5) return year + 57;
  const masa = String(masaName || "").replace(/^अधिक\s+/, "");
  if(["माघ","फाल्गुन"].includes(masa)) return year + 56;
  if(masa === "चैत्र"){
    if(pakshaName === "कृष्ण पक्ष") return year + (kshayaPratipada ? 57 : 56);
    if(pakshaName === "शुक्ल पक्ष") return year + 57;
    return null;
  }
  if(masa === "वैशाख" || masa === "ज्येष्ठ") return year + 57;
  return null;
}

function getSamvatParts(p, dateString, nextSunrise) {
  // A skipped Pratipada belongs to the day on which it begins when it
  // touches neither sunrise (e.g. 19 March 2026). Do not promote ordinary
  // Amavasya when Pratipada will be present at the following sunrise.
  const sunriseMs = p?.sunrise == null ? NaN : new Date(p.sunrise).getTime();
  const nextSunriseMs = nextSunrise == null ? NaN : new Date(nextSunrise).getTime();
  const kshayaPratipada = Number.isFinite(sunriseMs) && nextSunriseMs > sunriseMs &&
    Array.isArray(p?.tithis) && p.tithis.some(t => {
      if(t?.index !== 0 || (t.startTime ?? t.start) == null || (t.endTime ?? t.end) == null) return false;
      const start = new Date(t.startTime ?? t.start).getTime();
      const end = new Date(t.endTime ?? t.end).getTime();
      // The library clips an ongoing interval at the next sunrise. Equality
      // is therefore not proof of kshaya; require an actual earlier end.
      return start > sunriseMs && end > start && end < nextSunriseMs;
    });
  const year = getChaitradiVikramYear(dateString,
    getMasaHindi(p?.masa), getSimpleHindi(p?.paksha, pakshaHindi), kshayaPratipada);
  if(year === null) return { year: null, name: null };

  /*
   * OurHinduDharm tradition fix:
   * Vikram Samvat 2083 = Raudra (रौद्र)
   * 
   * Formula: (Vikram year + 10) % 60
   * Calculation for 2083: (2083 + 10) % 60 = 2093 % 60 = 53
   * Index 53 in array = "रौद्र"
   */
  const index = (year + 10) % 60;
  const name = samvatsaraList[index];

  return {
    year,
    name: name || null
  };
}

function getSamvat(p, dateString, nextSunrise) {
  const parts = getSamvatParts(p, dateString, nextSunrise);

  if (!parts.year && !parts.name) {
    return "उपलब्ध नहीं";
  }

  const namePart = parts.name ? " (" + parts.name + ")" : "";

  return "विक्रम संवत् " + (parts.year || "—") + namePart;
}
/* =========================================================
   SANSKRIT CASE-FORM HELPERS
   ========================================================= */
function toAyanaForm(v){
  const s = String(v || "").trim();

  if(!s || s === "—") return "";
  if(/दक्षिणायन/.test(s)) return "सूर्ये दक्षिणायने";
  if(/उत्तरायण/.test(s)) return "सूर्ये उत्तरायणे";
  return s.replace(/अयने\s*$/, "").replace(/अयन\s*$/, "").trim() + "े";
}

function toRituForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";

  const base = s
    .replace(/ऋतौ\s*$/, "")
    .replace(/ऋतु\s*$/, "")
    .trim();

  const forms = {
    "वसन्त": "वसन्तर्तौ",
    "ग्रीष्म": "ग्रीष्मर्तौ",
    "वर्षा": "वर्षार्तौ",
    "शरद": "शरदृतौ",
    "हेमन्त": "हेमन्तर्तौ",
    "शिशिर": "शिशिरर्तौ"
  };

  return forms[base] || (base ? base + "ऋतौ" : "");
}

function toMasaForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  const base = s.replace(/मासे\s*$/, "").replace(/मास\s*$/, "").trim();
  return base ? base + "मासे" : "";
}

function toPakshaForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  const base = s.replace(/पक्षे\s*$/, "").replace(/पक्ष\s*$/, "").trim();
  return base ? base + " पक्षे" : "";
}

const tithiSanskritMap = {
  "प्रथमा": "प्रतिपद्यां तिथौ",
  "प्रतिपदा": "प्रतिपद्यां तिथौ",
  "द्वितीया": "द्वितीयायां तिथौ",
  "तृतीया": "तृतीयायां तिथौ",
  "चतुर्थी": "चतुर्थ्यां तिथौ",
  "पञ्चमी": "पञ्चम्यां तिथौ",
  "पंचमी": "पञ्चम्यां तिथौ",
  "षष्ठी": "षष्ठ्यां तिथौ",
  "सप्तमी": "सप्तम्यां तिथौ",
  "अष्टमी": "अष्टम्यां तिथौ",
  "नवमी": "नवम्यां तिथौ",
  "दशमी": "दशम्यां तिथौ",
  "एकादशी": "एकादश्यां तिथौ",
  "द्वादशी": "द्वादश्यां तिथौ",
  "त्रयोदशी": "त्रयोदश्यां तिथौ",
  "चतुर्दशी": "चतुर्दश्यां तिथौ",
  "पूर्णिमा": "पूर्णिमायां तिथौ",
  "पौर्णमासी": "पौर्णमास्यां तिथौ",
  "अमावस्या": "अमावास्यायां तिथौ",
  "अमावास्या": "अमावास्यायां तिथौ"
};

function toTithiForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";

  const base = s.replace(/तिथौ\s*$/, "").replace(/तिथि\s*$/, "").trim();

  if(tithiSanskritMap[base]) {
    return tithiSanskritMap[base];
  }

  return base;
}

function toNakshatraForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  const base = s.replace(/नक्षत्रे\s*$/, "").replace(/नक्षत्र\s*$/, "").trim();
  return base ? base + " नक्षत्रे" : "";
}

function toYogaForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  const base = s.replace(/योगे\s*$/, "").replace(/योग\s*$/, "").trim();
  return base ? base + " योगे" : "";
}

function toKaranaForm(v){
  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  const base = s.replace(/करणे\s*$/, "").replace(/करण\s*$/, "").trim();
  return base ? base + " करणे" : "";
}


function toVaraForm(v){
  const map = {
    "रविवार":"भानुवासरे", "सोमवार":"चन्द्रवासरे", "मंगलवार":"भौमवासरे",
    "बुधवार":"बुधवासरे", "गुरुवार":"गुरुवासरे", "शुक्रवार":"भृगुवासरे",
    "शनिवार":"शनिवासरे"
  };

  const s = String(v || "").trim();
  if(!s || s === "—") return "";
  return map[s] || (s + "वासरे");
}

function toSamvatForm(parts){
  if(!parts) return "";

  if(parts.name && parts.name !== "—"){
    return parts.name + "नाम्नि संवत्सरे";
  }
  if(parts.year){
    return "विक्रमसंवत्सरे " + parts.year;
  }
  return "";
}

/* =========================================================
   LOCATION FOR SANKALP — only state + city (no full address)
   ========================================================= */
function extractStateCity(loc){
  if(!loc) return { state:"", city:"" };

  let state = String(loc.state || "").trim();
  let city = String(loc.city || "").trim();

  if(state && city) return { state, city };

  const raw = String(loc.name || "").trim();
  const parts = raw.split(",").map(s => s.trim()).filter(Boolean);

  if(!parts.length) return { state, city };

  if(!city && parts[0]) city = parts[0];

  if(!state && parts.length >= 2){
    const countryWords = [
      "india","भारत","nepal","नेपाल",
      "bhutan","भूटान","bangladesh","बांग्लादेश",
      "pakistan","पाकिस्तान","sri lanka","श्रीलंका",
      "china","चीन"
    ];

    for(let i = parts.length - 1; i >= 0; i--){
      const rawPart = parts[i];
      const p = rawPart.toLowerCase();

      if(countryWords.some(c => p === c || p.includes(c))) continue;
      if(/^\d+$/.test(rawPart.replace(/\s+/g, ""))) continue;

      if(
        /\b(district|tehsil|taluka|taluk|subdistrict|sub-district|mandal|block|pargana)\b/i.test(rawPart) ||
        /(जिला|तहसील|तालुका|मंडल|ब्लॉक|परगना)/.test(rawPart)
      ) continue;

      state = rawPart;
      break;
    }
  }

  return { state, city };
}
   
function formatSankalpLocation(loc){
  if(!loc) return "";

  const { state, city } = extractStateCity(loc);
  const countryCode = String(loc.countryCode || "").toLowerCase();
  const isIndia = countryCode === "in" ||
    /^(india|भारत)$/i.test(String(loc.country || "").trim());

  if(isIndia){
    if(state && city && state === city) return city + "-नगरे";
    if(state && city) return state + "-राज्यान्तर्गते " + city + "-नगरे";
    if(state) return state + "-राज्ये";
    if(city) return city + "-नगरे";
    return "";
  }

  if(state && city && state.toLowerCase() === city.toLowerCase()) return city + "-नगरे";
  if(state && city) return state + "-प्रदेशे " + city + "-नगरे";
  if(state) return state + "-प्रदेशे";
  if(city) return city + "-नगरे";
  return "";
}

function getSankalpGeographyPrefix(loc){
  if(!loc) return "";
  const countryCode = String(loc.countryCode || "").toLowerCase();
  const countryRaw = String(loc.country || "").trim();
  const isIndia = countryCode === "in" || /^(india|भारत)$/i.test(countryRaw);
  if(isIndia) return "जम्बूद्वीपे भरतखण्डे भारतवर्षे आर्यावर्तान्तर्गत पुण्यभूप्रदेशे";

  let countryName = countryRaw;
  if(!countryName && countryCode){
    try{
      countryName = new Intl.DisplayNames(["hi"], {type:"region"}).of(countryCode.toUpperCase()) || "";
    }catch(_){}
  }
  if(!countryName) return "जम्बूद्वीपे";
  return "जम्बूद्वीपे " + countryName + "-देशे";
}

/* =========================================================
   KAAL / PRAHAR FOR SANKALP
   ========================================================= */
function getCurrentKaalPrahar(
  p,
  praharData,
  referenceNow
){
  if(!referenceNow){
    return {
      kaal:"",
      praharName:""
    };
  }

  const sunrise = new Date(p.sunrise);
  const sunset = new Date(p.sunset);
  const now = referenceNow;

  let kaal = "";
  let praharName = "";

  /*
   * दिन के सामान्य संकल्प-काल:
   * दिनमान को पाँच पारंपरिक भागों में देखकर,
   * पहले दो भाग प्रातः, मध्य के दो भाग मध्याह्न,
   * और अंतिम भाग सायं के रूप में दिखाते हैं।
   *
   * यह संकल्प का व्यापक काल-लेबल है; मुहूर्त या
   * संध्या-वंदन की सटीक सीमा का विकल्प नहीं।
   */

  if(now < sunrise){

    const brahmaStart =
      p?.brahmaMuhurta?.start
        ? new Date(p.brahmaMuhurta.start)
        : null;

    if(
      brahmaStart &&
      !Number.isNaN(brahmaStart.getTime()) &&
      now >= brahmaStart
    ){
      kaal = "प्रातः";
    }else{
      kaal = "रात्रि";
    }

  }else if(
    now >= sunrise &&
    now < sunset
  ){

    const dayMs =
      sunset.getTime() -
      sunrise.getTime();

    const oneFifth =
      dayMs / 5;

    const fromSunrise =
      now.getTime() -
      sunrise.getTime();

    /*
     * पञ्चधा दिन-विभाग:
     * प्रातः, सङ्गव, मध्याह्न, अपराह्ण, सायाह्न।
     * प्रत्येक भाग स्थानीय सूर्योदय-सूर्यास्त के दिनमान से निकलेगा।
     */
    if(fromSunrise < 2 * oneFifth){
      /* प्रातः + सङ्गव को संकल्प में एक व्यापक प्रातःकाल रखें। */
      kaal = "प्रातः";
    }else if(fromSunrise < 3 * oneFifth){
      kaal = "मध्याह्न";
    }else{
      /* अपराह्ण + सायाह्न को संकल्प में व्यापक सायंकाल रखें। */
      kaal = "सायं";
    }

  }else{

    /*
     * सूर्यास्त के बाद से अगले सूर्योदय तक
     * रात्रि।
     */
    kaal = "रात्रि";

  }

  /* रात्रि प्रहर वैकल्पिक संदर्भ है; यह काल-लेबल से स्वतंत्र है। */
  if(
    sankalpState.includeNightPrahar &&
    praharData &&
    Array.isArray(praharData.nightPrahar)
  ){
    const nightActive = praharData.nightPrahar.find(pr => pr.isActive);
    const names = ["प्रथम", "द्वितीय", "तृतीय", "चतुर्थ"];
    if(nightActive){
      const idx = praharData.nightPrahar.indexOf(nightActive);
      if(idx >= 0 && idx < names.length){
        praharName = names[idx];
      }
    }
  }

  return {
    kaal,
    praharName
  };
}

/* =========================================================
   SANKALP TYPE — AUTO SANDHYA
   ========================================================= */
function getAutoSandhyaType(
  p = null,
  praharData = null,
  referenceNow = null
){

  const isToday =
    dateInput.value === todayString();

  if(
    !isToday ||
    !p ||
    !referenceNow
  ){
    return null;
  }

  const sunrise = new Date(p.sunrise);
  const sunset = new Date(p.sunset);
  const now = referenceNow;

  if(
    Number.isNaN(sunrise.getTime()) ||
    Number.isNaN(sunset.getTime()) ||
    sunset <= sunrise ||
    Number.isNaN(now.getTime())
  ){
    return null;
  }

  let nightMuhurtaMs = null;
  const night = praharData?.nightPrahar;

  if(
    Array.isArray(night) &&
    night.length === 4 &&
    night[0]?.start &&
    night[3]?.end
  ){
    const nightMs =
      new Date(night[3].end).getTime() -
      new Date(night[0].start).getTime();

    if(Number.isFinite(nightMs) && nightMs > 0){
      nightMuhurtaMs = nightMs / 15;
    }
  }

  const nowMs = now.getTime();
  const sunriseMs = sunrise.getTime();
  const sunsetMs = sunset.getTime();

  /*
   * तुरीय संध्या: निशीथ का आठवाँ रात्रि-मुहूर्त।
   * रात्रि-प्रहरों से वर्तमान रात्रि की वास्तविक सीमा लें।
   */
  if(
    Array.isArray(night) &&
    night.length === 4 &&
    night[0]?.start &&
    night[3]?.end
  ){
    const nightStartMs = new Date(night[0].start).getTime();
    const nightEndMs = new Date(night[3].end).getTime();
    const nightDurationMs = nightEndMs - nightStartMs;

    if(Number.isFinite(nightDurationMs) && nightDurationMs > 0){
      const nightMuhurtaMs = nightDurationMs / 15;
      const nishithaStartMs = nightStartMs + nightMuhurtaMs * 7;
      const nishithaEndMs = nightStartMs + nightMuhurtaMs * 8;

      if(nowMs >= nishithaStartMs && nowMs < nishithaEndMs){
        return "turiya";
      }
    }
  }

  /*
   * केवल चल रही संध्या में स्वतः चयन करें।
   * सभी संध्या-अवधियों के बाहर null लौटाएँ।
   */
  if(nowMs < sunriseMs){
    return (
      nightMuhurtaMs &&
      nowMs >= sunriseMs - nightMuhurtaMs
    ) ? "pratah" : null;
  }

  if(nowMs >= sunsetMs){
    return (
      nightMuhurtaMs &&
      nowMs < sunsetMs + nightMuhurtaMs
    ) ? "sayam" : null;
  }

  const dayMs = sunsetMs - sunriseMs;
  const dayMuhurtaMs = dayMs / 15;
  const dayMidpointMs = sunriseMs + dayMs / 2;
  const madhyahnaStart = dayMidpointMs - dayMuhurtaMs / 2;
  const madhyahnaEnd = dayMidpointMs + dayMuhurtaMs / 2;

  if(nowMs >= madhyahnaStart && nowMs < madhyahnaEnd){
    return "madhyahna";
  }

  return null;
}
/* =========================================================
   SANDHYA STATUS — concise current/next window + shastriya verses
   ========================================================= */
function getSandhyaStatusInfo(p = null, praharData = null, referenceNow = null, nextSunriseValue = null){
  if(!p || !referenceNow || dateInput.value !== todayString()) return null;

  const sunrise = new Date(p.sunrise);
  const sunset = new Date(p.sunset);
  const nowMs = referenceNow.getTime();
  const sunriseMs = sunrise.getTime();
  const sunsetMs = sunset.getTime();
  if(!Number.isFinite(sunriseMs) || !Number.isFinite(sunsetMs) ||
     !Number.isFinite(nowMs) || sunsetMs <= sunriseMs) return null;

  const labels = { pratah:"प्रातः", madhyahna:"मध्याह्न", sayam:"सायं", turiya:"तुरीय" };
  const nextSunrise = nextSunriseValue ? new Date(nextSunriseValue) : null;
  const nextSunriseMs = nextSunrise && Number.isFinite(nextSunrise.getTime())
    ? nextSunrise.getTime() : null;

  let nightMuhurtaMs = null;
  const night = praharData?.nightPrahar;
  let nightStartMs = null;
  let nightEndMs = null;
  if(Array.isArray(night) && night.length === 4 && night[0]?.start && night[3]?.end){
    nightStartMs = new Date(night[0].start).getTime();
    nightEndMs = new Date(night[3].end).getTime();
    const nightMs = nightEndMs - nightStartMs;
    if(Number.isFinite(nightMs) && nightMs > 0) nightMuhurtaMs = nightMs / 15;
  }

  const dayMs = sunsetMs - sunriseMs;
  const dayMuhurtaMs = dayMs / 15;
  const intervals = [
    { type:"pratah", start:sunriseMs - (nightMuhurtaMs || 0), end:sunriseMs },
    { type:"madhyahna", start:sunriseMs + dayMs/2 - dayMuhurtaMs/2,
      end:sunriseMs + dayMs/2 + dayMuhurtaMs/2 },
    ...(nightMuhurtaMs ? [{ type:"sayam", start:sunsetMs, end:sunsetMs + nightMuhurtaMs }] : [])
  ].filter(item => Number.isFinite(item.start) && Number.isFinite(item.end) && item.end > item.start);

  // देव्यथर्वशीर्ष में तुरीय संध्या का समय "निशीथे" कहा गया है।
  // निशीथ को रात्रि के 15 मुहूर्तों में आठवाँ मुहूर्त मानकर
  // उसी पूर्ण खण्ड को स्थानीय रात्रिमान के आधार पर निकालें।
  const turiyaIntervals = [];
  const addTuriyaNishitha = (startMs, endMs) => {
    if(!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return;
    const nightMuhurta = (endMs - startMs) / 15;
    const nishithaStart = startMs + nightMuhurta * 7;
    const nishithaEnd = startMs + nightMuhurta * 8;
    turiyaIntervals.push({
      type:"turiya",
      start:nishithaStart,
      end:nishithaEnd
    });
  };

  // वर्तमान रात्रि: सूर्योदय-पूर्व में पिछला सूर्यास्त से आज का सूर्योदय,
  // अन्यथा आज का सूर्यास्त से अगला सूर्योदय।
  addTuriyaNishitha(nightStartMs, nightEndMs);
  // अगले सूर्यास्त-सूर्योदय की रात्रि भी जोड़ें, ताकि दिन के समय
  // अगली तुरीय संध्या का समय पहले से दिख सके।
  if(nextSunriseMs && nextSunriseMs > sunsetMs){
    addTuriyaNishitha(sunsetMs, nextSunriseMs);
  }

  const uniqueTuriyaIntervals = [...new Map(
    turiyaIntervals.map(item => [`${item.start}:${item.end}`, item])
  ).values()];

  intervals.push(...uniqueTuriyaIntervals);

  // अगली प्रातः संध्या के लिए उपलब्ध अगले सूर्योदय का उपयोग करें।
  if(nightMuhurtaMs && nextSunriseMs && nextSunriseMs > sunsetMs){
    intervals.push({
      type:"pratah",
      start:nextSunriseMs - nightMuhurtaMs,
      end:nextSunriseMs
    });
  }

  const active = intervals
    .filter(item => nowMs >= item.start && nowMs < item.end)
    .sort((a,b) => a.end-b.end)[0];
  if(active){
    return {
      type:active.type, active:true,
      start:new Date(active.start), end:new Date(active.end),
      label:labels[active.type]
    };
  }

  const candidates = intervals
    .filter(item => item.start > nowMs)
    .map(item => ({ type:item.type, start:item.start, end:item.end }))
    .sort((a,b) => a.start-b.start);

  const next = candidates[0];
  return next ? {
    type:next.type, active:false,
    start:new Date(next.start),
    end:next.end ? new Date(next.end) : null,
    label:labels[next.type]
  } : null;
}

function getSandhyaStatusHtml(ctx = null){
  if(!ctx) return "";
  const info = getSandhyaStatusInfo(ctx.panchang, ctx.praharData, ctx.referenceNow, ctx.nextSunrise);
  if(!info) return "";

  const formatter = new Intl.DateTimeFormat("hi-IN", {
    timeZone:selectedLocation?.timeZone || "Asia/Kolkata",
    hour:"2-digit", minute:"2-digit", hour12:false
  });
  const startTime = info.start ? formatter.format(info.start) : "";
  const endTime = info.end ? formatter.format(info.end) : "";
  const status = info.active
    ? `अभी ${info.label} संध्या का समय है — ${startTime} से ${endTime} बजे तक।`
    : info.type === "turiya"
      ? `अगली तुरीय संध्या (निशीथ) ${startTime} से ${endTime} बजे तक।`
      : `अगली संध्या ${info.label} ${startTime} बजे से।`;

  const shlokas = `
    <div style="margin-top:6px;line-height:1.7;">
      <strong>प्रातः संध्या</strong><br/>
      उत्तमा तारकोपेता मध्यमाऽ लुप्ततारका।<br/>
      अधमा सूर्यसहिता प्रातःसन्ध्या त्रिधा मता॥
      <div style="margin:3px 0 8px;padding-left:9px;font-size:12px;line-height:1.6;">
        <strong>संक्षिप्त अर्थ:</strong><br/>
        <strong>उत्तम:</strong> तारे स्पष्ट दिखाई दे रहे हों।<br/>
        <strong>मध्यम:</strong> तारे ओझल हो चुके हों।<br/>
        <strong>अधम:</strong> सूर्य निकल आया हो।
      </div>
      <strong>सायं संध्या</strong><br/>
      उत्तमा सूर्यसहिता मध्यमा लुप्ततारका।<br/>
      अधमा तारकोपेता सायंसन्ध्या त्रिधा मता॥
      <div style="margin:3px 0 0;padding-left:9px;font-size:12px;line-height:1.6;">
        <strong>संक्षिप्त अर्थ:</strong><br/>
        <strong>उत्तम:</strong> सूर्यास्त के समय, जब सूर्य क्षितिज पर हो।<br/>
        <strong>मध्यम:</strong> सूर्यास्त के बाद, जब तारे अभी दिखाई न दिए हों।<br/>
        <strong>अधम:</strong> जब तारे स्पष्ट दिखाई देने लगें।
      </div>
    </div>
    <div style="margin-top:6px;color:#666;font-size:12px;">
      तारे दिखाई देने की वास्तविक स्थिति उपयोगकर्ता स्वयं देखकर तय करे; यह समय-सूचना मात्र है।
    </div>`;

  return `
    <div style="margin-top:8px;padding:7px 9px;border-radius:6px;background:rgba(127,127,127,.08);font-size:13px;line-height:1.5;">
      <div>${status}</div>
      <details class="sandhya-shloka-details" style="margin-top:4px;">
        <summary style="cursor:pointer;display:flex;align-items:center;justify-content:flex-start;gap:6px;list-style:none;">
          <span>शास्त्रीय श्लोक (उत्तम, मध्यम, अधम)</span>
          <span class="sandhya-shloka-chevron" aria-hidden="true" style="display:inline-block;transition:transform .15s ease;">⌄</span>
        </summary>
        ${shlokas}
      </details>
      <style>
        .sandhya-shloka-details summary::-webkit-details-marker{display:none}
        .sandhya-shloka-details[open] .sandhya-shloka-chevron{transform:rotate(180deg)}
      </style>
    </div>`;
}

/* =========================================================
   KARMA PHRASE (WITHOUT final verb & without अहं)
   ========================================================= */
// Named vrata acts are editorial Sanskrit, not claimed as verbatim
// source text. See docs/sankalp-ending-sources.md for scope and evidence.
const SANKALP_VRATA_ACTS = Object.freeze({
  "एकादशी": ["विष्ण्वनुज्ञया", "एकादशीव्रतं"],
  "प्रदोष": ["श्रीशिवप्रीत्यर्थं", "प्रदोषव्रतं"],
  "सोमवार": ["श्रीशिवप्रीत्यर्थं", "सोमवारव्रतं"],
  "संकष्टी चतुर्थी": ["श्रीगणेशप्रीत्यर्थं", "सङ्कष्टचतुर्थीव्रतं"],
  "महाशिवरात्रि": ["श्रीशिवप्रीत्यर्थं", "महाशिवरात्रिव्रतं"]
});
const SANKALP_EKADASHI_MODES = Object.freeze({
  vrat: ["व्रत का सामान्य संकल्प", ""],
  upavas: ["निराहार", "निराहारनियमपूर्वकम्"],
  fruit: ["फलाहार", "फलाहारनियमपूर्वकम्"],
  milk: ["दुग्धाहार", "क्षीराहारनियमपूर्वकम्"],
  water: ["केवल जल", "जलाहारनियमपूर्वकम्"]
});
const SANKALP_PUJA_PURPOSES = Object.freeze({
  "भगवत्प्रीत्यर्थम्":"भगवान की प्रसन्नता",
  "सर्वविघ्ननिवारणपूर्वकं चतुर्विधपुरुषार्थसिद्धये":"बाधा निवारण और चार पुरुषार्थों की सिद्धि",
  "सर्वारिष्टशान्त्यर्थं":"अनिष्टों की शांति",
  "मम दीर्घायुष्यारोग्यप्राप्त्यर्थम्":"स्वास्थ्य और लंबी आयु",
  "धनधान्यसमृद्धिसुखशान्त्यैश्वर्यप्राप्त्यर्थम्":"धन, समृद्धि और सुख-शांति",
  "पुत्रपौत्रादिवंशवृद्ध्यर्थम्":"संतान और वंश वृद्धि",
  "नवग्रहपीडानिवारणपूर्वकं अनुकूलतासिद्धये":"नवग्रह शांति और अनुकूलता"
});
const SANKALP_SANDHYA_ENDINGS = Object.freeze({
  pratah:"प्रातःसन्ध्यामुपासिष्ये",
  madhyahna:"माध्याह्निकसन्ध्यामुपासिष्ये",
  sayam:"सायंसन्ध्यामुपासिष्ये",
  turiya:"तुरीयां सन्ध्यामुपासिष्ये"
});

function formatSankalpEnding(st,phrase,verb){
  if(st.type==="sandhya"||st.type==="custom"&&st.customKarmaMode==="complete")
    return /[।॥.!?]$/u.test(phrase)?phrase:phrase+"।";
  return phrase+" "+verb+"।";
}

const SANKALP_RUDRA_PURPOSES = Object.freeze({
  "आरोग्यप्राप्त्यर्थं":"स्वास्थ्य",
  "सर्वारिष्टशान्त्यर्थं":"अनिष्टों की शांति",
  "मनोऽभीष्टसिद्ध्यर्थं":"इच्छित कार्य की सिद्धि"
});

function getKarmaPhrase(){
  const st = sankalpState;
  const join = (...parts) => parts.filter(Boolean).join(" ");
  const chosen = (value, custom, fallback) => {
    const input = value === "अन्य" ? custom : value;
    return String(input || "").trim() || fallback;
  };

  switch(st.type){
    case "sandhya": {
      const dev=chosen(st.sandhyaDevta,st.sandhyaDevtaCustom,"श्रीपरमेश्वर");
      const ending=Object.hasOwn(SANKALP_SANDHYA_ENDINGS,st.sandhyaType)?SANKALP_SANDHYA_ENDINGS[st.sandhyaType]:"";
      return join("ममोपात्तसमस्तदुरितक्षयद्वारा",dev+"प्रीत्यर्थं",ending||"[संध्या का समय चुनें]");
    }
    case "daan": {
      const dev=chosen(st.daanDevta,st.daanDevtaCustom,"श्रीपरमेश्वर");
      const item=chosen(st.daanItem,st.daanItemCustom,"अन्न");
      return join(dev+"प्रीत्यर्थं",st.daanKamna||"फलाभिसन्धिं विना","यथाशक्ति",
        item+(st.daanItem==="अन्य"?" दानं":"दानं"));
    }
    case "tarpana": {
      if(st.tarpanaType==="bhishma") return "भीष्मपितामहोद्देशेन तर्पणं";
      if(st.tarpanaType==="ekaparvan") return "मम सङ्कल्पितपितॄणां तृप्त्यर्थं पार्वणश्राद्धं";
      if(st.tarpanaType==="अन्य") return String(st.tarpanaTypeCustom||"").trim()||"तर्पणं";
      return "मम पितॄणां तृप्त्यर्थं तिलतर्पणं";
    }
    case "rudrabhishek": {
      const dravya=chosen(st.rudraDravya,st.rudraDravyaCustom,"जल");
      const path=chosen(st.rudraPath,st.rudraPathCustom,"");
      const purpose=st.rudraMode==="sakam"&&Object.hasOwn(SANKALP_RUDRA_PURPOSES,st.rudraPurpose)?st.rudraPurpose:"";
      return join("श्रीसाम्बसदाशिवप्रीत्यर्थं",purpose,"शिवलिङ्गे",dravya+"धारया",path,"रुद्राभिषेकं");
    }
    case "satyanarayan": {
      const story=st.satyaStory==="read"?"तत्कथापाठं च":"तत्कथाश्रवणं च";
      return join("श्रीसत्यनारायणप्रीत्यर्थं",st.satyaMode==="sakam"?"कुटुम्बस्य क्षेमसिद्ध्यर्थं":"",
        "श्रीसत्यनारायणपूजनं",story);
    }
    case "puja": {
      const dev=String(st.pujaDevta||"").trim()||"श्रीपरमेश्वर";
      const primary=Object.hasOwn(SANKALP_PUJA_PURPOSES,st.pujaKamna)?st.pujaKamna:"भगवत्प्रीत्यर्थम्";
      const extra=Array.isArray(st.pujaExtraPurposes)?st.pujaExtraPurposes:[];
      const wishes=[...new Set([primary,...extra])].filter(value=>
        value!=="भगवत्प्रीत्यर्थम्"&&Object.hasOwn(SANKALP_PUJA_PURPOSES,value))
        .map(value=>value.replace(/^मम /u,"").replace(/म्$/u,"ं"));
      return join(dev+"प्रीत्यर्थं",wishes.length?"मम "+wishes.join(" "):"",dev+"पूजनं");
    }
    case "devotion": {
      const dev=String(st.devotionDevta||"").trim()||"श्रीपरमेश्वर";
      return join(dev+"प्रीत्यर्थं",st.devotionAct==="nama"?"नामजपं":"स्तोत्रपाठं");
    }
    case "custom":
      return String(st.customKarmaTail||"").trim()||"[कर्म का संस्कृत वाक्य लिखें]";
    case "vrat": {
      if(Object.hasOwn(SANKALP_VRATA_ACTS,st.vratName)){
        const [purpose,act]=SANKALP_VRATA_ACTS[st.vratName];
        const diet=st.vratName==="एकादशी"&&Object.hasOwn(SANKALP_EKADASHI_MODES,st.vratMode)
          ?SANKALP_EKADASHI_MODES[st.vratMode][1]:"";
        return join(purpose,diet,act);
      }
      const name=String(st.vratNameCustom||"").trim().replace(/व्रत(?:ं|म्)?$/u,"").trim();
      const dev=String(st.vratDevta||"").trim()||"श्रीपरमेश्वर";
      return join(dev+"प्रीत्यर्थं",name?name+"व्रतं":"व्रतं");
    }
  }
}

/* =========================================================
   IDENTITY CONSTRUCTION
   ========================================================= */
function buildYajmanIdentity(){
  const gotra = String(sankalpState.gotra || "").trim();
  const naam = String(sankalpState.naam || "").trim();
  const varna = sankalpState.varna || "";

  const gotraPart = gotra
    ? (gotra + "गोत्रोत्पन्नः")
    : "अमुकगोत्रोत्पन्नः";

  const naamPart = naam || "अमुकः";

  const varnaPart =
    (varna && varna !== "none")
      ? (" " + varna)
      : "";

  return (
    gotraPart +
    " " +
    naamPart +
    varnaPart
  );
}

function buildBrahminIdentity(){
  const bGotra = String(sankalpState.brahminGotra || "").trim();
  const bNaam = String(sankalpState.brahminNaam || "").trim();

  const gotraPart = bGotra
    ? (bGotra + "गोत्रोत्पन्नेन")
    : "अमुकगोत्रोत्पन्नेन";

  const naamPart = bNaam
    ? (bNaam + "शर्मणा")
    : "अमुकशर्मणा";

  return (
    gotraPart +
    " " +
    naamPart +
    " ब्राह्मणेन"
  );
}

/* =========================================================
   SANKALP TEXT BUILDER
   ========================================================= */
function buildSankalpText(){
  if(!currentSankalpContext){
    return "पंचांग की गणना के बाद संकल्प दिखाया जाएगा।";
  }

  const ctx = currentSankalpContext;

  if(
    sankalpState.type === "sandhya" &&
    !["pratah", "madhyahna", "sayam", "turiya"].includes(sankalpState.sandhyaType)
  ){
    return "कृपया संकल्प बनाने के लिए संध्या का समय रेडियो बटन से चुनें।";
  }

  const samvatForm = toSamvatForm(ctx.samvatParts);
  const ayanaForm = toAyanaForm(ctx.ayana);
  const rituForm = toRituForm(ctx.ritu);
  const masaForm = toMasaForm(ctx.masa);
  const pakshaForm = toPakshaForm(ctx.paksha);
  const tithiForm = toTithiForm(ctx.tithi);
  const varaForm = toVaraForm(ctx.vara);
  const nakshatraForm = toNakshatraForm(ctx.nakshatra);
  const yogaForm = toYogaForm(ctx.yoga);
  const karanaForm = toKaranaForm(ctx.karana);
 
const sunRashiForm = getPlanetaryRashiHindi(
  ctx.referenceNow ? ctx.planetaryPositions?.sun : null,
  ctx.panchang?.sunRashi
);

const moonRashiForm = getPlanetaryRashiHindi(
  ctx.referenceNow ? ctx.planetaryPositions?.moon : null,
  ctx.panchang?.moonRashi
);

const suryaSthitiForm =
  sunRashiForm && sunRashiForm !== "—"
    ? `${sunRashiForm}राशिस्थिते सूर्ये`
    : "";

const chandraSthitiForm =
  moonRashiForm && moonRashiForm !== "—"
    ? `${moonRashiForm}राशिस्थिते चन्द्रे`
    : "";

  const locationForm = formatSankalpLocation(ctx.location);

  const kaalPrahar = getCurrentKaalPrahar(
    ctx.panchang,
    ctx.praharData,
    ctx.referenceNow
  );

/*
 * संकल्प का काल-शब्द स्वतंत्र रहेगा। रात्रि-प्रहर केवल अतिरिक्त विवरण है;
 * इसलिए रात्रि में "रात्रिकाले, प्रथमप्रहरे" दोनों आएँगे।
 * संध्या-संकल्प में भी चुने हुए वर्तमान काल का उल्लेख बना रहेगा।
 */
const kaalForm = ({
  "प्रातः": "प्रातःकाले",
  "मध्याह्न": "मध्याह्नकाले",
  "सायं": "सायंकाले",
  "रात्रि": "रात्रिकाले"
}[kaalPrahar.kaal] || "");

const praharForm = kaalPrahar.praharName
  ? (kaalPrahar.praharName + " प्रहरे")
  : "";
  
  const yajmanId = buildYajmanIdentity();
  const karmaPhrase = getKarmaPhrase();

  const parts = [];

  parts.push(
    "श्रीगणपतिर्जयति। श्रीविष्णुर्विष्णुर्विष्णुः। ॐ तत्सत्"
  );

  parts.push(
    "अद्य श्रीमद्भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य श्रीब्रह्मणोऽह्नि द्वितीयपरार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे, अष्टाविंशतितमे कलियुगे, कलिप्रथमचरणे"
  );
  const geographyPrefix = getSankalpGeographyPrefix(ctx.location);
  if(geographyPrefix) parts.push(geographyPrefix);

  if(locationForm) parts.push(locationForm);
  if(samvatForm) parts.push(samvatForm);
  if(ayanaForm) parts.push(ayanaForm);
  if(rituForm) parts.push(rituForm);
  if(masaForm) {
    /* संकल्प में वांछित विस्तृत रूप: "मासानामुत्तमे मासे आश्विनमासे"। */
    parts.push("मासानामुत्तमे मासे " + masaForm);
  }
  if(pakshaForm) parts.push(pakshaForm);
  if(tithiForm) parts.push(tithiForm);
  if(varaForm) parts.push(varaForm);
  if(nakshatraForm) parts.push(nakshatraForm);
  if(yogaForm) parts.push(yogaForm);
  if(karanaForm) parts.push(karanaForm);
if(suryaSthitiForm) parts.push(suryaSthitiForm);
if(chandraSthitiForm) parts.push(chandraSthitiForm);
  if(kaalForm) parts.push(kaalForm);
  if(praharForm) parts.push(praharForm);
  if(tithiForm) parts.push("एवं गुणविशेषणविशिष्टायां शुभपुण्यतिथौ");

  const useAvagraha = ["दासो", "गुप्तो"];
const ahamWord = useAvagraha.includes(sankalpState.varna)
  ? "ऽहं"
  : " अहं";


  const isRestrictedType =
    restrictedSankalpTypes.includes(sankalpState.type);

  let identity = "";

  if(!isRestrictedType && sankalpState.kartaMode === "brahmin"){
    const brahminId = buildBrahminIdentity();
    identity =
      yajmanId +
      ahamWord +
      " " +
      brahminId;
  } else {
    identity =
      yajmanId +
      ahamWord;
  }

  parts.push(identity);

  const verb =
    (!isRestrictedType && sankalpState.kartaMode === "brahmin")
      ? "कारयिष्ये"
      : "करिष्ये";

  const tail = formatSankalpEnding(sankalpState,karmaPhrase,verb);

  return (
    parts.join(", ") +
    " " +
    tail
  );
}

/* =========================================================
   SANKALP CONTROLS — render / update
   ========================================================= */
const restrictedSankalpTypes = ["sandhya", "daan", "tarpana", "vrat"];

function escapeHtmlAttr(s){
  return String(s == null ? "" : s)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}

function sankalpPageLink(){
  const target = new URL("https://ourhindudharm.blogspot.com/p/puja-sankalp.html");
  if(isValidIsoDate(dateInput.value))target.searchParams.set("date",dateInput.value);
  // Carry only public city observers in the URL, never a private GPS position.
  if(canSharePublicPanchang()){
    try{
      const url=new URL(buildPanchangEventUrl(target.href,dateInput.value,{
        latitude:selectedLocation.lat,longitude:selectedLocation.lon,elevation:selectedLocation.elevation,
        elevationStatus:selectedLocation.elevationStatus
      }));
      for(const [key,value] of Object.entries({place:selectedLocation.name,city:selectedLocation.city,state:selectedLocation.state})){
        if(value)url.searchParams.set(key,value);
      }
      if(readPanchangLinkLocation(url.searchParams))return url.href;
    }catch{}
  }
  return target.href;
}

function renderSankalpControls(){
  const container = document.getElementById(
    "sankalpControls"
  );

  if(!container) return;

  const typeLabels = {
    sandhya: "संध्या",
    daan: "दान",
    tarpana: "तर्पण / श्राद्ध",
    rudrabhishek: "रुद्राभिषेक",
    satyanarayan: "सत्यनारायण",
    puja: "सामान्य पूजा",
    vrat: "व्रत",
    devotion: "नामजप / स्तोत्र",
    custom: "अन्य कर्म / कुलाचार"
  };

  const buttonsHtml = Object.keys(typeLabels)
    .map(t => {
      const selected = sankalpState.type === t;
      return `<button type="button" class="sankalp-type-btn${selected ? " active" : ""}" data-type="${t}" aria-pressed="${selected}">${selected ? '<span aria-hidden="true">✓ </span>' : ""}${typeLabels[t]}</button>`;
    })
    .join("");

  const isRestrictedType =
    restrictedSankalpTypes.includes(sankalpState.type);

  if(isRestrictedType){
    sankalpState.kartaMode = "self";
  }

  const kartaToggleHtml = isRestrictedType
    ? `<div class="karta-toggle">
         <label><input type="radio" name="kartaMode" value="self" checked/> स्वयं (करिष्ये)</label>
       </div>`
    : `<div class="karta-toggle">
         <label><input type="radio" name="kartaMode" value="self" ${sankalpState.kartaMode === "self" ? "checked" : ""}/> स्वयं (करिष्ये)</label>
         <label><input type="radio" name="kartaMode" value="brahmin" ${sankalpState.kartaMode === "brahmin" ? "checked" : ""}/> ब्राह्मण द्वारा (कारयिष्ये)</label>
       </div>`;

  container.innerHTML = `
    <div class="sankalp-types">${buttonsHtml}</div>
    <div id="sankalpTypeInputs"></div>
    <div class="sankalp-personal three-col">
      <div class="sp-item">
        <label for="sankalpGotra">गोत्र</label>
        <input id="sankalpGotra" type="text" placeholder="जैसे कश्यप, भारद्वाज" value="${escapeHtmlAttr(sankalpState.gotra)}" autocomplete="off"/>
      </div>
      <div class="sp-item">
        <label for="sankalpNaam">आपका नाम</label>
        <input id="sankalpNaam" type="text" placeholder="जैसे हिमांशु" value="${escapeHtmlAttr(sankalpState.naam)}" autocomplete="off"/>
      </div>
      <div class="sp-item">
        <label for="sankalpVarna">वर्ण</label>
        <select id="sankalpVarna">
          <option value="शर्मा" ${sankalpState.varna === "शर्मा" ? "selected" : ""}>शर्मा (ब्राह्मण)</option>
          <option value="वर्मा" ${sankalpState.varna === "वर्मा" ? "selected" : ""}>वर्मा (क्षत्रिय)</option>
          <option value="गुप्तो" ${sankalpState.varna === "गुप्तो" ? "selected" : ""}>गुप्त (वैश्य)</option>
          <option value="दासो" ${sankalpState.varna === "दासो" ? "selected" : ""}>दास (शूद्र)</option>
          <option value="none" ${sankalpState.varna === "none" ? "selected" : ""}>कुछ न लगायें</option>
        </select>
      </div>
    </div>
    ${kartaToggleHtml}

    <div class="sankalp-night-prahar-toggle"
         style="
           margin-top:10px;
           padding:8px 10px;
           border:1px solid #e2e2e2;
           border-radius:8px;
           background:#fafafa;
         ">

      <label style="
        display:flex;
        align-items:center;
        gap:7px;
        cursor:pointer;
        font-size:13px;
      ">

        <input
          type="checkbox"
          id="sankalpNightPrahar"
          ${sankalpState.includeNightPrahar ? "checked" : ""}
          ${
            currentSankalpContext?.referenceNow &&
            Array.isArray(currentSankalpContext.praharData?.nightPrahar) &&
            currentSankalpContext.praharData.nightPrahar.some(pr => pr.isActive)
              ? ""
              : "disabled"
          }
        />

        <span>
          संकल्प में रात्रि प्रहर जोड़ें
        </span>

      </label>

    </div>

    <div id="brahminFieldsWrap"></div>
  `;

  container
    .querySelectorAll(".sankalp-type-btn")
    .forEach(btn => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.type;

        if(
          !t ||
          t === sankalpState.type
        ) return;

        sankalpState.type = t;

        if(restrictedSankalpTypes.includes(t)){
          sankalpState.kartaMode = "self";
        }

        renderSankalpControls();
        container.querySelector('.sankalp-type-btn[aria-pressed="true"]')?.focus({preventScroll:true});
        updateSankalpText();
      });
    });

  const gotraEl = document.getElementById(
    "sankalpGotra"
  );

  const naamEl = document.getElementById(
    "sankalpNaam"
  );

  const varnaEl = document.getElementById(
    "sankalpVarna"
  );

  if(gotraEl){
    gotraEl.addEventListener(
      "input",
      e => {
        sankalpState.gotra =
          e.target.value;
        updateSankalpText();
      }
    );
  }

  if(naamEl){
    naamEl.addEventListener(
      "input",
      e => {
        sankalpState.naam =
          e.target.value;
        updateSankalpText();
      }
    );
  }

  if(varnaEl){
    varnaEl.addEventListener(
      "change",
      e => {
        sankalpState.varna =
          e.target.value;
        updateSankalpText();
      }
    );
  }
const nightPraharEl = document.getElementById(
  "sankalpNightPrahar"
);

if(nightPraharEl){
  nightPraharEl.addEventListener(
    "change",
    e => {
      sankalpState.includeNightPrahar =
        e.target.checked;

      updateSankalpText();
    }
  );
}
  container
    .querySelectorAll(
      'input[name="kartaMode"]'
    )
    .forEach(r => {
      r.addEventListener("change", e => {
        if(e.target.checked){
          sankalpState.kartaMode =
            e.target.value;

          renderBrahminFields();
          updateSankalpText();
        }
      });
    });

  renderSankalpTypeInputs();
  renderBrahminFields();
}

function renderBrahminFields(){
  const wrap = document.getElementById(
    "brahminFieldsWrap"
  );

  if(!wrap) return;

  if(sankalpState.kartaMode !== "brahmin"){
    wrap.innerHTML = "";
    return;
  }

  wrap.innerHTML = `
    <div class="brahmin-fields">
      <div class="sp-item">
        <label for="sankalpBrahminGotra">ब्राह्मण का गोत्र</label>
        <input id="sankalpBrahminGotra" type="text" placeholder="जैसे कश्यप" value="${escapeHtmlAttr(sankalpState.brahminGotra)}" autocomplete="off"/>
      </div>
      <div class="sp-item">
        <label for="sankalpBrahminNaam">ब्राह्मण का नाम</label>
        <input id="sankalpBrahminNaam" type="text" placeholder="जैसे राम" value="${escapeHtmlAttr(sankalpState.brahminNaam)}" autocomplete="off"/>
      </div>
    </div>
  `;

  const gEl = document.getElementById(
    "sankalpBrahminGotra"
  );

  const nEl = document.getElementById(
    "sankalpBrahminNaam"
  );

  if(gEl){
    gEl.addEventListener("input", e => {
      sankalpState.brahminGotra =
        e.target.value;
      updateSankalpText();
    });
  }

  if(nEl){
    nEl.addEventListener("input", e => {
      sankalpState.brahminNaam =
        e.target.value;
      updateSankalpText();
    });
  }
}

function renderSankalpTypeInputs(){
  const container = document.getElementById(
    "sankalpTypeInputs"
  );

  if(!container) return;

  const st = sankalpState;

  if(st.type === "sandhya"){
    container.innerHTML = `
      <div class="ti-block">
        <label class="ti-label">संध्या का समय</label>
        <div class="radio-row">
          <label><input type="radio" name="sandhyaType" value="pratah" ${st.sandhyaType==="pratah"?"checked":""}/> प्रातः संध्या</label>
          <label><input type="radio" name="sandhyaType" value="madhyahna" ${st.sandhyaType==="madhyahna"?"checked":""}/> मध्याह्न संध्या</label>
          <label><input type="radio" name="sandhyaType" value="sayam" ${st.sandhyaType==="sayam"?"checked":""}/> सायं संध्या</label>
        <label><input type="radio" name="sandhyaType" value="turiya" ${st.sandhyaType==="turiya"?"checked":""}/> तुरीय संध्या (कुलाचार अनुसार)</label>
        </div>
        ${getSandhyaStatusHtml(currentSankalpContext)}
      </div>
      <div class="ti-block">
        <label class="ti-label">देवता</label>
        <select id="sankalpSandhyaDevta">
          <option value="श्रीगायत्री" ${st.sandhyaDevta==="श्रीगायत्री"?"selected":""}>श्रीगायत्री</option>
          <option value="श्रीपरमेश्वर" ${st.sandhyaDevta==="श्रीपरमेश्वर"?"selected":""}>श्रीपरमेश्वर</option>
          <option value="अन्य" ${st.sandhyaDevta==="अन्य"?"selected":""}>अन्य देवता का नाम</option>
        </select>
        ${st.sandhyaDevta==="अन्य" ? `<input type="text" id="sankalpSandhyaDevtaCustom" placeholder="देवता का नाम" value="${escapeHtmlAttr(st.sandhyaDevtaCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
    `;

    container
      .querySelectorAll(
        'input[name="sandhyaType"]'
      )
      .forEach(r => {
        r.addEventListener("change", e => {
          if(e.target.checked){
            st.sandhyaType =
              e.target.value;
            st.sandhyaManualOverride = true;
            updateSankalpText();
          }
        });
      });

    const sd = document.getElementById(
      "sankalpSandhyaDevta"
    );

    if(sd){
      sd.addEventListener("change", e => {
        st.sandhyaDevta =
          e.target.value;
        renderSankalpTypeInputs();
        updateSankalpText();
      });
    }

    const sdc = document.getElementById(
      "sankalpSandhyaDevtaCustom"
    );

    if(sdc){
      sdc.addEventListener("input", e => {
        st.sandhyaDevtaCustom =
          e.target.value;
        updateSankalpText();
      });
    }

  } else if(st.type === "daan"){
    container.innerHTML = `
      <div class="ti-block">
        <label class="ti-label">देवता</label>
        <select id="sankalpDaanDevta">
          <option value="नवग्रह" ${st.daanDevta==="नवग्रह"?"selected":""}>नवग्रह</option>
          <option value="श्रीपरमेश्वर" ${st.daanDevta==="श्रीपरमेश्वर"?"selected":""}>श्रीपरमेश्वर</option>
          <option value="अन्य" ${st.daanDevta==="अन्य"?"selected":""}>अन्य</option>
        </select>
        ${st.daanDevta==="अन्य" ? `<input type="text" id="sankalpDaanDevtaCustom" placeholder="देवता का नाम" value="${escapeHtmlAttr(st.daanDevtaCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
      <div class="ti-block">
        <label class="ti-label" for="sankalpDaanKamna">दान का प्रयोजन</label>
        <select id="sankalpDaanKamna">
          <option value="" ${!st.daanKamna?"selected":""}>फल की अपेक्षा नहीं</option>
          <option value="ग्रहपीड़ानिवारणार्थं" ${st.daanKamna==="ग्रहपीड़ानिवारणार्थं"?"selected":""}>ग्रहपीड़ा की शांति</option>
          <option value="सर्वपापक्षयार्थं" ${st.daanKamna==="सर्वपापक्षयार्थं"?"selected":""}>पापक्षय की कामना</option>
          <option value="अक्षयपुण्यप्राप्तये" ${st.daanKamna==="अक्षयपुण्यप्राप्तये"?"selected":""}>पुण्य की कामना</option>
        </select>
      </div>
      <div class="ti-block">
        <label class="ti-label">दान वस्तु</label>
        <select id="sankalpDaanItem">
          <option value="अन्न" ${st.daanItem==="अन्न"?"selected":""}>अन्न</option>
          <option value="वस्त्र" ${st.daanItem==="वस्त्र"?"selected":""}>वस्त्र</option>
          <option value="गो" ${st.daanItem==="गो"?"selected":""}>गो</option>
          <option value="दीप" ${st.daanItem==="दीप"?"selected":""}>दीप</option>
          <option value="अन्य" ${st.daanItem==="अन्य"?"selected":""}>अन्य सामग्री दक्षिणा आदि </option>
        </select>
        ${st.daanItem==="अन्य" ? `<input type="text" id="sankalpDaanItemCustom" placeholder="दान सामग्री" value="${escapeHtmlAttr(st.daanItemCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
    `;

    const dd = document.getElementById(
      "sankalpDaanDevta"
    );

    if(dd) dd.addEventListener("change", e => {
      st.daanDevta = e.target.value;
      renderSankalpTypeInputs();
      updateSankalpText();
    });

    const ddc = document.getElementById(
      "sankalpDaanDevtaCustom"
    );

    if(ddc) ddc.addEventListener("input", e => {
      st.daanDevtaCustom = e.target.value;
      updateSankalpText();
    });

    const dk = document.getElementById(
      "sankalpDaanKamna"
    );

    if(dk) dk.addEventListener("change", e => {
      st.daanKamna = e.target.value;
      updateSankalpText();
    });

    const di = document.getElementById(
      "sankalpDaanItem"
    );

    if(di) di.addEventListener("change", e => {
      st.daanItem = e.target.value;
      renderSankalpTypeInputs();
      updateSankalpText();
    });

    const dic = document.getElementById(
      "sankalpDaanItemCustom"
    );

    if(dic) dic.addEventListener("input", e => {
      st.daanItemCustom = e.target.value;
      updateSankalpText();
    });

      } else if(st.type === "tarpana"){
    container.innerHTML = `
      <div class="ti-block">
        <label class="ti-label">तर्पण / श्राद्ध प्रकार</label>

        <div class="radio-row">
          <label>
            <input
              type="radio"
              name="tarpanaType"
              value="tilanjali"
              ${st.tarpanaType==="tilanjali"?"checked":""}
            />
            तिलाञ्जलि-तर्पणम्
          </label>

          <label>
            <input
              type="radio"
              name="tarpanaType"
              value="ekaparvan"
              ${st.tarpanaType==="ekaparvan"?"checked":""}
            />
            पार्वण श्राद्ध (कुलविधि अनुसार)
          </label>
          <label><input type="radio" name="tarpanaType" value="bhishma"
            ${st.tarpanaType==="bhishma"?"checked":""}/> भीष्म तर्पण</label>

          <label>
            <input
              type="radio"
              name="tarpanaType"
              value="अन्य"
              ${st.tarpanaType==="अन्य"?"checked":""}
            />
            अन्य
          </label>
        </div>

        ${
          st.tarpanaType === "अन्य"
            ? `
              <input
                type="text"
                id="tarpanaTypeCustom"
                aria-label="कुलाचार का संस्कृत कर्म-वाक्य"
                placeholder="कुलाचार का संस्कृत कर्म-वाक्य"
                value="${escapeHtmlAttr(st.tarpanaTypeCustom || "")}"
                autocomplete="off"
                style="margin-top:6px;"
              />
            `
            : ""
        }
      </div>
    `;

    container
      .querySelectorAll(
        'input[name="tarpanaType"]'
      )
      .forEach(r => {
        r.addEventListener("change", e => {
          if(e.target.checked){
            st.tarpanaType =
              e.target.value;

            renderSankalpTypeInputs();
            updateSankalpText();
          }
        });
      });

    const tc = document.getElementById(
      "tarpanaTypeCustom"
    );

    if(tc){
      tc.addEventListener("input", e => {
        st.tarpanaTypeCustom =
          e.target.value;

        updateSankalpText();
      });
    }

  } else if(st.type === "rudrabhishek"){
    container.innerHTML = `
      <div class="ti-block">
        <span class="ti-label">प्रयोजन</span>
        <div class="radio-row">
          <label><input type="radio" name="rudraMode" value="nishkam" ${st.rudraMode==="nishkam"?"checked":""}/> शिवप्रीति</label>
          <label><input type="radio" name="rudraMode" value="sakam" ${st.rudraMode==="sakam"?"checked":""}/> विशेष कामना</label>
        </div>
        ${st.rudraMode==="sakam"?`<label class="ti-label" for="sankalpRudraPurpose">विशेष कामना</label>
          <select id="sankalpRudraPurpose">${Object.entries(SANKALP_RUDRA_PURPOSES).map(([value,label])=>
            `<option value="${value}" ${value===st.rudraPurpose?"selected":""}>${label}</option>`).join("")}</select>`:""}
      </div>
      <div class="ti-block">
        <label class="ti-label">अभिषेक द्रव्य</label>
        <select id="sankalpRudraDravya">
          <option value="जल" ${st.rudraDravya==="जल"?"selected":""}>जल</option>
          <option value="दुग्ध" ${st.rudraDravya==="दुग्ध"?"selected":""}>दुग्ध</option>
          <option value="पञ्चामृत" ${st.rudraDravya==="पञ्चामृत"?"selected":""}>पञ्चामृत</option>
          <option value="अन्य" ${st.rudraDravya==="अन्य"?"selected":""}>अन्य</option>
        </select>
        ${st.rudraDravya==="अन्य" ? `<input type="text" id="sankalpRudraDravyaCustom" placeholder="द्रव्य" value="${escapeHtmlAttr(st.rudraDravyaCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
      <div class="ti-block">
        <label class="ti-label">पाठ / मंत्र</label>
        <select id="sankalpRudraPath">
          <option value="" ${!st.rudraPath?"selected":""}>पाठ का उल्लेख नहीं</option>
          <option value="पञ्चाक्षरमन्त्रेण" ${st.rudraPath==="पञ्चाक्षरमन्त्रेण"?"selected":""}>शिव पंचाक्षरी</option>
          <option value="महामृत्युञ्जयमन्त्रेण" ${st.rudraPath==="महामृत्युञ्जयमन्त्रेण"?"selected":""}>महामृत्युञ्जय</option>
          <option value="रुद्रसूक्तेन" ${st.rudraPath==="रुद्रसूक्तेन"?"selected":""}>रुद्रसूक्तेन</option>
          <option value="षडङ्गरुद्रेण" ${st.rudraPath==="षडङ्गरुद्रेण"?"selected":""}>षडङ्गरुद्रेण</option>
          <option value="रुद्रैकादशिन्या" ${st.rudraPath==="रुद्रैकादशिन्या"?"selected":""}>रुद्रैकादशिन्या</option>
          <option value="लघुरुद्रेण" ${st.rudraPath==="लघुरुद्रेण"?"selected":""}>लघुरुद्रेण</option>
          <option value="शिवस्तोत्रेण" ${st.rudraPath==="शिवस्तोत्रेण"?"selected":""}>शिवस्तोत्रेण</option>
          <option value="अन्य" ${st.rudraPath==="अन्य"?"selected":""}>अन्य</option>
        </select>
        ${st.rudraPath==="अन्य" ? `<input type="text" id="sankalpRudraPathCustom" placeholder="पाठ/मंत्र" value="${escapeHtmlAttr(st.rudraPathCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
    `;

    container
      .querySelectorAll(
        'input[name="rudraMode"]'
      )
      .forEach(r => {
        r.addEventListener("change", e => {
          if(e.target.checked){
            st.rudraMode = e.target.value;
            renderSankalpTypeInputs();
            container.querySelector('input[name="rudraMode"]:checked')?.focus({preventScroll:true});
            updateSankalpText();
          }
        });
      });

    document.getElementById("sankalpRudraPurpose")?.addEventListener("change",e=>{
      st.rudraPurpose=e.target.value;
      updateSankalpText();
    });

    const rd = document.getElementById(
      "sankalpRudraDravya"
    );

    if(rd) rd.addEventListener("change", e => {
      st.rudraDravya = e.target.value;
      renderSankalpTypeInputs();
      updateSankalpText();
    });

    const rdc = document.getElementById(
      "sankalpRudraDravyaCustom"
    );

    if(rdc) rdc.addEventListener("input", e => {
      st.rudraDravyaCustom = e.target.value;
      updateSankalpText();
    });

    const rp = document.getElementById(
      "sankalpRudraPath"
    );

    if(rp) rp.addEventListener("change", e => {
      st.rudraPath = e.target.value;
      renderSankalpTypeInputs();
      updateSankalpText();
    });

    const rpc = document.getElementById(
      "sankalpRudraPathCustom"
    );

    if(rpc) rpc.addEventListener("input", e => {
      st.rudraPathCustom = e.target.value;
      updateSankalpText();
    });

  } else if(st.type === "satyanarayan"){
    container.innerHTML = `
      <div class="ti-block">
        <span class="ti-label">प्रयोजन</span>
        <div class="radio-row">
          <label><input type="radio" name="satyaMode" value="nishkam" ${st.satyaMode==="nishkam"?"checked":""}/> भगवान की प्रसन्नता</label>
          <label><input type="radio" name="satyaMode" value="sakam" ${st.satyaMode==="sakam"?"checked":""}/> परिवार के कल्याण की कामना</label>
        </div>
      </div>
      <div class="ti-block">
        <label class="ti-label" for="sankalpSatyaStory">कथा</label>
        <select id="sankalpSatyaStory">
          <option value="listen" ${st.satyaStory==="listen"?"selected":""}>कथा सुनना</option>
          <option value="read" ${st.satyaStory==="read"?"selected":""}>स्वयं कथा का पाठ</option>
        </select>
      </div>
    `;

    container
      .querySelectorAll(
        'input[name="satyaMode"]'
      )
      .forEach(r => {
        r.addEventListener("change", e => {
          if(e.target.checked){
            st.satyaMode = e.target.value;
            updateSankalpText();
          }
        });
      });

    document.getElementById("sankalpSatyaStory")?.addEventListener("change",e=>{
      st.satyaStory=e.target.value;
      updateSankalpText();
    });
  } else if(st.type === "puja"){
    container.innerHTML = `
      <div class="ti-block">
        <label class="ti-label" for="sankalpPujaDevta">देवता का नाम</label>
        <input type="text" id="sankalpPujaDevta" placeholder="जैसे गणेश, शिव, दुर्गा, लक्ष्मी" value="${escapeHtmlAttr(st.pujaDevta)}" autocomplete="off"/>
      </div>
      <div class="ti-block">
        <label class="ti-label" for="sankalpPujaKamna">कामना</label>
        <select id="sankalpPujaKamna">
          ${Object.entries(SANKALP_PUJA_PURPOSES).map(([value,label])=>
            `<option value="${value}" ${st.pujaKamna===value?"selected":""}>${label}</option>`).join("")}
        </select>
        <details style="margin-top:8px;" ${st.pujaExtraPurposes.length?"open":""}>
          <summary>और कामनाएँ जोड़ें</summary>
          <div class="radio-row">
            ${Object.entries(SANKALP_PUJA_PURPOSES).filter(([value])=>value!=="भगवत्प्रीत्यर्थम्").map(([value,label])=>
              `<label><input type="checkbox" name="pujaExtraPurpose" value="${value}"
                ${st.pujaExtraPurposes.includes(value)?"checked":""}/> ${label}</label>`).join("")}
          </div>
        </details>
      </div>
    `;

    const pd = document.getElementById(
      "sankalpPujaDevta"
    );

    if(pd) pd.addEventListener("input", e => {
      st.pujaDevta = e.target.value;
      updateSankalpText();
    });

    const pk = document.getElementById(
      "sankalpPujaKamna"
    );

    if(pk) pk.addEventListener("change", e => {
      st.pujaKamna = e.target.value;
      updateSankalpText();
    });
    container.querySelectorAll('input[name="pujaExtraPurpose"]').forEach(box=>{
      box.addEventListener("change",()=>{
        st.pujaExtraPurposes=[...container.querySelectorAll('input[name="pujaExtraPurpose"]:checked')].map(input=>input.value);
        updateSankalpText();
      });
    });

  } else if(st.type === "vrat"){
    container.innerHTML = `
      <div class="ti-block">
        <label class="ti-label" for="sankalpVratName">व्रत का नाम</label>
        <select id="sankalpVratName">
          ${[...Object.keys(SANKALP_VRATA_ACTS),"अन्य"].map(name=>
            `<option value="${name}" ${name===st.vratName?"selected":""}>${name}</option>`).join("")}
        </select>
        ${st.vratName==="अन्य" ? `<input type="text" id="sankalpVratNameCustom" aria-label="अन्य व्रत का नाम" placeholder="व्रत का नाम" value="${escapeHtmlAttr(st.vratNameCustom)}" autocomplete="off" style="margin-top:6px;"/>` : ""}
      </div>
      ${st.vratName==="एकादशी"?`<div class="ti-block">
        <label class="ti-label" for="sankalpEkadashiMode">आपका आहार-नियम (वैकल्पिक)</label>
        <select id="sankalpEkadashiMode">${Object.entries(SANKALP_EKADASHI_MODES).map(([mode,[label]])=>
          `<option value="${mode}" ${mode===st.vratMode?"selected":""}>${label}</option>`).join("")}</select>
        <small>वही नियम चुनें जिसका पालन करेंगे। व्रत-तिथि और पारण पंचांग में अलग देखें।</small>
      </div>`:""}
      ${st.vratName==="अन्य"?`<div class="ti-block">
        <label class="ti-label" for="sankalpVratDevta">देवता का नाम</label>
        <input type="text" id="sankalpVratDevta" placeholder="जैसे विष्णु, शिव, गणेश" value="${escapeHtmlAttr(st.vratDevta)}" autocomplete="off"/>
      </div>`:""}
    `;
    document.getElementById("sankalpEkadashiMode")?.addEventListener("change",e=>{
      st.vratMode=e.target.value;
      updateSankalpText();
    });

    const vn = document.getElementById(
      "sankalpVratName"
    );

    if(vn) vn.addEventListener("change", e => {
      st.vratName = e.target.value;
      renderSankalpTypeInputs();
      document.getElementById("sankalpVratName")?.focus({preventScroll:true});
      updateSankalpText();
    });

    const vnc = document.getElementById(
      "sankalpVratNameCustom"
    );

    if(vnc) vnc.addEventListener("input", e => {
      st.vratNameCustom = e.target.value;
      updateSankalpText();
    });

    const vd = document.getElementById(
      "sankalpVratDevta"
    );

    if(vd) vd.addEventListener("input", e => {
      st.vratDevta = e.target.value;
      updateSankalpText();
    });
  } else if(st.type==="devotion"){
    container.innerHTML=`
      <div class="ti-block">
        <label class="ti-label" for="sankalpDevotionAct">कर्म</label>
        <select id="sankalpDevotionAct">
          <option value="stotra" ${st.devotionAct==="stotra"?"selected":""}>स्तोत्र-पाठ</option>
          <option value="nama" ${st.devotionAct==="nama"?"selected":""}>भगवन्नाम-जप</option>
        </select>
      </div>
      <div class="ti-block">
        <label class="ti-label" for="sankalpDevotionDevta">देवता का नाम</label>
        <input type="text" id="sankalpDevotionDevta" value="${escapeHtmlAttr(st.devotionDevta)}" autocomplete="off"/>
      </div>`;
    document.getElementById("sankalpDevotionAct")?.addEventListener("change",e=>{
      st.devotionAct=e.target.value;updateSankalpText();
    });
    document.getElementById("sankalpDevotionDevta")?.addEventListener("input",e=>{
      st.devotionDevta=e.target.value;updateSankalpText();
    });
  } else if(st.type==="custom"){
    container.innerHTML=`
      <div class="ti-block">
        <label class="ti-label" for="sankalpCustomKarmaMode">अंतिम वाक्य कैसे जोड़ें?</label>
        <select id="sankalpCustomKarmaMode">
          <option value="phrase" ${st.customKarmaMode==="phrase"?"selected":""}>केवल कर्मपद; क्रिया जोड़ें</option>
          <option value="complete" ${st.customKarmaMode==="complete"?"selected":""}>पूरा अंतिम वाक्य; क्रिया न जोड़ें</option>
        </select>
      </div>
      <div class="ti-block">
        <label class="ti-label" for="sankalpCustomKarmaTail">अपने कुलाचार का संस्कृत पाठ</label>
        <textarea id="sankalpCustomKarmaTail" rows="2" autocomplete="off" style="box-sizing:border-box;width:100%;">${escapeHtmlAttr(st.customKarmaTail)}</textarea>
      </div>`;
    document.getElementById("sankalpCustomKarmaMode")?.addEventListener("change",e=>{
      st.customKarmaMode=e.target.value;updateSankalpText();
    });
    document.getElementById("sankalpCustomKarmaTail")?.addEventListener("input",e=>{
      st.customKarmaTail=e.target.value;updateSankalpText();
    });
  }
}

function decodeHtmlEntities(str){
  if(str == null) return "";
  return String(str);
}

function updateSankalpText(){
  const el = document.getElementById(
    "sankalpText"
  );

  if(!el) return;
  el.textContent = decodeHtmlEntities(buildSankalpText());
}

/* =========================================================
   PANCHANG CALCULATE
   ========================================================= */
let specialPunyaKaalMonthRequest=0;
const specialPunyaKaalMonthCache=new Map();
const specialPunyaKaalApprovalPromise=import("./special-punya-kaal-public-approval.mjs");
function specialPunyaKaalTime(value){
  return new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date(value));
}
function specialPunyaKaalDateTime(value){
  return new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date(value));
}
// Both GitHub Pages and Blogger direct readers to the canonical Blogger page.
function specialPunyaKaalMonthUrl(year,month,event){
  const varuniType=event?.ruleProfile==="chaitra-krishna-trayodashi-shatabhisha"?({"वारुणी योग":"varuni","महावारुणी योग":"mahavaruni","महामहावारुणी योग":"mahamahavaruni"})[event.labels?.[0]]:null;
  const url=new URL(event?.isMahapata||varuniType
    ?"https://ourhindudharm.blogspot.com/p/shubh-muhurat.html"
    :"https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html");
  url.searchParams.set("year",String(year));
  url.searchParams.set("month",String(month).padStart(2,"0"));
  if((event?.isMahapata||varuniType)&&/^\d{4}-\d{2}-\d{2}$/.test(event.date)&&["vyatipata-mahapat","vaidhriti-mahapat","varuni","mahavaruni","mahamahavaruni"].includes(varuniType||event.type)){
    // The approved monthly register owns the event by its sparsha date.
    url.searchParams.set("year",event.date.slice(0,4));
    url.searchParams.set("month",event.date.slice(5,7));
    url.searchParams.set("specialFocus",event.date);
    url.searchParams.set("specialType",varuniType||event.type);
  }
  url.hash="special-punya-kaal";
  return url.href;
}
function syncSpecialPunyaKaalLinks(grid){
  const upcoming=grid.querySelector(".upcoming-mahapata-card a");
  for(const link of grid.querySelectorAll(".special-punya-kaal-card a")){
    link.hidden=Boolean(upcoming&&upcoming.href===link.href);
  }
}
async function appendSpecialPunyaKaalMonthLink(dateString,request){
  const resultGrid=result.querySelector(".grid");
  const isPithoragarh = selectedLocation && selectedLocation.elevationStatus !== "unknown" &&
    Math.abs(Number(selectedLocation.lat) - 29.5828) < 0.02 &&
    Math.abs(Number(selectedLocation.lon) - 80.2182) < 0.02 &&
    Math.abs(Number(selectedLocation.elevation) - 1650) < 100;
  if(!selectedLocation||selectedLocation.timeZone!=="Asia/Kolkata"||!resultGrid||!isValidIsoDate(dateString)||request!==specialPunyaKaalMonthRequest)return;
  const year=Number(dateString.slice(0,4)),month=Number(dateString.slice(5,7));
  const location={lat:selectedLocation.lat,lon:selectedLocation.lon,elevation:selectedLocation.elevation};
  const key=[year,month,location.lat.toFixed(5),location.lon.toFixed(5),location.elevation].join(":");
  try{
    // Mahapata is geocentric. Only the existing local Varuni scan is limited to Pithoragarh.
    const publicApproval=await specialPunyaKaalApprovalPromise;
    if(request!==specialPunyaKaalMonthRequest||!resultGrid.isConnected||dateInput.value!==dateString)return;
    let calculation=isPithoragarh?specialPunyaKaalMonthCache.get(key):Promise.resolve(null);
    if(isPithoragarh&&!calculation&&publicApproval.mayHaveApprovedLocalPunyaKaal(year,month)){
      calculation=Promise.all([import("./special-punya-kaal-runtime.mjs"),specialPunyaKaalApprovalPromise]).then(([module])=>{
        const observer=new Observer(location.lat,location.lon,location.elevation);
        return module.calculateSpecialPunyaKaalMonth({
          year,month,observer,getPanchangam,
          timezoneOffsetMinutes:330,calendarType:"purnimanta"
        });
      }).catch(error=>{
        if(specialPunyaKaalMonthCache.get(key)===calculation)specialPunyaKaalMonthCache.delete(key);
        throw error;
      });
      specialPunyaKaalMonthCache.set(key,calculation);
      if(specialPunyaKaalMonthCache.size>12){
        specialPunyaKaalMonthCache.delete(specialPunyaKaalMonthCache.keys().next().value);
      }
    }
    // A local calculation failure must not hide approved geocentric intervals.
    calculation??=Promise.resolve(null);
    const [resultData,approval]=await Promise.all([calculation.catch(()=>null),specialPunyaKaalApprovalPromise]);
    if(request!==specialPunyaKaalMonthRequest||!resultGrid.isConnected||dateInput.value!==dateString)return;
    const events=approval.publicSpecialPunyaKaalMonth(resultData,year,month);
    const selectedDayStart=Date.parse(dateString+"T00:00:00+05:30");
    const selectedDayEnd=selectedDayStart+86400000;
    const todays=events.filter(item=>Date.parse(item.endTime)>selectedDayStart&&Date.parse(item.startTime)<selectedDayEnd);
    const visible=todays.filter(item=>!item.isMahapata||dateString!==todayString());
    // Today's Mahapata is handled by the upcoming/active card. Never render
    // a second empty month-only card when there are no other actual events.
    if(!visible.length)return;
    const card=document.createElement("section");card.className="card full special-punya-kaal-card";card.dataset.ohdCard="special-punya-kaal";
    const heading=document.createElement("div");heading.className="label";heading.textContent="विशेष साधना काल एवं पुण्यकाल";card.appendChild(heading);
    visible.forEach(item=>{
      const detail=document.createElement("div");detail.className="value";
      const name=document.createElement("strong");name.textContent=item.labels[0];detail.appendChild(name);
      detail.appendChild(document.createElement("br"));
      const times=item.isMahapata
        ? "स्पर्श "+specialPunyaKaalDateTime(item.startTime)+" · मोक्ष "+specialPunyaKaalDateTime(item.endTime)
        : "संयोग : "+specialPunyaKaalDateTime(item.startTime)+" – "+specialPunyaKaalDateTime(item.endTime);
      detail.appendChild(document.createTextNode(times));
      if(item.isMahapata){
        const warning=document.createElement("div");warning.className="special-kaal-guidance";
        warning.textContent="इस काल में मांगलिक कार्य वर्जित";detail.appendChild(warning);
      }
      card.appendChild(detail);
    });
    const link=document.createElement("a");
    link.href=specialPunyaKaalMonthUrl(year,month,visible.find(item=>item.isMahapata)||visible[0]);
    if(visible.every(item=>!item.isMahapata&&item.ruleProfile!=="chaitra-krishna-trayodashi-shatabhisha")){
      const target=visible[0];
      const url=new URL(specialPunyaKaalMonthUrl(target.date.slice(0,4),target.date.slice(5,7)));
      url.searchParams.set("focus",target.date);
      url.searchParams.set("focusTitle",target.labels[0]);
      url.hash="events";
      link.href=url.href;
    }
    link.textContent=visible.some(item=>item.isMahapata)?"महापात पुण्यकाल देखें →":"विशेष पुण्यकाल देखें →";
    card.appendChild(link);
    insertDailyCard(resultGrid,card);
    syncSpecialPunyaKaalLinks(resultGrid);
  }catch(error){
    // Missing, incomplete or unapproved calculations must not create a public link.
  }
}
let upcomingMahapataTimer = null;
let specialPunyaKaalObserver=null;
function cancelSpecialPunyaKaalWork(){
  ++specialPunyaKaalMonthRequest;
  if(specialPunyaKaalObserver){specialPunyaKaalObserver.disconnect();specialPunyaKaalObserver=null;}
  if(upcomingMahapataTimer!==null){clearTimeout(upcomingMahapataTimer);upcomingMahapataTimer=null;}
}
function scheduleUpcomingMahapata(dateString, request, resultGrid){
  if(upcomingMahapataTimer!==null){clearTimeout(upcomingMahapataTimer);upcomingMahapataTimer=null;}
  const current=()=>request===specialPunyaKaalMonthRequest&&resultGrid.isConnected&&
    dateInput.value===dateString&&selectedLocation?.timeZone==="Asia/Kolkata"&&dateString===todayString();
  if(!current())return;
  const card=document.createElement("section");
  card.className="card full upcoming-mahapata-card";
  card.dataset.ohdCard="upcoming-mahapata";
  // Attach only after an approved event is found; no empty card on an empty register.
  card.hidden=true;
  const render=async()=>{
    if(!current()){card.remove();syncSpecialPunyaKaalLinks(resultGrid);return;}
    try{
      const approval=await specialPunyaKaalApprovalPromise;
      if(!current()){card.remove();syncSpecialPunyaKaalLinks(resultGrid);return;}
      const now=Date.now();
      const event=approval.nextApprovedMahapata(now);
      if(!event){card.remove();card.replaceChildren();syncSpecialPunyaKaalLinks(resultGrid);return;}
      const heading=document.createElement("div");heading.className="label";
      heading.textContent=event.phase==="active"?"अभी महापात पुण्यकाल":event.phase==="today"?"आज महापात पुण्यकाल":"आगामी महापात पुण्यकाल";
      const name=document.createElement("strong");name.textContent=event.labels[0];
      const date=document.createElement("div");date.className="value";
      date.textContent=new Intl.DateTimeFormat("hi-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(event.startTime));
      const times=document.createElement("div");times.className="value";
      times.textContent="स्पर्श "+specialPunyaKaalDateTime(event.startTime)+" · मोक्ष "+specialPunyaKaalDateTime(event.endTime);
      const guidance=document.createElement("div");
      guidance.textContent="मंत्र-जप, साधना एवं देवोपासना के लिए विशेष पुण्यकाल। इस अवधि में मांगलिक कार्य वर्जित।";
      const link=document.createElement("a");
      // An active window may have begun in the previous month; link to the month displaying it today.
      const linkDate=event.phase==="active"?dateString:event.date;
      link.href=specialPunyaKaalMonthUrl(linkDate.slice(0,4),linkDate.slice(5,7),event);
      link.textContent="समय एवं धार्मिक महत्त्व देखें →";
      card.replaceChildren(heading,name,date,times,guidance,link);card.hidden=false;
      if(!card.isConnected)insertDailyCard(resultGrid,card);
      syncSpecialPunyaKaalLinks(resultGrid);
      const midnight=Date.parse(dateString+"T00:00:00+05:30")+86400000;
      upcomingMahapataTimer=setTimeout(render,Math.max(50,Math.min(event.nextTransition,midnight)-now+25));
    }catch(error){card.remove();card.replaceChildren();syncSpecialPunyaKaalLinks(resultGrid);}
  };
  void render();
}

function scheduleSpecialPunyaKaalMonthLink(dateString){
  const resultGrid=result.querySelector(".grid");
  if(!resultGrid||!isValidIsoDate(dateString)||!selectedLocation)return;
  cancelSpecialPunyaKaalWork();
  const request=specialPunyaKaalMonthRequest;
  scheduleUpcomingMahapata(dateString,request,resultGrid);
  const sentinel=document.createElement("div");
  sentinel.className="special-punya-kaal-sentinel";
  sentinel.style.cssText="grid-column:1/-1;height:1px";
  sentinel.dataset.ohdCard="special-sentinel";
  insertDailyCard(resultGrid,sentinel);
  const run=()=>{
    if(request!==specialPunyaKaalMonthRequest||!resultGrid.isConnected)return;
    appendSpecialPunyaKaalMonthLink(dateString,request);
  };
  if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        observer.disconnect();
        if(observer!==specialPunyaKaalObserver)return;
        specialPunyaKaalObserver=null;
        run();
      }
    },{rootMargin:"450px 0px"});
    specialPunyaKaalObserver=observer;
    observer.observe(sentinel);
  }else{
    run();
  }
}

let upcomingSankrantiRequest=0;
const sankrantiCatalogCache=new Map();
function dailySunRashiIndex(p){
  const sun=p&&p.planetaryPositions&&p.planetaryPositions.sun;
  let raw=sun&&(sun.rashiName??sun.signName??sun.rashi??sun.rashiIndex??sun.sign);
  if(raw&&typeof raw==="object")raw=raw.index??raw.number??raw.value??raw.name??raw.label;
  if(typeof raw==="number"&&Number.isInteger(raw)&&raw>=0&&raw<=11)return raw;
  const name=String(raw??"").normalize("NFC").toLocaleLowerCase("hi");
  const names=[[/mesha|मेष|aries/,0],[/vrishabha|वृषभ|taurus/,1],[/mithuna|मिथुन|gemini/,2],
    [/karka|कर्क|cancer/,3],[/simha|सिंह|leo/,4],[/kanya|कन्या|virgo/,5],
    [/tula|तुला|libra/,6],[/vrishchika|वृश्चिक|scorpio/,7],[/dhanu|धनु|sagittarius/,8],
    [/makara|मकर|capricorn/,9],[/kumbha|कुम्भ|कुंभ|aquarius/,10],[/meena|मीन|pisces/,11]];
  for(const [pattern,index] of names)if(pattern.test(name))return index;
  return null;
}
const sankrantiRashiNames=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुम्भ","मीन"];
function sankrantiTargetRashi(title){
  const value=String(title||"").normalize("NFC");
  const names=[/मेष/,/वृषभ/,/मिथुन/,/कर्क/,/सिंह/,/कन्या/,/तुला/,/वृश्चिक/,/धनु/,/मकर/,/कुम्भ|कुंभ/,/मीन/];
  return names.findIndex(pattern=>pattern.test(value));
}
function sankrantiMonthKey(dateString,offset){
  const [year,month]=dateString.split("-").map(Number);
  const date=new Date(Date.UTC(year,month-1+offset,1));
  return date.getUTCFullYear()+"-"+String(date.getUTCMonth()+1).padStart(2,"0");
}
async function loadSankrantiMonth(key){
  if(!sankrantiCatalogCache.has(key)){
    const request=fetch(new URL("./data/festivals/"+key+".json",import.meta.url),{cache:"force-cache"})
      .then(response=>{if(!response.ok)throw new Error("Sankranti catalogue HTTP "+response.status);return response.json();})
      .catch(error=>{sankrantiCatalogCache.delete(key);throw error;});
    sankrantiCatalogCache.set(key,request);
  }
  return sankrantiCatalogCache.get(key);
}
function formatSankrantiDate(dateString,timeZone){
  const date=zonedDateTimeToUtc(dateString,12,0,timeZone);
  return new Intl.DateTimeFormat("hi-IN",{timeZone,day:"numeric",month:"long",year:"numeric"}).format(date);
}
async function calculateSankrantiDetails(event,dateString,observer,location,output,request){
  output.textContent="सूर्य के राशि-प्रवेश और पुण्यकाल की गणना की जा रही है…";
  try{
    const timeZone=location.timeZone||"Asia/Kolkata";
    const targetSign=sankrantiTargetRashi(event.title);
    if(targetSign<0)throw new Error("संक्रान्ति की राशि का नाम उपलब्ध नहीं है");
    const dayStart=zonedDateTimeToUtc(event.date,0,0,timeZone).getTime();
    const start=dayStart-36*60*60*1000,end=dayStart+36*60*60*1000;
    const signAt=milliseconds=>{
      const instant=new Date(milliseconds);
      const offset=getTimeZoneOffsetForLocalDay(instant,timeZone);
      const sample=PanchangLibrary.getPanchangam(instant,observer,{timezoneOffset:offset,calendarType:"purnimanta"});
      return dailySunRashiIndex(sample);
    };
    const first=signAt(start),last=signAt(end);
    if(first===null||last!==targetSign||first===targetSign)throw new Error("इस संक्रान्ति का राशि-प्रवेश समय उपलब्ध नहीं हो सका");
    let left=start,right=end;
    while(right-left>30000){
      const middle=Math.floor((left+right)/2);
      const sign=signAt(middle);
      if(sign===null)throw new Error("राशि-प्रवेश की गणना अधूरी रही");
      if(sign===targetSign)right=middle;else left=middle;
    }
    const ingress=new Date(right);
    const ingressDate=getIsoDateInTimeZone(ingress,timeZone);
    const nextDate=addIsoCalendarDays(ingressDate,1);
    const noon=zonedDateTimeToUtc(ingressDate,12,0,timeZone);
    const nextNoon=zonedDateTimeToUtc(nextDate,12,0,timeZone);
    const offset=getTimeZoneOffsetForLocalDay(noon,timeZone);
    const nextOffset=getTimeZoneOffsetForLocalDay(nextNoon,timeZone);
    const p=PanchangLibrary.getPanchangam(noon,observer,{timezoneOffset:offset,calendarType:"purnimanta"});
    const nextPanchang=PanchangLibrary.getPanchangam(nextNoon,observer,{timezoneOffset:nextOffset,calendarType:"purnimanta"});
    const module=await import("./festival-muhurta.js");
    if(request!==upcomingSankrantiRequest||!output.isConnected)return;
    const context=module.getFestivalMuhurtaContext(p,nextPanchang,noon,location,null,timeZone);
    context.sankrantiMoment=ingress;
    context.sankrantiRashiIndex=targetSign;
    const resultData=module.getFestivalMuhurta({muhurtaRule:"sankranti-punya-kala"},context);
    if(!resultData||resultData.status!=="calculated"||!Array.isArray(resultData.windows)||!resultData.windows.length)
      throw new Error("इस स्थान के लिए पुण्यकाल की गणना उपलब्ध नहीं है");
    output.replaceChildren();
    const addRow=(label,value)=>{
      const row=document.createElement("div");row.style.cssText="display:flex;justify-content:space-between;gap:12px;margin:7px 0;line-height:1.55;";
      const strong=document.createElement("b");strong.textContent=label;
      const span=document.createElement("span");span.textContent=value;span.style.textAlign="right";
      row.append(strong,span);output.appendChild(row);
    };
    addRow("संक्रान्ति का प्रकार",resultData.sankrantiType||"");
    addRow("प्रवेश करने वाली राशि",sankrantiRashiNames[targetSign]);
    addRow("सूर्य का राशि-प्रवेश",module.formatFestivalMuhurtaTime(ingress,timeZone));
    addRow("संक्रमण का समय",resultData.ingressPeriod||"");
    addRow("पुण्यकाल का गणना-विधान",resultData.ghatiDescription||"");
    if(targetSign===9)addRow("अयन परिवर्तन","उत्तरायण प्रारम्भ");
    if(targetSign===3)addRow("अयन परिवर्तन","दक्षिणायन प्रारम्भ");
    if(ingressDate!==event.date)addRow("राशि-प्रवेश की स्थानीय तिथि",formatSankrantiDate(ingressDate,timeZone));
    addRow("तुलसी-दल चयन","संक्रान्ति पर तुलसी न तोड़ें।");
    addRow("बिल्वपत्र चयन","संक्रान्ति पर बिल्वपत्र न तोड़ें।");
    resultData.windows.forEach(item=>addRow(item.label||"पुण्यकाल",
      module.formatFestivalMuhurtaTime(item.start,timeZone)+" – "+module.formatFestivalMuhurtaTime(item.end,timeZone)));
    const punyaGuidance=document.createElement("div");
    punyaGuidance.style.cssText="margin-top:12px;line-height:1.65;";
    const addGuidance=(label,value)=>{
      const paragraph=document.createElement("p");paragraph.style.cssText="margin:6px 0;";
      const strong=document.createElement("b");strong.textContent=label;
      paragraph.append(strong,document.createTextNode(value));punyaGuidance.appendChild(paragraph);
    };
    addGuidance("पुण्यकाल में करणीय कर्म: ","स्नान, सूर्य को अर्घ्य, यथाशक्ति दान, देवपूजन, मन्त्र-जप, ध्यान, हवन तथा पितृ-तर्पण करें। श्राद्ध के अधिकारी पिण्डरहित श्राद्ध करें। किसी भी देवी-देवता की स्तोत्रात्मक उपासना भी कर सकते हैं।");
    addGuidance("संक्रान्ति के दिन वर्जित: ","तैल-मर्दन, मांस-सेवन और मैथुन।");
    output.appendChild(punyaGuidance);
    const locationLine=document.createElement("p");locationLine.style.cssText="font-size:12px;color:#66513e;margin:10px 0 0;";
    locationLine.textContent="स्थान: "+(location.name||"चुना हुआ स्थान")+" · समय स्थानीय है। पुण्यकाल की घटी स्थानीय दिनमान के अनुसार निर्धारित है।";
    output.appendChild(locationLine);
    const sourceLine=document.createElement("p");sourceLine.style.cssText="font-size:12px;color:#66513e;margin:8px 0 0;line-height:1.5;";
    sourceLine.textContent="शास्त्रीय संदर्भ: धर्मसिन्धु, प्रथम परिच्छेद (संक्रान्ति-निर्णय); विष्णुपुराण 3.11.39–42, 118–120; निर्णयसिन्धु, तृतीय परिच्छेद, तुलसीग्रहणम्; लिङ्गपुराण।";
    output.appendChild(sourceLine);
  }catch(error){
    if(request===upcomingSankrantiRequest&&output.isConnected){
      output.textContent=error?.message||"विस्तृत गणना उपलब्ध नहीं हो सकी।";
    }
  }
}
async function scheduleUpcomingSankrantiCard(dateString,observer){
  const request=++upcomingSankrantiRequest;
  const grid=result.querySelector(".grid");
  if(!grid||!selectedLocation||!dateString)return;
  try{
    const keys=[sankrantiMonthKey(dateString,0),sankrantiMonthKey(dateString,1)];
    const monthResults=await Promise.allSettled(keys.map(loadSankrantiMonth));
    const catalogues=monthResults.filter(item=>item.status==="fulfilled").map(item=>item.value);
    if(request!==upcomingSankrantiRequest||!grid.isConnected||dateInput.value!==dateString)return;
    const events=catalogues.flatMap(catalog=>catalog?.status==="approved"&&Array.isArray(catalog.events)?catalog.events:[])
      .filter(item=>item&&item.reviewStatus==="approved"&&/(?:संक्रांति|संक्रान्ति|सङ्क्रान्ति)/.test(String(item.category||"")+" "+String(item.title||""))&&
        /^\d{4}-\d{2}-\d{2}$/.test(item.date||"")&&item.date>=dateString&&sankrantiTargetRashi(item.title)>=0)
      .sort((a,b)=>a.date.localeCompare(b.date));
    const event=events[0];
    if(!event)return;
    const card=document.createElement("section");
    card.className="card full sankranti-upcoming-card";
    card.dataset.ohdCard="sankranti-upcoming";
    const heading=document.createElement("div");heading.className="label";
    heading.textContent=event.date===dateString?"🌞 "+event.title:"🌞 आगामी संक्रान्ति";
    const name=document.createElement("div");name.style.cssText="font-size:14px;font-weight:700;margin-top:5px;color:#63320f;";
    name.textContent=event.title;
    const date=document.createElement("div");date.style.cssText="font-size:13px;margin-top:3px;";
    date.textContent=formatSankrantiDate(event.date,selectedLocation.timeZone||"Asia/Kolkata");
    const button=document.createElement("button");button.type="button";
    button.textContent="📖";
    button.setAttribute("aria-label","पंचांग ज्ञान");
    button.title="पंचांग ज्ञान";
    button.setAttribute("aria-haspopup","dialog");
    button.style.cssText="margin-top:9px;min-height:40px;padding:7px 12px;border:1px solid #d6b47c;border-radius:8px;background:#fff9ed;color:#7a2500;font:inherit;font-weight:600;cursor:pointer;";
    button.addEventListener("click",()=>{
      if(document.getElementById("ohd-sankranti-gyan"))return;
      const dialog=document.createElement("dialog");dialog.id="ohd-sankranti-gyan";
      dialog.setAttribute("aria-labelledby","ohd-sankranti-gyan-title");
      dialog.style.cssText="box-sizing:border-box;width:min(100%,520px);max-width:calc(100% - 16px);max-height:82vh;max-height:82dvh;margin:auto auto 0;padding:16px;border:1px solid #d6b47c;border-radius:16px 16px 0 0;background:#fff9ed;color:#3b2415;overflow:auto;overscroll-behavior:contain;font:15px/1.65 Arial,sans-serif;z-index:2147483647;";
      const header=document.createElement("div");header.style.cssText="display:flex;justify-content:space-between;align-items:center;gap:12px;";
      const heading=document.createElement("div");
      const brand=document.createElement("div");brand.textContent="OurHinduDharm";
      brand.setAttribute("data-ohd-gyan-brand","");
      brand.style.cssText="font-size:12px;font-weight:700;color:#986225;line-height:1.4;letter-spacing:.15px;margin-bottom:3px;";
      const title=document.createElement("h2");title.id="ohd-sankranti-gyan-title";title.textContent="📖 पंचांग ज्ञान";
      title.style.cssText="margin:0;color:#7a2500;font-size:19px;";
      heading.append(brand,title);
      const close=document.createElement("button");close.type="button";close.textContent="बंद करें";
      close.style.cssText="min-height:44px;padding:6px 10px;border:1px solid #d6b47c;border-radius:8px;background:#fff;color:#7a2500;cursor:pointer;font:inherit;";
      const subtitle=document.createElement("h3");subtitle.textContent=event.title+" — "+formatSankrantiDate(event.date,selectedLocation.timeZone||"Asia/Kolkata");
      subtitle.style.cssText="margin:12px 0 8px;font-size:16px;color:#7a2500;";
      const output=document.createElement("div");output.textContent="गणना शुरू की जा रही है…";
      const previousOverflow=document.body.style.overflow;
      const cleanup=()=>{dialog.remove();document.body.style.overflow=previousOverflow;if(button.isConnected)button.focus({preventScroll:true});};
      header.append(heading,close);dialog.append(header,subtitle,output);document.body.appendChild(dialog);
      dialog.addEventListener("close",cleanup,{once:true});close.addEventListener("click",()=>dialog.close());
      dialog.addEventListener("click",event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
      try{dialog.showModal();document.body.style.overflow="hidden";close.focus();}catch(error){cleanup();return;}
      calculateSankrantiDetails(event,dateString,observer,selectedLocation,output,request);
    });
    card.append(heading,name,date,button);
    if(request===upcomingSankrantiRequest&&grid.isConnected&&dateInput.value===dateString)insertDailyCard(grid,card);
  }catch(error){
    console.warn("Upcoming Sankranti card unavailable:",error);
  }
}

function calculatePanchang(){
  stopLiveTimePeriods();
  cancelSpecialPunyaKaalWork();
  const __ohdPerfEnabled = new URLSearchParams(window.location.search).get("perf") === "1";
  const __ohdPerfStart = performance.now();
  const __ohdPerfCalls = [];
  const __ohdTimedPanchang = (label, ...args) => {
    const started = performance.now();
    const value = getPanchangam(...args);
    if (__ohdPerfEnabled) __ohdPerfCalls.push({
      operation: label,
      milliseconds: Number((performance.now() - started).toFixed(2))
    });
    return value;
  };

  if (!isValidIsoDate(dateInput.value)) {
    result.textContent = "कृपया सही तारीख चुनें।";
    return;
  }
  if(!selectedLocation){
    result.innerHTML =
      `<div class="loading">पहले अपना शहर चुनें।</div>`;
    return;
  }

  result.innerHTML =
    `<div class="loading">🕉️ पंचांग की गणना हो रही है...</div>`;

  try{
    const observer = new Observer(
      selectedLocation.lat,
      selectedLocation.lon,
      selectedLocation.elevation
    );

    const timeZone = selectedLocation.timeZone;
    const date = zonedDateTimeToUtc(dateInput.value, 12, 0, timeZone);
    const dateTimezoneOffset = getTimeZoneOffsetForLocalDay(date, timeZone);
    const p = __ohdTimedPanchang("selected date",
      date, observer,
      { timezoneOffset:dateTimezoneOffset, calendarType:"purnimanta" }
    );

    const referenceNow = (
      dateInput.value === todayString()
    )
      ? new Date()
      : null;

    // आज के संकल्प में सूर्य-चन्द्र की राशि वास्तविक संकल्प-समय पर लें।
    let sankalpRashiPanchang = p;
    if(referenceNow){
      try{
        sankalpRashiPanchang = __ohdTimedPanchang("current-time sankalp", 
          referenceNow,
          observer,
          { timezoneOffset:getTimeZoneOffsetForLocalDay(referenceNow, timeZone), calendarType:"purnimanta" }
        );
      }catch(e){
        console.warn("Sankalp-time Rashi calculation failed:", e);
      }
    }
let nextSunrise = null;
let nextMoonset = null;
let nextPanchang = null;

try{
  const nextDate = zonedDateTimeToUtc(addIsoCalendarDays(dateInput.value, 1), 12, 0, timeZone);
      nextPanchang = __ohdTimedPanchang("next date",
        nextDate, observer,
        { timezoneOffset:getTimeZoneOffsetForLocalDay(nextDate, timeZone), calendarType:"purnimanta" }
      );

      if(
  nextPanchang &&
  nextPanchang.sunrise
){
  nextSunrise =
    nextPanchang.sunrise;
}

if(
  !p.moonset &&
  nextPanchang &&
  nextPanchang.moonset &&
  nextPanchang.moonset <= nextSunrise
){
  nextMoonset =
    nextPanchang.moonset;
}
    }catch(e){
      console.warn(
        "Next sunrise calculation failed:",
        e
      );
    }

let previousSunset = null;
let previousSunrise = null;
let previousPanchang = null

try{

  const previousDate = zonedDateTimeToUtc(addIsoCalendarDays(dateInput.value, -1), 12, 0, timeZone);
  previousPanchang =
    __ohdTimedPanchang("previous date",
      previousDate, observer,
      { timezoneOffset:getTimeZoneOffsetForLocalDay(previousDate, timeZone), calendarType:"purnimanta" }
    );

  if(
    previousPanchang &&
    previousPanchang.sunset
  ){
    previousSunset =
      previousPanchang.sunset;
  }

  if(
    previousPanchang &&
    previousPanchang.sunrise
  ){
    previousSunrise =
      previousPanchang.sunrise;
  }

}catch(e){

  console.warn(
    "Previous sunrise/sunset calculation failed:",
    e
  );
}

    
window.__panchangTest = p;
window.__previousSunset =
  previousSunset;
window.__previousSunrise =
  previousSunrise;

displayPanchang(
  p,
  nextSunrise,
  previousSunset,
  previousSunrise,
  referenceNow,
  nextMoonset,
  previousPanchang,
  sankalpRashiPanchang,
  nextPanchang
);
    scheduleUpcomingSankrantiCard(dateInput.value,observer);

    if (__ohdPerfEnabled) {
      const report = {
        label: "Main date calculation",
        date: dateInput.value,
        totalMilliseconds: Number((performance.now() - __ohdPerfStart).toFixed(2)),
        panchangCalls: __ohdPerfCalls
      };
      console.info("[OHD performance] Main date calculation", report);
      let panel = document.getElementById("ohd-perf-panel");
      if (!panel) {
        panel = document.createElement("pre");
        panel.id = "ohd-perf-panel";
        panel.setAttribute("aria-label", "OHD performance diagnostics");
        panel.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;max-height:42vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:12px;border:2px solid #555;border-radius:8px;background:#fff;color:#111;font:12px/1.45 monospace;box-shadow:0 2px 16px #0005";
        document.body.appendChild(panel);
      }
      panel.textContent += (panel.textContent ? "\n\n" : "") +
        "[OHD performance] Main date calculation\n" + JSON.stringify(report, null, 2);
    }

  }catch(error){
    console.error(error);

    result.innerHTML = `
      <div class="error">
        ❌ पंचांग की गणना नहीं हो सकी।
        <br><br>
        <small>${escapeHtmlAttr(error.message || error)}</small>
      </div>
    `;
  }
}

/* =========================================================
   DISPLAY PANCHANG
   ========================================================= */
function displayPanchang(
  p,
  nextSunrise,
  previousSunset,
  previousSunrise,
  referenceNow,
  nextMoonset,
  previousPanchang,
  sankalpRashiPanchang,
  nextPanchang
){
  const timeZone = selectedLocation?.timeZone || "Asia/Kolkata";
  const date = zonedDateTimeToUtc(dateInput.value, 12, 0, timeZone);
  const dateText = new Intl.DateTimeFormat("hi-IN", {
    timeZone, weekday:"long", year:"numeric", month:"long", day:"numeric"
  }).format(date);
  const selectedDateObj = new Date(dateInput.value + "T12:00:00Z");
  const selectedWeekday = selectedDateObj.getUTCDay();
  const isWednesday = selectedWeekday === 3;

  const paksha = getSimpleHindi(
    p.paksha,
    pakshaHindi
  );

  const tithi = getTithiName(p.tithi);

  /* ---- TASK 2 FIX: use getMasaHindi for adhika + case-insensitive ---- */
  const masa = getMasaHindi(p.masa);

  const nakshatra =
    getNakshatraName(p.nakshatra);
  const sunNakshatraCharan = [
    "प्रथम चरण", "द्वितीय चरण", "तृतीय चरण", "चतुर्थ चरण"
  ][Number(p.sunNakshatra?.pada) - 1] || "";

  const yoga = getYogaName(p.yoga);

  const rituBySunRashi = {
    11: "वसंत ऋतु", 0: "वसंत ऋतु",
    1: "ग्रीष्म ऋतु", 2: "ग्रीष्म ऋतु",
    3: "वर्षा ऋतु", 4: "वर्षा ऋतु",
    5: "शरद ऋतु", 6: "शरद ऋतु",
    7: "हेमंत ऋतु", 8: "हेमंत ऋतु",
    9: "शिशिर ऋतु", 10: "शिशिर ऋतु"
  };

  const ritu =
    rituBySunRashi[
      p.sunRashi?.index
    ] || "—";

  const ayana = getSimpleHindi(
    p.ayana,
    ayanaHindi
  );

  const samvat = getSamvat(p, dateInput.value, nextSunrise);
  const samvatParts = getSamvatParts(p, dateInput.value, nextSunrise);
  const chaitradiEras = getChaitradiEraDetails(samvatParts.year);

  let primaryKarana = "";

  if(
    p.karanas &&
    Array.isArray(p.karanas) &&
    p.karanas.length > 0
  ){
    const k0 = p.karanas[0];

    primaryKarana =
      karanaHindi[k0.name] ||
      k0.name ||
      "";
  }

  const bhadra = getBhadraDetails(
  p,
  referenceNow,
  nextSunrise,
  previousSunset,
  previousPanchang,
  nextPanchang
);

window.__bhadraTest = bhadra;

  const prahar = getPraharDetails(
  p,
  nextSunrise,
  previousSunset,
  referenceNow
);
  
if(
  referenceNow &&
  dateInput.value === todayString() &&
  !sankalpState.sandhyaManualOverride
){
  sankalpState.sandhyaType =
    getAutoSandhyaType(
      p,
      prahar,
      referenceNow
    );
}

const specialKaal = getSpecialKaalDetails(
  p,
  nextSunrise
);

const yatraShoola =
  getYatraShoolaDetails(
    p,
    nextSunrise,
    referenceNow,
    previousPanchang
  );

const ghatiPal = getGhatiPal(
  p,
  nextSunrise,
  previousSunrise,
  referenceNow
);

  const isPreSunriseToday = !!(
    referenceNow &&
    dateInput.value === todayString() &&
    referenceNow < new Date(p.sunrise)
  );

  const sankalpElements = getActiveSankalpElements(
    p,
    previousPanchang,
    referenceNow,
    isPreSunriseToday
  );

  const timePeriodContext = createTimePeriodContext(p, previousPanchang, dateInput.value, selectedLocation, referenceNow);

  const bhadraSuggestion =
  getBhadraSuggestion(
    bhadra,
    referenceNow
  );
  
  /*
   * Sankalp का वर्तमान वार सूर्योदय-से-सूर्योदय
   * परंपरा के अनुसार लें। दैनिक Panchang के p.vara
   * को स्वयं नहीं बदलते; केवल आज सूर्योदय से पहले
   * वर्तमान Sankalp के लिए पिछले पंचांग का वार लें।
   */
  const vara = getVara(
    isPreSunriseToday && previousPanchang
      ? previousPanchang
      : p
  );

  /* Store context for Sankalp */
  currentSankalpContext = {
    samvatParts: isPreSunriseToday && previousPanchang
      ? getSamvatParts(previousPanchang, addIsoCalendarDays(dateInput.value, -1), p.sunrise)
      : samvatParts,
    ayana: ayana,
    ritu: ritu,
    masa: masa,
    paksha: sankalpElements?.paksha || paksha,
    tithi: sankalpElements?.tithi || tithi,
    vara: vara,
    nakshatra: sankalpElements?.nakshatra || nakshatra,
    yoga: sankalpElements?.yoga || yoga,
    karana: sankalpElements?.karana || primaryKarana,
    location: selectedLocation,
    panchang: p,
    nextSunrise: nextSunrise,
    planetaryPositions: sankalpRashiPanchang?.planetaryPositions || null,
    praharData: prahar,
    referenceNow: referenceNow
  };

  let nextTithi = null;
  let nextNakshatra = null;
  let nextYoga = null;

  try{
    let tithiVal = p.tithi;

    if(
      typeof tithiVal === "object" &&
      tithiVal !== null
    ){
      tithiVal =
        tithiVal.index ??
        tithiVal.number ??
        tithiVal.value ??
        tithiVal.name;
    }

    if(typeof tithiVal === "number"){
      const len = tithiHindi.length;

      if(
        tithiVal >= 0 &&
        tithiVal < len
      ){
        const nextIdx =
          (tithiVal + 1) % len;
        nextTithi =
          tithiHindi[nextIdx];
      }
    }
  }catch(e){}

  try{
    let nakVal = p.nakshatra;

    if(
      typeof nakVal === "object" &&
      nakVal !== null
    ){
      nakVal =
        nakVal.index ??
        nakVal.number ??
        nakVal.value ??
        nakVal.name;
    }

    if(typeof nakVal === "number"){
      const len = nakshatraHindi.length;

      if(
        nakVal >= 0 &&
        nakVal < len
      ){
        const nextIdx =
          (nakVal + 1) % len;
        nextNakshatra =
          nakshatraHindi[nextIdx];
      }
    }
  }catch(e){}

  try{
    let yogaVal = p.yoga;

    if(
      typeof yogaVal === "object" &&
      yogaVal !== null
    ){
      yogaVal =
        yogaVal.index ??
        yogaVal.number ??
        yogaVal.value ??
        yogaVal.name;
    }

    if(typeof yogaVal === "number"){
      const len = yogaHindi.length;

      if(
        yogaVal >= 0 &&
        yogaVal < len
      ){
        const nextIdx =
          (yogaVal + 1) % len;
        nextYoga =
          yogaHindi[nextIdx];
      }
    }
  }catch(e){}

   let bhadraStatus = "नहीं";

  if(bhadra.available){

    /*
     * आज की तारीख:
     * वर्तमान समय के आधार पर live status।
     */
    if(referenceNow){

      if(bhadra.isActive){
        bhadraStatus = "चल रही है";
      }
      else if(
        referenceNow < bhadra.start
      ){
        bhadraStatus = "आगामी";
      }
      else{
        bhadraStatus = "समाप्त";
      }

    }

    /*
     * पुरानी/भविष्य की चयनित तारीख:
     * वर्तमान समय से तुलना नहीं।
     */
    else{

      bhadraStatus = "उपलब्ध";

    }

  }
  /*
   * कालशूल UI data
   */
  const kalaShoola =
    yatraShoola.kalaShoola;

  const activeKalaSegment =
    kalaShoola.activeSegment;

  const upcomingKalaShoola =
    kalaShoola.upcoming;

  const selectedDateKalaShoola =
    kalaShoola.blockedPeriods || [];
   const formatKalaShoolaUpcomingDate = (date) => {
  if (!date || !referenceNow) return "";

  const timeZone = selectedLocation?.timeZone || "Asia/Kolkata";
  const sameDate =
    getIsoDateInTimeZone(date, timeZone) === getIsoDateInTimeZone(referenceNow, timeZone);

  if (sameDate) {
    return "आज";
  }

  return new Intl.DateTimeFormat("hi-IN", {
    timeZone:selectedLocation?.timeZone || "Asia/Kolkata",
    day:"numeric", month:"long"
  }).format(date);
};
  let ghatiHtml = "";

  if(
    ghatiPal.ghati !== null &&
    ghatiPal.pal !== null
  ){
    ghatiHtml = `<div style="font-size:13px;color:#555;margin-bottom:10px;">
      <div>🕰️ वैदिक घड़ी (सूर्योदय से): <b>${ghatiPal.ghati} घटी ${ghatiPal.pal} पल</b></div>
      <div style="font-size:11px;color:#777;margin-top:3px;">1 घटी = 24 मिनट · 1 पल = 24 सेकंड · 60 घटी = 1 अहोरात्र</div>
    </div>`;
  }else{
    ghatiHtml = `<div style="font-size:13px;color:#999;margin-bottom:10px;">
      🕰️ वैदिक घड़ी — वर्तमान समय उपलब्ध नहीं
    </div>`;
  }

 let praharHtml = `<div class="prahar-groups">`;

const praharNames = [
  "प्रथम",
  "द्वितीय",
  "तृतीय",
  "चतुर्थ"
];

/* केवल रात्रि के प्रहर */

praharHtml += `
  <div class="prahar-group">
    <div class="prahar-grid">
`;

prahar.nightPrahar.forEach(
  (pItem,i) => {

    const activeClass =
      pItem.isActive
        ? "active"
        : "";

    praharHtml += `
      <div class="prahar-item ${activeClass}">
        <div class="p-name">
          ${praharNames[i]} प्रहर
        </div>

        <div class="p-time">
          ${formatTime(pItem.start)}
          -
          ${formatTime(pItem.end)}
        </div>
      </div>
    `;
  }
);

praharHtml += `
    </div>
  </div>
</div>
`;

 const bhadraDisplay = bhadra.available
  ? bhadraDisplayState(bhadra.displayPeriods,referenceNow)
  : {icon:"⚪",state:"unknown"};
 let bhadraPartsHtml = "";
 if(bhadra.available && bhadra.parts){
  const periodLabel={relief:"भद्रा-दोष का परिहार",avoid:"भद्रा-दोष का काल",unknown:"दोष-परिहार अनिर्धारित"};
  const periodColor={relief:"#188038",avoid:"#b71c1c",unknown:"#777"};
  const periodIcon={relief:"🟢",avoid:"🔴",unknown:"⚪"};
  const interval=(start,end)=>{
    const zone=selectedLocation?.timeZone || "Asia/Kolkata";
    const dateKey=value=>getIsoDateInTimeZone(value,zone);
    return dateKey(start)!==dateKey(end)
      ? formatDateTimeHindi(start)+" से "+formatDateTimeHindi(end)+" तक"
      : formatTimeRange(start,end);
  };
  const bhadraPakshaLabel=bhadra.pakshaKey==="Shukla"?"शुक्ल पक्ष":bhadra.pakshaKey==="Krishna"?"कृष्ण पक्ष":"";
  const bhadraTithiName=Number.isInteger(bhadra.tithiIndex)?(tithiHindi[bhadra.tithiIndex]||"—"):"—";
  bhadraPartsHtml = `
    <div class="time-row"><b>विष्टि / भद्रा काल</b><span>${interval(bhadra.start,bhadra.end)}</span></div>
    <div class="time-row"><b>सम्बद्ध तिथि</b><span>${bhadraPakshaLabel?bhadraPakshaLabel+" ":""}${bhadraTithiName} — ${bhadra.bhadraHalf||"अर्ध उपलब्ध नहीं"}</span></div>
    ${bhadra.tithiStart&&bhadra.tithiEnd?`<div class="time-row"><b>सम्पूर्ण तिथि</b><span>${interval(bhadra.tithiStart,bhadra.tithiEnd)}</span></div>`:""}
    <div class="time-row"><b>चन्द्र-निवास क्रम</b><span>${bhadra.niwas||"उपलब्ध नहीं"}</span></div>`;
  for(const residence of bhadra.residences){
    const residenceRashi=rashiHindi[residence.rashiIndex]||"राशि अज्ञात";
    const residencePhal=residence.niwas==="स्वर्ग"
      ?"इस मत में भद्रा का फल स्वर्ग से सम्बद्ध है; इसे पृथ्वी के हर शुभ कर्म की स्वतः अनुमति न समझें।"
      :residence.niwas==="पाताल"
        ?"इस मत में फल पाताल से सम्बद्ध है; परम्परागत व्याख्या में धनागम का उल्लेख है। यह सभी कर्मों की स्वतः अनुमति नहीं।"
        :"मृत्युलोक पृथ्वी से सम्बद्ध है; सामान्य शुभ एवं मांगलिक आरम्भ में भद्रा-त्याग का विचार किया जाता है।";
    bhadraPartsHtml+=`<div class="time-row"><b>चन्द्र राशि / निवास</b><span>${residenceRashi} — ${residence.niwas} · ${interval(residence.start,residence.end)}</span></div><div style="font-size:12px;line-height:1.5;margin:-3px 0 7px 0;">फल-विचार: ${residencePhal}</div>`;
  }
  for(const period of bhadra.displayPeriods){
    const reason=period.reason==="day-night"
      ? (bhadra.bhadraHalf==="उत्तरार्ध"?"उत्तरार्ध की भद्रा दिन में":"पूर्वार्ध की भद्रा रात्रि में")
      : period.state==="relief"?"स्वर्ग/पाताल निवास के अनुसार पृथ्वी पर सामान्य भद्रा-दोष नहीं":period.state==="unknown"?"सूर्योदय-सूर्यास्त अथवा चन्द्र-निवास का पर्याप्त गणितीय आधार उपलब्ध नहीं; इस खण्ड पर एकतरफा निर्णय नहीं दिया गया।":"मृत्युलोक निवास; सामान्य मांगलिक कार्यों में त्याज्य";
    bhadraPartsHtml += `
      <div style="margin:8px 0;padding:8px 10px;border-left:3px solid ${periodColor[period.state]};border-radius:4px;font-size:13px;line-height:1.55;">
        <b style="color:${periodColor[period.state]}">${periodIcon[period.state]} ${periodLabel[period.state]}</b>
        <div>${interval(period.start,period.end)}</div><div>${reason}।</div>
      </div>`;
  }
  if(bhadra.pariharaText){
    bhadraPartsHtml+=`<div style="margin:8px 0;padding:9px 10px;border-left:3px solid #a36a1a;border-radius:4px;font-size:13px;line-height:1.6;"><b>दिन-रात्रि परिहार-विचार:</b> ${bhadra.pariharaText} यह दैनिक पंचांग का परिहार-संकेत है; इसे हर कर्म का स्वतः स्वीकृत मुहूर्त न मानें।</div>`;
  }
  if(bhadraSuggestion){
    const cls=bhadraSuggestion.type==="avoid"?"bhadra-suggestion avoid":"bhadra-suggestion";
    bhadraPartsHtml+=`<div class="${cls}">💡 ${bhadraSuggestion.text}</div>`;
  }
  // Display each limb's sourced fruit separately from its interval's parihara state.
  let detailsHtml='<div style="font-weight:600;margin-bottom:7px;">भद्रा के छह अंग — समय-विभाग एवं परम्परागत फल</div><div style="font-size:11px;color:#777;margin-bottom:6px;">📖 ३०-नाड़ी अनुपात: काश्यप-वचन की पीयूषधारा व्याख्या, मुहूर्तचिन्तामणि १.४४ · अंग-नाम/फल: नारदपुराण ५६.२२१–२२३</div><div class="bhadra-parts">';
  for(const part of bhadra.parts){
    const segments=bhadraPartDisplaySegments(part,bhadra.displayPeriods);
    for(const segment of segments){
      const active=!!(referenceNow&&referenceNow>=segment.start&&referenceNow<segment.end);
      const adverse=segment.state==="avoid";
      const effect=getPartEffect(part.name);
      const bg=active?(adverse?"#c62828":segment.state==="relief"?"#188038":"#666"):"";
      const color=active?"#fff":"inherit";
      detailsHtml+=`<div class="bhadra-part" style="display:block;margin-bottom:7px;padding:7px 9px;${bg?"background:"+bg+";":""}color:${color};">
        <div><b style="color:${color}">${part.name}</b> (${part.nadi}/३० नाड़ी) — ${interval(segment.start,segment.end)}</div>
        ${effect?`<div style="margin-top:4px;font-size:11px;line-height:1.5;color:${active?"#fff":"inherit"};">📜 परम्परागत अंग-फल: ${effect.text}</div>`:""}
        <div style="font-size:11px;margin-top:3px;">${periodIcon[segment.state]} ${periodLabel[segment.state]}</div>
      </div>`;
    }
  }
  detailsHtml+='</div><div style="font-weight:600;margin:10px 0 6px;">रत्नमाला की तिथि-प्रहर मुख-पुच्छ सारणी</div><div style="font-size:11px;color:#777;margin-bottom:6px;">📖 मुहूर्तचिन्तामणि १.४३–४४; पीयूषधारा, निर्णयसागर १९४५, मुद्रित पृ. ३६–३७</div><div style="font-size:12px;line-height:1.55;margin-bottom:6px;">प्रहर १ से तिथि के आरम्भ पर गिने जाते हैं। मुख नामित प्रहर की पहली ५ घटी और पुच्छ नामित प्रहर की अन्तिम ३ घटी है।</div>';
  if(bhadra.mukhaPrahar)detailsHtml+=`<div class="time-row"><b>भद्रा मुख</b><span>तिथि का ${bhadra.mukhaPrahar}वाँ प्रहर — पहली ५ घटी</span></div>`;
  if(bhadra.pucchaPrahar)detailsHtml+=`<div class="time-row"><b>भद्रा पुच्छ</b><span>तिथि का ${bhadra.pucchaPrahar}वाँ प्रहर — अन्तिम ३ घटी</span></div>`;
  if(!bhadra.mukhaPrahar||!bhadra.pucchaPrahar)detailsHtml+='<div style="font-size:12px;">यह सम्बद्ध तिथि मुहूर्तचिन्तामणि की आठ भद्रा-तिथियों में नहीं है अथवा पूर्ण तिथि-सीमा उपलब्ध नहीं है; इसलिए प्रहर-संख्या निर्धारित नहीं की गई।</div>';
  detailsHtml+='<div style="font-size:12px;line-height:1.6;margin-top:8px;padding:8px;border-radius:6px;background:rgba(128,128,128,.07);">निर्णयसागर १९४५, पीयूषधारा, मुद्रित पृ. ३६–३७ में प्रत्येक भद्रा-तिथि के लिए मुख-प्रहर की आरम्भिक ५ घटी और पुच्छ-प्रहर की अन्तिम ३ घटी कही गई हैं। टीका करण को आधी तिथि बताकर प्रहर-क्रम तिथि के आरम्भ से समझाती है; अतः पूरी तिथि में आठ प्रहरों का क्रम है। परन्तु इन पृष्ठों में वास्तविक छोटी-बड़ी तिथि के अनुसार मुख की ५ और पुच्छ की ३ घटी को किस अनुपात से बदलना है, यह स्पष्ट नहीं है। इसलिए अनुमानित घड़ी-समय नहीं दिखाए जाते। पूर्ण नामित पुच्छ की अन्तिम ३ घटी को “समस्तकार्येषु” शुभ कहा गया है; आंशिक overlap का निर्णय स्पष्ट नहीं है। नारदपुराण का ३०-नाड़ी अंग-विभाग अलग पद्धति है।</div>';
  bhadraPartsHtml+=`<details open style="margin-top:10px;">
    <summary style="cursor:pointer;font-weight:600;">भद्रा अंग, मुख एवं पुच्छ का विवरण</summary>
    <div style="margin-top:8px;">${detailsHtml}</div>
  </details>
  <div style="font-size:12px;color:#777;margin-top:9px;">📖 परिहार एवं निवास — मुहूर्त चिन्तामणि ४४–४५</div>`;
 }else{
  bhadraPartsHtml='<div style="font-size:13px;color:#777;">भद्रा नहीं है</div>';
 }

  let abhijitDisplay = "";

  if(
    isWednesday &&
    p.abhijitMuhurta
  ){
    abhijitDisplay = `⚪ अभिजीत मुहूर्त — आज मान्य नहीं <br>
      <span style="font-size:12px;color:#999;">
        बुधवार होने के कारण इस कालखण्ड में राहुकाल पड़ने से आज अभिजीत मुहूर्त का शुभ प्रयोग मान्य नहीं।
      </span>`;
  }
  else if(
    p.abhijitMuhurta?.start &&
    p.abhijitMuhurta?.end
  ){
    abhijitDisplay = `<span style="color:#188038;font-weight:bold;">
      ${formatTimeRange(
        p.abhijitMuhurta.start,
        p.abhijitMuhurta.end
      )}
    </span>`;
  }
  else{
    abhijitDisplay = `<span style="color:#999;">
      उपलब्ध नहीं
    </span>`;
  }
  const renderNext = nextName => {
    if(!nextName) return "";

    return `<div style="font-size:13px;color:#555;margin-top:4px;">
      तत्पश्चात ${nextName}
    </div>`;
  };

  const selectedDayStart = zonedDateTimeToUtc(dateInput.value, 0, 0, selectedLocation?.timeZone || "Asia/Kolkata");
  const selectedDayEnd = zonedDateTimeToUtc(addIsoCalendarDays(dateInput.value, 1), 0, 0, selectedLocation?.timeZone || "Asia/Kolkata");

  const amritKalamForDate =
    (p.amritKalam || []).filter(item => {
      const start = new Date(item.start);

      return (
        start >= selectedDayStart &&
        start < selectedDayEnd
      );
    });

  const varjyamForDate =
    (p.varjyam || []).filter(item => {
      const start = new Date(item.start);

      return (
        start >= selectedDayStart &&
        start < selectedDayEnd
      );
    });

  result.innerHTML = `
  
    <div class="date-title">
      ${dateText}
    </div>
    ${canSharePublicPanchang() ? `<div style="text-align:center;margin:6px 0 10px">
      <button type="button" data-ohd-whatsapp-share style="min-height:44px;padding:8px 14px;border:1px solid #176b3a;border-radius:8px;background:#fff;color:#176b3a;font:inherit;cursor:pointer">WhatsApp पर पंचांग साझा करें</button>
    </div>` : ""}

    <div class="grid">
      <div class="card full" data-ohd-card="samvat">
        <div class="label">
          विक्रम संवत्
        </div>
        <div class="value">
          ${samvat}
        </div>
        ${chaitradiEras ? `<div class="end-time">शक संवत् ${chaitradiEras.shaka} · कलियुगाब्द ${chaitradiEras.kali}<br>चैत्रादि वर्ष-गणना</div>` : ""}
      </div>

      <div class="card" data-ohd-card="masa">
        <div class="label">
          मास
        </div>
        <div class="value">
          ${masa}
        </div>
      </div>

      <div class="card" data-ohd-card="paksha">
        <div class="label">
          पक्ष
        </div>
        <div class="value">
          ${paksha}
        </div>
      </div>

      <div class="card" data-ohd-card="tithi">
        <div class="label">
          तिथि <span data-ohd-limb-number="1" style="float:right;font-size:11px;font-weight:normal;color:#8b6b39;" aria-label="पंचांग अंग १">१</span>
        </div>
        <div class="value">
          ${tithi}
        </div>
        ${renderShastriyaDisclosure("tithi", tithi, getTithiSanjna(tithi))}
        ${getEndTimeText(p.tithiEndTime)}
        ${renderNext(nextTithi ? `${nextTithi}${getTithiSanjna(nextTithi) ? ` — ${getTithiSanjna(nextTithi)}` : ""}` : null)}
      </div>

      <div class="card" data-ohd-card="vara">
        <div class="label">
          वार <span data-ohd-limb-number="2" style="float:right;font-size:11px;font-weight:normal;color:#8b6b39;" aria-label="पंचांग अंग २">२</span>
        </div>
        <div class="value">
          ${getVara(p)} ${renderShastriyaDisclosure("vara",getVara(p),getVara(p))}
        </div>
        ${isPreSunriseToday && previousPanchang
          ? `<div class="end-time">वर्तमान वार (सूर्योदय तक): ${vara}</div>`
          : ""}
      </div>

      <div class="card" data-ohd-card="nakshatra">
        <div class="label">
          नक्षत्र <span data-ohd-limb-number="3" style="float:right;font-size:11px;font-weight:normal;color:#8b6b39;" aria-label="पंचांग अंग ३">३</span>
        </div>
        <div class="value">
          ${nakshatra}
        </div>
        ${renderShastriyaDisclosure("nakshatra", nakshatra, getNakshatraSanjna(nakshatra))}
        ${getEndTimeText(p.nakshatraEndTime)}
        ${renderNext(nextNakshatra ? `${nextNakshatra}${getNakshatraSanjna(nextNakshatra) ? ` — ${getNakshatraSanjna(nextNakshatra)}` : ""}` : null)}
        <details data-ohd-sidereal-transitions style="margin-top:8px;">
          <summary style="cursor:pointer;color:#7a2500;background:#fbefdf;border:1px solid #e8d2b5;border-radius:10px;padding:10px 12px;min-height:44px;box-sizing:border-box;line-height:1.5;font-weight:600;overflow-wrap:anywhere;"><span data-ohd-disclosure-label data-open-label="नक्षत्र के चरण देखें" data-close-label="नक्षत्र के चरण छिपाएँ">नक्षत्र के चरण देखें</span></summary>
          <div data-ohd-sidereal-output style="line-height:1.65;overflow-wrap:anywhere;border-top:1px solid #e8d2b5;margin-top:10px;padding-top:8px;" aria-live="polite"></div>
        </details>
      </div>

      <div class="card" data-ohd-card="yoga">
        <div class="label">
          योग <span data-ohd-limb-number="4" style="float:right;font-size:11px;font-weight:normal;color:#8b6b39;" aria-label="पंचांग अंग ४">४</span>
        </div>
        <div class="value">
          ${yoga} ${renderShastriyaDisclosure("yoga",yoga,yoga)}
        </div>
        ${getEndTimeText(p.yogaEndTime)}
        ${renderNext(nextYoga)}
      </div>

      <div class="card full" data-ohd-card="karana">
        <div class="label">
          करण <span data-ohd-limb-number="5" style="float:right;font-size:11px;font-weight:normal;color:#8b6b39;" aria-label="पंचांग अंग ५">५</span>
        </div>
        ${getKaranaList(p)}
      </div>

      <div class="card" data-ohd-card="ritu">
        <div class="label">
          ऋतु
        </div>
        <div class="value">
          ${ritu}
        </div>
      </div>

      <div class="card" data-ohd-card="ayana">
        <div class="label">
          अयन
        </div>
        <div class="value">
          सूर्य - ${ayana}
        </div>
      </div>

      <div class="card full" data-ohd-card="sun-moon-position">
        <div class="label">
          🌞 सूर्य व 🌙 चंद्र स्थिति
        </div>
        <div class="value" style="font-size:14px;line-height:1.7;display:grid;gap:5px;font-weight:normal;">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;"><span>सूर्य राशि</span><b>${getRashiHindi(p.sunRashi)}</b></div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;"><span>चंद्र राशि</span><b>${getRashiHindi(p.moonRashi)}</b></div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:4px 12px;flex-wrap:wrap;"><span>सूर्य नक्षत्र</span><b style="overflow-wrap:anywhere;">${p.sunNakshatra ? getNakshatraName(p.sunNakshatra) : "—"}${sunNakshatraCharan ? ` (${sunNakshatraCharan})` : ""}</b></div>
        </div>
        <details data-ohd-sidereal-ingresses style="margin-top:8px;">
          <summary style="cursor:pointer;color:#7a2500;background:#fbefdf;border:1px solid #e8d2b5;border-radius:10px;padding:10px 12px;min-height:44px;box-sizing:border-box;line-height:1.5;font-weight:600;overflow-wrap:anywhere;"><span data-ohd-disclosure-label data-open-label="राशि एवं सूर्य नक्षत्र परिवर्तन देखें" data-close-label="परिवर्तन विवरण छिपाएँ">राशि एवं सूर्य नक्षत्र परिवर्तन देखें</span></summary>
          <div data-ohd-sidereal-output style="line-height:1.65;overflow-wrap:anywhere;border-top:1px solid #e8d2b5;margin-top:10px;padding-top:8px;" aria-live="polite"></div>
        </details>
        <div class="end-time" style="margin-top:8px;"><a href="https://ourhindudharm.blogspot.com/p/janma-nakshatra.html">जन्म नक्षत्र, नामाक्षर एवं हिन्दू नाम जानें →</a></div>
      </div>

<div class="card full sun-moon-time-card" data-ohd-card="sun-moon-times">
  <div class="label">🌅 सूर्य व 🌙 चंद्र समय</div>
  <div class="sun-moon-time-grid">
    <div class="sun-moon-time-item">
      <span>🌅 सूर्योदय</span>
      <b>${formatTime(p.sunrise)}</b>
    </div>
    <div class="sun-moon-time-item">
      <span>🌇 सूर्यास्त</span>
      <b>${formatTime(p.sunset)}</b>
    </div>
    <div class="sun-moon-time-item">
      <span>🌙 चंद्रोदय</span>
      <b>${formatTime(p.moonrise)}</b>
    </div>
    <div class="sun-moon-time-item">
      <span>🌙 चंद्रास्त</span>
      <b>${formatTime(p.moonset || nextMoonset)}</b>
    </div>
  </div>

</div>

            <div class="card full" data-ohd-card="shubh-ashubh">
        <div class="label">
          🕉️ शुभ-अशुभ समय ${renderShastriyaDisclosure("muhurta-card","शुभ-अशुभ समय","शुभ-अशुभ समय")}
        </div>

        <div class="time-row">
          <b>🟢 अभिजीत मुहूर्त</b>
          <span>${abhijitDisplay}</span>
        </div>

        <div class="time-row">
          <b>🔴 राहुकाल</b>
          <span>
            ${formatTimeRange(
              p.rahuKalamStart,
              p.rahuKalamEnd
            )}
          </span>
        </div>

        <div class="time-row">
          <b>🔴 यमगण्ड</b>
          <span>
            ${formatTimeRange(
              p.yamagandaKalam?.start,
              p.yamagandaKalam?.end
            )}
          </span>
        </div>
        <div class="time-row">
          <b>🟢 अमृत काल</b>
          <span>
            ${
              amritKalamForDate.length
                ? amritKalamForDate
                    .map(item =>
                      formatTimeRange(
                        item.start,
                        item.end
                      )
                    )
                    .join("<br>")
                : "उपलब्ध नहीं"
            }
          </span>
        </div>

        <div class="time-row">
          <b>🔴 वर्ज्यम्</b>
          <span>
            ${
              varjyamForDate.length
                ? varjyamForDate
                    .map(item =>
                      formatTimeRange(
                        item.start,
                        item.end
                      )
                    )
                    .join("<br>")
                : "उपलब्ध नहीं"
            }
          </span>
        </div>
        <div class="time-row">
          <b>🔴 गुलिक काल</b>
          <span>
            ${formatTimeRange(
              p.gulikaKalam?.start,
              p.gulikaKalam?.end
            )}
          </span>
        </div>
      </div>

 <div class="card full" data-ohd-card="bhadra">
        <div class="label">
          ${bhadraDisplay.icon} भद्रा (विष्टि करण) — ${bhadraStatus}
          ${renderShastriyaDisclosure("bhadra","भद्रा","भद्रा")}
        </div>
        ${bhadraPartsHtml}
      </div>

      <div class="card full" data-ohd-card="vedic-clock">
        ${ghatiHtml}
        <div data-ohd-day-night-duration style="font-size:13px;line-height:1.7;">
          <div><b>दिनमान</b> — ${formatPanchangDuration(p.sunrise, p.sunset)}</div>
          <div><b>रात्रिमान</b> — ${formatPanchangDuration(p.sunset, nextSunrise)}</div>
        </div>
      </div>

            
       ${initialTimePeriodMarkup(timePeriodContext, referenceNow)}
      <div class="card full" data-ohd-card="special-muhurta">
  <div class="label">🌄 विशेष मुहूर्त ${renderShastriyaDisclosure("muhurta-card","विशेष मुहूर्त","विशेष मुहूर्त")}</div>
  <div class="special-muhurta-grid">
    <div class="special-muhurta-item">
      <div class="label">🌅 ब्रह्म मुहूर्त</div>
      <div class="time-row"><span>${formatTimeRange(p.brahmaMuhurta?.start, p.brahmaMuhurta?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">🌄 प्रातः संध्या</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.pratahSandhya?.start, specialKaal?.pratahSandhya?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">🕛 मध्याह्न संध्या</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.madhyahnaSandhya?.start, specialKaal?.madhyahnaSandhya?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">☀️ विजय मुहूर्त</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.vijayaMuhurta?.start, specialKaal?.vijayaMuhurta?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">🌇 गोधूलि मुहूर्त</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.godhuliMuhurta?.start, specialKaal?.godhuliMuhurta?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">🌆 सायं संध्या</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.sayahnaSandhya?.start, specialKaal?.sayahnaSandhya?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">🌙 निशीथ काल</div>
      <div class="time-row"><span>${formatTimeRange(specialKaal?.nishitaKaal?.start, specialKaal?.nishitaKaal?.end)}</span></div>
    </div>
    <div class="special-muhurta-item">
      <div class="label">⚠️ दुर्मुहूर्त</div>
      <div class="time-row"><span>${getDurMuhurtaText(p, selectedWeekday, nextSunrise)}</span></div>
    </div>
  </div>
</div>

<div class="card full" data-ohd-card="night-prahar">
        <div class="label">
          🌙 रात्रि के प्रहर
        </div>
        ${praharHtml}
      </div>

      
<div class="card full" data-ohd-card="yatra">
  <div class="label">
    🧭 यात्रा शूल विचार
  </div>

  <!-- ================= दिशाशूल ================= -->
  <div class="yatra-section">

    <div class="yatra-section-title">
      🔴 दिशाशूल
      <span>वार आधारित</span>
    </div>

    <div class="time-row">
      <b>वर्ज्य दिशा</b>
      <span>
        ${yatraShoola.directionHindiName}
      </span>
    </div>

    <div class="time-row">
      <b>🟢 दिशाशूल से मुक्त दिशाएँ</b>
      <span>
        ${
          yatraShoola.safeDirections.length
            ? yatraShoola.safeDirections.map(d => directionHindi[d]).join(", ")
            : "—"
        }
      </span>
    </div>

  </div>


  <!-- ================= नक्षत्रशूल ================= -->
  <div class="yatra-section">

    <div class="yatra-section-title">
      🔴 नक्षत्रशूल
      <span>नक्षत्र आधारित</span>
    </div>

    <div class="time-row">
      <b>स्थिति</b>
      <span>
        ${
          yatraShoola.nakshatraShoola
            ? `${yatraShoola.nakshatraShoola} दिशा — ${yatraShoola.nakshatraName}`
            : "नक्षत्रशूल नहीं"
        }
      </span>
    </div>

    ${
      yatraShoola.nakshatraShoolaActive
        ? `
          <div class="time-row">
            <b>⚠️ वर्तमान स्थिति</b>
            <span>
              नक्षत्रशूल लागू
            </span>
          </div>
        `
        : ""
    }

  </div>


    <!-- ================= कालशूल ================= -->
  <div class="yatra-section">

    <div class="yatra-section-title">
      ⏳ कालशूल
      <span>समय आधारित</span>
    </div>

    ${
      !kalaShoola.available
        ? `
          <div class="time-row">
            <b>स्थिति</b>
            <span>⚪ कालशूल समय उपलब्ध नहीं</span>
          </div>
        `
        : referenceNow
          ? (
              kalaShoola.activeBlocked
                ? `
                  <div class="time-row">
                    <b>🔴 वर्तमान स्थिति</b>
                    <span>
                      अभी कालशूल का वर्ज्य काल चल रहा है।
                    </span>
                  </div>

                  ${
                    activeKalaSegment
                      ? `
                        <div class="time-row">
                          <b>वर्ज्य काल</b>
                          <span>
                            ${activeKalaSegment.periodName}
                            —
                            ${formatTime(
                              activeKalaSegment.start
                            )}
                            से
                            ${formatTime(
                              activeKalaSegment.end
                            )}
                            तक
                            <br>
                            <small>
                              ${activeKalaSegment.nakshatraName}
                              — ${activeKalaSegment.sanjna} संज्ञा
                            </small>
                          </span>
                        </div>
                      `
                      : ""
                  }
                `
                : `
                  <div class="time-row">
                    <b>🟢 वर्तमान स्थिति</b>
                    <span>
                      अभी कालशूल वर्ज्य काल नहीं है।
                    </span>
                  </div>

                  ${
                    upcomingKalaShoola
                      ? `
                        <div class="time-row">
 <b>⚠️ आगामी कालशूल वर्ज्य काल</b>
<span>
  <b>
    ${formatKalaShoolaUpcomingDate(
      upcomingKalaShoola.start
    )}
    — ${upcomingKalaShoola.periodName}
  </b>
  <br>
  ${formatTime(
    upcomingKalaShoola.start
  )}
  से
  ${formatTime(
    upcomingKalaShoola.end
  )}
  तक
  <br>
  <small>
    ${upcomingKalaShoola.nakshatraName}
    — ${upcomingKalaShoola.sanjna} संज्ञा
  </small>
</span>
                        </div>
                      `
                      : `
                        <div class="time-row">
                          <b>🟢 आगे की स्थिति</b>
                          <span>
                            आज आगे कोई कालशूल वर्ज्य काल नहीं है।
                          </span>
                        </div>
                      `
                  }
                `
            )
          : `
            <div class="time-row">
              <b>📅 चयनित तिथि के वर्ज्य काल</b>
              <span>
                ${
                  selectedDateKalaShoola.length
                    ? selectedDateKalaShoola
                        .map(item => `
                          <div style="margin-bottom:6px;">
                            <b>${item.periodName}</b>
                            —
                            ${formatTime(item.start)}
                            से
                            ${formatTime(item.end)}
                            तक
                            <br>
                            <small>
                              ${item.nakshatraName}
                              — ${item.sanjna} संज्ञा
                            </small>
                          </div>
                        `)
                        .join("")
                    : "इस चयनित तिथि में कालशूल का वर्ज्य काल नहीं मिला।"
                }
              </span>
            </div>
          `
}
    ${
      kalaShoola.specialShubha &&
      referenceNow
        ? `
          <div class="time-row">
            <b>🟢 वर्तमान नक्षत्र</b>
            <span>
              ${yatraShoola.nakshatraName}
              — विशेष यात्रा-शुभ नक्षत्र
            </span>
          </div>
        `
        : ""
    }

  </div>

  <!-- ================= वारशूल परिहार ================= -->
  <div class="yatra-remedy">

    🟢 <b>वारशूल परिहार:</b>

    ${
      yatraShoola.remedy
        ? `आपात यात्रा में ${yatraShoola.remedy} का सेवन करें। <br> (प्राश्य गच्छन् शूले न दोषभाक्।)`
        : "—"
    }

  </div>


  <!-- ================= स्रोत ================= -->
  <div class="time-row yatra-source">

    <b>📖 स्रोत</b>

    <span>
      मुहूर्त चिन्तामणि — यात्रा प्रकरण, श्लोक १०–११
    </span>

  </div>


  <!-- ================= नोट ================= -->
  <div class="yatra-note">

    <b>📌 नोट:</b><br>
    • <b>दिशाशूल</b> (वारानुसार) व
      <b>नक्षत्रशूल</b> में
      <i>वर्ज्य दिशा</i> देखी जाती है।<br>

    • <b>कालशूल</b> में
      दिन-रात्रि के 6 कालखण्डों के अनुसार
      <i>वर्ज्य समय</i> देखा जाता है।

  </div>

</div>

      <div class="card full" data-ohd-card="location">
  <div class="label">
    📍 स्थान
  </div>
        <div class="value">
          ${escapeHtmlAttr(selectedLocation.name)}
        </div>
      </div>

      ${showSankalpForm ? `
      <div id="sankalpGeneratorCard" class="card full" data-ohd-card="sankalp">
        <div class="label">
          🕉️ संकल्प जनरेटर
        </div>

        <div id="sankalpControls" class="sankalp-controls"></div>

        <div class="sankalp-box">
          <div class="sankalp-text" id="sankalpText"></div>

          <button class="sankalp-copy" type="button" onclick="copySankalp()">
            📋 संकल्प कॉपी करें
          </button>

          <div class="sankalp-note">
            यह संकल्प चयनित प्रकार के अनुसार स्वतः निर्मित है। गोत्र, नाम, वर्ण आदि भरने पर वे संकल्प में सम्मिलित हो जाते हैं। (विशेष: जिनका यज्ञोपवीत संस्कार नहीं हुआ हो, वे 'ॐ' की जगह 'औं' का उच्चारण करें।) अपनी परंपरा व गुरु-निर्देशानुसार संकल्प वाक्य में परिवर्तन किया जा सकता है।
          </div>
        </div>
      </div>
      ` : `
      <div id="sankalpGeneratorCard" class="card full" data-ohd-card="sankalp">
        <div class="label">🕉️ पूजा संकल्प</div>
        <p>पूजा, व्रत या अनुष्ठान के लिए स्थान एवं दिनांक के अनुसार संकल्प बनाएँ।</p>
        <a class="site-page-link" href="${escapeHtmlAttr(sankalpPageLink())}"><strong>संकल्प बनाएँ ›</strong></a>
      </div>`}


    </div>
  `;

  normalizeDailyCardOrder(result.querySelector(".grid"));
  // The chart is outside the reorderable daily grid; late-arriving cards
  // cannot push it upward. No chart module is imported until a real click.
  appendDailyKundliCard(p.sunrise);
  liveTimePeriodContext = timePeriodContext;
  scheduleLiveTimePeriods();
  bindDailySiderealTransitions(p, nextSunrise);
  bindShastriyaDetails(tithi, nakshatra, paksha, p);
  renderSankalpControls();
  updateSankalpText();
  scheduleSpecialPunyaKaalMonthLink(dateInput.value);
   window.dispatchEvent(
  new CustomEvent(
    "ohd:panchangUpdated"
  )
);
}

/* =========================================================
   COPY SANKALP
   ========================================================= */
// Each daily render owns its own immutable context and lazy result.
// A new date/location replaces the old DOM, including an in-flight chart.
function appendDailyKundliCard(sunrise){
  const context={sunrise,latitude:selectedLocation.lat,longitude:selectedLocation.lon,
    name:selectedLocation.name,date:dateInput.value,timeZone:selectedLocation.timeZone};
  const card=document.createElement("section");
  card.id="dailyKundliCard";card.className="card full";
  card.style.cssText="margin:12px 0 0;padding:12px;min-width:0;overflow-wrap:anywhere";
  const title=document.createElement("h3");title.innerHTML="दैनिक कुण्डली एवं ग्रह-स्फुट"+renderShastriyaDisclosure("daily-kundli","दैनिक कुण्डली","दैनिक कुण्डली");
  title.style.cssText="margin:0 0 6px;font-size:16px;color:#78401b";
  const button=document.createElement("button");button.type="button";
  button.textContent="सूर्योदय की कुण्डली देखें";
  button.style.cssText="display:block;width:100%;min-height:44px;padding:8px 10px;border:1px solid #c78849;background:#fff3dd;color:#78401b;border-radius:8px;font:inherit;font-weight:600;cursor:pointer";
  button.setAttribute("aria-controls","dailyKundliResult");button.setAttribute("aria-expanded","false");
  const panel=document.createElement("div");panel.id="dailyKundliResult";panel.hidden=true;panel.setAttribute("aria-live","polite");
  const link=document.createElement("a");link.href="https://ourhindudharm.blogspot.com/p/janam-kundli.html";
  link.textContent="अपनी जन्म कुण्डली बनाएँ ›";
  link.style.cssText="display:inline-flex;align-items:center;min-height:44px;color:#934009;font-weight:600;text-decoration:underline;text-underline-offset:3px";
  card.append(title,button,panel,link);result.append(card);
  const loadModule=()=>import("./daily-kundli-card.mjs");
  card.showKundliKnowledge=async output=>{
    const mod=await loadModule();
    if(!card.isConnected||!output.isConnected)return;
    await mod.showDailyKundliKnowledge(output,context,PanchangLibrary);
  };
  let loaded=false;
  const setOpen=open=>{panel.hidden=!open;button.setAttribute("aria-expanded",String(open));button.textContent=open?"कुण्डली बन्द करें":"सूर्योदय की कुण्डली देखें"};
  button.addEventListener("click",async()=>{
    if(!panel.hidden){setOpen(false);return}
    setOpen(true);
    if(loaded)return;
    button.disabled=true;panel.textContent="कुण्डली की गणना हो रही है…";
    try{
      const {loadDailySunriseChart}=await loadModule();
      if(!card.isConnected)return;
      loaded=await loadDailySunriseChart(panel,context,PanchangLibrary);
    }catch(error){
      if(card.isConnected)panel.textContent="इस दिन की सूर्योदय कुण्डली उपलब्ध नहीं हो सकी। पुनः प्रयास करें।";
    }finally{
      if(card.isConnected){button.disabled=false;if(!loaded)button.textContent="कुण्डली बन्द करें";}
    }
  });
}
const sankalpCopyFeedback = new WeakMap();
window.copySankalp = async function(){
  const element = document.getElementById(
    "sankalpText"
  );

  if(!element){
    return;
  }

  const text =
    element.innerText.trim();

  if(!text){
    return;
  }

  const setButtonState = () => {
    const button =
      document.querySelector(
        ".sankalp-copy"
      );

    if(!button) return;
    const previous = sankalpCopyFeedback.get(button);
    const oldText = previous ? previous.oldText : decodeHtmlEntities(button.textContent);
    if(previous) clearTimeout(previous.timer);
    button.textContent = "✅ संकल्प कॉपी हो गया";
    const timer = setTimeout(() => {
      button.textContent = oldText;
      sankalpCopyFeedback.delete(button);
    }, 1800);
    sankalpCopyFeedback.set(button, {oldText, timer});
  };

  try{
    if(
      navigator.clipboard &&
      navigator.clipboard.writeText
    ){
      await navigator.clipboard.writeText(
        text
      );

      setButtonState();
      return;
    }

    throw new Error(
      "clipboard-api-unavailable"
    );
  }catch(error){
    try{
      const textarea =
        document.createElement(
          "textarea"
        );

      textarea.value = text;

      textarea.style.position = "fixed";
      textarea.style.top = "-1000px";
      textarea.style.left = "-1000px";
      textarea.style.opacity = "0";

      const previousFocus = document.activeElement;
      document.body.appendChild(textarea);
      let ok;
      try {
        textarea.focus();
        textarea.select();
        ok = document.execCommand("copy");
      } finally {
        const restoreFocus = document.activeElement === textarea;
        textarea.remove();
        if(restoreFocus && previousFocus?.isConnected) previousFocus.focus?.({preventScroll:true});
      }

      if(ok){
        setButtonState();
      }else{
        throw new Error(
          "execCommand-failed"
        );
      }
    }catch(e){
      alert(
        "संकल्प कॉपी नहीं हो सका। कृपया इसे manually select करके copy करें।"
      );
    }
  }
};

/* =========================================================
   HELPER FUNCTIONS
   ========================================================= */
function getDurMuhurtaText(p, weekday, nextSunriseTime){
  // Daytime muhurtas are counted from local sunrise; Tuesday alone has
  // a separate seventh nighttime muhurta. Wednesday is the eighth by day.
  const dayOrdinals = [[14], [9,12], [4], [8], [6,12], [4,9], [1,2]];
  if(!Number.isInteger(weekday) || weekday < 0 || weekday > 6 ||
    p?.sunrise == null || p?.sunset == null) return "—";
  const sunrise = new Date(p.sunrise).getTime();
  const sunset = new Date(p.sunset).getTime();
  if(!Number.isFinite(sunrise) || !Number.isFinite(sunset) || sunset <= sunrise) return "—";
  const range = (start, length, ordinal) => formatTimeRange(
    new Date(start + length * (ordinal - 1) / 15),
    new Date(start + length * ordinal / 15)
  );
  const windows = dayOrdinals[weekday].map(n => range(sunrise, sunset - sunrise, n));
  if(weekday === 2 && nextSunriseTime != null){
    const nextSunrise = new Date(nextSunriseTime).getTime();
    if(Number.isFinite(nextSunrise) && nextSunrise > sunset){
      windows.push(range(sunset, nextSunrise - sunset, 7));
    }
  }
  return windows.join("<br>");
}

function getEndTimeText(value){
  if(!value) return "";

  return `<span class="endtime">
    समाप्ति: ${formatDateTimeHindi(value)}
  </span>`;
}

function getKaranaList(p){
  if(
    !p.karanas ||
    !Array.isArray(p.karanas)
  ){
    return "—";
  }

  return `
    <div class="karana-list">
      ${p.karanas
        .map(k => {
          const name =
            karanaHindi[k.name] ||
            k.name ||
            "—";

          return `
            <div class="karana-item">
              <span><b>${name}</b>${renderShastriyaDisclosure("karana",name,name)}</span>
              <span class="endtime">
                ${formatDateTimeHindi(k.endTime)} तक
              </span>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

/* =========================================================
   VARA
   ========================================================= */
function getVara(p){
  const names = [
    "रविवार",
    "सोमवार",
    "मंगलवार",
    "बुधवार",
    "गुरुवार",
    "शुक्रवार",
    "शनिवार"
  ];

  if(typeof p.vara === "number"){
    return (
      names[p.vara] || "—"
    );
  }

  if(p.varaName){
    return p.varaName;
  }

  return (
    p.vara || "—"
  );
}

/* =========================================================
   DATE EVENTS
   ========================================================= */
function refreshPanchangForDate({followToday = false, resetDateScopedState = true} = {}){
  followLocationToday = followToday;
  if(resetDateScopedState){
    sankalpState.sandhyaManualOverride = false;
    sankalpState.includeNightPrahar = false;
  }
  syncDateToUrl();
  calculatePanchang();
}

dateInput.addEventListener("change", () => refreshPanchangForDate());

window.today = function(){
  const today = todayString();
  const changed = dateInput.value !== today;
  dateInput.value = today;
  refreshPanchangForDate({followToday:true, resetDateScopedState:changed});
};

function shiftPanchangDate(offset){
  const date = isValidIsoDate(dateInput.value) ? dateInput.value : todayString();
  dateInput.value = addIsoCalendarDays(date, offset);
  refreshPanchangForDate();
}

window.previousDay = () => shiftPanchangDate(-1);
window.nextDay = () => shiftPanchangDate(1);

/* =========================================================
   GPS with reverse geocoding for state/city
   ========================================================= */
window.useMyLocation = function(){
  if(!navigator.geolocation){
    alert(
      "आपके browser में Location सुविधा उपलब्ध नहीं है।"
    );
    return;
  }

  result.innerHTML = `<div class="loading">
    📍 आपकी स्थिति ली जा रही है...
  </div>`;

  const version = ++gpsRequest;
  navigator.geolocation.getCurrentPosition(
    async position => {
      if (version !== gpsRequest) return;
      const gpsLocation = {
        observerSource: "gps",
        name: "वर्तमान स्थान",
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        elevation: 0,
        elevationStatus: "unknown",
        state: "",
        city: ""
      };

      try{
        const url =
          "https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=10&accept-language=hi&lat=" +
          gpsLocation.lat +
          "&lon=" +
          gpsLocation.lon;

        const r = await fetch(
          url,
          {
            headers:{
              "Accept":"application/json"
            }
          }
        );

        if(r.ok){
          const data = await r.json();

          if(data && data.address){
            gpsLocation.state =
              data.address.state ||
              data.address.state_district ||
              "";

            gpsLocation.city =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.county ||
              "";

            if(data.display_name){
              gpsLocation.name =
                data.display_name;
            }
          }
        }
      }catch(e){
        console.warn(
          "Reverse geocoding failed:",
          e
        );
      }

      if (version !== gpsRequest) return;
      selectedLocation = gpsLocation;
      publicCityShareAllowed = false;
      clearEventLocation();
      selectedCity.style.display = "block";

      const locLine =
        gpsLocation.city
          ? " - " + gpsLocation.city
          : "";

      selectedCity.textContent =
        "📍 वर्तमान स्थान" + locLine;

      try{
        resolveLocationTimeZone(selectedLocation);
        if (!publishSelectedLocation()) throw new Error("GPS_LOCATION_INVALID");
        updateTodayForLocation();
      }catch(locationError){
        selectedCity.textContent = "⚠️ इस स्थान का समय क्षेत्र निर्धारित नहीं हो सका।";
        console.warn("GPS location timezone lookup failed:", locationError);
        return;
      }

      calculatePanchang();
    },
    () => {
      if (version !== gpsRequest) return;
      result.innerHTML = `<div class="error">
        ❌ Location permission नहीं मिली।
        <br><br>
        आप शहर का नाम manually खोज सकते हैं।
      </div>`;
    },
    {
      enableHighAccuracy:true,
      timeout:10000,
      maximumAge:86400000
    }
  );
};

/* =========================================================
   FOOTER
   ========================================================= */
ensureRelatedMuhurtaFooter(document.getElementById("ohdPanchang"),{currentPath:"/p/panchang-today.html"});
document.getElementById(
  "current-year"
).textContent = new Date().getFullYear();

/* =========================================================
   INITIAL CALCULATION
   ========================================================= */
sankalpState.sandhyaType =
  getAutoSandhyaType();

async function initializePanchang() {
  const version = gpsRequest;
  try {
    const preferredCity = await restorePublicCity();
    if (version !== gpsRequest) return;
    if (preferredCity) selectedLocation = preferredCity;
    if (selectedLocation) {
      publishSelectedLocation();
      updateTodayForLocation();
      selectedCity.textContent = "📍 " + selectedLocation.name;
    }
    calculatePanchang();
  } catch (error) {
    result.textContent = "चुने गए स्थान का समय क्षेत्र निर्धारित नहीं हो सका। कृपया स्थान की जानकारी जाँचें।";
    console.warn("Initial location timezone lookup failed:", error);
  }
}
document.addEventListener("visibilitychange", () => {
  if(document.hidden){
    clearTimeout(liveTimePeriodTimer);
    liveTimePeriodTimer = null;
  }else refreshLiveTimePeriods();
});
window.addEventListener("pageshow", refreshLiveTimePeriods);
void initializePanchang();
