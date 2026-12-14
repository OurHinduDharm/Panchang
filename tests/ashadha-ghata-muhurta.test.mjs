import assert from "node:assert/strict";
import test from "node:test";
import {getPanchangam,Observer} from "@ishubhamx/panchangam-js";
import {getFestivalMuhurta} from "../festival-muhurta.js";

const pith=[29.5828,80.2182,1650], mumbai=[19.07283,72.88261,8];
const event={muhurtaRule:"ashadha-ghata-pratipada"};
const context=(coords=pith,dateIso="2027-07-04")=>{
  const observer=new Observer(...coords);
  const date=new Date(dateIso+"T06:30:00Z"), next=new Date(date.getTime()+86400000);
  const panchang=d=>getPanchangam(d,observer,{timezoneOffset:330,calendarType:"purnimanta"});
  return {date,timeZone:"Asia/Kolkata",ashadhaGhataDays:[panchang(date),panchang(next)]};
};

test("Ashadha Ghatasthapana 2027 uses exact post-sunrise Pratipada and each city's daylight",()=>{
  const [first, second] = [pith,mumbai].map(coords=>getFestivalMuhurta(event,context(coords)));
  for (const [result,end] of [[first,"2027-07-04T04:23:00.000Z"],[second,"2027-07-04T05:00:00.000Z"]]){
    assert.equal(result.status,"calculated");
    assert.equal(result.start.toISOString(),"2027-07-04T03:02:00.000Z");
    assert.equal(result.end.toISOString(),end);
  }
  const [day]=context().ashadhaGhataDays;
  // One-minute scanner cursor is not the point of transition.
  assert.ok(first.start>=day.tithis[0].endTime && first.start<day.tithis[1].startTime);
  assert.ok(first.end <= +day.sunrise+(day.sunset-day.sunrise)/3);
});

test("regular sunrise Pratipada still works without moving the card to another day",()=>{
  const c=context(pith,"2026-07-15"),[day]=c.ashadhaGhataDays;
  const result=getFestivalMuhurta(event,c);
  assert.equal(result.status,"calculated");
  assert.ok(result.start>=day.sunrise && result.end<=day.tithis[0].endTime);
  assert.equal(getFestivalMuhurta(event,context(pith,"2027-07-05")).status,"unavailable");
});

test("missing or conflicting local intervals never produce a guessed Ashadha muhurta",()=>{
  for(const corrupt of [
    day=>day.yogas=[],
    day=>day.yogas[0].index=26,
    day=>day.nakshatras[0].index=13,
    day=>day.tithis[1].startTime=new Date(+day.tithis[1].startTime+60000),
    day=>day.tithis[1].startTime=new Date(+day.tithis[1].startTime+5*3600000),
    day=>day.nakshatras[0].endTime=new Date(+day.tithis[0].endTime+60000),
    day=>day.masa.isAdhika=true
  ]){
    const c=context();
    corrupt(c.ashadhaGhataDays[0]);
    assert.equal(getFestivalMuhurta(event,c).status,"unavailable");
  }
  const c=context();
  c.ashadhaGhataDays[1].tithis[0].index=2;
  assert.equal(getFestivalMuhurta(event,c).status,"unavailable");
});
