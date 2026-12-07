import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source = readFileSync(process.env.PANCHANG_EXTRA_FIXTURE || new URL("../extra-panchang.js", import.meta.url), "utf8");
const calculation = source.slice(source.indexOf("const HORA_PLANETS ="), source.indexOf("/* =========================================\n   Location"));
const label = source.slice(source.indexOf("function getHoraCycleDate("), source.indexOf("function createHoraCard("));
const {calculateHoraDetails, getHoraCycleDate} = new Function("getLocation","getIsoDateInTimeZone","addIsoCalendarDays",
  calculation+label+"\nreturn {calculateHoraDetails,getHoraCycleDate};")(
  ()=>({timeZone:"UTC"}), d=>d.toISOString().slice(0,10),
  (d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10));
const day="2031-01-01";

test("Hora rejects absent or nonchronological solar boundaries",()=>{
  const rise="2031-01-01T06:00Z", set="2031-01-01T18:00Z", next="2031-01-02T06:00Z";
  for(const dates of [[null,set,next],[false,set,next],[rise,null,next],[rise,set,null],[rise,rise,next],[set,rise,next],[rise,set,set]]){
    const details=calculateHoraDetails(...dates,day);
    assert.equal(details.available,false,JSON.stringify(dates));
    assert.deepEqual(details.horas,[]);
    assert.equal(details.current,null);
  }
  assert.equal(calculateHoraDetails(rise,set,next,day).horas.length,24);
});

test("Hora labels the solar cycle owner instead of guessing from the slot start hour",()=>{
  const rise="2031-01-01T09:00Z", set="2031-01-01T11:00Z", next="2031-01-02T15:00Z";
  for(const now of ["2031-01-01T11:30Z","2031-01-02T14:00Z"]){
    const {current}=calculateHoraDetails(rise,set,next,day,new Date(now));
    assert.equal(current.part,"रात्रि");
    assert.equal(getHoraCycleDate(current),day);
  }
});
