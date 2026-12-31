// Research-only data-integrity tests.
// These tests validate the transcribed source fixture and house arithmetic only.
// They do not implement or approve a public Gochara prediction engine.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const fixture = JSON.parse(readFileSync(
  new URL("./phaladeepika-1950-ch26-vedha.json", import.meta.url),
  "utf8"
));

const grahas = Object.keys(fixture.grahas);

function houseFromMoon(moonRashi, transitRashi) {
  assert.ok(Number.isInteger(moonRashi) && moonRashi >= 1 && moonRashi <= 12);
  assert.ok(Number.isInteger(transitRashi) && transitRashi >= 1 && transitRashi <= 12);
  return ((transitRashi - moonRashi + 12) % 12) + 1;
}

function rashiFromMoonHouse(moonRashi, house) {
  assert.ok(Number.isInteger(moonRashi) && moonRashi >= 1 && moonRashi <= 12);
  assert.ok(Number.isInteger(house) && house >= 1 && house <= 12);
  return ((moonRashi - 1 + house - 1) % 12) + 1;
}

test("fixture is explicitly limited to the Phaladīpikā 1950 research profile", () => {
  assert.equal(fixture.schema, "OHD_GOCHAR_RESEARCH_FIXTURE_V1");
  assert.equal(fixture.status, "research-only-not-production-approved");
  assert.equal(fixture.profile.id, "phaladeepika-1950-main");
  assert.equal(fixture.profile.chapter, "26.3–8");
  assert.equal(fixture.profile.printedPages, "287–288");
  assert.equal(fixture.profile.referenceFrame, "houses counted from natal Moon sign; inclusive ordinal houses 1–12");
});

test("fixture contains exactly the seven visible grahas and no nodes", () => {
  assert.deepEqual(grahas, ["Sun", "Moon", "Mars", "Saturn", "Mercury", "Jupiter", "Venus"]);
  assert.equal(Object.hasOwn(fixture.grahas, "Rahu"), false);
  assert.equal(Object.hasOwn(fixture.grahas, "Ketu"), false);
});

test("each graha has a one-to-one auspicious-house and vedha-pair list", () => {
  for (const [graha, record] of Object.entries(fixture.grahas)) {
    const good = record.auspiciousTransitHouses;
    const pairedGood = record.vedhaPairs.map(pair => pair.goodHouse);
    assert.ok(Array.isArray(good) && good.length > 0, graha);
    assert.deepEqual(pairedGood, good, graha);
    assert.equal(new Set(good).size, good.length, graha);
    for (const house of [...good, ...record.vedhaPairs.map(pair => pair.vedhaHouse)]) {
      assert.ok(Number.isInteger(house) && house >= 1 && house <= 12, graha);
    }
    for (const pair of record.vedhaPairs) {
      assert.notEqual(pair.goodHouse, pair.vedhaHouse, graha);
    }
  }
});

test("all 1,008 natal-Moon-rashi × transit-rashi × graha placements map to houses 1–12", () => {
  let cases = 0;
  for (let moonRashi = 1; moonRashi <= 12; moonRashi++) {
    for (let transitRashi = 1; transitRashi <= 12; transitRashi++) {
      const house = houseFromMoon(moonRashi, transitRashi);
      assert.ok(house >= 1 && house <= 12);
      assert.equal(rashiFromMoonHouse(moonRashi, house), transitRashi);
      for (const graha of grahas) {
        const actualGood = fixture.grahas[graha].auspiciousTransitHouses.includes(house);
        const expectedGood = fixture.grahas[graha].auspiciousTransitHouses.includes(
          ((transitRashi - moonRashi + 12) % 12) + 1
        );
        assert.equal(actualGood, expectedGood, graha);
        cases++;
      }
    }
  }
  assert.equal(cases, 1008);
});

test("every Vedha pair maps to the stated two houses for all 12 natal Moon signs", () => {
  let cases = 0;
  for (let moonRashi = 1; moonRashi <= 12; moonRashi++) {
    for (const [graha, record] of Object.entries(fixture.grahas)) {
      for (const pair of record.vedhaPairs) {
        const goodRashi = rashiFromMoonHouse(moonRashi, pair.goodHouse);
        const vedhaRashi = rashiFromMoonHouse(moonRashi, pair.vedhaHouse);
        assert.equal(houseFromMoon(moonRashi, goodRashi), pair.goodHouse, graha);
        assert.equal(houseFromMoon(moonRashi, vedhaRashi), pair.vedhaHouse, graha);
        assert.notEqual(goodRashi, vedhaRashi, graha);
        cases++;
      }
    }
  }
  assert.equal(cases, 432);
});

test("only the four stated Phaladīpikā exceptions are encoded", () => {
  const expected = [
    ["Sun", "Saturn", "26.3"],
    ["Moon", "Mercury", "26.4"],
    ["Saturn", "Sun", "26.5"],
    ["Mercury", "Moon", "26.6"]
  ];
  const actual = fixture.exceptions.map(x => [x.blockedGraha, x.obstructingGraha, x.sourceVerse]);
  assert.deepEqual(actual, expected);
  for (const item of fixture.exceptions) {
    assert.ok(fixture.grahas[item.blockedGraha], item.blockedGraha);
    assert.ok(fixture.grahas[item.obstructingGraha], item.obstructingGraha);
    assert.ok(fixture.grahas[item.blockedGraha].vedhaPairs.length > 0);
    assert.match(item.rule, /does not obstruct/i);
  }
});

test("the fixture explicitly excludes reverse Vedha, BAV, aspects and unsupported nodes", () => {
  const exclusions = fixture.exclusions.join("\n");
  for (const term of ["Rahu/Ketu", "Vāma-Vedha", "graha-aspect", "BAV"]) {
    assert.ok(exclusions.includes(term), term);
  }
});
