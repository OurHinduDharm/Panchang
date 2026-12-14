import test from "node:test";
import assert from "node:assert/strict";
import {dailyPanchakaReport} from "../shubh-panchaka-core.mjs";
import {panchakaRahita} from "../muhurta-source-rules.mjs";
test("sunrise weekday retained through next civil midnight; exact join",()=>{
 const date="2027-06-21",start=Date.parse(date+"T06:00:00+05:30"),end=start+86400000,mid=start+20*3600000;
 const intervalProvider=({start,end,fields})=>{
  assert.deepEqual(fields,["tithis","nakshatras","lagnas"]);
  return {tithis:[{start,end,index:1}],nakshatras:[{start,end,index:3}],lagnas:[{start,end:mid,index:12},{start:mid,end,index:1}]};
 };
 const r=dailyPanchakaReport({date,sunrise:start,nextSunrise:end,intervalProvider});
 assert.equal(r.status,"calculated");assert.equal(r.rows.length,2);
 assert.equal(r.rows[1].start,mid);
 assert.equal(r.rows[1].remainder,panchakaRahita({tithi:1,nakshatra:3,lagna:1,weekday:1}).remainder);
 assert.equal(dailyPanchakaReport({date,sunrise:start,nextSunrise:end,intervalProvider:()=>({})}).status,"unavailable");
 assert.equal(dailyPanchakaReport({date,sunrise:start,nextSunrise:start+3600000,intervalProvider}).status,"unavailable");
});
