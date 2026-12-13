import test from "node:test";
import assert from "node:assert/strict";
import {dailyTravelTrade} from "../shubh-travel-trade-core.mjs";
const date="2027-06-21",start=Date.parse(date+"T06:00:00+05:30"),end=start+86400000,h=3600000;
const rows=[{start,end:start+h,nakshatra:0},{start:start+h,end:start+20*h,nakshatra:0},{start:start+20*h,end,nakshatra:1}];
test("merge irrelevant boundaries, preserve weekday after midnight and source statuses",()=>{
 const r=dailyTravelTrade({date,report:{status:"calculated",rows}});
 assert.equal(r.status,"calculated");assert.equal(r.rows.length,2);
 const [a,b]=r.rows;
 assert.equal(a.end,b.start);assert.equal(a.buy.status,"prescribed");assert.equal(a.sell.status,"prohibited");
 assert.equal(b.buy.status,"prohibited");assert.equal(b.sell.status,"incomplete");
 assert.equal(a.directions.E.weekdayShoola,true);assert.equal(b.directions.E.weekdayShoola,true);
 assert.equal(a.directions.E.allDirectionStar,true);assert.equal(b.directions.E.allDirectionStar,false);
 assert.equal(a.directions.E.verdict,"screening-only");
});
test("missing, overlapping and skipped intervals fail closed",()=>{
 for(const p of [[],[rows[0],rows[2]],[{...rows[0],end:start+2*h},...rows.slice(1)],[...rows.slice(0,2),{...rows[2],nakshatra:3}]])assert.equal(dailyTravelTrade({date,report:{status:"calculated",rows:p}}).status,"unavailable");
});
