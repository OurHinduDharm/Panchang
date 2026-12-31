import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  RATNAMALA_BHADRA_RULES,
  classifyRatnamalaOverlap,
  auditRatnamalaBhadraInterval,
  auditRatnamalaBhadraSensitivity
} from "../bhadra-ratnamala-audit.mjs";

const at=hours=>new Date(Date.UTC(2026,0,1)+hours*3600000);
const interval=(start,end)=>({start:at(start),end:at(end)});

test("Ratnamala audit preserves all eight mukha-puccha prahara pairs and tithi halves",()=>{
  assert.deepEqual(Object.entries(RATNAMALA_BHADRA_RULES).map(([index,row])=>[
    Number(index),row.paksha,row.half,row.mukha,row.puccha
  ]),[
    [3,"Shukla","उत्तरार्ध",5,8],
    [7,"Shukla","पूर्वार्ध",2,1],
    [10,"Shukla","उत्तरार्ध",7,6],
    [14,"Shukla","पूर्वार्ध",4,3],
    [17,"Krishna","उत्तरार्ध",8,7],
    [21,"Krishna","पूर्वार्ध",3,2],
    [24,"Krishna","उत्तरार्ध",6,5],
    [28,"Krishna","पूर्वार्ध",1,4]
  ]);
});

test("overlap classifier distinguishes contained, partial, no-overlap and invalid windows",()=>{
  assert.equal(classifyRatnamalaOverlap(interval(2,4),interval(1,5)).relation,"contained");
  const partial=classifyRatnamalaOverlap(interval(2,6),interval(4,8));
  assert.equal(partial.relation,"partial");
  assert.equal(partial.overlapMs,2*3600000);
  assert.equal(partial.clippedBeforeMs,2*3600000);
  assert.equal(classifyRatnamalaOverlap(interval(1,2),interval(2,3)).relation,"no-overlap");
  assert.equal(classifyRatnamalaOverlap(interval(2,2),interval(1,3)).relation,"invalid");
});

test("T/8 model marks a clipped fifth-prahara mukha partial while full puccha remains contained",()=>{
  const tithi={index:3,half:"उत्तरार्ध",start:at(0),end:at(48)};
  const vishti=interval(25,48);
  const result=auditRatnamalaBhadraInterval({tithi,vishti});
  assert.equal(result.outcome,"partial");
  assert.equal(+result.mukha.start,+at(24));
  assert.equal(+result.mukha.end,+at(28));
  assert.equal(result.mukha.relation,"partial");
  assert.equal(result.mukha.overlapMs,3*3600000);
  assert.equal(result.puccha.relation,"contained");
  assert.equal(+result.puccha.start,+at(45.6));
  assert.equal(+result.puccha.end,+at(48));
});

test("fully contained named intervals are not called partial",()=>{
  const result=auditRatnamalaBhadraInterval({
    tithi:{index:3,half:"उत्तरार्ध",start:at(0),end:at(48)},
    vishti:interval(23,48)
  });
  assert.equal(result.outcome,"complete");
  assert.equal(result.mukha.relation,"contained");
  assert.equal(result.puccha.relation,"contained");
});

test("wrong half, missing interval, and non-Ratnamala tithis fail closed",()=>{
  assert.equal(auditRatnamalaBhadraInterval({
    tithi:{index:3,half:"पूर्वार्ध",start:at(0),end:at(48)},
    vishti:interval(24,48)
  }).reason,"tithi-half-does-not-match-ratnamala-row");
  assert.equal(auditRatnamalaBhadraInterval({tithi:null,vishti:null}).outcome,"unresolved");
  assert.equal(auditRatnamalaBhadraInterval({
    tithi:{index:4,half:"पूर्वार्ध",start:at(0),end:at(48)},
    vishti:interval(0,24)
  }).reason,"missing-or-invalid-interval");
});

test("daily Panchang shows Ratnamala prahara numbers without inventing clock-time estimates",async()=>{
  const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
  const guide=readFileSync(new URL("../panchang-shastriya-details.mjs",import.meta.url),"utf8");
  assert.ok(!source.includes("const tithiPraharMs =\n      tithiDuration / 8;"));
  assert.ok(!source.includes("const mukhaDurationMs =\n      tithiDuration / 12;"));
  assert.ok(!source.includes("const pucchaDurationMs =\n      tithiDuration / 20;"));
  assert.ok(!source.includes("रत्नमाला की तिथि-प्रहर मुख-पुच्छ सारणी"));
  assert.ok(guide.includes("रत्नमाला — मुख एवं पुच्छ"));
  assert.ok(source.includes("bhadra.mukhaPrahar"));
  assert.ok(source.includes("bhadra.pucchaPrahar"));
});

test("duration sensitivity keeps three disputed Ratnamala models separate",()=>{
  const result=auditRatnamalaBhadraSensitivity({
    tithi:{index:3,half:"उत्तरार्ध",start:at(0),end:at(48)},
    vishti:interval(25,48)
  });
  assert.equal(result.outcome,undefined);
  assert.equal(result.models.tithiProportional.praharaMs,6*3600000);
  assert.equal(result.models.tithiProportional.mukhaDurationMs,4*3600000);
  assert.equal(result.models.tithiProportional.pucchaDurationMs,2.4*3600000);
  assert.equal(result.models.tithiPraharFixedGhati.praharaMs,6*3600000);
  assert.equal(result.models.tithiPraharFixedGhati.mukhaDurationMs,2*3600000);
  assert.equal(result.models.tithiPraharFixedGhati.pucchaDurationMs,1.2*3600000);
  assert.equal(result.models.fixedSevenAndHalfGhati.praharaMs,3*3600000);
  assert.equal(result.models.fixedSevenAndHalfGhati.mukhaDurationMs,2*3600000);
  assert.equal(result.models.fixedSevenAndHalfGhati.pucchaDurationMs,1.2*3600000);
  assert.equal(result.models.tithiProportional.outcome,"partial");
  assert.equal(result.models.tithiPraharFixedGhati.outcome,"partial");
  assert.equal(result.models.fixedSevenAndHalfGhati.outcome,"complete");
  assert.equal(result.changedFromTithiProportional.tithiPraharFixedGhati,false);
  assert.equal(result.changedFromTithiProportional.fixedSevenAndHalfGhati,true);
});

test("duration sensitivity rejects incomplete or mismatched tithi evidence",()=>{
  const result=auditRatnamalaBhadraSensitivity({
    tithi:{index:3,half:"पूर्वार्ध",start:at(0),end:at(48)},
    vishti:interval(25,48)
  });
  assert.equal(result.outcome,"unresolved");
  assert.equal(result.reason,"missing-invalid-or-mismatched-interval");
});
