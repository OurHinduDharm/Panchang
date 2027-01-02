import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {validPanchangDate as isValidIsoDate} from "../panchang-event-links.mjs";
import {addIsoCalendarDays} from "../location-timezone.mjs";

const source = readFileSync(process.env.PANCHANG_APP_FIXTURE || new URL("../app.js", import.meta.url), "utf8");

test("date navigation resets Sankalp date choices but same-day Today preserves them", () => {
  const heading = source.indexOf("   DATE EVENTS");
  const start = source.indexOf("*/", heading) + 2;
  const end = source.indexOf("/* =========================================================\n   GPS with reverse geocoding for state/city", start);
  assert.ok(heading >= 0 && end > start);
  for (const [action, date, startingDate, preserve] of [
    ["change", "2030-02-15", "2030-02-01", false],
    ["today", "2030-02-10", "2030-02-01", false],
    ["previousDay", "2030-01-31", "2030-02-01", false],
    ["nextDay", "2030-02-02", "2030-02-01", false],
    ["previousDay", "2030-02-09", "", false],
    ["nextDay", "2030-02-11", "", false],
    ["today", "2030-02-10", "2030-02-10", true]
  ]) {
    const events = [];
    const sankalpState = {sandhyaManualOverride:true, includeNightPrahar:true};
    const dateInput = {value:startingDate, addEventListener(type, callback){this[type] = callback;}};
    const window = {};
    vm.runInNewContext(source.slice(start,end), {dateInput, window, sankalpState, isValidIsoDate, addIsoCalendarDays,
      todayString: () => "2030-02-10",
      syncDateToUrl: () => events.push(["url",dateInput.value]),
      calculatePanchang: () => events.push(["calculate",dateInput.value,sankalpState.sandhyaManualOverride,sankalpState.includeNightPrahar])});
    if(action === "change") {
      dateInput.value = date;
      dateInput.change();
    } else window[action]();
    assert.deepEqual(events, [["url",date],["calculate",date,preserve,preserve]], action);
  }
});

test("a late saved city respects a newly chosen date and Today follows the new local day", async () => {
  const dateInput={value:"2030-02-10",addEventListener(type,fn){this[type]=fn;}};
  const window={location:{href:"https://calendar.test/panchang?m=1"}};
  let finish,localDay="2030-02-10";
  const draw=[];
  const sandbox={window,dateInput,URL,isValidIsoDate,addIsoCalendarDays,sankalpState:{},selectedCity:{},
    followLocationToday:true,gpsRequest:0,selectedLocation:{},requestedDate:null,
    todayString:()=>localDay,restorePublicCity:()=>new Promise(resolve=>{finish=resolve;}),
    publishSelectedLocation:()=>{localDay="2030-02-11";},calculatePanchang:()=>draw.push(dateInput.value)};
  window.history={replaceState(state,title,path){window.location.href=new URL(path,window.location.href).href;}};
  const body=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
  vm.runInNewContext([
    body("function syncDateToUrl()", "const locationParams"),
    body("function updateTodayForLocation()", "const sharedLocationKeys"),
    body("function refreshPanchangForDate(", "/* ========================================================="),
    body("async function initializePanchang()", 'document.addEventListener("visibilitychange"')
  ].join("\n"),sandbox);
  const loading=sandbox.initializePanchang();
  dateInput.value="2030-02-15";
  dateInput.change();
  finish({name:"वाराणसी"});
  await loading;
  assert.deepEqual(draw,["2030-02-15","2030-02-15"]);
  assert.equal(new URL(window.location.href).searchParams.get("date"),dateInput.value);
  window.today();
  localDay="2030-02-12";
  sandbox.updateTodayForLocation();
  assert.equal(dateInput.value,localDay);
  assert.equal(new URL(window.location.href).searchParams.get("date"),localDay);
  assert.equal(new URL(window.location.href).searchParams.get("m"),"1");
});


test("GPS timezone failure clears observer and spinner; a later successful GPS selection recovers", async () => {
  const start=source.indexOf("window.useMyLocation = function(){");
  const end=source.indexOf("/* =========================================================",start);
  assert.ok(start>=0&&end>start);
  let callback,fail=true,draws=0,published={name:"old city"};
  let displayed="";
  const result={
    set innerHTML(value){displayed=value;},
    set textContent(value){displayed=value;}
  };
  const context={window:{},navigator:{geolocation:{getCurrentPosition(success){callback=success;}}},
    gpsRequest:0,gpsLocationPending:false,result,selectedCity:{style:{}},selectedLocation:{name:"old city"},
    publicCityShareAllowed:true,fetch:async()=>({ok:false}),clearEventLocation:()=>{},
    resolveLocationTimeZone:loc=>{if(fail)throw Error("timezone unavailable");loc.timeZone="Asia/Kolkata";},
    publishSelectedLocation:()=>{published=context.selectedLocation;return published;},
    updateTodayForLocation:()=>{},stopLiveTimePeriods:()=>{},cancelSpecialPunyaKaalWork:()=>{},calculatePanchang:()=>draws++,console:{warn(){}}};
  vm.runInNewContext(source.slice(start,end),context);
  context.window.useMyLocation();
  assert.match(displayed,/स्थिति ली जा रही/);
  assert.equal(context.gpsLocationPending,true);
  assert.equal(context.window.__ohdPanchangLocation,null);
  await callback({coords:{latitude:29.58,longitude:80.21}});
  assert.equal(context.gpsLocationPending,false);
  assert.equal(context.selectedLocation,null);
  assert.equal(published,null);
  assert.match(displayed,/स्थान की गणना उपलब्ध नहीं/);
  assert.equal(draws,0);
  fail=false;
  context.window.useMyLocation();
  await callback({coords:{latitude:29.58,longitude:80.21}});
  assert.equal(published.timeZone,"Asia/Kolkata");
  assert.equal(draws,1);
});
