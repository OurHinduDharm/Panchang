// Run as a standalone job. Timings under hundreds of concurrent unit tests
// are not comparable to an isolated engine. Also assert cold/warm work counts.
import {performance} from "node:perf_hooks";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {createMuhurtaEngine,loadDE440s} from "../muhurta-engine/index.mjs";
import {options} from "./muhurta-engine-helpers.mjs";

let horizonCalls=0;
const astronomy={...options.astronomy,Horizon(...args){
  horizonCalls++;
  return options.astronomy.Horizon(...args);
}};
const kernel=process.argv[2]?await loadDE440s(await readFile(process.argv[2])):null;
const engine=createMuhurtaEngine({...options,astronomy,kernel});
const request={activity:"buy",birth:{rashi:1,nakshatra:1},require:["tara","chandra","panchaka"]};
const start=performance.now();
const first=engine.day("2026-12-14",request);
const cold=performance.now()-start;
const before=horizonCalls;
const again=engine.day("2026-12-14",request);
assert.deepEqual(again,first);
assert.ok(before>100,"annual scan did not run");
assert.equal(horizonCalls,before,"repeated a cached visibility scan");
const times=[];
let rows=0;
for(let d=1;d<=28;d++){
  const t=performance.now();
  const result=engine.day("2026-12-"+String(d).padStart(2,"0"),request);
  rows+=result.rows.length;
  times.push(performance.now()-t);
}
assert.equal(horizonCalls,before);
assert.ok(rows>28*12);
const mark=performance.now();
for(let i=0;i<250;i++)engine.at(Date.UTC(2026,11,14)+i*60000);
const elapsed=performance.now()-mark;
times.sort((a,b)=>a-b);
const p95=times[Math.ceil(.95*times.length)-1];
console.log({model:first.provenance.ephemeris,coldMs:cold,medianMs:times[13],p95Ms:p95,
  chartMeanMs:elapsed/250,rows,annualScanCalls:horizonCalls});
assert.ok(cold<15000&&p95<1000&&elapsed<10000,"Investigate timing regression on isolated runner");
