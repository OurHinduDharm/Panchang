import test from "node:test";
import assert from "node:assert/strict";
import { getFestivalMuhurta } from "../festival-muhurta.js";

const date = value => new Date(value);
const ghataRule = { muhurtaRule: "ghata-sthapana" };

test("Ghata Sthapana uses the first third of local daylight while Pratipada prevails", () => {
  const sunrise = date("2026-10-11T00:49:00.000Z");
  const sunset = date("2026-10-11T12:13:00.000Z");
  const result = getFestivalMuhurta(ghataRule, {
    date: date("2026-10-11T06:30:00.000Z"),
    sunrise,
    sunset,
    tithiEndTime: date("2026-10-11T14:55:00.000Z"),
    nakshatra: "Swati",
    yoga: "Siddhi"
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), sunrise.toISOString());
  assert.equal(
    result.end.toISOString(),
    new Date(sunrise.getTime() + (sunset.getTime() - sunrise.getTime()) / 3).toISOString()
  );
});

test("Ghata Sthapana can use the Abhijit fallback when the morning window is consumed", () => {
  const result = getFestivalMuhurta(ghataRule, {
    date: date("2026-10-11T06:30:00.000Z"), // Sunday in Asia/Kolkata
    sunrise: date("2026-10-11T00:49:00.000Z"),
    sunset: date("2026-10-11T12:13:00.000Z"),
    tithiEndTime: date("2026-10-11T14:55:00.000Z"),
    nakshatra: "Chitra",
    nakshatraEndTime: date("2026-10-11T13:00:00.000Z"),
    yoga: "Vaidhriti",
    yogaEndTime: date("2026-10-11T13:00:00.000Z")
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.label, "घटस्थापना — अभिजित मुहूर्त");
  assert.ok(result.start < result.end);
  assert.ok(result.end <= date("2026-10-11T14:55:00.000Z"));
});

test("Navratri Sandhi Puja is limited to the 24-minute window on each side of the tithi boundary", () => {
  const boundary = date("2026-10-19T04:00:00.000Z");
  const result = getFestivalMuhurta({ muhurtaRule: "sandhi-puja" }, {
    tithi: 7,
    tithiEndTime: boundary
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), new Date(boundary.getTime() - 24 * 60000).toISOString());
  assert.equal(result.end.toISOString(), new Date(boundary.getTime() + 24 * 60000).toISOString());
});

test("Navratri Sandhi Puja does not invent a time without the exact tithi boundary", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "sandhi-puja" }, { tithi: 7 });
  assert.equal(result.status, "unavailable");
  assert.equal(result.start, undefined);
  assert.equal(result.end, undefined);
});

test("moonlight-until-midnight ends at midnight in Asia/Kolkata, independent of browser timezone", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "moonlight-until-midnight" }, {
    date: date("2026-10-25T06:30:00.000Z"), // 12:00 noon IST on 25 October
    moonrise: date("2026-10-25T12:30:00.000Z")
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.start.toISOString(), "2026-10-25T12:30:00.000Z");
  assert.equal(result.end.toISOString(), "2026-10-25T18:30:00.000Z"); // 00:00 IST on 26 October
});

test("moonlight-until-midnight returns no interval when moonrise is missing", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "moonlight-until-midnight" }, {
    date: date("2026-10-25T06:30:00.000Z")
  });
  assert.equal(result, null);
});


test("Kalashtami uses Krishna Ashtami during local Pradosh, not Janmashtami Nishita", () => {
  const sunset = date("2026-10-03T12:35:00.000Z");
  const nextSunrise = date("2026-10-04T00:35:00.000Z");
  const ashtamiStart = date("2026-10-03T02:29:00.000Z");
  const ashtamiEnd = date("2026-10-03T23:51:00.000Z");
  const result = getFestivalMuhurta({ muhurtaRule: "kalashtami-pradosh" }, {
    sunset,
    nextSunrise,
    tithis: [{ index: 22, startTime: ashtamiStart, endTime: ashtamiEnd }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.label, "कालाष्टमी — प्रदोष पूजा मुहूर्त");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), sunset.toISOString());
  assert.equal(
    result.windows[0].end.toISOString(),
    new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5).toISOString()
  );
});

test("Kalashtami does not publish a Pradosh window without one ghati of Ashtami after Pradosh", () => {
  const sunset = date("2026-10-03T12:35:00.000Z");
  const nextSunrise = date("2026-10-04T00:35:00.000Z");
  const pradoshEnd = new Date(sunset.getTime() + (nextSunrise.getTime() - sunset.getTime()) / 5);
  const result = getFestivalMuhurta({ muhurtaRule: "kalashtami-pradosh" }, {
    sunset,
    nextSunrise,
    tithis: [{
      index: 22,
      startTime: date("2026-10-03T02:29:00.000Z"),
      endTime: new Date(pradoshEnd.getTime() + 23 * 60000)
    }]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.windows, undefined);
});


test("Sandhi Puja on skipped Ashtami uses exact transition on a Saptami sunrise day",()=>{
  const boundary=date("2030-07-08T22:09:44.048Z");
  const ctx={tithi:6,sunrise:date("2030-07-07T23:46:01.582Z"),nextSunrise:date("2030-07-08T23:46:29.994Z"),tithis:[
    {index:6,startTime:date("2030-07-07T23:46:01.582Z"),endTime:date("2030-07-07T23:46:47.887Z")},
    {index:7,startTime:date("2030-07-07T23:47:47.887Z"),endTime:boundary},
    {index:8,startTime:date("2030-07-08T22:10:44.048Z"),endTime:date("2030-07-08T23:46:29.994Z")}
  ]};
  const rule={muhurtaRule:"sandhi-puja"};
  const result=getFestivalMuhurta(rule,ctx);
  assert.equal(result.status,"calculated");
  assert.equal(result.start.toISOString(),"2030-07-08T21:45:44.048Z");
  assert.equal(result.end.toISOString(),"2030-07-08T22:33:44.048Z");
  assert.equal(getFestivalMuhurta(rule,{...ctx,tithis:ctx.tithis.slice(0,2)}).status,"unavailable");
  assert.equal(getFestivalMuhurta(rule,{...ctx,tithis:ctx.tithis.map(x=>({...x,index:x.index+15}))}).status,"unavailable");
});

test("Navratri Parana uses Dashami onset in daylight, or sunrise after a night onset", () => {
  const event={muhurtaRule:"navratri-parana"};
  const sunrise=date("2027-07-12T00:00:00Z"),sunset=date("2027-07-12T13:30:00Z");
  const tithiEnd=date("2027-07-13T06:00:00Z");
  const calculate=start=>getFestivalMuhurta(event,{sunrise,sunset,tithis:[{index:9,startTime:date(start),endTime:tithiEnd}]});
  assert.equal(calculate("2027-07-12T06:10:00Z").time.toISOString(),"2027-07-12T06:10:00.000Z");
  assert.equal(calculate("2027-07-11T20:00:00Z").time.toISOString(),sunrise.toISOString());
  assert.equal(calculate("2027-07-12T13:30:00Z").status,"unavailable");
  assert.equal(getFestivalMuhurta(event,{sunrise,sunset,tithis:[{index:24,startTime:sunrise,endTime:sunset}]}).status,"unavailable");
  assert.equal(getFestivalMuhurta(event,{sunrise,sunset}).status,"unavailable");
});
