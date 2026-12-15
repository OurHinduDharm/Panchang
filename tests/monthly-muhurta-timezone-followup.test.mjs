import test from "node:test";
import assert from "node:assert/strict";
import {
  formatFestivalMuhurtaTime,
  formatFestivalMuhurtaInterval,
  getFestivalMuhurta,
  getFestivalMuhurtaContext,
  getSamavedaUpakarmaDateDecision
} from "../festival-muhurta.js";
import fs from "node:fs";

const source=fs.readFileSync(new URL("../festival-muhurta.js",import.meta.url),"utf8");
const widget=fs.readFileSync(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");

test("festival muhurta clock formatter renders the same instant in selected local zones",()=>{
  const instant="2026-11-20T18:30:00.000Z";
  assert.notEqual(formatFestivalMuhurtaTime(instant,"Asia/Kolkata"),formatFestivalMuhurtaTime(instant,"America/New_York"));
  assert.match(formatFestivalMuhurtaTime(instant,"Europe/London"),/\d/);
});

test("festival context retains selected timezone for local weekday and date rules",()=>{
  const context=getFestivalMuhurtaContext({}, {}, new Date("2026-11-20T12:00:00Z"), {}, null, "America/New_York");
  assert.equal(context.timeZone,"America/New_York");
  assert.match(source,/function localWeekday\(dateValue, timeZone = "Asia\/Kolkata"\)/);
  assert.match(source,/localWeekday\(context\.date, context\.timeZone\)/);
});

test("Chhath milestones and moonlight midnight use location-local calendar boundaries",()=>{
  assert.match(source,/localIsoDate\(mainDate, timeZone\)/);
  assert.match(source,/localDateTimeToUtc\(addLocalIsoDays\(mainDateKey, offset\), 12, 0, timeZone\)/);
  assert.match(source,/localDateTimeToUtc\(nextLocalDate, 0, 0, timeZone\)/);
  assert.doesNotMatch(source,/Date\.UTC\(year, month - 1, day \+ 1\) - 330/);
});

test("Sāmaveda resolver supports explicit timezone without changing its India default",()=>{
  assert.match(source,/getSamavedaUpakarmaDateDecision\(days, timeZone = "Asia\/Kolkata"\)/);
  assert.match(source,/localDateKey\(candidate\.day\.date, timeZone\)/);
});

test("monthly event weekday is derived from its ISO calendar date, not viewer timezone",()=>{
  assert.match(widget,/\["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"\]\[dateObj\.getUTCDay\(\)\]/);
});

test("Chhath and moonlight boundaries follow the selected overseas local calendar",()=>{
  const timeZone="America/New_York";
  const mainDate=new Date("2026-11-15T17:00:00.000Z");
  const chhath=getFestivalMuhurta({muhurtaRule:"chhath-arghya"},{date:mainDate,timeZone,
    sunset:new Date("2026-11-15T21:00:00.000Z"),
    nextSunrise:new Date("2026-11-16T11:30:00.000Z")});
  const dateKey=value=>new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).format(value);
  assert.deepEqual(chhath.milestones.map(item=>dateKey(item.date)),["2026-11-13","2026-11-14"]);
  const moonlight=getFestivalMuhurta({muhurtaRule:"moonlight-until-midnight"},{date:mainDate,
    moonrise:new Date("2026-11-15T22:00:00.000Z"),timeZone});
  assert.equal(moonlight.end.toISOString(),"2026-11-16T05:00:00.000Z");
});

test("parana labels both local dates only when the interval crosses midnight",()=>{
  const start=new Date("2026-11-21T07:28:00Z"),end=new Date("2026-11-21T23:26:00Z");
  const result={start,end,dateLabel:"21 नवंबर 2026"};
  const ist=formatFestivalMuhurtaInterval(result,"Asia/Kolkata");
  assert.match(ist,/21 नवंबर 2026 .*12:58.*22 नवंबर 2026 .*04:56/);
  const london=formatFestivalMuhurtaInterval(result,"Europe/London");
  assert.equal(london,result.dateLabel+" · "+formatFestivalMuhurtaTime(start,"Europe/London")+" – "+formatFestivalMuhurtaTime(end,"Europe/London"));
});

test("pre-sunrise Sandhi names the next civil date even when the whole window is after midnight",()=>{
 const timeZone="Asia/Kolkata", rule={muhurtaRule:"sandhi-puja"};
 const date=new Date("2039-10-24T00:00:00Z");
 const boundary=new Date("2039-10-24T23:02:03Z");
 const result=getFestivalMuhurta(rule,{date,timeZone,tithi:7,tithiEndTime:boundary});
 assert.equal(result.start.toISOString(),"2039-10-24T22:38:03.000Z");
 assert.equal(result.end.toISOString(),"2039-10-24T23:26:03.000Z");
 assert.match(formatFestivalMuhurtaInterval(result,timeZone),/^25 अक्टूबर 2039 · 04:08.*04:56/);
 const same=getFestivalMuhurta(rule,{date,timeZone,tithi:7,tithiEndTime:new Date("2039-10-24T15:00:00Z")});
 assert.equal(same.dateLabel,undefined);
 const crosses=getFestivalMuhurta(rule,{date,timeZone,tithi:7,tithiEndTime:new Date("2039-10-24T18:30:00Z")});
 assert.match(formatFestivalMuhurtaInterval(crosses,timeZone),/24 अक्टूबर 2039.*25 अक्टूबर 2039/);
});

test("witnessed Sharad Navami Homa uses full local Navami daylight and fails closed",()=>{
 const rule={muhurtaRule:"sharad-navami-homa-daylight"};
 const context={date:"2039-10-25T00:00:00Z",sunrise:"2039-10-25T00:47:24Z",
   sunset:"2039-10-25T11:58:41Z",timeZone:"Asia/Kolkata",
   location:{latitude:29.5828,longitude:80.2182},
   tithis:[{index:8,startTime:"2039-10-25T00:47:24Z",endTime:"2039-10-25T21:42:46Z"}]};
 const result=getFestivalMuhurta(rule,context);
 assert.equal(result.status,"calculated");
 assert.deepEqual(result.windows.map(({start,end})=>[start.toISOString(),end.toISOString()]),
   [["2039-10-25T00:47:24.000Z","2039-10-25T11:58:41.000Z"]]);
 assert.equal(getFestivalMuhurta(rule,{...context,location:{lat:29.5828,lon:80.2182}}).status,"calculated");
 const tithi=context.tithis[0];
 for(const patch of [
   {date:"2039-10-24T00:00:00Z"},{location:{latitude:28.61,longitude:77.2}},
   {tithis:[]},{tithis:[{...tithi,index:7}]},
   {tithis:[{...tithi,startTime:"2039-10-25T00:48:00Z"}]},
   {tithis:[{...tithi,endTime:"2039-10-25T11:12:00Z"}]}
 ])assert.equal(getFestivalMuhurta(rule,{...context,...patch}).status,"unavailable");
});
