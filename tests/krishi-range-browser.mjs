import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";
// Serve real checkout modules and pinned npm dependencies; no CDN availability
// assumed. This verifies rendering, not the live CDN or source certification.
const root=resolve("."),origin="https://krishi.test",astronomyUrl="https://esm.sh/astronomy-engine@2.1.19";
const bundle=await build({
 stdin:{contents:'import {getPanchangam as realPanchangam} from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export function getPanchangam(...args){ const p=realPanchangam(...args); if(globalThis.__ohdWrongSolarAnchor && args[0].toISOString().slice(0,10)==="2027-01-01" && p?.sunrise!=null && p?.sunset!=null && (globalThis.__ohdWrongSolarAnchor==="all" || args[0].getUTCHours()===6)) return {...p,sunrise:new Date(+new Date(p.sunrise)-86400000),sunset:new Date(+new Date(p.sunset)-86400000)}; if(globalThis.__ohdWrongFolkDay && args[0].toISOString().slice(0,10)==="2027-09-25" && p?.sunrise!=null && p?.sunset!=null) return {...p,sunrise:new Date(+new Date(p.sunrise)-86400000),sunset:new Date(+new Date(p.sunset)-86400000)}; return p; } export {getAyanamsa} from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js"; export {Observer} from "astronomy-engine";',resolveDir:root},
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
  // Model Blogger's cross-origin, auto-height embed and sticky header.
  if(u.href==="https://ourhindudharm.blogspot.com/krishi-fixture")return route.fulfill({contentType:"text/html",body:`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}header{position:sticky;top:0;height:75px;background:#a74808;z-index:1}iframe{display:block;border:0;width:100%;height:1250px}</style><header>Blog header</header><div style="height:300px"></div><iframe id="embed" src="${origin}/krishi-panchang.html?outerNav=1" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" scrolling="no"></iframe><script>addEventListener("message",e=>{const f=document.getElementById("embed");if(e.origin==="${origin}"&&e.source===f.contentWindow&&e.data.type==="ohd-krishi-height")f.style.height=Math.min(20000,Math.ceil(e.data.height))+"px"})</script>`});
  if(u.href==="https://esm.sh/@ishubhamx/panchangam-js@3.0.0")return route.fulfill({headers,contentType:"text/javascript",body:bundle.outputFiles[0].text});
  if(u.origin===origin&&u.pathname==="/muhurta-intervals.mjs"&&!u.search)return route.fulfill({headers,contentType:"text/javascript",body:`
   import {createMuhurtaIntervalProvider as real} from "./muhurta-intervals.mjs?real";
   export * from "./muhurta-intervals.mjs?real";
   export const createMuhurtaIntervalProvider=options=>{
    const provider=real(options);
    return args=>{
     if(globalThis.__ohdMissingLagna&&args.fields?.includes("lagnas"))throw Error("test: unavailable lagna");
     return provider(args);
    };
   };
  `});
  const pathname=u.href===astronomyUrl?"/node_modules/astronomy-engine/esm/astronomy.js":u.origin===origin?u.pathname:null;
  if(!pathname)return route.abort();
  const f=resolve(root,"."+pathname);
  if(!f.startsWith(root+sep))return route.abort();
  try{return route.fulfill({headers,contentType:extname(f)===".html"?"text/html":extname(f)===".json"?"application/json":"text/javascript",body:await readFile(f)})}
  catch{return route.fulfill({status:404})}
 });
 await page.clock.setFixedTime(new Date("2026-12-14T06:00:00+05:30"));
 await page.goto(origin+"/krishi-panchang.html");
 const waitForCalculation=async()=>{await page.locator('#result[aria-busy="false"]').waitFor()};
 await page.locator("#selected").getByText(/पिथौरागढ़/).waitFor();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 assert.equal(await page.locator("#activity").inputValue(),"all");
 assert.equal(await page.locator("#mode").inputValue(),"day");
 await waitForCalculation();
 const expectedActivities=["seedSowing","ploughing","transplanting","treePlanting","harvest","mushtiGathering","threshing","storage"];
 const assertAll=async()=>{
  assert.deepEqual(await page.locator("#result [data-activity]").evaluateAll(nodes=>nodes.map(n=>n.dataset.activity)),expectedActivities);
  assert.equal(await page.locator("#result [data-source]").count(),9);
  assert.equal(await page.locator('#result [data-activity="harvest"] [data-source]').count(),2);
  assert.doesNotMatch(await page.locator('#result [data-source="kpMushti"]').innerText(),/अनुकूल अंतराल/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 };
 await assertAll();
 assert.equal(await page.locator("#mode option[value=next]").isDisabled(),true);
 // The reported 1 Jan 2027 date: opening the page no longer requires
 // trying all eight choices manually. Each source yields the exact same
 // windows and classifications as the corresponding individual selection.
 await page.locator("#date").fill("2027-01-01");
 await waitForCalculation();
 await assertAll();
 assert.equal(await page.locator("#result").getByText(/गणना उपलब्ध नहीं —/).count(),0);
 assert.match(await page.locator("#result > .card").first().innerText(),/8 कृषि कार्यों में से 3/);
 assert.match(await page.locator("#result > .card").first().innerText(),/वृक्षारोपण.*धान्यच्छेदन.*धान्य-संग्रह/);
 assert.match(await page.locator("#status").innerText(),/1 जनवरी 2027/);
 assert.doesNotMatch(await page.locator("#status").innerText(),/2027-01-01|से 1 जनवरी/);
 assert.equal(await page.locator("#mode-hint").count(),0);
 assert.match(await page.locator(".daylight-summary").innerText(),/सूर्योदय .*सूर्यास्त /);
 assert.doesNotMatch(await page.locator(".daylight-summary").innerText(),/उपलब्ध नहीं/);
 assert.equal(await page.locator("[data-activity].compact-activity > details:not([open])").count(),5);
 assert.equal(await page.locator(".favorable-links a").count(),3);
 const target=page.locator("#krishi-activity-harvest");
 await page.locator('.favorable-links a[href="#krishi-activity-harvest"]').click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),"krishi-activity-harvest");
 assert.ok(await target.evaluate(n=>n.getBoundingClientRect().top>=0&&n.getBoundingClientRect().top<200));
 const compact=page.locator('#krishi-activity-mushtiGathering > details');
 assert.match(await compact.locator("summary").first().innerText(),/केवल निषिद्ध काल/);
 await compact.locator("summary").first().click();
 assert.equal(await compact.getAttribute("open"),"");
 await compact.locator("summary").first().click();
 await page.locator("#only-favorable").check();
 assert.equal(await page.locator("[data-activity]:visible").count(),3);
 assert.match(await page.locator("#filter-notice").innerText(),/5 कार्य छिपाए गए/);
 assert.equal(await page.locator('#krishi-activity-mushtiGathering').isVisible(),false);
 assert.equal(await page.locator('#krishi-activity-harvest [data-source]').count(),2);
 await page.locator("#only-favorable").uncheck();
 assert.equal(await page.locator("[data-activity]:visible").count(),8);
 assert.equal(await page.locator("#filter-notice").isVisible(),false);
 const shareLink=page.locator("a.day-share");
 assert.equal(await shareLink.count(),1);
 assert.match(await shareLink.innerText(),/WhatsApp पर शेयर/);
 assert.equal(await page.locator("#result textarea").count(),0);
 assert.equal(await page.locator("#result").getByRole("button",{name:/कॉपी/}).count(),0);
 const shareUrl=new URL(await shareLink.getAttribute("href"));
 assert.equal(shareUrl.origin,"https://wa.me");
 const share=shareUrl.searchParams.get("text");
 assert.match(share,/1 जनवरी 2027/);
 assert.match(share,/सूर्योदय .*सूर्यास्त /);
 assert.match(share,/मुहूर्तचिन्तामणि के अनुसार/);
 assert.match(share,/कृषि-पाराशर के अनुसार/);
 assert.match(share,/केवल निषिद्ध काल का नियम/);
 assert.match(share,/स्थानीय मौसम/);
 assert.notEqual(await page.locator("#result .result-time").first().evaluate(n=>getComputedStyle(n).userSelect),"none");
 const sourceSnapshot=()=>page.locator("#result [data-source]").evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[
  n.dataset.source,{rows:[...n.querySelectorAll(".result-row")].map(r=>r.textContent),status:[...n.querySelectorAll(":scope > p")].filter(p=>/अंतराल|उपलब्ध नहीं|निषेध-योग|अनुकूल समय/.test(p.textContent)&&!p.classList.contains("muted")).map(p=>p.textContent)}
 ])));
 const allSources=await sourceSnapshot();
 // An incorrect noon payload must recover using another same-day anchor.
 // An incorrect payload at every anchor must fail closed, including share.
 await page.evaluate(()=>{globalThis.__ohdWrongSolarAnchor="noon"});
 await page.locator("#form").evaluate(f=>f.requestSubmit());
 await waitForCalculation();
 await assertAll();
 assert.deepEqual(await sourceSnapshot(),allSources);
 assert.equal(new URL(await shareLink.getAttribute("href")).searchParams.get("text"),share);
 await page.evaluate(()=>{globalThis.__ohdWrongSolarAnchor="all"});
 await page.locator("#form").evaluate(f=>f.requestSubmit());
 await waitForCalculation();
 await assertAll();
 assert.equal(await page.locator('[data-activity][data-favorable="true"]').count(),0);
 assert.match(await page.locator(".daylight-summary").innerText(),/गणना उपलब्ध नहीं/);
 assert.doesNotMatch(new URL(await shareLink.getAttribute("href")).searchParams.get("text"),/अनुकूल: /);
 await page.evaluate(()=>{globalThis.__ohdWrongSolarAnchor=false});
 await page.locator("#form").evaluate(f=>f.requestSubmit());
 await waitForCalculation();
 assert.deepEqual(await sourceSnapshot(),allSources);
 for(const id of expectedActivities){
  await page.locator("#activity").selectOption(id);
  await waitForCalculation();
  const individual=await sourceSnapshot();
  for(const [source,value] of Object.entries(individual)){
   assert.deepEqual(value.rows,allSources[source].rows,source);
   // Single source keeps the Sanskrit verse/meaning inline; compare
   // computed status paragraphs rather than editorial information.
   for(const status of allSources[source].status)assert.ok(value.status.includes(status),source+" "+status);
  }
 }
 await page.locator("#activity").selectOption("all");
 await waitForCalculation();
 await assertAll();
 await page.locator("#only-favorable").check();
 await page.evaluate(()=>{globalThis.__ohdMissingLagna=true});
 await page.locator("#date").fill("2027-01-02");
 await waitForCalculation();
 assert.equal(await page.locator("#only-favorable").isChecked(),true);
 assert.equal(await page.locator("[data-activity]:visible").count(),await page.locator('[data-activity][data-favorable="true"]').count());
 assert.match(new URL(await shareLink.getAttribute("href")).searchParams.get("text"),/2 जनवरी 2027/);
 assert.doesNotMatch(new URL(await shareLink.getAttribute("href")).searchParams.get("text"),/1 जनवरी 2027/);
 await page.locator("#only-favorable").uncheck();
 await assertAll();
 assert.match(await page.locator('#result [data-source="agni-hindi-plough"]').textContent(),/गणना उपलब्ध नहीं/);
 assert.match(await page.locator('#krishi-activity-ploughing > details > summary').textContent(),/निर्णय नहीं हो सका.*गणना अनुपलब्ध/);
 assert.doesNotMatch(await page.locator('#result [data-source="agni-hindi-seed"]').textContent(),/गणना उपलब्ध नहीं/);
 await page.evaluate(()=>{globalThis.__ohdMissingLagna=false});
 await page.locator("#date").fill("2027-01-01");
 await waitForCalculation();
 await assertAll();
 assert.deepEqual(await sourceSnapshot(),allSources);
 await page.locator("#date").fill("");
 await page.locator("#status").getByText(/कृपया मान्य दिनांक चुनें/).waitFor();
 assert.equal(await page.locator("#result").textContent(),"");
 await page.locator("#day-today").click();
 await waitForCalculation();
 await assertAll();
 await page.locator("#mode").selectOption("week");
 await waitForCalculation();
 await assertAll();
 assert.equal(await page.locator("#result [data-source]").getByText(/7 दिन जाँचे/).count(),9);
 assert.match(await page.locator("#status").textContent(),/14 दिसम्बर 2026 से 20 दिसम्बर 2026|14 दिसंबर 2026 से 20 दिसंबर 2026/);
 assert.equal(await page.locator(".day-share").count(),0);
 assert.equal(await page.locator(".daylight-summary").count(),0);
 await page.locator("#mode").selectOption("day");
 await waitForCalculation();
 // Restore single-activity view for the existing navigation/range tests.
 await page.locator("#activity").selectOption("seedSowing");
 await waitForCalculation();
 assert.equal(await page.locator("#mode option[value=next]").isDisabled(),false);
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
 assert.ok(guide.includes("<h2>भारतीय कृषि पंचांग — खेती के कार्यों का पारम्परिक काल-विचार</h2>"));
 assert.match(guide,/सम्बन्धित पंचांग सुविधाएँ/);
 assert.doesNotMatch(guide,/कृषि पंचांग का उपयोग कैसे करें|कृषि शब्दावली|सामान्य प्रश्न|गणना की विशेषता|कृषि कार्य और उनके पारम्परिक मुहूर्त|कृषि-मुहूर्त और खेती का व्यावहारिक अनुभव/);
 assert.doesNotMatch(guide,/बीजवपन और हलप्रवहण|सस्यरोपण और वृक्षारोपण|कृषि-पाराशर 132/);
 assert.ok(guide.includes("खेती के प्रत्येक चरण का अपना महत्व"));
 assert.ok(guide.includes("शास्त्रीय विधान और लोकपरम्परा"));
 assert.ok(guide.includes("परम्परागत ज्ञान और आज की खेती"));
 assert.ok(guide.includes("OurHinduDharm कृषि पंचांग की विशेषताएँ"));
 assert.doesNotMatch(guide,/कृषि पंचांग का उपयोग कैसे करें|कृषि शब्दावली|सामान्य प्रश्न|गणना की विशेषता|कृषि कार्य और उनके पारम्परिक मुहूर्त/);
 assert.ok(guide.length>6000,"Blogger page must retain substantial original editorial content");
 assert.match(guide,/scrolling="no"/);
 assert.ok(guide.includes('e.origin!=="https://ourhindudharm.github.io"'));
 assert.ok(guide.includes("e.source!==frame.contentWindow"));
 assert.ok(guide.includes('frame.style.height=Math.min(20000,Math.ceil(d.height))+"px"'));
 const embeddedPage=await readFile(resolve(root,"krishi-panchang-page.mjs"),"utf8");
 assert.ok(embeddedPage.includes("document.documentElement.scrollHeight"));
 assert.ok(embeddedPage.includes("new ResizeObserver(schedule)"));
 assert.ok(embeddedPage.includes("new MutationObserver(schedule)"));
 await page.locator("#date").fill("2027-06-22"); // Tuesday, explicit seed prohibition.
 await page.locator("#activity").selectOption("seedSowing");
 await waitForCalculation();
 await page.locator("#result").getByText(/ग्रंथ में स्पष्ट निषिद्ध काल/).waitFor();
 assert.ok(await page.locator("#result").getByText(/0 अनुकूल अंतराल/).count()>0);
 assert.equal(await page.locator("#result").getByText(/गणना उपलब्ध नहीं —/).count(),0);
 assert.match(await page.locator("#result").textContent(),/अग्निपुराण के अनुसार/);
 assert.doesNotMatch(await page.locator("#result").textContent(),/मुहूर्तचिन्तामणि के अनुसार|कृषि-पाराशर के अनुसार/);
 // A native-invalid date does not dispatch submit. Stale calculated windows
 // must disappear immediately, and recovery must work with a valid date.
 await page.locator("#date").fill("");
 await page.locator("#status").getByText(/कृपया मान्य दिनांक चुनें/).waitFor();
 assert.equal(await page.locator("#result").textContent(),"");
 assert.equal(await page.locator("#result").getAttribute("aria-busy"),"false");
 assert.equal(await page.locator("#cancel").isVisible(),false);
 await page.locator("#date").fill("2027-06-22");
 await waitForCalculation();
 await page.locator("#result").getByText(/ग्रंथ में स्पष्ट निषिद्ध काल/).waitFor();
 await page.locator("#day-next").click();
 await waitForCalculation();
 assert.equal(await page.locator("#date").inputValue(),"2027-06-23");
 await page.locator("#day-prev").click();
 await page.locator("#mode").selectOption("month");
 await waitForCalculation();
 await page.locator("#result").getByText(/30 दिन जाँचे/).waitFor();
 assert.ok(await page.locator("#result .result-row").count()>0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator("#activity").selectOption("ploughing");
 await waitForCalculation();
 await page.locator("#mode").selectOption("week");
 await waitForCalculation();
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
 await waitForCalculation();
 await page.locator("#result").getByText("मुहूर्तचिन्तामणि के अनुसार",{exact:true}).waitFor();
 await page.locator("#result").getByText(/30 दिन जाँचे/).waitFor();
 await page.locator("#to").fill("");
 await page.locator("#status").getByText(/कृपया मान्य दिनांक चुनें/).waitFor();
 assert.equal(await page.locator("#result").textContent(),"");
 assert.equal(await page.locator("#result").getAttribute("aria-busy"),"false");
 await page.locator("#to").fill("2027-06-30");
 await page.locator("#to").blur();
 await waitForCalculation();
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
  await waitForCalculation();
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
 await waitForCalculation();
 await page.locator("#result").getByText(/व्यतीपाते च भाद्रे च रिक्तायां वैधृतौ/).waitFor();
 assert.match(await page.locator("#result").textContent(),/यह श्लोक केवल वर्जित समय बताता है/);
 assert.doesNotMatch(await page.locator("#result").textContent(),/अनुकूल अंतराल|शोधाधीन|परीक्षणाधीन/);
 assert.doesNotMatch(await page.locator("main").innerText(),/शोधाधीन|परीक्षणाधीन/);
 assert.equal(await page.locator("#search-kind").count(),0);
 assert.equal(await page.locator("#folk-activity").count(),0);
 assert.equal(await page.locator("#krishi-lokmat").isVisible(),true);
 assert.equal(await page.locator("#folk-prev").isDisabled(),true);
 assert.equal(await page.locator("#folk-next").isDisabled(),false);
 assert.match(await page.locator("#folk-card").textContent(),/चित्रा में गेहूँ, आर्द्रा में धान/);
 assert.match(await page.locator("#folk-position").textContent(),/1 \/ 4/);
 const statusBeforeFolk=await page.locator("#status").textContent();
 const resultBeforeFolk=await page.locator("#result").textContent();
 await page.locator("#folk-next").click();
 assert.match(await page.locator("#folk-card").textContent(),/कन्या धान मीनै जौ/);
 assert.match(await page.locator("#folk-position").textContent(),/2 \/ 4/);
 // Simulate a provider returning the previous day's otherwise complete
 // local daylight for all three requested anchors. The previous-occurrence
 // result must not label that payload with the requested date.
 await page.clock.setFixedTime(new Date("2027-09-25T20:00:00+05:30"));
 await page.evaluate(()=>{globalThis.__ohdWrongFolkDay=true});
 await page.locator("#folk-find-prev").click();
 await page.locator("#folk-search-status").getByText(/कुछ तिथियों की गणना न मिलने से निकटतम होने की पुष्टि नहीं/).waitFor();
 assert.equal(await page.locator("#folk-occurrence .result-row").count(),1);
 assert.match(await page.locator("#folk-occurrence h3").textContent(),/24.*2027/);
 assert.match(await page.locator("#folk-occurrence").textContent(),/धान/);
 await page.evaluate(()=>{globalThis.__ohdWrongFolkDay=false});
 await page.clock.setFixedTime(new Date("2026-12-14T06:00:00+05:30"));
 await page.locator("#folk-next").click();
 assert.match(await page.locator("#folk-card").textContent(),/भादों की छठ चांदनी/);
 assert.match(await page.locator("#folk-position").textContent(),/3 \/ 4/);
 await page.locator("#folk-next").click();
 assert.match(await page.locator("#folk-card").textContent(),/अखै तीज तिथि के दिना/);
 assert.equal(await page.locator("#folk-next").isDisabled(),true);
 assert.equal(await page.locator("#folk-prev").isDisabled(),false);
 await page.locator("#folk-prev").click();
 assert.match(await page.locator("#folk-card").textContent(),/भादों की छठ चांदनी/);
 await page.locator("#folk-prev").click();
 await page.locator("#folk-prev").click();
 assert.match(await page.locator("#folk-card").textContent(),/चित्रा में गेहूँ, आर्द्रा में धान/);
 assert.equal(await page.locator("#status").textContent(),statusBeforeFolk);
 assert.equal(await page.locator("#result").textContent(),resultBeforeFolk);
 assert.equal(await page.locator("#date").isVisible(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator("#activity").selectOption("seedSowing");
 await page.locator("#mode").selectOption("day");
 await page.locator("#mode").selectOption("next");
 await page.locator("#date").fill("2027-06-21");
 await waitForCalculation();
 await page.locator("#result").getByText("आगामी अनुकूल अंतराल",{exact:true}).waitFor();
 await page.locator("#activity").selectOption("all");
 await waitForCalculation();
 assert.equal(await page.locator("#mode").inputValue(),"day");
 await assertAll();
 await page.locator("#mode").selectOption("year");
 await page.locator("#cancel").waitFor({state:"visible"});
 await page.locator("#cancel").click();
 await page.locator("#status").getByText("खोज रोक दी गई।",{exact:true}).waitFor();
 await page.waitForTimeout(300);
 assert.equal(await page.locator("#result section").count(),0);
 assert.equal(await page.locator("#run").count(),0);
 assert.equal(await page.locator("#cancel").isVisible(),false);
 // Real cross-origin embed: links must land on the desired result without
 // relying on a Blogger template change or a same-origin parent DOM.
 await page.clock.setFixedTime(new Date("2027-01-01T06:00:00+05:30"));
 await page.goto("https://ourhindudharm.blogspot.com/krishi-fixture");
 const frame=page.frameLocator("#embed");
 await frame.locator('#result[aria-busy="false"]').waitFor();
 await frame.locator(".favorable-links a").first().waitFor();
 await frame.locator('.favorable-links a[href="#krishi-activity-harvest"]').click();
 const embeddedTarget=frame.locator("#krishi-activity-harvest");
 const box=await embeddedTarget.boundingBox();
 assert.ok(box&&box.y>=75&&box.y<400,"Embedded target below sticky header: "+JSON.stringify(box));
}finally{await browser.close()}
