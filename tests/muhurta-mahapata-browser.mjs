import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {chromium} from "playwright";
import {publicSpecialPunyaKaalMonth} from "../special-punya-kaal-public-approval.mjs";
const root=resolve("."),origin="https://muhurta.test";
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:360,height:800},timezoneId:"Asia/Kolkata"});
 await page.clock.setFixedTime(new Date("2026-12-14T10:00:00+05:30"));
 // Mahapata is independent of location and the external daily Panchang CDN.
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin)return route.abort();
  const file=resolve(root,"."+u.pathname);
  if(!file.startsWith(root+sep))return route.abort();
  try{return route.fulfill({contentType:extname(file)===".html"?"text/html":"text/javascript",body:await readFile(file)})}
  catch{return route.fulfill({status:404})}
 });
 await page.goto(origin+"/shubh-muhurat.html?year=2026&month=11");
 const section=page.locator("#mahapata-panel #special-punya-kaal");
 await section.waitFor({state:"visible"});
 const rows=publicSpecialPunyaKaalMonth(null,2026,11);
 assert.equal(await section.locator(".special-kaal-card").count(),rows.length);
 assert.equal(await section.locator(".special-kaal-middle").count(),rows.length);
 assert.equal(await section.locator(".special-kaal-duration").count(),rows.length);
 assert.equal(await section.locator(".special-mahapata-guide").count(),1);
 assert.equal(await section.locator(".special-kaal-verse").isVisible(),false);
 await section.locator(".special-mahapata-guide summary").click();
 assert.equal(await section.locator(".special-kaal-verse").isVisible(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator("#mahapata-month").selectOption("12");
 await page.waitForFunction(n=>document.querySelectorAll("#mahapata-panel .special-kaal-card").length===n&&document.querySelector("#mahapata-panel .special-kaal-date")?.textContent.match(/दिसंबर|दिसम्बर/),publicSpecialPunyaKaalMonth(null,2026,12).length);
 assert.equal(await section.locator(".special-mahapata-guide").evaluate(x=>x.open),true);
 // Day and month controls stay independent, including when the CDN is blocked.
 assert.equal(await page.locator("#mahapata-title").innerText(),"साधना हेतु विशेष पुण्यकाल");
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 assert.match(await page.locator("#selected-date").innerText(),/सोमवार/);
 await page.locator("#day-next").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-15");
 assert.match(await page.locator("#selected-date").innerText(),/मंगलवार/);
 assert.match(await page.locator("#daily-selected-date").textContent(),/मंगलवार/);
 assert.equal(await page.locator("#mahapata-month").inputValue(),"12");
 await page.locator("#mahapata-next").click();
 assert.equal(await page.locator("#mahapata-year").inputValue(),"2027");
 assert.equal(await page.locator("#mahapata-month").inputValue(),"01");
 assert.equal(await page.locator("#date").inputValue(),"2026-12-15");
 await page.locator("#mahapata-prev").click();
 assert.equal(await page.locator("#mahapata-year").inputValue(),"2026");
 assert.equal(await page.locator("#mahapata-month").inputValue(),"12");
 await page.locator("#mahapata-prev").click();
 await page.locator("#mahapata-current").click();
 assert.equal(await page.locator("#mahapata-month").inputValue(),"12");
 await page.locator("#day-prev").click();
 await page.locator("#day-prev").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-13");
 await page.locator("#day-today").click();
 assert.equal(await page.locator("#date").inputValue(),"2026-12-14");
 await page.locator("#date").fill("2040-12-31");
 assert.equal(await page.locator("#day-next").isDisabled(),true);
 await page.locator("#date").fill("2026-01-01");
 assert.equal(await page.locator("#day-prev").isDisabled(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.goto(origin+"/shubh-muhurat.html?year=2040&month=12");
 await page.locator("#mahapata-status").getByText("स्वीकृत वर्ष 2026–2030 और मास चुनें।").waitFor();
 assert.equal(await section.locator(".special-kaal-card").count(),0);
}finally{await browser.close()}
