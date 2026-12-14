import test from "node:test";
import assert from "node:assert/strict";
import { getPanchangam, Observer } from "@ishubhamx/panchangam-js";
import { calculateSpecialPunyaKaalMonth } from "../special-punya-kaal-runtime.mjs";

test("pinned Panchang engine reproduces the 17 March 2026 Pithoragarh Varuni overlap", async () => {
  const observer = new Observer(29.5828, 80.2182, 1650);
  const result = await calculateSpecialPunyaKaalMonth({
    year: 2026,
    month: 3,
    observer,
    getPanchangam,
    timezoneOffsetMinutes: 330,
    calendarType: "purnimanta"
  });

  assert.equal(result.status, "research-only-not-approved");
  assert.equal(result.scannedDays, 33);
  assert.equal(result.panchangCalls, 33);
  assert.deepEqual(result.diagnostics, []);

  const varuni = result.candidates.find(item =>
    item.date === "2026-03-17" && item.labels?.[0] === "वारुणी योग"
  );
  assert.ok(varuni, "expected the known Varuni conjunction");
  assert.equal(varuni.ruleProfile, "chaitra-krishna-trayodashi-shatabhisha");
  assert.ok(Math.abs(Date.parse(varuni.startTime) - Date.parse("2026-03-17T00:52:08.083Z")) < 60000);
  assert.ok(Math.abs(Date.parse(varuni.endTime) - Date.parse("2026-03-17T03:53:26.360Z")) < 60000);
});

import {findVaruniEvent} from "../shubh-varuni-records.mjs";
test("rare extensions agree with pinned primary Purnimanta engine and independent Lahiri overlap",async()=>{
 const observer=new Observer(29.5828,80.2182,1650);
 for(const [date,type,label] of [["2014-03-29","mahamahavaruni","महामहावारुणी योग"],["2024-04-06","mahavaruni","महावारुणी योग"],["2068-03-31","mahamahavaruni","महामहावारुणी योग"]]){
  const [year,month]=date.split("-").map(Number);
  const r=await calculateSpecialPunyaKaalMonth({year,month,observer,getPanchangam,timezoneOffsetMinutes:330,calendarType:"purnimanta"});
  assert.deepEqual(r.diagnostics,[],date);
  const match=r.candidates.find(x=>x.date===date&&x.labels[0]===label);
  assert.ok(match,date+" primary-engine date and type");
  const row=findVaruniEvent(type,{date});
  const civil=Date.parse(date+"T00:00:00+05:30");
  const start=Math.max(civil,Date.parse(match.startTime)),end=Math.min(civil+86400000,Date.parse(match.endTime));
  console.log(JSON.stringify({date,type,primaryStart:new Date(start).toISOString(),primaryEnd:new Date(end).toISOString(),independentStart:row.startTime,independentEnd:row.endTime}));
  assert.ok(Math.abs(start-Date.parse(row.startTime))<120000,date+" start parity");
  assert.ok(Math.abs(end-Date.parse(row.endTime))<120000,date+" end parity");
 }
});
