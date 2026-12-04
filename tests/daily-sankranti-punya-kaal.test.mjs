import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {getShastriyaDetails} from "../panchang-shastriya-details.mjs";

const app=await readFile(new URL("../app.js",import.meta.url),"utf8");
const order=await readFile(new URL("../panchang-card-order.mjs",import.meta.url),"utf8");
const monthly=await readFile(new URL("../monthly-vrat-parv-widget.js",import.meta.url),"utf8");
const muhurta=await readFile(new URL("../festival-muhurta.js",import.meta.url),"utf8");

test("upcoming Sankranti card reads only the two nearby approved month catalogues",()=>{
  const start=app.indexOf("async function scheduleUpcomingSankrantiCard");
  const end=app.indexOf("function calculatePanchang()",start);
  assert.ok(start>=0&&end>start,"upcoming Sankranti scheduler must exist before Panchang calculation");
  const scheduler=app.slice(start,end);
  assert.match(app,/function dailySunRashiIndex\(p\)/);
  assert.match(scheduler,/sankrantiMonthKey\(dateString,0\)/);
  assert.match(scheduler,/sankrantiMonthKey\(dateString,1\)/);
  assert.match(scheduler,/Promise\.allSettled\(keys\.map\(loadSankrantiMonth\)\)/);
  assert.match(scheduler,/item\.reviewStatus==="approved"/);
  assert.match(scheduler,/(?:संक्रांति|संक्रान्ति|सङ्क्रान्ति)/);
  assert.match(scheduler,/button\.textContent="📖"/);
  assert.match(scheduler,/button\.setAttribute\("aria-label","पंचांग ज्ञान"\)/);
  assert.match(scheduler,/button\.title="पंचांग ज्ञान"/);
  assert.doesNotMatch(scheduler,/button\.textContent="📖 पंचांग ज्ञान"/);
  assert.match(scheduler,/event\.date===dateString\?"🌞 "\+event\.title:"🌞 आगामी संक्रान्ति"/);
  assert.match(scheduler,/data-ohd-card|dataset\.ohdCard/);
  assert.doesNotMatch(scheduler,/while\(right-left>|PanchangLibrary\.getPanchangam/);
  assert.match(app,/scheduleUpcomingSankrantiCard\(dateInput\.value,observer\)/);
});

test("Sankranti astronomical and punya-kaal calculations run only after the Panchang Gyan button is clicked",()=>{
  const start=app.indexOf("async function calculateSankrantiDetails");
  const end=app.indexOf("async function scheduleUpcomingSankrantiCard",start);
  assert.ok(start>=0&&end>start);
  const calculation=app.slice(start,end);
  assert.match(calculation,/PanchangLibrary\.getPanchangam/);
  assert.match(calculation,/getFestivalMuhurtaContext\(p,nextPanchang,noon,location,null,timeZone\)/);
  assert.match(calculation,/getFestivalMuhurta\(\{muhurtaRule:"sankranti-punya-kala"\},context\)/);
  assert.match(calculation,/प्रवेश करने वाली राशि/);
  assert.match(calculation,/addRow\("तुलसी-दल चयन","संक्रान्ति पर तुलसी न तोड़ें।"\)/);
  assert.match(calculation,/addRow\("बिल्वपत्र चयन","संक्रान्ति पर बिल्वपत्र न तोड़ें।"\)/);
  assert.match(calculation,/निर्णयसिन्धु, तृतीय परिच्छेद, तुलसीग्रहणम्/);
  assert.match(calculation,/लिङ्गपुराण से संबद्ध प्रचलित बिल्वपत्र-निषेध श्लोक/);
  assert.match(calculation,/resultData\.status!=="calculated"/);
  const scheduler=app.slice(end,app.indexOf("function calculatePanchang()",end));
  assert.match(scheduler,/brand\.textContent="OurHinduDharm"/);
  assert.match(scheduler,/brand\.setAttribute\("data-ohd-gyan-brand",""\)/);
  assert.match(scheduler,/heading\.append\(brand,title\)/);
  assert.match(scheduler,/header\.append\(heading,close\)/);
  assert.match(scheduler,/button\.addEventListener\("click"/);
  assert.match(scheduler,/calculateSankrantiDetails\(event,dateString,observer,selectedLocation,output,request\)/);
  assert.match(scheduler,/dialog\.showModal\(\)[\s\S]*calculateSankrantiDetails/);
});

test("upcoming Sankranti card is ordered and monthly page keeps its existing calculated display",()=>{
  assert.match(order,/"sankranti-upcoming"/);
  assert.match(monthly,/ruleIds=\["sankranti-punya-kala"\]/);
  assert.match(monthly,/findSankrantiMoment\(values,item,dateIso\)/);
  assert.match(monthly,/context\.sankrantiRashiIndex=getSankrantiRashiIndex\(item\)/);
  assert.match(monthly,/getFestivalMuhurta\(ruleItem,context\)/);
  assert.match(muhurta,/"sankranti-punya-kala"\(context\)/);
  assert.match(muhurta,/sankrantiType, ghatiDescription, ingressPeriod/);
  assert.match(muhurta,/विषुव संक्रान्ति/);
  assert.match(muhurta,/विष्णुपदी संक्रान्ति/);
  assert.match(muhurta,/षडशीति मुख संक्रान्ति/);
  assert.match(muhurta,/स्नान-दान का पुण्यकाल/);
  assert.match(muhurta,/महापुण्यकाल/);
});


test("Amavasya meat restriction states the source scope and its consecrated-meat qualification",()=>{
  const details=getShastriyaDetails("tithi","अमावस्या","कृष्ण पक्ष");
  assert.ok(details);
  const row=details.rows.find(([label])=>label==="आहार-वर्ज्यता");
  assert.ok(row);
  assert.match(row[1],/गृहस्थों के लिए अमावस्या को मांस अभक्ष्य है/);
  assert.match(row[1],/१\.२७\.३५/);
  assert.match(row[1],/अन्य दिनों के प्रोक्षित मांस का पृथक उल्लेख/);
  assert.ok(details.additionalSources.some(source=>/ब्रह्मवैवर्तपुराण/.test(source.label)));
});
