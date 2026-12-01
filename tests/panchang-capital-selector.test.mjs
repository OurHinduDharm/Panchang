import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("main Panchang offers all 27 unique state-capital city options", () => {
  const options = [...html.matchAll(/<option value="(\\d+)" data-city="([^"]+)" data-state="([^"]+)" data-capital="true">([^<]+)<\\/option>/g)];
  assert.equal(options.length, 27);
  assert.equal(new Set(options.map(row => row[1])).size, 27);
  const names = options.map(row => row[2]);
  for (const name of ["ईटानगर","दिसपुर","पणजी","गांधीनगर","शिमला","राँची","रायपुर","इंफाल","शिलांग","आइजोल","कोहिमा","गंगटोक","अगरतला","अमरावती","देहरादून","लखनऊ","जयपुर","चंडीगढ़","भोपाल","मुंबई","कोलकाता","पटना","भुवनेश्वर","हैदराबाद","बेंगलुरु","चेन्नई","तिरुवनंतपुरम"]) {
    assert.ok(names.includes(name), name + " missing");
  }
});

test("main Panchang curated city picker contains 46 unique GeoNames city IDs", () => {
  const options = [...html.matchAll(/<option value="(\\d+)" data-city="([^"]+)" data-state="([^"]+)"/g)];
  assert.equal(options.length, 46);
  assert.equal(new Set(options.map(row => row[1])).size, 46);
  assert.ok(html.includes('id="presetCitySelect"'));
});

test("curated city selection resolves GeoNames data and reuses normal Panchang selection", () => {
  assert.ok(app.includes('presetCitySelect?.addEventListener("change"'));
  assert.ok(app.includes("await findTaraPlace(id)"));
  assert.ok(app.includes("await selectCity({"));
  assert.ok(app.includes("presetCitySelect.disabled = true"));
  assert.ok(app.includes("presetCitySelect.value = \"\""));
});
