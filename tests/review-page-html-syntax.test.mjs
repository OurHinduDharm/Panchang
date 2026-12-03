import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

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
