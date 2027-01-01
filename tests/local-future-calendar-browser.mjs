import assert from "node:assert/strict";
import {publicDeviJayantiCards} from "../festival-public-scope.mjs";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";

const root=resolve(".");
const site="https://ourhindudharm.github.io/Panchang";
const blogger="https://ourhindudharm.blogspot.com";
const panchang=await build({
  // Use the pinned package's real browser-compatible modules. Its Node
  // entry also loads the unrelated Kundli file exporter.
  stdin:{contents:`
    export { getPanchangam } from "@ishubhamx/panchangam-js/dist/core/panchangam.js";
    export { Observer } from "astronomy-engine";
    export { getAyanamsa } from "@ishubhamx/panchangam-js/dist/core/ayanamsa.js";
    export { getPlanetaryPosition } from "@ishubhamx/panchangam-js/dist/core/planetary.js";
    export { getGrahana } from "@ishubhamx/panchangam-js/dist/eclipse/index.js";
    export { getSunrise, getSunset, getMoonrise, getTithi, getPaksha, getMasa, getNakshatra, getYoga, getRashi,
      findTithiStart, findTithiEnd, findNakshatraEnd, findTithiTransitions, findNakshatraTransitions,
      findYogaTransitions, findKaranaTransitions } from "@ishubhamx/panchangam-js/dist/core/calculations.js";
  `,resolveDir:root},
  bundle:true,write:false,platform:"browser",format:"esm",
  banner:{js:'import * as sharedAstronomy from "https://esm.sh/astronomy-engine@2.1.19"; const require = name => { if (name === "https://esm.sh/astronomy-engine@2.1.19") return sharedAstronomy; throw new Error("Unexpected require: " + name); };'},
  plugins:[{name:"shared-observer",setup(b){b.onResolve({filter:/^astronomy-engine$/},()=>({path:"https://esm.sh/astronomy-engine@2.1.19",external:true}));}}]
});
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html; charset=utf-8",".json":"application/json",".css":"text/css"};
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:"Asia/Kolkata"});
 let workerRequests=0,canonicalRequests=0,annualGate=null,blockAnnualAsFailure=false,mapSearches=0;
 await context.route("**/*",async route=>{
   const url=new URL(route.request().url()),headers={"Access-Control-Allow-Origin":"*"};
   let path=url.pathname;
   if(url.origin==="https://nominatim.openstreetmap.org"){
     mapSearches++;
     if(url.searchParams.get("q")==="मुंबई"){
       return route.fulfill({headers,contentType:"application/json",body:JSON.stringify([{
         display_name:"Mumbai, Maharashtra, India",name:"Mumbai",lat:"19.07283",lon:"72.88261",
         address:{city:"Mumbai",state:"Maharashtra",country:"भारत",country_code:"in"}
       }])});
     }
     return route.fulfill({headers,contentType:"application/json",body:JSON.stringify([{
       display_name:"Unindexed village, India",name:"Unindexed village",lat:"25",lon:"83",
       address:{village:"Unindexed village",country_code:"in"}
     }])});
   }
   if(url.origin==="https://esm.sh"&&path==="/@ishubhamx/panchangam-js@3.0.0"){
     // Keep the worker's async module startup in the test even when CI
     // serves the pinned engine from local files.
     await new Promise(resolve=>setTimeout(resolve,150));
     return route.fulfill({headers,contentType:"text/javascript",body:panchang.outputFiles[0].text});
   }
   if(url.origin==="https://esm.sh"&&path==="/astronomy-engine@2.1.19"||
      url.origin==="https://cdn.jsdelivr.net"&&path==="/npm/astronomy-engine@2.1.19/esm/astronomy.js")
     path="/node_modules/astronomy-engine/esm/astronomy.js";
   else if(url.href.startsWith(site+"/"))path=path.slice("/Panchang".length);
   else if(url.href.startsWith("https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main/"))
     path=path.slice("/gh/OurHinduDharm/Panchang@main".length);
   else if(url.origin===blogger&&path==="/p/masik-vrat-parv.html")
     path="/docs/monthly-vrat-parv-blogger-snippet.html";
   else return route.abort();
   if(path.endsWith("/festival-local-year-worker.mjs")){workerRequests++;console.log("LOCAL_WORKER_MODULE",url.href);}
   if(path==="/data/festivals/partial-2032.json")canonicalRequests++;
   if(path==="/scripts/calculate-local-partial-festival-year.mjs"){
     if(annualGate)await annualGate;
     if(blockAnnualAsFailure)return route.fulfill({status:503,headers});
   }
   const file=resolve(root,"."+path);
   if(!file.startsWith(root+sep))return route.abort();
   try{return route.fulfill({headers,contentType:mime[extname(file)]??"application/octet-stream",body:await readFile(file)});}
   catch{return route.fulfill({status:404,headers});}
 });
 const page=await context.newPage();
 page.on("console",m=>console.log("BROWSER_CONSOLE",m.type(),m.text().slice(0,700)));
 page.on("pageerror",e=>console.log("BROWSER_ERROR",e.message));
 context.on("requestfailed",r=>console.log("BROWSER_REQUEST_FAILED",r.url(),r.failure()?.errorText));
 await context.addInitScript(()=>{
   const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker {
     constructor(...args){super(...args);console.info("LOCAL_WORKER_CREATED");
       this.addEventListener("error",e=>console.error("LOCAL_WORKER_ERROR",e.message,e.filename,e.lineno));
       this.addEventListener("message",e=>{
         console.info("LOCAL_WORKER_REPLY",e.data?.type??e.data?.error??("count="+e.data?.data?.eventCount));
         // Record the actual audited worker output for DOM parity, not a fixed
         // card count that becomes stale whenever another festival is integrated.
         if(e.data?.data?.status==="partial"&&!e.data.type&&Array.isArray(e.data.data.events))
           window.__testAnnualEvents=e.data.data.events;
       });
     }
   };
 });
 // The Pithoragarh cache must show fasting separately from the ordinary
 // Purnima even when both use the same civil day, including the last year.
 await page.goto(blogger+"/p/masik-vrat-parv.html?m=1&year=2040&month=12");
 const purnimaPair=page.locator('#events article.event[data-date="2040-12-18"] .title');
 await purnimaPair.filter({hasText:/^मार्गशीर्ष पूर्णिमा व्रत$/}).waitFor({timeout:30000});
 assert.equal(await purnimaPair.filter({hasText:/^मार्गशीर्ष पूर्णिमा$/}).count(),1);
 assert.equal(await purnimaPair.filter({hasText:/^मार्गशीर्ष पूर्णिमा व्रत$/}).count(),1);
 // Completed partial lists are normal calendar results, not a loading notice.
 await page.goto(blogger+"/p/masik-vrat-parv.html?m=1&year=2031&month=12");
 const sankashti=page.locator('#events .event[data-date="2031-12-02"]').filter({hasText:"गणाधिप संकष्टी चतुर्थी"});
 await sankashti.locator(".muhurta-box").waitFor({timeout:30000});
 assert.equal(await sankashti.count(),1);
 assert.equal(await page.locator("#events > .note").count(),0);
 assert.equal(await page.locator("#events").getAttribute("data-stage"),"ready");
 // The regular approved July card gets the chosen city's window,
 // not a sunrise-time guess or a second Ashadha start card.
 await page.goto(blogger+"/p/masik-vrat-parv.html?m=1&year=2027&month=07");
 const ashadaCard=page.locator('#events .event[data-date="2027-07-04"]').filter({hasText:/आषाढ़ गुप्त नवरात्र प्रारं/});
 const ashadaMuhurta=ashadaCard.locator(".muhurta-box").filter({hasText:"घटस्थापना मुहूर्त"});
 await ashadaMuhurta.waitFor({timeout:30000});
 assert.equal(await ashadaCard.count(),1);
 assert.equal(await ashadaMuhurta.count(),1);
 assert.match(await ashadaMuhurta.innerText(),/0?8:32.*0?9:53/s);
 assert.match(await ashadaCard.getByRole("link",{name:"Google Calendar में जोड़ें"}).getAttribute("href"),/20270704(?:%2F|\/)20270705/);
 assert.equal(await page.locator('#events .event[data-date="2027-07-04"]').filter({hasText:/आषाढ़ कृष्ण अमावस्या/}).locator(".muhurta-box").count(),0);
 await page.locator("#locationInput").fill("मुंबई");
 await page.locator("#locationSearchBtn").click();
 await page.getByRole("option",{name:/^Mumbai,/}).first().click();
 await page.waitForFunction(()=>[...document.querySelectorAll('#events .event[data-date="2027-07-04"] .muhurta-box')]
   .some(b=>b.textContent.includes("घटस्थापना मुहूर्त")&&b.textContent.includes("10:30")),{},{timeout:30000});
 assert.match(await page.locator("#locationStatus").innerText(),/Mumbai/);
 assert.equal(await ashadaMuhurta.count(),1);
 assert.match(await ashadaMuhurta.innerText(),/0?8:32.*10:30/s);
 console.log("ASHADHA_CARD_CITY_WINDOWS=2027-07-04 Pithoragarh 08:32–09:53; Mumbai 08:32–10:30");

 for(const host of [site+"/monthly-vrat-parv.html",blogger+"/p/masik-vrat-parv.html"]){
   // Restore an existing selected city ID using the same real page mechanism.
   // Use the existing supported Varanasi preset, not a mocked annual reply.
   await page.goto(host+"?year=2032&month=01");
   await page.evaluate(()=>localStorage.setItem("ohdPanchangCityId","geonames:1253405"));
   const requestsBefore=workerRequests;
   let releaseAnnual;
   annualGate=new Promise(resolve=>{releaseAnnual=resolve;});
   await page.reload();
   await page.waitForFunction(()=>/Varanasi/.test(document.querySelector("#locationStatus")?.textContent??""));
   const started=Date.now();
   const cards=page.locator("#events .event");
   const waitForStage=(month,stage,count)=>page.waitForFunction(({month,stage,count})=>{
     const cards=[...document.querySelectorAll("#events .event")];
     return document.querySelector("#events")?.dataset.stage===stage &&
       cards.length===count && cards.every(c=>c.dataset.date.startsWith("2032-"+month+"-"));
   },{month,stage,count},{timeout:30000});
   const identities=()=>cards.evaluateAll(cards=>cards.map(c=>c.dataset.date+"::"+c.dataset.eventTitle));
   let firstJan,firstMs;
   try{
     await waitForStage("01","month-first",12);
     firstMs=Date.now()-started;
     firstJan=await identities();
     assert.match(await page.locator("#events .note").first().innerText(),/Varanasi.*लोड हो रहे/);
     // A different visible month can be prioritized even while annual
     // resources are not yet available; there is no second city worker.
     const countAfter=workerRequests;
     await page.locator("#monthSelect").selectOption("02");
     await waitForStage("02","month-first",11);
     await page.locator("#monthSelect").selectOption("01");
     await waitForStage("01","month-first",12);
     assert.deepEqual(await identities(),firstJan);
     assert.equal(workerRequests,countAfter);
     assert.ok(workerRequests>requestsBefore,"real module Worker was loaded");
   }finally{
     releaseAnnual();annualGate=null;
   }
   await page.waitForFunction(()=>Array.isArray(window.__testAnnualEvents)&&document.querySelector("#events")?.dataset.stage==="ready",{},{timeout:30000});
   const expectedJanuary=publicDeviJayantiCards(await page.evaluate(()=>window.__testAnnualEvents.filter(x=>x.date.startsWith("2032-01-")))).map(x=>x.date+"::"+x.title);
   assert.ok(expectedJanuary.length>=19,"retain earlier January coverage plus Shakambhari");
   assert.ok(expectedJanuary.some(id=>id.endsWith("::श्री शाकंभरी माता जयंती")),"local annual Shakambhari is present");
   await waitForStage("01","ready",expectedJanuary.length);
   const january=await identities();
   assert.deepEqual([...january].sort(),expectedJanuary.sort(),"display every locally calculated January card exactly once");
   assert.ok(firstJan.every(id=>january.includes(id)),"first cards remain unchanged in the audited list");
   const countAfter=workerRequests,warm=Date.now();
   await page.locator("#monthSelect").selectOption("02");
   const february=publicDeviJayantiCards(await page.evaluate(()=>window.__testAnnualEvents.filter(x=>x.date.startsWith("2032-02-")))).map(x=>x.date+"::"+x.title);
   assert.ok(february.length>=22,"retain all earlier February festival coverage");
   assert.ok(february.some(id=>id.endsWith("::श्री षोडशी महाविद्या जयंती")),"merged Devi Jayanti must be available");
   await waitForStage("02","ready",february.length);
   assert.deepEqual((await identities()).sort(),february.sort(),"render every independently audited February card exactly once");
   const warmMs=Date.now()-warm;
   assert.equal(workerRequests,countAfter,"same-city cached month switch does not start a worker");
   assert.ok(warmMs<10000,"cached month switch should not repeat annual calculation");
   assert.ok(await cards.first().evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   console.log("LOCAL_BROWSER_TIMING="+JSON.stringify({host,firstMs,warmMs,firstCount:firstJan.length,janCount:january.length,canonicalRequests}));
 }
 // Independently exercise the six Sharad Saraswati cards in the real
 // monthly widget for the Pithoragarh observer, not only the annual cache.
 await page.goto(blogger+"/p/masik-vrat-parv.html?year=2035&month=10");
 await page.evaluate(()=>localStorage.setItem("ohdPanchangCityId","profile:pithoragarh-project-target"));
 await page.reload();
 await page.waitForFunction(()=>/पिथौरागढ़|Pithoragarh/i.test(document.querySelector("#locationStatus")?.textContent??""),{},{timeout:30000});
 await page.waitForFunction(()=>document.querySelector("#events")?.dataset.stage==="ready",{},{timeout:60000});
 // The audited list renders before same-date timing enrichment. Wait
 // for all six reconciled cards, and fail if any one is never enriched.
 await page.waitForFunction(()=>[...document.querySelectorAll("#events .saraswati-location")]
   .filter(el=>/पिथौरागढ़|Pithoragarh/i.test(el.textContent)).length===6,{},{timeout:30000});
 const saraswati=await page.locator("#events .event").evaluateAll(nodes=>nodes.map(card=>({
   date:card.dataset.date,title:card.dataset.eventTitle,text:card.innerText,
   location:card.querySelector(".saraswati-location")?.textContent??""
 })).filter(card=>/सरस्वती|विद्यारम्भम्/.test(card.title)));
 const saraswatiExpected=[
   ["2035-10-08","देवी सरस्वती का आवाहन / स्थापना"],
   ["2035-10-09","सरस्वती पूजा"],
   ["2035-10-10","सरस्वती बलिदान"],
   ["2035-10-10","सरस्वती विसर्जन"],
   ["2035-10-10","दक्षिण सरस्वती पूजा"],
   ["2035-10-12","विद्यारम्भम्"]
 ].map(([date,title])=>date+"::"+title).sort();
 assert.deepEqual(saraswati.map(card=>card.date+"::"+card.title).sort(),saraswatiExpected,
   "Pithoragarh monthly widget must render six separate 2035 Saraswati observances exactly once");
 assert.ok(saraswati.every(card=>card.location.trim()),
   "all six cached Saraswati cards must be enriched from a same-date local Pithoragarh calculation");
 const byTitle=Object.fromEntries(saraswati.map(card=>[card.title,card.text]));
 for(const title of ["देवी सरस्वती का आवाहन / स्थापना","सरस्वती पूजा","सरस्वती बलिदान",
   "सरस्वती विसर्जन","दक्षिण सरस्वती पूजा","विद्यारम्भम्"])
   assert.ok(byTitle[title],"missing Pithoragarh Saraswati card: "+title);
 assert.match(byTitle["देवी सरस्वती का आवाहन / स्थापना"],/आवाहन का विकल्प-मुहूर्त/);
 assert.match(byTitle["देवी सरस्वती का आवाहन / स्थापना"],/06:06.*09:07/);
 assert.match(byTitle["सरस्वती पूजा"],/मुख्य पूजन का मुहूर्त/);
 assert.doesNotMatch(byTitle["सरस्वती बलिदान"],/मुहूर्त/,"do not invent a Balidan muhurta");
 assert.match(byTitle["सरस्वती विसर्जन"],/श्रवण का प्रथम पाद/);
 // Its panchang day is Oct 10 but the actual window is on Oct 11.
 assert.match(byTitle["सरस्वती विसर्जन"],/11\s+\S+\s*·\s*04:2[67].*11:06/i);
 assert.doesNotMatch(byTitle["दक्षिण सरस्वती पूजा"],/मुहूर्त/);
 assert.doesNotMatch(byTitle["विद्यारम्भम्"],/मुहूर्त/);
 console.log("PITHORAGARH_SARASWATI_2035="+JSON.stringify({
   location:await page.locator("#locationStatus").innerText(),
   cards:saraswati.map(({date,title})=>({date,title}))
 }));

 // 2033 starts in September. A direct October load should not wait
 // for a legacy monthly file or lose the local Navami/Dashami evidence.
 await page.goto(blogger+"/p/masik-vrat-parv.html?year=2033&month=10");
 await page.waitForFunction(()=>["दक्षिण सरस्वती पूजा","विद्यारम्भम्"].every(title=>
   [...document.querySelectorAll("#events .event")].some(card=>
     card.dataset.eventTitle===title&&card.querySelector(".saraswati-location"))),{},{timeout:30000});
 const boundaryCards=await page.locator("#events .event").evaluateAll(nodes=>
   nodes.filter(card=>/सरस्वती|विद्यारम्भम्/.test(card.dataset.eventTitle)).map(card=>card.dataset.eventTitle));
 assert.equal(boundaryCards.length,6,"keep all October Saraswati cards across the September start");
 assert.equal(new Set(boundaryCards).size,6,"do not repeat any card across a month boundary");
 console.log("PITHORAGARH_SARASWATI_CROSS_MONTH="+JSON.stringify(boundaryCards));

 // Closing and reopening the page simulates an annual-only resource
 // failure without corrupting or shadowing the month evidence.
 await page.evaluate(()=>localStorage.setItem("ohdPanchangCityId","geonames:1253405"));
 blockAnnualAsFailure=true;
 await page.goto(blogger+"/p/masik-vrat-parv.html?year=2032&month=01");
 const retry=page.getByRole("button",{name:"फिर कोशिश करें"});
 await retry.waitFor({timeout:30000});
 assert.equal(await page.locator("#events .event").count(),12,"annual failure retains actual first cards");
 blockAnnualAsFailure=false;
 await retry.click();
 await page.waitForFunction(()=>document.querySelector("#events")?.dataset.stage==="ready"&&Array.isArray(window.__testAnnualEvents),{},{timeout:30000});
 const retryExpected=publicDeviJayantiCards(await page.evaluate(()=>window.__testAnnualEvents.filter(x=>x.date.startsWith("2032-01-")))).map(x=>x.date+"::"+x.title).sort();
 assert.ok(retryExpected.length>=19);
 assert.deepEqual(await page.locator("#events .event").evaluateAll(cards=>cards.map(c=>c.dataset.date+"::"+c.dataset.eventTitle).sort()),retryExpected);
 // Live search results must use actual public city centres, not OSM
 // district centroids or the default observer. Exercise the normal UI on
 // the Blogger markup with independent observers and no seeded ID change.
 const cityJanuary=new Map();
 for(const [query,name,id] of [["मुंबई","Mumbai","1275339"],["लखनऊ","Lucknow","1264733"],["मुंबई","Mumbai","1275339"],["वाराणसी","Varanasi","1253405"]]){
   const before=mapSearches,workersBefore=workerRequests,canonicalBefore=canonicalRequests;
   const cached=cityJanuary.get(name);
   await page.locator("#locationInput").fill(query);
   await page.locator("#locationSearchBtn").click();
   await page.getByRole("option",{name:new RegExp("^"+name+",")}).first().click();
   await page.waitForFunction(({name})=>document.querySelector("#events")?.dataset.stage==="ready"&&
     document.querySelector("#locationStatus")?.textContent.includes(name)&&
     document.querySelectorAll("#events .event").length>5,{name},{timeout:30000});
   assert.equal(await page.evaluate(()=>localStorage.getItem("ohdPanchangCityId")),"geonames:"+id);
   assert.doesNotMatch(await page.locator("#locationStatus").innerText(),/अज्ञात/);
   assert.equal(mapSearches,before,"known cities do not show same-name districts");
   const rendered=await page.locator("#events .event").evaluateAll(cards=>cards.map(c=>c.dataset.date+"::"+c.dataset.eventTitle).sort());
   assert.equal(canonicalRequests,canonicalBefore,"noncanonical city must not fetch Pithoragarh's calendar");
   if(cached){
     assert.equal(workerRequests,workersBefore,"return to cached Mumbai does not start another annual calculation");
     assert.deepEqual(rendered,cached,"returning to Mumbai restores Mumbai's own dates");
   }else{
     assert.ok(workerRequests>workersBefore,"new city starts independent local worker");
     const annualJanuary=publicDeviJayantiCards(await page.evaluate(()=>window.__testAnnualEvents.filter(x=>x.date.startsWith("2032-01-")))).map(x=>x.date+"::"+x.title).sort();
     assert.deepEqual(rendered,annualJanuary,"displayed city cards equal the actual local worker output");
     cityJanuary.set(name,rendered);
   }
 }
 console.log("LOCAL_CITY_CACHE_ISOLATION="+JSON.stringify([...cityJanuary].map(([name,cards])=>({name,cardCount:cards.length}))));
 await page.locator("#locationInput").fill("Unindexed village");
 await page.locator("#locationSearchBtn").click();
 await page.getByRole("option",{name:"Unindexed village, India"}).click();
 await page.waitForFunction(()=>document.querySelector("#locationStatus")?.textContent.includes("ऊँचाई उपलब्ध नहीं है"));
 assert.equal(await page.locator("#events > .note").count(),0);
 assert.deepEqual(await page.locator("#events .event").evaluateAll(cards=>cards.map(c=>c.dataset.date+"::"+c.dataset.eventTitle).sort()),cityJanuary.get("Varanasi"));
 assert.equal(await page.evaluate(()=>localStorage.getItem("ohdPanchangCityId")),"geonames:1253405");
 await context.close();
}finally{await browser.close();}
