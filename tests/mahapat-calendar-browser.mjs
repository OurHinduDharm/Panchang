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
  stdin: { contents: 'export { getPanchangam } from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export { getAyanamsa } from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js"; export { Observer } from "astronomy-engine";', resolveDir: root },
  bundle: true, write: false, platform: "browser", format: "esm",
  // The dependency uses CommonJS require; provide a synchronous ESM namespace shim.
  banner: { js: 'import * as sharedAstronomy from "https://esm.sh/astronomy-engine@2.1.19"; const require = name => { if (name === "https://esm.sh/astronomy-engine@2.1.19") return sharedAstronomy; throw new Error("Unexpected require: " + name); };' },
  plugins: [{ name: "shared-observer", setup(build) {
    build.onResolve({ filter: /^astronomy-engine$/ }, () => ({ path: "https://esm.sh/astronomy-engine@2.1.19", external: true }));
  } }]
});
const bloggerCdn = "https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main";
const approvalPath = "/special-punya-kaal-public-approval.mjs";
const reviewWindow = { status: "approved", type: "vaidhriti-mahapat", ruleProfile: "drik-geocentric-apparent-disks",
  start: "2026-03-18T22:17:04.035Z", end: "2026-03-19T01:55:18.200Z" };
const nextWindow = {...reviewWindow,type:"vyatipata-mahapat",
  start:"2026-04-01T10:00:00.000Z",end:"2026-04-01T12:00:00.000Z"};
const mime = { ".mjs": "text/javascript", ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".css": "text/css" };
const browser = await chromium.launch();
try {
  for (const staged of [true, false, "release"]) {
    const context = await browser.newContext({ viewport: {width: 390, height: 844}, timezoneId: "Asia/Kolkata" });
    let localRuntimeRequests=0;
    let shastriyaRequests=0;
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      let pathname = url.pathname;
      if(pathname.endsWith("/special-punya-kaal-runtime.mjs"))localRuntimeRequests++;
      if(pathname.endsWith("/panchang-shastriya-details.mjs"))shastriyaRequests++;
      // Model a failed jsDelivr component and local ephemeris import on the
      // release Blogger host. The public Mahapata must still render.
      if(staged==="release"&&url.href.startsWith(bloggerCdn+"/monthly-special-punya-kaal.mjs"))return route.abort();
      if(staged==="release"&&pathname.endsWith("/special-punya-kaal-runtime.mjs"))return route.abort();

      const headers = { "Access-Control-Allow-Origin": "*" };
      if (url.origin === "https://esm.sh" && pathname === "/@ishubhamx/panchangam-js@3.0.0") {
        // Simulate an incomplete CDN export without altering bundle internals.
        const body = staged === false
          ? 'export { getPanchangam, Observer } from "https://esm.sh/ohd-test-full-panchang.mjs";'
          : panchang.outputFiles[0].text;
        return route.fulfill({ headers, contentType: "text/javascript", body });
      }
      if (url.origin === "https://esm.sh" && pathname === "/ohd-test-full-panchang.mjs") {
        return route.fulfill({ headers, contentType: "text/javascript", body: panchang.outputFiles[0].text });
      }
      if (url.origin === "https://esm.sh" && pathname === "/astronomy-engine@2.1.19") {
        pathname = "/node_modules/astronomy-engine/esm/astronomy.js";
      } else if (url.origin === "https://ourhindudharm.github.io" && pathname.startsWith("/Panchang/")) {
        pathname = pathname.slice("/Panchang".length);
      } else if (url.href.startsWith(bloggerCdn + "/")) {
        // Query parameters version the CDN URL, not the checkout filename.
        pathname = pathname.slice(new URL(bloggerCdn).pathname.length);
      } else if (url.origin !== origin && url.origin !== "https://ourhindudharm.blogspot.com") return route.abort();
      const bloggerDaily = pathname === "/p/panchang-today.html";
      if (bloggerDaily) pathname = "/index.html";
      if (pathname === "/p/masik-vrat-parv.html") pathname = "/docs/monthly-vrat-parv-blogger-snippet.html";
      if (pathname === "/p/shubh-muhurat.html") pathname = "/docs/shubh-muhurat-blogger-snippet.html";
      const file = resolve(root, "." + pathname);
      if (!file.startsWith(root + sep)) return route.abort();
      let body;
      try { body = await readFile(file); }
      catch { return route.fulfill({ status: 404 }); }
      if (bloggerDaily) body = body.toString().replace('src="app.js"', 'src="' + bloggerCdn + '/app.js"');
      if (staged !== "release" && pathname === approvalPath) {
        const source = body.toString();
        const declaration = /^const reviewedMahapata = [^\r\n]+;$/gm;
        assert.equal([...source.matchAll(declaration)].length,1,"approval fixture must replace exactly one default register");
        body = source.replace(declaration, () => staged ? "const reviewedMahapata = [" + JSON.stringify(reviewWindow) + "," + JSON.stringify(nextWindow) + "];" : "const reviewedMahapata = Object.freeze([]);");
      }
      await route.fulfill({ headers, contentType: mime[extname(file)] ?? "application/octet-stream", body });
    });
    const page = await context.newPage();
    page.on("pageerror", error => console.error("Calendar page error:", error));
    page.on("console", message => { if (["warning", "error"].includes(message.type())) console.error("Calendar console:", message.text()); });
    page.on("response", response => { if (response.status() >= 400) console.error("Calendar HTTP:", response.status(), response.url()); });
    if(staged==="release"){
      await page.clock.setFixedTime(new Date("2026-11-27T00:00:00+05:30"));
      await page.goto(origin+"/index.html?date=2026-11-27");
      const card=page.locator(".upcoming-mahapata-card");
      await card.waitFor({state:"visible"});
      assert.match(await card.innerText(),/वैधृति महापात/);
      assert.match(await card.innerText(),/आगामी महापात पुण्यकाल/);
      const href=await card.locator("a").getAttribute("href");
      const targetUrl=new URL(href);
      assert.equal(targetUrl.origin,"https://ourhindudharm.blogspot.com");
      assert.equal(targetUrl.pathname,"/p/shubh-muhurat.html");
      assert.equal(targetUrl.searchParams.get("year"),"2026");
      assert.equal(targetUrl.searchParams.get("month"),"11");
      assert.equal(targetUrl.searchParams.get("specialType"),"vaidhriti-mahapat");
      assert.match(targetUrl.searchParams.get("specialFocus"),/^2026-11-\d{2}$/);
      assert.equal(targetUrl.hash,"#special-punya-kaal");
      await page.locator(".special-punya-kaal-sentinel").last().scrollIntoViewIfNeeded();
      await page.waitForTimeout(1000);
      assert.equal(await page.locator(".special-punya-kaal-card").count(),0);
      assert.equal(await page.locator(".upcoming-mahapata-card a:visible").count(),1);
      assert.equal(localRuntimeRequests,0,"November daily page must not request the local runtime");
      // Follow the real generated URL into the Blogger iframe and verify the
      // exact date/type, not merely the page or month.
      await page.goto(href);
      const frame=page.frameLocator("#ohd-muhurta-frame");
      const exactCard=frame.locator(".special-kaal-card[data-special-date='"+targetUrl.searchParams.get("specialFocus")+"'][data-special-type='"+targetUrl.searchParams.get("specialType")+"']");
      await exactCard.waitFor({state:"visible"});
      await page.waitForFunction(()=>scrollY>0);
      assert.match(await exactCard.innerText(),/वैधृति महापात/);
      assert.match(await exactCard.innerText(),/मध्यकाल/);
      const legacyTarget=new URL(href);legacyTarget.pathname="/p/masik-vrat-parv.html";
      await page.goto(legacyTarget.href);
      await page.waitForURL("**/p/shubh-muhurat.html?**");
      await exactCard.waitFor({state:"visible"});
      for(const host of [origin+"/monthly-vrat-parv.html","https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html"]){
        await page.goto(host+"?year=2026&month=11");
        await page.locator("#events .event").first().waitFor({state:"visible"});
        assert.equal(await page.locator("#special-punya-kaal, .special-kaal-card, .special-mahapata-guide").count(),0);
        await page.locator("#monthSelect").selectOption("12");
        await page.locator("#events .event").first().waitFor({state:"visible"});
        assert.equal(await page.locator("#special-punya-kaal, .special-kaal-card").count(),0);
      }
      assert.equal(localRuntimeRequests,0,"November/December monthly navigation must not request the local runtime");
      // Calendar export runs on both public entry points, not just as a serializer.
      for (const host of [origin+"/monthly-vrat-parv.html","https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html"]){
        await page.goto(host+"?year=2026&month=12&m=1");
        const ekadashi=page.locator("#events .event").filter({hasText:"उत्पन्ना एकादशी"}).first();
        const google=ekadashi.getByRole("link",{name:"Google Calendar में जोड़ें"});
        await google.waitFor({state:"visible"});
        const target=new URL(await google.getAttribute("href"));
        assert.equal(target.origin,"https://calendar.google.com");
        assert.equal(target.searchParams.get("dates"),"20261204/20261205");
        const button=page.locator(".ohd-calendar-download button");
        await button.waitFor({state:"visible"});
        const downloadPromise=page.waitForEvent("download");
        await button.click();
        const download=await downloadPromise;
        assert.equal(download.suggestedFilename(),"OurHinduDharm-2026-12.ics");
        const ics=(await readFile(await download.path(),"utf8")).replace(/\r\n /g,"");
        assert.match(ics,/BEGIN:VCALENDAR/);
        assert.match(ics,/DTSTART;VALUE=DATE:20261204/);
        assert.match(ics,/SUMMARY:उत्पन्ना एकादशी/);
        assert.doesNotMatch(ics,/DTSTART;VALUE=DATE:202611/);
        await page.locator("#monthSelect").selectOption("11");
        await page.locator("#events .event").filter({hasText:"रमा एकादशी"}).first().getByRole("link",{name:"Google Calendar में जोड़ें"}).waitFor({state:"visible"});
        const novemberPromise=page.waitForEvent("download");
        await button.click();
        assert.equal((await novemberPromise).suggestedFilename(),"OurHinduDharm-2026-11.ics");
      }
      console.log("Performance guard: zero local runtime requests in November daily and November/December monthly views.");
      await context.close();
      continue;
    }
    await page.goto(origin + "/monthly-vrat-parv.html?year=2026&month=03");
    await page.locator("#events .event").first().waitFor({state:"visible"});
    assert.equal(await page.locator("#events .event").filter({hasText:"वारुणी योग"}).count(),0);
    assert.equal(localRuntimeRequests,0,"monthly March must not load the local runtime");
    assert.equal(await page.locator("#special-punya-kaal, .special-mahapata-guide").count(),0);
    await page.goto(origin + "/index.html?date=2026-03-19");
    const tithiDetail = page.locator('[data-ohd-shastriya="tithi"]');
    const nakDetail = page.locator('[data-ohd-shastriya="nakshatra"]');
    const knowledge = page.locator("#ohd-panchang-gyan");
    await tithiDetail.waitFor({state:"visible"});
    assert.equal(shastriyaRequests,0,"no Shastriya module before click");
    assert.equal(await knowledge.count(),0,"no popup before click");
    await tithiDetail.click();
    await knowledge.getByText("देवता —",{exact:true}).waitFor();
    assert.equal(await knowledge.locator("[data-ohd-gyan-brand]").innerText(),"OurHinduDharm");
    assert.match(await knowledge.innerText(),/पंचांग ज्ञान/);
    assert.match(await knowledge.innerText(),/संज्ञा व अर्थ/);
    assert.equal(shastriyaRequests,1);
    assert.ok(await knowledge.evaluate(el=>el.getBoundingClientRect().width<=innerWidth));
    assert.equal(await knowledge.evaluate(el=>getComputedStyle(el).fontSize),"16px");
    assert.equal(await knowledge.locator("h2").evaluate(el=>getComputedStyle(el).fontSize),"20px");
    assert.equal(await knowledge.locator("h3").evaluate(el=>getComputedStyle(el).fontSize),"18px");
    await knowledge.getByRole("button",{name:"बंद करें"}).click();
    await knowledge.waitFor({state:"detached"});
    assert.ok(await tithiDetail.evaluate(el=>document.activeElement===el),"return keyboard focus");
    await nakDetail.click();
    await knowledge.getByText("कर्म-विचार —",{exact:true}).waitFor();
    assert.equal(shastriyaRequests,1,"one module shared across two cards");
    const vishTimeline=knowledge.locator('[data-ohd-gyan-varjya-timeline="nakshatra"]');
    if(staged){
      await vishTimeline.waitFor({state:"visible"});
      assert.match(await vishTimeline.innerText(),/विषघटी \(वर्ज्य काल\)/);
      assert.match(await vishTimeline.innerText(),/विषघटी से मुक्त समय/);
      const segments=await vishTimeline.locator('div[aria-hidden="true"] > span').evaluateAll(nodes=>nodes.map(n=>({color:getComputedStyle(n).backgroundColor,width:n.getBoundingClientRect().width})));
      assert.equal(segments.length,3);
      assert.equal(segments[1].color,"rgb(180, 35, 24)");
      assert.equal(segments[0].color,"rgb(24, 128, 56)");
      assert.equal(segments[2].color,"rgb(24, 128, 56)");
      assert.ok(segments.every(segment=>segment.width>0));
      const total=segments.reduce((sum,segment)=>sum+segment.width,0);
      assert.ok(Math.abs(segments[1].width/total-4/60)<0.005,"Vishaghati proportion must use actual full nakshatra duration");
      const originalTimes=await vishTimeline.innerText();
      const indicator=vishTimeline.locator('div[aria-hidden="true"]');
      for(const viewport of [{width:320,height:700},{width:844,height:390},{width:390,height:844}]){
        await page.setViewportSize(viewport);
        assert.ok(await knowledge.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"knowledge must fit "+viewport.width+"px");
        assert.ok(await vishTimeline.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        const dimensions=await indicator.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,parent:el.parentElement.clientWidth,red:el.children[1].getBoundingClientRect().width}));
        assert.ok(dimensions.width>0&&dimensions.width<=220.5&&dimensions.width<=dimensions.parent,"compact indicator must fit viewport");
        assert.ok(Math.abs(dimensions.height-8)<0.5,"indicator must remain thin");
        assert.ok(Math.abs(dimensions.red/dimensions.width-4/60)<0.005,"rotation must preserve Vishaghati proportion");
        assert.equal(await vishTimeline.innerText(),originalTimes,"rotation must preserve the selected times");
      }
    }else{
      assert.equal(await vishTimeline.count(),0,"do not draw an uncalculated Vishaghati");
    }
    await page.keyboard.press("Escape");
    await knowledge.waitFor({state:"detached"});
    const bhadraDetail=page.locator('[data-ohd-shastriya="bhadra"]');
    await bhadraDetail.click();
    await knowledge.getByText("क्या है? —",{exact:true}).waitFor();
    assert.equal(await knowledge.locator("[data-ohd-gyan-brand]").innerText(),"OurHinduDharm");
    assert.match(await knowledge.innerText(),/विष्टि करण/);
    assert.match(await knowledge.innerText(),/नारदपुराण/);
    assert.match(await knowledge.innerText(),/मुहूर्त चिन्तामणि/);
    assert.equal(shastriyaRequests,1,"Bhadrā reuses the same lazy module");
    await knowledge.getByRole("button",{name:"बंद करें"}).click();
    await knowledge.waitFor({state:"detached"});
    assert.ok(await bhadraDetail.evaluate(el=>document.activeElement===el));
    for(const [kind,label] of [["vara","वाराधिपति —"],["yoga","अधिदेवता —"],["karana","अधिदेवता —"]]){
      const buttons=page.locator('[data-ohd-shastriya="'+kind+'"]');
      assert.ok(await buttons.count()>0,kind+" knowledge available");
      for(const button of await buttons.all()){
        const name=await button.getAttribute("data-ohd-gyan-name");
        await button.click();
        await knowledge.getByText(label,{exact:true}).waitFor();
        assert.ok((await knowledge.locator("h3").innerText()).includes(name));
        assert.equal(await knowledge.locator("[data-ohd-gyan-brand]").innerText(),"OurHinduDharm");
        assert.equal(shastriyaRequests,1,"all limbs reuse the loaded knowledge module");
        await knowledge.getByRole("button",{name:"बंद करें"}).click();
        await knowledge.waitFor({state:"detached"});
      }
    }
    // Nivasa knowledge must stay readable without empty references, even on rotation.
    const nivasaDialog=page.locator('dialog[aria-labelledby="ohd-nivasa-knowledge-title"]');
    for(const kind of ["agni","shiva"]){
      const trigger=page.locator('[data-nivasa-knowledge="'+kind+'"]');
      await trigger.waitFor({state:"visible"});
      await trigger.click();
      await nivasaDialog.waitFor({state:"visible"});
      const content=await nivasaDialog.innerText();
      assert.match(content,/गणना का आधार/);
      assert.match(content,/नैमित्तिक कर्म/);
      if(kind==="agni"){
        assert.match(content,/ग्रंथ-संदर्भ/);
        assert.match(content,/मुहूर्त्तचिन्तामणि/);
      }else{
        assert.doesNotMatch(content,/ग्रंथ-संदर्भ|प्रचलित परिहार-वचन/);
      }
      assert.equal(await nivasaDialog.locator("h2").evaluate(el=>getComputedStyle(el).fontSize),"20px");
      assert.equal(await nivasaDialog.locator("section p").first().evaluate(el=>getComputedStyle(el).fontSize),"16px");
      const close=nivasaDialog.getByRole("button",{name:"बंद करें"});
      for(const viewport of [{width:320,height:700},{width:844,height:390},{width:390,height:844}]){
        await page.setViewportSize(viewport);
        assert.ok(await nivasaDialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().width<=innerWidth));
        assert.ok(await close.evaluate(el=>el.getBoundingClientRect().width>=44&&el.getBoundingClientRect().height>=44));
        assert.equal(await nivasaDialog.innerText(),content);
      }
      await close.click();
      await nivasaDialog.waitFor({state:"detached"});
      assert.ok(await trigger.evaluate(el=>document.activeElement===el));
    }
    const transitions = page.locator("[data-ohd-sidereal-transitions]");
    await transitions.waitFor({state:"visible"});
    const transitionOutput = transitions.locator("[data-ohd-sidereal-output]");
    assert.equal(await transitionOutput.textContent(),"","calculation must remain lazy");
    await transitions.locator("summary").click();
    if(staged){
      await transitionOutput.getByText(/सूर्योदय पर:/).waitFor();
      assert.match(await transitionOutput.innerText(),/चरण — .*तक/);
      assert.doesNotMatch(await transitionOutput.innerText(),/राशि में प्रवेश/);
      assert.doesNotMatch(await transitionOutput.innerText(),/उपलब्ध नहीं/);
    }else{
      await transitionOutput.getByText("परिवर्तन समय उपलब्ध नहीं है।",{exact:true}).waitFor();
    }
    await transitions.locator("summary").click();
    const ingresses = page.locator("[data-ohd-sidereal-ingresses]");
    assert.equal(await ingresses.locator("[data-ohd-sidereal-output]").textContent(),"");
    await ingresses.locator("summary").click();
    const ingressOutput = ingresses.locator("[data-ohd-sidereal-output]");
    if(staged){
      await ingressOutput.getByText("चंद्र राशि परिवर्तन",{exact:true}).waitFor();
      assert.match(await ingressOutput.innerText(),/चयनित दिन के सूर्योदय से पहला परिवर्तन/);
      assert.match(await ingressOutput.innerText(),/राशि में प्रवेश/);
      assert.match(await ingressOutput.innerText(),/सूर्य नक्षत्र परिवर्तन/);
      assert.doesNotMatch(await ingressOutput.innerText(),/उपलब्ध नहीं/);
    }else{
      await ingressOutput.getByText("परिवर्तन समय उपलब्ध नहीं है।",{exact:true}).waitFor();
    }
    await ingresses.locator("summary").getByText("परिवर्तन विवरण छिपाएँ",{exact:true}).waitFor();
    await ingresses.locator("summary").click();
    await ingresses.locator("summary").getByText("राशि एवं सूर्य नक्षत्र परिवर्तन देखें",{exact:true}).waitFor();
    assert.equal(await ingresses.evaluate(el=>el.open),false);
    const duration = page.locator("[data-ohd-day-night-duration]");
    await duration.waitFor({state:"visible"});
    assert.equal(await duration.count(),1);
    assert.match(await duration.innerText(),/दिनमान.*घटी/);
    assert.match(await duration.innerText(),/रात्रिमान.*घटी/);
    assert.match(await duration.locator("..").innerText(),/वैदिक घड़ी/);
    assert.equal(await page.locator(".sun-moon-time-card").getByText("दिनमान",{exact:true}).count(),0);
    assert.match(await transitions.locator("..").innerText(),/नक्षत्र/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.locator(".special-punya-kaal-sentinel").last().scrollIntoViewIfNeeded();
    if(staged){
      const daily = await page.locator(".special-punya-kaal-card").innerText();
      assert.match(daily,/वैधृति महापात/);
      assert.match(daily,/स्पर्श [^\n]+मोक्ष /);
      assert.equal(await page.locator(".special-punya-kaal-card a").getAttribute("href"),"https://ourhindudharm.blogspot.com/p/shubh-muhurat.html?year=2026&month=03&specialFocus=2026-03-19&specialType=vaidhriti-mahapat#special-punya-kaal");
    }else{
      await page.waitForTimeout(1000);
      assert.equal(await page.locator(".special-punya-kaal-card").count(),0);
    }
    await page.goto(origin + "/p/panchang-today.html?date=2026-03-19");
    await page.locator(".special-punya-kaal-sentinel").last().scrollIntoViewIfNeeded();
    const canonical="https://ourhindudharm.blogspot.com/p/shubh-muhurat.html?year=2026&month=03&specialFocus=2026-03-19&specialType=vaidhriti-mahapat#special-punya-kaal";
    if(staged)assert.equal(await page.locator(".special-punya-kaal-card a").getAttribute("href"),canonical);
    // Let any deferred calculation request from the daily page finish before
    // attributing subsequent requests to the monthly page.
    await page.waitForLoadState("networkidle");
    const runtimeBeforeMonthly=localRuntimeRequests;
    // Varuni is relocated with Mahapata. Ordinary monthly cards remain.
    await page.goto("https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html?year=2026&month=03");
    const bloggerVaruni=page.locator("#events .event").filter({hasText:"वारुणी योग"});
    await page.locator("#events .event").first().waitFor({state:"visible"});
    assert.equal(await bloggerVaruni.count(),0);
    assert.equal(localRuntimeRequests,runtimeBeforeMonthly,"Blogger monthly must not request the local runtime");
    assert.equal(await page.locator("#special-punya-kaal").count(),0);
    if(staged===true){
      // Owner's 2 January screenshot: Saturday's Hutashana and Mrityu.
      await page.clock.setFixedTime(new Date("2027-01-02T14:00:00+05:30"));
      await page.goto(origin+"/index.html?date=2027-01-02");
      const yogas=page.locator("#classicalYogasCard");
      await yogas.waitFor({state:"visible",timeout:30000});
      await yogas.locator(".classical-yoga-details > summary").click();
      for(const [name,formation] of [
        ["हुताशन योग",/शनिवार.*एकादशी/],
        ["मृत्यु योग",/शनिवार.*पूर्णा.*पंचमी.*दशमी/]
      ]){
        const trigger=yogas.locator('[data-yoga-knowledge="'+name+'"]');
        await trigger.click();
        const dialog=page.locator('dialog[aria-labelledby="ohd-classical-yoga-title"]');
        await dialog.waitFor({state:"visible"});
        assert.match(await dialog.innerText(),/योग कैसे बनता है/);
        assert.match(await dialog.innerText(),formation);
        assert.match(await dialog.innerText(),/ग्रंथ-संदर्भ/);
        const timeline=dialog.locator(".classical-yoga-tyajya-timeline");
        assert.ok(await timeline.count()>0);
        assert.match(await timeline.first().innerText(),/त्याज्य समय.*जनवरी.*तक/s);
        assert.equal(await timeline.first().locator('[aria-hidden="true"] > span').count(),1);
        if(name==="मृत्यु योग")assert.doesNotMatch(await dialog.innerText(),/गोचर चन्द्र/);
        else assert.match(await dialog.innerText(),/गोचर चन्द्र.*प्रथम याम.*केवल यात्रा/s);
        assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await dialog.getByRole("button",{name:"बंद करें"}).click();
        await dialog.waitFor({state:"detached"});
        assert.ok(await trigger.evaluate(el=>document.activeElement===el));
      }
    }
    // Test the real daily card on a fixed current IST date, not the host's date.
    await page.clock.setFixedTime(new Date("2026-03-18T12:00:00Z"));
    await page.goto(origin + "/index.html?date=2026-03-18");
    if(staged){
      const upcoming=page.locator(".upcoming-mahapata-card");
      await upcoming.waitFor({state:"visible"});
      assert.match(await upcoming.innerText(),/आगामी महापात पुण्यकाल/);
      assert.equal(await upcoming.locator("a").getAttribute("href"),canonical);
      await page.clock.setFixedTime(new Date("2026-03-19T00:00:00Z"));
      await page.goto(origin + "/index.html?date=2026-03-19");
      await upcoming.waitFor({state:"visible"});
      assert.match(await upcoming.innerText(),/अभी महापात पुण्यकाल/);
      await page.clock.setFixedTime(new Date("2026-03-19T02:00:00Z"));
      await page.goto(origin + "/index.html?date=2026-03-19");
      await upcoming.waitFor({state:"visible"});
      assert.match(await upcoming.innerText(),/आगामी महापात पुण्यकाल/);
      assert.equal(await upcoming.locator("a").getAttribute("href"),"https://ourhindudharm.blogspot.com/p/shubh-muhurat.html?year=2026&month=04&specialFocus=2026-04-01&specialType=vyatipata-mahapat#special-punya-kaal");
    }else{
      await page.locator(".special-punya-kaal-sentinel").last().scrollIntoViewIfNeeded();
      assert.equal(await page.locator(".upcoming-mahapata-card").isVisible(),false);
    }
    if(staged){
      // Owner's phone screenshot: Jan 11-12 Vishti across civil midnight.
      // Actual clock-based status, Kashyapa limb times, and both parihara rows.
      for(const [date,clock,status] of [
        ["2027-01-11","2027-01-02T12:00:00+05:30","आगामी"],
        ["2027-01-12","2027-01-12T06:00:00+05:30","चल रही है"],
        ["2027-01-12","2027-01-12T13:00:00+05:30","समाप्त हो चुकी है"]
      ]){
        await page.clock.setFixedTime(new Date(clock));
        await page.goto(origin+"/p/panchang-today.html?date="+date);
        const bhadra=page.locator('[data-ohd-card="bhadra"]');
        await bhadra.locator('[data-ohd-bhadra-highlight="मुख"]').waitFor({state:"visible",timeout:30000});
        const disclosure=bhadra.locator('[data-ohd-bhadra-limbs]');
        const summary=disclosure.locator("summary");
        assert.equal(await summary.innerText(),"सभी छह अंग दिखाएँ");
        assert.equal(await disclosure.locator('[data-ohd-bhadra-part="गल"]').isVisible(),false);
        await summary.click();
        assert.equal(await summary.innerText(),"अंग छुपाएँ");
        assert.equal(await bhadra.locator('[data-ohd-bhadra-highlight="मुख"]').isVisible(),false);
        await bhadra.locator('[data-ohd-bhadra-part="मुख"]').waitFor({state:"visible"});
        assert.ok((await bhadra.locator(".label").innerText()).includes(status),status);
        assert.doesNotMatch(await bhadra.locator(".label").innerText(),/उपलब्ध/);
        const limbs=bhadra.locator('[data-ohd-bhadra-part]');
        assert.deepEqual(await limbs.evaluateAll(rows=>rows.map(row=>row.dataset.ohdBhadraPart)),["मुख","गल","वक्ष","नाभि","कटि","पुच्छ"]);
        const times=await limbs.locator("span").allTextContents();
        assert.ok(times.every(time=>/\d{2}:\d{2}.*से.*\d{2}:\d{2}/s.test(time)),"each limb has a start and end");
        for(let i=1;i<times.length;i++)assert.equal(times[i-1].split(" से ")[1].replace(/ तक$/,""),times[i].split(" से ")[0],"adjacent limbs must share their boundary");
        assert.match(await bhadra.locator('[data-ohd-bhadra-part="मुख"]').innerText(),/11 जनवरी.*10:33[\s\S]*12 जनवरी.*12:4[12]/);
        assert.match(await bhadra.locator('[data-ohd-bhadra-part="पुच्छ"]').innerText(),/12 जनवरी.*10:11[\s\S]*12 जनवरी.*11:29/);
        assert.match(await bhadra.innerText(),/दिन\/रात्रि परिहार[\s\S]*07:05[\s\S]*11:29/);
        assert.match(await bhadra.innerText(),/काश्यप अंग-विभाग/);
        assert.match(await bhadra.innerText(),/रत्नमाला[\s\S]*5वाँ \/ 8वाँ प्रहर/);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await summary.click();
        assert.equal(await summary.innerText(),"सभी छह अंग दिखाएँ");
        assert.equal(await bhadra.locator('[data-ohd-bhadra-highlight="मुख"]').isVisible(),true);
        assert.equal(await disclosure.locator('[data-ohd-bhadra-part="गल"]').isVisible(),false);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
