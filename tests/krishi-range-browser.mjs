import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";
// Serve real checkout modules and pinned npm dependencies; no CDN availability
// assumed. This verifies rendering, not the live CDN or source certification.
const root=resolve("."),origin="https://krishi.test",astronomyUrl="https://esm.sh/astronomy-engine@2.1.19";
const bundle=await build({
 stdin:{contents:'export {getPanchangam} from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export {getAyanamsa} from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js"; export {Observer} from "astronomy-engine";',resolveDir:root},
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
 await page.goto(origin+"/krishi-panchang.html");
 await page.locator("#selected").getByText(/पिथौरागढ़/).waitFor();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 const karanaLabels=await page.evaluate(async()=>{
  const m=await import("/krishi-panchang-labels.mjs");
  return [m.karanaName(6),m.karanaName(55),m.karanaName(56),m.karanaName(59)];
 });
 assert.deepEqual(karanaLabels,["विष्टि (भद्रा)","विष्टि (भद्रा)","शकुनि","किंस्तुघ्न"]);
 await page.locator("#day-next").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-15");
 assert.match(await page.locator("#selected-date").textContent(),/15.*2026/);
 await page.locator("#day-prev").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 await page.locator("#date").fill("2026-01-01");
 assert.equal(await page.locator("#day-prev").isDisabled(),true);
 await page.locator("#date").fill("2040-12-31");
 assert.equal(await page.locator("#day-next").isDisabled(),true);
 await page.locator("#day-today").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const guide=await readFile(resolve(root,"docs/krishi-panchang-blogger-snippet.html"),"utf8");
 assert.match(guide,/<h3>कणमर्दन \(मड़ाई\)<\/h3>/);
 assert.match(guide,/<h3>कृषि-पाराशर 132 — पकी फसल की कटाई<\/h3>/);
 await page.locator("#date").fill("2027-06-22"); // Tuesday, explicit seed prohibition.
 await page.locator("#search-kind").selectOption("activity");
 await page.locator("#activity").selectOption("seedSowing");
 await page.locator("#run").click();
 await page.locator("#result").getByText(/ग्रंथ में स्पष्ट निषिद्ध काल/).waitFor();
 assert.ok(await page.locator("#result").getByText(/0 अनुकूल अंतराल/).count()>0);
 assert.equal(await page.locator("#result").getByText(/गणना उपलब्ध नहीं —/).count(),0);
 assert.match(await page.locator("#result").textContent(),/अग्निपुराण के अनुसार/);
 assert.doesNotMatch(await page.locator("#result").textContent(),/मुहूर्तचिन्तामणि के अनुसार|कृषि-पाराशर के अनुसार/);
 await page.locator("#day-next").click();
 assert.equal(await page.locator("#result section").count(),0);
 await page.locator("#day-prev").click();
 await page.locator("#mode").selectOption("month");
 await page.locator("#run").click();
 await page.locator("#result").getByText(/30 दिन जाँचे/).waitFor();
 assert.ok(await page.locator("#result .result-row").count()>0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator("#activity").selectOption("ploughing");
 assert.equal(await page.locator("#result section").count(),0);
 await page.locator("#mode").selectOption("week");
 await page.locator("#run").click();
 await page.locator("#result").getByText(/7 दिन जाँचे/).waitFor();
 assert.match(await page.locator("#result").textContent(),/अग्निपुराण के अनुसार/);
 assert.doesNotMatch(await page.locator("#result").textContent(),/कृषि-पाराशर के अनुसार/);
 assert.equal(await page.locator("#result").getByText(/गणना उपलब्ध नहीं —/).count(),0);
 await page.locator("#mode").selectOption("custom");
 assert.equal(await page.locator("#date").isVisible(),false);
 assert.equal(await page.locator("#day-next").isVisible(),false);
 await page.locator("#from").fill("2027-06-01");
 await page.locator("#to").fill("2027-06-30");
 await page.locator("#activity").selectOption("transplanting");
 await page.locator("#run").click();
 await page.locator("#result").getByText("मुहूर्तचिन्तामणि के अनुसार",{exact:true}).waitFor();
 await page.locator("#result").getByText(/30 दिन जाँचे/).waitFor();
 const categories=[
  ["treePlanting","बृहत्संहिता के अनुसार","54.31"],
  ["harvest","मुहूर्तचिन्तामणि के अनुसार","2.31"],
  ["threshing","मुहूर्तचिन्तामणि के अनुसार","2.32"],
  ["storage","मुहूर्तचिन्तामणि के अनुसार","2.33"]
 ];
 for(const [id,source,proof] of categories){
  await page.locator("#activity").selectOption(id);
  await page.locator("#mode").selectOption("month");
  await page.locator("#date").fill("2027-06-21");
  await page.locator("#run").click();
  await page.locator("#result").getByText(source,{exact:true}).waitFor();
  await page.locator("#result").getByText(/30 दिन जाँचे/).first().waitFor();
  assert.ok((await page.locator("#result .muted").allTextContents()).join(" ").includes(proof));
  if(id==="harvest"){
   await page.locator("#result").getByText("कृषि-पाराशर के अनुसार",{exact:true}).waitFor();
   assert.match(await page.locator("#result").textContent(),/श्लोक 132 में दिए 11 नक्षत्रों का समय-संकेत/);
  }
  if(id==="treePlanting"){
   const results=page.locator("#result .card").nth(1),rows=results.locator(".result-row"),more=results.locator(".result-more");
   const total=Number((await results.locator("p").nth(1).textContent()).match(/^([0-9]+) अनुकूल अंतराल/)[1]);
   const groups=results.locator(".result-day");
   assert.equal(await groups.count(),12);
   assert.ok(await more.isVisible(),"Monthly tree planting fixture must exercise pagination");
   assert.ok(await rows.count()>=12);
   assert.equal(await groups.locator("h3.result-date").count(),await groups.count());
   assert.equal(await rows.locator(".result-date").count(),0);
   const first=await rows.first().textContent();
   while(await more.isVisible())await more.click();
   assert.equal(await rows.count(),total);
   const dates=await groups.evaluateAll(nodes=>nodes.map(n=>n.dataset.date));
   assert.equal(new Set(dates).size,dates.length);
   assert.ok(dates.length>12);
   assert.equal(await groups.locator("h3.result-date").count(),dates.length);
   assert.equal(await rows.locator(".result-date").count(),0);
   assert.equal(await rows.first().textContent(),first);
   assert.equal(await more.isVisible(),false);
  }
  assert.equal(await page.locator("#result").getByText(/गणना उपलब्ध नहीं —/).count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.match(await page.locator("#krishi-shabdavali").textContent(),/मुष्टिग्रहण/);
 await page.locator("#activity").selectOption("mushtiGathering");
 assert.equal(await page.locator("#mode option[value=next]").isDisabled(),true);
 await page.locator("#run").click();
 await page.locator("#result").getByText(/व्यतीपाते च भाद्रे च रिक्तायां वैधृतौ/).waitFor();
 assert.match(await page.locator("#result").textContent(),/यह श्लोक केवल वर्जित समय बताता है/);
 assert.doesNotMatch(await page.locator("#result").textContent(),/अनुकूल अंतराल|शोधाधीन|परीक्षणाधीन/);
 assert.doesNotMatch(await page.locator("main").innerText(),/शोधाधीन|परीक्षणाधीन/);
 await page.locator("#search-kind").selectOption("folk");
  assert.equal(await page.locator("#mode option[value=next]").isDisabled(),false);
  await page.locator("#folk-activity").selectOption("folkBhado");
  assert.equal(await page.locator("#folk-prev").isDisabled(),true);
  assert.equal(await page.locator("#folk-next").isDisabled(),false);
  await page.locator("#folk-next").click();
  assert.equal(await page.locator("#folk-activity").inputValue(),"folkAkshaya");
  await page.locator("#folk-prev").click();
  assert.equal(await page.locator("#folk-activity").inputValue(),"folkBhado");
 await page.locator("#mode").selectOption("custom");
 await page.locator("#from").fill("2026-09-01");
 await page.locator("#to").fill("2026-09-30");
 await page.locator("#run").click();
 await page.locator("#result h2").filter({hasText:/कृषि लोकमत/}).waitFor();
 assert.doesNotMatch(await page.locator("#result").textContent(),/गणना उपलब्ध नहीं|निषिद्ध काल/);
 assert.match(await page.locator("#result").textContent(),/भादों की छठ चांदनी/);
 assert.match(await page.locator("#result").textContent(),/व्यक्तिगत लेखकत्व प्रमाणित नहीं|यह घाघ–भड्डरी का पाठ नहीं है/);
 assert.match(await page.locator("#result .result-row").allTextContents().then(a=>a.join(" ")),/अनुराधा नक्षत्र.*शुक्ल षष्ठी/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.waitForFunction(()=>!document.querySelector("#run")?.disabled);
 await page.locator("#folk-activity").selectOption("folkAkshaya");
 await page.locator("#run").click();
 await page.locator("#result h2").filter({hasText:/कृषि लोकमत/}).waitFor();
 await page.waitForFunction(()=>!document.querySelector("#run")?.disabled);
 assert.match(await page.locator("#result").textContent(),/अखै तीज तिथि के दिना/);
 assert.match(await page.locator("#result").textContent(),/वैशाख शुक्ल तृतीया/);
 await page.locator("#folk-activity").selectOption("folkChitraAdra");
 await page.locator("#mode").selectOption("custom");
 await page.locator("#from").fill("2027-06-01");
 await page.locator("#to").fill("2027-06-30");
 await page.locator("#run").click();
 await page.locator("#result").getByText(/चित्रा गेहूँ, आर्द्रा धान/).waitFor();
 assert.match(await page.locator("#result").textContent(),/गेहूँ की बुवाई का लोक-संकेत/);
 assert.match(await page.locator("#result").textContent(),/धान की बुवाई का लोक-संकेत/);
 await page.locator("#folk-activity").selectOption("folkKanyaMeena");
  assert.equal(await page.locator("#folk-next").isDisabled(),true);
  assert.equal(await page.locator("#folk-prev").isDisabled(),false);
 await page.locator("#mode").selectOption("custom");
 await page.locator("#from").fill("2027-09-18");
 await page.locator("#to").fill("2027-09-20");
 await page.locator("#run").click();
 await page.locator("#result").getByText(/कन्या धान मीनै जौ/).waitFor();
 assert.match(await page.locator("#result").textContent(),/सूर्य .* राशि में/);
 assert.ok(await page.locator("#result .result-row").count()>0);
 await page.locator("#search-kind").selectOption("activity");
 await page.locator("#activity").selectOption("seedSowing");
 await page.locator("#mode").selectOption("day");
 await page.locator("#mode").selectOption("next");
 await page.locator("#date").fill("2027-06-21");
 await page.locator("#run").click();
 await page.locator("#result").getByText("आगामी अनुकूल अंतराल",{exact:true}).waitFor();
 await page.locator("#mode").selectOption("year");
 await page.locator("#run").click();
 await page.locator("#cancel").waitFor({state:"visible"});
 await page.locator("#cancel").click();
 await page.locator("#status").getByText("खोज रोक दी गई।",{exact:true}).waitFor();
 await page.waitForTimeout(300);
 assert.equal(await page.locator("#result section").count(),0);
 assert.equal(await page.locator("#run").isEnabled(),true);
}finally{await browser.close()}
