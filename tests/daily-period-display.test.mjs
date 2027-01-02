import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {selectCivilDayPeriods} from "../daily-period-display.mjs";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
const dayStart=new Date("2027-01-02T00:00:00+05:30"), dayEnd=new Date("2027-01-03T00:00:00+05:30");
const interval=(start,end)=>({start:new Date(start),end:new Date(end)});
test("overlap includes full prior- and next-date intervals; exact endpoints do not overlap",()=>{
 const prev=interval("2027-01-01T23:30:00+05:30","2027-01-02T01:15:00+05:30");
 const after=interval("2027-01-02T23:30:00+05:30","2027-01-03T01:15:00+05:30");
 const same=interval("2027-01-02T10:00:00+05:30","2027-01-02T11:00:00+05:30");
 const rows=selectCivilDayPeriods([after,interval("2027-01-01T23:00:00+05:30",dayStart),same,interval(dayEnd,"2027-01-03T03:00:00+05:30"),prev],dayStart,dayEnd);
 assert.deepEqual(rows,[{...prev,crossesCivilDay:true},{...same,crossesCivilDay:false},{...after,crossesCivilDay:true}]);
});
test("no interval is distinct from missing or invalid input",()=>{
 assert.deepEqual(selectCivilDayPeriods([interval("2027-01-01T10:00:00+05:30","2027-01-01T11:00:00+05:30")],dayStart,dayEnd),[]);
 for(const input of [null,[],[{start:null,end:dayEnd}],[{start:dayEnd,end:dayStart}],[{start:"invalid",end:dayEnd}]])
   assert.equal(selectCivilDayPeriods(input,dayStart,dayEnd),null);
 assert.equal(selectCivilDayPeriods([{start:dayStart,end:dayEnd}],dayEnd,dayStart),null);
});
test("actual Pithoragarh January 2 varjyam crosses midnight and must not disappear",()=>{
 const p=getPanchangam(new Date("2027-01-02T12:00:00+05:30"),new Observer(29.5828,80.2182,1650),{timezoneOffset:330,calendarType:"purnimanta"});
 const rows=selectCivilDayPeriods(p.varjyam,dayStart,dayEnd);
 assert.equal(rows.length,1);
 assert.equal(rows[0].crossesCivilDay,true);
 assert.equal(rows[0].start.toISOString().slice(0,16),"2027-01-01T18:01");
 assert.equal(rows[0].end.toISOString().slice(0,16),"2027-01-01T19:44");
 assert.equal(selectCivilDayPeriods(p.amritKalam,dayStart,dayEnd).length,1);
});
test("both public cards use shared overlap and date-aware rendering",()=>{
 const src=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 for(const n of ["amritKalam","varjyam"]){
  assert.ok(src.includes("selectCivilDayPeriods(p."+n+",selectedDayStart,selectedDayEnd)"));
  assert.ok(src.includes("renderCivilPeriods("+n+"ForDate)"));
 }
 assert.ok(src.includes("formatDateTimeRangeHindi(item.start,item.end)"));
});
