import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";
import { Body, Observer, SearchAltitude, SearchRiseSet } from "astronomy-engine";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("compact layout puts result cards in two columns and full cards span both", () => {
  assert.match(source, /#result > \.grid \{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/s);
  assert.match(source, /#result > \.grid > \.card\.full \{ grid-column:1 \/ -1; \}/);
});

test("night Prahar can be included while the Sankalp kaal remains night", () => {
  const start = source.indexOf("function getCurrentKaalPrahar(");
  const end = source.indexOf("/* =========================================================\n   SANKALP TYPE — AUTO SANDHYA", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const sandbox = {
    sankalpState: { includeNightPrahar: true }
  };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const now = new Date("2026-10-11T03:02:00+05:30");
  const p = {
    sunrise: "2026-10-11T06:08:00+05:30",
    sunset: "2026-10-10T17:43:00+05:30",
    brahmaMuhurta: { start: "2026-10-11T04:29:00+05:30" }
  };
  const nightPrahar = [
    { isActive: false },
    { isActive: false },
    { isActive: false },
    { isActive: true }
  ];

  assert.deepEqual(
    JSON.parse(JSON.stringify(sandbox.getCurrentKaalPrahar(p, { nightPrahar }, now))),
    { kaal: "रात्रि", praharName: "चतुर्थ" }
  );
});

test("active night Prahar can accompany Pratahkaal after Brahma Muhurta starts", () => {
  const start = source.indexOf("function getCurrentKaalPrahar(");
  const end = source.indexOf("/* =========================================================\n   SANKALP TYPE — AUTO SANDHYA", start);
  const sandbox = { sankalpState: { includeNightPrahar: true } };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const p = {
    sunrise: "2026-10-11T06:08:00+05:30",
    sunset: "2026-10-10T17:43:00+05:30",
    brahmaMuhurta: { start: "2026-10-11T04:29:00+05:30" }
  };
  const nightPrahar = [
    { isActive: false },
    { isActive: false },
    { isActive: false },
    { isActive: true }
  ];

  const result = sandbox.getCurrentKaalPrahar(
    p,
    { nightPrahar },
    new Date("2026-10-11T05:00:00+05:30")
  );

  assert.equal(result.kaal, "प्रातः");
  assert.equal(result.praharName, "चतुर्थ");
});

test("Sankalp keeps the four requested kaal labels and appends night Prahar without replacing Ratrikale", () => {
  const start = source.indexOf("function getCurrentKaalPrahar(");
  const end = source.indexOf("/* =========================================================\n   SANKALP TYPE — AUTO SANDHYA", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const sandbox = { sankalpState: { includeNightPrahar: true } };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const p = {
    sunrise: "2026-10-12T06:00:00+05:30",
    sunset: "2026-10-12T18:00:00+05:30",
    brahmaMuhurta: { start: "2026-10-12T04:00:00+05:30" }
  };
  const nightPrahar = [
    { isActive: true }, { isActive: false },
    { isActive: false }, { isActive: false }
  ];
  const get = (time) => sandbox.getCurrentKaalPrahar(
    p, { nightPrahar }, new Date(time)
  );

  assert.equal(get("2026-10-12T03:59:59+05:30").kaal, "रात्रि");
  assert.equal(get("2026-10-12T04:00:00+05:30").kaal, "प्रातः");
  assert.equal(get("2026-10-12T05:00:00+05:30").kaal, "प्रातः");
  assert.equal(get("2026-10-12T06:00:00+05:30").kaal, "प्रातः"); // sunrise
  assert.equal(get("2026-10-12T09:00:00+05:30").kaal, "प्रातः");
  assert.equal(get("2026-10-12T10:47:59+05:30").kaal, "प्रातः"); // before 2/5 boundary
  assert.equal(get("2026-10-12T10:48:00+05:30").kaal, "मध्याह्न"); // 2/5 boundary
  assert.equal(get("2026-10-12T11:00:00+05:30").kaal, "मध्याह्न");
  assert.equal(get("2026-10-12T13:11:59+05:30").kaal, "मध्याह्न"); // before 3/5 boundary
  assert.equal(get("2026-10-12T13:12:00+05:30").kaal, "सायं"); // 3/5 boundary
  assert.equal(get("2026-10-12T15:00:00+05:30").kaal, "सायं");
  assert.equal(get("2026-10-12T18:00:00+05:30").kaal, "रात्रि"); // sunset
  assert.deepEqual(
    JSON.parse(JSON.stringify(get("2026-10-12T19:00:00+05:30"))),
    { kaal: "रात्रि", praharName: "प्रथम" }
  );

  assert.match(source, /const kaalForm = \({[\s\S]*?"रात्रि": "रात्रिकाले"/);
  assert.doesNotMatch(source, /useNightPraharAsKaal/);
  assert.doesNotMatch(source, /sankalpState\.type === "sandhya"\s*\)\s*\? ""/);
  assert.ok(
    source.indexOf("if(kaalForm) parts.push(kaalForm);") <
      source.indexOf("if(praharForm) parts.push(praharForm);"),
    "the Kaal word must precede the optional Prahar label"
  );
});

test("Sankalp month and tithi qualifiers use the requested classical wording", () => {
  assert.match(source, /parts\.push\("मासानामुत्तमे मासे " \+ masaForm\)/);
  assert.doesNotMatch(source, /मासानामुत्तमे महामाङ्गल्ये/);
  assert.match(source, /एवं गुणविशेषणविशिष्टायां शुभपुण्यतिथौ/);
  assert.doesNotMatch(source, /एवं गुणविशिष्टायां पुण्यतिथौ/);
  const tithiIndex = source.indexOf('if(tithiForm) parts.push(tithiForm);');
  const qualifierIndex = source.indexOf('if(tithiForm) parts.push("एवं गुणविशेषणविशिष्टायां शुभपुण्यतिथौ");');
  const identityIndex = source.indexOf("parts.push(identity);");
  assert.ok(tithiIndex < qualifierIndex, "the actual tithi must be stated before its auspicious-tithi qualifier");
  for (const descriptor of [
    'if(varaForm) parts.push(varaForm);',
    'if(nakshatraForm) parts.push(nakshatraForm);',
    'if(yogaForm) parts.push(yogaForm);',
    'if(karanaForm) parts.push(karanaForm);',
    'if(suryaSthitiForm) parts.push(suryaSthitiForm);',
    'if(chandraSthitiForm) parts.push(chandraSthitiForm);',
    'if(kaalForm) parts.push(kaalForm);',
    'if(praharForm) parts.push(praharForm);'
  ]) {
    assert.ok(
      source.indexOf(descriptor) < qualifierIndex,
      descriptor + " must precede the closing auspicious-tithi phrase"
    );
  }
  assert.ok(qualifierIndex < identityIndex, "the qualifier must precede the Yajamana identity");
  assert.equal(
    (source.match(/if\(tithiForm\) parts\.push\(tithiForm\);/g) || []).length,
    1,
    "the actual tithi must be emitted exactly once"
  );
});

test("night Prahar toggle is enabled only when a current active night segment exists", () => {
  assert.match(source, /currentSankalpContext\.praharData\.nightPrahar\.some\(pr => pr\.isActive\)/);
  assert.match(source, /sankalpState\.includeNightPrahar\s*=\s*e\.target\.checked/);
});

test("special Muhurtas are grouped in one compact two-column section", () => {
  assert.match(source, /<div class="label">🌄 विशेष मुहूर्त \$\{renderShastriyaDisclosure\("muhurta-card","विशेष मुहूर्त","विशेष मुहूर्त"\)\}<\/div>\s*<div class="special-muhurta-grid">/);
  for (const label of [
    "🌅 ब्रह्म मुहूर्त",
    "🌄 प्रातः संध्या",
    "🕛 मध्याह्न संध्या",
    "☀️ विजय मुहूर्त",
    "🌇 गोधूलि मुहूर्त",
    "🌆 सायं संध्या",
    "🌙 निशीथ काल",
    "⚠️ दुर्मुहूर्त"
  ]) {
    assert.ok(source.includes(label), `missing special Muhurta: ${label}`);
  }
  assert.match(source, /\.special-muhurta-grid \{ display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("Anandadi yogas show auspiciousness colors and use Lumbaka spelling", () => {
  const classical = readFileSync(new URL("../classical-yogas.js", import.meta.url), "utf8");
  assert.match(classical, /"लुम्बक"/);
  assert.match(classical, /const OHN_ANANDADI_AUSPICIOUS = new Set/);
  assert.match(classical, /category:OHN_ANANDADI_AUSPICIOUS\.has\(name\) \? "शुभ" : "अशुभ"/);
});

test("Godhuli applies only the three seasonal solar states stated in Muhurta Chintamani 6.101", () => {
  const start = source.indexOf("function getGodhuliMuhurta(");
  const end = source.indexOf("function getSpecialKaalDetails(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const sandbox = {
    // Share the host Date constructor with the real Astronomy Engine import.
    // Otherwise vm's cross-realm Date can be rejected by the library.
    Date,
    SearchAltitude: (_body, _observer, direction, searchStart, limitDays, altitude) => {
      sandbox.lastSearch = { direction, searchStart, limitDays, altitude };
      // The Varsha -16' geometric-center crossing is before apparent sunset.
      return {
        date: new Date(
          altitude < 0
            ? "2026-10-12T12:03:00.000Z"
            : "2026-10-12T12:00:00.000Z"
        )
      };
    },
    Body: { Sun: "Sun" },
    Observer: class { constructor(lat, lon, elevation){ this.lat=lat; this.lon=lon; this.elevation=elevation; } }
  };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const sunset = new Date("2026-10-12T12:09:00.000Z");
  const location = { lat: 30.1265, lon: 80.4817, elevation: 0 };
  const minutes = (a, b) => (new Date(b).getTime() - new Date(a).getTime()) / 60000;

  const deps = { SearchAltitude: sandbox.SearchAltitude, Body: sandbox.Body, Observer: sandbox.Observer };
  const hemanta = sandbox.getGodhuliMuhurta({ ritu: "हेमन्त" }, sunset, location, deps);
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (16 / 60)) < 1e-9);
  assert.equal(sandbox.lastSearch.direction, -1);
  assert.equal(minutes(hemanta.start, hemanta.end), 48);

  const varsha = sandbox.getGodhuliMuhurta({ ritu: "वर्षा" }, sunset, location, deps);
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (-16 / 60)) < 1e-9);
  assert.equal(minutes(varsha.start, sunset), 6, "the geometric -16' crossing should precede apparent sunset");
  assert.equal(minutes(varsha.start, varsha.end), 48);

  // The library output can lack p.ritu; then season must be derived from Sun rashi.
  sandbox.getGodhuliMuhurta({ sunRashi: { index: 7 } }, sunset, location, deps);
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (16 / 60)) < 1e-9, "Hemanta from Sun rashi");
  const priorSearch = sandbox.lastSearch;
  const shishiraFallback = sandbox.getGodhuliMuhurta({ sunRashi: { index: 9 } }, sunset, location, deps);
  assert.equal(sandbox.lastSearch, priorSearch, "Shishira must not trigger an unsupported altitude search");
  assert.equal(minutes(shishiraFallback.start, sunset), 12, "Shishira preserves the existing fallback window");

  // The displayed season is derived from Sun rashi; conflicting library
  // season data must not silently change the Godhuli rule.
  const libraSharad = sandbox.getGodhuliMuhurta(
    { ritu: "हेमंत", sunRashi: { index: 6 } },
    sunset,
    location,
    deps
  );
  assert.equal(sandbox.lastSearch, priorSearch, "Libra/Sharad must override conflicting library Hemanta");
  assert.equal(minutes(libraSharad.start, sunset), 12, "Displayed Sharad uses the existing 24-minute fallback");

  const scorpioHemanta = sandbox.getGodhuliMuhurta(
    { ritu: "शरद", sunRashi: { index: 7 } },
    sunset,
    location,
    deps
  );
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (16 / 60)) < 1e-9, "Scorpio/Hemanta overrides conflicting library Sharad");
  assert.equal(minutes(scorpioHemanta.start, scorpioHemanta.end), 48);
  const vasantaFallback = sandbox.getGodhuliMuhurta({ ritu: "वसंत" }, sunset, location, deps);
  assert.equal(minutes(vasantaFallback.start, sunset), 12, "Vasanta preserves the existing fallback window");
  sandbox.getGodhuliMuhurta({ sunRashi: { index: 3 } }, sunset, location, deps);
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (-16 / 60)) < 1e-9, "Varsha from Sun rashi");
  sandbox.getGodhuliMuhurta({ ritu: "Hemanta" }, sunset, location, deps);
  assert.ok(Math.abs(sandbox.lastSearch.altitude - (16 / 60)) < 1e-9, "English ritu alias");

  sandbox.SearchAltitude = () => null;
  const fallback = sandbox.getGodhuliMuhurta({ ritu: "हेमंत" }, sunset, location, { ...deps, SearchAltitude: sandbox.SearchAltitude });
  assert.equal(minutes(fallback.start, sunset), 12);
  assert.equal(minutes(sunset, fallback.end), 12);

  // Integration check against the actual Astronomy Engine dependency, not only a mock.
  const realSunset = new Date("2026-10-12T12:12:00.000Z"); // 17:42 IST; published city-level sunset for Pithoragarh
  const realObserver = new Observer(location.lat, location.lon, location.elevation);
  const actualEvent = SearchAltitude(
    Body.Sun,
    realObserver,
    -1,
    new Date(realSunset.getTime() - 4 * 60 * 60 * 1000),
    0.5,
    0
  );
  assert.ok(actualEvent?.date, "Astronomy Engine should return the evening 0-degree solar-center crossing");
  assert.ok(
    realSunset.getTime() - actualEvent.date.getTime() >= 0 &&
    realSunset.getTime() - actualEvent.date.getTime() <= 10 * 60000,
    `Astronomical crossing was ${actualEvent.date.toISOString()} for sunset ${realSunset.toISOString()}`
  );
  const realGodhuliEnd = new Date(actualEvent.date.getTime() + 48 * 60000);
  assert.ok(actualEvent.date < realSunset, "The 0° solar-center crossing should precede apparent sunset");
  assert.equal(minutes(actualEvent.date, realGodhuliEnd), 48);

  // Exercise real seasonal crossings at different dates and latitudes.
  // SearchRiseSet supplies each location/date's sunset, avoiding hard-coded
  // sunset times that could accidentally test the wrong solar event.
  const seasonalCases = [
    {
      date: "2026-12-05",
      ritu: "हेमंत",
      location: { lat: 30.1265, lon: 80.4817, elevation: 0 },
      expectedAltitude: 16 / 60
    },
    {
      date: "2027-05-25",
      ritu: "ग्रीष्म",
      location: { lat: 28.6139, lon: 77.2090, elevation: 0 },
      expectedAltitude: 0
    },
    {
      date: "2027-07-25",
      ritu: "वर्षा",
      location: { lat: 13.0827, lon: 80.2707, elevation: 0 },
      expectedAltitude: -16 / 60
    }
  ];

  for (const item of seasonalCases) {
    const observer = new Observer(
      item.location.lat,
      item.location.lon,
      item.location.elevation
    );
    const sunsetEvent = SearchRiseSet(
      Body.Sun,
      observer,
      -1,
      new Date(item.date + "T00:00:00.000Z"),
      1,
      0
    );
    assert.ok(sunsetEvent?.date, `Astronomy Engine should find sunset for ${item.date}`);
    const rawAltitudeEvent = SearchAltitude(
      Body.Sun,
      observer,
      -1,
      new Date(sunsetEvent.date.getTime() - 4 * 60 * 60 * 1000),
      0.5,
      item.expectedAltitude
    );
    assert.ok(rawAltitudeEvent?.date, `Astronomy Engine should find the ${item.ritu} solar-altitude crossing`);
    const rawMinutesBeforeSunset =
      (sunsetEvent.date.getTime() - rawAltitudeEvent.date.getTime()) / 60000;
    assert.ok(
      rawMinutesBeforeSunset >= 0 && rawMinutesBeforeSunset <= 90,
      `Raw ${item.ritu} crossing on ${item.date} was ${rawAltitudeEvent.date.toISOString()}, sunset was ${sunsetEvent.date.toISOString()}, delta ${rawMinutesBeforeSunset} minutes`
    );

    const seasonalWindow = sandbox.getGodhuliMuhurta(
      { ritu: item.ritu },
      sunsetEvent.date,
      item.location,
      { SearchAltitude, Body, Observer }
    );
    assert.equal(
      seasonalWindow.start.getTime(),
      rawAltitudeEvent.date.getTime(),
      `Godhuli should start at the exact ${item.expectedAltitude}-degree solar-center crossing for ${item.ritu} on ${item.date}`
    );
    assert.equal(
      minutes(seasonalWindow.start, seasonalWindow.end),
      48,
      `Expected a 48-minute ${item.ritu} Godhuli window on ${item.date}; start=${seasonalWindow.start.toISOString()}, sunset=${sunsetEvent.date.toISOString()}`
    );
    const minutesBeforeSunset = minutes(seasonalWindow.start, sunsetEvent.date);
    assert.ok(
      minutesBeforeSunset >= 0 && minutesBeforeSunset <= 15,
      `Unexpected seasonal altitude crossing for ${item.ritu} on ${item.date}: ${minutesBeforeSunset} minutes before sunset`
    );
  }
});

test("displayed Sandhya windows retain the existing day/night-relative Muhurta divisions", () => {
  const start = source.indexOf("function getGodhuliMuhurta(");
  const end = source.indexOf("function getPraharDetails(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const sandbox = {
    SearchAltitude: () => ({ date: new Date("2026-10-12T12:00:00.000Z") }),
    AstroBody: { Sun: "Sun" },
    AstroObserver: class { constructor(lat, lon, elevation){ this.lat=lat; this.lon=lon; this.elevation=elevation; } },
    selectedLocation: { lat: 30.1265, lon: 80.4817, elevation: 0 }
  };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const p = {
    sunrise: "2026-10-12T06:07:00+05:30",
    sunset: "2026-10-12T17:40:00+05:30"
  };
  const nextSunrise = "2026-10-13T06:08:00+05:30";
  const result = sandbox.getSpecialKaalDetails(p, nextSunrise);
  const ms = value => new Date(value).getTime();
  const nightMuhurtaMs = ms(nextSunrise) - ms(p.sunset);
  const dayMuhurtaMs = ms(p.sunset) - ms(p.sunrise);
  const midpoint = (ms(p.sunrise) + ms(p.sunset)) / 2;

  assert.equal(ms(p.sunrise) - ms(result.pratahSandhya.start), nightMuhurtaMs / 15);
  assert.equal(ms(result.pratahSandhya.end), ms(p.sunrise));

  assert.equal(ms(result.madhyahnaSandhya.start), midpoint - dayMuhurtaMs / 30);
  assert.equal(ms(result.madhyahnaSandhya.end), midpoint + dayMuhurtaMs / 30);

  assert.equal(ms(result.sayahnaSandhya.start), ms(p.sunset));
  assert.equal(ms(result.sayahnaSandhya.end) - ms(p.sunset), nightMuhurtaMs / 15);
});

test("Ritu and Ayana cards are adjacent in the compact grid", () => {
  const ritu = source.indexOf(`          ऋतु`);
  const ayana = source.indexOf(`          अयन`);
  const sunMoon = source.indexOf(`🌞 सूर्य व 🌙 चंद्र स्थिति`);
  assert.ok(ritu >= 0 && ayana >= 0 && sunMoon >= 0);
  assert.ok(ritu < ayana && ayana < sunMoon, "Ayana should follow Ritu before the full-width Sun/Moon card");
  assert.ok(!source.slice(ritu, ayana).includes('class="card full"'));
});

test("classical-yoga card renders Anandadi, Dwipushkar, Tripushkar, and remaining calculated yogas", () => {
  const extra = readFileSync(new URL("../extra-panchang.js", import.meta.url), "utf8");
  assert.match(extra, /"द्विपुष्कर योग"/);
  assert.match(extra, /"त्रिपुष्कर योग"/);
  assert.match(extra, /details\.anandadi/);
  assert.match(extra, /अन्य शास्त्रीय योग \(/);
  assert.match(extra, /details\.yogas/);
  assert.match(extra, /function createClassicalYogaCard\(details, selectedDate, location\)/);
  assert.match(extra, /data-yoga-knowledge=/);
  assert.match(extra, /aria-label="\$\{item\.name\} का पंचांग ज्ञान पढ़ें"/);
  assert.match(extra, /function openClassicalYogaKnowledge\(item, section, trigger\)/);
  assert.match(extra, /मुहूर्त्तचिन्तामणि १\.२३–२४/);
  assert.match(extra, /मुहूर्त्तचिन्तामणि १\.२६/);
  assert.match(extra, /ANANDADI_TRAVEL_SOURCE/);
  assert.match(extra, /अभी चल रहा है/);
  assert.match(extra, /createClassicalYogaCard\(\s*classicalYogaDetails,\s*selectedDate,\s*location\s*\)/);
});


test("Sankalp Sanskrit forms use the selected consistent wording", () => {
  const helperStart = source.indexOf("function toAyanaForm(v){");
  const helperEnd = source.indexOf("function toPakshaForm(v){", helperStart);
  assert.notEqual(helperStart, -1);
  assert.notEqual(helperEnd, -1);

  const sandbox = {};
  vm.runInNewContext(source.slice(helperStart, helperEnd), sandbox);

  assert.equal(sandbox.toAyanaForm("दक्षिणायन"), "सूर्ये दक्षिणायने");
  assert.equal(sandbox.toAyanaForm("उत्तरायण"), "सूर्ये उत्तरायणे");
  assert.equal(sandbox.toRituForm("शरद ऋतु"), "शरदृतौ");
  assert.equal(sandbox.toRituForm("शरद"), "शरदृतौ");
  assert.equal(sandbox.toRituForm("वसन्त"), "वसन्तर्तौ");
  assert.equal(sandbox.toRituForm("ग्रीष्म"), "ग्रीष्मर्तौ");
  assert.equal(sandbox.toRituForm("वर्षा"), "वर्षार्तौ");
  assert.equal(sandbox.toRituForm("हेमन्त"), "हेमन्तर्तौ");
  assert.equal(sandbox.toRituForm("शिशिर"), "शिशिरर्तौ");

  const varaStart = source.indexOf("function toVaraForm(v){");
  const varaEnd = source.indexOf("function toSamvatForm(", varaStart + 1);
  assert.notEqual(varaStart, -1);
  assert.notEqual(varaEnd, -1);
  vm.runInNewContext(source.slice(varaStart, varaEnd), sandbox);

  assert.equal(sandbox.toVaraForm("रविवार"), "भानुवासरे");
  assert.equal(sandbox.toVaraForm("सोमवार"), "चन्द्रवासरे");
  assert.equal(sandbox.toVaraForm("मंगलवार"), "भौमवासरे");
  assert.equal(sandbox.toVaraForm("बुधवार"), "बुधवासरे");
  assert.equal(sandbox.toVaraForm("गुरुवार"), "गुरुवासरे");
  assert.equal(sandbox.toVaraForm("शुक्रवार"), "भृगुवासरे");
  assert.equal(sandbox.toVaraForm("शनिवार"), "शनिवासरे");
});

test("Auto Sandhya selects only inside recognized Sandhya windows", () => {
  const start = source.indexOf("function getAutoSandhyaType(");
  const end = source.indexOf("\n/* =========================================================", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const sandbox = {
    dateInput: { value: "2026-10-12" },
    todayString: () => "2026-10-12"
  };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const p = {
    sunrise: "2026-10-12T06:09:00+05:30",
    sunset: "2026-10-12T17:41:00+05:30",
    brahmaMuhurta: { start: "2026-10-12T04:30:00+05:30" }
  };
  const praharData = {
    nightPrahar: [
      { start: "2026-10-12T17:41:00+05:30" },
      {},
      {},
      { end: "2026-10-13T06:09:00+05:30" }
    ]
  };
  const getType = time => sandbox.getAutoSandhyaType(
    p, praharData, new Date(time)
  );

  assert.equal(getType("2026-10-12T04:50:00+05:30"), null);
  assert.equal(getType("2026-10-12T05:30:00+05:30"), "pratah");
  assert.equal(getType("2026-10-12T06:09:00+05:30"), null);
  assert.equal(getType("2026-10-12T10:00:00+05:30"), null);
  assert.equal(getType("2026-10-12T11:55:00+05:30"), "madhyahna");
  assert.equal(getType("2026-10-12T14:39:00+05:30"), null);
  assert.equal(getType("2026-10-12T16:20:00+05:30"), null);
  assert.equal(getType("2026-10-12T17:40:00+05:30"), null);
  assert.equal(getType("2026-10-12T17:41:00+05:30"), "sayam");
  assert.equal(getType("2026-10-12T18:32:00+05:30"), null);
  assert.equal(getType("2026-10-12T22:00:00+05:30"), null);

  // Unknown dates, unavailable Panchang data, and malformed solar times
  // must not silently force a Sandhya type.
  assert.equal(
    sandbox.getAutoSandhyaType(null, null, new Date("2026-10-12T12:00:00+05:30")),
    null
  );
  sandbox.dateInput.value = "2026-10-11";
  assert.equal(
    sandbox.getAutoSandhyaType(p, praharData, new Date("2026-10-12T12:00:00+05:30")),
    null
  );
});


test("Sankalp kaal covers every daylight division and sunrise/sunset boundaries", () => {
  const start = source.indexOf("function getCurrentKaalPrahar(");
  const end = source.indexOf("\n/* =========================================================\n   SANKALP TYPE — AUTO SANDHYA", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const sandbox = { sankalpState: { includeNightPrahar: false } };
  vm.runInNewContext(source.slice(start, end), sandbox);
  const p = {
    sunrise: "2026-10-12T06:09:00+05:30",
    sunset: "2026-10-12T17:41:00+05:30",
    brahmaMuhurta: { start: "2026-10-12T04:30:00+05:30" }
  };
  const getKaal = time => sandbox.getCurrentKaalPrahar(p, null, new Date(time)).kaal;
  const cases = [
    ["2026-10-12T04:29:59+05:30", "रात्रि"],
    ["2026-10-12T04:30:00+05:30", "प्रातः"],
    ["2026-10-12T08:27:23+05:30", "प्रातः"],
    ["2026-10-12T08:27:24+05:30", "प्रातः"],
    ["2026-10-12T10:45:47+05:30", "प्रातः"],
    ["2026-10-12T10:45:48+05:30", "मध्याह्न"],
    ["2026-10-12T13:04:11+05:30", "मध्याह्न"],
    ["2026-10-12T13:04:12+05:30", "सायं"],
    ["2026-10-12T15:22:35+05:30", "सायं"],
    ["2026-10-12T15:22:36+05:30", "सायं"],
    ["2026-10-12T17:40:59+05:30", "सायं"],
    ["2026-10-12T17:41:00+05:30", "रात्रि"],
    ["2026-10-12T23:59:59+05:30", "रात्रि"]
  ];
  for (const [time, expected] of cases) {
    assert.equal(getKaal(time), expected, "unexpected kaal at " + time);
  }
});


test("Auto Sandhya leaves every out-of-window interval unselected at exact boundaries", () => {
  const start = source.indexOf("function getAutoSandhyaType(");
  const end = source.indexOf("\n/* =========================================================", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const sandbox = {
    dateInput: { value: "2026-10-12" },
    todayString: () => "2026-10-12"
  };
  vm.runInNewContext(source.slice(start, end), sandbox);
  const p = {
    sunrise: "2026-10-12T06:09:00+05:30",
    sunset: "2026-10-12T17:41:00+05:30"
  };
  const praharData = {
    nightPrahar: [
      { start: "2026-10-12T17:41:00+05:30" },
      {}, {},
      { end: "2026-10-13T06:09:00+05:30" }
    ]
  };
  const getType = time => sandbox.getAutoSandhyaType(p, praharData, new Date(time));
  const cases = [
    ["2026-10-12T05:19:07+05:30", null],
    ["2026-10-12T05:19:08+05:30", "pratah"],
    ["2026-10-12T06:08:59+05:30", "pratah"],
    ["2026-10-12T06:09:00+05:30", null],
    ["2026-10-12T11:31:55+05:30", null],
    ["2026-10-12T11:31:56+05:30", "madhyahna"],
    ["2026-10-12T12:18:03+05:30", "madhyahna"],
    ["2026-10-12T12:18:04+05:30", null],
    ["2026-10-12T17:40:59+05:30", null],
    ["2026-10-12T17:41:00+05:30", "sayam"],
    ["2026-10-12T18:30:51+05:30", "sayam"],
    ["2026-10-12T18:30:52+05:30", null]
  ];
  for (const [time, expected] of cases) {
    assert.equal(getType(time), expected, "unexpected Sandhya transition at " + time);
  }
});


test("Sandhya and Tarpana phrases read naturally before the final verb", () => {
  const start = source.indexOf("function getKarmaPhrase()");
  const end = source.indexOf("\n/* =========================================================", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const sandbox = { sankalpState: {} };
  vm.runInNewContext(source.slice(start, end), sandbox);

  const expected = {
    pratah: "ममोपात्तसमस्तदुरितक्षयद्वारा श्रीगायत्रीप्रीत्यर्थं प्रातःसंध्योपासनं",
    madhyahna: "ममोपात्तसमस्तदुरितक्षयद्वारा श्रीगायत्रीप्रीत्यर्थं मध्याह्नसंध्योपासनं",
    sayam: "ममोपात्तसमस्तदुरितक्षयद्वारा श्रीगायत्रीप्रीत्यर्थं सायंसंध्योपासनं",
    turiya: "ममोपात्तसमस्तदुरितक्षयद्वारा श्रीगायत्रीप्रीत्यर्थं तुरीयसंध्योपासनं"
  };
  for (const [sandhyaType, phrase] of Object.entries(expected)) {
    sandbox.sankalpState = {
      type: "sandhya",
      sandhyaDevta: "श्रीगायत्री",
      sandhyaType
    };
    assert.equal(sandbox.getKarmaPhrase(), phrase);
  }
  sandbox.sankalpState = {
    type: "sandhya",
    sandhyaDevta: "श्रीगायत्री",
    sandhyaType: null
  };
  assert.match(sandbox.getKarmaPhrase(), /\[संध्या का समय चुनें\]/);

  sandbox.sankalpState = { type: "tarpana", tarpanaType: "tilanjali" };
  assert.equal(
    sandbox.getKarmaPhrase(),
    "मम समस्तपितॄणाम् अक्षयतृप्त्यर्थं तिलाञ्जलि-तर्पणं"
  );
  sandbox.sankalpState = { type: "tarpana", tarpanaType: "ekaparvan" };
  assert.equal(
    sandbox.getKarmaPhrase(),
    "मम समस्तपितॄणाम् अक्षयतृप्त्यर्थं एकपार्वण-श्राद्धं"
  );
});

test("sun and moon rise/set times stay in a compact two-column card", () => {
  assert.match(source, /<div class="card full sun-moon-time-card" data-ohd-card="sun-moon-times">/);
  assert.match(source, /<div class="sun-moon-time-grid">/);
  for (const label of ["🌅 सूर्योदय", "🌇 सूर्यास्त", "🌙 चंद्रोदय", "🌙 चंद्रास्त"]) {
    assert.ok(source.includes(label), "missing solar/lunar time: " + label);
  }
  assert.match(source, /\.sun-moon-time-grid \{ display:grid !important; grid-template-columns:repeat\(2,minmax\(0,1fr\)\) !important;/);
});

test("classical yoga disclosure has a visible custom arrow and link-like styling", () => {
  const extra = readFileSync(new URL("../extra-panchang.js", import.meta.url), "utf8");
  assert.match(extra, /<summary><span class="classical-yoga-toggle-arrow" aria-hidden="true">▼<\/span><span>अन्य शास्त्रीय योग \(<span style="color:#188038;">शुभ<\/span>-<span style="color:#d93025;">अशुभ<\/span>\)<\/span><\/summary>/);
  assert.match(source, /#classicalYogasCard \.classical-yoga-details > summary \{[^}]*color:#1769aa !important;[^}]*text-decoration:underline !important;/);
  assert.match(source, /\.classical-yoga-details\[open\] > summary \.classical-yoga-toggle-arrow/);
});


test("Sandhya status shows the active window and next same-day Sandhya without selecting a Sankalp option", () => {
  const start = source.indexOf("function getAutoSandhyaType(");
  const end = source.indexOf("/* =========================================================\n   KARMA PHRASE", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const sandbox = {
    dateInput: { value: "2026-10-12" },
    todayString: () => "2026-10-12"
  };
  vm.runInNewContext(source.slice(start, end), sandbox);
  const p = {
    sunrise: "2026-10-12T06:00:00+05:30",
    sunset: "2026-10-12T18:00:00+05:30"
  };
  const nightPrahar = [
    { start: "2026-10-11T18:00:00+05:30" },
    { start: "2026-10-11T20:00:00+05:30" },
    { start: "2026-10-11T22:00:00+05:30" },
    { start: "2026-10-12T02:00:00+05:30", end: "2026-10-12T06:00:00+05:30" }
  ];
  const active = sandbox.getSandhyaStatusInfo(p, { nightPrahar }, new Date("2026-10-12T11:55:00+05:30"));
  assert.equal(active.type, "madhyahna");
  assert.equal(active.active, true);

  const next = sandbox.getSandhyaStatusInfo(p, { nightPrahar }, new Date("2026-10-12T10:00:00+05:30"));
  assert.equal(next.type, "madhyahna");
  assert.equal(next.active, false);
  assert.equal(next.start.toISOString(), new Date("2026-10-12T11:36:00+05:30").toISOString());

  const unknownDate = sandbox.getSandhyaStatusInfo(p, { nightPrahar }, new Date("2026-10-13T11:55:00+05:30"));
  assert.equal(unknownDate, null);
});


test("daily Durmuhurta uses selected weekday including Tuesday night and Wednesday midday", () => {
  const start = source.indexOf("function getDurMuhurtaText(");
  const end = source.indexOf("function getEndTimeText(", start);
  const sandbox = { formatTimeRange: (a,b) => a.toISOString().slice(11,16) + "–" + b.toISOString().slice(11,16) };
  vm.runInNewContext(source.slice(start,end),sandbox);
  const p = {"sunrise":"2026-12-02T06:00:00Z","sunset":"2026-12-02T18:00:00Z"};
  const expected = ["16:24–17:12","12:24–13:12<br>14:48–15:36","08:24–09:12<br>22:48–23:36","11:36–12:24","10:00–10:48<br>14:48–15:36","08:24–09:12<br>12:24–13:12","06:00–06:48<br>06:48–07:36"];
  for(let w=0;w<7;w++) assert.equal(sandbox.getDurMuhurtaText(p,w,"2026-12-03T06:00:00Z"),expected[w]);
  assert.equal(sandbox.getDurMuhurtaText(p,2,null),"08:24–09:12");
  assert.equal(sandbox.getDurMuhurtaText({},3,null),"—");
  assert.match(source,/getDurMuhurtaText\(p, selectedWeekday, nextSunrise\)/);
});

test("daily classical details: all tithi classes and complete nakshatra classification", () => {
  const sandbox = {};
  const listStart=source.indexOf("const tithiHindi = [");
  const listEnd=source.indexOf("const yogaHindi = [",listStart);
  vm.runInNewContext(source.slice(listStart,listEnd),sandbox);
  const groupStart=source.indexOf("const kalaShoolaGroups = {");
  const groupEnd=source.indexOf("\n};",groupStart)+3;
  vm.runInNewContext(source.slice(groupStart,groupEnd),sandbox);
  const nStart=source.indexOf("function getNakshatraSanjna(");
  const nEnd=source.indexOf("/*",nStart);
  vm.runInNewContext(source.slice(nStart,nEnd),sandbox);
  const hStart=source.indexOf("function getTithiSanjna(");
  const hEnd=source.indexOf("function getTithiName(",hStart);
  vm.runInNewContext(source.slice(hStart,hEnd),sandbox);
  const tithis=vm.runInNewContext("tithiHindi",sandbox);
  const nakshatras=vm.runInNewContext("nakshatraHindi",sandbox);
  tithis.forEach((name,i)=>assert.equal(sandbox.getTithiSanjna(name),["नन्दा","भद्रा","जया","रिक्ता","पूर्णा"][i%5]));
  nakshatras.forEach(name=>assert.ok(sandbox.getNakshatraSanjna(name)));
  assert.equal(sandbox.getNakshatraSanjna("पूर्वाफाल्गुनी"),"उग्र");
  assert.equal(sandbox.getNakshatraSanjna("उत्तराफाल्गुनी"),"ध्रुव");
  assert.equal(sandbox.formatPanchangDuration("2026-12-02T06:47:00+05:30","2026-12-02T17:09:00+05:30"),"10 घंटे 22 मिनट (लगभग 25 घटी 55 पल)");
  assert.equal(sandbox.formatPanchangDuration("2026-12-02T17:09:00+05:30","2026-12-03T06:48:00+05:30"),"13 घंटे 39 मिनट (लगभग 34 घटी 8 पल)");
  assert.equal(sandbox.formatPanchangDuration(null,null),"—");
  assert.equal(sandbox.getChaitradiEraDetails(2082).shaka,1947);
  assert.equal(sandbox.getChaitradiEraDetails(2083).kali,5127);
});

test("Chaitradi year boundary uses actual sunrise lunar month and paksha, not the library era", async () => {
  const {getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
  const observer=new Observer(29.5828,80.2182,1650);
  const opts={timezoneOffset:330,calendarType:"purnimanta"};
  const sandbox={};
  const mapStart=source.indexOf("const pakshaHindi = {");
  const mapEnd=source.indexOf("const rituHindi = {",mapStart);
  vm.runInNewContext(source.slice(mapStart,mapEnd),sandbox);
  for(const [start,end] of [
    ["function getSimpleHindi(","function getRashiHindi("],
    ["function getMasaHindi(","/* ========================================================="],
    ["const samvatsaraHindiMap = {","/* ========================================================="]
  ]){
    const i=source.indexOf(start),j=source.indexOf(end,i+start.length);
    assert.ok(i>=0&&j>i,start);
    vm.runInNewContext(source.slice(i,j),sandbox);
  }
  for(const [date,year] of [
    ["2025-03-29",2081],["2025-03-30",2082],
    ["2026-03-18",2082],["2026-03-19",2083],
    ["2026-12-02",2083],["2027-01-01",2083],
    ["2027-04-06",2083],["2027-04-07",2084],
    ["2028-03-26",2084],["2028-03-27",2085]
  ]){
    const p=getPanchangam(new Date(date+"T12:00:00+05:30"),observer,opts);
    const next=new Date(date+"T12:00:00+05:30");
    next.setUTCDate(next.getUTCDate()+1);
    const nextP=getPanchangam(next,observer,opts);
    assert.equal(sandbox.getSamvatParts(p,date,nextP.sunrise).year,year,
      date+" "+JSON.stringify({masa:p.masa,paksha:p.paksha,sunrise:p.sunrise,nextSunrise:nextP.sunrise,tithis:p.tithis}));
  }
  assert.equal(sandbox.getChaitradiVikramYear("2026-03-10","चैत्र","कृष्ण पक्ष"),2082);
  assert.equal(sandbox.getChaitradiVikramYear("2026-03-19","चैत्र","कृष्ण पक्ष",true),2083);
  assert.equal(sandbox.getChaitradiVikramYear("2026-04-10","अधिक चैत्र","शुक्ल पक्ष"),2083);
  assert.equal(sandbox.getChaitradiVikramYear("2026-03-10","—","—"),null);
});


test("sidereal transition search handles wrap, exact boundaries, no crossing and full daily phases", () => {
  const sandbox={};
  const i=source.indexOf("function siderealSector(");
  const j=source.indexOf("function bindDailySiderealTransitions(",i);
  assert.ok(i>=0&&j>i);
  vm.runInNewContext(source.slice(i,j),sandbox);
  const H=3600000,D=24*H;
  assert.equal(sandbox.siderealSector(-1,108),107);
  assert.equal(sandbox.siderealSector(360,108),0);
  assert.equal(sandbox.siderealSector(30,12),1);
  const wrap=sandbox.findNextSiderealBoundary(ms=>359+ms/H,0,2*H,108,H/4);
  assert.equal(wrap.from,107);assert.equal(wrap.to,0);
  assert.ok(Math.abs(wrap.time-H)<=1000);
  assert.equal(sandbox.findNextSiderealBoundary(()=>1,0,H,108,H/4),null);
  const fake=sandbox.calculateDailySiderealTransitions(new Date(0),new Date(D),ms=>1+ms/H*.55,ms=>15+ms/D);
  assert.equal(fake.phaseEnds.length,5);
  assert.ok(fake.phaseEnds.at(-1).time>=D);
  assert.equal(fake.moonRashi.to,1);
  assert.equal(fake.sunRashi.to,1);
  assert.equal(sandbox.calculateDailySiderealTransitions(null,new Date(D),()=>1,()=>1),null);
  assert.match(source,/data-ohd-sidereal-transitions/);
  assert.match(source,/bindDailySiderealTransitions\(p, nextSunrise\);/);
});

test("real Sun/Moon sidereal transitions agree with Panchang nakshatra and cross exact angular boundaries", async () => {
  const {getAyanamsa,getPanchangam,Observer}=await import("@ishubhamx/panchangam-js");
  const {EclipticGeoMoon,SunPosition}=await import("astronomy-engine");
  const sandbox={};
  vm.runInNewContext(source.slice(source.indexOf("function siderealSector("),source.indexOf("function bindDailySiderealTransitions(")),sandbox);
  const moonAt=ms=>EclipticGeoMoon(new Date(ms)).lon-getAyanamsa(new Date(ms));
  const sunAt=ms=>SunPosition(new Date(ms)).elon-getAyanamsa(new Date(ms));
  const observer=new Observer(29.5828,80.2182,1650);
  const opts={timezoneOffset:330,calendarType:"purnimanta"};
  for(const date of ["2026-12-02","2026-03-19","2027-01-14","2028-04-01"]){
    const local=new Date(date+"T12:00:00+05:30");
    const p=getPanchangam(local,observer,opts);
    const next=getPanchangam(new Date(+local+86400000),observer,opts);
    const d=sandbox.calculateDailySiderealTransitions(p.sunrise,next.sunrise,moonAt,sunAt);
    assert.ok(d && d.phaseEnds.length>=2 && d.sunRashi && d.moonRashi && d.sunNakshatra,date);
    assert.equal(Math.floor(d.moonPhase/4),p.nakshatra?.index ?? p.nakshatra,date);
    for(const [e,at,divisions] of [...Array.from(d.phaseEnds,e=>[e,moonAt,108]),[d.moonRashi,moonAt,12],[d.sunRashi,sunAt,12],[d.sunNakshatra,sunAt,27]]){
      assert.equal(sandbox.siderealSector(at(e.time),divisions),e.to);
      assert.equal(sandbox.siderealSector(at(e.time-1001),divisions),e.from);
    }
  }
});


test("day and night duration belongs to Vedic clock; lunar phases and ingresses are separate", () => {
  assert.match(source,/\$\{ghatiHtml\}\s*<div data-ohd-day-night-duration/);
  assert.equal((source.match(/data-ohd-day-night-duration/g)||[]).length,1);
  assert.match(source,/renderNext\(nextNakshatra[^\n]*\n\s*<details data-ohd-sidereal-transitions/);
  assert.match(source,/<span>सूर्य नक्षत्र<\/span><b[^>]*>[^\n]*<\/b><\/div>\s*<\/div>\s*<details data-ohd-sidereal-ingresses/);
});

test("sidereal details retain native disclosure and clear open/close labels", () => {
  for (const attribute of ["data-ohd-sidereal-transitions", "data-ohd-sidereal-ingresses"]) {
    const start = source.indexOf("<details " + attribute);
    assert.ok(start >= 0);
    const block = source.slice(start, source.indexOf("</details>", start));
    assert.match(block, /<summary[^>]*min-height:44px[^>]*>/);
    assert.match(block, /data-ohd-disclosure-label data-open-label="[^"]+" data-close-label="[^"]+"/);
    assert.match(block, /data-ohd-sidereal-output[^>]*aria-live="polite"/);
  }
  assert.match(source, /if\(summaryLabel\) summaryLabel\.textContent = details\.open \? summaryLabel\.dataset\.closeLabel : summaryLabel\.dataset\.openLabel;/);
  assert.match(source, /if\(!details\.open \|\| rendered\) return;/);
  assert.match(source, /चयनित दिन के सूर्योदय से पहला परिवर्तन/);
});


test("on-demand Shastriya details cover both pakshas and all 27 nakshatras", async () => {
  const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
  const sandbox={};
  vm.runInNewContext(source.slice(source.indexOf("const tithiHindi = ["),source.indexOf("const yogaHindi = [")),sandbox);
  const names=vm.runInNewContext("tithiHindi",sandbox);
  const stars=vm.runInNewContext("nakshatraHindi",sandbox);
  for(let i=0;i<30;i++){
    const data=getShastriyaDetails("tithi",names[i],i<15?"शुक्ल पक्ष":"कृष्ण पक्ष");
    assert.ok(data?.rows.length>=4,names[i]);
    assert.ok(data.source);
    assert.equal(data.caution,undefined);
  }
  assert.match(getShastriyaDetails("tithi","अमावस्या","कृष्ण पक्ष").rows[1][1],/पितर/);
  assert.equal(getShastriyaDetails("tithi","पूर्णिमा","कृष्ण पक्ष"),null);
  assert.equal(getShastriyaDetails("tithi","प्रतिपदा","शुक्ल पक्ष").rows[2][1],"अशुभ");
  assert.equal(getShastriyaDetails("tithi","प्रतिपदा","कृष्ण पक्ष").rows[2][1],"शुभ");
  for(const name of stars)assert.ok(getShastriyaDetails("nakshatra",name)?.rows.length>=5,name);
  assert.equal(getShastriyaDetails("nakshatra","रोहिणी").rows[1][1],"ध्रुव — स्थिर");
  assert.match(getShastriyaDetails("tithi","नवमी","शुक्ल पक्ष").rows[0][1],/रिक्त अर्थात् खाली/);
  assert.match(getShastriyaDetails("nakshatra","भरणी").rows[1][1],/उग्र — प्रबल/);
  assert.ok(getShastriyaDetails("tithi","अमावस्या","कृष्ण पक्ष").extraSource);
  assert.equal(getShastriyaDetails("nakshatra","अज्ञात"),null);
  assert.match(source,/import\("\.\/panchang-shastriya-details\.mjs"\)/);
  assert.doesNotMatch(source,/^import .*panchang-shastriya-details/m);
  assert.match(source,/bindShastriyaDetails\(tithi, nakshatra, paksha, p\);/);
});

test("Panchang page explains the book icon before the Panchang controls",()=>{
 const page=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const header=page.indexOf('<div class="header">');
 const hint=page.indexOf('class="panchang-gyan-hint"');
 const search=page.indexOf('<div class="searchbox">');
 assert.ok(header>=0&&hint>header&&search>hint,"the instruction must appear immediately after the title and before the controls");
 assert.match(page,/पंचांग ज्ञान:[\s\S]*?पुस्तक-चिह्न पर टैप करें/);
 assert.match(page,/role="note"/);
});

test("Panchang Gyan uses a book icon without visible explanatory button text",()=>{
  const sandbox={escapeHtmlAttr:s=>s};
  const start=source.indexOf("function renderShastriyaDisclosure(");
  const end=source.indexOf("function bindShastriyaDetails(",start);
  vm.runInNewContext(source.slice(start,end),sandbox);
  const html=sandbox.renderShastriyaDisclosure("tithi","नवमी","रिक्ता");
  assert.match(html,/aria-label="रिक्ता का अर्थ जानें"/);
  assert.match(html,/title="पंचांग ज्ञान"/);
  assert.match(html,/<svg aria-hidden="true"/);
  assert.doesNotMatch(html,/>\s*अर्थ जानें\s*</);
  assert.match(html,/min-width:44px;min-height:44px/);
  assert.equal(sandbox.renderShastriyaDisclosure("tithi","नवमी",""),"");
});

test("Tulsi and Bilva leaf-plucking restrictions appear on the relevant tithi, weekday and yoga",async()=>{
 const {getShastriyaDetails,getShastriyaSourceGroups}=await import("../panchang-shastriya-details.mjs");
 const monday=getShastriyaDetails("vara","सोमवार");
 assert.equal(monday.rows.find(r=>r[0]==="बिल्वपत्र चयन")?.[1],"सोमवार को बिल्वपत्र न तोड़ें।");
 const bilvaGroups=getShastriyaSourceGroups(monday);
 assert.ok(bilvaGroups.some(g=>g.id==="linga-purana"));
 assert.equal(bilvaGroups.find(g=>g.id==="linga-purana")?.url,null,"unverified broad index must not be linked");
 for(const day of ["रविवार","मंगलवार","शुक्रवार"]){
  const data=getShastriyaDetails("vara",day);
  assert.equal(data.rows.find(r=>r[0]==="तुलसी-दल चयन")?.[1],day+" को तुलसी न तोड़ें।");
  assert.ok(getShastriyaSourceGroups(data).some(g=>g.id==="nirnaya-sindhu"));
 }
 for(const name of ["व्यतीपात","वैधृति"]){
  const data=getShastriyaDetails("yoga",name);
  assert.equal(data.rows.find(r=>r[0]==="तुलसी-दल चयन")?.[1],"व्यतीपात/वैधृति योग में तुलसी न तोड़ें।");
  assert.ok(getShastriyaSourceGroups(data).some(g=>g.id==="nirnaya-sindhu"));
 }
 for(const [name,paksha,expected] of [
  ["द्वादशी","शुक्ल पक्ष",["तुलसी-दल चयन"]],
  ["पूर्णिमा","शुक्ल पक्ष",["तुलसी-दल चयन"]],
  ["अमावस्या","कृष्ण पक्ष",["तुलसी-दल चयन","बिल्वपत्र चयन"]],
  ["चतुर्थी","शुक्ल पक्ष",["बिल्वपत्र चयन"]],
  ["अष्टमी","कृष्ण पक्ष",["बिल्वपत्र चयन"]],
  ["नवमी","शुक्ल पक्ष",["बिल्वपत्र चयन"]],
  ["चतुर्दशी","कृष्ण पक्ष",["बिल्वपत्र चयन"]]
 ]){
  const data=getShastriyaDetails("tithi",name,paksha);
  for(const label of expected)assert.ok(data.rows.some(r=>r[0]===label),name+" should include "+label);
  const groups=getShastriyaSourceGroups(data);
  if(expected.includes("तुलसी-दल चयन"))assert.ok(groups.some(g=>g.id==="nirnaya-sindhu"),name+" should cite Nirnaya Sindhu");
  if(expected.includes("बिल्वपत्र चयन"))assert.ok(groups.some(g=>g.id==="linga-purana"),name+" should cite Linga Purana");
 }
});

test("Panchang Gyan covers all seven weekdays, 27 nitya yogas and 11 karanas",async()=>{
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const sandbox={};
 vm.runInNewContext(source.slice(source.indexOf("const yogaHindi = ["),source.indexOf("const masaHindi = {")),sandbox);
 const yogas=vm.runInNewContext("yogaHindi",sandbox);
 const karanas=Object.values(vm.runInNewContext("karanaHindi",sandbox));
 const weekdays=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
 for(const [kind,names] of [["vara",weekdays],["yoga",yogas],["karana",karanas]]){
  for(const name of names){
   const data=getShastriyaDetails(kind,name);
   assert.ok(data?.rows.length>=(kind==="yoga"?2:3),kind+" "+name);
   assert.ok(data.source&&data.url);
   if(kind!=="yoga"||!["व्यतीपात","वैधृति"].includes(name))assert.equal(data.caution,undefined);
  }
  assert.equal(getShastriyaDetails(kind,"अज्ञात"),null);
 }
 assert.equal(getShastriyaDetails("vara","गुरुवार").rows[1][1],"लघु");
 const sunday=getShastriyaDetails("vara","रविवार");
 assert.equal(sunday.rows.find(r=>r[0]==="दातुन-वर्ज्यता")?.[1],"रविवार को दन्तकाष्ठ वर्जित।");
 assert.ok(sunday.additionalSources.some(s=>s.label.includes("स्मृतिचन्द्रिका")));
 assert.match(getShastriyaDetails("yoga","विष्कम्भ").rows[1][1],/3 घटी/);
 assert.match(getShastriyaDetails("yoga","परिघ").rows[1][1],/पूर्वार्ध/);
 assert.match(getShastriyaDetails("yoga","वैधृति").rows[1][1],/सम्पूर्ण/);
 assert.deepEqual(getShastriyaDetails("yoga","प्रीति").rows[1],["मुहूर्त-विचार","प्रीति योग सामान्य शुभ मुहूर्त में स्वीकार्य है (योग की दृष्टि से)।"]);
 const ayushman=getShastriyaDetails("yoga","आयुष्मान");
 assert.equal(ayushman.rows[0][0],"अधिदेवता");
 assert.equal(ayushman.rows[0][1],"चन्द्रमा");
 assert.deepEqual(ayushman.rows[1],["मुहूर्त-विचार","आयुष्मान योग सामान्य शुभ मुहूर्त में स्वीकार्य है (योग की दृष्टि से)।"]);
 assert.equal(getShastriyaDetails("karana","तैतिल").rows[0][1],"अर्यमा");
 assert.equal(getShastriyaDetails("karana","चतुष्पद").rows[1][1],"स्थिर करण");
 assert.match(getShastriyaDetails("karana","विष्टि").rows[2][1],/परिहार/);
 assert.match(source,/querySelectorAll\("\[data-ohd-shastriya\]"\)/);
 for(const kind of ["vara","yoga","karana"])assert.ok(source.includes('renderShastriyaDisclosure("'+kind+'"'));
});

test("Yoga Vish Ghati uses whole physical interval, not fixed 24-minute ghatis",async()=>{
 const {getYogaVishGhati}=await import("../panchang-shastriya-details.mjs");
 const start=new Date("2026-12-01T12:15:00+05:30"),end=new Date("2026-12-02T10:32:00+05:30"),sunrise=new Date("2026-12-02T06:47:00+05:30");
 const input={start,end,sunrise};
 const result=getYogaVishGhati("विष्कम्भ",input);
 assert.equal(result.status,"calculated");
 assert.equal(+result.end-+start,4011000);
 assert.equal(result.endedAtSunrise,true);
 assert.equal(result.elapsedAtSunrise.toFixed(1),"83.2");
 for(const [name,fraction] of [["वज्र",3/60],["शूल",5/60],["गण्ड",6/60],["अतिगण्ड",6/60],["व्याघात",9/60],["परिघ",0.5],["व्यतीपात",1],["वैधृति",1]]){
   const row=getYogaVishGhati(name,input);
   assert.equal(row.fraction,fraction);
   assert.equal(+row.end,+new Date(+start+(+end-+start)*fraction));
 }
 assert.equal(getYogaVishGhati("प्रीति",input).status,"not-specified");
 assert.equal(getYogaVishGhati("विष्कम्भ",{...input,start:null}).status,"unavailable");
 assert.equal(getYogaVishGhati("विष्कम्भ",{...input,start:sunrise}).status,"unavailable");
 const click=source.indexOf('trigger.addEventListener("click", async ()=>{',source.indexOf("function bindShastriyaDetails("));
 const calculation=source.indexOf("mod.getGyanInterval(",click);
 assert.ok(click>=0&&calculation>click);
});

test("Real Pithoragarh yoga bounds yield a finite Vish Ghati on 2 December 2026",async()=>{
 const {getPanchangam,Observer,getAyanamsa}=await import("@ishubhamx/panchangam-js");
 const {EclipticGeoMoon,SunPosition}=await import("astronomy-engine");
 const {getYogaVishGhati,getGyanInterval}=await import("../panchang-shastriya-details.mjs");
 const p=getPanchangam(new Date("2026-12-02T06:30:00Z"),new Observer(29.5828,80.2182,1650),{timezoneOffset:330,calendarType:"purnimanta"});
 const full=getGyanInterval(p.sunrise,ms=>{const date=new Date(ms);return EclipticGeoMoon(date).lon+SunPosition(date).elon-2*getAyanamsa(date);},27,0);
 assert.ok(full,"complete independently solved yoga interval");
 const row=getYogaVishGhati("विष्कम्भ",full);
 assert.equal(typeof p.yoga==="object"?p.yoga.index:p.yoga,0);
 assert.equal(row.status,"calculated");
 assert.equal(row.endedAtSunrise,true);
 const referenceStart=Date.parse("2026-12-01T12:15:00+05:30"),referenceEnd=Date.parse("2026-12-01T13:22:00+05:30");
 assert.ok(Math.abs(+row.start-referenceStart)<15*60000,"computed start "+row.start.toISOString());
 assert.ok(Math.abs(+row.end-referenceEnd)<15*60000,"computed end "+row.end.toISOString());
});

test("full-sector solver and Nakshatra Vish Ghati use uncut physical boundaries",async()=>{
 const {getGyanInterval,getNakshatraVishGhati,getGyanTone,getYogaVishGhati}=await import("../panchang-shastriya-details.mjs");
 const hour=3600000,start=Date.parse("2026-12-19T16:00:00+05:30");
 const longitude=t=>(t-start)/hour*(360/27)/23;
 const full=getGyanInterval(new Date(start+15*hour),longitude,27,0);
 assert.ok(full);assert.ok(Math.abs(+full.start-start)<=1000);
 assert.ok(Math.abs(+full.end-start-23*hour)<=1000);
 const row=getNakshatraVishGhati("अश्विनी",full);
 assert.equal(row.offset,50);assert.equal(row.state,"upcoming");
 assert.ok(Math.abs(+row.start-(+full.start+23*hour*50/60))<1000);
 assert.equal(getGyanTone("nakshatra","अश्विनी",null,row).tone,"favorable");
 assert.equal(getGyanTone("yoga","वैधृति",null,null).tone,"avoid");
 assert.equal(getGyanTone("yoga","परिघ",null,getYogaVishGhati("परिघ",full)).tone,"mixed");
 assert.equal(getGyanInterval(new Date(start+15*hour),longitude,27,1),null);
 assert.equal(getNakshatraVishGhati("अश्विनी",{}).status,"unavailable");
});
test("Parigha half and Ashwini Vish Ghati match the December 20 reference approximately",async()=>{
 const {getPanchangam,Observer,getAyanamsa}=await import("@ishubhamx/panchangam-js");
 const {EclipticGeoMoon,SunPosition}=await import("astronomy-engine");
 const {getGyanInterval,getYogaVishGhati,getNakshatraVishGhati}=await import("../panchang-shastriya-details.mjs");
 const p=getPanchangam(new Date("2026-12-20T06:30:00Z"),new Observer(29.5828,80.2182,1650),{timezoneOffset:330,calendarType:"purnimanta"});
 const moon=ms=>{const d=new Date(ms);return EclipticGeoMoon(d).lon-getAyanamsa(d);};
 const yoga=ms=>{const d=new Date(ms);return moon(ms)+SunPosition(d).elon-getAyanamsa(d);};
 const parigha=getYogaVishGhati("परिघ",getGyanInterval(p.sunrise,yoga,27,18)||{});
 const ash=getNakshatraVishGhati("अश्विनी",getGyanInterval(p.sunrise,moon,27,0)||{});
 assert.equal(parigha.status,"calculated");assert.equal(ash.status,"calculated");
 // Ashwini start differs from the screenshot by one proportional ghati:
 // Muhurta Chintamani 6.49–51 explicitly gives 50 through 54, not 51 through 54.
 // Assert the independently solved 50/60 and 54/60 boundaries. Preserve the
 // screenshot mismatch as an explicit regression, not an adjusted constant.
 const fullAsh=getGyanInterval(p.sunrise,moon,27,0);
 assert.ok(fullAsh);
 assert.ok(Math.abs(+ash.start-(+fullAsh.start+(+fullAsh.end-+fullAsh.start)*50/60))<=1);
 assert.ok(Math.abs(+ash.end-(+fullAsh.start+(+fullAsh.end-+fullAsh.start)*54/60))<=1);
 assert.ok(Math.abs(+ash.start-Date.parse("2026-12-20T11:06:00+05:30"))<2*60000);
 assert.ok(Math.abs(+ash.start-Date.parse("2026-12-20T11:29:00+05:30"))>15*60000);
 for(const [actual,expected] of [[parigha.start,"2026-12-19T10:35:00+05:30"],[parigha.end,"2026-12-19T21:22:00+05:30"],[ash.end,"2026-12-20T12:37:00+05:30"]]){
  assert.ok(Math.abs(+actual-Date.parse(expected))<15*60000,"computed "+actual.toISOString()+" reference "+expected);
 }
});

test("Gandanta is limited to the indicated beginning or ending of six nakshatras",async()=>{
 const {getNakshatraGandanta}=await import("../panchang-shastriya-details.mjs");
 const start=new Date("2026-12-19T16:00:00+05:30"),end=new Date(+start+24*3600000),sunrise=new Date(+start+3600000);
 for(const name of ["अश्विनी","मघा","मूल"]){
  const g=getNakshatraGandanta(name,{start,end,sunrise});
  assert.equal(+g.start,+start);assert.equal(+g.end,+start+48*60000);assert.equal(g.state,"ended");
 }
 for(const name of ["आश्लेषा","ज्येष्ठा","रेवती"]){
  const g=getNakshatraGandanta(name,{start,end,sunrise});
  assert.equal(+g.start,+end-48*60000);assert.equal(+g.end,+end);assert.equal(g.state,"upcoming");
 }
 assert.equal(getNakshatraGandanta("भरणी",{start,end,sunrise}),null);
 assert.equal(getNakshatraGandanta("अश्विनी",{}).status,"unavailable");
});

test("Tithi Nityas reverse by paksha, with independent name and order citations",async()=>{
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const names=["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पंचमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी"];
 const nityas=["कामेश्वरी","भगमालिनी","नित्यक्लिन्ना","भेरुण्डा","वह्निवासिनी","महावज्रेश्वरी","शिवदूती","त्वरिता","कुलसुन्दरी","नित्या","नीलपताका","विजया","सर्वमङ्गला","ज्वालामालिनी","चित्रा"];
 for(const [paksha,last] of [["शुक्ल पक्ष","पूर्णिमा"],["कृष्ण पक्ष","अमावस्या"]]){
  [...names,last].forEach((name,i)=>{
   const data=getShastriyaDetails("tithi",name,paksha);
   assert.equal(data.rows.find(r=>r[0]==="श्रीविद्या की तिथि-नित्या")[1].split(" — ")[0],nityas[paksha==="शुक्ल पक्ष"?i:14-i]);
   assert.ok(data.additionalSources.some(s=>s.label.includes("ललितोपाख्यान")));
   assert.ok(data.additionalSources.some(s=>s.label.includes("सेतुबन्ध")));
   const food=data.rows.find(r=>r[0]==="आहार-वर्ज्यता"||r[0]==="आहार-विधान");
   const tithiFoodExpected=["कूष्माण्ड (कुम्हड़ा) का सेवन निषिद्ध है।","बृहती (वनभाँटा, बड़ी कटेरी — Solanum anguivi)","पटोल (परवल) का सेवन निषिद्ध है।","मूलक (मूली) का सेवन निषिद्ध है।","बिल्व (बेल) का सेवन निषिद्ध है।","निम्ब (नीम) का सेवन निषिद्ध है।","तालफल (ताड़ का फल — Borassus flabellifer) का सेवन निषिद्ध है।","नारिकेल (नारियल) का सेवन निषिद्ध है।","तुम्बी (लौकी) का सेवन निषिद्ध है।","कलम्बिका शाक (प्रचलित पहचान: कलमी/करमी साग — Ipomoea aquatica) का सेवन निषिद्ध है।","शिम्बी (सेम — Lablab purpureus) का सेवन निषिद्ध है।","पूतिका शाक (पोई साग, Malabar Spinach — Basella alba) का सेवन निषिद्ध है।","वार्ताकी (बैंगन) का सेवन निषिद्ध है।","माष (उड़द) का सेवन निषिद्ध है।","मांस का सेवन निषिद्ध है।"];
   if(i===1){assert.equal(food?.[0],"आहार-वर्ज्यता");assert.equal(food[1],"बृहती (वनभाँटा, बड़ी कटेरी — Solanum anguivi) का सेवन निषिद्ध है। भूलवश सेवन हो जाए तो श्रीहरि का स्मरण करें।");}
   else {assert.equal(food?.[0],"आहार-वर्ज्यता");if(i===14){assert.equal(food[1],"ब्रह्मवैवर्तपुराण १.२७.३५ के अनुसार गृहस्थों के लिए "+name+" को मांस का सेवन निषिद्ध है। अगले श्लोक (१.२७.३६) में अन्य दिनों के प्रोक्षित मांस का पृथक उल्लेख है।");}else{assert.equal(food[1],tithiFoodExpected[i]);}}
   const foodCitation=data.additionalSources.find(s=>s.label.includes("ब्रह्मवैवर्तपुराण"));
   assert.ok(foodCitation);
   assert.doesNotMatch(foodCitation.label,/ब्राह्मण|गृहस्थ-विधान/);
   const dantun=data.rows.find(r=>r[0]==="दातुन-वर्ज्यता");
   if([0,5,7,8,13,14].includes(i)){assert.equal(dantun?.[1],"दन्तकाष्ठ वर्जित।");assert.ok(data.additionalSources.some(s=>s.label.includes("स्मृतिचन्द्रिका")));}
   else assert.equal(dantun,undefined);
  });
 }
});
test("All 27 nakshatras have a source-specific directional classification",async()=>{
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const expected={
  अधोमुख:["भरणी","कृत्तिका","आश्लेषा","मघा","पूर्वाफाल्गुनी","विशाखा","मूल","पूर्वाषाढ़ा","पूर्वाभाद्रपद"],
  ऊर्ध्वमुख:["रोहिणी","आर्द्रा","पुष्य","उत्तराफाल्गुनी","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","उत्तराभाद्रपद"],
  तिर्यङ्मुख:["अश्विनी","मृगशीर्ष","पुनर्वसु","हस्त","चित्रा","स्वाती","अनुराधा","ज्येष्ठा","रेवती"]
 };
 assert.equal(new Set(Object.values(expected).flat()).size,27);
 for(const [direction,names] of Object.entries(expected))for(const name of names){
  const data=getShastriyaDetails("nakshatra",name);
  assert.equal(data.rows.find(r=>r[0]==="मुख-संज्ञा")[1].split(" — ")[0],direction);
  assert.ok(data.additionalSources.some(s=>s.label.includes("२.९")));
 }
});

test("shared Janma Nakshatra profiles, source verses and all daily links",async()=>{
 const {getJanmaNakshatraProfile}=await import("../janma-nakshatra-knowledge.mjs");
 const {getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const verse=[1,1,2,2,3,3,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14];
 const names=new Set();
 for(let i=0;i<27;i++){
  const p=getJanmaNakshatraProfile(i);
  assert.equal(p.index,i);assert.equal(p.verse,verse[i]);assert.ok(p.deity&&p.dashaLord&&p.short&&p.detail&&p.source&&p.url);
  names.add(p.name);
  const info=getShastriyaDetails("nakshatra",p.name);
  assert.ok(info,p.name);assert.equal(info.rows.find(r=>r[0]==="जन्मफल (परंपरागत)")[1],p.short);
  assert.ok(info.additionalSources.some(s=>s.url.endsWith("?nakshatra="+(i+1)+"#jnProfileCard")));
 }
 assert.equal(names.size,27);assert.equal(getJanmaNakshatraProfile(-1),null);assert.equal(getJanmaNakshatraProfile(27),null);
});
test("shared Hindu names validate written labels, spelling and category",async()=>{
 const {readFile}=await import("node:fs/promises");
 const names=JSON.parse(await readFile("data/hindu-baby-names.json","utf8"));
 assert.ok(Array.isArray(names)&&names.length>=870);
 const keys=new Set();
 for(const n of names){
  assert.ok(n.name?.trim()&&["M","F"].includes(n.gender)&&n.letter?.trim()&&n.meaning?.trim());
  assert.ok(n.name.normalize("NFC").startsWith(n.letter.normalize("NFC")),n.name);
  assert.ok(!n.name.startsWith("ण"), n.name);
  if(n.category!==undefined)assert.ok(["devotional","literary","nickname","regional","transliteration"].includes(n.category), n.name);
  const firstVowelSign=/^[ािीुूृॄॅेैॉोौ]/u;
  if(!["ङावांग","ञिमा"].includes(n.name))assert.doesNotMatch(n.name.slice(n.letter.length),firstVowelSign,n.name);
  const key=n.name.normalize("NFC")+"::"+n.gender;
  assert.ok(!keys.has(key),"duplicate "+key);keys.add(key);
 }
 for(const [name,gender,letter] of [["तूलिका","F","तू"],["चूड़ामणि","F","चू"],["नूतन","F","नू"]])assert.ok(names.some(n=>n.name===name&&n.gender===gender&&n.letter===letter));
 for(const [name,gender,letter] of [["अद्वैत","M","अ"],["अनन्या","F","अ"],["नोयोनिका","F","नो"],["दोयेल","F","दो"],["गेहना","F","गे"],["डोना","F","डो"],["चिरायु","M","चि"],["दूर्वा","F","दू"],["येल्लम्मा","F","ये"],["दोला","F","दो"],["मूकाम्बिका","F","मू"],["भैरवी","F","भै"],["व्योम","M","व्यो"]])assert.ok(names.some(n=>n.name===name&&n.gender===gender&&n.letter===letter));
 assert.ok(!names.some(n=>["लूणकरण","येशा","दुर्वा","लोकेंद्र","वीरेंद्र","तोषणी","चेतांश"].includes(n.name)),"exclude rejected suggestions and corrected spelling");
 for(const name of ["कुमुद","कोमल","नूतन","टाशी"])assert.equal(names.filter(n=>n.name===name).length,2);
 assert.ok(new Set(names.map(n=>n.letter)).size>=90);
});


test("Panchang Gyan groups citations by classical work and removes duplicate work links",async()=>{
 const {getShastriyaDetails,getShastriyaSourceGroups}=await import("../panchang-shastriya-details.mjs");
 const nak=getShastriyaDetails("nakshatra","अश्विनी");
 const groups=getShastriyaSourceGroups(nak);
 const byId=new Map(groups.map(group=>[group.id,group]));
 assert.equal(groups.length,4,"Brihat Samhita, one Muhurta Chintamani group, Brihat Jataka and the OHD internal page");
 assert.ok(byId.has("brihat-samhita"));
 assert.ok(byId.has("muhurta-chintamani"));
 assert.ok(byId.has("brihat-jataka"));
 assert.ok(byId.has("ourhindudharm"));
 const muhurta=byId.get("muhurta-chintamani");
 assert.equal(muhurta.title,"मुहूर्त चिन्तामणि");
 assert.equal(muhurta.references.length,3,"face, nakshatra section and Vish Ghati citations stay as text inside one book group");
 assert.match(muhurta.references.join(" "),/नक्षत्र प्रकरण २\.९/);
 assert.match(muhurta.references.join(" "),/नक्षत्र प्रकरण ५७–५९/);
 assert.match(muhurta.references.join(" "),/विवाह प्रकरण ४९–५१/);
 assert.match(muhurta.url,/vishvasa\.github\.io.*muhUrtachintAmaNiH/);
 assert.equal(groups.filter(group=>group.id==="muhurta-chintamani").length,1);
 assert.equal(groups.filter(group=>group.url===muhurta.url&&group.id!=="muhurta-chintamani").length,0);
 assert.equal(byId.get("ourhindudharm").kind,"internal","OurHinduDharm's own page must not be presented as a shastriya proof");

 const yoga=getShastriyaSourceGroups(getShastriyaDetails("yoga","विष्कम्भ"));
 assert.deepEqual(yoga.map(group=>group.id),["narada-purana","muhurta-chintamani"]);
 const vara=getShastriyaSourceGroups(getShastriyaDetails("vara","गुरुवार"));
 assert.deepEqual(vara.map(group=>group.id),["narada-purana","surya-siddhanta"]);
 const sundayVara=getShastriyaSourceGroups(getShastriyaDetails("vara","रविवार"));
 assert.ok(sundayVara.some(group=>group.id==="smriti-chandrika"));
 const bhadra=getShastriyaSourceGroups(getShastriyaDetails("bhadra","विष्टि"));
 assert.deepEqual(bhadra.map(group=>group.id),["muhurta-chintamani","narada-purana"]);
 const karana=getShastriyaSourceGroups(getShastriyaDetails("karana","बव"));
 assert.deepEqual(karana.map(group=>group.id),["brihat-samhita","narada-purana"]);
 assert.match(karana.find(group=>group.id==="narada-purana").references.join(" "),/५६\.२२०$/);
 assert.equal(new Set(karana.map(group=>group.id)).size,karana.length);

 const shuklaTithi=getShastriyaSourceGroups(getShastriyaDetails("tithi","प्रतिपदा","शुक्ल पक्ष"));
 assert.deepEqual(shuklaTithi.map(group=>group.id),[
  "muhurta-chintamani","brahmanda-purana","nityashodashikarnava","brahma-vaivarta-purana","smriti-chandrika"
 ]);
 assert.equal(new Set(shuklaTithi.map(group=>group.id)).size,shuklaTithi.length);
 const amavasya=getShastriyaSourceGroups(getShastriyaDetails("tithi","अमावस्या","कृष्ण पक्ष"));
 assert.deepEqual(amavasya.map(group=>group.id),[
  "muhurta-chintamani","brihat-samhita","brahmanda-purana","nityashodashikarnava","brahma-vaivarta-purana","smriti-chandrika","nirnaya-sindhu","linga-purana"
 ]);
 assert.equal(new Set(amavasya.map(group=>group.id)).size,amavasya.length);
 const dvadashi=getShastriyaSourceGroups(getShastriyaDetails("tithi","द्वादशी","शुक्ल पक्ष"));
 assert.ok(dvadashi.some(group=>group.id==="padma-purana"),"Padma Purana citation belongs to Dvadashi, not Amavasya");
});

test("Panchang Gyan deduplicates identical citations even when they come from different links",async()=>{
 const {getShastriyaSourceGroups}=await import("../panchang-shastriya-details.mjs");
 const citation="मुहूर्त चिन्तामणि, नक्षत्र प्रकरण २.९";
 const groups=getShastriyaSourceGroups({
  source:citation+"; मुहूर्त चिन्तामणि, विवाह प्रकरण ४९–५१",
  url:"https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-2/verse-9",
  extraSource:{label:citation,url:"https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/muhUrtachintAmaNiH/"},
  additionalSources:[
   {label:citation,url:"https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-2/verse-9"},
   {label:"बृहत्संहिता, नक्षत्रकर्मगुण 98.4–5",url:"https://vedicpupil.in/hi/library/books/brihat-samhita/chapter-98"}
  ]
 });
 assert.equal(groups.length,2);
 const muhurta=groups.find(group=>group.id==="muhurta-chintamani");
 assert.equal(muhurta.references.length,2,"same citation must not repeat, different chapters must remain");
 assert.equal(muhurta.url,"https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/muhUrtachintAmaNiH/");
 assert.equal(groups.find(group=>group.id==="brihat-samhita").references.length,1);
});

test("Panchang Gyan renderer uses grouped sources, not one anchor per citation record",()=>{
 assert.match(source,/mod\.getShastriyaSourceGroups\(data\)/);
 assert.match(source,/शास्त्रीय प्रमाण-स्रोत/);
 assert.ok(!source.includes("for(const citation of [data.extraSource"),"legacy per-citation renderer must be removed");
});

test("Panchang Gyan names the nature of all 27 nakshatras explicitly",async()=>{
 const {getGyanTone}=await import("../panchang-shastriya-details.mjs");
 const groups=[
  ["लघु (क्षिप्र)","favorable",["अश्विनी","पुष्य","हस्त"]],
  ["मृदु (कोमल)","favorable",["मृगशीर्ष","चित्रा","अनुराधा","रेवती"]],
  ["ध्रुव (स्थिर)","favorable",["रोहिणी","उत्तराफाल्गुनी","उत्तराषाढ़ा","उत्तराभाद्रपद"]],
  ["चर (चल)","mixed",["पुनर्वसु","स्वाती","श्रवण","धनिष्ठा","शतभिषा"]],
  ["उग्र","mixed",["भरणी","मघा","पूर्वाफाल्गुनी","पूर्वाषाढ़ा","पूर्वाभाद्रपद"]],
  ["तीक्ष्ण","mixed",["आर्द्रा","आश्लेषा","ज्येष्ठा","मूल"]],
  ["मिश्र","mixed",["कृत्तिका","विशाखा"]]
 ];
 assert.equal(new Set(groups.flatMap(group=>group[2])).size,27);
 for(const [label,tone,names] of groups){
  for(const name of names){
   const expected=getGyanTone("nakshatra",name,null,null);
   assert.equal(expected.tone,tone);
   assert.ok(expected.text.startsWith(label+" — "));
   assert.ok(!expected.text.includes("उक्त"));
   if(label!=="मिश्र")assert.match(expected.text,/अनुकूल/);
   assert.deepEqual(getGyanTone("nakshatra",name,null,{state:"ended"}),expected);
   assert.deepEqual(getGyanTone("nakshatra",name,null,{state:"active"}),{tone:"avoid",text:"सूर्योदय पर विष घटी"});
  }
 }
 assert.deepEqual(getGyanTone("nakshatra","अज्ञात",null,null),{tone:"neutral",text:"नक्षत्र का कर्म-विचार उपलब्ध नहीं"});
});

test("Panchang Gyan explicitly names unrestricted yogas in both summary and details",async()=>{
 const {getGyanTone,getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 const unrestricted=["प्रीति","आयुष्मान","सौभाग्य","शोभन","सुकर्मा","धृति","वृद्धि","ध्रुव","हर्षण","सिद्धि","वरीयान","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","इन्द्र"];
 for(const name of unrestricted){
  const message=name+" योग सामान्य शुभ मुहूर्त में स्वीकार्य है (योग की दृष्टि से)।";
  assert.deepEqual(getGyanTone("yoga",name,null,null),{tone:"favorable",text:message});
  assert.deepEqual(getShastriyaDetails("yoga",name).rows[1],["मुहूर्त-विचार",message]);
 }
 for(const name of ["विष्कम्भ","अतिगण्ड","शूल","गण्ड","व्याघात","वज्र","परिघ"]){
  assert.equal(getGyanTone("yoga",name,null,null).tone,"mixed");
  assert.equal(getGyanTone("yoga",name,null,{status:"calculated",endedAtSunrise:false}).tone,"avoid");
  assert.equal(getShastriyaDetails("yoga",name).rows[1][0],"मुहूर्त-विचार");
 }
 for(const name of ["व्यतीपात","वैधृति"]){
  assert.equal(getGyanTone("yoga",name,null,null).tone,"avoid");
  assert.equal(getShastriyaDetails("yoga",name).rows[1][0],"मुहूर्त-विचार");
 }
 assert.equal(getGyanTone("yoga","अज्ञात",null,null).tone,"neutral");
});

test("Panchang Gyan gives classical work-specific suitability for all weekdays and karanas",async()=>{
 const {getGyanTone,getShastriyaDetails}=await import("../panchang-shastriya-details.mjs");
 for(const name of ["सोमवार","बुधवार","गुरुवार","शुक्रवार"]){
  assert.equal(getGyanTone("vara",name).tone,"favorable");
  assert.match(getGyanTone("vara",name).text,/सामान्य शुभ कर्मों में अनुकूल/);
 }
 for(const name of ["रविवार","मंगलवार","शनिवार"]){
  assert.equal(getGyanTone("vara",name).tone,"mixed");
  assert.match(getGyanTone("vara",name).text,/कठोर प्रकृति/);
 }
 for(const name of ["बव","बालव","कौलव","तैतिल","गर","वणिज"]){
  assert.deepEqual(getGyanTone("karana",name),{tone:"favorable",text:name+" करण सामान्य शुभ कर्मों में स्वीकार्य है।"});
  assert.match(getShastriyaDetails("karana",name).extraSource.label,/५६.२२०/);
 }
 assert.equal(getGyanTone("karana","विष्टि").tone,"avoid");
 for(const name of ["शकुनि","चतुष्पद","नाग"])assert.equal(getGyanTone("karana",name).tone,"mixed");
 assert.equal(getGyanTone("karana","किंस्तुघ्न").tone,"favorable");
 assert.equal(getGyanTone("karana","अज्ञात").tone,"neutral");
 assert.equal(getGyanTone("vara","अज्ञात").tone,"neutral");
 assert.match(getGyanTone("tithi","द्वादशी","कृष्ण पक्ष").text,/भद्रा तिथि/);
 assert.equal(getGyanTone("tithi","चतुर्थी","शुक्ल पक्ष").tone,"mixed");
 assert.equal(getGyanTone("tithi","अमावस्या","शुक्ल पक्ष").tone,"neutral");
 assert.match(getGyanTone("tithi","अमावस्या","कृष्ण पक्ष").text,/पितृकर्म/);
});

test("Panchang Gyan displays only relevant additional Karana citations and Mahapata note",async()=>{
 const {getShastriyaDetails,getShastriyaSourceGroups}=await import("../panchang-shastriya-details.mjs");
 for(const name of ["बव","बालव","कौलव","तैतिल","गर","वणिज"]){
  const group=getShastriyaSourceGroups(getShastriyaDetails("karana",name)).find(g=>g.id==="narada-purana");
  assert.equal(group.references.length,1);
  assert.match(group.references[0],/५६\.२२०$/);
 }
 const vishti=getShastriyaSourceGroups(getShastriyaDetails("karana","विष्टि")).find(g=>g.id==="narada-purana");
 assert.match(vishti.references[0],/५६\.२२१$/);
 for(const name of ["शकुनि","चतुष्पद","नाग","किंस्तुघ्न"]){
  assert.deepEqual(getShastriyaSourceGroups(getShastriyaDetails("karana",name)).map(g=>g.id),["brihat-samhita"]);
 }
 for(const name of ["सौभाग्य","प्रीति","विष्कम्भ","परिघ"])assert.equal(getShastriyaDetails("yoga",name).caution,undefined);
 for(const name of ["व्यतीपात","वैधृति"])assert.match(getShastriyaDetails("yoga",name).caution,/महापात/);
 const bhadra=getShastriyaSourceGroups(getShastriyaDetails("bhadra","विष्टि")).find(g=>g.id==="narada-purana");
 assert.match(bhadra.references.join(" "),/५६\.२२१–२२३/);
});


test("Panchang Gyan Vishaghati timeline uses full nakshatra duration and precise forbidden boundaries",()=>{
  const start=source.indexOf("function getGyanVarjyaSegments(");
  const end=source.indexOf("function getTithiSanjna(",start);
  assert.ok(start>=0&&end>start);
  const sandbox={document:{createElement(tag){return {tag,style:{},children:[],attributes:{},append(...nodes){this.children.push(...nodes);},setAttribute(k,v){this.attributes[k]=v;}};}},formatDateTimeHindi(value){return value.toISOString();}};
  vm.runInNewContext(source.slice(start,end),sandbox);
  const full={start:new Date("2026-12-05T00:00:00Z"),end:new Date("2026-12-06T00:00:00Z")};
  const interval={status:"calculated",start:new Date("2026-12-05T10:00:00Z"),end:new Date("2026-12-05T11:36:00Z")};
  const segments=sandbox.getGyanVarjyaSegments(full,interval);
  assert.equal(segments.length,3);
  assert.deepEqual(Array.from(segments,s=>s.avoid),[false,true,false]);
  assert.ok(Math.abs(segments[1].percent-100*4/60)<1e-9);
  const timeline=sandbox.createGyanVarjyaTimeline("nakshatra",full,interval);
  assert.equal(timeline.children[0].children.length,3);
  assert.match(timeline.children[0].children[1].style.cssText,/#b42318/);
  assert.equal(timeline.children[2].children[0].textContent,"विषघटी (वर्ज्य काल)");
  assert.equal(timeline.children[2].children[1].textContent,interval.start.toISOString()+" से "+interval.end.toISOString()+" तक");
  const entire=sandbox.getGyanVarjyaSegments(full,{status:"calculated",...full});
  assert.equal(entire.length,1);
  assert.equal(entire[0].avoid,true);
  assert.equal(entire[0].percent,100);
  const first=sandbox.getGyanVarjyaSegments(full,{status:"calculated",start:full.start,end:interval.end});
  assert.equal(first.length,2);
  assert.equal(first[0].avoid,true);
  assert.equal(sandbox.getGyanVarjyaSegments(full,{status:"unavailable"}).length,0);
  assert.equal(sandbox.getGyanVarjyaSegments(full,{status:"calculated",start:full.end,end:interval.end}).length,0);
  assert.match(source,/createGyanVarjyaTimeline\(kind,gyanFullInterval,interval\)/);
});


test("Panchang Gyan only renders nonempty optional notes and citations", () => {
  assert.match(source,/if\(data\.caution\)\{/);
  assert.match(source,/if\(citations\.length\)\{/);
  assert.doesNotMatch(source,/पूर्ण मुहूर्त-निर्णय के लिए अन्य पंचांग अंग/);
});
