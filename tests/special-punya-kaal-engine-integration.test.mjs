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

test("all March–April months 2042–2068 reproduce the extended Saturday conjunction register",async()=>{
 const observer=new Observer(29.5828,80.2182,1650),found=new Map();
 const labels={"महावारुणी योग":"mahavaruni","महामहावारुणी योग":"mahamahavaruni"};
 for(let year=2042;year<=2068;year++)for(const month of [3,4]){
  const r=await calculateSpecialPunyaKaalMonth({year,month,observer,getPanchangam,timezoneOffsetMinutes:330,calendarType:"purnimanta"});
  assert.equal(r.calculationStatus,"complete",year+"-"+month);
  assert.deepEqual(r.diagnostics,[],year+"-"+month);
  for(const item of r.candidates){
   const type=labels[item.labels[0]];
   if(!type||Number(item.date.slice(0,4))!==year)continue;
   const civil=Date.parse(item.date+"T00:00:00+05:30");
   const start=Math.max(civil,Date.parse(item.startTime)),end=Math.min(civil+86400000,Date.parse(item.endTime));
   if(end<=start)continue;
   const key=type+":"+item.date;
   if(found.has(key)){
    const previous=found.get(key);
    found.set(key,{date:item.date,type,start:Math.min(start,previous.start),end:Math.max(end,previous.end)});
   }else found.set(key,{date:item.date,type,start,end});
  }
 }
 const expected=["mahavaruni:2044-03-26","mahavaruni:2047-03-23","mahavaruni:2051-04-08","mahavaruni:2061-03-19","mahavaruni:2068-03-31","mahamahavaruni:2068-03-31"].sort();
 console.log("PRIMARY_2042_2068",JSON.stringify([...found.values()]));
 assert.deepEqual([...found.keys()].sort(),expected);
 for(const {date,type,start,end} of found.values()){
  const row=findVaruniEvent(type,{date});
  assert.ok(row,date+" registered");
  assert.ok(Math.abs(start-Date.parse(row.startTime))<120000,date+" "+type+" start parity");
  assert.ok(Math.abs(end-Date.parse(row.endTime))<120000,date+" "+type+" end parity");
 }
});
