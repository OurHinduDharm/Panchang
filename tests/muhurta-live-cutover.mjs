// Live deployment gate; deliberately does not mock Blogger or Pages.
// This checks an already deployed destination, not the candidate PR preview.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const blogger="https://ourhindudharm.blogspot.com/p/shubh-muhurat.html";
const pages="https://ourhindudharm.github.io/Panchang/shubh-muhurat.html";
const cases=[
 {date:"2026-03-17",type:"varuni",selector:".varuni-yoga-card"},
 {date:"2041-03-30",type:"mahamahavaruni",selector:".varuni-yoga-card"},
 {date:"2026-03-19",type:"vaidhriti-mahapat",selector:".special-kaal-card"}
];
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:360,height:800},timezoneId:"Asia/Kolkata",isMobile:true,hasTouch:true});
 page.setDefaultTimeout(30000);
 function url(base,c){
  const u=new URL(base);u.searchParams.set("year",c.date.slice(0,4));u.searchParams.set("month",c.date.slice(5,7));
  u.searchParams.set("specialFocus",c.date);u.searchParams.set("specialType",c.type);u.hash="special-punya-kaal";return u.href;
 }
 for(const base of [pages,blogger]){
  for(const c of cases){
   console.log("Checking",base,c.date,c.type);
   const response=await page.goto(url(base,c),{waitUntil:"domcontentloaded",timeout:60000});
   assert.ok(response?.ok(),"Destination HTTP error");
   let root=page;
   if(base===blogger){
    const iframe=page.locator("#ohd-muhurta-frame");
    await iframe.waitFor({state:"attached"});
    await page.waitForFunction(({date,type})=>{
     const src=document.getElementById("ohd-muhurta-frame")?.src;
     if(!src)return false;
     const u=new URL(src);
     return u.origin==="https://ourhindudharm.github.io"&&u.searchParams.get("specialFocus")===date&&u.searchParams.get("specialType")===type;
    },c);
    // Load a lazy iframe if it is outside the initial viewport.
    await iframe.scrollIntoViewIfNeeded();
    root=page.frameLocator("#ohd-muhurta-frame");
   }
   const cards=root.locator("#varuni-events .varuni-yoga-card");
   await cards.first().waitFor({state:"attached"});
   if(c.type==="varuni"||c.type==="mahamahavaruni")await cards.first().waitFor({state:"visible"});
   assert.equal(await cards.count(),3);
   const card=root.locator(c.selector+"[data-special-date='"+c.date+"'][data-special-type='"+c.type+"']");
   await card.waitFor({state:"visible"});
   await card.evaluate(el=>{if(!el.style.outline)throw Error("Exact event not highlighted")});
   // Do not manually scroll the target into view: the actual focus handoff must do it.
   const deadline=Date.now()+8000;let box;
   do{box=await card.boundingBox();if(box&&box.y<800&&box.y+box.height>0)break;await page.waitForTimeout(250)}while(Date.now()<deadline);
   assert.ok(box&&box.y<800&&box.y+box.height>0,"Exact card not in mobile viewport");
   const gyan=root.locator("#varuni-knowledge");
   assert.equal(await gyan.locator("summary").count(),1);
   assert.equal(await gyan.locator("a[href*='/p/stotra.html']").count(),1);
   if(c.type==="varuni"){
    await card.locator(".varuni-next").click();
    assert.equal(await root.locator(".varuni-yoga-card[data-special-type='varuni']").getAttribute("data-special-date"),"2027-04-04");
    assert.equal(await cards.count(),3);
   }
  }
 }
 console.log("LIVE_DESTINATION_VERIFIED: real Blogger and Pages, mobile, exact links and navigation");
}finally{await browser.close()}
