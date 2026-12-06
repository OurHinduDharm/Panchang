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
