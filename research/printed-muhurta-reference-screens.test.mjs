import assert from "node:assert/strict";
import {printedReferenceScreen} from "./printed-muhurta-reference-screens.mjs";
const cases=[
  [
    "gm2084-akshararambha",
    {
      "tithi": 1,
      "weekday": 1,
      "nakshatra": 0,
      "ayana": "U"
    },
    "reference-match"
  ],
  [
    "gm2084-akshararambha",
    {
      "tithi": 16,
      "weekday": 1,
      "nakshatra": 0,
      "ayana": "U"
    },
    "reference-mismatch"
  ],
  [
    "gm2084-akshararambha",
    {
      "tithi": 1,
      "weekday": 1,
      "nakshatra": 13,
      "ayana": "U"
    },
    "reference-mismatch"
  ],
  [
    "gm2084-akshararambha",
    {
      "tithi": 1,
      "weekday": 1,
      "nakshatra": 0
    },
    "reference-incomplete"
  ],
  [
    "gm2084-kupa-arambha",
    {
      "nakshatra": 25
    },
    "reference-match"
  ],
  [
    "gm2084-kupa-arambha",
    {
      "nakshatra": 0
    },
    "reference-mismatch"
  ],
  [
    "tp2084-devapratishtha",
    {
      "tithi": 1,
      "weekday": 6,
      "nakshatra": 0,
      "lagna": 5
    },
    "reference-match"
  ],
  [
    "tp2084-devapratishtha",
    {
      "tithi": 1,
      "weekday": 2,
      "nakshatra": 0,
      "lagna": 5
    },
    "reference-mismatch"
  ],
  [
    "tp2084-devapratishtha",
    {
      "tithi": 1,
      "weekday": 6,
      "nakshatra": 0,
      "lagna": 1
    },
    "reference-mismatch"
  ],
  [
    "tp2084-devapratishtha",
    {
      "tithi": 16,
      "weekday": 6,
      "nakshatra": 0,
      "lagna": 5
    },
    "reference-mismatch"
  ]
];
for(const [profile,input,status] of cases){const r=printedReferenceScreen(profile,input);assert.equal(r.status,status);assert.equal(r.publishable,false);assert.ok(r.pending.length);}
assert.throws(()=>printedReferenceScreen("unknown",{}),RangeError);
assert.throws(()=>printedReferenceScreen("gm2084-kupa-arambha",{nakshatra:27}),RangeError);
console.log("12 printed reference screen assertions groups passed");
