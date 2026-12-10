import assert from "node:assert/strict";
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
 let workerRequests=0,canonicalRequests=0;
 await context.route("**/*",async route=>{
   const url=new URL(route.request().url()),headers={"Access-Control-Allow-Origin":"*"};
   let path=url.pathname;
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
       this.addEventListener("message",e=>console.info("LOCAL_WORKER_REPLY",e.data?.type??e.data?.error??("count="+e.data?.data?.eventCount)));
     }
   };
 });
 for(const host of [site+"/monthly-vrat-parv.html",blogger+"/p/masik-vrat-parv.html"]){
   // Restore an existing selected city ID using the same real page mechanism.
   // Use the existing supported Varanasi preset, not a mocked annual reply.
   await page.goto(host+"?year=2032&month=01");
   await page.evaluate(()=>localStorage.setItem("ohdPanchangCityId","geonames:1253405"));
   const requestsBefore=workerRequests;
   await page.reload();
   await page.waitForFunction(()=>/Varanasi/.test(document.querySelector("#locationStatus")?.textContent??""));
   const started=Date.now();
   try{
     await page.waitForFunction(()=> (/Varanasi/.test(document.querySelector("#events .note")?.textContent??"")&&
       document.querySelectorAll("#events .event").length>5) || document.body.innerText.includes("चुने हुए स्थान की व्रत-पर्व सूची अभी उपलब्ध नहीं हुई"),{},{timeout:185000});
     assert.ok(await page.locator("#events .event").count()>5,"local calculation must return visible cards");
   }catch(e){
     console.log("LOCAL_BROWSER_STATE",JSON.stringify({host,workerRequests,canonicalRequests,status:await page.locator("#locationStatus").innerText(),events:await page.locator("#events").innerText(),body:(await page.locator("body").innerText()).slice(0,1600)}));
     throw e;
   }
   const coldMs=Date.now()-started;
   assert.ok(workerRequests>requestsBefore,"real module Worker was loaded");
   assert.doesNotMatch(await page.locator("#events .note").first().innerText(),/अन्य नगरों में|दिनांक भिन्न/);
   const jan=await page.locator("#events .event").evaluateAll(cards=>cards.map(c=>c.dataset.date));
   assert.ok(jan.every(d=>d.startsWith("2032-01-")));
   const countAfter=workerRequests,warm=Date.now();
   await page.locator("#monthSelect").selectOption("02");
   await page.waitForFunction(()=>document.querySelectorAll("#events .event").length>5&&
     [...document.querySelectorAll("#events .event")].every(c=>c.dataset.date.startsWith("2032-02-")));
   const warmMs=Date.now()-warm;
   assert.equal(workerRequests,countAfter,"same-city month changes reuse the annual result");
   assert.ok(warmMs<10000,"cached month switch should not repeat annual calculation");
   assert.ok(await page.locator("#events .event").first().evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   console.log("LOCAL_BROWSER_TIMING="+JSON.stringify({host,coldMs,warmMs,janCount:jan.length,canonicalRequests}));
 }
 await context.close();
}finally{await browser.close();}
