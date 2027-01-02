/**
 * eclipse-panchang.js
 * OurHinduDharm — Grahan Panchang
 *
 * Public API:
 *   window.initEclipsePanchang(year?)
 *
 * Architecture:
 *   Blogger / GitHub HTML
 *        ↓
 *   Mini Panchang creates window.__ohdPanchangam
 *        ↓
 *   This module consumes the same shared API
 *
 * Important:
 * - No static eclipse dates
 * - No hard-coded city results
 * - No 6/12-hour astronomical scanning
 * - No custom binary-search eclipse calculation
 * - No external astronomy API
 * - Eclipse truth comes from getGrahana()
 * - Discovery uses findTithiTransitions()
 * - getPanchangam() only runs for actual eclipse dates
 * - No auto-init
 */
(function () {
  'use strict';
// Best-effort distribution guard, not authentication or DRM.
// Keep explicit hostnames. Do not trust suffixes, query flags or referrer paths.
function embeddingDecision({origin="", protocol="", hostname="", embedded=false, ancestors=[], referrer=""}={}) {
  const official = new Set(["https://ourhindudharm.blogspot.com","https://ourhindudharm.github.io"]);
  const local = protocol==="file:" || ((protocol==="http:"||protocol==="https:") && ["localhost","127.0.0.1","[::1]"].includes(hostname));
  if(!official.has(origin)&&!local)return "blocked";
  if(!embedded)return "allowed";
  const trusted = value => official.has(value) || (local && value===origin);
  const observed = Array.from(ancestors).filter(value=>value && value!=="null");
  if(observed.some(value=>!trusted(value)))return "blocked";
  if(referrer){
    try{const source=new URL(referrer).origin;if(source!=="null"&&!trusted(source))return "blocked";}catch(_){}
  }
  if(observed.length || referrer && trusted(safeOrigin(referrer)))return "allowed";
  // Firefox/privacy settings and existing no-referrer Blogger iframes can
  // omit all evidence. Preserve existing authorized visitors in that case.
  return "unknown";
}
function safeOrigin(value){try{return new URL(value).origin;}catch(_){return "";}}
function checkPublicHost(win,doc){
  if(!win?.location || !doc)return "allowed"; // Non-browser test harness.
  const loc=win.location;
  if(typeof loc.origin!=="string")return "allowed";
  return embeddingDecision({origin:loc.origin,protocol:loc.protocol,hostname:loc.hostname,
    embedded:win.top!==win.self,ancestors:loc.ancestorOrigins||[],referrer:doc.referrer||""});
}
function permitPublicWidget(win,doc,selector,officialPage){
  if(checkPublicHost(win,doc)!=="blocked")return true;
  const root=doc.querySelector(selector);
  if(root){
    const notice=doc.createElement("p"), link=doc.createElement("a");
    notice.setAttribute("role","status");
    notice.style.cssText="padding:16px;color:#563b24;background:#fff7e8;border:1px solid #dfc18e;line-height:1.7";
    notice.append("यह सेवा OurHinduDharm के अधिकृत पृष्ठ पर उपलब्ध है। ");
    link.href=officialPage;link.target="_blank";link.rel="noopener noreferrer";link.textContent="OurHinduDharm पर देखें";
    notice.append(link);root.replaceChildren(notice);
  }
  return false;
}


  /* ============================================================
     CONSTANTS
     ============================================================ */

  var CONTAINER_ID = 'ohd-eclipse-panchang';
  var APP_CONTAINER_ID = 'ohd-eclipse-app';
  // Persist only a public city name, never exact coordinates.
  var SAVED_CITY_KEY = 'ohdEclipsePanchangCity';
  var SHARED_CITY_KEY = 'ohdPanchangCityId';
  // This is a classic script embedded by Blogger. Resolve beside the script,
  // not beside the Blogger article, and only import when sharing is needed.
  var cityPreferenceScript = typeof document !== "undefined" && document.currentScript?.src;
  var cityPreferenceModuleUrl = cityPreferenceScript &&
    new URL("./panchang-public-city-preference.mjs", cityPreferenceScript).href;
  var bloggerContentLinksModuleUrl = cityPreferenceScript &&
    new URL("./blogger-content-links.mjs", cityPreferenceScript).href;
  // Site-wide default observer for first-time Grahan Panchang visitors.
  var DEFAULT_LOCATION = {
    name: 'पिथौरागढ़, उत्तराखंड, भारत',
    city: 'पिथौरागढ़',
    state: 'उत्तराखंड',
    lat: 29.5828,
    lon: 80.2182,
    elevation: 1650
  };

  var PRESET_CITIES = [
    {
      "id": 1259503,
      "city": "पिथौरागढ़",
      "state": "उत्तराखंड",
      "lat": 29.5828,
      "lon": 80.2182,
      "elevation": 1650
    },
    {
      "id": 1278974,
      "city": "अल्मोड़ा",
      "state": "उत्तराखंड",
      "lat": 29.59713,
      "lon": 79.65911,
      "elevation": 1600
    },
    {
      "id": 1258637,
      "city": "रामनगर (नैनीताल)",
      "state": "उत्तराखंड",
      "lat": 29.3925,
      "lon": 79.1283,
      "elevation": 364
    },
    {
      "id": 1273294,
      "city": "नई दिल्ली",
      "state": "दिल्ली",
      "lat": 28.6139,
      "lon": 77.209,
      "elevation": 216
    },
    {
      "id": 1273313,
      "city": "देहरादून",
      "state": "उत्तराखंड",
      "lat": 30.3165,
      "lon": 78.0322,
      "elevation": 640
    },
    {
      "id": 1270351,
      "city": "हरिद्वार",
      "state": "उत्तराखंड",
      "lat": 29.94791,
      "lon": 78.16025,
      "elevation": 295
    },
    {
      "id": 1258128,
      "city": "ऋषिकेश",
      "state": "उत्तराखंड",
      "lat": 30.10778,
      "lon": 78.29255,
      "elevation": 361
    },
    {
      "id": 1270498,
      "city": "हल्द्वानी",
      "state": "उत्तराखंड",
      "lat": 29.22254,
      "lon": 79.5286,
      "elevation": 447
    },
    {
      "id": 1262117,
      "city": "नैनीताल",
      "state": "उत्तराखंड",
      "lat": 29.39743,
      "lon": 79.44686,
      "elevation": 2077
    },
    {
      "id": 1253405,
      "city": "वाराणसी (काशी)",
      "state": "उत्तर प्रदेश",
      "lat": 25.31668,
      "lon": 83.01041,
      "elevation": 86
    },
    {
      "id": 1278994,
      "city": "प्रयागराज",
      "state": "उत्तर प्रदेश",
      "lat": 25.44478,
      "lon": 81.84322,
      "elevation": 99
    },
    {
      "id": 1279259,
      "city": "आगरा",
      "state": "उत्तर प्रदेश",
      "lat": 27.18333,
      "lon": 78.01667,
      "elevation": 166
    },
    {
      "id": 1263364,
      "city": "मथुरा",
      "state": "उत्तर प्रदेश",
      "lat": 27.5035,
      "lon": 77.67215,
      "elevation": 181
    },
    {
      "id": 1264733,
      "city": "लखनऊ",
      "state": "उत्तर प्रदेश",
      "lat": 26.83928,
      "lon": 80.92313,
      "elevation": 126
    },
    {
      "id": 1269515,
      "city": "जयपुर",
      "state": "राजस्थान",
      "lat": 26.91962,
      "lon": 75.78781,
      "elevation": 435
    },
    {
      "id": 1274746,
      "city": "चंडीगढ़",
      "state": "चंडीगढ़",
      "lat": 30.73629,
      "lon": 76.7884,
      "elevation": 351
    },
    {
      "id": 1278710,
      "city": "अमृतसर",
      "state": "पंजाब",
      "lat": 31.62234,
      "lon": 74.87534,
      "elevation": 244
    },
    {
      "id": 1269321,
      "city": "जम्मू",
      "state": "जम्मू-कश्मीर",
      "lat": 32.73528,
      "lon": 74.86167,
      "elevation": 357
    },
    {
      "id": 1253914,
      "city": "उज्जैन",
      "state": "मध्य प्रदेश",
      "lat": 23.18239,
      "lon": 75.77643,
      "elevation": 494
    },
    {
      "id": 1275841,
      "city": "भोपाल",
      "state": "मध्य प्रदेश",
      "lat": 23.25469,
      "lon": 77.40289,
      "elevation": 523
    },
    {
      "id": 1269743,
      "city": "इंदौर",
      "state": "मध्य प्रदेश",
      "lat": 22.71792,
      "lon": 75.8333,
      "elevation": 550
    },
    {
      "id": 1279233,
      "city": "अहमदाबाद",
      "state": "गुजरात",
      "lat": 23.02579,
      "lon": 72.58727,
      "elevation": 56
    },
    {
      "id": 1275339,
      "city": "मुंबई",
      "state": "महाराष्ट्र",
      "lat": 19.07283,
      "lon": 72.88261,
      "elevation": 8
    },
    {
      "id": 1259229,
      "city": "पुणे",
      "state": "महाराष्ट्र",
      "lat": 18.51957,
      "lon": 73.85535,
      "elevation": 554
    },
    {
      "id": 1262180,
      "city": "नागपुर",
      "state": "महाराष्ट्र",
      "lat": 21.14631,
      "lon": 79.08491,
      "elevation": 319
    },
    {
      "id": 1275004,
      "city": "कोलकाता",
      "state": "पश्चिम बंगाल",
      "lat": 22.56263,
      "lon": 88.36304,
      "elevation": 11
    },
    {
      "id": 1260086,
      "city": "पटना",
      "state": "बिहार",
      "lat": 25.59408,
      "lon": 85.13563,
      "elevation": 53
    },
    {
      "id": 1275817,
      "city": "भुवनेश्वर",
      "state": "ओडिशा",
      "lat": 20.27241,
      "lon": 85.83385,
      "elevation": 62
    },
    {
      "id": 1269843,
      "city": "हैदराबाद",
      "state": "तेलंगाना",
      "lat": 17.38405,
      "lon": 78.45636,
      "elevation": 515
    },
    {
      "id": 1277333,
      "city": "बेंगलुरु",
      "state": "कर्नाटक",
      "lat": 12.97194,
      "lon": 77.59369,
      "elevation": 920
    },
    {
      "id": 1264527,
      "city": "चेन्नई",
      "state": "तमिलनाडु",
      "lat": 13.08784,
      "lon": 80.27847,
      "elevation": 14
    },
    {
      "id": 1254163,
      "city": "तिरुवनंतपुरम",
      "state": "केरल",
      "lat": 8.4855,
      "lon": 76.94924,
      "elevation": 18
    },
    {
      "id": 1269655,
      "city": "ईटानगर",
      "state": "अरुणाचल प्रदेश",
      "lat": 27.08694,
      "lon": 93.60987,
      "elevation": 326
    },
    {
      "id": 1272508,
      "city": "दिसपुर",
      "state": "असम",
      "lat": 26.13564,
      "lon": 91.80069,
      "elevation": 60
    },
    {
      "id": 1260607,
      "city": "पणजी",
      "state": "गोवा",
      "lat": 15.49574,
      "lon": 73.82624,
      "elevation": 16
    },
    {
      "id": 1271715,
      "city": "गांधीनगर",
      "state": "गुजरात",
      "lat": 23.21667,
      "lon": 72.68333,
      "elevation": 54
    },
    {
      "id": 1256237,
      "city": "शिमला",
      "state": "हिमाचल प्रदेश",
      "lat": 31.10442,
      "lon": 77.16662,
      "elevation": 2073
    },
    {
      "id": 1258526,
      "city": "राँची",
      "state": "झारखंड",
      "lat": 23.34316,
      "lon": 85.3094,
      "elevation": 643
    },
    {
      "id": 1258980,
      "city": "रायपुर",
      "state": "छत्तीसगढ़",
      "lat": 21.23333,
      "lon": 81.63333,
      "elevation": 296
    },
    {
      "id": 1269771,
      "city": "इंफाल",
      "state": "मणिपुर",
      "lat": 24.80805,
      "lon": 93.9442,
      "elevation": 784
    },
    {
      "id": 1256523,
      "city": "शिलांग",
      "state": "मेघालय",
      "lat": 25.56892,
      "lon": 91.88313,
      "elevation": 1507
    },
    {
      "id": 1279186,
      "city": "आइजोल",
      "state": "मिजोरम",
      "lat": 23.72894,
      "lon": 92.71791,
      "elevation": 1080
    },
    {
      "id": 1266366,
      "city": "कोहिमा",
      "state": "नागालैंड",
      "lat": 25.67467,
      "lon": 94.11099,
      "elevation": 1463
    },
    {
      "id": 1271631,
      "city": "गंगटोक",
      "state": "सिक्किम",
      "lat": 27.32574,
      "lon": 88.61216,
      "elevation": 1654
    },
    {
      "id": 1279290,
      "city": "अगरतला",
      "state": "त्रिपुरा",
      "lat": 23.83605,
      "lon": 91.27939,
      "elevation": 15
    },
    {
      "id": 12261477,
      "city": "अमरावती",
      "state": "आंध्र प्रदेश",
      "lat": 16.514,
      "lon": 80.516,
      "elevation": 22
    }
  ];

  var TZ_OFFSET = 330;
  var YEAR_MIN = 2026;
  var YEAR_MAX = 2050;

  var PURASHCHARANA_URL =
    'https://ourhindudharm.blogspot.com/2022/10/About-Grahan-mantra-purashcharan.html';

  var LOCATION_HINT =
    'स्थान बदलने पर ग्रहण की दृश्यता, समय और दिन का पंचांग उसी स्थान के अनुसार पुनर्गणित होगा।';

  /* ============================================================
     STATE
     ============================================================ */

  var state = {
    initialized: false,
    controller: null,
    location: null
  };

  /* ============================================================
     DEBUG
     ============================================================ */

  function isDebug() {
    return window.__OHDEclipseDebug === true;
  }

  function log() {
    if (!isDebug()) return;
    console.log.apply(
      console,
      ['[EclipsePanchang]'].concat(
        Array.prototype.slice.call(arguments)
      )
    );
  }

  function logErr() {
    if (!isDebug()) return;
    console.error.apply(
      console,
      ['[EclipsePanchang]'].concat(
        Array.prototype.slice.call(arguments)
      )
    );
  }

  /* ============================================================
     BASIC HELPERS
     ============================================================ */

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toDate(value) {
    if (!value) return null;
    if (value instanceof Date) {
      return isNaN(value.getTime()) ? null : value;
    }
    var d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function yieldToMain() {
    return new Promise(function (resolve) {
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(
          function () {
            resolve();
          },
          { timeout: 50 }
        );
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  /* ============================================================
     HINDI MAPS
     ============================================================ */
var YOGA_MAP = {
  Vishkambha: 'विष्कम्भ',
  Priti: 'प्रीति',
  Ayushman: 'आयुष्मान',
  Saubhagya: 'सौभाग्य',
  Shobhana: 'शोभन',
  Atiganda: 'अतिगण्ड',
  Sukarman: 'सुकर्मा',
  Dhriti: 'धृति',
  Shula: 'शूल',
  Ganda: 'गण्ड',
  Vriddhi: 'वृद्धि',
  Dhruva: 'ध्रुव',
  Vyaghata: 'व्याघात',
  Harshana: 'हर्षण',
  Vajra: 'वज्र',
  Siddhi: 'सिद्धि',
  Vyatipata: 'व्यतीपात',
  Variyana: 'वरीयान',
  Parigha: 'परिघ',
  Shiva: 'शिव',
  Siddha: 'सिद्ध',
  Sadhya: 'साध्य',
  Shubha: 'शुभ',
  Shukla: 'शुक्ल',
  Brahma: 'ब्रह्म',
  Indra: 'इन्द्र',
  Vaidhriti: 'वैधृति'
};

var KARANA_MAP = {
  Bava: 'बव',
  Balava: 'बालव',
  Kaulava: 'कौलव',
  Taitila: 'तैतिल',
  Gara: 'गर',
  Vanija: 'वणिज',
  Vishti: 'विष्टि',
  Shakuni: 'शकुनि',
  Chatushpada: 'चतुष्पद',
  Naga: 'नाग',
  Kimstughna: 'किंस्तुघ्न'
};
  
  var TITHI_MAP = {
    Prathama: 'प्रतिपदा',
    Dvitiya: 'द्वितीया',
    Tritiya: 'तृतीया',
    Chaturthi: 'चतुर्थी',
    Panchami: 'पंचमी',
    Shashthi: 'षष्ठी',
    Saptami: 'सप्तमी',
    Ashtami: 'अष्टमी',
    Navami: 'नवमी',
    Dashami: 'दशमी',
    Ekadashi: 'एकादशी',
    Dvadashi: 'द्वादशी',
    Trayodashi: 'त्रयोदशी',
    Chaturdashi: 'चतुर्दशी',
    Purnima: 'पूर्णिमा',
    Amavasya: 'अमावस्या'
  };

  var PAKSHA_MAP = {
    Shukla: 'शुक्ल पक्ष',
    Krishna: 'कृष्ण पक्ष'
  };

  var MASA_MAP = {
    Chaitra: 'चैत्र',
    Vaishakha: 'वैशाख',
    Jyeshtha: 'ज्येष्ठ',
    Ashadha: 'आषाढ़',
    Shravana: 'श्रावण',
    Bhadrapada: 'भाद्रपद',
    Ashwin: 'आश्विन',
    Ashwina: 'आश्विन',
    Kartika: 'कार्तिक',
    Margashirsha: 'मार्गशीर्ष',
    Pausha: 'पौष',
    Magha: 'माघ',
    Phalguna: 'फाल्गुन'
  };

  var NAKSHATRA_MAP = {
    Ashwini: 'अश्विनी',
    Bharani: 'भरणी',
    Krittika: 'कृत्तिका',
    Rohini: 'रोहिणी',
    Mrigashira: 'मृगशीर्ष',
    Ardra: 'आर्द्रा',
    Punarvasu: 'पुनर्वसु',
    Pushya: 'पुष्य',
    Ashlesha: 'आश्लेषा',
    Magha: 'मघा',
    'Purva Phalguni': 'पूर्वाफाल्गुनी',
    'Uttara Phalguni': 'उत्तराफाल्गुनी',
    Hasta: 'हस्त',
    Chitra: 'चित्रा',
    Swati: 'स्वाती',
    Vishakha: 'विशाखा',
    Anuradha: 'अनुराधा',
    Jyeshtha: 'ज्येष्ठा',
    Mula: 'मूल',
    'Purva Ashadha': 'पूर्वाषाढ़ा',
    'Uttara Ashadha': 'उत्तराषाढ़ा',
    Shravana: 'श्रवण',
    Dhanishtha: 'धनिष्ठा',
    Shatabhisha: 'शतभिषा',
    'Purva Bhadrapada': 'पूर्वाभाद्रपदा',
    'Uttara Bhadrapada': 'उत्तराभाद्रपदा',
    Revati: 'रेवती'
  };

  var WEEKDAY_MAP = [
    'रविवार',
    'सोमवार',
    'मंगलवार',
    'बुधवार',
    'गुरुवार',
    'शुक्रवार',
    'शनिवार'
  ];

  /*
   * ============================================================
   * GRAHANA TYPE — HINDI DISPLAY
   *
   * Site terminology:
   * Solar:
   *   total    → पूर्ण
   *   partial  → आंशिक
   *   annular  → वलयाकार
   *   hybrid   → संकर
   *
   * Lunar:
   *   total      → पूर्ण
   *   partial    → आंशिक
   *   penumbral  → उपच्छाया
   * ============================================================
   */
var ECLIPSE_TYPE_MAP = {
  total: 'पूर्ण',
  partial: 'आंशिक',
  annular: 'वलयाकार',
  hybrid: 'संकर',
  penumbral: 'उपच्छाया'
};

function getEclipseTypeHindi(g) {
  if (!g) return 'ग्रहण';

  var type = String(g.type || '').trim().toLowerCase();
  var subtype = String(g.subtype || '').trim().toLowerCase();

  var mapped = ECLIPSE_TYPE_MAP[subtype] || '';

  /*
   * @ishubhamx/panchangam-js GrahanaInfo में
   * type सीधे "Chandra Grahan" / "Surya Grahan" आता है।
   */
  var isLunar =
    type === 'chandra grahan' ||
    type.indexOf('chandra') !== -1 ||
    type.indexOf('lunar') !== -1;

  var isSolar =
    type === 'surya grahan' ||
    type.indexOf('surya') !== -1 ||
    type.indexOf('solar') !== -1;

  if (!mapped) {
    mapped = type === 'total' ? 'पूर्ण' :
             type === 'partial' ? 'आंशिक' :
             type === 'annular' ? 'वलयाकार' :
             type === 'hybrid' ? 'संकर' :
             type === 'penumbral' ? 'उपच्छाया' :
             'ग्रहण';
  }

  if (isLunar) return mapped + ' चंद्र ग्रहण';
  if (isSolar) return mapped + ' सूर्य ग्रहण';

  return mapped;
}


  /* ============================================================
     LOCATION
     ============================================================ */

  function normalizeLocation(location) {
    if (!location || typeof location !== 'object') {
      return null;
    }

    var lat = Number(location.lat);
    var lon = Number(location.lon);

    if (
      !isFinite(lat) ||
      !isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      return null;
    }

    var elevation = Number(location.elevation);
    if (!isFinite(elevation)) {
      elevation = 0;
    }

    return {
      name: String(
        location.name ||
        location.city ||
        location.state ||
        'चयनित स्थान'
      ),
      lat: lat,
      lon: lon,
      elevation: elevation,
      state: String(location.state || ''),
      city: String(location.city || ''),
      cityId: Number.isSafeInteger(location.cityId) ? location.cityId : null
    };
  }

  // Exact coordinates remain in page memory only; never read/write them via localStorage.
  function readLocation() {
    try {
      return normalizeLocation(state.location || window.__ohdPanchangLocation);
    } catch (e) {
      logErr('In-memory location read failed:', e);
      return null;
    }
  }

  function saveLocation(location) {
    var normalized = normalizeLocation(location);
    if (!normalized) {
      logErr('Invalid location; not saved:', location);
      return false;
    }
    // Keep the selected observer in this module's page-session memory without
    // overwriting the main Panchang's richer shared observer object.
    state.location = normalized;
    return true;
  }

  function rememberCity(location) {
    try {
      var city = String(location && location.city || '').trim();
      var stateName = String(location && location.state || '').trim();
      if (!city) {
        // GPS/unnamed locations are deliberately not persisted.
        window.localStorage.removeItem(SAVED_CITY_KEY);
        return;
      }
      var preset = findPresetCity(location);
      window.localStorage.setItem(SAVED_CITY_KEY, preset ? 'preset:' + preset.id : [city, stateName, 'India'].filter(Boolean).join(', '));
    } catch (e) {
      log('City preference could not be saved:', e);
    }
  }

  async function restoreRememberedCity(persist = true) {
    var query = '';
    try { query = String(window.localStorage.getItem(SAVED_CITY_KEY) || '').trim(); }
    catch (e) { return null; }
    if (!query) return null;
    if (query.indexOf('preset:') === 0) {
      var presetLocation = getPresetCity(query.slice(7));
      if (presetLocation) { if (persist) saveLocation(presetLocation); return presetLocation; }
    }
    try {
      var results = await searchLocation(query);
      if (!Array.isArray(results) || !results.length) return null;
      for (var i = 0; i < results.length; i++) {
        var location = resultToLocation(results[i]);
        if (location) {
          if (persist) saveLocation(location);
          return location;
        }
      }
    } catch (e) {
      logErr('Remembered city restore failed:', e);
    }
    return null;
  }

  async function withSharedCityPreference(read) {
    if (!cityPreferenceModuleUrl) return null;
    var timer;
    try {
      return await Promise.race([
        import(cityPreferenceModuleUrl).then(read),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 4500); })
      ]);
    } catch (_) { return null; }
    finally { clearTimeout(timer); }
  }

  function readSharedCityPreference() {
    var id;
    try { id = window.localStorage.getItem(SHARED_CITY_KEY); } catch (_) {}
    if (typeof id !== "string" || !/^(?:profile:[a-z0-9-]+|geonames:[1-9]\d*)$/.test(id)) return null;
    return withSharedCityPreference(module => module.restorePublicCityId(id));
  }

  async function getInitialLocation(persist = true) {
    var preference = readSharedCityPreference();
    var preferred = preference && await preference;
    if (preferred) {
      if (persist) saveLocation(preferred);
      return preferred;
    }
    return restoreRememberedCity(persist).then(function (remembered) {
      if (remembered) return remembered;

      var shared = readLocation();
      if (shared) return shared;

      var fallback = normalizeLocation(DEFAULT_LOCATION);
      if (persist) saveLocation(fallback);
      return fallback;
    });
  }

  function findPresetCity(location) {
    if (!location) return null;
    var lat = Number(location.lat), lon = Number(location.lon);
    for (var i = 0; i < PRESET_CITIES.length; i++) {
      var city = PRESET_CITIES[i];
      if (location.cityId === city.id || (isFinite(lat) && isFinite(lon) && Math.abs(lat-city.lat)<0.000001 && Math.abs(lon-city.lon)<0.000001)) return city;
    }
    return null;
  }

  function buildCityOptions(location) {
    var selected = findPresetCity(location);
    return '<option value="">32 प्रमुख शहरों में से चुनें</option>' + PRESET_CITIES.map(function(city) {
      return '<option value="'+city.id+'"'+(selected && selected.id===city.id?' selected':'')+'>'+esc(city.city)+' — '+esc(city.state)+'</option>';
    }).join('');
  }

  function getPresetCity(id) {
    for (var i=0;i<PRESET_CITIES.length;i++) if (String(PRESET_CITIES[i].id)===String(id)) {
      var c=PRESET_CITIES[i]; return normalizeLocation({name:c.city+', '+c.state+', भारत',city:c.city,state:c.state,lat:c.lat,lon:c.lon,elevation:c.elevation});
    }
    return null;
  }
  function locationDisplayName(location) {
    if (!location) {
      return 'अपने शहर का नाम डालें';
    }

    var city = String(location.city || '').trim();
    var stateName = String(location.state || '').trim();
    var name = String(location.name || '').trim();

    /*
     * शहर उपलब्ध है तो हमेशा शहर को प्राथमिकता दें।
     * ग्रहण गणना city/state representative point पर नहीं,
     * बल्कि saved lat/lon/elevation पर होती है।
     */
    if (city && stateName) {
      return city + ', ' + stateName + ', भारत';
    }

    if (city) {
      return city +
        (name.indexOf('भारत') >= 0 ? '' : ', भारत');
    }

    /*
     * GPS location में city उपलब्ध न हो तो
     * "वर्तमान स्थान" जैसे नाम को रहने दें।
     *
     * लेकिन state-only search result को सामान्य
     * selected city के रूप में प्रस्तुत नहीं करना है।
     */
    if (stateName && name && name !== stateName) {
      return name;
    }

    if (name) {
      return name;
    }

    return 'कृपया शहर का नाम डालें';
  }

  /* ============================================================
     SHARED PANCHANG API
     ============================================================ */

  function getSharedApi() {
    return window.__ohdPanchangam || null;
  }

  function waitForSharedApi() {
    return new Promise(function (resolve, reject) {
      var api = getSharedApi();
      if (api) {
        resolve(api);
        return;
      }

      var timer = setTimeout(function () {
        window.removeEventListener(
          'ohd:panchangam-ready',
          onReady
        );
        reject(
          new Error(
            'पंचांग लाइब्रेरी लोड नहीं हो सकी।'
          )
        );
      }, 30000);

      function onReady() {
        window.removeEventListener(
          'ohd:panchangam-ready',
          onReady
        );
        clearTimeout(timer);
        var shared = getSharedApi();
        if (shared) {
          resolve(shared);
        } else {
          reject(
            new Error(
              'पंचांग लाइब्रेरी तैयार नहीं हुई।'
            )
          );
        }
      }

      window.addEventListener(
        'ohd:panchangam-ready',
        onReady,
        { once: true }
      );
    });
  }

  function resolveFunction(api, name) {
    if (!api) return null;
    if (typeof api[name] === 'function') {
      return api[name];
    }
    if (
      api.module &&
      typeof api.module[name] === 'function'
    ) {
      return api.module[name];
    }
    return null;
  }

  /* ============================================================
     TIME / DATE
     ============================================================ */

  function fmtTime(date, tzOffsetMin) {
    var d = toDate(date);
    if (!d) return '—';
    var wall = new Date(
      d.getTime() + tzOffsetMin * 60000
    );
    var h = wall.getUTCHours();
    var m = wall.getUTCMinutes();
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12;
    if (h12 === 0) {
      h12 = 12;
    }
    return (
      pad2(h12) +
      ':' +
      pad2(m) +
      ' ' +
      ampm
    );
  }

function fmtDate(date, tzOffsetMin) {
  var d = toDate(date);
  if (!d) return '—';

  var wall = new Date(
    d.getTime() + tzOffsetMin * 60000
  );

  return (
    pad2(wall.getUTCDate()) +
    '/' +
    pad2(wall.getUTCMonth() + 1) +
    '/' +
    wall.getUTCFullYear()
  );
}

/*
 * तारीख + समय
 *
 * महत्वपूर्ण:
 * ग्रहण आधी रात पार कर सकता है और
 * सूतक पिछली तारीख से शुरू हो सकता है।
 * इसलिए contact/sutak/punya के लिए
 * केवल fmtTime() का उपयोग नहीं करना चाहिए।
 */
function fmtDateTime(date, tzOffsetMin) {
  var d = toDate(date);
  if (!d) return '—';

  return (
    fmtDate(d, tzOffsetMin) +
    ' — ' +
    fmtTime(d, tzOffsetMin)
  );
}

function getHindiWeekday(date, tzOffsetMin) {
  var d = toDate(date);
  if (!d) return '';

  var wall = new Date(
    d.getTime() + tzOffsetMin * 60000
  );

  var days = [
    'रविवार',
    'सोमवार',
    'मंगलवार',
    'बुधवार',
    'गुरुवार',
    'शुक्रवार',
    'शनिवार'
  ];

  return days[wall.getUTCDay()];
}

  function fmtWeekday(date, tzOffsetMin) {
    var d = toDate(date);
    if (!d) return '—';
    var wall = new Date(
      d.getTime() + tzOffsetMin * 60000
    );
    return WEEKDAY_MAP[wall.getUTCDay()] || '—';
  }

  /*
   * Return the IST civil day as noon IST represented in UTC. Noon is used
   * deliberately: it is a stable date-only instant and never inherits the
   * browser's current clock time.
   */
  function istCivilDate(date) {
    var d = toDate(date);
    if (!d) return null;

    var wall = new Date(d.getTime() + TZ_OFFSET * 60000);
    return new Date(
      Date.UTC(
        wall.getUTCFullYear(),
        wall.getUTCMonth(),
        wall.getUTCDate(),
        12,
        0,
        0
      ) - TZ_OFFSET * 60000
    );
  }

  function addIstCivilDays(date, days) {
    var base = istCivilDate(date);
    if (!base) return null;
    var wall = new Date(base.getTime() + TZ_OFFSET * 60000);
    return new Date(
      Date.UTC(
        wall.getUTCFullYear(),
        wall.getUTCMonth(),
        wall.getUTCDate() + days,
        12,
        0,
        0
      ) - TZ_OFFSET * 60000
    );
  }

  function localDateKeyInZone(date, timeZone) {
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    var part = function (type) {
      return (parts.find(function (item) { return item.type === type; }) || {}).value || '';
    };
    return part('year') + '-' + part('month') + '-' + part('day');
  }

  function offsetMinutesAt(date, timeZone) {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);
    var values = {};
    parts.forEach(function (item) { if (item.type !== 'literal') values[item.type] = Number(item.value); });
    var localAsUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
    return Math.round((localAsUtc - date.getTime()) / 60000);
  }

  function localNoonInZone(dateKey, timeZone) {
    var pieces = String(dateKey).split('-').map(Number);
    if (pieces.length !== 3 || pieces.some(function (value) { return !Number.isInteger(value); })) return null;
    var wallNoonUtc = Date.UTC(pieces[0], pieces[1] - 1, pieces[2], 12, 0, 0);
    var guess = wallNoonUtc;
    for (var attempt = 0; attempt < 3; attempt++) {
      var offset = offsetMinutesAt(new Date(guess), timeZone);
      var next = wallNoonUtc - offset * 60000;
      if (next === guess) break;
      guess = next;
    }
    return new Date(guess);
  }

  function addLocalCivilDays(date, days, timeZone) {
    var key = localDateKeyInZone(date, timeZone);
    if (!key) return null;
    var parts = key.split('-').map(Number);
    var target = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days, 12, 0, 0));
    var targetKey = target.toISOString().slice(0, 10);
    return localNoonInZone(targetKey, timeZone);
  }

  function canonicalEclipseDate(g, fallback) {
    var first =
      g && g.contact
        ? toDate(g.contact.firstContact)
        : null;
    return istCivilDate(first || fallback);
  }

  /* ============================================================
     PANCHANG EXTRACTION
     Verified against live @ishubhamx/panchangam-js runtime.
     ============================================================ */

  function extractPanchangFields(p) {
    if (!p) {
      return {};
    }

    var tithiHindi = '—';
    if (
      Array.isArray(p.tithis) &&
      typeof p.tithi === 'number'
    ) {
      var tObj = p.tithis.find(function (t) {
        return t && t.index === p.tithi;
      });
      if (
        tObj &&
        typeof tObj.name === 'string'
      ) {
        tithiHindi =
          TITHI_MAP[tObj.name] || tObj.name;
      }
    } else if (typeof p.tithi === 'string') {
      tithiHindi =
        TITHI_MAP[p.tithi] || p.tithi;
    }

    var pakshaHindi = '—';
    if (typeof p.paksha === 'string') {
      pakshaHindi =
        PAKSHA_MAP[p.paksha] || p.paksha;
    }

    var masaHindi = '—';
    if (
      p.masa &&
      typeof p.masa.name === 'string'
    ) {
      masaHindi =
        MASA_MAP[p.masa.name] || p.masa.name;
      if (p.masa.isAdhika) {
        masaHindi = 'अधिक ' + masaHindi;
      }
    } else if (typeof p.masa === 'string') {
      masaHindi = MASA_MAP[p.masa] || p.masa;
    }

    var nakshatraHindi = '—';
    if (
      Array.isArray(p.nakshatras) &&
      typeof p.nakshatra === 'number'
    ) {
      var nObj = p.nakshatras.find(function (n) {
        return n && n.index === p.nakshatra;
      });
      if (
        nObj &&
        typeof nObj.name === 'string'
      ) {
        nakshatraHindi =
          NAKSHATRA_MAP[nObj.name] || nObj.name;
      }
    } else if (typeof p.nakshatra === 'string') {
      nakshatraHindi =
        NAKSHATRA_MAP[p.nakshatra] || p.nakshatra;
    }

    var vikramSamvat = null;
    if (
      p.samvat &&
      typeof p.samvat.vikram === 'number' &&
      p.samvat.vikram > 2000
    ) {
      vikramSamvat = p.samvat.vikram;
    }

     var yogaHindi = '—';
    if (
      Array.isArray(p.yogas) &&
      typeof p.yoga === 'number'
    ) {
      var yObj = p.yogas.find(function (y) {
        return y && y.index === p.yoga;
      });

      if (
        yObj &&
        typeof yObj.name === 'string'
      ) {
        // YOGA_MAP यहाँ लागू किया गया है
        yogaHindi =
          YOGA_MAP[yObj.name] || yObj.name;
      }
    } else if (typeof p.yoga === 'string') {
      // YOGA_MAP यहाँ लागू किया गया है
      yogaHindi =
        YOGA_MAP[p.yoga] || p.yoga;
    }

    var karanaHindi = '—';
    if (
      Array.isArray(p.karanas) &&
      typeof p.karana === 'number'
    ) {
      var kObj = p.karanas.find(function (k) {
        return k && k.index === p.karana;
      });

      if (
        kObj &&
        typeof kObj.name === 'string'
      ) {
        // KARANA_MAP यहाँ लागू किया गया है
        karanaHindi =
          KARANA_MAP[kObj.name] || kObj.name;
      }
    } else if (typeof p.karana === 'string') {
      // KARANA_MAP यहाँ लागू किया गया है
      karanaHindi =
        KARANA_MAP[p.karana] || p.karana;
    }

    return {
      tithi: tithiHindi,
      paksha: pakshaHindi,
      masa: masaHindi,
      nakshatra: nakshatraHindi,
      yoga: yogaHindi,
      karana: karanaHindi,
      vikramSamvat: vikramSamvat
    };
  }

  /* ============================================================
     DAY PANCHANG
     Only actual eclipse dates.
     ============================================================ */

  function getDayPanchang(
    eclipseDate,
    observer,
    api,
    timeZone
  ) {
    var getPanchangam = resolveFunction(
      api,
      'getPanchangam'
    );

    if (typeof getPanchangam !== 'function') {
      throw new Error(
        'getPanchangam उपलब्ध नहीं है।'
      );
    }

    var p = getPanchangam(
      eclipseDate,
      observer,
      {
        timezoneOffset: timeZone ? offsetMinutesAt(eclipseDate, timeZone) : TZ_OFFSET,
        calendarType: 'purnimanta'
      }
    );

        return {
      fields: extractPanchangFields(p),

      sunrise:
        p && p.sunrise
          ? toDate(p.sunrise)
          : null,

      sunset:
        p && p.sunset
          ? toDate(p.sunset)
          : null,

      moonrise:
        p && p.moonrise
          ? toDate(p.moonrise)
          : null,

      moonset:
        p && p.moonset
          ? toDate(p.moonset)
          : null
    };
  }

  /* ============================================================
     UI STYLES
     ============================================================ */

  function renderStyles() {
    if (
      document.getElementById(
        'ohd-eclipse-panchang-styles'
      )
    ) {
      return;
    }

    var style = document.createElement('style');
    style.id = 'ohd-eclipse-panchang-styles';
    style.textContent = `
      .ohd-eclipse-wrap { width: 100%; }

      .ohd-eclipse-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        align-items: center;
        margin-bottom: 10px;
      }
      .ohd-eclipse-field {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
      }
      .ohd-eclipse-field select {
        min-width: 90px;
        padding: 7px 9px;
        border-radius: 7px;
      }
      .ohd-eclipse-year-nav {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }

      .ohd-eclipse-year-nav button {
        padding: 7px 11px;
        border-radius: 7px;
        cursor: pointer;
        border: 1px solid rgba(0,0,0,.16);
        background: transparent;
        font-weight: 600;
      }

      .ohd-eclipse-year-nav button:disabled {
        opacity: .45;
        cursor: default;
    }
      .ohd-eclipse-loc {
        flex: 1 1 240px;
        min-width: 0;
      }
      .ohd-eclipse-loc-name { font-weight: 700; }

      .ohd-eclipse-location-heading {
        font-size: .88em;
        opacity: .75;
        margin-bottom: 3px;
      }
      .ohd-eclipse-location-title {
        margin: 0;
        font-size: 1.15em;
      }
      .ohd-eclipse-location-subtitle {
        margin-top: 3px;
        font-size: .82em;
        opacity: .68;
      }

      .ohd-eclipse-hint {
        margin: 6px 0 18px;
        font-size: .9em;
        opacity: .78;
      }

      .ohd-eclipse-location-tools {
        margin: 12px 0 18px;
      }
      .ohd-eclipse-city-field { display:flex; flex-direction:column; gap:6px; max-width:440px; margin-bottom:10px; font-weight:700; }
      .ohd-eclipse-city-field select { width:100%; min-width:0; padding:10px; border:1px solid rgba(0,0,0,.2); border-radius:7px; background:transparent; color:inherit; }
      .ohd-eclipse-location-search {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
      }
      .ohd-eclipse-location-search > .ohd-query-wrap { flex:1 1 220px; width:auto; }
      .ohd-eclipse-location-search > .ohd-query-wrap > input { min-height:44px; }
      .ohd-eclipse-location-search input {
        flex: 1 1 220px;
        min-width: 0;
        padding: 9px 10px;
        border-radius: 7px;
        border: 1px solid rgba(0,0,0,.2);
      }
      .ohd-eclipse-location-search button,
      .ohd-eclipse-gps button {
        padding: 9px 12px;
        border-radius: 7px;
        cursor: pointer;
      }
      .ohd-eclipse-gps { margin-top: 8px; }
      .ohd-eclipse-location-results { margin-top: 8px; }
      .ohd-eclipse-location-result {
        display: block;
        width: 100%;
        text-align: left;
        margin: 5px 0;
        padding: 9px 10px;
        border-radius: 7px;
        border: 1px solid rgba(0,0,0,.12);
        background: transparent;
        cursor: pointer;
      }

      .ohd-eclipse-card {
        margin: 0 0 18px;
        padding: 16px;
        border-radius: 12px;
        border: 1px solid rgba(0,0,0,.13);
      }
      .ohd-eclipse-card h3 { margin-top: 0; }
      .ohd-eclipse-card-location { margin: 5px 0 12px !important; font-size: .9em; font-weight: 600; opacity: .82; }
      .ohd-eclipse-card p { margin: 7px 0; }

      .ohd-eclipse-visibility-note {
        margin: 12px 0;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid rgba(0,0,0,.10);
      }
      .ohd-eclipse-local-duration {
        margin: 14px 0;
        padding: 11px 13px;
        border-radius: 9px;
        background: #fff8e1;
        border: 1px solid #f0d98a;
        text-align: center;
      }

      .ohd-eclipse-local-duration-time {
        margin-top: 5px;
        font-size: 1.05em;
        font-weight: 700;
      }

      .ohd-eclipse-local-duration-total {
        margin-top: 4px;
        font-size: .88em;
        opacity: .78;
      }
      .ohd-eclipse-panchang-details {
        margin-top: 14px;
        border-top: 1px solid rgba(0,0,0,.12);
      }
      .ohd-eclipse-panchang-details summary {
        cursor: pointer;
        padding: 12px 4px;
        font-weight: 700;
        list-style: none;
        user-select: none;
      }
      .ohd-eclipse-panchang-details summary::-webkit-details-marker {
        display: none;
      }
      .ohd-eclipse-panchang-details summary::after {
        content: "+";
        float: right;
        font-weight: 700;
      }
      .ohd-eclipse-panchang-details[open] summary::after {
        content: "-";
      }
      .ohd-eclipse-panchang-inner {
        padding: 4px 0 10px;
      }

      .ohd-panchang-row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 0;
        border-bottom: 1px solid rgba(0,0,0,.07);
      }
      .ohd-panchang-row:last-child {
        border-bottom: 0;
      }
      .ohd-panchang-row span { opacity: .78; }
      .ohd-panchang-row strong { text-align: right; }

      .ohd-purashcharan-card {
        margin-top: 24px;
        padding: 18px;
        border-radius: 12px;
        border: 1px solid rgba(0,0,0,.13);
      }
      .ohd-purashcharan-card hr {
  margin: 20px 0;
  border: 0;
  border-top: 1px solid rgba(0,0,0,.12);
}
      .ohd-purashcharan-card h2 { margin-top: 0; }
      .ohd-purashcharan-card p { line-height: 1.7; }

      .ohd-shloka {
        margin: 14px 0;
        padding: 12px 14px;
        text-align: center;
        font-weight: 600;
        line-height: 1.9;
      }

      .ohd-purashcharan-link {
        display: block;
        padding: 12px 14px;
        border-radius: 8px;
        text-decoration: none;
        font-weight: 700;
        border: 1px solid rgba(0,0,0,.13);
      }

      .ohd-eclipse-loading,
      .ohd-eclipse-error,
      .ohd-eclipse-none {
        padding: 12px;
      }
    `;

    document.head.appendChild(style);
  }

  /* ============================================================
     UI SHELL
     ============================================================ */

  function buildYearOptions(selected) {
    var html = '';
    for (
      var y = YEAR_MIN;
      y <= YEAR_MAX;
      y++
    ) {
      html +=
        '<option value="' +
        y +
        '"' +
        (y === selected ? ' selected' : '') +
        '>' +
        y +
        '</option>';
    }
    return html;
  }

  function renderShell(
    container,
    year,
    location
  ) {
    var app = container.querySelector(
      '#' + APP_CONTAINER_ID
    );

    if (!app) {
      app = document.createElement('div');
      app.id = APP_CONTAINER_ID;
      app.className = 'ohd-eclipse-app';

      /*
       * Never replace the outer static HTML.
       */
      container.appendChild(app);
    }

    app.innerHTML = [
      '<div class="ohd-eclipse-wrap">',

      '<div class="ohd-eclipse-controls">',

      '<div class="ohd-eclipse-year-nav">',

      '<label class="ohd-eclipse-field">',
      '<span>वर्ष:</span>',
      '<select id="ohd-eclipse-year">',
      buildYearOptions(year),
      '</select>',
      '</label>',

      '<button',
      ' type="button"',
      ' id="ohd-eclipse-prev-year"',
      year <= YEAR_MIN ? ' disabled' : '',
      '>',
      '← ',
      year - 1,
      '</button>',

      '<button',
      ' type="button"',
      ' id="ohd-eclipse-next-year"',
      year >= YEAR_MAX ? ' disabled' : '',
      '>',
      year + 1,
      ' का ग्रहण देखें →',
      '</button>',

      '</div>',

      '<div class="ohd-eclipse-loc">',

      '<div class="ohd-eclipse-location-heading">',
      '📍 चयनित शहर / स्थान',
      '</div>',

      '<h2 class="ohd-eclipse-location-title" id="ohd-eclipse-loc-name">',
      esc(
        locationDisplayName(location)
      ),
      '</h2>',

      '<div class="ohd-eclipse-location-subtitle" id="ohd-eclipse-location-subtitle">',
      esc(
        String(location && (location.city || location.name) || 'चयनित स्थान') +
        ' के अक्षांश-देशांतर के आधार पर ग्रहण की गणना'
      ),
      '</div>',

      '</div>',

      '</div>',

      '<div class="ohd-eclipse-location-tools">',
      '<label class="ohd-eclipse-city-field"><span>प्रमुख शहर चुनें (46 शहर)</span>',
      '<select id="ohd-eclipse-city-select" aria-label="शहर चुनें">',
      buildCityOptions(location),
      '</select></label>',

      '<div class="ohd-eclipse-location-search">',
      '<input',
      ' id="ohd-eclipse-location-input"',
      ' type="search"',
      ' value="' + esc(location && (location.city || location.name) || '') + '"',
      ' placeholder="शहर / स्थान खोजें..."',
      ' autocomplete="off">',
      '<button',
      ' type="button"',
      ' id="ohd-eclipse-location-search-btn">',
      'स्थान खोजें',
      '</button>',
      '</div>',

      '<div class="ohd-eclipse-gps">',
      '<button',
      ' type="button"',
      ' id="ohd-eclipse-gps-btn">',
      '📍 वर्तमान स्थान का उपयोग करें',
      '</button>',
      '</div>',

      '<div',
      ' id="ohd-eclipse-location-results"',
      ' class="ohd-eclipse-location-results">',
      '</div>',

      '</div>',

      '<div class="ohd-eclipse-hint">',
      esc(LOCATION_HINT),
      '</div>',

      '<div',
      ' class="ohd-eclipse-results"',
      ' id="ohd-eclipse-results">',
      '</div>',

      '</div>'
    ].join('');
  }

  function getApp(container) {
    if (!container) {
      return null;
    }
    return container.querySelector(
      '#' + APP_CONTAINER_ID
    );
  }

  function setResults(container, html) {
    var app = getApp(container);
    if (!app) return;
    var box = app.querySelector(
      '#ohd-eclipse-results'
    );
    if (box) {
      box.innerHTML = html;
    }
  }

  function renderLoading(container, message) {
    setResults(
      container,
      '<p class="ohd-eclipse-loading">' +
        esc(message) +
        '</p>'
    );
  }

  function renderError(container, message) {
    setResults(
      container,
      '<p class="ohd-eclipse-error">' +
        esc(message) +
        '</p>'
    );
  }

  function setLocationLabel(container, location, preserveQuery) {
    var app = getApp(container);
    if (!app) return;
    var el = app.querySelector(
      '#ohd-eclipse-loc-name'
    );
    if (!el) return;
    el.textContent = locationDisplayName(
      location
    );

    /* Keep the explanatory details synchronized with the active city. */
    var subtitle = app.querySelector(
      '#ohd-eclipse-location-subtitle'
    );
    if (subtitle) {
      subtitle.textContent =
        String(location && (location.city || location.name) || 'चयनित स्थान') +
        ' के अक्षांश-देशांतर के आधार पर ग्रहण की गणना';
    }

    var citySelect = app.querySelector('#ohd-eclipse-city-select');
    if (citySelect) { var preset = findPresetCity(location); citySelect.value = preset ? String(preset.id) : ''; }

    /* Keep the search field synchronized with the active city. */
    var input = app.querySelector(
      '#ohd-eclipse-location-input'
    );
    if (input && !preserveQuery) {
      input.value = String(
        location && (location.city || location.name) || ''
      );
      var clear=input.parentElement.querySelector(".ohd-query-clear");
      if(clear)clear.hidden=!input.value;
    }
  }

  /* ============================================================
     LOCATION SEARCH
     ============================================================ */

  async function searchLocation(query) {
    var url =
      'https://nominatim.openstreetmap.org/search' +
      '?format=json' +
      '&addressdetails=1' +
      '&q=' +
      encodeURIComponent(query) +
      '&limit=10' +
      '&countrycodes=in';

    var response = await fetch(url, {
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(
        'स्थान खोजने में समस्या हुई।'
      );
    }

    var results = await response.json();

    if (!Array.isArray(results)) {
      return [];
    }

    /*
     * City / town / village / municipality को
     * state / county से स्पष्ट रूप से ऊपर रखें।
     *
     * इससे "Uttarakhand, India" जैसे state-level
     * परिणाम किसी शहर के ऊपर नहीं आएंगे।
     */
    results.sort(function (a, b) {
      return (
        locationSearchScore(b) -
        locationSearchScore(a)
      );
    });

    return results;
  }

  function locationSearchScore(item) {
    var address =
      item && item.address
        ? item.address
        : {};

    var score = 0;

    /*
     * वास्तविक शहर/कस्बा/गाँव
     */
    if (address.city) score += 100;
    else if (address.town) score += 95;
    else if (address.village) score += 90;
    else if (address.municipality) score += 85;

    /*
     * छोटे स्थानीय क्षेत्र — उपयोगी हैं,
     * लेकिन शहर से नीचे।
     */
    else if (address.city_district) score += 60;
    else if (address.suburb) score += 55;

    /*
     * county/district को city नहीं मानना है।
     */
    else if (address.county) score += 20;

    /*
     * केवल state/region वाले परिणाम सबसे नीचे।
     */
    else if (address.state) score += 0;
    else score -= 10;

    /*
     * Search result के type से अतिरिक्त संकेत।
     */
    var type = String(
      item && item.type
        ? item.type
        : ''
    ).toLowerCase();

    if (
      type === 'city' ||
      type === 'town' ||
      type === 'village' ||
      type === 'municipality'
    ) {
      score += 20;
    }

    if (
      type === 'state' ||
      type === 'region'
    ) {
      score -= 50;
    }

    return score;
  }

  function resultToLocation(item) {
    if (!item || typeof item !== 'object') {
      return null;
    }

    var address = item.address || {};

    /*
     * केवल वास्तविक city/town/village/
     * municipality को city मानें।
     *
     * county को city नहीं बनाएँगे।
     */
    var city =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      '';

    var stateName = address.state || '';

    var lat = parseFloat(item.lat);
    var lon = parseFloat(item.lon);

    if (
      !isFinite(lat) ||
      !isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      return null;
    }

    /*
     * State-only result को reject करें।
     *
     * उदाहरण:
     * "Uttarakhand, India"
     *
     * इसे Panchang calculation location नहीं बनाएँगे।
     */
    if (!city) {
      return null;
    }

    var name = [
      city,
      stateName,
      'भारत'
    ]
      .filter(Boolean)
      .join(', ');

    return normalizeLocation({
      name:
        name ||
        item.display_name ||
        'चयनित स्थान',

      lat: lat,
      lon: lon,

      /*
       * Nominatim सामान्यतः elevation नहीं देता।
       * इसलिए 0 केवल default है; location के
       * lat/lon को किसी state representative
       * coordinate से replace नहीं किया जा रहा।
       */
      elevation: 0,

      state: stateName,
      city: city
    });
  }

  /* ============================================================
     ECLIPSE DISCOVERY
     ============================================================ */

  function transitionToCandidate(
    endTime,
    tithiIndex
  ) {
    var end = toDate(endTime);
    if (!end) {
      return null;
    }

    /*
     * Convert transition instant to
     * IST civil date.
     */
    var ist = new Date(
      end.getTime() + TZ_OFFSET * 60000
    );
    var year = ist.getUTCFullYear();
    var month = ist.getUTCMonth();
    var day = ist.getUTCDate();

    /*
     * Local noon IST represented as UTC.
     */
    var noonUtc = new Date(
      Date.UTC(
        year,
        month,
        day,
        12,
        0,
        0
      ) -
        TZ_OFFSET * 60000
    );

    return {
      date: noonUtc,
      tithiIndex: tithiIndex,
      yearIst: year
    };
  }

  async function discoverEclipses(
    year,
    location,
    api,
    month
  ) {
    var module = api && (api.module || api);
    if (!module) {
      throw new Error(
        'Panchangam module उपलब्ध नहीं है।'
      );
    }

    var findTithiTransitions =
      module.findTithiTransitions;
    var getGrahana =
      module.getGrahana || api.getGrahana;
    var Observer =
      api.Observer || module.Observer;

    if (
      typeof findTithiTransitions !==
      'function'
    ) {
      throw new Error(
        'findTithiTransitions उपलब्ध नहीं है।'
      );
    }
    if (typeof getGrahana !== 'function') {
      throw new Error(
        'getGrahana उपलब्ध नहीं है।'
      );
    }
    if (typeof Observer !== 'function') {
      throw new Error(
        'Observer उपलब्ध नहीं है।'
      );
    }

    // Monthly cards are assigned by local first contact. Include adjacent IST
    // days for eclipses crossing midnight or an international month boundary.
    var monthly = month !== undefined;
    if (monthly && (!Number.isInteger(month) || month < 1 || month > 12)) {
      throw new RangeError('Expected a month from 1 to 12');
    }
    var firstMonth = monthly ? month - 1 : 0;
    var afterMonth = monthly ? month : 12;
    var padding = (monthly ? 2 : 1) * 86400000;
    var start = new Date(Date.UTC(year, firstMonth, 1) - TZ_OFFSET * 60000 - padding);
    var end = new Date(Date.UTC(year, afterMonth, 1) - TZ_OFFSET * 60000 + padding);

    log(
      'Discovery:',
      year,
      locationDisplayName(location)
    );

    /*
     * Important:
     * This is the validated candidate discovery.
     */
    var raw = findTithiTransitions(start, end);
    var transitions = Array.isArray(raw)
      ? raw
      : [];

    var candidates = [];
    transitions.forEach(function (transition) {
      if (!transition) {
        return;
      }

      /*
       * 14 = Purnima
       * 29 = Amavasya
       */
      if (
        transition.index !== 14 &&
        transition.index !== 29
      ) {
        return;
      }

      var candidate = transitionToCandidate(
        transition.endTime,
        transition.index
      );

      if (!candidate) {
        return;
      }

      // findTithiTransitions clips its final row to the search endpoint.
      if (toDate(transition.endTime).getTime() === end.getTime()) {
        return;
      }

      candidates.push(candidate);
    });

    /*
     * Observer is location-specific.
     */
    var observer = new Observer(
      location.lat,
      location.lon,
      location.elevation || 0
    );

    var results = [];

    /*
     * Only candidates are sent to
     * getGrahana().
     */
    for (var i = 0; i < candidates.length; i++) {
      var candidate = candidates[i];
      var grahana = null;

      try {
        grahana = getGrahana(
          candidate.tithiIndex,
          candidate.date,
          observer,
          TZ_OFFSET
        );
      } catch (e) {
        logErr('getGrahana failed:', e);
      }

      // The IST civil year belongs to first contact, not the candidate tithi end.
      if (grahana && (monthly || canonicalEclipseDate(grahana, candidate.date).getUTCFullYear() === year)) {
        results.push({
          date: candidate.date,
          grahan: grahana
        });
      }

      /*
       * Keep browser responsive.
       */
      if (i % 5 === 0) {
        await yieldToMain();
      }
    }

    /*
     * Remove duplicate type + peak.
     */
    var seen = Object.create(null);
    var unique = [];
    results.forEach(function (item) {
      var g = item.grahan;
      var peak =
        g &&
        g.contact &&
        toDate(g.contact.peak);
      var peakMs = peak
        ? peak.getTime()
        : item.date.getTime();
      var key =
        String(g.type || '') + '|' + peakMs;
      if (seen[key]) {
        return;
      }
      seen[key] = true;
      unique.push(item);
    });

    unique.sort(function (a, b) {
      var peakA =
        a.grahan &&
        a.grahan.contact &&
        toDate(a.grahan.contact.peak);
      var peakB =
        b.grahan &&
        b.grahan.contact &&
        toDate(b.grahan.contact.peak);
      var timeA = peakA
        ? peakA.getTime()
        : a.date.getTime();
      var timeB = peakB
        ? peakB.getTime()
        : b.date.getTime();
      return timeA - timeB;
    });

    return unique;
  }

  /* ============================================================
     PANCHANG HTML
     ============================================================ */

  function renderPanchangDetails(
    dayPanchang,
    eclipseDate
  ) {
    var fields = dayPanchang.fields || {};
    var sunrise = dayPanchang.sunrise
      ? fmtTime(dayPanchang.sunrise, TZ_OFFSET)
      : '—';
    var sunset = dayPanchang.sunset
      ? fmtTime(dayPanchang.sunset, TZ_OFFSET)
      : '—';

    var rows = [
      [
        'विक्रम संवत्',
        fields.vikramSamvat
          ? String(fields.vikramSamvat)
          : '—'
      ],
      [
        'मास',
        fields.masa || '—'
      ],
      [
        'पक्ष',
        fields.paksha || '—'
      ],
      [
        'तिथि',
        fields.tithi || '—'
      ],
      [
        'नक्षत्र',
        fields.nakshatra || '—'
      ],
      [
        'योग',
        fields.yoga || '—'
      ],
      [
        'करण',
        fields.karana || '—'
      ],
      [
        'वार',
        fmtWeekday(
          eclipseDate,
          TZ_OFFSET
        )
      ],
      [
        'सूर्योदय',
        sunrise
      ],
      [
        'सूर्यास्त',
        sunset
      ],
      [
        'चंद्रोदय',
        dayPanchang.moonrise
          ? fmtTime(dayPanchang.moonrise, TZ_OFFSET)
          : '—'
      ],
      [
        'चंद्रास्त',
        dayPanchang.moonset
          ? fmtTime(dayPanchang.moonset, TZ_OFFSET)
          : '—'
      ]
    ];

    return [
      '<details class="ohd-eclipse-panchang-details">',
      '<summary>',
      '📅 इस ग्रहण-दिन का पंचांग देखें',
      '</summary>',
      '<div class="ohd-eclipse-panchang-inner">',
      rows
        .map(function (row) {
          return [
            '<div class="ohd-panchang-row">',
            '<span>',
            esc(row[0]),
            '</span>',
            '<strong>',
            esc(row[1]),
            '</strong>',
            '</div>'
          ].join('');
        })
        .join(''),
      '</div>',
      '</details>'
    ].join('');
  }

  /* ============================================================
     VISIBILITY
     ============================================================ */
  function isSolarEclipse(g) {
    var type = String(g && g.type || '').toLowerCase();
    return (
      type.indexOf('surya') !== -1 ||
      type.indexOf('solar') !== -1
    );
  }

  function getGrahanBodyInterval(g) {
    var first =
      g && g.contact
        ? toDate(g.contact.firstContact)
        : null;
    var last =
      g && g.contact
        ? toDate(g.contact.lastContact)
        : null;

    if (!first || !last || last.getTime() <= first.getTime()) {
      return null;
    }

    return { start: first, end: last };
  }

  function normalizeIntervals(intervals) {
    var ordered = intervals
      .filter(function (interval) {
        return (
          interval &&
          interval.start &&
          interval.end &&
          interval.end.getTime() > interval.start.getTime()
        );
      })
      .sort(function (a, b) {
        return a.start.getTime() - b.start.getTime();
      });

    var normalized = [];
    ordered.forEach(function (interval) {
      var previous = normalized[normalized.length - 1];
      if (
        previous &&
        interval.start.getTime() <= previous.end.getTime()
      ) {
        if (interval.end.getTime() > previous.end.getTime()) {
          previous.end = interval.end;
        }
        return;
      }
      normalized.push({
        start: interval.start,
        end: interval.end
      });
    });

    return normalized;
  }

  function getLunarHorizonIntervals(dayPanchangs) {
    var rises = [];
    var sets = [];

    dayPanchangs.forEach(function (day) {
      var rise = toDate(day && day.moonrise);
      var set = toDate(day && day.moonset);
      if (rise) rises.push(rise);
      if (set) sets.push(set);
    });

    rises.sort(function (a, b) {
      return a.getTime() - b.getTime();
    });
    sets.sort(function (a, b) {
      return a.getTime() - b.getTime();
    });

    return normalizeIntervals(
      rises.map(function (rise) {
        var nextRise = rises.find(function (candidate) { return candidate.getTime() > rise.getTime(); });
        var set = sets.find(function (candidate) {
          return candidate.getTime() > rise.getTime();
        });
        return set && (!nextRise || set.getTime() < nextRise.getTime()) ? { start: rise, end: set } : null;
      })
    );
  }

  function getSolarHorizonIntervals(dayPanchangs) {
    var sunrises = [];
    var sunsets = [];

    dayPanchangs.forEach(function (day) {
      var sunrise = toDate(day && day.sunrise);
      var sunset = toDate(day && day.sunset);
      if (sunrise) sunrises.push(sunrise);
      if (sunset) sunsets.push(sunset);
    });

    sunrises.sort(function (a, b) {
      return a.getTime() - b.getTime();
    });
    sunsets.sort(function (a, b) {
      return a.getTime() - b.getTime();
    });

    return normalizeIntervals(
      sunrises.map(function (sunrise) {
        var nextRise = sunrises.find(function (candidate) { return candidate.getTime() > sunrise.getTime(); });
        var sunset = sunsets.find(function (candidate) {
          return candidate.getTime() > sunrise.getTime();
        });
        return sunset && (!nextRise || sunset.getTime() < nextRise.getTime()) ? { start: sunrise, end: sunset } : null;
      })
    );
  }

  function getLocalVisibility(g, dayPanchangs) {
    // The astronomy engine's solar obscuration check is already observer-specific.
    // Never let a horizon-only overlap turn a geometrically invisible solar eclipse visible.
    if (g && g.isVisible === false) {
      return {
        localVisible: false,
        localStatus: 'अदृश्य',
        visibleStart: null,
        visibleEnd: null,
        visibleDuration: 0,
        grastodaya: false,
        grastasta: false
      };
    }

    var eclipse = getGrahanBodyInterval(g);
    if (!eclipse) {
      return {
        localVisible: false,
        localStatus: 'अदृश्य',
        visibleStart: null,
        visibleEnd: null,
        visibleDuration: 0,
        grastodaya: false,
        grastasta: false
      };
    }

    var intervals = isSolarEclipse(g)
      ? getSolarHorizonIntervals(dayPanchangs)
      : getLunarHorizonIntervals(dayPanchangs);
    var segments = [];
    var grastodaya = false;
    var grastasta = false;

    intervals.forEach(function (interval) {
      var start = new Date(Math.max(
        eclipse.start.getTime(),
        interval.start.getTime()
      ));
      var end = new Date(Math.min(
        eclipse.end.getTime(), interval.end.getTime()));

      if (end.getTime() <= start.getTime()) return;

      segments.push({ start: start, end: end });
      if (
        interval.start.getTime() > eclipse.start.getTime() &&
        interval.start.getTime() < eclipse.end.getTime()
      ) {
        grastodaya = true;
      }
      if (
        interval.end.getTime() > eclipse.start.getTime() &&
        interval.end.getTime() < eclipse.end.getTime()
      ) {
        grastasta = true;
      }
    });

    segments = normalizeIntervals(segments);
    if (!segments.length) {
      return {
        localVisible: false,
        localStatus: 'अदृश्य',
        visibleStart: null,
        visibleEnd: null,
        visibleDuration: 0,
        grastodaya: false,
        grastasta: false
      };
    }

    var visibleStart = segments[0].start;
    var visibleEnd = segments[segments.length - 1].end;
    var visibleDuration = segments.reduce(function (total, segment) {
      return total + segment.end.getTime() - segment.start.getTime();
    }, 0);
    var localStatus = grastodaya && grastasta
      ? 'ग्रस्तोदय एवं ग्रस्तास्त'
      : grastodaya
        ? 'ग्रस्तोदय'
        : grastasta
          ? 'ग्रस्तास्त'
          : 'दृश्य';

    return {
      localVisible: true,
      localStatus: localStatus,
      visibleStart: visibleStart,
      visibleEnd: visibleEnd,
      visibleDuration: visibleDuration,
      grastodaya: grastodaya,
      grastasta: grastasta
    };
  }

  function renderVisibility(visibility, location) {
  var placeName = 'चयनित स्थान';

  if (location) {
    var fullName = locationDisplayName(location);

    if (fullName && fullName !== 'अपने शहर का नाम डालें') {
      placeName = String(fullName)
        .split(',')
        .map(function (part) {
          return part.trim();
        })
        .filter(function (part) {
          return part;
        })[0] || placeName;
    }
  }

  if (visibility && visibility.localVisible) {
    return [
      '<p><strong>दृश्यता:</strong> ',
      '<span style="color:green;font-weight:700;">✓</span> ',
      esc(placeName),
      ' में ',
      esc(visibility.localStatus),
      '</p>'
    ].join('');
  }

  return [
    '<p><strong>दृश्यता:</strong> ',
    esc(placeName),
    ' में अदृश्य</p>',
    '<div class="ohd-eclipse-visibility-note">',
    'इस चयनित स्थान पर ग्रहण का कोई स्थानीय उदय-अस्त overlap नहीं है।',
    '</div>'
  ].join('');
}

function renderLocalVisibilityDetails(visibility) {
    if (!visibility || !visibility.localVisible) return '';

    var minutes = Math.round(visibility.visibleDuration / 60000);
    var duration = Math.floor(minutes / 60) + ' घं ' +
      (minutes % 60) + ' मि';

    return [
      '<div class="ohd-eclipse-local-duration">',
      '<strong>स्थानीय दृश्य अवधि</strong>',
      '<div class="ohd-eclipse-local-duration-time">',
      esc(fmtDateTime(visibility.visibleStart, TZ_OFFSET)),
      ' से ',
      esc(fmtDateTime(visibility.visibleEnd, TZ_OFFSET)),
      '</div>',
      '<div class="ohd-eclipse-local-duration-total">',
      'कुल अवधि: ', esc(duration),
      '</div>',
      '</div>'
    ].join('');
  }

  function getEclipseDayPanchangs(
    eclipseDate,
    observer,
    api,
    timeZone
  ) {
    return [-1, 0, 1].map(function (offset) {
      var date = timeZone
        ? addLocalCivilDays(eclipseDate, offset, timeZone)
        : addIstCivilDays(eclipseDate, offset);
      return date
        ? getDayPanchang(date, observer, api, timeZone)
        : null;
    });
  }

  /* ============================================================
     ECLIPSE CARD
     ============================================================ */

  function isEclipseRitualApplicable(g, visibility) {
    return Boolean(g && visibility && visibility.localVisible &&
      String(g.subtype || '').trim().toLowerCase() !== 'penumbral');
  }

  function renderEclipseLocationLabel(location) {
    var city = String(location && (location.city || location.name) || 'चयनित स्थान').trim();
    var stateName = String(location && location.state || '').trim();
    var place = [city, stateName].filter(Boolean).join(', ');
    return '<p class="ohd-eclipse-card-location"><strong>📍 गणना का स्थान:</strong> ' +
      esc(place || 'चयनित स्थान') + '</p>';
  }


  // Nirnayasindhu, Grahana-nirnaya; Muhurta Ganapati 13.30:
  // Count from the natal Moon sign TO the eclipsed luminary's sign, inclusively.
  var ECLIPSE_RASHIS = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
    'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'];

  function eclipseRashiPhala(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 12) return null;
    var result = { favorable: [], medium: [], unfavorable: [] };
    ECLIPSE_RASHIS.forEach(function (name, natal) {
      var distance = (index - natal + 12) % 12 + 1;
      var category = [3, 6, 10, 11].indexOf(distance) >= 0 ? 'favorable' :
        [2, 5, 7, 9].indexOf(distance) >= 0 ? 'medium' : 'unfavorable';
      result[category].push(name);
    });
    return result;
  }

  function getEclipseZodiac(g, api) {
    var peak = g && g.contact && g.contact.peak;
    if (!peak || !toDate(peak)) return null;
    var body = g.type === 'Surya Grahan' ? 'Sun' :
      g.type === 'Chandra Grahan' ? 'Moon' : null;
    var position = resolveFunction(api, 'getPlanetaryPosition');
    var ayanamsa = resolveFunction(api, 'getAyanamsa');
    if (!body || !position || !ayanamsa) return null;
    function at(value) {
      if (!value) return null;
      var date = toDate(value);
      if (!date || !Number.isFinite(date.getTime())) return null;
      var ayan = ayanamsa(date);
      if (!Number.isFinite(ayan)) return null;
      var p = position(body, date, ayan);
      if (!p || !Number.isFinite(p.longitude)) return null;
      var lon = ((p.longitude % 360) + 360) % 360;
      return { rashi: Math.floor(lon / 30), nakshatra: Math.floor(lon * 27 / 360) };
    }
    try {
      var middle = at(peak);
      if (!middle) return null;
      var first = at(g.contact.firstContact);
      var last = at(g.contact.lastContact);
      var nakshatraNames = Object.keys(NAKSHATRA_MAP);
      return {
        rashi: middle.rashi,
        name: ECLIPSE_RASHIS[middle.rashi],
        nakshatra: NAKSHATRA_MAP[nakshatraNames[middle.nakshatra]],
        boundaryChange: !!((first && first.rashi !== middle.rashi) ||
          (last && last.rashi !== middle.rashi)),
        phala: eclipseRashiPhala(middle.rashi)
      };
    } catch (error) {
      logErr('Eclipse zodiac calculation failed:', error);
      return null;
    }
  }

  function renderEclipseZodiac(g, api) {
    var zodiac = getEclipseZodiac(g, api);
    if (!zodiac) return '';
    var phala = zodiac.phala;
    var html = '<section class="ohd-eclipse-zodiac" style="margin-top:12px;padding:12px;border:1px solid #d7b994;border-radius:8px">' +
      '<h4>ग्रहण की राशि एवं जन्मराशि के अनुसार फल</h4>' +
      '<p><strong>ग्रहण राशि:</strong> ' + esc(zodiac.name) + '</p>' +
      '<p><strong>ग्रहण नक्षत्र:</strong> ' + esc(zodiac.nakshatra) + '</p>' +
      '<p><small>ग्रहण के मध्य की निरयन भूकेन्द्रीय स्थिति के अनुसार। फल जन्मकालीन चन्द्र राशि से हैं।</small></p>';
    if (zodiac.boundaryChange) {
      html += '<p><small>ग्रहणकाल में राशि परिवर्तन है; नीचे दिया वर्गीकरण ग्रहण के मध्य की राशि पर आधारित है।</small></p>';
    }
    html += '<p><strong>शुभ (अनुकूल):</strong> ' + esc(phala.favorable.join(', ')) + '</p>' +
      '<p><strong>मध्यम:</strong> ' + esc(phala.medium.join(', ')) + '</p>' +
      '<p><strong>अशुभ (प्रतिकूल):</strong> ' + esc(phala.unfavorable.join(', ')) + '</p>' +
      '<p>जन्मराशि अथवा जन्मनक्षत्र में ग्रहण होने पर परम्परा में ग्रहणशान्ति का विधान है।</p>' +
      '<p><a href="' + esc(PURASHCHARANA_URL) + '">ग्रहण पीड़ाहर स्तोत्र एवं मन्त्र पुरश्चरण</a></p>' +
      '<p><small>आधार: निर्णयसिन्धु — ग्रहणनिर्णय; मुहूर्त गणपति 13.30; मत्स्यपुराण 67.2; शान्तिकुसुमाकर — उपरागशान्ति।</small></p></section>';
    return html;
  }

  function renderEclipseCard(
    item,
    observer,
    api,
  location
  ) {
    var g = item.grahan;
    
    if (window.__OHDEclipseDebug === true) {
  console.log(
    '[EclipsePanchang] Grahana object:',
    g
  );
    }
    
    if (!g) {
      return '';
    }

var eclipseDate = canonicalEclipseDate(g, item.date);

var dateStr = fmtDate(
  eclipseDate,
  TZ_OFFSET
);
var weekdayStr = getHindiWeekday(
  eclipseDate,
  TZ_OFFSET
);
    
    var html = '';

    html += '<div class="ohd-eclipse-card">';

 html +=
  '<h3>' +
  esc(dateStr) +
  ' — ' +
  esc(weekdayStr) +
  ' — ' +
  esc(getEclipseTypeHindi(g)) +
  '</h3>';

    html += renderEclipseLocationLabel(location);


    if (
      typeof g.obscuration === 'number' &&
      isFinite(g.obscuration)
    ) {
      html +=
        '<p><strong>आच्छादन:</strong> ' +
        (g.obscuration * 100).toFixed(1) +
        '%</p>';
    }

 if (g.contact) {

  if (g.contact.firstContact) {
    html +=
      '<p><strong>प्रथम स्पर्श:</strong><br>' +
      esc(
        fmtDateTime(
          g.contact.firstContact,
          TZ_OFFSET
        )
      ) +
      '</p>';
  }

  if (
    g.contact.totalityBegin &&
    g.contact.totalityEnd
  ) {
    html +=
      '<p><strong>पूर्णता:</strong><br>' +
      esc(
        fmtDateTime(
          g.contact.totalityBegin,
          TZ_OFFSET
        )
      ) +
      '<br>से<br>' +
      esc(
        fmtDateTime(
          g.contact.totalityEnd,
          TZ_OFFSET
        )
      ) +
      '</p>';
  }

  if (g.contact.peak) {
    html +=
      '<p><strong>मध्य:</strong><br>' +
      esc(
        fmtDateTime(
          g.contact.peak,
          TZ_OFFSET
        )
      ) +
      '</p>';
  }

  if (g.contact.lastContact) {
    html +=
      '<p><strong>मोक्ष:</strong><br>' +
      esc(
        fmtDateTime(
          g.contact.lastContact,
          TZ_OFFSET
        )
      ) +
      '</p>';
  }
}

    /*
     * Panchang is calculated ONLY here,
     * after a real eclipse is confirmed.
     */
    try {
      var eclipseDays = getEclipseDayPanchangs(
        eclipseDate,
        observer,
        api
      );
      var dayPanchang = eclipseDays[1];
      var visibility = getLocalVisibility(g, eclipseDays);

      var ritualApplicable = isEclipseRitualApplicable(g, visibility);
      if (!ritualApplicable) {
        if (String(g.subtype || '').trim().toLowerCase() === 'penumbral') {
          return '<div class="ohd-eclipse-card"><h3>' + esc(dateStr) +
            ' — ' + esc(getEclipseTypeHindi(g)) +
            '</h3>' + renderEclipseLocationLabel(location) + '<p>उपच्छाया ग्रहण में सूतक एवं ग्रहण संबंधी धार्मिक नियम लागू नहीं होते।</p></div>';
        }
        var invisibleCity = String(
          location && (location.city || location.name) || 'चयनित स्थान'
        ).trim();
        return '<div class="ohd-eclipse-card"><h3>' + esc(dateStr) +
          ' — ' + esc(getEclipseTypeHindi(g)) +
          '</h3>' + renderEclipseLocationLabel(location) + '<p>' + esc(invisibleCity) +
          ' में अदृश्य। सूतक मान्य नहीं है।</p></div>';
      }
 if (
  ritualApplicable && g.sutakKaal &&
  g.sutakKaal.start &&
  g.sutakKaal.end
) {
  html +=
    '<p><strong>सूतक काल:</strong><br>' +
    esc(
      fmtDateTime(
        g.sutakKaal.start,
        TZ_OFFSET
      )
    ) +
    '<br>से<br>' +
    esc(
      fmtDateTime(
        g.sutakKaal.end,
        TZ_OFFSET
      )
    ) +
    '</p>';
}

if (
  ritualApplicable && visibility.visibleStart &&
  visibility.visibleEnd
) {
  html +=
    '<p><strong>पुण्य काल:</strong><br>' +
    esc(
      fmtDateTime(
        visibility.visibleStart,
        TZ_OFFSET
      )
    ) +
    '<br>से<br>' +
    esc(
      fmtDateTime(
        visibility.visibleEnd,
        TZ_OFFSET
      )
    ) +
    '</p>';
}


      html += renderVisibility(visibility, location);
      html += renderLocalVisibilityDetails(visibility);
      html += renderPanchangDetails(dayPanchang, eclipseDate);
      html += renderEclipseZodiac(g, api);


    } catch (e) {
      logErr('Day Panchang failed:', e);
      throw e;
    }

    html += '</div>';

    return html;
  }

  /* ============================================================
     PURASHCHARANA CTA
     ============================================================ */

   function renderPurashcharanaCard() {
    return [
      '<section class="ohd-section ohd-purashcharan-card">',

      '<h2>📿 ग्रहण में दीक्षा और मन्त्र-पुरश्चरण</h2>',

      '<div class="ohd-shloka">',
      'ग्रस्तास्ते ग्रस्तोदये दीक्षा-पुरश्चरणयो-र्निषेधमाह- ग्रस्तास्ते द्युदिते नैव कुर्याद्दीक्षाजपं प्रिये।<br>',
      'कृते नाशो भवेदाशु ह्यायुः श्री-सुत-सम्पदाम्‌॥',
      '</div>',

      '<p>',
      '<strong>बृहत्तन्त्रसार में उद्धृत निर्देश के अनुसार</strong>, ',
      'ग्रस्तास्त और ग्रस्तोदय की स्थिति में ',
      'दीक्षा तथा मन्त्र-पुरश्चरण न करने का निषेध बताया गया है। ',
      'अतः ग्रहण का केवल होना ही पर्याप्त नहीं है; ',
      'ग्रहण के समय सूर्य या चंद्रमा की स्थानीय उदय-अस्त स्थिति ',
      'भी विचारणीय है।',
      '</p>',

      '<div class="ohd-eclipse-visibility-note">',
      '<p>',
      '<strong>ग्रस्तास्त:</strong> ',
      'ग्रहण प्रारम्भ होने के बाद सूर्य या चंद्रमा अस्त हो जाए ',
      'और उस समय ग्रहण का मोक्ष अभी न हुआ हो।',
      '</p>',

      '<p>',
      '<strong>ग्रस्तोदय:</strong> ',
      'ग्रहण प्रारम्भ हो जाने के बाद सूर्य या चंद्रमा उदित हो।',
      '</p>',
      '</div>',

      '<p>',
      'यहाँ ग्रस्तास्त/ग्रस्तोदय की पहचान स्थानीय ',
      'ग्रहण-स्पर्श, मोक्ष तथा सूर्य/चंद्रमा के उदय-अस्त ',
      'समय के आधार पर की जाती है।',
      '</p>',

      '<hr>',

      '<h3>📿 ग्रहणकालीन मन्त्र-जप और पुरश्चरण</h3>',

      '<p>',
      'ग्रहणकाल में मन्त्र-जप और पुरश्चरण के सम्बन्ध में ',
      'शास्त्रीय ग्रन्थों में विशेष विधि का वर्णन मिलता है। ',
      'स्पर्श से मोक्ष तक मन्त्र-जप तथा उसके पश्चात् ',
      'होम, तर्पण, अभिषेक और ब्राह्मण-भोजन आदि की विधि ',
      'विस्तार से जानने के लिए सम्पूर्ण आलेख देखें।',
      '</p>',

      '<div class="ohd-shloka">',
      'अथवान्य-प्रकारेण पौरश्चारणिको-विधिः।<br>',
      'चन्द्र-सूर्योपरागे च स्नात्वा प्रयत-मानसः।<br>',
      'स्पर्शनादि-विमोक्षान्तं जपेन्मन्त्रं समाहितः॥',
      '</div>',

      '<a',
      ' class="ohd-purashcharan-link"',
      ' href="',
      PURASHCHARANA_URL,
      '" target="_blank"',
      ' rel="noopener">',
      '📖 ग्रहण में मन्त्र-पुरश्चरण की सम्पूर्ण विधि पढ़ें →',
      '</a>',

      '</section>'
    ].join('');
  }

  /* ============================================================
     RENDER RESULTS
     ============================================================ */

  function renderEclipses(
    container,
    eclipses,
    location,
    api
  ) {
    var Observer =
      api.Observer ||
      (api.module && api.module.Observer);

    if (typeof Observer !== 'function') {
      throw new Error(
        'Observer उपलब्ध नहीं है।'
      );
    }

    var observer = new Observer(
      location.lat,
      location.lon,
      location.elevation || 0
    );

    var html = '';

    (eclipses || []).forEach(function (item) {
      html += renderEclipseCard(
        item,
        observer,
        api,
  location
      );
    });

    if (!html) {
      setResults(
        container,
        [
          '<p class="ohd-eclipse-none">',
          'वर्ष ',
          esc(
            String(
              state.controller
                ? state.controller.year
                : ''
            )
          ),
          ' में ',
          esc(locationDisplayName(location)),
          ' में कोई मान्य दृश्य ग्रहण ',
          'नहीं है।',
          '</p>'
        ].join('')
      );
      return;
    }

    html += renderPurashcharanaCard();

    setResults(container, html);
  }

  /* ============================================================
     CONTROLLER
     ============================================================ */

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

  function createController() {
    var searchGeneration=0;
    var locationRequest=0;
    var pendingCity=false;
    var sessionGps=false;
    var locationSelection=0;
    var restoreRequest=0;
    var ctl = {
      container: null,
      year: YEAR_MIN,
      location: null,
      api: null,

      /*
       * Every calculation gets a unique ID.
       * This prevents stale results from replacing
       * newer location/year results.
       */
      runId: 0,
      wired: false
    };
    function changeYear(year) {
      if (
        !isFinite(year) ||
        year < YEAR_MIN ||
        year > YEAR_MAX
      ) {
        return;
      }

      /*
       * नया वर्ष active करें।
       */
      ctl.year = year;

      /*
       * पुराने results हटाकर
       * नई year UI बनाएं।
       */
      renderShell(
        ctl.container,
        ctl.year,
        ctl.location
      );

      /*
       * renderShell() ने नया DOM बनाया है,
       * इसलिए controls फिर से wire करने होंगे।
       */
      ctl.wired = false;
      wireControls();

      /*
       * उसी selected location पर
       * नए वर्ष की वास्तविक calculation।
       */
      run();
    }
    async function run() {
      if (
        !ctl.container ||
        !ctl.location ||
        !ctl.api ||
        pendingCity
      ) {
        return;
      }

      var myRunId = ++ctl.runId;

      renderLoading(
        ctl.container,
        'ग्रहण की गणना जारी है...'
      );

      try {
        var eclipses = await discoverEclipses(
          ctl.year,
          ctl.location,
          ctl.api
        );

        /*
         * A newer run started.
         * Ignore this old result.
         */
        if (myRunId !== ctl.runId) {
          return;
        }

        renderEclipses(
          ctl.container,
          eclipses,
          ctl.location,
          ctl.api
        );
      } catch (e) {
        if (myRunId !== ctl.runId) {
          return;
        }
        logErr('Discovery failed:', e);
        renderError(
          ctl.container,
          'ग्रहण जानकारी लोड करने में त्रुटि। कृपया पुनः प्रयास करें।'
        );
      }
    }

    function attach(container) {
      ++ctl.runId;
      ctl.container = container;
      renderShell(
        container,
        ctl.year,
        ctl.location
      );
      ctl.wired = false;
      wireControls();
    }

    function wireControls() {
      if (ctl.wired) {
        return;
      }

       var yearSelect = ctl.container.querySelector(
        '#ohd-eclipse-year'
      );

      if (yearSelect) {
        yearSelect.addEventListener(
          'change',
          function (event) {
            var year = parseInt(
              event.target.value,
              10
            );

            if (
              !isFinite(year) ||
              year < YEAR_MIN ||
              year > YEAR_MAX
            ) {
              return;
            }

            changeYear(year);
          }
        );
      }

      var prevYearButton =
        ctl.container.querySelector(
          '#ohd-eclipse-prev-year'
        );

      if (prevYearButton) {
        prevYearButton.addEventListener(
          'click',
          function () {
            if (ctl.year > YEAR_MIN) {
              changeYear(ctl.year - 1);
            }
          }
        );
      }

      var nextYearButton =
        ctl.container.querySelector(
          '#ohd-eclipse-next-year'
        );

      if (nextYearButton) {
        nextYearButton.addEventListener(
          'click',
          function () {
            if (ctl.year < YEAR_MAX) {
              changeYear(ctl.year + 1);
            }
          }
        );
      }

      var citySelect = ctl.container.querySelector('#ohd-eclipse-city-select');
      if (citySelect) {
        citySelect.addEventListener('change', function () {
          var selectedCity = getPresetCity(citySelect.value);
          if (selectedCity) chooseNamedCity(selectedCity, Number(citySelect.value));
        });
      }

      var input = ctl.container.querySelector(
        '#ohd-eclipse-location-input'
      );
      var button = ctl.container.querySelector(
        '#ohd-eclipse-location-search-btn'
      );

      if (input && button) {
        installQueryClear(input,"स्थान खोज मिटाएँ");
        ++searchGeneration;
        input.addEventListener("input",function(){
          ++searchGeneration;
          var box=ctl.container.querySelector("#ohd-eclipse-location-results");
          if(box)box.replaceChildren();
        });
        button.addEventListener(
          'click',
          function () {
            performLocationSearch(input.value);
          }
        );
        input.addEventListener(
          'keydown',
          function (event) {
            if (event.key === 'Enter') {
              event.preventDefault();
              performLocationSearch(
                input.value
              );
            }
          }
        );
      }

      var gpsButton = ctl.container.querySelector(
        '#ohd-eclipse-gps-btn'
      );
      if (gpsButton) {
        gpsButton.addEventListener(
          'click',
          useCurrentLocation
        );
      }

      ctl.wired = true;
    }

    async function performLocationSearch(query) {
      query = String(query || '').trim();
      if (!query) {
        return;
      }

      var resultsBox =
        ctl.container.querySelector(
          '#ohd-eclipse-location-results'
        );
      if (!resultsBox) {
        return;
      }

      var generation=++searchGeneration;
      var isCurrent=()=>generation===searchGeneration && resultsBox.isConnected;
      resultsBox.innerHTML =
        '<p>स्थान खोजा जा रहा है...</p>';

      try {
        var results = await searchLocation(query);
        if(!isCurrent())return;

        if (
          !Array.isArray(results) ||
          results.length === 0
        ) {
          resultsBox.innerHTML =
            '<p>कोई स्थान नहीं मिला।</p>';
          return;
        }

        resultsBox.innerHTML = results
          .map(function (item, index) {
            var address = item.address || {};

            var city =
              address.city ||
              address.town ||
              address.village ||
              address.municipality ||
              '';

            var stateName = address.state || '';

            /*
             * State-only result को UI में selectable
             * city result की तरह नहीं दिखाएँ।
             */
            if (!city) {
              return '';
            }

            var displayName = [
              city,
              stateName,
              'भारत'
            ]
              .filter(Boolean)
              .join(', ');

            return [
              '<button',
              ' type="button"',
              ' class="ohd-eclipse-location-result"',
              ' data-location-index="',
              index,
              '">',

              '<strong>',
              esc(displayName),
              '</strong>',

              '<br>',

              '<small>',
              esc(item.type || 'स्थान'),
              '</small>',

              '</button>'
            ].join('');
          })
          .join('');

        if (!resultsBox.innerHTML.trim()) {
          resultsBox.innerHTML =
            '<p>शहर / कस्बा / गाँव का स्थान नहीं मिला। कृपया शहर का नाम अधिक स्पष्ट रूप से लिखें।</p>';

          return;
        }

        Array.prototype.forEach.call(
          resultsBox.querySelectorAll(
            '[data-location-index]'
          ),
          function (button) {
            button.addEventListener(
              'click',
              function () {
                var index = parseInt(
                  button.getAttribute(
                    'data-location-index'
                  ),
                  10
                );
                var selected = results[index];
                if (!selected) {
                  return;
                }

                var location =
                  resultToLocation(selected);

                if (!location) {
                  resultsBox.innerHTML =
                    '<p>यह परिणाम शहर / कस्बा स्तर का स्थान नहीं है। कृपया किसी शहर या कस्बे का परिणाम चुनें।</p>';

                  return;
                }

                /*
                 * THIS is the important path:
                 *
                 * search result
                 *    ↓
                 * resultToLocation
                 *    ↓
                 * saveLocation
                 *    ↓
                 * ctl.location
                 *    ↓
                 * new calculation
                 */
                chooseNamedCity(location);
              }
            );
          }
        );
      } catch (e) {
        if(!isCurrent())return;
        logErr('Location search failed:', e);
        resultsBox.innerHTML =
          '<p>स्थान खोजने में समस्या हुई।</p>';
      }
    }

    function useCurrentLocation() {
      if (!navigator.geolocation) {
        renderError(
          ctl.container,
          'इस ब्राउज़र में GPS उपलब्ध नहीं है।'
        );
        return;
      }

      var request = ++locationRequest;
      pendingCity = false;
      ++ctl.runId;
      renderLoading(
        ctl.container,
        'वर्तमान स्थान प्राप्त किया जा रहा है...'
      );

      navigator.geolocation.getCurrentPosition(
        function (position) {
          if (request !== locationRequest) return;
          var coords = position.coords;

          var location = normalizeLocation({
            name: 'वर्तमान स्थान',
            lat: coords.latitude,
            lon: coords.longitude,
            elevation:
              typeof coords.altitude ===
              'number'
                ? coords.altitude
                : 0,
            state: '',
            city: ''
          });

          if (!location) {
            renderError(
              ctl.container,
              'वर्तमान स्थान के coordinates मान्य नहीं हैं।'
            );
            return;
          }

          // GPS updates the observer in memory, not either named preference.
          saveAndRunLocation(location, false);
        },
        function (error) {
          if (request !== locationRequest) return;
          logErr('Geolocation failed:', error);
          renderError(
            ctl.container,
            'वर्तमान स्थान प्राप्त नहीं हो सका। कृपया स्थान खोज का उपयोग करें।'
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 300000
        }
      );
    }

    async function chooseNamedCity(location, presetId) {
      if (!cityPreferenceModuleUrl) {
        saveAndRunLocation(location, true);
        return;
      }
      var request = ++locationRequest;
      ++ctl.runId;
      ++searchGeneration;
      pendingCity = true;
      sessionGps = false;
      setLocation(location);
      setLocationLabel(ctl.container, location);
      renderLoading(ctl.container, 'चुना हुआ शहर लोड हो रहा है...');
      var chosen = await withSharedCityPreference(async module => {
        var match = await module.resolveShareablePublicCity({...location, countryCode:"in"});
        if (match?.location || !Number.isSafeInteger(presetId)) return match;
        var id = "geonames:" + presetId;
        var preset = await module.restorePublicCityId(id);
        return preset && {id, location:preset};
      });
      if (request !== locationRequest) return;
      if (chosen?.location) {
        try { window.localStorage.setItem(SHARED_CITY_KEY, chosen.id); } catch (_) {}
        saveAndRunLocation(chosen.location, true);
      } else {
        saveAndRunLocation(location, true);
      }
    }

    function saveAndRunLocation(location, remember) {
      ++searchGeneration;
      var normalized =
        normalizeLocation(location);

      if (!normalized) {
        return;
      }

      /*
       * Save first.
       */
      ++locationRequest;
      pendingCity = false;
      sessionGps = !remember;
      saveLocation(normalized);
      if (remember) rememberCity(normalized);

      /*
       * Update active controller immediately.
       */
      setLocation(normalized);

      /*
       * Invalidate every previous calculation.
       */
      ++ctl.runId;

      /*
       * Update UI immediately.
       */
      setLocationLabel(
        ctl.container,
        normalized
      );

      var resultsBox = ctl.container.querySelector(
        '#ohd-eclipse-location-results'
      );
      if (resultsBox) {
        resultsBox.innerHTML = '';
      }

      /*
       * Start fresh calculation.
       */
      run();
    }

    function setYear(year) {
      ctl.year = year;
    }

    function setLocation(location) {
      ++locationSelection;
      ctl.location = normalizeLocation(location);
    }

    async function restoreLocation() {
      if (sessionGps) return ctl.location;
      var request = ++restoreRequest;
      var selection = locationSelection;
      var search = searchGeneration;
      // Only the winning restore may update the page's saved observer.
      var restored = await getInitialLocation(false);
      if (request === restoreRequest && selection === locationSelection && restored) {
        setLocation(restored);
        saveLocation(ctl.location);
        setLocationLabel(ctl.container, ctl.location, search !== searchGeneration);
      }
      return ctl.location;
    }

    function setApi(api) {
      ctl.api = api;
    }

    return {
      attach: attach,
      setYear: setYear,
      setLocation: setLocation,
      restoreLocation: restoreLocation,
      setApi: setApi,
      run: run,
      get api() {
        return ctl.api;
      },
      get year() {
        return ctl.year;
      }
    };
  }

  /* ============================================================
     PUBLIC INIT
     ============================================================ */

  async function initEclipsePanchang(
    requestedYear
  ) {
    var container = document.getElementById(
      CONTAINER_ID
    );
    if (!container) {
      log(
        'Container #' +
          CONTAINER_ID +
          ' not found.'
      );
      return null;
    }

    if(!permitPublicWidget(window,document,"#ohd-eclipse-panchang","https://ourhindudharm.blogspot.com/p/grahan-panchang.html"))return null;
    if (bloggerContentLinksModuleUrl) {
      import(bloggerContentLinksModuleUrl).then(function (module) {
        module.installBloggerContentAnchors(document);
      }).catch(function () {});
    }
    renderStyles();

    // Outside the result container so recalculating an eclipse never removes navigation.
    if(cityPreferenceScript && container.parentElement){
      import(new URL("./related-muhurta-footer.mjs",cityPreferenceScript).href)
        .then(function(module){
          module.ensureRelatedMuhurtaFooter(container.parentElement,{currentPath:"/p/grahan-panchang.html"});
        }).catch(function(){ /* Optional navigation must not block eclipse calculations. */ });
    }

    /*
     * Reuse controller if already initialized.
     */
    if (state.initialized && state.controller) {
      var existing = state.controller;

      var year =
        typeof requestedYear === 'number'
          ? requestedYear
          : existing.year;

      if (
        year >= YEAR_MIN &&
        year <= YEAR_MAX
      ) {
        existing.setYear(year);
      }

      /*
       * IMPORTANT:
       * Read location again.
       * This lets a previous Mini Panchang/location
       * selection be picked up.
       */
      existing.attach(container);
      var savedLocation = await existing.restoreLocation();

      if (!savedLocation) {
        renderError(
          container,
          'स्थान उपलब्ध नहीं है। कृपया ऊपर स्थान खोजें या वर्तमान स्थान का उपयोग करें।'
        );
        return existing;
      }

      if (!existing.api) {
        try {
          existing.setApi(
            await waitForSharedApi()
          );
        } catch (e) {
          logErr(e);
          renderError(
            container,
            'पंचांग लाइब्रेरी लोड नहीं हो सकी।'
          );
          return existing;
        }
      }

      existing.run();
      return existing;
    }

    /* ==========================================================
       FIRST INITIALIZATION
       ========================================================== */

    var controller = createController();
    state.controller = controller;
    state.initialized = true;

    var year =
      typeof requestedYear === 'number'
        ? requestedYear
        : new Date().getFullYear();

    if (year < YEAR_MIN || year > YEAR_MAX) {
      year = YEAR_MIN;
    }

    controller.setYear(year);

    /*
     * Attach first so the location search UI
     * is available immediately.
     */
    controller.attach(container);
    renderLoading(
      container,
      'स्थान लोड हो रहा है...'
    );

    /*
     * Read shared saved location.
     */
    var location = await controller.restoreLocation();

    if (!location) {
      renderError(
        container,
        'स्थान उपलब्ध नहीं है। कृपया ऊपर स्थान खोजें या वर्तमान स्थान का उपयोग करें।'
      );
      return controller;
    }

    /*
     * Wait for Mini Panchang shared API.
     */
    try {
      var api = await waitForSharedApi();
      controller.setApi(api);
    } catch (e) {
      logErr(e);
      renderError(
        container,
        'पंचांग लाइब्रेरी लोड नहीं हो सकी।'
      );
      return controller;
    }

    /*
     * First calculation.
     */
    await controller.run();

    return controller;
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */

  window.__OHDEclipsePanchangTools = {
    discoverEclipses: discoverEclipses,
    getLocalVisibility: getLocalVisibility,
    renderEclipseCard: renderEclipseCard,
    getEclipseZodiac: getEclipseZodiac,
    eclipseRashiPhala: eclipseRashiPhala,
    renderEclipseZodiac: renderEclipseZodiac,
    isEclipseRitualApplicable: isEclipseRitualApplicable,
    getEclipseDayPanchangs: getEclipseDayPanchangs,
    rememberCity: rememberCity,
    restoreRememberedCity: restoreRememberedCity,
    getInitialLocation: getInitialLocation,
    getPresetCities: function () {
      return PRESET_CITIES.map(function (city) {
        return { id: city.id, city: city.city, state: city.state, lat: city.lat, lon: city.lon, elevation: city.elevation };
      });
    }
  };

  window.initEclipsePanchang = initEclipsePanchang;
})();
