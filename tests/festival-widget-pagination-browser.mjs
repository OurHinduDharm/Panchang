// Exercise the real widget script on a Blogger-shaped mobile page.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";

const blog = "https://ourhindudharm.blogspot.com/";
const cdn = "https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main/";
const root = new URL("../", import.meta.url);
const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:"Asia/Kolkata"
  });
  await page.clock.setFixedTime(new Date("2027-01-01T04:22:00+05:30"));
  // Different page heights reproduce the Android failure: the shorter list
  // used to leave the viewport anchored on the unrelated posts below.
  const events = [1,3,5,7,9,11,12,13,14,15,16,17,18,19,20].map(day => ({
    date: "2027-01-" + String(day).padStart(2,"0"),
    title: "परीक्षण पर्व " + day,
    reviewStatus:"approved",
    description: "पूजन एवं व्रत की परंपरा। ".repeat(day > 10 ? 12 : 3) + (day===1 ? ' <a href="https://www.drikpanchang.com/reference">तुलना का संदर्भ</a> <a href="https://sa.wikisource.org/wiki/ग्रंथ">मूल ग्रंथ</a>' : ""),
    ...(day===1?{articleUrl:"https://whm.cdsharma.in/dharma-nirnay",articleLabel:"निर्णयसिन्धु: परीक्षण संदर्भ"}:{})
  }));
  let januaryLoads = 0;
  await page.route("**/*", async route => {
    const url = route.request().url();
    if (url === blog || url.startsWith(blog + "?")) {
      return route.fulfill({status:200,contentType:"text/html",body:`<!doctype html>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>html{scroll-behavior:smooth}body{margin:0;font-family:sans-serif}
        header{position:fixed;top:0;width:100%;height:72px;z-index:10;background:#a40;color:white}
        .intro{height:520px}.post-body-container{margin:0 16px}#unrelated{height:2400px}</style>
        <header>हमारा हिन्दू धर्म</header><div class="intro">Blog introduction</div>
        <div class="post-body-container"><div id="ohd-festival-widget"></div></div>
        <article id="unrelated">Unrelated blog posts</article>
        <script type="module" src="${cdn}festival-widget.js"></script>`});
    }
    if (!url.startsWith(cdn)) return route.abort();
    const path = new URL(url).pathname.slice(new URL(cdn).pathname.length);
    if (/^data\/festivals\/\d{4}-\d{2}\.json$/.test(path)) {
      let monthEvents = [];
      if (path.endsWith("2027-01.json")) {
        monthEvents = ++januaryLoads === 1 ? [...events,
          {date:"2027-01-04",title:"अमान्य अवधि",reviewStatus:"approved",endDate:"2027-99-99"},
          {date:"2027-01-06",title:"असंभव अवधि",reviewStatus:"approved",endDate:"2027-02-30"}
        ] : events;
      }
      return route.fulfill({status:200,headers:{"access-control-allow-origin":"*"},
        contentType:"application/json",body:JSON.stringify({events:monthEvents})});
    }
    if (path.startsWith("data/")) return route.fulfill({status:404,headers:{"access-control-allow-origin":"*"},body:""});
    if (!/^(?:[\w-]+\/)*[\w.-]+$/.test(path)) return route.abort();
    try {
      return await route.fulfill({status:200,headers:{"access-control-allow-origin":"*"},
        contentType:"text/javascript",body:await readFile(new URL(path,root))});
    } catch { return route.abort(); }
  });
  await page.goto(blog);
  const head = page.locator("#ohd-festival-widget .ohd-fw-head");
  const cards = page.locator("#ohd-festival-widget .ohd-fw-name");
  await cards.first().waitFor();
  assert.equal(await cards.count(),5);
  assert.equal(await page.locator('#ohd-festival-widget a[href*="drikpanchang.com"], #ohd-festival-widget a[href*="cdsharma.in"]').count(),0);
  assert.equal(await page.getByText("निर्णयसिन्धु: परीक्षण संदर्भ",{exact:true}).count(),1);
  assert.equal(await page.locator('#ohd-festival-widget a[href*="sa.wikisource.org"]').count(),1);
  assert.equal(await page.evaluate(() => scrollY),0,"initial load must not scroll the blog");
  await page.locator("#ohd-festival-widget .ohd-fw-load-error").waitFor();
  assert.equal(await page.getByText("अमान्य अवधि",{exact:true}).count(),0);
  assert.equal(await page.getByText("असंभव अवधि",{exact:true}).count(),0);
  // The retry restores a complete list without discarding valid siblings.
  await page.getByRole("button",{name:"फिर कोशिश करें"}).click();
  await page.locator("#ohd-festival-widget .ohd-fw-load-error").waitFor({state:"detached"});
  assert.equal(await cards.count(),5);
  assert.equal(januaryLoads,2);
  async function land(label, count, first, last) {
    const button = page.getByRole("button",{name:label});
    await button.scrollIntoViewIfNeeded();
    await button.tap();
    await page.waitForFunction(() => {
      const head = document.querySelector("#ohd-festival-widget .ohd-fw-head");
      const y = head?.getBoundingClientRect().top;
      return Math.abs(y - 100) <= 2 && document.activeElement?.classList.contains("ohd-fw-title");
    });
    assert.equal(await cards.count(),count);
    assert.equal(await cards.first().textContent(),first);
    assert.equal(await cards.last().textContent(),last);
    const y = (await head.boundingBox()).y;
    assert.ok(y >= 72 && y <= 102,"header must not obscure the widget heading");
    assert.ok((await page.locator("#unrelated").boundingBox()).y > 300,"do not land on other posts");
  }
  await land(/अगले/,10,"परीक्षण पर्व 11","परीक्षण पर्व 20");
  await land(/पिछले/,5,"परीक्षण पर्व 1","परीक्षण पर्व 9");
  await land(/अगले/,10,"परीक्षण पर्व 11","परीक्षण पर्व 20");
  await page.close();
  console.log("Mobile festival-widget pagination: next, previous and repeat return to the visible heading.");
} finally {
  await browser.close();
}
