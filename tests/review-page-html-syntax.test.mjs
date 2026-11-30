import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const pages = ["festival-year-review.html"];

test("inline JavaScript in festival pages parses without syntax errors", () => {
  const temp = mkdtempSync(join(tmpdir(), "ohd-review-page-check-"));
  try {
    for (const page of pages) {
      const html = readFileSync(resolve(page), "utf8");
      // Read trusted repository fixtures, not sanitized HTML. HTML end tags may
      // contain whitespace or ignored attributes before the closing bracket.
      const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)];
      assert.ok(scripts.length, page + " should contain an inline script");
      scripts.forEach((match, index) => {
        const path = join(temp, page.replace(/[^a-z0-9]/gi, "_") + "-" + index + ".mjs");
        writeFileSync(path, match[1], "utf8");
        const result = spawnSync(process.execPath, ["--check", path], { encoding: "utf8" });
        assert.equal(result.status, 0, page + " inline script " + index + " syntax error: " + result.stderr);
      });
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("imported future-year proposals require a valid earlier source year", () => {
  const html = readFileSync(resolve("festival-year-review.html"), "utf8");
  assert.match(html, /hasSource&&target>source/,
    "proposal imports must reject missing source years and non-future target years");
});

test("festival review pages avoid unsafe HTML-string sinks", () => {
  for (const page of ["festival-year-review.html"]) {
    const html = readFileSync(resolve(page), "utf8");
    assert.doesNotMatch(html, /(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\(/, page + " should build user/data-derived UI with DOM APIs");
  }
});

test("GitHub monthly preview uses exactly the Blogger renderer and shared stylesheet",()=>{
  const html=readFileSync(resolve("monthly-vrat-parv.html"),"utf8");
  const snippet=readFileSync(resolve("docs/monthly-vrat-parv-blogger-snippet.html"),"utf8");
  assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
  assert.match(html,/<link rel="canonical" href="https:\/\/ourhindudharm\.blogspot\.com\/p\/masik-vrat-parv\.html">/);
  assert.match(html,/<link rel="stylesheet" href="\.\/monthly-vrat-parv-widget\.css">/);
  assert.deepEqual([...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map(m=>m[0]),['<script type="module" src="./monthly-vrat-parv-widget.js"></script>']);
  assert.doesNotMatch(html,/<style\b|function\s+loadMonth/);
  assert.match(snippet,/monthly-vrat-parv-widget\.js"><\/script>/);
  for(const id of ["ohd-monthly-festivals","pageTitle","reviewBanner","locationInput","locationSearchBtn","locationStatus","locationSuggestions","yearSelect","monthSelect","searchInput","prevBtn","nextBtn","currentMonthBtn","listTitle","count","events","sourceNote"]){
    const re=new RegExp('id="'+id+'"','g');
    assert.equal([...html.matchAll(re)].length,1,id+" preview mount");
    assert.equal([...snippet.matchAll(re)].length,1,id+" Blogger mount");
  }
});

 test("GitHub daily navigation opens the local shared monthly page",()=>{
  const html=readFileSync(resolve("index.html"),"utf8");
  assert.match(html,/<a class="site-page-link" href="\.\/monthly-vrat-parv\.html">/);
});
