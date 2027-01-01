import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mahapataPublicRecords} from "../data/special-punya-kaal/mahapata-2026-2030.mjs";
import {nextApprovedMahapata,publicSpecialPunyaKaalMonth} from "../special-punya-kaal-public-approval.mjs";

const result=JSON.parse(execFileSync(process.execPath,["scripts/compare-mahapat-ephemeris.mjs","--years=2026,2027,2028,2029,2030","--contact-model=apparent-disks","--audit","--audit-step-minutes=15"],{encoding:"utf8",maxBuffer:16*1024*1024}));
assert.equal(result.contactModel.id,"apparent-disks");
assert.equal(result.discoveryAudit.unrepresentedRoots.length,0);
assert.equal(result.discoveryAudit.duplicateIntervals.length,0);
assert.equal(result.discoveryAudit.rootCount,135);
assert.equal(result.events.length,135);
assert.equal(mahapataPublicRecords.length,135);
let maxSeconds=0;
for(let i=0;i<mahapataPublicRecords.length;i++){
 const r=mahapataPublicRecords[i],e=result.events[i];
 assert.equal(r.type,e.type==="व्यतीपात महापात"?"vyatipata-mahapat":"vaidhriti-mahapat");
 assert.ok(Date.parse(r.start)<Date.parse(r.middle)&&Date.parse(r.middle)<Date.parse(r.end));
 for(const [key,other] of [["start","startTime"],["middle","truePata"],["end","endTime"]]){
  const diff=Math.abs(Date.parse(r[key])-Date.parse(e[other]))/1000;
  assert.ok(diff<=60,`row ${i+1} ${key}: ${diff} seconds`);
  maxSeconds=Math.max(maxSeconds,diff);
 }
 assert.ok(!e.otherTrueCrossings.length,"multiple middles require a new publication schema");
}
const counts={};
for(const r of mahapataPublicRecords){
 const year=new Date(Date.parse(r.start)+330*60000).getUTCFullYear();
 counts[year]=(counts[year]||0)+1;
}
assert.deepEqual(counts,{2026:27,2027:29,2028:28,2029:27,2030:24});
const next=nextApprovedMahapata(Date.parse("2026-11-27T00:00:00+05:30"));
assert.equal(next.date,"2026-11-28");
assert.equal(next.labels[0],"वैधृति महापात");
assert.ok(publicSpecialPunyaKaalMonth(null,2026,11).some(r=>r.startTime===next.startTime));
assert.equal(nextApprovedMahapata(Date.parse("2051-01-10T00:00:00+05:30")),null);
console.log(JSON.stringify({count:result.events.length,counts,maxCrossEngineSeconds:maxSeconds,upcoming:next},null,2));

const {mahapataExtendedPublicRecords:extended}=await import("../data/special-punya-kaal/mahapata-2031-2050.mjs");
const future=JSON.parse(execFileSync(process.execPath,[
 "scripts/compare-mahapat-ephemeris.mjs","--years="+Array.from({length:20},(_,i)=>2031+i).join(","),
 "--contact-model=apparent-disks","--audit","--audit-step-minutes=15"
],{encoding:"utf8",maxBuffer:16*1024*1024}));
assert.equal(future.contactModel.id,"apparent-disks");
assert.equal(future.discoveryAudit.unrepresentedRoots.length,0);
assert.equal(future.discoveryAudit.duplicateIntervals.length,0);
assert.equal(future.discoveryAudit.rootCount,483);
assert.equal(future.events.length,480);
assert.equal(extended.length,480);
let futureMax=0,futureRoots=0,combinedWindows=0;
const chronological=rows=>rows.slice().sort((a,b)=>Date.parse(a.start??a.startTime)-Date.parse(b.start??b.startTime));
const records=chronological(extended);
const events=chronological(future.events);
for(let i=0;i<records.length;i++){
 const r=records[i],e=events[i];
 assert.equal(r.type,e.type==="व्यतीपात महापात"?"vyatipata-mahapat":"vaidhriti-mahapat");
 const rm=(r.middles??[r.middle]).map(Date.parse);
 const em=[e.truePata,...e.otherTrueCrossings].map(Date.parse).sort((a,b)=>a-b);
 assert.equal(rm.length,em.length);
 assert.ok(rm.every((value,j)=>value>(j?rm[j-1]:Date.parse(r.start))&&value<Date.parse(r.end)));
 const seconds=Math.max(Math.abs(Date.parse(r.start)-Date.parse(e.startTime)),Math.abs(Date.parse(r.end)-Date.parse(e.endTime)),
  ...rm.map((m,j)=>Math.abs(m-em[j])))/1000;
 assert.ok(seconds<=60,`extended row ${i+1} cross-engine delta ${seconds}s`);
 futureMax=Math.max(futureMax,seconds);
 futureRoots+=rm.length;if(rm.length>1)combinedWindows++;
}
assert.equal(futureRoots,483);
assert.equal(combinedWindows,3);
assert.ok(publicSpecialPunyaKaalMonth(null,2050,11).length);
assert.deepEqual(publicSpecialPunyaKaalMonth(null,2050,12),[]);
assert.ok(publicSpecialPunyaKaalMonth(null,2048,6).some(e=>e.middleTimes?.length===2));
console.log(JSON.stringify({extendedIntervals:extended.length,extendedMiddles:futureRoots,multipleMiddleIntervals:combinedWindows,maxCrossEngineSeconds:futureMax}));
