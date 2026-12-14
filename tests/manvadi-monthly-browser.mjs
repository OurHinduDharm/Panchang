import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";

const root=resolve(".");
const origin="https://ourhindudharm.github.io";
const bloggerCdn="https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main";
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html; charset=utf-8",".json":"application/json",".css":"text/css"};
// Same pinned browser dependency mapping as the existing monthly browser tests.
const panchang=await build({
  stdin:{contents:'export { getPanchangam } from "@ishubhamx/panchangam-js/dist/core/panchangam.js"; export { Observer } from "astronomy-engine";',resolveDir:root},
  bundle:true,write:false,platform:"browser",format:"esm",
  banner:{js:'import * as sharedAstronomy from "https://esm.sh/astronomy-engine@2.1.19"; const require = name => { if (name === "https://esm.sh/astronomy-engine@2.1.19") return sharedAstronomy; throw new Error("Unexpected require: " + name); };'},
  plugins:[{name:"shared-observer",setup(b){b.onResolve({filter:/^astronomy-engine$/},()=>({path:"https://esm.sh/astronomy-engine@2.1.19",external:true}));}}]
});
const browser=await chromium.launch();
try{
 for(const approvedFixture of [false,true]){
  const context=await browser.newContext({viewport:{width:320,height:844},timezoneId:"Asia/Kolkata"});
  await context.route("**/*",async route=>{
    const url=new URL(route.request().url());
    let pathname=url.pathname;
    const headers={"Access-Control-Allow-Origin":"*"};
    if(url.origin==="https://nominatim.openstreetmap.org"&&url.searchParams.get("q")==="London")
      return route.fulfill({headers,json:[{display_name:"London, UK",lat:"51.5072",lon:"-0.1276",
        address:{city:"London",country:"UK",country_code:"gb"}}]});
    if(url.origin==="https://nominatim.openstreetmap.org"&&pathname==="/search")
      return route.fulfill({headers,json:[{display_name:"देहरादून, उत्तराखंड, भारत",lat:"30.3165",lon:"78.0322",
        address:{city:"देहरादून",state:"उत्तराखंड",country:"भारत",country_code:"in"}}]});
    if(url.origin==="https://esm.sh"&&pathname==="/@ishubhamx/panchangam-js@3.0.0")
      return route.fulfill({headers,contentType:"text/javascript",body:panchang.outputFiles[0].text});
    if(url.origin==="https://esm.sh"&&pathname==="/astronomy-engine@2.1.19")
      pathname="/node_modules/astronomy-engine/esm/astronomy.js";
    else if(url.origin==="https://ourhindudharm.github.io"&&pathname.startsWith("/Panchang/"))pathname=pathname.slice("/Panchang".length);
    else if(url.href.startsWith(bloggerCdn+"/"))pathname=url.href.slice(bloggerCdn.length);
    else if(url.origin!==origin&&url.origin!=="https://ourhindudharm.blogspot.com")return route.abort();
    if(pathname==="/p/masik-vrat-parv.html")pathname="/docs/monthly-vrat-parv-blogger-snippet.html";
    const month=pathname.match(/^\/data\/festivals\/2030-(\d{2})\.json$/);
    if(month){
      const data=JSON.parse(await readFile(resolve(root,"."+pathname),"utf8"));
      // The default case serves the actual public catalog. Exercise the
      // widget's approval boundary by staging just these entries as pending.
      if(!approvedFixture){
        for(const event of data.events.filter(e=>e.manvadiSlot)){
          event.reviewStatus="needs-review";
          event.showReviewStatus=true;
        }
      }
      return route.fulfill({headers,contentType:"application/json",body:JSON.stringify(data)});
    }
    const file=resolve(root,"."+pathname);
    if(!file.startsWith(root+sep))return route.abort();
    try{return route.fulfill({headers,contentType:mime[extname(file)]??"application/octet-stream",body:await readFile(file)});}
    catch{return route.fulfill({status:404});}
  });
  const page=await context.newPage();
  const cards=page.locator("#events .event");
  const byTitle=(title,date)=>cards.and(page.locator('[data-event-title="'+title+'"]'+(date?'[data-date="'+date+'"]':"")));
  for(const host of [origin+"/monthly-vrat-parv.html","https://ourhindudharm.blogspot.com/p/masik-vrat-parv.html"]){
    await page.goto(host+"?year=2030&month=04&m=1&focus=2030-04-05#events");
    const matsya=byTitle("मत्स्य जयंती","2030-04-05");
    await matsya.waitFor({state:"visible"});
    assert.ok((await matsya.locator('a[href*="About-Lord-Matsya"]').count())>=1);
    const manu=byTitle("स्वायम्भुव मन्वादि तिथि","2030-04-06");
    if(!approvedFixture){
      assert.equal(await manu.count(),0);
      await page.goto(host+"?year=2030&month=04&m=1&review=1&focus=2030-04-06#events");
      await manu.waitFor({state:"visible"});
      assert.match(await manu.innerText(),/समीक्षा बाकी/);
      assert.equal(await manu.getByRole("link",{name:"Google Calendar में जोड़ें"}).count(),0);
    }else{
      await manu.waitFor({state:"visible"});
      const google=manu.getByRole("link",{name:"Google Calendar में जोड़ें"});
      // Calendar export is scope-restricted; if offered, the date must
      // be the independent Manvadi day, never the combined card date.
      if(await google.count()){
        assert.equal(new URL(await google.getAttribute("href")).searchParams.get("dates"),"20300406/20300407");
      }
    }
    assert.equal(await manu.count(),1);
    assert.match(await manu.locator(".desc").first().innerText(),/5 अप्रैल.*ग्राह्य है/);
    assert.match(await manu.locator(".desc").first().innerText(),/यदि इस मन्वादि पर उपवास करना हो/);
    const panchangLink=manu.getByRole("link",{name:"इस दिन का पंचांग देखें"});
    assert.equal(new URL(await panchangLink.getAttribute("href")).searchParams.get("date"),"2030-04-06");
    const clear=page.locator("#ohd-monthly-festivals .location-search > button.location-clear");
    const location=page.locator("#locationInput");
    const search=page.locator("#searchInput");
    const clearState=()=>page.locator(".location-search").evaluate(el=>({
      markup:el.outerHTML,value:el.querySelector("input")?.value,
      controls:Array.from(el.querySelectorAll("button"),button=>({label:button.getAttribute("aria-label"),hidden:button.hidden,display:getComputedStyle(button).display,visibility:getComputedStyle(button).visibility,width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height}))
    }));
    assert.equal(await clear.count(),1,"one clear button on both hosts: "+JSON.stringify(await clearState()));
    assert.equal(await clear.getAttribute("aria-label"),"स्थान खोज मिटाएँ");
    assert.match(await location.inputValue(),/पिथौरागढ़/,"initial selected city");
    assert.ok(await clear.isVisible(),"clear visible for prefilled city: "+JSON.stringify(await clearState()));
    await location.fill("दिल्ली");
    assert.ok(await clear.isVisible(),"clear visible for typed city: "+JSON.stringify(await clearState()));
    for(const viewport of [{width:320,height:844},{width:390,height:844},{width:844,height:390}]){
      await page.setViewportSize(viewport);
      assert.ok(await manu.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Manvadi card must fit "+viewport.width+"px");
      const rect=await location.boundingBox(),button=await clear.boundingBox();
      assert.ok(rect&&button&&button.x>=rect.x-1&&button.x+button.width<=rect.x+rect.width+1,"clear button must stay inside the location input");
      assert.equal(await manu.locator(".title").evaluate(el=>getComputedStyle(el).fontSize),"17px");
      assert.equal(await manu.locator(".desc").first().evaluate(el=>getComputedStyle(el).fontSize),"15px");
      assert.equal(await search.evaluate(el=>getComputedStyle(el).fontSize),"16px");
    }
    await page.setViewportSize({width:390,height:844});
    await clear.click();
    assert.equal(await location.inputValue(),"");
    assert.equal(await clear.isVisible(),false);
    assert.match(await page.locator("#locationStatus").innerText(),/पिथौरागढ़/,"clearing search must not change selected city");
    await location.fill("दिल्ली");
    assert.equal(await clear.isVisible(),true);
    await search.fill("०५ अप्रैल");
    await matsya.waitFor({state:"visible"});
    await manu.waitFor({state:"hidden"});
    await search.fill("2030-04-06");
    await manu.waitFor({state:"visible"});
    await matsya.waitFor({state:"hidden"});
    await search.fill("०५/०४/२०३०");
    await matsya.waitFor({state:"visible"});
    await manu.waitFor({state:"hidden"});
    await search.fill("06.04.2030");
    await manu.waitFor({state:"visible"});
    await matsya.waitFor({state:"hidden"});
    const adDisplays=await matsya.evaluate(el=>{
      const mockAd=document.createElement("div");
      mockAd.className="google-auto-placed";
      el.appendChild(mockAd);
      try {
        const hidden=getComputedStyle(el).display;
        el.hidden=false;
        const visible=getComputedStyle(el).display;
        return {hidden,visible};
      } finally {
        el.hidden=true;
        mockAd.remove();
      }
    });
    assert.deepEqual(adDisplays,{hidden:"none",visible:"grid"},"auto ads must not break the festival filter");
    const festivalClear=page.getByRole("button",{name:"पर्व खोज मिटाएँ"});
    assert.equal(await festivalClear.innerText(),"\u00d7");
    await festivalClear.click();
    assert.equal(await search.inputValue(),"");
    assert.equal(await festivalClear.isVisible(),false);
    await matsya.waitFor({state:"visible"});
    await page.locator("#monthSelect").selectOption("07");
    const ch=byTitle("चाक्षुष मन्वादि तिथि","2030-07-15");
    await ch.waitFor({state:"visible"});
    const july=new URL(page.url());
    assert.equal(july.searchParams.get("year"),"2030");
    assert.equal(july.searchParams.get("month"),"07");
    assert.equal(july.searchParams.get("m"),"1");
    assert.equal(july.searchParams.get("review"),approvedFixture?null:"1");
    assert.equal(july.searchParams.has("focus"),false);
    assert.equal(july.hash,"");
    await page.reload();
    await ch.waitFor({state:"visible"});
    assert.equal(await page.locator("#monthSelect").inputValue(),"07");
    const kokila=byTitle("कोकिला व्रत / व्यास पूजा","2030-07-14");
    await byTitle("आषाढ़ पूर्णिमा व्रत","2030-07-14").waitFor({state:"visible"});
    assert.equal(await kokila.count(),1);
    assert.match(await ch.locator(".desc").first().innerText(),/14 जुलाई.*ग्राह्य है/);
    await page.locator("#monthSelect").selectOption("08");
    const krishna=byTitle("भाद्रपद कृष्ण अष्टमी मन्वादि","2030-08-21");
    await krishna.waitFor({state:"visible"});
    const publicManvadi=await krishna.locator(".desc").first().innerText();
    assert.match(publicManvadi,/अमान्त मास-पद्धति में इसे श्रावण कृष्ण अष्टमी/);
    assert.match(publicManvadi,/श्राद्ध.*तर्पण.*दान/);
    assert.doesNotMatch(publicManvadi,/भौत्य|इन्द्रसावर्णि|क्रमाधारित|प्रत्यक्ष संयुक्त विधान/);
    assert.ok(await krishna.evaluate(el=>el.scrollWidth<=el.clientWidth+1));

    await page.goto(host+"?year=2026&month=02");
    const shivaTitle="महाशिवरात्रि / मासिक शिवरात्रि व्रत";
    const shiva=byTitle(shivaTitle,"2026-02-15");
    const calendar=shiva.getByRole("link",{name:"Google Calendar में जोड़ें"});
    await calendar.waitFor({state:"visible"});
    const calendarUrl=new URL(await calendar.getAttribute("href"));
    assert.equal(calendarUrl.searchParams.get("text"),shivaTitle);
    assert.equal(calendarUrl.searchParams.get("dates"),"20260215/20260216");
    if(approvedFixture){
      // Seed exactly the public ID used by the daily page, then load the
      // same monthly entry in the same origin after an explicit city choice.
      await page.evaluate(()=>localStorage.setItem("ohdPanchangCityId","geonames:1253405"));
      await page.reload();
      const status=page.locator("#locationStatus");
      await page.waitForFunction(()=>/Varanasi/.test(document.querySelector("#locationStatus")?.textContent));
      assert.match(await status.innerText(),/Varanasi/);
      const dailyLink=shiva.getByRole("link",{name:"इस दिन का पंचांग देखें"});
      const varanasi=new URL(await dailyLink.getAttribute("href"));
      assert.equal(varanasi.searchParams.get("locElevationStatus"),"estimated");
      await location.fill("देहरादून");
      await location.press("Enter");
      await page.getByRole("option",{name:"देहरादून, उत्तराखंड, भारत"}).click();
      await page.waitForFunction(()=>localStorage.getItem("ohdPanchangCityId")==="profile:dehradun");
      await page.reload();
      await page.waitForFunction(()=>/देहरादून/.test(document.querySelector("#locationStatus")?.textContent));
      assert.match(await location.inputValue(),/देहरादून/);
      if(host.startsWith("https://ourhindudharm.blogspot.com/")){
        const day=await context.newPage();
        async function readLinkedDay(url){
          assert.equal(url.origin+url.pathname,"https://ourhindudharm.blogspot.com/p/panchang-today.html");
          await day.goto(origin+"/index.html"+url.search);
          await day.waitForFunction(()=>"__ohdPanchangLocation" in window);
          assert.equal(await day.locator("#dateInput").inputValue(),"2026-02-15");
          return day.evaluate(()=>window.__ohdPanchangLocation);
        }
        const estimated=await readLinkedDay(varanasi);
        assert.deepEqual([estimated.city,estimated.elevationStatus],["Varanasi","estimated"]);
        const provided=await readLinkedDay(new URL(await dailyLink.getAttribute("href")));
        assert.deepEqual([provided.city,provided.elevationStatus],["देहरादून","provided"]);
        await location.fill("London");
        await location.press("Enter");
        await page.getByRole("option",{name:"London, UK"}).click();
        await page.waitForFunction(()=>document.querySelector("#locationStatus").textContent.includes("Europe/London"));
        const london=new URL(await dailyLink.getAttribute("href"));
        assert.equal(london.searchParams.has("locElevation"),false);
        const unknown=await readLinkedDay(london);
        assert.deepEqual([unknown.city,unknown.timeZone,unknown.elevationStatus],["London","Europe/London","unknown"]);
        london.searchParams.set("locElevation","0");
        assert.equal((await readLinkedDay(london)).elevationStatus,"unknown","ambiguous zero from an old monthly link");
        london.searchParams.set("locElevationStatus","provided");
        const seaLevel=await readLinkedDay(london);
        assert.deepEqual([seaLevel.elevation,seaLevel.elevationStatus],[0,"provided"]);
        london.searchParams.delete("locLon");
        assert.equal(await readLinkedDay(london),null,"incomplete location must ask for a city");
        assert.match(await day.locator("#selectedCity").innerText(),/शहर चुनें/);
        await day.close();
      }
    }
  }
  await context.close();
 }
 console.log("Manvadi mobile preview: both page entry points; review/approval boundary, independent dates, original link and 320/390px layout verified.");
}finally{await browser.close();}
