import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {chromium} from "playwright";
const browser=await chromium.launch();
const site="https://ourhindudharm.github.io/Panchang/";
const root=resolve(".");
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html; charset=utf-8",".json":"application/json",".css":"text/css"};
try{
 const page=await browser.newPage();
 await page.route(site+"**",async route=>{
  const file=resolve(root,new URL(route.request().url()).pathname.slice("/Panchang/".length));
  if(!file.startsWith(root+sep))return route.abort();
  try{return await route.fulfill({contentType:mime[extname(file)]||"application/octet-stream",body:await readFile(file)});}
  catch(_){return route.abort();}
 });
 const foreign="https://unauthorized.example/",blog="https://ourhindudharm.blogspot.com/";
 for(const file of ["janma-nakshatra.html","embed-festivals.html","monthly-vrat-parv.html","planetary-asta-udaya.html"]){
  await page.route(foreign+"embed",route=>route.fulfill({contentType:"text/html",body:'<!doctype html><iframe src="'+site+file+'" referrerpolicy="no-referrer"></iframe>'}));
  await page.goto(foreign+"embed");
  await page.frameLocator("iframe").getByRole("link",{name:"OurHinduDharm पर देखें"}).waitFor();
  assert.equal(page.url(),foreign+"embed");
  await page.unroute(foreign+"embed");
 }
 // Exercise the same policy when a copied CDN widget runs directly on a foreign site.
 const fixture='<div id="widget">Original</div><script type="module">import {permitPublicWidget} from "'+site+'public-host-guard.mjs"; if(permitPublicWidget(window,document,"#widget","'+blog+'"))document.querySelector("#widget").textContent="Allowed";</script>';
 await page.route(foreign+"direct",route=>route.fulfill({contentType:"text/html",body:fixture}));
 await page.route(blog+"direct",route=>route.fulfill({contentType:"text/html",body:fixture}));
 // The simulated CDN must provide the same CORS behavior as jsDelivr.
 await page.route(site+"public-host-guard.mjs",async route=>route.fulfill({contentType:"text/javascript",headers:{"access-control-allow-origin":"*"},body:await readFile("public-host-guard.mjs")}));
 await page.goto(foreign+"direct");
 await page.getByRole("link",{name:"OurHinduDharm पर देखें"}).waitFor();
 await page.goto(blog+"direct");
 await page.getByText("Allowed",{exact:true}).waitFor();
}finally{await browser.close();}
