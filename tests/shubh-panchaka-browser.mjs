import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";
// Serve real checkout modules and pinned npm dependencies; no CDN availability
// assumed. This verifies rendering, not the live CDN or source certification.
const root=resolve("."),origin="https://muhurta.test",astronomyUrl="https://esm.sh/astronomy-engine@2.1.19";
const bundle=await build({
 stdin:{contents:'import {getPanchangam as realPanchangam} from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export function getPanchangam(...args){const p=realPanchangam(...args); const date=args[0].toISOString().slice(0,10), mode=globalThis.__ohdWrongOverviewSunrise; if(mode && ["2027-06-21","2027-06-22"].includes(date) && (mode==="all" || args[0].getUTCHours()===6)) return {...p,sunrise:new Date(+new Date(p.sunrise)-86400000)}; return p;} export {getAyanamsa} from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js"; export {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js"; export {Observer} from "astronomy-engine";',resolveDir:root},
 bundle:true,write:false,platform:"browser",format:"esm",
 banner:{js:'import * as sharedAstronomy from "https://esm.sh/astronomy-engine@2.1.19"; const require = name => { if(name === "https://esm.sh/astronomy-engine@2.1.19") return sharedAstronomy; throw new Error("Unexpected require: "+name); };'},
 plugins:[{name:"shared-observer",setup(b){b.onResolve({filter:/^astronomy-engine$/},()=>({path:astronomyUrl,external:true}))}}]
});
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:360,height:800},timezoneId:"Asia/Kolkata"});
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());
  const headers={"Access-Control-Allow-Origin":"*"};
  if(u.href==="https://esm.sh/@ishubhamx/panchangam-js@3.0.0")return route.fulfill({headers,contentType:"text/javascript",body:bundle.outputFiles[0].text});
  const pathname=u.href===astronomyUrl?"/node_modules/astronomy-engine/esm/astronomy.js":u.origin===origin?u.pathname:null;
  if(!pathname)return route.abort();
  const f=resolve(root,"."+pathname);
  if(!f.startsWith(root+sep))return route.abort();
  try{return route.fulfill({headers,contentType:extname(f)===".html"?"text/html":extname(f)===".json"?"application/json":"text/javascript",body:await readFile(f)})}
  catch{return route.fulfill({status:404})}
 });

 await page.clock.setFixedTime(new Date("2026-12-14T06:00:00+05:30"));
 await page.goto(origin+"/shubh-muhurat.html");
 await page.locator("#selected").getByText(/पिथौरागढ़/).waitFor();
 // The range form shares a date input owned by a separate form. Validate it before computing.
 for(const invalid of ["","2041-01-01"]){
  await page.locator("#date").fill(invalid);
  await page.locator("#range-form button[type=submit]").click();
  await page.locator("#search-status").getByText("2026 से 2040 के बीच मान्य दिनांक चुनें।",{exact:true}).waitFor();
  assert.equal(await page.locator("#search-result").textContent(),"");
  assert.equal(await page.locator("#search-cancel").isVisible(),false);
 }
 await page.locator("#date").fill("2027-06-21");
 // Cancel while the first lazy engine import is blocked. A cancellation
 // must be visible immediately and must not be overwritten on import completion.
 const engineUrl=origin+"/muhurta-engine/index.mjs";
 let releaseEngine;
 const engineGate=new Promise(resolve=>{releaseEngine=resolve});
 const holdEngine=async route=>{await engineGate;await route.fallback()};
 await page.route(engineUrl,holdEngine);
 try{
  const pendingRequest=page.waitForRequest(engineUrl);
  await page.locator("#search-mode").selectOption("day");
  await page.locator("#range-form button[type=submit]").click();
  await pendingRequest;
  await page.locator("#search-cancel").click();
  await page.locator("#search-status").getByText("खोज रोक दी गई।",{exact:true}).waitFor({timeout:5000});
  assert.equal(await page.locator("#search-cancel").isVisible(),false);
  assert.equal(await page.locator("#search-result").textContent(),"");
 }finally{releaseEngine();await page.unroute(engineUrl,holdEngine)}
 // A fresh search must work after the cancelled import finishes.
 await page.locator("#range-form button[type=submit]").click();
 await page.locator("#search-status").getByText(/1 दिन जाँचे/).waitFor({timeout:60000});
 assert.equal(await page.locator("#search-cancel").isVisible(),false);
 // Clear the search so date-navigation tests start from their original state.
 await page.locator("#search-mode").selectOption("week");
 assert.equal(await page.locator("#daily-overview").getAttribute("open"),null);
 assert.equal(await page.locator("#muhurta-categories button").count(),2);
 assert.equal(await page.locator("#search-activity").inputValue(),"homa");
 await page.getByRole("button",{name:"व्यापार एवं क्रय-विक्रय",exact:true}).click();
 assert.equal(await page.locator("#search-activity").inputValue(),"buy");
 await page.getByRole("button",{name:"पूजा एवं साधना",exact:true}).click();
 assert.equal(await page.locator("#search-activity").inputValue(),"homa");
 await page.locator("#daily-overview summary").click();
 await page.locator("#run").click();
 await page.locator("#panchaka-result .panchaka-clear").first().waitFor();
 const panchakaGyan=page.getByRole("button",{name:"OurHinduDharm — पंचक-रहित मुहूर्त ज्ञान पढ़ें"});
 await panchakaGyan.waitFor();
 assert.match(await panchakaGyan.innerText(),/📖[\s\S]*OurHinduDharm/);
 await panchakaGyan.click();
 const panchakaDialog=page.locator("dialog.punya-gyan-dialog");
 await panchakaDialog.waitFor({state:"visible"});
 for(const phrase of ["एके मृत्युर्द्वयोर्वह्निश्चतुर्थे राजपञ्चकम्","मुहूर्तचिन्तामणि","चार-अंग गणना"])assert.ok((await panchakaDialog.innerText()).includes(phrase),phrase);
 await panchakaDialog.getByRole("button",{name:"बंद करें"}).click();
 await panchakaDialog.waitFor({state:"detached"});
 assert.equal(await panchakaGyan.evaluate(el=>document.activeElement===el),true);
 for(const text of ["दैनिक शुभ-अशुभ काल","दिन के चौघड़िया","रात्रि के चौघड़िया","दिशाशूल","नक्षत्रशूल"])assert.equal(await page.locator("#result").getByText(text,{exact:true}).count(),0);
 assert.equal(await page.getByRole("link",{name:"दैनिक पंचांग — चौघड़िया, राहुकाल एवं दिशाशूल देखें"}).count(),1);
 const rows=await page.locator("#panchaka-result .panchaka-row").evaluateAll(nodes=>nodes.map(n=>({start:+n.dataset.start,end:+n.dataset.end,remainder:+n.dataset.remainder,clear:n.dataset.clear==="true"})));
 rows.sort((a,b)=>a.start-b.start);
 assert.ok(rows.length>=12);
 assert.equal(await page.locator("#panchaka-result").getByText(/^अवधि:/).count(),rows.length);
 const homa=page.locator("#homa-result");
 await homa.getByText("काम्य हवन के मुहूर्त",{exact:true}).waitFor();
 await homa.getByText("गणना का आधार और समय-विभाजन",{exact:true}).click();
 await homa.locator(".panchaka-row").first().waitFor();
 assert.ok(await homa.getByText(/अनुकूल समय:|इस दिन दोनों नियमों से अनुकूल समय नहीं मिला/).count());
 const hs=await homa.locator(".panchaka-row").evaluateAll(nodes=>nodes.map(n=>({start:+n.dataset.start,end:+n.dataset.end})));
 assert.equal(hs[0].start,rows[0].start);assert.equal(hs.at(-1).end,rows.at(-1).end);
 for(let i=1;i<hs.length;i++)assert.equal(hs[i].start,hs[i-1].end);
 const tt=page.locator("#trade-result");
 await tt.waitFor();
 // The daily overview must recover a stale noon sunrise for both civil days,
 // without silently accepting stale data when all anchors are wrong.
 const overviewSnapshot=async()=>page.locator("#panchaka-result .panchaka-row, #homa-result .panchaka-row").evaluateAll(nodes=>nodes.map(n=>({...n.dataset,text:n.textContent})));
 const baseline=await overviewSnapshot();
 await page.evaluate(()=>{globalThis.__ohdWrongOverviewSunrise="noon"});
 await page.locator("#run").click();
 await tt.waitFor();
 assert.deepEqual(await overviewSnapshot(),baseline,"same-day recovery must preserve the exact interval results");
 await page.evaluate(()=>{globalThis.__ohdWrongOverviewSunrise="all"});
 await page.locator("#run").click();
 await tt.waitFor();
 assert.equal((await overviewSnapshot()).length,0);
 assert.match(await page.locator("#panchaka-result").textContent(),/सम्पूर्ण पंचक समय उपलब्ध नहीं/);
 assert.match(await page.locator("#homa-result").textContent(),/हवन मुहूर्त की गणना उपलब्ध नहीं/);
 await page.evaluate(()=>{globalThis.__ohdWrongOverviewSunrise=null});
 await page.locator("#run").click();
 await tt.waitFor();
 assert.deepEqual(await overviewSnapshot(),baseline);
 assert.equal(await page.locator("#travel-direction").count(),0);
 await tt.getByText("वस्तु क्रय मुहूर्त",{exact:true}).waitFor();
 assert.ok(await tt.getByText(/क्रय —|विहित क्रय समय नहीं मिला|क्रय मुहूर्त की गणना उपलब्ध नहीं|भद्रा-निवास के शास्त्रीय मतभेद/).count()>0);
 await page.locator("#search-mode").selectOption("week");
 await page.locator("#range-form button[type=submit]").click();
 await page.locator("#search-status").getByText("7 दिन जाँचे",{exact:true}).waitFor({timeout:60000});
 assert.ok(await page.locator("#search-result p").count()>0);
 if(await page.locator("#search-result .result-day").count()){
  assert.ok(await page.locator("#search-result .result-day").count()<=7);
  assert.equal(await page.locator("#search-result .result-heading").textContent(),"काम्य हवन");
  assert.ok(await page.locator("#search-result .result-slot small").count()>0);
 }
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByRole("button",{name:"व्यापार एवं क्रय-विक्रय",exact:true}).click();
 assert.equal(await page.locator("#search-result p").count(),0);
 assert.equal(await page.locator("#search-activity").inputValue(),"buy");
 for(let i=0;i<rows.length;i++){
  const r=rows[i];assert.equal(r.clear,[0,3,5,7].includes(r.remainder));
  assert.ok(r.end>r.start);if(i)assert.equal(r.start,rows[i-1].end);
 }
 assert.ok(rows.at(-1).end-rows[0].start>23*3600000);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 // Actual purchase day: a source dispute is not a technical failure or a no-match day.
 await page.locator("#search-mode").selectOption("day");
 await page.locator("#range-form button[type=submit]").click();
 await page.locator("#search-status").getByText(/1 दिन जाँचे.*1 दिन अनुपलब्ध/).waitFor({timeout:60000});
 assert.equal(await page.locator("#search-result .result-slot").count(),0);
 assert.match(await page.locator("#search-result").textContent(),/चयनित दिन का पूर्ण परिणाम उपलब्ध नहीं/);
 assert.doesNotMatch(await page.locator("#search-result").textContent(),/निकटतम समय निश्चित नहीं/);
 const dispute=page.locator("#bhadra-unresolved-days");
 await dispute.locator("summary").click();
 assert.match(await dispute.innerText(),/भद्रा-निवास का शास्त्रीय मतभेद/);
 assert.match(await dispute.innerText(),/21 जून 2027/);
 assert.match(await page.locator("#trade-result").textContent(),/भद्रा-निवास के शास्त्रीय मतभेद/);
 // A week may retain later valid slots while explicitly marking source-disputed days.
 await page.locator("#search-mode").selectOption("week");
 await page.locator("#range-form button[type=submit]").click();
 await page.locator("#search-status").getByText(/7 दिन जाँचे/).waitFor({timeout:60000});
 assert.ok(await page.locator("#search-result .result-slot").count()>0);
 assert.ok(await page.locator("#bhadra-unresolved-days").count()>0);
 // Independent panels: running either must preserve the other's results.
 await page.locator("#date").fill("2027-06-23");
 await page.locator("#trade-result").waitFor({timeout:60000});
 await page.locator("#search-mode").selectOption("day");
 await page.locator("#range-form button[type=submit]").click();
 await page.locator("#search-status").getByText(/1 दिन जाँचे/).waitFor({timeout:60000});
 const oldRange=await page.locator("#search-result").textContent();
 assert.ok(oldRange.length>0);
 assert.ok(await page.locator("#search-result .result-slot").count()>0,"fixture must have a real favorable purchase interval");
 await page.locator("#run").click();
 await page.locator("#trade-result").waitFor({timeout:60000});
 assert.equal(await page.locator("#search-result").textContent(),oldRange,"daily overview must not erase the range result");
 // Date changes refresh BOTH open single-day results, not just the range.
 await page.locator("#day-next").click();
 assert.equal(await page.locator("#date").inputValue(),"2027-06-24");
 await page.locator("#search-status").getByText(/24.*2027.*1 दिन जाँचे/).waitFor({timeout:60000});
 await page.locator("#trade-result").waitFor({timeout:60000});
 assert.ok(await page.locator("#search-result .result-slot").count()>0);
 assert.notEqual(await page.locator("#search-result").textContent(),oldRange);
 assert.match(await page.locator("#status").textContent(),/24.*2027/);
 const bothRows=await page.locator("#panchaka-result .panchaka-row").evaluateAll(nodes=>nodes.map(n=>+n.dataset.start));
 assert.ok(bothRows.length>0&&Math.min(...bothRows)>=Date.parse("2027-06-24T00:00:00+05:30")&&Math.min(...bothRows)<Date.parse("2027-06-25T00:00:00+05:30"));
 await page.locator("#date").fill("");
 assert.equal(await page.locator("#search-result").textContent(),"");
 assert.equal(await page.locator("#result").textContent(),"");
 // Restore an open daily overview before checking the upper year boundary.
 await page.locator("#date").fill("2027-06-24");
 await page.locator("#run").click();
 await page.locator("#trade-result").waitFor({timeout:60000});
 // A previously open daily overview recalculates on date navigation.
 await page.locator("#date").fill("2040-12-31");
 await page.locator("#panchaka-result .panchaka-clear").first().waitFor();
 assert.match(await page.locator("#status").textContent(),/31.*2040/);
 const nextRows=await page.locator("#panchaka-result .panchaka-row").evaluateAll(nodes=>nodes.map(n=>+n.dataset.start));
 assert.ok(nextRows.length>0&&Math.min(...nextRows)>=Date.parse("2040-12-31T00:00:00+05:30"));
 assert.equal(await page.locator("#day-next").isDisabled(),true);
 await page.locator("#day-prev").click();
 await page.locator("#panchaka-result .panchaka-clear").first().waitFor();
 assert.equal(await page.locator("#date").inputValue(),"2040-12-30");
 const previousRows=await page.locator("#panchaka-result .panchaka-row").evaluateAll(nodes=>nodes.map(n=>+n.dataset.start));
 assert.ok(previousRows.length>0&&Math.min(...previousRows)>=Date.parse("2040-12-30T00:00:00+05:30")&&Math.min(...previousRows)<Date.parse("2040-12-31T00:00:00+05:30"));
 assert.ok(await page.locator("#mahapata-panel").isVisible());
}finally{await browser.close()}
