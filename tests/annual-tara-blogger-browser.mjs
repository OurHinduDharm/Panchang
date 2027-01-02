import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const parent = "https://ourhindudharm.blogspot.com/p/guru-shukra-agastya-tara-uday-ast.html";
const child = "https://ourhindudharm.github.io/Panchang/planetary-asta-udaya.html";
const moduleOrigin = "https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main/";
const key = "ohdPanchangCityId";
const moduleRoot = new URL("../", import.meta.url);

export async function checkAnnualBloggerCity(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
  let bridge = true, frameQuery = "", holdRelay;
  try {
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.href.startsWith(parent)) return route.fulfill({status: 200, contentType: "text/html",
        body: `<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1">
        <div style="height:100px">Blogger heading</div><iframe id="annual" referrerpolicy="strict-origin-when-cross-origin"
        style="display:block;width:100%;height:1050px;border:0" src="${child}${frameQuery}"></iframe>
        <p id="after">Blogger article continues</p><iframe id="other" src="https://ourhindudharm.github.io/Panchang/other.html"></iframe>
        ${bridge ? `<script type="module" src="${moduleOrigin}festival-widget.js"></script>` : ""}`});
      const prefix = [moduleOrigin, "https://ourhindudharm.github.io/Panchang/"].find(p => url.href.startsWith(p));
      if (!prefix) return route.abort();
      const file = url.origin + url.pathname;
      const path = file.slice(prefix.length);
      if (path === "annual-tara-blogger-city.mjs" && prefix === moduleOrigin && holdRelay) await holdRelay;
      if (path === "other.html") return route.fulfill({status: 200, contentType: "text/html", body: "<!DOCTYPE html>"});
      if (!/^(?:[\w-]+\/)*[\w.-]+$/.test(path)) return route.abort();
      try {
        await route.fulfill({status: 200, headers: {"access-control-allow-origin": "*"},
          contentType: path.endsWith(".html") ? "text/html" : path.endsWith(".json") ? "application/json" : "text/javascript",
          body: await readFile(new URL(path, moduleRoot))});
      } catch { await route.abort(); }
    });
    const frame = page.frameLocator("#annual");
    const selected = frame.locator("#selected-place");
    async function displays(city) {
      await selected.filter({hasText: city}).waitFor({timeout: 10000});
    }
    async function savedIs(id) {
      await page.waitForFunction(({key, id}) => localStorage.getItem(key) === id, {key, id});
    }
    await page.goto(parent + "?m=1");
    await displays("पिथौरागढ़");
    await savedIs(null);
    const annual = page.locator("#annual");
    const framePage = () => page.frames().find(f => f.url().startsWith(child));
    const fit = async () => {
      await page.waitForFunction(() => document.querySelector("#annual").getAttribute("scrolling")==="no");
      await framePage().waitForFunction(() =>
        document.documentElement.scrollHeight <= innerHeight &&
        innerHeight - (document.body.getBoundingClientRect().bottom + scrollY) < 5);
      const dimensions = await annual.boundingBox();
      assert.ok(dimensions.height >= 200);
      return dimensions.height;
    };
    await fit();
    // Actual dynamic rendering can grow and shrink; use a controlled block
    // to prove both directions even if the worker returns a network error.
    const initialHeight = await fit();
    await framePage().evaluate(() => {
      const block = document.createElement("div");
      block.id = "height-probe";
      block.style.height = "1800px";
      document.querySelector("main").append(block);
    });
    await page.waitForFunction(h => document.querySelector("#annual").clientHeight > h+1700, initialHeight);
    const grownHeight = await fit();
    await framePage().evaluate(() => document.querySelector("#height-probe").remove());
    await page.waitForFunction(h => document.querySelector("#annual").clientHeight < h-1700, grownHeight);
    await fit();
    await page.locator("#after").scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => scrollY > 0));
    assert.equal(await framePage().evaluate(() => scrollY), 0);
    // Same-origin but unrelated frame cannot resize the annual iframe.
    const beforeSpoof = await annual.boundingBox();
    await page.frames().find(f => f.url().endsWith("/other.html")).evaluate(() =>
      parent.postMessage({type:"ohd:annual-height:v1",action:"size",height:19999},
        "https://ourhindudharm.blogspot.com"));
    // Message ordering barrier through the actual child.
    await framePage().evaluate(() => new Promise(resolve => {
      addEventListener("message", resolve, {once:true});
      parent.postMessage({type:"ohd:annual-city:v1",action:"read"},"https://ourhindudharm.blogspot.com");
    }));
    assert.equal((await annual.boundingBox()).height, beforeSpoof.height);
    await page.setViewportSize({width:768,height:844});
    await fit();
    await page.setViewportSize({width:390,height:844});
    await fit();
    await page.evaluate(({key}) => localStorage.setItem(key, "geonames:1253405"), {key});
    await page.reload();
    await displays(/Varanasi|वाराणसी/);
    await frame.locator("#forecast-year").selectOption("2027");
    const inner = page.frames().find(f => f.url().startsWith(child));
    assert.equal(new URL(inner.url()).searchParams.has("geoname"), false);
    await frame.locator("#city").selectOption("geoname:1270351");
    await displays(/Haridwar|हरिद्वार/);
    await savedIs("geonames:1270351");
    await frame.locator("#city").selectOption("dehradun");
    await displays("देहरादून");
    await savedIs("profile:dehradun");
    await page.reload();
    await displays("देहरादून");
    await page.goto(parent + "?m=1&city=delhi");
    await displays("नई दिल्ली");
    await savedIs("profile:dehradun");
    frameQuery = "?city=drikpanchang-almora";
    await page.reload();
    await displays("अल्मोड़ा");
    await savedIs("profile:dehradun");
    await page.frames().find(f => f.url().endsWith("/other.html")).evaluate(() => {
      parent.postMessage({type: "ohd:annual-city:v1", action: "save", id: "profile:delhi"},
        "https://ourhindudharm.blogspot.com");
    });
    // Round-trip to the real frame after the unrelated frame's message.
    await page.frames().find(f => f.url().startsWith(child)).evaluate(() => new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("No parent response")), 3000);
      addEventListener("message", () => { clearTimeout(timeout); resolve(); }, {once: true});
      parent.postMessage({type: "ohd:annual-city:v1", action: "read"}, "https://ourhindudharm.blogspot.com");
    }));
    await savedIs("profile:dehradun");
    frameQuery = "";
    // Deliberately load the parent relay only after the annual page shows its
    // fallback. A slow CDN must not leave a returning visitor in the wrong city.
    let release;
    holdRelay = new Promise(resolve => { release = resolve; });
    try {
      await page.goto(parent + "?m=1", {waitUntil: "commit"});
      await displays("पिथौरागढ़");
    } finally {
      release();
    }
    await displays("देहरादून");
    await savedIs("profile:dehradun");
    await fit();

    // A manual choice made while the parent is delayed must win and be saved.
    holdRelay = new Promise(resolve => { release = resolve; });
    try {
      await page.goto(parent + "?m=1", {waitUntil: "commit"});
      await displays("पिथौरागढ़");
      await frame.locator("#city").selectOption("delhi");
      await displays("नई दिल्ली");
      await savedIs("profile:dehradun");
    } finally {
      release();
    }
    await savedIs("profile:delhi");
    await displays("नई दिल्ली");

    bridge = false;
    await page.goto(parent + "?m=1");
    await displays("पिथौरागढ़");
    await savedIs("profile:delhi");
    assert.equal(await annual.getAttribute("scrolling"),null);
    assert.equal((await annual.boundingBox()).height,1050);
  } finally {
    await page.close();
  }
}
