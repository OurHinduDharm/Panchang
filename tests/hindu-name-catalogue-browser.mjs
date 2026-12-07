import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium, devices } from "playwright";

const html = await readFile(new URL("../janma-nakshatra.html", import.meta.url), "utf8");
const json = await readFile(new URL("../data/hindu-baby-names.json", import.meta.url));
const entries = JSON.parse(json);
const jsonPath = "/data/hindu-baby-names.json";
const htmlPath = "/janma-nakshatra.html";
const cdnUrl = "https://cdn.jsdelivr.net/gh/OurHinduDharm/Panchang@main" + jsonPath;
const pages = process.env.NAME_CATALOGUE_PAGES;
const blogger = process.env.NAME_CATALOGUE_BLOGGER;
const server = createServer((req, res) => {
  if (req.url === htmlPath) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  } else if (req.url === jsonPath) {
    res.writeHead(200, { "content-type": "application/json" }).end(json);
  } else {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const local = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  args: ["--no-sandbox"],
});

async function checkCatalogue(url, { fallback = false, bloggerPreview = false, legacyTimeout = false } = {}) {
  const context = await browser.newContext(devices["Pixel 7"]);
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.url().endsWith(jsonPath)) requests.push(request.url());
  });
  try {
    if (legacyTimeout) await page.addInitScript(() => { AbortSignal.timeout = undefined; });
    if (bloggerPreview) {
      const widget = html.split("<body>\n")[1].split("\n</body>")[0];
      await page.route(url, async route => {
        const response = await route.fetch();
        const body = await response.text();
        const start = body.indexOf("<style>\n#ohdJanma");
        const end = body.indexOf("</script>", body.indexOf("const packedNames", start));
        assert.ok(start >= 0 && end > start);
        await route.fulfill({ response, body: body.slice(0, start) + widget + body.slice(end + 9) });
      });
    }
    if (fallback) {
      await page.route(local + jsonPath, route => route.abort());
      await page.route(cdnUrl, route => route.fulfill({
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: json,
      }));
    }

    await page.goto(url, { waitUntil: "domcontentloaded" });
    assert.deepEqual(requests, [], "the JSON is lazy-loaded");
    const response = page.waitForResponse(res => res.url().endsWith(jsonPath) && res.ok(), { timeout: 8000 });
    await page.locator("#jnBrowseNames").click();
    const catalogue = await response;
    assert.deepEqual(await catalogue.json(), entries);
    const search = page.locator("#jnNameSearch");
    const names = page.locator("#jnNamesList strong");
    await page.waitForFunction(count => document.querySelector("#jnNamesCount").textContent.startsWith(count + " नाम"), entries.length);
    assert.equal(await names.count(), 16);
    await page.locator("#jnMoreNames").click();
    assert.equal(await names.count(), 32);
    await search.fill("नूतन");
    assert.equal(await names.count(), 2);
    const nameClear=page.getByRole("button",{name:"नाम खोज मिटाएँ"});
    assert.equal(await nameClear.innerText(),"\u00d7");
    await nameClear.click();
    assert.equal(await search.inputValue(),"");
    assert.equal(await nameClear.isVisible(),false);
    assert.equal(await names.count(),16);
    await search.fill("नूतन");
    await page.locator("#jnNameGender").selectOption("F");
    assert.deepEqual(await names.allTextContents(), ["नूतन"]);
    await page.locator("#jnNameGender").selectOption("M");
    assert.deepEqual(await names.allTextContents(), ["नूतन"]);
    await page.locator("#jnNameGender").selectOption("all");
    await search.fill("लूना");
    assert.match(await page.locator("#jnNamesList").innerText(), /साहित्यिक/);
    await search.fill("ङावांग");
    assert.match(await page.locator("#jnNamesList").innerText(), /लिप्यन्तरण/);

    // Vowel variants remain searchable even when exact names exist.
    await page.locator("#jnManualNak").selectOption("6");
    await page.locator("#jnManualPada").selectOption("3");
    await page.locator("#jnManualNames").click();
    assert.match(await page.locator("#jnNamesContext").innerText(), /पुनर्वसु.*ही/);
    assert.match(await page.locator("#jnNamesCount").innerText(), /निकट स्वर/);
    await search.fill("हिमांशु");
    assert.deepEqual(await names.allTextContents(), ["हिमांशु"]);
    assert.match(await page.locator("#jnNamesList").innerText(), /हि.*निकट स्वर/);
    await page.locator("#jnNameGender").selectOption("F");
    assert.equal(await names.count(), 0);
    await search.fill("हिमानी");
    assert.deepEqual(await names.allTextContents(), ["हिमानी"]);
    await page.locator("#jnNameGender").selectOption("all");
    await search.clear();
    await page.locator("#jnManualNak").selectOption("12");
    await page.locator("#jnManualPada").selectOption("2");
    await page.locator("#jnManualNames").click();
    assert.match(await page.locator("#jnNamesContext").innerText(), /हस्त.*ण/);
    assert.match(await page.locator("#jnNamesCount").innerText(), /न से शुरू होने वाले व्यावहारिक विकल्प/);
    assert.ok((await names.allTextContents()).every(name => name.startsWith("न")));
    await search.fill("नन्दिनी");
    assert.deepEqual(await names.allTextContents(), ["नन्दिनी"]);
    await page.locator("#jnNameGender").selectOption("M");
    assert.equal(await names.count(), 0);
    await page.locator("#jnNameGender").selectOption("all");
    await search.clear();
    await page.locator("#jnNameScope").selectOption("nak");
    assert.deepEqual(await page.locator("#jnNakLetters button").allTextContents(), ["पू", "ष", "ण", "ठ"]);
    const letterButton = page.locator("#jnNakLetters").getByRole("button", { name: "ठ", exact: true });
    await letterButton.focus();
    await letterButton.press("Enter");
    assert.equal(await letterButton.getAttribute("aria-pressed"), "true");
    assert.ok(await letterButton.evaluate(button => button === document.activeElement), "keyboard focus stays on the letter after filtering");
    assert.ok((await names.allTextContents()).includes("ठाकुरदास"));
    await page.locator("#jnNameScope").selectOption("rashi");
    assert.equal(await page.locator("#jnRashiLetters button").count(), 8);
    assert.equal(await requests.length, fallback ? 2 : 1, "only one successful catalogue request per page");
    const timing = await page.evaluate(catalogueUrl => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      namesOverflow: document.querySelector("#jnNamesList").scrollWidth - document.querySelector("#jnNamesList").clientWidth,
      resource: performance.getEntriesByName(catalogueUrl).map(r => ({ duration: Math.round(r.duration), bytes: r.transferSize })),
    }), catalogue.url());
    assert.ok(timing.overflow <= 1 && timing.namesOverflow <= 1, JSON.stringify(timing));
    await page.locator("#jnDate").fill("2000-01-01");
    await page.locator("#jnTime").fill("12:00");
    await page.locator("#jnSubmit").click();
    const result = await Promise.all(["#jnLetter", "#jnNak", "#jnPada", "#jnRashi", "#jnLon"]
      .map(selector => page.locator(selector).innerText()));
    assert.deepEqual(result, ["ता", "स्वाती", "चतुर्थ चरण", "तुला", "196.71°"]);
    assert.deepEqual(errors, []);
    console.log(url, catalogue.url(), timing);
  } finally {
    await context.close();
  }
}

try {
  await checkCatalogue(local + htmlPath);
  await checkCatalogue(local + htmlPath, { fallback: true, legacyTimeout: true });
  if (pages) await checkCatalogue(pages);
  if (blogger) await checkCatalogue(blogger, { bloggerPreview: process.env.NAME_CATALOGUE_BLOGGER_PREVIEW === "1" });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
