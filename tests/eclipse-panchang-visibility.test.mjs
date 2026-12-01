import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../eclipse-panchang.js", import.meta.url), "utf8");
const storage = new Map();
const sandbox = {
  window: {
    localStorage: {
      getItem: key => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    }
  },
  fetch: async url => ({
    ok: true,
    json: async () => [{
      lat: "29.58",
      lon: "80.22",
      address: { city: "Pithoragarh", state: "Uttarakhand" },
      display_name: "Pithoragarh, Uttarakhand, India"
    }]
  }),
  console, Date, setTimeout, clearTimeout
};
vm.runInNewContext(source, sandbox, { filename: "eclipse-panchang.js" });
const tools = sandbox.window.__OHDEclipsePanchangTools;
assert.ok(tools, "shared local eclipse visibility API must be exposed");

const d = value => new Date(value);

test("solar eclipse beginning before sunrise is visible as Grastodaya", () => {
  const result = tools.getLocalVisibility({
    type: "Surya Grahan",
    contact: {
      firstContact: d("2026-03-03T00:30:00Z"),
      lastContact: d("2026-03-03T02:00:00Z")
    }
  }, [
    { sunrise: d("2026-03-02T00:30:00Z"), sunset: d("2026-03-02T12:30:00Z") },
    { sunrise: d("2026-03-03T01:00:00Z"), sunset: d("2026-03-03T12:30:00Z") },
    { sunrise: d("2026-03-04T00:30:00Z"), sunset: d("2026-03-04T12:30:00Z") }
  ]);
  assert.equal(result.localVisible, true);
  assert.equal(result.grastodaya, true);
  assert.equal(result.grastasta, false);
  assert.equal(result.visibleStart.toISOString(), "2026-03-03T01:00:00.000Z");
  assert.equal(result.visibleEnd.toISOString(), "2026-03-03T02:00:00.000Z");
});

test("solar eclipse after local sunset is invisible at the selected location", () => {
  const result = tools.getLocalVisibility({
    type: "Surya Grahan",
    contact: {
      firstContact: d("2026-03-03T13:00:00Z"),
      lastContact: d("2026-03-03T15:00:00Z")
    }
  }, [
    { sunrise: d("2026-03-02T00:30:00Z"), sunset: d("2026-03-02T12:30:00Z") },
    { sunrise: d("2026-03-03T00:30:00Z"), sunset: d("2026-03-03T12:30:00Z") },
    { sunrise: d("2026-03-04T00:30:00Z"), sunset: d("2026-03-04T12:30:00Z") }
  ]);
  assert.equal(result.localVisible, false);
  assert.equal(result.localStatus, "अदृश्य");
  assert.equal(result.visibleDuration, 0);
});

test("solar eclipse with zero local obscuration remains invisible despite daytime overlap", () => {
  const result = tools.getLocalVisibility({
    type: "Surya Grahan",
    isVisible: false,
    contact: {
      firstContact: d("2026-03-03T04:00:00Z"),
      lastContact: d("2026-03-03T06:00:00Z")
    }
  }, [
    { sunrise: d("2026-03-03T00:30:00Z"), sunset: d("2026-03-03T12:30:00Z") }
  ]);
  assert.equal(result.localVisible, false);
  assert.equal(result.localStatus, "अदृश्य");
  assert.equal(result.visibleStart, null);
  assert.equal(result.visibleDuration, 0);
});

test("lunar eclipse uses local moonrise and moonset rather than solar horizon", () => {
  const result = tools.getLocalVisibility({
    type: "Chandra Grahan",
    contact: {
      firstContact: d("2026-03-03T12:00:00Z"),
      lastContact: d("2026-03-03T15:00:00Z")
    }
  }, [
    { moonrise: d("2026-03-02T12:00:00Z"), moonset: d("2026-03-03T00:00:00Z") },
    { moonrise: d("2026-03-03T13:00:00Z"), moonset: d("2026-03-04T00:00:00Z") },
    { moonrise: d("2026-03-04T13:00:00Z"), moonset: d("2026-03-05T00:00:00Z") }
  ]);
  assert.equal(result.localVisible, true);
  assert.equal(result.grastodaya, true);
  assert.equal(result.visibleStart.toISOString(), "2026-03-03T13:00:00.000Z");
  assert.equal(result.visibleEnd.toISOString(), "2026-03-03T15:00:00.000Z");
});

test("ritual applicability excludes penumbral and locally invisible eclipses", () => {
  for (const subtype of ["Penumbral", " penumbral "]) {
    assert.equal(tools.isEclipseRitualApplicable({subtype}, {localVisible:true}), false);
  }
  for (const subtype of ["Total", "Partial", "Annular"]) {
    assert.equal(tools.isEclipseRitualApplicable({subtype}, {localVisible:false}), false);
    assert.equal(tools.isEclipseRitualApplicable({subtype}, {localVisible:true}), true);
  }
  assert.equal(tools.isEclipseRitualApplicable({subtype:"Total"}, null), false);
});

test("public eclipse card suppresses locally invisible and penumbral events", () => {
  const api = {getPanchangam: () => ({})};
  const contact = {firstContact:d("2026-03-03T04:00:00Z"),lastContact:d("2026-03-03T06:00:00Z"),peak:d("2026-03-03T05:00:00Z")};
  for (const subtype of ["Partial","Penumbral"]) {
    const html = tools.renderEclipseCard(
      {date:contact.peak,grahan:{type:"Chandra Grahan",subtype,isVisible:false,contact}},
      {},
      api,
      {city:"दिल्ली",state:"दिल्ली",name:"दिल्ली, दिल्ली, भारत"}
    );
    assert.match(html, /गणना का स्थान:[\\s\\S]*दिल्ली/, "every eclipse card must identify its calculation city");
    if (subtype === "Penumbral") {
      assert.match(html, /उपच्छाया ग्रहण में सूतक/);
      assert.doesNotMatch(html, /प्रथम स्पर्श|पुण्य काल:|सूतक काल:/);
    }
    else {
      assert.match(html, /दिल्ली में अदृश्य/);
      assert.doesNotMatch(html, /प्रथम स्पर्श|पुण्य काल:|सूतक काल:/);
    }
  }
});



test("Grahan Panchang exposes 46 unique curated Indian city observers", () => {
  const cities = tools.getPresetCities();
  assert.equal(cities.length, 46);
  assert.equal(new Set(cities.map(city => city.id)).size, 46);
  assert.equal(new Set(cities.map(city => city.city)).size, 46);
  for (const city of cities) {
    assert.ok(Number.isFinite(city.lat) && Math.abs(city.lat) <= 90);
    assert.ok(Number.isFinite(city.lon) && Math.abs(city.lon) <= 180);
    assert.ok(Number.isFinite(city.elevation));
  }
  const haridwar = cities.find(city => city.city === "हरिद्वार");
  assert.equal(haridwar.id, 1270351);
  assert.notEqual(haridwar.id, 1270396);
});


test("all missing Indian state capitals are included as preset observers", () => {
  const cities = tools.getPresetCities();
  const expected = ["ईटानगर","दिसपुर","पणजी","गांधीनगर","शिमला","राँची","रायपुर","इंफाल","शिलांग","आइजोल","कोहिमा","गंगटोक","अगरतला","अमरावती"];
  for (const city of expected) assert.ok(cities.some(item => item.city === city), city + " must be present");
});

test("all 46 preset cities persist and restore their exact observer profiles", async () => {
  for (const city of tools.getPresetCities()) {
    tools.rememberCity({
      name: city.city + ", " + city.state + ", भारत",
      city: city.city,
      state: city.state,
      lat: city.lat,
      lon: city.lon,
      elevation: city.elevation
    });
    assert.equal(storage.get("ohdEclipsePanchangCity"), "preset:" + city.id);
    const restored = await tools.restoreRememberedCity();
    assert.equal(restored.city, city.city);
    assert.equal(restored.state, city.state);
    assert.equal(restored.lat, city.lat);
    assert.equal(restored.lon, city.lon);
    assert.equal(restored.elevation, city.elevation);
  }
});

test("nearby custom search result is not silently relabeled as a preset city", () => {
  tools.rememberCity({
    name: "स्थानीय कस्बा, उत्तराखंड, भारत",
    city: "स्थानीय कस्बा",
    state: "उत्तराखंड",
    lat: 29.581,
    lon: 80.218,
    elevation: 1650
  });
  assert.equal(storage.get("ohdEclipsePanchangCity"), "स्थानीय कस्बा, उत्तराखंड, India");
});

test("selected city name persists without storing exact coordinates", async () => {
  const location = {
    name: "Pithoragarh, Uttarakhand, भारत",
    city: "Pithoragarh",
    state: "Uttarakhand",
    lat: 29.5828,
    lon: 80.2182,
    elevation: 1650
  };
  tools.rememberCity(location);
  const saved = storage.get("ohdEclipsePanchangCity");
  assert.equal(saved, "preset:1259503");
  assert.doesNotMatch(saved, /29\.58|80\.22|1650/);
});

test("remembered preset city restores its standard observer profile", async () => {
  const location = await tools.restoreRememberedCity();
  assert.equal(location.city, "पिथौरागढ़");
  assert.equal(location.state, "उत्तराखंड");
  assert.equal(location.lat, 29.5828);
  assert.equal(location.lon, 80.2182);
  assert.equal(location.elevation, 1650);
});

test("GPS-only location does not leave a stale saved city", () => {
  tools.rememberCity({ name: "वर्तमान स्थान", lat: 28.6, lon: 77.2, city: "", state: "" });
  assert.equal(storage.has("ohdEclipsePanchangCity"), false);
});


test("first-time Grahan Panchang visitor gets Pithoragarh as default", async () => {
  const freshSandbox = {
    window: {
      localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      }
    },
    fetch: async () => ({ok:true,json:async()=>[]}),
    console, Date, setTimeout, clearTimeout
  };
  vm.runInNewContext(source, freshSandbox, {filename:"eclipse-panchang-default.test.js"});
  const location = await freshSandbox.window.__OHDEclipsePanchangTools.getInitialLocation();
  assert.equal(location.city, "पिथौरागढ़");
  assert.equal(location.state, "उत्तराखंड");
  assert.equal(location.lat, 29.5828);
  assert.equal(location.lon, 80.2182);
  assert.equal(location.elevation, 1650);
});

test("monthly discovery includes the adjacent IST year and skips a clipped last tithi", async () => {
  let scannedDays;
  const candidates = [];
  const api = {
    Observer: class {},
    findTithiTransitions(start, end) {
      scannedDays = (end - start) / 86400000;
      return [
        { index: 29, endTime: new Date("2026-12-31T12:00:00Z") },
        { index: 14, endTime: end }
      ];
    },
    getGrahana(index, date) { candidates.push([index, date.toISOString()]); return null; }
  };
  await tools.discoverEclipses(2027, { lat: 0, lon: 0 }, api, 1);
  assert.equal(scannedDays, 35);
  assert.deepEqual(candidates, [[29, "2026-12-31T06:30:00.000Z"]]);
});

test("public eclipse contact labels use sparsha, madhya and moksha", () => {
  assert.ok(source.includes("'<p><strong>प्रथम स्पर्श:</strong><br>'"));
  assert.ok(source.includes("'<p><strong>मध्य:</strong><br>'"));
  assert.ok(source.includes("'<p><strong>मोक्ष:</strong><br>'"));
  assert.equal(source.includes("अंतिम स्पर्श"), false);
});
