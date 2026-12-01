import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";
import {buildAnnualManvadiInventory} from "../scripts/generate-annual-festival-review.mjs";
import {buildManvadiCardPreview,reconcile2030ManvadiPreview} from "../scripts/manvadi-card-preview.mjs";

const root=resolve(".");
const read=async path=>JSON.parse(await readFile(resolve(root,path),"utf8"));
const annual=await read("data/ohd-annual-panchang-review-2030.json");
const catalogue=await read("data/festival-content-master.json");
const sourceMonths=await Promise.all(Array.from({length:12},(_,i)=>read("data/festivals/2030-"+String(i+1).padStart(2,"0")+".json")));
const preview=buildManvadiCardPreview({year:2030,inventory:buildAnnualManvadiInventory(annual.dailyPanchang),catalogue,sourceMonths});
const staged=reconcile2030ManvadiPreview({preview,sourceMonths});
assert.equal(staged.publishable,false);
const origin="https://calendar.test";
const bloggerCdn="https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main";
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".json":"application/json",".css":"text/css"};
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
      const data=structuredClone(staged.months[Number(month[1])-1]);
      // Test-only hypothetical approval. Neither production records nor
      // the actual review artifact are modified.
      if(approvedFixture){
        data.status="approved";
        for(const event of data.events){
          if(event.reviewStatus==="needs-review"&&event.title.includes("मन्वादि")){
            event.reviewStatus="approved";event.showReviewStatus=false;
          }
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
    await page.goto(host+"?year=2030&month=04");
    const matsya=byTitle("मत्स्य जयंती","2030-04-05");
    await matsya.waitFor({state:"visible"});
    assert.ok((await matsya.locator('a[href*="About-Lord-Matsya"]').count())>=1);
    const manu=byTitle("स्वायम्भुव मन्वादि तिथि","2030-04-06");
    if(!approvedFixture){
      assert.equal(await manu.count(),0);
      await page.goto(host+"?year=2030&month=04&review=1");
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
    for(const width of [320,390]){
      await page.setViewportSize({width,height:844});
      assert.ok(await manu.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Manvadi card must fit "+width+"px");
    }
    await page.locator("#monthSelect").selectOption("07");
    const ch=byTitle("चाक्षुष मन्वादि तिथि","2030-07-15");
    await ch.waitFor({state:"visible"});
    const kokila=byTitle("कोकिला व्रत / व्यास पूजा / आषाढ़ पूर्णिमा व्रत","2030-07-14");
    assert.equal(await kokila.count(),1);
    assert.match(await ch.locator(".desc").first().innerText(),/14 जुलाई.*ग्राह्य है/);
    await page.locator("#monthSelect").selectOption("08");
    const krishna=byTitle("भाद्रपद कृष्ण अष्टमी मन्वादि","2030-08-21");
    await krishna.waitFor({state:"visible"});
    assert.match(await krishna.locator(".desc").first().innerText(),/विष्णुपुराण.*भौत्य/);
    assert.match(await krishna.locator(".desc").first().innerText(),/श्रीमद्भागवत.*इन्द्रसावर्णि/);
    assert.ok(await krishna.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  await context.close();
 }
 console.log("Manvadi mobile preview: both page entry points; review/approval boundary, independent dates, original link and 320/390px layout verified.");
}finally{await browser.close();}
