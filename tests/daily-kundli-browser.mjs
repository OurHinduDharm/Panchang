import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";

// Route the regular page entry points to the checkout and pinned npm engines.
// This isolates rendering from CDN availability. The injected approval exists
// in one browser context only. The second context explicitly injects an empty register. The third uses the actual release data.
const root = resolve(".");
const origin = "https://ourhindudharm.github.io";
const panchang = await build({
  stdin: { contents: 'export { getPanchangam } from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export { getAyanamsa } from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js"; export { getRahuPosition } from "@ishubhamx/panchangam-js/dist/core/planetary.js"; export { Observer } from "astronomy-engine";', resolveDir: root },
  bundle: true, write: false, platform: "browser", format: "esm",
  // The dependency uses CommonJS require; provide a synchronous ESM namespace shim.
  banner: { js: 'import * as sharedAstronomy from "https://esm.sh/astronomy-engine@2.1.19"; const require = name => { if (name === "https://esm.sh/astronomy-engine@2.1.19") return sharedAstronomy; throw new Error("Unexpected require: " + name); };' },
  plugins: [{ name: "shared-observer", setup(build) {
    build.onResolve({ filter: /^astronomy-engine$/ }, () => ({ path: "https://esm.sh/astronomy-engine@2.1.19", external: true }));
  } }]
});
const cdn="https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main";
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".json":"application/json",".css":"text/css"};
const browser=await chromium.launch();
try{
 let dailySankalpText;
 for(const host of [origin+"/Panchang/index.html","https://ourhindudharm.blogspot.com/p/panchang-today.html",origin+"/Panchang/sankalp.html","https://ourhindudharm.blogspot.com/p/puja-sankalp.html"]){
  const sankalpOnly=host.endsWith("/sankalp.html")||host.endsWith("/puja-sankalp.html");
  const context=await browser.newContext({viewport:{width:360,height:800},timezoneId:"Asia/Kolkata",isMobile:true,hasTouch:true});
  const page=await context.newPage();
  const chartRequests=[];
  // Hold a GPS request open while the user navigates dates. No real location
  // permission or external geocoder is required for this race regression.
  await page.addInitScript(()=>{
   Object.defineProperty(navigator.geolocation,"getCurrentPosition",{value:(success,error)=>{
    window.__finishTestGps=()=>success({coords:{latitude:28.61,longitude:77.20}});
    window.__denyTestGps=()=>error({code:1});
   }});
  });

  await page.clock.setFixedTime(new Date("2026-12-15T10:00:00+05:30"));
  await context.route("**/*",async route=>{
   const url=new URL(route.request().url());
   let pathname=url.pathname;
   if(/\/daily-kundli-(?:card|core)\.mjs$/.test(pathname))chartRequests.push(url.href);
   const headers={"Access-Control-Allow-Origin":"*"};
   if(url.href==="https://esm.sh/@ishubhamx/panchangam-js@3.0.0")return route.fulfill({headers,contentType:"text/javascript",body:panchang.outputFiles[0].text});
   if(url.href==="https://esm.sh/astronomy-engine@2.1.19")pathname="/node_modules/astronomy-engine/esm/astronomy.js";
   else if(url.origin===origin&&pathname.startsWith("/Panchang/"))pathname=pathname.slice("/Panchang".length);
   else if(url.href.startsWith(cdn+"/"))pathname=pathname.slice(new URL(cdn).pathname.length);
   else if(url.origin!==origin&&url.origin!=="https://ourhindudharm.blogspot.com")return route.abort();
   const blogger=pathname==="/p/panchang-today.html";
   if(blogger)pathname="/index.html";
   if(pathname==="/p/puja-sankalp.html")pathname="/docs/sankalp-blogger-snippet.html";
   const file=resolve(root,"."+pathname);
   if(!file.startsWith(root+sep))return route.abort();
   let body;try{body=await readFile(file)}catch{return route.fulfill({status:404})}
   if(blogger)body=body.toString().replace('src="app.js"','src="'+cdn+'/app.js"').replace('src="extra-panchang.js"','src="'+cdn+'/extra-panchang.js"');
   return route.fulfill({headers,contentType:mime[extname(file)]||"application/octet-stream",body});
  });
  await page.goto(host+"?date=2026-12-15");
  if(sankalpOnly){
   const sankalp=page.locator("#sankalpText");
   await sankalp.waitFor({state:"visible"});
   await page.locator('.sankalp-type-btn[data-type="puja"]').click();
   const text=await sankalp.innerText();
   assert.match(text,/श्रीगणपतिर्जयति/);
   if(dailySankalpText)assert.equal(text,dailySankalpText,"same calculation on Blogger and GitHub");
   else dailySankalpText=text;
   assert.equal(await page.locator("#dailyKundliCard").isVisible(),false);
   assert.equal(await page.locator('[data-ohd-card="tithi"]').isVisible(),false);
   assert.equal(await page.locator('[data-ohd-card="location"]').isVisible(),true);
   assert.equal(await page.locator("#dateInput").isVisible(),true);
   assert.equal(await page.locator(".sankalp-copy").isVisible(),true);
   await page.locator("#dateInput").fill("2026-12-16");
   await page.locator("#dateInput").dispatchEvent("change");
   await page.waitForFunction(previous=>document.querySelector("#sankalpText")?.innerText!==previous&&document.querySelector("#sankalpText")?.innerText.includes("श्रीगणपतिर्जयति"),text);
   console.log("SANKALP_BROWSER_OK",host);
   await context.close();
   continue;
  }
  const sankalpCard=page.locator("#sankalpGeneratorCard");
  await sankalpCard.waitFor({state:"visible"});
  assert.equal(await sankalpCard.locator("#sankalpControls").count(),0);
  const sankalpLink=new URL(await sankalpCard.getByRole("link",{name:"संकल्प बनाएँ ›"}).getAttribute("href"));
  assert.equal(sankalpLink.origin+sankalpLink.pathname,"https://ourhindudharm.blogspot.com/p/puja-sankalp.html");
  assert.equal(sankalpLink.searchParams.get("date"),"2026-12-15");
  const card=page.locator("#dailyKundliCard"),panel=card.locator("#dailyKundliResult");
  await card.waitFor({state:"visible"});
  await card.scrollIntoViewIfNeeded();
  assert.equal(await card.count(),1);
  assert.equal(await panel.isVisible(),false);
  assert.equal(chartRequests.length,0,"no chart modules even after scrolling to footer");
  assert.equal(await card.getByRole("link",{name:"अपनी जन्म कुण्डली बनाएँ ›"}).getAttribute("href"),"https://ourhindudharm.blogspot.com/p/janam-kundli.html#ohd-content");
  const book=card.getByRole("button",{name:"दैनिक कुण्डली का अर्थ जानें"});
  await book.click();
  const dialog=page.locator("#ohd-panchang-gyan");
  await dialog.getByText("इस दिन की विशेष ग्रहस्थितियाँ",{exact:true}).waitFor();
  assert.match(await dialog.innerText(),/लग्न का नवांश/);
  assert.doesNotMatch(await dialog.innerText(),/पूर्ण ग्रह-दृष्टि|दृष्टिबल|षड्बल/);
  assert.equal(await panel.isVisible(),false);
  await dialog.getByRole("button",{name:"बंद करें"}).click();
  await dialog.waitFor({state:"detached"});
  assert.equal(await book.evaluate(el=>document.activeElement===el),true);
  assert.ok(chartRequests.length>=2);
  await card.getByRole("button",{name:"सूर्योदय की कुण्डली देखें"}).click();
  await panel.locator("tbody tr").nth(9).waitFor();
  assert.equal(await panel.locator("tbody tr").count(),10);
  assert.equal(await panel.locator('svg[role="img"]').count(),1);
  assert.match(await panel.innerText(),/2026-12-15/);
  const prior=await panel.innerText(),requests=chartRequests.length;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await card.getByRole("button",{name:"कुण्डली बन्द करें"}).click();
  await card.getByRole("button",{name:"सूर्योदय की कुण्डली देखें"}).click();
  assert.equal(await panel.innerText(),prior);
  assert.equal(chartRequests.length,requests);
  await page.locator("#dateInput").fill("2026-12-16");
  await page.locator("#dateInput").dispatchEvent("change");
  await card.waitFor({state:"visible"});
  assert.equal(await panel.isVisible(),false);
  await card.getByRole("button",{name:"सूर्योदय की कुण्डली देखें"}).click();
  await panel.getByText(/2026-12-16/).waitFor();
  assert.notEqual(await panel.innerText(),prior);
  assert.equal(await card.count(),1);
  assert.equal(chartRequests.length,requests,"date change reuses loaded modules");
  // The GPS loading state must not be replaced by an old city's results
  // when the date changes. Denial and a later successful retry both recover.
  await page.locator('button[onclick="useMyLocation()"]').click();
  await page.waitForFunction(()=>typeof window.__denyTestGps==="function");
  await page.locator("#dateInput").fill("2026-12-17");
  await page.locator("#dateInput").dispatchEvent("change");
  assert.match(await page.locator("#result").innerText(),/स्थिति ली जा रही/);
  assert.equal(await card.count(),0);
  assert.equal(await page.evaluate(()=>window.__ohdPanchangLocation),null,"old observer cleared while GPS is pending");
  await page.evaluate(()=>window.__denyTestGps());
  assert.match(await page.locator("#result").innerText(),/Location permission नहीं मिली/);
  await page.locator("#dateInput").fill("2026-12-18");
  await page.locator("#dateInput").dispatchEvent("change");
  await card.waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>window.__ohdPanchangLocation.lat),29.5828);
  await page.locator('button[onclick="useMyLocation()"]').click();
  await page.locator("#dateInput").fill("2026-12-19");
  await page.locator("#dateInput").dispatchEvent("change");
  assert.match(await page.locator("#result").innerText(),/स्थिति ली जा रही/);
  await page.evaluate(()=>window.__finishTestGps());
  await page.waitForFunction(()=>window.__ohdPanchangLocation?.observerSource==="gps");
  await card.waitFor({state:"visible"});
  assert.equal(await page.locator("#dateInput").inputValue(),"2026-12-19");
  assert.equal(await page.evaluate(()=>window.__ohdPanchangLocation.lat),28.61);
  assert.equal(await page.locator("[data-ohd-whatsapp-share]").count(),0);
  // A subsequent manual selection supersedes the waiting GPS callback.
  await page.locator('button[onclick="useMyLocation()"]').click();
  await page.locator("#presetCitySelect").selectOption("1259503");
  await page.waitForFunction(()=>window.__ohdPanchangLocation?.lat===29.5828&&window.__ohdPanchangLocation?.observerSource!=="gps");
  await page.evaluate(()=>window.__finishTestGps());
  await page.locator("#dateInput").fill("2026-12-20");
  await page.locator("#dateInput").dispatchEvent("change");
  await card.waitFor({state:"visible"});
  assert.equal(await page.evaluate(()=>window.__ohdPanchangLocation.lat),29.5828);
  assert.equal(await page.locator("#dateInput").inputValue(),"2026-12-20");

  console.log("DAILY_KUNDLI_BROWSER_OK",host,{initialChartRequests:0,loadedModules:requests,rows:10});
  await context.close();
 }
}finally{await browser.close()}
