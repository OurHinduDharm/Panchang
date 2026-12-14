import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolveCityObserver} from "../panchang-city-observer.mjs";
import {matchNearestPlace} from "../annual-tara-place-search.mjs";

test("Pithoragarh search uses the single canonical city height", async () => {
  const selected = await resolveCityObserver({
    city: "पिथौरागढ़", lat: 29.583, lon: 80.218, elevation: 0,
    elevationStatus: "unknown"
  });
  assert.equal(selected.elevation, 1650);
  assert.equal(selected.lat, 29.5828);
  assert.equal(selected.lon, 80.2182);
});

test("a distant city with the same name cannot inherit Pithoragarh height", async () => {
  const selected = await resolveCityObserver({
    city: "पिथौरागढ़", lat: 22, lon: 75, elevation: 0,
    elevationStatus: "unknown"
  });
  assert.equal(selected.elevationStatus, "unknown");
});

test("unidentified city retains explicitly unknown height", async () => {
  const selected = await resolveCityObserver({
    city: "", lat: 28, lon: 77, elevation: 0, elevationStatus: "unknown"
  });
  assert.equal(selected.elevationStatus, "unknown");
});

test("Hindi alias resolves one GeoNames city profile", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      states: {"39": "Uttarakhand"},
      districts: {"39.01": "Haridwar"},
      cities: [
        [900001, "Haridwar", "39", "01", 29.9457, 78.1642, 314, ["हरिद्वार"]],
        [900002, "Haridwar", "39", "01", 22.5, 75.5, 999, ["हरिद्वार"]]
      ]
    })
  });
  try {
    const selected = await resolveCityObserver({
      city: "हरिद्वार", lat: 29.9456, lon: 78.1641,
      elevation: 0, elevationStatus: "unknown"
    });
    assert.equal(selected.elevation, 314);
    assert.equal(selected.cityId, 900001);
    assert.equal(selected.elevationStatus, "estimated");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("annual Tara city presets retain identical heights in daily Panchang", async () => {
  for (const [city, lat, lon, height] of [
    ["अल्मोड़ा", 29.59713, 79.65911, 1600],
    ["रामनगर", 29.3925, 79.1283, 364],
    ["देहरादून", 30.3165, 78.0322, 640],
    ["नई दिल्ली", 28.6139, 77.2090, 216]
  ]) {
    const selected = await resolveCityObserver({
      city, lat, lon, elevation: 0, elevationStatus: "unknown"
    });
    assert.equal(selected.elevation, height, city);
    assert.equal(selected.elevationStatus, "provided", city);
  }
});

test("same-name city after first 12 search results resolves by nearby coordinates", () => {
  const cities = Array.from({length: 14}, (_, i) => [
    910000 + i, "Exampletown", "39", "01",
    i === 13 ? 29.5 : 15 + i * 0.1,
    i === 13 ? 79.5 : 70 + i * 0.1,
    i === 13 ? 777 : 200, ["उदाहरणनगर"]
  ]);
  const selected = matchNearestPlace({
    states: {"39": "Uttarakhand"},
    districts: {"39.01": "Example District"},
    cities
  }, "उदाहरणनगर", 29.5001, 79.5001);
  assert.equal(selected.id, 910013);
  assert.equal(selected.elevation, 777);
});

test("invalid coordinates cannot resolve to a city observer", async () => {
  const selected = await resolveCityObserver({
    city: "पिथौरागढ़", lat: 129.5, lon: 80.2, elevation: 0,
    elevationStatus: "unknown"
  });
  assert.equal(selected.elevationStatus, "unknown");
  assert.equal(selected.elevation, 0);
});
test("nearest-city matching rejects out-of-range coordinates", () => {
  const index = {states: {}, districts: {}, cities: [
    [910100, "Exampletown", "39", "01", 29.5, 79.5, 777, ["उदाहरणनगर"]]
  ]};
  assert.equal(matchNearestPlace(index, "उदाहरणनगर", 129.5, 79.5), null);
});

test("GPS keeps precise coordinates and does not inherit a city-center elevation", async () => {
  const gps = {observerSource: "gps", city: "पिथौरागढ़", name: "वर्तमान स्थान",
    lat: 29.584, lon: 80.219, elevation: 0, elevationStatus: "unknown"};
  const resolved = await resolveCityObserver(gps);
  assert.equal(resolved.lat, gps.lat);
  assert.equal(resolved.lon, gps.lon);
  assert.equal(resolved.elevation, 0);
  assert.equal(resolved.elevationStatus, "unknown");
});


test("main Panchang offers all 27 unique state-capital city options", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const options = [...html.matchAll(/<option value="(\d+)" data-city="([^"]+)" data-state="([^"]+)" data-capital="true">([^<]+)<\/option>/g)];
  assert.equal(options.length, 27);
  assert.equal(new Set(options.map(row => row[1])).size, 27);
  const names = options.map(row => row[2]);
  for (const name of ["ईटानगर","दिसपुर","पणजी","गांधीनगर","शिमला","राँची","रायपुर","इंफाल","शिलांग","आइजोल","कोहिमा","गंगटोक","अगरतला","अमरावती","देहरादून","लखनऊ","जयपुर","चंडीगढ़","भोपाल","मुंबई","कोलकाता","पटना","भुवनेश्वर","हैदराबाद","बेंगलुरु","चेन्नई","तिरुवनंतपुरम"]) {
    assert.ok(names.includes(name), name + " missing");
  }
});

test("main Panchang city picker IDs all resolve from the shared GeoNames index", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const index = JSON.parse(readFileSync(new URL("../data/tara-india-places.json", import.meta.url), "utf8"));
  const options = [...html.matchAll(/<option value="(\d+)" data-city="([^"]+)" data-state="([^"]+)"/g)];
  assert.equal(options.length, 46);
  const ids = new Set(index.cities.map(row => String(row[0])));
  for (const [, id, city] of options) assert.ok(ids.has(id), city + " GeoNames ID missing: " + id);
  assert.equal(new Set(options.map(row => row[1])).size, 46);
});

test("curated city selection reuses the normal Panchang observer and timezone path", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.ok(app.includes('presetCitySelect?.addEventListener("change"'));
  assert.ok(app.includes("await findTaraPlace(id)"));
  assert.ok(app.includes("await selectCity({"));
  assert.ok(app.includes("presetCitySelect.disabled = true"));
  assert.ok(app.includes('presetCitySelect.value = ""'));
});

test("a newer city or GPS selection takes precedence over a pending preset lookup", async () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const start = app.indexOf("const presetCitySelect =");
  const end = app.indexOf("/*", start);
  for (const outcome of ["selected", "superseded", "superseded-error"]) {
    let onChange, resolveLookup, rejectLookup;
    const lookup = new Promise((resolve, reject) => {
      resolveLookup = resolve;
      rejectLookup = reject;
    });
    const picker = {value: "1275339", selectedOptions: [{dataset: {}}],
      addEventListener(event, listener) { onChange = listener; }};
    const suggestions = {textContent: ""};
    const selected = [];
    const newerSelection = new Function("document", "findTaraPlace", "selectCity", "suggestions",
      "let gpsRequest = 0;\n" + app.slice(start, end) + "\nreturn () => ++gpsRequest;")(
      {getElementById: () => picker}, () => lookup, place => selected.push(place.name), suggestions);
    const done = onChange();
    if (outcome !== "selected") newerSelection();
    if (outcome === "superseded-error") rejectLookup(new Error("offline"));
    else resolveLookup({city: "Mumbai", admin1: "Maharashtra", latitude: 19, longitude: 73});
    await done;
    assert.deepEqual(selected, outcome === "selected" ? ["Mumbai"] : []);
    assert.equal(suggestions.textContent, "");
    assert.equal(picker.disabled, false);
  }
});
