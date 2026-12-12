import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
// Use the packages’ explicit CommonJS entry points under Node 22 and 24.
// The browser parity workflow separately exercises native browser bundles.
const require=createRequire(import.meta.url);
const A=require("astronomy-engine");
const P=require("@ishubhamx/panchangam-js");
import { createSphutaCore, normalizeDegrees, signedDegrees, subdivisions } from "../core/sphuta-v1.mjs";

test("all representable pada boundaries belong to the new quarter, including 360°", () => {
  for (let q = 0; q < 108; q++) {
    const edge = q * 360 / 108;
    const sector = x => { const s = subdivisions(x); return (s.nakshatra - 1) * 4 + s.pada - 1; };
    assert.equal(sector(edge), q);
    assert.equal(sector(edge - 1e-10), (q + 107) % 108);
    assert.equal(sector(edge + 1e-10), q);
  }
  assert.equal(subdivisions(-Number.EPSILON).pada, 4);
  assert.equal(normalizeDegrees(-720), 0);
  assert.equal(signedDegrees(1 - 359), 2);
  assert.throws(() => subdivisions(NaN));
});

const utc = new Date("2026-01-01T00:00:00Z");
const offset = 69.184; // Test input for this epoch.
const core = createSphutaCore(A, P);

test("TT is explicit, independent of the provider's default delta T", () => {
  for (const bad of [undefined, NaN, Infinity, "69"]) assert.throws(() => core.at(utc, bad));
  assert.throws(() => core.at(new Date(NaN), offset));
  const at = core.at(utc, offset);
  assert.ok(Math.abs(at.ttDaysSinceJ2000 - (Date.parse(utc.toISOString()) / 86400000 - 10957.5 + offset / 86400)) < 1e-10);
  assert.equal(at.ttDaysSinceJ2000, core.at(new Date(utc.getTime() + 1000), offset - 1).ttDaysSinceJ2000);
  assert.throws(() => at.position("Rahu"));
});

test("mean and osculating nodes have antipodes and geocentric tithi cancels the ayanamsa", () => {
  const at = core.at(utc, offset);
  for (const model of ["Mean", "True"]) {
    assert.ok(Math.abs(normalizeDegrees(at.position(model + "Rahu").sidereal - at.position(model + "Ketu").sidereal) - 180) < 1e-10);
  }
  assert.notEqual(at.position("TrueRahu").sidereal, at.position("MeanRahu").sidereal);
  const sun = at.position("Sun"), moon = at.position("Moon");
  assert.ok(Math.abs(signedDegrees((moon.sidereal - sun.sidereal) - (moon.tropical - sun.tropical))) < 1e-10);
});

test("a longitude-only request evaluates the requested body once; speed is opt-in and signed", () => {
  let calls = 0;
  const provider = { ...A, GeoVector(...args) { calls++; return A.GeoVector(...args); } };
  const at = createSphutaCore(provider, P).at(utc, offset);
  assert.equal(calls, 0);
  assert.equal(at.position("Jupiter").siderealSpeedDegPerDay, undefined);
  assert.equal(calls, 1);
  assert.ok(at.position("Jupiter", {speed:true}).siderealSpeedDegPerDay < 0);
  assert.equal(calls, 4);
});

test("a bracket resolves a forward wrap, rejects the opposing direction and the antipode", () => {
  const lo = Date.UTC(2026, 0, 1), hi = lo + 86400000;
  const midpoint = (lo + hi) / 2;
  const target = core.at(new Date(midpoint), offset).angle("Tithi");
  const event = {kind:"Tithi", lo, hi, offset, target, direction:1};
  assert.ok(Math.abs(core.crossing(event) - midpoint) <= 16);
  assert.equal(core.crossing({...event, direction:-1}), null);
  assert.equal(core.crossing({...event, target: target + 180, direction:-1}), null);
  assert.throws(() => core.crossing({...event, hi:lo}));
});

test("portable longitude wraps when arcsecond rounding reaches 360 degrees", async () => {
  const {toArcsecondRecord} = await import("../core/sphuta-v1.mjs");
  const p = core.at(utc, offset).position("Sun");
  const record = toArcsecondRecord({...p, tropical:359.999999, siderealSpeedDegPerDay:-0.000001});
  assert.equal(record.tropicalArcsec, 0);
  assert.equal(record.siderealArcsecPerDay, 0);
  assert.equal(record.pada, p.pada);
});
