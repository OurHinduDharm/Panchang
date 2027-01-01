import test from "node:test";
import assert from "node:assert/strict";
import { getFestivalMuhurta } from "../festival-muhurta.js";

const at = iso => new Date(iso);
const day = {
  sunrise: at("2027-04-15T05:56:00+05:30"),
  sunset: at("2027-04-15T18:47:00+05:30"),
  nextSunrise: at("2027-04-16T05:55:00+05:30"),
  moonrise: at("2027-04-15T20:10:00+05:30")
};

test("Sankashti moonrise is shown only when Krishna Chaturthi prevails", () => {
  const event = { muhurtaRule: "sankashti-chaturthi-moonrise" };
  const valid = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 18, startTime: "2027-04-15T17:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(valid.status, "calculated");
  assert.equal(valid.time.getTime(), day.moonrise.getTime());
  const invalid = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 18, startTime: "2027-04-15T21:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(invalid.status, "reference");
  assert.equal(invalid.time.getTime(), day.moonrise.getTime());
  assert.match(invalid.note, /चंद्रोदय के बाद आरम्भ/);

  const endedBeforeMoonrise = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 18, startTime: "2027-04-15T17:00:00+05:30", endTime: "2027-04-15T20:00:00+05:30" }]
  });
  assert.equal(endedBeforeMoonrise.status, "reference");
  assert.equal(endedBeforeMoonrise.time.getTime(), day.moonrise.getTime());
  assert.match(endedBeforeMoonrise.note, /चंद्रोदय से पहले समाप्त/);
});

test("Pradosh muhurta is restricted to the local sunset window and Trayodashi", () => {
  const event = { muhurtaRule: "pradosh-kala" };
  const valid = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 12, startTime: "2027-04-15T18:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(valid.status, "calculated");
  assert.equal(valid.windows.length, 1);
  assert.equal(valid.windows[0].start.getTime(), day.sunset.getTime());
  assert.ok(valid.windows[0].end < day.nextSunrise);
  const invalid = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 12, startTime: "2027-04-15T21:30:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(invalid.status, "unavailable");
});

test("Vasant Panchami puja is clipped to Purvahna and Shukla Panchami", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "vasant-panchami-saraswati" }, {
    ...day,
    tithis: [{ index: 4, startTime: "2027-04-15T08:00:00+05:30", endTime: "2027-04-15T13:00:00+05:30" }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.toISOString(), at("2027-04-15T08:00:00+05:30").toISOString());
});

test("Ratha Saptami gives Arunodaya bath start and sunrise arghya", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "ratha-saptami-arunodaya" }, {
    ...day,
    tithis: [{ index: 6, startTime: "2027-04-15T00:00:00+05:30", endTime: "2027-04-15T12:00:00+05:30" }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.times.length, 2);
  assert.equal(result.times[0].time.getTime(), day.sunrise.getTime() - 96 * 60000);
  assert.equal(result.times[1].time.getTime(), day.sunrise.getTime());
});

test("Rama Navami puja is restricted to Madhyahna and Navami overlap", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "ram-navami-madhyahna" }, {
    ...day,
    tithis: [{ index: 8, startTime: "2027-04-15T11:00:00+05:30", endTime: "2027-04-15T14:00:00+05:30" }]
  });
  assert.equal(result.status, "calculated");
  assert.ok(result.windows[0].start >= day.sunrise);
  assert.ok(result.windows[0].end <= day.sunset);
});

test("Janmashtami Nishita puja requires Krishna Ashtami overlap", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "janmashtami-nishita" }, {
    ...day,
    tithis: [{ index: 22, startTime: "2027-04-15T22:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.ok(result.windows[0].start < result.windows[0].end);
});

test("Raksha Bandhan excludes Bhadra and preserves an early Purnima window", () => {
  const result = getFestivalMuhurta({ muhurtaRule: "raksha-bandhan-thread" }, {
    ...day,
    tithis: [{ index: 14, startTime: "2027-04-14T10:00:00+05:30", endTime: "2027-04-15T09:00:00+05:30" }],
    karanas: [{ name: "Vishti", startTime: "2027-04-15T02:00:00+05:30", endTime: "2027-04-15T04:00:00+05:30" }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.getTime(), day.sunrise.getTime());
  assert.equal(result.windows[0].end.toISOString(), at("2027-04-15T09:00:00+05:30").toISOString());
});

test("Raksha Bandhan falls back to the Bhadra-free Pradosh interval", () => {
  const bhadraEnd = at("2027-04-15T19:30:00+05:30");
  const result = getFestivalMuhurta({ muhurtaRule: "raksha-bandhan-thread" }, {
    ...day,
    tithis: [{ index: 14, startTime: "2027-04-15T00:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }],
    karanas: [{ name: "Vishti", startTime: "2027-04-15T13:00:00+05:30", endTime: bhadraEnd }]
  });
  assert.equal(result.status, "calculated");
  assert.equal(result.windows.length, 1);
  assert.equal(result.windows[0].start.getTime(), bhadraEnd.getTime());
  assert.ok(result.windows[0].end > result.windows[0].start);
});

test("Raksha Bandhan allows verified post-Bhadra night only in the short next-sunrise case", () => {
  // Synthetic local sunrise/sunset; reference tithi and Bhadra-end
  // times are the owner's Pithoragarh 2031/2032 screenshot witnesses.
  for (const [date,next,onset,finish,bhadraEnd] of [
    ["2031-08-02","2031-08-03","11:03","07:14","21:09"],
    ["2032-08-20","2032-08-21","11:12","07:16","21:14"]
  ]) {
    const time=(d,t)=>d+"T"+t+":00+05:30";
    const start=time(date,onset),end=time(next,finish),boundary=time(date,bhadraEnd);
    const context={sunrise:time(date,"05:40"),sunset:time(date,"18:50"),nextSunrise:time(next,"05:40"),
      timeZone:"Asia/Kolkata",tithis:[{index:14,startTime:start,endTime:end}],
      karanas:[{name:"Vishti",startTime:start,endTime:boundary},{name:"Bava",startTime:boundary,endTime:end}]};
    const run=changes=>getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{...context,...changes});
    const result=run({});
    assert.equal(result.status,"calculated");
    assert.equal(result.windows.length,1);
    assert.equal(result.windows[0].start.getTime(),Date.parse(boundary));
    assert.equal(result.windows[0].end.getTime(),Date.parse(context.nextSunrise));
    assert.match(result.windows[0].label,/रात्रिकाल/);
    assert.doesNotMatch(result.windows[0].label,/प्रदोष/);
    assert.equal(run({karanas:[context.karanas[0]]}).status,"unavailable");
    assert.equal(run({karanas:[context.karanas[0],{...context.karanas[1],startTime:time(date,"22:00")}]}).status,"unavailable");
    assert.equal(run({tithis:[{index:14,startTime:start,endTime:time(next,"09:30")}]}).status,"unavailable");
  }
});

test("Govatsa Dwadashi Pradosh window requires Kartika Krishna Dwadashi", () => {
  const event = { muhurtaRule: "govatsa-dwadashi-pradosh-kala" };
  const valid = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 11, startTime: "2027-04-15T17:00:00+05:30", endTime: "2027-04-16T03:00:00+05:30" }]
  });
  assert.equal(valid.status, "calculated");
  assert.equal(valid.label, "गोवत्स द्वादशी — प्रदोषकाल");
  assert.equal(valid.windows.length, 1);
  assert.equal(valid.windows[0].start.getTime(), day.sunset.getTime());
  assert.ok(valid.windows[0].end < day.nextSunrise);
  assert.match(valid.windows[0].note, /द्वादशी/);
  assert.match(valid.note, /गाय और बछड़े/);

  const wrongTithi = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 12, startTime: "2027-04-15T18:00:00+05:30", endTime: "2027-04-16T02:00:00+05:30" }]
  });
  assert.equal(wrongTithi.status, "unavailable");

  const noPradoshOverlap = getFestivalMuhurta(event, {
    ...day,
    tithis: [{ index: 11, startTime: "2027-04-15T21:30:00+05:30", endTime: "2027-04-16T03:00:00+05:30" }]
  });
  assert.equal(noPradoshOverlap.status, "unavailable");
});


test("Raksha Bandhan does not present a sunrise-clipped Vishti as the true Bhadra start", () => {
  const sunrise="2035-08-18T05:39:00+05:30",sunset="2035-08-18T18:46:00+05:30";
  const nextSunrise="2035-08-19T05:39:00+05:30",bhadraEnd="2035-08-18T17:52:00+05:30";
  const result=getFestivalMuhurta({muhurtaRule:"raksha-bandhan-thread"},{
    sunrise,sunset,nextSunrise,timeZone:"Asia/Kolkata",
    tithis:[{index:14,startTime:sunrise,endTime:nextSunrise}],
    karanas:[{name:"विष्टि",startTime:sunrise,endTime:bhadraEnd},
             {name:"बव",startTime:bhadraEnd,endTime:nextSunrise}]
  });
  assert.equal(result.status,"calculated");
  assert.equal(result.windows[0].start.toISOString(),new Date(sunset).toISOString());
  assert.match(result.note,/सूर्योदय पर भद्रा है/);
  assert.doesNotMatch(result.note,/05:39/);
});

test("future Pradosha shows only the declared paksha's actual overlap", () => {
  const event = { date: "2027-04-15", hinduTithi: "कृष्ण त्रयोदशी", muhurtaRule: "pradosh-trayodashi-overlap" };
  const candidate = { index: 27, name: "त्रयोदशी", startTime: "2027-04-15T17:00:00+05:30", endTime: "2027-04-15T19:09:00+05:30" };
  const calculate = (row, e = event) => getFestivalMuhurta(e, { ...day, tithis: [row] });
  const result = calculate(candidate);
  assert.equal(result.status, "calculated");
  assert.equal(result.windows[0].start.getTime(), day.sunset.getTime());
  assert.equal(result.windows[0].end.toISOString(), at(candidate.endTime).toISOString());
  assert.equal(calculate({ ...candidate, index: 12 }).status, "unavailable");
  assert.equal(calculate({ ...candidate, index: undefined }).status, "unavailable");
  assert.equal(calculate(candidate, { ...event, hinduTithi: "" }).status, "unavailable");
  assert.equal(calculate({ ...candidate, endTime: day.sunset }).status, "unavailable");
});
