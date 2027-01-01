import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import panchangPackage from "@ishubhamx/panchangam-js";

const source = await readFile(new URL("../festival-muhurta.js", import.meta.url), "utf8");
const helperSource = await readFile(new URL("../night-prahar.js", import.meta.url), "utf8");
const helperUrl = "data:text/javascript;base64," + Buffer.from(helperSource).toString("base64");
// Use the real module URL so its shared relative imports resolve normally.
const paranaModuleUrl = new URL("../ekadashi-parana.mjs", import.meta.url).href;
const sourceWithHelper = source
  .replace('"./yama-dvitiya.mjs"', JSON.stringify(new URL("../yama-dvitiya.mjs",import.meta.url).href))
  .replace('"./pradosha-decision.mjs"', JSON.stringify(new URL("../pradosha-decision.mjs",import.meta.url).href))
  .replace('"./festival-tithi-partitions.mjs"', JSON.stringify(new URL("../festival-tithi-partitions.mjs",import.meta.url).href))
  .replace(
    'import { getNightPraharWindows } from "./night-prahar.js";',
    `const { getNightPraharWindows } = await import("${helperUrl}");`
  )
  .replace(
    'import { calculateEkadashiParanaWindow } from "./ekadashi-parana.mjs";',
    `const { calculateEkadashiParanaWindow } = await import("${paranaModuleUrl}");`
  );
const engineUrl = "data:text/javascript;base64," + Buffer.from(sourceWithHelper).toString("base64");
const { getFestivalMuhurta, getFestivalMuhurtaContext, getBhaiDoojDateDecision, areFestivalMuhurtaLabelsEquivalent } = await import(engineUrl);

const date = value => new Date(value);
const { getPanchangam, Observer } = panchangPackage;
const projectObserver = new Observer(29.58,80.22,1650);
function realPanchangContext(iso) {
  const anchor = new Date(iso + "T06:30:00.000Z");
  const nextAnchor = new Date(anchor);
  nextAnchor.setUTCDate(nextAnchor.getUTCDate() + 1);
  const options = { timezoneOffset:330, calendarType:"purnimanta" };
  const p = getPanchangam(anchor, projectObserver, options);
  const next = getPanchangam(nextAnchor, projectObserver, options);
  return getFestivalMuhurtaContext(p, next, anchor, {name:"पिथौरागढ़",lat:29.58,lon:80.22,elevation:1650});
}
const sunrise = date("2026-10-22T06:00:00+05:30");
const sunset = date("2026-10-22T17:45:00+05:30");

function contextWithTithis(tithis) {
  const p = {
    sunrise: date("2026-10-21T06:00:00+05:30"),
    sunset: date("2026-10-21T17:45:00+05:30"),
    tithis: tithis.fast || []
  };
  const next = {
    sunrise,
    sunset,
    tithis: tithis.parana || []
  };
  return getFestivalMuhurtaContext(p, next, date("2026-10-21T12:00:00+05:30"), { name: "परीक्षण स्थान" });
}

function calculate(context) {
  return getFestivalMuhurta({ muhurtaRule: "ekadashi-parana" }, context);
}

test("Ekadashi parana prefers a morning window after Hari Vasara", () => {
  const dwadashi = {
    index: 11,
    startTime: date("2026-10-21T14:00:00+05:30"),
    endTime: date("2026-10-22T15:00:00+05:30")
  };
  const context = contextWithTithis({
    fast: [
      { index: 10, startTime: date("2026-10-20T13:00:00+05:30"), endTime: dwadashi.startTime },
      dwadashi
    ],
    parana: [
      dwadashi,
      { index: 12, startTime: dwadashi.endTime, endTime: date("2026-10-23T16:00:00+05:30") }
    ]
  });
  const result = calculate(context);
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), sunrise.toISOString());
  assert.equal(result.end.toISOString(), date("2026-10-22T08:21:00+05:30").toISOString());
  assert.equal(result.calculationStatus, "morning-window");
  assert.match(result.dateLabel, /2026/);
});

test("Hari Vasara delays parana when its first quarter continues after sunrise", () => {
  const dwadashi = {
    index: 26,
    startTime: date("2026-10-22T05:00:00+05:30"),
    endTime: date("2026-10-22T10:00:00+05:30")
  };
  const result = calculate(contextWithTithis({ fast: [dwadashi], parana: [dwadashi] }));
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), date("2026-10-22T06:15:00+05:30").toISOString());
  assert.equal(result.end.toISOString(), date("2026-10-22T08:21:00+05:30").toISOString());
  assert.equal(result.calculationStatus, "morning-window");
});

test("Ekadashi parana moves after Madhyahna when Hari Vasara exceeds Pratahkal", () => {
  const dwadashi = {
    index: 11,
    startTime: date("2026-10-22T05:30:00+05:30"),
    endTime: date("2026-10-22T22:00:00+05:30")
  };
  const result = calculate(contextWithTithis({ fast: [dwadashi], parana: [dwadashi] }));
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), date("2026-10-22T13:03:00+05:30").toISOString());
  assert.equal(result.end.toISOString(), date("2026-10-22T15:24:00+05:30").toISOString());
  assert.equal(result.calculationStatus, "afternoon-window");
  assert.match(result.note, /मध्याह्न से बचकर उसके बाद/);
});

test("Dwadashi ended before sunrise uses the explicit sunrise exception", () => {
  const dwadashi = {
    index: 11,
    startTime: date("2026-10-21T10:00:00+05:30"),
    endTime: date("2026-10-22T04:30:00+05:30")
  };
  const result = calculate(contextWithTithis({ fast: [dwadashi], parana: [dwadashi] }));
  assert.equal(result.status, "calculated");
  assert.equal(result.time.toISOString(), sunrise.toISOString());
  assert.match(result.note, /सूर्योदय से पहले समाप्त/);
});

test("missing tithi intervals never produce an invented parana time", () => {
  const result = calculate(contextWithTithis({ fast: [], parana: [] }));
  assert.equal(result.status, "unavailable");
  assert.equal(result.time, undefined);
  assert.equal(result.start, undefined);
});


test("Pithoragarh Rama Ekadashi parana uses the real next-day Dwadashi and daylight", () => {
  const context = realPanchangContext("2026-11-05");
  const result = calculate(context);
  assert.equal(result.status, "calculated");
  assert.ok(result.date instanceof Date);
  assert.equal(result.date.toISOString(), new Date(context.nextSunrise).toISOString());
  const sunrise = new Date(context.nextSunrise);
  const sunset = new Date(context.nextSunset);
  const daylight = sunset.getTime() - sunrise.getTime();
  assert.ok(daylight > 0);
  assert.ok(result.start instanceof Date && result.end instanceof Date);
  assert.ok(result.end > result.start);
  assert.ok(result.start >= sunrise);
  assert.equal(context.nextTithi, 26);
  assert.ok(result.end <= context.nextTithiEndTime);
  if (result.calculationStatus === "morning-window") {
    assert.ok(result.end <= new Date(sunrise.getTime() + daylight / 5));
  } else {
    assert.equal(result.calculationStatus, "afternoon-window");
    assert.ok(result.start >= new Date(sunrise.getTime() + daylight * 3 / 5));
  }
});

test("each 2029 parana uses a complete Dwadashi, including the following January sunrise", async () => {
  const observer = new Observer(29.5828, 80.2182, 1650);
  const options = { timezoneOffset: 330, calendarType: "purnimanta" };
  const fasts = [];
  for (let month = 1; month <= 12; month++) {
    const file = "../data/festivals/2029-" + String(month).padStart(2, "0") + ".json";
    const catalog = JSON.parse(await readFile(new URL(file, import.meta.url), "utf8"));
    fasts.push(...catalog.events.filter(event => event.muhurtaRule === "ekadashi-parana"));
  }
  assert.equal(fasts.length, 25);
  for (const fast of fasts) {
    const anchor = Date.parse(fast.date + "T06:30:00Z");
    const [today, tomorrow, following] = [0, 1, 2].map(offset =>
      getPanchangam(new Date(anchor + offset * 86400000), observer, options));
    const context = getFestivalMuhurtaContext(today, tomorrow, new Date(anchor), observer, () => following);
    const result = calculate(context);
    assert.equal(result.status, "calculated", fast.date);
    // An independent pair of transition bounds: sunrise tithi scalars extend
    // beyond each daily table. Kshaya Dwadashi lies between Ekadashi and Trayodashi.
    const sunriseDay = [tomorrow, following].find(day => [11, 26].includes(day.tithi));
    const start = sunriseDay?.tithiStartTime ?? tomorrow.tithiEndTime;
    const end = sunriseDay?.tithiEndTime ?? following.tithiStartTime;
    assert.ok(end > start && end > tomorrow.sunrise, fast.date);
    const quarter = (+start * 3 + +end) / 4;
    assert.ok(result.start >= tomorrow.sunrise && +result.end <= +end + 1000, fast.date);
    // Daily transition rows can round the beginning of a kshaya tithi up by a minute.
    assert.ok(Math.abs(+result.hariVasaraEnd - quarter) <= 60000, fast.date);
    assert.ok(+result.start >= quarter - 1000, fast.date);
  }
});

test("December 2029 Shiva and Ganesha cards retain the portion of tithi inside the puja window", async () => {
  const month = JSON.parse(await readFile(new URL("../data/festivals/2029-12.json", import.meta.url)));
  const observer = new Observer(29.5828, 80.2182, 1650);
  const options = { timezoneOffset: 330, calendarType: "purnimanta" };
  for (const [date, title, tithi, expectedStart, expectedEnd] of [
    ["2029-12-04", "मासिक शिवरात्रि", 28, "23:32", "23:46"],
    ["2029-12-08", "कृच्छ्र चतुर्थी", 3, "12:12", "13:02"]
  ]) {
    const event = month.events.find(item => item.date === date && item.title === title);
    const noon = new Date(date + "T06:30:00Z");
    const p = getPanchangam(noon, observer, options);
    const next = getPanchangam(new Date(+noon + 86400000), observer, options);
    const result = getFestivalMuhurta(event, getFestivalMuhurtaContext(p, next, noon, observer));
    assert.equal(result.status, "calculated", title);
    const [window] = result.windows;
    const localMinute = stamp => new Date(+stamp + 330 * 60000).toISOString().slice(11, 16);
    assert.deepEqual([localMinute(window.start), localMinute(window.end)], [expectedStart, expectedEnd]);
    assert.ok(p.tithis.some(row => row.index === tithi &&
      row.startTime <= window.start && row.endTime >= window.end));
  }
});

test("Diwali returns Pradosh and special Nishita options only during Amavasya", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const sunset = date("2026-11-08T17:30:00+05:30");
  const nextSunrise = date("2026-11-09T06:20:00+05:30");
  const context = {
    sunset,
    nextSunrise,
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: []
  };
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 3);
  const pradosh = result.windows.find(window => /प्रदोष काल/.test(window.label));
  const nishita = result.windows.find(window => /महानिशीथ/.test(window.label));
  const godhuli = result.windows.find(window => /गोधूलि काल.*दीपदान/.test(window.label));
  assert.ok(pradosh);
  assert.ok(nishita);
  assert.ok(godhuli);
  assert.equal(pradosh.start.toISOString(), sunset.toISOString());
  assert.equal(pradosh.end.toISOString(), date("2026-11-08T20:04:00+05:30").toISOString());
  assert.equal(result.note, undefined);
  assert.equal(godhuli.start.toISOString(), date("2026-11-08T17:06:00+05:30").toISOString());
  assert.equal(godhuli.end.toISOString(), date("2026-11-08T17:54:00+05:30").toISOString());
});

test("Diwali offers Vrishchika and Kumbha as secondary fixed-lagna options", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    sunset: date("2026-11-08T17:30:00+05:30"),
    nextSunrise: date("2026-11-09T06:20:00+05:30"),
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T06:00:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: [
      { name: "Vrishchika", start: date("2026-11-08T08:00:00+05:30"), end: date("2026-11-08T10:00:00+05:30") },
      { name: "Kumbha", start: date("2026-11-08T13:00:00+05:30"), end: date("2026-11-08T15:00:00+05:30") },
      { name: "Vrishabha", start: date("2026-11-08T18:00:00+05:30"), end: date("2026-11-08T19:00:00+05:30") },
      { name: "Simha", start: date("2026-11-09T00:10:00+05:30"), end: date("2026-11-09T01:00:00+05:30") }
    ]
  });
  assert.equal(result.status, "calculated");
  assert.ok(result.windows.some(w => /वृश्चिक स्थिर लग्न/.test(w.label)));
  assert.ok(result.windows.some(w => /कुंभ स्थिर लग्न/.test(w.label)));
  assert.ok(result.windows.some(w => /वृषभ लग्न \(स्थिर लग्न\)/.test(w.label)));
  assert.ok(result.windows.some(w => /सिंह लग्न \(स्थिर लग्न\)/.test(w.label)));
  const vrishabha = result.windows.find(w => /वृषभ लग्न \(स्थिर लग्न\)/.test(w.label));
  assert.ok(vrishabha.start >= date("2026-11-08T17:30:00+05:30"));
  assert.ok(vrishabha.end <= date("2026-11-08T20:04:00+05:30"));
  const secondary = result.windows.filter(w => /वृश्चिक|कुंभ स्थिर लग्न/.test(w.label));
  assert.ok(secondary.every(w => /वैकल्पिक/.test(w.label)));
});



test("Pithoragarh Diwali ascendant can be read at the Vrishabha interval", () => {
  const before = panchangPackage.getKundli(date("2026-11-08T17:30:00+05:30"), projectObserver);
  const main = panchangPackage.getKundli(date("2026-11-08T18:30:00+05:30"), projectObserver);
  const after = panchangPackage.getKundli(date("2026-11-08T19:45:00+05:30"), projectObserver);
  assert.equal(before.ascendant.rashiName, "Aries");
  assert.equal(main.ascendant.rashiName, "Taurus");
  assert.equal(main.ascendant.rashi, 1);
  assert.equal(after.ascendant.rashiName, "Gemini");
});

test("Pithoragarh Diwali main puja is the Amavasya + Pradosh + Vrishabha overlap", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    date: date("2026-11-08T12:00:00+05:30"),
    sunrise: date("2026-11-08T06:21:00+05:30"),
    sunset: date("2026-11-08T17:18:00+05:30"),
    nextSunrise: date("2026-11-09T06:22:00+05:30"),
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: [{
      name: "Vrishabha",
      start: date("2026-11-08T17:40:00+05:30"),
      end: date("2026-11-08T19:35:00+05:30")
    }]
  });
  const main = result.windows.find(window => /वृषभ लग्न \(स्थिर लग्न\)/.test(window.label));
  assert.ok(main, "Vrishabha Pradosh overlap should be present");
  assert.match(main.label, /वृषभ लग्न \(स्थिर लग्न\)/);
  assert.equal(main.start.toISOString(), date("2026-11-08T17:40:00+05:30").toISOString());
  assert.equal(main.end.toISOString(), date("2026-11-08T19:35:00+05:30").toISOString());
  assert.match(main.note, /प्रदोष काल, अमावस्या और वृषभ लग्न \(स्थिर लग्न\)/);
  assert.ok(result.windows.every(window => !/राहुकाल/.test(window.note || "")));
});

test("Diwali daytime Abhijit and Vijaya are shown only as supplementary Amavasya options", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const common = {
    sunrise: date("2026-11-08T06:20:00+05:30"),
    sunset: date("2026-11-08T17:30:00+05:30"),
    nextSunrise: date("2026-11-09T06:20:00+05:30"),
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: []
  };
  const sunday = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    ...common,
    date: date("2026-11-08T12:00:00+05:30")
  });
  const abhijit = sunday.windows.find(w => /अभिजित् मुहूर्त/.test(w.label));
  const vijaya = sunday.windows.find(w => /विजय मुहूर्त/.test(w.label));
  assert.ok(abhijit);
  assert.ok(vijaya);
  assert.match(abhijit.note, /अमावस्या-व्याप्त/);
  assert.match(vijaya.note, /अमावस्या-व्याप्त/);
  assert.equal(abhijit.start.toISOString(), date("2026-11-08T11:32:40+05:30").toISOString());
  assert.equal(abhijit.end.toISOString(), date("2026-11-08T12:17:20+05:30").toISOString());
  assert.equal(vijaya.start.toISOString(), date("2026-11-08T13:46:40+05:30").toISOString());
  assert.equal(vijaya.end.toISOString(), date("2026-11-08T14:31:20+05:30").toISOString());

  const wednesday = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    ...common,
    date: date("2026-11-11T12:00:00+05:30")
  });
  assert.ok(!wednesday.windows.some(w => /अभिजित् मुहूर्त/.test(w.label)));
});

test("Diwali shows Guru Hora only as a supplementary overlap within Pradosh", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const sunrise = date("2026-11-08T06:20:00+05:30");
  const sunset = date("2026-11-08T17:30:00+05:30");
  const nextSunrise = date("2026-11-09T06:20:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    date: date("2026-11-08T12:00:00+05:30"),
    sunrise,
    sunset,
    nextSunrise,
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: []
  });
  const horas = result.windows.filter(w => /होरा/.test(w.label));
  assert.equal(horas.length, 1);
  assert.match(horas[0].label, /गुरु होरा/);
  assert.match(horas[0].note, /प्रदोष और अमावस्या के भीतर गुरु होरा/);
  assert.equal(horas[0].start.toISOString(), sunset.toISOString());
  const expectedEnd = new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 12);
  assert.ok(Math.abs(horas[0].end.getTime() - expectedEnd.getTime()) < 1000);
  assert.ok(horas[0].end <= date("2026-11-08T20:04:00+05:30"));
});

test("Diwali does not invent a puja window when Amavasya interval is missing", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({
    muhurtaRule: "diwali-lakshmi-puja"
  }, {
    sunset: date("2026-11-08T17:30:00+05:30"),
    nextSunrise: date("2026-11-09T06:20:00+05:30"),
    tithis: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});


test("Diwali prioritizes Vrishabha in Pradosh and offers Simha in Nishita when available", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const sunset = date("2026-11-08T17:30:00+05:30");
  const nextSunrise = date("2026-11-09T06:20:00+05:30");
  const context = {
    sunset,
    nextSunrise,
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: [
      { name: "Vrishabha", start: date("2026-11-08T18:00:00+05:30"), end: date("2026-11-08T19:00:00+05:30") },
      { name: "Simha", start: date("2026-11-09T00:10:00+05:30"), end: date("2026-11-09T01:00:00+05:30") }
    ]
  };
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 6);
  const vrishabha = result.windows.find(window => /वृषभ लग्न \(स्थिर लग्न\)/.test(window.label));
  const simha = result.windows.find(window => /सिंह लग्न \(स्थिर लग्न\) — विशेष पूजन/.test(window.label));
  const nishita = result.windows.find(window => /महानिशीथ काल — विशेष परंपराओं के लिए/.test(window.label));
  const simhaNishita = result.windows.find(window => /महानिशीथ काल — सिंह लग्न \(स्थिर लग्न\) का संयुक्त समय/.test(window.label));
  const godhuli = result.windows.find(window => /गोधूलि काल.*दीपदान/.test(window.label));
  assert.ok(vrishabha && simha && nishita && simhaNishita && godhuli);
  assert.equal(vrishabha.start.toISOString(), date("2026-11-08T18:00:00+05:30").toISOString());
  assert.equal(vrishabha.end.toISOString(), date("2026-11-08T19:00:00+05:30").toISOString());
  assert.equal(simha.start.toISOString(), date("2026-11-09T00:10:00+05:30").toISOString());
  assert.equal(nishita.start.toISOString(), date("2026-11-08T23:29:20+05:30").toISOString());
});


test("Dhanteras shows Trayodashi shopping Choghadiya and Pradosh puja windows", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const context = {
    date: date("2026-11-06T12:00:00+05:30"),
    sunrise: date("2026-11-06T06:37:00+05:30"),
    sunset: date("2026-11-06T17:32:00+05:30"),
    nextSunrise: date("2026-11-07T06:37:00+05:30"),
    nextSunset: date("2026-11-07T17:32:00+05:30"),
    tithis: [{
      index: 12,
      name: "Trayodashi",
      startTime: date("2026-11-06T10:30:00+05:30"),
      endTime: date("2026-11-07T10:47:00+05:30")
    }],
    sthirLagnaWindows: [
      { name: "Vrishabha", start: date("2026-11-06T18:02:00+05:30"), end: date("2026-11-06T19:57:00+05:30") }
    ]
  };
  const result = getFestivalMuhurta({ muhurtaRule: "dhanteras-muhurta" }, context);
  assert.equal(result.status, "calculated");
  const shopping = result.windows.filter(w => /चौघड़िया/.test(w.label));
  assert.equal(shopping.length, 8);
  assert.ok(Math.abs(shopping[0].start.getTime() - date("2026-11-06T10:30:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[0].end.getTime() - date("2026-11-06T10:43:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[1].start.getTime() - date("2026-11-06T12:05:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[1].end.getTime() - date("2026-11-06T13:27:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[2].start.getTime() - date("2026-11-06T16:11:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[3].start.getTime() - date("2026-11-06T20:48:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[3].end.getTime() - date("2026-11-06T22:26:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[4].start.getTime() - date("2026-11-07T00:04:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[7].start.getTime() - date("2026-11-07T07:59:00+05:30").getTime()) < 60_000);
  assert.ok(Math.abs(shopping[7].end.getTime() - date("2026-11-07T09:21:00+05:30").getTime()) < 60_000);
  const puja = result.windows.find(w => /मुख्य धनतेरस पूजन — वृषभ स्थिर लग्न/.test(w.label));
  assert.ok(puja);
  assert.equal(puja.start.toISOString(), date("2026-11-06T18:02:00+05:30").toISOString());
  assert.equal(puja.end.toISOString(), date("2026-11-06T19:57:00+05:30").toISOString());
  assert.ok(result.windows.some(w => /वैकल्पिक धनतेरस पूजा — प्रदोष काल/.test(w.label)));
  assert.ok(result.windows.every(w => w.end > w.start));
});

test("Dhanteras does not invent shopping or puja times without Trayodashi", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "dhanteras-muhurta" }, {
    date: date("2026-11-06T12:00:00+05:30"),
    sunrise: date("2026-11-06T06:37:00+05:30"),
    sunset: date("2026-11-06T17:33:00+05:30"),
    nextSunrise: date("2026-11-07T06:37:00+05:30"),
    tithis: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});


test("2026 Rama Ekadashi is wired to the location-aware parana calculation", async () => {
  const { readFile } = await import("node:fs/promises");
  const month = JSON.parse(await readFile(new URL("../data/festivals/2026-11.json", import.meta.url), "utf8"));
  const rama = month.events.find(event => /रमा.*एकादशी/.test(event.title));
  assert.ok(rama, "Rama Ekadashi must be present in November 2026");
  assert.equal(rama.date, "2026-11-05");
  assert.equal(rama.muhurtaRule, "ekadashi-parana");
  assert.equal(rama.reviewStatus, "approved");
});


test("Karwa Chauth puja window uses one tenth of local night and Krishna Chaturthi overlap", () => {
  const sunset = date("2026-10-29T17:25:00+05:30");
  const sunrise = date("2026-10-29T06:20:00+05:30");
  const nextSunrise = date("2026-10-30T06:21:00+05:30");
  const moonrise = date("2026-10-29T20:02:00+05:30");
  const chaturthi = {
    index: 18,
    name: "Krishna Chaturthi",
    startTime: date("2026-10-29T01:06:00+05:30"),
    endTime: date("2026-10-29T22:09:00+05:30")
  };
  const result = getFestivalMuhurta({ muhurtaRule: "karwa-chauth-puja" }, {
    date: date("2026-10-29T12:00:00+05:30"),
    sunrise, sunset, nextSunrise, moonrise,
    tithis: [chaturthi]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.toISOString(), sunset.toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-10-29T18:43:00+05:30").toISOString());
  assert.equal(result.windows[1].start.toISOString(), sunrise.toISOString());
  assert.equal(result.windows[1].end.toISOString(), moonrise.toISOString());
  assert.equal(result.note, undefined);
  assert.ok(result.windows.every(windowItem => windowItem.note));
});

test("Karwa Chauth does not show puja muhurta without Krishna Chaturthi overlap", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "karwa-chauth-puja" }, {
    sunrise: date("2026-10-29T06:20:00+05:30"),
    sunset: date("2026-10-29T17:25:00+05:30"),
    nextSunrise: date("2026-10-30T06:20:00+05:30"),
    moonrise: date("2026-10-29T20:02:00+05:30"),
    tithis: [{
      index: 18, name: "Krishna Chaturthi",
      startTime: date("2026-10-29T01:06:00+05:30"),
      endTime: date("2026-10-29T17:00:00+05:30")
    }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});


const bhaiDecision = {status:"calculated",selectedDateKey:"2026-11-11",previousAparahnaOverlap:true,currentAparahnaOverlap:true};

test("Bhai Dooj date follows Dharmasindhu when both days have Aparahna Dwitiya overlap", () => {
  const ps=date("2026-11-10T06:40:30+05:30"), pe=date("2026-11-10T17:29:30+05:30");
  const cs=date("2026-11-11T06:40:30+05:30"), ce=date("2026-11-11T17:29:30+05:30");
  const d={index:1,name:"Shukla Dwitiya",startTime:date("2026-11-10T14:00:00+05:30"),endTime:date("2026-11-11T15:53:00+05:30")};
    const ns=date("2026-11-12T06:40:30+05:30"), ne=date("2026-11-12T17:29:30+05:30");
  const result=getBhaiDoojDateDecision({sunrise:ps,sunset:pe,tithis:[d]},{sunrise:cs,sunset:ce,tithis:[d]},{sunrise:ns,sunset:ne,tithis:[d]});
  assert.equal(result.previousAparahnaOverlap,true);
  assert.equal(result.currentAparahnaOverlap,true);
  assert.equal(result.selectedDateKey,"2026-11-11");
});

test("Bhai Dooj selects the first day only when only its Aparahna overlaps", () => {
  const ps=date("2026-11-10T06:40:30+05:30"), pe=date("2026-11-10T17:29:30+05:30");
  const cs=date("2026-11-11T06:40:30+05:30"), ce=date("2026-11-11T17:29:30+05:30");
  const d={index:1,name:"Shukla Dwitiya",startTime:date("2026-11-10T14:00:00+05:30"),endTime:date("2026-11-11T12:00:00+05:30")};
    const ns=date("2026-11-12T06:40:30+05:30"), ne=date("2026-11-12T17:29:30+05:30");
  const result=getBhaiDoojDateDecision({sunrise:ps,sunset:pe,tithis:[d]},{sunrise:cs,sunset:ce,tithis:[d]},{sunrise:ns,sunset:ne,tithis:[d]});
  assert.equal(result.previousAparahnaOverlap,true);
  assert.equal(result.currentAparahnaOverlap,false);
  assert.equal(result.selectedDateKey,"2026-11-10");
});

test("Bhai Dooj selects the second day when only its Aparahna overlaps", () => {
  const ps=date("2026-11-10T06:40:30+05:30"), pe=date("2026-11-10T17:29:30+05:30");
  const cs=date("2026-11-11T06:40:30+05:30"), ce=date("2026-11-11T17:29:30+05:30");
  const d={index:1,name:"Shukla Dwitiya",startTime:date("2026-11-11T12:00:00+05:30"),endTime:date("2026-11-11T15:53:00+05:30")};
    const ns=date("2026-11-12T06:40:30+05:30"), ne=date("2026-11-12T17:29:30+05:30");
  const result=getBhaiDoojDateDecision({sunrise:ps,sunset:pe,tithis:[d]},{sunrise:cs,sunset:ce,tithis:[d]},{sunrise:ns,sunset:ne,tithis:[d]});
  assert.equal(result.previousAparahnaOverlap,false);
  assert.equal(result.currentAparahnaOverlap,true);
  assert.equal(result.selectedDateKey,"2026-11-11");
});

test("Bhai Dooj date decision refuses missing tithi intervals", () => {
  const result=getBhaiDoojDateDecision(
    {sunrise:date("2026-11-10T06:40:30+05:30"),sunset:date("2026-11-10T17:29:30+05:30"),tithis:[]},
    {sunrise:date("2026-11-11T06:40:30+05:30"),sunset:date("2026-11-11T17:29:30+05:30"),tithis:[]},
    {sunrise:date("2026-11-12T06:40:30+05:30"),sunset:date("2026-11-12T17:29:30+05:30"),tithis:[]}
  );
  assert.equal(result.status,"unavailable");
});

test("Bhai Dooj tilak muhurta is Aparahna (fourth fifth of daytime) intersected with Shukla Dwitiya", () => {
  const sunrise = date("2026-11-11T06:40:30+05:30");
  const sunset = date("2026-11-11T17:29:30+05:30");
  const dwitiya = {
    index: 1,
    name: "Shukla Dwitiya",
    startTime: date("2026-11-10T14:00:00+05:30"),
    endTime: date("2026-11-11T15:53:00+05:30")
  };
  const result = getFestivalMuhurta({ muhurtaRule: "bhai-dooj-tilak" }, {
    date: date("2026-11-11T12:00:00+05:30"),
    sunrise, sunset, tithis: [dwitiya], bhaiDoojDateDecision: bhaiDecision
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.toISOString(), date("2026-11-11T13:10:00+05:30").toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-11-11T15:20:00+05:30").toISOString());
  assert.match(result.note, /धर्मसिंधु/);
  assert.doesNotMatch(result.note, /स्थानीय दिनमान/);
  assert.ok(result.windows[0].note);
});

test("Bhai Dooj tilak muhurta is clipped when Dwitiya ends during Aparahna", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "bhai-dooj-tilak" }, {
    sunrise: date("2026-11-11T06:40:30+05:30"),
    sunset: date("2026-11-11T17:29:30+05:30"),
    tithis: [{
      index: 1, name: "Shukla Dwitiya",
      startTime: date("2026-11-10T14:00:00+05:30"),
      endTime: date("2026-11-11T14:00:00+05:30")
    }],
    bhaiDoojDateDecision: bhaiDecision
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.toISOString(), date("2026-11-11T13:10:00+05:30").toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-11-11T14:00:00+05:30").toISOString());
});

test("Bhai Dooj does not invent a tilak window when Dwitiya does not overlap Aparahna", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "bhai-dooj-tilak" }, {
    sunrise: date("2026-11-11T06:40:30+05:30"),
    sunset: date("2026-11-11T17:29:30+05:30"),
    tithis: [{
      index: 1, name: "Shukla Dwitiya",
      startTime: date("2026-11-10T10:00:00+05:30"),
      endTime: date("2026-11-11T12:00:00+05:30")
    }],
    bhaiDoojDateDecision: bhaiDecision
  });
  assert.equal(result.status, "unavailable");
});


test("Masik Shivaratri Nishita muhurta intersects Krishna Chaturdashi", () => {
  const sunset = date("2026-06-13T17:45:00+05:30");
  const nextSunrise = date("2026-06-14T05:15:00+05:30");
  const night = nextSunrise.getTime() - sunset.getTime();
  const nishitaStart = new Date(sunset.getTime() + night * 7 / 15);
  const nishitaEnd = new Date(sunset.getTime() + night * 8 / 15);
  const chaturdashi = {
    index: 28,
    startTime: new Date(nishitaStart.getTime() - 15 * 60000),
    endTime: new Date(nishitaEnd.getTime() + 15 * 60000)
  };
  const context = getFestivalMuhurtaContext(
    { sunset, tithis: [chaturdashi] },
    { sunrise: nextSunrise, tithis: [] },
    date("2026-06-13T12:00:00+05:30"),
    { name: "पिथौरागढ़" }
  );
  const result = getFestivalMuhurta({ muhurtaRule: "masik-shivaratri-nishita" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), nishitaStart.toISOString());
  assert.equal(result.windows[0].end.toISOString(), nishitaEnd.toISOString());
  assert.equal(result.note, undefined);
  assert.match(result.windows[0].note, /कृष्ण चतुर्दशी/);
});

test("Masik Shivaratri never shows a Nishita time without Chaturdashi overlap", () => {
  const context = getFestivalMuhurtaContext(
    {
      sunset: date("2026-06-13T17:45:00+05:30"),
      tithis: [{ index: 27, startTime: date("2026-06-13T17:00:00+05:30"), endTime: date("2026-06-14T06:00:00+05:30") }]
    },
    { sunrise: date("2026-06-14T05:15:00+05:30"), tithis: [] },
    date("2026-06-13T12:00:00+05:30"),
    { name: "पिथौरागढ़" }
  );
  const result = getFestivalMuhurta({ muhurtaRule: "masik-shivaratri-nishita" }, context);
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});


test("Vinayaka Chaturthi puja muhurta intersects Shukla Chaturthi during Madhyahna", () => {
  const sunrise = date("2026-06-18T05:15:00+05:30");
  const sunset = date("2026-06-18T19:05:00+05:30");
  const day = sunset.getTime() - sunrise.getTime();
  const madhyahnaStart = new Date(sunrise.getTime() + day * 2 / 5);
  const madhyahnaEnd = new Date(sunrise.getTime() + day * 3 / 5);
  const chaturthi = {
    index: 3,
    startTime: new Date(madhyahnaStart.getTime() - 20 * 60000),
    endTime: new Date(madhyahnaEnd.getTime() + 20 * 60000)
  };
  const context = getFestivalMuhurtaContext(
    { sunrise, sunset, tithis: [chaturthi] },
    { sunrise: date("2026-06-19T05:15:00+05:30"), tithis: [] },
    date("2026-06-18T12:00:00+05:30"),
    { name: "पिथौरागढ़" }
  );
  const result = getFestivalMuhurta({ muhurtaRule: "vinayaka-chaturthi-madhyahna" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), madhyahnaStart.toISOString());
  assert.equal(result.windows[0].end.toISOString(), madhyahnaEnd.toISOString());
  assert.equal(result.note, undefined);
  assert.ok(result.windows[0].note);
});

test("Vinayaka Chaturthi does not show Madhyahna time without Shukla Chaturthi overlap", () => {
  const context = getFestivalMuhurtaContext(
    {
      sunrise: date("2026-06-18T05:15:00+05:30"),
      sunset: date("2026-06-18T19:05:00+05:30"),
      tithis: [{ index: 2, startTime: date("2026-06-18T05:00:00+05:30"), endTime: date("2026-06-18T20:00:00+05:30") }]
    },
    { sunrise: date("2026-06-19T05:15:00+05:30"), tithis: [] },
    date("2026-06-18T12:00:00+05:30"),
    { name: "पिथौरागढ़" }
  );
  const result = getFestivalMuhurta({ muhurtaRule: "vinayaka-chaturthi-madhyahna" }, context);
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});

test("Narak Chaturdashi Abhyanga Snan uses the actual moonrise-to-sunrise Chaturdashi overlap", () => {
  const moonrise = date("2026-11-08T05:37:00+05:30");
  const sunrise = date("2026-11-08T06:38:00+05:30");
  const chaturdashi = { index: 28, name: "Krishna Chaturdashi", startTime: date("2026-11-07T10:48:00+05:30"), endTime: date("2026-11-08T11:28:00+05:30") };
  const result = getFestivalMuhurta({ muhurtaRule: "narak-chaturdashi-abhyanga" }, { moonrise, sunrise, tithis: [chaturdashi] });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), moonrise.toISOString());
  assert.equal(result.windows[0].end.toISOString(), sunrise.toISOString());
  assert.equal(result.note, undefined);
  assert.ok(result.windows[0].note);
});

test("Narak Chaturdashi kshaya rule uses second-day Chandrodya only when both Arunodaya windows are missed", () => {
  const previousSunrise = date("2030-10-25T06:17:31+05:30");
  const sunrise = date("2030-10-26T06:18:13+05:30");
  const previousMoonrise = date("2030-10-25T05:20:00+05:30");
  const moonrise = date("2030-10-26T05:31:51+05:30");
  const chaturdashi = {
    index: 28,
    name: "Krishna Chaturdashi",
    startTime: date("2030-10-25T07:11:27+05:30"),
    endTime: date("2030-10-26T04:41:00+05:30")
  };
  const context = { previousSunrise, previousMoonrise, moonrise, sunrise, tithis: [chaturdashi] };
  const result = getFestivalMuhurta({ muhurtaRule: "narak-chaturdashi-kshaya-abhyanga" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), moonrise.toISOString());
  assert.equal(result.windows[0].end.toISOString(), sunrise.toISOString());
  assert.match(result.windows[0].note, /धर्मसिंधु के विशेष क्षय-तिथि निर्णय/);
});

test("Narak Chaturdashi kshaya rule does not fabricate a window when Chaturdashi touches a required Chandrodaya or Arunodaya", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "narak-chaturdashi-kshaya-abhyanga" }, {
    previousSunrise: date("2030-10-25T06:17:31+05:30"),
    previousMoonrise: date("2030-10-25T07:30:00+05:30"),
    moonrise: date("2030-10-26T05:31:51+05:30"),
    sunrise: date("2030-10-26T06:18:13+05:30"),
    tithis: [{
      index: 28, name: "Krishna Chaturdashi",
      startTime: date("2030-10-25T04:50:00+05:30"),
      endTime: date("2030-10-26T04:41:00+05:30")
    }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});

test("Narak Chaturdashi does not invent Abhyanga time without Chaturdashi overlap", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "narak-chaturdashi-abhyanga" }, {
    moonrise: date("2026-11-08T05:37:00+05:30"), sunrise: date("2026-11-08T06:38:00+05:30"),
    tithis: [{ index: 28, name: "Krishna Chaturdashi", startTime: date("2026-11-07T10:48:00+05:30"), endTime: date("2026-11-08T05:30:00+05:30") }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});

test("equivalent overall and window muhurta labels are not repeated", () => {
  assert.equal(areFestivalMuhurtaLabelsEquivalent(
    "मासिक शिवरात्रि — निशीथ पूजा मुहूर्त",
    "मासिक शिवरात्रि निशीथ पूजा मुहूर्त"
  ), true);
  assert.equal(areFestivalMuhurtaLabelsEquivalent(
    "विनायक चतुर्थी — मध्याह्न पूजा मुहूर्त",
    "विनायक चतुर्थी पूजा मुहूर्त — मध्याह्न"
  ), true);
  assert.equal(areFestivalMuhurtaLabelsEquivalent(
    "करवा चौथ — पूजा और व्रत समय",
    "करवा चौथ पूजा मुहूर्त"
  ), false);
});

test("Maha Shivaratri exposes all four complete night prahars", () => {
  const context = {
    sunset: date("2026-02-15T18:00:00+05:30"),
    nextSunrise: date("2026-02-16T06:00:00+05:30"),
    tithis: [{ index: 28, name: "Krishna Chaturdashi", startTime: date("2026-02-15T17:00:00+05:30"), endTime: date("2026-02-16T17:00:00+05:30") }]
  };
  const result = getFestivalMuhurta({ muhurtaRule: "mahashivaratri-four-prahar" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 4);
  assert.deepEqual(result.windows.map(w => w.label), ["प्रथम प्रहर", "द्वितीय प्रहर", "तृतीय प्रहर", "चतुर्थ प्रहर"]);
  assert.equal(result.windows[0].start.toISOString(), date("2026-02-15T18:00:00+05:30").toISOString());
  assert.equal(result.windows[3].end.toISOString(), date("2026-02-16T06:00:00+05:30").toISOString());
});

test("Holika Dahan uses local Pradosh when Purnima prevails at sunrise and Bhadra is absent", () => {
  const sunset = date("2026-03-03T18:00:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "holika-dahan-pradosh" }, {
    sunrise: date("2026-03-03T06:30:00+05:30"), sunset,
    nextSunrise: date("2026-03-04T06:00:00+05:30"),
    tithis: [{ index: 14, name: "Purnima", startTime: date("2026-03-02T17:55:00+05:30"), endTime: date("2026-03-03T17:07:00+05:30") }],
    karanas: []
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), sunset.toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-03-03T20:24:00+05:30").toISOString());
});

test("Holika Dahan reports the Panchang Bhadra interval when present", () => {
  const sunset = date("2026-03-03T18:00:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "holika-dahan-pradosh" }, {
    sunrise: date("2026-03-03T06:30:00+05:30"), sunset,
    nextSunrise: date("2026-03-04T06:00:00+05:30"),
    tithis: [{ index: 14, name: "Purnima", startTime: date("2026-03-02T17:55:00+05:30"), endTime: date("2026-03-04T01:00:00+05:30") }],
    karanas: [{ name: "Vishti", startTime: date("2026-03-03T18:30:00+05:30"), endTime: date("2026-03-03T19:30:00+05:30") }]
  });
  assert.equal(result.status, "calculated");
  assert.match(result.note || "", /भद्रा/);
  assert.match(result.note || "", /06:30|6:30/);
  assert.match(result.note || "", /07:30|7:30/);
});

test("Kali Chaudas calculates the local Nishita overlap with Krishna Chaturdashi", () => {
  const sunset = date("2026-11-07T17:20:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "kali-chaudas-nishita" }, {
    sunset,
    nextSunrise: date("2026-11-08T06:20:00+05:30"),
    tithis: [{ index: 28, name: "Krishna Chaturdashi", startTime: date("2026-11-07T22:30:00+05:30"), endTime: date("2026-11-08T01:30:00+05:30") }]
  });
  assert.equal(result.status, "calculated");
  assert.match(result.label, /काली चौदस/);
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), date("2026-11-07T23:24:00+05:30").toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-11-08T00:16:00+05:30").toISOString());
});

test("Sankranti Punya Kala follows sign-specific ghatis measured from local day length", () => {
  const sunrise = date("2026-04-14T06:00:00+05:30");
  const sunset = date("2026-04-14T18:00:00+05:30");
  const moment = date("2026-04-14T12:00:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "sankranti-punya-kala" }, {
    sankrantiMoment: moment, sankrantiRashiIndex: 0, sunrise, sunset,
    nextSunrise: date("2026-04-15T06:00:00+05:30"),
    nextSunset: date("2026-04-15T18:00:00+05:30")
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.sankrantiType, "विषुव संक्रान्ति");
  assert.equal(result.ghatiDescription, "10 घटी पूर्व और 10 घटी पश्चात");
  assert.equal(result.ingressPeriod, "दिन में");
  assert.equal(result.windows[0].start.toISOString(), date("2026-04-14T08:00:00+05:30").toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-04-14T16:00:00+05:30").toISOString());
  assert.equal(result.windows[1].start.toISOString(), date("2026-04-14T10:00:00+05:30").toISOString());
  assert.equal(result.windows[1].end.toISOString(), date("2026-04-14T14:00:00+05:30").toISOString());
});

test("Night-time non-Ayana Sankranti moves its punya period to the following daylight", () => {
  const sunrise = date("2026-02-13T06:00:00+05:30");
  const sunset = date("2026-02-13T18:00:00+05:30");
  const moment = date("2026-02-13T04:14:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "sankranti-punya-kala" }, {
    sankrantiMoment: moment, sankrantiRashiIndex: 10, sunrise, sunset,
    nextSunrise: date("2026-02-14T06:00:00+05:30"),
    nextSunset: date("2026-02-14T18:00:00+05:30")
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.toISOString(), sunrise.toISOString());
  assert.equal(result.windows[0].end.toISOString(), date("2026-02-13T12:24:00+05:30").toISOString());
});

test("After-sunset Sankranti uses the daylight interval preceding sunset", () => {
  const sunrise = date("2026-10-17T06:00:00+05:30");
  const sunset = date("2026-10-17T18:00:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "sankranti-punya-kala" }, {
    sankrantiMoment: date("2026-10-17T19:57:00+05:30"),
    sankrantiRashiIndex: 6, sunrise, sunset,
    nextSunrise: date("2026-10-18T06:00:00+05:30"),
    nextSunset: date("2026-10-18T18:00:00+05:30")
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.toISOString(), date("2026-10-17T12:00:00+05:30").toISOString());
  assert.equal(result.windows[0].end.toISOString(), sunset.toISOString());
});

test("Narak Chaturdashi identical main and window labels are equivalent", () => {
  assert.equal(areFestivalMuhurtaLabelsEquivalent("नरक चतुर्दशी अभ्यंग स्नान मुहूर्त", "नरक चतुर्दशी अभ्यंग स्नान मुहूर्त"), true);
});


test("Samaveda Upakarma uses the overlap of Bhadrapada Hasta and local Aparahna", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "samaveda-upakarma-aparahna" }, {
    date: date("2026-09-12T12:00:00+05:30"),
    sunrise: date("2026-09-12T06:00:00+05:30"),
    sunset: date("2026-09-12T18:00:00+05:30"),
    nakshatra: "Uttara Phalguni",
    nakshatraEndTime: date("2026-09-12T12:55:00+05:30"),
    nakshatras: [{ index: 12, startTime: date("2026-09-12T12:55:00+05:30"), endTime: date("2026-09-13T13:07:00+05:30") }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), date("2026-09-12T13:12:00+05:30").toISOString());
  assert.equal(result.end.toISOString(), date("2026-09-12T15:36:00+05:30").toISOString());
  assert.match(result.label, /हस्त नक्षत्र अपराह्न/);
});

test("Samaveda Upakarma does not invent a time when Hasta does not overlap Aparahna", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "samaveda-upakarma-aparahna" }, {
    sunrise: date("2026-09-13T05:53:00+05:30"),
    sunset: date("2026-09-13T18:17:00+05:30"),
    nakshatra: "Hasta",
    nakshatras: [{ index: 12, startTime: date("2026-09-12T12:55:00+05:30"), endTime: date("2026-09-13T13:07:00+05:30") }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.start, undefined);
});


test("Samaveda Upakarma date decision follows the two-day Aparahna overlap rule", async () => {
  const { getSamavedaUpakarmaDateDecision } = await import(engineUrl);
  const mk = (dateValue, nakshatra, end, nextNakshatra, nextEnd) => ({
    date: date(dateValue + "T12:00:00+05:30"),
    sunrise: date(dateValue + "T06:00:00+05:30"),
    sunset: date(dateValue + "T18:00:00+05:30"),
    month: "भाद्रपद", paksha: "शुक्ल",
    nakshatra, nakshatraEndTime: date(end),
    nextNakshatra, nextNakshatraEndTime: nextEnd ? date(nextEnd) : null
  });
  const result = getSamavedaUpakarmaDateDecision([
    { ...mk("2026-09-11", "उत्तराफाल्गुनी", "2026-09-12T12:55:00+05:30", "उत्तराफाल्गुनी", "2026-09-12T12:55:00+05:30"), hastaStartTime: date("2026-09-12T12:55:00+05:30"), hastaEndTime: date("2026-09-13T13:07:00+05:30") },
    { ...mk("2026-09-12", "हस्त", "2026-09-13T13:07:00+05:30", "चित्रा", "2026-09-14T14:00:00+05:30"), hastaStartTime: date("2026-09-12T12:55:00+05:30"), hastaEndTime: date("2026-09-13T13:07:00+05:30") }
  ]);
  assert.equal(result.status, "selected");
  assert.equal(result.date, "2026-09-12");
  assert.equal(result.label, "भाद्रपद शुक्ल हस्त");
});

test("Samaveda Upakarma falls back from a Sankranti-dosha primary Hasta", async () => {
  const { getSamavedaUpakarmaDateDecision } = await import(engineUrl);
  const day = (dateValue, month, sankranti = false) => ({
    date: date(dateValue + "T12:00:00+05:30"),
    sunrise: date(dateValue + "T06:00:00+05:30"),
    sunset: date(dateValue + "T18:00:00+05:30"),
    month, paksha: "शुक्ल", nakshatra: "हस्त",
    nakshatraEndTime: date(dateValue + "T17:00:00+05:30"),
    hastaStartTime: date(dateValue + "T05:00:00+05:30"),
    hastaEndTime: date(dateValue + "T17:00:00+05:30"),
    sankranti
  });
  const result = getSamavedaUpakarmaDateDecision([
    day("2026-09-12", "भाद्रपद", true),
    day("2026-08-29", "श्रावण")
  ]);
  assert.equal(result.status, "selected");
  assert.equal(result.date, "2026-08-29");
  assert.equal(result.label, "श्रावण शुक्ल हस्त");
});

test("Samaveda Upakarma returns a no-guess result when candidate Panchanga data is absent", async () => {
  const { getSamavedaUpakarmaDateDecision } = await import(engineUrl);
  const result = getSamavedaUpakarmaDateDecision([]);
  assert.equal(result.status, "unavailable");
});


test("Samaveda does not automatically reject an Adhika-masa candidate", async () => {
  const { getSamavedaUpakarmaDateDecision } = await import(engineUrl);
  const day = {
    date: date("2026-09-12T12:00:00+05:30"),
    sunrise: date("2026-09-12T06:00:00+05:30"),
    sunset: date("2026-09-12T18:00:00+05:30"),
    month: "भाद्रपद", paksha: "शुक्ल", nakshatra: "हस्त",
    hastaStartTime: date("2026-09-12T12:55:00+05:30"),
    hastaEndTime: date("2026-09-13T13:07:00+05:30"),
    adhikaMasa: true
  };
  const result = getSamavedaUpakarmaDateDecision([day]);
  assert.equal(result.status, "selected");
  assert.equal(result.date, "2026-09-12");
});

test("Karka-Sun Shravana Hasta is considered only after other general fallbacks", async () => {
  const { getSamavedaUpakarmaDateDecision } = await import(engineUrl);
  const primary = {
    date: date("2026-09-12T12:00:00+05:30"),
    sunrise: date("2026-09-12T06:00:00+05:30"),
    sunset: date("2026-09-12T18:00:00+05:30"),
    month: "भाद्रपद", paksha: "शुक्ल", nakshatra: "हस्त",
    hastaStartTime: date("2026-09-12T12:55:00+05:30"),
    hastaEndTime: date("2026-09-13T13:07:00+05:30"),
    sankranti: true
  };
  const karkaFallback = {
    date: date("2026-08-01T12:00:00+05:30"),
    sunrise: date("2026-08-01T06:00:00+05:30"),
    sunset: date("2026-08-01T18:00:00+05:30"),
    month: "श्रावण", paksha: "शुक्ल", nakshatra: "हस्त",
    hastaStartTime: date("2026-08-01T05:00:00+05:30"),
    hastaEndTime: date("2026-08-01T17:00:00+05:30"),
    sunRashi: "कर्क"
  };
  const result = getSamavedaUpakarmaDateDecision([primary, karkaFallback]);
  assert.equal(result.status, "selected");
  assert.equal(result.date, "2026-08-01");
  assert.match(result.label, /कर्कस्थ सूर्य/);
});

test("Pithoragarh Holika Dahan uses complete Drik-style windows for 2026–2029", () => {
  const dates = ["2026-03-03","2027-03-21","2028-03-10","2029-02-28"];
  const results = dates.map(iso => getFestivalMuhurta(
    {muhurtaRule:"holika-dahan-pradosh"},
    realPanchangContext(iso)
  ));
  for (let i=0;i<results.length;i++) {
    assert.equal(results[i].status,"calculated",dates[i]);
    assert.ok(Array.isArray(results[i].windows) && results[i].windows.length>0,dates[i]);
    for (const window of results[i].windows) {
      assert.ok(window.end > window.start,dates[i]+" must have a complete positive interval");
    }
  }
  assert.equal(results[1].windows.length,2,"2027 includes the post-Bhadra alternative");
  assert.match(results[1].windows[0].label,/प्रदोष/);
  assert.match(results[1].windows[1].label,/वैकल्पिक/);
  assert.match(results[2].windows[0].label,/भद्रा समाप्ति/);
});

test("Pithoragarh Maha Shivaratri publishes four complete prahars for 2026–2029", () => {
  const dates = ["2026-02-15","2027-03-06","2028-02-23","2029-02-11"];
  for (const iso of dates) {
    const result = getFestivalMuhurta(
      {muhurtaRule:"mahashivaratri-four-prahar"},
      realPanchangContext(iso)
    );
    assert.equal(result.status,"calculated",iso);
    assert.equal(result.windows.length,4,iso);
    for (const window of result.windows) {
      assert.ok(window.end > window.start,iso+" each prahar must be complete");
    }
  }
});

test("Masik Shivaratri exposes all four local night prahars when Chaturdashi overlaps Nishita", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const sunset = date("2026-06-13T18:00:00+05:30");
  const nextSunrise = date("2026-06-14T06:00:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "masik-shivaratri-four-prahar" }, {
    sunset,
    nextSunrise,
    tithis: [{
      index: 28,
      name: "Krishna Chaturdashi",
      startTime: date("2026-06-13T20:00:00+05:30"),
      endTime: date("2026-06-14T02:00:00+05:30")
    }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 4);
  assert.deepEqual(result.windows.map(w => w.label), ["प्रथम प्रहर","द्वितीय प्रहर","तृतीय प्रहर","चतुर्थ प्रहर"]);
  assert.equal(result.note, "कृष्ण चतुर्दशी की निशीथ-व्याप्ति के समय रात्रि-पूजन का विशेष महत्व है।");
  assert.ok(result.windows.every(w => !w.note), "the shared explanation must not repeat under each prahar");
  assert.equal(result.windows[0].start.toISOString(), sunset.toISOString());
  assert.equal(result.windows[3].end.toISOString(), nextSunrise.toISOString());
});

test("Masik Shivaratri does not show four prahars when Chaturdashi misses Nishita", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "masik-shivaratri-four-prahar" }, {
    sunset: date("2026-06-13T18:00:00+05:30"),
    nextSunrise: date("2026-06-14T06:00:00+05:30"),
    tithis: [{
      index: 28,
      name: "Krishna Chaturdashi",
      startTime: date("2026-06-13T18:00:00+05:30"),
      endTime: date("2026-06-13T22:00:00+05:30")
    }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});

test("Diwali includes separately labelled Amavasya Choghadiya alternatives", async () => {
  const { getFestivalMuhurta } = await import(engineUrl);
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, {
    date: date("2026-11-08T12:00:00+05:30"),
    sunrise: date("2026-11-08T06:20:00+05:30"),
    sunset: date("2026-11-08T17:30:00+05:30"),
    nextSunrise: date("2026-11-09T06:20:00+05:30"),
    tithis: [{
      index: 29,
      name: "Amavasya",
      startTime: date("2026-11-08T11:27:00+05:30"),
      endTime: date("2026-11-09T12:31:00+05:30")
    }],
    sthirLagnaWindows: []
  });
  assert.equal(result.status, "calculated");
  const choghadiya = result.windows.filter(w => /चौघड़िया/.test(w.label));
  assert.ok(choghadiya.length >= 4);
  const charWindows = choghadiya.filter(w => /चर चौघड़िया/.test(w.label));
  const auspiciousWindows = choghadiya.filter(w => !/चर चौघड़िया/.test(w.label));
  assert.equal(charWindows.length, 1);
  assert.match(charWindows[0].label, /दीपावली पूजन का वैकल्पिक समय/);
  assert.match(charWindows[0].note, /दीपावली पूजन के लिए/);
  assert.ok(auspiciousWindows.every(w => /वैकल्पिक शुभ समय/.test(w.label)));
  assert.ok(choghadiya.every(w => !/राहुकाल/.test(w.note)));
  assert.ok(choghadiya.every(w => /अमावस्या-व्याप्त/.test(w.note) || /दीपावली पूजन/.test(w.note)));
  assert.ok(result.windows.some(w => /प्रदोष काल/.test(w.label)));
  assert.ok(result.windows.some(w => /महानिशीथ/.test(w.label)));
});

test("Pithoragarh Diwali 2026 Choghadiya alternatives match the local published windows", async () => {
  const context = realPanchangContext("2026-11-08");
  const result = getFestivalMuhurta({ muhurtaRule: "diwali-lakshmi-puja" }, context);
  assert.equal(result.status, "calculated");
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  const choghadiya = result.windows
    .filter(window => /चौघड़िया/.test(window.label))
    .sort((a, b) => a.start - b.start);
  const actual = choghadiya.map(window => [format.format(window.start), format.format(window.end)]);
  const expected = [
    ["11:27","11:53"],
    ["13:14","14:35"],
    ["17:18","18:57"],
    ["18:57","20:36"],
    ["20:36","22:14"],
    ["01:32","03:11"],
    ["04:50","06:28"]
  ];
  assert.equal(actual.length, expected.length);
  const toMinutes = value => Number(value.slice(0,2)) * 60 + Number(value.slice(3,5));
  actual.forEach((pair, index) => {
    for (let endpoint = 0; endpoint < 2; endpoint++) {
      const delta = Math.abs(toMinutes(pair[endpoint]) - toMinutes(expected[index][endpoint]));
      assert.ok(delta <= 3, `Choghadiya window ${index + 1} endpoint ${endpoint + 1}: expected ${expected[index][endpoint]}, received ${pair[endpoint]}`);
    }
  });
  const charWindows = choghadiya.filter(window => /चर चौघड़िया/.test(window.label));
  const auspiciousWindows = choghadiya.filter(window => !/चर चौघड़िया/.test(window.label));
  assert.equal(charWindows.length, 1);
  assert.match(charWindows[0].label, /दीपावली पूजन का वैकल्पिक समय/);
  assert.ok(auspiciousWindows.every(window => /वैकल्पिक शुभ समय/.test(window.label)));
  assert.ok(choghadiya.every(window => !/राहुकाल/.test(window.note)));
  assert.ok(choghadiya.every(window => /अमावस्या-व्याप्त/.test(window.note) || /दीपावली पूजन/.test(window.note)));
});


test("Dev Deepawali deepdaan uses only the local Pradosh interval covered by Purnima", () => {
  const sunset = date("2026-11-24T17:08:00+05:30");
  const nextSunrise = date("2026-11-25T06:22:00+05:30");
  const purnima = {
    index:14,
    startTime:date("2026-11-23T23:42:00+05:30"),
    endTime:date("2026-11-24T20:23:00+05:30")
  };
  const result = getFestivalMuhurta({muhurtaRule:"dev-deepawali-pradosh"}, {
    sunrise:date("2026-11-24T06:21:00+05:30"),sunset,nextSunrise,tithis:[purnima]
  });
  assert.equal(result.status,"calculated");
  assert.equal(result.windows.length,1);
  const localTime = value => new Intl.DateTimeFormat("en-GB", {
    timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
  }).format(value);
  assert.equal(localTime(result.windows[0].start),"17:08");
  assert.equal(localTime(result.windows[0].end),"19:47");
  const noOverlap = getFestivalMuhurta({muhurtaRule:"dev-deepawali-pradosh"}, {
    sunrise:date("2026-11-24T06:21:00+05:30"),sunset,nextSunrise,
    tithis:[{index:14,startTime:date("2026-11-24T20:30:00+05:30"),endTime:date("2026-11-25T21:00:00+05:30")}]
  });
  assert.equal(noOverlap.status,"unavailable");
  assert.equal(getFestivalMuhurta({muhurtaRule:"dev-deepawali-pradosh"}, {sunrise,sunset,nextSunrise,tithis:[]}).status,"unavailable");
});


test("Chhath shows all four dated observances and local sunset/sunrise arghya times", () => {
  const sunset = date("2026-11-15T17:14:00+05:30");
  const nextSunrise = date("2026-11-16T06:34:00+05:30");
  const mainDate = date("2026-11-15T12:00:00+05:30");
  const result = getFestivalMuhurta({muhurtaRule:"chhath-arghya"}, {date:mainDate,sunset,nextSunrise});
  assert.equal(result.status,"calculated");
  assert.deepEqual(result.milestones.map(item => item.label), ["नहाय-खाय (चतुर्थी)","खरना / लोहंडा (पंचमी)"]);
  const localDate = value => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(value);
  assert.equal(localDate(result.milestones[0].date), "2026-11-13");
  assert.equal(localDate(result.milestones[1].date), "2026-11-14");
  assert.deepEqual(result.times.map(item => item.label), ["संध्या अर्घ्य (षष्ठी)","उषा अर्घ्य एवं पारण (सप्तमी)"]);
  assert.equal(result.times[0].time.toISOString(), sunset.toISOString());
  assert.equal(result.times[1].time.toISOString(), nextSunrise.toISOString());
  assert.equal(getFestivalMuhurta({muhurtaRule:"chhath-arghya"}, {sunset,nextSunrise}).status,"unavailable");
});

test("Vasant Panchami Saraswati puja uses only the local Purvahna overlapping Shukla Panchami", () => {
  const sunrise=date("2027-02-11T06:45:00+05:30");
  const sunset=date("2027-02-11T17:40:00+05:30");
  const panchami={index:4,name:"Shukla Panchami",startTime:date("2027-02-11T03:04:00+05:30"),endTime:date("2027-02-12T03:18:00+05:30")};
  const result=getFestivalMuhurta({muhurtaRule:"vasant-panchami-saraswati"},{sunrise,sunset,tithis:[panchami]});
  assert.equal(result.status,"calculated");
  assert.equal(result.windows.length,1);
  assert.equal(result.windows[0].start.toISOString(),sunrise.toISOString());
  assert.ok(result.windows[0].end<date("2027-02-11T12:30:00+05:30"));
  assert.match(result.windows[0].label,/सरस्वती पूजा/);
});

test("Raksha Bandhan explicitly reports Bhadra status and excludes Vishti", () => {
  const sunrise=date("2028-08-05T05:40:00+05:30");
  const sunset=date("2028-08-05T18:55:00+05:30");
  const nextSunrise=date("2028-08-06T05:41:00+05:30");
  const purnima={index:14,name:"Purnima",startTime:date("2028-08-04T19:00:00+05:30"),endTime:date("2028-08-06T02:00:00+05:30")};
  const clear=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{sunrise,sunset,nextSunrise,tithis:[purnima],karanas:[{name:"Bava",startTime:date("2028-08-05T05:00:00+05:30"),endTime:date("2028-08-05T11:00:00+05:30")}]});
  assert.equal(clear.status,"calculated");
  assert.match(clear.note,/भद्रा नहीं है/);
  const withBhadra=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{sunrise,sunset,nextSunrise,tithis:[purnima],karanas:[
    {name:"Bava",startTime:date("2028-08-05T05:00:00+05:30"),endTime:date("2028-08-05T11:00:00+05:30")},
    {name:"Vishti",startTime:date("2028-08-05T13:00:00+05:30"),endTime:date("2028-08-05T15:00:00+05:30")}
  ]});
  assert.equal(withBhadra.status,"calculated");
  assert.match(withBhadra.note,/भद्रा काल/);
  assert.match(withBhadra.note,/इस अवधि में रक्षा-सूत्र न बाँधें/);
  assert.ok(withBhadra.windows.every(window => window.end<=date("2028-08-05T13:00:00+05:30")||window.start>=date("2028-08-05T15:00:00+05:30")));
  const fullyBlocked=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{sunrise,sunset,nextSunrise,tithis:[purnima],karanas:[
    {name:"Vishti",startTime:sunrise,endTime:nextSunrise}
  ]});
  assert.equal(fullyBlocked.status,"unavailable");
  assert.match(fullyBlocked.note,/भद्रा काल/);
});


test("2026–2030 Vasant Panchami, Raksha Bandhan and Chhath cards use reviewed local muhurta rules", async () => {
  const { readFile } = await import("node:fs/promises");
  const expectations = [
    ["2026-01", /वसंत पंचमी/, "vasant-panchami-saraswati"],
    ["2027-02", /वसंत पंचमी/, "vasant-panchami-saraswati"],
    ["2028-01", /वसंत पंचमी/, "vasant-panchami-saraswati"],
    ["2029-01", /वसंत पंचमी/, "vasant-panchami-saraswati"],
    ["2030-02", /वसंत पंचमी/, "vasant-panchami-saraswati"],
    ["2026-08", /रक्षाबंधन/, "raksha-bandhan-thread"],
    ["2027-08", /रक्षाबंधन/, "raksha-bandhan-thread"],
    ["2028-08", /रक्षाबंधन/, "raksha-bandhan-thread"],
    ["2029-08", /रक्षाबंधन/, "raksha-bandhan-thread"],
    ["2030-08", /रक्षाबंधन/, "raksha-bandhan-thread"],
    ["2026-11", /छठ पूजा/, "chhath-arghya"],
    ["2027-11", /छठ पूजा/, "chhath-arghya"],
    ["2028-10", /छठ पूजा/, "chhath-arghya"],
    ["2029-11", /छठ पूजा/, "chhath-arghya"],
    ["2030-11", /छठ पूजा/, "chhath-arghya"]
  ];
  for (const [month, title, rule] of expectations) {
    const data = JSON.parse(await readFile(new URL("../data/festivals/" + month + ".json", import.meta.url), "utf8"));
    const event = data.events.find(item => title.test(item.title || ""));
    assert.ok(event, month + " must include the expected festival card");
    assert.equal(event.muhurtaRule, rule, month + " must use " + rule);
  }
});

test("Pithoragarh Vasant Panchami 2026–2030 returns a real Panchami-overlapping Purvahna window", () => {
  const dates=["2026-01-23","2027-02-11","2028-01-31","2029-01-19","2030-02-07"];
  for(const iso of dates){
    const result=getFestivalMuhurta({muhurtaRule:"vasant-panchami-saraswati"},realPanchangContext(iso));
    assert.equal(result.status,"calculated",iso);
    assert.equal(result.windows.length,1,iso);
    assert.ok(result.windows[0].end>result.windows[0].start,iso);
  }
});

test("Pithoragarh Raksha Bandhan 2026–2030 reports local Bhadra status and valid thread windows", () => {
  const dates=["2026-08-28","2027-08-17","2028-08-05","2029-08-23","2030-08-13"];
  for(const iso of dates){
    const result=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},realPanchangContext(iso));
    assert.equal(result.status,"calculated",iso);
    assert.ok(result.windows.length>0,iso);
    assert.match(result.note,/भद्रा काल|भद्रा नहीं है/,iso);
    for(const window of result.windows)assert.ok(window.end>window.start,iso);
  }
});

test("Pithoragarh Chhath 2026–2030 returns both dated observance milestones and local arghya times", () => {
  const dates=["2026-11-15","2027-11-04","2028-10-23","2029-11-11","2030-11-01"];
  for(const iso of dates){
    const result=getFestivalMuhurta({muhurtaRule:"chhath-arghya"},realPanchangContext(iso));
    assert.equal(result.status,"calculated",iso);
    assert.equal(result.milestones.length,2,iso);
    assert.equal(result.times.length,2,iso);
    assert.ok(result.times[0].time&&result.times[1].time,iso);
  }
});

test("Pithoragarh Chhath 2026 arghya times match local sunrise and sunset", () => {
  const context = realPanchangContext("2026-11-15");
  const result = getFestivalMuhurta({muhurtaRule:"chhath-arghya"}, context);
  assert.equal(result.status,"calculated");
  const format = value => new Intl.DateTimeFormat("en-GB", {
    timeZone:"Asia/Kolkata", hour:"2-digit", minute:"2-digit", hourCycle:"h23"
  }).format(value);
  assert.equal(format(result.times[0].time),"17:13");
  assert.equal(format(result.times[1].time),"06:34");
});


test("Dev Deepawali can use the previous evening Pradosh when Purnima spans into the card date", () => {
  const previousSunset = date("2027-11-13T17:11:00+05:30");
  const currentSunrise = date("2027-11-14T06:14:00+05:30");
  const nextSunrise = date("2027-11-15T06:15:00+05:30");
  const purnima = {
    index:14,
    startTime:date("2027-11-13T09:55:00+05:30"),
    endTime:date("2027-11-14T08:55:00+05:30")
  };
  const result = getFestivalMuhurta({muhurtaRule:"dev-deepawali-pradosh"}, {
    date:date("2027-11-14T12:00:00+05:30"),
    previousDate:date("2027-11-13T12:00:00+05:30"),
    previousSunset,
    sunrise:currentSunrise,
    sunset:date("2027-11-14T17:10:00+05:30"),
    nextSunrise,
    tithis:[purnima]
  });
  assert.equal(result.status,"calculated");
  assert.equal(result.windows[0].start.toISOString(),previousSunset.toISOString());
  assert.match(result.windows[0].label,/पूर्व संध्या/);
});

test("Govatsa Dwadashi Pradosh muhurta requires the Dwadashi interval during local Pradosh", () => {
  const event = { muhurtaRule: "govatsa-dwadashi-pradosh-kala" };
  const sunset = date("2030-10-23T17:30:00+05:30");
  const nextSunrise = date("2030-10-24T06:10:00+05:30");
  const valid = getFestivalMuhurta(event, {
    sunset,
    nextSunrise,
    tithis: [{
      index: 11,
      startTime: date("2030-10-23T10:20:00+05:30"),
      endTime: date("2030-10-24T09:06:00+05:30")
    }]
  });
  assert.equal(valid.status, "calculated");
  assert.equal(valid.label, "गोवत्स द्वादशी — प्रदोषकाल");
  assert.equal(valid.windows.length, 1);
  assert.equal(valid.windows[0].start.toISOString(), sunset.toISOString());
  assert.equal(valid.windows[0].end.toISOString(),
    date("2030-10-23T20:02:00+05:30").toISOString());
  assert.match(valid.note, /गाय और बछड़े/);

  const wrongTithi = getFestivalMuhurta(event, {
    sunset,
    nextSunrise,
    tithis: [{
      index: 12,
      startTime: date("2030-10-23T10:20:00+05:30"),
      endTime: date("2030-10-24T09:06:00+05:30")
    }]
  });
  assert.equal(wrongTithi.status, "unavailable");
});

test("Pithoragarh 2030 Govatsa Dwadashi has the local Dwadashi-Pradosh overlap", () => {
  const context = realPanchangContext("2030-10-23");
  const result = getFestivalMuhurta({ muhurtaRule: "govatsa-dwadashi-pradosh-kala" }, context);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  const sunset = date(context.sunset);
  const nextSunrise = date(context.nextSunrise);
  const pradoshEnd = date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5);
  const dwadashi = context.tithis.find(item => {
    const index = Number(item.index ?? item.number ?? item.value);
    const start = date(item.startTime ?? item.start);
    const end = date(item.endTime ?? item.end);
    return [11, 26].includes(index) && start < pradoshEnd && end > sunset;
  });
  assert.ok(dwadashi, "the actual local Dwadashi must overlap the Govatsa Pradosh window");
  assert.equal(result.windows[0].start.toISOString(), sunset.toISOString());
  assert.ok(result.windows[0].end <= pradoshEnd);
  assert.ok(result.windows[0].end <= date(dwadashi.endTime ?? dwadashi.end));
  assert.match(result.note, /गाय और बछड़े/);
});


test("Yama Dvitiya between consecutive afternoons selects the later day without a false tilak window", () => {
  const day = n => ({sunrise:date(n+"T06:00:00+05:30"), sunset:date(n+"T18:00:00+05:30"), tithis:[]});
  const days = ["2032-11-04","2032-11-05","2032-11-06"].map(day);
  const d = {index:1,startTime:date("2032-11-04T16:00:00+05:30"),endTime:date("2032-11-05T12:00:00+05:30")};
  days[0].tithis=[d];
  const decision = getBhaiDoojDateDecision(...days);
  assert.equal(decision.selectedDateKey,"2032-11-05");
  const result = getFestivalMuhurta({muhurtaRule:"bhai-dooj-tilak"},
    {...days[1],tithis:[d],bhaiDoojDateDecision:decision});
  assert.equal(result.status,"unavailable");
  assert.equal(result.windows,undefined);
});


test("public muhurta runtime imports only standalone Parana helper, not annual rule engine",()=>{
  assert.match(source,/from ["']\.\/ekadashi-parana\.mjs["']/);
  assert.doesNotMatch(source,/festival-observance-rules\.mjs|festival-rule-engine\.mjs/);
});


test("standalone Parana helper is dependency-free and preserves the legacy API",async()=>{
  const helper=await readFile(new URL("../ekadashi-parana.mjs",import.meta.url),"utf8");
  assert.doesNotMatch(helper,/^\s*import\s|\bimport\s*\(|\bexport\s+[^;\n]*\sfrom\s+["']/m);
  const direct=await import("../ekadashi-parana.mjs");
  const legacy=await import("../festival-observance-rules.mjs");
  assert.equal(direct.calculateEkadashiParanaWindow,legacy.calculateEkadashiParanaWindow);
});


test("Kshaya Dwadashi Parana uses the preceding exact tithi transition instead of a one-minute table gap",()=>{
  const context={nextSunrise:date("2029-12-02T01:17:34.977Z"),nextSunset:date("2029-12-02T11:39:19.213Z"),nextTithi:25,nextTithiEndTime:date("2029-12-02T04:22:01.119Z"),tithis:[{index:26,startTime:date("2029-12-02T04:23:01.119Z"),endTime:date("2029-12-03T01:11:26.837Z")}],lastParanaDayTithi:{index:27}};
  const result=calculate(context);
  assert.equal(result.status,"calculated");
  assert.equal(result.calculationStatus,"afternoon-window");
  assert.equal(result.hariVasaraEnd.toISOString(),"2029-12-02T09:34:22.548Z");
  assert.ok(result.end>result.start && result.end-result.start<60000);
  assert.equal(calculate({...context,nextTithiEndTime:date("2029-12-02T04:20:00Z")}).status,"unavailable","unrelated or excessive gap must not be reconstructed");
});

test("Missing local moonrise or sunrise is never converted into a 1970 ritual time",()=>{
  const sankashti=getFestivalMuhurta({muhurtaRule:"sankashti-chaturthi-moonrise"},{moonrise:null,tithis:[{index:18,startTime:date("2026-10-21T14:00:00+05:30"),endTime:date("2026-10-22T15:00:00+05:30")}]});
  assert.equal(sankashti.status,"unavailable");
  assert.equal(sankashti.time,undefined);
  const missing=calculate({nextSunrise:null,nextSunset:date("2026-10-22T17:45:00+05:30"),tithis:[{index:11,startTime:date("2026-10-21T14:00:00+05:30"),endTime:date("2026-10-22T15:00:00+05:30")}]});
  assert.equal(missing.status,"unavailable");
});

test("Karka date-only cards suppress the generic next-day timing rule", () => {
  const context={
    sankrantiMoment:date("2037-07-16T19:25:40+05:30"),sankrantiRashiIndex:3,
    sunrise:date("2037-07-16T05:20:13+05:30"),sunset:date("2037-07-16T19:10:01+05:30"),
    nextSunrise:date("2037-07-17T05:20:46+05:30"),nextSunset:date("2037-07-17T19:09:39+05:30")
  };
  const dateOnly=getFestivalMuhurta({muhurtaRule:"karka-sankranti-calendar-only"},context);
  assert.equal(dateOnly.status,"rule-pending");
  assert.equal(dateOnly.windows,undefined);
  const makara=getFestivalMuhurta({muhurtaRule:"sankranti-punya-kala"},{...context,sankrantiRashiIndex:9});
  assert.equal(makara.windows[0].start.toISOString(),context.nextSunrise.toISOString());
});

test("After-sunset Ayana Sankranti requires the actual consecutive local daylight", () => {
  const event = {muhurtaRule:"sankranti-punya-kala"};
  const context = {
    timeZone:"Asia/Kolkata",
    sankrantiMoment:date("2027-01-14T21:14:00+05:30"),
    sunrise:date("2027-01-14T07:05:00+05:30"),
    sunset:date("2027-01-14T17:31:00+05:30"),
    nextSunrise:date("2027-01-15T07:05:00+05:30"),
    nextSunset:date("2027-01-15T17:32:00+05:30"),
  };
  for (const sign of [3,9]) {
    const run = overrides => getFestivalMuhurta(event, {...context,sankrantiRashiIndex:sign,...overrides});
    const valid = run({});
    assert.equal(valid.status,"calculated");
    assert.deepEqual(valid.windows.map(w=>[w.start,w.end]),[
      [context.nextSunrise,context.nextSunset],
      [context.nextSunrise,date("2027-01-15T08:49:30+05:30")],
    ]);
    for (const invalid of [
      {nextSunset:null},{nextSunset:undefined},{nextSunset:"bad"},
      {nextSunset:false},{nextSunset:""},{nextSunset:0},
      {nextSunset:date("2027-01-15T06:59:00+05:30")},
      {nextSunset:context.nextSunrise},
      {nextSunset:date("2027-01-16T17:32:00+05:30")},
      {nextSunrise:date("2027-01-16T07:05:00+05:30"),nextSunset:date("2027-01-16T17:32:00+05:30")},
      {sunset:date("2027-01-15T00:01:00+05:30"),sankrantiMoment:date("2027-01-15T01:00:00+05:30")},
      {sankrantiMoment:date("2027-01-15T07:05:00+05:30")},
    ]) {
      const result = run(invalid);
      assert.equal(result.status,"unavailable",JSON.stringify(invalid));
      assert.equal(result.windows,undefined);
    }
  }
  // The approved date-only Karka rule and non-Ayana branch are unaffected.
  const karka = getFestivalMuhurta({muhurtaRule:"karka-sankranti-calendar-only"},
    {...context,nextSunset:null,sankrantiRashiIndex:3});
  assert.equal(karka.status,"rule-pending");
  const other = getFestivalMuhurta(event,{...context,nextSunset:null,sankrantiRashiIndex:6});
  assert.equal(other.status,"calculated");
  assert.equal(+other.windows[0].end,+context.sunset);
});

test("Monthly Makara observance day rejects a stale or wrong-day current sunset", () => {
  const event={muhurtaRule:"sankranti-punya-kala"};
  const context={
    timeZone:"Asia/Kolkata",date:date("2027-01-15T12:00:00+05:30"),
    sankrantiRashiIndex:9,sankrantiMoment:date("2027-01-14T21:14:00+05:30"),
    sunrise:date("2027-01-15T07:05:00+05:30"),sunset:date("2027-01-15T17:32:00+05:30"),
    nextSunrise:date("2027-01-16T07:05:00+05:30"),
  };
  const run=extra=>getFestivalMuhurta(event,{...context,...extra});
  const valid=run({});
  assert.equal(valid.status,"calculated");
  assert.equal(+valid.windows[0].end,+context.sunset);
  for(const invalid of [
    {sunset:null},{sunset:date("2027-01-16T17:32:00+05:30"),nextSunrise:date("2027-01-17T07:05:00+05:30")},
    {sunrise:date("2027-01-14T07:05:00+05:30"),sunset:date("2027-01-14T17:31:00+05:30"),nextSunrise:date("2027-01-15T07:05:00+05:30")},
  ]) {
    const result=run(invalid);
    assert.equal(result.status,"unavailable");
    assert.equal(result.windows,undefined);
  }
});

test("After-sunset Ayana local-day validation follows the observer's timezone, not UTC", () => {
  const context = {
    timeZone:"America/Los_Angeles",sankrantiRashiIndex:9,
    sankrantiMoment:date("2027-01-14T21:00:00-08:00"),
    sunrise:date("2027-01-14T07:00:00-08:00"),
    sunset:date("2027-01-14T17:00:00-08:00"),
    nextSunrise:date("2027-01-15T07:00:00-08:00"),
    nextSunset:date("2027-01-15T17:01:00-08:00"),
  };
  const run = extra => getFestivalMuhurta({muhurtaRule:"sankranti-punya-kala"},{...context,...extra});
  assert.equal(run({}).status,"calculated");
  assert.equal(+run({}).windows[0].end,+context.nextSunset);
  assert.equal(run({nextSunset:date("2027-01-16T00:01:00-08:00")}).status,"unavailable");
});

test("Ratha Saptami partial-Arunodaya date-only marker has no early bath time",()=>{
 const context={sunrise:date("2037-01-23T07:03:17+05:30"),
   tithis:[{index:6,start:date("2037-01-23T06:06:48+05:30"),end:date("2037-01-24T07:48:49+05:30")}]};
 const special=getFestivalMuhurta({muhurtaRule:"ratha-saptami-calendar-only"},context);
 assert.equal(special.status,"rule-pending");
 assert.equal(special.times,undefined);
});

test("Daytime Karka ends both windows at ingress, clipping dawn and retaining Makara", () => {
  const sunrise = date("2036-07-16T05:20:00+05:30");
  const sunset = date("2036-07-16T19:10:00+05:30");
  const nextSunrise = date("2036-07-17T05:20:00+05:30");
  const run = (clock, sign = 3) => getFestivalMuhurta({muhurtaRule:"sankranti-punya-kala"}, {
    sunrise, sunset, nextSunrise, nextSunset:date("2036-07-17T19:10:00+05:30"), sankrantiRashiIndex:sign,
    sankrantiMoment: date(`2036-07-16T${clock}:00+05:30`)
  });
  const local = clock => date(`2036-07-16T${clock}+05:30`);
  const edges = r => r.windows.map(w => [w.start,w.end]);
  assert.deepEqual(edges(run("05:43")), [[sunrise,local("05:43:00")],[sunrise,local("05:43:00")]]);
  const afternoon = run("13:16");
  assert.equal(afternoon.ghatiDescription,"30 घटी पूर्व");
  assert.deepEqual(edges(afternoon), [
    [sunrise,local("13:16:00")],[local("10:57:40"),local("13:16:00")]
  ]);
  assert.deepEqual(edges(run("18:41"))[0],[sunrise,local("18:41:00")]);
  const makara = run("13:16",9);
  assert.equal(makara.ghatiDescription,"40 घटी पश्चात");
  assert.deepEqual(edges(makara), [
    [local("13:16:00"),sunset],[local("13:16:00"),local("15:34:20")]
  ]);
  assert.deepEqual(edges(run("19:26"))[0][0], nextSunrise);
  assert.equal(run("05:20").status,"unavailable"); // No nonzero pre-ingress daylight.
});

test("Kojagara puja uses Purnima covering the entire local Nishitha, across midnight", () => {
  const run = (start, end, index=14) => getFestivalMuhurta({muhurtaRule:"kojagara-purnima-nishita"}, {
    sunset:date("2034-10-26T17:27:40+05:30"),nextSunrise:date("2034-10-27T06:18:58+05:30"),
    tithis:[{index,start:date(start),end:date(end)}]
  });
  const high="2034-10-27T18:12:20+05:30", low="2034-10-26T21:41:00+05:30";
  const result=run(low,high);
  assert.equal(result.status,"calculated");
  assert.equal(result.windows[0].start.toISOString(),"2034-10-26T17:57:36.400Z");
  assert.equal(result.windows[0].end.toISOString(),"2034-10-26T18:49:01.600Z");
  assert.equal(run("2034-10-26T23:55:00+05:30",high).status,"unavailable");
  assert.equal(run(low,high,13).status,"unavailable");
  assert.equal(getFestivalMuhurta({muhurtaRule:"kojagara-purnima-nishita"},{}).status,"unavailable");
});

test("Pithoragarh zero-sunrise Bhishma Tarpana exposes only the verified full Madhyahna",()=>{
  for(const iso of ["2033-02-06","2035-02-15"]){
    const context=realPanchangContext(iso),event={title:"भीष्म तर्पण",date:iso,muhurtaRule:"bhishma-tarpana-local-madhyahna"};
    const result=getFestivalMuhurta(event,context);
    assert.equal(result.status,"calculated",JSON.stringify(result));
    assert.equal(result.windows.length,1);
    const {start,end}=result.windows[0],r=+context.sunrise,s=+context.sunset;
    assert.equal(+start,Math.floor(r+(s-r)*.4));
    assert.equal(+end,Math.floor(r+(s-r)*.6));
    for(const invalid of [{...context,location:{lat:28.61,lon:77.21}},{...context,tithis:[]},{...context,nextSunrise:null}]){
      assert.equal(getFestivalMuhurta(event,invalid).status,"unavailable");
    }
    assert.equal(getFestivalMuhurta({...event,title:"भीष्माष्टमी श्राद्ध"},context).status,"unavailable");
    assert.equal(getFestivalMuhurta({...event,date:"2037-01-25"},context).status,"unavailable");
  }
});
