import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {calculateLocalPartialFestivalYear} from "../scripts/calculate-local-partial-festival-year.mjs";
import {isPartialFestivalYear} from "../festival-partial-year.mjs";
import {normalizeFestivalObserver,isCanonicalFestivalObserver,festivalObserverCacheKey} from "../festival-local-year-client.mjs";

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"));
const pith={name:"पिथौरागढ़",lat:29.5828,lon:80.2182,elevation:1650,timeZone:"Asia/Kolkata"};
const mumbai={name:"मुंबई",lat:19.076,lon:72.877,elevation:14,timeZone:"Asia/Kolkata"};
test("only the exact canonical observer may use the precomputed annual cache",()=>{
  const a=normalizeFestivalObserver(pith),b=normalizeFestivalObserver(mumbai);
  assert.ok(isCanonicalFestivalObserver(a));assert.ok(!isCanonicalFestivalObserver(b));
  assert.ok(!isCanonicalFestivalObserver(normalizeFestivalObserver({...pith,elevation:0})));
  assert.notEqual(festivalObserverCacheKey(2031,a),festivalObserverCacheKey(2031,b));
  assert.notEqual(festivalObserverCacheKey(2031,a),festivalObserverCacheKey(2032,a));
  assert.throws(()=>normalizeFestivalObserver({...mumbai,elevationStatus:"unknown"}));
  assert.throws(()=>normalizeFestivalObserver({...mumbai,timeZone:"Asia/Dubai"}));
});
test("fresh 2032 local calculations pass the independent occurrence and assembly gates", {timeout:240000},async()=>{
  const rules=json("../data/dwadashi-vrata-rules.json"),catalogue=json("../data/festival-content-master.json");
  const astronomy=createRequire(import.meta.url)("astronomy-engine");
  const make=loc=>calculateLocalPartialFestivalYear({year:2032,location:normalizeFestivalObserver(loc),rules,catalogue,astronomy});
  const a=await make(pith),b=await make(mumbai);
  assert.ok(isPartialFestivalYear(a,2032,pith.name));
  assert.ok(isPartialFestivalYear(b,2032,mumbai.name));
  assert.ok(!isPartialFestivalYear(a,2032,mumbai.name));
  assert.ok(a.events.length>200&&b.events.length>200);
  const signature=events=>events.map(e=>[e.title,e.date]).sort().map(r=>r.join("|")).join("\n");
  assert.notEqual(signature(a.events),signature(b.events),"different observers must not reuse one fixed city calendar");
  console.log("LOCAL_FESTIVAL_AUDIT="+JSON.stringify({year:2032,pithoragarh:{count:a.eventCount,held:a.heldCount},mumbai:{count:b.eventCount,held:b.heldCount}}));
});
