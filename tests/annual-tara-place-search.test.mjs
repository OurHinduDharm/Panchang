import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matchPlaces, searchTaraPlaces } from "../annual-tara-place-search.mjs";
import { normalizeTaraObserver } from "../research/tara-location-observer.mjs";

const index = JSON.parse(readFileSync(new URL("../data/tara-india-places.json", import.meta.url)));

test("Hindi, accented and English searches reach the same real GeoNames point", () => {
  for (const query of ["पिथौरागढ़", "Pithorāgarh", " Pithoragarh "]) {
    const [place] = matchPlaces(index, query);
    assert.deepEqual([place.id, place.latitude, place.longitude, place.elevation],
      [1259503, 29.58349, 80.20947, 1586]);
    assert.equal(place.name, "Pithoragarh, Uttarakhand, भारत");
    assert.deepEqual([place.city, place.admin2, place.admin1, place.countryCode],
      ["Pithoragarh", "Pithoragarh", "Uttarakhand", "IN"]);
  }
});

test("search preserves homonyms and gives exact city names precedence", () => {
  const towns = matchPlaces(index, "Ramnagar");
  assert.ok(towns.length >= 3);
  assert.ok(new Set(towns.map(t => t.admin2)).size >= 3);
  assert.ok(towns.some(t => t.id === 1258637 && t.admin2 === "Nainital"));
  assert.equal(matchPlaces(index, "New Delhi")[0].city, "New Delhi");
  assert.equal(matchPlaces(index, "काशी")[0].id, 1253405);
});

test("all indexed cities have distinct stable IDs and finite point elevations", () => {
  assert.ok(index.cities.length > 7000);
  assert.equal(new Set(index.cities.map(row => row[0])).size, index.cities.length);
  for (const [id, city, state, , latitude, longitude, elevation] of index.cities) {
    assert.ok(Number.isSafeInteger(id) && city && index.states[state]);
    assert.ok(Number.isFinite(elevation));
    normalizeTaraObserver({latitude, longitude, elevation});
  }
});

test("GeoNames city heights retain estimated provenance", () => {
  const [place] = matchPlaces(index, "Pithoragarh");
  assert.equal(place.elevationStatus, "estimated");
  assert.match(place.elevationSource, /GeoNames/);
});

test("short inputs skip loading and unknown cities produce no match", async () => {
  assert.deepEqual(await searchTaraPlaces("x"), []);
  assert.deepEqual(matchPlaces(index, "no-such-Indian-place"), []);
});


test("major city dropdown uses distinct existing GeoNames observers", () => {
  const html = readFileSync(new URL("../planetary-asta-udaya.html", import.meta.url), "utf8");
  const ids = [...html.matchAll(/<option value="geoname:(\d+)">([^<]+)<\/option>/g)];
  assert.equal(ids.length, 41);
  assert.equal(new Set(ids.map(row => row[1])).size, ids.length);
  const rows = new Map(index.cities.map(row => [String(row[0]), row]));
  for (const [, id, label] of ids) {
    const row = rows.get(id);
    assert.ok(row, label + " missing in shared city index: " + id);
    normalizeTaraObserver({latitude:row[4],longitude:row[5],elevation:row[6]});
  }
  assert.equal(rows.get("1253405")[1], "Varanasi");
  assert.equal(rows.get("1279259")[1], "Agra");
});

test("a normalized query outside the search limits skips the place index", async t => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected download"); });
  for (const query of ["x".repeat(101), "a\u0301"]) {
    assert.deepEqual(await searchTaraPlaces(query), []);
  }
  assert.equal(fetch.mock.callCount(), 0);
});
