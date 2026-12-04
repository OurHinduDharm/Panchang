import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
const order=await readFile(new URL("../panchang-card-order.mjs",import.meta.url),"utf8");
const monthly=await readFile(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
const muhurta=await readFile(new URL("../festival-muhurta.js",import.meta.url),"utf8");

test("daily Sankranti card reuses the shared Sankranti punya-kaal rule",()=>{
  const start=app.indexOf("async function scheduleDailySankrantiPunyaKaal");
  const end=app.indexOf("function calculatePanchang()",start);
  assert.ok(start>=0&&end>start,"daily Sankranti scheduler must exist before Panchang calculation");
  const scheduler=app.slice(start,end);
  assert.match(scheduler,/getFestivalMuhurtaContext\(p,nextPanchang,selectedNoon,selectedLocation,null,timeZone\)/);
  assert.match(scheduler,/getFestivalMuhurta\(\{muhurtaRule:"sankranti-punya-kala"\},context\)/);
  assert.match(scheduler,/getIsoDateInTimeZone\(ingress,timeZone\)!==dateString/);
  assert.match(scheduler,/resultData\.status!=="calculated"/);
  assert.match(scheduler,/card\.dataset\.ohdCard/);
  assert.match(app,/scheduleDailySankrantiPunyaKaal\(dateInput\.value,p,previousPanchang,nextPanchang,observer\)/);
});

test("daily Sankranti card is ordered and monthly page keeps its existing calculated display",()=>{
  assert.match(order,/"sankranti-punya-kaal"/);
  assert.match(monthly,/ruleIds=\["sankranti-punya-kala"\]/);
  assert.match(monthly,/findSankrantiMoment\(values,item,dateIso\)/);
  assert.match(monthly,/context\.sankrantiRashiIndex=getSankrantiRashiIndex\(item\)/);
  assert.match(monthly,/getFestivalMuhurta\(ruleItem,context\)/);
  assert.match(muhurta,/"sankranti-punya-kala"\(context\)/);
  assert.match(muhurta,/स्नान-दान का पुण्यकाल/);
  assert.match(muhurta,/महापुण्यकाल/);
});
